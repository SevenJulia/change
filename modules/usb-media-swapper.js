(function () {
  'use strict';
  const host = window.__USB_STUDIO_HOST__ || (window.parent && window.parent.__USB_STUDIO_HOST__);
  if (!host || typeof host.registerModule !== 'function') return;

  const DB_NAME = 'USB_MediaSwapper_Store_v1';
  const STORE_OVERRIDES = 'media_swap_overrides';
  const STORE_PRESETS = 'media_swap_presets';
  const INJECT_STYLE_ID = 'usb-media-swapper-style-v1';
  const ORIGIN_MAP_KEY = 'USB_MediaSwapper_OriginMap_v1';
  const WEBP_DEFAULT_KEY = 'USB_MediaSwapper_WebpDefault_v1';
  const DEV_MODE_KEY = 'USB_MediaSwapper_DevMode_v1';
  const MAX_HISTORY_STEPS = 30;

  let isNukingDB = false;
  const blobCache = new Map();
  const thumbCache = new WeakMap();
  const thumbUrlsToRevoke = new Set();
  const overridesCache = new Map();
  const historyByScope = new Map();

  let lastInjectedCss = '';
  let cachedCssSource = null;
  let cachedParsedUrls = [];

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function escapeHtml(unsafe) {
    if (typeof unsafe !== 'string') return unsafe;
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function bytesToMB(bytes) {
    return ((Number(bytes) || 0) / 1024 / 1024).toFixed(2);
  }

  function isBlobOrFile(val) {
    if (!val || typeof val !== 'object') return false;
    if (typeof Blob !== 'undefined' && val instanceof Blob) return true;
    const tag = Object.prototype.toString.call(val);
    if (tag === '[object Blob]' || tag === '[object File]') return true;
    return typeof val.size === 'number' && typeof val.slice === 'function';
  }

  function unwrapOverrideEntry(entry) {
    if (!entry) return { raw: null, compressed: false, origSize: 0 };
    if (isBlobOrFile(entry)) {
      return { raw: entry, compressed: false, origSize: entry.size || 0 };
    }
    if (typeof entry === 'string') {
      return { raw: entry, compressed: false, origSize: 0 };
    }
    if (typeof entry === 'object' && (entry.__msEntry || entry.blob || entry.data)) {
      const raw = entry.blob || entry.data || null;
      return {
        raw,
        compressed: Boolean(entry.compressed),
        origSize: Number(entry.origSize || (isBlobOrFile(raw) ? raw.size : 0)) || 0,
      };
    }
    return { raw: null, compressed: false, origSize: 0 };
  }

  function getSizeMB(entry) {
    const { raw } = unwrapOverrideEntry(entry);
    if (!raw) return '0.00';
    if (isBlobOrFile(raw)) return bytesToMB(raw.size);
    if (typeof raw === 'string') return ((raw.length * 0.75) / 1024 / 1024).toFixed(2);
    return '0.00';
  }

  host.registerModule({
    id: 'usb-media-swapper',
    tabId: 'mod_usb_media_swapper',
    label: '图源替换',
    zhLabel: 'CSS图源替换',
    version: '1.8',

    mount(api) {
      const { h, toast, registerStyle, ctx, win, doc } = api;
      const targetWin = win || (window.parent && window.parent.document ? window.parent : window);
      const targetDoc = doc || targetWin.document || document;

      const storage = targetWin.localStorage || localStorage;
      const idb = targetWin.indexedDB || indexedDB;
      const urlApi = targetWin.URL && typeof targetWin.URL.createObjectURL === 'function' ? targetWin.URL : URL;
      const IO = targetWin.IntersectionObserver || (typeof IntersectionObserver !== 'undefined' ? IntersectionObserver : null);
      const MO = targetWin.MutationObserver || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);

      const safeConfirm = (msg) => {
        try {
          return typeof targetWin.confirm === 'function' ? targetWin.confirm(msg) : confirm(msg);
        } catch (_) {
          return confirm(msg);
        }
      };

      const safePrompt = (msg, defVal) => {
        try {
          return typeof targetWin.prompt === 'function' ? targetWin.prompt(msg, defVal) : prompt(msg, defVal);
        } catch (_) {
          return prompt(msg, defVal);
        }
      };

      const notify = (type, msg) => {
        if (typeof toast === 'function') {
          toast(msg);
          return;
        }
        try {
          const t = targetWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
          if (t && typeof t[type] === 'function') t[type](msg);
        } catch (_) {}
      };

      function isWebpDefaultEnabled() {
        try {
          return storage.getItem(WEBP_DEFAULT_KEY) !== 'false';
        } catch (_) {
          return true;
        }
      }

      function setWebpDefaultEnabled(val) {
        try {
          storage.setItem(WEBP_DEFAULT_KEY, val ? 'true' : 'false');
        } catch (_) {}
      }

      function getScopeHistory(scopeName) {
        if (!historyByScope.has(scopeName)) {
          historyByScope.set(scopeName, { undo: [], redo: [] });
        }
        return historyByScope.get(scopeName);
      }

      function loadAllOriginMaps() {
        try {
          const raw = storage.getItem(ORIGIN_MAP_KEY);
          const parsed = raw ? JSON.parse(raw) : {};
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
          return {};
        }
      }

      function saveAllOriginMaps(allMaps) {
        try {
          storage.setItem(ORIGIN_MAP_KEY, JSON.stringify(allMaps || {}));
        } catch (_) {}
      }

      function getScopeOriginMap(scopeName) {
        const all = loadAllOriginMaps();
        const m = all[scopeName];
        return m && typeof m === 'object' ? { ...m } : {};
      }

      function setScopeOriginMap(scopeName, mapObj) {
        const all = loadAllOriginMaps();
        if (!mapObj || Object.keys(mapObj).length === 0) {
          delete all[scopeName];
        } else {
          all[scopeName] = { ...mapObj };
        }
        saveAllOriginMaps(all);
      }

      function getFullBlobUrl(blob) {
        if (blobCache.has(blob)) return blobCache.get(blob);
        const u = urlApi.createObjectURL(blob);
        blobCache.set(blob, u);
        return u;
      }

      function compressToWebpBlob(file, maxDim = 2048, quality = 0.86) {
        return new Promise((resolve) => {
          let settled = false;
          let tempUrl = '';
          let safetyTimer = null;

          const finish = (res) => {
            if (settled) return;
            settled = true;
            if (safetyTimer) clearTimeout(safetyTimer);
            if (tempUrl) {
              try {
                urlApi.revokeObjectURL(tempUrl);
              } catch (_) {}
            }
            resolve(res);
          };

          try {
            if (!isBlobOrFile(file)) return finish({ blob: file, compressed: false });
            if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) {
              return finish({ blob: file, compressed: false, isGif: true });
            }

            safetyTimer = targetWin.setTimeout(() => {
              finish({ blob: file, compressed: false });
            }, 8000);

            tempUrl = urlApi.createObjectURL(file);
            const ImgCtor = targetWin.Image || Image;
            const img = new ImgCtor();
            img.decoding = 'async';

            img.onerror = () => finish({ blob: file, compressed: false });
            img.onload = () => {
              try {
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;
                if (!w || !h) return finish({ blob: file, compressed: false });
                if (w > maxDim || h > maxDim) {
                  if (w > h) {
                    h = Math.max(1, Math.round((h * maxDim) / w));
                    w = maxDim;
                  } else {
                    w = Math.max(1, Math.round((w * maxDim) / h));
                    h = maxDim;
                  }
                }
                const canvas = targetDoc.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx2d = canvas.getContext('2d');
                if (!ctx2d) {
                  canvas.width = 0;
                  canvas.height = 0;
                  return finish({ blob: file, compressed: false });
                }
                ctx2d.clearRect(0, 0, w, h);
                ctx2d.imageSmoothingEnabled = true;
                ctx2d.imageSmoothingQuality = 'high';
                ctx2d.drawImage(img, 0, 0, w, h);

                if (typeof canvas.toBlob === 'function') {
                  canvas.toBlob(
                    (wb) => {
                      canvas.width = 0;
                      canvas.height = 0;
                      if (!wb || wb.type !== 'image/webp') {
                        return finish({ blob: file, compressed: false });
                      }
                      if (file.size > 0 && wb.size >= file.size) {
                        return finish({ blob: file, compressed: false, keptSmaller: true });
                      }
                      finish({ blob: wb, compressed: true });
                    },
                    'image/webp',
                    quality
                  );
                } else {
                  canvas.width = 0;
                  canvas.height = 0;
                  finish({ blob: file, compressed: false });
                }
              } catch (_) {
                finish({ blob: file, compressed: false });
              }
            };
            img.src = tempUrl;
          } catch (_) {
            finish({ blob: file, compressed: false });
          }
        });
      }

      function getOrCreateBlobThumbUrl(blob) {
        if (!isBlobOrFile(blob)) return Promise.resolve(String(blob || ''));
        if (thumbCache.has(blob)) return Promise.resolve(thumbCache.get(blob));
        if (blob.type === 'image/gif' || (typeof blob.size === 'number' && blob.size < 120 * 1024)) {
          const direct = getFullBlobUrl(blob);
          thumbCache.set(blob, direct);
          return Promise.resolve(direct);
        }
        return new Promise((resolve) => {
          const fullUrl = getFullBlobUrl(blob);
          let settled = false;
          const finish = (url) => {
            if (settled) return;
            settled = true;
            resolve(url);
          };
          const timer = targetWin.setTimeout(() => {
            thumbCache.set(blob, fullUrl);
            finish(fullUrl);
          }, 6000);

          const ImgCtor = targetWin.Image || Image;
          const img = new ImgCtor();
          img.decoding = 'async';
          img.onload = () => {
            clearTimeout(timer);
            try {
              const maxSide = 180;
              let w = img.naturalWidth || img.width || maxSide;
              let h = img.naturalHeight || img.height || maxSide;
              if (w <= maxSide && h <= maxSide) {
                thumbCache.set(blob, fullUrl);
                return finish(fullUrl);
              }
              const scale = Math.min(maxSide / w, maxSide / h);
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
              const canvas = targetDoc.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx2d = canvas.getContext('2d');
              if (!ctx2d) {
                thumbCache.set(blob, fullUrl);
                return finish(fullUrl);
              }
              ctx2d.drawImage(img, 0, 0, w, h);
              if (typeof canvas.toBlob === 'function') {
                canvas.toBlob(
                  (tb) => {
                    canvas.width = 0;
                    canvas.height = 0;
                    if (!tb) {
                      thumbCache.set(blob, fullUrl);
                      return finish(fullUrl);
                    }
                    const tUrl = urlApi.createObjectURL(tb);
                    thumbCache.set(blob, tUrl);
                    thumbUrlsToRevoke.add(tUrl);
                    finish(tUrl);
                  },
                  'image/webp',
                  0.72
                );
              } else {
                const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
                canvas.width = 0;
                canvas.height = 0;
                thumbCache.set(blob, dataUrl);
                finish(dataUrl);
              }
            } catch (_) {
              thumbCache.set(blob, fullUrl);
              finish(fullUrl);
            }
          };
          img.onerror = () => {
            clearTimeout(timer);
            thumbCache.set(blob, fullUrl);
            finish(fullUrl);
          };
          img.src = fullUrl;
        });
      }

      async function copyToClipboard(text) {
        const val = String(text || '').trim();
        if (!val) return false;
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && typeof targetWin.navigator.clipboard.writeText === 'function') {
            await targetWin.navigator.clipboard.writeText(val);
            return true;
          }
        } catch (_) {}
        try {
          const ta = targetDoc.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', 'readonly');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;outline:0;opacity:0;pointer-events:none;font-size:16px;';
          targetDoc.body.appendChild(ta);
          try {
            ta.focus({ preventScroll: true });
          } catch (_) {
            ta.focus();
          }
          ta.select();
          ta.setSelectionRange(0, val.length);
          const ok = targetDoc.execCommand('copy');
          ta.remove();
          if (ok) return true;
        } catch (_) {}
        return false;
      }

      async function readFromClipboard() {
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && typeof targetWin.navigator.clipboard.readText === 'function') {
            const txt = await targetWin.navigator.clipboard.readText();
            return typeof txt === 'string' ? txt.trim() : null;
          }
        } catch (_) {}
        try {
          if (navigator && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
            const txt = await navigator.clipboard.readText();
            return typeof txt === 'string' ? txt.trim() : null;
          }
        } catch (_) {}
        return null;
      }

      const MediaSwapStore = {
        _db: null,
        _init() {
          return new Promise((resolve, reject) => {
            if (isNukingDB) return reject('Nuking');
            if (this._db) return resolve(this._db);
            const req = idb.open(DB_NAME, 1);
            req.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains(STORE_OVERRIDES)) db.createObjectStore(STORE_OVERRIDES);
              if (!db.objectStoreNames.contains(STORE_PRESETS)) db.createObjectStore(STORE_PRESETS);
            };
            req.onsuccess = (e) => {
              this._db = e.target.result;
              resolve(this._db);
            };
            req.onerror = () => reject('DB Init Fail');
          });
        },
        async loadForScope(scopeName) {
          if (isNukingDB) return {};
          if (overridesCache.has(scopeName)) {
            return { ...overridesCache.get(scopeName) };
          }
          try {
            const db = await this._init();
            const res = await new Promise((resolve) => {
              const tx = db.transaction(STORE_OVERRIDES, 'readonly');
              const req = tx.objectStore(STORE_OVERRIDES).get(scopeName);
              req.onsuccess = () => resolve(req.result || {});
              req.onerror = () => resolve({});
            });
            overridesCache.set(scopeName, { ...res });
            return res;
          } catch (_) {
            return {};
          }
        },
        async saveForScope(scopeName, data) {
          if (isNukingDB) return;
          const copy = { ...(data || {}) };
          overridesCache.set(scopeName, copy);
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_OVERRIDES, 'readwrite');
            tx.objectStore(STORE_OVERRIDES).put(copy, scopeName);
            tx.oncomplete = () => resolve();
          });
        },
        async loadPresets(scopeName) {
          if (isNukingDB) return [];
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_PRESETS, 'readonly');
              const req = tx.objectStore(STORE_PRESETS).get(scopeName);
              req.onsuccess = () => resolve(req.result || []);
              req.onerror = () => resolve([]);
            });
          } catch (_) {
            return [];
          }
        },
        async savePresets(scopeName, presetsArray) {
          if (isNukingDB) return;
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_PRESETS, 'readwrite');
            tx.objectStore(STORE_PRESETS).put(presetsArray, scopeName);
            tx.oncomplete = () => resolve();
          });
        },
        async clearAllDatabase() {
          isNukingDB = true;
          overridesCache.clear();
          if (this._db) {
            this._db.close();
            this._db = null;
          }
          return new Promise((resolve, reject) => {
            const req = idb.deleteDatabase(DB_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject();
            req.onblocked = () => resolve();
          });
        },
        async getAllScopeStats() {
          if (isNukingDB) return [];
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction([STORE_OVERRIDES, STORE_PRESETS], 'readonly');
              const oStore = tx.objectStore(STORE_OVERRIDES);
              const pStore = tx.objectStore(STORE_PRESETS);

              const oKeys = oStore.getAllKeys();
              const oVals = oStore.getAll();
              const pKeys = pStore.getAllKeys();

              tx.oncomplete = () => {
                const statsMap = new Map();
                const keys1 = oKeys.result || [];
                const vals1 = oVals.result || [];

                for (let i = 0; i < keys1.length; i++) {
                  let size = 0;
                  const data = vals1[i];
                  if (data) {
                    Object.keys(data).forEach((k) => {
                      size += parseFloat(getSizeMB(data[k]));
                    });
                  }
                  statsMap.set(keys1[i], size);
                }

                const keys2 = pKeys.result || [];
                for (let i = 0; i < keys2.length; i++) {
                  if (!statsMap.has(keys2[i])) statsMap.set(keys2[i], 0);
                }

                const result = [];
                statsMap.forEach((size, scopeKey) => {
                  result.push({ scopeKey, sizeMB: size.toFixed(2) });
                });
                resolve(result);
              };
            });
          } catch (_) {
            return [];
          }
        },
        async deleteScopeData(scopeName) {
          if (isNukingDB) return;
          overridesCache.delete(scopeName);
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction([STORE_OVERRIDES, STORE_PRESETS], 'readwrite');
            tx.objectStore(STORE_OVERRIDES).delete(scopeName);
            tx.objectStore(STORE_PRESETS).delete(scopeName);
            tx.oncomplete = () => resolve();
          });
        },
      };

      function getCandidateContexts() {
        const wins = [];
        const docs = [];
        const addWin = (w) => {
          if (!w || wins.includes(w)) return;
          try {
            if (w.document) {
              wins.push(w);
              if (!docs.includes(w.document)) docs.push(w.document);
              const frames = w.document.querySelectorAll('iframe');
              for (let i = 0; i < frames.length; i++) {
                try {
                  if (frames[i].contentWindow) addWin(frames[i].contentWindow);
                } catch (_) {}
              }
            }
          } catch (_) {}
        };
        addWin(targetWin);
        addWin(window);
        try { addWin(window.parent); } catch (_) {}
        try { addWin(window.top); } catch (_) {}
        return { wins, docs };
      }

      function getCurrentScopeName() {
        const { wins, docs } = getCandidateContexts();
        for (const d of docs) {
          const el = d.getElementById('themes') || d.getElementById('theme');
          if (el && el.value) return el.value.replace(/\.(css|less)$/i, '');
          const linkEl = d.querySelector('link[href*="/themes/"]');
          if (linkEl) {
            const href = linkEl.getAttribute('href') || '';
            const match = href.match(/\/themes\/([^./?#]+)/);
            if (match && match[1]) return decodeURIComponent(match[1]);
          }
        }
        const st = typeof ctx === 'function' ? ctx() : null;
        if (st && st.powerUserSettings && st.powerUserSettings.theme) {
          return String(st.powerUserSettings.theme).replace(/\.(css|less)$/i, '');
        }
        for (const w of wins) {
          try {
            if (w.power_user && w.power_user.theme) {
              return String(w.power_user.theme).replace(/\.(css|less)$/i, '');
            }
            if (w.settings && w.settings.visual_theme) {
              return String(w.settings.visual_theme).replace(/\.(css|less)$/i, '');
            }
          } catch (_) {}
        }
        return 'Default_Scope';
      }

      function getAllCustomCssTextareas() {
        const { docs } = getCandidateContexts();
        const list = [];
        const selectors = [
          '#CustomCSS',
          '#custom_css',
          '#CustomCSS-textAreaBlock textarea',
          'textarea[data-for="CustomCSS"]',
        ];
        for (const d of docs) {
          for (const sel of selectors) {
            d.querySelectorAll(sel).forEach((el) => {
              if (el && !list.includes(el)) list.push(el);
            });
          }
        }
        return list;
      }

      function getPrimaryWritableCssEl() {
        const list = getAllCustomCssTextareas();
        if (list.length === 0) return null;
        let best = list[0];
        let bestLen = (best.value || '').length;
        for (let i = 1; i < list.length; i++) {
          const len = (list[i].value || '').length;
          if (len > bestLen) {
            best = list[i];
            bestLen = len;
          }
        }
        return best;
      }

      function readCssText() {
        const taEl = getPrimaryWritableCssEl();
        if (taEl && typeof taEl.value === 'string' && taEl.value.trim().length > 0) {
          return taEl.value;
        }

        const { wins, docs } = getCandidateContexts();
        for (const w of wins) {
          try {
            if (w.power_user && typeof w.power_user.custom_css === 'string' && w.power_user.custom_css.trim().length > 0) {
              if (taEl && !taEl.value) taEl.value = w.power_user.custom_css;
              return w.power_user.custom_css;
            }
            if (w.SillyTavern && typeof w.SillyTavern.getContext === 'function') {
              const sctx = w.SillyTavern.getContext();
              if (sctx && sctx.powerUserSettings && typeof sctx.powerUserSettings.custom_css === 'string' && sctx.powerUserSettings.custom_css.trim().length > 0) {
                if (taEl && !taEl.value) taEl.value = sctx.powerUserSettings.custom_css;
                return sctx.powerUserSettings.custom_css;
              }
            }
          } catch (_) {}
        }

        const st = typeof ctx === 'function' ? ctx() : null;
        if (st && st.powerUserSettings && typeof st.powerUserSettings.custom_css === 'string' && st.powerUserSettings.custom_css.trim().length > 0) {
          if (taEl && !taEl.value) taEl.value = st.powerUserSettings.custom_css;
          return st.powerUserSettings.custom_css;
        }

        for (const d of docs) {
          const customStyleEl = d.getElementById('custom-style');
          if (customStyleEl && customStyleEl.textContent && customStyleEl.textContent.trim().length > 0) {
            return customStyleEl.textContent;
          }
        }

        return taEl ? taEl.value || '' : '';
      }

      let applyTimer = null;
      function scheduleApplyOverrides() {
        if (isNukingDB) return;
        clearTimeout(applyTimer);
        applyTimer = targetWin.setTimeout(applyInjectedOverrides, 280);
      }

      function writeCssText(newCss) {
        cachedCssSource = null;
        let wrote = false;
        const tas = getAllCustomCssTextareas();
        for (const taEl of tas) {
          taEl.value = newCss;
          const ownerWin = taEl.ownerDocument ? taEl.ownerDocument.defaultView : targetWin;
          if (ownerWin && ownerWin.$) {
            ownerWin.$(taEl).trigger('input');
          } else {
            taEl.dispatchEvent(new Event('input', { bubbles: true }));
          }
          wrote = true;
        }
        const { wins, docs } = getCandidateContexts();
        for (const w of wins) {
          try {
            if (w.power_user && typeof w.power_user.custom_css === 'string') {
              w.power_user.custom_css = newCss;
              wrote = true;
            }
          } catch (_) {}
        }
        for (const d of docs) {
          const customStyleEl = d.getElementById('custom-style');
          if (customStyleEl) customStyleEl.textContent = newCss;
        }
        if (wrote) scheduleApplyOverrides();
        return wrote;
      }

      // 100% 复刻原版 v5.0 的正则与过滤逻辑，确保扫描结果项数完全一致（26项）
      function extractCSSUrls() {
        const cssText = readCssText();
        if (!cssText) return [];
        if (cssText === cachedCssSource) return cachedParsedUrls.slice();

        const cleanCssText = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
        const resultsMap = new Map();

        const urlRegex = /url\(\s*['"]?(.*?)['"]?\s*\)/gi;
        let match;
        const fontExtensions = /\.(woff|woff2|ttf|otf|eot|css)(\?|$)/i;
        const fontKeywords = ['font', 'googleapis', 'gstatic'];

        while ((match = urlRegex.exec(cleanCssText)) !== null) {
          const urlMatch = match[1];
          if (!urlMatch || urlMatch.trim() === '') continue;
          if (fontExtensions.test(urlMatch)) continue;
          if (fontKeywords.some((kw) => urlMatch.includes(kw))) continue;

          const textBefore = cleanCssText.substring(0, match.index);
          if (textBefore.trim().endsWith('@import')) continue;

          const lineStart = Math.max(textBefore.lastIndexOf('\n'), textBefore.lastIndexOf(';'), textBefore.lastIndexOf('{'));
          const declPrefix = textBefore.slice(lineStart + 1).trim();
          const varMatch = declPrefix.match(/^(--[^\s:;{}()]+)\s*:/);
          const cssVar = varMatch ? varMatch[1] : '';

          const lastOpenBrace = textBefore.lastIndexOf('{');
          let selector = '未知区域';
          let commentHint = '';

          if (lastOpenBrace !== -1) {
            const selectorSearchArea = textBefore.substring(0, lastOpenBrace);
            const prevCloseBrace = selectorSearchArea.lastIndexOf('}');
            const prevOpenBrace = selectorSearchArea.lastIndexOf('{');
            const boundary = Math.max(prevCloseBrace, prevOpenBrace);
            const selectorText = selectorSearchArea.substring(boundary + 1).replace(/\s+/g, ' ').trim();
            if (selectorText) selector = selectorText;

            const approxPos = cssText.indexOf(urlMatch);
            if (approxPos > 0) {
              const rawBefore = cssText.slice(0, approxPos);
              const rawOpenBrace = rawBefore.lastIndexOf('{');
              if (rawOpenBrace !== -1) {
                const rawSelectorBlock = rawBefore.slice(0, rawOpenBrace);
                const rawBoundary = Math.max(rawSelectorBlock.lastIndexOf('}'), rawSelectorBlock.lastIndexOf('{'));
                const rawHeader = rawSelectorBlock.slice(rawBoundary + 1);
                const commentMatch = rawHeader.match(/\/\*\s*([\s\S]*?)\s*\*\//);
                if (commentMatch && commentMatch[1]) {
                  const hint = commentMatch[1].replace(/^[=\-\s*]+|[=\-\s*]+$/g, '').replace(/\s+/g, ' ').trim();
                  if (hint && hint.length <= 24 && !hint.includes('====')) {
                    commentHint = hint;
                  }
                }
              }
            }
          }

          if (!resultsMap.has(urlMatch)) {
            resultsMap.set(urlMatch, { currentUrl: urlMatch, selectors: [], cssVars: [], hints: [] });
          }
          const entry = resultsMap.get(urlMatch);
          if (cssVar && !entry.cssVars.includes(cssVar)) entry.cssVars.push(cssVar);
          if (selector && !entry.selectors.includes(selector)) entry.selectors.push(selector);
          if (commentHint && !entry.hints.includes(commentHint)) entry.hints.push(commentHint);
        }

        cachedCssSource = cssText;
        cachedParsedUrls = Array.from(resultsMap.values());
        return cachedParsedUrls.slice();
      }

      function replaceExactCssUrl(cssText, targetUrl, newUrl) {
        const escapedUrl = escapeRegExp(targetUrl);
        const safeQuote = newUrl.includes("'") ? '"' : "'";
        const regex = new RegExp(`url\\(\\s*['"]?${escapedUrl}['"]?\\s*\\)`, 'g');
        return cssText.replace(regex, `url(${safeQuote}${newUrl}${safeQuote})`);
      }

      async function captureSnapshot(scopeName, label) {
        const cssText = readCssText();
        const originMap = getScopeOriginMap(scopeName);
        const overrides = await MediaSwapStore.loadForScope(scopeName);
        return {
          cssText,
          originMap,
          overrides: { ...overrides },
          label: label || '操作',
        };
      }

      async function pushUndoState(scopeName, label) {
        const hist = getScopeHistory(scopeName);
        const snap = await captureSnapshot(scopeName, label);
        hist.undo.push(snap);
        if (hist.undo.length > MAX_HISTORY_STEPS) hist.undo.shift();
        hist.redo = [];
      }

      async function restoreSnapshot(scopeName, snap) {
        if (!snap) return;
        if (readCssText() !== snap.cssText) {
          writeCssText(snap.cssText);
        }
        setScopeOriginMap(scopeName, snap.originMap || {});
        await MediaSwapStore.saveForScope(scopeName, { ...(snap.overrides || {}) });
        await applyInjectedOverrides();
      }

      function ensureOverrideStyleAtHeadEnd(styleEl) {
        if (!styleEl || !targetDoc.head) return;
        if (targetDoc.head.lastElementChild !== styleEl) {
          targetDoc.head.appendChild(styleEl);
        }
      }

      async function applyInjectedOverrides() {
        if (isNukingDB) return;
        const currentScope = getCurrentScopeName();
        const overrides = await MediaSwapStore.loadForScope(currentScope);
        const overrideKeys = Object.keys(overrides);

        if (overrideKeys.length === 0) {
          const existing = targetDoc.getElementById(INJECT_STYLE_ID);
          if (existing) existing.remove();
          lastInjectedCss = '';
          return;
        }

        const originalCss = readCssText();
        if (!originalCss) return;

        let clonedCss = originalCss;
        let rootVars = ':root {\n';
        let varIndex = 0;
        let hasChanges = false;

        overrideKeys.forEach((oldUrl) => {
          if (originalCss.includes(oldUrl)) {
            const { raw } = unwrapOverrideEntry(overrides[oldUrl]);
            if (!raw) return;
            hasChanges = true;
            const varName = `--ms-swap-img-${varIndex++}`;
            const injectUrl = isBlobOrFile(raw) ? getFullBlobUrl(raw) : raw;

            rootVars += `    ${varName}: url('${injectUrl}') !important;\n`;
            const escapedUrl = escapeRegExp(oldUrl);
            const regex = new RegExp(`url\\(\\s*['"]?${escapedUrl}['"]?\\s*\\)`, 'g');
            clonedCss = clonedCss.replace(regex, `var(${varName})`);
          }
        });
        rootVars += '}\n\n';

        if (!hasChanges || isNukingDB) {
          const existing = targetDoc.getElementById(INJECT_STYLE_ID);
          if (existing) existing.remove();
          lastInjectedCss = '';
          return;
        }

        const finalCss = `/* USB Media Swapper Injection */\n${rootVars}${clonedCss}`;
        let styleEl = targetDoc.getElementById(INJECT_STYLE_ID);
        if (finalCss === lastInjectedCss && styleEl) {
          ensureOverrideStyleAtHeadEnd(styleEl);
          return;
        }

        if (!styleEl) {
          styleEl = targetDoc.createElement('style');
          styleEl.id = INJECT_STYLE_ID;
        }
        styleEl.textContent = finalCss;
        (targetDoc.head || targetDoc.documentElement).appendChild(styleEl);
        lastInjectedCss = finalCss;
      }

      registerStyle(
        'usb-media-swapper',
        `
        .usb-ms-wrap {
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 9px;
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .usb-ms-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-radius: 10px;
          background: rgba(127, 127, 127, 0.08);
        }
        .usb-ms-scope {
          font-size: 12px;
          font-weight: 600;
          opacity: 0.88;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
          min-width: 0;
        }
        .usb-ms-head-btns {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }
        .usb-ms-dev-btn {
          padding: 4px 8px;
          border-radius: 7px;
          border: 1px solid rgba(127, 127, 127, 0.25);
          background: transparent;
          color: inherit;
          font-size: 11px;
          cursor: pointer;
          white-space: nowrap;
        }
        .usb-ms-dev-btn.is-active {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          color: #ffffff;
          border-color: transparent;
        }

        .usb-ms-toolbar {
          display: flex;
          gap: 5px;
          flex-wrap: nowrap;
        }
        .usb-ms-toolbar .dlb-btn {
          flex: 1;
          min-width: 0;
          padding: 6px 4px;
          font-size: 11.5px;
          justify-content: center;
          white-space: nowrap;
        }
        .usb-ms-toolbar .dlb-btn.is-active {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          color: #ffffff;
          border-color: transparent;
        }
        .usb-ms-toolbar .dlb-btn.is-disabled {
          opacity: 0.4;
          pointer-events: none;
        }

        .usb-ms-webp-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 9px;
          background: rgba(127, 127, 127, 0.06);
          border: 1px solid rgba(127, 127, 127, 0.14);
          font-size: 11.5px;
        }
        .usb-ms-webp-bar.is-hidden { display: none; }
        .usb-ms-webp-info {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          flex: 1;
        }
        .usb-ms-webp-title { font-weight: 600; white-space: nowrap; }
        .usb-ms-webp-hint { font-size: 11px; opacity: 0.65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch {
          width: 34px !important; height: 18px !important; min-width: 34px !important; max-width: 34px !important;
          appearance: none !important; -webkit-appearance: none !important;
          background: #9ca3af !important; border-radius: 999px !important; position: relative !important; cursor: pointer !important;
          flex-shrink: 0 !important; border: none !important; outline: none !important; margin: 0 !important; padding: 0 !important;
          box-shadow: none !important; transition: background-color 0.15s ease;
        }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch::before { content: none !important; display: none !important; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch::after {
          content: "" !important; position: absolute !important; top: 2px !important; left: 2px !important;
          width: 14px !important; height: 14px !important; border-radius: 50% !important; background: #ffffff !important;
          transition: transform 0.15s ease;
        }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch:checked { background: var(--SmartThemeQuoteColor, #3b82f6) !important; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch:checked::after { transform: translateX(16px) !important; }

        .usb-ms-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .usb-ms-item {
          display: flex;
          flex-wrap: wrap;
          padding: 10px;
          border-radius: 12px;
          border: 1px solid rgba(127, 127, 127, 0.2);
          background: rgba(127, 127, 127, 0.04);
          gap: 9px;
          align-items: flex-start;
        }
        .usb-ms-item.is-overridden {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
          background: rgba(127, 127, 127, 0.07);
        }
        .usb-ms-item.is-just-updated {
          border-color: #3b82f6;
          box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.22);
        }
        .usb-ms-preview {
          width: 68px;
          height: 68px;
          flex-shrink: 0;
          border-radius: 9px;
          background: rgba(0, 0, 0, 0.08);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(127, 127, 127, 0.18);
          position: relative;
        }
        .usb-ms-preview img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          position: absolute;
          top: 0;
          left: 0;
        }
        .usb-ms-fallback {
          font-size: 20px;
          opacity: 0.4;
          z-index: 1;
          display: none;
        }
        .usb-ms-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .usb-ms-head-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 6px;
        }
        .usb-ms-selector {
          font-weight: 700;
          font-size: 12.5px;
          color: var(--SmartThemeQuoteColor, #2563eb);
          word-wrap: break-word;
          line-height: 1.3;
          flex: 1;
          min-width: 0;
        }
        .usb-ms-hint-pill {
          display: inline-block;
          padding: 1px 5px;
          margin-right: 4px;
          border-radius: 4px;
          background: rgba(59, 130, 246, 0.15);
          color: var(--SmartThemeQuoteColor, #2563eb);
          font-size: 11px;
          font-weight: 700;
        }
        .usb-ms-svg-pill {
          display: inline-block;
          padding: 1px 5px;
          margin-right: 4px;
          border-radius: 4px;
          background: rgba(16, 185, 129, 0.18);
          color: #059669;
          font-size: 10.5px;
          font-weight: 700;
        }
        .usb-ms-card-webp {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          padding: 2px 5px;
          border-radius: 5px;
          font-size: 11px;
          font-weight: 600;
          border: 1px solid rgba(127, 127, 127, 0.25);
          cursor: pointer;
          user-select: none;
          white-space: nowrap;
        }
        .usb-ms-card-webp input[type="checkbox"] {
          width: 12px !important;
          height: 12px !important;
          min-width: 12px !important;
          margin: 0 !important;
          cursor: pointer !important;
        }

        .usb-ms-meta-row {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: wrap;
        }
        .usb-ms-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 1px 6px;
          background: var(--SmartThemeQuoteColor, #3b82f6);
          color: #ffffff;
          border-radius: 5px;
          font-size: 10.5px;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .usb-ms-badge.is-css { background: #2563eb; }
        .usb-ms-badge.is-webp { background: #0f766e; }
        .usb-ms-sub {
          font-size: 11px;
          opacity: 0.68;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-family: monospace;
          flex: 1;
          min-width: 0;
        }

        .usb-ms-local-actions {
          display: flex;
          gap: 6px;
          width: 100%;
          margin-top: 1px;
        }
        .usb-ms-local-actions .dlb-btn {
          flex: 1;
          padding: 5px 6px;
          font-size: 11.5px;
          justify-content: center;
        }

        .usb-ms-link-box {
          flex-basis: 100%;
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .usb-ms-orig-link-row {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 5px 7px;
          border-radius: 7px;
          background: rgba(127, 127, 127, 0.08);
          border: 1px solid rgba(127, 127, 127, 0.16);
          box-sizing: border-box;
        }
        .usb-ms-link-tag {
          font-size: 10.5px;
          font-weight: 600;
          padding: 1px 5px;
          border-radius: 4px;
          background: rgba(127, 127, 127, 0.22);
          flex-shrink: 0;
          white-space: nowrap;
        }
        .usb-ms-link-tag.is-new {
          background: rgba(37, 99, 235, 0.2);
          color: var(--SmartThemeQuoteColor, #2563eb);
        }
        .usb-ms-orig-link-text {
          flex: 1;
          min-width: 0;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 11px;
          opacity: 0.85;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          user-select: all;
        }
        .usb-ms-mini-btn {
          flex-shrink: 0;
          padding: 3px 7px;
          border-radius: 5px;
          border: 1px solid rgba(127, 127, 127, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: inherit;
          cursor: pointer;
          font-size: 11px;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          white-space: nowrap;
        }
        .usb-ms-mini-btn:hover {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
          color: var(--SmartThemeQuoteColor, #3b82f6);
        }
        .usb-ms-mini-btn.is-restore:hover {
          border-color: #dc2626;
          color: #dc2626;
        }

        .usb-ms-url-replace-row {
          display: flex;
          align-items: center;
          gap: 5px;
          width: 100%;
        }
        .usb-ms-wrap input[type="text"].usb-ms-url-input {
          flex: 1;
          min-width: 0;
          height: 30px !important;
          padding: 0 8px !important;
          border-radius: 7px !important;
          box-sizing: border-box !important;
          border: 1px solid rgba(127, 127, 127, 0.28) !important;
          background: rgba(255, 255, 255, 0.14) !important;
          color: inherit !important;
          font-size: 11.5px !important;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .usb-ms-wrap input[type="text"].usb-ms-url-input:focus {
          border-color: var(--SmartThemeQuoteColor, #3b82f6) !important;
        }
        .usb-ms-url-btn {
          height: 30px;
          padding: 0 9px;
          border-radius: 7px;
          border: 1px solid rgba(127, 127, 127, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: inherit;
          cursor: pointer;
          font-size: 11.5px;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          flex-shrink: 0;
          white-space: nowrap;
          box-sizing: border-box;
        }
        .usb-ms-url-btn:hover {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
          color: var(--SmartThemeQuoteColor, #3b82f6);
        }
        .usb-ms-url-btn.is-apply {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          border-color: transparent;
          color: #ffffff;
        }

        .usb-ms-dev-only { display: none !important; }
        .usb-ms-wrap.is-dev-mode .usb-ms-dev-only { display: flex !important; }
        .usb-ms-dev-actions-row {
          flex-basis: 100%;
          width: 100%;
          display: flex;
          gap: 6px;
        }
        .usb-ms-dev-actions-row .dlb-btn {
          flex: 1;
          padding: 5px 8px;
          font-size: 11.5px;
          justify-content: center;
        }

        .usb-ms-sub-panel {
          display: none;
          flex-direction: column;
          gap: 9px;
        }
        .usb-ms-sub-panel.is-active { display: flex; }
        .usb-ms-card {
          padding: 11px;
          border-radius: 10px;
          border: 1px solid rgba(127, 127, 127, 0.2);
          background: rgba(127, 127, 127, 0.04);
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 12px;
        }
        .usb-ms-card-title { font-weight: 700; color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-ms-stats {
          display: flex;
          justify-content: space-between;
          font-family: monospace;
          font-size: 11.5px;
          padding: 6px 8px;
          border-radius: 6px;
          background: rgba(127, 127, 127, 0.08);
        }
        .usb-ms-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid rgba(127, 127, 127, 0.18);
        }
        .usb-ms-empty {
          text-align: center;
          padding: 36px 10px;
          opacity: 0.58;
          font-size: 12.5px;
        }
      `
      );

      const isDevModeInit = storage.getItem(DEV_MODE_KEY) === 'true';
      const webpDefault = isWebpDefaultEnabled();
      let currentScope = getCurrentScopeName();

      const slotWebpMap = new Map();
      const isSlotWebpChecked = (url) => {
        if (slotWebpMap.has(url)) return Boolean(slotWebpMap.get(url));
        return isWebpDefaultEnabled();
      };

      const pane = h('div', `dlb-pane usb-ms-wrap${isDevModeInit ? ' is-dev-mode' : ''}`);
      pane.innerHTML = `
        <div class="usb-ms-head">
          <div class="usb-ms-scope">当前方案: <strong>${escapeHtml(currentScope)}</strong> (<span id="usb-ms-count">0</span>项)</div>
          <div class="usb-ms-head-btns">
            <button type="button" class="usb-ms-dev-btn ${isDevModeInit ? 'is-active' : ''}" id="usb-ms-dev-toggle" title="开启/关闭创作模式（显示下载原图/新图）">创作模式</button>
          </div>
        </div>

        <div class="usb-ms-toolbar">
          <button type="button" class="dlb-btn is-disabled" id="usb-ms-btn-undo" title="撤回上一步 (Ctrl+Z)"><span>撤回</span></button>
          <button type="button" class="dlb-btn is-disabled" id="usb-ms-btn-redo" title="重做下一步 (Ctrl+Y)"><span>重做</span></button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-presets">预设</button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-storage">清理</button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-reset-all">重置</button>
        </div>

        <div class="usb-ms-webp-bar" id="usb-ms-webp-bar">
          <div class="usb-ms-webp-info">
            <span class="usb-ms-webp-title">WebP 压缩</span>
            <span class="usb-ms-webp-hint">本地换图自动压缩（GIF 保留原图）</span>
          </div>
          <input type="checkbox" class="usb-ms-switch" id="usb-ms-webp-toggle" ${webpDefault ? 'checked' : ''} title="开启/关闭默认 WebP 压缩">
        </div>

        <div class="usb-ms-sub-panel" id="usb-ms-panel-presets"></div>
        <div class="usb-ms-sub-panel" id="usb-ms-panel-storage"></div>
        <div class="usb-ms-list" id="usb-ms-panel-main"></div>

        <input type="file" id="usb-ms-file-input" accept="image/*" style="display:none;">
      `;

      let alive = true;
      let renderToken = 0;
      let blobSeq = 0;
      const activeBlobLookup = new Map();

      const getScrollHost = () => {
        let el = pane.parentElement;
        while (el && el !== doc.body) {
          const st = (win || window).getComputedStyle(el);
          if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
            return el;
          }
          el = el.parentElement;
        }
        return pane;
      };

      const lockScrollTop = (scrollTop) => {
        const scroller = getScrollHost();
        if (!scroller || typeof scrollTop !== 'number' || scrollTop < 0) return;
        if (scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
        if (typeof (win || window).requestAnimationFrame === 'function') {
          (win || window).requestAnimationFrame(() => {
            if (alive && scroller.scrollTop !== scrollTop) {
              scroller.scrollTop = scrollTop;
            }
          });
        }
      };

      const loadCardPreviewImage = (imgEl) => {
        if (!imgEl || !alive) return;
        const blobKey = imgEl.getAttribute('data-blob-key');
        if (blobKey) {
          imgEl.removeAttribute('data-blob-key');
          const blobObj = activeBlobLookup.get(blobKey);
          if (blobObj) {
            getOrCreateBlobThumbUrl(blobObj).then((thumbUrl) => {
              if (!alive || !imgEl.isConnected) return;
              imgEl.setAttribute('data-default-src', thumbUrl);
              imgEl.src = thumbUrl;
              imgEl.style.display = '';
            });
          }
          return;
        }
        const lazySrc = imgEl.getAttribute('data-lazy-src');
        if (lazySrc) {
          imgEl.removeAttribute('data-lazy-src');
          imgEl.src = lazySrc;
        }
      };

      let lazyObserver = null;
      if (IO) {
        lazyObserver = new IO(
          (entries) => {
            for (let i = 0; i < entries.length; i++) {
              if (entries[i].isIntersecting) {
                const imgEl = entries[i].target;
                lazyObserver.unobserve(imgEl);
                loadCardPreviewImage(imgEl);
              }
            }
          },
          { rootMargin: '180px 0px', threshold: 0.01 }
        );
      }

      const observeLazyImages = (containerEl) => {
        if (!containerEl) return;
        const imgs = containerEl.querySelectorAll('img[data-lazy-src], img[data-blob-key]');
        for (let i = 0; i < imgs.length; i++) {
          if (lazyObserver) {
            lazyObserver.observe(imgs[i]);
          } else {
            loadCardPreviewImage(imgs[i]);
          }
        }
      };

      const updateUndoRedoButtons = () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        const undoBtn = pane.querySelector('#usb-ms-btn-undo');
        const redoBtn = pane.querySelector('#usb-ms-btn-redo');
        if (undoBtn) {
          undoBtn.classList.toggle('is-disabled', hist.undo.length === 0);
          undoBtn.querySelector('span').textContent = hist.undo.length > 0 ? `撤回(${hist.undo.length})` : '撤回';
        }
        if (redoBtn) {
          redoBtn.classList.toggle('is-disabled', hist.redo.length === 0);
          redoBtn.querySelector('span').textContent = hist.redo.length > 0 ? `重做(${hist.redo.length})` : '重做';
        }
      };

      const buildCardHTML = (item, overrides, originMap, flash = false, eagerImg = false) => {
        const currentUrl = item.currentUrl;
        const trackedOrigin = originMap[currentUrl];
        const isCssReplaced = Boolean(trackedOrigin && trackedOrigin !== currentUrl);
        const originalUrl = isCssReplaced ? trackedOrigin : currentUrl;

        const rawEntry = overrides[currentUrl];
        const unwrapped = unwrapOverrideEntry(rawEntry);
        const isLocalOverridden = unwrapped.raw !== null;
        const activeDisplay = isLocalOverridden ? unwrapped.raw : currentUrl;

        const isSvgData =
          !isBlobOrFile(activeDisplay) &&
          (/^data:image\/svg/i.test(String(activeDisplay)) || /\.svg(?:$|[?#])/i.test(String(activeDisplay)));

        let imgAttrHTML = '';
        let isLikelyImage = false;

        if (isBlobOrFile(activeDisplay)) {
          isLikelyImage = true;
          const bKey = `b_${++blobSeq}`;
          activeBlobLookup.set(bKey, activeDisplay);
          if (thumbCache.has(activeDisplay)) {
            const cachedThumb = escapeHtml(thumbCache.get(activeDisplay));
            imgAttrHTML = eagerImg
              ? `src="${cachedThumb}" data-default-src="${cachedThumb}" data-orig-blob-key="${bKey}"`
              : `data-lazy-src="${cachedThumb}" data-default-src="${cachedThumb}" data-orig-blob-key="${bKey}"`;
          } else {
            imgAttrHTML = `data-blob-key="${bKey}" data-orig-blob-key="${bKey}"`;
          }
        } else {
          const strSrc = String(activeDisplay || '');
          isLikelyImage = strSrc.length > 0;
          if (isLikelyImage) {
            const safeSrc = escapeHtml(strSrc);
            imgAttrHTML = eagerImg
              ? `src="${safeSrc}" data-default-src="${safeSrc}"`
              : `data-lazy-src="${safeSrc}" data-default-src="${safeSrc}"`;
          }
        }

        const imgStyle = isLikelyImage ? '' : 'display:none;';
        const iconStyle = isLikelyImage ? 'display:none;' : 'display:block;';

        const badges = [];
        if (isCssReplaced) badges.push(`<span class="usb-ms-badge is-css">新链已写入 CSS</span>`);
        if (isLocalOverridden) {
          if (unwrapped.compressed) {
            badges.push(`<span class="usb-ms-badge is-webp">本地 · WebP</span>`);
          } else {
            badges.push(`<span class="usb-ms-badge">本地 · 原图</span>`);
          }
        }
        const badgeHTML = badges.join('');

        let subMeta = item.cssVars.length ? item.cssVars.join(', ') : '';
        if (isLocalOverridden) {
          let szDesc = 'Base64';
          if (isBlobOrFile(activeDisplay)) {
            const curMB = bytesToMB(activeDisplay.size);
            const origMB = unwrapped.origSize > 0 ? bytesToMB(unwrapped.origSize) : curMB;
            szDesc = unwrapped.compressed && origMB !== curMB ? `WebP ${curMB}MB (原 ${origMB}MB)` : `${curMB}MB`;
          }
          subMeta = subMeta ? `${subMeta} · ${szDesc}` : szDesc;
        }

        const uniqueSelectors = [...new Set(item.selectors)].join(', ');
        const displaySelector = item.cssVars.length ? `${item.cssVars[0]} (${uniqueSelectors})` : uniqueSelectors;
        const hintTagHTML =
          item.hints && item.hints.length > 0 ? `<span class="usb-ms-hint-pill">${escapeHtml(item.hints[0])}</span>` : '';
        const svgTagHTML = isSvgData ? `<span class="usb-ms-svg-pill">SVG</span>` : '';

        const safeCurrentUrl = escapeHtml(currentUrl);
        const safeOriginUrl = escapeHtml(originalUrl);
        const origDisplayText =
          originalUrl.length > 36 && originalUrl.startsWith('data:image')
            ? 'Base64/SVG 数据隐藏'
            : escapeHtml(originalUrl);
        const newDisplayText =
          currentUrl.length > 36 && currentUrl.startsWith('data:image')
            ? 'Base64/SVG 数据隐藏'
            : escapeHtml(currentUrl);
        const wantWebp = isSlotWebpChecked(currentUrl);

        const actionsHTML = isLocalOverridden
          ? `
            <button type="button" class="dlb-btn usb-ms-btn-reset" data-target="${safeCurrentUrl}">清除本地图</button>
            <button type="button" class="dlb-btn is-primary usb-ms-btn-replace" data-target="${safeCurrentUrl}">换本地图</button>
          `
          : `
            <button type="button" class="dlb-btn is-primary usb-ms-btn-replace" data-target="${safeCurrentUrl}">选择本地图片</button>
          `;

        const newLinkBarHTML = isCssReplaced
          ? `
            <div class="usb-ms-orig-link-row">
              <span class="usb-ms-link-tag is-new">当前 CSS</span>
              <div class="usb-ms-orig-link-text" title="${safeCurrentUrl}">${newDisplayText}</div>
              <button type="button" class="usb-ms-mini-btn usb-ms-btn-copy-link" data-copy="${safeCurrentUrl}" title="复制当前写入 CSS 的新链接/SVG">复制新链</button>
              <button type="button" class="usb-ms-mini-btn is-restore usb-ms-btn-restore-origin" data-current="${safeCurrentUrl}" data-origin="${safeOriginUrl}" title="将 CSS 还原为原链接/SVG">恢复原链</button>
            </div>
          `
          : '';

        const devActionsRowHTML = `
          <div class="usb-ms-dev-actions-row usb-ms-dev-only">
            <button type="button" class="dlb-btn usb-ms-btn-dev-download" data-target="${safeOriginUrl}">下载原图/SVG</button>
            ${isCssReplaced ? `<button type="button" class="dlb-btn usb-ms-btn-dev-download" data-target="${safeCurrentUrl}">下载新图/SVG</button>` : ''}
          </div>
        `;

        return `
          <div class="usb-ms-item ${isLocalOverridden || isCssReplaced ? 'is-overridden' : ''} ${flash ? 'is-just-updated' : ''}" data-current-url="${safeCurrentUrl}" data-origin-url="${safeOriginUrl}">
            <div class="usb-ms-preview">
              <img ${imgAttrHTML} loading="lazy" decoding="async" referrerpolicy="no-referrer" style="${imgStyle}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';">
              <span class="usb-ms-fallback" style="${iconStyle}">🖼</span>
            </div>
            <div class="usb-ms-info">
              <div class="usb-ms-head-row">
                <div class="usb-ms-selector">${hintTagHTML}${svgTagHTML}${escapeHtml(displaySelector)}</div>
                <label class="usb-ms-card-webp" title="此项选本地图时是否启用 WebP 压缩">
                  <input type="checkbox" class="usb-ms-card-webp-ck" data-target="${safeCurrentUrl}" ${wantWebp ? 'checked' : ''}>
                  <span>WebP</span>
                </label>
              </div>
              ${badgeHTML || subMeta ? `<div class="usb-ms-meta-row">${badgeHTML}${subMeta ? `<div class="usb-ms-sub" title="${escapeHtml(subMeta)}">${escapeHtml(subMeta)}</div>` : ''}</div>` : ''}
              <div class="usb-ms-local-actions">${actionsHTML}</div>
            </div>

            <div class="usb-ms-link-box">
              <div class="usb-ms-orig-link-row">
                <span class="usb-ms-link-tag">原链</span>
                <div class="usb-ms-orig-link-text" title="${safeOriginUrl}">${origDisplayText}</div>
                <button type="button" class="usb-ms-mini-btn usb-ms-btn-copy-link" data-copy="${safeOriginUrl}" title="一键复制原链接或 SVG data URI">复制原链</button>
              </div>
              ${newLinkBarHTML}
              <div class="usb-ms-url-replace-row">
                <input type="text" class="usb-ms-url-input" placeholder="粘贴新图床链接或 data:image/svg+xml...（输入即预览）" value="${isCssReplaced ? safeCurrentUrl : ''}">
                <button type="button" class="usb-ms-url-btn usb-ms-btn-paste-url" title="从剪贴板一键粘贴链接">粘贴</button>
                <button type="button" class="usb-ms-url-btn is-apply usb-ms-btn-apply-url" data-current="${safeCurrentUrl}" title="将新链接直接写入 CSS 并保留原链可见">一键替换</button>
              </div>
            </div>
            ${devActionsRowHTML}
          </div>
        `;
      };

      const updateSingleCardInPlace = async (cardEl, targetUrl, savedScrollTop) => {
        currentScope = getCurrentScopeName();
        const scroller = getScrollHost();
        const scrollToKeep = typeof savedScrollTop === 'number' ? savedScrollTop : scroller ? scroller.scrollTop : 0;

        const overrides = await MediaSwapStore.loadForScope(currentScope);
        const originMap = getScopeOriginMap(currentScope);
        const parsedUrls = extractCSSUrls();
        const matchedItem = parsedUrls.find((it) => it.currentUrl === targetUrl);

        const currentCardCount = pane.querySelectorAll('#usb-ms-panel-main .usb-ms-item').length;
        if (!cardEl || !matchedItem || parsedUrls.length !== currentCardCount) {
          await renderMainList(true, scrollToKeep);
          return;
        }

        const temp = doc.createElement('div');
        temp.innerHTML = buildCardHTML(matchedItem, overrides, originMap, true, true).trim();
        const newCard = temp.firstElementChild;
        if (newCard && cardEl.parentNode) {
          cardEl.parentNode.replaceChild(newCard, cardEl);
          observeLazyImages(newCard);
          const pendingBlobImg = newCard.querySelector('img[data-blob-key]');
          if (pendingBlobImg) loadCardPreviewImage(pendingBlobImg);
          (win || window).setTimeout(() => {
            if (alive) newCard.classList.remove('is-just-updated');
          }, 600);
        }

        updateUndoRedoButtons();
        lockScrollTop(scrollToKeep);
      };

      const renderMainList = async (preserveScroll = true, forcedScrollTop = null) => {
        const myToken = ++renderToken;
        currentScope = getCurrentScopeName();
        const scopeStrong = pane.querySelector('.usb-ms-scope strong');
        if (scopeStrong) scopeStrong.textContent = currentScope;

        const scroller = getScrollHost();
        const prevScrollTop =
          typeof forcedScrollTop === 'number' ? forcedScrollTop : preserveScroll && scroller ? scroller.scrollTop : 0;

        const overrides = await MediaSwapStore.loadForScope(currentScope);
        if (!alive || myToken !== renderToken) return;

        const originMap = getScopeOriginMap(currentScope);
        const parsedUrls = extractCSSUrls();
        const countEl = pane.querySelector('#usb-ms-count');
        if (countEl) countEl.textContent = String(parsedUrls.length);

        const mainEl = pane.querySelector('#usb-ms-panel-main');
        if (!mainEl) return;

        activeBlobLookup.clear();

        if (parsedUrls.length === 0) {
          mainEl.innerHTML = `<div class="usb-ms-empty">当前 CSS 中未检测到任何图片 / SVG 链接</div>`;
          updateUndoRedoButtons();
          return;
        }

        let allHTML = '';
        for (let i = 0; i < parsedUrls.length; i++) {
          allHTML += buildCardHTML(parsedUrls[i], overrides, originMap, false, false);
        }
        mainEl.innerHTML = allHTML;
        observeLazyImages(mainEl);
        updateUndoRedoButtons();
        if (preserveScroll && prevScrollTop > 0) {
          lockScrollTop(prevScrollTop);
        }
      };

      const replaceCssUrlWithTracking = async (currentUrl, rawNewUrl, actionLabel = '替换链接', cardEl = null) => {
        const newUrl = String(rawNewUrl || '').trim();
        if (!newUrl) {
          notify('warning', '请输入有效的新图片链接');
          return false;
        }
        if (newUrl === currentUrl) {
          notify('info', '新链接与当前链接相同，无需替换');
          return false;
        }
        const oldCss = readCssText();
        if (!oldCss && !getPrimaryWritableCssEl()) {
          notify('error', '未找到自定义 CSS 输入框');
          return false;
        }

        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        currentScope = getCurrentScopeName();
        await pushUndoState(currentScope, actionLabel);

        const originMap = getScopeOriginMap(currentScope);
        const trueOrigin = originMap[currentUrl] || currentUrl;

        const nextCss = replaceExactCssUrl(oldCss, currentUrl, newUrl);
        writeCssText(nextCss);

        delete originMap[currentUrl];
        if (newUrl !== trueOrigin) {
          originMap[newUrl] = trueOrigin;
        } else {
          delete originMap[newUrl];
        }
        setScopeOriginMap(currentScope, originMap);

        const overrides = await MediaSwapStore.loadForScope(currentScope);
        if (overrides[currentUrl] !== undefined) {
          delete overrides[currentUrl];
          await MediaSwapStore.saveForScope(currentScope, overrides);
          await applyInjectedOverrides();
        }

        notify('success', actionLabel === '恢复原链' ? '已恢复原链接并写入 CSS' : '新链接已写入 CSS（已保留原链可见）');
        await updateSingleCardInPlace(cardEl, newUrl, prevScroll);
        return true;
      };

      const doUndo = async () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        if (!hist.undo.length) return;
        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        const prevSnap = hist.undo.pop();
        const curSnap = await captureSnapshot(currentScope, prevSnap.label);
        hist.redo.push(curSnap);
        if (hist.redo.length > MAX_HISTORY_STEPS) hist.redo.shift();
        await restoreSnapshot(currentScope, prevSnap);
        notify('info', `已撤回：${prevSnap.label}`);
        await renderMainList(true, prevScroll);
      };

      const doRedo = async () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        if (!hist.redo.length) return;
        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        const nextSnap = hist.redo.pop();
        const curSnap = await captureSnapshot(currentScope, nextSnap.label);
        hist.undo.push(curSnap);
        if (hist.undo.length > MAX_HISTORY_STEPS) hist.undo.shift();
        await restoreSnapshot(currentScope, nextSnap);
        notify('info', `已重做：${nextSnap.label}`);
        await renderMainList(true, prevScroll);
      };

      let savedMainScroll = 0;
      const switchPanel = (targetId, btnId) => {
        const targetEl = pane.querySelector(targetId);
        const isClosing = targetEl && targetEl.classList.contains('is-active');
        pane.querySelectorAll('.usb-ms-sub-panel').forEach((el) => el.classList.remove('is-active'));
        pane.querySelectorAll('#usb-ms-btn-presets, #usb-ms-btn-storage').forEach((el) => el.classList.remove('is-active'));

        const mainEl = pane.querySelector('#usb-ms-panel-main');
        const webpBar = pane.querySelector('#usb-ms-webp-bar');
        const scroller = getScrollHost();

        if (isClosing) {
          if (mainEl) mainEl.style.display = 'flex';
          if (webpBar) webpBar.classList.remove('is-hidden');
          lockScrollTop(savedMainScroll);
        } else {
          if (mainEl && mainEl.style.display !== 'none' && scroller) {
            savedMainScroll = scroller.scrollTop;
          }
          if (mainEl) mainEl.style.display = 'none';
          if (webpBar) webpBar.classList.add('is-hidden');
          if (targetEl) targetEl.classList.add('is-active');
          const btnEl = pane.querySelector(btnId);
          if (btnEl) btnEl.classList.add('is-active');
          if (scroller) scroller.scrollTop = 0;
        }
      };

      const renderPresets = async () => {
        currentScope = getCurrentScopeName();
        const presets = await MediaSwapStore.loadPresets(currentScope);
        const panel = pane.querySelector('#usb-ms-panel-presets');
        if (!panel) return;
        let html = `<button type="button" class="dlb-btn is-primary" id="usb-ms-preset-add">+ 将当前本地替换配置保存为新预设</button>`;
        if (presets.length > 0) {
          presets.forEach((p, index) => {
            html += `
              <div class="usb-ms-row">
                <span class="usb-ms-preset-apply" data-index="${index}" style="flex:1;cursor:pointer;">${escapeHtml(p.name)}</span>
                <button type="button" class="usb-ms-mini-btn usb-ms-preset-rename" data-index="${index}">重命名</button>
                <button type="button" class="usb-ms-mini-btn is-restore usb-ms-preset-del" data-index="${index}">删除</button>
              </div>
            `;
          });
        } else {
          html += `<div class="usb-ms-empty">暂无预设</div>`;
        }
        panel.innerHTML = html;
      };

      const renderStorage = async () => {
        currentScope = getCurrentScopeName();
        const parsedUrls = extractCSSUrls();
        const currentData = await MediaSwapStore.loadForScope(currentScope);
        const activeUrls = parsedUrls.map((item) => item.currentUrl);
        const zombieKeys = Object.keys(currentData).filter((key) => !activeUrls.includes(key));
        let zombieSizeMB = 0;
        zombieKeys.forEach((k) => {
          zombieSizeMB += parseFloat(getSizeMB(currentData[k]));
        });

        const allStats = await MediaSwapStore.getAllScopeStats();
        const availableScopes = [currentScope];
        const { wins, docs } = getCandidateContexts();
        for (const d of docs) {
          d.querySelectorAll('#themes option, #theme option').forEach((opt) => {
            if (opt.value) availableScopes.push(opt.value.replace(/\.(css|less)$/i, ''));
          });
        }
        for (const w of wins) {
          try {
            if (w.settings && w.settings.visual_theme) {
              availableScopes.push(String(w.settings.visual_theme).replace(/\.(css|less)$/i, ''));
            }
          } catch (_) {}
        }
        const ghostStats = allStats.filter((stat) => !availableScopes.includes(stat.scopeKey));

        let ghostHtml = `<div class="usb-ms-card"><div class="usb-ms-card-title">失效方案残留清理</div>`;
        if (ghostStats.length === 0) {
          ghostHtml += `<div style="opacity:0.6;">没有任何残留数据</div>`;
        } else {
          ghostStats.forEach((stat) => {
            ghostHtml += `
              <div class="usb-ms-row">
                <span>${escapeHtml(stat.scopeKey)} (${stat.sizeMB} MB)</span>
                <button type="button" class="usb-ms-mini-btn is-restore usb-ms-btn-del-scope" data-scope="${escapeHtml(stat.scopeKey)}">删除</button>
              </div>
            `;
          });
        }
        ghostHtml += `</div>`;

        const panel = pane.querySelector('#usb-ms-panel-storage');
        if (!panel) return;
        panel.innerHTML = `
          <div class="usb-ms-card">
            <div class="usb-ms-card-title">当前方案失效缓存清理</div>
            <div class="usb-ms-stats">
              <span>失效缓存: <strong>${zombieKeys.length}</strong> 个</span>
              <span>占用: <strong>${zombieSizeMB.toFixed(2)} MB</strong></span>
            </div>
            <button type="button" class="dlb-btn is-primary" id="usb-ms-action-clean-zombies" ${zombieKeys.length === 0 ? 'disabled' : ''}>
              ${zombieKeys.length > 0 ? '一键清理冗余数据' : '目前很干净，无需清理'}
            </button>
          </div>
          ${ghostHtml}
          <div class="usb-ms-card">
            <div class="usb-ms-card-title" style="color:#dc2626;">终极重置数据库</div>
            <button type="button" class="dlb-btn" id="usb-ms-action-nuke-db">清空全部插件数据库</button>
          </div>
        `;
      };

      let previewTimer = null;
      let currentTargetUrl = '';
      let currentTargetCard = null;
      let scrollBeforeFilePick = 0;

      pane.addEventListener('click', async (e) => {
        const target = e.target;

        const devBtn = target.closest('#usb-ms-dev-toggle');
        if (devBtn) {
          const active = pane.classList.toggle('is-dev-mode');
          devBtn.classList.toggle('is-active', active);
          storage.setItem(DEV_MODE_KEY, active ? 'true' : 'false');
          return;
        }

        if (target.closest('#usb-ms-btn-undo')) {
          await doUndo();
          return;
        }
        if (target.closest('#usb-ms-btn-redo')) {
          await doRedo();
          return;
        }

        if (target.closest('#usb-ms-btn-presets')) {
          await renderPresets();
          switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets');
          return;
        }
        if (target.closest('#usb-ms-btn-storage')) {
          await renderStorage();
          switchPanel('#usb-ms-panel-storage', '#usb-ms-btn-storage');
          return;
        }

        if (target.closest('#usb-ms-btn-reset-all')) {
          currentScope = getCurrentScopeName();
          const scroller = getScrollHost();
          const prevScroll = scroller ? scroller.scrollTop : 0;
          if (
            safeConfirm(
              `确定要重置当前方案 (${currentScope}) 的所有图片替换吗？\n（包括还原已写入 CSS 的链接/SVG和清除本地图片，操作可撤回，且不会删除预设）`
            )
          ) {
            await pushUndoState(currentScope, '一键重置');
            const originMap = getScopeOriginMap(currentScope);
            let css = readCssText();
            if (css && Object.keys(originMap).length > 0) {
              Object.keys(originMap).forEach((curUrl) => {
                const origUrl = originMap[curUrl];
                if (origUrl && css.includes(curUrl)) {
                  css = replaceExactCssUrl(css, curUrl, origUrl);
                }
              });
              writeCssText(css);
            }
            setScopeOriginMap(currentScope, {});
            await MediaSwapStore.saveForScope(currentScope, {});
            await applyInjectedOverrides();
            notify('success', '已重置当前方案配置（可点击撤回恢复）');
            await renderMainList(true, prevScroll);
          }
          return;
        }

        const copyBtn = target.closest('.usb-ms-btn-copy-link');
        if (copyBtn) {
          e.stopPropagation();
          const url = copyBtn.getAttribute('data-copy') || '';
          const ok = await copyToClipboard(url);
          if (ok) {
            const origText = copyBtn.textContent;
            copyBtn.textContent = '已复制';
            notify('success', '链接 / SVG 数据已复制到剪贴板');
            (win || window).setTimeout(() => {
              if (alive && copyBtn.isConnected) copyBtn.textContent = origText;
            }, 1200);
          } else {
            notify('error', '复制失败，请检查浏览器剪贴板权限');
          }
          return;
        }

        const pasteBtn = target.closest('.usb-ms-btn-paste-url');
        if (pasteBtn) {
          e.stopPropagation();
          const row = pasteBtn.closest('.usb-ms-url-replace-row');
          const inputEl = row ? row.querySelector('.usb-ms-url-input') : null;
          if (!inputEl) return;
          const clipText = await readFromClipboard();
          if (clipText !== null && clipText !== '') {
            inputEl.value = clipText;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            notify('success', '已粘贴链接');
          } else if (clipText === '') {
            notify('warning', '剪贴板为空');
          } else {
            inputEl.focus();
            inputEl.select();
            notify('info', '浏览器限制自动读取剪贴板，请直接按 Ctrl+V / 长按粘贴');
          }
          return;
        }

        const applyBtn = target.closest('.usb-ms-btn-apply-url');
        if (applyBtn) {
          e.stopPropagation();
          const cardEl = applyBtn.closest('.usb-ms-item');
          const row = applyBtn.closest('.usb-ms-url-replace-row');
          const currentUrl = applyBtn.getAttribute('data-current') || '';
          const newUrl = row ? (row.querySelector('.usb-ms-url-input').value || '').trim() : '';
          await replaceCssUrlWithTracking(currentUrl, newUrl, '替换链接', cardEl);
          return;
        }

        const restoreBtn = target.closest('.usb-ms-btn-restore-origin');
        if (restoreBtn) {
          e.stopPropagation();
          const cardEl = restoreBtn.closest('.usb-ms-item');
          const currentUrl = restoreBtn.getAttribute('data-current') || '';
          const originUrl = restoreBtn.getAttribute('data-origin') || '';
          await replaceCssUrlWithTracking(currentUrl, originUrl, '恢复原链', cardEl);
          return;
        }

        const replaceLocalBtn = target.closest('.usb-ms-btn-replace');
        if (replaceLocalBtn) {
          currentTargetUrl = replaceLocalBtn.getAttribute('data-target') || '';
          currentTargetCard = replaceLocalBtn.closest('.usb-ms-item');
          const scroller = getScrollHost();
          scrollBeforeFilePick = scroller ? scroller.scrollTop : 0;
          const fileEl = pane.querySelector('#usb-ms-file-input');
          if (fileEl) fileEl.click();
          return;
        }

        const resetLocalBtn = target.closest('.usb-ms-btn-reset');
        if (resetLocalBtn) {
          const cardEl = resetLocalBtn.closest('.usb-ms-item');
          const targetUrl = resetLocalBtn.getAttribute('data-target') || '';
          const scroller = getScrollHost();
          const prevScroll = scroller ? scroller.scrollTop : 0;
          const scopeName = getCurrentScopeName();
          const data = await MediaSwapStore.loadForScope(scopeName);
          if (data[targetUrl]) {
            await pushUndoState(scopeName, '清除本地图片');
            delete data[targetUrl];
            await MediaSwapStore.saveForScope(scopeName, data);
            await applyInjectedOverrides();
            notify('success', '已清除本地图覆写');
            await updateSingleCardInPlace(cardEl, targetUrl, prevScroll);
          }
          return;
        }

        const dlBtn = target.closest('.usb-ms-btn-dev-download');
        if (dlBtn) {
          const url = dlBtn.getAttribute('data-target') || '';
          if (!url) return;
          if (url.startsWith('data:')) {
            try {
              const link = targetDoc.createElement('a');
              link.href = url;
              const isSvg = /^data:image\/svg/i.test(url);
              link.download = isSvg ? 'icon_asset.svg' : 'image_asset.png';
              targetDoc.body.appendChild(link);
              link.click();
              targetDoc.body.removeChild(link);
            } catch (_) {
              notify('warning', '该内嵌数据无法直接触发下载');
            }
            return;
          }
          try {
            const response = await (targetWin.fetch || fetch)(url);
            if (!response.ok) throw new Error('Fetch failed');
            const blob = await response.blob();
            const link = targetDoc.createElement('a');
            link.href = urlApi.createObjectURL(blob);
            link.download = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'image_asset.png';
            targetDoc.body.appendChild(link);
            link.click();
            targetDoc.body.removeChild(link);
            urlApi.revokeObjectURL(link.href);
          } catch (_) {
            const link = targetDoc.createElement('a');
            link.href = url;
            link.download = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'image_asset.png';
            link.target = '_blank';
            targetDoc.body.appendChild(link);
            link.click();
            targetDoc.body.removeChild(link);
          }
          return;
        }

        if (target.closest('#usb-ms-preset-add')) {
          const name = safePrompt('请输入预设名称:');
          if (name && name.trim()) {
            currentScope = getCurrentScopeName();
            const data = await MediaSwapStore.loadForScope(currentScope);
            const presets = await MediaSwapStore.loadPresets(currentScope);
            presets.push({ name: name.trim(), data });
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
            notify('success', '预设保存成功');
          }
          return;
        }

        const presetApply = target.closest('.usb-ms-preset-apply');
        if (presetApply) {
          const index = Number(presetApply.getAttribute('data-index'));
          currentScope = getCurrentScopeName();
          const presets = await MediaSwapStore.loadPresets(currentScope);
          if (presets[index] && safeConfirm(`应用预设 "${presets[index].name}"？\n当前未保存的本地图修改将被覆盖。`)) {
            await pushUndoState(currentScope, `应用预设 ${presets[index].name}`);
            await MediaSwapStore.saveForScope(currentScope, presets[index].data);
            await applyInjectedOverrides();
            notify('success', '预设应用成功');
            switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets');
            await renderMainList(true, savedMainScroll);
          }
          return;
        }

        const presetRename = target.closest('.usb-ms-preset-rename');
        if (presetRename) {
          const index = Number(presetRename.getAttribute('data-index'));
          currentScope = getCurrentScopeName();
          const presets = await MediaSwapStore.loadPresets(currentScope);
          const newName = safePrompt('重命名预设:', presets[index].name);
          if (newName && newName.trim()) {
            presets[index].name = newName.trim();
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
          }
          return;
        }

        const presetDel = target.closest('.usb-ms-preset-del');
        if (presetDel) {
          const index = Number(presetDel.getAttribute('data-index'));
          if (safeConfirm('删除预设？')) {
            currentScope = getCurrentScopeName();
            const presets = await MediaSwapStore.loadPresets(currentScope);
            presets.splice(index, 1);
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
          }
          return;
        }

        if (target.closest('#usb-ms-action-clean-zombies')) {
          currentScope = getCurrentScopeName();
          const parsedUrls = extractCSSUrls();
          const currentData = await MediaSwapStore.loadForScope(currentScope);
          const activeUrls = parsedUrls.map((item) => item.currentUrl);
          const zombieKeys = Object.keys(currentData).filter((key) => !activeUrls.includes(key));
          let zombieSizeMB = 0;
          zombieKeys.forEach((k) => {
            zombieSizeMB += parseFloat(getSizeMB(currentData[k]));
            delete currentData[k];
          });
          await MediaSwapStore.saveForScope(currentScope, currentData);
          blobCache.forEach((url) => urlApi.revokeObjectURL(url));
          blobCache.clear();
          thumbUrlsToRevoke.forEach((url) => urlApi.revokeObjectURL(url));
          thumbUrlsToRevoke.clear();
          lastInjectedCss = '';
          await applyInjectedOverrides();
          notify('success', `成功释放 ${zombieSizeMB.toFixed(2)} MB 空间！`);
          await renderStorage();
          return;
        }

        const delScopeBtn = target.closest('.usb-ms-btn-del-scope');
        if (delScopeBtn) {
          const scopeToDel = delScopeBtn.getAttribute('data-scope');
          if (safeConfirm(`确定要彻底删除残留方案 "${scopeToDel}" 的所有替换数据和预设吗？\n该操作不可逆！`)) {
            await MediaSwapStore.deleteScopeData(scopeToDel);
            setScopeOriginMap(scopeToDel, {});
            notify('success', `已清理 ${scopeToDel} 的残留数据`);
            await renderStorage();
          }
          return;
        }

        if (target.closest('#usb-ms-action-nuke-db')) {
          if (safeConfirm('您正在尝试清空整个插件数据库！\n您的所有配置都会被永久删除。\n\n确定要继续吗？')) {
            if (safePrompt('为防止误触，请输入大写字母 YES 确认执行:') === 'YES') {
              await MediaSwapStore.clearAllDatabase();
              saveAllOriginMaps({});
              historyByScope.clear();
              blobCache.forEach((url) => urlApi.revokeObjectURL(url));
              blobCache.clear();
              thumbUrlsToRevoke.forEach((url) => urlApi.revokeObjectURL(url));
              thumbUrlsToRevoke.clear();
              isNukingDB = false;
              lastInjectedCss = '';
              notify('success', '数据库已清空');
              const st = targetDoc.getElementById(INJECT_STYLE_ID);
              if (st) st.remove();
              switchPanel('#usb-ms-panel-storage', '#usb-ms-btn-storage');
              await renderMainList(false);
            }
          }
        }
      });

      pane.addEventListener('input', (e) => {
        const inputEl = e.target.closest('.usb-ms-url-input');
        if (!inputEl) return;
        const itemEl = inputEl.closest('.usb-ms-item');
        const imgEl = itemEl ? itemEl.querySelector('.usb-ms-preview img') : null;
        const iconEl = itemEl ? itemEl.querySelector('.usb-ms-fallback') : null;
        const val = (inputEl.value || '').trim();
        clearTimeout(previewTimer);
        previewTimer = (win || window).setTimeout(() => {
          if (!alive || !imgEl) return;
          if (/^(https?:\/\/|data:image\/|\/|\.\/)/i.test(val)) {
            imgEl.removeAttribute('data-lazy-src');
            imgEl.removeAttribute('data-blob-key');
            imgEl.src = val;
            imgEl.style.display = '';
            if (iconEl) iconEl.style.display = 'none';
          } else if (!val) {
            const defSrc = imgEl.getAttribute('data-default-src') || '';
            const origBlobKey = imgEl.getAttribute('data-orig-blob-key') || '';
            if (defSrc) {
              imgEl.src = defSrc;
              imgEl.style.display = '';
              if (iconEl) iconEl.style.display = 'none';
            } else if (origBlobKey) {
              imgEl.setAttribute('data-blob-key', origBlobKey);
              loadCardPreviewImage(imgEl);
            }
          }
        }, 300);
      });

      pane.addEventListener('keydown', (e) => {
        const inputEl = e.target.closest('.usb-ms-url-input');
        if (inputEl && e.key === 'Enter') {
          e.stopPropagation();
          const applyBtn = inputEl.closest('.usb-ms-url-replace-row').querySelector('.usb-ms-btn-apply-url');
          if (applyBtn) applyBtn.click();
        }
      });

      pane.addEventListener('change', async (e) => {
        const target = e.target;

        if (target.id === 'usb-ms-webp-toggle') {
          const enabled = Boolean(target.checked);
          setWebpDefaultEnabled(enabled);
          slotWebpMap.clear();
          pane.querySelectorAll('.usb-ms-card-webp-ck').forEach((ck) => {
            ck.checked = enabled;
          });
          notify('info', enabled ? '已开启默认 WebP 压缩（GIF 保留原图）' : '已关闭默认 WebP 压缩（本地换图将保存原图）');
          return;
        }

        if (target.classList.contains('usb-ms-card-webp-ck')) {
          const targetUrl = target.getAttribute('data-target') || '';
          if (targetUrl) slotWebpMap.set(targetUrl, Boolean(target.checked));
          return;
        }

        if (target.id === 'usb-ms-file-input') {
          const file = target.files && target.files[0];
          if (!file) return;

          const scopeName = getCurrentScopeName();
          const wantWebp = isSlotWebpChecked(currentTargetUrl);
          const origSize = file.size || 0;
          let finalBlob = file;
          let wasCompressed = false;
          let isGif = false;

          if (wantWebp) {
            const res = await compressToWebpBlob(file, 2048, 0.86);
            finalBlob = res.blob || file;
            wasCompressed = Boolean(res.compressed);
            isGif = Boolean(res.isGif);
          }

          await pushUndoState(scopeName, wasCompressed ? '替换本地图片(WebP)' : '替换本地图片');
          const data = await MediaSwapStore.loadForScope(scopeName);
          data[currentTargetUrl] = {
            __msEntry: true,
            blob: finalBlob,
            compressed: wasCompressed,
            origSize,
          };

          await MediaSwapStore.saveForScope(scopeName, data);
          await applyInjectedOverrides();

          if (wasCompressed) {
            notify('success', `已 WebP 压缩保存（${bytesToMB(origSize)} MB → ${bytesToMB(finalBlob.size)} MB）`);
          } else if (isGif) {
            notify('success', `GIF 动图已保留原图保存（${bytesToMB(origSize)} MB）`);
          } else {
            notify('success', `本地图片已保存（${bytesToMB(finalBlob.size)} MB）`);
          }

          await updateSingleCardInPlace(currentTargetCard, currentTargetUrl, scrollBeforeFilePick);
          target.value = '';
        }
      });

      let headObserver = null;
      if (MO && targetDoc.head) {
        headObserver = new MO(() => {
          if (isNukingDB) return;
          const styleEl = targetDoc.getElementById(INJECT_STYLE_ID);
          if (styleEl && targetDoc.head.lastElementChild !== styleEl) {
            targetDoc.head.appendChild(styleEl);
          }
        });
        headObserver.observe(targetDoc.head, { childList: true });
      }

      const boundTas = new Set();
      const ensureTextareaBound = () => {
        const tas = getAllCustomCssTextareas();
        for (const ta of tas) {
          if (!boundTas.has(ta)) {
            ta.addEventListener('input', scheduleApplyOverrides);
            boundTas.add(ta);
          }
        }
      };
      ensureTextareaBound();

      let lastScopeName = getCurrentScopeName();
      let lastScannedCss = readCssText();
      const scopePollTimer = targetWin.setInterval(() => {
        if (!alive || isNukingDB || targetDoc.hidden) return;
        ensureTextareaBound();
        const nowScope = getCurrentScopeName();
        const nowCss = readCssText();
        if (nowScope !== lastScopeName || nowCss !== lastScannedCss) {
          lastScopeName = nowScope;
          lastScannedCss = nowCss;
          cachedCssSource = null;
          applyInjectedOverrides();
          renderMainList(true);
        }
      }, 1500);

      applyInjectedOverrides();
      renderMainList(false);

      return {
        pane,
        async onActivate() {
          ensureTextareaBound();
          cachedCssSource = null;
          await applyInjectedOverrides();
          await renderMainList(true);
        },
        async onRefresh() {
          ensureTextareaBound();
          cachedCssSource = null;
          const mainEl = pane.querySelector('#usb-ms-panel-main');
          if (mainEl && mainEl.style.display === 'none') {
            switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets');
          }
          await applyInjectedOverrides();
          await renderMainList(false);
          notify('info', '已重新扫描当前 CSS 素材（含 SVG 与 URL）');
        },
        destroy() {
          alive = false;
          renderToken++;
          clearInterval(scopePollTimer);
          clearTimeout(applyTimer);
          clearTimeout(previewTimer);
          if (lazyObserver) {
            try {
              lazyObserver.disconnect();
            } catch (_) {}
            lazyObserver = null;
          }
          if (headObserver) {
            try {
              headObserver.disconnect();
            } catch (_) {}
            headObserver = null;
          }
          boundTas.forEach((ta) => {
            try {
              ta.removeEventListener('input', scheduleApplyOverrides);
            } catch (_) {}
          });
          boundTas.clear();
        },
      };
    },
  });
})();

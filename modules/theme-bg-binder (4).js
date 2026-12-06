(function () {
  'use strict';
  const host = window.__USB_STUDIO_HOST__ || (window.parent && window.parent.__USB_STUDIO_HOST__);
  if (!host || typeof host.registerModule !== 'function') return;

  const DB_NAME = 'ST_Theme_BG_Binder_DB';
  const STORE_IMAGES = 'bg_images';
  const CONFIG_KEY = 'ST_Theme_BG_Binder_Config_v1';
  const DEFAULT_KEY = '__DEFAULT_GLOBAL_BG__';
  const ACTIVE_BG_STYLE_ID = 'st-theme-bg-binder-active-css';

  const blobUrlCache = new Map();

  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    return str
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
    return tag === '[object Blob]' || tag === '[object File]' || (typeof val.size === 'number' && typeof val.slice === 'function');
  }

  host.registerModule({
    id: 'theme-bg-binder',
    tabId: 'mod_theme_bg_binder',
    label: '背景',
    zhLabel: '主题背景绑定',
    version: '1.3',

    mount(api) {
      const { h, toast, registerStyle, ctx, win, doc } = api;
      const targetWin = win || (window.parent && window.parent.document ? window.parent : window);
      const targetDoc = doc || targetWin.document || document;

      const storage = targetWin.localStorage || localStorage;
      const idb = targetWin.indexedDB || indexedDB;
      const urlApi = targetWin.URL && typeof targetWin.URL.createObjectURL === 'function' ? targetWin.URL : URL;
      const MO = targetWin.MutationObserver || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);

      const notify = (msg) => {
        if (typeof toast === 'function') {
          toast(msg);
          return;
        }
        try {
          const t = targetWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
          if (t && typeof t.info === 'function') t.info(msg);
        } catch (_) {}
      };

      const safeConfirm = (msg) => {
        try {
          return typeof targetWin.confirm === 'function' ? targetWin.confirm(msg) : confirm(msg);
        } catch (_) {
          return confirm(msg);
        }
      };

      // 1. 注入侧边栏专属样式（内置折叠菜单 + 单列清晰大图列表，不再依赖外部弹窗）
      registerStyle(
        'theme-bg-binder',
        `
        .usb-bgb-wrap {
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .usb-bgb-status {
          padding: 8px 10px;
          border-radius: 10px;
          background: rgba(127, 127, 127, 0.08);
          border: 1px solid rgba(127, 127, 127, 0.15);
          font-size: 12px;
          line-height: 1.45;
        }
        .usb-bgb-card {
          padding: 11px;
          border-radius: 12px;
          border: 1px solid rgba(127, 127, 127, 0.2);
          background: rgba(127, 127, 127, 0.04);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .usb-bgb-card.is-default {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
        }
        .usb-bgb-card-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 6px;
        }
        .usb-bgb-card-title {
          font-weight: 700;
          font-size: 12.5px;
          color: var(--SmartThemeQuoteColor, #2563eb);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
          min-width: 0;
        }
        .usb-bgb-badge {
          padding: 2px 6px;
          border-radius: 5px;
          font-size: 10.5px;
          font-weight: 600;
          background: rgba(127, 127, 127, 0.2);
          white-space: nowrap;
          flex-shrink: 0;
        }
        .usb-bgb-badge.is-bound {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          color: #ffffff;
        }
        .usb-bgb-badge.is-fallback {
          background: #0f766e;
          color: #ffffff;
        }
        .usb-bgb-desc {
          font-size: 11px;
          opacity: 0.7;
          line-height: 1.35;
        }
        .usb-bgb-preview-row {
          display: flex;
          gap: 9px;
          align-items: center;
        }
        .usb-bgb-thumb {
          width: 82px;
          height: 52px;
          border-radius: 8px;
          overflow: hidden;
          flex-shrink: 0;
          background: rgba(0, 0, 0, 0.12);
          border: 1px solid rgba(127, 127, 127, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .usb-bgb-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .usb-bgb-thumb-empty {
          font-size: 11px;
          opacity: 0.55;
        }
        .usb-bgb-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
          font-size: 11.5px;
        }
        .usb-bgb-url-text {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 11px;
          opacity: 0.78;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          user-select: all;
        }
        .usb-bgb-input-row {
          display: flex;
          align-items: center;
          gap: 5px;
          width: 100%;
        }
        .usb-bgb-wrap input[type="text"].usb-bgb-input {
          flex: 1;
          min-width: 0;
          height: 30px !important;
          padding: 0 8px !important;
          border-radius: 7px !important;
          border: 1px solid rgba(127, 127, 127, 0.28) !important;
          background: rgba(255, 255, 255, 0.14) !important;
          color: inherit !important;
          font-size: 11.5px !important;
          font-family: ui-monospace, monospace !important;
          outline: none !important;
          box-sizing: border-box !important;
        }
        .usb-bgb-wrap input[type="text"].usb-bgb-input:focus {
          border-color: var(--SmartThemeQuoteColor, #3b82f6) !important;
        }
        .usb-bgb-btn-row {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          width: 100%;
        }
        .usb-bgb-btn-row .dlb-btn {
          flex: 1 1 auto;
          padding: 5px 7px;
          font-size: 11.5px;
          justify-content: center;
          white-space: nowrap;
        }
        .usb-bgb-mini-btn {
          height: 30px;
          padding: 0 8px;
          border-radius: 7px;
          border: 1px solid rgba(127, 127, 127, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: inherit;
          cursor: pointer;
          font-size: 11.5px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .usb-bgb-mini-btn.is-apply {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          border-color: transparent;
          color: #ffffff;
          font-weight: 600;
        }

        /* 卡片内折叠式「酒馆内置背景图库」抽屉（单列独立大卡片，每张完整可见） */
        .usb-bgb-accordion {
          display: none;
          flex-direction: column;
          gap: 8px;
          margin-top: 2px;
          padding: 9px;
          border-radius: 10px;
          border: 1px solid var(--SmartThemeQuoteColor, #3b82f6);
          background: rgba(127, 127, 127, 0.06);
          box-sizing: border-box;
        }
        .usb-bgb-accordion.is-open {
          display: flex;
        }
        .usb-bgb-acc-bar {
          display: flex;
          align-items: center;
          gap: 5px;
          width: 100%;
        }
        .usb-bgb-acc-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-height: 360px;
          overflow-y: auto;
          padding-right: 2px;
          -webkit-overflow-scrolling: touch;
        }
        .usb-bgb-gal-card {
          display: flex;
          flex-direction: column;
          border-radius: 10px;
          overflow: hidden;
          border: 1px solid rgba(127, 127, 127, 0.28);
          background: rgba(127, 127, 127, 0.05);
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .usb-bgb-gal-card:hover {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
        }
        .usb-bgb-gal-img-box {
          width: 100%;
          height: 118px;
          background: rgba(0, 0, 0, 0.16);
          overflow: hidden;
          position: relative;
          flex-shrink: 0;
        }
        .usb-bgb-gal-img-box img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .usb-bgb-gal-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 9px;
          box-sizing: border-box;
        }
        .usb-bgb-gal-name {
          flex: 1;
          min-width: 0;
          font-size: 11.5px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .usb-bgb-gal-use {
          flex-shrink: 0;
          padding: 4px 10px;
          border-radius: 6px;
          border: none;
          background: var(--SmartThemeQuoteColor, #3b82f6);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .usb-bgb-theme-list {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .usb-bgb-theme-row-wrap {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 7px 8px;
          border-radius: 9px;
          border: 1px solid rgba(127, 127, 127, 0.18);
          background: rgba(127, 127, 127, 0.04);
        }
        .usb-bgb-theme-row-wrap.is-current {
          border-color: var(--SmartThemeQuoteColor, #3b82f6);
        }
        .usb-bgb-theme-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 5px;
        }
        .usb-bgb-theme-meta {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .usb-bgb-theme-name {
          font-weight: 600;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .usb-bgb-theme-desc {
          font-size: 10.5px;
          opacity: 0.65;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .usb-bgb-item-op {
          padding: 3px 6px;
          border-radius: 6px;
          border: 1px solid rgba(127, 127, 127, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: inherit;
          font-size: 10.5px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .usb-bgb-item-op.is-active {
          background: var(--SmartThemeQuoteColor, #3b82f6);
          border-color: transparent;
          color: #ffffff;
        }
        .usb-bgb-item-op.is-danger:hover {
          border-color: #dc2626;
          color: #dc2626;
        }
      `
      );

      // 2. IndexedDB 本地图片存储与 WebP 轻量压缩
      const BgImageDB = {
        _db: null,
        _init() {
          return new Promise((resolve, reject) => {
            if (this._db) return resolve(this._db);
            const req = idb.open(DB_NAME, 1);
            req.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains(STORE_IMAGES)) {
                db.createObjectStore(STORE_IMAGES);
              }
            };
            req.onsuccess = (e) => {
              this._db = e.target.result;
              resolve(this._db);
            };
            req.onerror = () => reject('DB_ERROR');
          });
        },
        async get(key) {
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_IMAGES, 'readonly');
              const req = tx.objectStore(STORE_IMAGES).get(key);
              req.onsuccess = () => resolve(req.result || null);
              req.onerror = () => resolve(null);
            });
          } catch (_) {
            return null;
          }
        },
        async set(key, blob) {
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_IMAGES, 'readwrite');
            tx.objectStore(STORE_IMAGES).put(blob, key);
            tx.oncomplete = () => resolve();
          });
        },
        async del(key) {
          if (blobUrlCache.has(key)) {
            try {
              urlApi.revokeObjectURL(blobUrlCache.get(key));
            } catch (_) {}
            blobUrlCache.delete(key);
          }
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_IMAGES, 'readwrite');
            tx.objectStore(STORE_IMAGES).delete(key);
            tx.oncomplete = () => resolve();
          });
        },
        async getObjectUrl(key, blob) {
          if (!blob) return '';
          if (blobUrlCache.has(key)) return blobUrlCache.get(key);
          const u = urlApi.createObjectURL(blob);
          blobUrlCache.set(key, u);
          return u;
        },
        async clearAll() {
          blobUrlCache.forEach((u) => {
            try {
              urlApi.revokeObjectURL(u);
            } catch (_) {}
          });
          blobUrlCache.clear();
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_IMAGES, 'readwrite');
            tx.objectStore(STORE_IMAGES).clear();
            tx.oncomplete = () => resolve();
          });
        },
      };

      function compressImageToWebp(file, maxDim = 2560, quality = 0.88) {
        return new Promise((resolve) => {
          if (!isBlobOrFile(file) || file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) {
            return resolve(file);
          }
          let settled = false;
          const tempUrl = urlApi.createObjectURL(file);
          const timer = targetWin.setTimeout(() => {
            if (!settled) {
              settled = true;
              try {
                urlApi.revokeObjectURL(tempUrl);
              } catch (_) {}
              resolve(file);
            }
          }, 6000);

          const ImgCtor = targetWin.Image || Image;
          const img = new ImgCtor();
          img.onload = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            try {
              let w = img.naturalWidth || img.width;
              let h = img.naturalHeight || img.height;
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
              ctx2d.drawImage(img, 0, 0, w, h);
              canvas.toBlob(
                (wb) => {
                  canvas.width = 0;
                  canvas.height = 0;
                  try {
                    urlApi.revokeObjectURL(tempUrl);
                  } catch (_) {}
                  if (wb && wb.size < file.size) resolve(wb);
                  else resolve(file);
                },
                'image/webp',
                quality
              );
            } catch (_) {
              try {
                urlApi.revokeObjectURL(tempUrl);
              } catch (_) {}
              resolve(file);
            }
          };
          img.onerror = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            try {
              urlApi.revokeObjectURL(tempUrl);
            } catch (_) {}
            resolve(file);
          };
          img.src = tempUrl;
        });
      }

      // 3. 读取酒馆本来就有的背景图库
      let cachedTavernBgs = null;
      async function fetchTavernBuiltinBackgrounds(forceRefresh = false) {
        if (!forceRefresh && Array.isArray(cachedTavernBgs) && cachedTavernBgs.length > 0) {
          return cachedTavernBgs;
        }

        const items = [];
        const seenUrls = new Set();
        const addBgItem = (name, url, thumbUrl) => {
          const cleanUrl = String(url || '').trim();
          if (!cleanUrl || seenUrls.has(cleanUrl)) return;
          seenUrls.add(cleanUrl);
          const displayName = name || decodeURIComponent(cleanUrl.split('/').pop().split('?')[0]) || '背景图';
          items.push({
            name: displayName,
            url: cleanUrl,
            thumbUrl: thumbUrl || cleanUrl,
          });
        };

        targetDoc.querySelectorAll('#bg_menu_content .bg_example').forEach((el) => {
          const bgfile = el.getAttribute('bgfile') || el.dataset.bgfile || '';
          const title = el.getAttribute('title') || bgfile;
          const styleAttr = el.getAttribute('style') || '';
          const styleMatch = styleAttr.match(/url\(\s*['"]?(.*?)['"]?\s*\)/i);
          const thumb = styleMatch && styleMatch[1] ? styleMatch[1] : '';

          if (bgfile) {
            const encodedPath = bgfile
              .split('/')
              .map((seg) => encodeURIComponent(seg))
              .join('/');
            const fullUrl = `/backgrounds/${encodedPath}`;
            addBgItem(title, fullUrl, thumb || fullUrl);
          } else if (thumb) {
            addBgItem(title, thumb, thumb);
          }
        });

        if (items.length === 0) {
          try {
            const headers =
              typeof targetWin.getRequestHeaders === 'function'
                ? targetWin.getRequestHeaders()
                : { 'Content-Type': 'application/json' };
            const resp = await (targetWin.fetch || fetch)('/api/backgrounds/all', {
              method: 'POST',
              headers,
              body: JSON.stringify({}),
            });
            if (resp.ok) {
              const data = await resp.json();
              const fileList = Array.isArray(data) ? data : Array.isArray(data.images) ? data.images : [];
              fileList.forEach((f) => {
                const fileName = typeof f === 'string' ? f : f && (f.name || f.file || f.path);
                if (!fileName) return;
                const encodedPath = String(fileName)
                  .split('/')
                  .map((seg) => encodeURIComponent(seg))
                  .join('/');
                const fullUrl = `/backgrounds/${encodedPath}`;
                addBgItem(String(fileName), fullUrl, fullUrl);
              });
            }
          } catch (_) {}
        }

        ['bg1', 'bg_custom'].forEach((id) => {
          const el = targetDoc.getElementById(id);
          if (!el) return;
          const bgStr = el.style.backgroundImage || (targetWin.getComputedStyle ? targetWin.getComputedStyle(el).backgroundImage : '');
          const m = bgStr && bgStr.match(/url\(\s*['"]?(.*?)['"]?\s*\)/i);
          if (m && m[1] && !m[1].startsWith('blob:')) {
            addBgItem('当前酒馆背景', m[1], m[1]);
          }
        });

        cachedTavernBgs = items;
        return items;
      }

      // 4. 配置与美化检测
      function loadConfig() {
        try {
          const raw = storage.getItem(CONFIG_KEY);
          const obj = raw ? JSON.parse(raw) : {};
          return {
            enabled: obj.enabled !== false,
            defaultBg: obj.defaultBg && typeof obj.defaultBg === 'object' ? obj.defaultBg : { type: 'none', url: '', name: '' },
            bindings: obj.bindings && typeof obj.bindings === 'object' ? obj.bindings : {},
          };
        } catch (_) {
          return { enabled: true, defaultBg: { type: 'none', url: '', name: '' }, bindings: {} };
        }
      }

      function saveConfig(cfg) {
        try {
          storage.setItem(CONFIG_KEY, JSON.stringify(cfg));
        } catch (_) {}
      }

      function getCurrentThemeName() {
        const el = targetDoc.getElementById('themes') || targetDoc.getElementById('theme');
        if (el && el.value) return el.value.replace(/\.(css|less)$/i, '').trim();
        const linkEl = targetDoc.querySelector('link[href*="/themes/"]');
        if (linkEl) {
          const href = linkEl.getAttribute('href') || '';
          const match = href.match(/\/themes\/([^./?#]+)/);
          if (match && match[1]) return decodeURIComponent(match[1]).trim();
        }
        const st = typeof ctx === 'function' ? ctx() : null;
        if (st && st.powerUserSettings && st.powerUserSettings.theme) {
          return String(st.powerUserSettings.theme).replace(/\.(css|less)$/i, '').trim();
        }
        const stSettings = targetWin.settings || (typeof settings !== 'undefined' ? settings : null);
        if (stSettings && stSettings.visual_theme) {
          return String(stSettings.visual_theme).replace(/\.(css|less)$/i, '').trim();
        }
        return 'Default_Theme';
      }

      function getAllInstalledThemes() {
        const list = [];
        const seen = new Set();
        targetDoc.querySelectorAll('#themes option, #theme option').forEach((opt) => {
          const val = (opt.value || '').replace(/\.(css|less)$/i, '').trim();
          if (val && !seen.has(val)) {
            seen.add(val);
            list.push(val);
          }
        });
        const cur = getCurrentThemeName();
        if (cur && !seen.has(cur)) list.unshift(cur);
        return list;
      }

      // 5. 应用背景图到酒馆主界面
      let lastAppliedBgUrl = null;
      let lastAppliedTheme = null;
      let lastAppliedSource = null;

      function setTavernBackgroundDom(finalUrl) {
        const bg1 = targetDoc.getElementById('bg1');
        const bgCustom = targetDoc.getElementById('bg_custom');
        let overrideStyle = targetDoc.getElementById(ACTIVE_BG_STYLE_ID);

        if (!finalUrl) {
          if (overrideStyle) overrideStyle.remove();
          return;
        }

        const safeCssUrl = `url("${finalUrl.replace(/"/g, '\\"')}")`;
        if (bg1) {
          bg1.style.backgroundImage = safeCssUrl;
          bg1.style.backgroundSize = 'cover';
          bg1.style.backgroundPosition = 'center center';
        }
        if (bgCustom) {
          bgCustom.style.backgroundImage = safeCssUrl;
        }

        if (!overrideStyle) {
          overrideStyle = targetDoc.createElement('style');
          overrideStyle.id = ACTIVE_BG_STYLE_ID;
        }
        overrideStyle.textContent = `
          #bg1, #bg_custom {
            background-image: ${safeCssUrl} !important;
            background-size: cover !important;
            background-position: center center !important;
            background-repeat: no-repeat !important;
          }
        `;
        (targetDoc.head || targetDoc.documentElement).appendChild(overrideStyle);
      }

      async function resolveBgUrlForEntry(dbKey, entry) {
        if (!entry || entry.type === 'none') return '';
        if (entry.type === 'url' || entry.type === 'tavern') return (entry.url || '').trim();
        if (entry.type === 'local') {
          const blob = await BgImageDB.get(dbKey);
          if (blob) return await BgImageDB.getObjectUrl(dbKey, blob);
        }
        return '';
      }

      async function applyBoundBackground(force = false) {
        const cfg = loadConfig();
        const themeName = getCurrentThemeName();

        const themeEntry = cfg.bindings[themeName];
        let targetUrl = '';
        let source = 'none';

        if (themeEntry && themeEntry.type !== 'none') {
          targetUrl = await resolveBgUrlForEntry(themeName, themeEntry);
          if (targetUrl) source = 'theme';
        }

        if (!targetUrl && cfg.defaultBg && cfg.defaultBg.type !== 'none') {
          targetUrl = await resolveBgUrlForEntry(DEFAULT_KEY, cfg.defaultBg);
          if (targetUrl) source = 'default';
        }

        if (!force && targetUrl === lastAppliedBgUrl && themeName === lastAppliedTheme && source === lastAppliedSource) {
          return { source, url: targetUrl, themeName };
        }

        lastAppliedBgUrl = targetUrl;
        lastAppliedTheme = themeName;
        lastAppliedSource = source;
        setTavernBackgroundDom(targetUrl);
        return { source, url: targetUrl, themeName };
      }

      async function copyToClipboard(text) {
        const val = String(text || '').trim();
        if (!val) return false;
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && targetWin.navigator.clipboard.writeText) {
            await targetWin.navigator.clipboard.writeText(val);
            return true;
          }
        } catch (_) {}
        try {
          const ta = targetDoc.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;opacity:0;pointer-events:none;font-size:16px;';
          targetDoc.body.appendChild(ta);
          ta.focus({ preventScroll: true });
          ta.select();
          ta.setSelectionRange(0, val.length);
          const ok = targetDoc.execCommand('copy');
          ta.remove();
          return ok;
        } catch (_) {
          return false;
        }
      }

      async function readFromClipboard() {
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && targetWin.navigator.clipboard.readText) {
            const t = await targetWin.navigator.clipboard.readText();
            return typeof t === 'string' ? t.trim() : null;
          }
        } catch (_) {}
        return null;
      }

      // 6. 创建侧边栏页面根节点
      const pane = h('div', 'dlb-pane usb-bgb-wrap');
      const contentBox = h('div', '');
      contentBox.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
      const filePicker = targetDoc.createElement('input');
      filePicker.type = 'file';
      filePicker.accept = 'image/*';
      filePicker.style.display = 'none';
      pane.append(contentBox, filePicker);

      let alive = true;
      let pendingTarget = null; // { mode: 'default' | 'theme', themeName?: string }
      // 当前展开的折叠图库菜单标识：null | 'default' | 'current' | 'list:<themeName>'
      let openAccordionKey = null;
      let gallerySearchKeyword = '';

      function formatEntryLabel(entry, fallbackWhenNone) {
        if (!entry || entry.type === 'none') return fallbackWhenNone;
        if (entry.type === 'local') return `本地图: ${escapeHtml(entry.name || '已缓存')}`;
        if (entry.type === 'tavern') return `酒馆内置图: ${escapeHtml(entry.name || entry.url)}`;
        return escapeHtml(entry.url);
      }

      // 构建内联折叠菜单 HTML（单列独立大图卡片，每张完整可见）
      function buildAccordionDrawerHTML(accKey, mode, targetThemeName, tavernBgs) {
        const isOpen = openAccordionKey === accKey;
        if (!isOpen) {
          return `<div class="usb-bgb-accordion" data-acc-key="${escapeHtml(accKey)}"></div>`;
        }

        const kw = gallerySearchKeyword.trim().toLowerCase();
        const filtered = kw ? tavernBgs.filter((b) => b.name.toLowerCase().includes(kw)) : tavernBgs;

        let cardsHtml = '';
        if (filtered.length === 0) {
          cardsHtml = `<div class="usb-bgb-desc" style="text-align:center;padding:16px 6px;">${
            tavernBgs.length === 0
              ? '未读取到酒馆内置背景，请先在酒馆顶部打开一次背景面板后再点「刷新」'
              : '没有匹配该关键词的背景图'
          }</div>`;
        } else {
          filtered.forEach((bg) => {
            cardsHtml += `
              <div class="usb-bgb-gal-card">
                <div class="usb-bgb-gal-img-box">
                  <img src="${escapeHtml(bg.thumbUrl)}" loading="lazy">
                </div>
                <div class="usb-bgb-gal-foot">
                  <span class="usb-bgb-gal-name" title="${escapeHtml(bg.name)}">${escapeHtml(bg.name)}</span>
                  <button type="button" class="usb-bgb-gal-use" data-action="apply-tavern-bg" data-mode="${escapeHtml(mode)}" data-theme="${escapeHtml(targetThemeName || '')}" data-url="${escapeHtml(bg.url)}" data-name="${escapeHtml(bg.name)}">使用此图</button>
                </div>
              </div>
            `;
          });
        }

        return `
          <div class="usb-bgb-accordion is-open" data-acc-key="${escapeHtml(accKey)}">
            <div class="usb-bgb-acc-bar">
              <input type="text" class="usb-bgb-input usb-bgb-acc-search" placeholder="筛选酒馆图库 (${tavernBgs.length}张)..." value="${escapeHtml(gallerySearchKeyword)}">
              <button type="button" class="usb-bgb-mini-btn" data-action="refresh-tavern-bgs">刷新</button>
              <button type="button" class="usb-bgb-mini-btn" data-action="close-accordion">收起</button>
            </div>
            <div class="usb-bgb-acc-list">${cardsHtml}</div>
          </div>
        `;
      }

      async function renderPane() {
        if (!alive) return;
        const cfg = loadConfig();
        const currentTheme = getCurrentThemeName();
        const installedThemes = getAllInstalledThemes();
        const applied = await applyBoundBackground(true);

        // 仅当有折叠图库展开时才拉取酒馆背景列表
        const tavernBgs = openAccordionKey ? await fetchTavernBuiltinBackgrounds(false) : [];

        const defUrl = await resolveBgUrlForEntry(DEFAULT_KEY, cfg.defaultBg);
        const defIsSet = Boolean(defUrl);
        const defLabel = formatEntryLabel(cfg.defaultBg, '未设置（设置后，所有未绑定的美化都显示此图）');

        const curBinding = cfg.bindings[currentTheme] || { type: 'none', url: '', name: '' };
        const curBoundUrl = await resolveBgUrlForEntry(currentTheme, curBinding);
        const curIsBound = Boolean(curBoundUrl);
        const curLabel = formatEntryLabel(
          curBinding,
          defIsSet ? '未单独绑定 → 自动显示默认背景' : '未绑定（也未设置默认背景）'
        );

        const statusHtml =
          applied.source === 'theme'
            ? `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（已启用专属绑定背景）`
            : applied.source === 'default'
            ? `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（未单独绑定，正在显示默认背景）`
            : `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（暂无默认背景与绑定背景）`;

        let allThemesHtml = '';
        for (const tName of installedThemes) {
          const b = cfg.bindings[tName];
          const isCur = tName === currentTheme;
          const hasCustom = Boolean(b && b.type !== 'none');
          const badgeText = hasCustom
            ? b.type === 'local'
              ? '专属本地'
              : b.type === 'tavern'
              ? '酒馆图库'
              : '专属外链'
            : '默认背景';
          const badgeCls = hasCustom ? 'is-bound' : '';
          const rowAccKey = `list:${tName}`;
          const rowAccOpen = openAccordionKey === rowAccKey;

          allThemesHtml += `
            <div class="usb-bgb-theme-row-wrap ${isCur ? 'is-current' : ''}">
              <div class="usb-bgb-theme-item">
                <div class="usb-bgb-theme-meta">
                  <div class="usb-bgb-theme-name">${isCur ? '当前 · ' : ''}${escapeHtml(tName)}</div>
                  <div class="usb-bgb-theme-desc">${formatEntryLabel(b, '未绑定，自动回退默认背景')}</div>
                </div>
                <span class="usb-bgb-badge ${badgeCls}">${badgeText}</span>
                <button type="button" class="usb-bgb-item-op ${rowAccOpen ? 'is-active' : ''}" data-action="toggle-accordion" data-acc="${escapeHtml(rowAccKey)}">${rowAccOpen ? '收起' : '图库'}</button>
                <button type="button" class="usb-bgb-item-op" data-action="pick-local-for" data-theme="${escapeHtml(tName)}">本地</button>
                ${
                  hasCustom
                    ? `<button type="button" class="usb-bgb-item-op is-danger" data-action="unbind-for" data-theme="${escapeHtml(tName)}">解绑</button>`
                    : ''
                }
              </div>
              ${buildAccordionDrawerHTML(rowAccKey, 'theme', tName, tavernBgs)}
            </div>
          `;
        }

        const defAccOpen = openAccordionKey === 'default';
        const curAccOpen = openAccordionKey === 'current';

        contentBox.innerHTML = `
          <div class="usb-bgb-status">${statusHtml}</div>

          <!-- 1. 全局默认背景 -->
          <div class="usb-bgb-card is-default">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">默认背景（兜底背景）</div>
              <span class="usb-bgb-badge ${defIsSet ? 'is-fallback' : ''}">${defIsSet ? '已设置默认' : '未设置'}</span>
            </div>
            <div class="usb-bgb-desc">在美化没有绑定专属背景图时，一律自动使用此默认背景。</div>
            <div class="usb-bgb-preview-row">
              <div class="usb-bgb-thumb">
                ${defUrl ? `<img src="${escapeHtml(defUrl)}">` : `<span class="usb-bgb-thumb-empty">无默认图</span>`}
              </div>
              <div class="usb-bgb-info">
                <div style="font-weight:600;">默认背景来源：</div>
                <div class="usb-bgb-url-text" title="${defLabel}">${defLabel}</div>
              </div>
            </div>
            <div class="usb-bgb-input-row">
              <input type="text" class="usb-bgb-input" id="usb-bgb-def-input" placeholder="粘贴默认背景图链接 https://..." value="${cfg.defaultBg.type === 'url' ? escapeHtml(cfg.defaultBg.url) : ''}">
              <button type="button" class="usb-bgb-mini-btn" data-action="paste-input" data-input="usb-bgb-def-input">粘贴</button>
              <button type="button" class="usb-bgb-mini-btn is-apply" data-action="save-default-url">设为默认</button>
            </div>
            <div class="usb-bgb-btn-row">
              <button type="button" class="dlb-btn ${defAccOpen ? '' : 'is-primary'}" data-action="toggle-accordion" data-acc="default">${defAccOpen ? '收起酒馆图库 ▲' : '选酒馆已有背景 ▼'}</button>
              <button type="button" class="dlb-btn" data-action="pick-default-local">本地图片</button>
              ${defUrl ? `<button type="button" class="dlb-btn" data-action="copy-url" data-copy="${escapeHtml(cfg.defaultBg.url || defUrl)}">复制</button>` : ''}
              ${defIsSet ? `<button type="button" class="dlb-btn" data-action="clear-default">清除</button>` : ''}
            </div>
            ${buildAccordionDrawerHTML('default', 'default', '', tavernBgs)}
          </div>

          <!-- 2. 当前美化专属背景绑定 -->
          <div class="usb-bgb-card">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">当前美化：${escapeHtml(currentTheme)}</div>
              <span class="usb-bgb-badge ${curIsBound ? 'is-bound' : 'is-fallback'}">${curIsBound ? '已绑定专属' : '使用默认背景'}</span>
            </div>
            <div class="usb-bgb-preview-row">
              <div class="usb-bgb-thumb">
                ${
                  curBoundUrl
                    ? `<img src="${escapeHtml(curBoundUrl)}">`
                    : defUrl
                    ? `<img src="${escapeHtml(defUrl)}" style="opacity:0.78;">`
                    : `<span class="usb-bgb-thumb-empty">无背景</span>`
                }
              </div>
              <div class="usb-bgb-info">
                <div style="font-weight:600;">${curIsBound ? '已绑定背景：' : '当前显示：'}</div>
                <div class="usb-bgb-url-text" title="${curLabel}">${curLabel}</div>
              </div>
            </div>
            <div class="usb-bgb-input-row">
              <input type="text" class="usb-bgb-input" id="usb-bgb-cur-input" placeholder="粘贴专属背景链接 https://..." value="${curBinding.type === 'url' ? escapeHtml(curBinding.url) : ''}">
              <button type="button" class="usb-bgb-mini-btn" data-action="paste-input" data-input="usb-bgb-cur-input">粘贴</button>
              <button type="button" class="usb-bgb-mini-btn is-apply" data-action="save-theme-url">绑定</button>
            </div>
            <div class="usb-bgb-btn-row">
              <button type="button" class="dlb-btn ${curAccOpen ? '' : 'is-primary'}" data-action="toggle-accordion" data-acc="current">${curAccOpen ? '收起酒馆图库 ▲' : '选酒馆已有背景 ▼'}</button>
              <button type="button" class="dlb-btn" data-action="pick-theme-local">本地图片</button>
              ${curIsBound ? `<button type="button" class="dlb-btn" data-action="copy-url" data-copy="${escapeHtml(curBinding.url || curBoundUrl)}">复制</button>` : ''}
              ${curIsBound ? `<button type="button" class="dlb-btn" data-action="unbind-current">解绑</button>` : ''}
            </div>
            ${buildAccordionDrawerHTML('current', 'theme', currentTheme, tavernBgs)}
          </div>

          <!-- 3. 全部美化绑定管理 -->
          <div class="usb-bgb-card">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">全部美化绑定列表 (${installedThemes.length})</div>
              <button type="button" class="usb-bgb-item-op is-danger" data-action="clear-all">清空全部</button>
            </div>
            <div class="usb-bgb-theme-list">
              ${allThemesHtml || '<div class="usb-bgb-desc">未检测到已安装美化</div>'}
            </div>
          </div>
        `;
      }

      // 事件委托
      pane.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const cfg = loadConfig();
        const currentTheme = getCurrentThemeName();

        // 展开 / 收起内联折叠图库菜单
        if (action === 'toggle-accordion') {
          const accKey = btn.getAttribute('data-acc') || '';
          if (openAccordionKey === accKey) {
            openAccordionKey = null;
          } else {
            openAccordionKey = accKey;
            gallerySearchKeyword = '';
          }
          await renderPane();
          return;
        }

        if (action === 'close-accordion') {
          openAccordionKey = null;
          await renderPane();
          return;
        }

        if (action === 'refresh-tavern-bgs') {
          cachedTavernBgs = null;
          const list = await fetchTavernBuiltinBackgrounds(true);
          await renderPane();
          notify(`已刷新酒馆图库，共 ${list.length} 张`);
          return;
        }

        if (action === 'apply-tavern-bg') {
          const mode = btn.getAttribute('data-mode') || '';
          const tName = btn.getAttribute('data-theme') || currentTheme;
          const url = btn.getAttribute('data-url') || '';
          const name = btn.getAttribute('data-name') || '';

          if (mode === 'default') {
            await BgImageDB.del(DEFAULT_KEY);
            cfg.defaultBg = { type: 'tavern', url, name };
            saveConfig(cfg);
            notify(`已将「${name}」设为默认背景`);
          } else if (mode === 'theme' && tName) {
            await BgImageDB.del(tName);
            cfg.bindings[tName] = { type: 'tavern', url, name };
            saveConfig(cfg);
            notify(`已为「${tName}」绑定「${name}」`);
          }
          openAccordionKey = null;
          await renderPane();
          return;
        }

        if (action === 'paste-input') {
          const inputId = btn.getAttribute('data-input');
          const inp = pane.querySelector(`#${inputId}`);
          if (!inp) return;
          const txt = await readFromClipboard();
          if (txt) {
            inp.value = txt;
            notify('已粘贴链接');
          } else {
            inp.focus();
            inp.select();
            notify('浏览器限制自动读取剪贴板，请直接长按粘贴');
          }
          return;
        }

        if (action === 'copy-url') {
          const u = btn.getAttribute('data-copy') || '';
          if (await copyToClipboard(u)) notify('已复制链接');
          else notify('复制失败');
          return;
        }

        if (action === 'save-default-url') {
          const val = (pane.querySelector('#usb-bgb-def-input').value || '').trim();
          if (!val) {
            notify('请先输入或粘贴图片链接');
            return;
          }
          await BgImageDB.del(DEFAULT_KEY);
          cfg.defaultBg = { type: 'url', url: val, name: '' };
          saveConfig(cfg);
          notify('默认背景已设置');
          await renderPane();
          return;
        }

        if (action === 'pick-default-local') {
          pendingTarget = { mode: 'default' };
          filePicker.click();
          return;
        }

        if (action === 'clear-default') {
          await BgImageDB.del(DEFAULT_KEY);
          cfg.defaultBg = { type: 'none', url: '', name: '' };
          saveConfig(cfg);
          notify('已清除默认背景');
          await renderPane();
          return;
        }

        if (action === 'save-theme-url') {
          const val = (pane.querySelector('#usb-bgb-cur-input').value || '').trim();
          if (!val) {
            notify('请先输入或粘贴图片链接');
            return;
          }
          await BgImageDB.del(currentTheme);
          cfg.bindings[currentTheme] = { type: 'url', url: val, name: '' };
          saveConfig(cfg);
          notify(`已为「${currentTheme}」绑定背景图`);
          await renderPane();
          return;
        }

        if (action === 'pick-theme-local') {
          pendingTarget = { mode: 'theme', themeName: currentTheme };
          filePicker.click();
          return;
        }

        if (action === 'unbind-current') {
          await BgImageDB.del(currentTheme);
          delete cfg.bindings[currentTheme];
          saveConfig(cfg);
          notify(`已解绑「${currentTheme}」，已切回默认背景`);
          await renderPane();
          return;
        }

        if (action === 'pick-local-for') {
          const tName = btn.getAttribute('data-theme');
          pendingTarget = { mode: 'theme', themeName: tName };
          filePicker.click();
          return;
        }

        if (action === 'unbind-for') {
          const tName = btn.getAttribute('data-theme');
          await BgImageDB.del(tName);
          delete cfg.bindings[tName];
          saveConfig(cfg);
          notify(`已解绑「${tName}」`);
          await renderPane();
          return;
        }

        if (action === 'clear-all') {
          if (!safeConfirm('确定清空所有美化的背景绑定与默认背景设置吗？')) return;
          await BgImageDB.clearAll();
          saveConfig({ enabled: true, defaultBg: { type: 'none', url: '', name: '' }, bindings: {} });
          setTavernBackgroundDom('');
          lastAppliedBgUrl = null;
          openAccordionKey = null;
          notify('已清空全部背景绑定');
          await renderPane();
        }
      });

      // 实时筛选折叠图库中的图片，保持输入框焦点不丢失
      pane.addEventListener('input', async (e) => {
        const searchEl = e.target.closest('.usb-bgb-acc-search');
        if (!searchEl) return;
        gallerySearchKeyword = searchEl.value || '';
        const listEl = pane.querySelector('.usb-bgb-acc-list');
        if (!listEl) return;

        const tavernBgs = await fetchTavernBuiltinBackgrounds(false);
        const kw = gallerySearchKeyword.trim().toLowerCase();
        const filtered = kw ? tavernBgs.filter((b) => b.name.toLowerCase().includes(kw)) : tavernBgs;

        let mode = 'default';
        let targetThemeName = '';
        if (openAccordionKey === 'current') {
          mode = 'theme';
          targetThemeName = getCurrentThemeName();
        } else if (openAccordionKey && openAccordionKey.startsWith('list:')) {
          mode = 'theme';
          targetThemeName = openAccordionKey.slice(5);
        }

        if (filtered.length === 0) {
          listEl.innerHTML = `<div class="usb-bgb-desc" style="text-align:center;padding:16px 6px;">没有匹配该关键词的背景图</div>`;
          return;
        }

        listEl.innerHTML = filtered
          .map(
            (bg) => `
            <div class="usb-bgb-gal-card">
              <div class="usb-bgb-gal-img-box">
                <img src="${escapeHtml(bg.thumbUrl)}" loading="lazy">
              </div>
              <div class="usb-bgb-gal-foot">
                <span class="usb-bgb-gal-name" title="${escapeHtml(bg.name)}">${escapeHtml(bg.name)}</span>
                <button type="button" class="usb-bgb-gal-use" data-action="apply-tavern-bg" data-mode="${escapeHtml(mode)}" data-theme="${escapeHtml(targetThemeName)}" data-url="${escapeHtml(bg.url)}" data-name="${escapeHtml(bg.name)}">使用此图</button>
              </div>
            </div>
          `
          )
          .join('');
      });

      filePicker.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !pendingTarget) return;

        const compressedBlob = await compressImageToWebp(file, 2560, 0.88);
        const cfg = loadConfig();

        if (pendingTarget.mode === 'default') {
          await BgImageDB.set(DEFAULT_KEY, compressedBlob);
          cfg.defaultBg = { type: 'local', url: '', name: `${file.name} (${bytesToMB(compressedBlob.size)}MB)` };
          saveConfig(cfg);
          notify('已设置本地默认背景图');
        } else if (pendingTarget.mode === 'theme' && pendingTarget.themeName) {
          const tName = pendingTarget.themeName;
          await BgImageDB.set(tName, compressedBlob);
          cfg.bindings[tName] = { type: 'local', url: '', name: `${file.name} (${bytesToMB(compressedBlob.size)}MB)` };
          saveConfig(cfg);
          notify(`已为「${tName}」绑定本地背景图`);
        }

        filePicker.value = '';
        pendingTarget = null;
        await renderPane();
      });

      // 7. 自动监听酒馆美化切换与 #bg1 重绘
      let lastWatchedTheme = getCurrentThemeName();
      const onThemeChange = () => {
        if (!alive) return;
        const nowTheme = getCurrentThemeName();
        if (nowTheme !== lastWatchedTheme) {
          lastWatchedTheme = nowTheme;
          renderPane();
        } else {
          applyBoundBackground(false);
        }
      };

      const themeSelects = targetDoc.querySelectorAll('#themes, #theme');
      themeSelects.forEach((sel) => sel.addEventListener('change', onThemeChange));

      let bgObserver = null;
      const bg1 = targetDoc.getElementById('bg1');
      if (MO && bg1) {
        bgObserver = new MO(() => {
          if (lastAppliedBgUrl && bg1.style.backgroundImage !== `url("${lastAppliedBgUrl.replace(/"/g, '\\"')}")`) {
            applyBoundBackground(true);
          }
        });
        bgObserver.observe(bg1, { attributes: true, attributeFilter: ['style'] });
      }

      const pollTimer = targetWin.setInterval(() => {
        if (!alive || targetDoc.hidden) return;
        onThemeChange();
      }, 2500);

      renderPane();

      return {
        pane,
        async onActivate() {
          await renderPane();
        },
        async onRefresh() {
          cachedTavernBgs = null;
          await renderPane();
          notify('已刷新美化背景与酒馆图库');
        },
        destroy() {
          alive = false;
          clearInterval(pollTimer);
          themeSelects.forEach((sel) => sel.removeEventListener('change', onThemeChange));
          if (bgObserver) {
            try {
              bgObserver.disconnect();
            } catch (_) {}
            bgObserver = null;
          }
        },
      };
    },
  });
})();

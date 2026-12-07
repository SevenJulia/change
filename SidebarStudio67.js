(function initUniversalSidebar() {
  'use strict';

  const VERSION = 'v67';
  const HELP_SEEN_VER_KEY = 'usb_help_seen_version_v1';
  const CLOUD_OWNER = 'Chunshanmu';
  const CLOUD_REPO = 'Sidebar-Studio';
  const CLOUD_BRANCH = 'main';
  const CLOUD_CACHE_KEY = 'sidebar_studio_cloud_latest_v1';
  const CLOUD_PINNED_KEY = 'sidebar_studio_cloud_pinned_file_v1';
  const SCRIPT_BUTTON_NAME = '通用美化侧边栏';
  const SELF_SCRIPT_ID = 'b7e3c91a-5d24-4f8e-9a12-6c4d8e2f3601';
  const EXT_MENU_ITEM_ID = 'usb-sidebar-ext-menu-item';
  const STYLE_ID = 'usb-sidebar-style';
  const IMG_OVERRIDE_STYLE_ID = 'usb-cover-overrides-style';
  const PALETTE_OVERRIDE_STYLE_ID = 'usb-palette-overrides-style';
  const PALETTE_VARS_STYLE_ID = 'usb-palette-vars-style';
  const TEXT_OVERRIDE_STYLE_ID = 'usb-text-overrides-style';
  const FONT_OVERRIDE_STYLE_ID = 'usb-font-overrides-style';
  const FONT_LINK_ID = 'usb-font-override-link';
  const LAB_OVERRIDE_STYLE_ID = 'usb-lab-overrides-style';
  const SCRIM_ID = 'usb-scrim';
  const DRAWER_ID = 'usb-drawer';
  const EDGE_HANDLE_ID = 'usb-edge-handle';
  const DISPOSE_EVENT = 'usb-sidebar:dispose';

  const IDB_NAME = 'UniversalSidebarStudioDB';
  const IDB_STORE = 'kv';
  const STORAGE_KEY_ARCHIVES = 'usb_archives_v1';
  const STORAGE_KEY_ACTIVE_STATE = 'usb_active_state_v1';
  const STORAGE_KEY_FONTS = 'usb_fonts_v1';
  const STORAGE_KEY_BINDINGS = 'usb_theme_script_bindings_v1';
  const STORAGE_KEY_THEME_GROUPS = 'usb_theme_virtual_groups_v1';
  const STORAGE_KEY_API_VAULT = 'usb_api_vault_v1';
  const STORAGE_KEY_PERSONA_GROUPS = 'usb_persona_groups_v1';
  const STORAGE_KEY_UI = 'usb_ui_v1';
  const KEY_ALIAS = 'usb-chat-aliases';
  const KEY_PINS = 'usb-chat-pins';

  let win = window;
  let doc = document;
  try {
    if (window.parent && window.parent !== window && window.parent.document) {
      win = window.parent;
      doc = window.parent.document;
    }
  } catch (_) {}

  const prevDrawer = doc.getElementById(DRAWER_ID);
  if (prevDrawer) {
    try { prevDrawer.dispatchEvent(new CustomEvent(DISPOSE_EVENT)); } catch (_) {}
  }

  const cleanups = [];
  const blobUrlCache = new Map();
  let dead = false;

  function listen(target, event, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(event, handler, options);
    cleanups.push(() => {
      try { target.removeEventListener(event, handler, options); } catch (_) {}
    });
  }

  function ctx() {
    try {
      return win.SillyTavern && win.SillyTavern.getContext ? win.SillyTavern.getContext() : null;
    } catch (_) {
      return null;
    }
  }

  function h(tag, cls, text) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function toast(msg, type = 'info') {
    const el = UI.toast;
    if (el) {
      el.textContent = msg;
      el.dataset.type = type;
      el.classList.add('is-on');
      clearTimeout(toast._t);
      toast._t = win.setTimeout(() => el.classList.remove('is-on'), 2200);
    }
    if (!STATE.open) {
      try {
        const t = win.toastr || window.toastr;
        if (t && typeof t[type] === 'function') t[type](msg);
      } catch (_) {}
    }
  }

  const ICONS = {
    close: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    more: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>`,
    star: `<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    image: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    reset: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
    save: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    download: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    layoutGrid: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
    layoutList: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    up: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    down: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    sliders: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>`,
    help: `<svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.8-2.7 2.4-2.7 4"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/></svg>`,
    expand: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    font: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
    link: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    jump: `<svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>`,
  };

  const FALLBACK_COLORS = {
    bg: '#F5F4F0',
    card: '#FFFFFF',
    topbar: '#E4E2DC',
    surface: '#F2F0EB',
    border: '#E5E2D9',
    accent: '#2C2A26',
    textMain: '#22211E',
    textSub: '#54524C',
    textMuted: '#8C8981',
  };

  const SIDEBAR_FIXED_MONO_COLORS = {
    bg: '#F4F4F5',
    card: '#FFFFFF',
    topbar: '#E8E8EB',
    surface: '#EFEFF1',
    border: '#DCDCE0',
    accent: '#1F1F22',
    textMain: '#18181B',
    textSub: '#52525B',
    textMuted: '#71717A',
  };

  const PALETTE_PRESETS = [
    { name: '跟随美化原色', isNative: true },
    { name: '抹茶青纸', seedHex: '#6F8572', mode: 'light' },
    { name: '海盐灰蓝', seedHex: '#6C8096', mode: 'light' },
    { name: '樱粉信笺', seedHex: '#B57B84', mode: 'light' },
    { name: '水泥冷灰', seedHex: '#8E8E8E', mode: 'light' },
    { name: '燕麦拿铁', seedHex: '#9E7E63', mode: 'light' },
    { name: '薰衣草雾', seedHex: '#867A9E', mode: 'light' },
    { name: '暮夜炭墨', seedHex: '#7D7972', mode: 'dark' },
    { name: '午夜深蓝', seedHex: '#5C7494', mode: 'dark' },
  ];

  const PALETTE_FIELDS = [
    { key: 'bg', varName: '--theme-bg', label: '页面背景底色', sub: '--theme-bg' },
    { key: 'card', varName: '--theme-card-bg', label: '卡片 / 弹窗底色', sub: '--theme-card-bg' },
    { key: 'topbar', varName: '--theme-topbar-bg', label: '顶部浏览器栏', sub: '--theme-topbar-bg' },
    { key: 'surface', varName: '--theme-surface', label: '次级表面 / 标签', sub: '--theme-surface' },
    { key: 'border', varName: '--theme-border', label: '边框与分割线', sub: '--theme-border' },
    { key: 'accent', varName: '--theme-accent', label: '强调色 / 按钮', sub: '--theme-accent' },
    { key: 'textMain', varName: '--theme-text-main', label: '主文字 / 标题', sub: '--theme-text-main' },
    { key: 'textSub', varName: '--theme-text-sub', label: '次级文字', sub: '--theme-text-sub' },
    { key: 'textMuted', varName: '--theme-text-muted', label: '弱化文字 / 时间', sub: '--theme-text-muted' },
  ];

  const QUICK_SWATCHES = [
    '#F5F4F0', '#FFFFFF', '#E4E2DC', '#EAE7DF', '#2C2A26', '#22211E',
    '#EDF2EC', '#EBF0F5', '#F6ECEE', '#F4EDE6', '#EFEBF5', '#1C1D21',
  ];

  const TEXT_FIELDS = [
    { key: '--browser-url-text', group: '浏览器与站点', label: '顶部网址栏', kind: 'cssVar', fallback: 'https://daylight.blog/journal/entry' },
    { key: '--blog-site-name', group: '浏览器与站点', label: '博客站点名', kind: 'cssVar', fallback: 'daylight.' },
    { key: '--nav-meta-label', group: '浏览器与站点', label: '卡片导航文字', kind: 'cssVar', fallback: 'Journal   Info' },
    { key: '--nav-menu-label', group: '浏览器与站点', label: '菜单按钮文字', kind: 'cssVar', fallback: 'Menu' },
    { key: '--input-placeholder-svg', group: '浏览器与站点', label: '输入框提示语', kind: 'svgText', fallback: 'Write a reply or new entry...' },

    { key: '--ai-post-title', group: 'AI 帖子卡片', label: 'AI 卡片标题', kind: 'cssVar', fallback: 'Under the Blanket' },
    { key: '--ai-post-tag', group: 'AI 帖子卡片', label: 'AI 右上角标签', kind: 'cssVar', fallback: 'NOTE' },
    { key: '--ai-bio-text', group: 'AI 帖子卡片', label: 'AI 签名文案', kind: 'cssVar', fallback: '窝在被子里和小熊一起打盹 ◍˃ᵕ˂◍' },

    { key: '--user-post-title', group: '我的帖子卡片', label: '我的卡片标题', kind: 'cssVar', fallback: 'Cozy Knit & Bears' },
    { key: '--user-post-tag', group: '我的帖子卡片', label: '我的右上角标签', kind: 'cssVar', fallback: 'DIARY' },
    { key: '--user-bio-text', group: '我的帖子卡片', label: '我的签名文案', kind: 'cssVar', fallback: '戴好毛绒小帽，和小熊贴贴 (˶╹ꇴ╹˶)' },

    { key: '--byline-prefix', group: '按钮与详情页', label: '作者名前缀', kind: 'cssVar', fallback: 'by ' },
    { key: '--btn-more-label', group: '按钮与详情页', label: 'More 按钮', kind: 'cssVar', fallback: 'More' },
    { key: '--btn-edit-label', group: '按钮与详情页', label: 'Edit 按钮', kind: 'cssVar', fallback: 'Edit' },
    { key: '--btn-prev-label', group: '按钮与详情页', label: 'Older 按钮', kind: 'cssVar', fallback: 'Older' },
    { key: '--btn-next-label', group: '按钮与详情页', label: 'Newer 按钮', kind: 'cssVar', fallback: 'Newer' },
    { key: 'avatar_before', group: '按钮与详情页', label: '角色详情顶部字', kind: 'selectorContent', selector: '#avatar_div_div::before', fallback: 'AUTHOR · ARCHIVE' },
    { key: 'avatar_after', group: '按钮与详情页', label: '角色详情底部字', kind: 'selectorContent', selector: '#avatar_div_div::after', fallback: 'daylight.blog  /  profile' },
  ];

  function escapeCssString(str) {
    return String(str ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, ' ');
  }

  function unescapeCssString(str) {
    return String(str ?? '')
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, '\\');
  }

  function buildInputPlaceholderSvgUrl(text, colorHex) {
    const safeXml = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const col = encodeURIComponent(colorHex || '#9A9790');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='22'><text x='0' y='15' fill='${col}' font-size='12' font-weight='400' font-family='Plus Jakarta Sans, -apple-system, sans-serif'>${safeXml}</text></svg>`;
    return `url("data:image/svg+xml;utf8,${svg}")`;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 140, g: 133, b: 119 };
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function parseAnyColorToHex(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    const hexM = s.match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
    if (hexM) {
      const code = hexM[1];
      const full = code.length === 3 ? code.split('').map((c) => c + c).join('') : code;
      return `#${full.toUpperCase()}`;
    }
    const rgbM = s.match(/^(?:rgba?\s*\(\s*)?(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,\s/]\s*[\d.]+%?)?\s*\)?$/i);
    if (rgbM) {
      const r = parseInt(rgbM[1], 10);
      const g = parseInt(rgbM[2], 10);
      const b = parseInt(rgbM[3], 10);
      if (r <= 255 && g <= 255 && b <= 255) return rgbToHex(r, g, b);
    }
    return null;
  }

  let colorProbeCtx = null;
  function cssColorToHex(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'transparent' || s === 'none') return null;
    const direct = parseAnyColorToHex(s);
    if (direct) return direct;
    try {
      if (!colorProbeCtx) {
        const cv = doc.createElement('canvas');
        cv.width = 1;
        cv.height = 1;
        colorProbeCtx = cv.getContext('2d');
      }
      if (!colorProbeCtx) return null;
      colorProbeCtx.clearRect(0, 0, 1, 1);
      colorProbeCtx.fillStyle = '#010203';
      colorProbeCtx.fillStyle = s;
      const computed = colorProbeCtx.fillStyle;
      if (typeof computed === 'string' && computed.startsWith('#')) {
        return computed.toUpperCase();
      }
      return parseAnyColorToHex(computed);
    } catch (_) {
      return null;
    }
  }

  let cachedNativeThemeColors = { ...FALLBACK_COLORS };
  function applySidebarAdaptiveVars(c) {
    if (!c || !c.bg) return;
    const drawer = doc.getElementById(DRAWER_ID);
    const handle = doc.getElementById(EDGE_HANDLE_ID);
    const isDark = getLuminance(c.bg) < 0.44;
    const toolbar = isDark ? shiftLightness(c.bg, 3) : shiftLightness(c.bg, 1.5);
    const surfaceHover = isDark ? shiftLightness(c.surface, 5) : shiftLightness(c.surface, -4.5);
    const borderStrong = isDark ? shiftLightness(c.border, 9) : shiftLightness(c.border, -8);
    const divider = isDark ? shiftLightness(c.border, -2) : shiftLightness(c.border, 3);
    const accentFg = getLuminance(c.accent) > 0.56 ? '#1A1917' : '#FFFFFF';
    const dockBg = hexToRgba(c.card, 0.80);
    const dockShadow = isDark ? '-4px 6px 20px rgba(0, 0, 0, 0.36)' : '-4px 6px 20px rgba(0, 0, 0, 0.09)';
    const pairs = [
      ['--usb-bg', c.bg],
      ['--usb-card', c.card],
      ['--usb-topbar', c.topbar],
      ['--usb-toolbar', toolbar],
      ['--usb-surface', c.surface],
      ['--usb-surface-hover', surfaceHover],
      ['--usb-border', c.border],
      ['--usb-border-strong', borderStrong],
      ['--usb-divider', divider],
      ['--usb-ink', c.textMain],
      ['--usb-ink-sub', c.textSub],
      ['--usb-ink-muted', c.textMuted],
      ['--usb-accent', c.accent],
      ['--usb-accent-fg', accentFg],
      ['--usb-dock-bg', dockBg],
      ['--usb-dock-shadow', dockShadow],

      ['--dlb-bg', c.bg],
      ['--dlb-card', c.card],
      ['--dlb-topbar', c.topbar],
      ['--dlb-toolbar', toolbar],
      ['--dlb-surface', c.surface],
      ['--dlb-surface-hover', surfaceHover],
      ['--dlb-border', c.border],
      ['--dlb-border-strong', borderStrong],
      ['--dlb-divider', divider],
      ['--dlb-ink', c.textMain],
      ['--dlb-ink-sub', c.textSub],
      ['--dlb-ink-muted', c.textMuted],
      ['--dlb-accent', c.accent],
      ['--dlb-accent-fg', accentFg],
    ];
    [drawer, handle].forEach((el) => {
      if (!el) return;
      pairs.forEach(([k, v]) => el.style.setProperty(k, v, 'important'));
    });
  }

  function parseAlphaFromCss(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'transparent') return 0;
    const m = s.match(/rgba?\([^,]+,[^,]+,[^,]+(?:[,/]\s*([\d.]+)(%?))?\)/i);
    if (m && m[1] !== undefined) {
      const a = parseFloat(m[1]);
      return m[2] === '%' ? a / 100 : a;
    }
    return 1;
  }

  function pickFirstVisibleHex(candidates, fallbackHex) {
    for (const raw of candidates) {
      if (!raw) continue;
      const alpha = parseAlphaFromCss(raw);
      if (alpha < 0.18) continue;
      const hex = cssColorToHex(raw);
      if (hex) return hex;
    }
    return fallbackHex;
  }

  function sampleThemeColorsFromDom() {
    const out = { ...FALLBACK_COLORS };
    try {
      const rootCs = win.getComputedStyle(doc.documentElement);
      const bodyCs = doc.body ? win.getComputedStyle(doc.body) : rootCs;
      const mesEl = doc.querySelector('#chat .mes:not(.smallSysMes)');
      const mesCs = mesEl ? win.getComputedStyle(mesEl) : null;
      const mesTextEl = doc.querySelector('#chat .mes:not(.smallSysMes) .mes_text');
      const mesTextCs = mesTextEl ? win.getComputedStyle(mesTextEl) : null;

      const gv = (name) => rootCs.getPropertyValue(name).trim();

      const bgHex = pickFirstVisibleHex([
        gv('--theme-bg'), gv('--panel'), gv('--ios-bg'), gv('--d-bg'),
        bodyCs.backgroundColor, gv('--SmartThemeChatTintColor'), gv('--SmartThemeBlurTintColor'),
      ], FALLBACK_COLORS.bg);
      const isDark = getLuminance(bgHex) < 0.44;
      out.bg = bgHex;

      out.card = pickFirstVisibleHex([
        gv('--theme-card-bg'), gv('--paper'), gv('--my-surface'), gv('--d-panel'),
        mesCs?.backgroundColor, gv('--SmartThemeBlurTintColor'),
      ], isDark ? shiftLightness(bgHex, 6) : '#FFFFFF');

      out.topbar = pickFirstVisibleHex([
        gv('--theme-topbar-bg'), gv('--bar-bg'), gv('--theme-user-bg'), gv('--d-panel-2'),
        gv('--SmartThemeUserMesBlurTintColor'),
      ], isDark ? shiftLightness(bgHex, -3) : shiftLightness(bgHex, -4));

      out.surface = pickFirstVisibleHex([
        gv('--theme-surface'), gv('--field'), gv('--my-accent-soft'), gv('--d-field'),
      ], isDark ? shiftLightness(out.card, 6) : shiftLightness(bgHex, -2.5));

      const rawBorder = gv('--theme-border') || gv('--my-accent-border') || gv('--line-strong') || gv('--d-sep') || gv('--SmartThemeBorderColor');
      const rgbaM = rawBorder.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/i);
      if (rgbaM) {
        const a = clamp(parseFloat(rgbaM[4]), 0.12, 1);
        const bgRgb = hexToRgb(out.bg);
        out.border = rgbToHex(
          parseInt(rgbaM[1], 10) * a + bgRgb.r * (1 - a),
          parseInt(rgbaM[2], 10) * a + bgRgb.g * (1 - a),
          parseInt(rgbaM[3], 10) * a + bgRgb.b * (1 - a)
        );
      } else {
        out.border = pickFirstVisibleHex([rawBorder], isDark ? shiftLightness(out.card, 14) : shiftLightness(out.bg, -10));
      }

      let textMain = pickFirstVisibleHex([
        gv('--theme-text-main'), gv('--ink'), gv('--ios-ink'), gv('--d-text'),
        mesTextCs?.color, gv('--SmartThemeBodyColor'), bodyCs.color,
      ], isDark ? '#ECEBE8' : '#242320');
      if (Math.abs(getLuminance(textMain) - getLuminance(out.bg)) < 0.25) {
        textMain = isDark ? '#ECEBE8' : '#242320';
      }
      out.textMain = textMain;

      out.textSub = pickFirstVisibleHex([
        gv('--theme-text-sub'), gv('--ink-2'), gv('--ink-3'), gv('--SmartThemeEmColor'),
      ], isDark ? shiftLightness(textMain, -14) : shiftLightness(textMain, 18));

      out.textMuted = pickFirstVisibleHex([
        gv('--theme-text-muted'), gv('--ink-4'), gv('--d-muted'), gv('--SmartThemeEmColor'),
      ], isDark ? shiftLightness(textMain, -28) : shiftLightness(textMain, 34));

      let accent = pickFirstVisibleHex([
        gv('--theme-accent'), gv('--my-accent'), gv('--ctl-accent'), gv('--accent'),
        gv('--SmartThemeQuoteColor'), gv('--SmartThemeUnderlineColor'),
      ], isDark ? '#D4D2CC' : '#2C2A26');
      if (Math.abs(getLuminance(accent) - getLuminance(out.card)) < 0.16) {
        accent = isDark ? '#D8D6D0' : '#2C2A26';
      }
      out.accent = accent;
    } catch (_) {}
    return out;
  }

  function readNativeThemeColors() {
    const ov = doc.getElementById(PALETTE_OVERRIDE_STYLE_ID);
    const vSt = doc.getElementById(PALETTE_VARS_STYLE_ID);
    const prevOvDisabled = ov ? ov.disabled : false;
    const prevVarsDisabled = vSt ? vSt.disabled : false;
    if (ov) ov.disabled = true;
    if (vSt) vSt.disabled = true;

    const out = sampleThemeColorsFromDom();

    if (ov) ov.disabled = prevOvDisabled;
    if (vSt) vSt.disabled = prevVarsDisabled;
    cachedNativeThemeColors = out;
    if (!hasAnyPaletteOverride(STATE.palette)) {
      syncSidebarThemeColors();
    }
    return { ...out };
  }

  function syncSidebarThemeColors() {
    if (STATE.sidebarFixedColor) {
      applySidebarAdaptiveVars(SIDEBAR_FIXED_MONO_COLORS);
      return;
    }
    const pal = STATE.palette;
    if (pal && pal.enabled && pal.globalShift && pal.colors) {
      applySidebarAdaptiveVars(pal.colors);
      return;
    }
    if (hasAnyPaletteOverride(pal)) {
      const live = sampleThemeColorsFromDom();
      applySidebarAdaptiveVars(live);
      return;
    }
    applySidebarAdaptiveVars(cachedNativeThemeColors);
  }

  function hexToHsl(hex) {
    const { r: r0, g: g0, b: b0 } = hexToRgb(hex);
    const r = r0 / 255;
    const g = g0 / 255;
    const b = b0 / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let hDeg = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) hDeg = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) hDeg = ((b - r) / d + 2) * 60;
      else hDeg = ((r - g) / d + 4) * 60;
    }
    return { h: Math.round(hDeg), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hslToHex(hDeg, sPct, lPct) {
    const hNorm = (((hDeg % 360) + 360) % 360) / 360;
    const s = clamp(sPct, 0, 100) / 100;
    const l = clamp(lPct, 0, 100) / 100;
    if (s === 0) {
      const v = Math.round(l * 255);
      return rgbToHex(v, v, v);
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return rgbToHex(hue2rgb(hNorm + 1 / 3) * 255, hue2rgb(hNorm) * 255, hue2rgb(hNorm - 1 / 3) * 255);
  }

  function rgbToHsv(r0, g0, b0) {
    const r = r0 / 255;
    const g = g0 / 255;
    const b = b0 / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let hDeg = 0;
    if (d !== 0) {
      if (max === r) hDeg = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) hDeg = ((b - r) / d + 2) * 60;
      else hDeg = ((r - g) / d + 4) * 60;
    }
    const s = max === 0 ? 0 : d / max;
    const v = max;
    return { h: hDeg, s, v };
  }

  function hsvToRgb(hDeg, s, v) {
    const c = v * s;
    const hh = (((hDeg % 360) + 360) % 360) / 60;
    const x = c * (1 - Math.abs((hh % 2) - 1));
    let r = 0, g = 0, b = 0;
    if (hh < 1) { r = c; g = x; }
    else if (hh < 2) { r = x; g = c; }
    else if (hh < 3) { g = c; b = x; }
    else if (hh < 4) { g = x; b = c; }
    else if (hh < 5) { r = x; b = c; }
    else { r = c; b = x; }
    const m = v - c;
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
    };
  }

  function hexToRgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function shiftLightness(hex, deltaL) {
    const { h: hh, s, l } = hexToHsl(hex);
    return hslToHex(hh, s, clamp(l + deltaL, 4, 99));
  }

  function generateHarmonyPalette(hue, sat, lig, rawMode = false) {
    const hDeg = ((Math.round(hue) % 360) + 360) % 360;
    const s = clamp(Math.round(sat), 0, 100);
    const l = clamp(Math.round(lig), 0, 100);
    const bg = hslToHex(hDeg, s, l);
    if (rawMode) {
      const rawDark = getLuminance(bg) < 0.48;
      const cardL = rawDark ? clamp(l + 6, 8, 94) : clamp(l + 5, 16, 99.5);
      const topL = rawDark ? clamp(l - 5, 4, 88) : clamp(l - 6, 12, 94);
      const surfL = rawDark ? clamp(l + 10, 12, 95) : clamp(l - 3, 14, 96);
      const bordL = rawDark ? clamp(l + 16, 18, 96) : clamp(l - 12, 16, 90);
      const accL = rawDark ? clamp(Math.max(l + 38, 76), 70, 92) : clamp(Math.min(l - 38, 28), 14, 34);
      return {
        bg,
        card: hslToHex(hDeg, s, cardL),
        topbar: hslToHex(hDeg, s, topL),
        surface: hslToHex(hDeg, s, surfL),
        border: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.85), 0, 100), bordL),
        accent: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.max(s, 30), 0, 96), accL),
        textMain: rawDark ? '#F5F4F2' : '#1E1D1B',
        textSub: rawDark ? '#D6D4D0' : '#4A4844',
        textMuted: rawDark ? '#A8A59E' : '#7A7770',
      };
    }
    const isDark = l < 42;

    if (isDark) {
      const cardL = clamp(l + 6, 8, 92);
      const topL = clamp(l - 4, 4, 88);
      const surfL = clamp(l + 11, 12, 94);
      const bordL = clamp(l + 17, 18, 96);
      const accL = clamp(Math.max(l + 42, 76), 72, 92);
      return {
        bg,
        card: hslToHex(hDeg, s, cardL),
        topbar: hslToHex(hDeg, s, topL),
        surface: hslToHex(hDeg, s, surfL),
        border: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.78), 0, 100), bordL),
        accent: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.max(s, 30), 0, 90), accL),
        textMain: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.12), 0, 14), 94),
        textSub: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.12), 0, 14), 79),
        textMuted: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.10), 0, 12), 62),
      };
    }

    const tNorm = clamp((l - 42) / 58, 0, 1);
    const airyBgL = clamp(89.0 + tNorm * 7.5, 89.0, 96.5);
    const airyBgS = s === 0 ? 0 : clamp(Math.round(s * 0.94), 0, 96);
    const airyCardL = clamp(94.0 + tNorm * 5.2, 94.0, 99.2);
    const airyCardS = s === 0 ? 0 : clamp(Math.round(s * 0.72), 0, 76);
    const airyTopL = clamp(84.5 + tNorm * 9.0, 84.5, 93.5);
    const airyTopS = s === 0 ? 0 : clamp(Math.round(s * 0.98), 0, 98);
    const airySurfL = clamp(90.5 + tNorm * 6.0, 90.5, 96.5);
    const airySurfS = s === 0 ? 0 : clamp(Math.round(s * 0.88), 0, 92);
    const airyBordL = clamp(80.0 + tNorm * 10.0, 80.0, 90.0);
    const airyBordS = s === 0 ? 0 : clamp(Math.round(s * 0.92), 0, 95);
    const accL = clamp(Math.min(l - 12, 44), 22, 46);
    return {
      bg: hslToHex(hDeg, airyBgS, airyBgL),
      card: hslToHex(hDeg, airyCardS, airyCardL),
      topbar: hslToHex(hDeg, airyTopS, airyTopL),
      surface: hslToHex(hDeg, airySurfS, airySurfL),
      border: hslToHex(hDeg, airyBordS, airyBordL),
      accent: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.95), 6, 95), accL),
      textMain: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.20), 0, 20), 15),
      textSub: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.18), 0, 18), 35),
      textMuted: hslToHex(hDeg, s === 0 ? 0 : clamp(Math.round(s * 0.15), 0, 15), 52),
    };
  }

  function cloneSimpleMap(obj) {
    const out = {};
    if (!obj || typeof obj !== 'object') return out;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    }
    return out;
  }

  function nativePaletteState() {
    const base = readNativeThemeColors();
    const hsl = hexToHsl(base.bg || '#F5F4F0');
    return {
      enabled: false,
      globalShift: false,
      hue: hsl.h,
      sat: hsl.s,
      lig: hsl.l,
      colors: base,
      rawMode: false,
      varOverrides: {},
      literalOverrides: {},
      ruleOverrides: {},
      smartOverrides: {},
    };
  }

  function clonePalette(p) {
    const def = nativePaletteState();
    if (!p || typeof p !== 'object') return def;
    const c = p.colors && typeof p.colors === 'object' ? p.colors : {};
    const colors = {};
    for (const k of Object.keys(FALLBACK_COLORS)) {
      colors[k] = typeof c[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(c[k])
        ? c[k].toUpperCase()
        : (def.colors[k] || FALLBACK_COLORS[k]);
    }
    return {
      enabled: Boolean(p.enabled),
      globalShift: Boolean(p.globalShift),
      rawMode: Boolean(p.rawMode),
      hue: Number.isFinite(Number(p.hue)) ? clamp(Math.round(Number(p.hue)), 0, 360) : def.hue,
      sat: Number.isFinite(Number(p.sat)) ? clamp(Math.round(Number(p.sat)), 0, 100) : def.sat,
      lig: Number.isFinite(Number(p.lig)) ? clamp(Math.round(Number(p.lig)), 0, 100) : def.lig,
      colors,
      varOverrides: cloneSimpleMap(p.varOverrides),
      literalOverrides: cloneSimpleMap(p.literalOverrides),
      ruleOverrides: cloneSimpleMap(p.ruleOverrides),
      smartOverrides: cloneSimpleMap(p.smartOverrides),
    };
  }

  const IDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((resolve, reject) => {
        try {
          const req = win.indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
          };
          req.onsuccess = (e) => { this.db = e.target.result; resolve(this.db); };
          req.onerror = (e) => reject(e.target.error);
        } catch (err) {
          reject(err);
        }
      });
    },
    async get(key) {
      try {
        const db = await this.open();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        return null;
      }
    },
    async set(key, value) {
      try {
        const db = await this.open();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const req = tx.objectStore(IDB_STORE).put(value, key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      } catch (_) {}
    },
    async del(key) {
      if (!key) return;
      try {
        const db = await this.open();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const req = tx.objectStore(IDB_STORE).delete(key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      } catch (_) {}
    },
  };

  function isBlobOrFile(val) {
    if (!val || typeof val !== 'object') return false;
    if (typeof Blob !== 'undefined' && val instanceof Blob) return true;
    if (win && typeof win.Blob !== 'undefined' && val instanceof win.Blob) return true;
    const tag = Object.prototype.toString.call(val);
    if (tag === '[object Blob]' || tag === '[object File]') return true;
    return typeof val.size === 'number' && typeof val.slice === 'function';
  }

  function getSizeMB(data) {
    if (!data) return '0.00';
    if (isBlobOrFile(data)) return (data.size / 1024 / 1024).toFixed(2);
    if (typeof data === 'string') return ((data.length * 0.75) / 1024 / 1024).toFixed(2);
    return '0.00';
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const Reader = win.FileReader || FileReader;
      const r = new Reader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    try {
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
      const parts = dataUrl.split(',');
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8 = new Uint8Array(n);
      while (n--) u8[n] = bstr.charCodeAt(n);
      const BlobCtor = (win && win.Blob) ? win.Blob : Blob;
      return new BlobCtor([u8], { type: mime });
    } catch (_) {
      return null;
    }
  }

  function resolvePreviewUrl(entry) {
    if (!entry) return '';
    const raw = (typeof entry === 'object' && !isBlobOrFile(entry) && entry.data) ? entry.data : entry;
    if (!raw) return '';
    const urlMaker = (win && win.URL && typeof win.URL.createObjectURL === 'function') ? win.URL : URL;
    if (isBlobOrFile(raw)) {
      if (blobUrlCache.has(raw)) return blobUrlCache.get(raw);
      try {
        const u = urlMaker.createObjectURL(raw);
        blobUrlCache.set(raw, u);
        return u;
      } catch (_) {
        return '';
      }
    }
    const str = String(raw);
    if (str.startsWith('data:image/')) {
      if (blobUrlCache.has(str)) return blobUrlCache.get(str);
      const b = dataUrlToBlob(str);
      if (b) {
        try {
          const u = urlMaker.createObjectURL(b);
          blobUrlCache.set(str, u);
          return u;
        } catch (_) {}
      }
    }
    return str;
  }

  function compressToWebpBlob(inputData, maxDim = 2048, quality = 0.86) {
    return new Promise((resolve) => {
      try {
        if (!inputData) return resolve({ blob: inputData, compressed: false });
        if (isBlobOrFile(inputData) && inputData.type === 'image/gif') {
          return resolve({ blob: inputData, compressed: false, isGif: true });
        }
        if (typeof inputData === 'string' && inputData.startsWith('data:image/gif')) {
          return resolve({ blob: inputData, compressed: false, isGif: true });
        }
        const runWithUrl = (rawUrl) => {
          const img = new Image();
          img.onerror = () => resolve({ blob: inputData, compressed: false });
          img.onload = () => {
            try {
              let w = img.naturalWidth || img.width;
              let hgt = img.naturalHeight || img.height;
              if (w > maxDim || hgt > maxDim) {
                if (w > hgt) {
                  hgt = Math.round((hgt * maxDim) / w);
                  w = maxDim;
                } else {
                  w = Math.round((w * maxDim) / hgt);
                  hgt = maxDim;
                }
              }
              const canvas = doc.createElement('canvas');
              canvas.width = w;
              canvas.height = hgt;
              const c2d = canvas.getContext('2d');
              if (!c2d) return resolve({ blob: inputData, compressed: false });
              c2d.clearRect(0, 0, w, hgt);
              c2d.imageSmoothingEnabled = true;
              c2d.imageSmoothingQuality = 'high';
              c2d.drawImage(img, 0, 0, w, hgt);
              if (typeof canvas.toBlob === 'function') {
                canvas.toBlob((wb) => {
                  canvas.width = 0;
                  canvas.height = 0;
                  if (!wb) return resolve({ blob: inputData, compressed: false });
                  if (isBlobOrFile(inputData) && inputData.size > 0 && wb.size >= inputData.size) {
                    return resolve({ blob: inputData, compressed: true });
                  }
                  resolve({ blob: wb, compressed: true });
                }, 'image/webp', quality);
              } else {
                const out = canvas.toDataURL('image/webp', quality);
                canvas.width = 0;
                canvas.height = 0;
                resolve({ blob: out, compressed: true });
              }
            } catch (_) {
              resolve({ blob: inputData, compressed: false });
            }
          };
          img.src = rawUrl;
        };

        if (isBlobOrFile(inputData)) {
          blobToDataUrl(inputData).then(runWithUrl).catch(() => resolve({ blob: inputData, compressed: false }));
        } else if (typeof inputData === 'string') {
          runWithUrl(inputData);
        } else {
          resolve({ blob: inputData, compressed: false });
        }
      } catch (_) {
        resolve({ blob: inputData, compressed: false });
      }
    });
  }

  const TABS = [
    { id: 'archive', label: 'Archive', url: 'https://daylight.blog/journal/archive' },
  ];

  const STATE = {
    open: false,
    tab: 'archive',
    visibleTabs: ['archive'],
    tabOrder: [],
    tabsMenuOpen: false,
    storeOpen: false,
    storeFilter: 'all',
    storeSearch: '',
    storeLayout: 'list',

    personaLayout: 'list',
    personaGroupsData: { groups: [], map: {} },

    friendFilter: '',
    friendTagId: 'ALL',
    friendLayout: 'list',

    chatsLoading: false,
    chats: [],
    chatFilter: '',
    openActionChatId: null,

    loreBooks: [],
    loreBookName: '',
    loreEntries: [],
    loreFilter: 'all',
    loreSearch: '',
    loreReplaceOpen: false,
    loreReplaceText: '',
    loreMatchRefs: [],
    loreMatchIdx: 0,
    loreDirty: false,
    loreAllExpanded: false,

    imageReplacements: {},
    textOverrides: {},
    showEdgeHandle: true,
    edgeTopPct: 28,
    sidebarFixedColor: false,
    palette: {
      enabled: false,
      globalShift: false,
      rawMode: false,
      hue: 40,
      sat: 16,
      lig: 95,
      colors: { ...FALLBACK_COLORS },
      varOverrides: {},
      literalOverrides: {},
      ruleOverrides: {},
      smartOverrides: {},
    },
    palHardcodedMode: 'cluster',
    palSelectorCategory: 'ALL',
    palSelectorSearch: '',
    palCollapsedCats: new Set(),
    palAllExpanded: false,

    lab: {
      enabled: false,
      presetId: 'liquid',
      mode: 'liquid',
      tintMode: 'auto',
      blur: 18,
      opacity: 36,
      saturate: 185,
      brightness: 106,
      specular: 78,
      borderOpacity: 52,
      shadowDepth: 65,
      radius: 18,
      pierceBg: true,
      ambientMesh: true,
      glassifySvgBg: true,
      scope: {
        messages: true,
        topbar: true,
        input: true,
        drawers: true,
        decor: true,
        sidebar: false,
      },
    },

    fonts: [],
    activeFontId: '',
    fontScope: 'all',
    fontTypo: {
      scope: 'chat',
      fontSize: 0,
      lineHeight: 0,
      paragraphSpacing: 0,
      letterSpacing: 0,
    },
    fontAddMode: 'url',
    fontAddCollapsed: false,
    fontTypoCollapsed: true,
    lastGachaId: '',
    helpModalOpen: false,
    themeGroupsData: { groups: [], map: {} },
    themeGroupFilter: 'ALL',
    themeSearchFilter: '',
    lastRandomTheme: '',
    themeRandomPoolKey: 'ALL',
    extModEnabled: [],
    extLocalMeta: {},
    extModFolder: 'modules',
    gachaAnimEnabled: true,
    gachaPoolKey: '',
    savedBaselineJson: '',
    dirty: false,
    compressDefault: true,
    slotCompressMap: new Map(),
    archives: {},
    activeArchiveId: '',
    archiveGroupFilter: 'ALL',

    themeBindings: {
      autoSync: true,
      disableOnUnbound: true,
      map: {},
    },
    bindSelectedTheme: '',
    bindThemeDropOpen: false,
    bindThemeSearch: '',
    bindThemeDropFilter: 'all',
    bindScriptSearch: '',
    bindScriptFilter: 'all',
    bindFolderFilter: 'ALL',
    bindExpandedFolders: new Set(),

    scriptsSearch: '',
    scriptsStatusFilter: 'all',
    scriptsFolderFilter: 'ALL',
    scriptsExpandedId: '',
    scriptsExpandedFolders: new Set(),
    scriptsDrafts: {},
    scriptsSortMode: false,

    apiVault: [],
    apiGroups: [],
    apiActiveId: '',
    apiSearch: '',
    apiGroupFilter: 'ALL',
    apiScopeFilter: 'all',
    apiExpandedId: '',
    apiExpandedGroups: new Set(),
    apiSortMode: false,

    presetSelectedName: '',
    presetDropOpen: false,
    presetDropSearch: '',
    presetDropGroupFilter: 'ALL',
    presetPromptSearch: '',
    presetStatusFilter: 'all',
    presetGroupFilter: 'ALL',
    presetExpandedPromptId: '',
    presetExpandedGroups: new Set(),
    presetDrafts: {},
    presetSortMode: false,
    loreSortMode: false,
    drawerWidth: 0,
    drawerHeight: 0,
    openStripPopover: '',
    popOpenedAt: 0,
  };

  const UI = {};

  function getCurrentThemeName() {
    try {
      const th = doc.querySelector('#themes') || doc.querySelector('#theme');
      if (th && th.value && th.value.trim()) return th.value.trim().replace(/\.(css|less)$/i, '');
      const c = ctx();
      if (c?.powerUserSettings?.theme) return String(c.powerUserSettings.theme).trim().replace(/\.css$/i, '');
    } catch (_) {}
    return '当前美化';
  }

  function getThemeCssText() {
    const ta =
      doc.querySelector('#customCSS') ||
      doc.querySelector('#CustomCSS') ||
      doc.querySelector('#custom_css') ||
      doc.querySelector('#CustomCSS-textAreaBlock textarea') ||
      doc.querySelector('textarea[data-for="customCSS"]') ||
      doc.querySelector('textarea[data-for="CustomCSS"]');
    if (ta && typeof ta.value === 'string' && ta.value.trim()) return ta.value;
    const c = ctx();
    if (c && c.powerUserSettings && typeof c.powerUserSettings.custom_css === 'string' && c.powerUserSettings.custom_css.trim()) {
      return c.powerUserSettings.custom_css;
    }
    const st = doc.getElementById('custom-style') || doc.getElementById('custom_style');
    return st && st.textContent ? st.textContent : '';
  }

  function cloneReplacements(src) {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    for (const [k, v] of Object.entries(src)) {
      if (!v || !v.data) continue;
      out[k] = {
        data: v.data,
        isRemoteUrl: Boolean(v.isRemoteUrl || (typeof v.data === 'string' && /^https?:\/\//i.test(v.data))),
        sizeMB: v.sizeMB || (typeof v.data === 'string' && /^https?:\/\//i.test(v.data) ? '图床' : getSizeMB(v.data)),
        origSizeMB: v.origSizeMB || v.sizeMB || (typeof v.data === 'string' && /^https?:\/\//i.test(v.data) ? '图床' : getSizeMB(v.data)),
        compressed: Boolean(v.compressed),
        label: String(v.label || ''),
        cssVar: String(v.cssVar || ''),
      };
    }
    return out;
  }

  function cloneTextOverrides(src) {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  }

  function stateFingerprint() {
    const repSum = {};
    for (const [u, v] of Object.entries(STATE.imageReplacements || {})) {
      if (!v || !v.data) continue;
      if (isBlobOrFile(v.data)) repSum[u] = `B:${v.data.size}:${v.data.type}:${v.compressed ? 1 : 0}`;
      else if (typeof v.data === 'string') repSum[u] = `S:${v.data.length}:${v.data.slice(0, 64)}:${v.compressed ? 1 : 0}`;
    }
    return JSON.stringify({
      rep: repSum,
      txt: STATE.textOverrides || {},
      pal: STATE.palette,
      font: { id: STATE.activeFontId || '', scope: STATE.fontScope || 'all', typo: STATE.fontTypo || null },
      lab: STATE.lab,
    });
  }

  function updateDirtyFlag() {
    STATE.dirty = stateFingerprint() !== STATE.savedBaselineJson;
    if (UI.dirtyDot) UI.dirtyDot.classList.toggle('is-on', STATE.dirty);
    if (UI.saveShortcutBtn) UI.saveShortcutBtn.classList.toggle('is-dirty', STATE.dirty);
  }

  function markBaselineClean() {
    STATE.savedBaselineJson = stateFingerprint();
    STATE.dirty = false;
    updateDirtyFlag();
  }

  const SMART_THEME_FIELDS = [
    { varName: '--SmartThemeBodyColor', jsonKey: 'main_text_color', label: '正文主文字' },
    { varName: '--SmartThemeEmColor', jsonKey: 'italics_text_color', label: '斜体 / 旁白文字' },
    { varName: '--SmartThemeQuoteColor', jsonKey: 'quote_text_color', label: '引号 / 对话高亮' },
    { varName: '--SmartThemeUnderlineColor', jsonKey: 'underline_text_color', label: '下划线 / 强调色' },
    { varName: '--SmartThemeChatTintColor', jsonKey: 'chat_tint_color', label: '聊天区底色' },
    { varName: '--SmartThemeBlurTintColor', jsonKey: 'blur_tint_color', label: 'UI 面板 / 抽屉底色' },
    { varName: '--SmartThemeBotMesBlurTintColor', jsonKey: 'bot_mes_blur_tint_color', label: 'AI 消息卡片底色' },
    { varName: '--SmartThemeUserMesBlurTintColor', jsonKey: 'user_mes_blur_tint_color', label: '用户消息卡片底色' },
    { varName: '--SmartThemeShadowColor', jsonKey: 'shadow_color', label: '阴影 / 输入框辅助色' },
    { varName: '--SmartThemeBorderColor', jsonKey: 'border_color', label: '边框与分割线' },
    { varName: '--SmartThemeFastUIBGColor', jsonKey: '', label: '快速 UI 背景色' },
  ];

  const CSS_NAMED_COLORS = {
    white: '#FFFFFF', black: '#000000', silver: '#C0C0C0', gray: '#808080', grey: '#808080',
    darkgray: '#A9A9A9', darkgrey: '#A9A9A9', dimgray: '#696969', dimgrey: '#696969',
    lightgray: '#D3D3D3', lightgrey: '#D3D3D3', gainsboro: '#DCDCDC', whitesmoke: '#F5F5F5',
    snow: '#FFFAFA', ivory: '#FFFFF0', linen: '#FAF0E6', beige: '#F5F5DC', cornsilk: '#FFF8DC',
    seashell: '#FFF5EE', oldlace: '#FDF5E6', floralwhite: '#FFFAF0', ghostwhite: '#F8F8FF',
    aliceblue: '#F0F8FF', lavender: '#E6E6FA', lavenderblush: '#FFF0F5', mistyrose: '#FFE4E1',
    pink: '#FFC0CB', lightpink: '#FFB6C1', hotpink: '#FF69B4', deeppink: '#FF1493',
    palevioletred: '#DB7093', crimson: '#DC143C', red: '#FF0000', darkred: '#8B0000',
    firebrick: '#B22222', indianred: '#CD5C5C', lightcoral: '#F08080', salmon: '#FA8072',
    tomato: '#FF6347', coral: '#FF7F50', orange: '#FFA500', darkorange: '#FF8C00',
    gold: '#FFD700', yellow: '#FFFF00', lightyellow: '#FFFFE0', khaki: '#F0E68C',
    peachpuff: '#FFDAB9', wheat: '#F5DEB3', tan: '#D2B48C', burlywood: '#DEB887',
    rosybrown: '#BC8F8F', sandybrown: '#F4A460', peru: '#CD853F', chocolate: '#D2691E',
    sienna: '#A0522D', saddlebrown: '#8B4513', brown: '#A52A2A', maroon: '#800000',
    green: '#008000', darkgreen: '#006400', forestgreen: '#228B22', seagreen: '#2E8B57',
    mediumseagreen: '#3CB371', olive: '#808000', olivedrab: '#6B8E23', yellowgreen: '#9ACD32',
    lime: '#00FF00', lightgreen: '#90EE90', palegreen: '#98FB98', mintcream: '#F5FFFA',
    honeydew: '#F0FFF0', teal: '#008080', darkcyan: '#008B8B', cyan: '#00FFFF', aqua: '#00FFFF',
    lightcyan: '#E0FFFF', paleturquoise: '#AFEEEE', turquoise: '#40E0D0', skyblue: '#87CEEB',
    lightskyblue: '#87CEFA', deepskyblue: '#00BFFF', dodgerblue: '#1E90FF',
    cornflowerblue: '#6495ED', steelblue: '#4682B4', royalblue: '#4169E1', blue: '#0000FF',
    mediumblue: '#0000CD', darkblue: '#00008B', navy: '#000080', midnightblue: '#191970',
    slateblue: '#6A5ACD', indigo: '#4B0082', purple: '#800080', darkviolet: '#9400D3',
    blueviolet: '#8A2BE2', mediumpurple: '#9370DB', plum: '#DDA0DD', violet: '#EE82EE',
    orchid: '#DA70D6', thistle: '#D8BFD8', magenta: '#FF00FF', fuchsia: '#FF00FF',
    slategray: '#708090', slategrey: '#708090', lightslategray: '#778899', lightslategrey: '#778899',
    darkslategray: '#2F4F4F', darkslategrey: '#2F4F4F',
  };
  const CSS_NAMED_COLOR_PATTERN = Object.keys(CSS_NAMED_COLORS).sort((a, b) => b.length - a.length).join('|');

  function parseCssColorRgba(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'transparent' || s === 'none') return null;
    const h8 = s.match(/^#([0-9a-fA-F]{8})$/);
    if (h8) {
      const code = h8[1];
      return {
        r: parseInt(code.slice(0, 2), 16),
        g: parseInt(code.slice(2, 4), 16),
        b: parseInt(code.slice(4, 6), 16),
        a: parseInt(code.slice(6, 8), 16) / 255,
      };
    }
    const h4 = s.match(/^#([0-9a-fA-F]{4})$/);
    if (h4) {
      const c = h4[1];
      return {
        r: parseInt(c[0] + c[0], 16),
        g: parseInt(c[1] + c[1], 16),
        b: parseInt(c[2] + c[2], 16),
        a: parseInt(c[3] + c[3], 16) / 255,
      };
    }
    const h6 = s.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
    if (h6) {
      const rgb = hexToRgb(s);
      return { ...rgb, a: 1 };
    }
    const rgbM = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/i);
    if (rgbM) {
      let a = 1;
      if (rgbM[4] !== undefined) a = rgbM[5] === '%' ? parseFloat(rgbM[4]) / 100 : parseFloat(rgbM[4]);
      return {
        r: clamp(Math.round(parseFloat(rgbM[1])), 0, 255),
        g: clamp(Math.round(parseFloat(rgbM[2])), 0, 255),
        b: clamp(Math.round(parseFloat(rgbM[3])), 0, 255),
        a: clamp(a, 0, 1),
      };
    }
    const hslM = s.match(/^hsla?\(\s*([\d.+-]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/i);
    if (hslM) {
      let a = 1;
      if (hslM[4] !== undefined) a = hslM[5] === '%' ? parseFloat(hslM[4]) / 100 : parseFloat(hslM[4]);
      const hex = hslToHex(parseFloat(hslM[1]), parseFloat(hslM[2]), parseFloat(hslM[3]));
      const rgb = hexToRgb(hex);
      return { ...rgb, a: clamp(a, 0, 1) };
    }
    const lower = s.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(CSS_NAMED_COLORS, lower)) {
      const rgb = hexToRgb(CSS_NAMED_COLORS[lower]);
      return { ...rgb, a: 1 };
    }
    return null;
  }

  function formatColorWithAlpha(hex, alpha) {
    const a = Number.isFinite(alpha) ? clamp(alpha, 0, 1) : 1;
    if (a >= 0.995) return hex.toUpperCase();
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
  }

  function stripCssComments(css) {
    return String(css || '').replace(/\/\*[\s\S]*?\*\//g, '');
  }

  function maskUrlsInCss(css) {
    const urls = [];
    const masked = String(css || '').replace(/url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)/gi, (m) => {
      const idx = urls.length;
      urls.push(m);
      return `__USB_URL_${idx}__`;
    });
    return { masked, urls };
  }

  function unmaskUrlsInCss(masked, urls) {
    return String(masked || '').replace(/__USB_URL_(\d+)__/g, (_, i) => urls[Number(i)] || '');
  }

  function colorDistSq(rgb1, rgb2) {
    const dr = rgb1.r - rgb2.r;
    const dg = rgb1.g - rgb2.g;
    const db = rgb1.b - rgb2.b;
    return dr * dr + dg * dg + db * db;
  }

  function guessColorVarRole(varName) {
    const n = String(varName || '').toLowerCase();
    if (/bg|paper|panel|canvas|back|底|背景/.test(n)) return '背景';
    if (/text|ink|font|name|title|字|文/.test(n)) return '文字';
    if (/border|line|rule|sep|divider|框|线/.test(n)) return '边框';
    if (/accent|hl|quote|active|golden|强调|高亮/.test(n)) return '强调';
    if (/card|surface|field|ctl|btn|卡片|控件/.test(n)) return '表面';
    return '变量';
  }

  const ST_NATIVE_CATEGORIES = [
    { id: 'input', label: '输入框与底栏', isNative: true },
    { id: 'message', label: '消息卡片与正文', isNative: true },
    { id: 'avatar', label: '头像与角色列表', isNative: true },
    { id: 'topbar', label: '顶栏与设置抽屉', isNative: true },
    { id: 'canvas', label: '聊天区与全局背景', isNative: true },
    { id: 'controls', label: '弹窗与通用控件', isNative: true },
    { id: 'custom', label: '其他 / 美化自定义类名', isNative: false },
  ];

  const ST_NATIVE_SELECTOR_RULES = [

    { re: /#send_textarea\b/i, cat: 'input', label: '聊天输入框' },
    { re: /#send_but\b|#mes_stop\b|#mes_impersonate\b|#mes_continue\b|#send_but_sheld\b/i, cat: 'input', label: '发送 / 生成按钮' },
    { re: /#qr--bar\b|\.qr--bar\b|\.qr--buttons?\b|\.qr--set\b/i, cat: 'input', label: '快速回复栏 (QR)' },
    { re: /#options_button\b|#options\b|#extensionsMenuButton\b|#extensionsMenu\b|#left_menu_button\b/i, cat: 'input', label: '底部功能 / 魔法棒菜单' },
    { re: /#send_form\b|#form_sheld\b|#nonQRFormItems\b|#leftSendForm\b|#rightSendForm\b|#send_form_sheld\b/i, cat: 'input', label: '底部输入栏' },

    { re: /\.mes_reasoning|\.reasoning\b|\.mes_reasoning_header|\.mes_reasoning_content/i, cat: 'message', label: '思维链折叠区' },
    { re: /\.swipe_left\b|\.swipe_right\b|\.swipes-counter\b/i, cat: 'message', label: '翻页按钮 / 计数' },
    { re: /\.mes_buttons\b|\.extraMesButtons\b|\.mes_button\b|\.mes_edit|\.del_checkbox\b/i, cat: 'message', label: '消息操作按钮' },
    { re: /\.timestamp\b|\.mesIDDisplay\b|\.tokenCounterDisplay\b|\.mes_timer\b/i, cat: 'message', label: '时间戳 / 楼层 / Token' },
    { re: /\.ch_name\b|\.name_text\b/i, cat: 'message', label: '角色名称' },
    { re: /\.mes_text\b[^,{]*\b(?:pre|code)\b|(?:^|[\s>+~])(?:pre|code)(?:$|[\s.:\[,>+~])/i, cat: 'message', label: '代码块 / 行内代码' },
    { re: /\.mes_text\b[^,{]*\b(?:blockquote|q)\b|(?:^|[\s>+~])blockquote(?:$|[\s.:\[,>+~])/i, cat: 'message', label: '引用 / 对话高亮' },
    { re: /\.mes_text\b[^,{]*\bhr\b|(?:^|[\s>+~])hr(?:$|[\s.:\[,>+~])/i, cat: 'message', label: '正文分割线' },
    { re: /\.mes_text\b/i, cat: 'message', label: '消息正文' },
    { re: /is_user\s*=\s*["']?true["']?/i, cat: 'message', label: '用户消息卡片' },
    { re: /is_user\s*=\s*["']?false["']?/i, cat: 'message', label: 'AI 消息卡片' },
    { re: /is_system\s*=\s*["']?true["']?|\.smallSysMes\b/i, cat: 'message', label: '系统消息卡片' },
    { re: /\.mes_block\b/i, cat: 'message', label: '消息内容区' },
    { re: /\.mes(?:$|[\s.:\[,>+~])/i, cat: 'message', label: '消息卡片' },

    { re: /\.mesAvatarWrapper\b|\.avatar\b|#avatar_div\b|#avatar_div_div\b|\.zoomed_avatar\b/i, cat: 'avatar', label: '角色头像框' },
    { re: /\.character_select\b|\.group_select\b|#rm_print_characters_block\b|#rm_characters_block\b|#rm_ch_create_block\b|#hotswap\b|#CharListButtonAndHotSwaps\b|\.bogus_folder_select\b/i, cat: 'avatar', label: '角色列表 / 快捷栏' },

    { re: /#top-bar\b|#top-settings-holder\b|#top-bar-wrapper\b|#top-bar-icon\b/i, cat: 'topbar', label: '顶部导航栏' },
    { re: /\.drawer-icon\b|\.drawer-toggle\b|\.drawer-header\b|\.openIcon\b|\.closedIcon\b/i, cat: 'topbar', label: '顶栏功能图标' },
    { re: /\.drawer-content\b|\.drawer\b|\.openDrawer\b|#left-nav-panel\b|#right-nav-panel\b|#rm_api_block\b|#user-settings-block\b|#ai-config-button\b|#sys-settings-button\b|#advanced-formatting-button\b|#WI-SP-button\b|#rm_button_characters\b|#rm_extensions_block\b|#persona-management-button\b|#backgrounds-button\b|#user-settings-button\b/i, cat: 'topbar', label: '设置抽屉 / 侧边面板' },

    { re: /\.popup\b|\.popup-content\b|\.popup-body\b|\.popup-controls\b|#dialogue_popup\b|#shadow_popup\b/i, cat: 'controls', label: '弹窗对话框' },
    { re: /#world_popup\b|\.world_entry\b|#WorldInfo\b|\.wi-card\b/i, cat: 'controls', label: '世界书面板' },
    { re: /#toast-container\b|\.toast\b|\.toastr\b/i, cat: 'controls', label: '提示通知 (Toast)' },
    { re: /::-webkit-scrollbar|scrollbar/i, cat: 'controls', label: '滚动条' },
    { re: /\.neo-range-slider\b|\.neo-range-input\b|\.range-block\b|input\[type=["']?(?:range|checkbox)["']?\]/i, cat: 'controls', label: '滑块 / 开关控件' },
    { re: /\.text_pole\b|\.textarea_compact\b|\.select2\b/i, cat: 'controls', label: '表单输入框 / 下拉框' },
    { re: /\.menu_button\b|\.interactable\b|\.list-group-item\b|\.inline-drawer/i, cat: 'controls', label: '通用按钮 / 折叠栏' },
    { re: /\.tag\b|\.tags\b|\.tag_name\b|\.tag_view\b/i, cat: 'controls', label: '标签胶囊' },

    { re: /#welcomePanel\b|\.welcomePanel\b|\.welcomeRecent\b/i, cat: 'canvas', label: '欢迎页' },
    { re: /#chat\b/i, cat: 'canvas', label: '聊天滚动区' },
    { re: /#sheld\b/i, cat: 'canvas', label: '聊天主容器' },
    { re: /#bg1\b|#bg_custom\b|#bg_tabs\b|#bg_menu_content\b/i, cat: 'canvas', label: '背景图层' },
    { re: /(?:^|[\s,])(?:body|html|:root)(?:$|[\s.:\[,>+~])/i, cat: 'canvas', label: '全局页面基础' },
    { re: /(?:^|[\s>+~])(?:input|textarea|select|button)(?:$|[\s.:\[,>+~])/i, cat: 'controls', label: '原生表单 / 按钮' },
  ];

  function getCssPropRole(prop) {
    const p = String(prop || '').toLowerCase();
    if (/background/.test(p)) return '背景';
    if (/border/.test(p)) return '边框';
    if (/outline/.test(p)) return '轮廓';
    if (/shadow/.test(p)) return '阴影';
    if (/fill|stroke/.test(p)) return '图标/填色';
    if (/caret|accent/.test(p)) return '光标/控件色';
    if (/decoration|rule/.test(p)) return '装饰线';
    if (/color/.test(p)) return '文字';
    return '色彩';
  }

  function classifySelectorForPalette(selector) {
    const cleanSel = String(selector || '').replace(/\s+/g, ' ').trim();
    for (const rule of ST_NATIVE_SELECTOR_RULES) {
      if (rule.re.test(cleanSel)) {
        const catInfo = ST_NATIVE_CATEGORIES.find((c) => c.id === rule.cat) || ST_NATIVE_CATEGORIES[ST_NATIVE_CATEGORIES.length - 1];
        return {
          isNative: true,
          categoryId: catInfo.id,
          categoryLabel: catInfo.label,
          nativeLabel: rule.label,
        };
      }
    }
    const tail = cleanSel.split(',').pop().trim();
    const parts = tail.split(' ');
    const shortName = parts.slice(-2).join(' ').slice(0, 28) || '自定义类名';
    return {
      isNative: false,
      categoryId: 'custom',
      categoryLabel: '其他 / 美化自定义类名',
      nativeLabel: shortName,
    };
  }

  function walkCssColorTokens(maskedCss, onToken) {
    const src = String(maskedCss || '');
    const len = src.length;
    const blockStack = [];
    const declOccMap = new Map();
    const colorTokenRe = new RegExp(
      `#[0-9a-fA-F]{3,8}\\b|rgba?\\(\\s*[\\d.]+\\s*[,\\s]\\s*[\\d.]+\\s*[,\\s]\\s*[\\d.]+(?:\\s*[,/]\\s*[\\d.]+%?)?\\s*\\)|hsla?\\(\\s*[\\d.+-]+(?:deg)?\\s*[,\\s]\\s*[\\d.]+%\\s*[,\\s]\\s*[\\d.]+%(?:\\s*[,/]\\s*[\\d.]+%?)?\\s*\\)|\\b(?:${CSS_NAMED_COLOR_PATTERN})\\b`,
      'gi'
    );

    let i = 0;
    let segStart = 0;

    const getAtPrefix = () => blockStack
      .filter((b) => b.kind === 'at')
      .map((b) => b.header)
      .join(' | ');

    const isInKeyframes = () => blockStack.some((b) => b.kind === 'keyframes');
    const topBlock = () => (blockStack.length ? blockStack[blockStack.length - 1] : null);

    const processDeclRange = (startIdx, endIdx) => {
      const tb = topBlock();
      if (!tb || (tb.kind !== 'rule' && tb.kind !== 'keyframeStop' && tb.kind !== 'otherAt')) return;

      let colonPos = -1;
      let p = startIdx;
      let parenDepth = 0;
      while (p < endIdx) {
        const ch = src[p];
        if (ch === '/' && src[p + 1] === '*') {
          const endC = src.indexOf('*/', p + 2);
          p = endC < 0 ? endIdx : endC + 2;
          continue;
        }
        if (ch === '"' || ch === "'") {
          const q = ch;
          p++;
          while (p < endIdx) {
            if (src[p] === '\n' || src[p] === '\r') { break; }
            if (src[p] === '\\') {
              if (src[p + 1] === q && (src[p + 2] === ';' || src[p + 2] === '}' || src[p + 2] === '\n' || src[p + 2] === '\r')) {
                p += 2;
                break;
              }
              p += 2;
              continue;
            }
            if (src[p] === q) { p++; break; }
            p++;
          }
          continue;
        }
        if (ch === '(') parenDepth++;
        else if (ch === ')' && parenDepth > 0) parenDepth--;
        else if (ch === ':' && parenDepth === 0) {
          colonPos = p;
          break;
        }
        p++;
      }
      if (colonPos < 0) return;

      const rawProp = src.slice(startIdx, colonPos).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (!rawProp || rawProp.includes('{') || rawProp.includes('}')) return;
      const isVar = rawProp.startsWith('--');
      const prop = isVar ? rawProp : rawProp.toLowerCase();
      const isColorProp = !isVar && /color|background|border|outline|fill|stroke|shadow|accent|caret|text-decoration|column-rule/.test(prop);
      if (!isVar && !isColorProp) return;

      const valStart = colonPos + 1;
      const valSlice = src.slice(valStart, endIdx);
      const selector = tb.kind === 'rule' ? tb.selector : tb.header;
      const atRule = getAtPrefix();
      const inKf = isInKeyframes();
      const isGradient = /gradient\s*\(/i.test(valSlice);

      let occ = 0;
      if (!isVar && !inKf && tb.kind === 'rule') {
        const occKey = `${atRule}||${selector}||${prop}`;
        occ = declOccMap.get(occKey) || 0;
        declOccMap.set(occKey, occ + 1);
      }

      colorTokenRe.lastIndex = 0;
      let cm;
      let tokIdx = 0;
      while ((cm = colorTokenRe.exec(valSlice)) !== null) {
        const tok = cm[0].trim();

        if (/^[a-zA-Z]+$/.test(tok)) {
          const prevCh = cm.index > 0 ? valSlice[cm.index - 1] : '';
          const nextCh = valSlice[cm.index + cm[0].length] || '';
          if (/[-a-zA-Z0-9_#.]/.test(prevCh) || /[-a-zA-Z0-9_(]/.test(nextCh)) continue;
        }
        const parsed = parseCssColorRgba(tok);
        if (!parsed || parsed.a < 0.08) continue;
        const absStart = valStart + cm.index;
        const absEnd = absStart + cm[0].length;
        const ruleKey = (!isVar && !inKf && tb.kind === 'rule')
          ? `${atRule}||${selector}||${prop}||${occ}||${tokIdx}`
          : '';
        onToken({
          token: tok,
          parsed,
          hex: rgbToHex(parsed.r, parsed.g, parsed.b).toUpperCase(),
          start: absStart,
          end: absEnd,
          prop,
          isVar,
          isColorProp,
          isGradient,
          inKeyframes: inKf || tb.kind !== 'rule',
          selector,
          atRule,
          tokIdx,
          ruleKey,
        });
        tokIdx++;
      }
    };

    while (i < len) {
      const ch = src[i];
      if (ch === '/' && src[i + 1] === '*') {
        const endC = src.indexOf('*/', i + 2);
        i = endC < 0 ? len : endC + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const q = ch;
        i++;
        while (i < len) {
          if (src[i] === '\n' || src[i] === '\r') { break; }
          if (src[i] === '\\') {
            if (src[i + 1] === q && (src[i + 2] === ';' || src[i + 2] === '}' || src[i + 2] === '\n' || src[i + 2] === '\r')) {
              i += 2;
              break;
            }
            i += 2;
            continue;
          }
          if (src[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (ch === '{') {
        const rawPrelude = src.slice(segStart, i).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
        if (rawPrelude.startsWith('@')) {
          if (/^@(?:-webkit-|-moz-)?keyframes\b/i.test(rawPrelude)) {
            blockStack.push({ kind: 'keyframes', header: rawPrelude });
          } else if (/^@(?:media|supports|layer|container|document)\b/i.test(rawPrelude)) {
            blockStack.push({ kind: 'at', header: rawPrelude });
          } else {
            blockStack.push({ kind: 'otherAt', header: rawPrelude });
          }
        } else if (isInKeyframes()) {
          blockStack.push({ kind: 'keyframeStop', header: rawPrelude });
        } else {
          blockStack.push({ kind: 'rule', selector: rawPrelude || '*' });
        }
        segStart = i + 1;
        i++;
        continue;
      }
      if (ch === ';') {
        const tb = topBlock();
        if (tb && (tb.kind === 'rule' || tb.kind === 'keyframeStop' || tb.kind === 'otherAt')) {
          processDeclRange(segStart, i);
        }
        segStart = i + 1;
        i++;
        continue;
      }
      if (ch === '}') {
        const tb = topBlock();
        if (tb && (tb.kind === 'rule' || tb.kind === 'keyframeStop' || tb.kind === 'otherAt')) {
          processDeclRange(segStart, i);
        }
        if (blockStack.length) blockStack.pop();
        segStart = i + 1;
        i++;
        continue;
      }
      i++;
    }
  }

  function decodeSvgDataUrl(rawUrlToken) {
    const m = String(rawUrlToken || '').match(/^url\(\s*(?:"(data:image\/svg\+xml[^"]+)"|'(data:image\/svg\+xml[^']+)'|(data:image\/svg\+xml[^)\s]+))\s*\)$/i);
    if (!m) return null;
    const rawDataUrl = m[1] || m[2] || m[3] || '';
    const commaPos = rawDataUrl.indexOf(',');
    if (commaPos < 0) return null;
    const header = rawDataUrl.slice(0, commaPos + 1);
    const payload = rawDataUrl.slice(commaPos + 1);
    const isBase64 = /;base64,/i.test(header);
    let svgText = '';
    try {
      if (isBase64) {
        const bin = atob(payload.replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        svgText = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : decodeURIComponent(escape(bin));
      } else {
        try { svgText = decodeURIComponent(payload); }
        catch (_) { svgText = decodeURIComponent(payload.replace(/%(?![0-9a-fA-F]{2})/g, '%25')); }
      }
    } catch (_) {
      return null;
    }
    return { header, isBase64, svgText };
  }

  function encodeSvgDataUrl(header, isBase64, svgText) {
    if (isBase64) {
      let b64 = '';
      if (typeof TextEncoder === 'function') {
        const bytes = new TextEncoder().encode(svgText);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        b64 = btoa(bin);
      } else {
        b64 = btoa(unescape(encodeURIComponent(svgText)));
      }
      return `url("${header}${b64}")`;
    }
    const enc = svgText
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/"/g, '%22')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/\r/g, '')
      .replace(/\n/g, '%20');
    return `url("${header}${enc}")`;
  }

  function walkSvgColorTokens(svgText, onToken) {
    const src = String(svgText || '');

    const skipRanges = [];
    const skipRe = /<(mask|clipPath)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
    let sm;
    while ((sm = skipRe.exec(src)) !== null) {
      skipRanges.push([sm.index, sm.index + sm[0].length]);
    }
    const isInSkipRange = (pos) => skipRanges.some(([s, e]) => pos >= s && pos < e);

    const attrRe = /\b(fill|stroke|stop-color|flood-color|lighting-color|color|background-color|background)\s*(?:=\s*(['"])([^'"]+)\2|:\s*([^;'"}>]+))/gi;
    const tokRe = new RegExp(
      `#[0-9a-fA-F]{3,8}\\b|rgba?\\(\\s*[\\d.]+\\s*[,\\s]\\s*[\\d.]+\\s*[,\\s]\\s*[\\d.]+(?:\\s*[,/]\\s*[\\d.]+%?)?\\s*\\)|hsla?\\(\\s*[\\d.+-]+(?:deg)?\\s*[,\\s]\\s*[\\d.]+%\\s*[,\\s]\\s*[\\d.]+%(?:\\s*[,/]\\s*[\\d.]+%?)?\\s*\\)|\\b(?:${CSS_NAMED_COLOR_PATTERN})\\b`,
      'gi'
    );
    let am;
    let svgTokIdx = 0;
    while ((am = attrRe.exec(src)) !== null) {
      if (isInSkipRange(am.index)) continue;
      const attrName = am[1].toLowerCase();
      const valStr = am[3] !== undefined ? am[3] : (am[4] || '');
      if (!valStr || /none|transparent|currentcolor|url\(/i.test(valStr.trim())) continue;
      const valOffsetInMatch = am[0].lastIndexOf(valStr);
      if (valOffsetInMatch < 0) continue;
      const valAbsStart = am.index + valOffsetInMatch;

      tokRe.lastIndex = 0;
      let tm;
      while ((tm = tokRe.exec(valStr)) !== null) {
        const tok = tm[0].trim();
        if (/^[a-zA-Z]+$/.test(tok)) {
          const prevCh = tm.index > 0 ? valStr[tm.index - 1] : '';
          const nextCh = valStr[tm.index + tm[0].length] || '';
          if (/[-a-zA-Z0-9_#.]/.test(prevCh) || /[-a-zA-Z0-9_(]/.test(nextCh)) continue;
        }
        const parsed = parseCssColorRgba(tok);
        if (!parsed || parsed.a < 0.08) continue;
        const tagOpenPos = src.lastIndexOf('<', am.index);
        let tagName = '';
        let tagText = '';
        if (tagOpenPos >= 0) {
          const tnM = src.slice(tagOpenPos + 1, tagOpenPos + 24).match(/^([a-zA-Z][a-zA-Z0-9:-]*)/);
          if (tnM) tagName = tnM[1].toLowerCase();
          if (tagName === 'text' || tagName === 'tspan') {
            const closeGt = src.indexOf('>', am.index);
            const closeTag = closeGt >= 0 ? src.indexOf(`</${tagName}`, closeGt) : -1;
            if (closeGt >= 0 && closeTag > closeGt) {
              tagText = src.slice(closeGt + 1, closeTag).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
            }
          }
        }
        onToken({
          attrName,
          tagName,
          tagText,
          token: tok,
          parsed,
          hex: rgbToHex(parsed.r, parsed.g, parsed.b).toUpperCase(),
          start: valAbsStart + tm.index,
          end: valAbsStart + tm.index + tm[0].length,
          svgTokIdx,
        });
        svgTokIdx++;
      }
    }
  }

  function findEnclosingSelectorForIndex(maskedCss, pos) {
    const before = String(maskedCss || '').slice(0, Math.max(0, pos));
    const clean = stripCssComments(before);
    const lastOpen = clean.lastIndexOf('{');
    if (lastOpen < 0) return 'SVG 图形';
    const area = clean.slice(0, lastOpen);
    const boundary = Math.max(area.lastIndexOf('}'), area.lastIndexOf('{'));
    return area.slice(boundary + 1).replace(/\s+/g, ' ').trim() || 'SVG 图形';
  }

  function scanThemeColors(cssText) {
    const rawCss = String(cssText || '');
    if (!rawCss.trim()) return { cssVars: [], clusters: [], ruleItems: [] };
    const { masked, urls } = maskUrlsInCss(rawCss);
    const cleanMasked = stripCssComments(masked);

    const varMap = new Map();
    const varRe = /(--[^\s:;{}()]+)\s*:\s*([^;{}]+);/g;
    let m;
    while ((m = varRe.exec(cleanMasked)) !== null) {
      const varName = m[1].trim();
      if (varName.startsWith('--SmartTheme') || varName.startsWith('--usb-') || varName.startsWith('--dlb-')) continue;
      const valClean = m[2].replace(/!important/gi, '').trim();
      if (!valClean || valClean.includes('var(') || valClean.includes('__USB_URL_')) continue;
      const parsed = parseCssColorRgba(valClean);
      if (!parsed || parsed.a < 0.05) continue;
      if (!varMap.has(varName)) {
        const hex = rgbToHex(parsed.r, parsed.g, parsed.b);
        varMap.set(varName, {
          varName,
          rawVal: valClean,
          hex,
          alpha: parsed.a,
          role: guessColorVarRole(varName),
        });
      }
    }

    const tokenCounts = new Map();
    const ruleItems = [];
    walkCssColorTokens(masked, (info) => {
      if (info.isVar || info.inKeyframes || !info.isColorProp) return;
      const hex = info.hex;
      const basePropRole = info.isGradient ? '渐变色' : getCssPropRole(info.prop);
      if (!tokenCounts.has(hex)) {
        tokenCounts.set(hex, { hex, rgb: { r: info.parsed.r, g: info.parsed.g, b: info.parsed.b }, count: 0, roles: {} });
      }
      const rec = tokenCounts.get(hex);
      rec.count++;
      rec.roles[basePropRole] = (rec.roles[basePropRole] || 0) + 1;

      const cls = classifySelectorForPalette(info.selector);
      ruleItems.push({
        key: info.ruleKey,
        selector: info.selector,
        atRule: info.atRule,
        prop: info.prop,
        propRole: info.tokIdx > 0 ? `${basePropRole} #${info.tokIdx + 1}` : (info.isGradient ? `${basePropRole} #1` : basePropRole),
        hex,
        alpha: info.parsed.a,
        rawToken: info.token,
        isNative: cls.isNative,
        categoryId: cls.categoryId,
        categoryLabel: cls.categoryLabel,
        nativeLabel: cls.nativeLabel,
      });
    });

    urls.forEach((rawUrlTok, urlIdx) => {
      if (!/^url\(\s*['"]?data:image\/svg\+xml/i.test(rawUrlTok)) return;
      const dec = decodeSvgDataUrl(rawUrlTok);
      if (!dec || !dec.svgText) return;
      const placeholderPos = masked.indexOf(`__USB_URL_${urlIdx}__`);
      const sel = findEnclosingSelectorForIndex(masked, placeholderPos);
      const cls = classifySelectorForPalette(sel);
      walkSvgColorTokens(dec.svgText, (st) => {
        const hex = st.hex;
        const svgRole = st.tagText
          ? `SVG 文字「${st.tagText}」`
          : (st.attrName === 'stroke'
            ? `SVG 图标描边 #${st.svgTokIdx + 1}`
            : (st.attrName === 'stop-color'
              ? `SVG 渐变 #${st.svgTokIdx + 1}`
              : (st.tagName === 'text' ? 'SVG 文字填色' : `SVG 图形填色 #${st.svgTokIdx + 1}`)));
        if (!tokenCounts.has(hex)) {
          tokenCounts.set(hex, { hex, rgb: { r: st.parsed.r, g: st.parsed.g, b: st.parsed.b }, count: 0, roles: {} });
        }
        const rec = tokenCounts.get(hex);
        rec.count++;
        rec.roles['SVG'] = (rec.roles['SVG'] || 0) + 1;
        ruleItems.push({
          key: `svg:${urlIdx}:${st.svgTokIdx}`,
          selector: sel,
          atRule: '',
          prop: `svg:${st.attrName}`,
          propRole: svgRole,
          hex,
          alpha: st.parsed.a,
          rawToken: st.token,
          isNative: cls.isNative,
          categoryId: cls.categoryId,
          categoryLabel: cls.categoryLabel,
          nativeLabel: cls.nativeLabel,
        });
      });
    });

    const sortedTokens = Array.from(tokenCounts.values()).sort((a, b) => b.count - a.count);
    const clusters = [];
    for (const item of sortedTokens) {
      let merged = false;
      for (const cl of clusters) {
        if (colorDistSq(cl.rgb, item.rgb) <= 676) {
          cl.count += item.count;
          cl.members.push(item.hex);
          for (const [rk, rv] of Object.entries(item.roles)) {
            cl.roles[rk] = (cl.roles[rk] || 0) + rv;
          }
          merged = true;
          break;
        }
      }
      if (!merged) {
        clusters.push({
          key: item.hex,
          hex: item.hex,
          rgb: item.rgb,
          count: item.count,
          members: [item.hex],
          roles: { ...item.roles },
        });
      }
    }
    clusters.sort((a, b) => b.count - a.count);
    const topClusters = clusters.slice(0, 12).map((cl) => {
      const topRole = Object.entries(cl.roles).sort((a, b) => b[1] - a[1])[0]?.[0] || '色彩';
      return { key: cl.key, hex: cl.hex, count: cl.count, members: cl.members, role: topRole };
    });

    return {
      cssVars: Array.from(varMap.values()).slice(0, 60),
      clusters: topClusters,
      ruleItems,
    };
  }

  function remapColorToTargetTheme(parsedRgba, targetH, targetS, targetL, sourceIsDark = false, rawMode = false, isTextProp = false) {
    if (rawMode) {

      const origHex = rgbToHex(parsedRgba.r, parsedRgba.g, parsedRgba.b);
      const origHsl = hexToHsl(origHex);
      const targetHex = hslToHex(targetH, targetS, targetL);
      const targetDark = getLuminance(targetHex) < 0.48;
      let rL = origHsl.l;
      let rS = targetS;
      if (!sourceIsDark && targetDark) {
        if (origHsl.l > 52) {
          rL = clamp(targetL + (100 - origHsl.l) * 0.42, 4, 88);
        } else {
          rL = clamp(94 - origHsl.l * 0.65, 58, 96);
          rS = targetS === 0 ? 0 : clamp(Math.round(targetS * 0.25), 0, 28);
        }
      } else if (sourceIsDark && !targetDark) {
        if (origHsl.l < 48) {
          rL = clamp(targetL + (20 - origHsl.l) * 0.35, 10, 98);
        } else {
          rL = clamp(96 - origHsl.l * 0.82, 10, 52);
          rS = targetS === 0 ? 0 : clamp(Math.round(targetS * 0.28), 0, 32);
        }
      } else {
        if (origHsl.l >= 78) {

          rL = clamp(targetL + (origHsl.l - 94) * 0.65, Math.max(targetL - 14, 18), Math.min(targetL + 10, 99.5));
        } else if (origHsl.l >= 42) {
          rL = clamp(targetL - (78 - origHsl.l) * 0.38, 12, 85);
        } else {
          rL = targetDark ? clamp(92 - origHsl.l * 0.5, 65, 95) : origHsl.l;
          rS = targetS === 0 ? 0 : clamp(Math.round(targetS * 0.25), 0, 28);
        }
      }
      return formatColorWithAlpha(hslToHex(targetH, rS, rL), parsedRgba.a);
    }
    const origHex = rgbToHex(parsedRgba.r, parsedRgba.g, parsedRgba.b);
    const origHsl = hexToHsl(origHex);
    const targetIsDark = targetL < 42;
    let newL = origHsl.l;
    let newS = targetS;

    if (!sourceIsDark && targetIsDark) {

      if (isTextProp && origHsl.l >= 88) {
        newL = clamp(origHsl.l, 88, 96);
      } else if (origHsl.l > 55) {
        newL = clamp(targetL + (100 - origHsl.l) * 0.42, 6, 36);
      } else {
        newL = clamp(92 - origHsl.l * 0.65, 58, 94);
      }
      newS = targetS === 0 ? 0 : (
        origHsl.s < 8
          ? clamp(Math.round(targetS * (newL < 22 ? 0.55 : 0.30)), 0, 42)
          : clamp(Math.round(targetS * 0.78 + origHsl.s * 0.28), 6, 76)
      );
    } else if (sourceIsDark && !targetIsDark) {

      const tNorm = clamp((targetL - 42) / 58, 0, 1);
      const baseL = 88 + tNorm * 9;
      if (origHsl.l < 48) {
        newL = clamp(baseL + (20 - origHsl.l) * 0.14, 86, 98.5);
        newS = targetS === 0 ? 0 : clamp(Math.round(targetS * 0.42), 0, 42);
      } else {
        newL = clamp(96 - origHsl.l * 0.82, 14, 52);
        newS = targetS === 0 ? 0 : clamp(Math.round(targetS * 0.28), 0, 28);
      }
    } else if (!targetIsDark) {

      if (origHsl.l >= 99.5 && origHsl.s < 3) {

        newL = targetL < 75 ? clamp(98 + (targetL - 75) * 0.05, 96.5, 99.5) : 100;
        newS = targetS === 0 ? 0 : (targetL < 75 ? clamp(Math.round(targetS * 0.18), 0, 18) : 0);
      } else {

        const depthPull = targetL < 85 ? clamp((85 - targetL) * 0.14, 0, 6) : 0;
        if (origHsl.l >= 80) {
          newL = clamp(origHsl.l - depthPull * ((origHsl.l - 78) / 22), 76, 99);
        } else {
          newL = origHsl.l;
        }
        if (targetS === 0) {
          newS = 0;
        } else if (origHsl.s >= 8) {

          newS = clamp(Math.round(targetS * 0.96), 4, 98);
        } else if (origHsl.l >= 80) {

          newS = clamp(Math.round(targetS * 0.42), 0, 48);
        } else if (origHsl.l >= 40) {

          newS = clamp(Math.round(targetS * 0.34), 0, 38);
        } else {

          newS = clamp(Math.round(targetS * 0.22), 0, 24);
        }
      }
    } else {

      if (origHsl.l <= 30) {
        newL = clamp(targetL + (origHsl.l - 15) * 0.5, 5, 38);
      }
      newS = targetS === 0 ? 0 : (
        origHsl.s < 8
          ? clamp(Math.round(targetS * (newL < 22 ? 0.55 : 0.30)), 0, 42)
          : clamp(Math.round(targetS * 0.78 + origHsl.s * 0.28), 6, 76)
      );
    }

    const nextHex = hslToHex(targetH, newS, newL);
    return formatColorWithAlpha(nextHex, parsedRgba.a);
  }

  function rewriteCssWithPalette(originalCss, pal) {
    if (!originalCss || !pal || !pal.enabled) return '';
    const { masked, urls } = maskUrlsInCss(originalCss);
    const litOverrides = pal.literalOverrides || {};
    const ruleOverrides = pal.ruleOverrides || {};
    const hasLit = Object.keys(litOverrides).length > 0;
    const hasRule = Object.keys(ruleOverrides).length > 0;
    const doGlobal = Boolean(pal.globalShift);
    const sourceIsDark = getLuminance(cachedNativeThemeColors.bg) < 0.44;

    const memberToTarget = new Map();
    if (hasLit) {
      const scan = scanThemeColors(originalCss);
      scan.clusters.forEach((cl) => {
        if (litOverrides[cl.key]) {
          cl.members.forEach((mHex) => memberToTarget.set(mHex.toUpperCase(), litOverrides[cl.key]));
        }
      });
      for (const [k, v] of Object.entries(litOverrides)) {
        memberToTarget.set(k.toUpperCase(), v);
      }
    }

    let rewritten = masked;
    if (doGlobal || hasLit || hasRule) {
      const edits = [];
      walkCssColorTokens(masked, (info) => {
        let replacement = null;
        if (hasRule && info.ruleKey && Object.prototype.hasOwnProperty.call(ruleOverrides, info.ruleKey)) {
          replacement = formatColorWithAlpha(ruleOverrides[info.ruleKey], info.parsed.a);
        } else if (memberToTarget.has(info.hex)) {
          replacement = formatColorWithAlpha(memberToTarget.get(info.hex), info.parsed.a);
        } else if (doGlobal) {
          replacement = remapColorToTargetTheme(info.parsed, pal.hue, pal.sat, pal.lig, sourceIsDark, Boolean(pal.rawMode), info.prop === 'color');
        }
        if (replacement !== null && replacement !== info.token) {
          edits.push({ start: info.start, end: info.end, text: replacement });
        }
      });
      if (edits.length) {
        const chunks = [];
        let cursor = 0;
        for (const ed of edits) {
          if (ed.start < cursor) continue;
          chunks.push(masked.slice(cursor, ed.start), ed.text);
          cursor = ed.end;
        }
        chunks.push(masked.slice(cursor));
        rewritten = chunks.join('');
      }
    }

    const transformedUrls = urls.map((u, urlIdx) => {
      if (!/^url\(\s*['"]?data:image\/svg\+xml/i.test(u)) return u;
      if (!doGlobal && !hasLit && !hasRule) return u;
      const dec = decodeSvgDataUrl(u);
      if (!dec || !dec.svgText) return u;
      const svgEdits = [];
      walkSvgColorTokens(dec.svgText, (st) => {
        const svgRuleKey = `svg:${urlIdx}:${st.svgTokIdx}`;
        let nextColor = null;
        if (hasRule && Object.prototype.hasOwnProperty.call(ruleOverrides, svgRuleKey)) {
          nextColor = formatColorWithAlpha(ruleOverrides[svgRuleKey], st.parsed.a);
        } else if (memberToTarget.has(st.hex)) {
          nextColor = formatColorWithAlpha(memberToTarget.get(st.hex), st.parsed.a);
        } else if (doGlobal) {
          nextColor = remapColorToTargetTheme(st.parsed, pal.hue, pal.sat, pal.lig, sourceIsDark, Boolean(pal.rawMode), st.attrName === 'color');
        }
        if (nextColor !== null && nextColor !== st.token) {
          svgEdits.push({ start: st.start, end: st.end, text: nextColor });
        }
      });
      if (!svgEdits.length) return u;
      const chunks = [];
      let cursor = 0;
      for (const ed of svgEdits) {
        if (ed.start < cursor) continue;
        chunks.push(dec.svgText.slice(cursor, ed.start), ed.text);
        cursor = ed.end;
      }
      chunks.push(dec.svgText.slice(cursor));
      return encodeSvgDataUrl(dec.header, dec.isBase64, chunks.join(''));
    });

    return unmaskUrlsInCss(rewritten, transformedUrls);
  }

  function clearPaletteRootVars() {
    const vSt = doc.getElementById(PALETTE_VARS_STYLE_ID);
    if (vSt) vSt.remove();
  }

  function buildPaletteRootVarsCss(pal) {
    const lines = [];
    const extraBlocks = [];
    const varOverrides = pal.varOverrides || {};
    for (const [vn, val] of Object.entries(varOverrides)) {
      lines.push(`  ${vn}: ${val} !important;`);
    }
    const smartOverrides = pal.smartOverrides || {};
    if (pal.globalShift && pal.colors) {
      const c = pal.colors;
      const isDark = getLuminance(c.bg) < 0.44;
      const autoSmart = {
        '--SmartThemeBodyColor': c.textMain,
        '--SmartThemeEmColor': c.textMuted,
        '--SmartThemeQuoteColor': c.accent,
        '--SmartThemeUnderlineColor': c.accent,
        '--SmartThemeFastUIBGColor': c.bg,
        '--SmartThemeChatTintColor': hexToRgba(c.bg, 0.96),
        '--SmartThemeBlurTintColor': hexToRgba(c.card, 0.96),
        '--SmartThemeBotMesBlurTintColor': hexToRgba(c.card, 0.96),
        '--SmartThemeUserMesBlurTintColor': hexToRgba(c.topbar, 0.96),
        '--SmartThemeShadowColor': hexToRgba(c.surface, 0.96),
        '--SmartThemeBorderColor': c.border,
        '--black30a': hexToRgba(c.surface, 0.62),
        '--black50a': hexToRgba(c.surface, 0.84),
        '--black60a': hexToRgba(c.card, 0.90),
        '--black70a': hexToRgba(c.card, 0.94),
        '--black80a': hexToRgba(c.card, 0.97),
        '--black90a': hexToRgba(c.bg, 0.98),
        '--black100': isDark ? c.bg : c.textMain,
        '--grey10': c.surface,
        '--grey20': c.topbar,
        '--grey30': c.border,
        '--grey50': c.textSub,
        '--grey70': c.textMain,
        '--grey70a': hexToRgba(c.textSub, 0.7),
        '--greyCai': c.textMuted,
        '--white10a': hexToRgba(c.surface, isDark ? 0.12 : 0.45),
        '--white20a': hexToRgba(c.surface, isDark ? 0.18 : 0.60),
        '--white30a': hexToRgba(c.surface, isDark ? 0.24 : 0.72),
        '--white40a': hexToRgba(c.card, isDark ? 0.28 : 0.80),
        '--white50a': hexToRgba(c.card, isDark ? 0.34 : 0.86),
        '--white60a': hexToRgba(c.card, isDark ? 0.42 : 0.90),
        '--white70a': hexToRgba(c.card, isDark ? 0.52 : 0.94),
        '--white80a': hexToRgba(c.card, isDark ? 0.66 : 0.96),
        '--white90a': hexToRgba(c.card, isDark ? 0.80 : 0.98),
        '--white100': isDark ? c.textMain : c.card,
        '--golden': c.accent,
        '--active': c.accent,
        '--preferred-font-color': c.textMain,
      };
      for (const [k, v] of Object.entries(autoSmart)) {
        if (!smartOverrides[k]) lines.push(`  ${k}: ${v} !important;`);
      }

      extraBlocks.push(`
#top-settings-holder .drawer-content :is(select, input.text_pole, textarea.text_pole, input.neo-range-input),
.popup :is(select, input.text_pole, textarea.text_pole, input.neo-range-input) {
  background-color: ${c.surface} !important;
  color: ${c.textMain} !important;
  border-color: ${c.border} !important;
}
#chat .mes .mes_text code:not(pre code) {
  background-color: ${hexToRgba(c.topbar, isDark ? 0.68 : 0.72)} !important;
  color: ${c.textMain} !important;
  border-color: ${c.border} !important;
}
#chat .mes .mes_text pre,
#chat .mes .mes_text pre code {
  background-color: ${c.surface} !important;
  color: ${c.textMain} !important;
  border-color: ${c.border} !important;
}`);
    }
    for (const [k, v] of Object.entries(smartOverrides)) {
      lines.push(`  ${k}: ${v} !important;`);
    }
    const rootPart = lines.length ? `:root, * {\n${lines.join('\n')}\n}` : '';
    return [rootPart, ...extraBlocks].filter(Boolean).join('\n');
  }

  function hasAnyPaletteOverride(pal) {
    if (!pal || !pal.enabled) return false;
    return Boolean(
      pal.globalShift ||
      Object.keys(pal.varOverrides || {}).length ||
      Object.keys(pal.literalOverrides || {}).length ||
      Object.keys(pal.ruleOverrides || {}).length ||
      Object.keys(pal.smartOverrides || {}).length
    );
  }

  function applyPaletteOverrides(fastDrag = false) {
    const pal = STATE.palette;
    if (!hasAnyPaletteOverride(pal)) {
      clearPaletteRootVars();
      const prev = doc.getElementById(PALETTE_OVERRIDE_STYLE_ID);
      if (prev) prev.remove();
      if (Object.keys(STATE.textOverrides || {}).length) applyTextOverrides();
      readNativeThemeColors();
      syncSidebarThemeColors();
      if (STATE.lab && STATE.lab.enabled) applyLabOverrides();
      notifyExtModules('onThemeStateChanged');
      return;
    }

    const commit = () => {
      if (dead) return;
      const parent = doc.head || doc.documentElement;

      if (pal.globalShift || Object.keys(pal.literalOverrides || {}).length || Object.keys(pal.ruleOverrides || {}).length) {
        const origCss = getThemeCssText();
        if (origCss) {
          const rewritten = rewriteCssWithPalette(origCss, pal);
          let ov = doc.getElementById(PALETTE_OVERRIDE_STYLE_ID);
          if (!ov) {
            ov = h('style');
            ov.id = PALETTE_OVERRIDE_STYLE_ID;
            parent.append(ov);
          } else if (ov.parentNode === parent) {
            parent.append(ov);
          }
          if (ov.textContent !== rewritten) ov.textContent = rewritten;
        }
      } else {
        const prev = doc.getElementById(PALETTE_OVERRIDE_STYLE_ID);
        if (prev) prev.remove();
      }

      const varsCss = buildPaletteRootVarsCss(pal);
      if (varsCss) {
        let vSt = doc.getElementById(PALETTE_VARS_STYLE_ID);
        if (!vSt) {
          vSt = h('style');
          vSt.id = PALETTE_VARS_STYLE_ID;
          parent.append(vSt);
        } else if (vSt.parentNode === parent) {
          parent.append(vSt);
        }
        if (vSt.textContent !== varsCss) vSt.textContent = varsCss;
      } else {
        clearPaletteRootVars();
      }

      if (Object.keys(STATE.textOverrides || {}).length) {
        applyTextOverrides();
      }

      const sbStyle = doc.getElementById(STYLE_ID);
      if (sbStyle && sbStyle.parentNode === parent && parent.lastElementChild !== sbStyle) {
        parent.append(sbStyle);
      }

      syncSidebarThemeColors();
      if (STATE.lab && STATE.lab.enabled) applyLabOverrides();
      notifyExtModules('onThemeStateChanged');
    };

    if (fastDrag) {
      clearTimeout(applyPaletteOverrides._t);
      applyPaletteOverrides._t = win.setTimeout(commit, 90);
    } else {
      clearTimeout(applyPaletteOverrides._t);
      commit();
    }
  }

  function isMeaningfulDecorText(raw) {
    const s = String(raw || '').trim();
    if (!s) return false;
    if (/^\\[0-9a-fA-F]{2,6}$/.test(s)) return false;
    if (s === '\\' || s === '/' || s === '.' || s === ',' || s === '·' || s === '*' || s === '+') return false;

    if (/^[\uE000-\uF8FF\s]+$/.test(s)) return false;
    return true;
  }

  function guessSelectorTextGroup(sel) {
    const s = String(sel || '').toLowerCase();
    if (/top-bar|top-settings-holder|masthead/.test(s)) return '顶栏装饰文案';
    if (/send_form|send_textarea|nonqrformitems|input|qr--bar/.test(s)) return '输入与底栏文案';
    if (/reasoning/.test(s)) return '思维链文案';
    if (/swipe|mes_edit|extramesbutton|del_checkbox|ghost|show_more/.test(s)) return '按钮与翻页文案';
    if (/welcome|avatar_div|rm_characters|hotswap|rm_button/.test(s)) return '欢迎页与角色页';
    if (/hr\b/.test(s)) return '正文分割线';
    if (/\.mes|ch_name|name_text|timestamp|mesiddisplay|tokencounter|mes_timer/.test(s)) return '消息卡片文案';
    return '其他装饰文案';
  }

  function shortSelectorLabel(sel) {
    const clean = String(sel || '').replace(/\s+/g, ' ').trim();
    const tail = clean.split(',').pop().trim();
    const parts = tail.split(' ');
    return parts.slice(-2).join(' ').slice(0, 34);
  }

  function scanThemeTexts(cssText) {
    const rawCss = String(cssText || '');
    if (!rawCss.trim()) return [];
    const clean = stripCssComments(rawCss);
    const items = [];
    const seenKeys = new Set();

    const rootBlockRe = /(?::root|html:root|\*)\s*\{([^{}]*)\}/g;
    let bm;
    while ((bm = rootBlockRe.exec(clean)) !== null) {
      const block = bm[1];
      const vRe = /(--[^\s:;{}()]+)\s*:\s*(["'])((?:\\.|[^\\])*?)\2\s*(?:!important)?\s*;/g;
      let vm;
      while ((vm = vRe.exec(block)) !== null) {
        const varName = vm[1].trim();
        if (/font|字体|family/i.test(varName)) continue;
        const val = unescapeCssString(vm[3]);
        if (!isMeaningfulDecorText(val)) continue;
        const key = `var:${varName}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        items.push({
          key,
          kind: 'cssVar',
          varName,
          group: '主题文案变量',
          label: varName.replace(/^--/, ''),
          fallback: val,
        });
      }
    }

    const { masked } = maskUrlsInCss(clean);
    const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
    let rm;
    while ((rm = ruleRe.exec(masked)) !== null) {
      const selectorRaw = rm[1].replace(/\s+/g, ' ').trim();
      const body = rm[2];
      if (!selectorRaw || !/(::?(?:before|after))/i.test(selectorRaw)) continue;
      const cm = body.match(/(?:^|;)\s*content\s*:\s*(["'])((?:\\.|[^\\])*?)\1\s*(?:!important)?\s*(?:;|$)/i);
      if (!cm) continue;
      const val = unescapeCssString(cm[2]);
      if (!isMeaningfulDecorText(val)) continue;
      const key = `sel:${selectorRaw}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      items.push({
        key,
        kind: 'selectorContent',
        selector: selectorRaw,
        group: guessSelectorTextGroup(selectorRaw),
        label: shortSelectorLabel(selectorRaw),
        fallback: val,
      });
    }

    const svgUrlRe = /url\(\s*(?:"(data:image\/svg\+xml[^"]+)"|'(data:image\/svg\+xml[^']+)'|(data:image\/svg\+xml[^)\s]+))\s*\)/gi;
    const safeDecodeSvg = (payload) => {
      try { return decodeURIComponent(payload); } catch (_) {
        try { return decodeURIComponent(payload.replace(/%(?![0-9a-fA-F]{2})/g, '%25')); } catch (__) { return payload; }
      }
    };
    const decodeXmlEntities = (s) => String(s || '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const guessSvgGroup = (cssStr, matchIdx) => {
      const before = cssStr.slice(Math.max(0, matchIdx - 260), matchIdx);
      const lastOpen = before.lastIndexOf('{');
      const selPart = (lastOpen >= 0 ? before.slice(0, lastOpen) : before).slice(-140).toLowerCase();
      if (/is_user\s*=\s*["']?true/.test(selPart)) return '用户头图 SVG 文案';
      if (/is_user\s*=\s*["']?false/.test(selPart)) return 'AI 头图 SVG 文案';
      if (/top-settings-holder|top-bar/.test(selPart)) return '顶栏 SVG 文案';
      if (/placeholder|send_textarea|input/.test(before.slice(-120).toLowerCase())) return '输入框 SVG 文案';
      return 'SVG 装饰文字';
    };

    let sm;
    let svgUrlIdx = 0;
    let svgTextCount = 0;
    while ((sm = svgUrlRe.exec(clean)) !== null && svgTextCount < 80) {
      const curUrlIdx = svgUrlIdx++;
      const rawUrl = sm[1] || sm[2] || sm[3] || '';
      if (!rawUrl || /;base64,/i.test(rawUrl)) continue;
      const commaPos = rawUrl.indexOf(',');
      if (commaPos < 0) continue;
      const payload = rawUrl.slice(commaPos + 1);
      const decoded = safeDecodeSvg(payload);
      if (!/<(?:text|tspan|foreignObject)\b/i.test(decoded)) continue;

      const svgGroup = guessSvgGroup(clean, sm.index);
      const localTexts = [];

      const textBlockRe = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
      let tb;
      while ((tb = textBlockRe.exec(decoded)) !== null) {
        const inner = tb[1];
        if (!/<[a-z]/i.test(inner)) {
          localTexts.push(inner);
        } else {

          const parts = inner.split(/<[^>]+>/g);
          parts.forEach((p) => { if (p && p.trim()) localTexts.push(p); });
        }
      }

      const foRe = /<foreignObject\b[^>]*>([\s\S]*?)<\/foreignObject>/gi;
      let fo;
      while ((fo = foRe.exec(decoded)) !== null) {
        const foInner = fo[1];
        const parts = foInner.split(/<[^>]+>/g);
        parts.forEach((p) => { if (p && p.trim()) localTexts.push(p); });
      }

      const seenInThisSvg = new Set();
      for (const rawPiece of localTexts) {
        if (svgTextCount >= 80) break;
        const rawTrim = rawPiece.trim();
        const txt = decodeXmlEntities(rawTrim).trim();
        if (!isMeaningfulDecorText(txt)) continue;

        if (/^[、，。·•|/\-\s]+$/.test(txt)) continue;
        if (seenInThisSvg.has(rawTrim)) continue;
        seenInThisSvg.add(rawTrim);

        const key = `svg:${curUrlIdx}:${rawTrim}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        svgTextCount++;
        items.push({
          key,
          kind: 'svgText',
          svgUrlIdx: curUrlIdx,
          rawInner: rawTrim,
          origText: txt,
          group: svgGroup,
          label: `${svgGroup.replace(/ SVG 文案|装饰文字/g, '') || 'SVG'} · ${txt.slice(0, 14)}${txt.length > 14 ? '…' : ''}`,
          fallback: txt,
        });
      }
    }

    return items;
  }

  function applySvgTextOverridesToCss(css, textMap, scannedItems) {
    const editedByUrlIdx = new Map();
    scannedItems.forEach((f) => {
      if (f.kind !== 'svgText') return;
      if (!Object.prototype.hasOwnProperty.call(textMap, f.key)) return;
      if (!editedByUrlIdx.has(f.svgUrlIdx)) editedByUrlIdx.set(f.svgUrlIdx, []);
      editedByUrlIdx.get(f.svgUrlIdx).push({ f, nextVal: String(textMap[f.key] ?? '') });
    });
    if (!editedByUrlIdx.size) return css;

    const safeDecodeSvg = (payload) => {
      try { return decodeURIComponent(payload); } catch (_) {
        try { return decodeURIComponent(payload.replace(/%(?![0-9a-fA-F]{2})/g, '%25')); } catch (__) { return payload; }
      }
    };
    const encodeSvgPayloadSafe = (svgStr) => svgStr
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/"/g, '%22')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/\r/g, '')
      .replace(/\n/g, '%20');

    const svgUrlRe = /url\(\s*(?:"(data:image\/svg\+xml[^"]+)"|'(data:image\/svg\+xml[^']+)'|(data:image\/svg\+xml[^)\s]+))\s*\)/gi;
    let urlIdx = 0;
    return css.replace(svgUrlRe, (full, g1, g2, g3) => {
      const curIdx = urlIdx++;
      const edits = editedByUrlIdx.get(curIdx);
      if (!edits || !edits.length) return full;
      const rawUrl = g1 || g2 || g3 || '';
      const commaPos = rawUrl.indexOf(',');
      if (commaPos < 0 || /;base64,/i.test(rawUrl)) return full;
      const header = rawUrl.slice(0, commaPos + 1);
      let decoded = safeDecodeSvg(rawUrl.slice(commaPos + 1));

      edits.forEach(({ f, nextVal }) => {
        const safeXml = nextVal
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        if (f.rawInner && decoded.includes(`>${f.rawInner}<`)) {
          decoded = decoded.split(`>${f.rawInner}<`).join(`>${safeXml}<`);
        } else if (f.rawInner && decoded.includes(f.rawInner)) {
          decoded = decoded.split(f.rawInner).join(safeXml);
        }
      });

      const reEncoded = header + encodeSvgPayloadSafe(decoded);
      return `url("${reEncoded}")`;
    });
  }

  function applyTextOverrides() {
    const prev = doc.getElementById(TEXT_OVERRIDE_STYLE_ID);
    const map = STATE.textOverrides || {};
    const keys = Object.keys(map);
    if (!keys.length) {
      if (prev) prev.remove();
      return;
    }

    const origCss = getThemeCssText();
    const scanned = scanThemeTexts(origCss);
    const rootDecls = [];
    const extraRules = [];
    let hasSvgEdit = false;

    scanned.forEach((f) => {
      if (!Object.prototype.hasOwnProperty.call(map, f.key)) return;
      const val = map[f.key];
      if (f.kind === 'cssVar') {
        rootDecls.push(`  ${f.varName}: "${escapeCssString(val)}" !important;`);
      } else if (f.kind === 'selectorContent') {
        extraRules.push(`${f.selector} { content: "${escapeCssString(val)}" !important; }`);
      } else if (f.kind === 'svgText') {
        hasSvgEdit = true;
      }
    });

    const parts = ['/* Universal Decorative Text Overrides */'];
    if (hasSvgEdit && origCss) {
      const pal = STATE.palette;
      const baseCss = (hasAnyPaletteOverride(pal) && (pal.globalShift || Object.keys(pal.literalOverrides || {}).length || Object.keys(pal.ruleOverrides || {}).length))
        ? rewriteCssWithPalette(origCss, pal)
        : origCss;
      parts.push(applySvgTextOverridesToCss(baseCss, map, scanned));
    }
    if (rootDecls.length) parts.push(`:root, * {\n${rootDecls.join('\n')}\n}`);
    if (extraRules.length) parts.push(extraRules.join('\n'));

    const cssText = parts.join('\n');
    let st = prev;
    if (!st) {
      st = h('style');
      st.id = TEXT_OVERRIDE_STYLE_ID;
      doc.head.append(st);
    } else if (doc.head && doc.head.lastElementChild !== st) {
      doc.head.append(st);
    }
    st.textContent = cssText;
  }

  const FONT_LARGE_WARN_BYTES = 5 * 1024 * 1024;


  function guessFontFormatFromName(nameOrMime) {
    const s = String(nameOrMime || '').toLowerCase();
    if (s.includes('woff2')) return 'woff2';
    if (s.includes('woff')) return 'woff';
    if (s.includes('otf') || s.includes('opentype')) return 'opentype';
    return 'truetype';
  }

  // [Modularized -> modules/fonts.js (URL parsers)]


  function sanitizeFontFamilyCss(name) {
    return String(name || '').replace(/["'\\;\n\r{}]/g, '').trim();
  }

  function defaultFontTypo() {
    return {
      scope: 'chat',
      fontSize: 0,
      lineHeight: 0,
      paragraphSpacing: 0,
      letterSpacing: 0,
    };
  }

  function cloneFontTypo(raw) {
    const base = defaultFontTypo();
    if (!raw || typeof raw !== 'object') return base;
    const clampNum = (v, min, max, dec) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      const c = Math.max(min, Math.min(max, n));
      return Number(c.toFixed(dec));
    };
    return {
      scope: raw.scope === 'all' ? 'all' : 'chat',
      fontSize: clampNum(raw.fontSize, 0, 28, 1),
      lineHeight: clampNum(raw.lineHeight, 0, 3.0, 2),
      paragraphSpacing: clampNum(raw.paragraphSpacing, 0, 36, 0),
      letterSpacing: clampNum(raw.letterSpacing, -2, 6, 1),
    };
  }

  function hasActiveFontTypo(typo) {
    const t = cloneFontTypo(typo);
    return t.fontSize > 0 || t.lineHeight > 0 || t.paragraphSpacing > 0 || t.letterSpacing !== 0;
  }

  function buildFontTypographyCssText(rawTypo) {
    const t = cloneFontTypo(rawTypo);
    if (!hasActiveFontTypo(t)) return '';
    const HS = 'html body:not(#usb_a):not(#usb_b)';
    const rules = ['/* Universal Typography Overrides */'];
    const chatTextSel = [
      `${HS} #chat .mes .mes_text`,
      `${HS} #chat .mes .mes_text p`,
      `${HS} #chat .mes .mes_text li`,
      `${HS} #chat .mes .mes_text blockquote`,
      `${HS} #chat .mes .mes_text em`,
      `${HS} #chat .mes .mes_text i`,
      `${HS} #chat .mes .mes_text q`,
    ];
    const extraAllSel = t.scope === 'all' ? [
      `${HS} #send_textarea`,
      `${HS} .drawer-content`,
      `${HS} .popup`,
    ] : [];
    const targetSel = chatTextSel.concat(extraAllSel).join(',\n');

    const decls = [];
    if (t.fontSize > 0) decls.push(`  font-size: ${t.fontSize}px !important;`);
    if (t.lineHeight > 0) decls.push(`  line-height: ${t.lineHeight} !important;`);
    if (t.letterSpacing !== 0) decls.push(`  letter-spacing: ${t.letterSpacing}px !important;`);
    if (decls.length) {
      rules.push(`${targetSel} {\n${decls.join('\n')}\n}`);
    }
    if (t.paragraphSpacing > 0) {
      rules.push(
        `${HS} #chat .mes .mes_text p:not(:last-child),\n` +
        `${HS} #chat .mes .mes_text blockquote:not(:last-child) {\n` +
        `  margin-bottom: ${t.paragraphSpacing}px !important;\n` +
        `}`
      );
    }
    return rules.join('\n');
  }

  function syncRangeTrackPct(el) {
    if (!el || el.type !== 'range') return;
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const val = Number(el.value || 0);
    const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
    el.style.setProperty('--usb-rng-pct', `${pct.toFixed(2)}%`);
  }

  function findActiveFontRecord() {
    if (!STATE.activeFontId) return null;
    return (STATE.fonts || []).find((f) => f && f.id === STATE.activeFontId) || null;
  }

  function buildFontOverrideCssText(rec, scope) {
    if (!rec) return '';
    const fam = sanitizeFontFamilyCss(rec.fontFamily || rec.name || 'CustomFont');
    if (!fam) return '';
    const stack = `"${fam}", -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`;
    const serifStack = `"${fam}", "Newsreader", Georgia, "Noto Serif SC", serif`;
    const chunks = ['/* Universal Font Overrides */'];

    if (rec.kind === 'local' && rec.dataUrl) {
      const fmt = rec.format || guessFontFormatFromName(rec.fileName || rec.dataUrl);
      chunks.push(`@font-face {\n  font-family: "${fam}";\n  src: url("${rec.dataUrl}") format("${fmt}");\n  font-display: swap;\n}`);
    } else if (rec.kind === 'url' && rec.url) {
      if (rec.sourceType === 'direct') {
        const fmt = rec.format || guessFontFormatFromName(rec.url);
        chunks.push(`@font-face {\n  font-family: "${fam}";\n  src: url("${rec.url}") format("${fmt}");\n  font-display: swap;\n}`);
      } else {
        chunks.push(`@import url("${rec.url}");`);
      }
    }

    if (scope === 'chat') {
      chunks.push(
        `:root {\n  --mainFontFamily: ${stack} !important;\n}\n` +
        `#chat .mes_text,\n` +
        `#chat .mes_text p,\n` +
        `#chat .mes_text li,\n` +
        `#chat .mes_text blockquote,\n` +
        `#chat .mes_text em,\n` +
        `#chat .mes_text i,\n` +
        `#chat .mes_text q,\n` +
        `#send_textarea {\n` +
        `  font-family: ${stack} !important;\n` +
        `}`
      );
    } else {
      chunks.push(
        `:root {\n` +
        `  --mainFontFamily: ${stack} !important;\n` +
        `  --uiFont: ${stack} !important;\n` +
        `  --serifFont: ${serifStack} !important;\n` +
        `  --font-family: ${stack} !important;\n` +
        `  --body-font: ${stack} !important;\n` +
        `}\n` +
        `html, body,\n` +
        `#chat, #chat .mes_text, #chat .mes_text p, #chat .mes_text li, #chat .mes_text blockquote,\n` +
        `#chat .mes_block, #chat .mes_block .ch_name .name_text,\n` +
        `#send_textarea, #sheld,\n` +
        `.drawer-content, .popup, #${DRAWER_ID} {\n` +
        `  font-family: ${stack} !important;\n` +
        `}\n` +
        `.fa, .fa-solid, .fa-regular, .fa-brands, .fas, .far, .fab, .fa-classic, .fa-sharp {\n` +
        `  font-family: "Font Awesome 6 Free", "Font Awesome 6 Brands", "FontAwesome" !important;\n` +
        `}`
      );
    }

    return chunks.join('\n');
  }

  function applyFontOverrides() {
    const prevStyle = doc.getElementById(FONT_OVERRIDE_STYLE_ID);
    const prevLink = doc.getElementById(FONT_LINK_ID);
    const rec = findActiveFontRecord();
    const typoCss = buildFontTypographyCssText(STATE.fontTypo);
    if (!rec && !typoCss) {
      if (prevStyle) prevStyle.remove();
      if (prevLink) prevLink.remove();
      return;
    }

    const parent = doc.head || doc.body || doc.documentElement;
    if (rec && rec.kind === 'url' && rec.sourceType !== 'direct' && rec.url) {
      let linkEl = prevLink;
      if (!linkEl) {
        linkEl = doc.createElement('link');
        linkEl.id = FONT_LINK_ID;
        linkEl.rel = 'stylesheet';
        parent.appendChild(linkEl);
      }
      if (linkEl.href !== rec.url) linkEl.href = rec.url;
    } else if (prevLink) {
      prevLink.remove();
    }

    const parts = [];
    if (rec) {
      const fontCss = buildFontOverrideCssText(rec, STATE.fontScope === 'chat' ? 'chat' : 'all');
      if (fontCss) parts.push(fontCss);
    }
    if (typoCss) parts.push(typoCss);
    const cssText = parts.join('\n\n');

    let st = prevStyle;
    if (!st) {
      st = doc.createElement('style');
      st.id = FONT_OVERRIDE_STYLE_ID;
      parent.appendChild(st);
    } else if (parent.lastElementChild !== st) {
      parent.appendChild(st);
    }
    if (st.textContent !== cssText) st.textContent = cssText;
  }

  async function persistFonts() {
    const safeList = (STATE.fonts || []).filter(Boolean).map((f) => ({
      id: f.id,
      name: f.name || f.fontFamily || '未命名字体',
      fontFamily: f.fontFamily || f.name || 'CustomFont',
      kind: f.kind === 'local' ? 'local' : 'url',
      sourceType: f.sourceType || (f.kind === 'local' ? 'local' : 'css'),
      url: f.url || '',
      dataUrl: f.dataUrl || '',
      fileName: f.fileName || '',
      format: f.format || '',
      sizeBytes: Number(f.sizeBytes || 0),
      createdAt: f.createdAt || Date.now(),
    }));
    await IDB.set(STORAGE_KEY_FONTS, safeList);
  }

  function serializeFontsForExport() {
    return (STATE.fonts || []).filter(Boolean).map((f) => ({
      id: f.id,
      name: f.name || f.fontFamily || '未命名字体',
      fontFamily: f.fontFamily || f.name || 'CustomFont',
      kind: f.kind === 'local' ? 'local' : 'url',
      sourceType: f.sourceType || (f.kind === 'local' ? 'local' : 'css'),
      url: f.url || '',
      dataUrl: f.dataUrl || '',
      fileName: f.fileName || '',
      format: f.format || '',
      sizeBytes: Number(f.sizeBytes || 0),
      createdAt: f.createdAt || Date.now(),
    }));
  }

  function mergeImportedFonts(list) {
    if (!Array.isArray(list)) return 0;
    const byId = new Map((STATE.fonts || []).map((f) => [f.id, f]));
    let added = 0;
    list.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const kind = raw.kind === 'local' ? 'local' : 'url';
      if (kind === 'local' && !raw.dataUrl) return;
      if (kind === 'url' && !raw.url) return;
      const id = String(raw.id || `font_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
      byId.set(id, {
        id,
        name: String(raw.name || raw.fontFamily || '导入字体').trim(),
        fontFamily: sanitizeFontFamilyCss(raw.fontFamily || raw.name || 'ImportedFont') || 'ImportedFont',
        kind,
        sourceType: raw.sourceType || (kind === 'local' ? 'local' : 'css'),
        url: String(raw.url || '').trim(),
        dataUrl: String(raw.dataUrl || ''),
        fileName: String(raw.fileName || ''),
        format: String(raw.format || ''),
        sizeBytes: Number(raw.sizeBytes || 0),
        createdAt: Number(raw.createdAt || Date.now()),
      });
      added++;
    });
    STATE.fonts = [...byId.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return added;
  }

  // [Modularized -> modules/fonts.js (UI)]


  const LAB_PRESETS = [
    {
      id: 'liquid',
      name: '液态玻璃',
      sub: 'Liquid Glass · 通透折射',
      swatchBg: 'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(185,220,255,0.32) 52%, rgba(255,255,255,0.58) 100%)',
      cfg: {
        mode: 'liquid',
        tintMode: 'auto',
        blur: 18,
        opacity: 34,
        saturate: 185,
        brightness: 106,
        specular: 78,
        borderOpacity: 54,
        shadowDepth: 65,
        radius: 18,
        pierceBg: true,
        ambientMesh: true,
        glassifySvgBg: true,
      },
    },
    {
      id: 'ios',
      name: 'iOS 经典磨砂',
      sub: 'Frosted · 柔和雾面',
      swatchBg: 'linear-gradient(135deg, rgba(246,247,250,0.88) 0%, rgba(226,230,238,0.68) 100%)',
      cfg: {
        mode: 'ios',
        tintMode: 'auto',
        blur: 24,
        opacity: 64,
        saturate: 170,
        brightness: 102,
        specular: 22,
        borderOpacity: 32,
        shadowDepth: 36,
        radius: 14,
        pierceBg: true,
        ambientMesh: false,
        glassifySvgBg: true,
      },
    },
    {
      id: 'crystal',
      name: '轻雾冰晶',
      sub: 'Crystal · 清晰易读',
      swatchBg: 'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(215,236,245,0.48) 100%)',
      cfg: {
        mode: 'liquid',
        tintMode: 'light',
        blur: 14,
        opacity: 48,
        saturate: 150,
        brightness: 104,
        specular: 56,
        borderOpacity: 44,
        shadowDepth: 42,
        radius: 16,
        pierceBg: true,
        ambientMesh: true,
        glassifySvgBg: true,
      },
    },
    {
      id: 'obsidian',
      name: '暗夜琉璃',
      sub: 'Obsidian · 深烟暗玻',
      swatchBg: 'linear-gradient(135deg, rgba(58,64,78,0.84) 0%, rgba(24,26,34,0.72) 100%)',
      cfg: {
        mode: 'liquid',
        tintMode: 'dark',
        blur: 20,
        opacity: 46,
        saturate: 165,
        brightness: 94,
        specular: 62,
        borderOpacity: 26,
        shadowDepth: 75,
        radius: 16,
        pierceBg: true,
        ambientMesh: true,
        glassifySvgBg: true,
      },
    },
    {
      id: 'lite',
      name: '省电轻磨砂',
      sub: 'Lite · 低发热推荐',
      swatchBg: 'linear-gradient(135deg, rgba(244,244,242,0.84) 0%, rgba(232,232,228,0.74) 100%)',
      cfg: {
        mode: 'ios',
        tintMode: 'auto',
        blur: 10,
        opacity: 72,
        saturate: 130,
        brightness: 100,
        specular: 14,
        borderOpacity: 24,
        shadowDepth: 22,
        radius: 0,
        pierceBg: true,
        ambientMesh: false,
        glassifySvgBg: true,
      },
    },
  ];

  function defaultLabState() {
    return {
      enabled: false,
      presetId: 'liquid',
      mode: 'liquid',
      tintMode: 'auto',
      blur: 18,
      opacity: 34,
      saturate: 185,
      brightness: 106,
      specular: 78,
      borderOpacity: 54,
      shadowDepth: 65,
      radius: 18,
      pierceBg: true,
      ambientMesh: true,
      glassifySvgBg: true,
      scope: {
        messages: true,
        topbar: true,
        input: true,
        drawers: true,
        decor: true,
        sidebar: false,
      },
    };
  }

  function cloneLabState(raw) {
    const def = defaultLabState();
    if (!raw || typeof raw !== 'object') return def;
    const sc = raw.scope && typeof raw.scope === 'object' ? raw.scope : {};
    return {
      enabled: Boolean(raw.enabled),
      presetId: typeof raw.presetId === 'string' ? raw.presetId : def.presetId,
      mode: raw.mode === 'ios' ? 'ios' : 'liquid',
      tintMode: ['auto', 'light', 'dark'].includes(raw.tintMode) ? raw.tintMode : 'auto',
      blur: Number.isFinite(Number(raw.blur)) ? clamp(Math.round(Number(raw.blur)), 0, 40) : def.blur,
      opacity: Number.isFinite(Number(raw.opacity)) ? clamp(Math.round(Number(raw.opacity)), 8, 92) : def.opacity,
      saturate: Number.isFinite(Number(raw.saturate)) ? clamp(Math.round(Number(raw.saturate)), 80, 240) : def.saturate,
      brightness: Number.isFinite(Number(raw.brightness)) ? clamp(Math.round(Number(raw.brightness)), 75, 130) : def.brightness,
      specular: Number.isFinite(Number(raw.specular)) ? clamp(Math.round(Number(raw.specular)), 0, 100) : def.specular,
      borderOpacity: Number.isFinite(Number(raw.borderOpacity)) ? clamp(Math.round(Number(raw.borderOpacity)), 0, 100) : def.borderOpacity,
      shadowDepth: Number.isFinite(Number(raw.shadowDepth)) ? clamp(Math.round(Number(raw.shadowDepth)), 0, 100) : def.shadowDepth,
      radius: Number.isFinite(Number(raw.radius)) ? clamp(Math.round(Number(raw.radius)), 0, 28) : def.radius,
      pierceBg: typeof raw.pierceBg === 'boolean' ? raw.pierceBg : def.pierceBg,
      ambientMesh: typeof raw.ambientMesh === 'boolean' ? raw.ambientMesh : def.ambientMesh,
      glassifySvgBg: typeof raw.glassifySvgBg === 'boolean' ? raw.glassifySvgBg : def.glassifySvgBg,
      scope: {
        messages: typeof sc.messages === 'boolean' ? sc.messages : def.scope.messages,
        topbar: typeof sc.topbar === 'boolean' ? sc.topbar : def.scope.topbar,
        input: typeof sc.input === 'boolean' ? sc.input : def.scope.input,
        drawers: typeof sc.drawers === 'boolean' ? sc.drawers : def.scope.drawers,
        decor: typeof sc.decor === 'boolean' ? sc.decor : def.scope.decor,
        sidebar: typeof sc.sidebar === 'boolean' ? sc.sidebar : def.scope.sidebar,
      },
    };
  }


  function getActiveLabBaseColors() {
    if (STATE.palette && STATE.palette.enabled && STATE.palette.globalShift && STATE.palette.colors) {
      return STATE.palette.colors;
    }
    return cachedNativeThemeColors || FALLBACK_COLORS;
  }

  function buildLabThemeSvgAdaptationCss(sourceCss, opts) {
    const rawCss = String(sourceCss || '');
    if (!rawCss.trim()) return '';
    const { tintHex, alpha, barAlpha, isDarkGlass, doTopbar, doMessages } = opts;
    const clean = stripCssComments(rawCss);
    const outRules = [];

    const ruleRe = /([^{}@;]+)\{([^{}]+)\}/g;
    let m;
    while ((m = ruleRe.exec(clean)) !== null) {
      const selRaw = m[1].replace(/\s+/g, ' ').trim();
      const body = m[2];
      if (!selRaw || !body) continue;

      if (doTopbar && /#top-settings-holder\b/i.test(selRaw) && !/::(?:before|after)/i.test(selRaw) && !/:(?:hover|active|focus-within|has)\b/i.test(selRaw)) {
        const bgImgM = body.match(/background-image\s*:\s*([\s\S]*?)(?:!important)?\s*(?:;|$)/i);
        if (bgImgM && /linear-gradient\s*\(/i.test(bgImgM[1])) {
          let bgVal = bgImgM[1].trim();
          let changed = false;

          bgVal = (() => {
            const re = /linear-gradient\s*\(/gi;
            let res = '';
            let lastIdx = 0;
            let gm;
            while ((gm = re.exec(bgVal)) !== null) {
              const start = gm.index;
              let i = re.lastIndex;
              let depth = 1;
              while (i < bgVal.length && depth > 0) {
                const ch = bgVal[i++];
                if (ch === '(') depth++;
                else if (ch === ')') depth--;
              }
              const fullGrad = bgVal.slice(start, i);
              const replaced = fullGrad.replace(
                /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)|var\(\s*--theme-(?:toolbar|topbar|card)-bg\s*\)/gi,
                () => {
                  changed = true;
                  return hexToRgba(tintHex, Number(clamp(barAlpha * 0.72, 0.12, 0.78).toFixed(2)));
                }
              );
              res += bgVal.slice(lastIdx, start) + replaced;
              lastIdx = i;
              re.lastIndex = i;
            }
            return res + bgVal.slice(lastIdx);
          })();

          bgVal = bgVal.replace(/url\(\s*(?:"(data:image\/svg\+xml[^"]+)"|'(data:image\/svg\+xml[^']+)'|(data:image\/svg\+xml[^)\s]+))\s*\)/gi, (urlTok) => {
            const dec = decodeSvgDataUrl(urlTok);
            if (!dec || !dec.svgText) return urlTok;
            let svg = dec.svgText;
            let svgChanged = false;

            svg = svg.replace(/<path\b([^>]*?)\bfill=(['"])(#[0-9a-fA-F]{3,6})\2([^>]*?)>/gi, (pf, pre, q, hex, post) => {
              if (/M\s*42\s+22/i.test(pre + post)) {
                svgChanged = true;
                const fillOp = Number(clamp(barAlpha * 0.85, 0.2, 0.85).toFixed(2));
                return `<path${pre}fill=${q}${tintHex}${q} fill-opacity=${q}${fillOp}${q}${post}>`;
              }
              return pf;
            });
            if (!svgChanged) return urlTok;
            changed = true;
            return encodeSvgDataUrl(dec.header, dec.isBase64, svg);
          });
          if (changed) {
            const highSel = selRaw
              .split(',')
              .map((s) => {
                const t = s.trim();
                return /^html\b/i.test(t) ? t : (/^body\b/i.test(t) ? `html ${t}` : `html body ${t}`);
              })
              .join(', ');
            outRules.push(`${highSel} {\n  background-image: ${bgVal} !important;\n}`);
          }
        }
      }

      if (doMessages && /\.mes(?:_block)?\s*::(?:before|after)/i.test(selRaw) && /data:image\/svg\+xml/i.test(body)) {
        const bgImgM = body.match(/background-image\s*:\s*([\s\S]*?)(?:!important)?\s*(?:;|$)/i);
        if (!bgImgM) continue;
        const bgValRaw = bgImgM[1].trim();
        const splitTopComma = (str) => {
          const items = [];
          let cur = '';
          let depth = 0;
          let quote = '';
          for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (quote) {
              cur += ch;
              if (ch === quote && str[i - 1] !== '\\') quote = '';
              continue;
            }
            if (ch === '"' || ch === "'") {
              quote = ch;
              cur += ch;
              continue;
            }
            if (ch === '(') depth++;
            else if (ch === ')' && depth > 0) depth--;
            if (ch === ',' && depth === 0) {
              items.push(cur.trim());
              cur = '';
            } else {
              cur += ch;
            }
          }
          if (cur.trim()) items.push(cur.trim());
          return items;
        };

        const imgLayers = splitTopComma(bgValRaw);
        const firstDec = imgLayers.length > 0 ? decodeSvgDataUrl(imgLayers[0]) : null;
        const isBeforeSel = /\.mes_block\s*::before\b/i.test(selRaw);

        let handledAsSplitMask = false;
        if (isBeforeSel && firstDec && firstDec.svgText && imgLayers.length >= 2) {
          const srcSvg = firstDec.svgText;
          const cutoutRectM = srcSvg.match(/<rect\b[^>]*\bmask\s*=\s*['"]url\(#([^)'"]+)\)['"][^>]*>/i);
          if (cutoutRectM) {
            const maskId = cutoutRectM[1];
            const escapedId = maskId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const maskBlockM = srcSvg.match(new RegExp(`<mask\\b[^>]*\\bid\\s*=\\s*['"]${escapedId}['"][^>]*>([\\s\\S]*?)<\\/mask>`, 'i'));
            if (maskBlockM) {
              const maskInner = maskBlockM[1];
              const holeShapes = [];
              const shapeRe = /<(circle|ellipse|rect|path|polygon)\b[^>]*\bfill\s*=\s*['"](?:black|#000(?:000)?)['"][^>]*\/?>/gi;
              let sm;
              while ((sm = shapeRe.exec(maskInner)) !== null) {
                holeShapes.push(sm[0].replace(/\bfill\s*=\s*(['"])[^'"]*\1/i, 'fill="white"'));
              }
              if (holeShapes.length > 0) {
                const vbM = srcSvg.match(/\bviewBox\s*=\s*['"]([^'"]+)['"]/i);
                const viewBox = vbM ? vbM[1] : '0 0 390 306';
                const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="none">${holeShapes.join('')}</svg>`;
                const maskSvgUrl = encodeSvgDataUrl('data:image/svg+xml,', false, maskSvg);

                const maskRanges = [];
                const maskRe = /<(mask|clipPath)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
                let mr;
                while ((mr = maskRe.exec(srcSvg)) !== null) {
                  maskRanges.push([mr.index, mr.index + mr[0].length]);
                }
                const inMask = (idx) => maskRanges.some(([s, e]) => idx >= s && idx < e);
                const overlaySvg = srcSvg.replace(/<rect\b[^>]*>/gi, (rectTag, offset) => {
                  if (inMask(offset)) return rectTag;
                  if (new RegExp(`\\bmask\\s*=\\s*['"]url\\(#${escapedId}\\)['"]`, 'i').test(rectTag)) {
                    return rectTag
                      .replace(/\bfill-opacity\s*=\s*['"][^'"]*['"]/gi, '')
                      .replace(/\bfill\s*=\s*(['"])[^'"]*\1/i, 'fill="none" fill-opacity="0"');
                  }
                  const wM = rectTag.match(/\bwidth\s*=\s*['"]?(\d+(?:\.\d+)?)/i);
                  const hM = rectTag.match(/\bheight\s*=\s*['"]?(\d+(?:\.\d+)?)/i);
                  const wNum = wM ? parseFloat(wM[1]) : 0;
                  const hNum = hM ? parseFloat(hM[1]) : 0;
                  const fillM = rectTag.match(/\bfill\s*=\s*(['"])(#[0-9a-fA-F]{3,6})\1/i);
                  if (fillM && hNum > 0 && hNum <= 48 && wNum >= 24) {
                    const btnHex = isDarkGlass ? '#FFFFFF' : tintHex;
                    const btnOp = Number(clamp(isDarkGlass ? 0.16 : alpha * 0.72, 0.16, 0.56).toFixed(2));
                    return rectTag
                      .replace(/\bfill-opacity\s*=\s*['"][^'"]*['"]/gi, '')
                      .replace(/\bfill\s*=\s*(['"])[^'"]*\1/i, `fill=$1${btnHex}$1 fill-opacity=$1${btnOp}$1`);
                  }
                  return rectTag;
                });
                const overlaySvgUrl = encodeSvgDataUrl(firstDec.header, firstDec.isBase64, overlaySvg);

                const bgPosM = body.match(/background-position\s*:\s*([\s\S]*?)(?:!important)?\s*(?:;|$)/i);
                const bgSizeM = body.match(/background-size\s*:\s*([\s\S]*?)(?:!important)?\s*(?:;|$)/i);
                const photoImgs = imgLayers.slice(1).join(', ');
                const photoPos = bgPosM ? splitTopComma(bgPosM[1].trim()).slice(1).join(', ') : '';
                const photoSize = bgSizeM ? splitTopComma(bgSizeM[1].trim()).slice(1).join(', ') : '';

                const highBeforeSel = selRaw
                  .split(',')
                  .map((s) => {
                    const t = s.trim();
                    return /^html\b/i.test(t) ? t : `html body #chat ${t}`;
                  })
                  .join(', ');
                const highAfterSel = selRaw
                  .split(',')
                  .map((s) => {
                    const t = s.trim().replace(/::before\b/gi, '::after');
                    return /^html\b/i.test(t) ? t : `html body #chat ${t}`;
                  })
                  .join(', ');

                const beforeProps = [
                  '  background-color: transparent !important;',
                  `  background-image: ${photoImgs} !important;`,
                  photoPos ? `  background-position: ${photoPos} !important;` : '',
                  photoSize ? `  background-size: ${photoSize} !important;` : '',
                  `  -webkit-mask-image: ${maskSvgUrl} !important;`,
                  `  mask-image: ${maskSvgUrl} !important;`,
                  '  -webkit-mask-size: 100% 100% !important;',
                  '  mask-size: 100% 100% !important;',
                  '  -webkit-mask-repeat: no-repeat !important;',
                  '  mask-repeat: no-repeat !important;',
                  '  margin-bottom: 0 !important;',
                  '  border-bottom: none !important;',
                ].filter(Boolean).join('\n');

                const afterProps = [
                  '  content: "" !important;',
                  '  display: block !important;',
                  '  order: -9 !important;',
                  '  flex: 0 0 auto !important;',
                  '  position: relative !important;',
                  '  z-index: 2 !important;',
                  '  width: calc(100% + 2 * var(--card-pad-x, 0px)) !important;',
                  '  height: var(--profile-h, 0px) !important;',
                  '  margin: calc(-1 * var(--profile-h, 0px)) calc(-1 * var(--card-pad-x, 0px)) calc(48px * var(--ui-scale, 1)) calc(-1 * var(--card-pad-x, 0px)) !important;',
                  '  pointer-events: none !important;',
                  '  box-sizing: border-box !important;',
                  '  background-color: transparent !important;',
                  `  background-image: ${overlaySvgUrl} !important;`,
                  '  background-repeat: no-repeat !important;',
                  '  background-position: 0 0 !important;',
                  '  background-size: 100% 100% !important;',
                  `  border-bottom: 1px solid ${isDarkGlass ? 'rgba(255,255,255,0.14)' : 'rgba(128,128,128,0.18)'} !important;`,
                ].join('\n');

                outRules.push(`${highBeforeSel} {\n${beforeProps}\n}`);
                outRules.push(`${highAfterSel} {\n${afterProps}\n}`);
                handledAsSplitMask = true;
              }
            }
          }
        }

        if (!handledAsSplitMask) {
          let bgVal = bgValRaw;
          let anySvgChanged = false;
          bgVal = bgVal.replace(/url\(\s*(?:"(data:image\/svg\+xml[^"]+)"|'(data:image\/svg\+xml[^']+)'|(data:image\/svg\+xml[^)\s]+))\s*\)/gi, (urlTok) => {
            const dec = decodeSvgDataUrl(urlTok);
            if (!dec || !dec.svgText) return urlTok;
            const srcSvg = dec.svgText;
            const maskRanges = [];
            const maskRe = /<(mask|clipPath)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
            let mr;
            while ((mr = maskRe.exec(srcSvg)) !== null) {
              maskRanges.push([mr.index, mr.index + mr[0].length]);
            }
            const inMask = (idx) => maskRanges.some(([s, e]) => idx >= s && idx < e);

            let svgChanged = false;
            const nextSvg = srcSvg.replace(/<rect\b[^>]*>/gi, (rectTag, offset) => {
              if (inMask(offset)) return rectTag;

              const hasMaskAttr = /\bmask\s*=/i.test(rectTag);
              const wM = rectTag.match(/\bwidth\s*=\s*['"]?(\d+(?:\.\d+)?)/i);
              const hM = rectTag.match(/\bheight\s*=\s*['"]?(\d+(?:\.\d+)?)/i);
              const wNum = wM ? parseFloat(wM[1]) : 0;
              const hNum = hM ? parseFloat(hM[1]) : 0;
              const isFullBgRect = !hasMaskAttr && (wNum >= 260 && hNum >= 140);

              if (isFullBgRect) {
                const bgOp = Number(clamp(alpha * 0.82, 0.16, 0.78).toFixed(2));
                let updated = rectTag
                  .replace(/\bfill-opacity\s*=\s*['"][^'"]*['"]/gi, '')
                  .replace(/\bfill\s*=\s*(['"])[^'"]*\1/i, `fill=$1${tintHex}$1 fill-opacity=$1${bgOp}$1`);
                if (updated !== rectTag) {
                  svgChanged = true;
                  return updated;
                }
              }

              const fillM = rectTag.match(/\bfill\s*=\s*(['"])(#[0-9a-fA-F]{3,6})\1/i);
              if (fillM && hNum > 0 && hNum <= 48 && wNum >= 24) {
                const btnHex = isDarkGlass ? '#FFFFFF' : tintHex;
                const btnOp = Number(clamp(isDarkGlass ? 0.14 : alpha * 0.68, 0.12, 0.58).toFixed(2));
                let updated = rectTag
                  .replace(/\bfill-opacity\s*=\s*['"][^'"]*['"]/gi, '')
                  .replace(/\bfill\s*=\s*(['"])[^'"]*\1/i, `fill=$1${btnHex}$1 fill-opacity=$1${btnOp}$1`);
                if (updated !== rectTag) {
                  svgChanged = true;
                  return updated;
                }
              }
              return rectTag;
            });

            if (!svgChanged) return urlTok;
            anySvgChanged = true;
            return encodeSvgDataUrl(dec.header, dec.isBase64, nextSvg);
          });

          if (anySvgChanged) {
            const highSel = selRaw
              .split(',')
              .map((s) => {
                const t = s.trim();
                return /^html\b/i.test(t) ? t : `html body #chat ${t}`;
              })
              .join(', ');
            outRules.push(`${highSel} {\n  background-color: transparent !important;\n  background-image: ${bgVal} !important;\n}`);
          }
        }
      }
    }

    return outRules.join('\n');
  }

  function buildLabOverrideCssText(rawLab) {
    const lab = cloneLabState(rawLab);
    if (!lab.enabled) return '';
    const sc = lab.scope;
    const base = getActiveLabBaseColors();
    const isThemeDark = getLuminance(base.bg || '#F5F4F0') < 0.44;
    const isDarkGlass = lab.tintMode === 'dark' ? true : (lab.tintMode === 'light' ? false : isThemeDark);

    let tintHex = base.card || (isDarkGlass ? '#1E2028' : '#FFFFFF');
    if (lab.tintMode === 'light') tintHex = '#FFFFFF';
    else if (lab.tintMode === 'dark') tintHex = '#1A1C24';

    const alpha = clamp(lab.opacity / 100, 0.08, 0.92);
    const barAlpha = clamp(alpha + 0.08, 0.14, 0.94);
    const drawerAlpha = clamp(alpha + 0.14, 0.22, 0.95);
    const blurPx = clamp(lab.blur, 0, 40);
    const satPct = clamp(lab.saturate, 80, 240);
    const briPct = clamp(lab.brightness, 75, 130);
    const spec = clamp(lab.specular / 100, 0, 1);
    const rimA = clamp((lab.borderOpacity / 100) * (isDarkGlass ? 0.46 : 0.82), 0, 0.88);
    const shad = clamp(lab.shadowDepth / 100, 0, 1);
    const rad = clamp(lab.radius, 0, 28);

    const filterExpr = `blur(${blurPx}px) saturate(${satPct}%) brightness(${briPct}%)`;
    const surfaceBg = hexToRgba(tintHex, Number(alpha.toFixed(2)));
    const barBg = hexToRgba(tintHex, Number(barAlpha.toFixed(2)));
    const drawerBg = hexToRgba(tintHex, Number(drawerAlpha.toFixed(2)));
    const subPillBg = isDarkGlass
      ? `rgba(255, 255, 255, ${Number(clamp(alpha * 0.28, 0.08, 0.26).toFixed(2))})`
      : `rgba(255, 255, 255, ${Number(clamp(alpha * 0.72, 0.22, 0.68).toFixed(2))})`;
    const innerInputBg = isDarkGlass
      ? `rgba(255, 255, 255, ${Number(clamp(alpha * 0.22, 0.06, 0.22).toFixed(2))})`
      : `rgba(255, 255, 255, ${Number(clamp(alpha * 0.65, 0.18, 0.58).toFixed(2))})`;

    const rimColor = `rgba(255, 255, 255, ${Number(rimA.toFixed(2))})`;
    const rimSubtle = isDarkGlass
      ? `rgba(255, 255, 255, ${Number((rimA * 0.45).toFixed(2))})`
      : `rgba(128, 128, 128, ${Number(clamp(rimA * 0.30, 0.08, 0.24).toFixed(2))})`;

    let sheenBg = 'none';
    let boxShadowExpr = 'none';
    let barShadowExpr = 'none';
    if (lab.mode === 'liquid') {
      const sHi = Number((spec * (isDarkGlass ? 0.24 : 0.52)).toFixed(3));
      const sMid = Number((spec * (isDarkGlass ? 0.04 : 0.09)).toFixed(3));
      const sLo = Number((spec * (isDarkGlass ? 0.11 : 0.24)).toFixed(3));
      sheenBg = spec > 0.02
        ? `linear-gradient(135deg, rgba(255,255,255,${sHi}) 0%, rgba(255,255,255,${sMid}) 46%, rgba(255,255,255,${sLo}) 100%)`
        : 'none';
      const inTop = Number((spec * (isDarkGlass ? 0.42 : 0.85)).toFixed(3));
      const inBot = Number((spec * (isDarkGlass ? 0.12 : 0.28)).toFixed(3));
      const outA = Number((shad * (isDarkGlass ? 0.46 : 0.16)).toFixed(3));
      const outY = Math.round(4 + shad * 10);
      const outB = Math.round(12 + shad * 22);
      boxShadowExpr = `inset 0 1px 1px rgba(255,255,255,${inTop}), inset 0 -1px 1px rgba(255,255,255,${inBot}), 0 ${outY}px ${outB}px rgba(0,0,0,${outA})`;
      barShadowExpr = `inset 0 1px 0 rgba(255,255,255,${inTop}), inset 0 -1px 0 rgba(255,255,255,${inBot}), 0 4px 16px rgba(0,0,0,${(outA * 0.7).toFixed(3)})`;
    } else {
      const sTop = Number((spec * (isDarkGlass ? 0.14 : 0.34)).toFixed(3));
      sheenBg = spec > 0.05
        ? `linear-gradient(180deg, rgba(255,255,255,${sTop}) 0%, rgba(255,255,255,0) 60%)`
        : 'none';
      const inTop = Number((spec * (isDarkGlass ? 0.24 : 0.55)).toFixed(3));
      const outA = Number((shad * (isDarkGlass ? 0.34 : 0.11)).toFixed(3));
      const outY = Math.round(2 + shad * 6);
      const outB = Math.round(8 + shad * 16);
      boxShadowExpr = `inset 0 0.5px 0 rgba(255,255,255,${inTop}), 0 ${outY}px ${outB}px rgba(0,0,0,${outA})`;
      barShadowExpr = `inset 0 0.5px 0 rgba(255,255,255,${inTop}), 0 2px 10px rgba(0,0,0,${(outA * 0.6).toFixed(3)})`;
    }

    const radLine = rad > 0 ? `  border-radius: ${rad}px !important;\n` : '';
    const chunks = ['/* Universal Sidebar Studio · Experimental Material Lab v2.4 */'];

    if (lab.pierceBg) {
      chunks.push(`
html body {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}
html body #chat,
html body #sheld,
html body:not(.waifuMode) #sheld {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}
html body #bg1,
html body #bg_custom {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: none !important;
}`);
    }

    if (lab.ambientMesh) {
      const bgHsl = hexToHsl(base.bg || '#F5F4F0');
      const accHsl = hexToHsl(base.accent || '#6C8096');
      const meshA = isDarkGlass
        ? hslToHex((accHsl.h + 15) % 360, clamp(Math.max(accHsl.s, 36), 28, 65), 24)
        : hslToHex((accHsl.h + 12) % 360, clamp(Math.max(accHsl.s, 32), 24, 62), 84);
      const meshB = isDarkGlass
        ? hslToHex((bgHsl.h + 155) % 360, clamp(Math.max(accHsl.s, 30), 22, 58), 20)
        : hslToHex((bgHsl.h + 140) % 360, clamp(Math.max(accHsl.s, 28), 20, 56), 86);
      const meshC = isDarkGlass
        ? hslToHex((accHsl.h + 260) % 360, clamp(Math.max(accHsl.s, 28), 20, 55), 18)
        : hslToHex((accHsl.h + 240) % 360, clamp(Math.max(accHsl.s, 26), 18, 52), 88);
      const baseMeshBg = isDarkGlass ? '#12141B' : (base.bg || '#F3F2EE');
      chunks.push(`
html {
  background-color: ${baseMeshBg} !important;
  background-image:
    radial-gradient(circle at 16% 18%, ${hexToRgba(meshA, isDarkGlass ? 0.54 : 0.66)} 0%, transparent 54%),
    radial-gradient(circle at 84% 26%, ${hexToRgba(meshB, isDarkGlass ? 0.48 : 0.58)} 0%, transparent 52%),
    radial-gradient(circle at 46% 84%, ${hexToRgba(meshC, isDarkGlass ? 0.44 : 0.54)} 0%, transparent 58%) !important;
  background-attachment: fixed !important;
}`);
    }

    if (sc.messages) {
      chunks.push(`
html body #chat .mes:not(.smallSysMes),
html body:not(.bubblechat):not(.documentstyle) #chat .mes:not(.smallSysMes),
html body:not(.bubblechat):not(.documentstyle) #chat .mes[is_user="true"]:not(.smallSysMes),
html body:not(.bubblechat):not(.documentstyle) #chat .mes[is_user="false"]:not(.smallSysMes) {
  background-color: ${surfaceBg} !important;
  background-image: ${sheenBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border: 1px solid ${rimColor} !important;
  box-shadow: ${boxShadowExpr} !important;
${radLine}}
html body #chat .mes:not(.smallSysMes) .mes_block {
  background-color: transparent !important;
  background-image: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}`);
    }

    if (sc.topbar) {
      chunks.push(`
html body #top-settings-holder,
html body.no-blur #top-settings-holder,
html body #top-bar {
  --theme-topbar-bg: ${barBg} !important;
  --theme-toolbar-bg: ${barBg} !important;
  background-color: ${barBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border-bottom: 1px solid ${rimColor} !important;
  box-shadow: ${barShadowExpr} !important;
}
html body #top-settings-holder::before {
  background-color: ${subPillBg} !important;
  border: 1px solid ${rimSubtle} !important;
}`);
    }

    if (sc.input) {
      chunks.push(`
html body #form_sheld {
  --theme-bottombar-bg: ${barBg} !important;
  --theme-card-bg: ${innerInputBg} !important;
  background-color: ${barBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border-top: 1px solid ${rimColor} !important;
  box-shadow: ${barShadowExpr} !important;
}
html body #send_form,
html body.no-blur #send_form {
  background-color: transparent !important;
  border: none !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html body #qr--bar .qr--button {
  background-color: ${subPillBg} !important;
  border-color: ${rimSubtle} !important;
}`);
    }

    if (sc.decor) {
      chunks.push(`
html body #chat .mes .mes_reasoning_header::after,
html body #chat .mes .mes_reasoning_details[open] .mes_reasoning,
html body #chat .mes .mes_text code:not(pre code),
html body #chat .mes .mes_text pre,
html body #chat .mes .mes_text blockquote,
html body #show_more_messages {
  background-color: ${subPillBg} !important;
  border-color: ${rimSubtle} !important;
}
html body #chat .mes .mes_buttons > .extraMesButtonsHint,
html body #chat .mes .mes_buttons > .mes_button.mes_edit,
html body #chat .mes .mes_buttons .extraMesButtons,
html body #chat .mes .mes_edit_buttons {
  background-color: ${drawerBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border-color: ${rimColor} !important;
}`);
    }

    if (sc.drawers) {
      chunks.push(`
html body .drawer-content,
html body .drawer-content.openDrawer,
html body .popup,
html body #dialogue_popup,
html body #select_chat_popup,
html body #character_popup,
html body #left-nav-panel,
html body #right-nav-panel,
html body #extensionsMenu,
html body .options-content {
  background-color: ${drawerBg} !important;
  background-image: ${sheenBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border: 1px solid ${rimColor} !important;
  box-shadow: ${boxShadowExpr} !important;
}`);
    }

    if (sc.sidebar) {
      chunks.push(`
#${DRAWER_ID} {
  background-color: ${drawerBg} !important;
  background-image: ${sheenBg} !important;
  backdrop-filter: ${filterExpr} !important;
  -webkit-backdrop-filter: ${filterExpr} !important;
  border-right: 1px solid ${rimColor} !important;
}
#${DRAWER_ID} .usb-header,
#${DRAWER_ID} .dlb-tabbar,
#${DRAWER_ID} .dlb-card {
  background-color: ${surfaceBg} !important;
  border-color: ${rimSubtle} !important;
}`);
    }

    if (lab.glassifySvgBg) {
      const origCss = getThemeCssText();
      const pal = STATE.palette;
      const effectiveCss = (hasAnyPaletteOverride(pal) && (pal.globalShift || Object.keys(pal.literalOverrides || {}).length || Object.keys(pal.ruleOverrides || {}).length))
        ? rewriteCssWithPalette(origCss, pal)
        : origCss;
      const adaptedCss = buildLabThemeSvgAdaptationCss(effectiveCss, {
        tintHex,
        alpha,
        barAlpha,
        isDarkGlass,
        doTopbar: Boolean(sc.topbar),
        doMessages: Boolean(sc.messages),
      });
      if (adaptedCss) chunks.push(adaptedCss);
    }

    return chunks.join('\n');
  }


  function applyLabOverrides(fastDrag = false) {
    const commit = () => {
      if (dead) return;
      const prev = doc.getElementById(LAB_OVERRIDE_STYLE_ID);
      if (!STATE.lab || !STATE.lab.enabled) {
        if (prev) prev.remove();
        return;
      }
      const cssText = buildLabOverrideCssText(STATE.lab);
      const parent = doc.head || doc.documentElement;
      if (!cssText) {
        if (prev) prev.remove();
        return;
      }
      let st = prev;
      if (!st) {
        st = h('style');
        st.id = LAB_OVERRIDE_STYLE_ID;
        parent.append(st);
      } else if (parent.lastElementChild !== st) {
        parent.append(st);
      }
      if (st.textContent !== cssText) st.textContent = cssText;
      if (!STATE.lab.scope?.sidebar) {
        const sbStyle = doc.getElementById(STYLE_ID);
        if (sbStyle && sbStyle.parentNode === parent && parent.lastElementChild !== sbStyle) {
          parent.append(sbStyle);
        }
      }
    };

    if (fastDrag) {
      clearTimeout(applyLabOverrides._t);
      applyLabOverrides._t = win.setTimeout(commit, 40);
    } else {
      clearTimeout(applyLabOverrides._t);
      commit();
    }
  }

  // [Modularized -> modules/lab.js (UI)]


  const SIDEBAR_CSS = `

#${EDGE_HANDLE_ID} {
  position: fixed !important;
  right: 0px !important;
  left: auto !important;
  bottom: auto !important;
  top: 28vh;
  transform: translateX(0) !important;
  z-index: 9995 !important;
  width: 22px !important;
  height: 46px !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  margin: 0 !important;
  border: 1px solid var(--usb-border, rgba(128, 128, 128, 0.18)) !important;
  border-right: none !important;
  border-radius: 13px 0 0 13px !important;
  background-color: var(--usb-dock-bg, rgba(255, 255, 255, 0.80)) !important;
  backdrop-filter: blur(16px) saturate(1.2) !important;
  -webkit-backdrop-filter: blur(16px) saturate(1.2) !important;
  box-shadow: -2px 4px 14px rgba(0, 0, 0, 0.08) !important;
  touch-action: none !important;
  user-select: none !important;
  -webkit-user-select: none !important;
  opacity: 0.84 !important;
  pointer-events: auto !important;
  transition: width 0.18s ease, opacity 0.2s ease, transform 0.22s ease, background-color 0.22s ease !important;
}
#${EDGE_HANDLE_ID}::before {
  content: "" !important;
  position: absolute !important;
  top: -6px !important;
  bottom: -6px !important;
  left: -8px !important;
  right: 0 !important;
  background: transparent !important;
}
#${EDGE_HANDLE_ID}:hover,
#${EDGE_HANDLE_ID}.is-dragging {
  width: 26px !important;
  opacity: 1 !important;
}
#${EDGE_HANDLE_ID}.is-hidden {
  opacity: 0 !important;
  pointer-events: none !important;
  transform: translateX(14px) !important;
}
#${EDGE_HANDLE_ID} .usb-edge-btn {
  position: relative !important;
  z-index: 1 !important;
  border: none !important;
  background: transparent !important;
  color: var(--usb-ink-sub, #54524C) !important;
  width: 100% !important;
  height: 100% !important;
  border-radius: 13px 0 0 13px !important;
  padding: 0 0 0 1px !important;
  margin: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  box-shadow: none !important;
  transition: color 0.16s ease, transform 0.15s ease !important;
}
#${EDGE_HANDLE_ID}:hover .usb-edge-btn,
#${EDGE_HANDLE_ID} .usb-edge-btn:active {
  color: var(--usb-accent, #22211E) !important;
  transform: scale(0.92) !important;
}

#${SCRIM_ID} {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  z-index: 9998 !important;
  background-color: rgba(0, 0, 0, 0.26) !important;
  opacity: 0 !important;
  pointer-events: none !important;
  will-change: opacity !important;
  transition: opacity 0.28s cubic-bezier(0.32, 0.72, 0, 1) !important;
  cursor: pointer !important;
}
#${SCRIM_ID}.is-open {
  opacity: 1 !important;
  pointer-events: auto !important;
  transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1) !important;
}

#${DRAWER_ID} {
  --dlb-bg: var(--theme-bg, var(--SmartThemeBlurTintColor, #F5F4F0));
  --dlb-card: var(--theme-card-bg, var(--theme-panel-bg, #FFFFFF));
  --dlb-topbar: var(--theme-topbar-bg, var(--theme-surface-hover, #E4E2DC));
  --dlb-toolbar: var(--theme-toolbar-bg, var(--theme-surface-soft, var(--theme-bg, #F6F5F1)));
  --dlb-surface: var(--theme-surface, rgba(128, 128, 128, 0.08));
  --dlb-surface-hover: var(--theme-surface-hover, rgba(128, 128, 128, 0.14));
  --dlb-border: var(--theme-border, rgba(128, 128, 128, 0.18));
  --dlb-border-strong: var(--theme-border-strong, var(--theme-border, rgba(128, 128, 128, 0.28)));
  --dlb-divider: var(--theme-divider, var(--theme-border, rgba(128, 128, 128, 0.14)));
  --dlb-ink: var(--theme-text-main, var(--SmartThemeBodyColor, #22211E));
  --dlb-ink-sub: var(--theme-text-sub, var(--SmartThemeQuoteColor, #54524C));
  --dlb-ink-muted: var(--theme-text-muted, var(--SmartThemeEmColor, #8C8981));
  --dlb-accent: var(--theme-accent, var(--active, #2C2A26));
  --dlb-accent-fg: var(--theme-accent-fg, #FFFFFF);
  --dlb-dot-1: var(--theme-dot-1, var(--theme-accent, #282623));
  --dlb-dot-2: var(--theme-dot-2, var(--theme-text-muted, #7A766E));
  --dlb-dot-3: var(--theme-dot-3, var(--theme-border-strong, #BDB9B0));
  --dlb-serif: var(--serifFont, "Newsreader", Georgia, serif);
  --dlb-sans: var(--uiFont, var(--mainFontFamily, -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif));

  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  bottom: 0 !important;
  z-index: 9999 !important;
  width: 82vw !important;
  max-width: 328px !important;
  height: 100vh !important;
  height: 100dvh !important;
  background: var(--dlb-bg) !important;
  border: none !important;
  border-right: 1px solid var(--dlb-border-strong) !important;
  border-radius: 0 16px 16px 0 !important;
  box-shadow: none !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 12.5px !important;
  line-height: 1.45 !important;
  box-sizing: border-box !important;
  contain: layout style paint !important;
  will-change: transform, opacity !important;
  backface-visibility: hidden !important;
  -webkit-backface-visibility: hidden !important;
  visibility: hidden !important;
  pointer-events: none !important;
  opacity: 0.92 !important;
  transform: translate3d(calc(-100% - 20px), 0, 0) !important;
  transition: transform 0.28s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.24s ease, visibility 0s linear 0.28s !important;
}
@media (min-width: 640px) and (max-width: 1023px) {
  #${DRAWER_ID} {
    width: 50vw !important;
    max-width: 380px !important;
  }
}
@media (min-width: 1024px) {
  #${DRAWER_ID} {
    width: 400px !important;
    max-width: 34vw !important;
  }
}
#${DRAWER_ID}.is-resizing-smooth {
  transition: width 0.22s cubic-bezier(0.22, 1, 0.36, 1), height 0.22s cubic-bezier(0.22, 1, 0.36, 1), top 0.22s cubic-bezier(0.22, 1, 0.36, 1) !important;
}
#${DRAWER_ID} .usb-lore-dd-search {
  padding: 2px 2px 5px 2px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  margin-bottom: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-lore-dd-list {
  overflow-y: auto !important;
  max-height: 210px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID}.is-open {
  visibility: visible !important;
  pointer-events: auto !important;
  opacity: 1 !important;
  box-shadow: 10px 0 32px rgba(0, 0, 0, 0.14) !important;
  transform: translate3d(0, 0, 0) !important;
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease, visibility 0s linear 0s !important;
}
#${DRAWER_ID},
#${DRAWER_ID} * {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}
#${DRAWER_ID}::-webkit-scrollbar,
#${DRAWER_ID} *::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
#${DRAWER_ID} *,
#${DRAWER_ID} *::before,
#${DRAWER_ID} *::after {
  box-sizing: border-box !important;
}

#${DRAWER_ID} .dlb-tabbar {
  background: var(--dlb-topbar) !important;
  padding: calc(7px + env(safe-area-inset-top, 0px)) 7px 0 9px !important;
  display: flex !important;
  align-items: flex-end !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
  user-select: none !important;
}
#${DRAWER_ID} .dlb-win-dots {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 3.5px !important;
  height: 24px !important;
  margin-bottom: 2px !important;
  padding: 0 5px !important;
  border: 1px solid transparent !important;
  border-radius: 6px !important;
  background: transparent !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: background-color 0.15s ease, border-color 0.15s ease !important;
}
#${DRAWER_ID} .dlb-win-dots:hover {
  background: rgba(255, 255, 255, 0.28) !important;
}
#${DRAWER_ID} .dlb-win-dots.is-open {
  background: var(--dlb-card) !important;
  border-color: var(--dlb-border) !important;
}
#${DRAWER_ID} .dlb-tabs-menu {
  position: absolute !important;
  top: calc(36px + env(safe-area-inset-top, 0px)) !important;
  left: 8px !important;
  z-index: 35 !important;
  width: 244px !important;
  max-width: calc(100vw - 24px) !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 11px !important;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.16) !important;
  padding: 8px !important;
  display: none !important;
  flex-direction: column !important;
  gap: 4px !important;
}
#${DRAWER_ID} .dlb-tabs-menu.is-open {
  display: flex !important;
}
#${DRAWER_ID} .dlb-tabs-menu-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 2px 4px 6px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  margin-bottom: 2px !important;
}
#${DRAWER_ID} .dlb-tabs-menu-title {
  font-size: 11px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-reset {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  padding: 2px 4px !important;
  border-radius: 4px !important;
}
#${DRAWER_ID} .dlb-tabs-menu-reset:hover {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-item {
  width: 100% !important;
  border: none !important;
  background: transparent !important;
  border-radius: 7px !important;
  padding: 6px 7px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  cursor: pointer !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  transition: background-color 0.14s ease !important;
}
#${DRAWER_ID} .dlb-tabs-menu-item:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-label {
  display: flex !important;
  align-items: baseline !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-tabs-menu-en {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-zh {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-toggle {
  width: 28px !important;
  height: 16px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface-hover) !important;
  border: 1px solid var(--dlb-border) !important;
  position: relative !important;
  flex-shrink: 0 !important;
  transition: background-color 0.16s ease, border-color 0.16s ease !important;
}
#${DRAWER_ID} .dlb-tabs-menu-toggle::after {
  content: "" !important;
  position: absolute !important;
  top: 1px !important;
  left: 1px !important;
  width: 12px !important;
  height: 12px !important;
  border-radius: 50% !important;
  background: var(--dlb-card) !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18) !important;
  transition: transform 0.16s ease !important;
}
#${DRAWER_ID} .dlb-tabs-menu-item.is-checked .dlb-tabs-menu-toggle,
#${DRAWER_ID} .dlb-tabs-menu-row.is-on .dlb-tabs-menu-toggle {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-item.is-checked .dlb-tabs-menu-toggle::after,
#${DRAWER_ID} .dlb-tabs-menu-row.is-on .dlb-tabs-menu-toggle::after {
  transform: translateX(12px) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-hdr {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 4px 5px 3px !important;
  margin-top: 4px !important;
  font-size: 10px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-hdr:first-child {
  margin-top: 0 !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-hdr.is-off {
  margin-top: 8px !important;
  padding-top: 7px !important;
  border-top: 1px dashed var(--dlb-divider) !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-left {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-dot {
  width: 6px !important;
  height: 6px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-hdr.is-off .dlb-tabs-menu-sec-dot {
  background: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-sec-hint {
  font-size: 9.5px !important;
  font-weight: 500 !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row {
  width: 100% !important;
  border-radius: 8px !important;
  padding: 4px 6px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 4px !important;
  margin-bottom: 2px !important;
  transition: background-color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row.is-on {
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row.is-off {
  background: transparent !important;
  border: 1px solid transparent !important;
  opacity: 0.72 !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row.is-off:hover {
  opacity: 1 !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row-main {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  border: none !important;
  background: transparent !important;
  padding: 2px 2px !important;
  display: flex !important;
  align-items: baseline !important;
  gap: 5px !important;
  cursor: pointer !important;
  text-align: left !important;
  font-family: var(--dlb-sans) !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row-main .dlb-tabs-menu-en {
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row-main .dlb-tabs-menu-zh {
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-tabs-menu-row.is-off .dlb-tabs-menu-en {
  color: var(--dlb-ink-sub) !important;
  font-weight: 500 !important;
}
#${DRAWER_ID} .dlb-tabs-menu-acts {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-tabs-menu-move {
  width: 21px !important;
  height: 21px !important;
  border-radius: 5px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  line-height: 1 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  cursor: pointer !important;
  transition: background-color 0.12s ease, color 0.12s ease, opacity 0.12s ease !important;
}
#${DRAWER_ID} .dlb-tabs-menu-move:hover:not(:disabled) {
  background: var(--dlb-accent-soft) !important;
  color: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-tabs-menu-move:disabled {
  opacity: 0.28 !important;
  cursor: default !important;
}
#${DRAWER_ID} .dlb-tabs-menu-swbtn {
  border: none !important;
  background: transparent !important;
  padding: 2px 0 2px 2px !important;
  margin: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-dot {
  width: 6px !important;
  height: 6px !important;
  border-radius: 50% !important;
  display: inline-block !important;
}
#${DRAWER_ID} .dlb-dot.d1 { background: var(--dlb-dot-1) !important; }
#${DRAWER_ID} .dlb-dot.d2 { background: var(--dlb-dot-2) !important; }
#${DRAWER_ID} .dlb-dot.d3 { background: var(--dlb-dot-3) !important; }

#${DRAWER_ID} .dlb-tabs {
  display: flex !important;
  align-items: flex-end !important;
  gap: 2px !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 29px !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  scrollbar-width: none !important;
}
#${DRAWER_ID} .dlb-tabs::-webkit-scrollbar {
  display: none !important;
}
#${DRAWER_ID} .dlb-tab {
  position: relative !important;
  flex: 0 0 auto !important;
  height: 28px !important;
  border: 1px solid transparent !important;
  border-bottom: none !important;
  border-radius: 7px 7px 0 0 !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  letter-spacing: 0.01em !important;
  padding: 0 9px !important;
  touch-action: manipulation !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: background-color 0.16s ease, color 0.16s ease !important;
}
#${DRAWER_ID} .dlb-tab:hover:not(.is-active) {
  background: rgba(255, 255, 255, 0.22) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tab.is-active {
  height: 28px !important;
  background: var(--dlb-toolbar) !important;
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border) !important;
  z-index: 2 !important;
}
#${DRAWER_ID} .dlb-tab.is-hidden {
  display: none !important;
}
#${DRAWER_ID} .dlb-win-close {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  width: 22px !important;
  height: 26px !important;
  margin-bottom: 1px !important;
  border-radius: 6px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-win-close:hover {
  background: rgba(128, 128, 128, 0.14) !important;
  color: var(--dlb-ink) !important;
}

#${DRAWER_ID} .dlb-toolbar {
  background: var(--dlb-toolbar) !important;
  border-bottom: 1px solid var(--dlb-border) !important;
  padding: 6px 9px !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-tool-btn {
  border: 1px solid transparent !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  width: 25px !important;
  height: 25px !important;
  border-radius: 6px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  position: relative !important;
}
#${DRAWER_ID} .dlb-tool-btn:hover {
  background: var(--dlb-surface-hover) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tool-btn.is-dirty {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .dlb-dirty-dot {
  position: absolute !important;
  top: 4px !important;
  right: 4px !important;
  width: 5px !important;
  height: 5px !important;
  border-radius: 50% !important;
  background: #C45B47 !important;
  display: none !important;
}
#${DRAWER_ID} .dlb-dirty-dot.is-on {
  display: block !important;
}
#${DRAWER_ID} .dlb-url-bar {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 25px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 999px !important;
  padding: 0 9px !important;
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  color: var(--dlb-ink-muted) !important;
  font-size: 10px !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .dlb-url-text {
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  color: var(--dlb-ink-muted) !important;
}

#${DRAWER_ID} .dlb-viewport {
  position: relative !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
  overflow: hidden !important;
  display: flex !important;
  flex-direction: column !important;
}
#${DRAWER_ID} .dlb-pane {
  display: none !important;
  flex-direction: column !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
  padding: 10px 11px calc(14px + env(safe-area-inset-bottom, 0px)) 11px !important;
  gap: 9px !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  -webkit-overflow-scrolling: touch !important;
}
#${DRAWER_ID} .dlb-pane.is-active {
  display: flex !important;
}
#${DRAWER_ID} .dlb-pane::-webkit-scrollbar {
  width: 3px !important;
}
#${DRAWER_ID} .dlb-pane::-webkit-scrollbar-thumb {
  background: var(--dlb-border-strong) !important;
  border-radius: 99px !important;
}

#${DRAWER_ID} .dlb-card {
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
  padding: 10px 11px !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-btn {
  height: 28px !important;
  padding: 0 9px !important;
  border-radius: 7px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.12s ease !important;
}
#${DRAWER_ID} .dlb-btn:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-btn:active {
  transform: scale(0.96) !important;
}
#${DRAWER_ID} .dlb-btn.is-primary {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-btn.is-danger {
  color: #B24332 !important;
  border-color: rgba(178, 67, 50, 0.35) !important;
  background: transparent !important;
}
#${DRAWER_ID} .dlb-btn.is-sm {
  height: 24px !important;
  padding: 0 7px !important;
  font-size: 10.5px !important;
}
#${DRAWER_ID} .dlb-btn:disabled {
  opacity: 0.42 !important;
  cursor: not-allowed !important;
}
#${DRAWER_ID} .dlb-input {
  width: 100% !important;
  height: 31px !important;
  padding: 0 10px !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  outline: none !important;
}
#${DRAWER_ID} .dlb-input:focus {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-input:disabled,
#${DRAWER_ID} input.dlb-input:disabled,
#${DRAWER_ID} select.dlb-input:disabled {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-muted) !important;
  border-color: var(--dlb-border) !important;
  -webkit-text-fill-color: var(--dlb-ink-muted) !important;
  opacity: 0.72 !important;
  cursor: not-allowed !important;
}
#${DRAWER_ID} .usb-arch-opt-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 5px !important;
  margin: 8px 0 4px 0 !important;
}
#${DRAWER_ID} .usb-arch-opt-item {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 5px 8px !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  font-size: 11px !important;
  cursor: pointer !important;
  user-select: none !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-arch-opt-item input[type="checkbox"] {
  accent-color: var(--dlb-accent) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-arch-opt-label {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-empty {
  background: var(--dlb-card) !important;
  border: 1px dashed var(--dlb-border-strong) !important;
  border-radius: 10px !important;
  padding: 24px 12px !important;
  text-align: center !important;
  font-size: 11px !important;
  color: var(--dlb-ink-muted) !important;
  line-height: 1.65 !important;
  white-space: pre-line !important;
}

#${DRAWER_ID} .dlb-friends-top {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-friends-top .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-layout-btn {
  width: 32px !important;
  height: 32px !important;
  flex-shrink: 0 !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} .dlb-layout-btn:hover {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .dlb-tag-strip {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  padding-bottom: 2px !important;
  flex-shrink: 0 !important;
  scrollbar-width: none !important;
}
#${DRAWER_ID} .dlb-tag-strip::-webkit-scrollbar {
  display: none !important;
}
#${DRAWER_ID} .dlb-tag-chip {
  flex: 0 0 auto !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  padding: 4px 9px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: all 0.14s ease !important;
}
#${DRAWER_ID} .dlb-tag-chip:hover {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tag-chip.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-friend-list {
  list-style: none !important;
  margin: 0 !important;
  padding: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 8px !important;
  align-content: start !important;
}
#${DRAWER_ID} .dlb-friend-list .dlb-empty {
  grid-column: 1 / -1 !important;
}
#${DRAWER_ID} .dlb-friend-item {
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
  cursor: pointer !important;
  min-width: 0 !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .dlb-friend-item:hover {
  background: var(--dlb-surface) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .dlb-friend-item.is-current {
  border-color: var(--dlb-accent) !important;
}

#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-item {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  gap: 10px !important;
  padding: 7px 10px !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-av {
  position: relative !important;
  width: 36px !important;
  height: 36px !important;
  padding: 0 !important;
  border: none !important;
  background: transparent !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-av img {
  width: 36px !important;
  height: 36px !important;
  border-radius: 8px !important;
  object-fit: cover !important;
  object-position: center 22% !important;
  display: block !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-info {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-name {
  font-family: var(--dlb-serif) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-cur-dot {
  display: none !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-go {
  color: var(--dlb-ink-muted) !important;
  display: inline-flex !important;
  align-items: center !important;
  flex-shrink: 0 !important;
}

#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-item {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 8px 6px 7px !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-av {
  position: relative !important;
  width: 58px !important;
  height: 58px !important;
  padding: 0 !important;
  border: none !important;
  background: transparent !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-av img {
  width: 58px !important;
  height: 58px !important;
  border-radius: 9px !important;
  object-fit: cover !important;
  object-position: center 22% !important;
  display: block !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-info {
  width: 100% !important;
  min-width: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-name {
  width: 100% !important;
  text-align: center !important;
  font-family: var(--dlb-serif) !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  line-height: 1.25 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-pill-cur,
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-go {
  display: none !important;
}
#${DRAWER_ID} .dlb-friend-fav-mark {
  position: absolute !important;
  top: -4px !important;
  right: -4px !important;
  width: 15px !important;
  height: 15px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border: 1.5px solid var(--dlb-card) !important;
}
#${DRAWER_ID} .dlb-friend-fav-mark svg {
  width: 8px !important;
  height: 8px !important;
}
#${DRAWER_ID} .dlb-friend-cur-dot {
  position: absolute !important;
  left: 3px !important;
  bottom: 3px !important;
  font-size: 8.5px !important;
  font-weight: 700 !important;
  line-height: 1 !important;
  padding: 2px 4px !important;
  border-radius: 999px !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border: 1px solid var(--dlb-card) !important;
}

#${DRAWER_ID} .dlb-char-head {
  display: flex !important;
  align-items: center !important;
  gap: 9px !important;
}
#${DRAWER_ID} .dlb-char-avatar {
  width: 42px !important;
  height: 42px !important;
  border-radius: 8px !important;
  padding: 2px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  overflow: hidden !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-char-avatar img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  object-position: center 22% !important;
  border-radius: 5px !important;
  display: block !important;
}
#${DRAWER_ID} .dlb-char-meta {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-char-name {
  font-family: var(--dlb-serif) !important;
  font-size: 14.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-char-sub {
  font-size: 10.5px !important;
  color: var(--dlb-ink-muted) !important;
  margin-top: 1px !important;
}
#${DRAWER_ID} .dlb-chat-list {
  list-style: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-chat-item {
  position: relative !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
  padding: 9px 10px !important;
  cursor: pointer !important;
  transition: border-color 0.15s ease, background-color 0.15s ease !important;
}
#${DRAWER_ID} .dlb-chat-item:hover {
  background: var(--dlb-surface) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .dlb-chat-item.is-active {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-chat-item.is-pinned {
  padding-left: 14px !important;
}
#${DRAWER_ID} .dlb-chat-item.is-pinned::before {
  content: "" !important;
  position: absolute !important;
  left: 5px !important;
  top: 10px !important;
  bottom: 10px !important;
  width: 3px !important;
  border-radius: 99px !important;
  background: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-chat-row-top {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-chat-title-wrap {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-chat-title {
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-pill {
  font-size: 9.5px !important;
  font-weight: 600 !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-pill.is-dark {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-chat-more {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-muted) !important;
  width: 24px !important;
  height: 22px !important;
  border-radius: 5px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-chat-more:hover {
  background: var(--dlb-surface-hover) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-chat-meta {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  margin-top: 5px !important;
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-chat-actions {
  display: none !important;
  align-items: center !important;
  gap: 6px !important;
  margin-top: 8px !important;
  padding-top: 8px !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .dlb-chat-item.is-actions-open .dlb-chat-actions {
  display: flex !important;
}
#${DRAWER_ID} .dlb-chat-actions .dlb-btn {
  flex: 1 1 0 !important;
}
#${DRAWER_ID} .dlb-foot-link {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-muted) !important;
  font-size: 10.5px !important;
  padding: 6px 0 2px 0 !important;
  cursor: pointer !important;
  align-self: center !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-foot-link:hover {
  color: var(--dlb-ink) !important;
  text-decoration: underline !important;
}

#${DRAWER_ID} .dlb-btn-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .dlb-btn-row > .dlb-btn {
  flex: 1 1 0 !important;
}
#${DRAWER_ID} .dlb-switch-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 10px !important;
  margin-top: 8px !important;
  padding-top: 8px !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .dlb-switch-title {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-switch-desc {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  margin-top: 1px !important;
}
#${DRAWER_ID} .dlb-switch {
  width: 34px !important;
  height: 19px !important;
  appearance: none !important;
  -webkit-appearance: none !important;
  background: var(--dlb-border-strong) !important;
  border-radius: 999px !important;
  position: relative !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  border: none !important;
  transition: background-color 0.16s ease !important;
}
#${DRAWER_ID} .dlb-switch::before,
#${DRAWER_ID} .dlb-switch:checked::before {
  content: none !important;
  display: none !important;
  background: none !important;
  border: none !important;
}
#${DRAWER_ID} .dlb-switch::after {
  content: "" !important;
  position: absolute !important;
  top: 2px !important;
  left: 2px !important;
  width: 15px !important;
  height: 15px !important;
  border-radius: 50% !important;
  background: var(--dlb-card) !important;
  transition: transform 0.16s ease !important;
}
#${DRAWER_ID} .dlb-switch:checked {
  background: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-switch:checked::after {
  transform: translateX(15px) !important;
}
#${DRAWER_ID} .dlb-img-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .dlb-img-card.is-replaced {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-img-preview {
  position: relative !important;
  width: 100% !important;
  height: 88px !important;
  border-radius: 7px !important;
  overflow: hidden !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-img-preview img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  display: block !important;
}
#${DRAWER_ID} .dlb-img-badge {
  position: absolute !important;
  top: 6px !important;
  left: 6px !important;
  font-size: 9.5px !important;
  font-weight: 600 !important;
  padding: 2px 7px !important;
  border-radius: 999px !important;
  background: rgba(34, 32, 28, 0.82) !important;
  color: #FFFFFF !important;
}
#${DRAWER_ID} .dlb-img-preview-rst {
  position: absolute !important;
  top: 6px !important;
  right: 6px !important;
  height: 22px !important;
  padding: 0 8px !important;
  border: 1px solid rgba(255, 255, 255, 0.28) !important;
  border-radius: 999px !important;
  background: rgba(34, 32, 28, 0.78) !important;
  backdrop-filter: blur(6px) !important;
  -webkit-backdrop-filter: blur(6px) !important;
  color: #FFFFFF !important;
  font-family: var(--dlb-sans) !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  cursor: pointer !important;
  z-index: 2 !important;
  transition: background-color 0.14s ease, transform 0.12s ease !important;
}
#${DRAWER_ID} .dlb-img-preview-rst:hover {
  background: rgba(178, 67, 50, 0.92) !important;
}
#${DRAWER_ID} .dlb-img-preview-rst:active {
  transform: scale(0.94) !important;
}
#${DRAWER_ID} .dlb-img-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-img-title {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-ck-label {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 5px !important;
  padding: 2px 6px !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  user-select: none !important;
}
#${DRAWER_ID} .dlb-ck-label input {
  width: 12px !important;
  height: 12px !important;
  margin: 0 !important;
  accent-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-img-sub {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

#${DRAWER_ID} .dlb-hsl-widget {
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
}
#${DRAWER_ID} .dlb-hsl-banner {
  width: 100% !important;
  height: 40px !important;
  border-radius: 10px !important;
  border: 1px solid var(--dlb-border) !important;
  padding: 0 12px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em !important;
  user-select: all !important;
}
#${DRAWER_ID} .dlb-hsl-slider-block {
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
}
#${DRAWER_ID} .dlb-hsl-slider-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-hsl-val {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-hsl-range {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: 100% !important;
  height: 9px !important;
  border-radius: 999px !important;
  outline: none !important;
  cursor: pointer !important;
  margin: 2px 0 !important;
  border: 1px solid rgba(128, 128, 128, 0.18) !important;
}
#${DRAWER_ID} .dlb-hsl-range::-webkit-slider-thumb {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  border: 2.5px solid #FFFFFF !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-hsl-range::-moz-range-thumb {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  border: 2.5px solid #FFFFFF !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-hsl-range.is-hue {
  background: linear-gradient(to right, #FF4D4D 0%, #FFB84D 17%, #4DFF88 33%, #4DD2FF 50%, #4D79FF 67%, #D24DFF 83%, #FF4D4D 100%) !important;
}
#${DRAWER_ID} .dlb-hsl-field-row {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}
#${DRAWER_ID} .dlb-hsl-field-lbl {
  width: 34px !important;
  flex-shrink: 0 !important;
  font-size: 10.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-hsl-field-row .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 30px !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 11.5px !important;
  padding: 0 8px !important;
}
#${DRAWER_ID} .dlb-hsl-rgb-wrap {
  flex: 1 1 auto !important;
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 5px !important;
}
#${DRAWER_ID} .dlb-hsl-rgb-wrap .dlb-input {
  text-align: center !important;
  padding: 0 4px !important;
}
#${DRAWER_ID} .dlb-pal-mode-bar {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 4px !important;
  padding: 3px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  margin-bottom: 9px !important;
}
#${DRAWER_ID} .dlb-pal-mode-btn {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  height: 25px !important;
  border-radius: 6px !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-pal-mode-btn.is-active {
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08) !important;
}
#${DRAWER_ID} .dlb-slider-group {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  margin-bottom: 9px !important;
}
#${DRAWER_ID} .dlb-slider-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-hue-range,
#${DRAWER_ID} .dlb-sat-range {
  width: 100% !important;
  height: 10px !important;
  border-radius: 999px !important;
  appearance: none !important;
  -webkit-appearance: none !important;
  outline: none !important;
  cursor: pointer !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .dlb-hue-range {
  background: linear-gradient(to right, #E06666, #E0B266, #8AE066, #66E0C2, #6694E0, #A866E0, #E066A8, #E06666) !important;
}
#${DRAWER_ID} .dlb-hue-range::-webkit-slider-thumb,
#${DRAWER_ID} .dlb-sat-range::-webkit-slider-thumb {
  appearance: none !important;
  -webkit-appearance: none !important;
  width: 16px !important;
  height: 16px !important;
  border-radius: 50% !important;
  background: #FFFFFF !important;
  border: 2px solid #22211E !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
}
#${DRAWER_ID} .dlb-preset-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-preset-item {
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  border-radius: 8px !important;
  padding: 6px 8px !important;
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  cursor: pointer !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .dlb-preset-item:hover {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-preset-swatch {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  border: 1px solid rgba(0, 0, 0, 0.14) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-color-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 6px 0 !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-color-row:last-child {
  border-bottom: none !important;
  padding-bottom: 0 !important;
}
#${DRAWER_ID} .dlb-color-info {
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-color-name {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-color-var {
  font-size: 9.5px !important;
  color: var(--dlb-ink-muted) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
}
#${DRAWER_ID} .dlb-color-ctrl {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-hex-code {
  font-size: 10px !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-swatch-btn {
  width: 24px !important;
  height: 24px !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  padding: 0 !important;
  cursor: pointer !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25) !important;
}

#${DRAWER_ID} .dlb-cp-sv {
  position: relative !important;
  width: 100% !important;
  height: 132px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  overflow: hidden !important;
  cursor: crosshair !important;
  touch-action: none !important;
  user-select: none !important;
}
#${DRAWER_ID} .dlb-cp-sv-white {
  position: absolute !important;
  inset: 0 !important;
  background: linear-gradient(to right, #FFFFFF, rgba(255, 255, 255, 0)) !important;
}
#${DRAWER_ID} .dlb-cp-sv-black {
  position: absolute !important;
  inset: 0 !important;
  background: linear-gradient(to top, #000000, rgba(0, 0, 0, 0)) !important;
}
#${DRAWER_ID} .dlb-cp-cursor {
  position: absolute !important;
  width: 14px !important;
  height: 14px !important;
  border-radius: 50% !important;
  border: 2px solid #FFFFFF !important;
  box-shadow: 0 0 0 1.5px rgba(28, 25, 20, 0.65), 0 2px 6px rgba(0, 0, 0, 0.3) !important;
  transform: translate(-50%, -50%) !important;
  pointer-events: none !important;
}
#${DRAWER_ID} .dlb-cp-preview-row {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}
#${DRAWER_ID} .dlb-cp-swatch-big {
  width: 34px !important;
  height: 31px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-cp-rgb-grid {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-cp-rgb-box {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 7px !important;
  padding: 0 6px !important;
  height: 28px !important;
}
#${DRAWER_ID} .dlb-cp-rgb-box span {
  font-size: 10px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-cp-rgb-box input {
  width: 100% !important;
  min-width: 0 !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  outline: none !important;
  text-align: center !important;
  padding: 0 !important;
}
#${DRAWER_ID} .dlb-cp-swatches {
  display: grid !important;
  grid-template-columns: repeat(6, 1fr) !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-cp-mini {
  height: 22px !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  cursor: pointer !important;
  padding: 0 !important;
}

#${DRAWER_ID} .dlb-lore-book-wrap {
  position: relative !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-lore-dropdown {
  position: absolute !important;
  top: calc(100% + 4px) !important;
  left: 0 !important;
  right: 0 !important;
  max-height: 200px !important;
  overflow-y: auto !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 9px !important;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.16) !important;
  padding: 4px !important;
  z-index: 28 !important;
  display: none !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID} .dlb-lore-dropdown.is-open {
  display: flex !important;
}
#${DRAWER_ID} .dlb-lore-dd-item {
  width: 100% !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  padding: 6px 8px !important;
  border-radius: 6px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  cursor: pointer !important;
  text-align: left !important;
}
#${DRAWER_ID} .dlb-lore-dd-item:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-lore-dd-item.is-selected {
  background: var(--dlb-surface-hover) !important;
  font-weight: 700 !important;
}
#${DRAWER_ID} .dlb-lore-dd-name {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-lore-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-lore-replace-bar {
  display: none !important;
  flex-direction: column !important;
  gap: 6px !important;
  margin-top: 6px !important;
  padding-top: 6px !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .dlb-lore-replace-bar.is-open {
  display: flex !important;
}
#${DRAWER_ID} .dlb-lore-matchbar {
  display: none !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  margin-top: 6px !important;
  padding: 5px 8px !important;
  border-radius: 7px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-lore-matchbar.is-open {
  display: flex !important;
}
#${DRAWER_ID} .dlb-lore-snip {
  font-size: 11px !important;
  line-height: 1.45 !important;
  padding: 6px 8px !important;
  border-radius: 7px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  color: var(--dlb-ink-sub) !important;
  cursor: pointer !important;
  word-break: break-all !important;
}
#${DRAWER_ID} .dlb-lore-snip.is-active {
  border-color: var(--dlb-accent) !important;
  box-shadow: inset 0 0 0 1px var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-lore-snip mark {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-radius: 3px !important;
  padding: 0 3px !important;
}
#${DRAWER_ID} .dlb-pane.is-lore-pane {
  overflow: hidden !important;
}
#${DRAWER_ID} .dlb-lore-list {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding-bottom: 12px !important;
}
#${DRAWER_ID} .dlb-lore-list > * {
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-lore-card {
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
  overflow: hidden !important;
  flex-shrink: 0 !important;
  transition: border-color 0.14s ease, opacity 0.14s ease !important;
}
#${DRAWER_ID} .dlb-lore-card.is-disabled {
  background: var(--dlb-surface) !important;
  opacity: 0.68 !important;
}
#${DRAWER_ID} .dlb-lore-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 8px 9px !important;
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .dlb-lore-head-l {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-lore-uid {
  font-size: 10px !important;
  font-weight: 700 !important;
  padding: 1px 5px !important;
  border-radius: 5px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-lore-title {
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-lore-acts {
  display: inline-flex !important;
  align-items: center !important;
  gap: 2px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-lore-act-btn {
  width: 22px !important;
  height: 22px !important;
  border: none !important;
  border-radius: 5px !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  padding: 0 !important;
}
#${DRAWER_ID} .dlb-lore-act-btn:hover:not(:disabled) {
  background: var(--dlb-surface-hover) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-lore-act-btn:disabled {
  opacity: 0.32 !important;
  cursor: not-allowed !important;
}
#${DRAWER_ID} .dlb-lore-body {
  display: none !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding: 8px 9px 10px !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .dlb-lore-card.is-expanded .dlb-lore-body {
  display: flex !important;
}
#${DRAWER_ID} .dlb-lore-grid-2 {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-lore-field {
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
}
#${DRAWER_ID} .dlb-lore-lbl {
  font-size: 10px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-muted) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}
#${DRAWER_ID} .dlb-select {
  width: 100% !important;
  height: 30px !important;
  border-radius: 7px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 11px !important;
  padding: 0 7px !important;
  outline: none !important;
}
#${DRAWER_ID} .dlb-textarea {
  width: 100% !important;
  min-height: 84px !important;
  border-radius: 7px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  line-height: 1.5 !important;
  padding: 7px 8px !important;
  resize: vertical !important;
  outline: none !important;
}
#${DRAWER_ID} .dlb-textarea:focus {
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .dlb-lore-savebar {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 8px 10px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-lore-status {
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-lore-status.is-dirty {
  color: #C05656 !important;
  font-weight: 600 !important;
}
#usb-lore-fs {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  z-index: 10050 !important;
  background: var(--theme-bg, #F5F4F0) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-family: var(--uiFont, var(--mainFontFamily, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif)) !important;
  display: flex !important;
  flex-direction: column !important;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
  gap: 10px !important;
  box-sizing: border-box !important;
}
#usb-lore-fs * {
  box-sizing: border-box !important;
}
#usb-lore-fs .dlb-fs-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#usb-lore-fs .dlb-fs-title {
  font-family: var(--serifFont, Georgia, serif) !important;
  font-size: 15px !important;
  font-weight: 700 !important;
  color: var(--theme-text-main, #22211E) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  min-width: 0 !important;
}
#usb-lore-fs .dlb-fs-tok {
  font-size: 11px !important;
  font-weight: 600 !important;
  padding: 3px 8px !important;
  border-radius: 999px !important;
  background: var(--theme-surface, rgba(128, 128, 128, 0.1)) !important;
  border: 1px solid var(--theme-border, rgba(128, 128, 128, 0.2)) !important;
  color: var(--theme-text-sub, #54524C) !important;
  flex-shrink: 0 !important;
}
#usb-lore-fs .dlb-fs-ta {
  flex: 1 1 auto !important;
  width: 100% !important;
  min-height: 0 !important;
  height: 100% !important;
  border-radius: 11px !important;
  border: 1px solid var(--theme-border-strong, var(--theme-border, rgba(128, 128, 128, 0.25))) !important;
  background: var(--theme-card-bg, #FFFFFF) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-family: inherit !important;
  font-size: 13.5px !important;
  line-height: 1.68 !important;
  padding: 12px 13px !important;
  resize: none !important;
  outline: none !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important;
}
#usb-lore-fs .dlb-fs-foot {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#usb-lore-fs .dlb-fs-btn {
  height: 36px !important;
  padding: 0 16px !important;
  border-radius: 9px !important;
  border: 1px solid var(--theme-border-strong, rgba(128, 128, 128, 0.28)) !important;
  background: var(--theme-card-bg, #FFFFFF) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
}
#usb-lore-fs .dlb-fs-btn.is-primary {
  background: var(--theme-accent, #2C2A26) !important;
  color: var(--theme-accent-fg, #FFFFFF) !important;
  border-color: var(--theme-accent, #2C2A26) !important;
}

#${DRAWER_ID} .dlb-notice {
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  padding: 8px 10px !important;
  font-size: 10.5px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.5 !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-chips {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-chip {
  font-size: 10.5px !important;
  font-weight: 600 !important;
  padding: 3px 9px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .dlb-chip.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-arch-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
}
#${DRAWER_ID} .dlb-arch-card.is-loaded {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-arch-thumbs {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  overflow-x: auto !important;
}
#${DRAWER_ID} .dlb-arch-thumb {
  width: 44px !important;
  height: 30px !important;
  border-radius: 5px !important;
  object-fit: cover !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-arch-pal-dots {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  padding: 3px 6px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-arch-pal-dot {
  width: 10px !important;
  height: 10px !important;
  border-radius: 50% !important;
  border: 1px solid rgba(0, 0, 0, 0.14) !important;
}

#${DRAWER_ID} .dlb-toast {
  position: absolute !important;
  left: 50% !important;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px)) !important;
  transform: translate(-50%, 8px) !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  padding: 6px 13px !important;
  border-radius: 999px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24) !important;
  white-space: nowrap !important;
  max-width: calc(100% - 22px) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  pointer-events: none !important;
  opacity: 0 !important;
  transition: opacity 0.2s ease, transform 0.2s ease !important;
  z-index: 40 !important;
}
#${DRAWER_ID} .dlb-toast.is-on {
  opacity: 1 !important;
  transform: translate(-50%, 0) !important;
}
#${DRAWER_ID} .dlb-pop-mask {
  position: absolute !important;
  inset: 0 !important;
  z-index: 30 !important;
  background: rgba(0, 0, 0, 0.36) !important;
  opacity: 0 !important;
  pointer-events: none !important;
  transition: opacity 0.18s ease !important;
}
#${DRAWER_ID} .dlb-pop-mask.is-open {
  opacity: 1 !important;
  pointer-events: auto !important;
}
#${DRAWER_ID} .dlb-pop-card {
  position: absolute !important;
  left: 50% !important;
  top: 50% !important;
  z-index: 31 !important;
  width: calc(100% - 22px) !important;
  max-width: 288px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 12px !important;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.22) !important;
  padding: 13px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
  transform: translate(-50%, -50%) scale(0.95) !important;
  opacity: 0 !important;
  pointer-events: none !important;
  transition: opacity 0.18s ease, transform 0.18s ease !important;
}
#${DRAWER_ID} .dlb-pop-card.is-open {
  opacity: 1 !important;
  pointer-events: auto !important;
  transform: translate(-50%, -50%) scale(1) !important;
}
#${DRAWER_ID} .dlb-pop-title {
  font-family: var(--dlb-serif) !important;
  font-size: 14.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-pop-desc {
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.5 !important;
}
#${DRAWER_ID} .dlb-pop-btns {
  display: flex !important;
  justify-content: flex-end !important;
  gap: 7px !important;
  margin-top: 2px !important;
}
#${DRAWER_ID} .dlb-url-row {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  margin-bottom: 6px !important;
}
#${DRAWER_ID} .dlb-url-row .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 30px !important;
  font-size: 11px !important;
  padding: 0 8px !important;
}
#${DRAWER_ID} .dlb-url-row .dlb-btn {
  flex-shrink: 0 !important;
  height: 30px !important;
  padding: 0 9px !important;
}
#${DRAWER_ID} .dlb-text-group-title {
  font-size: 10.5px !important;
  font-weight: 700 !important;
  letter-spacing: 0.04em !important;
  color: var(--dlb-ink-muted) !important;
  margin: 0 0 8px !important;
}
#${DRAWER_ID} .dlb-text-field {
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
  margin-bottom: 9px !important;
}
#${DRAWER_ID} .dlb-text-field:last-child {
  margin-bottom: 0 !important;
}
#${DRAWER_ID} .dlb-text-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-text-label {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-text-rst {
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-muted) !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  padding: 1px 4px !important;
  border-radius: 4px !important;
}
#${DRAWER_ID} .dlb-text-rst:hover {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
}

#${DRAWER_ID} {
  --dlb-bg: var(--usb-bg, #F6F5F1);
  --dlb-card: var(--usb-card, #FFFFFF);
  --dlb-topbar: var(--usb-topbar, #EAE8E2);
  --dlb-toolbar: var(--usb-toolbar, #F8F7F4);
  --dlb-surface: var(--usb-surface, #F1EFEA);
  --dlb-surface-hover: var(--usb-surface-hover, #E8E5DE);
  --dlb-border: var(--usb-border, #E5E2D9);
  --dlb-border-strong: var(--usb-border-strong, #D4D0C5);
  --dlb-divider: var(--usb-divider, #ECE9E2);
  --dlb-ink: var(--usb-ink, #22211E);
  --dlb-ink-sub: var(--usb-ink-sub, #54524C);
  --dlb-ink-muted: var(--usb-ink-muted, #8C8981);
  --dlb-accent: var(--usb-accent, #2C2A26);
  --dlb-accent-fg: var(--usb-accent-fg, #FFFFFF);

  border-radius: 0 18px 18px 0 !important;
  border-right: 1px solid var(--dlb-border-strong) !important;
  background: var(--dlb-bg) !important;
}
#${DRAWER_ID}.is-open {
  box-shadow: 12px 0 36px rgba(0, 0, 0, 0.13) !important;
}

#${DRAWER_ID} .usb-header {
  background: var(--dlb-card) !important;
  padding: calc(11px + env(safe-area-inset-top, 0px)) 11px 9px 14px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  flex-shrink: 0 !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-title-box {
  display: flex !important;
  flex-direction: column !important;
  gap: 1px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-title-main {
  font-family: var(--dlb-serif) !important;
  font-size: 16px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em !important;
  line-height: 1.15 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-title-sub {
  font-size: 10px !important;
  font-weight: 500 !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  max-width: 175px !important;
}
#${DRAWER_ID} .usb-head-actions {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-tool-btn {
  width: 28px !important;
  height: 28px !important;
  border-radius: 8px !important;
}
#${DRAWER_ID} .usb-menu-btn.is-open {
  background: var(--dlb-surface-hover) !important;
  color: var(--dlb-ink) !important;
}

#${DRAWER_ID} .dlb-tabbar {
  background: var(--dlb-card) !important;
  border-bottom: 1px solid var(--dlb-border) !important;
  padding: 6px 10px 7px !important;
  display: flex !important;
  align-items: center !important;
}
#${DRAWER_ID} .dlb-tabs {
  height: 28px !important;
  align-items: center !important;
  gap: 4px !important;
}
#${DRAWER_ID} .dlb-tab {
  height: 26px !important;
  border-radius: 999px !important;
  border: 1px solid transparent !important;
  padding: 0 11px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .dlb-tab:hover:not(.is-active) {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-tab.is-active {
  height: 26px !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}

#${DRAWER_ID} .dlb-tabs-menu {
  top: calc(50px + env(safe-area-inset-top, 0px)) !important;
  left: auto !important;
  right: 11px !important;
  width: 222px !important;
  border-radius: 13px !important;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.14) !important;
}

#${DRAWER_ID} .dlb-card {
  border-radius: 12px !important;
  padding: 11px 12px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.025) !important;
}
#${DRAWER_ID} .dlb-input,
#${DRAWER_ID} .dlb-select,
#${DRAWER_ID} .dlb-textarea {
  border-radius: 9px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-btn,
#${DRAWER_ID} .dlb-preset-item {
  border-radius: 8px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  color: var(--dlb-ink) !important;
}

#${DRAWER_ID} .usb-pal-mode-bar {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 4px !important;
  padding: 3px !important;
  margin: 0 0 10px 0 !important;
  border-radius: 10px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-pal-mode-btn {
  height: 26px !important;
  border: none !important;
  border-radius: 7px !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  transition: background-color 0.16s ease, color 0.16s ease !important;
}
#${DRAWER_ID} .usb-pal-mode-btn.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}

#${DRAWER_ID} .usb-pal-sel-tools {
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  margin-bottom: 8px !important;
}
#${DRAWER_ID} .usb-pal-sel-search-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-pal-sel-search-row .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 28px !important;
  font-size: 11px !important;
}
#${DRAWER_ID} .usb-pal-cat-group {
  border: 1px solid var(--dlb-border) !important;
  border-radius: 9px !important;
  background: var(--dlb-surface) !important;
  overflow: hidden !important;
  margin-bottom: 7px !important;
}
#${DRAWER_ID} .usb-pal-cat-group:last-child {
  margin-bottom: 0 !important;
}
#${DRAWER_ID} .usb-pal-cat-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 7px 9px !important;
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-pal-cat-head:hover {
  background: var(--dlb-surface-hover) !important;
}
#${DRAWER_ID} .usb-pal-cat-left {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-pal-cat-title {
  font-size: 11.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-pal-cat-tag {
  font-size: 9px !important;
  font-weight: 600 !important;
  padding: 1px 5px !important;
  border-radius: 999px !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-pal-cat-tag.is-native {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-pal-cat-right {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .usb-pal-cat-body {
  background: var(--dlb-card) !important;
  border-top: 1px solid var(--dlb-divider) !important;
  padding: 2px 9px 6px !important;
  display: flex !important;
  flex-direction: column !important;
}
#${DRAWER_ID} .usb-pal-cat-group.is-collapsed .usb-pal-cat-body {
  display: none !important;
}
#${DRAWER_ID} .usb-pal-sel-var {
  font-size: 9.5px !important;
  color: var(--dlb-ink-muted) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

#${DRAWER_ID} .dlb-font-bar {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  padding: 8px 10px !important;
}
#${DRAWER_ID} .dlb-font-bar-top,
#${DRAWER_ID} .dlb-font-bar-bottom {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-font-bar-name {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .dlb-font-bar-actions {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-font-bar-actions .dlb-btn {
  flex: 0 0 auto !important;
  height: 24px !important;
  padding: 0 8px !important;
  font-size: 11px !important;
}
#${DRAWER_ID} .dlb-font-hint-line {
  font-size: 10.5px !important;
  color: var(--dlb-ink-muted) !important;
  line-height: 1.35 !important;
  text-align: right !important;
}
#${DRAWER_ID} .dlb-seg {
  display: inline-flex !important;
  align-items: center !important;
  padding: 2px !important;
  border-radius: 8px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  gap: 2px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-seg-btn {
  height: 22px !important;
  padding: 0 8px !important;
  border: none !important;
  border-radius: 6px !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: background 0.14s ease, color 0.14s ease !important;
}
#${DRAWER_ID} .dlb-seg-btn.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .dlb-font-add-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding: 8px 10px !important;
}
#${DRAWER_ID} .dlb-font-add-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-font-add-head .dlb-seg {
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-font-add-head .dlb-seg-btn {
  flex: 1 1 0 !important;
  height: 25px !important;
}
#${DRAWER_ID} .dlb-font-add-body {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-font-add-body.is-hidden {
  display: none !important;
}
#${DRAWER_ID} .dlb-font-field-grid {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 5px !important;
}
#${DRAWER_ID} .dlb-font-warn {
  padding: 6px 8px !important;
  border-radius: 8px !important;
  background: rgba(196, 138, 42, 0.10) !important;
  border: 1px solid rgba(196, 138, 42, 0.28) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 10.5px !important;
  line-height: 1.45 !important;
}
#${DRAWER_ID} .dlb-sec-title {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 2px 2px 0 !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .dlb-sec-sub {
  font-size: 11px !important;
  font-weight: 500 !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .dlb-font-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
  padding: 9px 10px !important;
}
#${DRAWER_ID} .dlb-font-card.is-active {
  border-color: var(--dlb-accent) !important;
  box-shadow: 0 0 0 1px var(--dlb-accent) inset !important;
}
#${DRAWER_ID} .dlb-font-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .dlb-font-name {
  font-size: 12.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .dlb-font-badges {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-font-badge {
  font-size: 10px !important;
  padding: 1px 6px !important;
  border-radius: 99px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  color: var(--dlb-ink-sub) !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-font-badge.is-using {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .dlb-font-badge.is-warn {
  background: rgba(196, 138, 42, 0.14) !important;
  border-color: rgba(196, 138, 42, 0.34) !important;
  color: #8f5c00 !important;
}
#${DRAWER_ID} .dlb-font-meta {
  font-size: 10.5px !important;
  color: var(--dlb-ink-muted) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-font-preview {
  padding: 5px 8px !important;
  border-radius: 7px !important;
  background: var(--dlb-surface) !important;
  font-size: 12px !important;
  color: var(--dlb-ink) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-font-actions {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
}

#${DRAWER_ID} .usb-orig-link-row {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  margin: 4px 0 6px 0 !important;
  padding: 4px 6px 4px 8px !important;
  border-radius: 8px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-orig-link-text {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  user-select: all !important;
}
#${DRAWER_ID} .usb-copy-btn {
  flex-shrink: 0 !important;
  height: 22px !important;
  padding: 0 7px !important;
  font-size: 10px !important;
  border-radius: 6px !important;
}
#${DRAWER_ID} .dlb-btn.is-primary {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}

#${DRAWER_ID} input[type="range"].dlb-hsl-range,
#${DRAWER_ID} input[type="range"].dlb-sat-range {
  -webkit-appearance: none !important;
  appearance: none !important;
  height: 11px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  border: 1px solid rgba(128, 128, 128, 0.22) !important;
  box-shadow: none !important;
  overflow: visible !important;
}
#${DRAWER_ID} input[type="range"].dlb-hsl-range::-webkit-slider-runnable-track,
#${DRAWER_ID} input[type="range"].dlb-sat-range::-webkit-slider-runnable-track {
  height: 11px !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border: none !important;
  box-shadow: none !important;
  margin: 0 !important;
  padding: 0 !important;
}
#${DRAWER_ID} input[type="range"].dlb-hsl-range::-moz-range-track,
#${DRAWER_ID} input[type="range"].dlb-sat-range::-moz-range-track {
  height: 11px !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border: none !important;
  box-shadow: none !important;
}
#${DRAWER_ID} input[type="range"].dlb-hsl-range::-webkit-slider-thumb {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: 18px !important;
  height: 18px !important;
  margin-top: -3.5px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  background-color: var(--dlb-accent) !important;
  background-image: none !important;
  border: 2.5px solid #FFFFFF !important;
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.28) !important;
}
#${DRAWER_ID} input[type="range"].dlb-hsl-range::-moz-range-thumb {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  background: var(--dlb-accent) !important;
  background-color: var(--dlb-accent) !important;
  background-image: none !important;
  border: 2.5px solid #FFFFFF !important;
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.28) !important;
}

#${DRAWER_ID} .usb-hscroll-strip {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  gap: 5px !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  padding-bottom: 2px !important;
  scrollbar-width: none !important;
  -webkit-overflow-scrolling: touch !important;
}
#${DRAWER_ID} .usb-hscroll-strip::-webkit-scrollbar {
  display: none !important;
}
#${DRAWER_ID} .usb-hscroll-strip > .dlb-chip {
  flex: 0 0 auto !important;
  white-space: nowrap !important;
}

#${DRAWER_ID} .usb-hscroll-row {
  position: relative !important;
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-hscroll-row > .usb-hscroll-strip {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-hscroll-menu-btn {
  width: 24px !important;
  height: 24px !important;
  border-radius: 6px !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  padding: 0 !important;
  transition: background-color 0.14s ease, color 0.14s ease !important;
}
#${DRAWER_ID} .usb-hscroll-menu-btn:hover,
#${DRAWER_ID} .usb-hscroll-menu-btn.is-open {
  background: var(--dlb-surface-hover) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-hscroll-row > .dlb-tag-strip {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-strip-popover {
  position: absolute !important;
  top: calc(100% + 5px) !important;
  left: 0 !important;
  right: 0 !important;
  z-index: 33 !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 11px !important;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.17) !important;
  padding: 6px !important;
  display: none !important;
  flex-direction: column !important;
  gap: 2px !important;
  max-height: 220px !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important;
}
#${DRAWER_ID} .usb-strip-popover.is-open {
  display: flex !important;
}

#${DRAWER_ID} .dlb-tabs-menu {
  max-height: calc(100dvh - 56px) !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .dlb-tabs-menu-scroll {
  max-height: min(38dvh, 240px) !important;
  overflow-y: auto !important;
  overscroll-behavior: contain !important;
  -webkit-overflow-scrolling: touch !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
  padding-right: 2px !important;
}
#${DRAWER_ID} .usb-width-sec {
  padding: 6px 4px 4px !important;
  margin-top: 4px !important;
  border-top: 1px solid var(--dlb-divider) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-width-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-width-val {
  font-size: 10.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-sub) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
}
#${DRAWER_ID} .usb-width-range {
  width: 100% !important;
  height: 6px !important;
  accent-color: var(--dlb-accent) !important;
  cursor: pointer !important;
  margin: 0 !important;
}
#${DRAWER_ID} .usb-width-presets {
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-width-pill {
  height: 22px !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  padding: 0 2px !important;
}
#${DRAWER_ID} .usb-width-pill.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}

#${DRAWER_ID} .usb-title-box {
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-title-sub {
  max-width: 100% !important;
}
#${DRAWER_ID} .dlb-pop-card {
  max-width: min(380px, calc(100% - 22px)) !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid {
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)) !important;
}
#${DRAWER_ID} .dlb-preset-grid {
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr)) !important;
}

#${DRAWER_ID} .dlb-friend-list.is-list {
  gap: 0 !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-item {
  background: transparent !important;
  border: none !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  border-radius: 0 !important;
  padding: 9px 4px !important;
  gap: 11px !important;
  box-shadow: none !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-item:last-child {
  border-bottom: none !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-item:hover {
  background: var(--dlb-surface) !important;
  border-radius: 10px !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-av {
  width: 44px !important;
  height: 44px !important;
  border-radius: 50% !important;
  padding: 2px !important;
  border: 1.5px solid var(--dlb-border-strong) !important;
  background: var(--dlb-card) !important;
  overflow: visible !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-item.is-current .dlb-friend-av {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-av img {
  width: 100% !important;
  height: 100% !important;
  border-radius: 50% !important;
  object-fit: cover !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-info {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  justify-content: center !important;
  gap: 2px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-name {
  font-size: 13.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.25 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-friend-sub {
  font-size: 11.5px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.3 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .dlb-friend-list.is-grid .dlb-friend-sub,
#${DRAWER_ID} .dlb-friend-list.is-grid .usb-contact-msg-btn {
  display: none !important;
}
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-go,
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-pill-cur,
#${DRAWER_ID} .dlb-friend-list.is-list .dlb-friend-cur-dot {
  display: none !important;
}
#${DRAWER_ID} .usb-contact-msg-btn {
  flex-shrink: 0 !important;
  border: none !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  border-radius: 8px !important;
  padding: 5px 12px !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  line-height: 1.35 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: all 0.14s ease !important;
}
#${DRAWER_ID} .usb-contact-msg-btn:hover {
  background: var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-contact-msg-btn.is-active {
  background: var(--dlb-accent) !important;
  color: #ffffff !important;
}

#${DRAWER_ID} .usb-ps-list {
  display: flex !important;
  flex-direction: column !important;
}
#${DRAWER_ID} .usb-ps-item {
  border-bottom: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-ps-item:last-child {
  border-bottom: none !important;
}
#${DRAWER_ID} .usb-ps-row {
  display: flex !important;
  align-items: center !important;
  gap: 11px !important;
  padding: 9px 4px !important;
  cursor: pointer !important;
  border-radius: 10px !important;
  transition: background 0.14s ease !important;
}
#${DRAWER_ID} .usb-ps-row:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-ps-av {
  position: relative !important;
  width: 44px !important;
  height: 44px !important;
  border-radius: 50% !important;
  padding: 2px !important;
  border: 1.5px solid var(--dlb-border-strong) !important;
  background: var(--dlb-card) !important;
  flex-shrink: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .usb-ps-av-inner {
  position: relative !important;
  width: 100% !important;
  height: 100% !important;
  border-radius: 50% !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .usb-ps-av-placeholder {
  width: 66% !important;
  height: 66% !important;
  opacity: 0.72 !important;
  display: block !important;
}
#${DRAWER_ID} .usb-ps-item.is-current .usb-ps-av {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-ps-av img {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  border-radius: 50% !important;
  object-fit: cover !important;
  object-position: center 22% !important;
  opacity: 0 !important;
  transition: opacity 0.14s ease !important;
}
#${DRAWER_ID} .usb-ps-av img.is-loaded {
  opacity: 1 !important;
}

#${DRAWER_ID} .usb-ps-list.is-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)) !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item {
  border-bottom: none !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item.is-expanded {
  grid-column: 1 / -1 !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-row {
  flex-direction: column !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 8px 6px 7px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  border-radius: 10px !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item.is-current:not(.is-expanded) .usb-ps-row {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-av {
  width: 58px !important;
  height: 58px !important;
  padding: 0 !important;
  border: none !important;
  border-radius: 9px !important;
  background: transparent !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-av-inner,
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-av img {
  border-radius: 9px !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-info {
  width: 100% !important;
  align-items: center !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-name-row {
  justify-content: center !important;
  width: 100% !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-name {
  font-size: 11.5px !important;
  text-align: center !important;
}
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-ps-badge,
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .dlb-friend-sub,
#${DRAWER_ID} .usb-ps-list.is-grid .usb-ps-item:not(.is-expanded) .usb-contact-msg-btn {
  display: none !important;
}
#${DRAWER_ID} .usb-ps-info {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID} .usb-ps-name-row {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-ps-name {
  font-size: 13.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.25 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-ps-badge {
  font-size: 9.5px !important;
  font-weight: 600 !important;
  padding: 1px 5px !important;
  border-radius: 5px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-ps-badge.is-accent {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: #ffffff !important;
}
#${DRAWER_ID} .usb-ps-editor {
  padding: 10px !important;
  margin: 2px 0 10px !important;
  border-radius: 10px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-ps-bind-row {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-ps-bind-chip {
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  border-radius: 8px !important;
  padding: 4px 9px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  transition: all 0.14s ease !important;
}
#${DRAWER_ID} .usb-ps-bind-chip.is-on {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: #ffffff !important;
}

#${DRAWER_ID} .usb-api-cur-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-api-cur-meta {
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.45 !important;
  word-break: break-all !important;
}
#${DRAWER_ID} .usb-api-cur-actions {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .usb-api-card-acts {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-api-use-btn {
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  border-radius: 999px !important;
  padding: 3px 10px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: all 0.14s ease !important;
}
#${DRAWER_ID} .usb-api-use-btn:hover:not(:disabled) {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-accent) !important;
  color: #ffffff !important;
}
#${DRAWER_ID} .usb-api-use-btn.is-active {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: #ffffff !important;
}
#${DRAWER_ID} .usb-api-detail {
  padding: 8px 10px 10px !important;
  border-top: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-surface) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-api-detail-line {
  display: flex !important;
  gap: 6px !important;
  line-height: 1.4 !important;
  word-break: break-all !important;
}
#${DRAWER_ID} .usb-api-detail-k {
  color: var(--dlb-ink-sub) !important;
  flex-shrink: 0 !important;
  min-width: 44px !important;
}
#${DRAWER_ID} .usb-api-detail-v {
  color: var(--dlb-ink) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  font-size: 10.5px !important;
}
#${DRAWER_ID} .usb-api-pop-form {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
  max-height: min(68dvh, 480px) !important;
  overflow-y: auto !important;
  padding-right: 2px !important;
}
#${DRAWER_ID} .usb-api-inline-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-api-inline-row > .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-api-foot-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-top: 6px !important;
}
#${DRAWER_ID} .usb-api-grp-mgr-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  max-height: min(46dvh, 300px) !important;
  overflow-y: auto !important;
  padding-right: 2px !important;
}
#${DRAWER_ID} .usb-api-grp-mgr-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 6px 8px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-api-grp-mgr-name {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-api-grp-mgr-cnt {
  font-size: 10.5px !important;
  color: var(--dlb-ink-sub) !important;
  flex-shrink: 0 !important;
}


#${DRAWER_ID} .usb-title-main {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-wrap: nowrap !important;
}
#${DRAWER_ID} .usb-ver-btn {
  position: relative !important;
  appearance: none !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  padding: 1.5px 7px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 10.5px !important;
  font-weight: 700 !important;
  line-height: 1.35 !important;
  cursor: pointer !important;
  box-shadow: none !important;
  transition: all .15s ease !important;
}
#${DRAWER_ID} .usb-ver-btn:hover {
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-ver-new {
  position: absolute !important;
  top: -6px !important;
  right: -8px !important;
  padding: 0 4px !important;
  border-radius: 999px !important;
  background: #e04f4f !important;
  color: #fff !important;
  font-size: 8.5px !important;
  font-weight: 800 !important;
  line-height: 13px !important;
  letter-spacing: 0.3px !important;
  pointer-events: none !important;
}
#${DRAWER_ID} .usb-ver-list {
  max-height: 250px !important;
  overflow-y: auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  margin-top: 8px !important;
}
#${DRAWER_ID} .usb-ver-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 7px 9px !important;
  border-radius: 9px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
}
#${DRAWER_ID} .usb-ver-row.is-cur {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-ver-meta {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .usb-ver-name {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-help-scroll {
  max-height: 62vh !important;
  overflow-y: auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
  padding-right: 2px !important;
}
#${DRAWER_ID} .usb-help-hero {
  padding: 2px 2px 10px !important;
  border-radius: 0 !important;
  background: transparent !important;
  border: none !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-help-hero-t {
  font-size: 13px !important;
  font-weight: 800 !important;
  color: var(--dlb-ink) !important;
  margin-bottom: 4px !important;
}
#${DRAWER_ID} .usb-help-hero-s {
  font-size: 11.5px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.58 !important;
}
#${DRAWER_ID} .usb-help-privacy {
  padding: 9px 11px !important;
  border-radius: 8px !important;
  border: none !important;
  background: var(--dlb-surface) !important;
  font-size: 11px !important;
  line-height: 1.6 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-help-privacy strong {
  color: var(--dlb-accent) !important;
  font-weight: 700 !important;
}
#${DRAWER_ID} .usb-help-sec {
  padding: 2px 2px 11px !important;
  border-radius: 0 !important;
  border: none !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  background: transparent !important;
}
#${DRAWER_ID} .usb-help-sec:last-child {
  border-bottom: none !important;
  padding-bottom: 2px !important;
}
#${DRAWER_ID} .usb-help-sec-head {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  margin-bottom: 5px !important;
}
#${DRAWER_ID} .usb-help-badge {
  display: inline-block !important;
  padding: 1px 7px !important;
  border-radius: 6px !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg, #fff) !important;
  font-size: 10px !important;
  font-weight: 700 !important;
  white-space: nowrap !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-help-sec-title {
  font-size: 12px !important;
  font-weight: 800 !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-help-ul {
  margin: 0 !important;
  padding-left: 15px !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.62 !important;
}
#${DRAWER_ID} .usb-help-ul li {
  margin-bottom: 3px !important;
}
#${DRAWER_ID} .usb-help-em {
  color: var(--dlb-ink) !important;
  font-weight: 700 !important;
}
#${DRAWER_ID} .usb-help-kbd {
  display: inline-block !important;
  padding: 0 5px !important;
  border-radius: 4px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  color: var(--dlb-ink) !important;
  font-size: 10px !important;
  font-weight: 600 !important;
}

/* ---- Lore 全局世界书挂载条与下拉单条操作按钮 ---- */
#${DRAWER_ID} .usb-lore-global-bar {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-wrap: wrap !important;
  margin-bottom: 6px !important;
}
#${DRAWER_ID} .usb-lore-gchip {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  padding: 2px 7px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-accent) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  cursor: pointer !important;
  max-width: 160px !important;
}
#${DRAWER_ID} .usb-lore-gchip-name {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-lore-gchip-x {
  font-size: 11px !important;
  line-height: 1 !important;
  opacity: 0.72 !important;
}
#${DRAWER_ID} .usb-lore-gchip:hover .usb-lore-gchip-x {
  opacity: 1 !important;
  color: #d64545 !important;
}
#${DRAWER_ID} .usb-dd-act-btn {
  appearance: none !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  border-radius: 5px !important;
  padding: 1px 6px !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  line-height: 1.4 !important;
  box-shadow: none !important;
}
#${DRAWER_ID} .usb-dd-act-btn:hover {
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-dd-act-btn.is-on {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg, #fff) !important;
}
#${DRAWER_ID} .usb-dd-act-btn.is-del:hover {
  border-color: #d64545 !important;
  color: #d64545 !important;
}
#${DRAWER_ID} .usb-multi-del-list {
  max-height: 220px !important;
  overflow-y: auto !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 9px !important;
  padding: 4px !important;
  background: var(--dlb-card) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
  margin-top: 7px !important;
}
#${DRAWER_ID} .usb-multi-del-row {
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  padding: 5px 7px !important;
  border-radius: 6px !important;
  font-size: 12px !important;
  color: var(--dlb-ink) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-multi-del-row:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-multi-del-name {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

#${DRAWER_ID} .usb-rx-scope-bar {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 5px !important;
  margin-bottom: 8px !important;
  padding: 3px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 10px !important;
}
#${DRAWER_ID} .usb-rx-scope-btn {
  appearance: none !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  border-radius: 7px !important;
  padding: 6px 4px !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  line-height: 1.25 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-shadow: none !important;
  transition: background .15s ease, color .15s ease !important;
}
#${DRAWER_ID} .usb-rx-scope-btn:hover {
  color: var(--dlb-ink) !important;
  background: var(--dlb-surface-hover) !important;
}
#${DRAWER_ID} .usb-rx-scope-btn.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg, #fff) !important;
}
#${DRAWER_ID} .usb-rx-subrow {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-bottom: 7px !important;
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-rx-context-badge {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-rx-act-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  margin-top: 8px !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .usb-rx-filter-wrap {
  display: inline-flex !important;
  align-items: center !important;
  gap: 2px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  padding: 2px !important;
}
#${DRAWER_ID} .usb-rx-flt-btn {
  appearance: none !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  padding: 4px 8px !important;
  border-radius: 6px !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  line-height: 1.2 !important;
  box-shadow: none !important;
}
#${DRAWER_ID} .usb-rx-flt-btn.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg, #fff) !important;
}
#${DRAWER_ID} .usb-rx-tool-btns {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  margin-left: auto !important;
}
#${DRAWER_ID} .usb-rx-sw {
  appearance: none !important;
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  width: 34px !important;
  min-width: 34px !important;
  height: 19px !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border-strong) !important;
  background: var(--dlb-surface) !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  box-shadow: none !important;
  transition: background .18s ease, border-color .18s ease !important;
}
#${DRAWER_ID} .usb-rx-sw::after {
  content: '' !important;
  position: absolute !important;
  top: 2px !important;
  left: 2px !important;
  width: 13px !important;
  height: 13px !important;
  border-radius: 50% !important;
  background: var(--dlb-ink-muted) !important;
  transition: transform .18s ease, background .18s ease !important;
}
#${DRAWER_ID} .usb-rx-sw.is-on {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-rx-sw.is-on::after {
  transform: translateX(15px) !important;
  background: var(--dlb-accent-fg, #fff) !important;
}
#${DRAWER_ID} .usb-rx-grp {
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 12px !important;
  margin-bottom: 8px !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .usb-rx-grp-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 8px 10px !important;
  background: var(--dlb-surface) !important;
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-rx-grp-left {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-rx-grp-title {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-rx-grp-cnt {
  font-size: 10.5px !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 999px !important;
  padding: 1px 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-rx-grp-actions {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-rx-mini-btn {
  appearance: none !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  border-radius: 7px !important;
  padding: 3px 7px !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  line-height: 1.3 !important;
  box-shadow: none !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-rx-mini-btn:hover:not(:disabled) {
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-rx-mini-btn:disabled {
  opacity: 0.35 !important;
  cursor: not-allowed !important;
}
#${DRAWER_ID} .usb-rx-mini-btn.is-danger:hover:not(:disabled) {
  color: #d64545 !important;
  border-color: #d64545 !important;
}
#${DRAWER_ID} .usb-rx-grp-body {
  padding: 7px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-rx-grp.is-collapsed .usb-rx-grp-body {
  display: none !important;
}
#${DRAWER_ID} .usb-rx-item {
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 11px !important;
  overflow: hidden !important;
  transition: border-color .15s ease, opacity .15s ease !important;
}
#${DRAWER_ID} .usb-rx-item.is-disabled {
  opacity: 0.7 !important;
}
#${DRAWER_ID} .usb-rx-item.is-expanded {
  border-color: var(--dlb-accent) !important;
  opacity: 1 !important;
}
#${DRAWER_ID} .usb-rx-item-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 9px 10px !important;
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-rx-item-left {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-rx-idx {
  font-size: 10px !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 5px !important;
  padding: 1px 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-rx-name {
  font-size: 12.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-rx-item-right {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-rx-body {
  border-top: 1px dashed var(--dlb-divider) !important;
  padding: 10px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-rx-field {
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-rx-label-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-rx-ta {
  width: 100% !important;
  min-height: 64px !important;
  resize: vertical !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 9px !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  font-size: 11.5px !important;
  line-height: 1.48 !important;
  padding: 7px 9px !important;
  box-sizing: border-box !important;
  outline: none !important;
}
#${DRAWER_ID} .usb-rx-ta:focus {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-rx-chips {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-rx-chip {
  display: inline-flex !important;
  align-items: center !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  padding: 4px 10px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  cursor: pointer !important;
  user-select: none !important;
  line-height: 1.25 !important;
  transition: all .14s ease !important;
}
#${DRAWER_ID} .usb-rx-chip.is-on {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg, #fff) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-rx-grid2 {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-rx-foot-btns {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding-top: 4px !important;
}
#${DRAWER_ID} .usb-rx-pick-list {
  max-height: 180px !important;
  overflow-y: auto !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 8px !important;
  padding: 4px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
  margin-top: 6px !important;
  background: var(--dlb-card) !important;
}
#${DRAWER_ID} .usb-rx-pick-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 4px 6px !important;
  border-radius: 6px !important;
  font-size: 11.5px !important;
  color: var(--dlb-ink) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-rx-pick-row:hover {
  background: var(--dlb-surface) !important;
}

#${DRAWER_ID} .usb-gr-item {
  border-bottom: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-card) !important;
}
#${DRAWER_ID} .usb-gr-item:last-child {
  border-bottom: none !important;
}
#${DRAWER_ID} .usb-gr-item.is-current > .usb-gr-row {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-gr-row {
  display: flex !important;
  align-items: flex-start !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 8px 9px !important;
  cursor: pointer !important;
  transition: background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-gr-row:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-gr-main {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
}
#${DRAWER_ID} .usb-gr-title-line {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-gr-idx {
  font-size: 9.5px !important;
  font-weight: 700 !important;
  padding: 1px 5px !important;
  border-radius: 5px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-gr-idx.is-main {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-gr-title {
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-gr-desc {
  font-size: 10.5px !important;
  color: var(--dlb-ink-muted) !important;
  line-height: 1.45 !important;
  display: -webkit-box !important;
  -webkit-line-clamp: 2 !important;
  -webkit-box-orient: vertical !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  word-break: break-word !important;
}
#${DRAWER_ID} .usb-gr-jump-btn {
  flex-shrink: 0 !important;
  margin-top: 1px !important;
  height: 24px !important;
  padding: 0 8px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: all 0.14s ease !important;
}
#${DRAWER_ID} .usb-gr-jump-btn:hover {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .usb-gr-jump-btn.is-current {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .usb-gr-editor {
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding: 8px 9px 10px !important;
  border-top: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-bg) !important;
}
#${DRAWER_ID} .usb-gr-ta {
  width: 100% !important;
  min-height: 148px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  line-height: 1.58 !important;
  padding: 8px 9px !important;
  resize: vertical !important;
  outline: none !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
}
#${DRAWER_ID} .usb-gr-ta:focus {
  border-color: var(--dlb-accent) !important;
}

#${DRAWER_ID} .usb-pr-role-pill {
  font-size: 9px !important;
  font-weight: 700 !important;
  padding: 1px 5px !important;
  border-radius: 5px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  flex-shrink: 0 !important;
  text-transform: uppercase !important;
}
#${DRAWER_ID} .usb-pr-head-l {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-pr-ta {
  width: 100% !important;
  min-height: 120px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  line-height: 1.55 !important;
  padding: 7px 9px !important;
  resize: vertical !important;
  outline: none !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
  overflow-x: hidden !important;
}
#${DRAWER_ID} .usb-pr-ta:focus {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-pr-head-actions {
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-pr-sort-btn {
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border-radius: 999px !important;
  padding: 2px 9px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  line-height: 1.5 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: all 0.16s ease !important;
}
#${DRAWER_ID} .usb-pr-sort-btn:hover {
  border-color: var(--dlb-accent) !important;
  color: var(--dlb-ink) !important;
}
#${DRAWER_ID} .usb-pr-sort-btn.is-active {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  color: #ffffff !important;
}
#${DRAWER_ID} .usb-pr-sort-hint {
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-surface) !important;
  border: 1px dashed var(--dlb-border) !important;
  border-radius: 9px !important;
  padding: 6px 10px !important;
  margin-bottom: 8px !important;
  line-height: 1.45 !important;
}
#${DRAWER_ID} .usb-pr-drag-handle {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 22px !important;
  height: 26px !important;
  margin-left: -4px !important;
  border-radius: 6px !important;
  color: var(--dlb-ink-sub) !important;
  cursor: grab !important;
  touch-action: none !important;
  user-select: none !important;
  flex-shrink: 0 !important;
  font-size: 14px !important;
  line-height: 1 !important;
}
#${DRAWER_ID} .usb-pr-drag-handle:hover {
  color: var(--dlb-ink) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-pr-drag-handle:active {
  cursor: grabbing !important;
}
#${DRAWER_ID} .usb-pr-move-btns {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-pr-move-btn {
  width: 24px !important;
  height: 24px !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  font-size: 11px !important;
  line-height: 1 !important;
  padding: 0 !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-pr-move-btn:hover:not(:disabled) {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-pr-move-btn:disabled {
  opacity: 0.32 !important;
  cursor: default !important;
}
#${DRAWER_ID} .usb-sc-item.is-pr-dragging {
  opacity: 0.45 !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-sc-item.is-pr-drop-before {
  box-shadow: inset 0 2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-sc-item.is-pr-drop-after {
  box-shadow: inset 0 -2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-lore-card.is-pr-dragging {
  opacity: 0.45 !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .dlb-lore-card.is-pr-drop-before {
  box-shadow: 0 -2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .dlb-lore-card.is-pr-drop-after {
  box-shadow: 0 2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-bind-group-hdr.is-pr-drop-into {
  background: var(--dlb-surface) !important;
  box-shadow: inset 0 0 0 2px var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-bind-group.is-pr-dragging {
  opacity: 0.45 !important;
}
#${DRAWER_ID} .usb-bind-group.is-pr-drop-before {
  box-shadow: 0 -2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-bind-group.is-pr-drop-after {
  box-shadow: 0 2px 0 0 var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-drag-ghost {
  position: fixed !important;
  z-index: 10050 !important;
  pointer-events: none !important;
  max-width: 240px !important;
  padding: 5px 11px !important;
  border-radius: 999px !important;
  background: var(--dlb-accent) !important;
  color: #ffffff !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  line-height: 1.35 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24) !important;
  transform: translate(-50%, -135%) !important;
}

#${DRAWER_ID} .usb-csel-trigger {
  width: 100% !important;
  min-height: 30px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 5px 9px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  line-height: 1.35 !important;
  cursor: pointer !important;
  text-align: left !important;
  transition: border-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-csel-trigger:hover,
#${DRAWER_ID} .usb-csel-trigger.is-open {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-csel-label {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-csel-caret {
  font-size: 10px !important;
  color: var(--dlb-ink-sub) !important;
  flex-shrink: 0 !important;
  transition: transform 0.14s ease !important;
}
#${DRAWER_ID} .usb-csel-trigger.is-open .usb-csel-caret {
  transform: rotate(180deg) !important;
}
#${DRAWER_ID} .usb-csel-portal {
  position: fixed !important;
  z-index: 9999 !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 10px !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18) !important;
  padding: 5px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
  box-sizing: border-box !important;
}
#${DRAWER_ID} .usb-csel-search {
  width: 100% !important;
  padding: 5px 8px !important;
  border-radius: 7px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  outline: none !important;
}
#${DRAWER_ID} .usb-csel-list {
  max-height: 220px !important;
  overflow-y: auto !important;
  overscroll-behavior: contain !important;
  -webkit-overflow-scrolling: touch !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID} .usb-csel-item {
  width: 100% !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  line-height: 1.4 !important;
  text-align: left !important;
  padding: 6px 8px !important;
  border-radius: 7px !important;
  cursor: pointer !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-csel-item:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-csel-item.is-selected {
  background: var(--dlb-surface) !important;
  color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}

#${DRAWER_ID} .usb-bind-top {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  padding: 8px 10px !important;
}
#${DRAWER_ID} .usb-bind-compact-sw {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 4px 0 !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-bind-compact-lbl {
  font-size: 11px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink-sub) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-cur-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-bind-cur-name {
  font-size: 12.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-bind-sel-row {
  position: relative !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-bind-sel-row .dlb-btn {
  flex: 0 0 auto !important;
}
#${DRAWER_ID} .usb-bind-picker-wrap {
  position: relative !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-bind-picker-trigger {
  width: 100% !important;
  height: 31px !important;
  padding: 0 9px !important;
  border-radius: 9px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  cursor: pointer !important;
  text-align: left !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-bind-picker-trigger:hover,
#${DRAWER_ID} .usb-bind-picker-trigger.is-open {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-bind-picker-label {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-picker-caret {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-bind-dropdown {
  position: absolute !important;
  top: calc(100% + 5px) !important;
  left: 0 !important;
  right: 0 !important;
  z-index: 32 !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.18) !important;
  padding: 7px !important;
  display: none !important;
  flex-direction: column !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-bind-dropdown.is-open {
  display: flex !important;
}
#${DRAWER_ID} .usb-bind-dd-list {
  max-height: 224px !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID} .usb-bind-dd-item {
  width: 100% !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink) !important;
  font-family: var(--dlb-sans) !important;
  font-size: 11.5px !important;
  padding: 6px 8px !important;
  border-radius: 7px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  cursor: pointer !important;
  text-align: left !important;
  transition: background-color 0.12s ease !important;
}
#${DRAWER_ID} .usb-bind-dd-item:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-bind-dd-item.is-selected {
  background: var(--dlb-surface-hover) !important;
  font-weight: 700 !important;
}
#${DRAWER_ID} .usb-bind-dd-name {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-dd-tags {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-bind-dd-search-row {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  padding-bottom: 5px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-bind-dd-search-row .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 28px !important;
  font-size: 11px !important;
  padding: 0 8px !important;
}
#${DRAWER_ID} .usb-bind-head-nowrap {
  white-space: nowrap !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-bind-group {
  border: 1px solid var(--dlb-border) !important;
  border-radius: 9px !important;
  background: var(--dlb-surface) !important;
  overflow: hidden !important;
  margin-bottom: 7px !important;
}
#${DRAWER_ID} .usb-bind-group:last-child {
  margin-bottom: 0 !important;
}
#${DRAWER_ID} .usb-bind-group-hdr {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  padding: 6px 9px !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink-sub) !important;
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-bind-group-hdr:hover {
  background: var(--dlb-surface-hover) !important;
}
#${DRAWER_ID} .usb-bind-group-hdr-l {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-bind-group-hdr-name {
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-group-hdr-r {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .usb-bind-group-body {
  background: var(--dlb-card) !important;
  border-top: 1px solid var(--dlb-divider) !important;
  display: flex !important;
  flex-direction: column !important;
}
#${DRAWER_ID} .usb-bind-group.is-collapsed .usb-bind-group-body {
  display: none !important;
}
#${DRAWER_ID} .usb-bind-row {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 7px 9px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  cursor: pointer !important;
  transition: background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-bind-row:last-child {
  border-bottom: none !important;
}
#${DRAWER_ID} .usb-bind-row:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-bind-row.is-bound {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-bind-ck {
  width: 15px !important;
  height: 15px !important;
  margin: 0 !important;
  flex-shrink: 0 !important;
  accent-color: var(--dlb-accent) !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-bind-info {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 1px !important;
}
#${DRAWER_ID} .usb-bind-name {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-meta {
  font-size: 9.5px !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-bind-status {
  font-size: 9.5px !important;
  font-weight: 600 !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-muted) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-bind-status.is-on {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-bind-foot-note {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  text-align: center !important;
  padding: 2px 4px 0 !important;
  line-height: 1.45 !important;
}

#${DRAWER_ID} .usb-sc-item {
  border-bottom: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-card) !important;
}
#${DRAWER_ID} .usb-sc-item:last-child {
  border-bottom: none !important;
}
#${DRAWER_ID} .usb-sc-item.is-disabled > .usb-sc-row .usb-bind-name {
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-sc-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 7px 9px !important;
  cursor: pointer !important;
  transition: background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-sc-row:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-sc-item.is-expanded > .usb-sc-row {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-sc-right {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-sc-editor {
  display: none !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding: 8px 9px 10px !important;
  border-top: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-bg) !important;
}
#${DRAWER_ID} .usb-sc-item.is-expanded .usb-sc-editor {
  display: flex !important;
}
#${DRAWER_ID} .usb-sc-code-ta {
  width: 100% !important;
  min-height: 168px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
  font-size: 11px !important;
  line-height: 1.5 !important;
  padding: 8px 9px !important;
  resize: vertical !important;
  outline: none !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
  overflow-x: hidden !important;
  tab-size: 2 !important;
}
#${DRAWER_ID} .usb-sc-code-ta:focus {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-sc-dirty-tag {
  font-size: 9.5px !important;
  font-weight: 700 !important;
  color: #C05656 !important;
}
#usb-script-fs {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  z-index: 10055 !important;
  background: var(--theme-bg, #F5F4F0) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-family: var(--uiFont, var(--mainFontFamily, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif)) !important;
  display: flex !important;
  flex-direction: column !important;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
  gap: 10px !important;
  box-sizing: border-box !important;
}
#usb-script-fs * {
  box-sizing: border-box !important;
}
#usb-script-fs .dlb-fs-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#usb-script-fs .dlb-fs-title {
  font-family: var(--serifFont, Georgia, serif) !important;
  font-size: 14.5px !important;
  font-weight: 700 !important;
  color: var(--theme-text-main, #22211E) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  min-width: 0 !important;
}
#usb-script-fs .dlb-fs-tok {
  font-size: 10.5px !important;
  font-weight: 600 !important;
  padding: 3px 8px !important;
  border-radius: 999px !important;
  background: var(--theme-surface, rgba(128, 128, 128, 0.1)) !important;
  border: 1px solid var(--theme-border, rgba(128, 128, 128, 0.2)) !important;
  color: var(--theme-text-sub, #54524C) !important;
  flex-shrink: 0 !important;
}
#usb-script-fs .dlb-fs-ta {
  flex: 1 1 auto !important;
  width: 100% !important;
  min-height: 0 !important;
  height: 100% !important;
  border-radius: 11px !important;
  border: 1px solid var(--theme-border-strong, var(--theme-border, rgba(128, 128, 128, 0.25))) !important;
  background: var(--theme-card-bg, #FFFFFF) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
  font-size: 12px !important;
  line-height: 1.55 !important;
  padding: 11px 12px !important;
  resize: none !important;
  outline: none !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
  tab-size: 2 !important;
  -webkit-overflow-scrolling: touch !important;
}
#usb-script-fs .dlb-fs-foot {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#usb-script-fs .dlb-fs-btn {
  height: 36px !important;
  padding: 0 16px !important;
  border-radius: 9px !important;
  border: 1px solid var(--theme-border-strong, rgba(128, 128, 128, 0.28)) !important;
  background: var(--theme-card-bg, #FFFFFF) !important;
  color: var(--theme-text-main, #22211E) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
}
#usb-script-fs .dlb-fs-btn.is-primary {
  background: var(--theme-accent, #2C2A26) !important;
  color: var(--theme-accent-fg, #FFFFFF) !important;
  border-color: var(--theme-accent, #2C2A26) !important;
}

#${DRAWER_ID} .usb-lab-warn {
  background: rgba(214, 114, 48, 0.11) !important;
  border: 1px solid rgba(214, 114, 48, 0.34) !important;
  border-radius: 11px !important;
  padding: 9px 11px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-lab-warn-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-lab-warn-title {
  font-size: 11.5px !important;
  font-weight: 700 !important;
  color: #B8521E !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
}
#${DRAWER_ID} .usb-lab-beta-tag {
  font-size: 9.5px !important;
  font-weight: 700 !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
  background: rgba(214, 114, 48, 0.18) !important;
  color: #B8521E !important;
  border: 1px solid rgba(214, 114, 48, 0.35) !important;
}
#${DRAWER_ID} .usb-lab-warn-desc {
  font-size: 10.5px !important;
  line-height: 1.5 !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-lab-load-pill {
  font-size: 10px !important;
  font-weight: 700 !important;
  padding: 2px 8px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-lab-load-pill.is-low {
  background: rgba(66, 152, 98, 0.12) !important;
  border-color: rgba(66, 152, 98, 0.32) !important;
  color: #2E7D4B !important;
}
#${DRAWER_ID} .usb-lab-load-pill.is-mid {
  background: rgba(208, 146, 36, 0.14) !important;
  border-color: rgba(208, 146, 36, 0.35) !important;
  color: #9A6608 !important;
}
#${DRAWER_ID} .usb-lab-load-pill.is-high {
  background: rgba(204, 74, 56, 0.14) !important;
  border-color: rgba(204, 74, 56, 0.38) !important;
  color: #B53B2A !important;
}
#${DRAWER_ID} .usb-lab-preview-stage {
  position: relative !important;
  width: 100% !important;
  height: 76px !important;
  border-radius: 11px !important;
  overflow: hidden !important;
  border: 1px solid var(--dlb-border) !important;
  background:
    radial-gradient(circle at 20% 25%, rgba(126, 178, 255, 0.72) 0%, transparent 52%),
    radial-gradient(circle at 80% 30%, rgba(255, 168, 198, 0.68) 0%, transparent 50%),
    radial-gradient(circle at 52% 90%, rgba(164, 232, 194, 0.66) 0%, transparent 54%),
    var(--dlb-surface) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 10px 14px !important;
  margin-bottom: 9px !important;
}
#${DRAWER_ID} .usb-lab-preview-card {
  width: 100% !important;
  height: 100% !important;
  border: 1px solid rgba(255, 255, 255, 0.5) !important;
  border-radius: 14px !important;
  padding: 8px 12px !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  gap: 2px !important;
  transition: border-radius 0.16s ease !important;
}
#${DRAWER_ID} .usb-lab-preview-title {
  font-size: 11.5px !important;
  font-weight: 700 !important;
  line-height: 1.25 !important;
}
#${DRAWER_ID} .usb-lab-preview-sub {
  font-size: 10px !important;
  opacity: 0.78 !important;
}
#${DRAWER_ID} .usb-lab-preset-item {
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  border-radius: 9px !important;
  padding: 7px 8px !important;
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  cursor: pointer !important;
  text-align: left !important;
  color: var(--dlb-ink) !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-lab-preset-item:hover {
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-lab-preset-item.is-active {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-card) !important;
  box-shadow: 0 0 0 1px var(--dlb-accent) inset !important;
}
#${DRAWER_ID} .usb-lab-preset-sw {
  width: 24px !important;
  height: 24px !important;
  border-radius: 7px !important;
  border: 1px solid rgba(128, 128, 128, 0.28) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-lab-preset-txt {
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 1px !important;
}
#${DRAWER_ID} .usb-lab-preset-name {
  font-size: 11px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-lab-preset-sub {
  font-size: 9.5px !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-lab-slider-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-lab-range {
  width: 100% !important;
  height: 6px !important;
  accent-color: var(--dlb-accent) !important;
  cursor: pointer !important;
  margin: 2px 0 0 !important;
}
#${DRAWER_ID} .usb-lab-seg-3 {
  display: grid !important;
  grid-template-columns: repeat(3, 1fr) !important;
  gap: 4px !important;
  padding: 3px !important;
  border-radius: 9px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  margin-bottom: 9px !important;
}
#${DRAWER_ID} .usb-lab-scope-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 6px 0 !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-lab-scope-row:last-child {
  border-bottom: none !important;
  padding-bottom: 0 !important;
}

#${DRAWER_ID} .usb-typo-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-typo-top {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-typo-title {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  letter-spacing: 0.01em !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-typo-top-acts {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-typo-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-typo-item {
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
  padding: 7px 9px !important;
  border-radius: 9px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-typo-row-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-typo-label-wrap {
  display: flex !important;
  align-items: baseline !important;
  gap: 5px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-typo-label {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-typo-badge {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-typo-badge.is-custom {
  color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .usb-typo-ctrl {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-typo-step {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: background-color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-typo-step:hover {
  background: var(--dlb-accent-soft) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-typo-num {
  width: 50px !important;
  height: 24px !important;
  padding: 0 4px !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  font-family: var(--dlb-mono) !important;
  text-align: center !important;
  outline: none !important;
  -moz-appearance: textfield !important;
}
#${DRAWER_ID} .usb-typo-num::-webkit-inner-spin-button,
#${DRAWER_ID} .usb-typo-num::-webkit-outer-spin-button {
  -webkit-appearance: none !important;
  margin: 0 !important;
}
#${DRAWER_ID} .usb-typo-num:focus {
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-typo-unit {
  min-width: 16px !important;
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  text-align: center !important;
}
#${DRAWER_ID} .usb-typo-rst {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  border-radius: 6px !important;
  border: 1px solid transparent !important;
  background: transparent !important;
  color: var(--dlb-ink-muted) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: color 0.14s ease, background-color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-typo-rst:hover:not(:disabled) {
  color: var(--dlb-ink) !important;
  background: var(--dlb-card) !important;
  border-color: var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-typo-rst:disabled {
  opacity: 0.3 !important;
  cursor: default !important;
}
#${DRAWER_ID} .usb-typo-range {
  width: 100% !important;
  height: 4px !important;
  margin: 2px 0 1px !important;
  accent-color: var(--dlb-accent) !important;
  cursor: pointer !important;
}

#${DRAWER_ID} .usb-friend-gacha-btn {
  height: 32px !important;
  padding: 0 10px !important;
  flex-shrink: 0 !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.12s ease !important;
}
#${DRAWER_ID} .usb-friend-gacha-btn:hover {
  background: var(--dlb-accent-soft) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-friend-gacha-btn:active {
  transform: scale(0.97) !important;
}
#${DRAWER_ID} .usb-gacha-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-bottom: 10px !important;
}
#${DRAWER_ID} .usb-gacha-title-wrap {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-gacha-pool-badge {
  font-size: 10.5px !important;
  color: var(--dlb-ink-muted) !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 999px !important;
  padding: 2px 7px !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-gacha-stage {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  text-align: center !important;
  padding: 14px 12px !important;
  border-radius: 12px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  margin-bottom: 12px !important;
}
#${DRAWER_ID} .usb-gacha-avatar {
  width: 96px !important;
  height: 96px !important;
  border-radius: 14px !important;
  overflow: hidden !important;
  border: 2px solid var(--dlb-border-strong) !important;
  background: var(--dlb-card) !important;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12) !important;
  margin-bottom: 10px !important;
  transition: transform 0.2s ease, opacity 0.15s ease !important;
}
#${DRAWER_ID} .usb-gacha-avatar.is-rolling {
  transform: scale(0.94) !important;
  opacity: 0.8 !important;
}
#${DRAWER_ID} .usb-gacha-avatar img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  display: block !important;
}
#${DRAWER_ID} .usb-gacha-name {
  font-size: 15px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.3 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-gacha-tags {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: center !important;
  gap: 5px !important;
  margin-top: 7px !important;
  min-height: 20px !important;
}
#${DRAWER_ID} .usb-gacha-tag {
  font-size: 10px !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 999px !important;
  padding: 2px 7px !important;
}
#${DRAWER_ID} .usb-gacha-actions {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-gacha-actions .dlb-btn {
  width: 100% !important;
  justify-content: center !important;
  height: 34px !important;
}

#${SCRIM_ID}.is-peek-transparent {
  opacity: 0 !important;
  transition: opacity 0.14s ease !important;
}
#${DRAWER_ID}.is-peek-transparent {
  opacity: 0.08 !important;
  transition: opacity 0.14s ease !important;
}
#usb-typo-drag-hud {
  position: fixed !important;
  top: 14px !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  z-index: 10020 !important;
  padding: 6px 14px !important;
  border-radius: 999px !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em !important;
  pointer-events: none !important;
  opacity: 0 !important;
  transition: opacity 0.14s ease !important;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18) !important;
  white-space: nowrap !important;
}
#usb-typo-drag-hud.is-show {
  opacity: 1 !important;
}

#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue) {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: 100% !important;
  height: 5px !important;
  border-radius: 999px !important;
  border: none !important;
  outline: none !important;
  padding: 0 !important;
  background: linear-gradient(
    to right,
    var(--dlb-accent) 0%,
    var(--dlb-accent) var(--usb-rng-pct, 0%),
    var(--dlb-border-strong) var(--usb-rng-pct, 0%),
    var(--dlb-border-strong) 100%
  ) !important;
  box-shadow: none !important;
  cursor: pointer !important;
  vertical-align: middle !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-webkit-slider-runnable-track {
  height: 5px !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-webkit-slider-thumb {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: 15px !important;
  height: 15px !important;
  margin-top: -5px !important;
  border-radius: 50% !important;
  background: var(--dlb-card) !important;
  border: 2px solid var(--dlb-accent) !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16) !important;
  cursor: pointer !important;
  transition: transform 0.12s ease, background-color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-webkit-slider-thumb:hover,
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-webkit-slider-thumb:active {
  transform: scale(1.12) !important;
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-card) !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-moz-range-track {
  height: 5px !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-moz-range-thumb {
  width: 15px !important;
  height: 15px !important;
  border-radius: 50% !important;
  background: var(--dlb-card) !important;
  border: 2px solid var(--dlb-accent) !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16) !important;
  cursor: pointer !important;
  transition: transform 0.12s ease, background-color 0.14s ease, border-color 0.14s ease !important;
}
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-moz-range-thumb:hover,
#${DRAWER_ID} input[type="range"]:not(.dlb-hsl-range):not(.dlb-hue-range):not(.dlb-sat-range):not(.dlb-flcp-hue)::-moz-range-thumb:active {
  transform: scale(1.12) !important;
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-card) !important;
}

#${DRAWER_ID} .usb-gacha-close {
  width: 26px !important;
  height: 26px !important;
  padding: 0 !important;
  margin: 0 !important;
  border: none !important;
  outline: none !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: color 0.14s ease, transform 0.14s ease !important;
}
#${DRAWER_ID} .usb-gacha-close:hover {
  color: var(--dlb-accent) !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  transform: scale(1.12) !important;
}
#${DRAWER_ID} .usb-gacha-toolbar {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-bottom: 10px !important;
  position: relative !important;
}
#${DRAWER_ID} .usb-gacha-pool-wrap {
  position: relative !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-gacha-pool-trigger {
  width: 100% !important;
  height: 30px !important;
  padding: 0 9px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  cursor: pointer !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-gacha-pool-trigger:hover {
  border-color: var(--dlb-border-strong) !important;
  background: var(--dlb-surface-hover) !important;
}
#${DRAWER_ID} .usb-gacha-pool-label {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-gacha-pool-caret {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-gacha-pool-dd {
  position: absolute !important;
  top: calc(100% + 4px) !important;
  left: 0 !important;
  right: 0 !important;
  max-height: 200px !important;
  overflow-y: auto !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border-strong) !important;
  border-radius: 10px !important;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.18) !important;
  padding: 4px !important;
  z-index: 30 !important;
  display: none !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#${DRAWER_ID} .usb-gacha-pool-dd.is-open {
  display: flex !important;
}
#${DRAWER_ID} .usb-gacha-pool-opt {
  width: 100% !important;
  border: none !important;
  background: transparent !important;
  border-radius: 7px !important;
  padding: 6px 8px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  font-size: 11.5px !important;
  color: var(--dlb-ink) !important;
  cursor: pointer !important;
  text-align: left !important;
  transition: background-color 0.12s ease, color 0.12s ease !important;
}
#${DRAWER_ID} .usb-gacha-pool-opt:hover {
  background: var(--dlb-surface) !important;
}
#${DRAWER_ID} .usb-gacha-pool-opt.is-active {
  background: var(--dlb-accent-soft) !important;
  color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .usb-gacha-pool-opt-cnt {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-gacha-pool-opt.is-active .usb-gacha-pool-opt-cnt {
  color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-gacha-anim-btn {
  height: 30px !important;
  padding: 0 8px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  white-space: nowrap !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-gacha-anim-btn:hover {
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-gacha-anim-btn .dlb-tabs-menu-toggle {
  pointer-events: none !important;
}
#${DRAWER_ID} .usb-gacha-anim-btn.is-checked .dlb-tabs-menu-toggle {
  background: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-gacha-anim-btn.is-checked .dlb-tabs-menu-toggle::after {
  transform: translateX(12px) !important;
}

#${DRAWER_ID} .usb-typo-top {
  cursor: pointer !important;
  user-select: none !important;
}
#${DRAWER_ID} .usb-typo-head-left {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-typo-state-pill {
  font-size: 10px !important;
  color: var(--dlb-ink-muted) !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 999px !important;
  padding: 1px 6px !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-typo-state-pill.is-custom {
  color: var(--dlb-accent) !important;
  background: var(--dlb-accent-soft) !important;
  border-color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .usb-typo-body {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-typo-body.is-hidden {
  display: none !important;
}
#${DRAWER_ID} .usb-typo-subbar {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}

@keyframes usbGachaReveal {
  0% { transform: scale(0.86); opacity: 0.72; }
  62% { transform: scale(1.05); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes usbGachaTick {
  0% { transform: scale(0.93); opacity: 0.78; }
  100% { transform: scale(1); opacity: 1; }
}
#${DRAWER_ID} .usb-gacha-avatar {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: var(--dlb-ink-muted) !important;
}
#${DRAWER_ID} .usb-gacha-avatar.is-idle {
  border-style: dashed !important;
  background: var(--dlb-card) !important;
  box-shadow: none !important;
}
#${DRAWER_ID} .usb-gacha-avatar.is-tick {
  animation: usbGachaTick 0.1s ease-out !important;
}
#${DRAWER_ID} .usb-gacha-avatar.is-reveal {
  animation: usbGachaReveal 0.34s cubic-bezier(0.22, 1, 0.36, 1) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-gacha-idle-ico {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: var(--dlb-accent) !important;
  opacity: 0.78 !important;
}

#${DRAWER_ID} .usb-help-btn {
  position: relative !important;
}
#${DRAWER_ID} .usb-help-dot {
  position: absolute !important;
  top: 4px !important;
  right: 4px !important;
  width: 7px !important;
  height: 7px !important;
  border-radius: 50% !important;
  background: #E04F5F !important;
  border: 1.5px solid var(--dlb-bg) !important;
  pointer-events: none !important;
  display: none !important;
}
#${DRAWER_ID} .usb-help-btn.has-unread-help .usb-help-dot {
  display: block !important;
}
#${DRAWER_ID} .usb-help-changelog {
  background: transparent !important;
  border: none !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  border-radius: 0 !important;
  padding: 2px 2px 12px !important;
  margin-bottom: 0 !important;
}
#${DRAWER_ID} .usb-help-changelog-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-bottom: 6px !important;
}
#${DRAWER_ID} .usb-help-changelog-title {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-help-changelog-ver {
  font-size: 10px !important;
  font-weight: 700 !important;
  color: var(--dlb-accent-fg) !important;
  background: var(--dlb-accent) !important;
  border-radius: 999px !important;
  padding: 1px 7px !important;
  white-space: nowrap !important;
}

#${DRAWER_ID} .dlb-url-row textarea.usb-text-autoarea,
#${DRAWER_ID} textarea.usb-text-autoarea {
  min-height: 30px !important;
  max-height: none !important;
  height: 30px;
  font-size: 11.5px !important;
  line-height: 18px !important;
  padding: 5px 8px !important;
  resize: none !important;
  overflow: hidden !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  box-sizing: border-box !important;
  font-family: inherit !important;
}
#${DRAWER_ID} .dlb-text-field .dlb-url-row {
  align-items: flex-start !important;
}

#${DRAWER_ID} .usb-themes-top {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-themes-top .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-theme-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
  padding: 0 !important;
  margin: 0 !important;
  list-style: none !important;
}
#${DRAWER_ID} .usb-theme-card {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 9px 10px !important;
  border-radius: 10px !important;
  background: var(--dlb-card) !important;
  border: 1px solid var(--dlb-border) !important;
  transition: border-color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-theme-card.is-current {
  border-color: var(--dlb-accent) !important;
  background: var(--dlb-accent-soft) !important;
}
#${DRAWER_ID} .usb-theme-meta {
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
}
#${DRAWER_ID} .usb-theme-name {
  font-size: 12.5px !important;
  font-weight: 600 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.3 !important;
  word-break: break-word !important;
}
#${DRAWER_ID} .usb-theme-badges {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-theme-pill {
  font-size: 9.5px !important;
  line-height: 1.2 !important;
  padding: 2px 6px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
  white-space: nowrap !important;
}
#${DRAWER_ID} .usb-theme-pill.is-cur {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .usb-theme-pill.is-bind {
  background: var(--dlb-accent-soft) !important;
  color: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
  font-weight: 600 !important;
}
#${DRAWER_ID} .usb-theme-acts {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-theme-grp-btn {
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border-radius: 7px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease !important;
}
#${DRAWER_ID} .usb-theme-grp-btn:hover {
  border-color: var(--dlb-border-strong) !important;
  color: var(--dlb-ink) !important;
  background: var(--dlb-card) !important;
}
#${DRAWER_ID} .usb-theme-rand-stage {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
  min-height: 92px !important;
  padding: 16px 12px !important;
  border-radius: 12px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  margin-bottom: 12px !important;
  gap: 8px !important;
}
#${DRAWER_ID} .usb-theme-rand-name {
  font-size: 16px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.35 !important;
  word-break: break-word !important;
}

#${DRAWER_ID} .usb-help-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  margin-bottom: 8px !important;
}
#${DRAWER_ID} .usb-help-tabs {
  margin-bottom: 10px !important;
  width: 100% !important;
}
#${DRAWER_ID} .usb-help-tabs .dlb-seg-btn {
  flex: 1 1 50% !important;
  justify-content: center !important;
}
#${DRAWER_ID} .usb-help-tab-pane {
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
}
#${DRAWER_ID} .usb-help-tab-pane.is-hidden {
  display: none !important;
}

#${DRAWER_ID} {
  contain: layout style !important;
}
#${DRAWER_ID} .dlb-pane {
  contain: layout style !important;
}
#${DRAWER_ID} .dlb-friend-item,
#${DRAWER_ID} .usb-theme-card,
#${DRAWER_ID} .dlb-text-field,
#${DRAWER_ID} .usb-bind-group,
#${DRAWER_ID} .dlb-chat-item,
#${DRAWER_ID} .dlb-lore-item,
#${DRAWER_ID} .dlb-preset-item,
#${DRAWER_ID} .dlb-persona-card {
  content-visibility: auto !important;
  contain-intrinsic-size: auto 54px !important;
}

#${DRAWER_ID} .usb-ext-head-acts {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-ext-row {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-ext-row .dlb-tabs-menu-item {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID}

#${DRAWER_ID} .usb-store-btn {
  position: relative !important;
}
#${DRAWER_ID} .usb-store-btn.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-store-dot {
  position: absolute !important;
  top: 4px !important;
  right: 4px !important;
  width: 7px !important;
  height: 7px !important;
  border-radius: 50% !important;
  background: #ef4444 !important;
  box-shadow: 0 0 0 1.5px var(--dlb-card) !important;
  display: none !important;
  pointer-events: none !important;
}
#${DRAWER_ID} .usb-store-btn.is-has-update .usb-store-dot {
  display: block !important;
}
#${DRAWER_ID} .usb-store-tip {
  font-size: 11px !important;
  line-height: 1.45 !important;
  color: var(--dlb-ink-sub) !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
  border-radius: 9px !important;
  padding: 6px 9px !important;
}
#${DRAWER_ID} .usb-store-badge.is-upd {
  background: rgba(239, 68, 68, 0.12) !important;
  color: #dc2626 !important;
  border-color: rgba(239, 68, 68, 0.35) !important;
}
#${DRAWER_ID} .usb-store-badge.is-new {
  background: rgba(37, 99, 235, 0.12) !important;
  color: #2563eb !important;
  border-color: rgba(37, 99, 235, 0.32) !important;
}
#${DRAWER_ID} .usb-store-seg.is-upd-seg:not(.is-active) {
  color: #dc2626 !important;
}
#${DRAWER_ID} .usb-store-seg.is-new-seg:not(.is-active) {
  color: #2563eb !important;
}
#${DRAWER_ID} .usb-store-card.is-has-upd {
  border-color: rgba(239, 68, 68, 0.45) !important;
}
#${DRAWER_ID} .usb-store-overlay {
  position: absolute !important;
  inset: 0 !important;
  z-index: 25 !important;
  background: var(--dlb-bg) !important;
  display: none !important;
  flex-direction: column !important;
  overflow: hidden !important;
}
#${DRAWER_ID} .usb-store-overlay.is-open {
  display: flex !important;
}
#${DRAWER_ID} .usb-store-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 10px !important;
  padding: 13px 14px 11px !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  background: var(--dlb-card) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-store-title-wrap {
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-store-title {
  font-size: 15px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  letter-spacing: -0.015em !important;
}
#${DRAWER_ID} .usb-store-sub {
  font-size: 11px !important;
  color: var(--dlb-ink-sub) !important;
}
#${DRAWER_ID} .usb-store-toolbar {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
  padding: 10px 14px !important;
  background: var(--dlb-bg) !important;
  border-bottom: 1px solid var(--dlb-divider) !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-store-bar-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .usb-store-filters {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  padding: 2px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-store-seg {
  padding: 4px 10px !important;
  border-radius: 999px !important;
  border: none !important;
  background: transparent !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  line-height: 1.2 !important;
}
#${DRAWER_ID} .usb-store-seg.is-active {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
}
#${DRAWER_ID} .usb-store-acts {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-wrap: wrap !important;
}
#${DRAWER_ID} .usb-store-act-btn {
  padding: 4px 9px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  line-height: 1.25 !important;
}
#${DRAWER_ID} .usb-store-act-btn:hover {
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-store-search-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-store-search-row .dlb-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-store-list {
  flex: 1 1 auto !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch !important;
  padding: 10px 12px 24px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 8px !important;
  align-content: start !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .dlb-empty {
  grid-column: 1 / -1 !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-card {
  padding: 10px 10px 9px !important;
  border-radius: 12px !important;
  gap: 8px !important;
  justify-content: space-between !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-top {
  flex-direction: column !important;
  align-items: stretch !important;
  gap: 7px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-grid-head {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  min-width: 0 !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-icon {
  width: 34px !important;
  height: 34px !important;
  border-radius: 9px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-icon svg {
  width: 17px !important;
  height: 17px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-name {
  font-size: 12.5px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-zh {
  font-size: 10.5px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-badge {
  font-size: 9px !important;
  padding: 0 5px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-desc {
  display: none !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-get-btn {
  width: 100% !important;
  padding: 5px 8px !important;
  font-size: 11px !important;
  text-align: center !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-foot {
  padding-top: 6px !important;
  gap: 4px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-foot-btn {
  padding: 4px 4px !important;
  font-size: 10px !important;
}
#${DRAWER_ID} .usb-store-list.is-grid .usb-store-foot-btn span {
  display: none !important;
}
#${DRAWER_ID} .usb-store-card {
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
  padding: 13px 14px !important;
  border-radius: 15px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-card) !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03) !important;
}
#${DRAWER_ID} .usb-store-card.is-on {
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-store-top {
  display: flex !important;
  align-items: center !important;
  gap: 11px !important;
}
#${DRAWER_ID} .usb-store-icon {
  width: 42px !important;
  height: 42px !important;
  border-radius: 11px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  border: 1px solid var(--dlb-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex-shrink: 0 !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-store-icon svg {
  width: 20px !important;
  height: 20px !important;
  stroke: currentColor !important;
  fill: none !important;
}
#${DRAWER_ID} .usb-store-card.is-on .usb-store-icon {
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  border-color: var(--dlb-accent) !important;
}
#${DRAWER_ID} .usb-store-meta {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-store-name-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#${DRAWER_ID} .usb-store-name {
  font-size: 13.5px !important;
  font-weight: 700 !important;
  color: var(--dlb-ink) !important;
  line-height: 1.25 !important;
}
#${DRAWER_ID} .usb-store-badge {
  font-size: 10px !important;
  font-weight: 600 !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  border: 1px solid var(--dlb-border) !important;
}
#${DRAWER_ID} .usb-store-zh {
  font-size: 11.5px !important;
  color: var(--dlb-ink-sub) !important;
  line-height: 1.25 !important;
}
#${DRAWER_ID} .usb-store-desc {
  font-size: 12px !important;
  line-height: 1.48 !important;
  color: var(--dlb-ink-sub) !important;
  margin: 0 !important;
}
#${DRAWER_ID} .usb-store-get-btn {
  padding: 6px 15px !important;
  border-radius: 999px !important;
  border: 1px solid var(--dlb-accent) !important;
  background: var(--dlb-accent) !important;
  color: var(--dlb-accent-fg) !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-store-get-btn.is-open-btn {
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-store-get-btn:disabled {
  opacity: 0.55 !important;
  cursor: wait !important;
}
#${DRAWER_ID} .usb-store-foot {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding-top: 8px !important;
  border-top: 1px solid var(--dlb-divider) !important;
}
#${DRAWER_ID} .usb-store-foot-btn {
  flex: 1 1 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  padding: 5px 8px !important;
  border-radius: 8px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
}
#${DRAWER_ID} .usb-store-foot-btn:hover {
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border-strong) !important;
}
#${DRAWER_ID} .usb-store-foot-btn.is-danger:hover {
  color: var(--dlb-danger, #c44) !important;
  border-color: var(--dlb-danger, #c44) !important;
}
#${DRAWER_ID} .usb-store-foot-btn svg {
  width: 12px !important;
  height: 12px !important;
} .usb-store-ico-btn:hover {
  color: var(--dlb-ink) !important;
  border-color: var(--dlb-border-strong) !important;
}
 .usb-ext-upd-btn {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  border-radius: 6px !important;
  border: 1px solid var(--dlb-border) !important;
  background: var(--dlb-surface) !important;
  color: var(--dlb-ink-sub) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
}
#${DRAWER_ID} .usb-ext-upd-btn:hover {
  color: var(--dlb-accent) !important;
  border-color: var(--dlb-accent) !important;
}
@keyframes usbFloorFlash {
  0% { box-shadow: 0 0 0 3px var(--SmartThemeQuoteColor, #4a90e2); }
  100% { box-shadow: 0 0 0 0 transparent; }
}
.usb-floor-flash {
  animation: usbFloorFlash 1.4s ease-out !important;
}
`;

  // [Modularized -> modules/music.js]

  // [Modularized -> modules/greetings.js]

  function normalizePersonaGroupsData(raw) {
    const groups = [];
    const seen = new Set();
    const map = {};
    const pushG = (g) => {
      const s = String(g || '').trim();
      if (!s || s === 'ALL' || s === '__bound__' || s === '__ungrouped__' || seen.has(s)) return;
      seen.add(s);
      groups.push(s);
    };
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.groups)) raw.groups.forEach(pushG);
      if (raw.map && typeof raw.map === 'object') {
        for (const [k, v] of Object.entries(raw.map)) {
          const cleanV = String(v || '').trim();
          if (k && cleanV) {
            map[String(k)] = cleanV;
            pushG(cleanV);
          }
        }
      }
    }
    return { groups, map };
  }

  async function persistPersonaGroupsData() {
    try {
      STATE.personaGroupsData = normalizePersonaGroupsData(STATE.personaGroupsData);
      await IDB.set(STORAGE_KEY_PERSONA_GROUPS, STATE.personaGroupsData);
    } catch (_) {}
  }

  // [Modularized -> modules/persona.js]

  // [Modularized -> modules/friends.js]

  // [Modularized -> modules/journal.js]

  // [Modularized -> modules/lore.js (part 1)]
  function estimateLoreTokens(text) {
    if (!text) return 0;
    const str = String(text);
    if (!str.trim()) return 0;
    let cjk = 0;
    for (const ch of str) {
      const code = ch.charCodeAt(0);
      if ((code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF)) cjk++;
    }
    const rest = Math.ceil((str.length - cjk) / 3.8);
    return Math.max(1, Math.round(cjk * 1.15) + rest);
  }
  // [Modularized -> modules/lore.js (part 2)]

  const PART_HINTS = [
    { pattern: /--(?:背景|bg|drawer-bg)/i, label: '背景 / 抽屉贴图' },
    { pattern: /--(?:顶栏|top-bar)/i, label: '顶栏装饰贴图' },
    { pattern: /--(?:底栏|send_form)/i, label: '底栏装饰贴图' },
    { pattern: /--(?:精选|圆图|列表头像|名片|头像|avatar|frame)/i, label: '头像 / 边框装饰图' },
    { pattern: /--(?:图片|wordart|mini-img|banner|shadow|pic-)/i, label: '卡片装饰插图' },
    { pattern: /--ai-cover-photo/i, label: 'AI 帖子封面插图' },
    { pattern: /--user-cover-photo/i, label: '用户帖子封面插图' },
    { pattern: /#sheld|--bg-image/i, label: '全局背景插图' },
    { pattern: /#top-settings-holder|#top-bar/i, label: '顶部浏览器栏贴图' },
    { pattern: /#send_form|#form_sheld/i, label: '底部输入栏贴图' },
    { pattern: /\.mes::before/i, label: '消息卡片顶部贴图' },
    { pattern: /\.mes::after/i, label: '消息卡片封面/底部贴图' },
    { pattern: /\.avatar|#avatar_div/i, label: '头像框装饰图' },
    { pattern: /\.mes\b/i, label: '消息卡片背景图' },
  ];

  function extractCssImages() {
    const cssText = getThemeCssText();
    if (!cssText || !cssText.trim()) return [];
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
    const map = new Map();
    const urlRegex = /url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)/gi;
    const fontExt = /\.(woff|woff2|ttf|otf|eot|css)(\?|$)/i;
    const fontKw = ['font', 'googleapis', 'gstatic'];

    let m;
    while ((m = urlRegex.exec(clean)) !== null) {
      const u = (m[1] || m[2] || m[3] || '').trim();
      if (!u || u === 'none' || u === '留空' || u === '你的链接') continue;
      if (fontExt.test(u)) continue;
      if (fontKw.some((kw) => u.toLowerCase().includes(kw))) continue;
      if (/^data:image\/svg\+xml/i.test(u)) continue;
      if (/\.svg(?:$|[?#])/i.test(u)) continue;
      if (/^(?:#|%23)/i.test(u)) continue;
      if (!/^(?:https?:\/\/|\/|\.\/|\.\.\/|data:image\/)/i.test(u)) continue;

      const before = clean.substring(0, m.index);
      if (before.trim().endsWith('@import')) continue;

      const lineStart = Math.max(before.lastIndexOf('\n'), before.lastIndexOf(';'), before.lastIndexOf('{'));
      const declPrefix = before.substring(lineStart + 1).trim();
      const varMatch = declPrefix.match(/^(--[^\s:;{}()]+)\s*:/);
      const cssVar = varMatch ? varMatch[1] : '';

      let selector = '样式区域';
      const lastOpen = before.lastIndexOf('{');
      if (lastOpen !== -1) {
        const area = before.substring(0, lastOpen);
        const boundary = Math.max(area.lastIndexOf('}'), area.lastIndexOf('{'));
        const sel = area.substring(boundary + 1).replace(/\s+/g, ' ').trim();
        if (sel) selector = sel;
      }

      if (!map.has(u)) map.set(u, { originalUrl: u, selectors: [], cssVars: [] });
      const entry = map.get(u);
      if (cssVar && !entry.cssVars.includes(cssVar)) entry.cssVars.push(cssVar);
      if (selector && !entry.selectors.includes(selector)) entry.selectors.push(selector);
    }

    return Array.from(map.values()).map((it) => {
      const probe = [...it.cssVars, ...it.selectors].join(' ');
      let partName = it.cssVars[0] || it.selectors[0] || '主题插图';
      for (const hint of PART_HINTS) {
        if (hint.pattern.test(probe)) {
          partName = hint.label;
          break;
        }
      }
      return {
        originalUrl: it.originalUrl,
        cssVar: it.cssVars[0] || '',
        cssVars: it.cssVars,
        selectors: it.selectors,
        partName,
      };
    });
  }

  function applyCoverOverrides() {
    const prev = doc.getElementById(IMG_OVERRIDE_STYLE_ID);
    const originalCss = getThemeCssText();
    const overrides = STATE.imageReplacements || {};
    const entries = Object.entries(overrides).filter(([, v]) => v && v.data);

    if (!entries.length) {
      if (prev) prev.remove();
      return;
    }

    let rootVars = ':root {\n';
    let clonedCss = originalCss || '';
    let varIdx = 0;
    let hasChanges = false;
    let needsClonedCss = false;
    let directVarRules = '';

    for (const [oldUrl, rep] of entries) {
      const injectUrl = resolvePreviewUrl(rep);
      if (!injectUrl) continue;

      const hasCssVar = Boolean(rep.cssVar && /^--[^\s:;{}()]+$/.test(rep.cssVar));
      if (hasCssVar) {
        directVarRules += `  ${rep.cssVar}: url("${injectUrl}") !important;\n`;
        hasChanges = true;
      } else if (originalCss && originalCss.includes(oldUrl)) {
        hasChanges = true;
        needsClonedCss = true;
        const vName = `--dlb-rep-img-${varIdx++}`;
        rootVars += `  ${vName}: url("${injectUrl}") !important;\n`;
        const reg = new RegExp(`url\\(\\s*['"]?${escapeRegExp(oldUrl)}['"]?\\s*\\)`, 'g');
        clonedCss = clonedCss.replace(reg, `var(${vName})`);
      }
    }

    if (!hasChanges) {
      if (prev) prev.remove();
      return;
    }

    rootVars += directVarRules + '}\n\n';
    const finalCss = `/* DAIRY Cover Overrides */\n${rootVars}${needsClonedCss && originalCss ? clonedCss : ''}`;
    const parent = doc.head || doc.body || doc.documentElement;
    let styleEl = prev;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = IMG_OVERRIDE_STYLE_ID;
      parent.appendChild(styleEl);
    } else if (parent.lastElementChild !== styleEl) {
      parent.appendChild(styleEl);
    }
    if (styleEl.textContent !== finalCss) styleEl.textContent = finalCss;

    [PALETTE_OVERRIDE_STYLE_ID, PALETTE_VARS_STYLE_ID, TEXT_OVERRIDE_STYLE_ID, FONT_OVERRIDE_STYLE_ID, LAB_OVERRIDE_STYLE_ID].forEach((id) => {
      const el = doc.getElementById(id);
      if (el && el.parentNode === parent) parent.appendChild(el);
    });
  }

  // [Modularized -> modules/covers.js]

  // [Modularized -> modules/texts.js]

  function replaceCssVarInSource(css, varName, newValue) {
    const esc = escapeRegExp(varName);
    const re = new RegExp(`(${esc}\\s*:\\s*)([^;\\n}]+)(;)`, 'g');
    if (re.test(css)) {
      return css.replace(re, `$1${newValue}$3`);
    }
    if (/:root\s*\{/.test(css)) {
      return css.replace(/:root\s*\{/, `:root {\n  ${varName}: ${newValue};`);
    }
    return `:root {\n  ${varName}: ${newValue};\n}\n` + css;
  }

  function replaceSelectorContentInSource(css, selector, newText) {
    const escSel = escapeRegExp(selector);
    const re = new RegExp(`(${escSel}\\s*\\{[^{}]*?content\\s*:\\s*)(["'])((?:\\\\.|[^\\\\])*?)\\2`);
    const safeVal = `"${escapeCssString(newText)}"`;
    if (re.test(css)) {
      return css.replace(re, `$1${safeVal}`);
    }
    return css + `\n${selector} { content: ${safeVal} !important; }\n`;
  }

  async function buildExportableSillyTavernTheme(exportName) {
    const c = ctx();
    const pus = (c && c.powerUserSettings) ? c.powerUserSettings : {};
    const THEME_KEYS = [
      'blur_strength', 'main_text_color', 'italics_text_color', 'underline_text_color',
      'quote_text_color', 'blur_tint_color', 'chat_tint_color', 'user_mes_blur_tint_color',
      'bot_mes_blur_tint_color', 'shadow_color', 'shadow_width', 'border_color',
      'font_scale', 'fast_ui_mode', 'waifuMode', 'avatar_style', 'chat_display',
      'toastr_position', 'noShadows', 'chat_width', 'timer_enabled', 'timestamps_enabled',
      'timestamp_model_icon', 'mesIDDisplay_enabled', 'hideChatAvatars_enabled',
      'message_token_count_enabled', 'expand_message_actions', 'enableZenSliders',
      'enableLabMode', 'hotswap_enabled', 'bogus_folders', 'zoomed_avatar_magnification',
      'reduced_motion', 'compact_input_area', 'show_swipe_num_all_messages',
      'click_to_edit', 'media_display',
    ];
    const themeObj = { name: exportName };
    THEME_KEYS.forEach((k) => {
      if (pus[k] !== undefined) themeObj[k] = pus[k];
    });

    let customCss = getThemeCssText();
    if (!customCss) {
      throw new Error('未读取到当前美化的自定义 CSS，请先在酒馆中应用美化主题');
    }

    const safeImgMap = await serializeReplacementsMap(STATE.imageReplacements);
    for (const [origUrl, rep] of Object.entries(safeImgMap)) {
      if (!rep || !rep.data) continue;
      if (customCss.includes(origUrl)) {
        customCss = customCss.split(origUrl).join(rep.data);
      } else if (rep.cssVar) {
        customCss = replaceCssVarInSource(customCss, rep.cssVar, `url("${rep.data}")`);
      }
    }

    const textMap = STATE.textOverrides || {};
    const scannedTexts = scanThemeTexts(customCss);
    customCss = applySvgTextOverridesToCss(customCss, textMap, scannedTexts);
    scannedTexts.forEach((f) => {
      if (!Object.prototype.hasOwnProperty.call(textMap, f.key)) return;
      const val = textMap[f.key];
      if (f.kind === 'cssVar') {
        customCss = replaceCssVarInSource(customCss, f.varName, `"${escapeCssString(val)}"`);
      } else if (f.kind === 'selectorContent') {
        customCss = replaceSelectorContentInSource(customCss, f.selector, val);
      }
    });

    const pal = STATE.palette;
    if (hasAnyPaletteOverride(pal)) {
      if (pal.globalShift || Object.keys(pal.literalOverrides || {}).length || Object.keys(pal.ruleOverrides || {}).length) {
        customCss = rewriteCssWithPalette(customCss, pal);
      }
      for (const [vn, vv] of Object.entries(pal.varOverrides || {})) {
        customCss = replaceCssVarInSource(customCss, vn, vv);
      }
      const smartMap = { ...(pal.smartOverrides || {}) };
      if (pal.globalShift && pal.colors) {
        const col = pal.colors;
        const defaults = {
          '--SmartThemeBodyColor': col.textMain,
          '--SmartThemeEmColor': col.textMuted,
          '--SmartThemeQuoteColor': col.accent,
          '--SmartThemeUnderlineColor': col.accent,
          '--SmartThemeChatTintColor': col.bg,
          '--SmartThemeBlurTintColor': col.card,
          '--SmartThemeBotMesBlurTintColor': col.card,
          '--SmartThemeUserMesBlurTintColor': col.topbar,
          '--SmartThemeShadowColor': col.surface,
          '--SmartThemeBorderColor': col.border,
        };
        for (const [k, v] of Object.entries(defaults)) {
          if (!smartMap[k]) smartMap[k] = v;
        }
      }
      SMART_THEME_FIELDS.forEach((sf) => {
        if (smartMap[sf.varName]) {
          const hex = parseAnyColorToHex(smartMap[sf.varName]);
          if (hex) themeObj[sf.jsonKey] = hexToRgba(hex, 1);
          customCss = replaceCssVarInSource(customCss, sf.varName, smartMap[sf.varName]);
        }
      });
    }

    customCss = customCss.replace(/\/\* USB_BAKED_FONT_START \*\/[\s\S]*?\/\* USB_BAKED_FONT_END \*\//g, '').trimEnd();
    const activeFontRec = findActiveFontRecord();
    const bakedFontParts = [];
    if (activeFontRec) {
      const fCss = buildFontOverrideCssText(activeFontRec, STATE.fontScope === 'chat' ? 'chat' : 'all');
      if (fCss) bakedFontParts.push(fCss);
    }
    const bakedTypoCss = buildFontTypographyCssText(STATE.fontTypo);
    if (bakedTypoCss) bakedFontParts.push(bakedTypoCss);
    if (bakedFontParts.length) {
      customCss += `\n\n/* USB_BAKED_FONT_START */\n${bakedFontParts.join('\n\n')}\n/* USB_BAKED_FONT_END */\n`;
    }

    customCss = customCss.replace(/\/\* USB_BAKED_LAB_START \*\/[\s\S]*?\/\* USB_BAKED_LAB_END \*\//g, '').trimEnd();
    if (STATE.lab && STATE.lab.enabled) {
      const bakedLabCss = buildLabOverrideCssText(STATE.lab);
      if (bakedLabCss) {
        customCss += `\n\n/* USB_BAKED_LAB_START */\n${bakedLabCss}\n/* USB_BAKED_LAB_END */\n`;
      }
    }

    themeObj.custom_css = customCss;
    return themeObj;
  }

  function openExportThemePopup() {
    const imgCount = Object.keys(STATE.imageReplacements || {}).length;
    const txtCount = Object.keys(STATE.textOverrides || {}).length;
    const palText = STATE.palette && STATE.palette.enabled ? '含自定义配色' : '沿用当前主题原色';
    const activeFont = findActiveFontRecord();
    const fontText = activeFont ? `、字体「${activeFont.name}」` : '';
    const labText = STATE.lab && STATE.lab.enabled ? `、创意工坊（${STATE.lab.mode === 'ios' ? 'iOS 磨砂' : '液态玻璃'}）` : '';

    const title = h('div', 'dlb-pop-title', '导出酒馆美化文件 (.json)');
    const desc = h(
      'div',
      'dlb-pop-desc',
      `将把 ${imgCount} 处插图替换、${txtCount} 处装饰文案修改${fontText}${labText}及配色（${palText}）直接写入主题 CSS，生成可直接导入酒馆的独立美化文件。`
    );

    const nameIn = h('input', 'dlb-input');
    nameIn.type = 'text';
    nameIn.placeholder = '输入新美化名称（如：我的定制美化）';
    const baseName = getCurrentThemeName().replace(/-自定义$/, '');
    nameIn.value = `${baseName}-自定义`;
    nameIn.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') okBtn.click();
      if (e.key === 'Escape') closePopup();
    });

    const btns = h('div', 'dlb-pop-btns');
    const cancelBtn = h('button', 'dlb-btn', '取消');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closePopup);

    const okBtn = h('button', 'dlb-btn is-primary', '立即导出美化');
    okBtn.type = 'button';
    okBtn.addEventListener('click', async () => {
      const themeName = nameIn.value.trim();
      if (!themeName) {
        toast('请输入美化名称', 'warning');
        return;
      }
      okBtn.disabled = true;
      okBtn.textContent = '正在生成…';
      try {
        const themeObj = await buildExportableSillyTavernTheme(themeName);
        const safeFile = themeName.replace(/[\\/:*?"<>|]/g, '_');
        downloadJsonFile(themeObj, `${safeFile}.json`);
        closePopup();
        toast(`已导出酒馆美化「${safeFile}.json」`, 'success');
      } catch (err) {
        okBtn.disabled = false;
        okBtn.textContent = '立即导出美化';
        toast(err && err.message ? err.message : '导出失败', 'warning');
      }
    });

    btns.append(cancelBtn, okBtn);
    showPopup([title, desc, nameIn, btns]);
  }

  function createHslPickerWidget({ initialHex, onLiveChange }) {
    const initHsl = hexToHsl(initialHex || '#F5F4F0');
    let curH = initHsl.h;
    let curS = initHsl.s;
    let curL = initHsl.l;

    const root = h('div', 'dlb-hsl-widget');

    const banner = h('div', 'dlb-hsl-banner');
    const bannerHex = h('span', null, '');
    const bannerRgb = h('span', null, '');
    banner.append(bannerHex, bannerRgb);

    const mkSlider = (title, max, unit, extraCls = '') => {
      const blk = h('div', 'dlb-hsl-slider-block');
      const hd = h('div', 'dlb-hsl-slider-head');
      const valEl = h('span', 'dlb-hsl-val', '');
      hd.append(h('span', null, title), valEl);
      const rng = h('input', 'dlb-hsl-range' + (extraCls ? ' ' + extraCls : ''));
      rng.type = 'range';
      rng.min = '0';
      rng.max = String(max);
      blk.append(hd, rng);
      return { blk, rng, valEl };
    };

    const hCtl = mkSlider('色相 (H)', 360, '°', 'is-hue');
    const sCtl = mkSlider('饱和度 (S)', 100, '%');
    const lCtl = mkSlider('明暗度 (L)', 100, '%');

    const hexRow = h('div', 'dlb-hsl-field-row');
    hexRow.append(h('span', 'dlb-hsl-field-lbl', 'HEX'));
    const hexIn = h('input', 'dlb-input');
    hexIn.type = 'text';
    hexIn.maxLength = 7;
    hexIn.placeholder = '#2D448F';
    hexRow.append(hexIn);

    const rgbRow = h('div', 'dlb-hsl-field-row');
    rgbRow.append(h('span', 'dlb-hsl-field-lbl', 'RGB'));
    const rgbWrap = h('div', 'dlb-hsl-rgb-wrap');
    const mkRgbIn = () => {
      const inp = h('input', 'dlb-input');
      inp.type = 'number';
      inp.min = '0';
      inp.max = '255';
      inp.inputMode = 'numeric';
      return inp;
    };
    const rIn = mkRgbIn();
    const gIn = mkRgbIn();
    const bIn = mkRgbIn();
    rgbWrap.append(rIn, gIn, bIn);
    rgbRow.append(rgbWrap);

    const pasteRow = h('div', 'dlb-hsl-field-row');
    pasteRow.append(h('span', 'dlb-hsl-field-lbl', '粘贴'));
    const pasteIn = h('input', 'dlb-input');
    pasteIn.type = 'text';
    pasteIn.placeholder = '粘贴 rgb(...) 或 #6E85A3';
    pasteRow.append(pasteIn);

    root.append(banner, hCtl.blk, sCtl.blk, lCtl.blk, hexRow, rgbRow, pasteRow);

    let rafId = 0;
    const emitChange = () => {
      if (rafId) return;
      const raf = typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame.bind(win) : (fn) => setTimeout(fn, 16);
      rafId = raf(() => {
        rafId = 0;
        const hex = hslToHex(curH, curS, curL);
        if (typeof onLiveChange === 'function') onLiveChange({ h: curH, s: curS, l: curL, hex });
      });
    };

    const render = (opts = {}) => {
      const hex = hslToHex(curH, curS, curL);
      const rgb = hexToRgb(hex);
      const isDarkBanner = getLuminance(hex) < 0.45;
      banner.style.setProperty('background-color', hex, 'important');
      banner.style.setProperty('color', isDarkBanner ? '#FFFFFF' : '#1E1D1B', 'important');
      bannerHex.textContent = hex;
      bannerRgb.textContent = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

      hCtl.rng.value = String(Math.round(curH));
      hCtl.valEl.textContent = `${Math.round(curH)}°`;
      sCtl.rng.value = String(Math.round(curS));
      sCtl.valEl.textContent = `${Math.round(curS)}%`;
      lCtl.rng.value = String(Math.round(curL));
      lCtl.valEl.textContent = `${Math.round(curL)}%`;

      const sLow = hslToHex(curH, 0, clamp(curL, 18, 78));
      const sHigh = hslToHex(curH, 100, clamp(curL, 28, 60));
      sCtl.rng.style.setProperty('background', `linear-gradient(to right, ${sLow}, ${sHigh})`, 'important');

      const lMid = hslToHex(curH, curS, 50);
      lCtl.rng.style.setProperty('background', `linear-gradient(to right, #000000 0%, ${lMid} 50%, #FFFFFF 100%)`, 'important');

      if (!opts.skipHex && doc.activeElement !== hexIn) hexIn.value = hex;
      if (!opts.skipRgb) {
        if (doc.activeElement !== rIn) rIn.value = String(rgb.r);
        if (doc.activeElement !== gIn) gIn.value = String(rgb.g);
        if (doc.activeElement !== bIn) bIn.value = String(rgb.b);
      }
    };

    const setHsl = (hVal, sVal, lVal, trigger = false) => {
      curH = clamp(Math.round(hVal), 0, 360);
      curS = clamp(Math.round(sVal), 0, 100);
      curL = clamp(Math.round(lVal), 0, 100);
      render();
      if (trigger) emitChange();
    };

    const setHex = (hex, trigger = false) => {
      const parsed = parseAnyColorToHex(hex);
      if (!parsed) return false;
      const hsl = hexToHsl(parsed);
      if (hsl.s > 0) curH = hsl.h;
      curS = hsl.s;
      curL = hsl.l;
      render();
      if (trigger) emitChange();
      return true;
    };

    hCtl.rng.addEventListener('input', () => { curH = Number(hCtl.rng.value); render(); emitChange(); });
    sCtl.rng.addEventListener('input', () => { curS = Number(sCtl.rng.value); render(); emitChange(); });
    lCtl.rng.addEventListener('input', () => { curL = Number(lCtl.rng.value); render(); emitChange(); });

    [hexIn, rIn, gIn, bIn, pasteIn].forEach((el) => el.addEventListener('keydown', (e) => e.stopPropagation()));

    hexIn.addEventListener('input', () => {
      const parsed = parseAnyColorToHex(hexIn.value);
      if (!parsed) return;
      const hsl = hexToHsl(parsed);
      if (hsl.s > 0) curH = hsl.h;
      curS = hsl.s;
      curL = hsl.l;
      render({ skipHex: true });
      emitChange();
    });

    const onRgbChange = () => {
      const r = parseInt(rIn.value, 10);
      const g = parseInt(gIn.value, 10);
      const b = parseInt(bIn.value, 10);
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return;
      const hex = rgbToHex(clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255));
      const hsl = hexToHsl(hex);
      if (hsl.s > 0) curH = hsl.h;
      curS = hsl.s;
      curL = hsl.l;
      render({ skipRgb: true });
      emitChange();
    };
    [rIn, gIn, bIn].forEach((el) => el.addEventListener('input', onRgbChange));

    pasteIn.addEventListener('input', () => {
      const parsed = parseAnyColorToHex(pasteIn.value);
      if (!parsed) return;
      const hsl = hexToHsl(parsed);
      if (hsl.s > 0) curH = hsl.h;
      curS = hsl.s;
      curL = hsl.l;
      render();
      emitChange();
      pasteIn.value = '';
    });

    render();
    return { el: root, setHsl, setHex, getHex: () => hslToHex(curH, curS, curL) };
  }

  // [Modularized -> modules/palette.js]


  let isSyncingThemeScripts = false;
  const MENU_BARS_ICON = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>`;

  function isTavernPreloaderVisible() {
    try {
      const pre = doc.getElementById('preloader') || doc.querySelector('.preloader');
      if (!pre) return false;
      const cs = win.getComputedStyle(pre);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
    } catch (_) {
      return false;
    }
  }

  let _drawerSmoothTimer = null;
  function pulseDrawerSmoothResize() {
    const drawer = UI.drawer || doc.getElementById(DRAWER_ID);
    if (!drawer) return;
    drawer.classList.add('is-resizing-smooth');
    clearTimeout(_drawerSmoothTimer);
    _drawerSmoothTimer = win.setTimeout(() => {
      drawer.classList.remove('is-resizing-smooth');
    }, 260);
  }

  function applyDrawerWidth(smooth = false) {
    const drawer = UI.drawer || doc.getElementById(DRAWER_ID);
    if (!drawer) return;
    if (smooth) pulseDrawerSmoothResize();
    else drawer.classList.remove('is-resizing-smooth');
    const w = Number(STATE.drawerWidth) || 0;
    if (w >= 250 && w <= 680) {
      const vpW = (win.visualViewport && win.visualViewport.width) || win.innerWidth || doc.documentElement.clientWidth || 360;
      const pxW = Math.min(w, Math.round(vpW * 0.94));
      drawer.style.setProperty('width', `${pxW}px`, 'important');
      drawer.style.setProperty('max-width', '94vw', 'important');
    } else {
      drawer.style.removeProperty('width');
      drawer.style.removeProperty('max-width');
    }
  }

  function applyDrawerHeight(smooth = false) {
    const drawer = UI.drawer || doc.getElementById(DRAWER_ID);
    if (!drawer) return;
    if (smooth) pulseDrawerSmoothResize();
    else drawer.classList.remove('is-resizing-smooth');
    const hVal = Number(STATE.drawerHeight) || 0;
    if (hVal >= 50 && hVal < 100) {
      const vpH = (win.visualViewport && win.visualViewport.height) || win.innerHeight || doc.documentElement.clientHeight || 720;
      const pxH = Math.min(vpH, Math.max(360, Math.round(vpH * (hVal / 100))));
      const pxTop = Math.max(0, Math.round((vpH - pxH) / 2));
      drawer.style.setProperty('height', `${pxH}px`, 'important');
      drawer.style.setProperty('min-height', '360px', 'important');
      drawer.style.setProperty('top', `${pxTop}px`, 'important');
      drawer.style.setProperty('bottom', 'auto', 'important');
    } else {
      drawer.style.removeProperty('height');
      drawer.style.removeProperty('min-height');
      drawer.style.removeProperty('top');
      drawer.style.removeProperty('bottom');
    }
  }

  let _activeCustomSelect = null;
  function closeAllCustomSelects() {
    if (!_activeCustomSelect) return;
    const cur = _activeCustomSelect;
    _activeCustomSelect = null;
    try {
      if (cur.portal && cur.portal.parentNode) cur.portal.remove();
      if (cur.trigger) cur.trigger.classList.remove('is-open');
      if (cur.onClose) cur.onClose();
    } catch (_) {}
  }

  function createCustomSelect({ options = [], value = '', onChange, searchable = 'auto', searchPlaceholder = '搜索选项…' }) {
    let curVal = String(value ?? '');
    const opts = Array.isArray(options) ? options : [];
    const getLabel = (v) => {
      const hit = opts.find((o) => String(o.value) === String(v));
      return hit ? hit.label : String(v || '');
    };

    const trigger = h('button', 'usb-csel-trigger');
    trigger.type = 'button';
    const labelEl = h('span', 'usb-csel-label', getLabel(curVal));
    const caretEl = h('span', 'usb-csel-caret', '▾');
    trigger.append(labelEl, caretEl);

    const openMenu = () => {
      const wasSame = _activeCustomSelect && _activeCustomSelect.trigger === trigger;
      closeAllStripPopovers('');
      closeAllCustomSelects();
      if (wasSame) return;

      const host = UI.drawer || doc.body;
      const portal = h('div', 'usb-csel-portal');
      portal.addEventListener('click', (e) => e.stopPropagation());

      const needSearch = searchable === true || (searchable === 'auto' && opts.length > 8);
      let kw = '';
      const listEl = h('div', 'usb-csel-list');

      const renderItems = () => {
        listEl.textContent = '';
        const q = kw.trim().toLowerCase();
        const filtered = q ? opts.filter((o) => String(o.label || '').toLowerCase().includes(q)) : opts;
        if (!filtered.length) {
          listEl.append(h('div', 'dlb-empty', '无匹配选项'));
          return;
        }
        filtered.forEach((opt) => {
          const isSel = String(opt.value) === curVal;
          const itemBtn = h('button', 'usb-csel-item' + (isSel ? ' is-selected' : ''));
          itemBtn.type = 'button';
          itemBtn.append(h('span', null, opt.label));
          if (isSel) itemBtn.append(h('span', null, '✓'));
          itemBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextV = String(opt.value);
            if (nextV !== curVal) {
              curVal = nextV;
              labelEl.textContent = opt.label;
              if (typeof onChange === 'function') onChange(curVal);
            }
            closeAllCustomSelects();
          });
          listEl.append(itemBtn);
        });
      };

      let searchIn = null;
      if (needSearch) {
        searchIn = h('input', 'usb-csel-search');
        searchIn.type = 'search';
        searchIn.placeholder = searchPlaceholder;
        searchIn.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Escape') closeAllCustomSelects();
        });
        searchIn.addEventListener('input', () => {
          kw = searchIn.value;
          renderItems();
        });
        portal.append(searchIn);
      }

      renderItems();
      portal.append(listEl);
      host.append(portal);

      const rect = trigger.getBoundingClientRect();
      const vw = win.innerWidth || doc.documentElement.clientWidth || 360;
      const vh = win.innerHeight || doc.documentElement.clientHeight || 640;
      const menuW = Math.min(Math.max(rect.width, 148), vw - 16);
      const left = Math.max(8, Math.min(rect.left, vw - menuW - 8));
      portal.style.width = `${menuW}px`;
      portal.style.left = `${left}px`;

      const estH = Math.min(portal.offsetHeight || 220, 260);
      const spaceBelow = vh - rect.bottom - 10;
      if (spaceBelow >= estH || spaceBelow >= rect.top) {
        portal.style.top = `${Math.min(vh - 48, rect.bottom + 4)}px`;
      } else {
        portal.style.top = `${Math.max(8, rect.top - estH - 4)}px`;
      }

      trigger.classList.add('is-open');
      const openedAt = Date.now();
      const onScrollClose = (ev) => {
        if (Date.now() - openedAt < 400) return;
        if (portal.contains(ev.target)) return;
        if (searchIn && doc.activeElement === searchIn) return;
        if (ev.target === win || ev.target === doc || ev.target === doc.documentElement || ev.target === doc.body) return;
        closeAllCustomSelects();
      };
      win.addEventListener('scroll', onScrollClose, true);
      _activeCustomSelect = {
        trigger,
        portal,
        onClose: () => win.removeEventListener('scroll', onScrollClose, true),
      };
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openMenu();
    });

    return {
      el: trigger,
      getValue: () => curVal,
      setValue: (v) => {
        curVal = String(v ?? '');
        labelEl.textContent = getLabel(curVal);
      },
    };
  }

  function findScrollableAncestor(el) {
    let cur = el;
    while (cur && cur !== doc.body && cur !== doc.documentElement) {
      try {
        const cs = win.getComputedStyle(cur);
        const oy = cs && cs.overflowY;
        if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
      } catch (_) {}
      cur = cur.parentElement;
    }
    return (el && el.closest && el.closest('.dlb-pane')) || el || null;
  }

  function startListDragSession({
    ev,
    containerEl,
    itemEl,
    ghostText = '',
    itemSelector,
    headerSelector = '',
    onDrop,
  }) {
    if (!ev || !containerEl || !itemEl) return;
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();

    const scrollEl = findScrollableAncestor(containerEl);
    itemEl.classList.add('is-pr-dragging');

    let ghostEl = null;
    if (ghostText) {
      ghostEl = h('div', 'usb-drag-ghost', ghostText);
      ghostEl.style.left = `${ev.clientX}px`;
      ghostEl.style.top = `${ev.clientY}px`;
      (UI.drawer || doc.body).append(ghostEl);
    }

    let lastX = ev.clientX;
    let lastY = ev.clientY;
    let dropEl = null;
    let dropType = '';
    let dropPos = 'before';
    let rafId = 0;
    let active = true;

    const clearIndicators = () => {
      if (dropEl) {
        dropEl.classList.remove('is-pr-drop-before', 'is-pr-drop-after', 'is-pr-drop-into');
        dropEl = null;
        dropType = '';
      }
    };

    const updateHitTarget = (x, y) => {
      let hit = null;
      if (itemSelector) {
        const items = Array.from(containerEl.querySelectorAll(itemSelector));
        for (const el of items) {
          if (el === itemEl) continue;
          const rect = el.getBoundingClientRect();
          if (rect.height <= 0) continue;
          if (y >= rect.top && y <= rect.bottom && x >= rect.left - 48 && x <= rect.right + 48) {
            hit = { el, type: 'item', pos: y < rect.top + rect.height / 2 ? 'before' : 'after' };
            break;
          }
        }
      }
      if (!hit && headerSelector) {
        const hdrs = Array.from(containerEl.querySelectorAll(headerSelector));
        for (const el of hdrs) {
          const rect = el.getBoundingClientRect();
          if (rect.height <= 0) continue;
          if (y >= rect.top && y <= rect.bottom && x >= rect.left - 48 && x <= rect.right + 48) {
            hit = { el, type: 'header', pos: 'into' };
            break;
          }
        }
      }
      if (hit && hit.el === dropEl && hit.type === dropType && hit.pos === dropPos) return;
      clearIndicators();
      if (hit) {
        dropEl = hit.el;
        dropType = hit.type;
        dropPos = hit.pos;
        if (dropType === 'header') dropEl.classList.add('is-pr-drop-into');
        else dropEl.classList.add(dropPos === 'before' ? 'is-pr-drop-before' : 'is-pr-drop-after');
      }
    };

    const tickAutoScroll = () => {
      if (!active) return;
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2) {
        const sRect = scrollEl.getBoundingClientRect();
        const edge = Math.min(72, Math.max(48, sRect.height * 0.16));
        let delta = 0;
        if (lastY < sRect.top + edge && scrollEl.scrollTop > 0) {
          const ratio = Math.min(1, Math.max(0, (sRect.top + edge - lastY) / edge));
          delta = -Math.ceil(4 + ratio * 16);
        } else if (lastY > sRect.bottom - edge && scrollEl.scrollTop + scrollEl.clientHeight < scrollEl.scrollHeight - 1) {
          const ratio = Math.min(1, Math.max(0, (lastY - (sRect.bottom - edge)) / edge));
          delta = Math.ceil(4 + ratio * 16);
        }
        if (delta !== 0) {
          const prev = scrollEl.scrollTop;
          scrollEl.scrollTop = prev + delta;
          if (scrollEl.scrollTop !== prev) {
            updateHitTarget(lastX, lastY);
          }
        }
      }
      rafId = win.requestAnimationFrame(tickAutoScroll);
    };

    const onMove = (me) => {
      if (!active) return;
      lastX = me.clientX;
      lastY = me.clientY;
      if (ghostEl) {
        ghostEl.style.left = `${lastX}px`;
        ghostEl.style.top = `${lastY}px`;
      }
      updateHitTarget(lastX, lastY);
    };

    const onTouchMovePrevent = (te) => {
      if (active && te.cancelable) te.preventDefault();
    };

    const cleanup = () => {
      active = false;
      if (rafId) {
        win.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      win.removeEventListener('pointermove', onMove, true);
      win.removeEventListener('pointerup', onUp, true);
      win.removeEventListener('pointercancel', onUp, true);
      win.removeEventListener('touchmove', onTouchMovePrevent, true);
      itemEl.classList.remove('is-pr-dragging');
      if (ghostEl && ghostEl.parentNode) ghostEl.remove();
      clearIndicators();
    };

    const onUp = () => {
      const finalEl = dropEl;
      const finalType = dropType;
      const finalPos = dropPos;
      const savedScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      cleanup();
      if (!finalEl || typeof onDrop !== 'function') return;
      const changed = onDrop({ el: finalEl, type: finalType, pos: finalPos });
      if (changed && scrollEl) {
        win.requestAnimationFrame(() => {
          try { scrollEl.scrollTop = savedScrollTop; } catch (_) {}
        });
      }
    };

    win.addEventListener('pointermove', onMove, true);
    win.addEventListener('pointerup', onUp, true);
    win.addEventListener('pointercancel', onUp, true);
    win.addEventListener('touchmove', onTouchMovePrevent, { capture: true, passive: false });
    rafId = win.requestAnimationFrame(tickAutoScroll);
  }

  const EXT_STRIP_POPOVERS = new Map();
  function registerStripPopover(key, btn, pop) {
    if (!key) return;
    if (!btn || !pop) EXT_STRIP_POPOVERS.delete(key);
    else EXT_STRIP_POPOVERS.set(key, [btn, pop]);
  }

  function closeAllStripPopovers(exceptKey = '') {
    closeAllCustomSelects();
    const map = [];
    for (const [k, pair] of EXT_STRIP_POPOVERS.entries()) {
      if (pair) map.push([k, pair[0], pair[1]]);
    }
    map.forEach(([key, btn, pop]) => {
      const open = Boolean(exceptKey && key === exceptKey);
      if (btn) btn.classList.toggle('is-open', open);
      if (pop) pop.classList.toggle('is-open', open);
    });
    STATE.openStripPopover = exceptKey || '';
  }

  function toggleStripPopover(key) {
    if (STATE.openStripPopover === key) {
      closeAllStripPopovers('');
    } else {
      closeAllStripPopovers(key);
    }
  }

  function populateStripPopover(popEl, items, activeKey, onPick) {
    if (!popEl) return;
    const menuBtn = popEl.parentElement && popEl.parentElement.querySelector('.usb-hscroll-menu-btn');
    if (menuBtn) {
      const hasMenuChoices = Array.isArray(items) && items.length > 1;
      menuBtn.style.display = hasMenuChoices ? '' : 'none';
      if (!hasMenuChoices) {
        menuBtn.classList.remove('is-open');
        popEl.classList.remove('is-open');
      }
    }
    popEl.textContent = '';
    if (!items.length) {
      popEl.append(h('div', 'dlb-empty', '暂无可选项'));
      return;
    }
    const frag = doc.createDocumentFragment();
    items.forEach((it) => {
      const isSel = it.key === activeKey;
      const btn = h('button', 'usb-bind-dd-item' + (isSel ? ' is-selected' : ''));
      btn.type = 'button';
      const nameEl = h('span', 'usb-bind-dd-name', it.label);
      nameEl.title = it.label;
      btn.append(nameEl);
      if (it.badge) {
        btn.append(h('span', 'dlb-pill' + (isSel ? ' is-dark' : ''), it.badge));
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllStripPopovers('');
        onPick(it.key);
      });
      frag.append(btn);
    });
    popEl.append(frag);
  }

  function callScriptApi(fnName, ...args) {
    if (typeof window[fnName] === 'function') return window[fnName](...args);
    if (window.TavernHelper && typeof window.TavernHelper[fnName] === 'function') return window.TavernHelper[fnName](...args);
    if (win && win.TavernHelper && typeof win.TavernHelper[fnName] === 'function') return win.TavernHelper[fnName](...args);
    if (win && typeof win[fnName] === 'function') return win[fnName](...args);
    throw new Error(`未找到酒馆助手脚本 API: ${fnName}`);
  }

  function hasScriptApi(fnName) {
    return (
      typeof window[fnName] === 'function' ||
      Boolean(window.TavernHelper && typeof window.TavernHelper[fnName] === 'function') ||
      Boolean(win && win.TavernHelper && typeof win.TavernHelper[fnName] === 'function') ||
      Boolean(win && typeof win[fnName] === 'function')
    );
  }

  function getRawCurrentThemeName() {
    try {
      const c = ctx();
      if (c && c.powerUserSettings && typeof c.powerUserSettings.theme === 'string' && c.powerUserSettings.theme.trim()) {
        return c.powerUserSettings.theme.trim();
      }
      const th = doc.querySelector('#themes') || doc.querySelector('#theme');
      if (th && typeof th.value === 'string' && th.value.trim()) return th.value.trim();
    } catch (_) {}
    return '';
  }

  function getInstalledThemeNames() {
    const out = [];
    const seen = new Set();
    const push = (name) => {
      const s = String(name || '').trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      out.push(s);
    };
    try {
      const th = doc.querySelector('#themes') || doc.querySelector('#theme');
      if (th && th.options) {
        for (const opt of Array.from(th.options)) {
          push(opt.value || opt.textContent);
        }
      }
    } catch (_) {}
    push(getRawCurrentThemeName());
    return out;
  }

  function switchSillyTavernTheme(themeName) {
    const target = String(themeName || '').trim();
    if (!target) return false;
    const th = doc.querySelector('#themes') || doc.querySelector('#theme');
    if (!th) {
      toast('未找到酒馆主题选择器 (#themes)', 'warning');
      return false;
    }
    const opts = Array.from(th.options || []);
    const matched = opts.find((o) => String(o.value || '').trim() === target);
    if (!matched) {
      toast(`酒馆中未找到主题「${target}」`, 'warning');
      return false;
    }
    if (th.value === matched.value && getRawCurrentThemeName() === target) {
      toast(`当前已在使用「${target}」`, 'info');
      return true;
    }
    try {
      const EventCtor = (win && typeof win.Event === 'function') ? win.Event : Event;
      th.value = matched.value;
      matched.selected = true;
      th.dispatchEvent(new EventCtor('change', { bubbles: true, cancelable: true }));
      return true;
    } catch (_) {
      toast('切换主题失败', 'warning');
      return false;
    }
  }

  function getSelfScriptIdentifiers() {
    const ids = new Set([SELF_SCRIPT_ID]);
    const names = new Set([SCRIPT_BUTTON_NAME]);
    try {
      if (typeof getScriptId === 'function') {
        const sid = getScriptId();
        if (sid) ids.add(String(sid));
      }
    } catch (_) {}
    try {
      if (typeof getScriptName === 'function') {
        const sname = getScriptName();
        if (sname) names.add(String(sname));
      }
    } catch (_) {}
    return { ids, names };
  }

  function isSelfScriptItem(item) {
    if (!item || item.type !== 'script') return false;
    const { ids, names } = getSelfScriptIdentifiers();
    if (item.id && ids.has(String(item.id))) return true;
    if (item.name && names.has(String(item.name))) return true;
    return false;
  }

  function normalizeThemeBindings(raw) {
    const out = {
      autoSync: true,
      disableOnUnbound: true,
      map: {},
    };
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.autoSync === 'boolean') out.autoSync = raw.autoSync;
    if (typeof raw.disableOnUnbound === 'boolean') out.disableOnUnbound = raw.disableOnUnbound;
    const rawMap = raw.map && typeof raw.map === 'object' ? raw.map : {};
    const { ids: selfIds } = getSelfScriptIdentifiers();
    for (const [themeKey, list] of Object.entries(rawMap)) {
      const tk = String(themeKey || '').trim();
      if (!tk || !Array.isArray(list)) continue;
      const clean = [...new Set(list.map((x) => String(x || '').trim()).filter((id) => id && !selfIds.has(id)))];
      if (clean.length) out.map[tk] = clean;
    }
    return out;
  }

  async function persistThemeBindings() {
    STATE.themeBindings = normalizeThemeBindings(STATE.themeBindings);
    await IDB.set(STORAGE_KEY_BINDINGS, {
      autoSync: STATE.themeBindings.autoSync,
      disableOnUnbound: STATE.themeBindings.disableOnUnbound,
      map: STATE.themeBindings.map,
      updatedAt: Date.now(),
    });
  }

  function getControlledScriptIds(bindingsObj) {
    const tb = bindingsObj || STATE.themeBindings;
    const set = new Set();
    const { ids: selfIds } = getSelfScriptIdentifiers();
    if (!tb || !tb.map) return set;
    for (const list of Object.values(tb.map)) {
      if (!Array.isArray(list)) continue;
      list.forEach((id) => {
        const s = String(id || '').trim();
        if (s && !selfIds.has(s)) set.add(s);
      });
    }
    return set;
  }

  function readGlobalScriptCatalog(options = {}) {
    const { includeSelf = false, includeEmptyFolders = false } = options || {};
    if (!hasScriptApi('getScriptTrees')) {
      return { available: false, groups: [], allScripts: [] };
    }
    try {
      const trees = callScriptApi('getScriptTrees', { type: 'global' }) || [];
      const rootScripts = [];
      const folderGroups = [];
      const allScripts = [];

      trees.forEach((node, fIdx) => {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'script') {
          const isSelf = isSelfScriptItem(node);
          if (isSelf && !includeSelf) return;
          const rec = {
            id: String(node.id || ''),
            name: String(node.name || '未命名脚本'),
            content: typeof node.content === 'string' ? node.content : '',
            info: typeof node.info === 'string' ? node.info : '',
            enabled: Boolean(node.enabled),
            effectiveEnabled: Boolean(node.enabled),
            isSelf,
            folderId: '',
            folderName: '',
            folderEnabled: true,
          };
          if (rec.id) {
            rootScripts.push(rec);
            allScripts.push(rec);
          }
        } else if (node.type === 'folder' && Array.isArray(node.scripts)) {
          const fItems = [];
          const fEnabled = node.enabled !== false;
          const fId = String(node.id || `folder_${fIdx}_${node.name || ''}`);
          let hasSelfInFolder = false;
          node.scripts.forEach((sc) => {
            if (!sc || sc.type !== 'script') return;
            const isSelf = isSelfScriptItem(sc);
            if (isSelf) hasSelfInFolder = true;
            if (isSelf && !includeSelf) return;
            const rec = {
              id: String(sc.id || ''),
              name: String(sc.name || '未命名脚本'),
              content: typeof sc.content === 'string' ? sc.content : '',
              info: typeof sc.info === 'string' ? sc.info : '',
              enabled: Boolean(sc.enabled),
              effectiveEnabled: Boolean(sc.enabled) && fEnabled,
              isSelf,
              folderId: fId,
              folderName: String(node.name || '未命名文件夹'),
              folderEnabled: fEnabled,
            };
            if (rec.id) {
              fItems.push(rec);
              allScripts.push(rec);
            }
          });
          if (fItems.length || includeEmptyFolders) {
            folderGroups.push({
              id: fId,
              rawId: String(node.id || ''),
              name: String(node.name || '未命名文件夹'),
              isFolder: true,
              folderEnabled: fEnabled,
              hasSelf: hasSelfInFolder,
              scripts: fItems,
            });
          }
        }
      });

      const groups = [];
      if (rootScripts.length) {
        groups.push({
          id: '__root__',
          rawId: '',
          name: '全局根目录脚本',
          isFolder: false,
          folderEnabled: true,
          hasSelf: rootScripts.some((s) => s.isSelf),
          scripts: rootScripts,
        });
      }
      groups.push(...folderGroups);
      return { available: true, groups, allScripts };
    } catch (_) {
      return { available: false, groups: [], allScripts: [] };
    }
  }


  function pruneStaleThemeBindings(tb, catalog) {
    if (!tb || !tb.map || typeof tb.map !== 'object') return false;
    if (!catalog || !catalog.available) return false;
    const validIds = new Set((catalog.allScripts || []).map((s) => String(s.id || '')).filter(Boolean));
    let changed = false;
    for (const themeKey of Object.keys(tb.map)) {
      const arr = Array.isArray(tb.map[themeKey]) ? tb.map[themeKey] : [];
      const kept = arr.filter((id) => validIds.has(String(id || '')));
      if (kept.length !== arr.length) {
        changed = true;
        if (kept.length > 0) tb.map[themeKey] = kept;
        else delete tb.map[themeKey];
      }
    }
    if (changed) {
      STATE.themeBindings = tb;
      persistThemeBindings();
    }
    return changed;
  }

  function syncBoundScriptsForTheme(themeName, options = {}) {
    const { silent = false, force = false } = options || {};
    if (isSyncingThemeScripts) return { changed: false, enabledCount: 0, disabledCount: 0 };
    if (!hasScriptApi('getScriptTrees') || !hasScriptApi('updateScriptTreesWith')) {
      if (!silent) toast('当前环境未检测到酒馆助手脚本管理 API', 'warning');
      return { changed: false, enabledCount: 0, disabledCount: 0 };
    }

    const tb = normalizeThemeBindings(STATE.themeBindings);
    const liveCat = readGlobalScriptCatalog({ includeSelf: false });
    pruneStaleThemeBindings(tb, liveCat);
    if (!force && !tb.autoSync) return { changed: false, enabledCount: 0, disabledCount: 0 };

    const controlledIds = getControlledScriptIds(tb);
    if (!controlledIds.size) {
      if (!silent && force) toast('还没有为任何美化绑定脚本', 'info');
      return { changed: false, enabledCount: 0, disabledCount: 0 };
    }

    const curTheme = String(themeName || getRawCurrentThemeName() || '').trim();
    const targetIds = new Set(Array.isArray(tb.map[curTheme]) ? tb.map[curTheme] : []);
    if (!targetIds.size && !tb.disableOnUnbound) {
      if (!silent && force) toast(`「${curTheme || '当前美化'}」未绑定脚本，已保持现状`, 'info');
      return { changed: false, enabledCount: 0, disabledCount: 0 };
    }

    const currentTrees = callScriptApi('getScriptTrees', { type: 'global' }) || [];
    let needsChange = false;
    const inspectList = (list, folderDisabled) => {
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        if (item.type === 'script') {
          if (isSelfScriptItem(item)) continue;
          const sid = String(item.id || '');
          if (!controlledIds.has(sid)) continue;
          const want = targetIds.has(sid);
          if (Boolean(item.enabled) !== want) {
            needsChange = true;
            return;
          }
          if (want && folderDisabled) {
            needsChange = true;
            return;
          }
        } else if (item.type === 'folder' && Array.isArray(item.scripts)) {
          inspectList(item.scripts, item.enabled === false);
          if (needsChange) return;
        }
      }
    };
    inspectList(currentTrees, false);

    if (!needsChange) {
      if (!silent && force) toast(`「${curTheme || '当前美化'}」绑定脚本已是最新状态`, 'info');
      return { changed: false, enabledCount: 0, disabledCount: 0 };
    }

    let enabledCount = 0;
    let disabledCount = 0;
    isSyncingThemeScripts = true;
    try {
      callScriptApi(
        'updateScriptTreesWith',
        (trees) => {
          if (!Array.isArray(trees)) return trees;
          trees.forEach((node) => {
            if (!node || typeof node !== 'object') return;
            if (node.type === 'script') {
              if (isSelfScriptItem(node)) return;
              const sid = String(node.id || '');
              if (!controlledIds.has(sid)) return;
              const want = targetIds.has(sid);
              if (Boolean(node.enabled) !== want) {
                node.enabled = want;
                if (want) enabledCount++;
                else disabledCount++;
              }
            } else if (node.type === 'folder' && Array.isArray(node.scripts)) {
              let hasWantInFolder = false;
              node.scripts.forEach((sc) => {
                if (!sc || sc.type !== 'script' || isSelfScriptItem(sc)) return;
                const sid = String(sc.id || '');
                if (!controlledIds.has(sid)) return;
                const want = targetIds.has(sid);
                if (want) hasWantInFolder = true;
                if (Boolean(sc.enabled) !== want) {
                  sc.enabled = want;
                  if (want) enabledCount++;
                  else disabledCount++;
                }
              });
              if (hasWantInFolder && node.enabled === false) {
                node.enabled = true;
              }
            }
          });
          return trees;
        },
        { type: 'global' }
      );
    } catch (err) {
      if (!silent) toast(`同步脚本失败：${err && err.message ? err.message : err}`, 'warning');
      return { changed: false, enabledCount: 0, disabledCount: 0 };
    } finally {
      win.setTimeout(() => { isSyncingThemeScripts = false; }, 160);
    }

    if (!silent && (enabledCount > 0 || disabledCount > 0)) {
      const parts = [];
      if (enabledCount > 0) parts.push(`开启 ${enabledCount} 个`);
      if (disabledCount > 0) parts.push(`关闭 ${disabledCount} 个`);
      toast(`已随美化「${curTheme || '当前主题'}」${parts.join('、')}脚本`, 'success');
    }
    return { changed: enabledCount > 0 || disabledCount > 0, enabledCount, disabledCount };
  }

  // [Modularized -> modules/bind.js (part 1)]



  function normalizeThemeGroupsData(raw) {
    const out = { groups: [], map: {} };
    if (!raw || typeof raw !== 'object') return out;
    const seen = new Set();
    if (Array.isArray(raw.groups)) {
      raw.groups.forEach((g) => {
        const name = String(g || '').trim();
        if (name && !seen.has(name)) {
          seen.add(name);
          out.groups.push(name);
        }
      });
    }
    if (raw.map && typeof raw.map === 'object') {
      for (const [themeName, grpName] of Object.entries(raw.map)) {
        const tn = String(themeName || '').trim();
        const gn = String(grpName || '').trim();
        if (tn && gn) {
          out.map[tn] = gn;
          if (!seen.has(gn)) {
            seen.add(gn);
            out.groups.push(gn);
          }
        }
      }
    }
    return out;
  }

  async function persistThemeGroupsData() {
    STATE.themeGroupsData = normalizeThemeGroupsData(STATE.themeGroupsData);
    await IDB.set(STORAGE_KEY_THEME_GROUPS, STATE.themeGroupsData);
  }

  // [Modularized -> modules/themes.js]


  // [Modularized -> modules/bind.js (part 2)]


  // [Modularized -> modules/scripts.js (part 1)]

  function closeScriptFullscreenEditor() {
    const prev = doc.getElementById('usb-script-fs');
    if (prev) prev.remove();
  }

  // [Modularized -> modules/scripts.js (part 2)]


  function getPresetSelectEl() {
    return (
      doc.querySelector('#settings_preset_openai') ||
      doc.querySelector('#settings_preset_textgenerationwebui') ||
      doc.querySelector('select[id^="settings_preset_"]')
    );
  }

  const API_SOURCES = [
    { value: 'custom', label: '自定义 (OpenAI 兼容)', short: '自定义', secretKey: 'api_key_custom', keySel: '#api_key_custom', modelSel: '#custom_model_id', modelField: 'custom_model_id' },
    { value: 'makersuite', label: 'Google AI Studio (Gemini)', short: 'Gemini', secretKey: 'api_key_makersuite', keySel: '#api_key_makersuite', modelSel: '#model_google_select', modelField: 'google_model' },
    { value: 'claude', label: 'Claude (Anthropic)', short: 'Claude', secretKey: 'api_key_claude', keySel: '#api_key_claude', modelSel: '#model_claude_select', modelField: 'claude_model' },
    { value: 'openai', label: 'OpenAI', short: 'OpenAI', secretKey: 'api_key_openai', keySel: '#api_key_openai', modelSel: '#model_openai_select', modelField: 'openai_model' },
    { value: 'openrouter', label: 'OpenRouter', short: 'OpenRouter', secretKey: 'api_key_openrouter', keySel: '#api_key_openrouter', modelSel: '#model_openrouter_select', modelField: 'openrouter_model' },
    { value: 'deepseek', label: 'DeepSeek', short: 'DeepSeek', secretKey: 'api_key_deepseek', keySel: '#api_key_deepseek', modelSel: '#model_deepseek_select', modelField: 'deepseek_model' },
    { value: 'xai', label: 'xAI (Grok)', short: 'xAI', secretKey: 'api_key_xai', keySel: '#api_key_xai', modelSel: '#model_xai_select', modelField: 'xai_model' },
    { value: 'mistralai', label: 'Mistral AI', short: 'Mistral', secretKey: 'api_key_mistralai', keySel: '#api_key_mistralai', modelSel: '#model_mistralai_select', modelField: 'mistralai_model' },
    { value: 'vertexai', label: 'Google Vertex AI', short: 'Vertex', secretKey: 'api_key_vertexai', keySel: '#api_key_vertexai', modelSel: '#model_vertexai_select', modelField: 'vertexai_model' },
  ];
  const API_QUICK_GROUPS = ['Gemini', 'Claude', 'OpenAI', 'DeepSeek', 'OpenRouter', '其他'];

  function getApiSourceMeta(src) {
    return API_SOURCES.find((s) => s.value === src) || {
      value: src || 'custom',
      label: src || '自定义',
      short: src || 'API',
      secretKey: 'api_key_custom',
      keySel: '#api_key_custom',
      modelSel: '#custom_model_id',
      modelField: 'custom_model_id',
    };
  }

  function inferApiGroupFromInfo(source, model, name) {
    const text = `${source || ''} ${model || ''} ${name || ''}`.toLowerCase();
    if (/gemini|makersuite|vertex/.test(text)) return 'Gemini';
    if (/claude|anthropic|sonnet|opus|haiku/.test(text)) return 'Claude';
    if (/deepseek/.test(text)) return 'DeepSeek';
    if (/openrouter/.test(text)) return 'OpenRouter';
    if (/gpt|openai|o1-|o3-|o4-/.test(text)) return 'OpenAI';
    return '其他';
  }

  function normalizeApiVault(arr) {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && typeof x === 'object')
      .map((x, idx) => ({
        id: String(x.id || `api_${Date.now()}_${idx}`),
        name: String(x.name || x.model || `API 配置 ${idx + 1}`).trim(),
        group: String(x.group || inferApiGroupFromInfo(x.source, x.model, x.name)).trim() || '其他',
        source: String(x.source || 'custom').trim(),
        url: String(x.url || '').trim(),
        apiKey: String(x.apiKey || '').trim(),
        model: String(x.model || '').trim(),
        note: String(x.note || '').trim(),
        updatedAt: Number(x.updatedAt) || Date.now(),
      }));
  }

  function normalizeApiGroups(groupsArr, vaultArr = []) {
    const out = [];
    const seen = new Set();
    const pushG = (raw) => {
      const n = String(raw || '').trim();
      if (!n || n === 'ALL' || n === '__native__' || seen.has(n)) return;
      seen.add(n);
      out.push(n);
    };
    if (Array.isArray(groupsArr)) groupsArr.forEach(pushG);
    if (Array.isArray(vaultArr)) vaultArr.forEach((x) => pushG(x && x.group));
    return out;
  }

  function getAllApiCustomGroups() {
    return normalizeApiGroups(STATE.apiGroups, STATE.apiVault);
  }

  async function persistApiVault() {
    try {
      STATE.apiGroups = normalizeApiGroups(STATE.apiGroups, STATE.apiVault);
      await IDB.set(STORAGE_KEY_API_VAULT, {
        apis: STATE.apiVault,
        groups: STATE.apiGroups,
      });
    } catch (_) {}
  }

  // [Modularized -> modules/api.js]

  function getLoadedPresetNameSafe() {
    try {
      if (hasScriptApi('getLoadedPresetName')) {
        const n = callScriptApi('getLoadedPresetName');
        if (typeof n === 'string' && n.trim() && n.trim() !== 'in_use') return n.trim();
      }
    } catch (_) {}
    try {
      const c = ctx();
      if (c && typeof c.getPresetManager === 'function') {
        const pm = c.getPresetManager('openai') || c.getPresetManager();
        if (pm && typeof pm.getSelectedPresetName === 'function') {
          const n = pm.getSelectedPresetName();
          if (typeof n === 'string' && n.trim()) return n.trim();
        }
      }
    } catch (_) {}
    try {
      const sel = getPresetSelectEl();
      if (sel && sel.selectedOptions && sel.selectedOptions[0]) {
        return String(sel.selectedOptions[0].textContent || sel.value || '').trim();
      }
    } catch (_) {}
    return '';
  }

  // [Modularized -> modules/preset.js]

  function formatDateTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function serializeReplacementsMap(map) {
    const out = {};
    for (const [u, v] of Object.entries(map || {})) {
      if (!v || !v.data) continue;
      let dataStr = v.data;
      if (isBlobOrFile(v.data)) {
        try { dataStr = await blobToDataUrl(v.data); } catch (_) { continue; }
      }
      if (typeof dataStr === 'string') {
        const isRemote = Boolean(v.isRemoteUrl || /^https?:\/\//i.test(dataStr));
        out[u] = {
          data: dataStr,
          isRemoteUrl: isRemote,
          sizeMB: isRemote ? '图床' : (v.sizeMB || getSizeMB(dataStr)),
          origSizeMB: isRemote ? '图床' : (v.origSizeMB || v.sizeMB || getSizeMB(dataStr)),
          compressed: Boolean(v.compressed),
          label: v.label || '',
          cssVar: v.cssVar || '',
        };
      }
    }
    return out;
  }

  async function persistActiveState() {
    const safeMap = await serializeReplacementsMap(STATE.imageReplacements);
    await IDB.set(STORAGE_KEY_ACTIVE_STATE, {
      activeArchiveId: STATE.activeArchiveId,
      imageReplacements: safeMap,
      textOverrides: cloneTextOverrides(STATE.textOverrides),
      palette: clonePalette(STATE.palette),
      activeFontId: STATE.activeFontId || '',
      fontScope: STATE.fontScope === 'chat' ? 'chat' : 'all',
      fontTypo: cloneFontTypo(STATE.fontTypo),
      lab: cloneLabState(STATE.lab),
      updatedAt: Date.now(),
    });
  }

  async function persistArchives() {
    const safeArchives = {};
    for (const [id, rec] of Object.entries(STATE.archives)) {
      if (!rec) continue;
      safeArchives[id] = {
        ...rec,
        imageReplacements: await serializeReplacementsMap(rec.imageReplacements),
        textOverrides: cloneTextOverrides(rec.textOverrides),
        palette: rec.palette ? clonePalette(rec.palette) : nativePaletteState(),
        activeFontId: String(rec.activeFontId || ''),
        fontScope: rec.fontScope === 'chat' ? 'chat' : 'all',
        fontTypo: cloneFontTypo(rec.fontTypo),
        lab: rec.lab ? cloneLabState(rec.lab) : defaultLabState(),
      };
    }
    await IDB.set(STORAGE_KEY_ARCHIVES, safeArchives);
  }

  function getLightweightFallbackTabId() {
    const prefer = ['archive', 'texts', 'covers', 'fonts', 'themes', 'lore', 'regex'];
    for (const id of prefer) {
      if (TABS.some((t) => t.id === id)) return id;
    }
    return (TABS[0] && TABS[0].id) || 'archive';
  }

  function getOrderedTabIds() {
    const mountedIds = TABS.map((t) => t.id);
    const mountedSet = new Set(mountedIds);
    const seen = new Set();
    const out = [];
    if (Array.isArray(STATE.tabOrder)) {
      for (const id of STATE.tabOrder) {
        if (typeof id === 'string' && mountedSet.has(id) && !seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      }
    }
    for (const id of mountedIds) {
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  }

  function getOrderedTabs() {
    const map = new Map(TABS.map((t) => [t.id, t]));
    return getOrderedTabIds().map((id) => map.get(id)).filter(Boolean);
  }

  function normalizeVisibleTabs(raw) {
    const orderedIds = getOrderedTabIds();
    const fb = getLightweightFallbackTabId();
    if (!Array.isArray(raw)) return fb ? [fb] : [];
    const kept = orderedIds.filter((id) => raw.includes(id));
    return kept.length ? kept : (fb ? [fb] : []);
  }

  function rebuildTabOrderFromVisible(nextVisibleIds) {
    const mountedIds = getOrderedTabIds();
    const mountedSet = new Set(mountedIds);
    const visClean = [];
    const visSet = new Set();
    for (const id of nextVisibleIds) {
      if (mountedSet.has(id) && !visSet.has(id)) {
        visSet.add(id);
        visClean.push(id);
      }
    }
    const hiddenMounted = mountedIds.filter((id) => !visSet.has(id));
    const unmountedSaved = Array.isArray(STATE.tabOrder)
      ? STATE.tabOrder.filter((id) => typeof id === 'string' && !mountedSet.has(id))
      : [];
    STATE.tabOrder = [...visClean, ...hiddenMounted, ...unmountedSaved];
    STATE.visibleTabs = visClean;
    STATE._savedVisibleTabsRaw = [...visClean];
  }

  function moveVisibleTab(tabId, dir) {
    const vis = getOrderedTabIds().filter((id) => STATE.visibleTabs.includes(id));
    const idx = vis.indexOf(tabId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= vis.length) return;
    const tmp = vis[idx];
    vis[idx] = vis[nextIdx];
    vis[nextIdx] = tmp;
    rebuildTabOrderFromVisible(vis);
    persistUiPrefs();
    applyVisibleTabs();
    renderTabsMenu();
  }

  function persistUiPrefs() {
    try {
      const visToSave = (STATE._bootRestoringExt && Array.isArray(STATE._savedVisibleTabsRaw))
        ? STATE._savedVisibleTabsRaw
        : STATE.visibleTabs;
      const tabToSave = (STATE._bootRestoringExt && STATE._pendingRestoreTab)
        ? STATE._pendingRestoreTab
        : STATE.tab;
      win.localStorage.setItem(STORAGE_KEY_UI, JSON.stringify({
        tab: tabToSave,
        compressDefault: STATE.compressDefault,
        visibleTabs: visToSave,
        tabOrder: Array.isArray(STATE.tabOrder) ? STATE.tabOrder : [],
        knownTabs: TABS.map((t) => t.id),
        friendLayout: STATE.friendLayout,
        personaLayout: STATE.personaLayout,
        storeLayout: STATE.storeLayout,
        showEdgeHandle: STATE.showEdgeHandle,
        edgeTopPct: STATE.edgeTopPct,
        drawerWidth: STATE.drawerWidth,
        drawerHeight: STATE.drawerHeight,
        palHardcodedMode: STATE.palHardcodedMode,
        sidebarFixedColor: Boolean(STATE.sidebarFixedColor),
        gachaAnimEnabled: STATE.gachaAnimEnabled !== false,
        extModEnabled: Array.isArray(STATE.extModEnabled) ? STATE.extModEnabled : [],
        extLocalMeta: (STATE.extLocalMeta && typeof STATE.extLocalMeta === 'object' && !Array.isArray(STATE.extLocalMeta)) ? STATE.extLocalMeta : {},
        extModSeenIds: Array.isArray(STATE.extModSeenIds) ? STATE.extModSeenIds : [],
        extModFolder: String(STATE.extModFolder || 'modules').trim() || 'modules',
      }));
    } catch (_) {}
  }

  async function loadAllPersistence() {
    try {
      const uiRaw = JSON.parse(win.localStorage.getItem(STORAGE_KEY_UI) || 'null');
      if (uiRaw && typeof uiRaw === 'object') {
        STATE.tabOrder = Array.isArray(uiRaw.tabOrder) ? uiRaw.tabOrder.filter((x) => typeof x === 'string') : [];
        const savedVisRaw = Array.isArray(uiRaw.visibleTabs) ? uiRaw.visibleTabs.filter((x) => typeof x === 'string') : null;
        STATE._savedVisibleTabsRaw = savedVisRaw;
        STATE._pendingRestoreTab = typeof uiRaw.tab === 'string' ? uiRaw.tab : '';
        const validIdsNow = getOrderedTabIds();
        const keptNow = savedVisRaw ? validIdsNow.filter((id) => savedVisRaw.includes(id)) : [];
        const hasExtEnabled = Array.isArray(uiRaw.extModEnabled) && uiRaw.extModEnabled.length > 0;
        const fbId = getLightweightFallbackTabId();
        if (savedVisRaw) {
          if (keptNow.length > 0) {
            STATE.visibleTabs = keptNow;
            STATE._tempFallbackTabId = '';
          } else {
            STATE.visibleTabs = fbId ? [fbId] : [];
            STATE._tempFallbackTabId = hasExtEnabled ? fbId : '';
          }
        } else {
          STATE.visibleTabs = fbId ? [fbId] : [];
          STATE._tempFallbackTabId = '';
        }
        if (TABS.some((t) => t.id === uiRaw.tab) && STATE.visibleTabs.includes(uiRaw.tab)) {
          STATE.tab = uiRaw.tab;
        } else {
          STATE.tab = STATE.visibleTabs[0] || fbId;
        }
        if (typeof uiRaw.compressDefault === 'boolean') STATE.compressDefault = uiRaw.compressDefault;
        if (uiRaw.friendLayout === 'grid' || uiRaw.friendLayout === 'list') STATE.friendLayout = uiRaw.friendLayout;
        if (uiRaw.personaLayout === 'grid' || uiRaw.personaLayout === 'list') STATE.personaLayout = uiRaw.personaLayout;
        if (uiRaw.storeLayout === 'grid' || uiRaw.storeLayout === 'list') STATE.storeLayout = uiRaw.storeLayout;
        if (typeof uiRaw.showEdgeHandle === 'boolean') STATE.showEdgeHandle = uiRaw.showEdgeHandle;
        if (Number.isFinite(Number(uiRaw.edgeTopPct))) STATE.edgeTopPct = clamp(Number(uiRaw.edgeTopPct), 14, 82);
        if (Number.isFinite(Number(uiRaw.drawerWidth))) {
          const dw = Math.round(Number(uiRaw.drawerWidth));
          STATE.drawerWidth = (dw >= 250 && dw <= 680) ? dw : 0;
        }
        if (Number.isFinite(Number(uiRaw.drawerHeight))) {
          const dh = Math.round(Number(uiRaw.drawerHeight));
          STATE.drawerHeight = (dh >= 50 && dh <= 100) ? dh : 0;
        }
        if (uiRaw.palHardcodedMode === 'cluster' || uiRaw.palHardcodedMode === 'selector') STATE.palHardcodedMode = uiRaw.palHardcodedMode;
        if (typeof uiRaw.sidebarFixedColor === 'boolean') STATE.sidebarFixedColor = uiRaw.sidebarFixedColor;
        if (typeof uiRaw.gachaAnimEnabled === 'boolean') STATE.gachaAnimEnabled = uiRaw.gachaAnimEnabled;
        if (Array.isArray(uiRaw.extModEnabled)) STATE.extModEnabled = uiRaw.extModEnabled.filter((x) => typeof x === 'string');
        if (uiRaw.extLocalMeta && typeof uiRaw.extLocalMeta === 'object' && !Array.isArray(uiRaw.extLocalMeta)) STATE.extLocalMeta = { ...uiRaw.extLocalMeta };
        if (Array.isArray(uiRaw.extModSeenIds)) {
          STATE.extModSeenIds = uiRaw.extModSeenIds.filter((x) => typeof x === 'string');
        } else {
          STATE.extModSeenIds = Array.isArray(STATE.extModEnabled) ? [...STATE.extModEnabled] : [];
        }
        if (typeof uiRaw.extModFolder === 'string' && uiRaw.extModFolder.trim()) STATE.extModFolder = uiRaw.extModFolder.trim().replace(/^\/+|\/+$/g, '');
      }
    } catch (_) {}

    const savedFonts = await IDB.get(STORAGE_KEY_FONTS);
    if (Array.isArray(savedFonts)) STATE.fonts = savedFonts;

    const savedPersonaGroups = await IDB.get(STORAGE_KEY_PERSONA_GROUPS);
    if (savedPersonaGroups && typeof savedPersonaGroups === 'object') {
      STATE.personaGroupsData = normalizePersonaGroupsData(savedPersonaGroups);
    }

    const savedApiVault = await IDB.get(STORAGE_KEY_API_VAULT);
    if (Array.isArray(savedApiVault)) {
      STATE.apiVault = normalizeApiVault(savedApiVault);
      STATE.apiGroups = normalizeApiGroups([], STATE.apiVault);
    } else if (savedApiVault && typeof savedApiVault === 'object') {
      STATE.apiVault = normalizeApiVault(savedApiVault.apis || []);
      STATE.apiGroups = normalizeApiGroups(savedApiVault.groups || [], STATE.apiVault);
    }

    const savedThemeGroups = await IDB.get(STORAGE_KEY_THEME_GROUPS);
    if (savedThemeGroups && typeof savedThemeGroups === 'object') {
      STATE.themeGroupsData = normalizeThemeGroupsData(savedThemeGroups);
    }

    const savedBindings = await IDB.get(STORAGE_KEY_BINDINGS);
    if (savedBindings && typeof savedBindings === 'object') {
      STATE.themeBindings = normalizeThemeBindings(savedBindings);
    }

    const savedArch = await IDB.get(STORAGE_KEY_ARCHIVES);
    if (savedArch && typeof savedArch === 'object') STATE.archives = savedArch;

    const activeState = await IDB.get(STORAGE_KEY_ACTIVE_STATE);
    if (activeState && typeof activeState === 'object') {
      STATE.activeArchiveId = String(activeState.activeArchiveId || '');
      STATE.imageReplacements = cloneReplacements(activeState.imageReplacements);
      STATE.textOverrides = cloneTextOverrides(activeState.textOverrides);
      if (activeState.palette && activeState.palette.enabled) {
        STATE.palette = clonePalette(activeState.palette);
      } else {
        STATE.palette = nativePaletteState();
      }
      STATE.activeFontId = String(activeState.activeFontId || '');
      STATE.fontScope = activeState.fontScope === 'chat' ? 'chat' : 'all';
      STATE.fontTypo = cloneFontTypo(activeState.fontTypo);
      STATE.lab = activeState.lab ? cloneLabState(activeState.lab) : defaultLabState();
    } else {
      STATE.palette = nativePaletteState();
      STATE.lab = defaultLabState();
    }

    markBaselineClean();
    applyDrawerWidth();
    applyDrawerHeight();
    applyCoverOverrides();
    applyTextOverrides();
    applyPaletteOverrides();
    applyFontOverrides();
    applyLabOverrides();
  }

  function getExistingGroups() {
    const set = new Set(['默认分组', '日常', '季节', '暗调']);
    Object.values(STATE.archives).forEach((r) => {
      if (r && r.group && r.group.trim()) set.add(r.group.trim());
    });
    return [...set];
  }

  function downloadJsonFile(payload, filename) {
    const BlobCtor = (win && win.Blob) ? win.Blob : Blob;
    const urlMaker = (win && win.URL && typeof win.URL.createObjectURL === 'function') ? win.URL : URL;
    const blob = new BlobCtor([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = urlMaker.createObjectURL(blob);
    const a = doc.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    (doc.body || doc.documentElement).appendChild(a);
    a.click();
    win.setTimeout(() => {
      try { a.remove(); } catch (_) {}
      try { urlMaker.revokeObjectURL(url); } catch (_) {}
    }, 1800);
  }

  function renderArchivePage() {
    if (!UI.archList) return;
    const all = Object.values(STATE.archives)
      .filter(Boolean)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const groupCounts = new Map();
    all.forEach((r) => {
      const g = (r.group || '默认分组').trim();
      groupCounts.set(g, (groupCounts.get(g) || 0) + 1);
    });

    if (STATE.archiveGroupFilter !== 'ALL' && !groupCounts.has(STATE.archiveGroupFilter)) {
      STATE.archiveGroupFilter = 'ALL';
    }

    UI.archGroupChips.textContent = '';
    const mkChip = (label, val) => {
      const b = h('button', 'dlb-chip' + (STATE.archiveGroupFilter === val ? ' is-active' : ''), label);
      b.type = 'button';
      b.addEventListener('click', () => {
        STATE.archiveGroupFilter = val;
        renderArchivePage();
      });
      return b;
    };
    UI.archGroupChips.append(mkChip(`全部 (${all.length})`, 'ALL'));
    for (const [g, cnt] of groupCounts.entries()) {
      UI.archGroupChips.append(mkChip(`${g} (${cnt})`, g));
    }

    const filtered = STATE.archiveGroupFilter === 'ALL'
      ? all
      : all.filter((r) => (r.group || '默认分组').trim() === STATE.archiveGroupFilter);

    UI.archList.textContent = '';
    if (!filtered.length) {
      UI.archList.append(h('div', 'dlb-empty', '暂无已保存方案\n调整好插图或配色后，点击上方「保存当前方案」即可一键归档'));
      return;
    }

    const frag = doc.createDocumentFragment();
    filtered.forEach((rec) => {
      const isLoaded = STATE.activeArchiveId === rec.id;
      const card = h('div', 'dlb-card dlb-arch-card' + (isLoaded ? ' is-loaded' : ''));

      const topRow = h('div', 'dlb-chat-row-top');
      const titleWrap = h('div', 'dlb-chat-title-wrap');
      titleWrap.append(h('span', 'dlb-pill', rec.group || '默认分组'));
      titleWrap.append(h('span', 'dlb-chat-title', rec.title || rec.id));
      if (isLoaded) titleWrap.append(h('span', 'dlb-pill is-dark', '当前'));
      topRow.append(titleWrap);

      const repEntries = Object.values(rec.imageReplacements || {});
      const txtCount = Object.keys(rec.textOverrides || {}).length;
      const hasPal = Boolean(rec.palette && rec.palette.enabled);
      const meta = h('div', 'dlb-chat-meta');
      meta.append(
        h('span', null, `${repEntries.length} 图 · ${txtCount} 文案 · ${hasPal ? '自定配色' : '原色'}`),
        h('span', null, formatDateTime(rec.updatedAt))
      );

      card.append(topRow, meta);

      if (repEntries.length || hasPal) {
        const thumbs = h('div', 'dlb-arch-thumbs');
        if (hasPal && rec.palette.colors) {
          const dotsWrap = h('div', 'dlb-arch-pal-dots');
          ['bg', 'topbar', 'card', 'accent'].forEach((k) => {
            const d = h('span', 'dlb-arch-pal-dot');
            d.style.background = rec.palette.colors[k] || FALLBACK_COLORS[k];
            dotsWrap.append(d);
          });
          thumbs.append(dotsWrap);
        }
        repEntries.slice(0, 5).forEach((entry) => {
          const u = resolvePreviewUrl(entry);
          if (!u) return;
          const im = h('img', 'dlb-arch-thumb');
          im.src = u;
          im.alt = entry.label || '';
          thumbs.append(im);
        });
        card.append(thumbs);
      }

      const btnRow = h('div', 'dlb-btn-row');
      const loadBtn = h('button', 'dlb-btn is-sm is-primary', '载入');
      loadBtn.type = 'button';
      loadBtn.addEventListener('click', async () => {
        const hasParts = Array.isArray(rec.savedParts) && rec.savedParts.length > 0;
        const hasPart = (k) => !hasParts || rec.savedParts.includes(k);
        STATE.activeArchiveId = rec.id;
        if (hasPart('covers')) STATE.imageReplacements = cloneReplacements(rec.imageReplacements);
        if (hasPart('texts')) STATE.textOverrides = cloneTextOverrides(rec.textOverrides);
        if (hasPart('palette')) STATE.palette = rec.palette && rec.palette.enabled ? clonePalette(rec.palette) : nativePaletteState();
        if (hasPart('fonts')) {
          STATE.activeFontId = String(rec.activeFontId || '');
          STATE.fontScope = rec.fontScope === 'chat' ? 'chat' : 'all';
          STATE.fontTypo = cloneFontTypo(rec.fontTypo);
        }
        if (hasPart('lab')) STATE.lab = rec.lab ? cloneLabState(rec.lab) : defaultLabState();
        if (hasPart('personaGroups') && rec.personaGroups && typeof rec.personaGroups === 'object') {
          STATE.personaGroupsData = {
            groups: Array.isArray(rec.personaGroups.groups) ? [...rec.personaGroups.groups] : [],
            map: (rec.personaGroups.map && typeof rec.personaGroups.map === 'object') ? { ...rec.personaGroups.map } : {},
          };
          await persistPersonaGroupsData();
        }
        if (hasPart('regexGroups') && rec.regexGroups && typeof rec.regexGroups === 'object') {
          saveRegexSidebarStore(rec.regexGroups);
        }
        markBaselineClean();
        applyCoverOverrides();
        applyTextOverrides();
        applyPaletteOverrides();
        applyFontOverrides();
        applyLabOverrides();
        await persistActiveState();
        notifyExtModules('onThemeStateChanged');
        notifyExtModules('onFontsChanged');
        renderArchivePage();
        toast(`已载入方案「${rec.title}」`, 'success');
      });

      const editBtn = h('button', 'dlb-btn is-sm', '改名');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => openSaveArchivePopup(rec.id));

      const expBtn = h('button', 'dlb-btn is-sm');
      expBtn.type = 'button';
      expBtn.innerHTML = `${ICONS.download}<span>导出</span>`;
      expBtn.addEventListener('click', async () => {
        const serialized = {
          ...rec,
          imageReplacements: await serializeReplacementsMap(rec.imageReplacements),
          palette: rec.palette ? clonePalette(rec.palette) : nativePaletteState(),
        };
        downloadJsonFile(
          {
            type: 'daylight-blog-cover-archive-single',
            version: VERSION,
            exportedAt: new Date().toISOString(),
            archive: serialized,
          },
          `美化方案存档_${(rec.title || rec.id).replace(/[\\/:*?"<>|]/g, '_')}.json`
        );
        toast(`已导出方案「${rec.title}」`, 'success');
      });

      const delBtn = h('button', 'dlb-btn is-sm is-danger');
      delBtn.type = 'button';
      delBtn.title = '删除存档';
      delBtn.style.flex = '0 0 30px';
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener('click', () => openDeleteArchivePopup(rec));

      btnRow.append(loadBtn, editBtn, expBtn, delBtn);
      card.append(btnRow);
      frag.append(card);
    });
    UI.archList.append(frag);
  }

  const REGEX_SIDEBAR_GROUPS_KEY = 'dlb_sidebar_regex_groups_v1';

  function loadRegexSidebarStore() {
    try {
      const raw = win.localStorage.getItem(REGEX_SIDEBAR_GROUPS_KEY) || localStorage.getItem(REGEX_SIDEBAR_GROUPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.buckets && typeof parsed.buckets === 'object') {
          return parsed;
        }
      }
    } catch (_) {}
    return { buckets: {} };
  }

  function saveRegexSidebarStore(store) {
    try {
      const s = JSON.stringify(store || { buckets: {} });
      win.localStorage.setItem(REGEX_SIDEBAR_GROUPS_KEY, s);
    } catch (_) {
      try { localStorage.setItem(REGEX_SIDEBAR_GROUPS_KEY, JSON.stringify(store || { buckets: {} })); } catch (_) {}
    }
  }

  // [Modularized -> modules/regex.js]

  function syncHelpBadge() {
    if (!UI.helpBtn) return;
    let seenVer = '';
    try {
      seenVer = String(win.localStorage.getItem(HELP_SEEN_VER_KEY) || '');
    } catch (_) {}
    UI.helpBtn.classList.toggle('has-unread-help', seenVer !== VERSION);
  }

  function markHelpSeen() {
    try {
      win.localStorage.setItem(HELP_SEEN_VER_KEY, VERSION);
    } catch (_) {}
    syncHelpBadge();
  }

  function closePopup() {
    if (STATE.helpModalOpen) {
      STATE.helpModalOpen = false;
      markHelpSeen();
    }
    if (!UI.popMask || !UI.popCard) return;
    UI.popMask.classList.remove('is-open');
    UI.popCard.classList.remove('is-open');
  }

  function showPopup(contentNodes) {
    UI.popCard.textContent = '';
    contentNodes.forEach((n) => UI.popCard.append(n));
    STATE.popOpenedAt = Date.now();
    UI.popMask.classList.add('is-open');
    UI.popCard.classList.add('is-open');
  }


  function parseSidebarVerNum(verVal) {
    if (typeof verVal === 'number' && !Number.isNaN(verVal)) return verVal;
    const m = String(verVal || '').replace(/^v/i, '').trim().match(/^(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function compareSidebarVer(a, b) {
    return parseSidebarVerNum(a) - parseSidebarVerNum(b);
  }

  function readPinnedCloudFile() {
    try {
      return (win.localStorage.getItem(CLOUD_PINNED_KEY) || localStorage.getItem(CLOUD_PINNED_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function writePinnedCloudFile(filename) {
    const val = String(filename || '').trim();
    try {
      if (val) win.localStorage.setItem(CLOUD_PINNED_KEY, val);
      else win.localStorage.removeItem(CLOUD_PINNED_KEY);
    } catch (_) {}
    try {
      if (val) localStorage.setItem(CLOUD_PINNED_KEY, val);
      else localStorage.removeItem(CLOUD_PINNED_KEY);
    } catch (_) {}
  }

  async function fetchCloudVersionsList(force = false) {
    const apiUrl = `https://api.github.com/repos/${CLOUD_OWNER}/${CLOUD_REPO}/contents?ref=${CLOUD_BRANCH}`;
    const resp = await win.fetch(apiUrl, {
      method: 'GET',
      mode: 'cors',
      cache: force ? 'no-cache' : 'default',
      headers: { Accept: 'application/vnd.github.v3+json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const items = await resp.json();
    if (!Array.isArray(items)) return [];
    const list = [];
    items.forEach((it) => {
      const name = it && it.name ? String(it.name) : '';
      const m = name.match(/^SidebarStudio(\d+)\.js$/i);
      if (m) {
        const vNum = parseInt(m[1], 10);
        if (!Number.isNaN(vNum)) {
          list.push({ file: name, ver: vNum });
        }
      }
    });
    list.sort((a, b) => compareSidebarVer(b.ver, a.ver));
    if (list.length > 0) {
      try {
        const cacheObj = JSON.stringify({ file: list[0].file, ver: list[0].ver, ts: Date.now() });
        win.localStorage.setItem(CLOUD_CACHE_KEY, cacheObj);
        try { localStorage.setItem(CLOUD_CACHE_KEY, cacheObj); } catch (_) {}
      } catch (_) {}
    }
    return list;
  }

  function updateVersionNewBadge(latestVer) {
    if (!UI.verNewBadge) return;
    const hasNew = Boolean(latestVer && compareSidebarVer(latestVer, VERSION) > 0);
    UI.verNewBadge.style.display = hasNew ? '' : 'none';
  }

  let _lastCloudVerCheckTs = 0;
  async function checkCloudVersionUpdateSilent() {
    const now = Date.now();
    if (now - _lastCloudVerCheckTs < 300000) return;
    _lastCloudVerCheckTs = now;
    try {
      const list = await fetchCloudVersionsList(false);
      if (list.length > 0) updateVersionNewBadge(list[0].ver);
    } catch (_) {}
  }

  async function loadAndRunCloudVersion(filename) {
    const urls = [
      `https://fastly.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${filename}`,
      `https://gcore.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${filename}`,
      `https://cdn.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${filename}`,
      `https://raw.githubusercontent.com/${CLOUD_OWNER}/${CLOUD_REPO}/${CLOUD_BRANCH}/${filename}`,
    ];
    const lower = String(filename || '').toLowerCase();
    if (lower && lower !== filename) {
      urls.push(`https://fastly.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${lower}`);
    }
    for (const u of urls) {
      try {
        const res = await win.fetch(u, { method: 'GET', mode: 'cors', cache: 'no-cache' });
        if (!res.ok) continue;
        const txt = await res.text();
        if (txt && txt.length > 5000) {
          closePopup();
          toggleDrawer(false);
          (0, eval)(txt);
          return true;
        }
      } catch (_) {}
    }
    return false;
  }

  async function openVersionManagerPopup() {
    const title = h('div', 'dlb-pop-title', '仓库版本管理');
    const pinned = readPinnedCloudFile();
    const curFile = `SidebarStudio${VERSION.replace(/^v/i, '')}.js`;
    const statusDesc = h(
      'div',
      'dlb-pop-desc',
      `当前运行版本：${VERSION}（${pinned ? `已锁定为 ${pinned}` : '自动拉取最新'}）· 仓库：${CLOUD_OWNER}/${CLOUD_REPO}`
    );

    const topBtns = h('div', 'dlb-btn-row');
    topBtns.style.marginBottom = '4px';
    const keepCurBtn = h('button', 'dlb-btn is-sm', pinned === curFile ? '已锁定当前版' : '保持当前版本');
    keepCurBtn.type = 'button';
    keepCurBtn.disabled = pinned === curFile;
    keepCurBtn.addEventListener('click', () => {
      writePinnedCloudFile(curFile);
      closePopup();
      toast(`已锁定保持当前版本 ${VERSION}，后续不会自动更新`, 'success');
    });
    const autoBtn = h('button', 'dlb-btn is-sm is-primary', '恢复自动更新最新版');
    autoBtn.type = 'button';
    autoBtn.disabled = !pinned;
    autoBtn.addEventListener('click', () => {
      writePinnedCloudFile('');
      closePopup();
      toast('已恢复自动更新最新版，下次打开将自动拉取最新版本', 'success');
    });
    topBtns.append(keepCurBtn, autoBtn);

    const listBox = h('div', 'usb-ver-list');
    listBox.append(h('div', 'dlb-empty', '正在拉取 GitHub 仓库版本列表…'));

    const footBtns = h('div', 'dlb-pop-btns');
    const closeBtn = h('button', 'dlb-btn', '关闭');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closePopup);
    footBtns.append(closeBtn);

    showPopup([title, statusDesc, topBtns, listBox, footBtns]);

    try {
      const list = await fetchCloudVersionsList(true);
      listBox.textContent = '';
      if (!list.length) {
        listBox.append(h('div', 'dlb-empty', `仓库 ${CLOUD_OWNER}/${CLOUD_REPO} 暂无 SidebarStudio*.js 版本文件`));
        return;
      }
      updateVersionNewBadge(list[0].ver);
      list.forEach((item, idx) => {
        const isCur = compareSidebarVer(item.ver, VERSION) === 0;
        const isPinnedThis = pinned === item.file;
        const row = h('div', 'usb-ver-row' + (isCur ? ' is-cur' : ''));
        const meta = h('div', 'usb-ver-meta');
        meta.append(h('span', 'usb-ver-name', `v${item.ver}`));
        if (idx === 0) meta.append(h('span', 'dlb-pill is-dark', '最新'));
        if (isCur) meta.append(h('span', 'dlb-pill', '当前'));
        if (isPinnedThis) meta.append(h('span', 'dlb-pill', '已锁定'));

        const swBtn = h('button', 'dlb-btn is-sm' + (isCur ? '' : ' is-primary'), isCur ? '重加载' : '切换并锁定');
        swBtn.type = 'button';
        swBtn.addEventListener('click', async () => {
          swBtn.disabled = true;
          swBtn.textContent = '拉取中…';
          writePinnedCloudFile(item.file);
          const ok = await loadAndRunCloudVersion(item.file);
          if (!ok) {
            swBtn.disabled = false;
            swBtn.textContent = isCur ? '重加载' : '切换并锁定';
            toast(`拉取 ${item.file} 失败，请检查网络或刷新页面`, 'warning');
          } else {
            toast(`已切换至版本 v${item.ver}`, 'success');
          }
        });
        row.append(meta, swBtn);
        listBox.append(row);
      });
    } catch (err) {
      listBox.textContent = '';
      listBox.append(h('div', 'dlb-empty', `获取仓库版本失败：${err && err.message ? err.message : err}`));
    }
  }

  function openHelpManualPopup() {
    STATE.helpModalOpen = true;
    let activeHelpTab = 'changelog';

    const head = h('div', 'usb-help-head');
    const title = h('div', 'dlb-pop-title', `Studio ${VERSION} 帮助中心`);
    title.style.margin = '0';
    const closeIconBtn = h('button', 'usb-gacha-close');
    closeIconBtn.type = 'button';
    closeIconBtn.title = '关闭';
    closeIconBtn.innerHTML = ICONS.close;
    closeIconBtn.addEventListener('click', closePopup);
    head.append(title, closeIconBtn);

    const tabBar = h('div', 'dlb-seg usb-help-tabs');
    const tabChangelogBtn = h('button', 'dlb-seg-btn is-active', '版本更新');
    tabChangelogBtn.type = 'button';
    const tabGuideBtn = h('button', 'dlb-seg-btn', '使用说明');
    tabGuideBtn.type = 'button';
    tabBar.append(tabChangelogBtn, tabGuideBtn);

    const body = h('div', 'usb-help-scroll');
    const paneChangelog = h('div', 'usb-help-tab-pane');
    paneChangelog.innerHTML = `
      <div class="usb-help-changelog">
        <div class="usb-help-changelog-head">
          <span class="usb-help-changelog-title">v65 架构升级与最新更新</span>
          <span class="usb-help-changelog-ver">最新 · ${VERSION}</span>
        </div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">全模块化轻量内核（v60–v63）：</span>原有 20 个功能板块已全部拆分为独立扩展模块（默认存于仓库 <span class="usb-help-kbd">modules/</span> 目录），主脚本仅保留极轻量的「Archive 方案存档」兜底页与底层样式渲染/美化联动引擎；未安装的模块零页面占用，启动更轻、切页更流畅。</li>
          <li><span class="usb-help-em">模块商店精简与视图切换（v65）：</span>点击顶部四宫格按钮进入模块商店，已移除冗余顶部抬头并将更新提示置顶；搜索栏右侧新增「列表 / 表格」一键切换视图（表格模式下隐藏详细介绍，更紧凑直观，偏好自动保存）。支持按需获取、更新、关闭、清理缓存与本地导入 <span class="usb-help-kbd">.js</span> 模块。</li>
          <li><span class="usb-help-em">新增「Memo 小剧场备忘」模块（v64）：</span>随手记录剧情想法、小剧场文本与设定灵感，支持自定义分组（可排序）、按当前/全部角色筛选（下拉搜索不误弹键盘）、折叠卡片预览、一键复制、置顶、跟随全局配色的全屏阅读与编辑，以及 JSON 备份导入导出。</li>
          <li><span class="usb-help-em">显示页面分组与自由排序（v60）：</span>顶部 <span class="usb-help-kbd">≡</span> 菜单中的「显示页面」拆分为「已显示」与「未显示」两组，已显示页面支持 <span class="usb-help-kbd">↑</span> / <span class="usb-help-kbd">↓</span> 自定义前后顺序并持久保存。</li>
          <li><span class="usb-help-em">无版本号自动热更新与红点提醒：</span>扩展模块通过 GitHub 内容指纹（SHA）与最新提交自动检测更新，启动时优先秒开本地缓存，后台静默检查并在有新版时于顶部按钮显示红点提醒。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">v60 → v64</span><span class="usb-help-sec-title">模块化拆分里程碑</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">v64：</span>新增 <span class="usb-help-kbd">memo.js</span>（小剧场备忘），支持角色绑定、分组管理、折叠卡片、全屏阅读/编辑与一键复制。</li>
          <li><span class="usb-help-em">v63：</span>拆分 <span class="usb-help-kbd">palette.js</span>（主题调色）与 <span class="usb-help-kbd">lab.js</span>（创意工坊），全功能模块化正式收官。</li>
          <li><span class="usb-help-em">v62：</span>拆分 <span class="usb-help-kbd">themes.js</span>（美化主题）与 <span class="usb-help-kbd">fonts.js</span>（字体更换）；底层字体注入与存档恢复引擎常驻主脚本。</li>
          <li><span class="usb-help-em">v61：</span>拆分 <span class="usb-help-kbd">bind.js</span>（美化绑定）与 <span class="usb-help-kbd">scripts.js</span>（全局脚本）；切美化自动联动脚本的后台引擎常驻主脚本。</li>
          <li><span class="usb-help-em">v60：</span>拆分 <span class="usb-help-kbd">music.js</span>（音乐播放），新增「显示页面」分组排序并完善 <span class="usb-help-kbd">Covers</span> 插图扫描兼容。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">v40 → v51</span><span class="usb-help-sec-title">早期核心版本回顾</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">云端按需扩展与性能架构：</span>引入离屏渲染跳过、面板布局隔离与高频切页缓存，首批推出 <span class="usb-help-kbd">Jump</span> 楼层跳转与 <span class="usb-help-kbd">Marks</span> 句楼收藏模块。</li>
          <li><span class="usb-help-em">音乐与美化深度升级：</span>网易云扫码登录、自定义 API、本地音乐导入直读；调色作用域切换、正文排版滑块透视预览、装饰文案编辑框自动撑开与角色卡随机抽卡。</li>
        </ul>
      </div>
    `;

    const paneGuide = h('div', 'usb-help-tab-pane is-hidden');
    paneGuide.innerHTML = `
      <div class="usb-help-hero">
        <div class="usb-help-hero-t">通用美化侧边栏 · 总使用说明书</div>
        <div class="usb-help-hero-s">轻量化模块化酒馆侧边栏：默认仅内置「Archive 方案存档」页，其余 20 项功能均可在顶部四宫格「模块商店」按需安装。点右上角 <span class="usb-help-kbd">≡</span> 自定义显示页面顺序、呼出条显隐及侧边栏宽高；点左上角 <span class="usb-help-kbd">${VERSION}</span> 查看或锁定云端版本。</div>
      </div>

      <div class="usb-help-privacy">
        <strong>隐私与本地存储声明：</strong>本脚本及所有扩展模块中的敏感信息——包括 <strong>网易云音乐登录凭证</strong>、<strong>自定义 API 密钥与接口地址</strong>，以及你的 <strong>本地导入音乐、小剧场备忘、句楼收藏、美化虚拟分组、人设/正则分组、自定义字体、插图美化、方案存档</strong>——全部仅保存在你自己的 <strong>浏览器本地（localStorage / IndexedDB）</strong>，<strong>绝不会上传给任何制作者或第三方服务器</strong>。跨设备或清缓存前，请在「Archive 方案存档」页（或各模块内）导出备份。
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">入门</span><span class="usb-help-sec-title">模块商店与顶栏快捷操作</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">按需安装模块：</span>点击顶部四宫格图标打开模块商店，按需点击「获取」即可从云端拉取模块；再次点击顶部四宫格或任意标签页即可关闭商店。</li>
          <li><span class="usb-help-em">视图切换与更新：</span>商店搜索框右侧可一键切换 <span class="usb-help-kbd">列表</span>（含详细介绍）与 <span class="usb-help-kbd">表格</span>（紧凑双列）视图；建议仅在出现红点或确有新版时点击「更新」以避免 GitHub 匿名限流，也支持「本地导入」离线 <span class="usb-help-kbd">.js</span> 模块。</li>
          <li><span class="usb-help-em">页面排序与布局（<span class="usb-help-kbd">≡</span>）：</span>在「显示页面」中勾选隐藏/显示已装模块，并通过 <span class="usb-help-kbd">↑</span> / <span class="usb-help-kbd">↓</span> 调整标签页顺序；还可调节侧边栏宽高与边缘呼出条显隐。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">Memo</span><span class="usb-help-sec-title">小剧场备忘</span></div>
        <ul class="usb-help-ul">
          <li>随手记录小剧场文本、剧情灵感与设定备忘，支持自定义分组（可新建、删除与上下排序）及绑定当前角色或任意已有角色（下拉支持关键词检索，点开不误弹输入法）。</li>
          <li>列表采用极简折叠卡片，点击展开正文预览并支持一键复制、置顶、全屏阅读/编辑（自动跟随全局配色）与 JSON 备份导出/导入。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">Jump &amp; Marks</span><span class="usb-help-sec-title">楼层跳转 &amp; 句楼收藏</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">楼层跳转（Jump）：</span>输入目标楼层号自动展开历史消息并精准定位跳转，适合长对话快速回溯。</li>
          <li><span class="usb-help-em">句楼收藏（Marks）：</span>按角色分组收藏精彩台词与楼层节点，支持一键直达原文位置（与 book-excerpt 零冲突）。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">Music</span><span class="usb-help-sec-title">音乐播放</span></div>
        <ul class="usb-help-ul">
          <li>支持多渠道搜歌与换源（网易云 / QQ / B站 / GD / VKeys / Meting）、播放歌单/单曲、双语歌词与悬浮灵动岛，支持 <span class="usb-help-em">网易云扫码登录</span>、自定义网易云 API 地址与内置自建部署教程。</li>
          <li>支持在歌单页 <span class="usb-help-em">导入本地音乐</span> 至「本地音乐」歌单：音频存于本地浏览器数据库，默认直读本地并自动匹配封面歌词，可随时换源切听在线版本。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">对话与角色</span><span class="usb-help-sec-title">Greetings / Persona / Friends / Journal</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">开场白（Greetings）：</span>读取当前角色卡全部开场白，识别备注中的 <span class="usb-help-kbd">group</span>、<span class="usb-help-kbd">title</span>、<span class="usb-help-kbd">desc</span> 自动分组，支持瞬切、展开预览与全屏编辑保存。</li>
          <li><span class="usb-help-em">用户人设（Persona）：</span>网格/列表切换、侧边栏独立分组、一键切换/绑定角色/锁定当前聊天、设为默认及 <span class="usb-help-em">原地更换人设头像</span>。</li>
          <li><span class="usb-help-em">好友列表（Friends）：</span>按标签筛选切换角色卡；点击 <span class="usb-help-kbd">抽卡</span> 可在全部、收藏、未分类或指定标签池中随机抽取角色。</li>
          <li><span class="usb-help-em">会话记录（Journal）：</span>查看、搜索、置顶、本地别名重命名、一键切换或删除当前角色的聊天记录。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">酒馆核心配置</span><span class="usb-help-sec-title">API / Preset / Lore / Regex</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">API 连接（API）：</span>保存多组接口地址、模型与密钥，支持模型拉取、分组排序与一键切换（密钥仅存本地）。</li>
          <li><span class="usb-help-em">预设管理（Preset）：</span>快速切预设、开关/新建/复制/删除条目、拖拽排序、全屏编辑及批量删预设。</li>
          <li><span class="usb-help-em">世界书（Lore）：</span>搜索切换世界书、条目检索与批量替换、拖拽排序、批量删书及一键挂载/卸载酒馆全局世界书。</li>
          <li><span class="usb-help-em">正则开关（Regex）：</span>同屏管理全局 / 当前预设 / 当前角色局部正则，支持独立分组、快速开关与全屏编辑（不打乱酒馆原生结构）。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">美化工坊</span><span class="usb-help-sec-title">Themes / Palette / Lab / Covers / Texts / Fonts / Bind / Scripts</span></div>
        <ul class="usb-help-ul">
          <li><span class="usb-help-em">美化主题（Themes）：</span>展示全部已安装美化，支持自定义虚拟分组、搜索筛选、随机抽美化及一键切换（自动联动 Bind 配套脚本）。</li>
          <li><span class="usb-help-em">主题调色（Palette）&amp; 创意工坊（Lab）：</span>实时重映射主题颜色（支持锁定侧边栏黑白灰或同步改色），调节液态玻璃、亚克力磨砂、圆角与透明度。</li>
          <li><span class="usb-help-em">插图（Covers）、文案（Texts）&amp; 字体（Fonts）：</span>替换主题背景/头像/装饰图（自动压缩）、改写主题装饰字、导入在线/本地字体并调节正文排版（拖动滑块自动透明透视预览）。</li>
          <li><span class="usb-help-em">美化绑定（Bind）&amp; 全局脚本（Scripts）：</span>为美化主题绑定专属脚本实现切换自动启停，或对全局脚本进行文件夹分组、启停与源码全屏编辑。</li>
          <li><span class="usb-help-em">后台常驻提示：</span>即使暂未安装上述美化/绑定管理页面，已保存的字体、调色、插图、文案与美化绑定规则仍会由主脚本底层引擎照常生效。</li>
        </ul>
      </div>

      <div class="usb-help-sec">
        <div class="usb-help-sec-head"><span class="usb-help-badge">Archive</span><span class="usb-help-sec-title">方案存档（内置兜底页）</span></div>
        <ul class="usb-help-ul">
          <li>始终内置于主脚本中，支持保存/切换多套完整美化方案；保存方案或点击「导出全部」时可 <span class="usb-help-em">自由勾选</span> 需要备份的数据项（插图、文案、调色、字体、绑定、API 库、人设/正则分组等），支持单主题包导出与跨设备一键导入恢复。</li>
        </ul>
      </div>
    `;

    const switchHelpTab = (tab) => {
      activeHelpTab = tab;
      tabChangelogBtn.classList.toggle('is-active', tab === 'changelog');
      tabGuideBtn.classList.toggle('is-active', tab === 'guide');
      paneChangelog.classList.toggle('is-hidden', tab !== 'changelog');
      paneGuide.classList.toggle('is-hidden', tab !== 'guide');
      body.scrollTop = 0;
    };
    tabChangelogBtn.addEventListener('click', () => switchHelpTab('changelog'));
    tabGuideBtn.addEventListener('click', () => switchHelpTab('guide'));

    body.append(paneChangelog, paneGuide);
    const btns = h('div', 'dlb-pop-btns');
    const closeBtn = h('button', 'dlb-btn is-primary', '我知道了');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closePopup);
    btns.append(closeBtn);
    switchHelpTab(activeHelpTab);
    showPopup([head, tabBar, body, btns]);
  }

  // [Journal popups modularized -> modules/journal.js]

  function openExportBackupSelectPopup() {
    const rxStore = loadRegexSidebarStore();
    const rxBucketCnt = Object.keys((rxStore && rxStore.buckets) || {}).length;
    const psGrpCnt = ((STATE.personaGroupsData && STATE.personaGroupsData.groups) || []).length;
    const archCnt = Object.keys(STATE.archives || {}).length;
    const coverCnt = Object.keys(STATE.imageReplacements || {}).length;
    const textCnt = Object.keys(STATE.textOverrides || {}).length;
    const fontCnt = (STATE.fonts || []).length;
    const bindCnt = Object.keys((STATE.themeBindings && STATE.themeBindings.map) || {}).length;
    const apiCnt = (STATE.apiVault || []).length;

    const defs = [
      ['archives', `方案存档 (${archCnt})`],
      ['currentCovers', `当前美化图片 (${coverCnt})`],
      ['currentTexts', `当前装饰文案 (${textCnt})`],
      ['currentPaletteLab', '调色盘与创意工坊'],
      ['fonts', `字体库与当前字体 (${fontCnt})`],
      ['themeBindings', `主题绑脚本 (${bindCnt})`],
      ['apiVault', `API 连接库 (${apiCnt})`],
      ['personaGroups', `人设分组 (${psGrpCnt})`],
      ['regexGroups', `正则分组 (${rxBucketCnt})`],
    ];
    const selected = new Set(defs.map(([k]) => k));

    const title = h('div', 'dlb-pop-title', '选择导出备份内容');
    const desc = h('div', 'dlb-pop-desc', '勾选需要导出为 .json 备份文件的本地数据（可在其他设备或清缓存后导入恢复）：');
    const grid = h('div', 'usb-arch-opt-grid');

    const renderGrid = () => {
      grid.textContent = '';
      defs.forEach(([k, lbl]) => {
        const lab = h('label', 'usb-arch-opt-item');
        const cb = h('input');
        cb.type = 'checkbox';
        cb.checked = selected.has(k);
        cb.addEventListener('change', () => {
          if (cb.checked) selected.add(k);
          else selected.delete(k);
          okBtn.disabled = selected.size === 0;
        });
        lab.append(cb, h('span', 'usb-arch-opt-label', lbl));
        grid.append(lab);
      });
    };
    renderGrid();

    const btns = h('div', 'dlb-pop-btns');
    const allBtn = h('button', 'dlb-btn', '全不选');
    allBtn.type = 'button';
    allBtn.addEventListener('click', () => {
      if (selected.size === defs.length) selected.clear();
      else defs.forEach(([k]) => selected.add(k));
      allBtn.textContent = selected.size === defs.length ? '全不选' : '全选';
      okBtn.disabled = selected.size === 0;
      renderGrid();
    });
    const cancelBtn = h('button', 'dlb-btn', '取消');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closePopup);
    const okBtn = h('button', 'dlb-btn is-primary', '导出所选 (.json)');
    okBtn.type = 'button';
    okBtn.addEventListener('click', async () => {
      if (selected.size === 0) return;
      okBtn.disabled = true;
      const payload = {
        type: 'daylight-blog-cover-archives-all',
        version: VERSION,
        exportedAt: new Date().toISOString(),
        exportedParts: Array.from(selected),
      };
      if (selected.has('archives')) {
        const packed = {};
        for (const [k, v] of Object.entries(STATE.archives || {})) {
          packed[k] = {
            ...v,
            imageReplacements: await serializeReplacementsMap(v.imageReplacements),
            textOverrides: cloneTextOverrides(v.textOverrides),
            palette: v.palette ? clonePalette(v.palette) : nativePaletteState(),
          };
        }
        payload.archives = packed;
      }
      if (selected.has('currentCovers')) {
        payload.currentCovers = await serializeReplacementsMap(STATE.imageReplacements);
      }
      if (selected.has('currentTexts')) {
        payload.currentTexts = cloneTextOverrides(STATE.textOverrides);
      }
      if (selected.has('currentPaletteLab')) {
        payload.currentPalette = clonePalette(STATE.palette);
        payload.currentLab = cloneLabState(STATE.lab);
      }
      if (selected.has('fonts')) {
        payload.fonts = serializeFontsForExport();
        payload.activeFontId = STATE.activeFontId || '';
        payload.fontScope = STATE.fontScope === 'chat' ? 'chat' : 'all';
        payload.fontTypo = cloneFontTypo(STATE.fontTypo);
      }
      if (selected.has('themeBindings')) {
        payload.themeBindings = normalizeThemeBindings(STATE.themeBindings);
      }
      if (selected.has('apiVault')) {
        payload.apiVault = JSON.parse(JSON.stringify(STATE.apiVault || []));
      }
      if (selected.has('personaGroups')) {
        payload.personaGroups = JSON.parse(JSON.stringify(STATE.personaGroupsData || { groups: [], map: {} }));
      }
      if (selected.has('regexGroups')) {
        payload.regexGroups = loadRegexSidebarStore();
      }
      downloadJsonFile(payload, `侧边栏备份_${new Date().toISOString().slice(0, 10)}.json`);
      closePopup();
      toast(`已导出 ${selected.size} 项数据备份`, 'success');
    });
    btns.append(allBtn, cancelBtn, okBtn);
    showPopup([title, desc, grid, btns]);
  }

  function openSaveArchivePopup(editingId = null) {
    const existing = editingId ? STATE.archives[editingId] : null;
    const title = h('div', 'dlb-pop-title', existing ? '修改存档名称与分组' : '保存当前方案');
    const desc = h(
      'div',
      'dlb-pop-desc',
      existing
        ? '修改此存档的显示名称和所属分组。'
        : '勾选需要存入此本地存档的模块（支持只保存部分美化或分组数据）：'
    );

    const nameIn = h('input', 'dlb-input');
    nameIn.type = 'text';
    nameIn.placeholder = '存档名称（如：海盐蓝调 + 新封面）';
    nameIn.value = existing ? existing.title : `${getCurrentThemeName()} · ${formatDateTime(Date.now()).slice(5, 16)}`;

    const groupIn = h('input', 'dlb-input');
    groupIn.type = 'text';
    groupIn.placeholder = '分组名（如：默认分组 / 季节）';
    groupIn.value = existing ? (existing.group || '默认分组') : '默认分组';

    const chips = h('div', 'dlb-chips');
    getExistingGroups().forEach((g) => {
      const cBtn = h('button', 'dlb-chip', g);
      cBtn.type = 'button';
      cBtn.addEventListener('click', () => { groupIn.value = g; });
      chips.append(cBtn);
    });

    const saveParts = new Set(['covers', 'texts', 'palette', 'lab', 'fonts', 'personaGroups', 'regexGroups']);
    const optGrid = h('div', 'usb-arch-opt-grid');
    if (!existing) {
      const partDefs = [
        ['covers', `美化图片 (${Object.keys(STATE.imageReplacements || {}).length})`],
        ['texts', `装饰文案 (${Object.keys(STATE.textOverrides || {}).length})`],
        ['palette', '主题调色'],
        ['lab', '创意工坊材质'],
        ['fonts', '字体设置'],
        ['personaGroups', '人设分组'],
        ['regexGroups', '正则分组'],
      ];
      partDefs.forEach(([pk, plbl]) => {
        const lab = h('label', 'usb-arch-opt-item');
        const cb = h('input');
        cb.type = 'checkbox';
        cb.checked = true;
        cb.addEventListener('change', () => {
          if (cb.checked) saveParts.add(pk);
          else saveParts.delete(pk);
        });
        lab.append(cb, h('span', 'usb-arch-opt-label', plbl));
        optGrid.append(lab);
      });
    }

    [nameIn, groupIn].forEach((el) => el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') okBtn.click();
      if (e.key === 'Escape') closePopup();
    }));

    const btns = h('div', 'dlb-pop-btns');
    const cancelBtn = h('button', 'dlb-btn', '取消');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closePopup);
    const okBtn = h('button', 'dlb-btn is-primary', '确认保存');
    okBtn.type = 'button';
    okBtn.addEventListener('click', async () => {
      const cleanTitle = nameIn.value.trim();
      const cleanGroup = groupIn.value.trim() || '默认分组';
      if (!cleanTitle) {
        toast('请输入存档名称', 'warning');
        return;
      }
      if (!existing && saveParts.size === 0) {
        toast('请至少勾选一项要保存的内容', 'warning');
        return;
      }
      okBtn.disabled = true;
      if (existing) {
        existing.title = cleanTitle;
        existing.group = cleanGroup;
        existing.updatedAt = Date.now();
        await persistArchives();
        renderArchivePage();
        closePopup();
        toast(`已更新存档「${cleanTitle}」`, 'success');
      } else {
        const id = `arch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const rec = {
          id,
          title: cleanTitle,
          group: cleanGroup,
          themeName: getCurrentThemeName(),
          savedParts: Array.from(saveParts),
          imageReplacements: saveParts.has('covers') ? cloneReplacements(STATE.imageReplacements) : {},
          textOverrides: saveParts.has('texts') ? cloneTextOverrides(STATE.textOverrides) : {},
          palette: saveParts.has('palette') ? clonePalette(STATE.palette) : nativePaletteState(),
          activeFontId: saveParts.has('fonts') ? (STATE.activeFontId || '') : '',
          fontScope: saveParts.has('fonts') ? (STATE.fontScope === 'chat' ? 'chat' : 'all') : 'all',
          fontTypo: saveParts.has('fonts') ? cloneFontTypo(STATE.fontTypo) : defaultFontTypo(),
          lab: saveParts.has('lab') ? cloneLabState(STATE.lab) : defaultLabState(),
          updatedAt: Date.now(),
        };
        if (saveParts.has('personaGroups')) {
          rec.personaGroups = JSON.parse(JSON.stringify(STATE.personaGroupsData || { groups: [], map: {} }));
        }
        if (saveParts.has('regexGroups')) {
          rec.regexGroups = loadRegexSidebarStore();
        }
        STATE.archives[id] = rec;
        STATE.activeArchiveId = id;
        markBaselineClean();
        await persistArchives();
        await persistActiveState();
        renderArchivePage();
        closePopup();
        toast(`已保存方案「${cleanTitle}」`, 'success');
      }
    });
    btns.append(cancelBtn, okBtn);
    const nodes = existing ? [title, desc, nameIn, groupIn, chips, btns] : [title, desc, nameIn, groupIn, chips, optGrid, btns];
    showPopup(nodes);
  }

  function openDeleteArchivePopup(rec) {
    const title = h('div', 'dlb-pop-title', '删除存档');
    const desc = h('div', 'dlb-pop-desc', `确定要删除方案存档「${rec.title}」吗？`);
    const btns = h('div', 'dlb-pop-btns');
    const cancelBtn = h('button', 'dlb-btn', '取消');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closePopup);
    const okBtn = h('button', 'dlb-btn is-danger', '确认删除');
    okBtn.type = 'button';
    okBtn.addEventListener('click', async () => {
      delete STATE.archives[rec.id];
      if (STATE.activeArchiveId === rec.id) STATE.activeArchiveId = '';
      await persistArchives();
      await persistActiveState();
      renderArchivePage();
      closePopup();
      toast(`已删除存档「${rec.title}」`, 'info');
    });
    btns.append(cancelBtn, okBtn);
    showPopup([title, desc, btns]);
  }

  const TAB_ZH_HINTS = {
    music: '音乐播放',
    greetings: '开场白',
    persona: '用户人设',
    friends: '好友列表',
    journal: '会话记录',
    api: 'API 连接',
    preset: '预设管理',
    lore: '世界书',
    regex: '正则开关',
    covers: '插图替换',
    texts: '装饰文案',
    themes: '美化主题',
    palette: '主题调色',
    lab: '创意工坊',
    fonts: '字体更换',
    bind: '主题绑脚本',
    scripts: '脚本管理',
    archive: '方案存档',
  };

  function setTabsMenuOpen(force) {
    STATE.tabsMenuOpen = typeof force === 'boolean' ? force : !STATE.tabsMenuOpen;
    if (STATE.tabsMenuOpen && STATE.storeOpen) setStoreOpen(false);
    if (UI.dotsBtn) {
      UI.dotsBtn.classList.toggle('is-open', STATE.tabsMenuOpen);
      UI.dotsBtn.setAttribute('aria-expanded', STATE.tabsMenuOpen ? 'true' : 'false');
    }
    if (UI.tabsMenu) UI.tabsMenu.classList.toggle('is-open', STATE.tabsMenuOpen);
  }


  const EXT_MODULES_CATALOG = [
    { id: 'music', tabId: 'music', label: 'Music', zhLabel: '音乐播放', desc: '多渠道搜歌换源、歌单与本地音乐导入、双语歌词及桌面悬浮词', file: 'music.js' },
    { id: 'greetings', tabId: 'greetings', label: 'Greetings', zhLabel: '开场白', desc: '读取与瞬切角色卡开场白，支持备注分组与全屏编辑', file: 'greetings.js' },
    { id: 'persona', tabId: 'persona', label: 'Persona', zhLabel: '用户人设', desc: '人设切换、网格/列表排布、分组管理与原地换头像', file: 'persona.js' },
    { id: 'friends', tabId: 'friends', label: 'Friends', zhLabel: '好友列表', desc: '按标签筛选与切换角色卡，内置随机抽卡功能', file: 'friends.js' },
    { id: 'journal', tabId: 'journal', label: 'Journal', zhLabel: '会话记录', desc: '查看、搜索、置顶、本地重命名或删除聊天记录', file: 'journal.js' },
    { id: 'lore', tabId: 'lore', label: 'Lore', zhLabel: '世界书', desc: '全局世界书挂载、条目检索替换、拖拽排序与全屏编辑', file: 'lore.js' },
    { id: 'api', tabId: 'api', label: 'API', zhLabel: 'API 连接', desc: '多源 API 密钥管理、模型拉取、原生连接配置与分组排序', file: 'api.js' },
    { id: 'preset', tabId: 'preset', label: 'Preset', zhLabel: '预设管理', desc: '快速切换预设、条目开关分组、拖拽排序与全屏编辑', file: 'preset.js' },
    { id: 'regex', tabId: 'regex', label: 'Regex', zhLabel: '正则开关', desc: '全局/预设/局部正则分组管理、快速开关与全屏编辑', file: 'regex.js' },
    { id: 'covers', tabId: 'covers', label: 'Covers', zhLabel: '插图替换', desc: '扫描并替换当前主题 CSS 插图与背景，支持本地压缩与直链', file: 'covers.js' },
    { id: 'texts', tabId: 'texts', label: 'Texts', zhLabel: '装饰文案', desc: '一键扫描并自定义当前美化主题中的装饰文字与变量文案', file: 'texts.js' },
    { id: 'themes', tabId: 'themes', label: 'Themes', zhLabel: '美化主题', desc: '快速检索切换已安装美化主题，支持虚拟分组管理与随机抽美化', file: 'themes.js' },
    { id: 'palette', tabId: 'palette', label: 'Palette', zhLabel: '主题调色', desc: '全站色轮一键换色、局部颜色精调、配色模式与作用域控制', file: 'palette.js' },
    { id: 'lab', tabId: 'lab', label: 'Lab', zhLabel: '创意工坊', desc: '液态玻璃、亚克力磨砂等高级材质特效与微调参数预设', file: 'lab.js' },
    { id: 'fonts', tabId: 'fonts', label: 'Fonts', zhLabel: '字体更换', desc: '在线链接与本地字体库管理、正文排版字号行距调节与导出备份', file: 'fonts.js' },
    { id: 'bind', tabId: 'bind', label: 'Bind', zhLabel: '美化绑定', desc: '为不同美化主题绑定专属全局脚本，切换美化时自动启停联动', file: 'bind.js' },
    { id: 'scripts', tabId: 'scripts', label: 'Scripts', zhLabel: '全局脚本', desc: '全局脚本快速启停、文件夹分组、拖拽排序与源码全屏编辑', file: 'scripts.js' },
    { id: 'floor-jump', tabId: 'mod_jump', label: 'Jump', zhLabel: '楼层跳转', desc: '自动展开历史消息并精准定位跳转到指定楼层', file: 'floor-jump.js' },
    { id: 'bookmarks', tabId: 'mod_marks', label: 'Marks', zhLabel: '句楼收藏', desc: '按角色分组收藏精彩句子与楼层，一键直达原文', file: 'bookmarks.js' },
    { id: 'memo', tabId: 'mod_memo', label: 'Memo', zhLabel: '小剧场备忘', desc: '随手记录剧情想法与小剧场文本，支持自定义分组、按角色筛选与一键复制', file: 'memo.js' },
  ];
  const EXT_MOD_REGISTRY = new Map();
  const EXT_MOD_INSTANCES = new Map();
  const EXT_MOD_STYLES = new Map();
  const EXT_MOD_LOADING = new Set();
  const EXT_MOD_UPDATES = new Set();
  const EXT_MOD_NEW = new Set();
  let extModUpdateCheckedThisSession = false;
  let storeViewedNewTab = false;

  function notifyExtModules(hookName, ...args) {
    for (const inst of EXT_MOD_INSTANCES.values()) {
      if (inst && typeof inst[hookName] === 'function') {
        try { inst[hookName](...args); } catch (_) {}
      }
    }
  }

  function refreshNewExtModulesSet() {
    EXT_MOD_NEW.clear();
    const seen = new Set(Array.isArray(STATE.extModSeenIds) ? STATE.extModSeenIds : []);
    const enabled = new Set(Array.isArray(STATE.extModEnabled) ? STATE.extModEnabled : []);
    for (const meta of EXT_MODULES_CATALOG) {
      if (!seen.has(meta.id) && !enabled.has(meta.id) && !EXT_MOD_INSTANCES.has(meta.id)) {
        EXT_MOD_NEW.add(meta.id);
      }
    }
    syncStoreUpdateDot();
  }

  function markAllNewExtModulesSeen() {
    if (!EXT_MOD_NEW.size) return;
    const seen = new Set(Array.isArray(STATE.extModSeenIds) ? STATE.extModSeenIds : []);
    EXT_MODULES_CATALOG.forEach((m) => seen.add(m.id));
    STATE.extModSeenIds = Array.from(seen);
    EXT_MOD_NEW.clear();
    persistUiPrefs();
    syncStoreUpdateDot();
  }

  function syncStoreUpdateDot() {
    if (UI.storeBtn) {
      UI.storeBtn.classList.toggle('is-has-update', EXT_MOD_UPDATES.size > 0 || EXT_MOD_NEW.size > 0);
    }
  }

  async function checkExtModulesUpdatesSilent(force = false) {
    refreshNewExtModulesSet();
    const installedIds = Array.from(EXT_MOD_INSTANCES.keys());
    if (!installedIds.length) {
      EXT_MOD_UPDATES.clear();
      syncStoreUpdateDot();
      return;
    }
    if (!force && extModUpdateCheckedThisSession) return;
    extModUpdateCheckedThisSession = true;
    try {
      const manifest = await fetchExtFolderManifestFromCloud(force);
      if (!manifest || !Array.isArray(manifest.files) || !manifest.files.length) return;
      let changed = false;
      for (const modId of installedIds) {
        const meta = EXT_MODULES_CATALOG.find((m) => m.id === modId);
        if (!meta) continue;
        const cachedSha = String((await IDB.get(`usb_ext_mod_sha_${modId}`)) || '');
        if (!cachedSha || cachedSha === 'local') continue;
        const entry = matchExtManifestFile(manifest.files, meta);
        const remoteSha = (entry && entry.sha) || '';
        const hasUpd = Boolean(remoteSha && remoteSha !== cachedSha);
        if (hasUpd && !EXT_MOD_UPDATES.has(modId)) {
          EXT_MOD_UPDATES.add(modId);
          changed = true;
        } else if (!hasUpd && EXT_MOD_UPDATES.has(modId)) {
          EXT_MOD_UPDATES.delete(modId);
          changed = true;
        }
      }
      syncStoreUpdateDot();
      if (changed && STATE.storeOpen) renderStorePanel();
    } catch (_) {}
  }

  async function jumpToChatFloor(mesId) {
    const targetId = Math.max(0, Math.floor(Number(mesId) || 0));
    const findNode = () => doc.querySelector(`#chat .mes[mesid="${targetId}"]`);
    const getEarliestLoadedId = () => {
      const first = doc.querySelector('#chat .mes[mesid]');
      if (!first) return Infinity;
      const n = parseInt(first.getAttribute('mesid'), 10);
      return Number.isFinite(n) ? n : Infinity;
    };
    const findMoreBtn = () => {
      const cand = doc.querySelector('#show_more_messages') || doc.querySelector('.show_more_messages');
      if (!cand) return null;
      try {
        const cs = win.getComputedStyle(cand);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return null;
      } catch (_) {}
      return cand;
    };
    const triggerMoreClick = (btn) => {
      if (!btn) return false;
      try {
        if (win.jQuery) {
          win.jQuery(btn).trigger('click');
          return true;
        }
      } catch (_) {}
      try {
        btn.click();
        return true;
      } catch (_) {
        return false;
      }
    };

    let node = findNode();
    if (!node) {
      let stalledCount = 0;
      let notified = false;
      for (let i = 0; i < 60 && !node; i++) {
        const prevFirstId = getEarliestLoadedId();
        if (prevFirstId <= targetId) break;
        const moreBtn = findMoreBtn();
        if (!moreBtn) break;
        if (!notified && i === 1) {
          notified = true;
          toast(`正在自动展开历史消息定位 #${targetId} 楼…`, 'info');
        }
        const clicked = triggerMoreClick(moreBtn);
        if (!clicked) break;
        let progressed = false;
        for (let w = 0; w < 14; w++) {
          await new Promise((r) => win.setTimeout(r, 50));
          node = findNode();
          if (node) { progressed = true; break; }
          const curFirstId = getEarliestLoadedId();
          if (curFirstId < prevFirstId) { progressed = true; break; }
        }
        if (node) break;
        if (!progressed) {
          try { moreBtn.click(); } catch (_) {}
          await new Promise((r) => win.setTimeout(r, 220));
          node = findNode();
          if (node) break;
          if (getEarliestLoadedId() >= prevFirstId) {
            stalledCount++;
            if (stalledCount >= 2) break;
          } else {
            stalledCount = 0;
          }
        } else {
          stalledCount = 0;
        }
      }
    }
    if (!node) return false;
    try {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      node.classList.remove('usb-floor-flash');
      void node.offsetWidth;
      node.classList.add('usb-floor-flash');
      win.setTimeout(() => node.classList.remove('usb-floor-flash'), 1500);
      return true;
    } catch (_) {
      return false;
    }
  }

  function registerExtStyle(styleId, cssText) {
    if (!styleId) return;
    const parent = doc.head || doc.documentElement;
    let st = doc.getElementById(styleId);
    if (!st) {
      st = doc.createElement('style');
      st.id = styleId;
      parent.appendChild(st);
    }
    if (st.textContent !== cssText) st.textContent = cssText;
    EXT_MOD_STYLES.set(styleId, st);
  }

  function unmountExtModule(modId) {
    const inst = EXT_MOD_INSTANCES.get(modId);
    if (!inst) return;
    const tabId = inst.tabId;
    try { if (typeof inst.dispose === 'function') inst.dispose(); } catch (_) {}
    if (inst.pane && inst.pane.parentNode) inst.pane.remove();
    if (UI.tabBtns && UI.tabBtns[tabId]) {
      if (UI.tabBtns[tabId].parentNode) UI.tabBtns[tabId].remove();
      delete UI.tabBtns[tabId];
    }
    if (UI.panes && UI.panes[tabId]) delete UI.panes[tabId];
    const tIdx = TABS.findIndex((t) => t.id === tabId);
    if (tIdx >= 0) TABS.splice(tIdx, 1);
    delete TAB_ZH_HINTS[tabId];
    STATE.visibleTabs = STATE.visibleTabs.filter((id) => id !== tabId);
    EXT_MOD_INSTANCES.delete(modId);
    if (STATE.tab === tabId) {
      STATE.tab = STATE.visibleTabs[0] || TABS[0].id;
      if (STATE.open) switchTab(STATE.tab);
    }
  }

  function mountExtModuleDef(modDef, opts = {}) {
    if (!modDef || !modDef.id || !modDef.tabId || typeof modDef.mount !== 'function') return false;
    if (!UI.tabsWrap || !UI.viewport) return false;
    const wasMounted = EXT_MOD_INSTANCES.has(modDef.id);
    const wasVisible = wasMounted && STATE.visibleTabs.includes(modDef.tabId);
    if (wasMounted) unmountExtModule(modDef.id);

    const api = {
      h, doc, win, ctx, toast, IDB, ICONS, DRAWER_ID, MENU_BARS_ICON,
      drawer: UI.drawer,
      scrim: UI.scrim,
      VERSION, API_SOURCES, API_QUICK_GROUPS,
      getApiSourceMeta, inferApiGroupFromInfo,
      normalizeApiVault, normalizeApiGroups, getAllApiCustomGroups,
      persistApiVault, downloadJsonFile,
      getApiVault: () => STATE.apiVault,
      setApiVault: (v) => { STATE.apiVault = v; },
      getApiGroups: () => STATE.apiGroups,
      setApiGroups: (g) => { STATE.apiGroups = g; },
      getPresetSelectEl, getLoadedPresetNameSafe, loadRegexSidebarStore, saveRegexSidebarStore,
      applyCoverOverrides, compressToWebpBlob, extractCssImages,
      getCurrentThemeName, getThemeCssText, getSizeMB,
      openSaveArchivePopup, openExportThemePopup,
      persistActiveState, resolvePreviewUrl, updateDirtyFlag,
      applyTextOverrides, scanThemeTexts,
      getImageReplacements: () => STATE.imageReplacements,
      setImageReplacements: (v) => { STATE.imageReplacements = v || {}; },
      getSlotCompressMap: () => STATE.slotCompressMap,
      setSlotCompressMap: (v) => { STATE.slotCompressMap = v || {}; },
      getTextOverrides: () => STATE.textOverrides,
      setTextOverrides: (v) => { STATE.textOverrides = v || {}; },
      showPopup, closePopup, toggleDrawer,
      registerStyle: registerExtStyle,
      jumpToFloor: jumpToChatFloor,
      callScriptApi, hasScriptApi, estimateLoreTokens,
      closeScriptFullscreenEditor,
      createCustomSelect, closeAllCustomSelects, startListDragSession,
      closeAllStripPopovers, toggleStripPopover, populateStripPopover, registerStripPopover,
      switchTab,
      isTabActive: (tid) => !dead && STATE.open && STATE.tab === tid,
      isDrawerOpen: () => !dead && Boolean(STATE.open),
      getActiveThemeTextHex: () => {
        if (STATE.palette && STATE.palette.enabled && STATE.palette.colors && STATE.palette.colors.textMain) {
          return STATE.palette.colors.textMain;
        }
        return (cachedNativeThemeColors && cachedNativeThemeColors.textMain) || '#22211E';
      },
      getUiPref: (key, fallback) => (Object.prototype.hasOwnProperty.call(STATE, key) ? STATE[key] : fallback),
      setUiPref: (key, val) => { STATE[key] = val; },
      persistUiPrefs,
      getPersonaGroups: () => STATE.personaGroupsData,
      setPersonaGroups: (val) => { STATE.personaGroupsData = normalizePersonaGroupsData(val); },
      persistPersonaGroups: persistPersonaGroupsData,
      normalizePersonaGroupsData,
      getThemeBindings: () => STATE.themeBindings,
      setThemeBindings: (val) => { STATE.themeBindings = normalizeThemeBindings(val); },
      normalizeThemeBindings,
      getThemeGroups: () => STATE.themeGroupsData,
      setThemeGroups: (val) => { STATE.themeGroupsData = normalizeThemeGroupsData(val); },
      persistThemeGroups: persistThemeGroupsData,
      normalizeThemeGroupsData,
      FONT_LARGE_WARN_BYTES,
      defaultFontTypo,
      cloneFontTypo,
      hasActiveFontTypo,
      findActiveFontRecord,
      guessFontFormatFromName,
      sanitizeFontFamilyCss,
      applyFontOverrides,
      persistFonts,
      serializeFontsForExport,
      mergeImportedFonts,
      syncRangeTrackPct,
      getFonts: () => STATE.fonts,
      setFonts: (v) => { STATE.fonts = Array.isArray(v) ? v : []; },
      getActiveFontId: () => STATE.activeFontId,
      setActiveFontId: (v) => { STATE.activeFontId = String(v || ''); },
      getFontScope: () => STATE.fontScope,
      setFontScope: (v) => { STATE.fontScope = v === 'chat' ? 'chat' : 'all'; },
      getFontTypo: () => STATE.fontTypo,
      setFontTypo: (v) => { STATE.fontTypo = cloneFontTypo(v); },
      SMART_THEME_FIELDS,
      ST_NATIVE_CATEGORIES,
      LAB_PRESETS,
      clamp,
      getLuminance,
      hslToHex,
      hexToRgba,
      cssColorToHex,
      parseAnyColorToHex,
      parseCssColorRgba,
      formatColorWithAlpha,
      createHslPickerWidget,
      generateHarmonyPalette,
      remapColorToTargetTheme,
      nativePaletteState,
      hasAnyPaletteOverride,
      applyPaletteOverrides,
      readNativeThemeColors,
      syncSidebarThemeColors,
      scanThemeColors,
      getPalette: () => STATE.palette,
      setPalette: (v) => { STATE.palette = v ? clonePalette(v) : nativePaletteState(); },
      getSidebarFixedColor: () => Boolean(STATE.sidebarFixedColor),
      setSidebarFixedColor: (v) => { STATE.sidebarFixedColor = Boolean(v); },
      getPalHardcodedMode: () => STATE.palHardcodedMode || 'cluster',
      setPalHardcodedMode: (v) => { STATE.palHardcodedMode = v === 'selector' ? 'selector' : 'cluster'; },
      getCachedNativeThemeColors: () => cachedNativeThemeColors,
      defaultLabState,
      getActiveLabBaseColors,
      applyLabOverrides,
      getLab: () => STATE.lab,
      setLab: (v) => { STATE.lab = v ? cloneLabState(v) : defaultLabState(); },
      persistThemeBindings,
      pruneStaleThemeBindings,
      syncBoundScriptsForTheme,
      getInstalledThemeNames,
      getRawCurrentThemeName,
      switchSillyTavernTheme,
      readGlobalScriptCatalog,
      isSelfScriptItem,
      getSyncingThemeScripts: () => isSyncingThemeScripts,
      setSyncingThemeScripts: (v) => { isSyncingThemeScripts = Boolean(v); },
    };
    const inst = modDef.mount(api);
    if (!inst || !inst.pane) return false;
    inst.tabId = modDef.tabId;
    inst.modId = modDef.id;
    EXT_MOD_INSTANCES.set(modDef.id, inst);

    if (!TABS.some((t) => t.id === modDef.tabId)) {
      TABS.push({ id: modDef.tabId, label: modDef.label || modDef.id, url: `https://daylight.blog/ext/${modDef.id}` });
    }
    TAB_ZH_HINTS[modDef.tabId] = modDef.zhLabel || modDef.label || modDef.id;
    let shouldShowTab = true;
    if (opts && opts.preserveVisibility) {
      if (wasMounted) {
        shouldShowTab = wasVisible;
      } else if (Array.isArray(STATE._savedVisibleTabsRaw)) {
        shouldShowTab = STATE._savedVisibleTabsRaw.includes(modDef.tabId);
      }
    }
    if (shouldShowTab) {
      if (!STATE.visibleTabs.includes(modDef.tabId)) {
        STATE.visibleTabs.push(modDef.tabId);
      }
      if (!(opts && opts.preserveVisibility) && Array.isArray(STATE._savedVisibleTabsRaw) && !STATE._savedVisibleTabsRaw.includes(modDef.tabId)) {
        STATE._savedVisibleTabsRaw.push(modDef.tabId);
      }
      if (STATE._tempFallbackTabId && STATE._tempFallbackTabId !== modDef.tabId) {
        const savedRaw = STATE._savedVisibleTabsRaw;
        if (!Array.isArray(savedRaw) || !savedRaw.includes(STATE._tempFallbackTabId)) {
          STATE.visibleTabs = STATE.visibleTabs.filter((id) => id !== STATE._tempFallbackTabId);
          if (STATE.tab === STATE._tempFallbackTabId) {
            STATE.tab = modDef.tabId;
          }
        }
        STATE._tempFallbackTabId = '';
      }
      if (STATE._pendingRestoreTab && STATE._pendingRestoreTab === modDef.tabId) {
        STATE.tab = modDef.tabId;
        STATE._pendingRestoreTab = '';
      }
    }

    const btn = h('button', 'dlb-tab' + (STATE.tab === modDef.tabId ? ' is-active' : ''), modDef.label || modDef.id);
    btn.type = 'button';
    btn.title = `${modDef.label || modDef.id} · ${modDef.zhLabel || ''}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setTabsMenuOpen(false);
      closePopup();
      switchTab(modDef.tabId);
    });
    UI.tabBtns[modDef.tabId] = btn;
    UI.tabsWrap.append(btn);

    UI.panes[modDef.tabId] = inst.pane;
    UI.viewport.insertBefore(inst.pane, UI.popMask || null);
    applyVisibleTabs();
    return true;
  }

  let lastRegisteredModId = '';
  const USB_STUDIO_HOST = {
    version: VERSION,
    registerModule(modDef) {
      if (!modDef || !modDef.id) return;
      EXT_MOD_REGISTRY.set(modDef.id, modDef);
      lastRegisteredModId = modDef.id;
    },
  };
  try { win.__USB_STUDIO_HOST__ = USB_STUDIO_HOST; } catch (_) {}
  try { window.__USB_STUDIO_HOST__ = USB_STUDIO_HOST; } catch (_) {}

  const EXT_MOD_MANIFEST_TTL_MS = 120000;
  let extModManifestCache = { folder: '', ts: 0, files: null, commitSha: '' };
  let extModManifestInflight = null;
  let ghApiRateLimitedUntil = 0;

  function normalizeExtFileKey(name) {
    return String(name || '')
      .trim()
      .toLowerCase()
      .replace(/\.js$/i, '')
      .replace(/[\s_-]+/g, '');
  }

  function getExtModFolder() {
    return String(STATE.extModFolder || 'modules').trim().replace(/^\/+|\/+$/g, '') || 'modules';
  }

  function extractModVersionNum(codeStr) {
    const m = String(codeStr || '').match(/\bversion\s*:\s*['"]([0-9]+(?:\.[0-9]+)*)['"]/);
    if (!m) return null;
    return m[1].split('.').map((n) => parseInt(n, 10) || 0);
  }

  function compareModVer(a, b) {
    if (!a || !b) return 0;
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const av = a[i] || 0;
      const bv = b[i] || 0;
      if (av !== bv) return av > bv ? 1 : -1;
    }
    return 0;
  }

  async function fetchFolderFilesFromJsDelivrData(folder) {
    try {
      const res = await fetch(
        `https://data.jsdelivr.com/v1/package/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${encodeURIComponent(CLOUD_BRANCH)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const segs = folder.split('/').filter(Boolean);
      let nodeList = Array.isArray(data && data.files) ? data.files : null;
      for (const seg of segs) {
        if (!Array.isArray(nodeList)) return null;
        const dir = nodeList.find(
          (it) => it && it.type === 'directory' && String(it.name || '').toLowerCase() === seg.toLowerCase()
        );
        nodeList = dir && Array.isArray(dir.files) ? dir.files : null;
      }
      if (!Array.isArray(nodeList)) return null;
      return nodeList
        .filter((it) => it && it.type === 'file' && typeof it.name === 'string')
        .map((it) => ({ name: it.name, sha: String(it.hash || ''), download_url: '' }));
    } catch (_) {
      return null;
    }
  }

  async function fetchExtFolderManifestFromCloud(force = false) {
    const folder = getExtModFolder();
    const now = Date.now();
    if (
      !force &&
      extModManifestCache.folder === folder &&
      extModManifestCache.files &&
      now - extModManifestCache.ts < EXT_MOD_MANIFEST_TTL_MS
    ) {
      return extModManifestCache;
    }
    if (!force && extModManifestInflight && extModManifestInflight.folder === folder) {
      return extModManifestInflight.promise;
    }

    const encodedFolder = folder.split('/').map((seg) => encodeURIComponent(seg)).join('/');
    const run = (async () => {
      let files = null;
      let commitSha = '';
      if (Date.now() >= ghApiRateLimitedUntil) {
        const headers = { Accept: 'application/vnd.github.v3+json' };
        const [contentsRes, commitRes] = await Promise.allSettled([
          fetch(
            `https://api.github.com/repos/${CLOUD_OWNER}/${CLOUD_REPO}/contents/${encodedFolder}?ref=${encodeURIComponent(CLOUD_BRANCH)}`,
            { cache: 'no-store', headers }
          ),
          fetch(
            `https://api.github.com/repos/${CLOUD_OWNER}/${CLOUD_REPO}/commits/${encodeURIComponent(CLOUD_BRANCH)}`,
            { cache: 'no-store', headers }
          ),
        ]);

        if (contentsRes.status === 'fulfilled' && contentsRes.value) {
          if (contentsRes.value.status === 403 || contentsRes.value.status === 429) {
            ghApiRateLimitedUntil = Date.now() + 10 * 60 * 1000;
          } else if (contentsRes.value.ok) {
            try {
              const data = await contentsRes.value.json();
              if (Array.isArray(data)) {
                files = data.filter((it) => it && it.type === 'file' && typeof it.name === 'string');
              }
            } catch (_) {}
          }
        }
        if (commitRes.status === 'fulfilled' && commitRes.value) {
          if (commitRes.value.status === 403 || commitRes.value.status === 429) {
            ghApiRateLimitedUntil = Date.now() + 10 * 60 * 1000;
          } else if (commitRes.value.ok) {
            try {
              const cdata = await commitRes.value.json();
              if (cdata && typeof cdata.sha === 'string' && cdata.sha.length >= 7) {
                commitSha = cdata.sha;
              }
            } catch (_) {}
          }
        }
      }

      if (!files) {
        files = await fetchFolderFilesFromJsDelivrData(folder);
      }

      const result = { folder, ts: Date.now(), files, commitSha };
      if (files || commitSha) {
        extModManifestCache = result;
      }
      return result;
    })();

    extModManifestInflight = { folder, promise: run };
    try {
      return await run;
    } finally {
      if (extModManifestInflight && extModManifestInflight.promise === run) {
        extModManifestInflight = null;
      }
    }
  }

  function matchAllExtManifestFiles(files, meta) {
    if (!Array.isArray(files) || !meta) return [];
    const targetKey = normalizeExtFileKey(meta.file);
    const idKey = normalizeExtFileKey(meta.id);
    const lblKey = normalizeExtFileKey(meta.label);
    return files.filter((f) => {
      if (!f || typeof f.name !== 'string') return false;
      const lower = f.name.toLowerCase();
      if (lower === String(meta.file || '').toLowerCase()) return true;
      const k = normalizeExtFileKey(f.name);
      return k === targetKey || k === idKey || (lblKey && k === lblKey);
    });
  }

  function matchExtManifestFile(files, meta) {
    const all = matchAllExtManifestFiles(files, meta);
    return all.length ? all[0] : null;
  }

  function buildExtFilenameCandidates(meta, matchedEntries) {
    const out = [];
    const push = (n) => {
      const s = String(n || '').trim();
      if (s && !out.includes(s)) out.push(s);
    };
    if (Array.isArray(matchedEntries)) {
      matchedEntries.forEach((e) => { if (e && e.name) push(e.name); });
    } else if (matchedEntries && matchedEntries.name) {
      push(matchedEntries.name);
    }
    const baseFile = String((meta && meta.file) || '').trim();
    if (baseFile) {
      const stem = baseFile.replace(/\.js$/i, '');
      const capFirst = stem.charAt(0).toUpperCase() + stem.slice(1);
      push(`${capFirst}.js`);
      push(baseFile);
      if (stem.includes('-')) {
        const capDash = stem.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
        const capSpace = stem.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
        push(`${capDash}.js`);
        push(`${capSpace}.js`);
      }
    }
    if (meta && meta.label) {
      push(`${meta.label}.js`);
      push(`${String(meta.label).toLowerCase()}.js`);
    }
    return out;
  }

  async function fetchTextWithTimeout(url, timeoutMs = 6500) {
    try {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const t = ctrl ? win.setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, timeoutMs) : 0;
      const res = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (t) win.clearTimeout(t);
      if (!res.ok) return '';
      const txt = await res.text();
      return (txt && txt.includes('registerModule')) ? txt : '';
    } catch (_) {
      return '';
    }
  }

  async function fetchExtModuleCodeFromCloud(meta, options = {}) {
    const { forceManifest = false, manifest: preloadedManifest = null } = options || {};
    const folder = getExtModFolder();
    const manifest = preloadedManifest || (await fetchExtFolderManifestFromCloud(forceManifest));
    const matchedEntries = matchAllExtManifestFiles(manifest && manifest.files, meta);
    const entryByName = new Map();
    matchedEntries.forEach((e) => { if (e && e.name) entryByName.set(e.name, e); });
    const candidates = buildExtFilenameCandidates(meta, matchedEntries);
    const commitSha = (manifest && manifest.commitSha) || '';
    const bust = `t=${Date.now()}`;

    const tryCandidateFresh = async (fileName) => {
      const encodedPath = `${folder}/${fileName}`.split('/').map((seg) => encodeURIComponent(seg)).join('/');
      const entry = entryByName.get(fileName) || null;
      const rawUrl = `https://raw.githubusercontent.com/${CLOUD_OWNER}/${CLOUD_REPO}/${CLOUD_BRANCH}/${encodedPath}`;
      const urls = [];
      if (commitSha) {
        urls.push(
          `https://cdn.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${commitSha}/${encodedPath}`,
          `https://fastly.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${commitSha}/${encodedPath}`
        );
      }
      if (entry && entry.download_url) {
        urls.push(`${entry.download_url}${entry.download_url.includes('?') ? '&' : '?'}${bust}`);
      }
      urls.push(
        `${rawUrl}?${bust}`,
        `https://ghfast.top/${rawUrl}?${bust}`,
        `https://gh-proxy.com/${rawUrl}?${bust}`
      );
      for (const u of urls) {
        const txt = await fetchTextWithTimeout(u, 6500);
        if (txt) {
          return { code: txt, sha: (entry && entry.sha) || '', fileName };
        }
      }
      return null;
    };

    // If multiple matching files exist in manifest (e.g. both Bookmarks.js and bookmarks.js), check all matched and pick highest version!
    const results = [];
    const primaryList = matchedEntries.length > 1 ? matchedEntries.map((e) => e.name) : candidates;
    for (const fileName of primaryList) {
      const hit = await tryCandidateFresh(fileName);
      if (hit) {
        results.push(hit);
        if (matchedEntries.length <= 1) break;
      }
    }

    if (results.length) {
      results.sort((a, b) => compareModVer(extractModVersionNum(b.code), extractModVersionNum(a.code)));
      return results[0];
    }

    // Last-resort fallback: jsDelivr @main (only if all fresh raw/proxy sources failed)
    for (const fileName of candidates) {
      const encodedPath = `${folder}/${fileName}`.split('/').map((seg) => encodeURIComponent(seg)).join('/');
      const entry = entryByName.get(fileName) || null;
      const cdnUrls = [
        `https://cdn.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${encodedPath}?${bust}`,
        `https://fastly.jsdelivr.net/gh/${CLOUD_OWNER}/${CLOUD_REPO}@${CLOUD_BRANCH}/${encodedPath}?${bust}`,
      ];
      for (const u of cdnUrls) {
        const txt = await fetchTextWithTimeout(u, 5500);
        if (txt) {
          return { code: txt, sha: (entry && entry.sha) || '', fileName };
        }
      }
    }
    return { code: '', sha: '', fileName: candidates[0] || meta.file };
  }

  function execExtModuleCode(codeStr) {
    const fn = new Function('window', codeStr);
    fn(win);
  }

  async function checkAndHotUpdateExtModule(meta, cachedCode, cachedSha) {
    if (!meta || cachedSha === 'local') return;
    try {
      const manifest = await fetchExtFolderManifestFromCloud(false);
      const entry = matchExtManifestFile(manifest && manifest.files, meta);
      const remoteSha = (entry && entry.sha) || '';
      if (remoteSha && cachedSha && remoteSha === cachedSha) {
        return;
      }
      if (!entry && !(manifest && manifest.commitSha)) {
        return;
      }
      const fetched = await fetchExtModuleCodeFromCloud(meta, { manifest });
      if (!fetched || !fetched.code) return;
      const newCode = fetched.code;
      const newSha = fetched.sha || remoteSha || '';
      const changed = newCode !== cachedCode;
      if (changed || (newSha && newSha !== cachedSha)) {
        await IDB.set(`usb_ext_mod_code_${meta.id}`, newCode);
        if (newSha) await IDB.set(`usb_ext_mod_sha_${meta.id}`, newSha);
      }
      if (!changed) return;
      if (!STATE.extModEnabled.includes(meta.id) || dead) return;
      EXT_MOD_REGISTRY.delete(meta.id);
      execExtModuleCode(newCode);
      const def = EXT_MOD_REGISTRY.get(meta.id);
      if (def && mountExtModuleDef(def, { preserveVisibility: true })) {
        if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
        toast(`扩展模块「${meta.zhLabel}」已自动更新至最新版`, 'success');
      }
    } catch (_) {}
  }

  async function enableExtModule(modId, options = {}) {
    const { forceCloud = false, silent = false, fromBootRestore = false } = options || {};
    const meta = EXT_MODULES_CATALOG.find((m) => m.id === modId) || null;
    if (EXT_MOD_LOADING.has(modId)) return false;
    EXT_MOD_LOADING.add(modId);
    if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();

    try {
      const cacheKey = `usb_ext_mod_code_${modId}`;
      const shaKey = `usb_ext_mod_sha_${modId}`;
      const prevCodeStr = String((await IDB.get(cacheKey)) || '');
      const prevSha = String((await IDB.get(shaKey)) || '');
      let codeStr = (forceCloud && meta) ? '' : prevCodeStr;
      let loadedFromCache = !!codeStr;
      let fetchedSha = prevSha;

      if (!codeStr && meta) {
        let fetched = await fetchExtModuleCodeFromCloud(meta, { forceManifest: forceCloud, purgeCdn: forceCloud });
        if ((!fetched || !fetched.code) && !forceCloud) {
          fetched = await fetchExtModuleCodeFromCloud(meta, { forceManifest: true, purgeCdn: true });
        }
        codeStr = (fetched && fetched.code) || '';
        fetchedSha = (fetched && fetched.sha) || '';
        if (forceCloud && prevCodeStr && codeStr) {
          const prevV = extractModVersionNum(prevCodeStr);
          const nextV = extractModVersionNum(codeStr);
          if (prevV && nextV && compareModVer(nextV, prevV) < 0) {
            codeStr = prevCodeStr;
            fetchedSha = prevSha;
            if (!silent) toast(`CDN 节点尚未同步完成，已保留本地较新版本（v${prevV.join('.')}）`, 'info');
          }
        }
        if (codeStr) {
          await IDB.set(cacheKey, codeStr);
          if (fetchedSha) await IDB.set(shaKey, fetchedSha);
          else try { await IDB.del(shaKey); } catch (_) {}
        }
      }
      if (!codeStr) {
        if (!silent && meta) toast(`未能从仓库 ${getExtModFolder()}/${meta.file} 拉取模块，可检查目录名或点「本地导入」`, 'warning');
        return false;
      }
      EXT_MOD_REGISTRY.delete(modId);
      lastRegisteredModId = '';
      execExtModuleCode(codeStr);
      const def = EXT_MOD_REGISTRY.get(modId) || (lastRegisteredModId ? EXT_MOD_REGISTRY.get(lastRegisteredModId) : null);
      if (!def) {
        if (!silent) toast(`模块 ${meta ? meta.file : modId} 格式无效`, 'warning');
        return false;
      }
      const wasAlreadyMounted = EXT_MOD_INSTANCES.has(def.id);
      const ok = mountExtModuleDef(def, { preserveVisibility: Boolean(fromBootRestore || (forceCloud && wasAlreadyMounted)) });
      if (ok) {
        EXT_MOD_UPDATES.delete(modId);
        EXT_MOD_NEW.delete(modId);
        if (!Array.isArray(STATE.extModSeenIds)) STATE.extModSeenIds = [];
        if (!STATE.extModSeenIds.includes(modId)) STATE.extModSeenIds.push(modId);
        syncStoreUpdateDot();
        if (!meta) recordLocalExtMeta(def);
        if (!STATE.extModEnabled.includes(modId)) STATE.extModEnabled.push(modId);
        if (!fromBootRestore) persistUiPrefs();
        if (!silent) {
          const dispName = (meta && meta.zhLabel) || def.zhLabel || def.label || modId;
          const verStr = def && def.version ? ` v${def.version}` : '';
          if (forceCloud && prevCodeStr && codeStr === prevCodeStr) {
            toast(`「${dispName}」已是最新${verStr}`, 'info');
          } else if (forceCloud && prevCodeStr) {
            toast(`已更新「${dispName}」至${verStr || '最新版'}`, 'success');
          } else {
            toast(`已加载「${dispName}」${verStr}`, 'success');
          }
        }
        if (meta && loadedFromCache && !forceCloud && prevSha !== 'local') {
          checkAndHotUpdateExtModule(meta, codeStr, prevSha);
        }
      }
      return ok;
    } catch (err) {
      if (!silent) toast(`加载模块失败：${err?.message || '未知错误'}`, 'error');
      return false;
    } finally {
      EXT_MOD_LOADING.delete(modId);
      if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
    }
  }

  function disableExtModule(modId) {
    EXT_MOD_UPDATES.delete(modId);
    syncStoreUpdateDot();
    const inst = EXT_MOD_INSTANCES.get(modId);
    const removedTabId = inst ? inst.tabId : '';
    unmountExtModule(modId);
    if (removedTabId && Array.isArray(STATE._savedVisibleTabsRaw)) {
      STATE._savedVisibleTabsRaw = STATE._savedVisibleTabsRaw.filter((id) => id !== removedTabId);
    }
    STATE.extModEnabled = (STATE.extModEnabled || []).filter((id) => id !== modId);
    persistUiPrefs();
    if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
  }

  async function clearExtModuleCache(modId) {
    const meta = EXT_MODULES_CATALOG.find((m) => m.id === modId);
    const localMeta = (STATE.extLocalMeta && STATE.extLocalMeta[modId]) || null;
    disableExtModule(modId);
    EXT_MOD_REGISTRY.delete(modId);
    if (STATE.extLocalMeta && Object.prototype.hasOwnProperty.call(STATE.extLocalMeta, modId)) {
      delete STATE.extLocalMeta[modId];
      persistUiPrefs();
    }
    extModManifestCache = { folder: '', ts: 0, files: null, commitSha: '' };
    try { await IDB.del(`usb_ext_mod_code_${modId}`); } catch (_) {}
    try { await IDB.del(`usb_ext_mod_sha_${modId}`); } catch (_) {}
    if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
    if (!meta) {
      toast(`已删除本地模块「${(localMeta && (localMeta.zhLabel || localMeta.label)) || modId}」`, 'info');
    } else {
      toast(`已卸载并清除「${meta.zhLabel}」缓存，下次开启将重新拉取`, 'info');
    }
  }

  async function clearAllExtModuleCaches() {
    extModManifestCache = { folder: '', ts: 0, files: null, commitSha: '' };
    for (const meta of EXT_MODULES_CATALOG) {
      disableExtModule(meta.id);
      EXT_MOD_REGISTRY.delete(meta.id);
      try { await IDB.del(`usb_ext_mod_code_${meta.id}`); } catch (_) {}
      try { await IDB.del(`usb_ext_mod_sha_${meta.id}`); } catch (_) {}
    }
    if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
    toast('已清除全部云端扩展模块的本地缓存', 'info');
  }

  function openExtFolderPopup() {
    const title = h('div', 'dlb-pop-title', '设置仓库扩展模块目录');
    const desc = h('div', 'dlb-pop-desc', `当前仓库：${CLOUD_OWNER}/${CLOUD_REPO}（分支 ${CLOUD_BRANCH}）。填写存放 floor-jump.js / bookmarks.js 的子文件夹名称：`);
    const inp = h('input', 'dlb-input');
    inp.type = 'text';
    inp.value = STATE.extModFolder || 'modules';
    inp.placeholder = '例如 modules';
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') okBtn.click();
    });
    const btns = h('div', 'dlb-pop-btns');
    const cancelBtn = h('button', 'dlb-btn', '取消');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closePopup);
    const okBtn = h('button', 'dlb-btn is-primary', '保存');
    okBtn.type = 'button';
    okBtn.addEventListener('click', () => {
      const val = inp.value.trim().replace(/^\/+|\/+$/g, '') || 'modules';
      STATE.extModFolder = val;
      persistUiPrefs();
      closePopup();
      toast(`扩展模块目录已设为「${val}」`, 'success');
      if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
    });
    btns.append(cancelBtn, okBtn);
    showPopup([title, desc, inp, btns]);
  }

  function renderTabsMenu() {
    if (!UI.tabsMenu) return;
    const prevListEl = UI.tabsMenu.querySelector('.dlb-tabs-menu-scroll');
    const prevScrollTop = prevListEl ? prevListEl.scrollTop : 0;
    UI.tabsMenu.textContent = '';

    const edgeItem = h('button', 'dlb-tabs-menu-item' + (STATE.showEdgeHandle ? ' is-checked' : ''));
    edgeItem.type = 'button';
    const edgeLbl = h('span', 'dlb-tabs-menu-label');
    edgeLbl.append(
      h('span', 'dlb-tabs-menu-en', '右侧贴边条'),
      h('span', 'dlb-tabs-menu-zh', STATE.showEdgeHandle ? '显示中' : '仅魔法棒')
    );
    edgeItem.append(edgeLbl, h('span', 'dlb-tabs-menu-toggle'));
    edgeItem.addEventListener('click', (e) => {
      e.stopPropagation();
      STATE.showEdgeHandle = !STATE.showEdgeHandle;
      persistUiPrefs();
      syncEdgeHandleVisibility();
      renderTabsMenu();
      toast(STATE.showEdgeHandle ? '已显示右侧贴边呼出条（可上下拖动）' : '已隐藏贴边条，可从魔法棒菜单展开', 'info');
    });
    UI.tabsMenu.append(edgeItem);

    const vpW = win.innerWidth || 640;
    const minSafeW = vpW < 420 ? 250 : 280;
    const maxSafeW = Math.max(minSafeW + 40, Math.min(640, Math.round(vpW * 0.94)));
    const narrowW = Math.round(minSafeW + (maxSafeW - minSafeW) * 0.25);
    const midW = Math.round(minSafeW + (maxSafeW - minSafeW) * 0.62);
    const wideW = maxSafeW;

    const lockMenuFixed = () => {
      if (!UI.tabsMenu) return;
      const mRect = UI.tabsMenu.getBoundingClientRect();
      UI.tabsMenu.style.setProperty('position', 'fixed', 'important');
      UI.tabsMenu.style.setProperty('left', `${Math.round(mRect.left)}px`, 'important');
      UI.tabsMenu.style.setProperty('top', `${Math.round(mRect.top)}px`, 'important');
      UI.tabsMenu.style.setProperty('width', `${Math.round(mRect.width)}px`, 'important');
      UI.tabsMenu.style.setProperty('right', 'auto', 'important');
    };
    const unlockMenuFixed = () => {
      if (!UI.tabsMenu) return;
      UI.tabsMenu.style.removeProperty('position');
      UI.tabsMenu.style.removeProperty('left');
      UI.tabsMenu.style.removeProperty('top');
      UI.tabsMenu.style.removeProperty('width');
      UI.tabsMenu.style.removeProperty('right');
    };

    const widthSec = h('div', 'usb-width-sec');
    const widthHead = h('div', 'usb-width-head');
    widthHead.append(h('span', 'dlb-tabs-menu-title', '侧边栏宽度'));
    const widthValEl = h('span', 'usb-width-val', STATE.drawerWidth ? `${STATE.drawerWidth}px` : '自动');
    widthHead.append(widthValEl);

    const widthRange = h('input', 'usb-width-range');
    widthRange.type = 'range';
    widthRange.min = String(minSafeW);
    widthRange.max = String(maxSafeW);
    widthRange.step = '2';
    const curMeasuredW = UI.drawer ? Math.round(UI.drawer.getBoundingClientRect().width) : midW;
    widthRange.value = String(clamp(STATE.drawerWidth || curMeasuredW || midW, minSafeW, maxSafeW));

    const widthPresets = h('div', 'usb-width-presets');
    const presetDefs = [
      { label: '自动', val: 0 },
      { label: '窄', val: narrowW },
      { label: '中', val: midW },
      { label: '宽', val: wideW },
    ];
    const presetBtns = [];
    const syncWidthControls = () => {
      widthValEl.textContent = STATE.drawerWidth ? `${STATE.drawerWidth}px` : '自动';
      presetBtns.forEach(({ btn, val }) => btn.classList.toggle('is-active', STATE.drawerWidth === val));
      if (STATE.drawerWidth) widthRange.value = String(clamp(STATE.drawerWidth, minSafeW, maxSafeW));
      syncRangeTrackPct(widthRange);
    };
    syncRangeTrackPct(widthRange);
    let widthRaf = 0;
    presetDefs.forEach((pr) => {
      const pb = h('button', 'usb-width-pill' + (STATE.drawerWidth === pr.val ? ' is-active' : ''), pr.label);
      pb.type = 'button';
      pb.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockMenuFixed();
        STATE.drawerWidth = pr.val;
        applyDrawerWidth(true);
        persistUiPrefs();
        syncWidthControls();
      });
      presetBtns.push({ btn: pb, val: pr.val });
      widthPresets.append(pb);
    });
    widthRange.addEventListener('pointerdown', (e) => { e.stopPropagation(); lockMenuFixed(); });
    widthRange.addEventListener('touchstart', (e) => { e.stopPropagation(); lockMenuFixed(); }, { passive: true });
    widthRange.addEventListener('input', (e) => {
      e.stopPropagation();
      const nextW = clamp(Math.round(Number(widthRange.value) || midW), minSafeW, maxSafeW);
      STATE.drawerWidth = nextW;
      widthValEl.textContent = `${nextW}px`;
      presetBtns.forEach(({ btn, val }) => btn.classList.toggle('is-active', STATE.drawerWidth === val));
      if (!widthRaf) {
        widthRaf = win.requestAnimationFrame(() => {
          widthRaf = 0;
          applyDrawerWidth(false);
        });
      }
    });
    const finishWidthDrag = (e) => {
      e.stopPropagation();
      unlockMenuFixed();
      applyDrawerWidth(false);
      persistUiPrefs();
    };
    widthRange.addEventListener('change', finishWidthDrag);
    widthRange.addEventListener('pointerup', finishWidthDrag);
    widthRange.addEventListener('touchend', finishWidthDrag);
    widthSec.append(widthHead, widthRange, widthPresets);
    UI.tabsMenu.append(widthSec);

    const heightSec = h('div', 'usb-width-sec');
    const heightHead = h('div', 'usb-width-head');
    heightHead.append(h('span', 'dlb-tabs-menu-title', '侧边栏高度'));
    const heightValEl = h('span', 'usb-width-val', STATE.drawerHeight ? `${STATE.drawerHeight}%` : '自动');
    heightHead.append(heightValEl);

    const heightRange = h('input', 'usb-width-range');
    heightRange.type = 'range';
    heightRange.min = '50';
    heightRange.max = '100';
    heightRange.step = '1';
    heightRange.value = String(STATE.drawerHeight || 100); syncRangeTrackPct(heightRange);

    const heightPresets = h('div', 'usb-width-presets');
    const hPresetDefs = [
      { label: '自动', val: 0 },
      { label: '最小', val: 55 },
      { label: '中', val: 75 },
      { label: '高', val: 90 },
    ];
    const hPresetBtns = [];
    const syncHeightControls = () => {
      heightValEl.textContent = STATE.drawerHeight ? `${STATE.drawerHeight}%` : '自动';
      hPresetBtns.forEach(({ btn, val }) => btn.classList.toggle('is-active', STATE.drawerHeight === val));
      heightRange.value = String(STATE.drawerHeight || 100); syncRangeTrackPct(heightRange);
    };
    let heightRaf = 0;
    hPresetDefs.forEach((pr) => {
      const pb = h('button', 'usb-width-pill' + (STATE.drawerHeight === pr.val ? ' is-active' : ''), pr.label);
      pb.type = 'button';
      pb.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockMenuFixed();
        STATE.drawerHeight = pr.val;
        applyDrawerHeight(true);
        persistUiPrefs();
        syncHeightControls();
      });
      hPresetBtns.push({ btn: pb, val: pr.val });
      heightPresets.append(pb);
    });
    heightRange.addEventListener('pointerdown', (e) => { e.stopPropagation(); lockMenuFixed(); });
    heightRange.addEventListener('touchstart', (e) => { e.stopPropagation(); lockMenuFixed(); }, { passive: true });
    heightRange.addEventListener('input', (e) => {
      e.stopPropagation();
      const rawH = clamp(Math.round(Number(heightRange.value) || 100), 50, 100);
      STATE.drawerHeight = rawH >= 100 ? 0 : rawH;
      heightValEl.textContent = STATE.drawerHeight ? `${STATE.drawerHeight}%` : '自动';
      hPresetBtns.forEach(({ btn, val }) => btn.classList.toggle('is-active', STATE.drawerHeight === val));
      if (!heightRaf) {
        heightRaf = win.requestAnimationFrame(() => {
          heightRaf = 0;
          applyDrawerHeight(false);
        });
      }
    });
    const finishHeightDrag = (e) => {
      e.stopPropagation();
      unlockMenuFixed();
      applyDrawerHeight(false);
      persistUiPrefs();
    };
    heightRange.addEventListener('change', finishHeightDrag);
    heightRange.addEventListener('pointerup', finishHeightDrag);
    heightRange.addEventListener('touchend', finishHeightDrag);
    heightSec.append(heightHead, heightRange, heightPresets);
    UI.tabsMenu.append(heightSec);

    const head = h('div', 'dlb-tabs-menu-head');
    head.style.marginTop = '4px';
    head.style.paddingTop = '6px';
    head.style.borderTop = '1px solid var(--dlb-divider)';
    head.append(h('span', 'dlb-tabs-menu-title', '显示页面'));
    if (STATE.visibleTabs.length < TABS.length) {
      const resetBtn = h('button', 'dlb-tabs-menu-reset', '全部显示');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        STATE.visibleTabs = getOrderedTabIds();
        STATE._savedVisibleTabsRaw = [...STATE.visibleTabs];
        persistUiPrefs();
        applyVisibleTabs();
        renderTabsMenu();
      });
      head.append(resetBtn);
    }
    UI.tabsMenu.append(head);

    const listScroll = h('div', 'dlb-tabs-menu-scroll');
    const orderedTabs = getOrderedTabs();
    const visibleTabsList = orderedTabs.filter((t) => STATE.visibleTabs.includes(t.id));
    const hiddenTabsList = orderedTabs.filter((t) => !STATE.visibleTabs.includes(t.id));

    const toggleTabVisibility = (tabId, isCurrentlyOn) => {
      if (isCurrentlyOn) {
        if (STATE.visibleTabs.length <= 1) {
          toast('至少保留 1 个显示页面', 'warning');
          return;
        }
        const nextVis = visibleTabsList.map((x) => x.id).filter((id) => id !== tabId);
        rebuildTabOrderFromVisible(nextVis);
      } else {
        const nextVis = [...visibleTabsList.map((x) => x.id), tabId];
        rebuildTabOrderFromVisible(nextVis);
      }
      persistUiPrefs();
      applyVisibleTabs();
      renderTabsMenu();
    };

    const onHdr = h('div', 'dlb-tabs-menu-sec-hdr is-on');
    const onHdrLeft = h('span', 'dlb-tabs-menu-sec-left');
    onHdrLeft.append(h('span', 'dlb-tabs-menu-sec-dot'), h('span', '', `已显示 (${visibleTabsList.length})`));
    onHdr.append(onHdrLeft, h('span', 'dlb-tabs-menu-sec-hint', '↑↓ 排序'));
    listScroll.append(onHdr);

    visibleTabsList.forEach((t, idx) => {
      const row = h('div', 'dlb-tabs-menu-row is-on');
      const mainBtn = h('button', 'dlb-tabs-menu-row-main');
      mainBtn.type = 'button';
      mainBtn.title = `点击隐藏 ${t.label}`;
      mainBtn.append(
        h('span', 'dlb-tabs-menu-en', t.label),
        h('span', 'dlb-tabs-menu-zh', TAB_ZH_HINTS[t.id] || '')
      );
      mainBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTabVisibility(t.id, true);
      });

      const acts = h('div', 'dlb-tabs-menu-acts');
      const upBtn = h('button', 'dlb-tabs-menu-move', '↑');
      upBtn.type = 'button';
      upBtn.title = '上移（靠前显示）';
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveVisibleTab(t.id, -1);
      });

      const downBtn = h('button', 'dlb-tabs-menu-move', '↓');
      downBtn.type = 'button';
      downBtn.title = '下移（靠后显示）';
      downBtn.disabled = idx === visibleTabsList.length - 1;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveVisibleTab(t.id, 1);
      });

      const swBtn = h('button', 'dlb-tabs-menu-swbtn');
      swBtn.type = 'button';
      swBtn.title = `隐藏 ${t.label}`;
      swBtn.append(h('span', 'dlb-tabs-menu-toggle'));
      swBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTabVisibility(t.id, true);
      });

      acts.append(upBtn, downBtn, swBtn);
      row.append(mainBtn, acts);
      listScroll.append(row);
    });

    if (hiddenTabsList.length > 0) {
      const offHdr = h('div', 'dlb-tabs-menu-sec-hdr is-off');
      const offHdrLeft = h('span', 'dlb-tabs-menu-sec-left');
      offHdrLeft.append(h('span', 'dlb-tabs-menu-sec-dot'), h('span', '', `未显示 (${hiddenTabsList.length})`));
      offHdr.append(offHdrLeft, h('span', 'dlb-tabs-menu-sec-hint', '点击开启'));
      listScroll.append(offHdr);

      hiddenTabsList.forEach((t) => {
        const row = h('div', 'dlb-tabs-menu-row is-off');
        const mainBtn = h('button', 'dlb-tabs-menu-row-main');
        mainBtn.type = 'button';
        mainBtn.title = `点击显示 ${t.label}`;
        mainBtn.append(
          h('span', 'dlb-tabs-menu-en', t.label),
          h('span', 'dlb-tabs-menu-zh', TAB_ZH_HINTS[t.id] || '')
        );
        const swBtn = h('button', 'dlb-tabs-menu-swbtn');
        swBtn.type = 'button';
        swBtn.title = `显示 ${t.label}`;
        swBtn.append(h('span', 'dlb-tabs-menu-toggle'));
        const onTurnOn = (e) => {
          e.stopPropagation();
          toggleTabVisibility(t.id, false);
        };
        row.addEventListener('click', onTurnOn);
        mainBtn.addEventListener('click', onTurnOn);
        swBtn.addEventListener('click', onTurnOn);
        row.append(mainBtn, swBtn);
        listScroll.append(row);
      });
    }
    UI.tabsMenu.append(listScroll);
    if (prevScrollTop > 0) listScroll.scrollTop = prevScrollTop;

  }

  function setStoreOpen(force) {
    const nextOpen = typeof force === 'boolean' ? force : !STATE.storeOpen;
    if (!nextOpen && STATE.storeOpen && storeViewedNewTab) {
      markAllNewExtModulesSeen();
      storeViewedNewTab = false;
    }
    STATE.storeOpen = nextOpen;
    if (STATE.storeOpen) {
      setTabsMenuOpen(false);
      closeAllStripPopovers('');
      closePopup();
      refreshNewExtModulesSet();
      renderStorePanel();
    }
    if (UI.storeOverlay) UI.storeOverlay.classList.toggle('is-open', STATE.storeOpen);
    if (UI.storeBtn) {
      UI.storeBtn.classList.toggle('is-active', STATE.storeOpen);
      UI.storeBtn.setAttribute('aria-expanded', STATE.storeOpen ? 'true' : 'false');
    }
  }

  const STORE_MOD_ICONS = {
    music: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    greetings: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>',
    persona: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
    friends: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    journal: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    lore: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    api: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="3"/></svg>',
    preset: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    regex: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>',
    covers: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    texts: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    themes: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    palette: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".8" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".8" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".8" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".8" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-1 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"/></svg>',
    lab: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2.25h12.4A1.5 1.5 0 0 0 19.5 19L14 9.5V3"/><path d="M7.5 15h9"/></svg>',
    fonts: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L10.5 4h3L20 20"/><line x1="6.5" y1="14.5" x2="17.5" y2="14.5"/></svg>',
    bind: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    scripts: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    'floor-jump': '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    bookmarks: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    memo: '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
  };

  function recordLocalExtMeta(def, fileName = '') {
    if (!def || !def.id) return;
    if (EXT_MODULES_CATALOG.some((m) => m.id === def.id)) return;
    if (!STATE.extLocalMeta || typeof STATE.extLocalMeta !== 'object' || Array.isArray(STATE.extLocalMeta)) {
      STATE.extLocalMeta = {};
    }
    const prev = STATE.extLocalMeta[def.id] || {};
    STATE.extLocalMeta[def.id] = {
      id: def.id,
      tabId: def.tabId || prev.tabId || def.id,
      label: String(def.label || prev.label || def.id),
      zhLabel: String(def.zhLabel || prev.zhLabel || def.label || def.id),
      desc: String(def.desc || def.description || prev.desc || (fileName ? `本地导入模块（${fileName}）` : '本地导入的扩展模块')),
      file: String(fileName || prev.file || `${def.id}.js`),
    };
  }

  function getStoreModulesCatalog() {
    const out = EXT_MODULES_CATALOG.slice();
    const seen = new Set(out.map((m) => m.id));
    const localMap = (STATE.extLocalMeta && typeof STATE.extLocalMeta === 'object') ? STATE.extLocalMeta : {};
    for (const [id, lm] of Object.entries(localMap)) {
      if (!id || seen.has(id) || !lm || typeof lm !== 'object') continue;
      seen.add(id);
      const regDef = EXT_MOD_REGISTRY.get(id);
      out.push({
        id,
        tabId: (regDef && regDef.tabId) || lm.tabId || id,
        label: String((regDef && regDef.label) || lm.label || id),
        zhLabel: String((regDef && regDef.zhLabel) || lm.zhLabel || lm.label || id),
        desc: String((regDef && (regDef.desc || regDef.description)) || lm.desc || '本地导入的扩展模块'),
        file: String(lm.file || `${id}.js`),
        isLocalCustom: true,
      });
    }
    for (const [id, inst] of EXT_MOD_INSTANCES.entries()) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const regDef = EXT_MOD_REGISTRY.get(id);
      out.push({
        id,
        tabId: (inst && inst.tabId) || (regDef && regDef.tabId) || id,
        label: String((regDef && regDef.label) || id),
        zhLabel: String((regDef && regDef.zhLabel) || (regDef && regDef.label) || id),
        desc: String((regDef && (regDef.desc || regDef.description)) || '本地导入的扩展模块'),
        file: `${id}.js`,
        isLocalCustom: true,
      });
    }
    return out;
  }

  function renderStorePanel() {
    if (!UI.storeList) return;
    const prevScroll = UI.storeList.scrollTop || 0;
    const isGrid = STATE.storeLayout === 'grid';
    UI.storeList.classList.toggle('is-grid', isGrid);
    if (UI.storeLayoutBtn) {
      UI.storeLayoutBtn.innerHTML = isGrid ? ICONS.layoutList : ICONS.layoutGrid;
      UI.storeLayoutBtn.title = isGrid ? '切换为列表视图（显示详细介绍）' : '切换为表格视图（紧凑无介绍）';
    }
    const catalog = getStoreModulesCatalog();
    const installedCnt = catalog.filter((m) => EXT_MOD_INSTANCES.has(m.id)).length;
    const updCnt = catalog.filter((m) => EXT_MOD_INSTANCES.has(m.id) && EXT_MOD_UPDATES.has(m.id)).length;
    const newCnt = catalog.filter((m) => EXT_MOD_NEW.has(m.id)).length;
    const localCnt = catalog.filter((m) => m.isLocalCustom).length;

    if (STATE.storeFilter === 'updates' && updCnt === 0) STATE.storeFilter = 'all';
    if (STATE.storeFilter === 'new' && newCnt === 0) STATE.storeFilter = 'all';
    if (STATE.storeFilter === 'local' && localCnt === 0) STATE.storeFilter = 'all';
    if (STATE.storeFilter === 'new' && newCnt > 0) storeViewedNewTab = true;

    if (UI.storeFilters) {
      UI.storeFilters.textContent = '';
      const defs = [
        ['all', '全部', ''],
        ['installed', '已安装', ''],
        ['available', '未安装', ''],
      ];
      if (localCnt > 0) defs.push(['local', `本地 ${localCnt}`, '']);
      if (updCnt > 0) defs.push(['updates', `待更新 ${updCnt}`, ' is-upd-seg']);
      if (newCnt > 0) defs.push(['new', `新功能 ${newCnt}`, ' is-new-seg']);
      defs.forEach(([key, lbl, extraCls]) => {
        const fb = h('button', 'usb-store-seg' + extraCls + (STATE.storeFilter === key ? ' is-active' : ''), lbl);
        fb.type = 'button';
        fb.addEventListener('click', () => {
          STATE.storeFilter = key;
          if (key === 'new') storeViewedNewTab = true;
          renderStorePanel();
        });
        UI.storeFilters.append(fb);
      });
    }

    const q = String(STATE.storeSearch || '').trim().toLowerCase();
    const list = catalog.filter((meta) => {
      const isOn = EXT_MOD_INSTANCES.has(meta.id);
      if (STATE.storeFilter === 'installed' && !isOn) return false;
      if (STATE.storeFilter === 'available' && isOn) return false;
      if (STATE.storeFilter === 'local' && !meta.isLocalCustom) return false;
      if (STATE.storeFilter === 'updates' && !(isOn && EXT_MOD_UPDATES.has(meta.id))) return false;
      if (STATE.storeFilter === 'new' && !EXT_MOD_NEW.has(meta.id)) return false;
      if (!q) return true;
      return (
        meta.label.toLowerCase().includes(q) ||
        (meta.zhLabel || '').toLowerCase().includes(q) ||
        (meta.desc || '').toLowerCase().includes(q) ||
        meta.id.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const au = EXT_MOD_INSTANCES.has(a.id) && EXT_MOD_UPDATES.has(a.id) ? 3 : (a.isLocalCustom ? 2 : (EXT_MOD_NEW.has(a.id) ? 1 : 0));
      const bu = EXT_MOD_INSTANCES.has(b.id) && EXT_MOD_UPDATES.has(b.id) ? 3 : (b.isLocalCustom ? 2 : (EXT_MOD_NEW.has(b.id) ? 1 : 0));
      if (au !== bu) return bu - au;
      return 0;
    });

    UI.storeList.textContent = '';
    if (!list.length) {
      UI.storeList.append(h('div', 'dlb-empty', q ? '没有匹配的扩展模块' : '当前分类暂无模块'));
      return;
    }

    const frag = doc.createDocumentFragment();
    list.forEach((meta) => {
      const isOn = EXT_MOD_INSTANCES.has(meta.id);
      const isBusy = EXT_MOD_LOADING.has(meta.id);
      const hasUpd = !meta.isLocalCustom && isOn && EXT_MOD_UPDATES.has(meta.id);
      const card = h('div', 'usb-store-card' + (isOn ? ' is-on' : '') + (hasUpd ? ' is-has-upd' : ''));

      const topRow = h('div', 'usb-store-top');
      const iconBox = h('div', 'usb-store-icon');
      iconBox.innerHTML = STORE_MOD_ICONS[meta.id] || '<svg viewBox="0 0 24 24" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>';
      iconBox.title = isOn ? `打开 ${meta.zhLabel}` : meta.zhLabel;

      const metaBox = h('div', 'usb-store-meta');
      const nameRow = h('div', 'usb-store-name-row');
      nameRow.append(h('span', 'usb-store-name', meta.label));
      const isNew = !meta.isLocalCustom && !isOn && EXT_MOD_NEW.has(meta.id);
      if (hasUpd) {
        nameRow.append(h('span', 'usb-store-badge is-upd', '有更新'));
      } else if (isNew) {
        nameRow.append(h('span', 'usb-store-badge is-new', '新功能'));
      } else if (meta.isLocalCustom) {
        const regDef = EXT_MOD_REGISTRY.get(meta.id);
        const verTag = regDef && regDef.version ? ` v${regDef.version}` : '';
        nameRow.append(h('span', 'usb-store-badge', isOn ? `本地 · 已启用${verTag}` : '本地导入'));
      } else if (isOn) {
        const regDef = EXT_MOD_REGISTRY.get(meta.id);
        const verTag = regDef && regDef.version ? ` v${regDef.version}` : '';
        nameRow.append(h('span', 'usb-store-badge', `已启用${verTag}`));
      }
      metaBox.append(nameRow, h('div', 'usb-store-zh', meta.zhLabel));

      const jumpIfOn = () => {
        if (!EXT_MOD_INSTANCES.has(meta.id)) return;
        setStoreOpen(false);
        switchTab(meta.tabId);
      };
      iconBox.addEventListener('click', jumpIfOn);
      metaBox.addEventListener('click', jumpIfOn);

      const primaryBtn = h(
        'button',
        'usb-store-get-btn' + (isOn && !hasUpd ? ' is-open-btn' : ''),
        isBusy ? (isOn ? '更新中…' : '加载中…') : (hasUpd ? '更新' : (isOn ? '打开' : (meta.isLocalCustom ? '启用' : '获取')))
      );
      primaryBtn.type = 'button';
      primaryBtn.disabled = isBusy;
      primaryBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (hasUpd) {
          await enableExtModule(meta.id, { forceCloud: true, silent: false });
          if (STATE.storeOpen) renderStorePanel();
        } else if (isOn) {
          jumpIfOn();
        } else {
          await enableExtModule(meta.id, { forceCloud: false, silent: false });
          if (STATE.storeOpen) renderStorePanel();
        }
      });

      if (isGrid) {
        const gHead = h('div', 'usb-store-grid-head');
        gHead.append(iconBox, metaBox);
        topRow.append(gHead, primaryBtn);
      } else {
        topRow.append(iconBox, metaBox, primaryBtn);
      }
      const descEl = h('p', 'usb-store-desc', meta.desc || meta.file);
      card.append(topRow, descEl);

      if (isOn || meta.isLocalCustom) {
        const foot = h('div', 'usb-store-foot');
        if (isOn && !meta.isLocalCustom) {
          const updBtn = h('button', 'usb-store-foot-btn');
          updBtn.type = 'button';
          updBtn.disabled = isBusy;
          updBtn.innerHTML = `${ICONS.refresh}<span>检查更新</span>`;
          updBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            await enableExtModule(meta.id, { forceCloud: true, silent: false });
            if (STATE.storeOpen) renderStorePanel();
          });
          foot.append(updBtn);
        }

        if (isOn) {
          const offBtn = h('button', 'usb-store-foot-btn');
          offBtn.type = 'button';
          offBtn.title = '关闭模块';
          offBtn.innerHTML = `${ICONS.close}<span>关闭模块</span>`;
          offBtn.disabled = isBusy;
          offBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            disableExtModule(meta.id);
            toast(`已关闭模块「${meta.zhLabel}」`, 'info');
            if (STATE.storeOpen) renderStorePanel();
          });
          foot.append(offBtn);
        }

        const delBtn = h('button', 'usb-store-foot-btn is-danger');
        delBtn.type = 'button';
        delBtn.disabled = isBusy;
        delBtn.innerHTML = `${ICONS.trash}<span>${meta.isLocalCustom ? '删除' : '删缓存'}</span>`;
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await clearExtModuleCache(meta.id);
          if (STATE.storeOpen) renderStorePanel();
        });

        foot.append(delBtn);
        card.append(foot);
      }

      frag.append(card);
    });
    UI.storeList.append(frag);
    if (prevScroll > 0) UI.storeList.scrollTop = prevScroll;
  }

  const renderedTabs = new Set();
  const TAB_RENDER_SIG = new Map();
  function invalidateTabCache(tabId) {
    if (tabId) TAB_RENDER_SIG.delete(tabId);
    else TAB_RENDER_SIG.clear();
  }
  let drawerRenderTimer = null;

  function clearHiddenTabDom(tabId) {
    renderedTabs.delete(tabId);
    invalidateTabCache(tabId);
    if (tabId === 'archive' && UI.archList) UI.archList.textContent = '';
    else {
      for (const inst of EXT_MOD_INSTANCES.values()) {
        if (inst && inst.tabId === tabId && typeof inst.onClear === 'function') {
          try { inst.onClear(); } catch (_) {}
          break;
        }
      }
    }
  }

  function renderActiveTabContent(tabId) {
    if (!STATE.open || !STATE.visibleTabs.includes(tabId)) return;
    renderedTabs.add(tabId);
    if (tabId === 'archive') renderArchivePage();
    else {
      for (const inst of EXT_MOD_INSTANCES.values()) {
        if (inst && inst.tabId === tabId && typeof inst.onShow === 'function') {
          inst.onShow();
          break;
        }
      }
    }
  }

  function applyVisibleTabs() {
    STATE.visibleTabs = normalizeVisibleTabs(STATE.visibleTabs);
    const orderedIds = getOrderedTabIds();
    orderedIds.forEach((id) => {
      const visible = STATE.visibleTabs.includes(id);
      const btn = UI.tabBtns && UI.tabBtns[id];
      if (btn) {
        btn.classList.toggle('is-hidden', !visible);
        if (UI.tabsWrap && btn.parentElement === UI.tabsWrap) {
          UI.tabsWrap.append(btn);
        }
      }
      if (!visible) clearHiddenTabDom(id);
    });
    if (!STATE.visibleTabs.includes(STATE.tab)) {
      STATE.tab = STATE.visibleTabs[0];
      if (STATE.open) switchTab(STATE.tab);
    }
  }

  function activateTabShell(tabId) {
    STATE.visibleTabs = normalizeVisibleTabs(STATE.visibleTabs);
    const resolvedId = STATE.visibleTabs.includes(tabId) ? tabId : STATE.visibleTabs[0];
    const target = TABS.find((t) => t.id === resolvedId) || TABS[0];
    STATE.tab = target.id;
    Object.entries(UI.tabBtns).forEach(([id, btn]) => {
      const act = id === target.id;
      btn.classList.toggle('is-active', act);
      if (act && STATE.open && btn.parentElement) {
        const wrap = btn.parentElement;
        const nextLeft = Math.max(0, btn.offsetLeft - (wrap.clientWidth - btn.offsetWidth) / 2);
        if (typeof wrap.scrollTo === 'function') {
          wrap.scrollTo({ left: nextLeft, behavior: 'smooth' });
        } else {
          wrap.scrollLeft = nextLeft;
        }
      }
    });
    Object.entries(UI.panes).forEach(([id, pane]) => pane.classList.toggle('is-active', id === target.id));
    if (UI.urlText) UI.urlText.textContent = `${getCurrentThemeName()} · ${target.label}`;
    return target.id;
  }

  let tabSwitchRaf = 0;
  let tabPrefTimer = null;
  function switchTab(tabId) {
    if (STATE.storeOpen) setStoreOpen(false);
    const targetId = activateTabShell(tabId);
    clearTimeout(tabPrefTimer);
    tabPrefTimer = win.setTimeout(() => { if (!dead) persistUiPrefs(); }, 180);
    if (tabSwitchRaf) win.cancelAnimationFrame(tabSwitchRaf);
    tabSwitchRaf = win.requestAnimationFrame(() => {
      tabSwitchRaf = 0;
      if (!dead && STATE.open && STATE.tab === targetId) {
        renderActiveTabContent(targetId);
      }
    });
  }

  function toggleDrawer(force) {
    STATE.open = typeof force === 'boolean' ? force : !STATE.open;
    clearTimeout(drawerRenderTimer);
    if (!STATE.open) {
      setTabsMenuOpen(false);
      setStoreOpen(false);
      closeAllStripPopovers('');
      closePopup();
      for (const inst of EXT_MOD_INSTANCES.values()) {
        if (inst && typeof inst.onDrawerClose === 'function') {
          try { inst.onDrawerClose(); } catch (_) {}
        }
      }
      UI.scrim.classList.remove('is-open');
      UI.drawer.classList.remove('is-open');
      syncEdgeHandleVisibility();
      return;
    }

    const targetId = activateTabShell(STATE.tab || STATE.visibleTabs[0]);
    UI.scrim.classList.add('is-open');
    UI.drawer.classList.add('is-open');
    syncEdgeHandleVisibility();
    checkCloudVersionUpdateSilent();
    checkExtModulesUpdatesSilent(false);

    const delay = renderedTabs.has(targetId) ? 320 : 220;
    drawerRenderTimer = win.setTimeout(() => {
      if (STATE.open && STATE.tab === targetId) {
        renderActiveTabContent(targetId);
      }
    }, delay);
  }

  function buildDrawer() {
    const oldStyleEl = doc.getElementById(STYLE_ID);
    if (oldStyleEl) oldStyleEl.remove();
    const styleEl = h('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = SIDEBAR_CSS;
    doc.head.append(styleEl);
    UI.styleEl = styleEl;
    cleanups.push(() => {
      if (styleEl && styleEl.parentNode) styleEl.remove();
    });

    const scrim = h('div');
    scrim.id = SCRIM_ID;
    listen(scrim, 'click', () => toggleDrawer(false));

    const drawer = h('aside');
    drawer.id = DRAWER_ID;
    drawer.setAttribute('aria-label', '通用美化侧边栏');

    const header = h('div', 'usb-header');
    const titleBox = h('div', 'usb-title-box');
    const titleMain = h('div', 'usb-title-main');
    const titleBrand = h('span', null, 'Studio');
    const verBtn = h('button', 'usb-ver-btn');
    verBtn.type = 'button';
    verBtn.title = '查看仓库版本、切换或锁定版本';
    verBtn.append(doc.createTextNode(VERSION));
    const verNewBadge = h('span', 'usb-ver-new', 'NEW');
    verNewBadge.style.display = 'none';
    verBtn.append(verNewBadge);
    verBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openVersionManagerPopup();
    });
    UI.verBtn = verBtn;
    UI.verNewBadge = verNewBadge;
    titleMain.append(titleBrand, verBtn);
    const urlText = h('div', 'usb-title-sub', getCurrentThemeName());
    titleBox.append(titleMain, urlText);

    const headActions = h('div', 'usb-head-actions');

    const dots = h('button', 'dlb-tool-btn usb-menu-btn');
    dots.type = 'button';
    dots.title = '页面显示与宽高设置（可隐藏贴边呼出条）';
    dots.setAttribute('aria-label', '入口与页面设置');
    dots.setAttribute('aria-expanded', 'false');
    dots.innerHTML = ICONS.sliders;
    dots.addEventListener('click', (e) => {
      e.stopPropagation();
      renderTabsMenu();
      setTabsMenuOpen(!STATE.tabsMenuOpen);
    });
    UI.dotsBtn = dots;

    const refreshBtn = h('button', 'dlb-tool-btn');
    refreshBtn.type = 'button';
    refreshBtn.title = '刷新当前页面';
    refreshBtn.innerHTML = ICONS.refresh;
    refreshBtn.addEventListener('click', () => {
      if (STATE.tab === 'archive') { renderArchivePage(); toast('已刷新存档列表', 'info'); }
      else {
        for (const inst of EXT_MOD_INSTANCES.values()) {
          if (inst && inst.tabId === STATE.tab) {
            if (typeof inst.onRefresh === 'function') inst.onRefresh();
            else if (typeof inst.onShow === 'function') { inst.onShow(); toast('已刷新当前模块', 'info'); }
            break;
          }
        }
      }
    });

    const saveShortcutBtn = h('button', 'dlb-tool-btn');
    saveShortcutBtn.type = 'button';
    saveShortcutBtn.title = '保存当前美化方案';
    saveShortcutBtn.innerHTML = ICONS.save;
    const dirtyDot = h('span', 'dlb-dirty-dot');
    saveShortcutBtn.append(dirtyDot);
    saveShortcutBtn.addEventListener('click', () => openSaveArchivePopup(null));

    const closeBtn = h('button', 'dlb-tool-btn');
    closeBtn.type = 'button';
    closeBtn.title = '收起侧边栏';
    closeBtn.innerHTML = ICONS.close;
    closeBtn.addEventListener('click', () => toggleDrawer(false));

    const helpBtn = h('button', 'dlb-tool-btn usb-help-btn');
    helpBtn.type = 'button';
    helpBtn.title = '脚本使用说明与更新日志';
    helpBtn.innerHTML = `${ICONS.help}<span class="usb-help-dot" aria-hidden="true"></span>`;
    helpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openHelpManualPopup();
    });
    UI.helpBtn = helpBtn;
    syncHelpBadge();
    refreshNewExtModulesSet();

    const storeBtn = h('button', 'dlb-tool-btn usb-store-btn');
    storeBtn.type = 'button';
    storeBtn.title = '模块商店 · 安装、更新与管理扩展模块';
    storeBtn.setAttribute('aria-label', '模块商店');
    storeBtn.setAttribute('aria-expanded', 'false');
    storeBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/></svg><span class="usb-store-dot" aria-hidden="true"></span>`;
    storeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setStoreOpen(!STATE.storeOpen);
    });
    UI.storeBtn = storeBtn;

    headActions.append(helpBtn, storeBtn, dots, refreshBtn, saveShortcutBtn, closeBtn);
    header.append(titleBox, headActions);

    const tabsMenu = h('div', 'dlb-tabs-menu');
    tabsMenu.addEventListener('click', (e) => e.stopPropagation());
    UI.tabsMenu = tabsMenu;
    drawer.addEventListener('click', () => {
      if (STATE.tabsMenuOpen) setTabsMenuOpen(false);
      if (STATE.openStripPopover) closeAllStripPopovers('');
    });

    const tabbar = h('div', 'dlb-tabbar');
    const tabsWrap = h('div', 'dlb-tabs');
    UI.tabBtns = {};
    TABS.forEach((t) => {
      const btn = h('button', 'dlb-tab' + (STATE.tab === t.id ? ' is-active' : ''), t.label);
      btn.type = 'button';
      btn.title = t.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setTabsMenuOpen(false);
        closePopup();
        switchTab(t.id);
      });
      UI.tabBtns[t.id] = btn;
      tabsWrap.append(btn);
    });
    tabbar.append(tabsWrap);

    const viewport = h('div', 'dlb-viewport');

    // [paneMusic modularized -> modules/music.js]

    // [paneGreetings & panePersona modularized -> modules/greetings.js & modules/persona.js]

    // [paneFriends & paneJournal modularized -> modules/friends.js & modules/journal.js]

    // [paneLore modularized -> modules/lore.js]


    // [paneCovers modularized -> modules/covers.js]


    // [paneTexts modularized -> modules/texts.js]

    // [paneThemes modularized -> modules/themes.js]


    // [panePalette modularized -> modules/palette.js]


    // [paneLab modularized -> modules/lab.js]


    // [paneFonts modularized -> modules/fonts.js]


    // [paneApi modularized -> modules/api.js]


    // [panePreset modularized -> modules/preset.js]


    // [paneBind modularized -> modules/bind.js]


    // [paneScripts modularized -> modules/scripts.js]


    const paneArchive = h('div', 'dlb-pane');
    const notice = h(
      'div',
      'dlb-notice',
      '存档会同时保存当前「插图替换」「装饰文案」与「调色盘配色」至本地 IndexedDB；更换设备或清理缓存前请点击「导出全部」备份。'
    );

    const archToolCard = h('div', 'dlb-card');
    const archBtnRow1 = h('div', 'dlb-btn-row');
    archBtnRow1.style.marginBottom = '6px';
    const saveNowBtn = h('button', 'dlb-btn');
    saveNowBtn.type = 'button';
    saveNowBtn.innerHTML = `${ICONS.save}<span>保存方案</span>`;
    saveNowBtn.addEventListener('click', () => openSaveArchivePopup(null));
    const exportThemeBtn = h('button', 'dlb-btn is-primary');
    exportThemeBtn.type = 'button';
    exportThemeBtn.innerHTML = `${ICONS.download}<span>导出酒馆美化</span>`;
    exportThemeBtn.addEventListener('click', () => openExportThemePopup());
    archBtnRow1.append(saveNowBtn, exportThemeBtn);

    const archBtnRow2 = h('div', 'dlb-btn-row');
    const impBtn = h('button', 'dlb-btn');
    impBtn.type = 'button';
    impBtn.innerHTML = `${ICONS.upload}<span>导入 (.json)</span>`;
    impBtn.addEventListener('click', () => {
      UI.fileJsonInput.value = '';
      UI.fileJsonInput.click();
    });
    const expAllBtn = h('button', 'dlb-btn');
    expAllBtn.type = 'button';
    expAllBtn.innerHTML = `${ICONS.download}<span>导出全部</span>`;
    expAllBtn.addEventListener('click', () => openExportBackupSelectPopup());
    archBtnRow2.append(impBtn, expAllBtn);
    archToolCard.append(archBtnRow1, archBtnRow2);

    const archGroupChips = h('div', 'dlb-chips');
    const archList = h('div');
    archList.style.display = 'flex';
    archList.style.flexDirection = 'column';
    archList.style.gap = '9px';
    paneArchive.append(notice, archToolCard, archGroupChips, archList);

    const fileImgInput = h('input');
    fileImgInput.type = 'file';
    fileImgInput.accept = 'image/*';
    fileImgInput.hidden = true;
    fileImgInput.addEventListener('change', async () => {
      const file = fileImgInput.files && fileImgInput.files[0];
      if (!file || !pendingReplaceTarget) return;
      const target = pendingReplaceTarget;
      const origMb = getSizeMB(file);
      const wantComp = isSlotCompressChecked(target.originalUrl);

      if (wantComp && file.type !== 'image/gif') {
        const res = await compressToWebpBlob(file, 2048, 0.86);
        const finalBlob = res.blob || file;
        const finalMb = getSizeMB(finalBlob);
        STATE.imageReplacements[target.originalUrl] = {
          data: finalBlob,
          sizeMB: finalMb,
          origSizeMB: origMb,
          compressed: Boolean(res.compressed),
          label: target.partName,
          cssVar: target.cssVar || '',
        };
        toast(`已替换「${target.partName}」(${origMb}MB → ${finalMb}MB)`, 'success');
      } else {
        STATE.imageReplacements[target.originalUrl] = {
          data: file,
          sizeMB: origMb,
          origSizeMB: origMb,
          compressed: false,
          label: target.partName,
          cssVar: target.cssVar || '',
        };
        toast(`已原图替换「${target.partName}」(${origMb}MB)`, 'success');
      }
      updateDirtyFlag();
      applyCoverOverrides();
      await persistActiveState();
      notifyExtModules('onThemeStateChanged');
      fileImgInput.value = '';
    });

    const fileJsonInput = h('input');
    fileJsonInput.type = 'file';
    fileJsonInput.accept = '.json,application/json';
    fileJsonInput.hidden = true;
    fileJsonInput.addEventListener('change', () => {
      const file = fileJsonInput.files && fileJsonInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = JSON.parse(String(reader.result || '{}'));
          let importedCount = 0;
          let lastId = '';

          if (data.type === 'daylight-blog-cover-archive-single' && data.archive) {
            const rec = data.archive;
            const id = rec.id || `arch_${Date.now().toString(36)}`;
            STATE.archives[id] = {
              id,
              title: rec.title || file.name.replace(/\.json$/i, ''),
              group: rec.group || '默认分组',
              themeName: rec.themeName || getCurrentThemeName(),
              imageReplacements: cloneReplacements(rec.imageReplacements),
              textOverrides: cloneTextOverrides(rec.textOverrides),
              palette: rec.palette ? clonePalette(rec.palette) : nativePaletteState(),
              lab: rec.lab ? cloneLabState(rec.lab) : defaultLabState(),
              updatedAt: Date.now(),
            };
            lastId = id;
            importedCount = 1;
          } else if ((data.type === 'usb-fonts-backup' || data.type === 'daylight-blog-fonts-backup' || data.type === 'ins-theme-fonts-backup') && Array.isArray(data.fonts)) {
            const fCnt = mergeImportedFonts(data.fonts);
            if (fCnt) {
              await persistFonts();
              applyFontOverrides();
              notifyExtModules('onFontsChanged');
              toast(`成功导入 ${fCnt} 款字体`, 'success');
              return;
            }
          } else if (data.type === 'usb-theme-bindings-backup' && data.themeBindings) {
            const norm = normalizeThemeBindings(data.themeBindings);
            STATE.themeBindings.autoSync = norm.autoSync;
            STATE.themeBindings.disableOnUnbound = norm.disableOnUnbound;
            for (const [k, v] of Object.entries(norm.map)) STATE.themeBindings.map[k] = v;
            await persistThemeBindings();
            notifyExtModules('onThemeBindingsChanged');
            toast(`成功导入 ${Object.keys(norm.map).length} 个美化的脚本绑定`, 'success');
            return;
          } else if (data.type === 'daylight-blog-cover-archives-all') {
            if (Array.isArray(data.fonts) && data.fonts.length) {
              mergeImportedFonts(data.fonts);
              if (data.activeFontId) STATE.activeFontId = String(data.activeFontId);
              if (data.fontScope) STATE.fontScope = data.fontScope === 'chat' ? 'chat' : 'all';
              if (data.fontTypo && typeof data.fontTypo === 'object') STATE.fontTypo = cloneFontTypo(data.fontTypo);
              await persistFonts();
              applyFontOverrides();
              importedCount++;
            }
            if (data.themeBindings && typeof data.themeBindings === 'object') {
              const norm = normalizeThemeBindings(data.themeBindings);
              STATE.themeBindings.autoSync = norm.autoSync;
              STATE.themeBindings.disableOnUnbound = norm.disableOnUnbound;
              for (const [k, v] of Object.entries(norm.map)) STATE.themeBindings.map[k] = v;
              await persistThemeBindings();
              importedCount++;
            }
            if (data.currentCovers && typeof data.currentCovers === 'object') {
              STATE.imageReplacements = { ...STATE.imageReplacements, ...cloneReplacements(data.currentCovers) };
              applyCoverOverrides();
              await persistActiveState();
              importedCount++;
            }
            if (data.currentTexts && typeof data.currentTexts === 'object') {
              STATE.textOverrides = { ...STATE.textOverrides, ...cloneTextOverrides(data.currentTexts) };
              applyTextOverrides();
              await persistActiveState();
              importedCount++;
            }
            if (data.currentPalette && typeof data.currentPalette === 'object') {
              STATE.palette = clonePalette(data.currentPalette);
              applyPaletteOverrides();
              await persistActiveState();
              importedCount++;
            }
            if (data.currentLab && typeof data.currentLab === 'object') {
              STATE.lab = cloneLabState(data.currentLab);
              applyLabOverrides();
              await persistActiveState();
              importedCount++;
            }
            if (Array.isArray(data.apiVault) && data.apiVault.length) {
              const existIds = new Set((STATE.apiVault || []).map((x) => x.id));
              data.apiVault.forEach((x) => {
                if (x && x.id && !existIds.has(x.id)) {
                  STATE.apiVault.push(x);
                  existIds.add(x.id);
                }
              });
              await persistApiVault();
              importedCount++;
            }
            if (data.personaGroups && typeof data.personaGroups === 'object') {
              const cur = STATE.personaGroupsData || { groups: [], map: {} };
              const mergedG = Array.from(new Set([...(cur.groups || []), ...(Array.isArray(data.personaGroups.groups) ? data.personaGroups.groups : [])]));
              const mergedM = { ...(cur.map || {}), ...(data.personaGroups.map && typeof data.personaGroups.map === 'object' ? data.personaGroups.map : {}) };
              STATE.personaGroupsData = { groups: mergedG, map: mergedM };
              await persistPersonaGroupsData();
              importedCount++;
            }
            if (data.regexGroups && typeof data.regexGroups === 'object' && data.regexGroups.buckets) {
              const curRx = loadRegexSidebarStore();
              for (const [bk, bv] of Object.entries(data.regexGroups.buckets)) {
                curRx.buckets[bk] = bv;
              }
              saveRegexSidebarStore(curRx);
              importedCount++;
            }
            for (const [k, rec] of Object.entries(data.archives || {})) {
              if (!rec) continue;
              const id = rec.id || k;
              STATE.archives[id] = {
                id,
                title: rec.title || id,
                group: rec.group || '默认分组',
                themeName: rec.themeName || getCurrentThemeName(),
                savedParts: Array.isArray(rec.savedParts) ? [...rec.savedParts] : undefined,
                imageReplacements: cloneReplacements(rec.imageReplacements),
                textOverrides: cloneTextOverrides(rec.textOverrides),
                palette: rec.palette ? clonePalette(rec.palette) : nativePaletteState(),
                activeFontId: String(rec.activeFontId || ''),
                fontScope: rec.fontScope === 'chat' ? 'chat' : 'all',
                fontTypo: cloneFontTypo(rec.fontTypo),
                lab: rec.lab ? cloneLabState(rec.lab) : defaultLabState(),
                personaGroups: rec.personaGroups || undefined,
                regexGroups: rec.regexGroups || undefined,
                updatedAt: rec.updatedAt || Date.now(),
              };
              lastId = id;
              importedCount++;
            }
          } else if (data.type === 'sillytavern-theme-adapter-single-record' && data.record?.config?.imageReplacements) {
            const rec = data.record;
            const id = `imp_${Date.now().toString(36)}`;
            STATE.archives[id] = {
              id,
              title: rec.title || file.name.replace(/\.json$/i, ''),
              group: rec.group || '导入',
              themeName: rec.themeName || getCurrentThemeName(),
              imageReplacements: cloneReplacements(rec.config.imageReplacements),
              palette: nativePaletteState(),
              updatedAt: Date.now(),
            };
            lastId = id;
            importedCount = 1;
          }

          if (!importedCount) {
            toast('未识别到有效的方案存档格式', 'warning');
            return;
          }

          await persistArchives();
          if (lastId && STATE.archives[lastId]) {
            STATE.activeArchiveId = lastId;
            STATE.imageReplacements = cloneReplacements(STATE.archives[lastId].imageReplacements);
            STATE.palette = STATE.archives[lastId].palette?.enabled
              ? clonePalette(STATE.archives[lastId].palette)
              : nativePaletteState();
            markBaselineClean();
            STATE.lab = STATE.archives[lastId].lab ? cloneLabState(STATE.archives[lastId].lab) : defaultLabState();
            applyCoverOverrides();
            applyPaletteOverrides();
            applyLabOverrides();
            await persistActiveState();
          }
          notifyExtModules('onThemeStateChanged');
          renderArchivePage();
          toast(`成功导入 ${importedCount} 条方案存档`, 'success');
        } catch (_) {
          toast('JSON 解析失败', 'error');
        }
      };
      reader.readAsText(file, 'utf-8');
    });

    const popMask = h('div', 'dlb-pop-mask');
    popMask.addEventListener('click', (e) => {
      if (e.target !== popMask) return;
      if (Date.now() - STATE.popOpenedAt < 260) return;
      closePopup();
    });
    const popCard = h('div', 'dlb-pop-card');
    popCard.addEventListener('click', (e) => e.stopPropagation());

    const toastEl = h('div', 'dlb-toast');

    // [paneRegex modularized -> modules/regex.js]


    const storeOverlay = h('div', 'usb-store-overlay');

    const storeToolbar = h('div', 'usb-store-toolbar');
    const storeTip = h('div', 'usb-store-tip', '提示：每次进入酒馆仅自动检测一次更新与新功能；GitHub 匿名拉取存在频率限制，建议仅在出现红点或确有新版时点击更新。');

    const storeSearchRow = h('div', 'usb-store-search-row');
    const storeSearchIn = h('input', 'dlb-input');
    storeSearchIn.type = 'search';
    storeSearchIn.placeholder = '搜索模块名称或功能…';
    storeSearchIn.addEventListener('keydown', (e) => e.stopPropagation());
    storeSearchIn.addEventListener('input', () => {
      STATE.storeSearch = storeSearchIn.value;
      renderStorePanel();
    });
    const storeLayoutBtn = h('button', 'dlb-layout-btn');
    storeLayoutBtn.type = 'button';
    storeLayoutBtn.title = '切换列表 / 表格视图';
    storeLayoutBtn.innerHTML = STATE.storeLayout === 'grid' ? ICONS.layoutList : ICONS.layoutGrid;
    storeLayoutBtn.addEventListener('click', () => {
      STATE.storeLayout = STATE.storeLayout === 'grid' ? 'list' : 'grid';
      persistUiPrefs();
      renderStorePanel();
    });
    UI.storeLayoutBtn = storeLayoutBtn;
    storeSearchRow.append(storeSearchIn, storeLayoutBtn);

    const storeBarRow = h('div', 'usb-store-bar-row');
    const storeFilters = h('div', 'usb-store-filters');
    UI.storeFilters = storeFilters;

    const storeActs = h('div', 'usb-store-acts');
    const stUpdAllBtn = h('button', 'usb-store-act-btn', '全部更新');
    stUpdAllBtn.type = 'button';
    stUpdAllBtn.title = '拉取仓库最新代码更新全部已启用模块';
    stUpdAllBtn.addEventListener('click', async () => {
      const onIds = EXT_MODULES_CATALOG.filter((m) => EXT_MOD_INSTANCES.has(m.id)).map((m) => m.id);
      if (!onIds.length) { toast('暂无已启用的扩展模块', 'info'); return; }
      stUpdAllBtn.disabled = true;
      for (const id of onIds) {
        await enableExtModule(id, { forceCloud: true, silent: true });
      }
      stUpdAllBtn.disabled = false;
      renderStorePanel();
      toast(`已检查并更新 ${onIds.length} 个扩展模块`, 'success');
    });
    const stLocalBtn = h('button', 'usb-store-act-btn', '本地导入');
    stLocalBtn.type = 'button';
    stLocalBtn.addEventListener('click', () => {
      if (UI.fileExtModInput) {
        UI.fileExtModInput.value = '';
        UI.fileExtModInput.click();
      }
    });
    const stDirBtn = h('button', 'usb-store-act-btn', '改目录');
    stDirBtn.type = 'button';
    stDirBtn.addEventListener('click', () => openExtFolderPopup());
    const stClearBtn = h('button', 'usb-store-act-btn', '清缓存');
    stClearBtn.type = 'button';
    stClearBtn.addEventListener('click', async () => {
      await clearAllExtModuleCaches();
      if (STATE.storeOpen) renderStorePanel();
    });
    storeActs.append(stUpdAllBtn, stLocalBtn, stDirBtn, stClearBtn);
    storeBarRow.append(storeFilters, storeActs);
    storeToolbar.append(storeTip, storeSearchRow, storeBarRow);

    const storeList = h('div', 'usb-store-list');
    storeOverlay.append(storeToolbar, storeList);
    UI.storeOverlay = storeOverlay;
    UI.storeList = storeList;

    viewport.append(paneArchive, storeOverlay, popMask, popCard, toastEl);
    drawer.append(header, tabsMenu, tabbar, viewport, fileImgInput, fileJsonInput);
    doc.body.append(scrim, drawer);

    UI.scrim = scrim;
    drawer.addEventListener('input', (e) => {
      if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'range') {
        syncRangeTrackPct(e.target);
      }
    });
    const fileExtModInput = h('input');
    fileExtModInput.type = 'file';
    fileExtModInput.accept = '.js,text/javascript,application/javascript';
    fileExtModInput.hidden = true;
    fileExtModInput.addEventListener('change', () => {
      const file = fileExtModInput.files && fileExtModInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const codeStr = String(reader.result || '');
          const beforeKeys = new Set(EXT_MOD_REGISTRY.keys());
          lastRegisteredModId = '';
          execExtModuleCode(codeStr);
          let matchedDef = lastRegisteredModId ? EXT_MOD_REGISTRY.get(lastRegisteredModId) : null;
          if (!matchedDef) {
            for (const [k, def] of EXT_MOD_REGISTRY.entries()) {
              if (!beforeKeys.has(k) || codeStr.includes(`'${k}'`) || codeStr.includes(`"${k}"`)) {
                matchedDef = def;
              }
            }
          }
          if (!matchedDef) {
            toast('未识别到有效的侧边栏扩展模块 (.js)', 'warning');
            return;
          }
          await IDB.set(`usb_ext_mod_code_${matchedDef.id}`, codeStr);
          await IDB.set(`usb_ext_mod_sha_${matchedDef.id}`, 'local');
          const ok = mountExtModuleDef(matchedDef);
          if (ok) {
            recordLocalExtMeta(matchedDef, file.name);
            if (!Array.isArray(STATE.extModEnabled)) STATE.extModEnabled = [];
            if (!STATE.extModEnabled.includes(matchedDef.id)) STATE.extModEnabled.push(matchedDef.id);
            persistUiPrefs();
            if (STATE.tabsMenuOpen) renderTabsMenu(); if (STATE.storeOpen) renderStorePanel();
            toast(`已本地导入并启用「${matchedDef.zhLabel || matchedDef.label}」`, 'success');
          }
        } catch (err) {
          toast(`导入模块失败：${err?.message || '语法错误'}`, 'error');
        }
      };
      reader.readAsText(file, 'utf-8');
    });
    drawer.append(fileExtModInput);
    UI.fileExtModInput = fileExtModInput;
    UI.tabsWrap = tabsWrap;
    UI.viewport = viewport;
    UI.drawer = drawer;
    UI.urlText = urlText;
    UI.dirtyDot = dirtyDot;
    UI.saveShortcutBtn = saveShortcutBtn;
    UI.panes = {
      archive: paneArchive,
    };
    UI.archGroupChips = archGroupChips;
    UI.archList = archList;
    UI.fileImgInput = fileImgInput;
    UI.fileJsonInput = fileJsonInput;

    UI.popMask = popMask;
    UI.popCard = popCard;
    UI.toast = toastEl;

    cleanups.push(() => scrim.remove(), () => drawer.remove());
  }

  function syncEdgeHandleVisibility() {
    const el = doc.getElementById(EDGE_HANDLE_ID);
    if (!el) return;
    const stDrawerOpen = !!doc.querySelector('#top-settings-holder .drawer-icon.openIcon, #top-settings-holder .drawer-content.openDrawer');
    el.classList.toggle('is-hidden', !STATE.showEdgeHandle || STATE.open || stDrawerOpen);
    el.style.top = `${clamp(Number(STATE.edgeTopPct) || 28, 14, 82)}vh`;
  }

  function mountEdgeHandle() {
    let dock = doc.getElementById(EDGE_HANDLE_ID);
    if (dock) dock.remove();

    dock = h('div', 'usb-edge-dock');
    dock.id = EDGE_HANDLE_ID;
    dock.title = '打开通用美化侧边栏（按住可上下拖动位置）';

    const btn = h('button', 'usb-edge-btn');
    btn.type = 'button';
    btn.setAttribute('aria-label', '打开通用美化侧边栏');
    btn.innerHTML = `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polyline points="12.5 5.5 8 10 12.5 14.5"/></svg>`;
    dock.append(btn);

    let dragging = false;
    let moved = false;
    let startY = 0;
    let startTopPx = 0;
    let suppressClickUntil = 0;

    dock.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = false;
      startY = e.clientY;
      startTopPx = dock.getBoundingClientRect().top;
    });

    const onWinMove = (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (!moved && Math.abs(dy) > 12) {
        moved = true;
        dock.classList.add('is-dragging');
      }
      if (moved) {
        const vh = win.innerHeight || doc.documentElement.clientHeight || 720;
        const pct = clamp(((startTopPx + dy) / vh) * 100, 14, 82);
        STATE.edgeTopPct = Math.round(pct * 10) / 10;
        dock.style.top = `${STATE.edgeTopPct}vh`;
      }
    };

    const onWinUp = () => {
      if (!dragging) return;
      dragging = false;
      dock.classList.remove('is-dragging');
      if (moved) {
        suppressClickUntil = Date.now() + 280;
        persistUiPrefs();
      }
      moved = false;
    };

    win.addEventListener('pointermove', onWinMove, { passive: true });
    win.addEventListener('pointerup', onWinUp, { passive: true });
    win.addEventListener('pointercancel', onWinUp, { passive: true });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (Date.now() < suppressClickUntil) return;
      toggleDrawer(true);
    });

    const holder = doc.getElementById('top-settings-holder');
    if (holder) {
      const mo = new win.MutationObserver(() => syncEdgeHandleVisibility());
      mo.observe(holder, { subtree: true, attributes: true, attributeFilter: ['class'] });
      cleanups.push(() => mo.disconnect());
    }

    doc.body.append(dock);
    UI.edgeHandle = dock;
    cleanups.push(() => {
      win.removeEventListener('pointermove', onWinMove);
      win.removeEventListener('pointerup', onWinUp);
      win.removeEventListener('pointercancel', onWinUp);
      dock.remove();
    });
    syncSidebarThemeColors();
    syncEdgeHandleVisibility();
  }

  function mountFallbackExtMenu() {
    const extMenu = doc.getElementById('extensionsMenu');
    if (!extMenu) return;
    let item = doc.getElementById(EXT_MENU_ITEM_ID);
    if (!item) {
      item = doc.createElement('div');
      item.id = EXT_MENU_ITEM_ID;
      item.className = 'list-group-item flex-container flexGap5 interactable';
      item.tabIndex = 0;
      item.setAttribute('role', 'menuitem');
      item.innerHTML = `<div class="fa-solid fa-book-open extensionsMenuExtensionButton"></div><span>${SCRIPT_BUTTON_NAME}</span>`;
      listen(item, 'click', (e) => {
        e.stopPropagation();
        extMenu.style.display = 'none';
        toggleDrawer(true);
      });
      cleanups.push(() => item.remove());
    }
    if (item.parentElement !== extMenu) extMenu.appendChild(item);
  }

  function registerScriptButton() {
    try {
      if (typeof appendInexistentScriptButtons === 'function') {
        appendInexistentScriptButtons([{ name: SCRIPT_BUTTON_NAME, visible: true }]);
      }
      if (typeof eventOn === 'function' && typeof getButtonEvent === 'function') {
        eventOn(getButtonEvent(SCRIPT_BUTTON_NAME), () => toggleDrawer());
      }
    } catch (_) {}
  }

  function dispose() {
    if (dead) return;
    dead = true;
    blobUrlCache.forEach((u) => {
      try { (win.URL || URL).revokeObjectURL(u); } catch (_) {}
    });
    blobUrlCache.clear();

    Array.from(EXT_MOD_INSTANCES.keys()).forEach((mid) => unmountExtModule(mid));
    EXT_MOD_STYLES.forEach((st) => { try { if (st && st.parentNode) st.remove(); } catch (_) {} });
    EXT_MOD_STYLES.clear();
    clearPaletteRootVars();
    closeScriptFullscreenEditor();
    [IMG_OVERRIDE_STYLE_ID, PALETTE_VARS_STYLE_ID, PALETTE_OVERRIDE_STYLE_ID, TEXT_OVERRIDE_STYLE_ID, FONT_OVERRIDE_STYLE_ID, FONT_LINK_ID, LAB_OVERRIDE_STYLE_ID, 'usb-typo-drag-hud'].forEach((id) => {
      const el = doc.getElementById(id);
      if (el) el.remove();
    });
    while (cleanups.length) {
      try { cleanups.pop()(); } catch (_) {}
    }
  }

  async function boot() {
    if (!doc.body) return;
    readNativeThemeColors();
    buildDrawer();
    applyVisibleTabs();
    listen(UI.drawer, DISPOSE_EVENT, dispose);
    listen(window, 'pagehide', dispose);
    listen(window, 'unload', dispose);

    await loadAllPersistence();
    if (dead) return;
    applyVisibleTabs();
    if (Array.isArray(STATE.extModEnabled) && STATE.extModEnabled.length) {
      STATE._bootRestoringExt = true;
      win.setTimeout(async () => {
        if (dead) return;
        try {
          await Promise.all(
            STATE.extModEnabled.slice().map((mid) =>
              enableExtModule(mid, { forceCloud: false, silent: true, fromBootRestore: true })
            )
          );
        } finally {
          STATE._bootRestoringExt = false;
          if (!dead) {
            applyVisibleTabs();
            activateTabShell(STATE.tab || STATE.visibleTabs[0]);
            if (STATE.open) renderActiveTabContent(STATE.tab);
            if (STATE.tabsMenuOpen) renderTabsMenu();
            if (STATE.storeOpen) renderStorePanel();
          }
        }
      }, 300);
    }

    mountEdgeHandle();
    mountFallbackExtMenu();
    registerScriptButton();

    const extCheckTimer = win.setInterval(() => {
      if (dead) return;
      if (!doc.getElementById(EXT_MENU_ITEM_ID)) mountFallbackExtMenu();
    }, 3500);
    cleanups.push(() => win.clearInterval(extCheckTimer));

    const c = ctx();
    const es = c && c.eventSource;
    const et = c && c.eventTypes;
    if (es && et && et.CHAT_CHANGED) {
      const onChatChanged = () => {

        if (!STATE.open || !STATE.visibleTabs.includes(STATE.tab)) return;
        for (const inst of EXT_MOD_INSTANCES.values()) {
          if (inst && inst.tabId === STATE.tab && typeof inst.onChatChanged === 'function') {
            try { inst.onChatChanged(); } catch (_) {}
            break;
          }
        }
      };
      es.on(et.CHAT_CHANGED, onChatChanged);
      cleanups.push(() => {
        if (es.removeListener) es.removeListener(et.CHAT_CHANGED, onChatChanged);
      });
    }

    const thSel = doc.querySelector('#themes') || doc.querySelector('#theme');
    const getCurThemeName = () => {
      const pu = ctx() && ctx().powerUserSettings;
      if (pu && typeof pu.theme === 'string') return pu.theme;
      return thSel ? String(thSel.value || '') : '';
    };
    let lastObservedThemeName = getCurThemeName();
    let themeChangeTimer = null;
    let startupSyncDone = false;
    let startupPollTimer = null;
    let startupSettleTimer = null;
    const bootAlignStartMs = Date.now();
    const finalizeStartupAlign = () => {
      if (dead || startupSyncDone) return;
      startupSyncDone = true;
      const settledTheme = getRawCurrentThemeName() || getCurThemeName();
      if (settledTheme) lastObservedThemeName = settledTheme;
      readNativeThemeColors();
      if (!STATE.palette.enabled) STATE.palette = nativePaletteState();
      applyPaletteOverrides();
      if (STATE.themeBindings && STATE.themeBindings.autoSync && settledTheme) {
        syncBoundScriptsForTheme(settledTheme, { silent: false, force: false });
      }
      if (STATE.open && STATE.visibleTabs.includes(STATE.tab)) {
        for (const inst of EXT_MOD_INSTANCES.values()) {
          if (inst && inst.tabId === STATE.tab && typeof inst.onThemeChanged === 'function') {
            try { inst.onThemeChanged(); } catch (_) {}
            break;
          }
        }
      }
    };
    const pollStartupReady = () => {
      if (dead || startupSyncDone) return;
      const elapsed = Date.now() - bootAlignStartMs;
      if (isTavernPreloaderVisible() && elapsed < 12000) {
        startupPollTimer = win.setTimeout(pollStartupReady, 350);
        return;
      }
      const waitMs = elapsed < 1500 ? (1500 - elapsed) : 650;
      startupSettleTimer = win.setTimeout(finalizeStartupAlign, waitMs);
    };
    startupPollTimer = win.setTimeout(pollStartupReady, 450);
    cleanups.push(() => {
      if (startupPollTimer) win.clearTimeout(startupPollTimer);
      if (startupSettleTimer) win.clearTimeout(startupSettleTimer);
    });
    const onThemeChanged = (forceRun = false) => {
      const curName = getCurThemeName();
      if (!forceRun && curName && curName === lastObservedThemeName) return;
      lastObservedThemeName = curName;
      if (themeChangeTimer) win.clearTimeout(themeChangeTimer);
      themeChangeTimer = win.setTimeout(() => {
        themeChangeTimer = null;
        if (dead) return;
        readNativeThemeColors();
        if (!STATE.palette.enabled) {
          STATE.palette = nativePaletteState();
        }
        applyCoverOverrides();
        applyTextOverrides();
        applyPaletteOverrides();
        applyFontOverrides();
        applyLabOverrides();
        const settledNow = getRawCurrentThemeName() || curName;
        if (startupSyncDone && !isTavernPreloaderVisible() && STATE.themeBindings && STATE.themeBindings.autoSync) {
          win.setTimeout(() => {
            if (!dead) syncBoundScriptsForTheme(settledNow, { silent: false, force: false });
          }, 450);
        }
        invalidateTabCache();
        if (STATE.open && STATE.visibleTabs.includes(STATE.tab)) {
          if (STATE.tab === 'archive') renderArchivePage();
          else {
            for (const inst of EXT_MOD_INSTANCES.values()) {
              if (inst && inst.tabId === STATE.tab && typeof inst.onThemeChanged === 'function') {
                try { inst.onThemeChanged(); } catch (_) {}
                break;
              }
            }
          }
        }
      }, 300);
    };
    cleanups.push(() => { if (themeChangeTimer) win.clearTimeout(themeChangeTimer); });

    listen(win, 'resize', () => {
      if (STATE.drawerWidth) applyDrawerWidth(false);
      if (STATE.drawerHeight) applyDrawerHeight(false);
    });
    if (thSel) listen(thSel, 'change', () => onThemeChanged(true));
    const prSel = getPresetSelectEl();
    const onNativePresetChanged = () => {
      win.setTimeout(() => {
        if (dead) return;
        if (STATE.open) {
          for (const inst of EXT_MOD_INSTANCES.values()) {
            if (inst && inst.tabId === STATE.tab && typeof inst.onPresetChanged === 'function') {
              try { inst.onPresetChanged(); } catch (_) {}
              break;
            }
          }
        }
      }, 260);
    };
    if (prSel) listen(prSel, 'change', onNativePresetChanged);
    if (es && et && et.PRESET_CHANGED) {
      es.on(et.PRESET_CHANGED, onNativePresetChanged);
      cleanups.push(() => { if (es.removeListener) es.removeListener(et.PRESET_CHANGED, onNativePresetChanged); });
    }
    if (es && et && et.SETTINGS_UPDATED) {
      const onSettingsUpdated = () => onThemeChanged(false);
      es.on(et.SETTINGS_UPDATED, onSettingsUpdated);
      cleanups.push(() => {
        if (es.removeListener) es.removeListener(et.SETTINGS_UPDATED, onSettingsUpdated);
      });
    }
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
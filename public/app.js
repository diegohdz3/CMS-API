/**
 * Diego · CMS Studio — Redacción modular con Vista Previa en Vivo (adaptado de InkStack CMS + cms-core-api)
 *
 * Pantallas:
 *   #/articulos               → Tus artículos (KPIs + filtros + tabla)
 *   #/articulo/{id}           → Estudio Editor + Vista Previa en Vivo (Dividida / Vista Previa / Edición + Inspector 4 tabs)
 *   #/articulo/{id}/revisar   → Revisar y publicar (con agente experto y contrato de publicación)
 *   #/articulo/{id}/listo     → Confirmación de publicación
 *   #/pagina                  → Mi página personal (Landing CV)
 *   #/imagenes                → Galería e importador de imágenes (/api/v1/uploads)
 *   #/visitas                 → Visitas reales en tiempo real y páginas compiladas SHA-256
 */

const API_BASE =
  location.port === '63342' || location.protocol === 'file:' ? 'http://localhost:4000' : '';
const SELF_CMS_URL = API_BASE || window.location.origin;
const BLOG_URL = 'https://dev-blog-v1.vercel.app';
const BLOG_LOCAL_URL = 'http://localhost:4322';
const BLOG_CONNECTED_URL = `${BLOG_URL}/thoughts?cms=${encodeURIComponent(SELF_CMS_URL)}`;
const LANDING_LOCAL_URL = 'http://localhost:4321';
const LANDING_DEPLOYED_URL = 'https://devblog33.vercel.app';
const LANDING_CONNECTED_URL = `${LANDING_DEPLOYED_URL}/?cms=${encodeURIComponent(SELF_CMS_URL)}`;
const PLACEHOLDER_TITLE = 'Nuevo artículo';

const CATEGORIES = [
  { value: 'architecture', label: 'Case Studies / Arquitectura', hero: '/ full-stack', color: '#7c8cff' },
  { value: 'tutorials', label: 'Tutoriales & SQL / APIs', hero: '/ tutorial', color: '#3ddbd9' },
  { value: 'opinions', label: 'Opiniones & Psicología', hero: '/ opinion', color: '#f5c542' },
  { value: 'personal', label: 'Personal & Vida en Código', hero: '/ personal', color: '#ff6b81' },
];

const CODE_LANGUAGES = [
  'typescript',
  'javascript',
  'sql',
  'python',
  'bash',
  'json',
  'html',
  'css',
  'go',
  'rust',
  'plaintext',
];

const BUILTIN_PROSE_FONTS = [
  { label: 'Inter (Moderna)', value: "'Inter', sans-serif" },
  { label: 'Plus Jakarta Sans (Editorial Tech)', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'Newsreader (Serif Editorial)', value: "'Newsreader', Georgia, serif" },
  { label: 'Caveat Brush (Manuscrita Dev Blog)', value: "'Caveat Brush', cursive" },
];

const BUILTIN_CODE_FONTS = [
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
  { label: 'Consolas / SF Mono', value: "ui-monospace, SFMono-Regular, Consolas, monospace" },
];

const SPECIAL_SECTION_NAMES = {
  OVERVIEW_SECTION: 'Resumen del proyecto',
  TIMELINE_SECTION: 'Línea de tiempo',
  CHALLENGE_CARDS: 'Retos y aprendizajes',
  FACTS_GRID: 'Datos clave',
};

// Iconos SVG limpios (inspirados en InkStack SvgIcons)
const ICONS = {
  eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  split: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/></svg>`,
  sidebar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>`,
  theme: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 8l5-3"/><path d="M12 13l6-3.5"/><path d="M12 18l4-2.5"/></svg>`,
  articles: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>`,
  landing: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
  images: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`,
  visits: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>`,
  info: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  tip: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  warning: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
  danger: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`,
};

const state = {
  theme: localStorage.getItem('cms.theme') === 'dark' ? 'dark' : 'light',
  navCollapsed: localStorage.getItem('cms.navCollapsed') === '1',
  templates: [],
  docs: [],
  uploads: [],
  filter: 'all',
  catFilter: 'all',
  query: '',
  // Estudio del Editor + Vista Previa
  doc: null,
  keepBlocks: new Map(),
  dirty: false,
  saving: false,
  savePromise: null,
  saveTimer: null,
  pendingSave: false,
  view: null,
  edViewMode: localStorage.getItem('cms.edViewMode') || 'split', // 'split' | 'preview' | 'edit'
  previewSkin: localStorage.getItem('cms.previewSkin') || 'editorial', // 'editorial' | 'optical'
  vpPreset: '760xauto',
  vpWidth: '760px',
  vpHeight: 'auto',
  inspectorCollapsed: false,
  inspectorTab: 'publish', // 'publish' | 'typography' | 'seo' | 'toc'
  coverEnabled: false,
  coverImage: '',
  tags: [],
  customFonts: [],
  liveWs: null,
  wsConnected: false,
  // Mi página
  landing: null,
  landingDirty: false,
  visitsPollTimer: null,
};

document.documentElement.dataset.theme = state.theme;

// =====================================================================
// Utilidades Generales, Resaltado de Sintaxis y Markdown Inline
// =====================================================================
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso)
    .toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '');
}

function timeAgo(iso) {
  if (!iso) return '';
  const sec = (Date.now() - new Date(iso).getTime()) / 1000;
  if (sec < 60) return 'hace un momento';
  const min = Math.round(sec / 60);
  if (min < 60) return `hace ${min} ${min === 1 ? 'minuto' : 'minutos'}`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `hace ${hrs} ${hrs === 1 ? 'hora' : 'horas'}`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
  return `el ${fmtDate(iso)}`;
}

function toast(message, type = 'info') {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'toast--error' : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('cms.theme', state.theme);
  document.documentElement.dataset.theme = state.theme;
  document.querySelectorAll('[data-theme-label]').forEach((el) => {
    el.textContent = state.theme === 'dark' ? 'Tema Oscuro' : 'Tema Claro';
  });
}

// Tooltips flotantes globales (estilo HoverTooltipOverlay de InkStack)
(function bindGlobalTooltips() {
  const tipEl = document.getElementById('hoverTooltip');
  if (!tipEl) return;
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest?.('[data-tooltip]');
    if (!target) {
      tipEl.classList.remove('visible');
      return;
    }
    const msg = target.getAttribute('data-tooltip');
    if (!msg) return;
    tipEl.textContent = msg;
    const rect = target.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 44, rect.bottom + 8);
    const left = Math.max(10, Math.min(window.innerWidth - 260, rect.left));
    tipEl.style.top = `${top}px`;
    tipEl.style.left = `${left}px`;
    tipEl.classList.add('visible');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest?.('[data-tooltip]')) tipEl.classList.remove('visible');
  });
  document.addEventListener('mousedown', () => tipEl.classList.remove('visible'));
})();

async function api(method, path, body) {
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  if (body !== undefined) options.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}${path}`, options);
  if (res.status === 204) return {};
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(data.message || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function friendlyError(err) {
  const msg = String(err?.message || '');
  if (err?.status === undefined || msg.includes('Failed to fetch')) {
    return 'No pudimos conectar con tu CMS. Revisa que esté encendido (npm run cms:start).';
  }
  if (msg.includes('slug')) return 'Ya existe otro artículo con ese enlace. Prueba con uno diferente.';
  if (msg.includes('title')) return 'El título debe tener entre 5 y 200 caracteres.';
  if (msg.includes('metadata')) return 'Falta completar algún detalle del artículo.';
  if (msg.includes('Invariante 5') || msg.includes('inmutable')) {
    return 'Este artículo ya está publicado y no se puede cambiar directamente.';
  }
  return msg;
}

function statusInfo(doc) {
  if (doc.status === 'PUBLICADO') return { cls: 'badge--published', label: 'Publicado' };
  if (doc.status === 'ARCHIVADO') return { cls: 'badge--archived', label: 'Archivado' };
  return { cls: 'badge--draft', label: 'Borrador' };
}

function isDraft(doc) {
  return doc.status === 'BORRADOR' || doc.status === 'EN_REVISION';
}

function blogTemplate() {
  return state.templates.find((t) => t.target_type === 'DEV_BLOG');
}

function sortedBlocks(doc) {
  return [...(doc.canvas_blocks || [])].sort((a, b) => a.order_index - b.order_index);
}

function heroOf(doc) {
  return sortedBlocks(doc).find((b) => b.block_type === 'CASE_HERO');
}

function displayTitle(doc) {
  return doc.title === PLACEHOLDER_TITLE ? '' : doc.title;
}

function categoryOf(doc) {
  const tag = doc.metadata_values?.canonical_tag;
  return CATEGORIES.find((c) => c.value === tag) || CATEGORIES[0];
}

function sanitizeInline(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const walk = (node) => {
    let out = '';
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        out += esc(child.textContent);
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const tag = child.tagName;
      const inner = walk(child);
      if (tag === 'B' || tag === 'STRONG') out += inner ? `<strong>${inner}</strong>` : '';
      else if (tag === 'I' || tag === 'EM') out += inner ? `<em>${inner}</em>` : '';
      else if (tag === 'CODE') out += inner ? `<code>${inner}</code>` : '';
      else if (tag === 'BR') out += '<br>';
      else if (tag === 'A') {
        const href = child.getAttribute('href') || '';
        out += /^(https?:|mailto:|\/|#)/i.test(href) ? `<a href="${esc(href)}">${inner}</a>` : inner;
      } else out += inner;
    });
    return out;
  };
  return walk(tpl.content).replace(/(<br>)+$/, '');
}

function formatInlineMarkdown(raw) {
  let html = esc(raw || '');
  const codeTokens = [];
  html = html.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${code}</code>`);
    return `@@CODE_${idx}@@`;
  });
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|#[^\s)]*)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/@@CODE_(\d+)@@/g, (_m, i) => codeTokens[Number(i)] || '');
  return html;
}

function parseHighlightLines(spec) {
  const set = new Set();
  if (!spec) return set;
  String(spec)
    .split(',')
    .forEach((part) => {
      const trimmed = part.trim();
      if (!trimmed) return;
      if (trimmed.includes('-')) {
        const [a, b] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          for (let i = Math.min(a, b); i <= Math.max(a, b); i++) set.add(i);
        }
      } else {
        const n = parseInt(trimmed, 10);
        if (!Number.isNaN(n)) set.add(n);
      }
    });
  return set;
}

function highlightCode(code, lang) {
  const l = String(lang || 'typescript').toLowerCase();
  const sqlWords =
    'SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|JOIN|LEFT|RIGHT|INNER|ON|GROUP|BY|ORDER|LIMIT|AS|AND|OR|NOT|NULL|PRIMARY|KEY';
  const kwMap = {
    javascript:
      'import|export|from|const|let|var|function|return|if|else|for|while|async|await|try|catch|throw|new|class|extends|typeof|null|undefined|true|false',
    typescript:
      'import|export|from|const|let|var|function|return|if|else|for|while|async|await|try|catch|throw|new|class|extends|type|interface|implements|enum|as|unknown|any|string|number|boolean|void|null|undefined|true|false',
    python:
      'def|class|return|if|elif|else|for|while|import|from|as|with|try|except|raise|pass|yield|async|await|lambda|None|True|False|and|or|not|in|is',
    sql: `${sqlWords}|${sqlWords.toLowerCase()}`,
    bash: 'curl|npm|npx|pnpm|yarn|git|docker|cd|ls|mkdir|rm|echo|export|cat|grep|sudo|chmod|chown|node|python',
    go: 'package|import|func|return|if|else|for|range|var|const|type|struct|interface|go|defer|chan|map|nil|true|false',
    rust: 'fn|let|mut|pub|use|mod|struct|enum|impl|trait|for|in|if|else|match|return|async|await|true|false|Some|None|Ok|Err',
  };
  const keywords = kwMap[l] || kwMap.typescript;
  const tokenRegex = new RegExp(
    [
      '(\\/\\/[^\\n]*|#[^\\n]*|--[^\\n]*)',
      '(\\/\\*[\\s\\S]*?\\*\\/)',
      '("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`)',
      '\\b(\\d+(?:\\.\\d+)?)\\b',
      `\\b(${keywords})\\b`,
      '\\b([A-Z][A-Za-z0-9_]*)\\b',
      '\\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\\s*\\()',
    ].join('|'),
    'g'
  );
  let result = '';
  let lastIndex = 0;
  let match;
  const src = String(code ?? '');
  while ((match = tokenRegex.exec(src)) !== null) {
    if (match.index > lastIndex) result += esc(src.slice(lastIndex, match.index));
    const full = esc(match[0]);
    if (match[1] || match[2]) result += `<span class="tok-cmt">${full}</span>`;
    else if (match[3]) result += `<span class="tok-str">${full}</span>`;
    else if (match[4]) result += `<span class="tok-num">${full}</span>`;
    else if (match[5]) result += `<span class="tok-kw">${full}</span>`;
    else if (match[6]) result += `<span class="tok-type">${full}</span>`;
    else if (match[7]) result += `<span class="tok-fn">${full}</span>`;
    else result += full;
    lastIndex = tokenRegex.lastIndex;
  }
  if (lastIndex < src.length) result += esc(src.slice(lastIndex));
  return result;
}

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function fullAssetUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/uploads/')) return `${API_BASE}${raw}`;
  return raw;
}

function normalizeCssDim(val, fallback) {
  const t = String(val || '').trim() || fallback;
  return /^\d+$/.test(t) ? `${t}px` : t;
}

function applyTypographyVars(typo = {}) {
  const root = document.documentElement;
  root.style.setProperty('--preview-heading-font', typo.headingFont || "'Plus Jakarta Sans', 'Inter', sans-serif");
  root.style.setProperty('--preview-body-font', typo.bodyFont || "'Inter', sans-serif");
  root.style.setProperty('--preview-code-font', typo.codeFont || "'JetBrains Mono', monospace");
  root.style.setProperty('--preview-font-size', `${Number(typo.fontSize) || 16}px`);
  root.style.setProperty('--preview-line-height', String(Number(typo.lineHeight) || 1.75));

  document.querySelectorAll('link[data-custom-gfont]').forEach((el) => el.remove());
  (typo.customFonts || []).forEach((f) => {
    if (f.url) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = f.url;
      link.dataset.customGfont = f.name;
      document.head.appendChild(link);
    }
  });
}

// =====================================================================
// Shell Principal (Navegación Colapsable + Tema Claro/Oscuro)
// =====================================================================
function renderShell(active, content) {
  const blogCount = state.docs.filter((d) => d.content_type === 'DEV_BLOG').length;
  const navLink = (key, href, icon, label, pill = '') =>
    `<a class="sidenav__link ${active === key ? 'is-active' : ''}" href="${href}" data-tooltip="${esc(label)}">
      ${icon}
      <span class="sidenav__link-text">${label}</span>
      ${pill !== '' ? `<span class="sidenav__pill">${pill}</span>` : ''}
    </a>`;

  return `
    <header class="topbar">
      <div class="topbar__left">
        <a class="brand" href="#/articulos">
          <span class="brand-icon">&lt;/&gt;</span>
          <span>Diego · CMS Studio</span>
        </a>
        <span class="topbar__tagline">Redacción modular, vista previa en vivo y analítica real</span>
      </div>
      <div class="topbar__actions">
        <button type="button" class="btn btn--icon btn--sm" data-toggle-theme data-tooltip="Alternar entre Tema Claro y Tema Oscuro">
          ${ICONS.theme}
        </button>
        <a class="btn btn--sm" href="${LANDING_CONNECTED_URL}" target="_blank" rel="noopener" data-tooltip="Abre devblog33.vercel.app conectado a este CMS">Landing Vercel ↗</a>
        <a class="btn btn--sm" href="${BLOG_CONNECTED_URL}" target="_blank" rel="noopener" data-tooltip="Abre dev-blog-v1.vercel.app conectado a este CMS">Dev Blog Vercel ↗</a>
      </div>
    </header>
    <div class="shell ${state.navCollapsed ? 'nav-collapsed' : ''}" id="appShell">
      <nav class="sidenav" aria-label="Módulos">
        <div class="sidenav__top-row">
          <span class="sidenav__group-label" style="padding:0">Módulos</span>
          <button type="button" class="btn btn--icon btn--sm" id="btnCollapseNav" data-tooltip="Contraer o expandir menú lateral">
            ${ICONS.sidebar}
          </button>
        </div>
        <div class="sidenav__links">
          ${navLink('articles', '#/articulos', ICONS.articles, 'Artículos & Editor', blogCount || '')}
          ${navLink('landing', '#/pagina', ICONS.landing, 'Mi página personal')}
          ${navLink('images', '#/imagenes', ICONS.images, 'Galería de imágenes')}
        </div>
        <div class="sidenav__group-label" style="margin-top:14px">Telemetría</div>
        <div class="sidenav__links">
          ${navLink('visits', '#/visitas', ICONS.visits, 'Visitas en vivo')}
        </div>
        <div class="sidenav__help">
          <button type="button" class="sidenav__link" data-toggle-theme style="width:100%;background:none;cursor:pointer">
            ${ICONS.theme}
            <span class="sidenav__link-text" data-theme-label>${state.theme === 'dark' ? 'Tema Oscuro' : 'Tema Claro'}</span>
          </button>
          <button type="button" class="link-btn sidenav__help-text" data-open-guide style="padding:4px 10px;text-align:left;font-size:12px">
            ¿Cómo funciona el estudio?
          </button>
        </div>
      </nav>
      <main class="main view-enter">${content}</main>
    </div>
  `;
}

function mount(html, view) {
  state.view = view;
  const app = document.getElementById('app');
  app.innerHTML = html;
  app.querySelectorAll('[data-open-guide]').forEach((b) => b.addEventListener('click', openGuide));
  app.querySelectorAll('[data-toggle-theme]').forEach((b) => b.addEventListener('click', toggleTheme));
  document.getElementById('btnCollapseNav')?.addEventListener('click', () => {
    state.navCollapsed = !state.navCollapsed;
    localStorage.setItem('cms.navCollapsed', state.navCollapsed ? '1' : '0');
    document.getElementById('appShell')?.classList.toggle('nav-collapsed', state.navCollapsed);
  });
  window.scrollTo({ top: 0 });
}

// =====================================================================
// 1. TUS ARTÍCULOS (Listado y KPIs Reales)
// =====================================================================
async function loadDocs() {
  const data = await api('GET', '/api/v1/documents?limit=100');
  state.docs = data.items || [];
}

async function showList() {
  try {
    await loadDocs();
  } catch (err) {
    mount(
      renderShell(
        'articles',
        `<div class="empty-state"><strong>No pudimos cargar tus artículos</strong>${esc(friendlyError(err))}</div>`
      ),
      'list'
    );
    return;
  }

  const articles = state.docs
    .filter((d) => d.content_type === 'DEV_BLOG')
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  const drafts = articles.filter(isDraft);
  const published = articles.filter((d) => d.status === 'PUBLICADO');
  const landing = state.docs.find((d) => d.content_type === 'LANDING_CV');
  const tipHidden = localStorage.getItem('cms.tipHidden') === '1';

  const content = `
    <div class="page-head">
      <div>
        <h1>Tus artículos</h1>
        <p>Escribe con bloques modulares, edita sobre la vista previa en tiempo real y publica en tu Dev Blog.</p>
      </div>
      <div class="page-head__actions">
        <a class="btn" href="#/pagina">Editar Landing Page</a>
        <button class="btn btn--primary btn--lg" type="button" id="btnCreate">+ Crear artículo</button>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <div class="kpi-card__label">Artículos publicados</div>
        <div class="kpi-card__value">${published.length}</div>
        <div class="kpi-card__sub">Activos en dev-blog-v1.vercel.app</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Borradores en estudio</div>
        <div class="kpi-card__value">${drafts.length}</div>
        <div class="kpi-card__sub">Con vista previa en vivo</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Visitas reales totales</div>
        <div class="kpi-card__value" id="kpiViews">—</div>
        <div class="kpi-card__sub"><a href="#/visitas" class="link-btn">Ver telemetría en vivo →</a></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Landing Page CV</div>
        <div class="kpi-card__value" style="font-size:16px;padding-top:5px">${landing?.status === 'PUBLICADO' ? 'Sincronizada' : 'En borrador'}</div>
        <div class="kpi-card__sub"><a href="#/pagina" class="link-btn">Administrar secciones →</a></div>
      </div>
    </div>

    ${
      tipHidden
        ? ''
        : `<div class="tip" id="tip">
            <div>
              <strong>Nuevo Estudio con Vista Previa Interactiva.</strong>
              <p>Al abrir cualquier artículo verás la <strong>Vista Dividida</strong> y el modo <strong>Vista Previa</strong> con presets de pantalla, edición haciendo clic directo en la vista previa y resaltado de sintaxis.</p>
            </div>
            <button class="link-btn" type="button" id="btnTipClose">Entendido</button>
          </div>`
    }

    <div class="list-toolbar">
      <div class="tabs" role="tablist">
        <button class="tab ${state.filter === 'all' ? 'is-active' : ''}" data-filter="all">Todos · ${articles.length}</button>
        <button class="tab ${state.filter === 'drafts' ? 'is-active' : ''}" data-filter="drafts">Borradores · ${drafts.length}</button>
        <button class="tab ${state.filter === 'published' ? 'is-active' : ''}" data-filter="published">Publicados · ${published.length}</button>
      </div>
      <div class="list-toolbar__right">
        <select class="filter-select" id="catFilter" aria-label="Filtrar por categoría">
          <option value="all">Todas las categorías</option>
          ${CATEGORIES.map((c) => `<option value="${c.value}" ${state.catFilter === c.value ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
        <input class="search" id="search" type="search" placeholder="Buscar por título o slug..." value="${esc(state.query)}" />
      </div>
    </div>

    <div class="table">
      <div class="table__head">
        <span>Artículo</span>
        <span class="table__hide-md">Categoría</span>
        <span class="table__hide-md">Lectura</span>
        <span>Estado</span>
        <span style="text-align:right">Acción</span>
      </div>
      <div id="rows"></div>
    </div>
    <p class="footnote">Nada se publica sin tu confirmación explícita.</p>
  `;

  mount(renderShell('articles', content), 'list');

  api('GET', '/api/v1/telemetry/realtime')
    .then((rt) => {
      const el = document.getElementById('kpiViews');
      if (el) el.textContent = Number(rt?.total_views || 0).toLocaleString('es-MX');
    })
    .catch(() => {
      const el = document.getElementById('kpiViews');
      if (el) el.textContent = '0';
    });

  const paintRows = () => {
    const q = state.query.trim().toLowerCase();
    let list = articles;
    if (state.filter === 'drafts') list = drafts;
    if (state.filter === 'published') list = published;
    if (state.catFilter !== 'all') {
      list = list.filter((d) => (d.metadata_values?.canonical_tag || 'architecture') === state.catFilter);
    }
    if (q) list = list.filter((d) => d.title.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q));

    const rows = document.getElementById('rows');
    if (list.length === 0) {
      rows.innerHTML = `<div class="table__empty">${
        q ? 'No encontramos artículos con esa búsqueda.' : 'Aquí aparecerán tus artículos. Empieza con «+ Crear artículo».'
      }</div>`;
      return;
    }

    rows.innerHTML = list
      .map((d) => {
        const s = statusInfo(d);
        const cat = categoryOf(d);
        const rTime = d.metadata_values?.reading_time || 1;
        const blocksCount = (d.canvas_blocks || []).length;
        const sub = isDraft(d)
          ? `Editado ${timeAgo(d.updated_at)} · ${blocksCount} bloques`
          : d.status === 'PUBLICADO'
            ? `Publicado el ${fmtDate(d.published_at)} · /blog/${d.slug}`
            : `Archivado · retirado del blog público`;
        const action = isDraft(d) ? 'Abrir estudio →' : d.status === 'PUBLICADO' ? 'Ver / Editar' : 'Ver';
        return `
          <div class="table__row" data-open="${d.document_id}" tabindex="0">
            <div>
              <div class="table__title">${esc(displayTitle(d) || 'Artículo sin título')}</div>
              <div class="table__sub">${esc(sub)}</div>
            </div>
            <div class="table__hide-md">
              <span class="badge badge--cat">
                <span style="width:7px;height:7px;border-radius:50%;background:${cat.color}"></span>
                ${esc(cat.label.split(' ')[0])}
              </span>
            </div>
            <div class="table__meta-cell table__hide-md">${rTime} min</div>
            <div><span class="badge ${s.cls}">${s.label}</span></div>
            <div class="table__actions-cell">
              ${
                d.status === 'PUBLICADO'
                  ? `<a class="link-btn link-btn--muted" href="${BLOG_URL}/blog/live?slug=${encodeURIComponent(d.slug)}&cms=${encodeURIComponent(SELF_CMS_URL)}" target="_blank" rel="noopener" data-no-row>Ver en vivo ↗</a>`
                  : ''
              }
              <span class="table__action">${action}</span>
            </div>
          </div>`;
      })
      .join('');

    rows.querySelectorAll('[data-no-row]').forEach((a) => a.addEventListener('click', (e) => e.stopPropagation()));
    rows.querySelectorAll('[data-open]').forEach((row) => {
      const open = () => (location.hash = `#/articulo/${row.dataset.open}`);
      row.addEventListener('click', open);
      row.addEventListener('keydown', (e) => e.key === 'Enter' && open());
    });
  };

  paintRows();

  document.querySelectorAll('[data-filter]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
      paintRows();
    })
  );
  document.getElementById('catFilter').addEventListener('change', (e) => {
    state.catFilter = e.target.value;
    paintRows();
  });
  document.getElementById('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    paintRows();
  });
  document.getElementById('btnTipClose')?.addEventListener('click', () => {
    localStorage.setItem('cms.tipHidden', '1');
    document.getElementById('tip')?.remove();
  });
  document.getElementById('btnCreate').addEventListener('click', createArticle);
}

async function createArticle() {
  const tpl = blogTemplate();
  if (!tpl) {
    toast('No encontramos la plantilla del blog. Ejecuta npm run cms:seed.', 'error');
    return;
  }
  try {
    const created = await api('POST', '/api/v1/documents', {
      title: PLACEHOLDER_TITLE,
      slug: `nuevo-articulo-${Date.now().toString(36)}`,
      content_type: 'DEV_BLOG',
      template_id: tpl.template_id,
      metadata_values: {
        reading_time: 1,
        canonical_tag: 'tutorials',
        role_summary: 'Full-Stack & Backend Engineering',
        author: 'Diego Cortés Hernández',
        tags: ['typescript', 'arquitectura'],
        show_toc: true,
      },
      canvas_blocks: [
        {
          block_type: 'CASE_HERO',
          order_index: 1,
          content_payload: { title: PLACEHOLDER_TITLE, subtitle: '', lead: '', category: '/ tutorial', auto_title: true },
        },
        { block_type: 'HEADING', order_index: 2, content_payload: { level: 2, text: '1. Introducción' } },
        { block_type: 'PARAGRAPH', order_index: 3, content_payload: { text: '' } },
      ],
    });
    location.hash = `#/articulo/${created.document_id}`;
  } catch (err) {
    toast(friendlyError(err), 'error');
  }
}

// =====================================================================
// 2. WIDGETS MODULARES DEL ESTUDIO DE EDICIÓN + SERIALIZACIÓN
// =====================================================================
function widgetActionControlsHtml() {
  return `
    <button type="button" class="widget-action-btn" data-move-widget="-1" data-tooltip="Subir este bloque">↑</button>
    <button type="button" class="widget-action-btn" data-move-widget="1" data-tooltip="Bajar este bloque">↓</button>
    <button type="button" class="widget-action-btn" data-dup-widget data-tooltip="Duplicar este bloque debajo">⧉</button>
    <button type="button" class="widget-remove" data-remove-widget data-tooltip="Eliminar bloque">Quitar</button>
  `;
}

function codeWidgetHtml(blockId, payload = {}) {
  const lang = payload.language || 'typescript';
  const showNums = payload.showLineNumbers !== false;
  return `
    <div class="block-widget code-widget" contenteditable="false" data-kind="code" ${blockId ? `data-bid="${esc(blockId)}"` : ''}>
      <div class="block-widget__head">
        <span>&lt;/&gt; Código</span>
        <select data-f="language" data-tooltip="Lenguaje para resaltado de sintaxis">
          ${CODE_LANGUAGES.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <input data-f="filename" placeholder="archivo (ej. api.ts)" value="${esc(payload.filename || '')}" style="width:140px" />
        <input data-f="highlightLines" placeholder="Resaltar: 1, 3-5" value="${esc(payload.highlightLines || '')}" style="width:128px" data-tooltip="Líneas a destacar en la vista previa (ej. 2, 5-8)" />
        <label class="code-widget__toggle" data-tooltip="Mostrar u ocultar numeración de líneas">
          <input type="checkbox" data-f="showLineNumbers" ${showNums ? 'checked' : ''} />
          Núm.
        </label>
        <span class="spacer"></span>
        ${widgetActionControlsHtml()}
      </div>
      <textarea data-f="code" spellcheck="false" placeholder="// Escribe o pega tu código aquí (Tab inserta 2 espacios)…">${esc(payload.code || '')}</textarea>
      <div class="code-widget__foot">
        <span>Pie:</span>
        <input data-f="caption" placeholder="Descripción opcional debajo del código…" value="${esc(payload.caption || '')}" />
      </div>
    </div>`;
}

function calloutWidgetHtml(blockId, payload = {}) {
  const tone = ['info', 'tip', 'warning', 'danger'].includes(payload.variant || payload.tone)
    ? payload.variant || payload.tone
    : 'tip';
  return `
    <div class="block-widget callout-widget" contenteditable="false" data-kind="callout" data-tone="${tone}" ${blockId ? `data-bid="${esc(blockId)}"` : ''}>
      <div class="block-widget__head">
        <span>💡 Callout / Nota</span>
        <select data-f="tone">
          <option value="info" ${tone === 'info' ? 'selected' : ''}>Info / Nota técnica (azul)</option>
          <option value="tip" ${tone === 'tip' ? 'selected' : ''}>Tip / Consejo (verde)</option>
          <option value="warning" ${tone === 'warning' ? 'selected' : ''}>Advertencia (ámbar)</option>
          <option value="danger" ${tone === 'danger' ? 'selected' : ''}>Importante / Peligro (rojo)</option>
        </select>
        <span class="spacer"></span>
        ${widgetActionControlsHtml()}
      </div>
      <div class="callout-widget__body">
        <input class="callout-widget__title-input" data-f="title" placeholder="Título del aviso (ej. Buenas prácticas)…" value="${esc(payload.title || '')}" />
        <textarea data-f="text" placeholder="Escribe el detalle de la nota (soporta **negrita** y \`código\`)…">${esc(payload.text || payload.message || payload.quote || '')}</textarea>
      </div>
    </div>`;
}

function quoteWidgetHtml(blockId, payload = {}) {
  return `
    <div class="block-widget quote-widget" contenteditable="false" data-kind="quote" ${blockId ? `data-bid="${esc(blockId)}"` : ''}>
      <div class="block-widget__head">
        <span>❝ Cita destacada</span>
        <span class="spacer"></span>
        ${widgetActionControlsHtml()}
      </div>
      <div class="quote-widget__body">
        <textarea data-f="text" placeholder="Escribe la frase o reflexión destacada…">${esc(payload.text || payload.quote || '')}</textarea>
        <input data-f="cite" placeholder="Autor o fuente (opcional, ej. Principio de diseño)" value="${esc(payload.cite || '')}" />
      </div>
    </div>`;
}

function imageSlotItemHtml(slot = {}, idx = 0, canRemoveSlot = false) {
  const url = String(slot.url || '');
  const alt = String(slot.alt || '');
  const caption = String(slot.caption || '');
  const anchor = slot.anchor || 'center';
  const width = anchor === 'full' ? 100 : Number(slot.width) || 75;
  return `
    <div class="item-card" data-img-slot>
      <div class="item-card__head">
        <strong>Imagen ${idx + 1}</strong>
        <div style="display:flex;gap:8px;align-items:center">
          <label class="link-btn" style="cursor:pointer;font-size:12px">
            Subir archivo
            <input type="file" accept="image/*" data-upload-slot-file hidden />
          </label>
          <button type="button" class="link-btn" data-pick-image style="font-size:12px">Elegir galería</button>
          ${canRemoveSlot ? `<button type="button" class="link-btn link-btn--danger" data-remove-slot style="font-size:12px">Quitar ranura</button>` : ''}
        </div>
      </div>
      <div class="image-widget__body" style="padding:0">
        <input type="text" data-f="url" placeholder="URL de la imagen (https://... o /uploads/...)" value="${esc(url)}" />
        <div class="image-widget__row image-widget__row--two">
          <input type="text" data-f="alt" placeholder="Texto alternativo (SEO / accesibilidad)" value="${esc(alt)}" />
          <input type="text" data-f="caption" placeholder="Pie de foto (opcional)" value="${esc(caption)}" />
        </div>
        <div class="image-layout-controls">
          <label style="display:inline-flex;align-items:center;gap:6px">
            Anclaje:
            <select data-f="anchor">
              <option value="center" ${anchor === 'center' ? 'selected' : ''}>En línea · Centrada</option>
              <option value="inline-left" ${anchor === 'inline-left' ? 'selected' : ''}>En línea · Izquierda</option>
              <option value="inline-right" ${anchor === 'inline-right' ? 'selected' : ''}>En línea · Derecha</option>
              <option value="float-left" ${anchor === 'float-left' ? 'selected' : ''}>Cuadrado · Izquierda (texto rodea)</option>
              <option value="float-right" ${anchor === 'float-right' ? 'selected' : ''}>Cuadrado · Derecha (texto rodea)</option>
              <option value="full" ${anchor === 'full' ? 'selected' : ''}>Ancho completo (100%)</option>
            </select>
          </label>
          <div class="resize-slider-wrap">
            <span>Tamaño:</span>
            <input type="range" min="20" max="100" step="5" data-f="width" value="${width}" />
            <strong data-width-val>${width}%</strong>
          </div>
        </div>
        ${
          url
            ? `<div class="image-widget__stage"><img class="image-widget__preview" style="width:${width}%" src="${esc(fullAssetUrl(url))}" alt="${esc(alt)}" /></div>`
            : ''
        }
      </div>
    </div>`;
}

function imageWidgetHtml(blockId, payload = {}) {
  const imgs =
    Array.isArray(payload.images) && payload.images.length
      ? payload.images
      : payload.url
        ? [payload]
        : [{ url: '', alt: '', caption: '', anchor: 'center', width: 75 }];
  return `
    <div class="block-widget image-widget" contenteditable="false" data-kind="image" ${blockId ? `data-bid="${esc(blockId)}"` : ''}>
      <div class="block-widget__head">
        <span>🖼 Bloque de Imágenes (con anclaje y tamaño)</span>
        <span class="spacer"></span>
        ${widgetActionControlsHtml()}
      </div>
      <div class="image-widget__body">
        <div class="item-list" data-slots-list>
          ${imgs.map((s, idx) => imageSlotItemHtml(s, idx, imgs.length > 1)).join('')}
        </div>
        <div>
          <button type="button" class="btn btn--sm" data-add-slot>+ Añadir otra imagen en este bloque</button>
        </div>
      </div>
    </div>`;
}

function dividerWidgetHtml() {
  return `
    <div class="divider-widget" contenteditable="false" data-kind="divider">
      <hr /><span>Separador de sección</span><hr />
      <button type="button" class="widget-remove" data-remove-widget>Quitar</button>
    </div>`;
}

function blocksToEditorHtml(blocks) {
  state.keepBlocks.clear();
  const parts = [];
  let idxCounter = 0;
  for (const b of blocks) {
    if (b.block_type === 'CASE_HERO') continue;
    const p = b.content_payload || {};
    state.keepBlocks.set(b.block_id, b);
    const bid = `data-bid="${esc(b.block_id)}"`;
    const pidx = `data-pidx="${idxCounter++}"`;

    if (b.block_type === 'HEADING') {
      const tag = Number(p.level) === 3 ? 'h3' : 'h2';
      parts.push(`<${tag} ${bid} ${pidx}>${esc(p.text || '')}</${tag}>`);
    } else if (b.block_type === 'PARAGRAPH') {
      if (p.divider) {
        parts.push(dividerWidgetHtml());
        continue;
      }
      if (p.html) parts.push(`<p ${bid} ${pidx}>${sanitizeInline(String(p.html))}</p>`);
      else if (p.text) {
        String(p.text || '')
          .split(/\n\n+/)
          .filter(Boolean)
          .forEach((para, i) => parts.push(`<p ${i === 0 ? bid : ''} data-pidx="${idxCounter++}">${esc(para)}</p>`));
      }
      if (Array.isArray(p.list) && p.list.length) {
        const listTag = p.ordered ? 'ol' : 'ul';
        parts.push(`<${listTag} ${pidx}>${p.list.map((li) => `<li>${esc(li)}</li>`).join('')}</${listTag}>`);
      }
    } else if (b.block_type === 'QUOTE') {
      parts.push(quoteWidgetHtml(b.block_id, p));
    } else if (b.block_type === 'CALLOUT') {
      parts.push(calloutWidgetHtml(b.block_id, p));
    } else if (b.block_type === 'CODE') {
      parts.push(codeWidgetHtml(b.block_id, p));
    } else if (b.block_type === 'IMAGE_GALLERY') {
      parts.push(imageWidgetHtml(b.block_id, p));
    } else {
      const name = SPECIAL_SECTION_NAMES[b.block_type] || 'Sección especial';
      const heading = p.heading ? ` — ${esc(p.heading)}` : '';
      parts.push(`
        <div class="keep-card" contenteditable="false" data-kind="keep" ${bid}>
          <strong>${name}${heading}</strong>
          <span>Sección estructurada de caso de estudio (se muestra completa en la Vista Previa).</span>
        </div>`);
    }
  }
  if (parts.length === 0) parts.push('<p><br></p>');
  return parts.join('');
}

function editorToBlocks() {
  const body = document.getElementById('edBody');
  if (!body) return [];
  const blocks = [];
  const usedIds = new Set();
  const takeId = (el) => {
    const id = el.getAttribute?.('data-bid');
    if (!id || usedIds.has(id)) return undefined;
    usedIds.add(id);
    return id;
  };

  let domNodeIdx = 0;
  body.childNodes.forEach((node) => {
    const currentDomIdx = domNodeIdx++;
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent.trim();
      if (text) blocks.push({ _domIdx: currentDomIdx, block_type: 'PARAGRAPH', content_payload: { text } });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node;
    const kind = el.dataset.kind;
    const id = takeId(el);
    const original = id ? state.keepBlocks.get(id) : undefined;

    if (kind === 'keep' && original) {
      blocks.push({ ...structuredClone(original), _domIdx: currentDomIdx });
      return;
    }
    if (kind === 'divider') {
      blocks.push({ _domIdx: currentDomIdx, block_type: 'PARAGRAPH', content_payload: { text: '', divider: true } });
      return;
    }
    if (kind === 'code') {
      const get = (f) => el.querySelector(`[data-f="${f}"]`)?.value ?? '';
      const showLineNumbers = el.querySelector('[data-f="showLineNumbers"]')?.checked !== false;
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'CODE',
        content_payload: {
          ...(original?.content_payload || {}),
          language: get('language').trim() || 'typescript',
          filename: get('filename').trim(),
          highlightLines: get('highlightLines').trim(),
          showLineNumbers,
          caption: get('caption').trim(),
          code: get('code'),
        },
      });
      return;
    }
    if (kind === 'callout') {
      const tone = el.querySelector('[data-f="tone"]')?.value || 'tip';
      const title = el.querySelector('[data-f="title"]')?.value?.trim() || '';
      const text = el.querySelector('[data-f="text"]')?.value ?? '';
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'CALLOUT',
        content_payload: { tone, variant: tone, title, text },
      });
      return;
    }
    if (kind === 'quote') {
      const text = el.querySelector('[data-f="text"]')?.value ?? '';
      const cite = el.querySelector('[data-f="cite"]')?.value?.trim() || '';
      if (!text.trim() && !cite) return;
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'QUOTE',
        content_payload: { text, cite },
      });
      return;
    }
    if (kind === 'image') {
      const slots = [...el.querySelectorAll('[data-img-slot]')]
        .map((slotEl) => {
          const url = (slotEl.querySelector('[data-f="url"]')?.value ?? '').trim();
          const alt = (slotEl.querySelector('[data-f="alt"]')?.value ?? '').trim();
          const caption = (slotEl.querySelector('[data-f="caption"]')?.value ?? '').trim();
          const anchor = slotEl.querySelector('[data-f="anchor"]')?.value || 'center';
          const width = anchor === 'full' ? 100 : Number(slotEl.querySelector('[data-f="width"]')?.value) || 75;
          return { url, alt, caption, anchor, width };
        })
        .filter((s) => s.url || s.caption);
      if (!slots.length) return;
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'IMAGE_GALLERY',
        content_payload: { images: slots },
      });
      return;
    }

    const tag = el.tagName;
    const text = el.innerText.replace(/\u00a0/g, ' ').trim();
    if (!text) return;

    if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') {
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'HEADING',
        content_payload: {
          ...(original?.block_type === 'HEADING' ? original.content_payload : {}),
          level: tag === 'H3' || tag === 'H4' ? 3 : 2,
          text,
        },
      });
    } else if (tag === 'BLOCKQUOTE') {
      blocks.push({ _domIdx: currentDomIdx, ...(id ? { block_id: id } : {}), block_type: 'QUOTE', content_payload: { text } });
    } else if (tag === 'UL' || tag === 'OL') {
      const list = [...el.querySelectorAll('li')].map((li) => li.innerText.trim()).filter(Boolean);
      if (list.length) {
        blocks.push({
          _domIdx: currentDomIdx,
          block_type: 'PARAGRAPH',
          content_payload: { text: '', list, ordered: tag === 'OL' },
        });
      }
    } else if (tag === 'PRE') {
      blocks.push({ _domIdx: currentDomIdx, block_type: 'CODE', content_payload: { language: 'typescript', filename: '', code: el.textContent } });
    } else {
      const html = sanitizeInline(el.innerHTML);
      const hasFormat = /<(strong|em|a|code|br)/.test(html);
      blocks.push({
        _domIdx: currentDomIdx,
        ...(id ? { block_id: id } : {}),
        block_type: 'PARAGRAPH',
        content_payload: hasFormat ? { text, html } : { text },
      });
    }
  });
  return blocks;
}

function readEditorText(id) {
  return (document.getElementById(id)?.innerText || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

// =====================================================================
// 3. VISTA PREVIA EN VIVO (Inspirada en PreviewPane.tsx de InkStack + Modo Óptico)
// =====================================================================
function renderLivePreviewArticleHtml(snapshot, editable = false) {
  const meta = snapshot.metadata_values || {};
  const cat = CATEGORIES.find((c) => c.value === meta.canonical_tag) || CATEGORIES[0];
  const hero = (snapshot.canvas_blocks || []).find((b) => b.block_type === 'CASE_HERO')?.content_payload || {};
  const author = meta.author || 'Diego Cortés Hernández';
  const initials = author
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const tags = Array.isArray(meta.tags) ? meta.tags : [];
  const showToc = meta.show_toc !== false;
  const coverImg = hero.cover_image || meta.cover_image || '';
  const pubDate = fmtDate(snapshot.published_at || snapshot.updated_at || new Date().toISOString());

  const contentBlocks = (snapshot.canvas_blocks || []).filter((b) => b.block_type !== 'CASE_HERO');
  const headings = contentBlocks.filter((b) => b.block_type === 'HEADING' && (b.content_payload?.text || '').trim());

  const tocHtml =
    showToc && headings.length > 0
      ? `<nav class="preview-toc">
          <div class="preview-toc-title">Contenido del artículo</div>
          <ul>
            ${headings
              .map(
                (h, idx) =>
                  `<li class="${Number(h.content_payload?.level) === 3 ? 'toc-h3' : ''}">
                    <a href="#pv-sec-${idx}">${esc(h.content_payload?.text)}</a>
                  </li>`
              )
              .join('')}
          </ul>
        </nav>`
      : '';

  let hIdx = 0;
  const bodyHtml = contentBlocks
    .map((b, bIdx) => {
      const p = b.content_payload || {};
      const domIdxAttr = b._domIdx !== undefined ? `data-sync-dom="${b._domIdx}"` : '';
      const ceAttr = editable && b._domIdx !== undefined ? 'contenteditable="true"' : '';

      if (b.block_type === 'HEADING') {
        const isH3 = Number(p.level) === 3;
        const secId = `pv-sec-${hIdx++}`;
        return isH3
          ? `<h3 id="${secId}" ${ceAttr} ${domIdxAttr} data-sync-kind="heading">${esc(p.text || 'Subtítulo H3')}</h3>`
          : `<h2 id="${secId}" ${ceAttr} ${domIdxAttr} data-sync-kind="heading">${esc(p.text || 'Encabezado H2')}</h2>`;
      }

      if (b.block_type === 'PARAGRAPH') {
        if (p.divider) return `<hr />`;
        if (Array.isArray(p.list) && p.list.length) {
          const tag = p.ordered ? 'ol' : 'ul';
          return `<${tag} ${ceAttr} ${domIdxAttr} data-sync-kind="list">
            ${p.list.map((li) => `<li>${formatInlineMarkdown(li)}</li>`).join('')}
          </${tag}>`;
        }
        const inner = p.html
          ? sanitizeInline(String(p.html))
          : String(p.text || '').trim()
            ? formatInlineMarkdown(String(p.text || '')).replace(/\n/g, '<br>')
            : '<span style="opacity:0.45">Párrafo vacío (haz clic para escribir)…</span>';
        return `<p ${ceAttr} ${domIdxAttr} data-sync-kind="paragraph">${inner}</p>`;
      }

      if (b.block_type === 'QUOTE') {
        return `<blockquote>
          <div ${ceAttr} ${domIdxAttr} data-sync-kind="quote-text">${formatInlineMarkdown(p.text || p.quote || 'Cita destacada…')}</div>
          ${
            p.cite || editable
              ? `<cite ${ceAttr} ${domIdxAttr} data-sync-kind="quote-cite">${p.cite ? `— ${esc(p.cite)}` : editable ? '— Añadir autor…' : ''}</cite>`
              : ''
          }
        </blockquote>`;
      }

      if (b.block_type === 'CALLOUT') {
        const variant = ['info', 'tip', 'warning', 'danger'].includes(p.variant || p.tone) ? p.variant || p.tone : 'tip';
        const defaultTitles = { info: 'Nota técnica', tip: 'Consejo', warning: 'Advertencia', danger: 'Importante' };
        const cTitle = p.title || defaultTitles[variant];
        return `<div class="preview-callout ${variant}">
          <div class="preview-callout-title">
            <span>${ICONS[variant] || ICONS.info}</span>
            <span ${ceAttr} ${domIdxAttr} data-sync-kind="callout-title">${esc(cTitle)}</span>
          </div>
          <div class="preview-callout-body" ${ceAttr} ${domIdxAttr} data-sync-kind="callout-body">${formatInlineMarkdown(
            p.text || p.message || p.quote || ''
          ).replace(/\n/g, '<br>')}</div>
        </div>`;
      }

      if (b.block_type === 'CODE') {
        const lines = String(p.code || '').split('\n');
        const hlSet = parseHighlightLines(p.highlightLines);
        const showNums = p.showLineNumbers !== false;
        const codeId = `pv-code-${bIdx}`;
        return `<div class="preview-code-wrap" id="${codeId}">
          <div class="preview-code-header">
            <div class="preview-code-file">
              <div class="preview-code-dots"><span></span><span></span><span></span></div>
              <span>${esc(p.filename || p.language || 'código')}</span>
            </div>
            <div class="preview-code-actions">
              <span class="lang-badge">${esc(p.language || 'text')}</span>
              <button type="button" class="copy-code-btn" data-preview-copy="${esc(p.code || '')}">Copiar</button>
            </div>
          </div>
          <div class="preview-code-scroll">
            ${lines
              .map((line, i) => {
                const ln = i + 1;
                return `<div class="code-line ${hlSet.has(ln) ? 'highlighted' : ''}">
                  ${showNums ? `<span class="line-num">${ln}</span>` : ''}
                  <span class="line-content">${highlightCode(line || ' ', p.language)}</span>
                </div>`;
              })
              .join('')}
          </div>
          ${p.caption ? `<div class="preview-code-caption">${esc(p.caption)}</div>` : ''}
        </div>`;
      }

      if (b.block_type === 'IMAGE_GALLERY') {
        const imgs = (Array.isArray(p.images) ? p.images : [p]).filter((i) => i && i.url);
        if (!imgs.length) return '';
        const floatImgs = imgs.filter((i) => i.anchor === 'float-left' || i.anchor === 'float-right');
        const inlineImgs = imgs.filter((i) => i.anchor !== 'float-left' && i.anchor !== 'float-right');

        const renderFig = (img, slotIdx) => {
          const anchor = img.anchor || 'center';
          const w = anchor === 'full' ? 100 : Number(img.width) || 75;
          return `<figure class="preview-figure anchor-${esc(anchor)}" style="width:${w}%" ${domIdxAttr} data-slot-idx="${slotIdx}">
            <img src="${esc(fullAssetUrl(img.url))}" alt="${esc(img.alt || img.caption || '')}" />
            ${
              editable && b._domIdx !== undefined
                ? `<div class="preview-resize-grip" data-resize-grip data-tooltip="Arrastra para redimensionar esta imagen"></div>`
                : ''
            }
            ${img.caption ? `<figcaption>${esc(img.caption)}</figcaption>` : ''}
          </figure>`;
        };

        return `<div>
          ${floatImgs.map((img) => renderFig(img, imgs.indexOf(img))).join('')}
          ${
            inlineImgs.length
              ? `<div class="preview-image-group">${inlineImgs.map((img) => renderFig(img, imgs.indexOf(img))).join('')}</div>`
              : ''
          }
        </div>`;
      }

      if (b.block_type === 'OVERVIEW_SECTION') {
        return `<h2>${esc(p.heading || 'Resumen')}</h2>${String(p.text || '')
          .split(/\n\n+/)
          .filter(Boolean)
          .map((t) => `<p>${esc(t)}</p>`)
          .join('')}`;
      }
      if (b.block_type === 'TIMELINE_SECTION') {
        return `<h2>${esc(p.heading || 'Proceso')}</h2><ul>${(p.phases || [])
          .map((ph) => `<li><strong>${esc(ph.title)}</strong> — ${esc(ph.desc)}</li>`)
          .join('')}</ul>`;
      }
      if (b.block_type === 'CHALLENGE_CARDS') {
        return `<h2>${esc(p.heading || 'Aprendizajes')}</h2><ul>${(p.cards || [])
          .map((c) => `<li><strong>${esc(c.title)}</strong> — ${esc(c.text)}</li>`)
          .join('')}</ul>`;
      }
      return '';
    })
    .join('');

  const titleVal = snapshot.title === PLACEHOLDER_TITLE || !snapshot.title ? 'Artículo sin título' : snapshot.title;
  const leadVal = hero.lead || (editable ? 'Haz clic aquí para añadir un resumen atractivo…' : '');

  return `
    <article style="--preview-cat-color:${cat.color}">
      <header class="article-preview-header">
        ${coverImg ? `<img class="preview-cover" src="${esc(fullAssetUrl(coverImg))}" alt="Portada" />` : ''}
        <div class="preview-meta-top">
          <span class="preview-category" style="${state.previewSkin === 'optical' ? `background:rgba(255,255,255,0.08);color:${cat.color}` : ''}">${esc(cat.label)}</span>
          <span>·</span>
          <span>${esc(pubDate)}</span>
          <span>·</span>
          <span>${meta.reading_time || 1} min de lectura</span>
        </div>
        <h1 class="preview-title" ${editable ? 'contenteditable="true" data-sync-header="title"' : ''}>${esc(titleVal)}</h1>
        ${
          leadVal
            ? `<p class="preview-excerpt" ${editable ? 'contenteditable="true" data-sync-header="lead"' : ''}>${esc(leadVal)}</p>`
            : ''
        }
        <div class="preview-author-row">
          <div class="author-badge">
            <div class="author-avatar">${esc(initials)}</div>
            <div>
              <div style="font-weight:600">${esc(author)}</div>
              <div style="font-size:11.5px;opacity:0.75">${esc(meta.role_summary || 'Full-Stack Developer')}</div>
            </div>
          </div>
          <div class="preview-tags">
            ${tags.map((t) => `<span class="preview-tag">#${esc(t)}</span>`).join('')}
          </div>
        </div>
      </header>
      ${tocHtml}
      <div class="article-body">
        ${bodyHtml || '<p style="opacity:0.5">Empieza a escribir en el panel izquierdo o haz clic aquí…</p>'}
      </div>
    </article>
  `;
}

// =====================================================================
// 4. ESTUDIO DEL EDITOR CON VISTA DIVIDIDA, WEBSOCKET LIVE PREVIEW E INSPECTOR
// =====================================================================
function connectLivePreviewWs(docId) {
  closeLivePreviewWs();
  try {
    const base = API_BASE || window.location.origin;
    const wsUrl = base.replace(/^http/i, 'ws') + `/api/v1/documents/${docId}/live-preview`;
    const ws = new WebSocket(wsUrl);
    state.liveWs = ws;
    ws.addEventListener('open', () => {
      state.wsConnected = true;
      const badge = document.getElementById('wsLiveBadge');
      if (badge) badge.hidden = false;
    });
    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.session_id) state.wsSessionId = msg.session_id;
      } catch {}
    });
    ws.addEventListener('close', () => {
      state.wsConnected = false;
      state.wsSessionId = '';
      const badge = document.getElementById('wsLiveBadge');
      if (badge) badge.hidden = true;
    });
  } catch {
    state.wsConnected = false;
  }
}

function closeLivePreviewWs() {
  if (state.liveWs) {
    try {
      state.liveWs.close();
    } catch {}
    state.liveWs = null;
  }
  state.wsConnected = false;
  state.wsSessionId = '';
}

function buildLiveSnapshotFromDom() {
  if (!state.doc || !document.getElementById('edBody')) return state.doc;
  const payload = buildPayloadFromEditor(true);
  return {
    ...state.doc,
    ...payload,
  };
}

function refreshLivePreviewAndInspector() {
  const body = document.getElementById('edBody');
  if (!body || !state.doc) return;

  const editable = isDraft(state.doc);
  const snap = editable ? buildLiveSnapshotFromDom() : state.doc;

  // 1. Actualizar Vista Previa en Vivo (si el foco no está dentro de ella editando texto)
  const previewMount = document.getElementById('livePreviewMount');
  if (previewMount && !previewMount.contains(document.activeElement)) {
    previewMount.innerHTML = renderLivePreviewArticleHtml(snap, editable);
  }

  // Enviar delta por WebSocket al motor de Live Preview del CMS si está conectado
  if (state.liveWs && state.liveWs.readyState === WebSocket.OPEN && editable) {
    try {
      state.liveWs.send(
        JSON.stringify({
          ...(state.wsSessionId ? { session_id: state.wsSessionId } : {}),
          delta_canvas_blocks: snap.canvas_blocks.map(({ _domIdx, ...rest }) => rest),
          delta_metadata_values: snap.metadata_values || {},
        })
      );
    } catch {}
  }

  // 2. Calcular estadísticas y actualizar Topbar + Pestaña Índice + Pestaña SEO
  const contentBlocks = (snap.canvas_blocks || []).filter((b) => b.block_type !== 'CASE_HERO');
  const codeCount = contentBlocks.filter((b) => b.block_type === 'CODE').length;
  const words =
    wordCount(displayTitle(snap)) +
    wordCount(readEditorText('edLead')) +
    contentBlocks.reduce((acc, b) => {
      const p = b.content_payload || {};
      return acc + wordCount([p.text, p.code, p.heading, ...(Array.isArray(p.list) ? p.list : [])].join(' '));
    }, 0);
  const mins = Math.max(1, Math.ceil(words / 200));

  const topStats = document.getElementById('topStatsChip');
  if (topStats) topStats.textContent = `${words} palabras · ${mins} min`;

  const mWords = document.getElementById('mWords');
  const mRead = document.getElementById('mRead');
  const mCode = document.getElementById('mCode');
  const mBlocks = document.getElementById('mBlocks');
  if (mWords) mWords.textContent = String(words);
  if (mRead) mRead.textContent = `${mins} min`;
  if (mCode) mCode.textContent = String(codeCount);
  if (mBlocks) mBlocks.textContent = String(contentBlocks.length);

  // Actualizar Google SERP Preview en vivo
  const seoTitleVal = document.getElementById('fSeoTitle')?.value.trim() || displayTitle(snap) || 'Título del artículo';
  const seoDescVal =
    document.getElementById('fSeoDesc')?.value.trim() ||
    readEditorText('edLead') ||
    'Añade una descripción meta para mejorar cómo se comparte tu artículo.';
  const gUrl = document.getElementById('serpUrl');
  const gTitle = document.getElementById('serpTitle');
  const gDesc = document.getElementById('serpDesc');
  if (gUrl) gUrl.textContent = `dev-blog-v1.vercel.app › blog › ${snap.slug}`;
  if (gTitle) gTitle.textContent = seoTitleVal;
  if (gDesc) gDesc.textContent = seoDescVal;
  const slugPrev = document.getElementById('slugLivePreview');
  if (slugPrev) slugPrev.textContent = `${BLOG_URL}/blog/${snap.slug}`;

  // Actualizar Índice H2 / H3 navegable
  const outlineEl = document.getElementById('outlineList');
  if (outlineEl) {
    const items = [];
    body.childNodes.forEach((node, idx) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.tagName;
      const kind = node.dataset.kind;
      if (tag === 'H2') items.push({ idx, tag: 'H2', cls: '', text: node.innerText.trim() || 'Sección H2' });
      else if (tag === 'H3') items.push({ idx, tag: 'H3', cls: 'outline-item__tag--sub', text: node.innerText.trim() || 'Subtítulo H3' });
      else if (kind === 'code') {
        const fn = node.querySelector('[data-f="filename"]')?.value || node.querySelector('[data-f="language"]')?.value || 'Código';
        items.push({ idx, tag: '</>', cls: 'outline-item__tag--sub', text: fn });
      } else if (kind === 'callout') {
        items.push({ idx, tag: 'Nota', cls: '', text: node.querySelector('[data-f="title"]')?.value || 'Callout' });
      } else if (kind === 'image') {
        items.push({ idx, tag: 'Img', cls: 'outline-item__tag--sub', text: 'Bloque de imagen' });
      }
    });

    if (!items.length) {
      outlineEl.innerHTML = `<div style="font-size:12px;color:var(--muted)">Agrega bloques H2, H3 o Código para navegar la estructura.</div>`;
    } else {
      outlineEl.innerHTML = items
        .map(
          (it) => `
          <button type="button" class="outline-item" data-jump-idx="${it.idx}">
            <span class="outline-item__tag ${it.cls}">${esc(it.tag)}</span>
            <span class="outline-item__text">${esc(it.text)}</span>
          </button>`
        )
        .join('');
      outlineEl.querySelectorAll('[data-jump-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = body.childNodes[Number(btn.dataset.jumpIdx)];
          if (target?.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    }
  }
}

async function showEditor(id) {
  let doc;
  try {
    if (!state.templates.length) state.templates = (await api('GET', '/api/v1/templates?limit=100')).items || [];
    doc = await api('GET', `/api/v1/documents/${id}`);
  } catch (err) {
    toast(friendlyError(err), 'error');
    location.hash = '#/articulos';
    return;
  }
  if (doc.content_type === 'LANDING_CV') {
    location.hash = '#/pagina';
    return;
  }

  state.doc = doc;
  state.dirty = false;
  const editable = isDraft(doc);
  if (!editable && state.edViewMode === 'edit') state.edViewMode = 'preview';

  const hero = heroOf(doc)?.content_payload || {};
  const meta = doc.metadata_values || {};
  state.coverImage = hero.cover_image || meta.cover_image || '';
  state.coverEnabled = Boolean(state.coverImage);
  state.tags = Array.isArray(meta.tags) ? [...meta.tags] : [];
  const typo = meta.typography || {
    headingFont: "'Plus Jakarta Sans', 'Inter', sans-serif",
    bodyFont: "'Inter', sans-serif",
    codeFont: "'JetBrains Mono', monospace",
    fontSize: 16,
    lineHeight: 1.75,
    customFonts: [],
  };
  state.customFonts = Array.isArray(typo.customFonts) ? [...typo.customFonts] : [];
  applyTypographyVars(typo);

  const s = statusInfo(doc);
  const statusNote = editable
    ? 'Borrador privado · autoguardado en SQLite'
    : doc.status === 'PUBLICADO'
      ? `Publicado el ${fmtDate(doc.published_at)}`
      : 'Archivado';

  const topActions = editable
    ? `<button class="btn" type="button" id="btnExport" data-tooltip="Exportar artículo en Markdown o JSON">Exportar</button>
       <button class="btn" type="button" id="btnToggleInspector" data-tooltip="Mostrar u ocultar el panel derecho de configuración">${
         state.inspectorCollapsed ? 'Mostrar panel' : 'Ocultar panel'
       }</button>
       <button class="btn btn--primary" type="button" id="btnReview" data-tooltip="Revisar con el agente experto y publicar">Revisar y publicar →</button>`
    : doc.status === 'PUBLICADO'
      ? `<button class="btn" type="button" id="btnExport">Exportar</button>
         <a class="btn" href="${BLOG_URL}/blog/live?slug=${encodeURIComponent(doc.slug)}&cms=${encodeURIComponent(SELF_CMS_URL)}" target="_blank" rel="noopener">Ver en Dev Blog ↗</a>
         <button class="btn btn--primary" type="button" id="btnNewVersion">Crear nueva versión editable</button>`
      : `<button class="btn" type="button" id="btnExport">Exportar</button>`;

  const frameStyle =
    state.edViewMode === 'preview'
      ? `width:${normalizeCssDim(state.vpWidth, '760px')};height:${normalizeCssDim(state.vpHeight, 'auto')}`
      : '';

  const html = `
    <header class="ed-top">
      <div class="ed-top__left">
        <a class="ed-top__back" href="#/articulos">← Artículos</a>
        <span class="status-pill" data-status="${doc.status}">
          <span class="status-dot"></span>
          <span>${s.label}</span>
        </span>
        <span class="save-state" id="saveState">${editable ? 'Guardado automáticamente' : esc(statusNote)}</span>
        <span class="ws-indicator" id="wsLiveBadge" hidden data-tooltip="Conectado al motor WebSocket Live Preview">WS Live</span>
      </div>

      <div class="segmented" role="tablist" aria-label="Modo de vista del estudio">
        ${
          editable
            ? `<button type="button" class="${state.edViewMode === 'edit' ? 'is-active' : ''}" data-ed-view="edit" data-tooltip="Solo el lienzo de edición enfocado">
                ${ICONS.edit} <span>Edición</span>
              </button>`
            : ''
        }
        ${
          editable
            ? `<button type="button" class="${state.edViewMode === 'split' ? 'is-active' : ''}" data-ed-view="split" data-tooltip="Edición a la izquierda y Vista Previa en Vivo a la derecha">
                ${ICONS.split} <span>Dividida</span>
              </button>`
            : ''
        }
        <button type="button" class="${state.edViewMode === 'preview' ? 'is-active' : ''}" data-ed-view="preview" data-tooltip="Vista Previa a pantalla completa con simulador de resoluciones">
          ${ICONS.eye} <span>Vista Previa</span>
        </button>
      </div>

      <div class="ed-top__right">
        <span class="stats-chip" id="topStatsChip">0 palabras · 1 min</span>
        <button type="button" class="btn btn--icon" id="btnEdTheme" data-tooltip="Alternar Tema Claro / Oscuro">${ICONS.theme}</button>
        ${topActions}
      </div>
    </header>

    <div class="ed-workspace ${state.inspectorCollapsed ? 'inspector-collapsed' : ''}" id="edWorkspace" data-view="${state.edViewMode}">
      <div class="ed-panes">
        <!-- ==================== PANEL IZQUIERDO: DISEÑO / EDICIÓN ==================== -->
        <div class="pane-column editor-col">
          <div class="pane-banner editor-banner">
            <div style="display:flex;align-items:center;gap:10px">
              <span class="pane-badge design">${ICONS.edit} Vista de Diseño / Edición</span>
              <span class="pane-subhint">Todo cambio actualiza la Vista Previa al instante</span>
            </div>
            ${
              editable
                ? `<button type="button" class="btn btn--sm" id="btnToggleCover">${state.coverEnabled ? 'Ocultar portada' : '+ Añadir portada'}</button>`
                : ''
            }
          </div>

          <div class="pane-scroll pane-scroll--editor">
            <div class="editor-container">
              <!-- Portada opcional (inspirada en CoverBox de InkStack) -->
              <div class="cover-box ${state.coverImage ? 'has-image' : ''}" id="coverBox" ${state.coverEnabled ? '' : 'hidden'}>
                <div class="cover-box-header">
                  <span>🖼 Portada del artículo</span>
                  <div style="display:flex;gap:8px;align-items:center">
                    <label class="link-btn" style="cursor:pointer;font-size:12px">
                      Subir archivo
                      <input type="file" id="coverFileInput" accept="image/*" hidden />
                    </label>
                    <button type="button" class="link-btn" id="btnPickCoverGallery" style="font-size:12px">Elegir de galería</button>
                    <button type="button" class="link-btn link-btn--danger" id="btnClearCover" style="font-size:12px">Quitar</button>
                  </div>
                </div>
                <div class="cover-box-body">
                  <div class="cover-box-row">
                    <input class="inspector-control" id="fCoverUrl" placeholder="URL de portada (https://... o /uploads/...)" value="${esc(state.coverImage)}" />
                  </div>
                  ${state.coverImage ? `<img class="cover-preview-img" id="coverPreviewImg" src="${esc(fullAssetUrl(state.coverImage))}" alt="Portada" />` : ''}
                </div>
              </div>

              <!-- Tarjeta de Título y Resumen -->
              <div class="doc-header-card">
                <div class="paper__status">
                  <span class="badge ${s.cls}">${s.label}</span>
                  <span>${esc(statusNote)}</span>
                </div>
                <h1 class="paper__title" id="edTitle" ${editable ? 'contenteditable="true"' : ''} data-placeholder="Título del artículo…">${esc(displayTitle(doc))}</h1>
                <div class="title-hint" id="titleHint" hidden>El título necesita al menos 5 caracteres para guardarse.</div>
                <p class="paper__lead" id="edLead" ${editable ? 'contenteditable="true"' : ''} data-placeholder="Escribe un resumen / lead atractivo que invite a leer…">${esc(hero.lead || '')}</p>
              </div>

              ${
                editable
                  ? `<div class="editor-toolbar" role="toolbar" aria-label="Insertar y dar formato">
                      <span class="toolbar-label">Formato:</span>
                      <select class="vp-select" id="fmtBlock" aria-label="Tipo de texto">
                        <option value="p">Párrafo</option>
                        <option value="h2">Sección H2</option>
                        <option value="h3">Subtítulo H3</option>
                      </select>
                      <button class="fmt-btn" type="button" data-cmd="bold" data-tooltip="Negrita"><b>B</b></button>
                      <button class="fmt-btn" type="button" data-cmd="italic" data-tooltip="Cursiva"><i>I</i></button>
                      <button class="fmt-btn" type="button" data-cmd="codeInline" data-tooltip="Código en línea">&lt;/&gt;</button>
                      <button class="fmt-btn" type="button" data-cmd="link" data-tooltip="Insertar enlace">🔗</button>
                      <button class="fmt-btn" type="button" data-cmd="ul" data-tooltip="Lista con viñetas">• Lista</button>
                      <button class="fmt-btn" type="button" data-cmd="ol" data-tooltip="Lista numerada">1. Lista</button>
                      <span class="fmt-sep"></span>
                      <span class="toolbar-label">Bloques:</span>
                      <button class="fmt-btn fmt-btn--accent" type="button" data-add="code" data-tooltip="Insertar bloque de código con resaltado y líneas">+ Código</button>
                      <button class="fmt-btn fmt-btn--accent" type="button" data-add="callout" data-tooltip="Insertar nota destacada (Info / Tip / Aviso / Peligro)">+ Callout</button>
                      <button class="fmt-btn" type="button" data-add="image" data-tooltip="Insertar imágenes con anclaje y tamaño">+ Imagen</button>
                      <button class="fmt-btn" type="button" data-add="quote" data-tooltip="Insertar cita con autor">+ Cita</button>
                      <button class="fmt-btn" type="button" data-add="divider" data-tooltip="Insertar línea separadora">+ Divisor</button>
                      <span class="cursor-pill" id="cursorBlockPill">Párrafo</span>
                    </div>`
                  : ''
              }

              <div class="editor-paper-card">
                <div class="prose-wrap">
                  <div class="prose" id="edBody" ${editable ? 'contenteditable="true"' : ''}>${blocksToEditorHtml(sortedBlocks(doc))}</div>
                </div>
                ${
                  editable
                    ? `<div class="add-wrap">
                        <button class="btn btn--sm" type="button" id="btnAdd">+ Añadir bloque al final</button>
                        <div class="add-menu" id="addMenu" hidden>
                          <button type="button" data-add="h2">Sección principal (H2)<small>Nuevo capítulo numerado en el índice</small></button>
                          <button type="button" data-add="h3">Subtítulo (H3)<small>Subsección dentro del capítulo</small></button>
                          <button type="button" data-add="ul">Lista con viñetas (•)<small>Puntos clave organizados</small></button>
                          <button type="button" data-add="ol">Lista numerada (1, 2, 3)<small>Secuencia de pasos</small></button>
                          <button type="button" data-add="code">Bloque de código IDE<small>Con sintaxis, numeración y resaltado de líneas</small></button>
                          <button type="button" data-add="callout">Callout / Nota destacada<small>Info, Tip, Advertencia o Peligro</small></button>
                          <button type="button" data-add="image">Imágenes con anclaje<small>Centrada, flotante con texto alrededor o 100%</small></button>
                          <button type="button" data-add="quote">Cita con autor<small>Frase destacada con fuente</small></button>
                          <button type="button" data-add="divider">Separador<small>Línea divisoria limpia</small></button>
                        </div>
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== PANEL DERECHO: VISTA PREVIA EN VIVO (Adaptada de PreviewPane.tsx) ==================== -->
        <div class="pane-column preview-col">
          <div class="pane-banner preview-banner">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <span class="pane-badge live">${ICONS.eye} Vista Previa en Vivo</span>
              <span class="pane-subhint">${editable ? 'Haz clic en cualquier texto para editarlo directamente' : 'Vista final del lector'}</span>
            </div>

            <div class="viewport-controls">
              <!-- Selector de Skin: Hoja Editorial vs Dev Blog Óptico Real -->
              <div class="segmented segmented--sm" data-tooltip="Alterna entre apariencia de artículo editorial y apariencia oscura de tu Dev Blog">
                <button type="button" class="${state.previewSkin === 'editorial' ? 'is-active' : ''}" data-pv-skin="editorial">Editorial</button>
                <button type="button" class="${state.previewSkin === 'optical' ? 'is-active' : ''}" data-pv-skin="optical">Dev Blog</button>
              </div>

              <!-- Controles de Resolución (visibles cuando estás en modo Vista Previa completa) -->
              <div class="vp-dims-only">
                <div class="vp-group">
                  <span>Preset:</span>
                  <select class="vp-select" id="vpPresetSelect">
                    <option value="760xauto" ${state.vpPreset === '760xauto' ? 'selected' : ''}>Artículo (760px)</option>
                    <option value="100%xauto" ${state.vpPreset === '100%xauto' ? 'selected' : ''}>Completo (100%)</option>
                    <option value="1280x860" ${state.vpPreset === '1280x860' ? 'selected' : ''}>Desktop (1280×860)</option>
                    <option value="768x1024" ${state.vpPreset === '768x1024' ? 'selected' : ''}>Tablet (768×1024)</option>
                    <option value="390x844" ${state.vpPreset === '390x844' ? 'selected' : ''}>Móvil (390×844)</option>
                    <option value="custom" ${state.vpPreset === 'custom' ? 'selected' : ''}>Personalizado</option>
                  </select>
                </div>
                <div class="vp-group">
                  <span>Ancho:</span>
                  <input type="text" class="vp-input" id="vpWidthInput" value="${esc(state.vpWidth)}" />
                </div>
                <div class="vp-group">
                  <span>Alto:</span>
                  <input type="text" class="vp-input" id="vpHeightInput" value="${esc(state.vpHeight)}" />
                </div>
                <button type="button" class="btn btn--sm" id="btnVpReset" data-tooltip="Restablecer al ancho estándar de artículo (760px)">Restablecer</button>
              </div>
            </div>
          </div>

          <div class="pane-scroll pane-scroll--preview">
            <div class="preview-viewport-frame" id="previewViewportFrame" data-skin="${state.previewSkin}" style="${frameStyle}">
              <div id="livePreviewMount"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== INSPECTOR LATERAL DERECHO DE 4 PESTAÑAS ==================== -->
      <aside class="inspector-sidebar" id="inspectorSidebar">
        <div class="inspector-top-bar">
          <span>Configuración del artículo</span>
          <button type="button" class="widget-action-btn" id="btnCloseInspector" data-tooltip="Ocultar panel lateral">✕</button>
        </div>

        <div class="inspector-tabs" role="tablist">
          <button type="button" class="inspector-tab ${state.inspectorTab === 'publish' ? 'is-active' : ''}" data-insp-tab="publish">Publicación</button>
          <button type="button" class="inspector-tab ${state.inspectorTab === 'typography' ? 'is-active' : ''}" data-insp-tab="typography">Tipografía</button>
          <button type="button" class="inspector-tab ${state.inspectorTab === 'seo' ? 'is-active' : ''}" data-insp-tab="seo">SEO</button>
          <button type="button" class="inspector-tab ${state.inspectorTab === 'toc' ? 'is-active' : ''}" data-insp-tab="toc">Índice</button>
        </div>

        <div class="inspector-content">
          <!-- TAB 1: PUBLICACIÓN -->
          <div class="inspector-panel" data-insp-panel="publish" ${state.inspectorTab === 'publish' ? '' : 'hidden'}>
            ${
              editable
                ? `<div class="inspector-group">
                    <div class="inspector-label">
                      <span>Slug URL</span>
                      <button type="button" class="link-btn" id="btnRegenSlug" style="font-size:11.5px">Regenerar</button>
                    </div>
                    <input class="inspector-control" id="fSlug" value="${esc(doc.slug)}" />
                    <div class="slug-preview" id="slugLivePreview">${BLOG_URL}/blog/${esc(doc.slug)}</div>
                  </div>

                  <div class="inspector-group">
                    <label class="inspector-label" for="fCategory"><span>Categoría del espectro</span></label>
                    <select class="inspector-control" id="fCategory">
                      ${CATEGORIES.map((c) => `<option value="${c.value}" ${meta.canonical_tag === c.value ? 'selected' : ''}>${c.label}</option>`).join('')}
                    </select>
                  </div>

                  <div class="inspector-group">
                    <div class="inspector-label">
                      <span>Etiquetas</span>
                      <span class="inspector-hint">Enter para añadir</span>
                    </div>
                    <div class="tags-box" id="tagsBox">
                      <span id="tagsChipsMount" style="display:contents"></span>
                      <input type="text" id="tagDraftInput" placeholder="ej. sql, backend..." />
                    </div>
                  </div>

                  <div class="inspector-group">
                    <label class="inspector-label" for="fAuthor"><span>Autor</span></label>
                    <input class="inspector-control" id="fAuthor" value="${esc(meta.author || 'Diego Cortés Hernández')}" />
                  </div>

                  <div class="inspector-group">
                    <label class="inspector-label" for="fRole"><span>Rol / Especialidad</span></label>
                    <input class="inspector-control" id="fRole" value="${esc(meta.role_summary || '')}" placeholder="Ej. Full-Stack Developer" />
                  </div>

                  <div class="inspector-group">
                    <label class="inspector-label" for="fRepo"><span>Repositorio (opcional)</span></label>
                    <input class="inspector-control" id="fRepo" value="${esc(meta.repo_url || '')}" placeholder="https://github.com/..." />
                  </div>

                  <div class="inspector-group" style="padding-top:10px;border-top:1px solid var(--border)">
                    <button class="btn btn--danger-ghost btn--sm" type="button" id="btnDelete">Eliminar borrador</button>
                  </div>`
                : `<div class="note note--green">
                    <strong>${doc.status === 'PUBLICADO' ? 'Artículo publicado en vivo' : 'Artículo archivado'}</strong>
                    ${
                      doc.status === 'PUBLICADO'
                        ? 'Para proteger el contrato congelado de tus lectores, crea una nueva versión editable arriba.'
                        : 'Este artículo fue retirado del listado público.'
                    }
                  </div>
                  ${
                    doc.status === 'PUBLICADO'
                      ? `<div class="metrics-grid-2x2" id="publishedMetricsBox">
                          <div class="metric-box"><div class="metric-val">—</div><div class="metric-lbl">Visitas reales</div></div>
                          <div class="metric-box"><div class="metric-val">—</div><div class="metric-lbl">Visitantes únicos</div></div>
                        </div>
                        <button class="btn btn--danger-ghost btn--sm" type="button" id="btnArchive">Retirar del blog (Archivar)</button>`
                      : ''
                  }`
            }
          </div>

          <!-- TAB 2: TIPOGRAFÍA DE VISTA PREVIA -->
          <div class="inspector-panel" data-insp-panel="typography" ${state.inspectorTab === 'typography' ? '' : 'hidden'}>
            <div class="inspector-group">
              <label class="inspector-label" for="fHeadingFont"><span>Tipografía de Títulos</span></label>
              <select class="inspector-control" id="fHeadingFont" ${editable ? '' : 'disabled'}>
                ${[...BUILTIN_PROSE_FONTS, ...state.customFonts.map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', sans-serif` }))]
                  .map((f) => `<option value="${esc(f.value)}" ${typo.headingFont === f.value ? 'selected' : ''}>${esc(f.label)}</option>`)
                  .join('')}
              </select>
            </div>

            <div class="inspector-group">
              <label class="inspector-label" for="fBodyFont"><span>Tipografía del Cuerpo</span></label>
              <select class="inspector-control" id="fBodyFont" ${editable ? '' : 'disabled'}>
                ${[...BUILTIN_PROSE_FONTS, ...state.customFonts.map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', sans-serif` }))]
                  .map((f) => `<option value="${esc(f.value)}" ${typo.bodyFont === f.value ? 'selected' : ''}>${esc(f.label)}</option>`)
                  .join('')}
              </select>
            </div>

            <div class="inspector-group">
              <label class="inspector-label" for="fCodeFont"><span>Tipografía de Código</span></label>
              <select class="inspector-control" id="fCodeFont" ${editable ? '' : 'disabled'}>
                ${BUILTIN_CODE_FONTS.map((f) => `<option value="${esc(f.value)}" ${typo.codeFont === f.value ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
              </select>
            </div>

            <div class="inspector-group">
              <div class="inspector-label">
                <span>Tamaño de lectura</span>
                <span class="inspector-hint" id="lblFontSize">${typo.fontSize || 16}px</span>
              </div>
              <input type="range" min="14" max="20" step="1" id="fFontSize" value="${typo.fontSize || 16}" style="accent-color:var(--green)" />
            </div>

            <div class="inspector-group">
              <div class="inspector-label">
                <span>Interlineado</span>
                <span class="inspector-hint" id="lblLineHeight">${typo.lineHeight || 1.75}</span>
              </div>
              <input type="range" min="1.45" max="1.95" step="0.05" id="fLineHeight" value="${typo.lineHeight || 1.75}" style="accent-color:var(--green)" />
            </div>

            ${
              editable
                ? `<div class="font-import-card">
                    <div class="inspector-label"><span>Importar desde Google Fonts</span></div>
                    <input class="inspector-control" id="googleFontNameInput" placeholder="Nombre (ej. Outfit, Lora, Space Grotesk)…" />
                    <button type="button" class="btn btn--primary btn--sm" id="btnImportGoogleFont">Importar y aplicar</button>
                  </div>`
                : ''
            }
          </div>

          <!-- TAB 3: SEO & VISTA PREVIA EN GOOGLE -->
          <div class="inspector-panel" data-insp-panel="seo" ${state.inspectorTab === 'seo' ? '' : 'hidden'}>
            <div class="inspector-group">
              <div class="inspector-label">
                <span>Meta Título</span>
                <span class="inspector-hint" id="seoTitleCount">${(meta.seo_title || '').length}/60</span>
              </div>
              <input class="inspector-control" id="fSeoTitle" placeholder="Título optimizado para Google…" value="${esc(meta.seo_title || '')}" ${editable ? '' : 'disabled'} />
            </div>

            <div class="inspector-group">
              <div class="inspector-label">
                <span>Meta Descripción</span>
                <span class="inspector-hint" id="seoDescCount">${(meta.seo_desc || '').length}/160</span>
              </div>
              <textarea class="inspector-control" id="fSeoDesc" rows="3" placeholder="Resumen para buscadores y redes…" ${editable ? '' : 'disabled'}>${esc(meta.seo_desc || '')}</textarea>
            </div>

            <div class="seo-card">
              <div class="seo-card-label">Vista previa en Google</div>
              <div class="google-url" id="serpUrl">dev-blog-v1.vercel.app › blog › ${esc(doc.slug)}</div>
              <div class="google-title" id="serpTitle">${esc(meta.seo_title || displayTitle(doc) || 'Título del artículo')}</div>
              <div class="google-desc" id="serpDesc">${esc(meta.seo_desc || hero.lead || 'Descripción del artículo en resultados de búsqueda.')}</div>
            </div>

            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" id="fShowToc" ${meta.show_toc !== false ? 'checked' : ''} ${editable ? '' : 'disabled'} />
              <span>Mostrar Tabla de Contenidos (TOC) en la vista previa</span>
            </label>
          </div>

          <!-- TAB 4: ÍNDICE & MÉTRICAS EN VIVO -->
          <div class="inspector-panel" data-insp-panel="toc" ${state.inspectorTab === 'toc' ? '' : 'hidden'}>
            <div class="metrics-grid-2x2">
              <div class="metric-box"><div class="metric-val" id="mWords">0</div><div class="metric-lbl">Palabras</div></div>
              <div class="metric-box"><div class="metric-val" id="mRead">1 min</div><div class="metric-lbl">Lectura est.</div></div>
              <div class="metric-box"><div class="metric-val" id="mCode">0</div><div class="metric-lbl">Bloques código</div></div>
              <div class="metric-box"><div class="metric-val" id="mBlocks">0</div><div class="metric-lbl">Total bloques</div></div>
            </div>

            <div class="inspector-group">
              <div class="inspector-label"><span>Estructura del artículo</span></div>
              <div class="outline-list" id="outlineList"></div>
            </div>

            ${
              editable
                ? `<div class="inspector-group">
                    <div class="inspector-label"><span>Inserción rápida</span></div>
                    <div class="quick-blocks">
                      <button type="button" class="quick-block-btn" data-add="h2">Sección H2<span>Capítulo</span></button>
                      <button type="button" class="quick-block-btn" data-add="h3">Subtítulo H3<span>Subtema</span></button>
                      <button type="button" class="quick-block-btn" data-add="code">Código IDE<span>Con sintaxis</span></button>
                      <button type="button" class="quick-block-btn" data-add="callout">Callout<span>4 variantes</span></button>
                      <button type="button" class="quick-block-btn" data-add="image">Imagen<span>Con anclaje</span></button>
                      <button type="button" class="quick-block-btn" data-add="quote">Cita<span>Con autor</span></button>
                    </div>
                  </div>`
                : ''
            }
          </div>
        </div>
      </aside>
    </div>
  `;

  mount(html, 'editor');
  paintTagChips(editable);
  refreshLivePreviewAndInspector();
  if (editable) connectLivePreviewWs(doc.document_id);
  else closeLivePreviewWs();

  bindSharedStudioControls(doc, editable);
  if (editable) bindEditor();
  else bindPublishedEditor(doc);
}

function paintTagChips(editable) {
  const mountEl = document.getElementById('tagsChipsMount');
  if (!mountEl) return;
  mountEl.innerHTML = state.tags
    .map(
      (t, i) =>
        `<span class="tag-chip">#${esc(t)}${
          editable ? `<button type="button" data-rm-tag="${i}" aria-label="Quitar">✕</button>` : ''
        }</span>`
    )
    .join('');
  mountEl.querySelectorAll('[data-rm-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tags.splice(Number(btn.dataset.rmTag), 1);
      paintTagChips(true);
      refreshLivePreviewAndInspector();
      scheduleSave();
    });
  });
}

function bindSharedStudioControls(doc, editable) {
  const wsEl = document.getElementById('edWorkspace');
  const vpFrame = document.getElementById('previewViewportFrame');
  const vpPresetSel = document.getElementById('vpPresetSelect');
  const vpW = document.getElementById('vpWidthInput');
  const vpH = document.getElementById('vpHeightInput');

  document.getElementById('btnEdTheme')?.addEventListener('click', toggleTheme);
  document.getElementById('btnExport')?.addEventListener('click', () => openExportModal());

  // Cambio entre modos Edición / Dividida / Vista Previa
  document.querySelectorAll('[data-ed-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.edViewMode = btn.dataset.edView;
      localStorage.setItem('cms.edViewMode', state.edViewMode);
      wsEl.dataset.view = state.edViewMode;
      document.querySelectorAll('[data-ed-view]').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncViewportFrameSize();
    });
  });

  // Cambio de Skin en la Vista Previa (Hoja Editorial vs Dev Blog Óptico)
  document.querySelectorAll('[data-pv-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.previewSkin = btn.dataset.pvSkin;
      localStorage.setItem('cms.previewSkin', state.previewSkin);
      if (vpFrame) vpFrame.dataset.skin = state.previewSkin;
      document.querySelectorAll('[data-pv-skin]').forEach((b) => b.classList.toggle('is-active', b === btn));
      refreshLivePreviewAndInspector();
    });
  });

  function syncViewportFrameSize() {
    if (!vpFrame) return;
    if (state.edViewMode === 'preview') {
      vpFrame.style.width = normalizeCssDim(state.vpWidth, '760px');
      vpFrame.style.height = normalizeCssDim(state.vpHeight, 'auto');
    } else {
      vpFrame.style.width = '';
      vpFrame.style.height = '';
    }
  }

  vpPresetSel?.addEventListener('change', () => {
    const val = vpPresetSel.value;
    state.vpPreset = val;
    if (val !== 'custom') {
      const [w, h] = val.split('x');
      state.vpWidth = /^\d+$/.test(w) ? `${w}px` : w;
      state.vpHeight = /^\d+$/.test(h) ? `${h}px` : h;
      if (vpW) vpW.value = state.vpWidth;
      if (vpH) vpH.value = state.vpHeight;
      syncViewportFrameSize();
    }
  });

  [vpW, vpH].forEach((inp, idx) => {
    inp?.addEventListener('input', () => {
      state.vpPreset = 'custom';
      if (vpPresetSel) vpPresetSel.value = 'custom';
      if (idx === 0) state.vpWidth = inp.value;
      else state.vpHeight = inp.value;
      syncViewportFrameSize();
    });
  });

  document.getElementById('btnVpReset')?.addEventListener('click', () => {
    state.vpPreset = '760xauto';
    state.vpWidth = '760px';
    state.vpHeight = 'auto';
    if (vpPresetSel) vpPresetSel.value = '760xauto';
    if (vpW) vpW.value = '760px';
    if (vpH) vpH.value = 'auto';
    syncViewportFrameSize();
  });

  // Mostrar / Ocultar Inspector Derecho y Pestañas
  const toggleInsp = (force) => {
    state.inspectorCollapsed = typeof force === 'boolean' ? force : !state.inspectorCollapsed;
    wsEl.classList.toggle('inspector-collapsed', state.inspectorCollapsed);
    const btn = document.getElementById('btnToggleInspector');
    if (btn) btn.textContent = state.inspectorCollapsed ? 'Mostrar panel' : 'Ocultar panel';
  };
  document.getElementById('btnToggleInspector')?.addEventListener('click', () => toggleInsp());
  document.getElementById('btnCloseInspector')?.addEventListener('click', () => toggleInsp(true));

  document.querySelectorAll('[data-insp-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      state.inspectorTab = tabBtn.dataset.inspTab;
      document.querySelectorAll('[data-insp-tab]').forEach((b) => b.classList.toggle('is-active', b === tabBtn));
      document.querySelectorAll('[data-insp-panel]').forEach((p) => {
        p.hidden = p.dataset.inspPanel !== state.inspectorTab;
      });
    });
  });

  // Sliders de Tipografía en vivo (funcionan incluso en modo lectura para probar lectura)
  const syncTypoFromControls = () => {
    const t = {
      headingFont: document.getElementById('fHeadingFont')?.value || "'Plus Jakarta Sans', 'Inter', sans-serif",
      bodyFont: document.getElementById('fBodyFont')?.value || "'Inter', sans-serif",
      codeFont: document.getElementById('fCodeFont')?.value || "'JetBrains Mono', monospace",
      fontSize: Number(document.getElementById('fFontSize')?.value) || 16,
      lineHeight: Number(document.getElementById('fLineHeight')?.value) || 1.75,
      customFonts: state.customFonts,
    };
    const fsLbl = document.getElementById('lblFontSize');
    const lhLbl = document.getElementById('lblLineHeight');
    if (fsLbl) fsLbl.textContent = `${t.fontSize}px`;
    if (lhLbl) lhLbl.textContent = String(t.lineHeight);
    applyTypographyVars(t);
    if (editable) scheduleSave();
  };
  ['fHeadingFont', 'fBodyFont', 'fCodeFont', 'fFontSize', 'fLineHeight'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', syncTypoFromControls);
    document.getElementById(id)?.addEventListener('change', syncTypoFromControls);
  });

  // Copiar código dentro de la Vista Previa
  const previewMount = document.getElementById('livePreviewMount');
  previewMount?.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-preview-copy]');
    if (copyBtn) {
      await navigator.clipboard?.writeText(copyBtn.dataset.previewCopy || '').catch(() => {});
      const orig = copyBtn.textContent;
      copyBtn.textContent = '¡Copiado!';
      toast('Código copiado al portapapeles');
      setTimeout(() => (copyBtn.textContent = orig), 1500);
    }
  });
}

function bindEditor() {
  const title = document.getElementById('edTitle');
  const lead = document.getElementById('edLead');
  const body = document.getElementById('edBody');
  const previewMount = document.getElementById('livePreviewMount');
  document.execCommand('defaultParagraphSeparator', false, 'p');

  const refreshEmpty = () => {
    const empty = !body.innerText.trim() && !body.querySelector('[data-kind]');
    body.classList.toggle('is-empty', empty);
    refreshLivePreviewAndInspector();
  };
  refreshEmpty();

  const plainPaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  };

  title.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      lead.focus();
    }
  });
  lead.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      body.focus();
    }
  });
  [title, lead].forEach((el) => {
    el.addEventListener('paste', plainPaste);
    el.addEventListener('input', () => {
      if (!el.innerText.trim()) el.innerHTML = '';
      refreshLivePreviewAndInspector();
      scheduleSave();
    });
  });
  title.addEventListener('input', () => {
    const len = readEditorText('edTitle').length;
    document.getElementById('titleHint').hidden = len === 0 || len >= 5;
  });

  // Controles de Portada
  const coverBox = document.getElementById('coverBox');
  const fCoverUrl = document.getElementById('fCoverUrl');
  const updateCoverPreview = (url) => {
    state.coverImage = url.trim();
    if (fCoverUrl && fCoverUrl.value !== state.coverImage) fCoverUrl.value = state.coverImage;
    coverBox.classList.toggle('has-image', Boolean(state.coverImage));
    let img = document.getElementById('coverPreviewImg');
    if (state.coverImage) {
      if (!img) {
        img = document.createElement('img');
        img.id = 'coverPreviewImg';
        img.className = 'cover-preview-img';
        coverBox.querySelector('.cover-box-body').appendChild(img);
      }
      img.src = fullAssetUrl(state.coverImage);
    } else if (img) {
      img.remove();
    }
    refreshLivePreviewAndInspector();
    scheduleSave();
  };

  document.getElementById('btnToggleCover')?.addEventListener('click', (e) => {
    state.coverEnabled = !state.coverEnabled;
    coverBox.hidden = !state.coverEnabled;
    e.currentTarget.textContent = state.coverEnabled ? 'Ocultar portada' : '+ Añadir portada';
    if (!state.coverEnabled) updateCoverPreview('');
  });
  fCoverUrl?.addEventListener('input', () => updateCoverPreview(fCoverUrl.value));
  document.getElementById('btnClearCover')?.addEventListener('click', () => updateCoverPreview(''));
  document.getElementById('btnPickCoverGallery')?.addEventListener('click', () => {
    openImagePickerModal(null, (chosenUrl) => {
      state.coverEnabled = true;
      coverBox.hidden = false;
      updateCoverPreview(chosenUrl);
    });
  });
  document.getElementById('coverFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadFileToServer(file, (uploadedUrl) => {
      state.coverEnabled = true;
      coverBox.hidden = false;
      updateCoverPreview(uploadedUrl);
    });
    e.target.value = '';
  });

  // Eventos dentro de #edBody (texto y widgets modulares)
  body.addEventListener('paste', (e) => {
    if (e.target.closest('[data-kind]')) return;
    plainPaste(e);
  });

  body.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && e.target.matches?.('[data-kind="code"] textarea')) {
      e.preventDefault();
      const ta = e.target;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = `${ta.value.slice(0, start)}  ${ta.value.slice(end)}`;
      ta.selectionStart = ta.selectionEnd = start + 2;
      refreshLivePreviewAndInspector();
      scheduleSave();
    }
  });

  body.addEventListener('input', (e) => {
    const slotEl = e.target.closest?.('[data-img-slot]');
    if (slotEl) {
      const urlVal = fullAssetUrl(slotEl.querySelector('[data-f="url"]')?.value || '');
      const anchorVal = slotEl.querySelector('[data-f="anchor"]')?.value || 'center';
      const widthInput = slotEl.querySelector('[data-f="width"]');
      const widthVal = anchorVal === 'full' ? 100 : Number(widthInput?.value) || 75;
      const wLabel = slotEl.querySelector('[data-width-val]');
      if (wLabel) wLabel.textContent = `${widthVal}%`;
      let stage = slotEl.querySelector('.image-widget__stage');
      if (urlVal) {
        if (!stage) {
          stage = document.createElement('div');
          stage.className = 'image-widget__stage';
          stage.innerHTML = `<img class="image-widget__preview" />`;
          slotEl.querySelector('.image-widget__body').appendChild(stage);
        }
        const img = stage.querySelector('img');
        img.src = urlVal;
        img.style.width = `${widthVal}%`;
      } else if (stage) {
        stage.remove();
      }
    }
    refreshEmpty();
    scheduleSave();
  });

  body.addEventListener('change', (e) => {
    const toneSel = e.target.closest?.('[data-kind="callout"] [data-f="tone"]');
    if (toneSel) {
      toneSel.closest('[data-kind="callout"]').setAttribute('data-tone', toneSel.value);
    }
    const uploadSlotInput = e.target.closest?.('[data-upload-slot-file]');
    if (uploadSlotInput) {
      const file = uploadSlotInput.files?.[0];
      const slotEl = uploadSlotInput.closest('[data-img-slot]');
      if (file && slotEl) {
        uploadFileToServer(file, (uploadedUrl) => {
          const urlInp = slotEl.querySelector('[data-f="url"]');
          if (urlInp) {
            urlInp.value = uploadedUrl;
            urlInp.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
      }
      uploadSlotInput.value = '';
      return;
    }
    refreshLivePreviewAndInspector();
    scheduleSave();
  });

  body.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove-widget]');
    if (rm) {
      rm.closest('[data-kind]')?.remove();
      refreshEmpty();
      scheduleSave();
      return;
    }
    const moveBtn = e.target.closest('[data-move-widget]');
    if (moveBtn) {
      const widget = moveBtn.closest('[data-kind]');
      const dir = Number(moveBtn.dataset.moveWidget);
      if (widget && dir === -1 && widget.previousElementSibling) {
        body.insertBefore(widget, widget.previousElementSibling);
      } else if (widget && dir === 1 && widget.nextElementSibling) {
        body.insertBefore(widget.nextElementSibling, widget);
      }
      refreshEmpty();
      scheduleSave();
      return;
    }
    const dupBtn = e.target.closest('[data-dup-widget]');
    if (dupBtn) {
      const widget = dupBtn.closest('[data-kind]');
      if (widget) {
        const clone = widget.cloneNode(true);
        clone.removeAttribute('data-bid');
        widget.querySelectorAll('input, textarea, select').forEach((srcEl, i) => {
          const dstEl = clone.querySelectorAll('input, textarea, select')[i];
          if (dstEl) dstEl.value = srcEl.value;
        });
        widget.after(clone);
        refreshEmpty();
        scheduleSave();
      }
      return;
    }
    const addSlotBtn = e.target.closest('[data-add-slot]');
    if (addSlotBtn) {
      const listEl = addSlotBtn.closest('[data-kind="image"]')?.querySelector('[data-slots-list]');
      if (listEl) {
        const idx = listEl.querySelectorAll('[data-img-slot]').length;
        const tpl = document.createElement('template');
        tpl.innerHTML = imageSlotItemHtml({ url: '', alt: '', caption: '', anchor: 'center', width: 75 }, idx, true).trim();
        listEl.appendChild(tpl.content.firstElementChild);
        refreshEmpty();
        scheduleSave();
      }
      return;
    }
    const rmSlotBtn = e.target.closest('[data-remove-slot]');
    if (rmSlotBtn) {
      rmSlotBtn.closest('[data-img-slot]')?.remove();
      refreshEmpty();
      scheduleSave();
      return;
    }
    const pick = e.target.closest('[data-pick-image]');
    if (pick) {
      const slotEl = pick.closest('[data-img-slot]') || pick.closest('[data-kind="image"]');
      openImagePickerModal(slotEl);
    }
  });

  // ==================== EDICIÓN BIDIRECCIONAL EN LA VISTA PREVIA + DRAG RESIZE ====================
  previewMount.addEventListener(
    'blur',
    (e) => {
      const el = e.target;
      if (!el || !el.isContentEditable) return;

      if (el.dataset.syncHeader === 'title') {
        title.textContent = el.innerText.replace(/\n+/g, ' ').trim();
        refreshLivePreviewAndInspector();
        scheduleSave();
        return;
      }
      if (el.dataset.syncHeader === 'lead') {
        lead.textContent = el.innerText.replace(/\n+/g, ' ').trim();
        refreshLivePreviewAndInspector();
        scheduleSave();
        return;
      }

      const domIdx = Number(el.dataset.syncDom);
      const targetNode = body.childNodes[domIdx];
      if (!targetNode || targetNode.nodeType !== Node.ELEMENT_NODE) return;

      const syncKind = el.dataset.syncKind;
      if (syncKind === 'heading' || syncKind === 'paragraph') {
        targetNode.innerText = el.innerText.trim();
      } else if (syncKind === 'list') {
        const items = [...el.querySelectorAll('li')].map((li) => li.innerText.trim()).filter(Boolean);
        targetNode.innerHTML = items.map((t) => `<li>${esc(t)}</li>`).join('');
      } else if (syncKind === 'callout-title') {
        const inp = targetNode.querySelector('[data-f="title"]');
        if (inp) inp.value = el.innerText.trim();
      } else if (syncKind === 'callout-body') {
        const ta = targetNode.querySelector('[data-f="text"]');
        if (ta) ta.value = el.innerText.trim();
      } else if (syncKind === 'quote-text') {
        const ta = targetNode.querySelector('[data-f="text"]');
        if (ta) ta.value = el.innerText.trim();
        else targetNode.innerText = el.innerText.trim();
      } else if (syncKind === 'quote-cite') {
        const inp = targetNode.querySelector('[data-f="cite"]');
        if (inp) inp.value = el.innerText.replace(/^—\s*/, '').trim();
      }
      setTimeout(() => {
        refreshLivePreviewAndInspector();
        scheduleSave();
      }, 20);
    },
    true
  );

  // Drag-to-resize de imágenes directamente desde la esquina en la Vista Previa
  previewMount.addEventListener('mousedown', (e) => {
    const grip = e.target.closest('[data-resize-grip]');
    if (!grip) return;
    e.preventDefault();
    const fig = grip.closest('figure');
    if (!fig) return;
    const domIdx = Number(fig.dataset.syncDom);
    const slotIdx = Number(fig.dataset.slotIdx || 0);
    const parentW = Math.max(fig.parentElement?.clientWidth || 640, 180);
    const startX = e.clientX;
    const startPct = parseFloat(fig.style.width) || 75;
    const startPx = (startPct / 100) * parentW;

    const onMove = (ev) => {
      const nextPct = Math.round(Math.max(20, Math.min(100, ((startPx + (ev.clientX - startX)) / parentW) * 100)));
      fig.style.width = `${nextPct}%`;
      fig.classList.remove('anchor-full');
      const widgetNode = body.childNodes[domIdx];
      const slotEl = widgetNode?.querySelectorAll?.('[data-img-slot]')?.[slotIdx];
      if (slotEl) {
        const range = slotEl.querySelector('[data-f="width"]');
        const wLbl = slotEl.querySelector('[data-width-val]');
        const anchorSel = slotEl.querySelector('[data-f="anchor"]');
        const thumb = slotEl.querySelector('.image-widget__preview');
        if (range) range.value = String(nextPct);
        if (wLbl) wLbl.textContent = `${nextPct}%`;
        if (anchorSel && anchorSel.value === 'full') anchorSel.value = 'center';
        if (thumb) thumb.style.width = `${nextPct}%`;
      }
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      scheduleSave();
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  // Barra de Formato y Bloques
  const fmtBlock = document.getElementById('fmtBlock');
  const keepSelection = (e) => e.preventDefault();
  document.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('mousedown', keepSelection);
    btn.addEventListener('click', () => {
      body.focus();
      const cmd = btn.dataset.cmd;
      if (cmd === 'bold') document.execCommand('bold');
      if (cmd === 'italic') document.execCommand('italic');
      if (cmd === 'ul') document.execCommand('insertUnorderedList');
      if (cmd === 'ol') document.execCommand('insertOrderedList');
      if (cmd === 'codeInline') {
        const selText = window.getSelection()?.toString() || 'codigo';
        document.execCommand('insertHTML', false, `<code>${esc(selText)}</code>`);
      }
      if (cmd === 'link') {
        const url = prompt('Pega el enlace (ej. https://github.com/...)');
        if (url && /^(https?:|mailto:|\/|#)/i.test(url.trim())) document.execCommand('createLink', false, url.trim());
        else if (url) toast('El enlace debe empezar con https:// o /', 'error');
      }
      syncFormatSelect();
      refreshLivePreviewAndInspector();
      scheduleSave();
    });
  });

  fmtBlock.addEventListener('change', () => {
    body.focus();
    document.execCommand('formatBlock', false, `<${fmtBlock.value}>`);
    syncFormatSelect();
    refreshLivePreviewAndInspector();
    scheduleSave();
  });

  document.addEventListener('selectionchange', syncFormatSelect);

  const addMenu = document.getElementById('addMenu');
  document.getElementById('btnAdd')?.addEventListener('click', (e) => {
    e.stopPropagation();
    addMenu.hidden = !addMenu.hidden;
  });
  document.addEventListener('click', closeAddMenu);
  document.querySelectorAll('[data-add]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (addMenu) addMenu.hidden = true;
      insertContent(btn.dataset.add);
    })
  );

  // Controles del Inspector (Publicación, Etiquetas, Google Fonts, SEO)
  ['fCategory', 'fAuthor', 'fRole', 'fRepo', 'fShowToc'].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener('input', () => {
      refreshLivePreviewAndInspector();
      scheduleSave();
    });
    el?.addEventListener('change', () => {
      refreshLivePreviewAndInspector();
      scheduleSave();
    });
  });

  const seoTitleInp = document.getElementById('fSeoTitle');
  const seoDescInp = document.getElementById('fSeoDesc');
  seoTitleInp?.addEventListener('input', () => {
    document.getElementById('seoTitleCount').textContent = `${seoTitleInp.value.length}/60`;
    refreshLivePreviewAndInspector();
    scheduleSave();
  });
  seoDescInp?.addEventListener('input', () => {
    document.getElementById('seoDescCount').textContent = `${seoDescInp.value.length}/160`;
    refreshLivePreviewAndInspector();
    scheduleSave();
  });

  const tagDraft = document.getElementById('tagDraftInput');
  tagDraft?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const raw = tagDraft.value.replace(/,/g, '').trim().toLowerCase();
      if (raw && !state.tags.includes(raw)) {
        state.tags.push(raw);
        paintTagChips(true);
        refreshLivePreviewAndInspector();
        scheduleSave();
      }
      tagDraft.value = '';
    }
  });

  document.getElementById('btnImportGoogleFont')?.addEventListener('click', () => {
    const inp = document.getElementById('googleFontNameInput');
    const raw = (inp?.value || '').trim();
    if (!raw) return;
    const cleanName = raw.replace(/^['"]|['"]$/g, '').trim();
    const url = raw.startsWith('http')
      ? raw
      : `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName).replace(/%20/g, '+')}:wght@400;600;700&display=swap`;
    if (!state.customFonts.some((f) => f.name === cleanName)) {
      state.customFonts.push({ name: cleanName, url });
    }
    const familyVal = `'${cleanName}', sans-serif`;
    ['fHeadingFont', 'fBodyFont'].forEach((selId) => {
      const sel = document.getElementById(selId);
      if (sel && ![...sel.options].some((o) => o.value === familyVal)) {
        const opt = document.createElement('option');
        opt.value = familyVal;
        opt.textContent = `${cleanName} (Importada)`;
        sel.appendChild(opt);
      }
      if (sel && selId === 'fHeadingFont') sel.value = familyVal;
    });
    inp.value = '';
    document.getElementById('fHeadingFont')?.dispatchEvent(new Event('change'));
    toast(`Fuente "${cleanName}" importada y aplicada a los títulos.`);
  });

  const slug = document.getElementById('fSlug');
  slug?.addEventListener('input', () => {
    state.doc.metadata_values = { ...(state.doc.metadata_values || {}), slug_manual: true };
    refreshLivePreviewAndInspector();
    scheduleSave();
  });
  slug?.addEventListener('blur', () => {
    slug.value = slugify(slug.value) || state.doc.slug;
    refreshLivePreviewAndInspector();
  });
  document.getElementById('btnRegenSlug')?.addEventListener('click', () => {
    const next = slugify(readEditorText('edTitle') || state.doc.title);
    if (next && slug) {
      slug.value = next;
      state.doc.metadata_values = { ...(state.doc.metadata_values || {}), slug_manual: true };
      refreshLivePreviewAndInspector();
      scheduleSave();
    }
  });

  document.getElementById('btnReview')?.addEventListener('click', async () => {
    await saveNow();
    location.hash = `#/articulo/${state.doc.document_id}/revisar`;
  });
  document.getElementById('btnDelete')?.addEventListener('click', deleteDraft);

  if (!readEditorText('edTitle')) title.focus();
}

function uploadFileToServer(file, onSuccess) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await api('POST', '/api/v1/uploads', { filename: file.name, data_url: reader.result });
      toast('Imagen subida al CMS correctamente.');
      onSuccess(res.url || `/uploads/${file.name}`);
    } catch (err) {
      toast(friendlyError(err), 'error');
    }
  };
  reader.readAsDataURL(file);
}

function closeAddMenu() {
  const menu = document.getElementById('addMenu');
  if (menu) menu.hidden = true;
}

function syncFormatSelect() {
  const select = document.getElementById('fmtBlock');
  const pill = document.getElementById('cursorBlockPill');
  const body = document.getElementById('edBody');
  if (!select || !body) return;
  const sel = window.getSelection();
  if (!sel || !sel.anchorNode || !body.contains(sel.anchorNode)) return;

  let el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
  let listTag = null;
  while (el && el.parentElement !== body) {
    if (el.tagName === 'UL' || el.tagName === 'OL') listTag = el.tagName;
    el = el.parentElement;
  }
  if (el?.tagName === 'UL' || el?.tagName === 'OL') listTag = el.tagName;

  const tag = el?.tagName?.toLowerCase();
  select.value = tag === 'h2' || tag === 'h3' ? tag : 'p';

  document.querySelector('[data-cmd="bold"]')?.classList.toggle('is-active', document.queryCommandState('bold'));
  document.querySelector('[data-cmd="italic"]')?.classList.toggle('is-active', document.queryCommandState('italic'));
  document.querySelector('[data-cmd="ul"]')?.classList.toggle('is-active', listTag === 'UL');
  document.querySelector('[data-cmd="ol"]')?.classList.toggle('is-active', listTag === 'OL');

  if (pill) {
    if (listTag === 'UL') pill.textContent = 'Lista •';
    else if (listTag === 'OL') pill.textContent = 'Lista 1.';
    else if (tag === 'h2') pill.textContent = 'Sección H2';
    else if (tag === 'h3') pill.textContent = 'Subtítulo H3';
    else pill.textContent = 'Párrafo';
  }
}

function insertContent(kind) {
  const body = document.getElementById('edBody');
  if (!body) return;
  let el;
  const fromHtml = (html) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  };

  if (kind === 'code') el = fromHtml(codeWidgetHtml(null, { language: 'typescript', showLineNumbers: true }));
  else if (kind === 'callout') el = fromHtml(calloutWidgetHtml(null, { tone: 'tip', title: 'Consejo práctico' }));
  else if (kind === 'image') el = fromHtml(imageWidgetHtml(null, {}));
  else if (kind === 'quote') el = fromHtml(quoteWidgetHtml(null, {}));
  else if (kind === 'divider') el = fromHtml(dividerWidgetHtml());
  else if (kind === 'h2') {
    el = document.createElement('h2');
    el.innerHTML = 'Nueva sección';
  } else if (kind === 'h3') {
    el = document.createElement('h3');
    el.innerHTML = 'Nuevo subtítulo';
  } else if (kind === 'ul' || kind === 'list') {
    el = document.createElement('ul');
    el.innerHTML = '<li>Primer punto</li><li>Segundo punto</li>';
  } else if (kind === 'ol') {
    el = document.createElement('ol');
    el.innerHTML = '<li>Primer paso</li><li>Segundo paso</li>';
  }

  if (body.children.length === 1 && !body.innerText.trim() && !body.querySelector('[data-kind]')) {
    body.innerHTML = '';
  }
  body.appendChild(el);
  if (!['code', 'callout', 'image', 'quote', 'divider'].includes(kind)) {
    const after = document.createElement('p');
    after.innerHTML = '<br>';
    body.appendChild(after);
  }
  body.classList.remove('is-empty');

  const focusTarget =
    kind === 'code' || kind === 'callout' || kind === 'quote'
      ? el.querySelector('textarea')
      : kind === 'image'
        ? el.querySelector('[data-f="url"]')
        : kind === 'ul' || kind === 'ol' || kind === 'list'
          ? el.querySelector('li')
          : el;

  if (focusTarget?.focus) focusTarget.focus();
  if (focusTarget && !['code', 'callout', 'image', 'quote', 'divider'].includes(kind)) {
    const range = document.createRange();
    range.selectNodeContents(focusTarget);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  refreshLivePreviewAndInspector();
  syncFormatSelect();
  scheduleSave();
}

// ---------- Guardado Automático en SQLite ----------
function setSaveState(text, isError = false) {
  const el = document.getElementById('saveState');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-error', isError);
}

function scheduleSave() {
  state.dirty = true;
  setSaveState('Guardando…');
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(saveNow, 850);
}

function buildPayloadFromEditor(keepDomIdx = false) {
  const doc = state.doc;
  const typedTitle = readEditorText('edTitle');
  const title = typedTitle.length >= 5 ? typedTitle.slice(0, 200) : doc.title;
  const lead = readEditorText('edLead');
  const category = document.getElementById('fCategory')?.value || doc.metadata_values?.canonical_tag || 'architecture';
  const role = document.getElementById('fRole')?.value.trim() || 'Full-Stack Developer';
  const author = document.getElementById('fAuthor')?.value.trim() || 'Diego Cortés Hernández';
  const repo = document.getElementById('fRepo')?.value.trim() || '';
  const seoTitle = document.getElementById('fSeoTitle')?.value.trim() || '';
  const seoDesc = document.getElementById('fSeoDesc')?.value.trim() || '';
  const showToc = document.getElementById('fShowToc')?.checked !== false;

  const typography = {
    headingFont: document.getElementById('fHeadingFont')?.value || "'Plus Jakarta Sans', 'Inter', sans-serif",
    bodyFont: document.getElementById('fBodyFont')?.value || "'Inter', sans-serif",
    codeFont: document.getElementById('fCodeFont')?.value || "'JetBrains Mono', monospace",
    fontSize: Number(document.getElementById('fFontSize')?.value) || 16,
    lineHeight: Number(document.getElementById('fLineHeight')?.value) || 1.75,
    customFonts: state.customFonts,
  };

  const meta = { ...(doc.metadata_values || {}) };
  const rawBodyBlocks = editorToBlocks();
  const words =
    wordCount(lead) +
    rawBodyBlocks.reduce((sum, b) => {
      const p = b.content_payload || {};
      return sum + wordCount([p.text, p.code, p.heading, ...(Array.isArray(p.list) ? p.list : [])].join(' '));
    }, 0);

  meta.reading_time = Math.max(1, Math.ceil(words / 200));
  meta.canonical_tag = category;
  meta.role_summary = role;
  meta.author = author;
  meta.tags = [...state.tags];
  meta.seo_title = seoTitle;
  meta.seo_desc = seoDesc;
  meta.show_toc = showToc;
  meta.typography = typography;
  if (state.coverImage) meta.cover_image = state.coverImage;
  else delete meta.cover_image;
  if (repo) meta.repo_url = repo;
  else delete meta.repo_url;

  const existingHero = heroOf(doc);
  const heroPayload = { ...(existingHero?.content_payload || { auto_title: true }) };
  heroPayload.lead = lead;
  heroPayload.cover_image = state.coverImage || '';
  if (heroPayload.auto_title) {
    heroPayload.title = title;
    heroPayload.category = CATEGORIES.find((c) => c.value === category)?.hero || '/ full-stack';
  }
  const hero = {
    ...(existingHero ? { block_id: existingHero.block_id } : {}),
    block_type: 'CASE_HERO',
    content_payload: heroPayload,
  };

  const cleanedBody = rawBodyBlocks.map((b) => {
    if (keepDomIdx) return b;
    const { _domIdx, ...rest } = b;
    return rest;
  });

  const blocks = [hero, ...cleanedBody].map((b, i) => ({ ...b, order_index: i + 1 }));

  let slug = doc.slug;
  const slugInput = document.getElementById('fSlug');
  if (meta.slug_manual && slugInput) slug = slugify(slugInput.value) || doc.slug;
  else if (typedTitle.length >= 5) slug = slugify(typedTitle) || doc.slug;

  return { title, slug, metadata_values: meta, canvas_blocks: blocks };
}

async function saveNow() {
  clearTimeout(state.saveTimer);
  if (!state.doc || !isDraft(state.doc) || !document.getElementById('edBody')) return;
  if (!state.dirty) return state.savePromise;
  if (state.saving) {
    state.pendingSave = true;
    return state.savePromise;
  }
  state.savePromise = doSave();
  return state.savePromise;
}

async function doSave() {
  state.saving = true;
  state.dirty = false;
  const payload = buildPayloadFromEditor(false);

  const attempt = async (body) => api('PUT', `/api/v1/documents/${state.doc.document_id}`, body);
  try {
    let result;
    try {
      result = await attempt(payload);
    } catch (err) {
      if (err.status === 409 && String(err.message).includes('slug')) {
        payload.slug = `${payload.slug}-${Math.random().toString(36).slice(2, 6)}`;
        result = await attempt(payload);
      } else throw err;
    }
    const fresh = { ...state.doc, ...payload, status: result.status, updated_at: result.updated_at };
    fresh.canvas_blocks = payload.canvas_blocks;
    state.doc = fresh;
    const slugInput = document.getElementById('fSlug');
    if (slugInput && document.activeElement !== slugInput) slugInput.value = payload.slug;
    setSaveState('Guardado automáticamente');
  } catch (err) {
    state.dirty = true;
    setSaveState('No se pudo guardar', true);
    toast(friendlyError(err), 'error');
  } finally {
    state.saving = false;
    if (state.pendingSave) {
      state.pendingSave = false;
      saveNow();
    }
  }
}

async function deleteDraft() {
  if (!confirm('¿Eliminar este borrador? Esta acción no se puede deshacer.')) return;
  try {
    clearTimeout(state.saveTimer);
    state.dirty = false;
    await api('DELETE', `/api/v1/documents/${state.doc.document_id}`);
    toast('Borrador eliminado.');
    location.hash = '#/articulos';
  } catch (err) {
    toast(friendlyError(err), 'error');
  }
}

function bindPublishedEditor(doc) {
  document.querySelectorAll('#edBody input, #edBody textarea, #edBody select').forEach((el) => el.setAttribute('disabled', ''));
  document
    .querySelectorAll('#edBody [data-remove-widget], #edBody [data-pick-image], #edBody [data-move-widget], #edBody [data-dup-widget], #edBody [data-add-slot], #edBody [data-remove-slot]')
    .forEach((el) => el.remove());

  document.getElementById('btnNewVersion')?.addEventListener('click', () => createNewVersion(doc));
  document.getElementById('btnArchive')?.addEventListener('click', async () => {
    if (!confirm('¿Retirar este artículo de tu blog? Podrás seguir viéndolo aquí como archivado.')) return;
    try {
      await api('POST', `/api/v1/documents/${doc.document_id}/archive`, { reason: 'Retirado desde el CMS' });
      toast('Listo. El artículo fue archivado.');
      showEditor(doc.document_id);
    } catch (err) {
      toast(friendlyError(err), 'error');
    }
  });

  if (doc.status === 'PUBLICADO') {
    api('GET', `/api/v1/documents/${doc.document_id}/metrics`)
      .then((m) => {
        const data = m.metrics || m;
        const box = document.getElementById('publishedMetricsBox');
        if (!box) return;
        box.innerHTML = `
          <div class="metric-box"><div class="metric-val">${data.views_total ?? 0}</div><div class="metric-lbl">Visitas reales</div></div>
          <div class="metric-box"><div class="metric-val">${data.unique_visitors ?? 0}</div><div class="metric-lbl">Visitantes únicos</div></div>`;
      })
      .catch(() => {});
  }
}

async function createNewVersion(doc) {
  const blocks = sortedBlocks(doc).map(({ block_id, ...rest }) => structuredClone(rest));
  const base = doc.slug.replace(/-v\d+$/, '');
  for (let n = 2; n < 12; n++) {
    try {
      const created = await api('POST', '/api/v1/documents', {
        title: doc.title,
        slug: `${base}-v${n}`,
        content_type: 'DEV_BLOG',
        template_id: doc.template_id,
        metadata_values: { ...(doc.metadata_values || {}), replaces_document_id: doc.document_id, slug_manual: true },
        canvas_blocks: blocks,
      });
      toast('Creamos una copia editable. Al publicarla reemplazará a la versión actual.');
      location.hash = `#/articulo/${created.document_id}`;
      return;
    } catch (err) {
      if (err.status !== 409) {
        toast(friendlyError(err), 'error');
        return;
      }
    }
  }
  toast('No pudimos crear la copia. Intenta de nuevo.', 'error');
}

// ---------- Exportador Markdown / JSON (Adaptado de ExportModal.tsx de InkStack) ----------
function docToMarkdown(snap) {
  const meta = snap.metadata_values || {};
  const hero = (snap.canvas_blocks || []).find((b) => b.block_type === 'CASE_HERO')?.content_payload || {};
  const fm = [
    '---',
    `title: "${String(snap.title || '').replace(/"/g, '\\"')}"`,
    `slug: "${snap.slug}"`,
    `status: "${snap.status}"`,
    `category: "${meta.canonical_tag || 'architecture'}"`,
    `tags: [${(meta.tags || []).map((t) => `"${t}"`).join(', ')}]`,
    `author: "${meta.author || 'Diego Cortés Hernández'}"`,
    '---',
    '',
  ].join('\n');

  const body = (snap.canvas_blocks || [])
    .filter((b) => b.block_type !== 'CASE_HERO')
    .map((b) => {
      const p = b.content_payload || {};
      if (b.block_type === 'HEADING') return `${Number(p.level) === 3 ? '###' : '##'} ${p.text || ''}`;
      if (b.block_type === 'PARAGRAPH') {
        if (p.divider) return '---';
        if (Array.isArray(p.list) && p.list.length) {
          return p.list.map((li, i) => `${p.ordered ? `${i + 1}.` : '-'} ${li}`).join('\n');
        }
        return p.text || '';
      }
      if (b.block_type === 'QUOTE') return `> ${p.text || p.quote || ''}${p.cite ? `\n> — ${p.cite}` : ''}`;
      if (b.block_type === 'CALLOUT') return `> **[${String(p.tone || 'tip').toUpperCase()}] ${p.title || ''}**\n> ${p.text || ''}`;
      if (b.block_type === 'CODE') return `\`\`\`${p.language || ''}${p.filename ? ` title="${p.filename}"` : ''}\n${p.code || ''}\n\`\`\``;
      if (b.block_type === 'IMAGE_GALLERY') {
        return (p.images || []).filter((i) => i.url).map((i) => `![${i.alt || ''}](${i.url})`).join('\n');
      }
      return '';
    })
    .filter(Boolean)
    .join('\n\n');

  return fm + (hero.lead ? `${hero.lead}\n\n` : '') + body;
}

function openExportModal() {
  const snap = isDraft(state.doc) && document.getElementById('edBody') ? buildLiveSnapshotFromDom() : state.doc;
  let mode = 'markdown';
  const root = document.getElementById('modalRoot');

  const getContent = () =>
    mode === 'markdown'
      ? docToMarkdown(snap)
      : JSON.stringify(
          {
            ...snap,
            canvas_blocks: (snap.canvas_blocks || []).map(({ _domIdx, ...r }) => r),
          },
          null,
          2
        );

  const paint = () => {
    root.innerHTML = `
      <div class="modal" id="modal">
        <div class="modal__box modal__box--wide">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px">
            <h2 style="margin:0">Exportar artículo</h2>
            <div class="segmented segmented--sm">
              <button type="button" class="${mode === 'markdown' ? 'is-active' : ''}" data-exp-mode="markdown">Markdown (.md)</button>
              <button type="button" class="${mode === 'json' ? 'is-active' : ''}" data-exp-mode="json">JSON (.json)</button>
            </div>
          </div>
          <p style="margin-bottom:8px">Copia o descarga la representación estructurada de tu artículo.</p>
          <pre class="modal-pre" id="exportPre">${esc(getContent())}</pre>
          <div class="modal__actions">
            <button type="button" class="btn" id="btnCloseExp">Cerrar</button>
            <button type="button" class="btn" id="btnCopyExp">Copiar al portapapeles</button>
            <button type="button" class="btn btn--primary" id="btnDownloadExp">Descargar archivo</button>
          </div>
        </div>
      </div>`;

    const close = () => (root.innerHTML = '');
    document.getElementById('btnCloseExp').addEventListener('click', close);
    document.getElementById('modal').addEventListener('click', (e) => e.target.id === 'modal' && close());
    root.querySelectorAll('[data-exp-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        mode = b.dataset.expMode;
        paint();
      })
    );
    document.getElementById('btnCopyExp').addEventListener('click', async () => {
      await navigator.clipboard?.writeText(getContent()).catch(() => {});
      toast('Contenido exportado copiado al portapapeles.');
    });
    document.getElementById('btnDownloadExp').addEventListener('click', () => {
      const ext = mode === 'markdown' ? 'md' : 'json';
      const blob = new Blob([getContent()], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${snap.slug || 'articulo'}.${ext}`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  };
  paint();
}

// =====================================================================
// 5. REVISAR Y PUBLICAR (Usa el nuevo renderLivePreviewArticleHtml enriquecido)
// =====================================================================
function checkReadiness(doc) {
  const issues = [];
  if (!displayTitle(doc) || doc.title.length < 5) issues.push('Ponle un título de al menos 5 letras.');
  const hasText = sortedBlocks(doc).some((b) => {
    if (b.block_type === 'CASE_HERO') return false;
    const p = b.content_payload || {};
    return Boolean(
      String(p.text || p.code || p.heading || '').trim() ||
        (Array.isArray(p.list) && p.list.length) ||
        (Array.isArray(p.images) && p.images.some((i) => i.url))
    );
  });
  if (!hasText) issues.push('Escribe al menos un párrafo, lista o bloque de código.');
  return issues;
}

async function showReview(id) {
  let doc;
  try {
    doc = await api('GET', `/api/v1/documents/${id}`);
  } catch (err) {
    toast(friendlyError(err), 'error');
    location.hash = '#/articulos';
    return;
  }
  if (!isDraft(doc)) {
    location.hash = `#/articulo/${id}`;
    return;
  }
  state.doc = doc;
  applyTypographyVars(doc.metadata_values?.typography || {});
  const issues = checkReadiness(doc);
  const replaces = doc.metadata_values?.replaces_document_id;
  const cat = CATEGORIES.find((c) => c.value === doc.metadata_values?.canonical_tag) || CATEGORIES[0];
  const sectionsCount = sortedBlocks(doc).filter((b) => b.block_type === 'HEADING' && Number(b.content_payload?.level) !== 3).length;

  const html = `
    <header class="ed-top">
      <div class="ed-top__left">
        <a class="ed-top__back" href="#/articulo/${doc.document_id}">← Volver al estudio</a>
        <span style="font-weight:700">Revisar y publicar</span>
      </div>
      <div class="ed-top__right">
        <span class="save-state">Borrador listo para revisión</span>
      </div>
    </header>
    <div class="review view-enter">
      <div class="review__label">Vista final de lectura antes de publicar en tu Dev Blog</div>
      <div class="review__grid">
        <div class="reader">${renderLivePreviewArticleHtml(doc, false)}</div>
        <div>
          <div class="publish-card">
            <h2>¿Listo para publicarlo?</h2>
            <p>Al confirmar se congelará el contrato de plantilla y se compilará el snapshot estático con firma SHA-256.</p>
            <dl class="publish-facts">
              <div><dt>Categoría</dt><dd>${esc(cat.label)}</dd></div>
              <div><dt>Enlace público</dt><dd style="font-family:var(--mono);font-size:12px">/blog/${esc(doc.slug)}</dd></div>
              <div><dt>Estructura</dt><dd>${sectionsCount} secciones · ${doc.metadata_values?.reading_time || 1} min lectura</dd></div>
            </dl>
            ${
              issues.length
                ? `<div class="note note--amber"><strong>Falta completar:</strong><ul>${issues.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`
                : `<div class="note note--green"><strong>Todo listo.</strong> Cumple todas las invariantes del dominio para salir en vivo.</div>`
            }
            ${replaces ? `<p style="font-size:11.5px;color:var(--muted);margin-top:10px;border:none;padding:0">Esta versión reemplazará a la publicación anterior.</p>` : ''}
            <div class="publish-actions">
              <button class="btn btn--primary btn--block" type="button" id="btnPublish" ${issues.length ? 'disabled' : ''}>Publicar artículo ahora</button>
              <a class="btn btn--block" href="#/articulo/${doc.document_id}">Seguir editando</a>
            </div>
            <div class="second-opinion" id="secondOpinion">
              ¿Quieres validación editorial? <button class="link-btn" type="button" id="btnAskAi">Ejecutar agente revisor</button>
            </div>
          </div>
          <p class="review__foot">La publicación solo ocurre al pulsar «Publicar artículo ahora».</p>
        </div>
      </div>
    </div>`;
  mount(html, 'review');

  if (doc.latest_review) paintSuggestions(doc.latest_review);

  document.getElementById('btnPublish').addEventListener('click', () => publishDoc(doc));
  document.getElementById('btnAskAi').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Analizando bloques…';
    try {
      if (state.doc.status !== 'BORRADOR') {
        paintSuggestions(state.doc.latest_review || { findings: [] });
        return;
      }
      const res = await api('POST', `/api/v1/documents/${doc.document_id}/submit-review`, {});
      state.doc.status = res.status;
      paintSuggestions(res.latest_review || { findings: [] });
    } catch (err) {
      toast(friendlyError(err), 'error');
      btn.disabled = false;
      btn.textContent = 'Ejecutar agente revisor';
    }
  });
}

function paintSuggestions(review) {
  const box = document.getElementById('secondOpinion');
  if (!box) return;
  const findings = review?.findings || [];
  box.innerHTML = findings.length
    ? `<strong style="color:var(--text);font-weight:600">Dictamen del revisor</strong> (puedes publicar igual)
       <ul>${findings.map((f) => `<li>${esc(f.issue)}${f.suggestion ? `<small>${esc(f.suggestion)}</small>` : ''}</li>`).join('')}</ul>`
    : 'El agente revisor aprobó la estructura sin observaciones. ✓';
}

async function publishDoc(doc) {
  const btn = document.getElementById('btnPublish');
  btn.disabled = true;
  btn.textContent = 'Publicando…';
  try {
    await api('POST', `/api/v1/documents/${doc.document_id}/publish`, { override_review_warnings: true });
    const replaces = doc.metadata_values?.replaces_document_id;
    if (replaces) {
      await api('POST', `/api/v1/documents/${replaces}/archive`, { reason: 'Reemplazado por una nueva versión' }).catch(() => {});
    }
    location.hash = `#/articulo/${doc.document_id}/listo`;
  } catch (err) {
    toast(friendlyError(err), 'error');
    btn.disabled = false;
    btn.textContent = 'Publicar artículo ahora';
  }
}

async function showPublished(id) {
  let doc;
  try {
    doc = await api('GET', `/api/v1/documents/${id}`);
  } catch {
    location.hash = '#/articulos';
    return;
  }
  mount(
    `<div class="done view-enter">
      <div class="done__check">✓</div>
      <h1>¡Artículo publicado en vivo!</h1>
      <p>«${esc(doc.title)}» ya está disponible en tu Dev Blog y su snapshot estático quedó firmado con SHA-256.</p>
      <div class="done__actions">
        <a class="btn btn--primary" href="${BLOG_URL}/blog/live?slug=${encodeURIComponent(doc.slug)}&cms=${encodeURIComponent(SELF_CMS_URL)}" target="_blank" rel="noopener">Abrir en Dev Blog Vercel ↗</a>
        <a class="btn" href="#/articulos">Volver a tus artículos</a>
      </div>
    </div>`,
    'done'
  );
}

// =====================================================================
// 6. MI PÁGINA PERSONAL (Landing CV)
// =====================================================================
const SECTION_INFO = {
  HERO_SECTION: ['Portada', 'Lo primero que ve quien entra a tu página principal.'],
  ABOUT_SECTION: ['Sobre mí', 'Quién eres, tus herramientas y en qué te enfocas.'],
  PROJECTS_SHOWCASE: ['Proyectos', 'Los trabajos destacados que muestras en tu Landing Page.'],
  CREDENTIALS_SECTION: ['Certificados y experiencia', 'Cursos, certificaciones y logros verificables.'],
  CONTACT_SECTION: ['Contacto', 'Cómo pueden escribirte y tus intereses.'],
  TOOLS_MARQUEE: ['Herramientas', 'Tecnologías que usas.'],
  VISUAL_SECTION: ['Sección visual', 'Elementos decorativos de tu página.'],
};

const FIELD_LABELS = {
  tagline_top: 'Frase pequeña superior',
  name: 'Tu nombre',
  role: 'Tu rol',
  tagline: 'Frase principal',
  primary_cta: 'Texto del botón principal',
  secondary_cta: 'Texto del botón secundario',
  eyebrow: 'Etiqueta pequeña',
  heading: 'Título de la sección',
  bio: 'Sobre ti',
  tools: 'Herramientas (una por línea)',
  focus: 'Datos rápidos',
  key: 'Dato',
  val: 'Valor',
  projects: 'Proyectos',
  title: 'Título',
  subtitle: 'Subtítulo',
  category: 'Categoría',
  description: 'Descripción',
  date: 'Fecha',
  certificates: 'Certificados',
  issuer: 'Emitido por',
  issued: 'Fecha',
  lead: 'Texto de introducción',
  email: 'Correo electrónico',
  interests: 'Intereses (uno por línea)',
  seo_title: 'Título en Google (SEO)',
  availability_status: 'Tu disponibilidad',
  primary_email: 'Correo principal',
  github_url: 'Enlace a tu GitHub',
};

const ITEM_NAMES = { projects: 'Proyecto', certificates: 'Certificado', focus: 'Dato' };

function labelFor(key) {
  return FIELD_LABELS[key] || key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function getPath(obj, path) {
  return path.reduce((o, k) => (o == null ? o : o[k]), obj);
}

function setPath(obj, path, value) {
  const last = path[path.length - 1];
  const parent = getPath(obj, path.slice(0, -1));
  if (parent) parent[last] = value;
}

function renderLandingFields(obj, basePath) {
  const simple = [];
  const complex = [];
  for (const [key, val] of Object.entries(obj)) {
    if (key === 'id' || key === 'auto_title') continue;
    const path = JSON.stringify([...basePath, key]);
    if (typeof val === 'string') {
      const long = val.length > 70 || key === 'bio' || key === 'lead' || key === 'description';
      simple.push(
        `<label class="field ${long ? 'field--wide' : ''}"><span>${esc(labelFor(key))}</span>${
          long
            ? `<textarea rows="3" data-path='${esc(path)}'>${esc(val)}</textarea>`
            : `<input data-path='${esc(path)}' value="${esc(val)}" />`
        }</label>`
      );
    } else if (typeof val === 'number') {
      simple.push(`<label class="field"><span>${esc(labelFor(key))}</span><input type="number" data-num data-path='${esc(path)}' value="${val}" /></label>`);
    } else if (Array.isArray(val) && val.every((v) => typeof v === 'string')) {
      complex.push(
        `<label class="field field--wide"><span>${esc(labelFor(key))}</span><textarea rows="${Math.min(8, Math.max(3, val.length))}" data-lines data-path='${esc(path)}'>${esc(val.join('\n'))}</textarea></label>`
      );
    } else if (Array.isArray(val) && val.every((v) => v && typeof v === 'object')) {
      const itemName = ITEM_NAMES[key] || 'Elemento';
      complex.push(`
        <div class="item-list field--wide">
          <span class="item-list__label">${esc(labelFor(key))}</span>
          ${val
            .map(
              (item, i) => `
            <div class="item-card">
              <div class="item-card__head"><span>${itemName} ${i + 1}</span><button class="link-btn link-btn--danger" type="button" data-remove-item='${esc(JSON.stringify([...basePath, key, i]))}'>Quitar</button></div>
              <div class="field-grid">${renderLandingFields(item, [...basePath, key, i])}</div>
            </div>`
            )
            .join('')}
          <div><button class="btn btn--sm" type="button" data-add-item='${esc(JSON.stringify([...basePath, key]))}'>+ Añadir ${itemName.toLowerCase()}</button></div>
        </div>`);
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      complex.push(`<div class="field--wide field-grid">${renderLandingFields(val, [...basePath, key])}</div>`);
    }
  }
  return simple.join('') + complex.join('');
}

async function showLanding() {
  try {
    if (!state.templates.length) state.templates = (await api('GET', '/api/v1/templates?limit=100')).items || [];
    const list = await api('GET', '/api/v1/documents?content_type=LANDING_CV&limit=20');
    const items = list.items || [];
    const pick = items.find((d) => d.status === 'PUBLICADO') || items.find(isDraft);
    state.landing = pick ? structuredClone(pick) : null;
  } catch (err) {
    mount(renderShell('landing', `<div class="empty-state"><strong>No pudimos cargar tu página</strong>${esc(friendlyError(err))}</div>`), 'landing');
    return;
  }
  state.landingDirty = false;
  paintLanding();
}

function paintLanding() {
  const doc = state.landing;
  if (!doc) {
    mount(renderShell('landing', `<div class="empty-state"><strong>Aún no tienes una página personal</strong>Ejecuta <code>npm run cms:seed</code> para crear la tuya.</div>`), 'landing');
    return;
  }
  const published = doc.status === 'PUBLICADO';
  const blocks = sortedBlocks(doc);
  const meta = doc.metadata_values || {};

  const sections = blocks
    .map((b, idx) => {
      const realIndex = doc.canvas_blocks.indexOf(b);
      const [name, desc] = SECTION_INFO[b.block_type] || ['Sección', 'Contenido de tu página.'];
      return `
        <details class="section-card" ${idx < 2 ? 'open' : ''}>
          <summary><span><strong>${esc(name)}</strong><small>${esc(desc)}</small></span></summary>
          <div class="section-card__body"><div class="field-grid">${renderLandingFields(b.content_payload || {}, ['canvas_blocks', realIndex, 'content_payload'])}</div></div>
        </details>`;
    })
    .join('');

  const metaFields = Object.keys(meta)
    .filter((k) => typeof meta[k] === 'string')
    .map(
      (k) =>
        `<label class="field ${k === 'seo_title' ? 'field--wide' : ''}"><span>${esc(labelFor(k))}</span><input data-path='${esc(JSON.stringify(['metadata_values', k]))}' value="${esc(meta[k])}" /></label>`
    )
    .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1>Mi página personal (Landing CV)</h1>
        <p>Edita los textos de tu portada, bio, proyectos, certificados y contacto.</p>
      </div>
      <div class="page-head__actions">
        <span class="unsaved" id="unsaved" ${state.landingDirty ? '' : 'hidden'}>Cambios sin guardar</span>
        <a class="btn" href="${LANDING_LOCAL_URL}" target="_blank" rel="noopener">Abrir local (:4321)</a>
        <button class="btn btn--primary btn--lg" type="button" id="btnSaveLanding">${published ? 'Guardar cambios' : 'Guardar y publicar'}</button>
      </div>
    </div>
    <div class="tip">
      <div>
        <strong>${published ? 'Sincronizado con devblog33.vercel.app y tu snapshot estático.' : 'Tu página aún no está publicada.'}</strong>
        <p>${
          published
            ? 'Al guardar, el CMS actualiza el snapshot estático para Vercel y sirve los datos en vivo para https://devblog33.vercel.app/.'
            : 'Revisa los textos y pulsa «Guardar y publicar» para activarla.'
        }</p>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <a class="link-btn" href="${LANDING_CONNECTED_URL}" target="_blank" rel="noopener">Probar en Vercel en vivo ↗</a>
        <a class="link-btn" href="${LANDING_DEPLOYED_URL}" target="_blank" rel="noopener">Abrir devblog33.vercel.app ↗</a>
      </div>
    </div>
    ${sections}
    <details class="section-card">
      <summary><span><strong>Buscadores y datos globales</strong><small>Cómo aparece tu página en Google, correo principal y disponibilidad.</small></span></summary>
      <div class="section-card__body"><div class="field-grid">${metaFields}</div></div>
    </details>
    <p class="footnote">Nada cambia en tu página hasta que pulses «${published ? 'Guardar cambios' : 'Guardar y publicar'}».</p>
  `;

  mount(renderShell('landing', content), 'landing');

  const markDirty = () => {
    state.landingDirty = true;
    document.getElementById('unsaved').hidden = false;
  };

  document.querySelectorAll('[data-path]').forEach((el) => {
    el.addEventListener('input', () => {
      const path = JSON.parse(el.dataset.path);
      let value = el.value;
      if (el.hasAttribute('data-lines')) value = value.split('\n').map((s) => s.trim()).filter(Boolean);
      if (el.hasAttribute('data-num')) value = Number(value);
      setPath(state.landing, path, value);
      markDirty();
    });
  });

  document.querySelectorAll('[data-remove-item]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const path = JSON.parse(btn.dataset.removeItem);
      const arr = getPath(state.landing, path.slice(0, -1));
      arr.splice(path[path.length - 1], 1);
      state.landingDirty = true;
      repaintLandingKeepingOpen();
    })
  );

  document.querySelectorAll('[data-add-item]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const path = JSON.parse(btn.dataset.addItem);
      const arr = getPath(state.landing, path);
      const template = arr[0] ? structuredClone(arr[0]) : { title: '' };
      for (const k of Object.keys(template)) {
        if (typeof template[k] === 'string') template[k] = '';
        else if (typeof template[k] === 'number') template[k] = 0;
        else if (Array.isArray(template[k])) template[k] = [];
      }
      if ('id' in template) template.id = `item-${Date.now().toString(36)}`;
      arr.push(template);
      state.landingDirty = true;
      repaintLandingKeepingOpen();
    })
  );

  document.getElementById('btnSaveLanding').addEventListener('click', saveLanding);
}

function repaintLandingKeepingOpen() {
  const open = [...document.querySelectorAll('.section-card')].map((d) => d.open);
  const y = window.scrollY;
  paintLanding();
  document.querySelectorAll('.section-card').forEach((d, i) => (d.open = Boolean(open[i])));
  window.scrollTo({ top: y });
}

async function saveLanding() {
  const doc = state.landing;
  const btn = document.getElementById('btnSaveLanding');
  btn.disabled = true;
  btn.textContent = 'Guardando…';
  try {
    await api('PUT', `/api/v1/documents/${doc.document_id}`, {
      title: doc.title,
      metadata_values: doc.metadata_values,
      canvas_blocks: sortedBlocks(doc).map((b, i) => ({ ...b, order_index: i + 1 })),
    });
    if (doc.status !== 'PUBLICADO') {
      await api('POST', `/api/v1/documents/${doc.document_id}/publish`, { override_review_warnings: true });
    }
    toast('Listo. Tu página personal y su snapshot se actualizaron correctamente.');
    await showLanding();
  } catch (err) {
    toast(friendlyError(err), 'error');
    btn.disabled = false;
    btn.textContent = doc.status === 'PUBLICADO' ? 'Guardar cambios' : 'Guardar y publicar';
  }
}

// =====================================================================
// 7. GALERÍA DE IMÁGENES
// =====================================================================
async function showImages() {
  let items = [];
  try {
    const res = await api('GET', '/api/v1/uploads');
    items = res.items || [];
    state.uploads = items;
  } catch {
    items = [];
  }

  const content = `
    <div class="page-head">
      <div>
        <h1>Galería de imágenes</h1>
        <p>Sube imágenes desde tu computadora para insertarlas con anclaje y redimensionado en cualquier artículo.</p>
      </div>
    </div>

    <div class="upload-box">
      <h3>Subir una nueva imagen</h3>
      <p>Formatos permitidos: PNG, JPG, WEBP, GIF o SVG (máximo 5 MB).</p>
      <input type="file" id="fileUploadInput" accept="image/*" hidden />
      <button type="button" class="btn btn--primary" id="btnPickUpload">Elegir archivo de mi equipo</button>
    </div>

    ${
      items.length === 0
        ? `<div class="empty-state"><strong>Aún no has subido imágenes</strong>Sube tu primera imagen arriba para tenerla disponible en el estudio.</div>`
        : `<div class="gallery-grid">
            ${items
              .map(
                (img) => `
              <div class="gallery-card">
                <div class="gallery-card__thumb"><img src="${esc(fullAssetUrl(img.url))}" alt="${esc(img.name)}" loading="lazy" /></div>
                <div class="gallery-card__meta">
                  <div class="gallery-card__name" title="${esc(img.name)}">${esc(img.name)}</div>
                  <div class="gallery-card__actions">
                    <button type="button" class="link-btn" data-copy-url="${esc(img.url)}">Copiar enlace</button>
                    <button type="button" class="link-btn link-btn--danger" data-del-img="${esc(img.name)}">Eliminar</button>
                  </div>
                </div>
              </div>`
              )
              .join('')}
          </div>`
    }
  `;

  mount(renderShell('images', content), 'images');

  const fileInput = document.getElementById('fileUploadInput');
  document.getElementById('btnPickUpload').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    uploadFileToServer(file, () => showImages());
  });

  document.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(btn.dataset.copyUrl).catch(() => {});
      toast(`Enlace copiado: ${btn.dataset.copyUrl}`);
    });
  });

  document.querySelectorAll('[data-del-img]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`¿Eliminar "${btn.dataset.delImg}"?`)) return;
      try {
        await api('DELETE', `/api/v1/uploads/${encodeURIComponent(btn.dataset.delImg)}`);
        toast('Imagen eliminada.');
        showImages();
      } catch (err) {
        toast(friendlyError(err), 'error');
      }
    });
  });
}

async function openImagePickerModal(targetContainer, customCallback = null) {
  let items = [];
  try {
    items = (await api('GET', '/api/v1/uploads')).items || [];
  } catch {
    items = [];
  }
  const root = document.getElementById('modalRoot');
  root.innerHTML = `
    <div class="modal" id="modal">
      <div class="modal__box">
        <h2>Elegir imagen de mi galería</h2>
        <p>Haz clic sobre una imagen para insertarla.</p>
        ${
          items.length === 0
            ? `<div class="note note--amber" style="margin-bottom:16px">Todavía no hay imágenes en la galería. Usa «Subir archivo» directamente en el bloque o súbelas en «Galería de imágenes».</div>`
            : `<div class="gallery-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:16px">
                ${items
                  .map(
                    (img) => `
                  <button type="button" class="gallery-card" data-choose-img="${esc(img.url)}" style="text-align:left;cursor:pointer">
                    <div class="gallery-card__thumb" style="height:105px"><img src="${esc(fullAssetUrl(img.url))}" alt="" /></div>
                    <div class="gallery-card__meta"><div class="gallery-card__name">${esc(img.name)}</div></div>
                  </button>`
                  )
                  .join('')}
              </div>`
        }
        <div class="modal__actions">
          <button type="button" class="btn" id="btnClosePicker">Cerrar</button>
        </div>
      </div>
    </div>`;
  const close = () => (root.innerHTML = '');
  document.getElementById('btnClosePicker').addEventListener('click', close);
  document.getElementById('modal').addEventListener('click', (e) => e.target.id === 'modal' && close());
  root.querySelectorAll('[data-choose-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typeof customCallback === 'function') {
        customCallback(btn.dataset.chooseImg);
      } else if (targetContainer) {
        const urlInput = targetContainer.querySelector('[data-f="url"]');
        if (urlInput) {
          urlInput.value = btn.dataset.chooseImg;
          urlInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      close();
    });
  });
}

// =====================================================================
// 8. VISITAS REALES EN TIEMPO REAL Y PÁGINAS COMPILADAS SHA-256
// =====================================================================
async function showVisitsAndPages(isSilentRefresh = false) {
  clearInterval(state.visitsPollTimer);
  await loadDocs().catch(() => {});
  const publishedDocs = state.docs.filter((d) => d.status === 'PUBLICADO');

  const [realtime, neighbors, jobsRes, metricsRows] = await Promise.all([
    api('GET', '/api/v1/telemetry/realtime').catch(() => ({
      total_views: 0,
      unique_visitors: 0,
      active_visitors_5m: 0,
      avg_dwell_time_sec: 0,
      bots_detected: 0,
      by_site: { landing: { views: 0, unique_visitors: 0 }, blog: { views: 0, unique_visitors: 0 } },
      top_pages: [],
      recent_events: [],
      updated_at: new Date().toISOString(),
    })),
    api('GET', '/api/v1/neighbors/status').catch(() => null),
    api('GET', '/api/v1/pipeline-jobs').catch(() => ({ items: [] })),
    Promise.all(
      publishedDocs.map(async (d) => {
        const m = await api('GET', `/api/v1/documents/${d.document_id}/metrics`).catch(() => null);
        return { doc: d, m: m?.metrics || m || {} };
      })
    ),
  ]);

  const jobs = jobsRes?.items || [];
  const on = (x) => Boolean(x && (x.reachable || x.remote_reachable || x.ok || x.status === 'UP'));
  const fmtDwell = (sec) => {
    const s = Number(sec || 0);
    if (s <= 0) return '—';
    return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
  };
  const updatedTime = new Date(realtime.updated_at || Date.now()).toLocaleTimeString('es-MX');

  const content = `
    <div class="page-head">
      <div>
        <h1>Visitas y páginas en tiempo real</h1>
        <p>Visitas 100% reales registradas desde tu Landing Page y tu Dev Blog (actualiza cada 5s · última: ${esc(updatedTime)}).</p>
      </div>
      <div class="page-head__actions">
        <span class="badge badge--published">● En vivo</span>
        <button type="button" class="btn" id="btnRefreshVisits">Actualizar ahora</button>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <div class="kpi-card__label">Visitas reales totales</div>
        <div class="kpi-card__value">${Number(realtime.total_views || 0).toLocaleString('es-MX')}</div>
        <div class="kpi-card__sub">Landing: ${realtime.by_site?.landing?.views || 0} · Blog: ${realtime.by_site?.blog?.views || 0}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Visitantes únicos</div>
        <div class="kpi-card__value">${Number(realtime.unique_visitors || 0).toLocaleString('es-MX')}</div>
        <div class="kpi-card__sub">Sin cookies · lectura prom. ${fmtDwell(realtime.avg_dwell_time_sec)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Activos ahora (5 min)</div>
        <div class="kpi-card__value">${Number(realtime.active_visitors_5m || 0).toLocaleString('es-MX')}</div>
        <div class="kpi-card__sub">Bots / IA detectados: ${realtime.bots_detected || 0}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-card__label">Páginas compiladas</div>
        <div class="kpi-card__value">${publishedDocs.length}</div>
        <div class="kpi-card__sub">${on(neighbors?.static_pages_generator) ? 'Worker :8001 en línea' : `${jobs.length} compilaciones SHA-256`}</div>
      </div>
    </div>

    <div class="metrics-panel">
      <div class="metrics-panel__head">
        <div>
          <h3 style="font-size:15px;font-weight:600">Páginas más visitadas (reales)</h3>
          <p style="font-size:12.5px;color:var(--muted)">Cada vez que alguien abre tu Landing o cualquier ruta de tu Dev Blog aparece aquí al instante.</p>
        </div>
      </div>
      <div class="table">
        <div class="table__head">
          <span>Ruta visitada</span>
          <span>Sitio</span>
          <span>Visitas</span>
          <span>Únicos</span>
          <span style="text-align:right">Última visita</span>
        </div>
        ${
          !realtime.top_pages || realtime.top_pages.length === 0
            ? '<div class="table__empty">Aún no hay visitas registradas. Abre tu Landing Page o Dev Blog y verás el contador subir en vivo aquí.</div>'
            : realtime.top_pages
                .map((p) => {
                  const isLanding = p.site_slug === 'diego-landing-cv';
                  return `
                    <div class="table__row" style="cursor:default">
                      <div>
                        <div class="table__title">${esc(p.page_path)}</div>
                        <div class="table__sub">${p.doc_slug ? `slug: ${esc(p.doc_slug)} · lectura prom. ${fmtDwell(p.avg_dwell_sec)}` : `lectura prom. ${fmtDwell(p.avg_dwell_sec)}`}</div>
                      </div>
                      <div><span class="badge badge--cat">${isLanding ? 'Landing Page' : 'Dev Blog'}</span></div>
                      <div class="table__meta-cell"><strong>${p.views}</strong></div>
                      <div class="table__meta-cell">${p.unique_visitors}</div>
                      <div class="table__actions-cell"><span class="table__sub">${esc(timeAgo(p.last_visit))}</span></div>
                    </div>`;
                })
                .join('')
        }
      </div>
    </div>

    <div class="metrics-panel">
      <div class="metrics-panel__head">
        <div>
          <h3 style="font-size:15px;font-weight:600">Actividad reciente en vivo</h3>
          <p style="font-size:12.5px;color:var(--muted)">Últimas visitas reales recibidas por el CMS.</p>
        </div>
      </div>
      <div class="table">
        <div class="table__head">
          <span>Página</span>
          <span>Sitio</span>
          <span>Tiempo</span>
          <span>Tipo</span>
          <span style="text-align:right">Cuándo</span>
        </div>
        ${
          !realtime.recent_events || realtime.recent_events.length === 0
            ? '<div class="table__empty">Esperando la primera visita real…</div>'
            : realtime.recent_events
                .slice(0, 10)
                .map((ev) => {
                  const isLanding = ev.site_slug === 'diego-landing-cv';
                  return `
                    <div class="table__row" style="cursor:default">
                      <div>
                        <div class="table__title">${esc(ev.page_path)}</div>
                        <div class="table__sub">${ev.referrer ? `desde: ${esc(ev.referrer)}` : 'visita directa'}</div>
                      </div>
                      <div><span class="badge badge--cat">${isLanding ? 'Landing' : 'Dev Blog'}</span></div>
                      <div class="table__meta-cell">${fmtDwell(ev.dwell_sec)}</div>
                      <div><span class="badge ${ev.is_bot ? 'badge--draft' : 'badge--published'}">${ev.is_bot ? 'Bot / IA' : 'Persona'}</span></div>
                      <div class="table__actions-cell"><span class="table__sub">${esc(timeAgo(ev.created_at))}</span></div>
                    </div>`;
                })
                .join('')
        }
      </div>
    </div>

    <div class="metrics-panel">
      <div class="metrics-panel__head">
        <div>
          <h3 style="font-size:15px;font-weight:600">Documentos publicados e integridad SHA-256</h3>
          <p style="font-size:12.5px;color:var(--muted)">Métricas reales por documento del CMS y verificación del HTML compilado.</p>
        </div>
      </div>
      <div class="table">
        <div class="table__head">
          <span>Documento</span>
          <span>Visitas reales</span>
          <span>Lectura prom.</span>
          <span>Etapa</span>
          <span style="text-align:right">Integridad</span>
        </div>
        ${
          metricsRows.length === 0
            ? '<div class="table__empty">Todavía no hay páginas publicadas.</div>'
            : metricsRows
                .map(({ doc, m }) => `
                  <div class="table__row" style="cursor:default">
                    <div>
                      <div class="table__title">${esc(doc.title)}</div>
                      <div class="table__sub">${doc.content_type === 'LANDING_CV' ? 'Landing Page' : `/blog/${doc.slug}`}</div>
                    </div>
                    <div class="table__meta-cell"><strong>${m.views_total ?? 0}</strong></div>
                    <div class="table__meta-cell">${fmtDwell(m.avg_dwell_time_sec)}</div>
                    <div><span class="badge badge--published">${esc(m.post_lifecycle_stage || 'LANZAMIENTO')}</span></div>
                    <div class="table__actions-cell">
                      <a class="link-btn" href="${API_BASE}/api/v1/pages/${doc.document_id}/content" target="_blank" rel="noopener">Ver HTML</a>
                      <button type="button" class="link-btn" data-verify-sha="${doc.document_id}">Verificar SHA</button>
                    </div>
                  </div>`)
                .join('')
        }
      </div>
    </div>
  `;

  if (isSilentRefresh && state.view === 'visits') {
    const mainEl = document.querySelector('.main');
    if (mainEl) mainEl.innerHTML = content;
  } else {
    mount(renderShell('visits', content), 'visits');
  }

  document.getElementById('btnRefreshVisits')?.addEventListener('click', () => showVisitsAndPages(false));
  document.querySelectorAll('[data-verify-sha]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api('GET', `/api/v1/pages/${btn.dataset.verifySha}/verify?auto_repair=true`);
        toast(`Integridad verificada (${res.status || 'OK'}) · SHA-256 intacto.`);
      } catch (err) {
        toast(friendlyError(err), 'error');
      }
    });
  });

  state.visitsPollTimer = setInterval(() => {
    if (state.view === 'visits' && !document.hidden) {
      showVisitsAndPages(true);
    }
  }, 5000);
}

// =====================================================================
// Guía rápida del Estudio
// =====================================================================
async function openGuide() {
  const root = document.getElementById('modalRoot');
  root.innerHTML = `
    <div class="modal" id="modal">
      <div class="modal__box" role="dialog" aria-labelledby="guideTitle">
        <h2 id="guideTitle">Cómo usar Diego · CMS Studio</h2>
        <p>Tu estudio combina bloques modulares con vista previa interactiva en vivo.</p>
        <ol class="steps">
          <li><span class="steps__num">1</span><div><strong>Edición Dividida o Directa en Vista Previa</strong><span>Escribe a la izquierda o haz clic sobre cualquier texto en la Vista Previa de la derecha para corregirlo en sitio.</span></div></li>
          <li><span class="steps__num">2</span><div><strong>Simulador de Viewport y Skin Dev Blog</strong><span>Cambia a «Vista Previa» arriba para probar presets Móvil, Tablet o Desktop, o alterna entre «Editorial» y «Dev Blog».</span></div></li>
          <li><span class="steps__num">3</span><div><strong>Tipografía, SEO y Publicación</strong><span>Usa el panel derecho de 4 pestañas para importar Google Fonts, previsualizar en Google y publicar en Vercel.</span></div></li>
        </ol>
        <details class="tech-status">
          <summary>Estado de los servicios</summary>
          <ul id="techList"><li>Consultando…</li></ul>
        </details>
        <div class="modal__actions"><button class="btn btn--primary" type="button" id="btnGuideClose">Entendido</button></div>
      </div>
    </div>`;
  const close = () => (root.innerHTML = '');
  document.getElementById('btnGuideClose').addEventListener('click', close);
  document.getElementById('modal').addEventListener('click', (e) => e.target.id === 'modal' && close());

  try {
    const s = await api('GET', '/api/v1/neighbors/status');
    const on = (x) => Boolean(x && (x.reachable || x.remote_reachable || x.ok || x.status === 'UP'));
    const row = (ok, label, off) => `<li><span class="dot ${ok ? 'dot--on' : ''}"></span>${label} — ${ok ? 'conectado' : off}</li>`;
    document.getElementById('techList').innerHTML = [
      row(true, 'API Core del CMS + SQLite + WebSocket', ''),
      row(on(s.metrics_collector), 'Telemetría de visitas en vivo', 'modo SQLite nativo activo'),
      row(on(s.static_pages_generator), 'Compilador estático SHA-256', 'modo pipeline interno activo'),
    ].join('');
  } catch {
    const list = document.getElementById('techList');
    if (list) list.innerHTML = '<li><span class="dot"></span>No pudimos consultar el estado.</li>';
  }
}

// =====================================================================
// Router Principal
// =====================================================================
async function router() {
  clearInterval(state.visitsPollTimer);
  closeLivePreviewWs();
  if (state.view === 'editor' && state.dirty) await saveNow();
  document.removeEventListener('selectionchange', syncFormatSelect);
  document.removeEventListener('click', closeAddMenu);
  document.getElementById('modalRoot').innerHTML = '';

  const parts = (location.hash || '#/articulos').replace(/^#\/?/, '').split('/');
  if (parts[0] === 'articulo' && parts[1]) {
    if (parts[2] === 'revisar') return showReview(parts[1]);
    if (parts[2] === 'listo') return showPublished(parts[1]);
    return showEditor(parts[1]);
  }
  if (parts[0] === 'pagina') return showLanding();
  if (parts[0] === 'imagenes') return showImages();
  if (parts[0] === 'visitas') return showVisitsAndPages();
  return showList();
}

window.addEventListener('hashchange', router);
window.addEventListener('beforeunload', (e) => {
  if ((state.view === 'editor' && state.dirty) || (state.view === 'landing' && state.landingDirty)) {
    if (state.view === 'editor') saveNow();
    e.preventDefault();
    e.returnValue = '';
  }
});

(async function init() {
  try {
    state.templates = (await api('GET', '/api/v1/templates?limit=100')).items || [];
    state.docs = (await api('GET', '/api/v1/documents?limit=100')).items || [];
  } catch {
    // La lista mostrará aviso de conexión
  }
  router();
})();

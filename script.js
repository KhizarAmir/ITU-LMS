/*
 * ITU LMS — modular, dependency-light student portal.
 * Replace only the two values below with the Supabase Project URL and publishable/anon key.
 * Never put a service_role key in this browser file. RLS is the security boundary.
 */
const SUPABASE_CONFIG = Object.freeze({
  SUPABASE_URL: 'https://zcqrgdqsutaezenjawqb.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_S93LnGCNLFsbfi-9XUWyEQ_nGQBF8yG',
  USE_EDGE_FUNCTION_FOR_STUDY: false
});
const STORAGE_BUCKET = 'itu-student-sources';
if (window.pdfjsLib?.GlobalWorkerOptions) window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const ATTENDANCE_FALLBACK_THRESHOLD = 75;
// Demo calendar is anchored to the current local date for this preview (Asia/Karachi).
const DEMO_TODAY = '2026-12-20';

const SERVICE_ROLE_KEY_SUPPLIED = isServiceRoleKey(SUPABASE_CONFIG.SUPABASE_ANON_KEY);
const DEMO_MODE = !isSupabaseConfigured() && !SERVICE_ROLE_KEY_SUPPLIED;
const supabaseClient = DEMO_MODE || SERVICE_ROLE_KEY_SUPPLIED || !window.supabase?.createClient
  ? null
  : window.supabase.createClient(SUPABASE_CONFIG.SUPABASE_URL, SUPABASE_CONFIG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

function isSupabaseConfigured() {
  const url = String(SUPABASE_CONFIG.SUPABASE_URL || '').trim();
  const key = String(SUPABASE_CONFIG.SUPABASE_ANON_KEY || '').trim();
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) &&
    key.length > 30 && !/YOUR_|PLACEHOLDER|CHANGE_ME|SUPABASE_ANON_KEY/i.test(key);
}
function isServiceRoleKey(key) {
  try {
    const payload = String(key || '').split('.')[1];
    if (!payload) return false;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
    return decoded.role === 'service_role';
  } catch { return false; }
}

const ICONS = {
  home: '<path d="m3 10 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/>',
  'book-open': '<path d="M12 7v14"/><path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3a4 4 0 0 0-4 2 4 4 0 0 0-4-2H5a2 2 0 0 1-2-2Z"/>',
  'graduation-cap': '<path d="m2 10 10-5 10 5-10 5-10-5Z"/><path d="M6 12v5c3.6 2.7 8.4 2.7 12 0v-5"/><path d="M22 10v6"/>',
  'chart-column': '<path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-8"/><path d="M22 19H2"/>',
  'chart-pie': '<path d="M21.2 15A9 9 0 1 1 9 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10Z"/>',
  'calendar-days': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  'calendar-check': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m8 15 2 2 5-5"/>',
  'clipboard-list': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1Z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  'clipboard-check': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1Z"/><path d="m9 13 2 2 4-4"/>',
  'users-round': '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
  'circle-help': '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1.1-.1a8 8 0 0 1 0-1.9l-.1-.1-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1-.1.1a8 8 0 0 1 0 1.9Z"/>',
  'log-out': '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
  megaphone: '<path d="m3 11 18-5v12L3 13v-2Z"/><path d="M11.6 15.4 13 21l-4-1-1.1-5.7"/><path d="M21 9a3 3 0 0 1 0 6"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  'arrow-up-right': '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="m18 6-12 12M6 6l12 12"/>',
  sparkles: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  'code-xml': '<path d="m8 17-5-5 5-5M16 7l5 5-5 5M14 4l-4 16"/>',
  sigma: '<path d="M18 4H6l7 8-7 8h12"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M19 9h4M19 14h4M1 9h4M1 14h4"/>',
  flask: '<path d="M9 3h6M10 3v6.3L4.9 18a2 2 0 0 0 1.7 3h10.8a2 2 0 0 0 1.7-3L14 9.3V3"/><path d="M7 16h10"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8M8 11h7"/>',
  'library-big': '<path d="m3 10 9-7 9 7"/><path d="M5 10v10M9 10v10M15 10v10M19 10v10M3 21h18M2 10h20"/>',
  'book-mark': '<path d="M12 7v14"/><path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3a4 4 0 0 0-4 2 4 4 0 0 0-4-2H5a2 2 0 0 1-2-2Z"/>',
  'clock-3': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  'map-pin': '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m8 12 2.5 2.5L16 9"/>',
  'alert-triangle': '<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  'external-link': '<path d="M15 3h6v6M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shuffle: '<path d="m18 14 4 4-4 4M18 2l4 4-4 4"/><path d="M2 18h2.5a6 6 0 0 0 4.2-1.7l6.6-6.6A6 6 0 0 1 19.5 8H22M2 6h2.5a6 6 0 0 1 4.2 1.7l1.2 1.2M14.1 14.1l1.2 1.2a6 6 0 0 0 4.2 1.7H22"/>',
  play: '<path d="m7 4 13 8-13 8V4Z"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  'file-up': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6M9.5 14.5 12 12l2.5 2.5"/>',
  brain: '<path d="M12 18V5a3 3 0 0 0-5.8-1A4 4 0 0 0 4 11a4 4 0 0 0 2 7h2a4 4 0 0 0 4-4"/><path d="M12 18V5a3 3 0 0 1 5.8-1A4 4 0 0 1 20 11a4 4 0 0 1-2 7h-2a4 4 0 0 1-4-4"/><path d="M8 11a2 2 0 0 1 2-2M16 11a2 2 0 0 0-2-2"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13-1.2 8 5-3 5 3-1.2-8"/>',
  'circle-user': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="3"/><path d="M6 20a6 6 0 0 1 12 0"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  ellipsis: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  'notebook-pen': '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z"/><path d="M4 4h7M4 9h4M4 14h2M4 19h2"/>',
  'file-check': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 15l2 2 5-5"/>',
  'chart-no-axes-column': '<path d="M3 3v18h18"/><path d="M8 16V9M13 16V5M18 16v-4"/>',
  'headphones': '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><path d="M5 14h2v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2ZM17 14h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2Z"/>',
  'cloud-upload': '<path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20 16.2A4.5 4.5 0 0 0 18 8h-1.3A6 6 0 1 0 5 15.2"/>',
  'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m8 12 2.5 2.5L16 9"/>',
  'star': '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/>',
  'chevrons-up-down': '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
  'arrow-left': '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.2 6.2C3.5 8.1 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.9"/>',
  moon: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>'
};
function icon(name, size = 18, extraClass = '') {
  const paths = ICONS[name] || ICONS.info;
  const cls = extraClass ? ` class="${escapeHTML(extraClass)}"` : '';
  return `<svg${cls} width="${Number(size) || 18}" height="${Number(size) || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}
function currentTheme() { return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; }
function renderThemeToggle(location = 'desktop') {
  const activeTheme = currentTheme();
  const nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
  const iconName = activeTheme === 'dark' ? 'sun' : 'moon';
  const actionLabel = `Switch to ${nextTheme} mode`;
  if (location === 'drawer') {
    const label = activeTheme === 'dark' ? 'Light mode' : 'Dark mode';
    return `<button type="button" class="drawer-theme-toggle" data-action="toggle-theme" aria-label="${actionLabel}" aria-pressed="${activeTheme === 'dark'}">${icon(iconName,18)}<span>${label}</span></button>`;
  }
  if (location === 'settings') {
    const currentLabel = activeTheme === 'dark' ? 'Dark mode is active' : 'Light mode is active';
    return `<div class="theme-setting-row"><div class="theme-setting-copy"><strong>Appearance</strong><span>${currentLabel}</span></div><button type="button" class="theme-setting-toggle" data-action="toggle-theme" aria-label="${actionLabel}" aria-pressed="${activeTheme === 'dark'}">${icon(iconName,16)}<span>${actionLabel}</span></button></div>`;
  }
  return `<button type="button" class="icon-button theme-toggle" data-action="toggle-theme" aria-label="${actionLabel}" title="${actionLabel}" aria-pressed="${activeTheme === 'dark'}">${icon(iconName,20,'theme-toggle-icon')}</button>`;
}
function setTheme(theme) {
  const nextTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = nextTheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextTheme === 'dark' ? '#0F111A' : '#1E1B4B');
  document.getElementById('color-scheme-meta')?.setAttribute('content', nextTheme === 'dark' ? 'dark only' : 'light only');
  try { window.localStorage.setItem('itu-lms-theme', nextTheme); } catch { /* Keep the current theme for this page if storage is blocked. */ }
  if (state.authReady && state.authenticated) renderPortal();
}
function toggleTheme() { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); }
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0] || 'S').slice(0, 2)).toUpperCase();
}
function parseDate(value) {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const raw = String(value || '').slice(0, 10);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(2026, 11, 20) : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function dateKey(value) {
  const d = value instanceof Date ? value : parseDate(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function formatDate(value, options = {}) {
  if (!value) return '—';
  const d = parseDate(value);
  const base = { month: 'short', day: 'numeric', year: 'numeric' };
  return new Intl.DateTimeFormat('en-US', { ...base, ...options }).format(d);
}
function formatShortDate(value) { return formatDate(value, { year: undefined }); }
function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return formatDate(value);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d);
}
function htmlSafeUrl(value) {
  try {
    const url = new URL(String(value));
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}
function byDateAsc(a, b, key = 'date') { return parseDate(a[key]) - parseDate(b[key]); }

// Inline ITU-style emblem placeholder. To use the official logo, replace this function's markup
// with <img src="assets/itu-logo.png" alt="Information Technology University Lahore"> (or an official SVG).
function logoMarkup(extra = '') {
  return `<div class="logo-lockup ${escapeHTML(extra)}" aria-label="ITU — Information Technology University Lahore">
    <span class="logo-mark"><svg viewBox="0 0 48 48" role="img" aria-label="ITU flame emblem">
      <path d="M24 3c2.9 5.1 1.7 9.2-1.4 12.2-2.5 2.5-3.6 4.7-2.8 7.6-4.6-2.3-6.8-6.9-5.8-11.3C15 6.9 20.1 5.8 24 3Z" fill="#EBAF28"/>
      <path d="M26.2 15.2c5.7 4.5 7.2 9 5.1 13.5-1.5 3.1-4.1 4.7-8.1 4.7-4.8 0-8.2-2.8-8.2-7.1 0-2.5 1.2-4.4 3.5-6.5-.1 3.7 1.4 5.4 3.4 5.4 1.5 0 2.7-1.3 2.4-3.1-.3-1.8-.6-3.9 1.9-6.9Z" fill="#D99017"/>
      <path d="M23.8 22.6c3.3 2.5 4.2 5.1 2.7 7.7-1 1.8-2.8 2.6-4.8 2.2-2.7-.5-3.9-3.2-2.1-5.5.4 2.1 2.4 2.4 3.4 1.1 1-1.3.1-3.1.8-5.5Z" fill="#F7D16A"/>
      <path d="M10 40h28M14 36h20" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
    </svg></span><span class="logo-wordmark"><strong>ITU</strong><span>Information Technology<br>University Lahore</span></span></div>`;
}

const COURSE_IDS = {
  cs: 'course-cs150', math: 'course-math101', it: 'course-it100',
  stat: 'course-stat101', chem: 'course-chem101', eng: 'course-eng101'
};
const SEED_COURSES = [
  { id: COURSE_IDS.cs, code: 'CS150', title: 'Introduction to Computer Science', credits: 3, semester: 'Fall 2026', colorToken: 'indigo', iconName: 'code-xml', instructor: 'Dr. Ayesha Siddiqui', syllabus: 'Problem solving, algorithms, programming fundamentals, data structures, complexity, and responsible computing.', courseType: 'Core' },
  { id: COURSE_IDS.math, code: 'MATH101', title: 'Calculus I', credits: 3, semester: 'Fall 2026', colorToken: 'violet', iconName: 'sigma', instructor: 'Dr. Hamza Raza', syllabus: 'Functions, limits, continuity, derivatives, applications of differentiation, and introductory integration.', courseType: 'Core' },
  { id: COURSE_IDS.it, code: 'IT100', title: 'Information Technology', credits: 3, semester: 'Fall 2026', colorToken: 'teal', iconName: 'cpu', instructor: 'Dr. Farhan Malik', syllabus: 'Computer architecture, operating systems, networks, cybersecurity foundations, and digital citizenship.', courseType: 'Core' },
  { id: COURSE_IDS.stat, code: 'STAT101', title: 'Statistics I', credits: 3, semester: 'Fall 2026', colorToken: 'blue', iconName: 'chart-column', instructor: 'Dr. Sana Qureshi', syllabus: 'Descriptive statistics, probability, sampling, estimation, confidence intervals, and hypothesis testing.', courseType: 'Core' },
  { id: COURSE_IDS.chem, code: 'CHEM101', title: 'General Chemistry', credits: 3, semester: 'Fall 2026', colorToken: 'emerald', iconName: 'flask', instructor: 'Dr. Bilal Ahmed', syllabus: 'Atomic structure, bonding, stoichiometry, solutions, acids and bases, and chemical equilibrium.', courseType: 'Science' },
  { id: COURSE_IDS.eng, code: 'ENG101', title: 'Academic English', credits: 3, semester: 'Fall 2026', colorToken: 'purple', iconName: 'book-open', instructor: 'Ms. Hira Shah', syllabus: 'Academic reading, evidence-based writing, paragraph and essay structure, citation, and presentation skills.', courseType: 'Core' }
];
const SEED_ASSIGNMENTS = [
  { id: 'as-cs-assignment1', courseId: COURSE_IDS.cs, title: 'Assignment 1', type: 'Assignment', assignedDate: '2026-12-08', dueDate: '2026-12-22', maxMarks: 20, weightPercent: 10, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Design an algorithm that takes a list of integers and returns the second-largest distinct value. Explain your approach, prove its correctness with a short argument, and analyse its time and space complexity.', rubric: 'Correctness 8 marks · Edge cases 4 marks · Complexity analysis 5 marks · Clarity 3 marks' },
  { id: 'as-cs-quiz1', courseId: COURSE_IDS.cs, title: 'Quiz 1 — Algorithms', type: 'Quiz', assignedDate: '2026-11-24', dueDate: '2026-12-04', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 17, feedback: 'Strong reasoning and clear pseudocode. Review the distinction between worst-case and average-case complexity.', prompt: 'Short quiz on algorithmic thinking, pseudocode, and asymptotic analysis.', rubric: 'Concept accuracy 12 marks · Reasoning 5 marks · Presentation 3 marks' },
  { id: 'as-cs-midterm', courseId: COURSE_IDS.cs, title: 'Midterm Exam', type: 'Midterm', assignedDate: '2026-12-01', dueDate: '2026-12-22', maxMarks: 50, weightPercent: 25, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Midterm assessment covering algorithms, control flow, functions, and introductory data structures. The examination is held in class.', rubric: 'Problem solving 25 marks · Implementation 15 marks · Explanation 10 marks' },
  { id: 'as-math-quiz2', courseId: COURSE_IDS.math, title: 'Quiz 2 — Derivatives', type: 'Quiz', assignedDate: '2026-11-20', dueDate: '2026-12-02', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 18, feedback: 'Excellent application of the chain rule. Check the notation on question 4.', prompt: 'Evaluate limits and derivatives; show all intermediate steps.', rubric: 'Method 10 marks · Accuracy 7 marks · Notation 3 marks' },
  { id: 'as-math-assignment2', courseId: COURSE_IDS.math, title: 'Problem Set 3', type: 'Assignment', assignedDate: '2026-12-10', dueDate: '2026-12-25', maxMarks: 25, weightPercent: 10, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Solve the attached applications of derivatives and definite integrals. Include a labelled sketch for questions 2 and 4.', rubric: 'Correct method 12 marks · Final answers 8 marks · Diagrams and working 5 marks' },
  { id: 'as-math-midterm', courseId: COURSE_IDS.math, title: 'Midterm Exam', type: 'Midterm', assignedDate: '2026-12-03', dueDate: '2026-12-23', maxMarks: 50, weightPercent: 25, status: 'submitted', obtainedMarks: null, feedback: '', prompt: 'In-class midterm on limits, continuity, differentiation, and applications.', rubric: 'Concepts 15 marks · Calculations 25 marks · Communication 10 marks' },
  { id: 'as-it-practical', courseId: COURSE_IDS.it, title: 'Computer Systems Practical', type: 'Lab', assignedDate: '2026-12-07', dueDate: '2026-12-18', maxMarks: 30, weightPercent: 15, status: 'graded', obtainedMarks: 26, feedback: 'Good system inventory and clear screenshots. Add a brief note about the network security settings next time.', prompt: 'Document the operating system, hardware components, memory, and network configuration of your workstation.', rubric: 'System inventory 10 marks · Evidence 10 marks · Security note 5 marks · Report quality 5 marks' },
  { id: 'as-it-quiz1', courseId: COURSE_IDS.it, title: 'Quiz 1 — Networks', type: 'Quiz', assignedDate: '2026-11-28', dueDate: '2026-12-10', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 16, feedback: 'Good understanding of IP addressing. Revisit the difference between a router and a switch.', prompt: 'Quiz covering network devices, IP addresses, and common protocols.', rubric: 'Correct answers 20 marks' },
  { id: 'as-stat-report', courseId: COURSE_IDS.stat, title: 'Data Analysis Report', type: 'Assignment', assignedDate: '2026-12-05', dueDate: '2026-12-23', maxMarks: 25, weightPercent: 10, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Summarise the supplied sample dataset using appropriate descriptive statistics, two visualisations, and a short interpretation.', rubric: 'Summary measures 8 marks · Visualisations 8 marks · Interpretation 6 marks · Format 3 marks' },
  { id: 'as-stat-quiz1', courseId: COURSE_IDS.stat, title: 'Quiz 1 — Probability', type: 'Quiz', assignedDate: '2026-11-19', dueDate: '2026-12-01', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 15, feedback: 'Review conditional probability and show the event definitions before calculating.', prompt: 'Probability rules, conditional probability, and random variables.', rubric: 'Accuracy 15 marks · Work shown 5 marks' },
  { id: 'as-chem-lab', courseId: COURSE_IDS.chem, title: 'Lab Report', type: 'Lab', assignedDate: '2026-12-09', dueDate: '2026-12-24', maxMarks: 25, weightPercent: 15, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Prepare a concise report for the acid-base titration practical. Include the balanced equation, data table, sample calculation, and uncertainty discussion.', rubric: 'Theory 5 marks · Data and calculations 10 marks · Discussion 7 marks · Format 3 marks' },
  { id: 'as-chem-quiz1', courseId: COURSE_IDS.chem, title: 'Quiz 1 — Chemical Bonding', type: 'Quiz', assignedDate: '2026-11-25', dueDate: '2026-12-05', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 13, feedback: 'Review electronegativity and the difference between ionic and covalent bonding.', prompt: 'Questions on atomic structure, valence electrons, and chemical bonding.', rubric: 'Correct answers 20 marks' },
  { id: 'as-eng-essay', courseId: COURSE_IDS.eng, title: 'Essay Draft', type: 'Assignment', assignedDate: '2026-12-09', dueDate: '2026-12-24', maxMarks: 30, weightPercent: 15, status: 'pending', obtainedMarks: null, feedback: '', prompt: 'Submit a 700–900 word evidence-based academic essay. Include a clear thesis, topic sentences, at least three credible sources, and consistent in-text citations.', rubric: 'Thesis and argument 10 marks · Evidence 8 marks · Structure and coherence 6 marks · Language and citation 6 marks' },
  { id: 'as-eng-quiz1', courseId: COURSE_IDS.eng, title: 'Reading Response', type: 'Quiz', assignedDate: '2026-11-21', dueDate: '2026-12-03', maxMarks: 20, weightPercent: 5, status: 'graded', obtainedMarks: 18, feedback: 'Thoughtful response with strong evidence. Tighten the final paragraph for concision.', prompt: 'Respond to the assigned reading by identifying its central claim and evaluating one piece of evidence.', rubric: 'Comprehension 8 marks · Analysis 8 marks · Clarity 4 marks' }
];
const SEED_STAFF = [
  { id: 'staff-1', courseId: COURSE_IDS.cs, name: 'Dr. Ayesha Siddiqui', role: 'instructor', designation: 'Assistant Professor · Computer Science', office: 'Main Building, Room 214', officeHours: 'Mon & Wed, 11:00 AM–1:00 PM', email: 'ayesha.siddiqui@itu.edu.pk' },
  { id: 'staff-2', courseId: COURSE_IDS.cs, name: 'Usman Tariq', role: 'ta', designation: 'Graduate Teaching Assistant', office: 'Lab C-12', officeHours: 'Tue, 2:00–4:00 PM', email: 'usman.tariq@itu.edu.pk' },
  { id: 'staff-3', courseId: COURSE_IDS.math, name: 'Dr. Hamza Raza', role: 'instructor', designation: 'Associate Professor · Mathematics', office: 'Main Building, Room 308', officeHours: 'Tue & Thu, 10:00 AM–12:00 PM', email: 'hamza.raza@itu.edu.pk' },
  { id: 'staff-4', courseId: COURSE_IDS.math, name: 'Mariam Ali', role: 'ta', designation: 'Teaching Assistant · Mathematics', office: 'Academic Block, Room 106', officeHours: 'Wed, 1:00–3:00 PM', email: 'mariam.ali@itu.edu.pk' },
  { id: 'staff-5', courseId: COURSE_IDS.it, name: 'Dr. Farhan Malik', role: 'instructor', designation: 'Assistant Professor · Information Systems', office: 'Main Building, Room 125', officeHours: 'Mon, 2:00–4:00 PM', email: 'farhan.malik@itu.edu.pk' },
  { id: 'staff-6', courseId: COURSE_IDS.it, name: 'Zainab Noor', role: 'ta', designation: 'Lab Teaching Assistant', office: 'IT Lab, Room 04', officeHours: 'Thu, 12:00–2:00 PM', email: 'zainab.noor@itu.edu.pk' },
  { id: 'staff-7', courseId: COURSE_IDS.stat, name: 'Dr. Sana Qureshi', role: 'instructor', designation: 'Lecturer · Data Science', office: 'Main Building, Room 221', officeHours: 'Tue, 11:00 AM–1:00 PM', email: 'sana.qureshi@itu.edu.pk' },
  { id: 'staff-8', courseId: COURSE_IDS.stat, name: 'Ahmed Rauf', role: 'ta', designation: 'Graduate Teaching Assistant', office: 'Data Lab, Room 09', officeHours: 'Fri, 10:00 AM–12:00 PM', email: 'ahmed.rauf@itu.edu.pk' },
  { id: 'staff-9', courseId: COURSE_IDS.chem, name: 'Dr. Bilal Ahmed', role: 'instructor', designation: 'Assistant Professor · Chemistry', office: 'Science Block, Room 112', officeHours: 'Mon & Wed, 9:00–11:00 AM', email: 'bilal.ahmed@itu.edu.pk' },
  { id: 'staff-10', courseId: COURSE_IDS.chem, name: 'Eman Khalid', role: 'ta', designation: 'Chemistry Lab TA', office: 'Chemistry Lab, Room 02', officeHours: 'Thu, 1:00–3:00 PM', email: 'eman.khalid@itu.edu.pk' },
  { id: 'staff-11', courseId: COURSE_IDS.eng, name: 'Ms. Hira Shah', role: 'instructor', designation: 'Lecturer · Academic English', office: 'Humanities Block, Room 017', officeHours: 'Tue & Thu, 1:00–3:00 PM', email: 'hira.shah@itu.edu.pk' },
  { id: 'staff-12', courseId: COURSE_IDS.eng, name: 'Saad Mahmood', role: 'ta', designation: 'Writing Centre Peer Tutor', office: 'Library, Writing Centre', officeHours: 'Wed & Fri, 12:00–2:00 PM', email: 'saad.mahmood@itu.edu.pk' }
];
const SEED_ANNOUNCEMENTS = [
  { id: 'ann-campus-1', courseId: null, title: 'Midterm exams will be held from 22nd December – 26th December. Good luck!', body: 'Please review the examination timetable on the Academic Calendar. Arrive at least 15 minutes before your scheduled examination and bring your university ID card.', priority: 'high', postedAt: '2026-12-16T10:00:00+05:00', postedLabel: 'Dec 16' },
  { id: 'ann-chem-1', courseId: COURSE_IDS.chem, title: 'Chemistry laboratory safety reminder', body: 'Closed-toe shoes and a lab coat are required for every practical session. Make-up lab requests should be sent to the course instructor before the end of the week.', priority: 'normal', postedAt: '2026-12-15T13:30:00+05:00', postedLabel: 'Dec 15' },
  { id: 'ann-library-1', courseId: null, title: 'Extended library hours during examinations', body: 'The Learning Resource Centre will remain open until 10:00 PM from 20–26 December. Quiet study rooms can be booked through the library desk.', priority: 'normal', postedAt: '2026-12-14T09:00:00+05:00', postedLabel: 'Dec 14' },
  { id: 'ann-cs-1', courseId: COURSE_IDS.cs, title: 'CS150 Assignment 1 submission guidance', body: 'Submit your pseudocode and complexity explanation together. A single PDF is preferred; make sure your roll number appears on the first page.', priority: 'normal', postedAt: '2026-12-12T12:00:00+05:00', postedLabel: 'Dec 12' }
];
const SEED_EVENTS = [
  { id: 'event-cs-midterm', courseId: COURSE_IDS.cs, title: 'Midterm Exams (CS150)', eventType: 'exam', eventDate: '2026-12-22', eventTime: '10:00 AM', location: 'Exam Hall A', description: 'CS150 midterm examination.' },
  { id: 'event-math-quiz', courseId: COURSE_IDS.math, title: 'Quiz Deadline (MATH101)', eventType: 'quiz', eventDate: '2026-12-25', eventTime: '11:59 PM', location: 'LMS', description: 'Problem Set 3 submission deadline.' },
  { id: 'event-chem-lab', courseId: COURSE_IDS.chem, title: 'Lab Report Due (CHEM101)', eventType: 'assignment', eventDate: '2026-12-24', eventTime: '11:59 PM', location: 'LMS', description: 'Upload the acid-base titration report.' },
  { id: 'event-finals', courseId: null, title: 'Midterm examination week', eventType: 'exam', eventDate: '2026-12-26', eventTime: '', location: 'Campus', description: 'Final day of the December midterm examination window.' },
  { id: 'event-holiday', courseId: null, title: 'Winter recess begins', eventType: 'holiday', eventDate: '2026-12-31', eventTime: '', location: 'Campus', description: 'Winter recess begins after the last scheduled academic activity.' },
  { id: 'event-jan', courseId: null, title: 'Spring semester advising opens', eventType: 'class', eventDate: '2027-01-05', eventTime: '9:00 AM', location: 'Student Affairs', description: 'Academic advising appointments open for the upcoming term.' }
];
const ATTENDANCE_DATES = ['2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23','2026-11-30','2026-12-02','2026-12-07','2026-12-14','2026-12-18'];
function makeSeedAttendance() {
  const sessions = {
    [COURSE_IDS.cs]: ['present','present','present','present','absent','present','late','present','present','absent','present','present','present'],
    [COURSE_IDS.math]: ['present','present','absent','present','present','present','excused','present','present','present','present'],
    [COURSE_IDS.it]: ['present','present','present','present','present','late','present','present','absent','present','present','present'],
    [COURSE_IDS.stat]: ['present','present','absent','present','present','present','absent','present','present','present'],
    [COURSE_IDS.chem]: ['present','present','absent','present','late','absent','present','present','excused','absent','present','present','present'],
    [COURSE_IDS.eng]: ['present','present','present','absent','present','present','present','late','present','absent','present','present','present']
  };
  const topics = ['Foundations and course orientation','Problem-solving practice','Core concepts and examples','Applied workshop','Review and discussion','Guided practice','Course concepts in context','Laboratory or tutorial session','Assessment preparation','Case study','Collaborative exercise','Feedback and revision','December review'];
  const rows = [];
  Object.entries(sessions).forEach(([courseId, statuses]) => statuses.forEach((status, index) => {
    const date = ATTENDANCE_DATES[index];
    const d = parseDate(date);
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    rows.push({ id: `demo-att-${courseId}-${index + 1}`, courseId, date, day: new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(d), time: index % 2 ? '11:00 AM' : '9:30 AM', topic: topics[index], status });
  }));
  return rows;
}
function makeSeedClos() {
  const rows = [];
  const defs = [
    [COURSE_IDS.cs, ['Apply algorithms to solve computational problems.','Explain core programming and data-structure concepts.','Analyse time and space complexity.','Design a clear, testable solution.'], ['Apply','Understand','Analyze','Create'], [83,76,61,45], [['as-cs-assignment1','as-cs-midterm'],['as-cs-quiz1','as-cs-midterm'],['as-cs-assignment1'],['as-cs-assignment1']]],
    [COURSE_IDS.math, ['Evaluate limits and determine continuity.','Differentiate functions using core rules.','Apply derivatives to optimisation problems.','Interpret definite integrals geometrically.'], ['Understand','Apply','Apply','Analyze'], [80,64,62,51], [['as-math-quiz2','as-math-midterm'],['as-math-quiz2','as-math-midterm'],['as-math-assignment2'],['as-math-assignment2','as-math-midterm']]],
    [COURSE_IDS.it, ['Identify major computer components and their roles.','Explain operating-system and memory concepts.','Apply safe and effective network practices.','Evaluate information technology choices.'], ['Remember','Understand','Apply','Evaluate'], [92,78,63,22], [['as-it-practical','as-it-quiz1'],['as-it-quiz1','as-it-practical'],['as-it-practical'],['as-it-quiz1']]],
    [COURSE_IDS.stat, ['Summarise a dataset with suitable descriptive statistics.','Interpret probability models and distributions.','Apply sampling and estimation methods.','Analyse findings and communicate uncertainty.'], ['Remember','Understand','Apply','Analyze'], [79,66,60,38], [['as-stat-report','as-stat-quiz1'],['as-stat-quiz1'],['as-stat-report'],['as-stat-report']]],
    [COURSE_IDS.chem, ['Describe atomic structure and periodic trends.','Explain bonding and molecular interactions.','Apply stoichiometry to chemical calculations.','Interpret experimental evidence and uncertainty.'], ['Remember','Understand','Apply','Analyze'], [71,65,34,0], [['as-chem-quiz1'],['as-chem-quiz1','as-chem-lab'],['as-chem-lab'],['as-chem-lab']]],
    [COURSE_IDS.eng, ['Identify claims, evidence, and purpose in academic texts.','Develop a clear thesis and paragraph structure.','Integrate sources using appropriate citation.','Revise writing for coherence and audience.'], ['Understand','Apply','Apply','Evaluate'], [83,71,60,42], [['as-eng-quiz1','as-eng-essay'],['as-eng-essay'],['as-eng-essay'],['as-eng-essay']]]
  ];
  defs.forEach(([courseId, descriptions, bloom, progress, assessmentGroups]) => descriptions.forEach((description, index) => {
    rows.push({ id: `clo-${courseId}-${index + 1}`, courseId, code: `CLO-${index + 1}`, description, bloomLevel: bloom[index], targetPercent: 60, progress: progress[index], assessmentIds: assessmentGroups[index] });
  }));
  return rows;
}
const SEED_SOURCES = [
  { id: 'source-cs-lecture', courseId: COURSE_IDS.cs, ownerId: null, sourceScope: 'instructor', title: 'Lecture 08 — Algorithms & Data Structures', sourceType: 'notes', contentText: 'An algorithm is a finite, ordered set of unambiguous instructions used to solve a problem. A data structure is a way of organizing and storing data so it can be accessed and modified efficiently. A stack follows the Last In, First Out principle, so the most recently inserted item is removed first. A queue follows the First In, First Out principle, so the earliest inserted item is removed first. Big O notation describes how an algorithm’s time or space requirements grow as input size increases. Binary search repeatedly halves a sorted search interval and runs in logarithmic time. A linked list stores elements in nodes connected by references, and each node contains data plus a link to the next node. A hash table maps keys to values using a hash function and handles collisions with a defined strategy.', createdAt: '2026-12-10T09:00:00+05:00', externalUrl: '' },
  { id: 'source-math-lecture', courseId: COURSE_IDS.math, ownerId: null, sourceScope: 'instructor', title: 'Lecture 10 — Derivatives and Integrals', sourceType: 'pdf', contentText: 'A derivative measures the instantaneous rate of change of a function with respect to its input. The chain rule differentiates a composite function by multiplying the derivative of the outer function by the derivative of the inner function. A definite integral represents signed area under a curve over a specified interval. The fundamental theorem of calculus connects differentiation and integration. A limit describes the value a function approaches as its input approaches a given point. The product rule finds the derivative of a product by differentiating the first factor and multiplying by the second, then adding the first factor times the derivative of the second. A critical point occurs where the derivative is zero or does not exist.', createdAt: '2026-12-09T10:30:00+05:00', externalUrl: '' },
  { id: 'source-it-notes', courseId: COURSE_IDS.it, ownerId: null, sourceScope: 'instructor', title: 'IT Foundations — Systems & Networks', sourceType: 'notes', contentText: 'An operating system manages computer hardware and provides services for applications. The CPU executes instructions and coordinates processing tasks. RAM is volatile memory that temporarily stores data and programs in use. A network protocol is a set of rules that allows devices to exchange data. An IP address identifies a device interface on an Internet Protocol network. A router forwards packets between different networks using addressing information. Multi-factor authentication uses two or more independent verification factors to protect an account. Encryption transforms readable data into a form that can only be read with the appropriate key.', createdAt: '2026-12-08T11:00:00+05:00', externalUrl: '' },
  { id: 'source-stat-lecture', courseId: COURSE_IDS.stat, ownerId: null, sourceScope: 'instructor', title: 'Statistics — Sampling & Estimation', sourceType: 'pdf', contentText: 'A population is the complete set of individuals or observations of interest. A sample is a subset selected from a population to draw conclusions. The mean is the arithmetic average obtained by dividing the sum by the number of observations. Standard deviation measures the typical spread of observations around the mean. A confidence interval gives a range of plausible values for a population parameter. A random sample gives each member of the population a known chance of selection. A p-value is the probability, under a specified null hypothesis, of observing results at least as extreme as those obtained.', createdAt: '2026-12-07T08:30:00+05:00', externalUrl: '' },
  { id: 'source-chem-lecture', courseId: COURSE_IDS.chem, ownerId: null, sourceScope: 'instructor', title: 'General Chemistry — Atoms & Bonding', sourceType: 'notes', contentText: 'An atom is the smallest unit of an element that retains that element’s chemical properties. A covalent bond forms when atoms share one or more pairs of electrons. An ionic bond is the electrostatic attraction between oppositely charged ions. Molarity is the number of moles of solute per litre of solution. An acid donates protons, while a base accepts protons according to the Brønsted–Lowry model. Electronegativity describes how strongly an atom attracts shared electrons in a chemical bond. A catalyst increases the rate of a chemical reaction without being consumed by the reaction.', createdAt: '2026-12-06T12:30:00+05:00', externalUrl: '' },
  { id: 'source-eng-lecture', courseId: COURSE_IDS.eng, ownerId: null, sourceScope: 'instructor', title: 'Academic Writing — Claims & Evidence', sourceType: 'notes', contentText: 'A thesis statement expresses the central claim an academic essay will support. A topic sentence introduces the main idea of a paragraph. Coherence is the logical connection among ideas in a piece of writing. A paraphrase restates a source’s idea in new wording while preserving its meaning. A primary source provides direct, first-hand evidence about a subject. A counterargument presents a reasonable opposing position that a writer can address with evidence. A citation acknowledges the source of borrowed ideas, quotations, or data.', createdAt: '2026-12-05T09:30:00+05:00', externalUrl: '' }
];
const SEED_DATA = {
  courses: SEED_COURSES,
  assignments: SEED_ASSIGNMENTS,
  staff: SEED_STAFF,
  announcements: SEED_ANNOUNCEMENTS,
  events: SEED_EVENTS,
  attendanceRecords: makeSeedAttendance(),
  clos: makeSeedClos(),
  sources: SEED_SOURCES,
  quizAttempts: [],
  flashcardProgress: [],
  settings: { attendanceThreshold: ATTENDANCE_FALLBACK_THRESHOLD }
};
const DEMO_PROFILE = {
  id: 'demo-student-itu', fullName: 'Muhammad Khizar', rollNumber: 'BSCS-2026-042',
  program: 'BS Computer Science', semester: 'Semester 1', email: 'khizar@itu.edu.pk',
  phone: '+92 300 555 0142', bio: 'First-year Computer Science student at ITU Lahore.',
  role: 'student', cgpa: 3.74, termGpa: 3.82, attendanceWarningThreshold: 75,
  notificationPreferences: { shortAttendance: true, assignmentDeadlines: true }
};

const state = {
  authReady: DEMO_MODE,
  authenticated: DEMO_MODE && safeSessionGet('itu-demo-logged-out') !== '1',
  authUser: DEMO_MODE ? { id: DEMO_PROFILE.id, email: DEMO_PROFILE.email } : null,
  authMode: 'signin', authMessage: null, isBusy: false, isPasswordRecovery: false,
  profile: clone(DEMO_PROFILE), data: clone(SEED_DATA),
  route: 'dashboard', courseDetailId: null, courseDetailTab: 'overview',
  courseSearch: '', gradeCourse: 'all', gradeStatus: 'all',
  attendanceCourse: 'all', attendanceStatus: 'all', attendanceSort: 'newest',
  cloCourse: 'all', staffCourse: 'all', staffRole: 'all',
  calendarMonth: new Date(2026, 11, 1), selectedCalendarDate: DEMO_TODAY, calendarExpanded: false,
  openPopover: null, drawerOpen: false, moreOpen: false, unreadCount: 3,
  studyTab: 'quiz', selectedSourceIds: ['source-cs-lecture', 'source-math-lecture'], sourceCourse: 'all',
  quizCount: 5, quizType: 'mcq', quizDifficulty: 'medium', quizQuestions: [], quizAnswers: [], quizIndex: 0, quizStarted: false, quizFinished: false, quizScore: null,
  flashcards: [], flashcardIndex: 0, flashcardFlipped: false, flashcardFingerprint: '', flashcardShuffle: false,
  addSourceMode: 'text', pendingAddSourceFile: null, addSourceError: '',
  modalOpen: false, activeAssignmentId: null,
  chartInstance: null, lastLoadedUserId: null
};

const NAV_ITEMS = [
  { route: 'dashboard', label: 'Dashboard', icon: 'home' },
  { route: 'courses', label: 'Courses', icon: 'graduation-cap' },
  { route: 'grades', label: 'Grades', icon: 'chart-column' },
  { route: 'attendance', label: 'Attendance', icon: 'calendar-check' },
  { route: 'clos', label: 'CLOs', icon: 'target' },
  { route: 'directory', label: 'Instructors & TA', icon: 'users-round' },
  { route: 'study', label: 'Quiz & Flashcards', icon: 'brain' },
  { route: 'settings', label: 'Settings', icon: 'settings' }
];
const MOBILE_MORE_ROUTES = ['attendance', 'clos', 'directory', 'study', 'settings'];

function safeSessionGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function safeSessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch { /* Private browsing may block sessionStorage. */ } }
function getCourse(courseId) { return state.data.courses.find(course => course.id === courseId) || null; }
function getAssignment(assignmentId) { return state.data.assignments.find(assignment => assignment.id === assignmentId) || null; }
function getThreshold() {
  const profileThreshold = Number(state.profile?.attendanceWarningThreshold || ATTENDANCE_FALLBACK_THRESHOLD);
  const globalThreshold = Number(state.data.settings?.attendanceThreshold || ATTENDANCE_FALLBACK_THRESHOLD);
  return profileThreshold !== ATTENDANCE_FALLBACK_THRESHOLD ? profileThreshold : globalThreshold;
}
function getEnrollmentIds() { return new Set(state.data.courses.map(course => course.id)); }
function getProfileName() { return state.profile?.fullName || 'Student'; }
function toast(message, type = 'info') {
  const region = document.getElementById('toastRegion');
  if (!region) return;
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.innerHTML = `${icon(type === 'success' ? 'circle-check' : type === 'error' ? 'alert-triangle' : 'info', 16)}<span>${escapeHTML(message)}</span>`;
  region.appendChild(node);
  window.setTimeout(() => node.remove(), 3600);
}
function setButtonBusy(form, busy, label = 'Please wait…') {
  const button = form?.querySelector('[type="submit"]');
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent.trim();
    button.disabled = true;
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span>${escapeHTML(label)}`;
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || 'Continue';
  }
}
function emailInitials() { return initials(getProfileName()); }

function init() {
  document.getElementById('authLogo').innerHTML = logoMarkup('auth-logo');
  document.getElementById('authMobileLogo').innerHTML = logoMarkup('auth-mobile-logo-lockup');
  document.getElementById('sidebarLogo').innerHTML = logoMarkup('sidebar-logo');
  document.getElementById('mobileLogo').innerHTML = logoMarkup('mobile-logo-lockup');
  document.getElementById('drawerLogo').innerHTML = logoMarkup('drawer-logo-lockup');
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('change', onDocumentChange);
  document.addEventListener('input', onDocumentInput);
  document.addEventListener('submit', onDocumentSubmit);
  document.addEventListener('keydown', onDocumentKeydown);
  if (DEMO_MODE) {
    renderPortal();
  } else {
    renderAuth();
    bootSupabaseAuth();
  }
}

function renderNavItems(items, className = '') {
  return items.map(item => {
    const active = state.route === item.route || (state.route === 'course-detail' && item.route === 'courses');
    return `<button type="button" class="nav-item ${active ? 'active' : ''} ${className}" data-route="${escapeHTML(item.route)}" aria-current="${active ? 'page' : 'false'}"><span class="nav-icon">${icon(item.icon, 19)}</span><span>${escapeHTML(item.label)}</span></button>`;
  }).join('');
}
function renderNavigation() {
  document.getElementById('desktopNav').innerHTML = renderNavItems(NAV_ITEMS);
  document.getElementById('mobileDrawerNav').innerHTML = `<nav class="sidebar-nav">${renderNavItems(NAV_ITEMS)}</nav>`;
  document.getElementById('moreSheetNav').innerHTML = renderNavItems(NAV_ITEMS.filter(item => MOBILE_MORE_ROUTES.includes(item.route)));
  const route = state.route === 'course-detail' ? 'courses' : state.route;
  document.querySelectorAll('.bottom-nav-item[data-route]').forEach(button => button.classList.toggle('active', button.dataset.route === route));
  const moreButton = document.querySelector('.bottom-nav-item[data-action="open-more"]');
  if (moreButton) moreButton.classList.toggle('active', state.moreOpen || MOBILE_MORE_ROUTES.includes(route));
  document.querySelectorAll('[data-icon]').forEach(node => {
    const name = node.dataset.icon;
    if (name) node.innerHTML = icon(name, 19);
  });
}
function renderPortal() {
  const authView = document.getElementById('authView');
  const portalView = document.getElementById('portalView');
  if (!state.authReady) {
    authView.classList.remove('hidden');
    portalView.classList.add('hidden');
    document.getElementById('authCard').innerHTML = `<div class="auth-loading"><span class="spinner" style="border-color:var(--border-strong);border-top-color:var(--accent-text)"></span><p>Checking your secure session…</p></div>`;
    return;
  }
  if (!state.authenticated || (!DEMO_MODE && state.authMode === 'set-password')) {
    portalView.classList.add('hidden');
    authView.classList.remove('hidden');
    renderAuth();
    return;
  }
  if (state.profile?.role && state.profile.role !== 'student') {
    portalView.classList.add('hidden');
    authView.classList.remove('hidden');
    document.getElementById('authCard').innerHTML = `<div class="auth-access-card"><span class="kpi-icon">${icon('shield', 20)}</span><h2>Student portal access</h2><p>This workspace is reserved for student accounts. Your signed-in role is <strong>${escapeHTML(state.profile.role)}</strong>.</p><button class="primary-button" type="button" data-action="logout">Sign out</button></div>`;
    return;
  }
  authView.classList.add('hidden');
  portalView.classList.remove('hidden');
  document.getElementById('desktopDemoBanner')?.classList.toggle('hidden', !DEMO_MODE);
  document.getElementById('mobileDemoBanner')?.classList.toggle('hidden', !DEMO_MODE);
  const initialsText = emailInitials();
  document.getElementById('mobileAvatar').textContent = initialsText;
  document.getElementById('mobileNotificationCount').textContent = String(state.unreadCount);
  document.getElementById('mobileNotificationCount').classList.toggle('hidden', !state.unreadCount);
  renderNavigation();
  const mobileThemeToggleRoot = document.getElementById('mobileThemeToggleRoot');
  if (mobileThemeToggleRoot) mobileThemeToggleRoot.innerHTML = renderThemeToggle('drawer');
  document.getElementById('announcementBar').innerHTML = renderAnnouncementBar();
  document.getElementById('utilityToolbar').innerHTML = renderUtilityToolbar();
  const mobilePopoverRoot = document.getElementById('mobilePopoverRoot');
  if (mobilePopoverRoot) mobilePopoverRoot.innerHTML = state.openPopover === 'notifications' ? renderNotificationPopover() : state.openPopover === 'profile' ? renderProfilePopover() : '';
  document.getElementById('routeContent').innerHTML = renderCurrentRoute();
  const isDashboard = state.route === 'dashboard';
  document.getElementById('routeContent').classList.toggle('full-width', !isDashboard);
  const rightSidebar = document.getElementById('rightSidebar');
  rightSidebar.classList.toggle('hidden', !isDashboard);
  rightSidebar.innerHTML = isDashboard ? renderDashboardSidebar() : '';
  document.getElementById('drawerScrim').classList.toggle('open', state.drawerOpen);
  document.getElementById('mobileDrawer').classList.toggle('open', state.drawerOpen);
  document.getElementById('bottomSheetScrim').classList.toggle('open', state.moreOpen);
  document.getElementById('moreSheet').classList.toggle('open', state.moreOpen);
  document.getElementById('bottomNav').classList.toggle('more-active', state.moreOpen);
  document.body.classList.toggle('no-scroll', state.modalOpen);
  if (state.route === 'attendance') drawAttendanceChart();
}

function renderAuth() {
  const card = document.getElementById('authCard');
  if (!card) return;
  if (state.authMode === 'checking') {
    card.innerHTML = `<div class="auth-loading"><span class="spinner" style="border-color:var(--border-strong);border-top-color:var(--accent-text)"></span><p>Checking your secure session…</p></div>`;
    return;
  }
  const message = state.authMessage ? `<div class="auth-alert ${escapeHTML(state.authMessage.type || 'error')}">${escapeHTML(state.authMessage.text)}</div>` : '';
  if (state.authMode === 'signup') {
    card.innerHTML = `${message}<h2>Create your student account</h2><p class="auth-subtitle">Use your university details to get started.</p>
      <form id="signUpForm" novalidate>
        <label class="form-field"><span>Full name</span><input name="fullName" type="text" autocomplete="name" placeholder="e.g. Muhammad Khizar" required maxlength="100"></label>
        <label class="form-field"><span>Student roll number</span><input name="rollNumber" type="text" autocomplete="off" placeholder="BSCS-2026-042" required maxlength="40" pattern="[A-Za-z0-9-]+"></label>
        <label class="form-field"><span>University email</span><input name="email" type="email" autocomplete="email" placeholder="name@itu.edu.pk" required maxlength="254"></label>
        <label class="form-field"><span>Password</span><div class="field-with-action"><input name="password" type="password" autocomplete="new-password" placeholder="Create a strong password" required minlength="8"><button type="button" class="field-action" data-action="toggle-password" data-target="password" aria-label="Show password">${icon('eye',17)}</button></div></label>
        <div class="password-strength" id="passwordStrength">${renderPasswordStrength('')}</div>
        <label class="form-field"><span>Confirm password</span><div class="field-with-action"><input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Enter it again" required><button type="button" class="field-action" data-action="toggle-password" data-target="confirmPassword" aria-label="Show password">${icon('eye',17)}</button></div></label>
        <button class="auth-primary" type="submit">Create student account</button>
      </form>
      <div class="auth-mode-links"><span>Already registered?</span><button type="button" data-action="auth-mode" data-mode="signin">Sign in</button></div>
      ${DEMO_MODE ? `<div class="auth-divider">or</div><button class="demo-auth-button" type="button" data-action="demo-enter">Continue to Demo Workspace</button>` : ''}`;
    return;
  }
  if (state.authMode === 'forgot') {
    card.innerHTML = `${message}<h2>Reset your password</h2><p class="auth-subtitle">We’ll send a secure recovery link if the address is registered.</p>
      <form id="forgotForm" novalidate><label class="form-field"><span>University email</span><input name="email" type="email" autocomplete="email" placeholder="name@itu.edu.pk" required maxlength="254"></label><button class="auth-primary" type="submit">Send recovery link</button></form>
      <div class="auth-mode-links"><button type="button" data-action="auth-mode" data-mode="signin">← Back to sign in</button></div>
      ${DEMO_MODE ? `<div class="auth-divider">or</div><button class="demo-auth-button" type="button" data-action="demo-enter">Continue to Demo Workspace</button>` : ''}`;
    return;
  }
  if (state.authMode === 'set-password') {
    card.innerHTML = `${message}<h2>Set a new password</h2><p class="auth-subtitle">Choose a strong password for your ITU LMS account.</p>
      <form id="resetForm" novalidate><label class="form-field"><span>New password</span><div class="field-with-action"><input name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters" required minlength="8"><button type="button" class="field-action" data-action="toggle-password" data-target="password" aria-label="Show password">${icon('eye',17)}</button></div></label><div class="password-strength" id="passwordStrength">${renderPasswordStrength('')}</div><label class="form-field"><span>Confirm new password</span><input name="confirmPassword" type="password" autocomplete="new-password" required></label><button class="auth-primary" type="submit">Update password</button></form>
      <div class="auth-mode-links"><button type="button" data-action="auth-mode" data-mode="signin">Back to sign in</button></div>`;
    return;
  }
  card.innerHTML = `${message}<h2>Welcome back</h2><p class="auth-subtitle">Sign in to continue to your student workspace.</p>
    <form id="signInForm" novalidate><label class="form-field"><span>University email</span><input name="email" type="email" autocomplete="username" placeholder="name@itu.edu.pk" required maxlength="254"></label><label class="form-field"><span>Password <button type="button" class="text-button" data-action="auth-mode" data-mode="forgot">Forgot password?</button></span><div class="field-with-action"><input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required><button type="button" class="field-action" data-action="toggle-password" data-target="password" aria-label="Show password">${icon('eye',17)}</button></div></label><button class="auth-primary" type="submit">Sign in securely</button></form>
    <div class="auth-mode-links"><span>New to ITU LMS?</span><button type="button" data-action="auth-mode" data-mode="signup">Create student account</button></div>
    ${DEMO_MODE ? `<div class="auth-divider">or</div><button class="demo-auth-button" type="button" data-action="demo-enter">Continue to Demo Workspace</button><p class="inline-hint">Demo mode uses an in-memory sample student. No password or data leaves this browser.</p>` : ''}`;
}
function renderPasswordStrength(value) {
  const password = String(value || '');
  const checks = [password.length >= 8, /[a-z]/.test(password), /[A-Z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const width = score * 20;
  const color = score <= 2 ? 'var(--red)' : score <= 3 ? 'var(--amber)' : 'var(--green)';
  return `<div class="strength-track"><span style="width:${width}%;background:${color}"></span></div><div class="strength-rules"><span class="${checks[0] ? 'is-met' : ''}">8+ characters</span><span class="${checks[1] ? 'is-met' : ''}">lowercase</span><span class="${checks[2] ? 'is-met' : ''}">uppercase</span><span class="${checks[3] ? 'is-met' : ''}">number</span><span class="${checks[4] ? 'is-met' : ''}">symbol</span></div>`;
}
function passwordIsStrong(password) { return String(password).length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password); }
function setAuthMessage(text, type = 'error') { state.authMessage = text ? { text, type } : null; renderAuth(); }
function authMode(mode) { state.authMode = mode; state.authMessage = null; renderAuth(); }

async function bootSupabaseAuth() {
  if (!supabaseClient) {
    state.authReady = true;
    state.authenticated = false;
    state.authMessage = { type: 'error', text: SERVICE_ROLE_KEY_SUPPLIED ? 'A service_role key was detected and is blocked in the browser. Replace it with the public anon/publishable key; no demo access is enabled.' : 'Supabase JS did not load. Check your connection to the CDN; real mode will not fall back to demo access.' };
    renderPortal();
    return;
  }
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      state.authUser = session?.user || null;
      state.authenticated = !!session?.user;
      state.authReady = true;
      state.authMode = 'set-password';
      state.authMessage = { type: 'info', text: 'Secure recovery session confirmed. Set your new password below.' };
      renderPortal();
      return;
    }
    if (event === 'SIGNED_OUT' || (!session && event !== 'INITIAL_SESSION')) {
      state.authUser = null;
      state.authenticated = false;
      state.authReady = true;
      state.profile = { ...clone(DEMO_PROFILE), id: null, email: '' };
      state.data = emptyLiveData();
      state.lastLoadedUserId = null;
      state.authMode = 'signin';
      state.authMessage = null;
      renderPortal();
      return;
    }
    if (session?.user) {
      state.authUser = session.user;
      state.authenticated = true;
      state.authReady = true;
      if (state.lastLoadedUserId !== session.user.id) queueMicrotask(() => enterRealSession(session.user));
      else renderPortal();
      return;
    }
    if (event === 'INITIAL_SESSION') {
      state.authReady = true;
      state.authenticated = false;
      renderPortal();
    }
  });
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    state.authReady = true;
    state.authenticated = false;
    state.authMessage = { type: 'error', text: 'We could not verify your session. Please sign in again.' };
    renderPortal();
    return;
  }
  state.authReady = true;
  if (data?.session?.user) await enterRealSession(data.session.user);
  else { state.authenticated = false; renderPortal(); }
}
async function enterRealSession(user) {
  if (!user || !supabaseClient) return;
  state.authUser = user;
  state.authenticated = true;
  state.authReady = true;
  state.profile.email = user.email || '';
  if (state.lastLoadedUserId === user.id) { renderPortal(); return; }
  state.lastLoadedUserId = user.id;
  state.route = 'dashboard';
  state.authMessage = null;
  renderPortal();
  try {
    await loadPortalData(user.id);
  } catch (error) {
    console.error('ITU LMS data load error:', error);
    toast('Some portal data could not be loaded. Check the Supabase schema and RLS policies.', 'error');
  }
  renderPortal();
}
function emptyLiveData() {
  return { courses: [], assignments: [], staff: [], announcements: [], events: [], attendanceRecords: [], clos: [], sources: [], quizAttempts: [], flashcardProgress: [], settings: { attendanceThreshold: ATTENDANCE_FALLBACK_THRESHOLD } };
}
async function checkedQuery(query) {
  const result = await query;
  if (result.error) throw result.error;
  return result.data || [];
}
async function loadPortalData(userId) {
  if (!supabaseClient || !userId) return;
  const [profileRows, enrollmentRows, announcementRows, eventRows, settingsRows, quizRows, progressRows] = await Promise.all([
    checkedQuery(supabaseClient.from('profiles').select('*').eq('id', userId).limit(1)),
    checkedQuery(supabaseClient.from('enrollments').select('course_id').eq('student_id', userId)),
    checkedQuery(supabaseClient.from('announcements').select('*').order('posted_at', { ascending: false })),
    checkedQuery(supabaseClient.from('calendar_events').select('*').order('event_date', { ascending: true })),
    checkedQuery(supabaseClient.from('app_settings').select('*').eq('setting_key', 'attendance_threshold').limit(1)),
    checkedQuery(supabaseClient.from('quiz_attempts').select('*').eq('student_id', userId).order('created_at', { ascending: false })),
    checkedQuery(supabaseClient.from('flashcard_progress').select('*').eq('student_id', userId))
  ]);
  const profileRow = profileRows[0];
  if (profileRow) {
    state.profile = {
      id: profileRow.id, email: profileRow.email || state.authUser?.email || '', fullName: profileRow.full_name || 'Student',
      rollNumber: profileRow.roll_number || '', program: profileRow.program || 'Student', semester: profileRow.semester || '',
      phone: profileRow.phone || '', bio: profileRow.bio || '', role: profileRow.role || 'student',
      attendanceWarningThreshold: Number(profileRow.attendance_warning_threshold || ATTENDANCE_FALLBACK_THRESHOLD),
      notificationPreferences: profileRow.notification_preferences || { shortAttendance: true, assignmentDeadlines: true },
      cgpa: profileRow.cgpa, termGpa: profileRow.term_gpa
    };
  } else {
    state.profile = { ...clone(DEMO_PROFILE), id: userId, email: state.authUser?.email || '' };
  }
  const courseIds = [...new Set(enrollmentRows.map(row => row.course_id).filter(Boolean))];
  if (!courseIds.length) {
    state.data = emptyLiveData();
    state.data.announcements = announcementRows.map(mapAnnouncement);
    state.data.events = eventRows.map(mapEvent);
    state.data.quizAttempts = quizRows.map(mapQuizAttempt);
    state.data.flashcardProgress = progressRows.map(mapFlashcardProgress);
    state.data.settings.attendanceThreshold = Number(settingsRows[0]?.numeric_value || ATTENDANCE_FALLBACK_THRESHOLD);
    state.selectedSourceIds = [];
    return;
  }
  const inCourses = (table, select = '*') => checkedQuery(supabaseClient.from(table).select(select).in('course_id', courseIds));
  const [courseRows, assignmentRows, staffRows, attendanceSessionRows, cloRows, sourceRows] = await Promise.all([
    checkedQuery(supabaseClient.from('courses').select('*').in('id', courseIds)),
    inCourses('assignments'),
    inCourses('course_staff'),
    inCourses('attendance_sessions'),
    inCourses('clos'),
    inCourses('study_sources')
  ]);
  const assignmentIds = assignmentRows.map(row => row.id);
  const sessionIds = attendanceSessionRows.map(row => row.id);
  const cloIds = cloRows.map(row => row.id);
  const [submissionRows, attendanceRows, cloAssessmentRows] = await Promise.all([
    assignmentIds.length ? checkedQuery(supabaseClient.from('assignment_submissions').select('*').eq('student_id', userId).in('assignment_id', assignmentIds)) : Promise.resolve([]),
    sessionIds.length ? checkedQuery(supabaseClient.from('attendance_records').select('*').eq('student_id', userId).in('session_id', sessionIds)) : Promise.resolve([]),
    cloIds.length ? checkedQuery(supabaseClient.from('clo_assessments').select('*').in('clo_id', cloIds)) : Promise.resolve([])
  ]);
  const submissionMap = new Map(submissionRows.map(row => [row.assignment_id, row]));
  const sessionMap = new Map(attendanceSessionRows.map(row => [row.id, row]));
  const assessmentMap = new Map();
  cloAssessmentRows.forEach(row => {
    const list = assessmentMap.get(row.clo_id) || [];
    list.push(row);
    assessmentMap.set(row.clo_id, list);
  });
  const staffByCourse = new Map();
  staffRows.forEach(row => {
    const list = staffByCourse.get(row.course_id) || [];
    list.push({ id: row.id, courseId: row.course_id, name: row.full_name, role: row.staff_role, designation: row.designation || '', office: row.office_room || '', officeHours: row.office_hours || '', email: row.email || '', labSection: row.lab_section || '' });
    staffByCourse.set(row.course_id, list);
  });
  state.data = {
    courses: courseRows.map(row => ({
      id: row.id, code: row.code, title: row.title, credits: row.credits, semester: row.semester || '',
      colorToken: row.color_token || 'indigo', iconName: row.icon_name || 'book-open', syllabus: row.syllabus_summary || '',
      instructor: (staffByCourse.get(row.id) || []).find(item => item.role === 'instructor')?.name || 'Course Instructor', courseType: 'Enrolled'
    })),
    assignments: assignmentRows.map(row => {
      const submission = submissionMap.get(row.id);
      return { id: row.id, courseId: row.course_id, title: row.title, type: row.type || 'Assignment', assignedDate: row.assigned_date, dueDate: row.due_date, maxMarks: Number(row.max_marks || 0), weightPercent: Number(row.weight_percent || 0), status: submission?.status || 'pending', obtainedMarks: submission?.obtained_marks == null ? null : Number(submission.obtained_marks), feedback: submission?.feedback || '', prompt: row.description || '', rubric: '', submissionText: submission?.submission_text || '', submissionUrl: submission?.submission_url || '', filePath: submission?.file_path || '', submittedAt: submission?.submitted_at || null, submissionId: submission?.id || null };
    }),
    staff: staffRows.map(row => ({ id: row.id, courseId: row.course_id, name: row.full_name, role: row.staff_role, designation: row.designation || '', office: row.office_room || '', officeHours: row.office_hours || '', email: row.email || '', labSection: row.lab_section || '' })),
    announcements: announcementRows.map(mapAnnouncement),
    events: eventRows.map(mapEvent),
    attendanceRecords: attendanceRows.map(row => {
      const session = sessionMap.get(row.session_id) || {};
      return { id: row.id, courseId: session.course_id, date: session.session_date, day: session.session_date ? new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(parseDate(session.session_date)) : '', time: session.session_time || '', topic: session.topic || '', status: row.status };
    }),
    clos: cloRows.map(row => ({ id: row.id, courseId: row.course_id, code: row.clo_code, description: row.description, bloomLevel: row.bloom_level || 'Apply', targetPercent: Number(row.target_percent || 60), progress: null, assessmentIds: (assessmentMap.get(row.id) || []).map(item => item.assignment_id), assessments: assessmentMap.get(row.id) || [] })),
    sources: sourceRows.map(row => ({ id: row.id, courseId: row.course_id, ownerId: row.owner_id, sourceScope: row.source_scope, title: row.title, sourceType: row.source_type, contentText: row.content_text || '', storagePath: row.storage_path || '', externalUrl: row.external_url || '', createdAt: row.created_at })),
    quizAttempts: quizRows.map(mapQuizAttempt),
    flashcardProgress: progressRows.map(mapFlashcardProgress),
    settings: { attendanceThreshold: Number(settingsRows[0]?.numeric_value || ATTENDANCE_FALLBACK_THRESHOLD) }
  };
  const validSelectedSources = state.selectedSourceIds.filter(id => state.data.sources.some(source => source.id === id));
  state.selectedSourceIds = validSelectedSources.length ? validSelectedSources : state.data.sources.slice(0, 2).map(source => source.id);
}
function mapAnnouncement(row) { return { id: row.id, courseId: row.course_id || null, title: row.title, body: row.body || '', priority: row.priority || 'normal', postedAt: row.posted_at, postedLabel: row.posted_at ? formatShortDate(row.posted_at) : '' }; }
function mapEvent(row) { return { id: row.id, courseId: row.course_id || null, title: row.title, eventType: row.event_type || 'class', eventDate: row.event_date, eventTime: row.event_time || '', location: row.location || '', description: row.description || '' }; }
function mapQuizAttempt(row) { return { id: row.id, courseId: row.course_id || null, sourceIds: row.source_ids || [], totalQuestions: Number(row.total_questions || 0), correctAnswers: Number(row.correct_answers || 0), scorePercent: Number(row.score_percent || 0), details: row.details_json || {}, createdAt: row.created_at }; }
function mapFlashcardProgress(row) { return { id: row.id, studentId: row.student_id, sourceId: row.source_id, cardKey: row.card_key, status: row.status, updatedAt: row.updated_at }; }

function renderAnnouncementBar() {
  const latest = [...state.data.announcements].sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0))[0];
  const copy = latest?.title || 'Welcome to the ITU student learning portal.';
  return `<div class="announcement-mark">${icon('megaphone', 19)}</div><span class="announcement-label">Announcement</span><span class="announcement-copy" title="${escapeHTML(copy)}">${escapeHTML(copy)}</span><button type="button" class="announcement-view" data-action="view-announcements">View All ${icon('arrow-right',14)}</button>`;
}
function renderUtilityToolbar() {
  const name = getProfileName();
  const notifications = state.openPopover === 'notifications' ? renderNotificationPopover() : '';
  const profileMenu = state.openPopover === 'profile' ? renderProfilePopover() : '';
  return `<div class="popover-anchor">${notifications}<button type="button" class="icon-button notification-trigger" aria-label="Notifications" data-action="toggle-notifications">${icon('bell',20)}<span class="notification-dot ${state.unreadCount ? '' : 'hidden'}">${escapeHTML(state.unreadCount)}</span></button></div>
    ${renderThemeToggle('desktop')}
    <div class="popover-anchor"><button type="button" class="avatar" aria-label="Open profile menu" data-action="toggle-profile">${escapeHTML(emailInitials())}</button>${profileMenu}</div>
    <button type="button" class="profile-trigger" data-action="toggle-profile"><span>${escapeHTML(name)}</span>${icon('chevron-down',15)}</button>`;
}
function notificationItems() {
  const items = [];
  const riskCourse = state.data.courses.map(course => ({ course, metric: attendanceMetrics(state.data.attendanceRecords.filter(row => row.courseId === course.id), getThreshold()) })).filter(row => row.metric.total > 0 && row.metric.percent < getThreshold()).sort((a, b) => a.metric.percent - b.metric.percent)[0];
  if (riskCourse && state.profile.notificationPreferences?.shortAttendance !== false) items.push({ icon: 'alert-triangle', title: `${riskCourse.course.code} attendance is below ${getThreshold()}%`, subtitle: `${riskCourse.metric.percent.toFixed(1)}% · View attendance`, route: 'attendance' });
  const nextDue = state.data.assignments.filter(item => !['graded'].includes(item.status)).sort((a, b) => parseDate(a.dueDate) - parseDate(b.dueDate))[0];
  if (nextDue && state.profile.notificationPreferences?.assignmentDeadlines !== false) items.push({ icon: 'clipboard-list', title: `${nextDue.title} is coming up`, subtitle: `Due ${formatDate(nextDue.dueDate)} · ${getCourse(nextDue.courseId)?.code || ''}`, assignmentId: nextDue.id });
  const latest = [...state.data.announcements].sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0))[0];
  if (latest) items.push({ icon: 'megaphone', title: latest.title, subtitle: `Announcement · ${latest.postedLabel || formatShortDate(latest.postedAt)}`, announcementId: latest.id });
  return items;
}
function renderNotificationPopover() {
  const items = notificationItems();
  return `<div class="popover notification-popover"><div class="popover-head"><strong>Notifications</strong><button type="button" data-action="mark-notifications-read">Mark all read</button></div><div class="notification-list">${items.length ? items.map(item => `<button class="notification-item" type="button" data-action="notification-item" ${item.assignmentId ? `data-assignment-id="${escapeHTML(item.assignmentId)}"` : ''} ${item.announcementId ? `data-announcement-id="${escapeHTML(item.announcementId)}"` : ''} ${item.route ? `data-route-target="${escapeHTML(item.route)}"` : ''}><span class="notification-icon">${icon(item.icon,14)}</span><span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.subtitle)}</small></span></button>`).join('') : `<div class="empty-state"><strong>You’re all caught up</strong><p>No new notifications.</p></div>`}</div></div>`;
}
function renderProfilePopover() {
  return `<div class="popover profile-menu"><div class="profile-menu-summary"><span class="avatar avatar-small">${escapeHTML(emailInitials())}</span><span><strong>${escapeHTML(getProfileName())}</strong><small>${escapeHTML(state.profile.email || '')}</small></span></div><button type="button" class="profile-menu-action" data-route="settings">${icon('circle-user',15)} Profile & Settings</button><button type="button" class="profile-menu-action" data-action="logout">${icon('log-out',15)} Sign out</button></div>`;
}
function renderDashboardSidebar() {
  return `${renderCalendarCard(false)}<section class="card aside-announcements"><div class="section-heading"><h2 class="utility-card-title">${icon('megaphone',18)} Announcements</h2><button type="button" class="section-link" data-action="view-announcements">View All ${icon('arrow-right',13)}</button></div><div class="aside-announcement-list">${[...state.data.announcements].sort((a,b)=>new Date(b.postedAt||0)-new Date(a.postedAt||0)).slice(0,2).map(announcement => `<button type="button" class="aside-announcement" data-announcement-id="${escapeHTML(announcement.id)}"><span class="aside-announcement-dot"></span><span class="aside-announcement-copy">${escapeHTML(announcement.title)}</span><span class="aside-announcement-date">${escapeHTML(announcement.postedLabel || formatShortDate(announcement.postedAt))}</span></button>`).join('') || `<p class="inline-hint">No announcements yet.</p>`}</div></section>`;
}

function currentMonthTitle(date = state.calendarMonth) { return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date); }
function monthCalendarCells(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const first = new Date(year, month, 1);
  const start = first.getDay();
  const monthDays = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    let date, other = false;
    if (i < start) { date = new Date(year, month - 1, prevMonthDays - start + i + 1); other = true; }
    else if (i >= start + monthDays) { date = new Date(year, month + 1, i - start - monthDays + 1); other = true; }
    else date = new Date(year, month, i - start + 1);
    cells.push({ date, other, key: dateKey(date) });
  }
  return cells;
}
function eventDotColor(eventType) { return eventType === 'exam' ? 'var(--red)' : eventType === 'assignment' ? 'var(--amber)' : eventType === 'holiday' ? 'var(--teal)' : 'var(--indigo)'; }
function renderCalendarCard(full = false) {
  const eventDates = new Set(state.data.events.map(event => event.eventDate));
  const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const cells = monthCalendarCells(state.calendarMonth);
  const dayMarkup = cells.map(cell => {
    const selected = state.selectedCalendarDate === cell.key;
    const today = cell.key === DEMO_TODAY;
    const hasEvent = eventDates.has(cell.key);
    const cls = ['calendar-day', cell.other ? 'other-month' : '', selected ? 'selected' : '', today ? 'today' : '', hasEvent ? 'has-event' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-action="calendar-day" data-date="${escapeHTML(cell.key)}" aria-label="${escapeHTML(formatDate(cell.key))}${hasEvent ? ', event scheduled' : ''}" aria-pressed="${selected}">${cell.date.getDate()}</button>`;
  }).join('');
  const picked = state.data.events.filter(event => event.eventDate === state.selectedCalendarDate);
  const upcoming = state.data.events.filter(event => event.eventDate >= state.selectedCalendarDate).sort((a,b) => a.eventDate.localeCompare(b.eventDate));
  const shown = picked.length ? picked : upcoming.slice(0, 2);
  const title = picked.length ? `Events · ${formatDate(state.selectedCalendarDate, { year: undefined })}` : 'Upcoming events';
  return `<section class="card calendar-card ${full ? 'full-calendar-card expanded' : (state.calendarExpanded ? 'expanded' : '')}"><div class="calendar-card-heading"><h2 class="utility-card-title">${icon('calendar-days',19)} Academic Calendar</h2><button class="calendar-mobile-toggle" type="button" data-action="toggle-calendar">${escapeHTML(currentMonthTitle())} ${icon('arrow-right',14)}</button></div><div class="calendar-monthbar"><button type="button" aria-label="Previous month" data-action="calendar-month" data-direction="previous">${icon('chevron-left',17)}</button><strong>${escapeHTML(currentMonthTitle())}</strong><button type="button" aria-label="Next month" data-action="calendar-month" data-direction="next">${icon('chevron-right',17)}</button></div><div class="calendar-grid" role="grid" aria-label="${escapeHTML(currentMonthTitle())}">${weekdays.map(day => `<span class="calendar-weekday" role="columnheader">${day}</span>`).join('')}${dayMarkup}</div><div class="calendar-events"><span class="eyebrow">${escapeHTML(title)}</span>${shown.length ? shown.slice(0, full ? 10 : 2).map(event => `<button class="calendar-event" type="button" data-action="calendar-event" data-event-id="${escapeHTML(event.id)}" style="text-align:left;border:0;background:transparent;padding:0;cursor:pointer"><span class="calendar-event-dot" style="background:${eventDotColor(event.eventType)}"></span><span class="calendar-event-date">${escapeHTML(formatShortDate(event.eventDate))}</span><span class="calendar-event-title">${escapeHTML(event.title)}${event.eventTime ? `<small>${escapeHTML(event.eventTime)}${event.location ? ` · ${escapeHTML(event.location)}` : ''}</small>` : ''}</span></button>`).join('') : `<p class="inline-hint">No events on this date.</p>`}</div><button type="button" class="calendar-full-link" data-action="full-calendar">View Full Calendar ${icon('arrow-right',13)}</button></section>`;
}

function renderCurrentRoute() {
  switch (state.route) {
    case 'dashboard': return renderDashboard();
    case 'courses': return renderCourses();
    case 'course-detail': return renderCourseDetail();
    case 'grades': return renderGrades();
    case 'attendance': return renderAttendance();
    case 'clos': return renderCLOs();
    case 'directory': return renderDirectory();
    case 'study': return renderStudy();
    case 'settings': return renderSettings();
    case 'calendar': return renderFullCalendar();
    default: return renderDashboard();
  }
}
function dashboardCloStats() {
  const all = state.data.clos.map(getCloProgress);
  const achieved = all.filter(item => item.status === 'achieved').length;
  return { total: all.length, achieved, percent: all.length ? Math.round(achieved / all.length * 100) : 0 };
}
function renderCampusArt() {
  // Use only the exact campus crop taken from uploads/image-1.png.
  return `<div class="hero-art" aria-hidden="true"><img src="./itu-building.png" alt="" decoding="async"></div>`;
}
function renderDashboard() {
  const stats = dashboardCloStats();
  const dashboardPriorityPairs = [['CS150','Assignment 1'],['CHEM101','Lab Report'],['ENG101','Essay Draft']];
  const priorityAssignments = dashboardPriorityPairs.map(([code,title]) => state.data.assignments.find(item => getCourse(item.courseId)?.code === code && item.title === title && assignmentStatus(item) !== 'graded')).filter(Boolean);
  const priorityIds = new Set(priorityAssignments.map(item => item.id));
  const remainingAssignments = [...state.data.assignments].filter(item => item.status !== 'graded' && !priorityIds.has(item.id)).sort((a,b) => parseDate(a.dueDate) - parseDate(b.dueDate));
  const assignments = [...priorityAssignments, ...remainingAssignments].slice(0, 3);
  return `<div class="dashboard-content">
    <section class="welcome-hero"><div class="hero-copy"><p class="hero-kicker">Welcome back,</p><h1 class="hero-name">${escapeHTML(getProfileName())}!</h1><p class="hero-subtitle">Keep learning. Your future at ITU awaits.</p><button class="clo-summary-chip" type="button" data-route="clos">${icon('target',14)}<span class="clo-summary-copy">Overall CLO Completion · ${stats.achieved}/${stats.total} Achieved · ${stats.percent}%</span>${icon('arrow-up-right',12)}</button></div>${renderCampusArt()}</section>
    <section><div class="section-heading"><h2 class="section-title"><span>${icon('graduation-cap',20)}</span>My Courses</h2><button class="section-link" type="button" data-route="courses">View All ${icon('arrow-right',14)}</button></div><div class="course-grid">${state.data.courses.slice(0,6).map(course => renderCompactCourseCard(course)).join('') || renderEmpty('No enrolled courses yet', 'Your courses will appear here once you are enrolled.', 'book-open')}</div></section>
    <section><div class="section-heading"><h2 class="section-title"><span>${icon('calendar-check',20)}</span>Assignments to Do</h2><button class="section-link" type="button" data-route="grades">View All ${icon('arrow-right',14)}</button></div>${assignments.length ? `<div class="assignment-list">${assignments.map(assignment => renderDashboardAssignment(assignment)).join('')}</div>` : renderEmpty('You’re all caught up', 'No pending assignments right now.', 'circle-check')}</section>
  </div>`;
}
function renderCompactCourseCard(course) {
  return `<button type="button" class="course-card" data-course-id="${escapeHTML(course.id)}"><span class="course-icon ${escapeHTML(course.colorToken || 'indigo')}">${icon(course.iconName || 'book-open',27)}</span><span class="course-card-copy"><strong>${escapeHTML(course.code)}</strong><span>${escapeHTML(course.title)}</span></span>${icon('chevron-right',17,'course-chevron')}</button>`;
}
function renderDashboardAssignment(assignment) {
  const course = getCourse(assignment.courseId);
  return `<div class="assignment-row"><div class="assignment-row-main"><span class="assignment-file-icon">${icon('file-text',18)}</span><span>${escapeHTML(assignment.title)}</span></div><span class="assignment-course">${escapeHTML(course?.code || 'Course')}</span><span class="assignment-due">Due: ${escapeHTML(formatDate(assignment.dueDate))}</span><button type="button" class="pill-open" data-assignment-id="${escapeHTML(assignment.id)}">Open</button></div>`;
}
function renderEmpty(title, message, iconName = 'info') {
  return `<div class="empty-state"><span class="empty-icon">${icon(iconName,21)}</span><strong>${escapeHTML(title)}</strong><p>${escapeHTML(message)}</p></div>`;
}

function renderPageHeader(title, description, actions = '') {
  return `<header class="page-header"><div><h1>${escapeHTML(title)}</h1>${description ? `<p>${escapeHTML(description)}</p>` : ''}</div>${actions ? `<div class="page-header-actions">${actions}</div>` : ''}</header>`;
}
function courseAttendance(courseId) { return attendanceMetrics(state.data.attendanceRecords.filter(row => row.courseId === courseId), getThreshold()); }
function courseCloPercent(courseId) {
  const rows = state.data.clos.filter(clo => clo.courseId === courseId).map(getCloProgress);
  if (!rows.length) return 0;
  return Math.round(rows.reduce((sum, item) => sum + item.progress, 0) / rows.length);
}
function renderCatalogCourse(course) {
  const attendance = courseAttendance(course.id);
  const progress = courseCloPercent(course.id);
  return `<button type="button" class="catalog-card" data-course-id="${escapeHTML(course.id)}"><div class="catalog-card-head"><span class="course-icon ${escapeHTML(course.colorToken || 'indigo')}">${icon(course.iconName || 'book-open',25)}</span><span class="catalog-card-title"><strong>${escapeHTML(course.code)}</strong><span>${escapeHTML(course.title)}</span></span>${icon('chevron-right',17)}</div><p>${escapeHTML(course.syllabus || 'Course information and learning materials are available in the course workspace.')}</p><div class="catalog-facts"><span class="catalog-fact"><small>Credits · Semester</small><strong>${escapeHTML(course.credits ?? '—')} credits · ${escapeHTML(course.semester || '—')}</strong></span><span class="catalog-fact"><small>Instructor</small><strong>${escapeHTML(course.instructor || 'Course Instructor')}</strong></span><span class="catalog-fact"><small>Attendance</small><strong>${attendance.total ? `${attendance.percent.toFixed(1)}%` : 'No sessions yet'}</strong></span><span class="catalog-fact"><small>Course type</small><strong>${escapeHTML(course.courseType || 'Enrolled')}</strong></span></div><div class="catalog-progress"><div class="catalog-progress-head"><span>CLO progress</span><strong>${progress}%</strong></div><div class="progress-line"><span style="width:${progress}%"></span></div></div></button>`;
}
function renderCourses() {
  const filtered = state.data.courses.filter(course => `${course.code} ${course.title} ${course.instructor || ''}`.toLowerCase().includes(state.courseSearch.toLowerCase()));
  return `${renderPageHeader('My Courses', 'Your enrolled courses, progress, and course materials.')}
    <div class="toolbar-row"><label class="search-control">${icon('search',16)}<input id="courseSearch" type="search" placeholder="Search courses or instructors" value="${escapeHTML(state.courseSearch)}" aria-label="Search courses"></label><span class="soft-badge">${state.data.courses.length} enrolled</span></div>
    <div class="course-catalog" id="courseCatalog">${filtered.map(renderCatalogCourse).join('') || renderEmpty('No matching courses', 'Try another course code, title, or instructor name.', 'search')}</div>`;
}
function renderCourseDetail() {
  const course = getCourse(state.courseDetailId);
  if (!course) return `${renderPageHeader('Course not found', 'This course is not available in your enrolled workspace.')}<button class="secondary-button" type="button" data-route="courses">${icon('arrow-left',15)} Back to Courses</button>`;
  const tabs = [ ['overview','Overview & Syllabus'], ['materials','Lecture Sources'], ['assignments','Assignments'], ['attendance','Attendance'], ['clos','CLOs'] ];
  let body = '';
  if (state.courseDetailTab === 'overview') {
    const attendance = courseAttendance(course.id);
    body = `<div class="course-overview-grid"><section class="card card-pad"><h3 class="utility-card-title">${icon('book-open',17)} Course overview & syllabus</h3><p class="syllabus-copy">${escapeHTML(course.syllabus || 'Syllabus details will be provided by the course instructor.')}</p><div class="catalog-facts"><span class="catalog-fact"><small>Course code</small><strong>${escapeHTML(course.code)}</strong></span><span class="catalog-fact"><small>Credit hours</small><strong>${escapeHTML(course.credits ?? '—')}</strong></span><span class="catalog-fact"><small>Semester</small><strong>${escapeHTML(course.semester || '—')}</strong></span><span class="catalog-fact"><small>Instructor</small><strong>${escapeHTML(course.instructor || '—')}</strong></span></div></section><div class="course-quick-stats"><div class="quick-stat"><small>Attendance</small><strong>${attendance.total ? `${attendance.percent.toFixed(1)}%` : '—'}</strong><div class="progress-line teal"><span style="width:${Math.min(100,attendance.percent)}%"></span></div></div><div class="quick-stat"><small>CLO progress</small><strong>${courseCloPercent(course.id)}%</strong><div class="progress-line"><span style="width:${courseCloPercent(course.id)}%"></span></div></div><div class="quick-stat"><small>Assignments</small><strong>${state.data.assignments.filter(item => item.courseId === course.id).length}</strong></div><div class="quick-stat"><small>Credits</small><strong>${escapeHTML(course.credits ?? '—')}</strong></div></div></div>`;
  } else if (state.courseDetailTab === 'materials') {
    const sources = state.data.sources.filter(source => source.courseId === course.id);
    body = sources.length ? `<div class="source-list">${sources.map(source => renderCourseMaterial(source)).join('')}</div>` : renderEmpty('No lecture sources yet', 'Your instructor has not uploaded materials for this course.', 'file-text');
  } else if (state.courseDetailTab === 'assignments') {
    body = renderAssignmentTable(state.data.assignments.filter(item => item.courseId === course.id));
  } else if (state.courseDetailTab === 'attendance') {
    body = renderCourseAttendanceDetail(course);
  } else {
    body = renderCloCourseCard(course);
  }
  return `${renderPageHeader('Course workspace', 'Course information, materials, and progress.', `<button type="button" class="secondary-button" data-route="courses">${icon('arrow-left',14)} All Courses</button>`)}
    <section class="course-detail-banner"><span class="course-icon ${escapeHTML(course.colorToken || 'indigo')}">${icon(course.iconName || 'book-open',27)}</span><div class="course-detail-banner-copy"><h2>${escapeHTML(course.code)} · ${escapeHTML(course.title)}</h2><p>${escapeHTML(course.credits ?? '—')} credit hours · ${escapeHTML(course.semester || '')} · ${escapeHTML(course.instructor || 'Course Instructor')}</p></div><div class="course-detail-actions"><span class="soft-badge">${courseCloPercent(course.id)}% CLO progress</span></div></section>
    <div class="tab-strip" role="tablist">${tabs.map(([key,label]) => `<button type="button" class="tab-button ${state.courseDetailTab === key ? 'active' : ''}" role="tab" aria-selected="${state.courseDetailTab === key}" data-course-tab="${key}">${escapeHTML(label)}</button>`).join('')}</div>
    <section class="course-detail-body">${body}</section>`;
}
function renderCourseMaterial(source) {
  const typeIcon = source.sourceType === 'link' ? 'link' : source.sourceType === 'pdf' ? 'file-text' : 'book-open';
  const course = getCourse(source.courseId);
  return `<article class="source-item"><span class="source-type-icon">${icon(typeIcon,15)}</span><span class="source-item-copy"><strong>${escapeHTML(source.title)}</strong><span>${escapeHTML(course?.code || '')} · ${escapeHTML(source.sourceScope === 'instructor' ? 'Instructor source' : 'My source')} · ${escapeHTML(formatShortDate(source.createdAt || '2026-12-01'))}</span></span>${source.externalUrl ? `<a href="${escapeHTML(htmlSafeUrl(source.externalUrl))}" target="_blank" rel="noopener noreferrer" class="table-action" aria-label="Open reference link">${icon('external-link',13)}</a>` : `<button type="button" class="table-action" data-route="study">Open in Study Studio</button>`}</article>`;
}
function renderCourseAttendanceDetail(course) {
  const records = state.data.attendanceRecords.filter(row => row.courseId === course.id).sort((a,b) => b.date.localeCompare(a.date));
  const metric = attendanceMetrics(records, getThreshold());
  return `<div class="attendance-status-card card"><h3>${escapeHTML(course.code)} attendance</h3>${renderAttendanceAlert(metric, getThreshold(), course.code)}<div class="attendance-meter"><span class="attendance-meter-ring" style="--meter-value:${metric.percent}%;--meter-color:${metric.percent < getThreshold() ? 'var(--red)' : 'var(--teal)'}"><span class="attendance-meter-inner">${metric.percent.toFixed(1)}%</span></span><span class="attendance-meter-copy"><strong>${metric.present} present of ${metric.total} sessions</strong><span>Minimum threshold: ${getThreshold()}%</span></span></div></div><div class="mobile-attendance-cards" style="margin-top:10px">${records.map(renderAttendanceLogCard).join('')}</div>`;
}

function gradeLetter(percent) {
  if (percent >= 90) return 'A'; if (percent >= 85) return 'A−'; if (percent >= 80) return 'B+'; if (percent >= 75) return 'B'; if (percent >= 70) return 'B−'; if (percent >= 65) return 'C+'; if (percent >= 60) return 'C'; if (percent >= 50) return 'D'; return 'F';
}
function assignmentStatus(assignment) { return String(assignment.status || 'pending').toLowerCase(); }
function statusLabel(status) {
  const labels = { pending: 'Pending', assigned: 'Assigned', submitted: 'Submitted', graded: 'Graded', late: 'Late', present: 'Present', absent: 'Absent', excused: 'Excused', 'in-progress': 'In Progress', 'needs-attention': 'Needs Attention', achieved: 'Achieved', learning: 'Needs Review' };
  return labels[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending');
}
function statusClass(status) {
  const allowed = ['pending','assigned','submitted','graded','late','present','absent','excused','in-progress','needs-attention','achieved','learning','instructor','ta','safe','short','warning'];
  return allowed.includes(status) ? status : 'pending';
}
function renderStatus(status) { return `<span class="status-badge ${statusClass(status)}">${escapeHTML(statusLabel(status))}</span>`; }
function renderAssignmentTable(assignments) {
  if (!assignments.length) return renderEmpty('No assignments found', 'Assignments for this course will appear here.', 'clipboard-list');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Assignment</th><th>Course</th><th>Type</th><th>Assigned</th><th>Due date</th><th>Status</th><th>Marks</th><th>Weight</th><th>Grade</th><th></th></tr></thead><tbody>${assignments.map(item => renderAssignmentTableRow(item)).join('')}</tbody></table></div><div class="assignment-cards-mobile">${assignments.map(renderAssignmentMobileCard).join('')}</div>`;
}
function renderAssignmentTableRow(item) {
  const course = getCourse(item.courseId);
  const graded = assignmentStatus(item) === 'graded' && item.obtainedMarks != null;
  const percent = graded && item.maxMarks ? item.obtainedMarks / item.maxMarks * 100 : null;
  return `<tr><td><span class="table-primary">${escapeHTML(item.title)}</span></td><td>${escapeHTML(course?.code || '—')}</td><td>${escapeHTML(item.type || 'Assignment')}</td><td>${escapeHTML(formatShortDate(item.assignedDate))}</td><td>${escapeHTML(formatDate(item.dueDate))}</td><td>${renderStatus(assignmentStatus(item))}</td><td>${graded ? `${escapeHTML(item.obtainedMarks)} / ${escapeHTML(item.maxMarks)}` : '—'}</td><td>${escapeHTML(item.weightPercent ?? 0)}%</td><td>${percent == null ? '—' : `${percent.toFixed(0)}% · ${gradeLetter(percent)}`}</td><td><button type="button" class="table-action" data-assignment-id="${escapeHTML(item.id)}">Open</button></td></tr>`;
}
function renderAssignmentMobileCard(item) {
  const course = getCourse(item.courseId);
  const graded = assignmentStatus(item) === 'graded' && item.obtainedMarks != null;
  const percent = graded && item.maxMarks ? item.obtainedMarks / item.maxMarks * 100 : null;
  return `<article class="assignment-mobile-card"><div class="assignment-mobile-top"><span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(course?.code || '')} · ${escapeHTML(item.type || 'Assignment')}</small></span>${renderStatus(assignmentStatus(item))}</div><div class="assignment-mobile-facts"><span>Assigned<strong>${escapeHTML(formatShortDate(item.assignedDate))}</strong></span><span>Due<strong>${escapeHTML(formatDate(item.dueDate))}</strong></span><span>Marks<strong>${graded ? `${escapeHTML(item.obtainedMarks)} / ${escapeHTML(item.maxMarks)}` : 'Pending'}</strong></span><span>Weight / Grade<strong>${escapeHTML(item.weightPercent ?? 0)}%${percent == null ? '' : ` · ${gradeLetter(percent)}`}</strong></span></div><button type="button" class="secondary-button" data-assignment-id="${escapeHTML(item.id)}">Open assignment ${icon('arrow-right',14)}</button></article>`;
}
function renderGrades() {
  const graded = state.data.assignments.filter(item => assignmentStatus(item) === 'graded' && item.obtainedMarks != null);
  const pendingCount = state.data.assignments.length - graded.length;
  const avg = graded.length ? graded.reduce((sum,item) => sum + (item.obtainedMarks / Math.max(1,item.maxMarks) * 100),0) / graded.length : 0;
  const filtered = state.data.assignments.filter(item => {
    const courseMatch = state.gradeCourse === 'all' || item.courseId === state.gradeCourse;
    const status = assignmentStatus(item);
    const statusMatch = state.gradeStatus === 'all' || (state.gradeStatus === 'pending' ? ['pending','assigned'].includes(status) : status === state.gradeStatus);
    return courseMatch && statusMatch;
  }).sort((a,b) => parseDate(a.dueDate) - parseDate(b.dueDate));
  return `${renderPageHeader('Grades & Assignments', 'Track your coursework, returned marks, and upcoming deadlines.')}
    <div class="kpi-grid"><article class="kpi-card"><span class="kpi-icon purple">${icon('trophy',19)}</span><span class="kpi-copy"><small>Current CGPA</small><strong>${state.profile.cgpa == null ? '—' : Number(state.profile.cgpa).toFixed(2)}</strong></span></article><article class="kpi-card"><span class="kpi-icon">${icon('chart-column',19)}</span><span class="kpi-copy"><small>Term GPA</small><strong>${state.profile.termGpa == null ? '—' : Number(state.profile.termGpa).toFixed(2)}</strong></span></article><article class="kpi-card"><span class="kpi-icon teal">${icon('file-check',19)}</span><span class="kpi-copy"><small>Graded / Pending</small><strong>${graded.length} / ${pendingCount}</strong></span></article><article class="kpi-card"><span class="kpi-icon amber">${icon('target',19)}</span><span class="kpi-copy"><small>Average score</small><strong>${graded.length ? `${avg.toFixed(1)}%` : '—'}</strong></span></article></div>
    <div class="toolbar-row"><label class="field-label" style="margin:0">Filter:</label><select class="control-select" data-filter="grade-course" aria-label="Filter grades by course"><option value="all">All courses</option>${state.data.courses.map(course => `<option value="${escapeHTML(course.id)}" ${state.gradeCourse === course.id ? 'selected' : ''}>${escapeHTML(course.code)}</option>`).join('')}</select><select class="control-select" data-filter="grade-status" aria-label="Filter assignments by status"><option value="all" ${state.gradeStatus==='all'?'selected':''}>All statuses</option><option value="pending" ${state.gradeStatus==='pending'?'selected':''}>Assigned / Pending</option><option value="submitted" ${state.gradeStatus==='submitted'?'selected':''}>Submitted</option><option value="graded" ${state.gradeStatus==='graded'?'selected':''}>Graded</option><option value="late" ${state.gradeStatus==='late'?'selected':''}>Late</option></select></div>
    <div class="grade-results">${renderAssignmentTable(filtered)}</div>`;
}

function attendanceMetrics(records, threshold = ATTENDANCE_FALLBACK_THRESHOLD) {
  const counts = { present: 0, absent: 0, late: 0, excused: 0 };
  records.forEach(row => { if (Object.prototype.hasOwnProperty.call(counts, row.status)) counts[row.status] += 1; });
  const total = records.length;
  const present = counts.present;
  const percent = total ? present / total * 100 : 0;
  const projected = total + 1 ? present / (total + 1) * 100 : 0;
  const thresholdFraction = Math.min(.999999, Math.max(.01, Number(threshold) / 100));
  const safeSkips = total ? Math.max(0, Math.floor(present / thresholdFraction - total + 1e-9)) : 0;
  const recoveryClasses = total && percent < threshold ? Math.ceil(Math.max(0, (thresholdFraction * total - present) / (1 - thresholdFraction))) : 0;
  return { total, present, percent, projected, safeSkips, recoveryClasses, counts };
}
function renderAttendanceAlert(metric, threshold, courseCode = '') {
  if (!metric.total) return `<div class="attendance-alert neutral"><span>${icon('info',18)}</span><div><strong>No attendance sessions recorded</strong><p>Attendance calculations begin once sessions are entered. Current threshold: ${threshold}%.</p></div></div>`;
  if (metric.percent < threshold) return `<div class="attendance-alert danger"><span>${icon('alert-triangle',18)}</span><div><strong>Short-attendance alert${courseCode ? ` · ${escapeHTML(courseCode)}` : ''} — ${metric.percent.toFixed(1)}% is below ${threshold}%</strong><p>You are below the required threshold. At least <strong>${metric.recoveryClasses}</strong> consecutive present class${metric.recoveryClasses === 1 ? '' : 'es'} are required to recover under the attendance formula. Please contact your course instructor if you need support.</p></div></div>`;
  if (metric.projected < threshold) return `<div class="attendance-alert warning"><span>${icon('alert-triangle',18)}</span><div><strong>Warning: the next missed class puts you below ${threshold}%${courseCode ? ` · ${escapeHTML(courseCode)}` : ''}</strong><p>Skipping the next class would move attendance from ${metric.percent.toFixed(1)}% to ${metric.projected.toFixed(1)}%. You will be shortlisted if you fall below the minimum threshold.</p></div></div>`;
  return `<div class="attendance-alert safe"><span>${icon('circle-check',18)}</span><div><strong>Attendance is currently safe${courseCode ? ` · ${escapeHTML(courseCode)}` : ''}</strong><p>${metric.percent.toFixed(1)}% attendance. You can miss ${metric.safeSkips} more class${metric.safeSkips === 1 ? '' : 'es'} before falling below the ${threshold}% threshold; skipping the next class projects ${metric.projected.toFixed(1)}%.</p></div></div>`;
}
function renderAttendance() {
  const threshold = getThreshold();
  const recordsForChart = state.attendanceCourse === 'all' ? state.data.attendanceRecords : state.data.attendanceRecords.filter(row => row.courseId === state.attendanceCourse);
  const metric = attendanceMetrics(recordsForChart, threshold);
  const courseMetrics = state.data.courses.map(course => ({ course, metric: attendanceMetrics(state.data.attendanceRecords.filter(row => row.courseId === course.id), threshold) }));
  const courseRisks = courseMetrics.filter(row => row.metric.total && row.metric.percent < threshold).sort((a,b) => a.metric.percent - b.metric.percent);
  const courseSkipRisks = courseMetrics.filter(row => row.metric.total && row.metric.percent >= threshold && row.metric.projected < threshold).sort((a,b) => a.metric.percent - b.metric.percent);
  let alertMarkup = state.attendanceCourse === 'all' && courseRisks.length
    ? renderAttendanceAlert(courseRisks[0].metric, threshold, courseRisks[0].course.code)
    : renderAttendanceAlert(metric, threshold, state.attendanceCourse === 'all' ? '' : (getCourse(state.attendanceCourse)?.code || ''));
  const skipRiskMarkup = state.attendanceCourse === 'all' && courseSkipRisks.length ? renderAttendanceAlert(courseSkipRisks[0].metric, threshold, courseSkipRisks[0].course.code) : '';
  const watchRows = [...courseRisks, ...courseSkipRisks];
  const watchlist = watchRows.length ? `<div class="watchlist" aria-label="Courses needing attendance attention">${watchRows.map(row => `<button type="button" data-action="select-attendance-course" data-course-id="${escapeHTML(row.course.id)}">${escapeHTML(row.course.code)} · ${row.metric.percent.toFixed(1)}% · ${row.metric.percent < threshold ? 'Short' : 'Skip risk'}</button>`).join('')}</div>` : '';
  const counts = metric.counts;
  let records = state.attendanceCourse === 'all' ? [...state.data.attendanceRecords] : state.data.attendanceRecords.filter(row => row.courseId === state.attendanceCourse);
  if (state.attendanceStatus !== 'all') records = records.filter(row => row.status === state.attendanceStatus);
  records.sort((a,b) => state.attendanceSort === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  return `${renderPageHeader('Attendance', 'Monitor attendance, review the dated class log, and keep above the required threshold.')}
    <div class="toolbar-row"><select class="control-select" data-filter="attendance-course" aria-label="Filter attendance by course"><option value="all" ${state.attendanceCourse==='all'?'selected':''}>All courses</option>${state.data.courses.map(course => `<option value="${escapeHTML(course.id)}" ${state.attendanceCourse===course.id?'selected':''}>${escapeHTML(course.code)} · ${escapeHTML(course.title)}</option>`).join('')}</select><span class="soft-badge">Minimum attendance: ${threshold}%</span></div>
    ${alertMarkup}${skipRiskMarkup}
    <div class="attendance-summary-grid"><section class="card attendance-chart-card"><div class="chart-title-row"><h3>Attendance breakdown</h3><span class="soft-badge">${metric.total} sessions</span></div><div class="chart-content"><div class="chart-canvas-wrap"><canvas id="attendanceChart" role="img" aria-label="Attendance breakdown doughnut chart"></canvas></div><div class="chart-legend">${[['Present','var(--teal)',counts.present],['Absent','var(--red)',counts.absent],['Late','var(--amber)',counts.late],['Excused','var(--accent-primary)',counts.excused]].map(([label,color,value]) => `<div class="legend-row"><span class="legend-name"><i class="legend-dot" style="--legend-color:${color}"></i>${label}</span><strong>${value}</strong></div>`).join('')}</div></div></section>
      <section class="card attendance-status-card"><h3>Attendance safety check</h3><div class="attendance-meter"><span class="attendance-meter-ring" style="--meter-value:${metric.percent}%;--meter-color:${metric.percent < threshold ? 'var(--red)' : 'var(--teal)'}"><span class="attendance-meter-inner">${metric.percent.toFixed(1)}%</span></span><span class="attendance-meter-copy"><strong>${metric.present} present · ${metric.total} total classes</strong><span>Projected after skipping one class: ${metric.projected.toFixed(1)}%</span></span></div><div class="attendance-formula"><div><small>Safe skips remaining</small><strong>${metric.total ? metric.safeSkips : '—'}</strong></div><div><small>Classes to recover</small><strong>${metric.percent < threshold ? metric.recoveryClasses : 'Not needed'}</strong></div><div><small>Minimum required</small><strong>${threshold}%</strong></div></div>${watchlist}</section></div>
    <section><div class="section-heading"><h2 class="section-title"><span>${icon('calendar-days',18)}</span>Attendance history</h2><div class="attendance-log-controls"><select class="control-select" data-filter="attendance-status" aria-label="Filter attendance by status"><option value="all">All statuses</option>${['present','absent','late','excused'].map(status => `<option value="${status}" ${state.attendanceStatus===status?'selected':''}>${statusLabel(status)}</option>`).join('')}</select><select class="control-select" data-filter="attendance-sort" aria-label="Sort attendance dates"><option value="newest" ${state.attendanceSort==='newest'?'selected':''}>Newest first</option><option value="oldest" ${state.attendanceSort==='oldest'?'selected':''}>Oldest first</option></select></div></div>
      ${renderAttendanceLog(records)}</section>`;
}
function renderAttendanceLog(records) {
  if (!records.length) return renderEmpty('No attendance records', 'There are no class sessions matching these filters.', 'calendar-check');
  const table = `<div class="table-wrap attendance-log-table"><table class="data-table"><thead><tr><th>Date</th><th>Day</th><th>Course</th><th>Session / Topic</th><th>Time</th><th>Status</th></tr></thead><tbody>${records.map(row => `<tr><td>${escapeHTML(formatDate(row.date))}</td><td>${escapeHTML(row.day || new Intl.DateTimeFormat('en-US',{weekday:'long'}).format(parseDate(row.date)))}</td><td>${escapeHTML(getCourse(row.courseId)?.code || '—')}</td><td>${escapeHTML(row.topic || 'Class session')}</td><td>${escapeHTML(row.time || '—')}</td><td>${renderStatus(row.status)}</td></tr>`).join('')}</tbody></table></div>`;
  return `${table}<div class="mobile-attendance-cards">${records.map(renderAttendanceLogCard).join('')}</div>`;
}
function renderAttendanceLogCard(row) {
  const course = getCourse(row.courseId);
  return `<article class="attendance-log-card"><div><strong>${escapeHTML(course?.code || 'Course')} · ${escapeHTML(row.topic || 'Class session')}</strong><span>${escapeHTML(formatDate(row.date))} · ${escapeHTML(row.day || new Intl.DateTimeFormat('en-US',{weekday:'long'}).format(parseDate(row.date)))}</span></div>${renderStatus(row.status)}<small>${escapeHTML(row.time || 'Time not recorded')}</small></article>`;
}
function drawAttendanceChart() {
  if (state.chartInstance) { state.chartInstance.destroy(); state.chartInstance = null; }
  const canvas = document.getElementById('attendanceChart');
  if (!canvas || !window.Chart) return;
  const rows = state.attendanceCourse === 'all' ? state.data.attendanceRecords : state.data.attendanceRecords.filter(row => row.courseId === state.attendanceCourse);
  const metric = attendanceMetrics(rows, getThreshold());
  const themeStyles = window.getComputedStyle(document.documentElement);
  const themeColor = (name, fallback) => themeStyles.getPropertyValue(name).trim() || fallback;
  const headingColor = themeColor('--text-heading', '#1E1B4B');
  const bodyColor = themeColor('--text-body', '#1E293B');
  const mutedColor = themeColor('--text-muted', '#64748B');
  const borderColor = themeColor('--border-subtle', '#ECEEF6');
  const chartColors = [
    themeColor('--teal', '#0D9488'), themeColor('--red', '#DC2626'),
    themeColor('--amber', '#D97706'), themeColor('--accent-primary', '#3F37A8')
  ];
  const centerPlugin = {
    id: 'ituCenterText',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;
      const x = (chartArea.left + chartArea.right) / 2;
      const y = (chartArea.top + chartArea.bottom) / 2;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = headingColor; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${metric.percent.toFixed(1)}%`, x, y - 3);
      ctx.fillStyle = mutedColor; ctx.font = '500 9px Inter, sans-serif';
      ctx.fillText('present', x, y + 14); ctx.restore();
    }
  };
  state.chartInstance = new window.Chart(canvas, {
    type: 'doughnut',
    data: { labels: ['Present','Absent','Late','Excused'], datasets: [{ data: [metric.counts.present, metric.counts.absent, metric.counts.late, metric.counts.excused], backgroundColor: chartColors, borderColor, borderWidth: 1, hoverOffset: 4 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '74%', color: bodyColor, plugins: { legend: { display: false, labels: { color: bodyColor } }, tooltip: { backgroundColor: themeColor('--bg-card', '#FFFFFF'), titleColor: headingColor, bodyColor, borderColor, borderWidth: 1, callbacks: { label: context => ` ${context.label}: ${context.raw}` } } } },
    plugins: [centerPlugin]
  });
}

function getCloProgress(clo) {
  if (clo.progress != null) {
    const progress = Math.max(0, Math.min(100, Number(clo.progress) || 0));
    return { ...clo, progress, status: progress >= Number(clo.targetPercent || 60) ? 'achieved' : progress > 0 ? (progress < 35 ? 'needs-attention' : 'in-progress') : 'pending' };
  }
  const mapped = (clo.assessments || []).map(mapping => {
    const assignment = getAssignment(mapping.assignment_id || mapping.assignmentId);
    if (!assignment || assignment.obtainedMarks == null || !assignment.maxMarks) return null;
    return { score: assignment.obtainedMarks / assignment.maxMarks * 100, weight: Number(mapping.weight_percent || 1) };
  }).filter(Boolean);
  const denominator = mapped.reduce((sum,item) => sum + item.weight, 0);
  const progress = denominator ? mapped.reduce((sum,item) => sum + item.score * item.weight, 0) / denominator : 0;
  const target = Number(clo.targetPercent || 60);
  return { ...clo, progress: Math.round(progress), status: progress >= target ? 'achieved' : progress > 0 ? (progress < 35 ? 'needs-attention' : 'in-progress') : 'pending' };
}
function renderCLOs() {
  const all = state.data.clos.map(getCloProgress);
  const achieved = all.filter(row => row.status === 'achieved').length;
  const counts = { 'in-progress': all.filter(row => row.status === 'in-progress').length, 'needs-attention': all.filter(row => row.status === 'needs-attention').length, pending: all.filter(row => row.status === 'pending').length };
  const courses = state.cloCourse === 'all' ? state.data.courses : state.data.courses.filter(course => course.id === state.cloCourse);
  return `${renderPageHeader('Course Learning Outcomes', 'See how your assessment results map to each course learning outcome.')}
    <section class="clo-overview"><div class="clo-overview-top"><div><h2>${achieved} / ${all.length} CLOs Achieved</h2><p>Overall course learning outcome completion</p></div><span class="clo-percent">${all.length ? Math.round(achieved / all.length * 100) : 0}%</span></div><div class="progress-line"><span style="width:${all.length ? achieved / all.length * 100 : 0}%"></span></div><div class="clo-breakdown"><span class="status-badge achieved">Achieved ≥ 60% · ${achieved}</span><span class="status-badge in-progress">In Progress · ${counts['in-progress']}</span><span class="status-badge needs-attention">Needs Attention · ${counts['needs-attention']}</span><span class="status-badge pending">Pending · ${counts.pending}</span></div></section>
    <div class="toolbar-row"><select class="control-select" data-filter="clo-course" aria-label="Filter CLOs by course"><option value="all">All courses</option>${state.data.courses.map(course => `<option value="${escapeHTML(course.id)}" ${state.cloCourse===course.id?'selected':''}>${escapeHTML(course.code)}</option>`).join('')}</select></div>
    <div id="cloCourseList">${courses.map(renderCloCourseCard).join('') || renderEmpty('No CLO data', 'Course outcomes appear when the instructor publishes them.', 'target')}</div>`;
}
function renderCloCourseCard(course) {
  const clos = state.data.clos.filter(row => row.courseId === course.id).map(getCloProgress);
  if (!clos.length) return '';
  const count = clos.filter(row => row.status === 'achieved').length;
  return `<article class="clo-course-card"><div class="clo-course-head"><div class="clo-course-title"><span class="course-icon small ${escapeHTML(course.colorToken || 'indigo')}">${icon(course.iconName || 'book-open',18)}</span><span><strong>${escapeHTML(course.code)}</strong><span>${escapeHTML(course.title)}</span></span></div><span class="soft-badge">${count}/${clos.length} achieved</span></div><div class="clo-list">${clos.map(clo => `<div class="clo-row"><div class="clo-ident"><strong>${escapeHTML(clo.code)}</strong><span>${escapeHTML(clo.description)}</span></div><div><div class="clo-progress-value"><span>Progress</span><strong>${clo.progress}%</strong></div><div class="progress-line ${clo.status==='achieved'?'teal':''}"><span style="width:${clo.progress}%"></span></div></div><span class="bloom-tag">${escapeHTML(clo.bloomLevel || 'Apply')}</span><div class="assessment-chips">${(clo.assessmentIds || []).map(id => { const assignment = getAssignment(id); return assignment ? `<button type="button" class="assessment-chip" data-assignment-id="${escapeHTML(assignment.id)}">${escapeHTML(assignment.title)}</button>` : ''; }).join('') || `<span class="inline-hint">No mapped assessment yet</span>`}</div></div>`).join('')}</div></article>`;
}

function renderDirectory() {
  const filtered = state.data.staff.filter(person => (state.staffCourse === 'all' || person.courseId === state.staffCourse) && (state.staffRole === 'all' || person.role === state.staffRole));
  const courses = state.staffCourse === 'all' ? state.data.courses : state.data.courses.filter(course => course.id === state.staffCourse);
  const content = courses.map(course => {
    const people = filtered.filter(person => person.courseId === course.id);
    if (!people.length) return '';
    return `<section class="staff-group"><h2 class="staff-group-title"><span class="course-icon small ${escapeHTML(course.colorToken || 'indigo')}">${icon(course.iconName || 'book-open',17)}</span>${escapeHTML(course.code)} · ${escapeHTML(course.title)}</h2><div class="staff-grid">${people.map(renderStaffCard).join('')}</div></section>`;
  }).join('');
  return `${renderPageHeader('Instructors & TAs', 'Find your course team, office hours, and contact details.')}
    <div class="toolbar-row"><select class="control-select" data-filter="staff-course" aria-label="Filter staff by course"><option value="all">All courses</option>${state.data.courses.map(course => `<option value="${escapeHTML(course.id)}" ${state.staffCourse===course.id?'selected':''}>${escapeHTML(course.code)}</option>`).join('')}</select><select class="control-select" data-filter="staff-role" aria-label="Filter staff by role"><option value="all">All roles</option><option value="instructor" ${state.staffRole==='instructor'?'selected':''}>Instructors</option><option value="ta" ${state.staffRole==='ta'?'selected':''}>Teaching assistants</option></select></div>
    <div id="staffGroups">${content || renderEmpty('No staff match these filters', 'Choose another course or role to see the teaching team.', 'users-round')}</div>`;
}
function renderStaffCard(person) {
  return `<article class="staff-card"><span class="staff-avatar">${escapeHTML(initials(person.name))}</span><div class="staff-main"><div class="staff-name-line"><strong>${escapeHTML(person.name)}</strong><span class="role-badge status-badge ${person.role==='ta'?'ta':'instructor'}">${person.role === 'ta' ? 'TA' : 'Instructor'}</span></div><div class="staff-details"><span>${icon('award',12)}${escapeHTML(person.designation || (person.role === 'ta' ? 'Teaching Assistant' : 'Course Instructor'))}</span><span>${icon('map-pin',12)}${escapeHTML(person.office || 'Office details not listed')}</span><span>${icon('clock-3',12)}${escapeHTML(person.officeHours || 'By appointment')}</span><span>${icon('book-open',12)}${escapeHTML(getCourse(person.courseId)?.code || '')}${person.labSection ? ` · ${escapeHTML(person.labSection)}` : ''}</span></div><div class="staff-actions"><a href="mailto:${escapeHTML(person.email)}">${icon('mail',12)} Email</a><button type="button" data-action="copy-email" data-email="${escapeHTML(person.email)}">${icon('copy',12)} Copy Email</button></div></div></article>`;
}

function renderStudy() {
  const selectedCourse = state.sourceCourse;
  const sourceRows = state.data.sources.filter(source => selectedCourse === 'all' || source.courseId === selectedCourse);
  const instructorSources = sourceRows.filter(source => source.sourceScope === 'instructor');
  const mySources = sourceRows.filter(source => source.sourceScope === 'student' && source.ownerId === (state.authUser?.id || DEMO_PROFILE.id) || DEMO_MODE && source.sourceScope === 'student');
  const tabs = [['quiz','Quiz'],['flashcards','Flashcards'],['summary','Summary'],['history','Attempt History']];
  return `${renderPageHeader('Quiz & Flashcards', 'A focused study workspace grounded in course materials and your own sources.')}
    <div class="study-layout"><aside class="sources-panel"><div class="sources-panel-head"><div><h2>Study sources</h2><p>Select the material to use in your study deck.</p></div><button type="button" class="icon-button" aria-label="Add a source" title="Add a source" data-action="add-source">${icon('plus',17)}</button></div>
      <div class="toolbar-row" style="margin-bottom:7px"><select class="control-select" style="width:100%" data-filter="source-course" aria-label="Filter sources by course"><option value="all">All courses</option>${state.data.courses.map(course => `<option value="${escapeHTML(course.id)}" ${selectedCourse===course.id?'selected':''}>${escapeHTML(course.code)}</option>`).join('')}</select></div>
      <div class="source-group"><div class="source-group-title"><span>Instructor sources</span><span class="source-readonly">${icon('lock',11)} Read-only</span></div><div class="source-list">${instructorSources.map(renderStudySource).join('') || `<span class="inline-hint">No instructor sources for this filter.</span>`}</div></div>
      <div class="source-group"><div class="source-group-title"><span>My added sources</span><span>${mySources.length}</span></div><div class="source-list">${mySources.map(renderStudySource).join('') || `<span class="inline-hint">Add notes, a link, or a file to personalise your deck.</span>`}</div></div>
    </aside><section class="study-studio"><div class="study-studio-head"><div><h2>Study Studio</h2><p>Local, deterministic generation · Source citations included</p></div><span class="soft-badge">${state.selectedSourceIds.length} selected</span></div><div class="study-tabs" role="tablist">${tabs.map(([key,label]) => `<button type="button" class="tab-button ${state.studyTab===key?'active':''}" role="tab" aria-selected="${state.studyTab===key}" data-study-tab="${key}">${escapeHTML(label)}</button>`).join('')}</div>${renderStudyPane()}</section></div>`;
}
function renderStudySource(source) {
  const selected = state.selectedSourceIds.includes(source.id);
  const owned = source.sourceScope === 'student' && (DEMO_MODE || source.ownerId === state.authUser?.id);
  const typeIcon = source.sourceType === 'pdf' ? 'file-text' : source.sourceType === 'link' ? 'link' : source.sourceType === 'text' ? 'notebook-pen' : 'book-open';
  const course = getCourse(source.courseId);
  return `<div class="source-item"><input type="checkbox" data-source-select="${escapeHTML(source.id)}" ${selected?'checked':''} aria-label="Select ${escapeHTML(source.title)}"><span class="source-type-icon">${icon(typeIcon,15)}</span><span class="source-item-copy"><strong>${escapeHTML(source.title)}</strong><span>${escapeHTML(course?.code || '')} · ${escapeHTML(source.sourceType.toUpperCase())}</span></span>${owned ? `<button type="button" class="source-delete" data-action="delete-source" data-source-id="${escapeHTML(source.id)}" aria-label="Delete ${escapeHTML(source.title)}">${icon('trash',14)}</button>` : `<span class="source-readonly" aria-label="Read-only">${icon('lock',11)}</span>`}</div>`;
}
function renderStudyPane() {
  if (state.studyTab === 'quiz') return renderQuizPane();
  if (state.studyTab === 'flashcards') return renderFlashcardsPane();
  if (state.studyTab === 'summary') return renderSummaryPane();
  return renderHistoryPane();
}
function selectedSources() { return state.data.sources.filter(source => state.selectedSourceIds.includes(source.id)); }
function renderNoStudySources() { return `<div class="empty-state"><span class="empty-icon">${icon('book-open',21)}</span><strong>Select at least one source</strong><p>Choose instructor material or add your own notes to generate a grounded study deck.</p></div>`; }
function renderQuizPane() {
  if (!state.selectedSourceIds.length || !selectedSources().length) return renderNoStudySources();
  if (!state.quizStarted) return `<div class="study-controls"><div class="study-control"><label for="quizCount">Questions (3–10)</label><input id="quizCount" type="number" min="3" max="10" value="${state.quizCount}" class="control-input" data-filter="quiz-count"></div><div class="study-control"><label for="quizDifficulty">Difficulty</label><select id="quizDifficulty" data-filter="quiz-difficulty"><option value="easy" ${state.quizDifficulty==='easy'?'selected':''}>Easy</option><option value="medium" ${state.quizDifficulty==='medium'?'selected':''}>Medium</option><option value="hard" ${state.quizDifficulty==='hard'?'selected':''}>Hard</option></select></div><div class="study-control"><label for="quizType">Question type</label><select id="quizType" data-filter="quiz-type"><option value="mcq" ${state.quizType==='mcq'?'selected':''}>Multiple choice</option><option value="truefalse" ${state.quizType==='truefalse'?'selected':''}>True / False</option></select></div><button class="primary-button" type="button" data-action="generate-quiz">${icon('sparkles',15)} Generate Quiz</button></div><div class="quiz-question-card"><h3 class="utility-card-title">Grounded practice quiz</h3><p class="syllabus-copy">Questions are built from the actual sentences and definitions in the selected source text. Each question includes a source citation; results are saved to your study history.</p><span class="soft-badge">${state.selectedSourceIds.length} source${state.selectedSourceIds.length===1?'':'s'} selected</span></div>`;
  if (state.quizFinished) {
    return `<div class="quiz-score-panel"><span class="kpi-icon teal" style="margin:0 auto 10px">${icon('trophy',21)}</span><strong>${state.quizScore?.percent ?? 0}%</strong><span>${state.quizScore?.correct ?? 0} correct out of ${state.quizScore?.total ?? 0} questions</span><p class="inline-hint">Attempt saved to your history${DEMO_MODE ? ' for this preview session' : ''}.</p><button type="button" class="primary-button" data-action="new-quiz">${icon('rotate-ccw',14)} Start another quiz</button></div>`;
  }
  const question = state.quizQuestions[state.quizIndex];
  if (!question) return renderNoStudySources();
  const selectedIndex = state.quizAnswers[state.quizIndex];
  const answered = selectedIndex !== undefined && selectedIndex !== null;
  const optionLabels = state.quizType === 'truefalse' ? ['True','False'] : ['A','B','C','D'];
  return `${state.quizQuestions.length < state.quizCount ? `<div class="auth-alert info">Only ${state.quizQuestions.length} distinct source-grounded question${state.quizQuestions.length===1?' is':'s are'} available from the selected material.</div>` : ''}<article class="quiz-question-card"><div class="quiz-progress-line"><span>Question ${state.quizIndex + 1} of ${state.quizQuestions.length} · ${escapeHTML(state.quizDifficulty)} difficulty</span><span>${Math.round((state.quizIndex + 1) / state.quizQuestions.length * 100)}%</span></div><div class="progress-line" style="margin-bottom:14px"><span style="width:${(state.quizIndex + 1) / state.quizQuestions.length * 100}%"></span></div><h3 class="quiz-question">${escapeHTML(question.prompt)}</h3><div class="quiz-options">${question.options.map((option,index) => { const correct = index === question.correctIndex; const chosen = index === selectedIndex; const cls = answered && correct ? 'correct' : answered && chosen && !correct ? 'incorrect' : ''; return `<button type="button" class="quiz-option ${cls}" data-action="answer-option" data-option-index="${index}" ${answered?'disabled':''}><span class="option-letter">${escapeHTML(optionLabels[index] || String(index + 1))}</span><span>${escapeHTML(option)}</span></button>`; }).join('')}</div>${answered ? `<div class="quiz-feedback ${selectedIndex === question.correctIndex?'good':'bad'}">${selectedIndex === question.correctIndex ? 'Correct — well done.' : `Not quite. The correct answer is: ${escapeHTML(question.options[question.correctIndex])}`}<div class="quiz-citation">${icon('book-open',12)} Source: ${escapeHTML(question.sourceTitle)}</div></div>` : ''}<div class="quiz-footer"><button type="button" class="quiet-button" data-action="cancel-quiz">Exit quiz</button>${answered ? `<button type="button" class="primary-button" data-action="next-question">${state.quizIndex + 1 >= state.quizQuestions.length ? 'Finish quiz' : 'Next question'} ${icon('arrow-right',14)}</button>` : `<span class="inline-hint">Choose one answer to continue.</span>`}</div></article>`;
}
function renderFlashcardsPane() {
  if (!state.selectedSourceIds.length || !selectedSources().length) return renderNoStudySources();
  ensureFlashcardDeck();
  if (!state.flashcards.length) return renderEmpty('No study facts found', 'Add or select source text with key terms or full sentences.', 'brain');
  const card = state.flashcards[state.flashcardIndex];
  const progress = getFlashcardStatus(card);
  return `<div class="flashcard-stage"><article class="flashcard ${state.flashcardFlipped?'flipped':''}" role="button" tabindex="0" aria-label="Flashcard. Press Space to flip." data-action="flip-card"><div class="flashcard-face front"><small>Question · ${state.flashcardIndex + 1} of ${state.flashcards.length}</small><strong>${escapeHTML(card.front)}</strong><span>Tap or press Space to reveal</span></div><div class="flashcard-face back"><small>Answer</small><strong>${escapeHTML(card.back)}</strong><span>Source: ${escapeHTML(card.sourceTitle)}</span></div></article></div><div class="flashcard-controls"><button type="button" class="secondary-button" data-action="previous-card" aria-label="Previous card">${icon('chevron-left',15)}</button><span class="soft-badge">${state.flashcardIndex + 1} / ${state.flashcards.length}</span><button type="button" class="secondary-button" data-action="next-card" aria-label="Next card">${icon('chevron-right',15)}</button><button type="button" class="secondary-button" data-action="shuffle-cards">${icon('shuffle',14)} ${state.flashcardShuffle?'Shuffled':'Shuffle'}</button></div><div class="flashcard-confidence"><button type="button" class="secondary-button" data-action="flashcard-confidence" data-confidence="learning">${icon('rotate-ccw',13)} Needs Review</button><button type="button" class="primary-button" data-action="flashcard-confidence" data-confidence="mastered">${icon('check',13)} Mastered</button></div><p class="inline-hint" style="text-align:center">Current card: ${progress === 'mastered' ? 'Mastered' : 'Needs Review'} · Use ← / → to navigate</p>`;
}
function renderSummaryPane() {
  const sources = selectedSources();
  if (!sources.length) return renderNoStudySources();
  const bullets = [];
  const terms = [];
  sources.forEach(source => {
    const sentences = splitSentences(source.contentText || '').slice(0, 4);
    sentences.forEach(sentence => bullets.push({ sentence, title: source.title }));
    sourceFacts(source).slice(0, 5).forEach(fact => terms.push(fact.term));
  });
  return `<div class="quiz-question-card"><h3 class="utility-card-title">${icon('sparkles',16)} Quick source summary</h3><p class="inline-hint">Takeaways extracted locally from ${sources.length} selected source${sources.length===1?'':'s'}.</p><ul class="summary-list">${bullets.slice(0,12).map(item => `<li>${escapeHTML(item.sentence)} <span class="quiz-citation">${icon('book-open',11)} ${escapeHTML(item.title)}</span></li>`).join('') || '<li>No readable text found in the selected sources.</li>'}</ul><h4 class="field-label">Key terms</h4><div class="summary-terms">${[...new Set(terms)].slice(0,18).map(term => `<span class="summary-term">${escapeHTML(term)}</span>`).join('') || '<span class="inline-hint">No key terms detected.</span>'}</div></div>`;
}
function renderHistoryPane() {
  const history = [...state.data.quizAttempts].sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  if (!history.length) return renderEmpty('No quiz attempts yet', 'Complete a source-grounded quiz to see scores and citations here.', 'chart-column');
  return `<div class="study-history-list">${history.map(attempt => `<article class="study-history-row"><span><strong>${escapeHTML(attempt.details?.title || 'Study quiz')} · ${escapeHTML(attempt.totalQuestions)} questions</strong><small>${escapeHTML(formatDateTime(attempt.createdAt))} · ${escapeHTML(attempt.sourceIds?.length || 0)} source${attempt.sourceIds?.length===1?'':'s'}</small></span><span class="soft-badge">${escapeHTML(attempt.correctAnswers)}/${escapeHTML(attempt.totalQuestions)} · ${escapeHTML(Number(attempt.scorePercent || 0).toFixed(0))}%</span></article>`).join('')}</div>`;
}
function splitSentences(text) {
  return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z0-9])/u).map(sentence => sentence.trim()).filter(sentence => sentence.length > 25);
}
function sourceFacts(source) {
  const facts = [];
  const sentences = splitSentences(source.contentText || '');
  const patterns = /^(?:the\s+)?(.{2,90}?)\s+(is|are|means|refers to|describes|measures|represents|follows|forms when|provides|identifies|executes|connects|gives|uses|donates|accepts|occurs|maps|stores|transforms|increases)\s+(.{8,})$/i;
  sentences.forEach((sentence, index) => {
    const normalized = sentence.replace(/[“”]/g, '"');
    const match = normalized.match(patterns);
    if (match) {
      const term = match[1].replace(/^(a|an|the)\s+/i, '').trim();
      const verb = match[2].toLowerCase();
      const tail = match[3].replace(/[.!?]$/, '').trim();
      facts.push({ term, verb, answer: `${verb} ${tail}`, sentence, sourceId: source.id, sourceTitle: source.title, key: `${source.id}:${index}:${term.toLowerCase()}` });
    } else if (normalized.includes(':')) {
      const [left, ...rest] = normalized.split(':');
      if (left.trim().length < 80 && rest.join(':').trim().length > 15) facts.push({ term: left.trim(), verb: 'means', answer: rest.join(':').trim().replace(/[.!?]$/, ''), sentence, sourceId: source.id, sourceTitle: source.title, key: `${source.id}:${index}:${left.trim().toLowerCase()}` });
    } else {
      facts.push({ term: `Key idea ${facts.length + 1}`, verb: 'states that', answer: normalized.replace(/[.!?]$/, ''), sentence, sourceId: source.id, sourceTitle: source.title, key: `${source.id}:${index}:idea` });
    }
  });
  return facts;
}
// Future Edge Function adapter. Configure the Supabase function server-side (e.g. Gemini) and keep
// provider keys in Edge Function secrets. The local parser below remains the default and works offline.
async function generateWithAI(payload) {
  if (!SUPABASE_CONFIG.USE_EDGE_FUNCTION_FOR_STUDY || !supabaseClient) return null;
  const { data, error } = await supabaseClient.functions.invoke('generate-study-content', { body: payload });
  if (error) throw error;
  return data;
}
function buildQuizQuestions() {
  const sources = selectedSources();
  const allFacts = sources.flatMap(source => sourceFacts(source).map(fact => ({ ...fact, sourceTitle: source.title })));
  const uniqueFacts = allFacts.filter((fact, index, arr) => arr.findIndex(item => item.key === fact.key) === index);
  const wanted = Math.min(10, Math.max(3, Number(state.quizCount) || 5));
  const chosen = uniqueFacts.slice(0, wanted);
  return chosen.map((fact, index) => {
    if (state.quizType === 'truefalse') {
      const makeFalse = index % 2 === 1 && uniqueFacts.length > 1;
      const other = uniqueFacts[(index + 1) % uniqueFacts.length];
      const statement = makeFalse ? `${fact.term} ${other.answer}.` : fact.sentence;
      return { prompt: `True or false: ${statement}`, options: ['True','False'], correctIndex: makeFalse ? 1 : 0, sourceTitle: fact.sourceTitle, sourceId: fact.sourceId, key: fact.key };
    }
    const distractors = uniqueFacts.filter(item => item.key !== fact.key).map(item => item.answer).filter(answer => answer !== fact.answer);
    const options = [fact.answer, ...distractors.slice(0, 3)];
    const fallbackOptions = ['is the primary definition stated in the source.', 'describes a different concept from the material.', 'is not described in the selected source.'];
    while (options.length < 4) options.push(fallbackOptions[options.length - 1]);
    const rotateBy = (index * 3 + (state.quizDifficulty === 'hard' ? 1 : 0)) % options.length;
    const rotated = [...options.slice(rotateBy), ...options.slice(0, rotateBy)];
    const prompt = state.quizDifficulty === 'easy'
      ? `What does ${fact.term} mean in “${fact.sourceTitle}”?`
      : state.quizDifficulty === 'hard'
        ? `Which definition most accurately characterizes ${fact.term}, based on “${fact.sourceTitle}”?`
        : `According to “${fact.sourceTitle}”, what best describes ${fact.term}?`;
    return { prompt, options: rotated, correctIndex: rotated.indexOf(fact.answer), sourceTitle: fact.sourceTitle, sourceId: fact.sourceId, key: fact.key };
  });
}
function ensureFlashcardDeck(force = false) {
  const fingerprint = [...state.selectedSourceIds].sort().join('|');
  if (!force && fingerprint === state.flashcardFingerprint && state.flashcards.length) return;
  state.flashcardFingerprint = fingerprint;
  state.flashcardIndex = 0;
  state.flashcardFlipped = false;
  const cards = selectedSources().flatMap(source => sourceFacts(source).map(fact => ({ key: fact.key, sourceId: source.id, sourceTitle: source.title, front: fact.term, back: fact.answer })));
  state.flashcards = cards;
  if (state.flashcardShuffle) state.flashcards = shuffleArray(state.flashcards);
}
function shuffleArray(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function getFlashcardStatus(card) {
  if (!card) return 'learning';
  const row = state.data.flashcardProgress.find(item => item.sourceId === card.sourceId && item.cardKey === card.key);
  return row?.status || 'learning';
}

function renderSettings() {
  const prefs = state.profile.notificationPreferences || { shortAttendance: true, assignmentDeadlines: true };
  return `${renderPageHeader('Settings & Profile', 'Manage your student profile, reminders, and account security.')}
    <div class="settings-grid"><section class="settings-card"><h2>Student profile</h2><p>Update the details you share with your course team. Your university email and roll number are read-only.</p><form id="profileForm" data-form="profile" novalidate><div class="settings-form-grid"><label class="form-field"><span>Full name</span><input name="fullName" value="${escapeHTML(state.profile.fullName || '')}" maxlength="100" required></label><label class="form-field"><span>Student roll number · read-only</span><input class="profile-readonly" name="rollNumber" value="${escapeHTML(state.profile.rollNumber || '')}" readonly></label><label class="form-field"><span>University email · read-only</span><input class="profile-readonly" value="${escapeHTML(state.profile.email || '')}" readonly></label><label class="form-field"><span>Phone</span><input name="phone" type="tel" value="${escapeHTML(state.profile.phone || '')}" maxlength="30" placeholder="+92 3XX XXX XXXX"></label><label class="form-field span-2"><span>Short bio</span><textarea name="bio" maxlength="500" placeholder="A little about your academic interests">${escapeHTML(state.profile.bio || '')}</textarea></label></div><button class="primary-button" type="submit">Save profile</button></form>
      <div style="margin-top:18px;padding-top:15px;border-top:1px solid var(--border-soft)"><h2>Notifications</h2><p>Choose which academic reminders appear in the notification menu.</p><div class="toggle-row"><div class="toggle-copy"><strong>Short-attendance warnings</strong><span>Show a reminder when a course is below the configured threshold.</span></div><label class="switch"><input type="checkbox" data-pref="shortAttendance" ${prefs.shortAttendance !== false ? 'checked' : ''}><span class="switch-track"></span></label></div><div class="toggle-row"><div class="toggle-copy"><strong>Assignment deadlines</strong><span>Show upcoming assignment due dates.</span></div><label class="switch"><input type="checkbox" data-pref="assignmentDeadlines" ${prefs.assignmentDeadlines !== false ? 'checked' : ''}><span class="switch-track"></span></label></div><p class="inline-hint">Attendance threshold is controlled by the database setting (${getThreshold()}%) and cannot be changed from a student account.</p></div></section>
      <div style="display:grid;gap:12px">${renderThemeToggle('settings')}<section class="settings-card"><h2>Password & security</h2><p>Choose a new password for your account.</p><form id="changePasswordForm" data-form="password-change" novalidate><label class="form-field"><span>New password</span><div class="field-with-action"><input name="password" type="password" autocomplete="new-password" minlength="8" required><button type="button" class="field-action" data-action="toggle-password" data-target="password" aria-label="Show password">${icon('eye',17)}</button></div></label><div class="password-strength" id="passwordStrength">${renderPasswordStrength('')}</div><label class="form-field"><span>Confirm password</span><input name="confirmPassword" type="password" autocomplete="new-password" required></label><button class="primary-button" type="submit">Update password</button></form></section><section class="settings-card"><h2>Account</h2><p>Sign out of this student workspace on this device.</p><button type="button" class="danger-button" data-action="logout">${icon('log-out',15)} Sign out</button>${DEMO_MODE ? `<p class="inline-hint">Demo data resets when you reload the page.</p>` : ''}</section></div></div>`;
}
function renderFullCalendar() {
  return `${renderPageHeader('Academic Calendar', 'Upcoming academic dates and course deadlines.', `<button type="button" class="secondary-button" data-route="dashboard">${icon('arrow-left',14)} Dashboard</button>`)}<div class="full-calendar-layout">${renderCalendarCard(true)}<section class="card card-pad"><h2 class="utility-card-title">${icon('calendar-check',18)} Event details</h2><p class="inline-hint">Select a date in the calendar to view scheduled events.</p>${renderEventDetails(state.selectedCalendarDate)}</section></div>`;
}
function renderEventDetails(date) {
  const events = state.data.events.filter(event => event.eventDate === date);
  if (!events.length) return `<p class="inline-hint">No events scheduled for ${escapeHTML(formatDate(date))}.</p>`;
  return events.map(event => `<article class="announcement-modal-item"><h3>${escapeHTML(event.title)}</h3><small>${escapeHTML(formatDate(event.eventDate))}${event.eventTime ? ` · ${escapeHTML(event.eventTime)}` : ''}${event.location ? ` · ${escapeHTML(event.location)}` : ''}</small><p>${escapeHTML(event.description || '')}</p>${event.courseId ? `<span class="soft-badge">${escapeHTML(getCourse(event.courseId)?.code || '')}</span>` : ''}</article>`).join('');
}

function navigate(route) {
  if (!state.authenticated) { state.authMode = 'signin'; renderPortal(); return; }
  state.route = route;
  state.openPopover = null;
  state.drawerOpen = false;
  state.moreOpen = false;
  state.modalOpen = false;
  document.getElementById('modalRoot').innerHTML = '';
  renderPortal();
  const content = document.getElementById('routeContent');
  if (content) content.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function openCourse(courseId) {
  if (!getCourse(courseId)) return;
  state.courseDetailId = courseId;
  state.courseDetailTab = 'overview';
  navigate('course-detail');
}

function openModal(markup, wide = false) {
  const root = document.getElementById('modalRoot');
  state.modalOpen = true;
  root.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card ${wide?'modal-wide':''}" role="dialog" aria-modal="true" aria-labelledby="activeModalTitle">${markup}</section></div>`;
  document.body.classList.add('no-scroll');
  const close = root.querySelector('.modal-close');
  close?.focus();
}
function closeModal() {
  state.modalOpen = false;
  document.getElementById('modalRoot').innerHTML = '';
  document.body.classList.remove('no-scroll');
}
function modalHeader(title, subtitle = '') { return `<div class="modal-head"><div><h2 id="activeModalTitle">${escapeHTML(title)}</h2>${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ''}</div><button type="button" class="modal-close" aria-label="Close dialog" data-action="close-modal">${icon('x',17)}</button></div>`; }
function openAssignmentModal(assignmentId) {
  const assignment = getAssignment(assignmentId);
  if (!assignment) { toast('That assignment is no longer available.', 'error'); return; }
  state.activeAssignmentId = assignment.id;
  const course = getCourse(assignment.courseId);
  const status = assignmentStatus(assignment);
  const duePassed = parseDate(assignment.dueDate) < parseDate(DEMO_MODE ? DEMO_TODAY : new Date());
  const graded = status === 'graded';
  const marksPercent = assignment.maxMarks && assignment.obtainedMarks != null ? assignment.obtainedMarks / assignment.maxMarks * 100 : null;
  const meta = `<div class="assignment-modal-meta"><span class="soft-badge">${escapeHTML(course?.code || '')}</span><span class="soft-badge">${escapeHTML(assignment.type || 'Assignment')}</span>${renderStatus(status)}<span class="soft-badge">Weight ${escapeHTML(assignment.weightPercent ?? 0)}%</span></div>`;
  const gradedBlock = graded ? `<div class="feedback-box"><strong>Returned marks · ${escapeHTML(assignment.obtainedMarks)} / ${escapeHTML(assignment.maxMarks)}${marksPercent == null ? '' : ` · ${marksPercent.toFixed(0)}% (${gradeLetter(marksPercent)})`}</strong>${escapeHTML(assignment.feedback || 'No written feedback was provided.')}</div>` : '';
  const submissionBlock = graded ? '' : `<form id="assignmentSubmitForm" data-form="assignment-submit" data-assignment-id="${escapeHTML(assignment.id)}" novalidate><h3 class="utility-card-title" style="margin:15px 0 10px">${icon('file-up',17)} ${status === 'submitted' || status === 'late' ? 'Update submission' : 'Submit assignment'}</h3>${duePassed ? `<div class="attendance-alert warning"><span>${icon('alert-triangle',17)}</span><div><strong>Deadline has passed</strong><p>You may still submit; it will be marked late and the deadline will be checked again on save.</p></div></div>` : ''}<div class="modal-form-grid"><label class="form-field span-2"><span>Text response</span><textarea name="submissionText" maxlength="20000" placeholder="Write or paste your response here">${escapeHTML(assignment.submissionText || '')}</textarea></label><label class="form-field span-2"><span>Reference link (optional)</span><input name="submissionUrl" type="url" value="${escapeHTML(assignment.submissionUrl || '')}" placeholder="https://…"></label><label class="form-field span-2"><span>File attachment (optional · max 10 MB)</span><span class="file-drop">${icon('upload',16)}<input name="submissionFile" type="file" accept=".pdf,.txt,.md,.doc,.docx"></span></label></div><p class="inline-hint">Provide a text response, a valid link, or an attachment. You can resubmit before the deadline.</p><div class="modal-footer" style="margin:0 -19px -20px"><button class="primary-button" type="submit">${icon('file-check',15)} Submit work</button></div></form>`;
  const body = `<div class="modal-body">${meta}<div class="assignment-instructions"><strong>Instructions</strong><br>${escapeHTML(assignment.prompt || 'Follow the course instructions provided by your instructor.')}</div><div class="assignment-rubric"><span class="soft-badge">Maximum marks · ${escapeHTML(assignment.maxMarks ?? '—')}</span><span class="soft-badge">Due · ${escapeHTML(formatDate(assignment.dueDate))}</span></div><div class="assignment-instructions"><strong>Rubric / weightage</strong><br>${escapeHTML(assignment.rubric || `This assessment contributes ${assignment.weightPercent ?? 0}% of the course grade.`)}</div>${gradedBlock}${submissionBlock}</div>`;
  openModal(`${modalHeader(assignment.title, `${course?.code || ''} · ${assignment.type || 'Assignment'}`)}${body}`, true);
}
function openAnnouncementModal(announcementId = null) {
  const list = announcementId ? state.data.announcements.filter(item => item.id === announcementId) : [...state.data.announcements].sort((a,b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));
  const entries = list.map(item => `<article class="announcement-modal-item"><h3>${escapeHTML(item.title)}</h3><small>${escapeHTML(item.postedLabel || formatShortDate(item.postedAt))}${item.courseId ? ` · ${escapeHTML(getCourse(item.courseId)?.code || 'Course')}` : ' · Campus announcement'}</small><p>${escapeHTML(item.body || '')}</p></article>`).join('') || `<div class="empty-state"><strong>No announcements yet</strong><p>New university and course updates will appear here.</p></div>`;
  openModal(`${modalHeader(announcementId ? 'Announcement' : 'Announcements', 'University and course updates') }<div class="modal-body">${entries}</div>`);
}
function openEventModal(eventId) {
  const event = state.data.events.find(item => item.id === eventId);
  if (!event) return;
  openModal(`${modalHeader(event.title, `${formatDate(event.eventDate)}${event.eventTime ? ` · ${event.eventTime}` : ''}`)}<div class="modal-body"><div class="assignment-modal-meta"><span class="soft-badge">${escapeHTML(event.eventType)}</span>${event.courseId ? `<span class="soft-badge">${escapeHTML(getCourse(event.courseId)?.code || '')}</span>` : `<span class="soft-badge">Campus-wide</span>`}</div><p class="syllabus-copy">${escapeHTML(event.description || 'Academic calendar event.')}</p>${event.location ? `<p class="inline-hint">Location: ${escapeHTML(event.location)}</p>` : ''}</div><div class="modal-footer"><button type="button" class="primary-button" data-action="close-modal">Done</button></div>`);
}
function openSetupModal() {
  const content = `<ol class="summary-list"><li>Create a Supabase project and open the project dashboard.</li><li>Paste <code>supabase_schema.sql</code> into the SQL Editor and run it. The script creates tables, triggers, indexes, RLS rules, storage policies, and shared academic seed data.</li><li>Copy the Project URL and public anon/publishable key into <code>SUPABASE_CONFIG</code> at the top of <code>script.js</code>. Never use a service_role key. Add the app URL to Supabase Authentication → URL Configuration → Redirect URLs.</li><li>Serve the app, create <code>demo.student@itu.edu.pk</code> through Sign Up, then rerun the SQL seed script to attach that account to the sample courses, grades, and attendance records.</li><li>Commit <code>index.html</code>, <code>style.css</code>, <code>script.js</code>, and <code>supabase_schema.sql</code> to GitHub Pages, Netlify, or another static host.</li></ol><div class="attendance-alert neutral"><span>${icon('shield',17)}</span><div><strong>Security note</strong><p>When Supabase credentials are configured, demo mode is disabled: every protected view requires a Supabase Auth session and database access is governed by Row Level Security.</p></div></div>`;
  openModal(`${modalHeader('Connect Supabase', 'Turn this preview into a persistent student portal')}<div class="modal-body">${content}</div><div class="modal-footer"><button class="primary-button" type="button" data-action="close-modal">Got it</button></div>`, true);
}

function renderAddSourceModal() {
  state.addSourceError = '';
  const courses = state.data.courses;
  const mode = state.addSourceMode;
  let fields = '';
  if (mode === 'text') fields = `<label class="form-field span-2"><span>Paste notes or source text</span><textarea name="sourceText" minlength="25" maxlength="50000" placeholder="Paste lecture notes, definitions, or study material…" required></textarea></label>`;
  if (mode === 'link') fields = `<label class="form-field span-2"><span>Reference URL</span><input name="sourceUrl" type="url" placeholder="https://example.com/article" required></label><label class="form-field span-2"><span>Summary / notes (required for local study tools)</span><textarea name="sourceSummary" minlength="25" maxlength="20000" placeholder="Paste a short summary or key excerpts so quizzes can be generated from this source…" required></textarea></label>`;
  if (mode === 'upload') fields = `<label class="form-field span-2"><span>File · PDF, TXT, MD, DOC, DOCX · max 10 MB</span><span class="file-drop">${icon('upload',16)}<input name="sourceFile" type="file" accept=".pdf,.txt,.md,.doc,.docx" required></span></label><label class="form-field span-2"><span>Optional summary / extracted text fallback</span><textarea name="sourceSummary" maxlength="20000" placeholder="If the document is scanned or unsupported, add a text summary here."></textarea></label>`;
  const tabs = [['text','Paste text'],['link','Reference URL'],['upload','Upload file']];
  openModal(`${modalHeader('Add a study source', 'Only sources you add can be removed by you.')}
    <div class="modal-body"><div class="modal-tabs">${tabs.map(([key,label]) => `<button type="button" class="${mode===key?'active':''}" data-action="source-mode" data-mode="${key}">${escapeHTML(label)}</button>`).join('')}</div><form id="addSourceForm" data-form="source-add" novalidate><div class="modal-form-grid"><label class="form-field"><span>Course</span><select name="courseId" required>${courses.map(course => `<option value="${escapeHTML(course.id)}">${escapeHTML(course.code)} · ${escapeHTML(course.title)}</option>`).join('')}</select></label><label class="form-field"><span>Source title</span><input name="sourceTitle" type="text" maxlength="140" placeholder="e.g. Week 6 revision notes" required></label>${fields}</div><p class="inline-hint">Files are validated in the browser. Live uploads are stored in the private Supabase bucket with student-owned paths; instructor sources remain read-only.</p><p class="inline-error ${state.addSourceError?'':'hidden'}">${escapeHTML(state.addSourceError)}</p><div class="modal-footer" style="margin:0 -19px -20px"><button class="primary-button" type="submit">${icon('plus',14)} Add source</button></div></form></div>`, true);
}

function allowedFile(file) {
  if (!file) return { ok: false, reason: 'Select a file first.' };
  if (file.size > 10 * 1024 * 1024) return { ok: false, reason: 'Files must be 10 MB or smaller.' };
  const ext = file.name.split('.').pop().toLowerCase();
  const mimeByExtension = {
    pdf: ['application/pdf','application/octet-stream'],
    txt: ['text/plain','application/octet-stream'],
    md: ['text/markdown','text/plain','application/octet-stream'],
    doc: ['application/msword','application/octet-stream'],
    docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/octet-stream']
  };
  if (!Object.prototype.hasOwnProperty.call(mimeByExtension, ext)) return { ok: false, reason: 'Allowed file types: PDF, TXT, MD, DOC, DOCX.' };
  if (file.type && !mimeByExtension[ext].includes(file.type.toLowerCase())) return { ok: false, reason: 'The selected file content type does not match its permitted extension.' };
  return { ok: true, ext };
}
async function extractFileText(file, fallbackText = '') {
  const { ok, ext } = allowedFile(file);
  if (!ok) throw new Error('Please choose a permitted file smaller than 10 MB.');
  if (['txt','md'].includes(ext)) return (await file.text()).slice(0, 50000);
  if (ext === 'pdf' && window.pdfjsLib) {
    try {
      const buffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
      let text = '';
      for (let pageNo = 1; pageNo <= Math.min(pdf.numPages, 60); pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();
        text += `${content.items.map(item => item.str).join(' ')}\n`;
      }
      return text.slice(0, 50000) || fallbackText;
    } catch (error) { console.warn('PDF text extraction failed:', error); }
  }
  if (ext === 'docx' && window.mammoth) {
    try { const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return (result.value || '').slice(0, 50000) || fallbackText; }
    catch (error) { console.warn('DOCX extraction failed:', error); }
  }
  return String(fallbackText || '').slice(0, 50000);
}
function safeFilename(name) { return String(name || 'upload').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 100) || 'upload'; }
async function addSourceFromForm(form) {
  const formData = new FormData(form);
  const courseId = String(formData.get('courseId') || '');
  const title = String(formData.get('sourceTitle') || '').trim();
  let contentText = '';
  let externalUrl = '';
  let storagePath = '';
  let sourceType = 'text';
  const fallbackText = String(formData.get('sourceSummary') || '').trim();
  if (!title || !getCourse(courseId)) throw new Error('Add a title and select one of your enrolled courses.');
  if (state.addSourceMode === 'text') {
    contentText = String(formData.get('sourceText') || '').trim();
    if (contentText.length < 25) throw new Error('Please add at least 25 characters of study text.');
    sourceType = 'text';
  } else if (state.addSourceMode === 'link') {
    externalUrl = htmlSafeUrl(formData.get('sourceUrl'));
    contentText = fallbackText;
    if (!externalUrl) throw new Error('Enter a valid http or https reference URL.');
    if (contentText.length < 25) throw new Error('Add at least 25 characters of summary text so local study tools can use this source.');
    sourceType = 'link';
  } else {
    const file = formData.get('sourceFile');
    const validation = allowedFile(file);
    if (!validation.ok) throw new Error(validation.reason);
    contentText = await extractFileText(file, fallbackText);
    if (contentText.trim().length < 25) throw new Error('We could not extract enough text. Add a summary in the fallback field and try again.');
    sourceType = validation.ext === 'pdf' ? 'pdf' : 'notes';
    if (!DEMO_MODE) {
      const path = `${state.authUser.id}/sources/${courseId}/${Date.now()}_${safeFilename(file.name)}`;
      const { data, error } = await supabaseClient.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) throw new Error(`Storage upload failed: ${error.message}`);
      storagePath = data.path;
    } else {
      storagePath = `demo/${Date.now()}_${safeFilename(file.name)}`;
    }
  }
  if (DEMO_MODE) {
    const source = { id: `my-source-${Date.now()}`, courseId, ownerId: DEMO_PROFILE.id, sourceScope: 'student', title, sourceType, contentText, storagePath, externalUrl, createdAt: new Date().toISOString() };
    state.data.sources.unshift(source);
    state.selectedSourceIds.push(source.id);
  } else {
    const { data, error } = await supabaseClient.from('study_sources').insert({ course_id: courseId, owner_id: state.authUser.id, source_scope: 'student', title, source_type: sourceType, content_text: contentText, storage_path: storagePath || null, external_url: externalUrl || null }).select('*').single();
    if (error) {
      if (storagePath) await supabaseClient.storage.from(STORAGE_BUCKET).remove([storagePath]);
      throw new Error(`Could not save the source: ${error.message}`);
    }
    const source = { id: data.id, courseId: data.course_id, ownerId: data.owner_id, sourceScope: data.source_scope, title: data.title, sourceType: data.source_type, contentText: data.content_text || '', storagePath: data.storage_path || '', externalUrl: data.external_url || '', createdAt: data.created_at };
    state.data.sources.unshift(source);
    state.selectedSourceIds.push(source.id);
  }
  ensureFlashcardDeck(true);
  closeModal();
  toast('Study source added and selected.', 'success');
  renderPortal();
}
async function deleteStudySource(sourceId) {
  const source = state.data.sources.find(item => item.id === sourceId);
  if (!source || source.sourceScope !== 'student' || (!DEMO_MODE && source.ownerId !== state.authUser?.id)) { toast('You can only delete sources you added.', 'error'); return; }
  if (DEMO_MODE) {
    state.data.sources = state.data.sources.filter(item => item.id !== sourceId);
  } else {
    if (source.storagePath) {
      const { error: storageError } = await supabaseClient.storage.from(STORAGE_BUCKET).remove([source.storagePath]);
      if (storageError) console.warn('Storage cleanup warning:', storageError.message);
    }
    const { error } = await supabaseClient.from('study_sources').delete().eq('id', sourceId).eq('owner_id', state.authUser.id).eq('source_scope', 'student');
    if (error) { toast(`Could not delete source: ${error.message}`, 'error'); return; }
    state.data.sources = state.data.sources.filter(item => item.id !== sourceId);
  }
  state.selectedSourceIds = state.selectedSourceIds.filter(id => id !== sourceId);
  ensureFlashcardDeck(true);
  toast('Your source was deleted.', 'success');
  renderPortal();
}
function startQuiz() {
  if (!selectedSources().length) { toast('Select at least one source before generating a quiz.', 'error'); return; }
  const questions = buildQuizQuestions();
  if (!questions.length) { toast('No readable source text found. Add notes or a summary first.', 'error'); return; }
  state.quizQuestions = questions;
  state.quizAnswers = [];
  state.quizIndex = 0;
  state.quizStarted = true;
  state.quizFinished = false;
  state.quizScore = null;
  renderPortal();
}
async function finishQuiz() {
  const correct = state.quizAnswers.reduce((sum, answer, index) => sum + (answer === state.quizQuestions[index]?.correctIndex ? 1 : 0), 0);
  const total = state.quizQuestions.length;
  const courseIds = [...new Set(selectedSources().map(source => source.courseId))];
  const attempt = {
    id: `attempt-${Date.now()}`, courseId: courseIds.length === 1 ? courseIds[0] : null,
    sourceIds: [...state.selectedSourceIds], totalQuestions: total, correctAnswers: correct,
    scorePercent: total ? Math.round(correct / total * 100) : 0,
    details: { title: 'Source-grounded practice quiz', difficulty: state.quizDifficulty, type: state.quizType, citations: state.quizQuestions.map(question => question.sourceTitle) }, createdAt: new Date().toISOString()
  };
  state.data.quizAttempts.unshift(attempt);
  state.quizScore = { correct, total, percent: attempt.scorePercent };
  state.quizFinished = true;
  renderPortal();
  if (!DEMO_MODE) {
    const { data, error } = await supabaseClient.from('quiz_attempts').insert({ student_id: state.authUser.id, course_id: attempt.courseId, source_ids: attempt.sourceIds, total_questions: total, correct_answers: correct, score_percent: attempt.scorePercent, details_json: attempt.details }).select('*').single();
    if (error) toast(`Quiz is shown, but the attempt did not persist: ${error.message}`, 'error');
    else { state.data.quizAttempts[0] = mapQuizAttempt(data); renderPortal(); }
  }
}
async function saveFlashcardProgress(card, status) {
  if (!card) return;
  const record = { sourceId: card.sourceId, cardKey: card.key, status, updatedAt: new Date().toISOString() };
  const existing = state.data.flashcardProgress.find(item => item.sourceId === card.sourceId && item.cardKey === card.key);
  if (existing) Object.assign(existing, record);
  else state.data.flashcardProgress.push(record);
  if (!DEMO_MODE) {
    const { error } = await supabaseClient.from('flashcard_progress').upsert({ student_id: state.authUser.id, source_id: card.sourceId, card_key: card.key, status }, { onConflict: 'student_id,source_id,card_key' });
    if (error) toast(`Could not save flashcard progress: ${error.message}`, 'error');
  }
  toast(status === 'mastered' ? 'Card marked mastered.' : 'Card saved for review.', 'success');
  renderPortal();
}

async function submitAssignment(form) {
  const assignment = getAssignment(form.dataset.assignmentId);
  if (!assignment) throw new Error('Assignment not found.');
  const formData = new FormData(form);
  const text = String(formData.get('submissionText') || '').trim();
  const rawUrl = String(formData.get('submissionUrl') || '').trim();
  const url = rawUrl ? htmlSafeUrl(rawUrl) : '';
  const file = formData.get('submissionFile');
  const hasFile = file instanceof File && file.size > 0;
  let filePath = assignment.filePath || '';
  if (rawUrl && !url) throw new Error('Enter a valid http or https link.');
  if (hasFile) {
    const validation = allowedFile(file);
    if (!validation.ok) throw new Error(validation.reason);
    if (!DEMO_MODE) {
      const path = `${state.authUser.id}/submissions/${assignment.id}/${Date.now()}_${safeFilename(file.name)}`;
      const { data, error } = await supabaseClient.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || undefined });
      if (error) throw new Error(`Attachment upload failed: ${error.message}`);
      filePath = data.path;
    } else filePath = `demo/${safeFilename(file.name)}`;
  }
  if (!text && !url && !hasFile && !filePath) throw new Error('Add a text response, valid link, or file attachment before submitting.');
  const duePassed = parseDate(assignment.dueDate) < parseDate(DEMO_MODE ? DEMO_TODAY : new Date());
  const status = duePassed ? 'late' : 'submitted';
  if (DEMO_MODE) {
    Object.assign(assignment, { status, submissionText: text, submissionUrl: url, filePath, submittedAt: new Date().toISOString() });
  } else {
    const payload = { assignment_id: assignment.id, student_id: state.authUser.id, submission_text: text, submission_url: url || null, file_path: filePath || null, status, submitted_at: new Date().toISOString() };
    const { data, error } = await supabaseClient.from('assignment_submissions').upsert(payload, { onConflict: 'assignment_id,student_id' }).select('*').single();
    if (error) throw new Error(`Submission could not be saved: ${error.message}`);
    Object.assign(assignment, { status: data.status, submissionText: data.submission_text || '', submissionUrl: data.submission_url || '', filePath: data.file_path || '', submittedAt: data.submitted_at, submissionId: data.id });
  }
  closeModal();
  toast(status === 'late' ? 'Submitted and recorded as late.' : 'Assignment submitted successfully.', status === 'late' ? 'info' : 'success');
  renderPortal();
}

async function saveProfile(form) {
  const data = new FormData(form);
  const fullName = String(data.get('fullName') || '').trim();
  const phone = String(data.get('phone') || '').trim();
  const bio = String(data.get('bio') || '').trim();
  if (fullName.length < 2) throw new Error('Enter your full name.');
  if (DEMO_MODE) Object.assign(state.profile, { fullName, phone, bio });
  else {
    const { data: row, error } = await supabaseClient.from('profiles').update({ full_name: fullName, phone: phone || null, bio: bio || null }).eq('id', state.authUser.id).select('*').single();
    if (error) throw new Error(`Profile could not be updated: ${error.message}`);
    state.profile.fullName = row.full_name;
    state.profile.phone = row.phone || '';
    state.profile.bio = row.bio || '';
  }
  toast('Profile updated.', 'success');
  renderPortal();
}
async function updateNotificationPreference(input) {
  const key = input.dataset.pref;
  const prefs = { ...(state.profile.notificationPreferences || {}) };
  prefs[key] = input.checked;
  state.profile.notificationPreferences = prefs;
  if (!DEMO_MODE) {
    const { error } = await supabaseClient.from('profiles').update({ notification_preferences: prefs }).eq('id', state.authUser.id);
    if (error) { prefs[key] = !input.checked; state.profile.notificationPreferences = prefs; toast(`Preference could not be saved: ${error.message}`, 'error'); }
    else toast('Notification preference saved.', 'success');
  } else toast('Notification preference updated for this preview.', 'success');
  renderPortal();
}
async function changePassword(form) {
  const data = new FormData(form);
  const password = String(data.get('password') || '');
  const confirmation = String(data.get('confirmPassword') || '');
  if (!passwordIsStrong(password)) throw new Error('Use at least 8 characters with lowercase, uppercase, and a number.');
  if (password !== confirmation) throw new Error('The passwords do not match.');
  if (DEMO_MODE) { toast('Password changes require a connected Supabase project.', 'info'); return; }
  const { error } = await supabaseClient.auth.updateUser({ password });
  if (error) throw new Error(error.message);
  toast('Password updated successfully.', 'success');
  form.reset();
}

async function handleAuthSubmit(event) {
  const form = event.target;
  const formData = new FormData(form);
  if (!DEMO_MODE && !supabaseClient) {
    setAuthMessage(SERVICE_ROLE_KEY_SUPPLIED ? 'A service_role key cannot be used in the browser. Replace it with the public anon/publishable key.' : 'Supabase client is unavailable. Check your configuration and CDN connection.');
    return;
  }
  if (form.id === 'signInForm') {
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 1) { setAuthMessage('Enter a valid email address and password.'); return; }
    if (DEMO_MODE) { safeSessionSet('itu-demo-logged-out', '0'); demoLogin(); return; }
    setButtonBusy(form, true, 'Signing in…');
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    setButtonBusy(form, false);
    if (error) { setAuthMessage('Sign in failed. Check your email and password, then try again.'); return; }
    if (data?.user) await enterRealSession(data.user);
    return;
  }
  if (form.id === 'signUpForm') {
    const fullName = String(formData.get('fullName') || '').trim();
    const rollNumber = String(formData.get('rollNumber') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const confirmation = String(formData.get('confirmPassword') || '');
    if (fullName.length < 2) { setAuthMessage('Enter your full name.'); return; }
    if (!/^[A-Za-z0-9-]{5,40}$/.test(rollNumber)) { setAuthMessage('Enter a valid roll number, for example BSCS-2026-042.'); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { setAuthMessage('Enter a valid university email address.'); return; }
    if (!passwordIsStrong(password)) { setAuthMessage('Use at least 8 characters with lowercase, uppercase, and a number.'); return; }
    if (password !== confirmation) { setAuthMessage('The passwords do not match.'); return; }
    if (DEMO_MODE) {
      state.profile = { ...clone(DEMO_PROFILE), fullName, rollNumber, email };
      state.authUser = { id: DEMO_PROFILE.id, email };
      state.authenticated = true;
      state.authReady = true;
      safeSessionSet('itu-demo-logged-out', '0');
      state.authMessage = null;
      renderPortal();
      toast('Demo student profile created in memory.', 'success');
      return;
    }
    setButtonBusy(form, true, 'Creating account…');
    const { data, error } = await supabaseClient.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, roll_number: rollNumber, program: 'BS Computer Science', semester: 'Semester 1' }, emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
    });
    setButtonBusy(form, false);
    if (error) { setAuthMessage(error.message || 'Account registration failed.'); return; }
    if (data?.session?.user) await enterRealSession(data.session.user);
    else { state.authMode = 'signin'; state.authMessage = { type: 'success', text: 'Account created. Check your university email to confirm the address, then sign in.' }; renderAuth(); }
    return;
  }
  if (form.id === 'forgotForm') {
    const email = String(formData.get('email') || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setAuthMessage('Enter a valid email address.'); return; }
    if (DEMO_MODE) { state.authMessage = { type: 'success', text: 'If an account exists for that email, recovery instructions would be sent. Demo mode does not send email.' }; renderAuth(); return; }
    setButtonBusy(form, true, 'Sending…');
    const redirectTo = `${window.location.origin}${window.location.pathname}?recovery=1`;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    setButtonBusy(form, false);
    if (error) { setAuthMessage('We could not start password recovery. Please try again later.'); return; }
    state.authMessage = { type: 'success', text: 'If an account exists for that email, recovery instructions have been sent.' };
    renderAuth();
    return;
  }
  if (form.id === 'resetForm') {
    const password = String(formData.get('password') || '');
    const confirmation = String(formData.get('confirmPassword') || '');
    if (!passwordIsStrong(password)) { setAuthMessage('Use at least 8 characters with lowercase, uppercase, and a number.'); return; }
    if (password !== confirmation) { setAuthMessage('The passwords do not match.'); return; }
    setButtonBusy(form, true, 'Updating…');
    const { error } = await supabaseClient.auth.updateUser({ password });
    setButtonBusy(form, false);
    if (error) { setAuthMessage(error.message || 'Password update failed.'); return; }
    state.authMode = 'signin'; state.authMessage = { type: 'success', text: 'Your password was updated. Sign in with your new password.' }; state.authenticated = false; state.isPasswordRecovery = false;
    await supabaseClient.auth.signOut({ scope: 'local' });
    state.authenticated = false; state.authMode = 'signin'; state.authMessage = { type: 'success', text: 'Your password was updated. Sign in with your new password.' }; renderAuth();
  }
}
function demoLogin() {
  state.authenticated = true;
  state.authReady = true;
  state.authUser = { id: DEMO_PROFILE.id, email: state.profile.email || DEMO_PROFILE.email };
  state.profile.role = 'student';
  state.route = 'dashboard';
  state.authMessage = null;
  renderPortal();
}
async function logout() {
  state.openPopover = null; state.drawerOpen = false; state.moreOpen = false; closeModal();
  if (DEMO_MODE) {
    state.authenticated = false;
    state.authUser = null;
    safeSessionSet('itu-demo-logged-out', '1');
    state.authMode = 'signin'; state.authMessage = null; state.profile = clone(DEMO_PROFILE); state.data = clone(SEED_DATA); state.route = 'dashboard';
    renderPortal();
    return;
  }
  const { error } = await supabaseClient.auth.signOut({ scope: 'local' });
  if (error) toast(`Sign out failed: ${error.message}`, 'error');
}

function onDocumentClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const actionEl = target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'toggle-theme') { toggleTheme(); return; }
    if (action === 'auth-mode') { authMode(actionEl.dataset.mode || 'signin'); return; }
    if (action === 'demo-enter') { safeSessionSet('itu-demo-logged-out','0'); demoLogin(); return; }
    if (action === 'toggle-password') { togglePassword(actionEl); return; }
    if (action === 'logout') { logout(); return; }
    if (action === 'open-drawer') { state.drawerOpen = true; renderPortal(); return; }
    if (action === 'close-drawer') { state.drawerOpen = false; renderPortal(); return; }
    if (action === 'open-more') { state.moreOpen = !state.moreOpen; renderPortal(); return; }
    if (action === 'close-more') { state.moreOpen = false; renderPortal(); return; }
    if (action === 'toggle-notifications') { state.openPopover = state.openPopover === 'notifications' ? null : 'notifications'; renderPortal(); return; }
    if (action === 'toggle-profile') { state.openPopover = state.openPopover === 'profile' ? null : 'profile'; renderPortal(); return; }
    if (action === 'mark-notifications-read') { state.unreadCount = 0; state.openPopover = null; renderPortal(); toast('Notifications marked as read.', 'success'); return; }
    if (action === 'notification-item') { state.unreadCount = Math.max(0, state.unreadCount - 1); state.openPopover = null; if (actionEl.dataset.assignmentId) openAssignmentModal(actionEl.dataset.assignmentId); else if (actionEl.dataset.announcementId) openAnnouncementModal(actionEl.dataset.announcementId); else if (actionEl.dataset.routeTarget) navigate(actionEl.dataset.routeTarget); return; }
    if (action === 'view-announcements') { openAnnouncementModal(); return; }
    if (action === 'show-setup') { openSetupModal(); return; }
    if (action === 'calendar-month') { const amount = actionEl.dataset.direction === 'previous' ? -1 : 1; state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + amount, 1); renderPortal(); return; }
    if (action === 'toggle-calendar') { state.calendarExpanded = !state.calendarExpanded; renderPortal(); return; }
    if (action === 'calendar-day') { state.selectedCalendarDate = actionEl.dataset.date; if (state.route === 'calendar') renderPortal(); else renderPortal(); return; }
    if (action === 'calendar-event') { openEventModal(actionEl.dataset.eventId); return; }
    if (action === 'full-calendar') { navigate('calendar'); return; }
    if (action === 'select-attendance-course') { state.attendanceCourse = actionEl.dataset.courseId; renderPortal(); return; }
    if (action === 'copy-email') { copyEmail(actionEl.dataset.email || ''); return; }
    if (action === 'add-source') { state.addSourceMode = 'text'; renderAddSourceModal(); return; }
    if (action === 'source-mode') { state.addSourceMode = actionEl.dataset.mode || 'text'; renderAddSourceModal(); return; }
    if (action === 'delete-source') { deleteStudySource(actionEl.dataset.sourceId); return; }
    if (action === 'generate-quiz') { startQuiz(); return; }
    if (action === 'answer-option') { chooseAnswer(Number(actionEl.dataset.optionIndex)); return; }
    if (action === 'next-question') { advanceQuiz(); return; }
    if (action === 'cancel-quiz' || action === 'new-quiz') { state.quizStarted = false; state.quizFinished = false; state.quizQuestions = []; state.quizAnswers = []; state.quizScore = null; renderPortal(); return; }
    if (action === 'flip-card') { state.flashcardFlipped = !state.flashcardFlipped; renderPortal(); return; }
    if (action === 'previous-card') { moveFlashcard(-1); return; }
    if (action === 'next-card') { moveFlashcard(1); return; }
    if (action === 'shuffle-cards') { state.flashcardShuffle = !state.flashcardShuffle; ensureFlashcardDeck(true); renderPortal(); return; }
    if (action === 'flashcard-confidence') { saveFlashcardProgress(state.flashcards[state.flashcardIndex], actionEl.dataset.confidence === 'mastered' ? 'mastered' : 'learning'); return; }
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'backdrop-close' && target === actionEl) { closeModal(); return; }
  }
  const routeEl = target.closest('[data-route]');
  if (routeEl) { navigate(routeEl.dataset.route); return; }
  const courseTab = target.closest('[data-course-tab]');
  if (courseTab) { state.courseDetailTab = courseTab.dataset.courseTab; renderPortal(); return; }
  const studyTab = target.closest('[data-study-tab]');
  if (studyTab) { state.studyTab = studyTab.dataset.studyTab; if (state.studyTab === 'flashcards') ensureFlashcardDeck(); renderPortal(); return; }
  const courseEl = target.closest('[data-course-id]');
  if (courseEl && !courseEl.dataset.action && !courseEl.matches('button[data-action]')) { openCourse(courseEl.dataset.courseId); return; }
  const assignmentEl = target.closest('[data-assignment-id]');
  if (assignmentEl && !assignmentEl.dataset.action) { openAssignmentModal(assignmentEl.dataset.assignmentId); return; }
  const announcementEl = target.closest('[data-announcement-id]');
  if (announcementEl) { openAnnouncementModal(announcementEl.dataset.announcementId); return; }
}
function togglePassword(button) {
  const form = button.closest('form');
  const input = form?.elements.namedItem(button.dataset.target || 'password');
  if (!input || !('type' in input)) return;
  input.type = input.type === 'password' ? 'text' : 'password';
  button.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
  button.innerHTML = icon(input.type === 'password' ? 'eye' : 'eye-off', 17);
}
async function copyEmail(email) {
  if (!email) return;
  try {
    await navigator.clipboard.writeText(email);
    toast('Email copied to clipboard.', 'success');
  } catch {
    const textarea = document.createElement('textarea'); textarea.value = email; textarea.setAttribute('readonly',''); textarea.style.position='fixed'; textarea.style.opacity='0'; document.body.appendChild(textarea); textarea.select();
    const copied = document.execCommand('copy'); textarea.remove();
    toast(copied ? 'Email copied to clipboard.' : email, copied ? 'success' : 'info');
  }
}
function chooseAnswer(index) {
  if (!state.quizStarted || state.quizFinished || state.quizAnswers[state.quizIndex] != null) return;
  const question = state.quizQuestions[state.quizIndex];
  if (!question || index < 0 || index >= question.options.length) return;
  state.quizAnswers[state.quizIndex] = index;
  renderPortal();
}
function advanceQuiz() {
  if (state.quizIndex + 1 >= state.quizQuestions.length) { finishQuiz(); return; }
  state.quizIndex += 1;
  renderPortal();
}
function moveFlashcard(direction) {
  if (!state.flashcards.length) return;
  state.flashcardIndex = (state.flashcardIndex + direction + state.flashcards.length) % state.flashcards.length;
  state.flashcardFlipped = false;
  renderPortal();
}
function onDocumentChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.matches('[data-pref]')) { updateNotificationPreference(target); return; }
  if (target.matches('[data-source-select]')) {
    const id = target.dataset.sourceSelect;
    state.selectedSourceIds = target.checked ? [...new Set([...state.selectedSourceIds,id])] : state.selectedSourceIds.filter(item => item !== id);
    state.quizStarted = false; state.quizFinished = false; state.quizQuestions = [];
    ensureFlashcardDeck(true); renderPortal(); return;
  }
  if (target.matches('[data-filter]')) {
    const filter = target.dataset.filter;
    if (filter === 'grade-course') state.gradeCourse = target.value;
    else if (filter === 'grade-status') state.gradeStatus = target.value;
    else if (filter === 'attendance-course') state.attendanceCourse = target.value;
    else if (filter === 'attendance-status') state.attendanceStatus = target.value;
    else if (filter === 'attendance-sort') state.attendanceSort = target.value;
    else if (filter === 'clo-course') state.cloCourse = target.value;
    else if (filter === 'staff-course') state.staffCourse = target.value;
    else if (filter === 'staff-role') state.staffRole = target.value;
    else if (filter === 'source-course') state.sourceCourse = target.value;
    else if (filter === 'quiz-type') state.quizType = target.value;
    else if (filter === 'quiz-difficulty') state.quizDifficulty = target.value;
    else if (filter === 'quiz-count') state.quizCount = Math.max(3, Math.min(10, Number(target.value) || 5));
    renderPortal();
  }
}
function onDocumentInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.id === 'courseSearch') {
    state.courseSearch = target.value;
    const grid = document.getElementById('courseCatalog');
    if (grid) grid.innerHTML = state.data.courses.filter(course => `${course.code} ${course.title} ${course.instructor || ''}`.toLowerCase().includes(state.courseSearch.toLowerCase())).map(renderCatalogCourse).join('') || renderEmpty('No matching courses', 'Try another course code, title, or instructor name.', 'search');
    return;
  }
  if (target.name === 'password' && document.getElementById('passwordStrength')) {
    document.getElementById('passwordStrength').innerHTML = renderPasswordStrength(target.value);
  }
}
async function onDocumentSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  if (['signInForm','signUpForm','forgotForm','resetForm'].includes(form.id)) { await handleAuthSubmit(event); return; }
  const formType = form.dataset.form;
  if (!formType) return;
  const submit = form.querySelector('[type="submit"]');
  if (submit) { submit.disabled = true; submit.dataset.originalText = submit.textContent.trim(); submit.innerHTML = `<span class="spinner" aria-hidden="true"></span>Saving…`; }
  try {
    if (formType === 'profile') await saveProfile(form);
    else if (formType === 'password-change') await changePassword(form);
    else if (formType === 'assignment-submit') await submitAssignment(form);
    else if (formType === 'source-add') await addSourceFromForm(form);
    if (submit?.isConnected) { submit.disabled = false; submit.textContent = submit.dataset.originalText || 'Done'; }
  } catch (error) {
    toast(error?.message || 'The request could not be completed.', 'error');
    if (submit?.isConnected) { submit.disabled = false; submit.textContent = submit.dataset.originalText || 'Try again'; }
  }
}
function onDocumentKeydown(event) {
  if (event.key === 'Escape') {
    if (state.modalOpen) { closeModal(); return; }
    if (state.drawerOpen) { state.drawerOpen = false; renderPortal(); return; }
    if (state.moreOpen) { state.moreOpen = false; renderPortal(); return; }
    if (state.openPopover) { state.openPopover = null; renderPortal(); return; }
  }
  if (state.route !== 'study' || state.studyTab !== 'flashcards' || !state.flashcards.length || state.modalOpen) return;
  const active = document.activeElement;
  const typing = active && ['INPUT','TEXTAREA','SELECT'].includes(active.tagName);
  if (typing) return;
  if (event.code === 'Space') { event.preventDefault(); state.flashcardFlipped = !state.flashcardFlipped; renderPortal(); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); moveFlashcard(-1); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); moveFlashcard(1); }
}

// If this file is used as a module-free static site, this still starts cleanly after parsing.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();

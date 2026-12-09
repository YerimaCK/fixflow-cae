/* Petits utilitaires partagés (HTML, temps, identifiants). */
export const MIN = 60000, HOUR = 3600000, DAY = 86400000;

export const ic = (n, cls = '', style = '') => `<svg class="ff-icon ${cls}"${style ? ` style="${style}"` : ''}><use href="#i-${n}"/></svg>`;
export const plate = (id, mod = '', inner) => `<span class="ff-plate ${mod}"><span class="ff-plate__label">Bike</span><span class="ff-plate__id">${inner || id}</span></span>`;
export const diffId = (got, want) => [...got].map((c, i) => c !== want[i] ? `<span class="ff-plate__diff">${c}</span>` : c).join('');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
export const hhmm = (ts) => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** "21 h ago", "35 min ago", "1 d 2 h ago" */
export function fmtAgo(ms) {
  const m = Math.floor(ms / MIN);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' h ago';
  return Math.floor(h / 24) + ' d ' + (h % 24) + ' h ago';
}
/** Durée de réparation : "21 h 40", "45 min" */
export function fmtRepair(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + pad(m % 60);
}
/** Temps restant avant les 24 h : "3 h left" (arrondi au-dessus), "45 min left", "Overdue 2 h" */
export function leftLabel(left) {
  if (left <= 0) {
    const over = -left;
    return 'Overdue ' + (over < HOUR ? Math.max(1, Math.ceil(over / MIN)) + ' min' : Math.floor(over / HOUR) + ' h');
  }
  return left < HOUR ? Math.max(1, Math.ceil(left / MIN)) + ' min left' : Math.ceil(left / HOUR) + ' h left';
}
export const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
export function median(arr) {
  if (!arr.length) return null;
  const a = [...arr].sort((x, y) => x - y), m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

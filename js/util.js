/* Petits utilitaires partagés (HTML, temps, identifiants). */
export const MIN = 60000, HOUR = 3600000, DAY = 86400000;

export const ic = (n, cls = '', style = '') => `<svg class="ff-icon ${cls}"${style ? ` style="${style}"` : ''}><use href="#i-${n}"/></svg>`;
export const plate = (id, mod = '', inner) => `<span class="ff-plate ${mod}"><span class="ff-plate__label">Bike</span><span class="ff-plate__id">${inner || id}</span></span>`;
export const diffId = (got, want) => [...got].map((c, i) => c !== want[i] ? `<span class="ff-plate__diff">${c}</span>` : c).join('');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
export const hhmm = (ts) => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* ---------- Horloge de démo ----------
   Par défaut l'app suit la chronologie du prototype : 08:45 (liste) -> 08:46 (fiche) -> 09:03 (scan) -> 09:17 (feuille)
   -> 09:18 (clôture) -> 09:21 (synchro). Le mode en direct reste possible avec ?live=1.
   nowMs() est l'heure « métier » (signalements, clôtures, durées) ; Date.now() reste pour la technique (identifiants, anti-rebond). */
export const LIVE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('live') === '1';
const PHASES = { start: 0, detail: 1, scan: 18, sheet: 32, closed: 33, synced: 36 };   // minutes après 08:45
const FLOOR_KEY = 'ff.demoFloor';                                                     // plus haut jalon atteint (clôture, synchro), jamais ré-reculé
let anchor = 0, phase = 0;
export const demoAnchor = () => { const d = new Date(); d.setHours(8, 45, 0, 0); return d.getTime(); };
export const setAnchor = (a) => { anchor = a; };
const floor = () => { try { return Number(localStorage.getItem(FLOOR_KEY)) || 0; } catch (_) { return 0; } };
export const setPhase = (name) => { phase = PHASES[name] || 0; };
export const raiseFloor = (name) => { const v = PHASES[name] || 0; if (v > floor()) { try { localStorage.setItem(FLOOR_KEY, String(v)); } catch (_) { /* stockage bloqué */ } } };
export const clearFloor = () => { try { localStorage.removeItem(FLOOR_KEY); } catch (_) { /* stockage bloqué */ } };
export const nowMs = () => (LIVE || !anchor) ? Date.now() : anchor + Math.max(phase, floor()) * MIN;
/** Heure d'une synchro : la toute première (ouverture de l'app) date de 08:41 comme dans le prototype, les suivantes de l'heure de démo. */
export const syncMs = (first) => (LIVE || !anchor) ? Date.now() : (first ? nowMs() - 4 * MIN : nowMs());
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

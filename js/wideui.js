/* Morceaux communs des pages larges (Karim, ville, confidentialité, stickers). */
import { wide } from './shell.js';
import { ic } from './util.js';
import { net } from './store.js';
import { demoReset } from './reset.js';

export const head = (title, sub, extra = '') => `<header class="w-head">
  <a class="w-brand" href="#/" aria-label="FixFlow, back to roles"><span class="ff-appbar__brand-mark">${ic('bike', 'ff-icon--sm', 'stroke-width:2.6')}</span>FixFlow</a>
  <div class="w-head__title"><h1>${title}</h1><p>${sub}</p></div>
  <div class="w-head__right">${extra}<a class="ff-btn ff-btn--ghost w-btn-light" href="#/">Roles</a></div></header>`;

export const netChip = () => net.online
  ? `<span class="ff-sync-chip ff-sync-chip--online"><span class="ff-sync-chip__dot"></span>Live</span>`
  : `<span class="ff-sync-chip ff-sync-chip--offline">${ic('wifi-off', 'ff-icon--sm')}Offline</span>`;

export const privacyFoot = `<footer class="w-foot"><span>${ic('bike', 'ff-icon--sm')} We track bikes, not people.</span>
  <a href="#/privacy">Data &amp; privacy</a><button class="ff-btn ff-btn--ghost" data-w="reset" type="button">Reset demo</button></footer>`;

/** Peint la page large et branche « Reset demo ». */
export function paintWide(html) {
  const y = window.scrollY;
  wide.innerHTML = `<div class="w-page">${html}</div>`;
  window.scrollTo(0, y);
  const b = wide.querySelector('[data-w="reset"]'); if (b) b.addEventListener('click', () => demoReset());
}

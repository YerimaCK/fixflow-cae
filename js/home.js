/* Accueil : choix du rôle (mode démo, sans compte). */
import { paintPhone } from './shell.js';
import { ic } from './util.js';
import { net } from './store.js';
import { demoReset } from './reset.js';

const ROLES = [
  { href: '#jobs', icon: 'tool', title: 'Technician', sub: 'Joël · my jobs, scan the QR, close in 2 taps', main: true },
  { href: '#/report', icon: 'qr', title: 'Rider', sub: 'Report a broken bike, follow the repair' },
  { href: '#/ops', icon: 'list', title: 'Operations', sub: 'Karim · live list, assign in 1 tap' },
  { href: '#/swapper', icon: 'battery', title: 'Battery swapper', sub: 'Report a broken bike during a swap' },
  { href: '#/city', icon: 'chart', title: 'City', sub: 'KPIs and anonymised CSV export' }
];

export const home = {
  layout: 'phone',
  enter() {
    const el = paintPhone(`
      <div class="ff-statusbar ff-statusbar--on-dark"><span class="clk"></span><span class="ff-statusbar__icons"></span></div>
      <header class="ff-appbar">
        <div class="ff-appbar__row">
          <span class="ff-appbar__brand"><span class="ff-appbar__brand-mark">${ic('bike', 'ff-icon--sm', 'stroke-width:2.6')}</span>FixFlow</span>
          <span class="ff-sync-chip ff-sync-chip--online"><span class="ff-sync-chip__dot"></span>Demo mode</span>
        </div>
        <h1 class="ff-appbar__greeting">One broken bike.<br>One clear job.</h1>
        <p class="ff-appbar__sub">Choose your role. No account needed.</p>
      </header>
      <main class="ff-body ff-stack">
        ${ROLES.map((r) => `<a class="ff-job-card ff-role${r.main ? ' ff-role--main' : ''}" href="${r.href}"><div class="ff-job-card__main" style="grid-template-columns:auto 1fr auto;align-items:center">
          <span class="ff-role__icon">${ic(r.icon, 'ff-icon--lg')}</span><div><h3 class="ff-job-card__fault">${r.title}</h3><p class="ff-meta" style="margin-top:2px">${r.sub}</p></div>${ic('chev', 'ff-icon--lg ff-job-card__chev')}</div></a>`).join('')}
        <p class="ff-footer-note">${ic('bike', 'ff-icon--sm')}We track bikes, not people.</p>
        <div class="ff-home-links">
          <a class="ff-btn ff-btn--ghost" href="#/privacy">Data &amp; privacy</a>
          <a class="ff-btn ff-btn--ghost" href="#/stickers">Bike QR codes</a>
          <button class="ff-btn ff-btn--ghost" data-act="reset" type="button">Reset demo</button>
        </div>
      </main>`);
    const upd = () => { el.querySelector('.ff-statusbar__icons').innerHTML = ''; };
    upd();
    el.addEventListener('click', (e) => { if (e.target.closest('[data-act="reset"]')) demoReset(); });
  },
  leave() {}
};

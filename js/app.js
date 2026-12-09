/* Point d'entrée : routeur entre les rôles, démarrage des données, service worker, synchro entre onglets. */
import { layout } from './shell.js';
import { seedIfNeeded, resetAll } from './server.js';
import { load } from './store.js';
import { onBus } from './db.js';
import { tech } from './tech.js';
import { home } from './home.js';
import { VIEWS, register } from './registry.js';
register('home', home); register('tech', tech);

let view = null, seq = 0;

function resolve(hash) {
  if (!hash || hash === '#' || hash === '#/') return { name: 'home', parts: [], q: new URLSearchParams() };
  if (hash.startsWith('#/')) {
    const [path, qs] = hash.slice(2).split('?');
    const parts = path.split('/').filter(Boolean);
    return { name: parts[0], parts, q: new URLSearchParams(qs || '') };
  }
  return { name: 'tech', parts: [], q: new URLSearchParams() };
}

async function dispatch() {
  const my = ++seq;
  const r = resolve(location.hash);
  const next = VIEWS[r.name] || VIEWS.home;
  if (next !== view) {
    if (view && view.leave) view.leave();
    view = next; layout(next.layout);
    document.body.dataset.view = r.name;
    const rb = document.getElementById('roleBack');
    if (rb) rb.hidden = r.name === 'home';
    await next.enter(r);
  } else if (next === tech) next.route();
  else await next.enter(r);
  if (my !== seq) return;
}

async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('reset') === '1') {
    await resetAll();
    q.delete('reset');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  } else await seedIfNeeded();
  const bike = q.get('bike');
  if (/^\d{4}$/.test(bike || '') && (!location.hash || location.hash === '#')) history.replaceState(null, '', location.pathname + '#/report?bike=' + bike);
  await load();
  await import('./roles.js');                // enregistre rider, swapper, ops, city, privacy, stickers
  addEventListener('hashchange', dispatch);
  onBus(async (m) => {
    if (m.type === 'reset') { location.reload(); return; }
    await load();
    if (view && view.onData) await view.onData(); else if (view && view.refresh) view.refresh();
  });
  setInterval(() => { if (view && view.tick) view.tick(); }, 30000);
  await dispatch();
  document.documentElement.dataset.ready = '1';
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
boot();

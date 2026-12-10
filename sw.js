/* Service worker FixFlow : l'app s'ouvre sans réseau. Aucune donnée n'y transite : les tâches vivent dans IndexedDB. */
const VERSION = 'fixflow-v10';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'report/',
  'css/tokens.css', 'css/proto-shell.css', 'css/app.css',
  'js/app.js', 'js/registry.js', 'js/shell.js', 'js/util.js', 'js/data.js', 'js/db.js', 'js/seed.js', 'js/server.js', 'js/store.js',
  'js/copy.js', 'js/scan.js', 'js/tech.js', 'js/home.js', 'js/reset.js', 'js/roles.js',
  'js/rider.js', 'js/wideui.js', 'js/ops.js', 'js/city.js', 'js/pages.js', 'js/qr.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) =>
    c.add(new Request(new URL(f, self.registration.scope), { cache: 'reload' })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== VERSION);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Jusqu'à la v6, le cache passait avant le réseau : la page ouverte est donc l'ancienne. On la recharge une fois, toute seule
    // (le paramètre v force un vrai rechargement malgré le #). Sans attendre : la page rechargée attend elle-même cette activation.
    if (old.some((k) => /^fixflow-v[1-6]$/.test(k))) {
      for (const c of await self.clients.matchAll({ type: 'window' })) {
        const u = new URL(c.url); u.searchParams.set('v', '8'); c.navigate(u.href).catch(() => {});
      }
    }
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fonts = url.hostname === 'cdn.jsdelivr.net';
  if (!sameOrigin && !fonts) return;

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: sameOrigin });
    // Nos fichiers : le réseau d'abord, revalidé, pour ne jamais resservir une ancienne version. Le cache prend le relais
    // sans réseau ou après 3 s d'attente. Les polices, qui ne changent pas, restent servies par le cache.
    const key = sameOrigin ? url.origin + url.pathname : req;
    const update = fetch(req, sameOrigin ? { cache: 'no-cache' } : undefined).then(async (res) => {
      if (res && (res.ok || res.type === 'opaque')) await cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (hit) {
      e.waitUntil(update);
      if (!sameOrigin) return hit;
      const fresh = await Promise.race([update, new Promise((r) => setTimeout(r, 3000, null))]);
      return fresh && fresh.status < 500 ? fresh : hit;
    }
    const res = await update;
    if (res) return res;
    if (req.mode === 'navigate') {                       // hors ligne et page inconnue : on rend l'app
      const shell = await cache.match(new URL('index.html', self.registration.scope));
      if (shell) return shell;
    }
    if (fonts && req.destination === 'style') return new Response('', { status: 200, headers: { 'Content-Type': 'text/css' } });   // polices absentes : repli sur les polices système
    return new Response('', { status: 504, statusText: 'Offline' });
  })());
});

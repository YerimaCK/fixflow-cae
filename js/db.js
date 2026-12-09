/* IndexedDB (promesses) + BroadcastChannel pour prévenir les autres onglets. */
export const STORES = ['server', 'device', 'outbox', 'applied', 'meta'];
let dbp = null;

export function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('fixflow', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      STORES.forEach((s) => d.createObjectStore(s, { keyPath: s === 'meta' ? 'k' : 'id' }));
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

export const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

/** Transaction : fn reçoit les object stores demandés ; elle peut être async. */
export async function tx(names, mode, fn) {
  const d = await open();
  const t = d.transaction(names, mode);
  const done = new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
  let out;
  try { out = await fn(...names.map((n) => t.objectStore(n))); }
  catch (e) { try { t.abort(); } catch (_) { /* déjà terminée */ } done.catch(() => {}); throw e; }
  await done;
  return out;
}
export const getAll = (name) => tx([name], 'readonly', (s) => req(s.getAll()));

/* --- Bus entre onglets --- */
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fixflow') : null;
const listeners = new Set();
if (chan) chan.onmessage = (e) => listeners.forEach((f) => f(e.data));
export const notify = (type) => { if (chan) chan.postMessage({ type, at: Date.now() }); };
export const onBus = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

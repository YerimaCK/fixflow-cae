/* État en mémoire (lu de façon synchrone par les écrans), réseau, file d'attente et synchronisation. */
import { tx, req, getAll, notify } from './db.js';
import { apply } from './server.js';
import { uid, DAY, nowMs, syncMs } from './util.js';

export const S = { server: [], device: [], outbox: [], meta: {} };

export async function load() {
  const [server, device, outbox, meta] = await Promise.all([getAll('server'), getAll('device'), getAll('outbox'), getAll('meta')]);
  S.server = server; S.device = device; S.outbox = outbox.sort((a, b) => a.at - b.at);
  S.meta = Object.fromEntries(meta.map((m) => [m.k, m.v]));
}

/* ---------- Réseau (réel + coupure simulée pour la démo) ---------- */
const netSubs = new Set();
export const net = {
  forced: false,
  get online() { return navigator.onLine && !this.forced; },
  setForced(v) { if (this.forced === v) return; this.forced = v; netSubs.forEach((f) => f()); }
};
export const onNet = (fn) => { netSubs.add(fn); return () => netSubs.delete(fn); };
addEventListener('online', () => netSubs.forEach((f) => f()));
addEventListener('offline', () => netSubs.forEach((f) => f()));

/* ---------- File d'attente (une par rôle) ---------- */
export async function enqueue(op) {
  op = { id: uid(), at: nowMs(), ...op };
  await tx(['outbox'], 'readwrite', (o) => { o.put(op); });
  S.outbox.push(op);
  return op;
}
export const pendingOps = (role, type) => S.outbox.filter((o) => (!role || o.role === role) && (!type || o.type === type));

let chain = Promise.resolve();
const serial = (fn) => (chain = chain.then(fn, fn));

/** Envoie la file du rôle vers le « serveur ». Renvoie les résultats par id d'opération. */
export function flush(role) {
  return serial(async () => {
    if (!net.online) return {};
    await load();
    const out = {};
    for (const op of S.outbox.filter((o) => o.role === role)) {
      out[op.id] = await apply(op);
      await tx(['outbox'], 'readwrite', (o) => { o.delete(op.id); });
    }
    if (Object.keys(out).length) await tx(['meta'], 'readwrite', (m) => { m.put({ k: 'lastSync', v: syncMs(false) }); });
    await load();
    return out;
  });
}

/** Cache du téléphone du technicien : ses tâches ouvertes, copiées depuis le « serveur ». */
export function pull(techId = 'joel') {
  return serial(async () => {
    if (!net.online) return;
    const server = await getAll('server'), first = !S.meta.lastSync;
    const mine = server.filter((t) => t.assignee === techId && t.status !== 'repaired').map((t) => ({
      ...t, history: server.filter((x) => x.bikeId && x.bikeId === t.bikeId && x.reportedAt > nowMs() - 30 * DAY).length
    }));
    await tx(['device', 'meta'], 'readwrite', (d, m) => {
      d.clear(); mine.forEach((t) => d.put(t));
      m.put({ k: 'lastSync', v: syncMs(first) });
    });
    await load();
  });
}

/** Une opération de plus ou une nouvelle tâche créée localement : notifier les autres onglets. */
export const changed = () => notify('db');

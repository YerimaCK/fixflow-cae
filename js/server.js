/* « Serveur » simulé : une couche unique qui applique des opérations idempotentes sur l'IndexedDB locale.
   Pour passer à un vrai backend plus tard, il suffirait de remplacer apply() et listing par des appels réseau. */
import { tx, req, notify, STORES } from './db.js';
import { buildSeed } from './seed.js';
import { LIVE, demoAnchor, setAnchor, clearFloor } from './util.js';

/* Par défaut les données de démo sont calées sur 08:45 (chronologie du prototype) ; avec ?live=1 sur l'instant présent.
   Le mode et l'heure d'ancrage sont gardés avec les données : si le mode change, on repart d'un jeu de départ neuf. */
const MODE = LIVE ? 'live' : 'demo';
function fill(server, meta) {
  const at = LIVE ? Date.now() : demoAnchor();
  if (!LIVE) setAnchor(at);
  buildSeed(at).forEach((t) => server.put(t));
  meta.put({ k: 'seeded', v: Date.now() });
  meta.put({ k: 'mode', v: MODE });
  meta.put({ k: 'anchor', v: at });
}

export async function seedIfNeeded() {
  await tx(STORES, 'readwrite', async (server, device, outbox, applied, meta) => {
    const seeded = await req(meta.get('seeded')), mode = await req(meta.get('mode')), anchor = await req(meta.get('anchor'));
    const stored = seeded ? (mode ? mode.v : 'live') : null;             // anciennes données : en direct
    if (stored === MODE && (LIVE || anchor)) { if (!LIVE) setAnchor(anchor.v); return; }
    [server, device, outbox, applied, meta].forEach((s) => s.clear());
    fill(server, meta); clearFloor();
  });
}

export async function resetAll() {
  await tx(STORES, 'readwrite', async (server, device, outbox, applied, meta) => {
    [server, device, outbox, applied, meta].forEach((s) => s.clear());
    fill(server, meta);
  });
  clearFloor();
  try { localStorage.removeItem('ff.myReports'); } catch (_) { /* stockage bloqué */ }
  notify('reset');
}

/** Applique une opération {id, type:'create'|'assign'|'close', ...}. Rejouer la même opération ne fait rien. */
export async function apply(op) {
  const res = await tx(['server', 'applied'], 'readwrite', async (server, applied) => {
    if (await req(applied.get(op.id))) return { dup: true };
    let out = {};
    if (op.type === 'create') {
      const all = await req(server.getAll());
      const open = op.task.bikeId && all.find((t) => t.bikeId === op.task.bikeId && t.status !== 'repaired');
      if (open) { open.reports = (open.reports || 1) + 1; server.put(open); out = { dupOf: open.id }; }
      else { server.put(op.task); out = { id: op.task.id }; }
    } else if (op.type === 'assign') {
      const t = await req(server.get(op.taskId));
      if (t && t.status !== 'repaired') { t.assignee = op.tech; t.status = 'assigned'; t.assignedAt = op.at; server.put(t); }
    } else if (op.type === 'close') {
      const t = await req(server.get(op.taskId));
      if (t && t.status !== 'repaired') { t.status = 'repaired'; t.closedAt = op.at; t.closeAction = op.action; if (op.note) t.closeNote = op.note; server.put(t); }
    }
    applied.put({ id: op.id, at: Date.now() });
    return out;
  });
  notify('db');
  return res;
}

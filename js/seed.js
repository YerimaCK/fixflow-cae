/* Données de démonstration. Tout est relatif à l'instant du « reset » : 1187 a 21 h 07 de retard
   (donc « 3 h left »), comme dans le prototype à 08:45. Historique fictif, déterministe. */
import { BIKES, STATIONS, zoneOf } from './data.js';
import { HOUR, DAY, MIN } from './util.js';

function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const open = (now, id, bikeId, faultKey, fault, ageMs, extra) => ({
  id: 'seed-' + id, bikeId, faultKey, fault, detail: null, place: BIKES[bikeId], zone: zoneOf(BIKES[bikeId]),
  reportedAt: now - ageMs, via: 'qr', status: 'reported', assignee: null, assignedAt: null, closedAt: null, closeAction: null, photo: null, reports: 1, ...extra
});

export function buildSeed(now) {
  const T = [];
  /* --- les 4 tâches de Joël, celles du prototype --- */
  T.push(open(now, '1187', '1187', 'battery', 'Battery not charging', 21 * HOUR + 7 * MIN, { detail: 'App showed 64 %, battery empty', photo: 'demo-1187', status: 'assigned', assignee: 'joel', assignedAt: now - 20 * HOUR }));
  T.push(open(now, '0412', '0412', 'tyre', 'Flat tyre (rear)', 9 * HOUR + 4 * MIN, { via: null, status: 'assigned', assignee: 'joel', assignedAt: now - 8 * HOUR }));
  T.push(open(now, '0733', '0733', 'brake', 'Brake cable loose', 5 * HOUR + 4 * MIN, { via: null, status: 'assigned', assignee: 'joel', assignedAt: now - 4 * HOUR }));
  T.push(open(now, '2056', '2056', 'light', 'Rear light broken', 2 * HOUR + 4 * MIN, { via: null, status: 'assigned', assignee: 'joel', assignedAt: now - HOUR }));
  /* --- à répartir par Karim --- */
  T.push(open(now, '1342', '1342', 'battery', 'Battery not charging', 22 * HOUR + 10 * MIN, { via: 'qr' }));
  T.push(open(now, '0388', '0388', 'chain', 'Chain or gears', 14 * HOUR, { via: 'qr' }));
  T.push(open(now, '1520', '1520', 'lock', 'Dock or lock stuck', 3 * HOUR + 20 * MIN, { via: 'link' }));
  T.push(open(now, '0905', '0905', 'tyre', 'Flat tyre', 25 * MIN, { via: 'swapper' }));
  T.push(open(now, '0661', '0661', 'brake', 'Brake problem', 7 * HOUR, { via: 'qr', status: 'assigned', assignee: 'ines', assignedAt: now - 6 * HOUR }));

  /* --- historique fictif sur 14 jours --- */
  const r = rng(20261209), ids = Object.keys(BIKES).filter((b) => !['1187', '0412', '0733', '2056'].includes(b)), faults = ['battery', 'tyre', 'brake', 'light', 'chain', 'lock'];
  const labels = { battery: 'Battery not charging', tyre: 'Flat tyre', brake: 'Brake problem', light: 'Light broken', chain: 'Chain or gears', lock: 'Dock or lock stuck' };
  const techs = ['joel', 'ines', 'malik'];
  const hist = (n, from, to, medianH, spread, pctWithId, tag) => {
    for (let i = 0; i < n; i++) {
      const day = from + r() * (to - from);
      const hour = 7 + Math.floor(r() * 12), minute = Math.floor(r() * 60);
      const d = new Date(now - day * DAY); d.setHours(hour, minute, 0, 0);
      const reportedAt = d.getTime();
      const g = (r() + r() + r() + r() - 2) * 1.2;            // ~ gaussienne
      const delay = Math.min(120, Math.max(1.5, medianH * Math.exp(g * spread))) * HOUR;
      const closedAt = reportedAt + delay;
      if (closedAt > now - 20 * MIN || reportedAt > now - HOUR) continue;
      const withId = r() < pctWithId, bikeId = ids[Math.floor(r() * ids.length)], fk = faults[Math.floor(r() * faults.length)];
      const st = STATIONS[Math.floor(r() * STATIONS.length)];
      T.push({ id: `h-${tag}-${i}`, bikeId: withId ? bikeId : null, faultKey: fk, fault: labels[fk], detail: null, place: withId ? BIKES[bikeId] : st.name, zone: withId ? zoneOf(BIKES[bikeId]) : st.zone,
        reportedAt, via: withId ? 'qr' : null, status: 'repaired', assignee: techs[Math.floor(r() * 3)], assignedAt: reportedAt + 2 * HOUR, closedAt, closeAction: 'Repaired', photo: null, reports: 1 });
    }
  };
  hist(30, 8, 14, 39, 0.5, 0.72, 'a');      // avant FixFlow : WhatsApp, 28 % sans ID, médiane ~39 h
  hist(36, 0.1, 7.5, 17, 0.6, 1, 'b');      // pilote FixFlow : ID toujours là, médiane ~17 h
  /* 1187 avait déjà été réparé il y a 12 jours : « 2nd report this month » */
  T.push({ id: 'h-1187-old', bikeId: '1187', faultKey: 'tyre', fault: 'Flat tyre', detail: null, place: 'Place de la Gare', zone: 'Centre', reportedAt: now - 12 * DAY, via: 'qr',
    status: 'repaired', assignee: 'joel', assignedAt: now - 12 * DAY + HOUR, closedAt: now - 12 * DAY + 18 * HOUR, closeAction: 'Tyre repaired', photo: null, reports: 1 });
  return T;
}

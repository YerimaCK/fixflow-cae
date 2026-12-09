/* Données de référence du cas Voltéo (fictif) : stations, vélos, pannes, techniciens. */
import { nowMs } from './util.js';
export const STATIONS = [
  { name: 'Place de la Gare', zone: 'Centre' },
  { name: 'Campus Nord', zone: 'Nord' },
  { name: 'Rue des Tanneurs', zone: 'Centre' },
  { name: 'North depot', zone: 'Nord' },
  { name: 'Parc des Sources', zone: 'Sud' },
  { name: 'Marché Sud', zone: 'Sud' }
];
export const ZONES = ['Nord', 'Centre', 'Sud'];
export const zoneOf = (place) => (STATIONS.find((s) => s.name === place) || {}).zone || 'Centre';

/* Dernière station connue de chaque vélo (le vélo est suivi, jamais la personne). */
export const BIKES = {
  '1187': 'Place de la Gare', '0412': 'Campus Nord', '0733': 'Rue des Tanneurs', '2056': 'North depot',
  '0388': 'Parc des Sources', '1520': 'Marché Sud', '0905': 'Place de la Gare', '1342': 'Campus Nord',
  '0661': 'Rue des Tanneurs', '1844': 'Marché Sud', '0271': 'North depot', '0518': 'Parc des Sources'
};

export const FAULTS = {
  battery: { label: 'Battery not charging', part: 'battery pack 36 V', icon: 'battery', safety: false, options: ['Battery replaced', 'Connector fixed', 'Other'] },
  tyre:    { label: 'Flat tyre', part: 'inner tube', icon: 'alert', safety: false, options: ['Tyre repaired', 'Inner tube replaced', 'Other'] },
  brake:   { label: 'Brake problem', part: 'brake cable', icon: 'alert', safety: true, options: ['Cable tightened', 'Cable replaced', 'Other'] },
  light:   { label: 'Light broken', part: 'rear light', icon: 'alert', safety: false, options: ['Light replaced', 'Wiring fixed', 'Other'] },
  chain:   { label: 'Chain or gears', part: 'chain tool', icon: 'alert', safety: false, options: ['Chain adjusted', 'Chain replaced', 'Other'] },
  lock:    { label: 'Dock or lock stuck', part: 'lock mechanism', icon: 'alert', safety: false, options: ['Lock freed', 'Lock replaced', 'Other'] },
  other:   { label: 'Something else', part: 'basic toolkit', icon: 'alert', safety: false, options: ['Repaired on site', 'Part replaced', 'Other'] }
};
export const FAULT_ORDER = ['battery', 'tyre', 'brake', 'light', 'chain', 'lock', 'other'];

export const TECHS = [
  { id: 'joel', name: 'Joël', depot: 'Nord' },
  { id: 'ines', name: 'Inès', depot: 'Nord' },
  { id: 'malik', name: 'Malik', depot: 'Sud' }
];
export const techName = (id) => (TECHS.find((t) => t.id === id) || {}).name || '';

/* Codes de démonstration pour le scan « mauvais vélo » du prototype. */
export const WRONG = { '1187': '1178', '0412': '0421', '0733': '0737', '2056': '2065' };
export function wrongId(id) {
  if (WRONG[id]) return WRONG[id];
  const a = id.split(''); [a[2], a[3]] = [a[3], a[2]];
  const w = a.join('');
  return w === id ? id.slice(0, 3) + ((+id[3] + 1) % 10) : w;
}

/* Priorité d'une tâche (même règle pour le technicien et pour Karim) :
   urgent = moins de 6 h avant les 24 h ; high = plus de 4 h d'ancienneté ou panne de sécurité ; sinon low. */
export function prioOf(t, now = nowMs()) {
  const age = now - t.reportedAt, left = 24 * 3600000 - age;
  if (left <= 6 * 3600000) return 'urgent';
  return (age >= 4 * 3600000 || (FAULTS[t.faultKey] || {}).safety) ? 'high' : 'low';
}

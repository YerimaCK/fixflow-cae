/* Ville (US-09, version simple) : 3 KPI calculés en direct + export CSV anonymisé par zone et par heure. */
import { wide, toast } from './shell.js';
import { S } from './store.js';
import { ic, median, pad, nowMs, DAY, HOUR } from './util.js';
import { ZONES } from './data.js';
import { head, netChip, privacyFoot, paintWide } from './wideui.js';
import { register } from './registry.js';

let active = false;

/** KPI d'une fenêtre [from, to[ sur la date de signalement. */
export function kpis(tasks, from, to, now = nowMs()) {
  const w = tasks.filter((t) => t.reportedAt >= from && t.reportedAt < to);
  const repaired = w.filter((t) => t.status === 'repaired');
  const due = w.filter((t) => t.status === 'repaired' || now - t.reportedAt > DAY);       // 24 h échues ou réparées
  const within = repaired.filter((t) => t.closedAt - t.reportedAt <= DAY);
  const delays = repaired.map((t) => (t.closedAt - t.reportedAt) / HOUR);
  return {
    n: w.length, repaired: repaired.length,
    pct24: due.length ? within.length / due.length * 100 : null,
    pctId: w.length ? w.filter((t) => t.bikeId).length / w.length * 100 : null,
    medianH: median(delays)
  };
}

/** CSV agrégé : une ligne par jour, heure et zone. Aucun identifiant de vélo, de personne, de photo ni de texte libre. */
export function buildCsv(tasks) {
  const g = new Map();
  tasks.forEach((t) => {
    const d = new Date(t.reportedAt), day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, key = `${day}|${pad(d.getHours())}|${t.zone}`;
    if (!g.has(key)) g.set(key, []);
    g.get(key).push(t);
  });
  const rows = [['date', 'hour', 'zone', 'reports', 'reports_with_bike_id', 'repaired', 'repaired_within_24h', 'median_repair_hours']];
  [...g.keys()].sort().forEach((k) => {
    const [day, hour, zone] = k.split('|'), ts = g.get(k), rep = ts.filter((t) => t.status === 'repaired');
    const m = median(rep.map((t) => (t.closedAt - t.reportedAt) / HOUR));
    rows.push([day, hour, zone, ts.length, ts.filter((t) => t.bikeId).length, rep.length, rep.filter((t) => t.closedAt - t.reportedAt <= DAY).length, m === null ? '' : m.toFixed(1)]);
  });
  return rows.map((r) => r.join(',')).join('\n') + '\n';
}

const f1 = (v, u) => v === null ? '–' : (u === '%' ? Math.round(v) + ' %' : v.toFixed(1).replace('.0', '') + ' h');
function delta(cur, prev, better) {
  if (cur === null || prev === null) return '';
  const d = cur - prev; if (Math.abs(d) < 0.5) return '<span class="w-delta">same as before</span>';
  const good = better === 'up' ? d > 0 : d < 0;
  return `<span class="w-delta ${good ? 'is-good' : 'is-bad'}">${d > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d))}${better === 'up' ? ' pts' : ' h'} vs the 7 days before</span>`;
}

function render() {
  const now = nowMs(), T = S.server;
  const cur = kpis(T, now - 7 * DAY, now + 1, now), prev = kpis(T, now - 14 * DAY, now - 7 * DAY, now);
  const csv = buildCsv(T), lines = csv.trim().split('\n');
  const byZone = ZONES.map((z) => ({ z, ...kpis(T.filter((t) => t.zone === z), now - 7 * DAY, now + 1, now) }));
  paintWide(`${head('City', 'City of Valmont · service quality · demo data', netChip())}
    <p class="w-note">${ic('shield')}<span>Demo data, not real results. Last 7 days. No bike ID, no name and no position in this page or in the export.</span></p>
    <section class="w-bigkpis" aria-label="Key figures">
      <article class="w-big"><h2>Broken bikes removed in less than 24 h</h2><b data-kpi="pct24">${f1(cur.pct24, '%')}</b>
        <p>of reports whose 24 h are over or that are already repaired</p>${delta(cur.pct24, prev.pct24, 'up')}<small>City requirement: 24 h</small></article>
      <article class="w-big"><h2>Reports with a bike ID</h2><b data-kpi="pctId">${f1(cur.pctId, '%')}</b>
        <p>${cur.n} reports in the last 7 days</p>${delta(cur.pctId, prev.pctId, 'up')}<small>Before FixFlow: 72 % (28 % had no ID)</small></article>
      <article class="w-big"><h2>Median time, report to repair</h2><b data-kpi="median">${f1(cur.medianH, 'h')}</b>
        <p>${cur.repaired} repaired bikes</p>${delta(cur.medianH, prev.medianH, 'down')}<small>Before FixFlow: 39 h</small></article>
    </section>
    <section class="w-panel" aria-label="By zone"><h2>By zone, last 7 days</h2>
      <table class="w-table"><thead><tr><th>Zone</th><th>Reports</th><th>Repaired</th><th>Under 24 h</th><th>With ID</th><th>Median</th></tr></thead><tbody>
      ${byZone.map((r) => `<tr><th scope="row">${r.z}</th><td>${r.n}</td><td>${r.repaired}</td><td>${f1(r.pct24, '%')}</td><td>${f1(r.pctId, '%')}</td><td>${f1(r.medianH, 'h')}</td></tr>`).join('')}</tbody></table></section>
    <section class="w-panel" aria-label="Export"><h2>Export for the city</h2>
      <p>One line per day, hour and zone: number of reports, with bike ID, repaired, repaired within 24 h, median repair time. Nothing that points to a bike, a technician or a rider.</p>
      <button class="ff-btn ff-btn--primary ff-btn--lg" data-w="csv" type="button">${ic('download', 'ff-icon--lg', 'stroke-width:2.4')}Download CSV (${lines.length - 1} lines)</button>
      <pre class="w-pre" aria-label="Preview of the file">${lines.slice(0, 7).join('\n')}\n…</pre></section>
    ${privacyFoot}`);
}

wide.addEventListener('click', (e) => {
  if (!active || !e.target.closest('[data-w="csv"]')) return;
  const blob = new Blob([buildCsv(S.server)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'fixflow-valmont-by-zone-and-hour.csv';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('CSV downloaded');
});

export const city = { layout: 'wide', enter() { active = true; render(); }, leave() { active = false; }, refresh() { if (active) render(); }, tick() { if (active) render(); } };
register('city', city);

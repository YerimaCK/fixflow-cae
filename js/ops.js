/* Karim (US-02) : tous les signalements dans une liste en direct, filtres, attribution en 1 tap, tâches proches des 24 h. */
import { wide, toast } from './shell.js';
import { S, net, onNet, load } from './store.js';
import { apply } from './server.js';
import { ic, plate, hhmm, pad, uid, fmtAgo, leftLabel, clamp, nowMs, DAY, HOUR } from './util.js';
import { ZONES, TECHS, techName, prioOf } from './data.js';
import { head, netChip, privacyFoot, paintWide } from './wideui.js';
import { register } from './registry.js';

const F = { zone: 'all', status: 'open', prio: 'all' };
const RANK = { urgent: 0, high: 1, low: 2 };
const VIA = { qr: 'rider · QR', link: 'rider · link', manual: 'rider · ID typed', swapper: 'swapper', null: 'ops' };
let active = false, unsub = null, stamp = 0;

const enrich = (t, now) => ({ ...t, prio: prioOf(t, now), left: DAY - (now - t.reportedAt), age: now - t.reportedAt });
const NEAR = 6 * HOUR;

function render() {
  const now = nowMs(); stamp = now;
  const all = S.server.map((t) => enrich(t, now));
  const open = all.filter((t) => t.status !== 'repaired');
  const near = open.filter((t) => t.left <= NEAR).sort((a, b) => a.left - b.left);
  const doneDay = all.filter((t) => t.status === 'repaired' && now - t.closedAt < DAY).length;
  let list = all.filter((t) => (F.zone === 'all' || t.zone === F.zone)
    && (F.status === 'all' ? true : F.status === 'open' ? t.status !== 'repaired' : F.status === 'reported' ? t.status === 'reported' : F.status === 'assigned' ? t.status === 'assigned' : t.status === 'repaired')
    && (F.prio === 'all' || (t.status !== 'repaired' && t.prio === F.prio)));
  list = list.sort((a, b) => (a.status === 'repaired') - (b.status === 'repaired') || (a.status === 'repaired' ? b.closedAt - a.closedAt : RANK[a.prio] - RANK[b.prio] || a.left - b.left));
  const shown = list.slice(0, 40);

  const grp = (key, label, opts) => `<div class="w-filter" role="group" aria-label="${label}"><span class="w-filter__label">${label}</span>${opts.map(([v, l]) =>
    `<button class="w-chip${F[key] === v ? ' is-on' : ''}" data-w="filter" data-key="${key}" data-val="${v}" aria-pressed="${F[key] === v}" type="button">${l}</button>`).join('')}</div>`;

  const assignBtns = (t) => t.status === 'repaired' ? '' : `<div class="w-assign" role="group" aria-label="Assign bike ${t.bikeId}">${TECHS.map((x) =>
    `<button class="w-chip w-chip--assign${t.assignee === x.id ? ' is-on' : ''}" data-w="assign" data-task="${t.id}" data-tech="${x.id}" aria-pressed="${t.assignee === x.id}" type="button">${x.name}<span>${x.depot}</span></button>`).join('')}</div>`;

  const row = (t) => {
    const done = t.status === 'repaired', pct = clamp(t.age / DAY * 100, 0, 100), over = t.left <= 0;
    return `<article class="w-row${!done && t.left <= NEAR ? ' is-near' : ''}${!done && over ? ' is-over' : ''}" id="row-${t.bikeId}" data-bike="${t.bikeId || ''}">
      ${plate(t.bikeId || '----')}
      <div class="w-row__main"><h3>${t.fault}${t.reports > 1 ? ` <span class="ff-tag">${t.reports} reports</span>` : ''}</h3>
        <p class="ff-meta">${ic('pin')}<strong>${t.place}</strong> · ${t.zone} · ${ic('clock')}${fmtAgo(t.age)} · ${VIA[t.via] || 'ops'}${t.photo ? ' · photo' : ''}</p></div>
      <div class="w-row__time">${done ? `<span class="ff-sla__ok">Repaired ${hhmm(t.closedAt)}</span>`
        : `<span class="w-left${t.prio === 'urgent' ? ' is-urgent' : ''}${over ? ' is-over' : ''}">${t.prio === 'urgent' ? 'URGENT · ' : ''}${leftLabel(t.left)}</span>
           <span class="ff-deadline"><span class="ff-deadline__fill" style="--p:${pct}%"></span></span>`}</div>
      <div class="w-row__status"><span class="w-status w-status--${t.status}">${t.status === 'reported' ? 'Reported' : t.status === 'assigned' ? 'In progress' : 'Repaired'}</span>${t.assignee ? `<span class="w-who">${techName(t.assignee)}</span>` : ''}</div>
      ${assignBtns(t)}</article>`;
  };

  paintWide(`${head('Operations', 'Karim · Head of Operations · live list', netChip())}
    <section class="w-kpis" aria-label="Summary">
      <div class="w-kpi"><b>${open.length}</b><span>Open tasks</span></div>
      <div class="w-kpi w-kpi--warn"><b>${near.length}</b><span>Close to 24 h (6 h or less)</span></div>
      <div class="w-kpi"><b>${open.filter((t) => t.status === 'reported').length}</b><span>Not assigned yet</span></div>
      <div class="w-kpi w-kpi--ok"><b>${doneDay}</b><span>Repaired in the last 24 h</span></div>
    </section>
    ${near.length ? `<section class="w-near" aria-label="Close to 24 h"><h2>${ic('alert', 'ff-icon--lg')} Close to the 24 h limit</h2><div class="w-near__list">${near.map((t) =>
      `<button class="w-near__item${t.left <= 0 ? ' is-over' : ''}" data-w="jump" data-bike="${t.bikeId}" type="button">${plate(t.bikeId)}<span><b>${leftLabel(t.left)}</b><em>${t.assignee ? techName(t.assignee) : 'not assigned'}</em></span></button>`).join('')}</div></section>` : ''}
    <section class="w-filters" aria-label="Filters">
      ${grp('zone', 'Zone', [['all', 'All'], ...ZONES.map((z) => [z, z])])}
      ${grp('status', 'Status', [['open', 'Open'], ['reported', 'Not assigned'], ['assigned', 'In progress'], ['repaired', 'Repaired'], ['all', 'All']])}
      ${grp('prio', 'Urgency', [['all', 'All'], ['urgent', 'Urgent'], ['high', 'High'], ['low', 'Low']])}
    </section>
    <p class="w-count" role="status">${list.length} task${list.length === 1 ? '' : 's'}${list.length > shown.length ? ` (showing ${shown.length})` : ''} · updated ${hhmm(now)}:${pad(new Date(now).getSeconds())}</p>
    <section class="w-list" aria-label="Tasks">${shown.length ? shown.map(row).join('') : '<p class="ff-empty">No task matches these filters.</p><button class="ff-btn ff-btn--primary" data-w="clear" type="button" style="justify-self:center;align-self:center;margin:0 auto">Clear filters</button>'}</section>
    ${privacyFoot}`);
}

async function assign(taskId, tech) {
  if (!net.online) { toast('Offline: assignment needs the network'); return; }
  await apply({ id: uid(), type: 'assign', taskId, tech, at: nowMs() });
  await load(); render();
  toast('Assigned to ' + techName(tech));
}

wide.addEventListener('click', (e) => {
  if (!active) return;
  const t = e.target.closest('[data-w]'); if (!t) return;
  const a = t.dataset.w;
  if (a === 'filter') { F[t.dataset.key] = t.dataset.val; render(); }
  else if (a === 'clear') { F.zone = 'all'; F.status = 'open'; F.prio = 'all'; render(); }
  else if (a === 'assign') assign(t.dataset.task, t.dataset.tech);
  else if (a === 'jump') {
    F.zone = 'all'; F.status = 'open'; F.prio = 'all'; render();
    const r = document.getElementById('row-' + t.dataset.bike); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('is-flash'); }
  }
});

export const ops = {
  layout: 'wide',
  enter() { active = true; if (!unsub) unsub = onNet(() => { if (active) render(); }); render(); },
  leave() { active = false; if (unsub) { unsub(); unsub = null; } },
  refresh() { if (active) render(); },
  tick() { if (active) render(); }
};
register('ops', ops);

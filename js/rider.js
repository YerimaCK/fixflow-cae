/* Rider (US-01) et swapper (US-04) : même parcours « signaler un vélo cassé ».
   Enregistre : vélo, panne, heure, lieu du VÉLO. Jamais la position de la personne, aucun compte. */
import { phone, paintPhone, toast, sbIcons } from './shell.js';
import { S, net, onNet, enqueue, flush } from './store.js';
import { ic, plate, hhmm, uid, esc, fmtRepair, fmtAgo, nowMs, DAY } from './util.js';
import { BIKES, FAULTS, FAULT_ORDER, STATIONS, zoneOf, techName } from './data.js';
import { SVG_SCAN_FEED, SVG_DONE_BIKE } from './copy.js';
import { attachScanner, parseBikeId } from './scan.js';
import { register } from './registry.js';

const DEMO_BIKE = '1844';           // vélo sans tâche ouverte, utilisé par le scan de démo
const MINE = 'ff.myReports';
const mine = () => { try { return JSON.parse(localStorage.getItem(MINE) || '[]'); } catch (_) { return []; } };
const remember = (id) => { try { const a = mine().filter((x) => x !== id); a.unshift(id); localStorage.setItem(MINE, JSON.stringify(a.slice(0, 8))); } catch (_) { /* stockage bloqué : tant pis */ } };

const COPYR = {
  rider: { prefix: '#/report', title: 'Report a broken bike', done: 'Report sent', via: 'qr' },
  swapper: { prefix: '#/swapper', title: 'Report a broken bike', done: 'Logged', via: 'swapper' }
};

function createView(role) {
  const C = COPYR[role];
  let form = { bikeId: null, faultKey: null, photo: null, station: null, via: C.via, existing: null };
  let sub = '', param = '', el = null, unsub = null, cleanup = null, flash = null, sending = false, trackId = null;

  const sb = (v = '') => `<div class="ff-statusbar ${v}"><span class="clk">${hhmm(nowMs())}</span><span class="ff-statusbar__icons">${sbIcons(net.online)}</span></div>`;
  const bar = (title, back) => `<header class="ff-appbar ff-appbar--compact ff-appbar--light"><div class="ff-appbar__row">
      <a class="ff-iconbtn" href="${back}" aria-label="Back">${ic('back', 'ff-icon--lg')}</a><h1 class="ff-appbar__title">${title}</h1></div></header>`;
  const foot = `<p class="ff-footer-note">${ic('bike', 'ff-icon--sm')}We track bikes, not people. No account, no location saved.</p>`;
  const offBanner = () => !net.online ? `<div class="ff-banner ff-banner--offline">${ic('phone')}<span><strong>Offline.</strong> Your report is saved on this phone and will be sent automatically.</span></div>` : '';

  const openTask = (bikeId) => S.server.find((t) => t.bikeId === bikeId && t.status !== 'repaired');
  const pendingCreate = (id) => (S.outbox.find((o) => o.type === 'create' && o.task.id === id) || {}).task;
  const taskOf = (id) => S.server.find((t) => t.id === id) || pendingCreate(id);

  /* ---------- écrans ---------- */
  function screenHome() {                                   // swapper : accueil pendant un échange de batterie
    return { cls: '', html: `${sb('ff-statusbar--on-dark')}
      <header class="ff-appbar"><div class="ff-appbar__row"><a class="ff-appbar__brand" href="#/" style="color:inherit;text-decoration:none;min-height:48px"><span class="ff-appbar__brand-mark">${ic('bike', 'ff-icon--sm', 'stroke-width:2.6')}</span>FixFlow</a></div>
        <h1 class="ff-appbar__greeting">Battery swap</h1><p class="ff-appbar__sub">Swapper view · demo</p></header>
      ${offBanner()}
      <main class="ff-body ff-stack">
        <div class="ff-panel"><h2 class="ff-fault__title">See a broken bike?</h2>
          <p class="ff-fault__detail">One tap during the swap. We record the bike, the fault and the time. Never your position.</p></div>
        <a class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" href="${C.prefix}/new">${ic('alert', 'ff-icon--lg', 'stroke-width:2.4')}Report a broken bike</a>
        ${foot}</main>` };
  }

  function screenPick() {
    const list = mine().map(taskOf).filter(Boolean);
    return { cls: 'scr--white', html: `${sb()}${bar(C.title, role === 'swapper' ? C.prefix : '#/')}${offBanner()}
      <main class="ff-body ff-stack">
        <div><h2 class="ff-fault__title">Which bike?</h2><p class="ff-fault__detail">Scan the QR sticker on the frame, or type the 4-digit number.</p></div>
        <a class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" href="${C.prefix}/scan">${ic('qr', 'ff-icon--lg', 'stroke-width:2.4')}Scan QR</a>
        <form data-r="bike" novalidate class="ff-stack">
          <label class="ff-field"><span class="ff-field__label">Bike number</span>
            <input class="ff-input" id="bikeNum" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" placeholder="1844" aria-describedby="bikeErr"></label>
          <p id="bikeErr" class="ff-error" hidden>Enter the 4 digits written on the frame.</p>
          <button class="ff-btn ff-btn--secondary ff-btn--block" type="submit">Continue</button>
        </form>
        ${role === 'rider' && list.length ? `<p class="ff-section-title">Your reports on this phone</p>${list.map((t) => `<a class="ff-job-card ff-job-card--compact" href="#/report/track-${t.id}"><div class="ff-job-card__main">${plate(t.bikeId)}<div><h3 class="ff-job-card__fault">${t.fault}</h3><p class="ff-meta">${ic('clock')}${statusLabel(t)}</p></div>${ic('chev', 'ff-icon--lg ff-job-card__chev')}</div></a>`).join('')}` : ''}
        ${foot}</main>` };
  }

  function screenScan() {
    return { cls: 'scr--dark', html: `${sb('ff-statusbar--clear')}
      <div class="ff-scanner">
        <div class="ff-scanner__feed"><video class="ff-scanner__video" playsinline muted aria-label="Camera"></video>${SVG_SCAN_FEED.replace('>1187</text>', '>' + DEMO_BIKE + '</text>')}</div>
        <div class="ff-scanner__top"><a class="ff-iconbtn ff-iconbtn--glass" href="${C.prefix}${role === 'swapper' ? '/new' : ''}" aria-label="Close scanner">${ic('x', 'ff-icon--lg')}</a>
          <div class="ff-scanner__title">Scan the bike<p class="ff-scanner__sub">Point at the QR sticker on the frame</p></div></div>
        <div class="ff-viewfinder" role="button" aria-label="Scan" data-act="viewfinder">
          <span class="ff-viewfinder__corner ff-viewfinder__corner--tl"></span><span class="ff-viewfinder__corner ff-viewfinder__corner--tr"></span>
          <span class="ff-viewfinder__corner ff-viewfinder__corner--bl"></span><span class="ff-viewfinder__corner ff-viewfinder__corner--br"></span><span class="ff-viewfinder__line"></span></div>
        <div class="ff-scanner__bottom"><span class="ff-hint-pill" id="hint">${ic('tap')}<span>Tap the frame to scan</span></span>
          <button class="ff-hint-pill ff-hint-pill--btn" data-act="manual" type="button">${ic('qr', 'ff-icon--sm')}Enter bike ID</button></div>
      </div>
      <div class="ff-scrim" data-act="manual-close" style="opacity:0;pointer-events:none;transition:opacity var(--ff-dur-slow) var(--ff-ease)"></div>
      <section class="ff-sheet is-hidden" aria-label="Enter bike ID"><div class="ff-sheet__handle"></div>
        <div class="ff-sheet__head"><h2 class="ff-sheet__title">Enter bike ID</h2></div>
        <form data-manual novalidate><label class="ff-field"><span class="ff-field__label">The 4-digit number on the frame</span>
          <input class="ff-input" id="manualId" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" placeholder="${DEMO_BIKE}"></label>
          <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" type="submit" style="margin-top:16px">${ic('check', 'ff-icon--lg', 'stroke-width:2.6')}Check bike</button></form></section>`,
      after: (e) => attachScanner(e, { hintCamera: 'Looking for the QR…', demo: () => DEMO_BIKE, onText: (t) => onBikeText(t) }) };
  }

  function screenForm() {
    const known = BIKES[form.bikeId];
    const ready = !!form.faultKey && (known || form.station) && !sending;
    return { cls: 'scr--white', html: `${sb()}${bar(C.title, C.prefix + (role === 'swapper' ? '/new' : ''))}${offBanner()}
      <main class="ff-body ff-stack">
        <div class="ff-panel" style="display:flex;gap:14px;align-items:center">${plate(form.bikeId)}
          <div><h2 class="ff-fault__title">${known ? esc(known) : 'Bike not in the demo list'}</h2><p class="ff-fault__detail">${known ? 'Last known station of this bike' : 'Choose its station below'}</p></div></div>
        ${form.existing ? `<div class="ff-banner ff-banner--offline" style="border-radius:12px" role="status">${ic('alert')}<span><strong>Already reported.</strong> Bike ${form.bikeId} has an open job. Your report will be added to it. <a href="${C.prefix}/track-${form.existing}" data-r="follow" style="color:inherit;font-weight:700;display:inline-flex;align-items:center;min-height:48px">Follow this repair</a></span></div>` : ''}
        ${known ? '' : `<label class="ff-field"><span class="ff-field__label">Where is the bike?</span><select class="ff-select" data-r="station"><option value="">Choose a station</option>${STATIONS.map((s) => `<option${form.station === s.name ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>`}
        <div><p class="ff-step-label"><span class="ff-step-label__n">1</span>What is wrong?</p>
          <div class="ff-choices" role="radiogroup" aria-label="Fault">${FAULT_ORDER.map((k) => { const on = form.faultKey === k; return `<button class="ff-chip${on ? ' is-selected' : ''}" role="radio" aria-checked="${on}" data-r="fault" data-arg="${k}"><span class="ff-chip__radio">${on ? ic('check', 'ff-icon--sm', 'stroke-width:3.2') : ''}</span>${FAULTS[k].label}</button>`; }).join('')}</div></div>
        <div><p class="ff-step-label"><span class="ff-step-label__n">2</span>Add a photo <span style="font-weight:500">(optional)</span></p>
          ${form.photo ? `<div class="ff-photo"><img src="${form.photo}" alt="Your photo" style="display:block;width:100%;max-height:200px;object-fit:cover"></div><button class="ff-btn ff-btn--ghost ff-btn--block" data-r="photo-clear" type="button">Remove photo</button>`
            : `<label class="ff-btn ff-btn--secondary ff-btn--block" style="cursor:pointer">${ic('camera', 'ff-icon--lg')}Take or choose a photo<input type="file" accept="image/*" data-r="photo" hidden></label>`}</div>
        ${foot}</main>
      <div class="ff-action-bar ff-action-bar--bare"><button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block${ready ? '' : ' is-disabled'}" data-r="send" ${ready ? '' : 'aria-disabled="true"'} type="button">${ic('check', 'ff-icon--lg', 'stroke-width:2.6')}Send report</button></div>` };
  }

  const STEP = (done, label, time) => `<li${done ? '' : ' class="is-pending"'}><span class="ff-steps__dot">${ic(done ? 'check' : 'clock')}</span>${label}<span class="ff-steps__time">${time}</span></li>`;
  function statusLabel(t) {
    if (!S.server.find((x) => x.id === t.id)) return 'Saved on your phone';
    return t.status === 'repaired' ? 'Repaired' : t.status === 'assigned' ? 'In progress' : 'Reported';
  }

  function screenTrack(id) {
    const t = taskOf(id);
    if (!t) return { cls: 'scr--white', html: `${sb()}${bar('Your report', C.prefix)}<main class="ff-body ff-body--center"><p class="ff-result__text">We could not find this report on this phone.</p><a class="ff-btn ff-btn--primary" style="margin-top:16px" href="${C.prefix}">Back</a></main>` };
    const queued = !S.server.find((x) => x.id === id);
    const st = t.status;
    const title = role === 'swapper'
      ? (queued ? 'Saved on your phone' : 'Logged. Thanks!')
      : (queued ? 'Saved on your phone' : st === 'repaired' ? `Bike ${t.bikeId} is back in service` : st === 'assigned' ? 'A technician is on it' : 'Report sent. Thanks!');
    const text = role === 'swapper'
      ? `Bike ${t.bikeId} · ${t.fault} · ${hhmm(t.reportedAt)}. Your position is not recorded.`
      : queued ? 'We will send it as soon as you are back online.'
      : st === 'repaired' ? `Fixed ${fmtRepair(t.closedAt - t.reportedAt)} after your report.`
      : st === 'assigned' ? `${techName(t.assignee) ? 'Technician ' + techName(t.assignee) + ' has' : 'A technician has'} the job for bike ${t.bikeId}.`
      : `Bike ${t.bikeId} · ${t.fault}. A technician gets one clear job.`;
    const steps = role === 'swapper' ? '' : `<ol class="ff-steps" style="margin-top:28px" aria-label="Status">
        ${STEP(!queued, queued ? 'Saved on your phone' : 'Reported', hhmm(t.reportedAt))}
        ${STEP(!queued && st !== 'reported', 'In progress', st !== 'reported' && !queued ? hhmm(t.assignedAt || t.reportedAt) : 'Waiting for a technician')}
        ${STEP(st === 'repaired', 'Repaired', st === 'repaired' ? hhmm(t.closedAt) : '')}</ol>`;
    return { cls: 'scr--white', html: `${sb()}${bar(role === 'swapper' ? 'Report logged' : 'Your report', role === 'swapper' ? C.prefix : '#/')}${offBanner()}
      <main class="ff-body ff-body--center">
        ${flash ? `<p class="ff-banner ff-banner--offline" style="border-radius:12px;margin-bottom:16px;width:100%;text-align:left" role="status">${flash}</p>` : ''}
        <div class="ff-result"><span class="ff-result__icon ff-result__icon--${st === 'repaired' && !queued ? 'ok' : 'saved'} ff-pop">${ic(queued ? 'clock' : 'check')}</span>
          <div>${plate(t.bikeId, 'ff-plate--lg')}</div>
          <h2 class="ff-result__title">${title}</h2><p class="ff-result__text">${text}</p></div>
        ${steps}
        ${foot}</main>
      <div class="ff-action-bar ff-action-bar--bare ff-action-bar--stack">
        <a class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" href="${C.prefix}${role === 'swapper' ? '/new' : ''}">${role === 'swapper' ? 'Report another bike' : 'Report another bike'}</a>
        <a class="ff-btn ff-btn--ghost ff-btn--block" href="#/">Back to roles</a></div>` };
  }

  /* ---------- actions ---------- */
  function paint(spec) {
    if (cleanup) { cleanup(); cleanup = null; }
    el = paintPhone(spec.html, spec.cls);
    if (spec.after) cleanup = spec.after(el);
    el.querySelectorAll('input[type=file]').forEach((i) => i.addEventListener('change', onPhoto));
  }

  function onBikeText(text) {
    const id = parseBikeId(text);
    if (!id) { toast('This is not a FixFlow bike QR'); return false; }
    chooseBike(id, role === 'rider' ? 'qr' : 'swapper', true);
    return true;
  }
  function chooseBike(id, via, fromScan, replace) {
    const nav = (h) => { if (replace) location.replace(h); else location.hash = h; };
    const open = openTask(id);
    form = { bikeId: id, faultKey: null, photo: null, station: null, via: role === 'swapper' ? 'swapper' : (via || 'manual'), existing: open ? open.id : null };
    const go = () => nav(C.prefix + '/form');
    if (fromScan) setTimeout(go, 350); else go();
  }

  async function onPhoto(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      const bmp = await createImageBitmap(f); const max = 640, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      form.photo = c.toDataURL('image/jpeg', 0.7);
    } catch (_) { toast('This photo could not be read'); return; }
    paint(screenForm());
  }

  async function send() {
    if (sending || !form.faultKey) return;
    const place = BIKES[form.bikeId] || form.station; if (!place) return;
    sending = true; paint(screenForm());
    const task = { id: 'T-' + uid(), bikeId: form.bikeId, faultKey: form.faultKey, fault: FAULTS[form.faultKey].label, detail: null, place, zone: zoneOf(place),
      reportedAt: nowMs(), via: form.via, status: 'reported', assignee: null, assignedAt: null, closedAt: null, closeAction: null, photo: form.photo || null, reports: 1 };
    const op = await enqueue({ role, type: 'create', task });
    remember(task.id);
    let id = task.id, dup = false;
    if (net.online) { const res = await flush(role); const r = res[op.id]; if (r && r.dupOf) { id = r.dupOf; dup = true; remember(id); } }
    sending = false; flash = dup ? `Bike ${form.bikeId} was already reported. We added your report to it.` : null;
    form = { bikeId: null, faultKey: null, photo: null, station: null, via: C.via, existing: null };
    location.hash = C.prefix + '/track-' + id;
  }

  const onClick = (e) => {
    const t = e.target.closest('[data-r]'); if (!t) return;
    const a = t.dataset.r;
    if (a === 'fault') { form.faultKey = t.dataset.arg; paint(screenForm()); }
    else if (a === 'send') send();
    else if (a === 'photo-clear') { form.photo = null; paint(screenForm()); }
  };
  const onSubmit = (e) => {
    const f = e.target.closest('form[data-r="bike"]'); if (!f) return;
    e.preventDefault();
    const v = el.querySelector('#bikeNum').value.trim();
    if (!/^\d{4}$/.test(v)) { el.querySelector('#bikeErr').hidden = false; el.querySelector('#bikeNum').setAttribute('aria-invalid', 'true'); el.querySelector('#bikeNum').focus(); return; }
    chooseBike(v, 'manual');
  };
  const onChange = (e) => { if (e.target.matches('select[data-r="station"]')) { form.station = e.target.value || null; paint(screenForm()); } };
  phone.addEventListener('click', (e) => { if (active) onClick(e); });
  phone.addEventListener('submit', (e) => { if (active) onSubmit(e); });
  phone.addEventListener('change', (e) => { if (active) onChange(e); });

  /* ---------- cycle de vie ---------- */
  let active = false;
  function render() {
    if (sub === 'scan') return paint(screenScan());
    if (sub === 'form') { if (!form.bikeId) { location.replace(C.prefix + (role === 'swapper' ? '/new' : '')); return; } return paint(screenForm()); }
    if (sub.startsWith('track-')) { trackId = sub.slice(6); if (role === 'rider' && taskOf(trackId)) remember(trackId); return paint(screenTrack(trackId)); }
    if (role === 'swapper' && sub !== 'new') return paint(screenHome());
    return paint(screenPick());
  }
  return {
    layout: 'phone',
    async enter(r) {
      active = true;
      const parts = r.parts.slice(1); sub = parts[0] || ''; param = r.q.get('bike') || '';
      if (!unsub) unsub = onNet(() => { if (!active) return; if (net.online) flush(role).then(() => render()).catch(() => {}); else if (sub.startsWith('track-') || sub === '') render(); });
      if (net.online) { try { await flush(role); } catch (_) { /* hors ligne de fait */ } }
      const b = /^\d{4}$/.test(param) ? param : null;
      if (role === 'rider' && b && !sub) { chooseBike(b, 'qr', false, true); return; }
      if (!sub.startsWith('track-')) flash = null;
      render();
    },
    leave() { active = false; if (cleanup) { cleanup(); cleanup = null; } if (unsub) { unsub(); unsub = null; } },
    refresh() { if (!active) return; if (sub.startsWith('track-') || sub === '') render(); },
    tick() { if (active && sub.startsWith('track-')) render(); }
  };
}

const rider = createView('rider'), swapper = createView('swapper');
register('rider', rider); register('report', rider); register('swapper', swapper);

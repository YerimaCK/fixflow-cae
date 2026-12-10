/* Parcours technicien (Joël). Écrans, textes et enchaînements du prototype ../index.html,
   branchés sur des données réelles : tâches (IndexedDB), temps restant en direct, scan, file d'attente hors ligne. */
import { phone, toast, typing, sbIcons as sbIconsFor } from './shell.js';
import { S, net, onNet, enqueue, flush, pull, pendingOps } from './store.js';
import { ic, plate, diffId, hhmm, sleep, clamp, fmtAgo, fmtRepair, leftLabel, ordinal, sameDay, nowMs, LIVE, esc, setPhase, raiseFloor, HOUR, DAY } from './util.js';
import { FAULTS, wrongId, prioOf } from './data.js';
import { COPY, SVG_PHOTO, SVG_PHOTO_GENERIC, SVG_MAP, SVG_DONE_BIKE, SVG_SCAN_FEED } from './copy.js';
import { attachScanner, parseBikeId } from './scan.js';
import { demoReset } from './reset.js';

/* Textes ajoutés à l'app réelle (le reste vient du prototype) */
const COPY2 = { enterId: 'Enter bike ID', enterIdTitle: 'Enter bike ID', enterIdHint: 'The 4-digit number on the frame', check: 'Check bike', looking: 'Looking for the QR…', notQr: 'This is not a FixFlow bike QR', over: 'over 24 h' };

/* =====================================================================
   1. Tâche stockée -> forme « JOBS » du prototype (les écrans ne touchent jamais à IndexedDB)
   ===================================================================== */
const VIA_LONG = { qr: 'by a rider, via QR scan', link: 'by a rider, via link', manual: 'by a rider, ID typed', swapper: 'by a swapper, during a battery swap' };
const VIA_SHORT = { qr: 'by a rider (QR)', link: 'by a rider (link)', manual: 'by a rider (ID typed)', swapper: 'by a swapper' };

/* Démo : « Morning, Joël » (08:45). Avec ?live=1 : selon l'heure réelle. */
function greeting() {
  if (!LIVE) return COPY.greeting;
  const h = new Date(nowMs()).getHours();
  return COPY.greeting.replace('Morning', h >= 5 && h < 12 ? 'Morning' : h >= 12 && h < 18 ? 'Afternoon' : 'Evening');
}

function toJob(t, now = nowMs()) {
  const f = FAULTS[t.faultKey] || FAULTS.other;
  const age = now - t.reportedAt, left = DAY - age;
  const prio = prioOf(t, now);
  const yesterday = !sameDay(t.reportedAt, now) && age < 2 * DAY && new Date(t.reportedAt).getDate() === new Date(now - DAY).getDate();
  return {
    id: t.bikeId || '----', taskId: t.id, prio, fault: t.fault, detail: t.detail, place: t.place,
    ago: fmtAgo(age), reportedAt: t.reportedAt,
    reported: yesterday ? 'Reported ' + hhmm(t.reportedAt) + ' yesterday' : 'Reported ' + fmtAgo(age),
    via: VIA_LONG[t.via] || null, viaShort: VIA_SHORT[t.via] || null,
    bring: f.part, bringIcon: f.icon, history: t.history >= 2 ? ordinal(t.history) + ' report on this bike this month' : null,
    timeLeft: leftLabel(left), deadlinePct: clamp(age / DAY * 100, 0, 100), left,
    wrong: wrongId(t.bikeId || '0000'), options: f.options, photo: t.photo
  };
}
const closedTaskIds = () => new Set(pendingOps('tech', 'close').map((o) => o.taskId));
const RANK = { urgent: 0, high: 1, low: 2 };
function jobs() {
  const closed = closedTaskIds(), now = nowMs();
  return S.device.filter((t) => !closed.has(t.id)).map((t) => toJob(t, now)).sort((a, b) => RANK[a.prio] - RANK[b.prio] || a.left - b.left);
}
function jobById(id) {
  const t = S.device.find((x) => x.bikeId === id);
  if (t) return toJob(t);
  return (state.lastClosed && state.lastClosed.bikeId === id) ? state.lastClosed.job : null;
}

/* =====================================================================
   2. ÉTAT
   ===================================================================== */
const state = { jobId: null, choice: null, note: '', lastClosed: null, syncedAt: null, syncing: false, wrongGot: null, wrongAt: 0, nextWrong: false };
let active = false, current = null, busy = false, syncing = false, ticker = null;
const clk = () => hhmm(nowMs());
const sbIcons = () => sbIconsFor(net.online);
const go = (route) => { location.hash = '#' + route; };
const replace = (route) => { location.replace('#' + route); };
const pendingClose = () => !!state.lastClosed && pendingOps('tech', 'close').some((o) => o.taskId === state.lastClosed.taskId);
const lastSyncText = () => hhmm(S.meta.lastSync || nowMs());

function statusbar(time, variant = '') {
  return `<div class="ff-statusbar ${variant}" data-clock><span class="clk">${time}</span><span class="ff-statusbar__icons" data-act="toggle-net">${sbIcons()}</span></div>`;
}

/* =====================================================================
   3. ÉCRANS — chacun renvoie { key, cls, html, after?(el) }
   ===================================================================== */
function syncChip() {
  if (state.syncing) return `<span class="ff-sync-chip ff-sync-chip--syncing" data-act="toggle-net" data-hold><span class="ff-sync-chip__dot"></span>${COPY.syncing}</span>`;
  if (!net.online) return `<span class="ff-sync-chip ff-sync-chip--offline" data-act="toggle-net" data-hold>${ic('wifi-off', 'ff-icon--sm')}${COPY.syncOffline(lastSyncText())}</span>`;
  return `<span class="ff-sync-chip ff-sync-chip--online" data-act="toggle-net" data-hold><span class="ff-sync-chip__dot"></span>${COPY.syncOnline(lastSyncText())}</span>`;
}

function jobCard(j) {
  const urgent = j.prio === 'urgent';
  const hivis = urgent ? `<div class="ff-hivis"><span class="ff-hivis__label">${COPY.urgent} · <b>${j.timeLeft}</b></span><span class="ff-deadline"><span class="ff-deadline__fill" style="--p:${j.deadlinePct}%"></span></span><span class="ff-hivis__limit">${COPY.limit24}</span></div>` : '';
  const line2 = urgent
    ? `<p class="ff-meta">${ic(j.viaShort ? 'qr' : 'clock')}${j.ago}${j.viaShort ? ' ' + j.viaShort : ''}</p>`
    : `<p class="ff-meta">${ic('clock')}${j.ago}<span class="ff-priority ff-priority--${j.prio}" style="margin-left:auto">${COPY.priority[j.prio]}</span></p>`;
  return `<a class="ff-job-card${urgent ? ' ff-job-card--urgent' : ''}" href="#job-${j.id}">${hivis}
    <div class="ff-job-card__main">${plate(j.id)}
      <div><h3 class="ff-job-card__fault">${j.fault}</h3><p class="ff-meta">${ic('pin')}<strong>${j.place}</strong></p>${line2}</div>
      ${ic('chev', 'ff-icon--lg ff-job-card__chev')}</div></a>`;
}

function screenJobs() {
  const list = jobs();
  return { key: 'jobs', cls: '', html: `
    ${statusbar(clk(), 'ff-statusbar--on-dark')}
    <header class="ff-appbar">
      <div class="ff-appbar__row">
        <span class="ff-appbar__brand"><span class="ff-appbar__brand-mark">${ic('bike', 'ff-icon--sm', 'stroke-width:2.6')}</span>${COPY.brand}</span>
        ${syncChip()}
      </div>
      <h1 class="ff-appbar__greeting">${greeting()}</h1>
      <p class="ff-appbar__sub">${COPY.jobsCount(list.length)}</p>
    </header>
    ${!net.online ? `<div class="ff-banner ff-banner--offline">${ic('phone')}<span>${COPY.offlineBanner}</span></div>` : ''}
    <main class="ff-body ff-stack">${list.length ? list.map(jobCard).join('') : `<p class="ff-empty">${COPY.noJobs}</p><button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" data-act="restart" type="button">${ic('repeat', 'ff-icon--lg', 'stroke-width:2.4')}Restart demo</button>`}</main>` };
}

function photoBlock(j) {
  if (j.photo === 'demo-1187') return `<div class="ff-photo">${SVG_PHOTO}<span class="ff-photo__caption">${ic('qr', 'ff-icon--sm')}${COPY.riderPhoto}</span></div>`;
  if (j.photo) return `<div class="ff-photo"><img src="${j.photo}" alt="Rider photo of bike ${j.id}" style="display:block;width:100%;max-height:260px;object-fit:cover"><span class="ff-photo__caption">${ic('qr', 'ff-icon--sm')}${COPY.riderPhoto}</span></div>`;
  return `<div class="ff-photo ff-photo--generic">${SVG_PHOTO_GENERIC}<span class="ff-photo__caption">${ic('qr', 'ff-icon--sm')}${COPY.reportPhoto}</span></div>`;
}

function screenDetail(id) {
  const j = jobById(id); const urgent = j.prio === 'urgent';
  return { key: 'job-' + id, cls: '', html: `
    ${statusbar(clk(), 'ff-statusbar--on-dark')}
    <header class="ff-appbar ff-appbar--compact"><div class="ff-appbar__row">
      <button class="ff-iconbtn" data-act="go" data-arg="jobs" aria-label="Back to my jobs">${ic('back', 'ff-icon--lg')}</button>
      <h1 class="ff-appbar__title">${COPY.detailTitle(j.id)}</h1></div></header>
    ${urgent ? `<div class="ff-hivis"><span class="ff-hivis__label">${COPY.urgent} · <b>${j.timeLeft}</b></span><span class="ff-deadline"><span class="ff-deadline__fill" style="--p:${j.deadlinePct}%"></span></span><span class="ff-hivis__limit">${COPY.limit24city}</span></div>` : ''}
    <main class="ff-body ff-stack">
      ${photoBlock(j)}
      <div class="ff-panel" style="display:flex;gap:14px;align-items:center">${plate(j.id)}
        <div><h2 class="ff-fault__title">${j.fault}</h2>${j.detail ? `<p class="ff-fault__detail">${j.detail}</p>` : `<p class="ff-fault__detail">${j.place}</p>`}</div></div>
      <div class="ff-bring"><span class="ff-bring__icon">${ic(j.bringIcon, 'ff-icon--lg')}</span><span class="ff-bring__text">${COPY.bring(j.bring)}</span></div>
      <div class="ff-panel ff-panel--flush">
        <div class="ff-row"><span class="ff-row__icon">${ic('pin')}</span><span><strong>${j.place}</strong></span><span class="ff-map">${SVG_MAP.replace('Place de la Gare', j.place)}</span></div>
        <div class="ff-row"><span class="ff-row__icon">${ic(j.via ? 'qr' : 'clock')}</span><span>${j.reported}${j.via ? `<span class="ff-row__sub">${j.via}</span>` : ''}</span></div>
      </div>
      ${j.history ? `<p class="ff-history">${ic('repeat', 'ff-icon--sm')}${j.history}</p>` : ''}
    </main>
    <div class="ff-action-bar">
      <button class="ff-btn ff-btn--secondary" style="padding:0 16px" data-act="maps">${ic('nav')}${COPY.navigate}</button>
      <button class="ff-btn ff-btn--primary ff-btn--lg" style="justify-content:flex-start;padding:0 18px" data-act="go" data-arg="scan">
        ${ic('qr', 'ff-icon--lg', 'stroke-width:2.4')}<span class="ff-btn__stack"><span class="ff-btn__over">${COPY.atBike}</span>${COPY.scanQr}</span></button>
    </div>` };
}

function screenScan() {
  const j = jobById(state.jobId);
  return { key: 'scan', cls: 'scr--dark', html: `
    ${statusbar(clk(), 'ff-statusbar--clear')}
    <div class="ff-scanner">
      <div class="ff-scanner__feed"><video class="ff-scanner__video" playsinline muted aria-label="Camera"></video>${SVG_SCAN_FEED.replace('>1187</text>', '>' + j.id + '</text>')}</div>
      <div class="ff-scanner__top">
        <button class="ff-iconbtn ff-iconbtn--glass" data-act="go" data-arg="job-${j.id}" aria-label="Close scanner">${ic('x', 'ff-icon--lg')}</button>
        <div class="ff-scanner__title">${COPY.scanTitle(j.id)}<p class="ff-scanner__sub">${COPY.scanSub}</p></div>
      </div>
      <div class="ff-viewfinder" role="button" aria-label="Scan" data-act="viewfinder">
        <span class="ff-viewfinder__corner ff-viewfinder__corner--tl"></span><span class="ff-viewfinder__corner ff-viewfinder__corner--tr"></span>
        <span class="ff-viewfinder__corner ff-viewfinder__corner--bl"></span><span class="ff-viewfinder__corner ff-viewfinder__corner--br"></span>
        <span class="ff-viewfinder__line"></span>
      </div>
      <div class="ff-scanner__bottom"><span class="ff-hint-pill" id="hint">${ic('tap')}<span>${COPY.scanHint}</span></span>
        <button class="ff-hint-pill ff-hint-pill--btn" data-act="manual" type="button">${ic('qr', 'ff-icon--sm')}${COPY2.enterId}</button></div>
    </div>
    <div class="ff-scrim" data-act="manual-close" style="opacity:0;pointer-events:none;transition:opacity var(--ff-dur-slow) var(--ff-ease)"></div>
    <section class="ff-sheet is-hidden" aria-label="${COPY2.enterIdTitle}">
      <div class="ff-sheet__handle"></div>
      <div class="ff-sheet__head"><h2 class="ff-sheet__title">${COPY2.enterIdTitle}</h2></div>
      <form data-manual novalidate>
        <label class="ff-field"><span class="ff-field__label">${COPY2.enterIdHint}</span>
          <input class="ff-input" id="manualId" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" placeholder="${j.id}"></label>
        <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" type="submit" style="margin-top:16px">${ic('check', 'ff-icon--lg', 'stroke-width:2.6')}${COPY2.check}</button>
      </form>
    </section>`,
  after: (el) => attachScanner(el, {
    hintCamera: COPY2.looking,
    demo: (wrong) => (wrong || state.nextWrong) ? (state.nextWrong = false, j.wrong) : j.id,
    onText: (text, how) => onScanText(text, how)
  }) };
}

function appbarLight(id) {
  return `<header class="ff-appbar ff-appbar--compact ff-appbar--light"><div class="ff-appbar__row">
    <button class="ff-iconbtn" data-act="go" data-arg="job-${id}" aria-label="Back to job">${ic('back', 'ff-icon--lg')}</button>
    <h1 class="ff-appbar__title">${COPY.detailTitle(id)}</h1></div></header>`;
}
const compare = (j, got) => `<div class="ff-compare ff-pop">
  <span class="ff-compare__item">${COPY.scanned}${got ? plate(0, 'ff-plate--lg ff-plate--wrong', diffId(got, j.id)) : plate(j.id, 'ff-plate--lg ff-plate--ok')}</span>
  <span class="ff-compare__sign ff-compare__sign--${got ? 'wrong' : 'ok'}">${ic(got ? 'x' : 'check', '', 'stroke-width:3')}</span>
  <span class="ff-compare__item">${COPY.job}${plate(j.id, 'ff-plate--lg')}</span></div>`;

function chipsHTML(j) {
  const sel = state.choice || j.options[0];
  return j.options.map((o, i) => {
    const on = o === sel;
    return `<button class="ff-chip${on ? ' is-selected' : ''}" data-act="choose" data-arg="${o}"><span class="ff-chip__radio">${on ? ic('check', 'ff-icon--sm', 'stroke-width:3.2') : ''}</span>${o}${i === 0 ? `<span class="ff-chip__hint">${COPY.fromReport}</span>` : ''}</button>`;
  }).join('');
}

function screenConfirmed() {
  const j = jobById(state.jobId);
  return { key: 'confirmed', cls: 'scr--white', html: `
    ${statusbar(clk())}
    ${appbarLight(j.id)}
    <main class="ff-body ff-body--center">
      <div class="ff-result">${compare(j, null)}
        <h2 class="ff-result__title">${COPY.matchTitle}</h2><p class="ff-result__text" style="font-weight:600;color:var(--ff-ink)">${COPY.matchSub(j.id)}</p><p class="ff-result__text">${COPY.matchText}</p></div>
      <div class="ff-panel ff-panel--flush" style="width:100%;margin-top:32px;text-align:left">
        <div class="ff-row"><span class="ff-row__icon">${ic('alert')}</span><span>${j.fault}${j.detail ? `<span class="ff-row__sub">${j.detail}</span>` : ''}</span></div>
        <div class="ff-row"><span class="ff-row__icon" style="background:var(--ff-peach)">${ic(j.bringIcon)}</span><span><strong>${COPY.bring(j.bring)}</strong></span></div>
      </div>
    </main>
    <div class="ff-action-bar ff-action-bar--bare">
      <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" data-act="go" data-arg="close">${ic('check', 'ff-icon--lg', 'stroke-width:2.6')}${COPY.repairDone}</button>
    </div>
    <div class="ff-scrim" data-act="go" data-arg="confirmed" style="opacity:0;pointer-events:none;transition:opacity var(--ff-dur-slow) var(--ff-ease)"></div>
    <section class="ff-sheet is-hidden" aria-label="Close job">
      <div class="ff-sheet__handle"></div>
      <div class="ff-sheet__head"><h2 class="ff-sheet__title">${COPY.sheetTitle(j.id)}</h2>
        <span class="ff-tap-counter"><span class="ff-tap-counter__dots"><i class="is-done"></i><i id="dot2"></i></span>${COPY.tapCounter}</span></div>
      <p class="ff-step-label"><span class="ff-step-label__n">1</span>${COPY.step1}</p>
      <div class="ff-choices" id="choices">${chipsHTML(j)}</div>
      <label class="ff-field ff-other" id="otherField"${state.choice === 'Other' ? '' : ' hidden'}><span class="ff-field__label">What did you repair? (optional)</span>
        <input class="ff-input" id="otherNote" type="text" maxlength="140" autocomplete="off" enterkeyhint="done" placeholder="e.g. brake cable" value="${esc(state.note)}"></label>
      <p class="ff-step-label ff-step-label--2" style="margin-top:24px"><span class="ff-step-label__n">2</span>${COPY.step2}</p>
      <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block ff-close-btn" data-act="close-job">${ic('check', 'ff-icon--lg', 'stroke-width:2.6')}${COPY.closeJob}</button>
    </section>` };
}

function screenWrong() {
  const j = jobById(state.jobId), got = state.wrongGot || j.wrong;
  return { key: 'wrong', cls: 'scr--white', html: `
    ${statusbar(clk())}
    ${appbarLight(j.id)}
    <main class="ff-body ff-body--center"><div class="ff-result">${compare(j, got)}
      <h2 class="ff-result__title">${COPY.wrongTitle}</h2><p class="ff-result__text" style="font-weight:600;color:var(--ff-ink)">${COPY.wrongSub(got, j.id)}</p>
      <p class="ff-result__text">${COPY.wrongText(j.id, j.place)}</p></div></main>
    <div class="ff-action-bar ff-action-bar--bare ff-action-bar--stack">
      <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" data-act="go" data-arg="scan">${ic('qr', 'ff-icon--lg', 'stroke-width:2.4')}${COPY.scanAgain}</button>
      <button class="ff-btn ff-btn--ghost ff-btn--block" data-act="go" data-arg="job-${j.id}">${COPY.backToJob}</button>
    </div>` };
}

function stepsHTML(synced) {
  const done = () => `<span class="ff-steps__dot">${ic('check')}</span>`;
  const tClosed = hhmm(state.lastClosed.closedAt);
  return `<li>${done()}${COPY.stepClosed}<span class="ff-steps__time">${tClosed}</span></li>
    <li>${done()}${COPY.stepSaved}<span class="ff-steps__time">${tClosed}</span></li>
    ${synced
      ? `<li id="syncStep">${done()}${COPY.stepSync}<span class="ff-steps__time">${hhmm(state.syncedAt || nowMs())}</span></li>`
      : `<li class="is-pending" id="syncStep" data-act="toggle-net"><span class="ff-steps__dot">${ic('clock')}</span>${COPY.stepSyncWaiting}<span class="ff-steps__time">${COPY.waiting}</span></li>`}`;
}
const bannerHTML = (synced) => synced ? `${ic('cloud-check')}<span>${COPY.synced}</span>` : `${ic('wifi-off')}<span>${COPY.offlineSaved}</span>`;

function screenClosed(synced) {
  const L = state.lastClosed, j = L.job;
  return { key: 'closed', cls: 'scr--white', html: `
    ${statusbar(synced ? hhmm(state.syncedAt || nowMs()) : hhmm(L.closedAt))}
    <div class="ff-banner ff-banner--${synced ? 'synced' : 'offline'} is-swapping" id="banner">${bannerHTML(synced)}</div>
    <main class="ff-body ff-body--center">
      <div class="ff-result"><span class="ff-result__icon ff-result__icon--saved ff-pop">${ic('check')}</span>
        <h2 class="ff-result__title">${COPY.closedTitle(j.id)}</h2><p class="ff-result__text">${esc(COPY.closedText(noteText(L) || L.choice, j.id))}</p></div>
      <ol class="ff-steps" id="steps" style="margin-top:36px">${stepsHTML(synced)}</ol>
    </main>
    <div class="ff-action-bar ff-action-bar--bare"><button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" data-act="go" data-arg="done">${COPY.continue}</button></div>` };
}

const noteText = (L) => L.note ? L.note[0].toUpperCase() + L.note.slice(1) : '';
function screenDone() {
  const L = state.lastClosed, j = L.job, next = jobs()[0];
  const ok = L.repairMs < DAY;
  const nextBlock = next ? `<p class="ff-section-title">${COPY.nextJob}</p>
      <a class="ff-job-card ff-job-card--compact" href="#job-${next.id}"><div class="ff-job-card__main">${plate(next.id)}
        <div><h3 class="ff-job-card__fault">${next.fault}</h3><p class="ff-meta">${ic('pin')}<strong>${next.place}</strong></p>
        <p class="ff-meta">${ic('clock')}${next.ago}<span class="ff-priority ff-priority--${next.prio}" style="margin-left:auto">${COPY.priority[next.prio]}</span></p></div>
        ${ic('chev', 'ff-icon--lg ff-job-card__chev')}</div></a>` : '';
  return { key: 'done', cls: '', html: `
    ${statusbar(clk(), '" style="background:var(--ff-white)')}
    <main class="ff-body ff-stack" style="padding-top:0">
      <div style="margin:0 -16px;padding:12px 24px 28px;background:var(--ff-white);border-bottom:1px solid var(--ff-line)">
        <div class="ff-pop" style="width:164px">${SVG_DONE_BIKE}</div>
        <h1 class="ff-result__title" style="max-width:none">${COPY.backInService(j.id)}</h1>
        ${L.note ? `<p class="ff-result__text ff-note">Repaired: <strong>${esc(noteText(L))}</strong></p>` : ''}
      </div>
      <div class="ff-panel ff-sla">
        <div class="ff-sla__row"><span class="ff-sla__label">${COPY.reportRepair}</span><span class="ff-sla__ok"${ok ? '' : ' style="color:var(--ff-red)"'}>${ok ? COPY.underLimit : COPY2.over}</span></div>
        <div class="ff-sla__row" style="margin-top:6px"><span class="ff-sla__value">${L.repair}</span></div>
        <div class="ff-sla__track"><span class="ff-sla__fill" style="--p:${L.repairPct}%${ok ? '' : ';background:var(--ff-red)'}"></span><span class="ff-sla__limit"></span></div>
        <div class="ff-sla__scale"><span>${COPY.reported}</span><span>${COPY.limit24city}</span></div>
      </div>
      ${nextBlock}
    </main>
    <div class="ff-action-bar ff-action-bar--stack" style="gap:4px;padding-bottom:20px">
      <button class="ff-btn ff-btn--primary ff-btn--lg ff-btn--block" data-act="go" data-arg="${next ? 'job-' + next.id : 'jobs'}">${next ? COPY.openJob(next.id) : COPY.backToJobs}</button>
      <p class="ff-footer-note">${ic('bike', 'ff-icon--sm')}${COPY.footer}</p>
    </div>` };
}

/* =====================================================================
   4. ROUTEUR (hash, comme le prototype : #jobs, #job-1187, #scan, #close, #saved, #synced, #done)
   ===================================================================== */
const DEPTH = { jobs: 0, job: 1, scan: 2, confirmed: 3, close: 3, wrong: 3, saved: 4, synced: 4, done: 5 };

function parse(h) {
  h = (h || '').replace(/^#/, '') || 'jobs';
  const m = /^job-(\d{4})$/.exec(h);
  if (m) return { name: 'job', id: m[1], route: h };
  const ok = DEPTH[h] !== undefined && h !== 'job';
  return { name: ok ? h : 'jobs', route: ok ? h : 'jobs' };
}

function guard(r) {
  if (r.name === 'job') {
    const t = S.device.find((x) => x.bikeId === r.id);
    if (!t || closedTaskIds().has(t.id)) return 'jobs';
    if (state.jobId !== r.id) { state.choice = null; state.note = ''; }   // le choix et le texte d'une tâche ne suivent pas sur une autre
    state.jobId = r.id;
  }
  if (['scan', 'confirmed', 'close', 'wrong'].includes(r.name)) {
    const t = S.device.find((x) => x.bikeId === state.jobId);
    if (!state.jobId || !t || closedTaskIds().has(t.id)) return 'jobs';
  }
  if (['saved', 'synced', 'done'].includes(r.name) && !state.lastClosed) return 'jobs';
  if (r.name === 'saved' && !pendingClose()) return state.syncedAt ? 'synced' : 'done';
  if (r.name === 'synced' && pendingClose()) return 'saved';
  return null;
}

function build(r) {
  switch (r.name) {
    case 'job': return screenDetail(r.id);
    case 'scan': return screenScan();
    case 'confirmed': case 'close': return screenConfirmed();
    case 'wrong': return screenWrong();
    case 'saved': return screenClosed(false);
    case 'synced': return screenClosed(true);
    case 'done': return screenDone();
    default: return screenJobs();
  }
}

/* Heure de démo de chaque écran (chronologie du prototype) ; après une clôture, l'heure ne recule plus. */
const PHASE = { job: 'detail', scan: 'scan', confirmed: 'scan', wrong: 'scan', close: 'sheet' };

const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function route() {
  if (!active) return;
  const r = parse(location.hash);
  const redirect = guard(r);
  if (redirect) { replace(redirect); return; }
  setPhase(PHASE[r.name] || 'start');
  const spec = build(r);
  if (current && current.key === spec.key) { current.route = r.route; current.name = r.name; inPlace(r); return; }
  show(spec, r);
}

function show(spec, r) {
  const el = document.createElement('div');
  el.className = 'scr ' + spec.cls; el.innerHTML = spec.html;
  const old = current; const dir = old ? (DEPTH[r.name] >= DEPTH[old.name] ? 1 : -1) : 0;
  if (old && old.cleanup) { old.cleanup(); old.cleanup = null; }
  [...phone.querySelectorAll('.scr')].forEach((n) => { if (!old || n !== old.el) n.remove(); });
  phone.insertBefore(el, document.getElementById('toast'));
  current = { key: spec.key, name: r.name, route: r.route, el, cleanup: spec.after ? spec.after(el) : null };
  document.body.dataset.tech = spec.key.startsWith('job-') ? 'job' : spec.key;   // sert à placer « Simulate offline » sur mobile
  if (r.name === 'close') requestAnimationFrame(() => setSheet(true));
  if (old && dir && !reduce()) {
    const D = 260, ease = 'cubic-bezier(.2,.8,.2,1)';
    el.style.zIndex = dir > 0 ? 2 : 1; old.el.style.zIndex = dir > 0 ? 1 : 2;
    el.animate([{ transform: `translateX(${dir > 0 ? 100 : -24}%)` }, { transform: 'none' }], { duration: D, easing: ease });
    const a = old.el.animate([{ transform: 'none' }, { transform: `translateX(${dir > 0 ? -24 : 100}%)` }], { duration: D, easing: ease, fill: 'forwards' });
    a.onfinish = () => old.el.remove();
  } else if (old) old.el.remove();
}

function inPlace(r) {
  if (current.key === 'confirmed') { setSheet(r.name === 'close'); const c = current.el.querySelector('.clk'); if (c) c.textContent = clk(); }
}

function setSheet(open) {
  const el = current && current.el; if (!el) return;
  const sheet = el.querySelector('.ff-sheet'), scrim = el.querySelector('.ff-scrim'); if (!sheet) return;
  sheet.classList.toggle('is-hidden', !open);
  scrim.style.opacity = open ? 1 : 0; scrim.style.pointerEvents = open ? 'auto' : 'none';
}

/* Redessine un écran sur place en gardant le défilement */
function rerender(spec) {
  const body = current.el.querySelector('.ff-body'), top = body ? body.scrollTop : 0;
  current.el.innerHTML = spec.html;
  const b = current.el.querySelector('.ff-body'); if (b) b.scrollTop = top;
}
function refreshJobs() { if (current && current.key === 'jobs') rerender(screenJobs()); }
/** Données ou minuteur : met à jour l'écran visible s'il est sans saisie en cours. */
export function refresh() {
  if (!active || !current) return;
  if (current.key === 'jobs') refreshJobs();
  else if (current.key.startsWith('job-')) {
    const id = current.key.slice(4), t = S.device.find((x) => x.bikeId === id);
    if (!t || closedTaskIds().has(t.id)) { go('jobs'); return; }
    rerender(screenDetail(id));
  }
}

/* =====================================================================
   5. ACTIONS
   ===================================================================== */
function onScanText(text, how) {
  if (busy || !current || current.key !== 'scan') return false;
  const id = parseBikeId(text);
  if (!id) { toast(COPY2.notQr); return false; }
  const j = jobById(state.jobId);
  if (how === 'camera' && id !== j.id && id === state.wrongGot && Date.now() - state.wrongAt < 3000) return false;   // le même mauvais QR est encore dans le champ
  busy = true;
  current.el.querySelector('.ff-viewfinder').classList.add('is-scanning');
  const hint = current.el.querySelector('#hint span'); if (hint) hint.textContent = COPY.scanning;
  state.wrongGot = id === j.id ? null : id; state.wrongAt = Date.now();
  setTimeout(() => { busy = false; if (active && current && current.key === 'scan') go(id === j.id ? 'confirmed' : 'wrong'); }, how === 'demo' ? 1000 : 450);
  return true;
}

async function closeJob() {
  const j = jobById(state.jobId); if (!j || !current || busy) return;
  busy = true;
  const dot = current.el.querySelector('#dot2'); if (dot) dot.classList.add('is-done');
  const choice = state.choice || j.options[0], note = choice === 'Other' ? state.note.trim().slice(0, 140) : '';
  await sleep(260);
  raiseFloor('closed'); const at = nowMs();                       // 09:18 dans la chronologie de démo
  await enqueue({ role: 'tech', type: 'close', taskId: j.taskId, bikeId: j.id, action: choice, note, at });
  const ms = at - j.reportedAt;
  state.lastClosed = { taskId: j.taskId, bikeId: j.id, choice, note, closedAt: at, repairMs: ms, repair: fmtRepair(ms), repairPct: clamp(ms / DAY * 100, 0, 100), job: j };
  state.choice = null; state.note = ''; state.syncedAt = null;
  if (net.online) {
    await flush('tech'); await pull();
    state.syncedAt = nowMs(); busy = false; go('done');
  } else { busy = false; go('saved'); }
}

/** Retour du réseau : on envoie la file, puis on reprend les tâches. */
async function runSync() {
  if (syncing || !active) return;
  syncing = true;
  const hadPending = pendingOps('tech').length > 0;
  const onClosed = current && current.key === 'closed';
  if (current && current.key === 'jobs') { state.syncing = true; refreshJobs(); }
  await sleep(onClosed ? 500 : 900);
  if (hadPending) raiseFloor('synced');                           // 09:21 dans la chronologie de démo
  try { await flush('tech'); await pull(); } catch (_) { /* on réessaiera au prochain événement réseau */ }
  state.syncing = false; syncing = false;
  if (!active) return;
  if (hadPending && pendingOps('tech').length === 0) {
    state.syncedAt = nowMs();
    if (current && current.key === 'closed') {
      const el = current.el;
      el.querySelector('#banner').className = 'ff-banner ff-banner--synced is-swapping';
      el.querySelector('#banner').innerHTML = bannerHTML(true);
      el.querySelector('#steps').innerHTML = stepsHTML(true);
      el.querySelector('.clk').textContent = hhmm(state.syncedAt);
      history.replaceState(null, '', '#synced'); current.route = 'synced'; current.name = 'synced';
    } else toast(COPY.syncedToast);
  }
  refresh();
}

function onNetChange() {
  if (!active) return;
  document.querySelectorAll('.ff-statusbar__icons').forEach((n) => (n.innerHTML = sbIcons()));
  if (net.online) runSync(); else refreshJobs();
}

/* « Other » : texte facultatif. Jamais de focus automatique, pour garder la clôture en 2 taps. */
phone.addEventListener('input', (e) => { if (e.target.id === 'otherNote') state.note = e.target.value; });
phone.addEventListener('keydown', (e) => { if (e.target.id === 'otherNote' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });

/* Clavier du téléphone ouvert : la feuille se pose au-dessus, et « Close job » reste visible */
const vv = window.visualViewport;
function fitKeyboard() {
  const inp = document.getElementById('otherNote'), sheet = inp && inp.closest('.ff-sheet'); if (!sheet) return;
  const kb = innerWidth <= 500 && vv.scale < 1.05 ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0, open = kb > 120;
  sheet.classList.toggle('is-kb', open);
  sheet.style.bottom = open ? kb + 'px' : ''; sheet.style.maxHeight = open ? Math.round(vv.height) - 8 + 'px' : '';
  if (open && document.activeElement === inp) sheet.scrollTop += inp.getBoundingClientRect().bottom - sheet.querySelector('.ff-close-btn').getBoundingClientRect().top + 16;
}
if (vv) { vv.addEventListener('resize', fitKeyboard); vv.addEventListener('scroll', fitKeyboard); }

phone.addEventListener('click', (e) => {
  if (!active) return;
  if (phone._held) { phone._held = false; return; }
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act, arg = t.dataset.arg;
  if (act === 'go') go(arg);
  else if (act === 'maps') toast(COPY.toastMaps);
  else if (act === 'choose') { state.choice = arg; document.getElementById('choices').innerHTML = chipsHTML(jobById(state.jobId)); document.getElementById('otherField').hidden = arg !== 'Other'; }
  else if (act === 'close-job') closeJob();
  else if (act === 'restart') demoReset('#jobs');
  else if (act === 'toggle-net' && (t.classList.contains('ff-statusbar__icons') || t.id === 'syncStep')) net.setForced(!net.forced);
});

/* Appui long sur la pastille de synchro : coupe / rétablit le réseau (démo) */
let holdTimer = null;
phone.addEventListener('pointerdown', (e) => {
  if (!active) return;
  const t = e.target.closest('[data-hold]'); if (!t) return;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => { phone._held = true; holdTimer = null; net.setForced(!net.forced); }, 600);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => phone.addEventListener(ev, () => clearTimeout(holdTimer)));
phone.addEventListener('contextmenu', (e) => { if (active) e.preventDefault(); });

document.addEventListener('keydown', (e) => {
  if (!active || e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
  const k = e.key.toLowerCase();
  if (k === 'o') net.setForced(!net.forced);
  else if (k === 'r') demoReset();
  else if (k === 'w') { state.nextWrong = true; if (current && current.key === 'scan' && !String(current.el.dataset.scanner || '').startsWith('camera')) { const j = jobById(state.jobId); state.nextWrong = false; onScanText(j.wrong, 'demo'); } }
});
onNet(onNetChange);

/* Bouton « Simulate offline » hors du téléphone (à côté de « Roles ») : même chemin que la touche O et qu'une vraie coupure */
const netBtn = document.getElementById('netToggle');
function syncToggle() {
  if (!netBtn) return;
  const off = net.forced, label = off ? 'Back online' : 'Simulate offline';
  netBtn.setAttribute('aria-pressed', off ? 'true' : 'false'); netBtn.setAttribute('aria-label', label); netBtn.title = label + ' (key O)';
  netBtn.querySelector('.rb-t').textContent = label;
  netBtn.querySelector('use').setAttribute('href', off ? '#i-cloud-check' : '#i-wifi-off');
}
if (netBtn) netBtn.addEventListener('click', () => { if (active) net.setForced(!net.forced); });
onNet(syncToggle); syncToggle();

/* =====================================================================
   6. CYCLE DE VIE (appelé par app.js)
   ===================================================================== */
export const tech = {
  layout: 'phone',
  async enter() {
    active = true; current = null; busy = false; syncing = false;
    Object.assign(state, { jobId: null, choice: null, note: '', syncing: false, wrongGot: null, nextWrong: false });
    phone.querySelectorAll('.scr').forEach((n) => n.remove());
    if (net.online) { try { await flush('tech'); await pull(); } catch (_) { /* hors ligne de fait */ } }
    if (!location.hash || location.hash === '#' || location.hash.startsWith('#/')) location.replace('#jobs'); else route();
    clearInterval(ticker); ticker = setInterval(() => { const c = document.querySelector('.clk'); if (c && current && current.key !== 'closed' && current.key !== 'done') c.textContent = clk(); }, 20000);
  },
  leave() { active = false; delete document.body.dataset.tech; setPhase('start'); net.setForced(false); clearInterval(ticker); if (current && current.cleanup) current.cleanup(); current = null; },
  route, refresh,
  tick() { refresh(); },
  get active() { return active; },
  async onData() { if (net.online) { try { await pull(); } catch (_) { /* rien */ } } refresh(); }
};

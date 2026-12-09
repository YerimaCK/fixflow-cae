/* Scan d'un QR de vélo : vraie caméra (BarcodeDetector, sinon html5-qrcode en secours), saisie manuelle, mode démo. */
export const HTML5QRCODE_URL = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';

/** Le QR collé sur un vélo contient une URL du type …/report?bike=1187 (ou simplement 1187). */
export function parseBikeId(text) {
  const s = String(text || '').trim();
  if (/^\d{4}$/.test(s)) return s;
  const m = /[?&#/]bike=(\d{4})(?!\d)/.exec(s) || /^FIXFLOW[:\- ]?(\d{4})$/i.exec(s);
  return m ? m[1] : null;
}

function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.Html5Qrcode) return res();
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = () => res(); s.onerror = () => rej(new Error('cdn'));
    document.head.appendChild(s);
  });
}

/** Démarre la caméra. Rejette (sans bruit) si elle n'est pas disponible. Renvoie { stop }. */
export async function startCamera(host, video, onText) {
  if (new URLSearchParams(location.search).get('cam') === '0') throw new Error('disabled');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no-camera');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
  let stopped = false, h5 = null, timer = null;
  const release = () => { stream.getTracks().forEach((t) => t.stop()); };
  const stop = () => {
    stopped = true; clearTimeout(timer); release();
    try { video.srcObject = null; } catch (_) { /* rien */ }
    if (h5) { h5.stop().catch(() => {}).then(() => { try { h5.clear(); } catch (_) { /* rien */ } }); }
  };
  let useNative = 'BarcodeDetector' in window;
  if (useNative) {
    try { useNative = (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code'); } catch (_) { useNative = false; }
  }
  if (useNative) {
    video.srcObject = stream; video.muted = true; video.setAttribute('playsinline', '');
    await video.play();
    const det = new window.BarcodeDetector({ formats: ['qr_code'] });
    const loop = async () => {
      if (stopped) return;
      try { const codes = await det.detect(video); if (codes && codes[0] && !stopped) onText(codes[0].rawValue); } catch (_) { /* image pas prête */ }
      timer = setTimeout(loop, 180);
    };
    loop();
    return { stop, engine: 'BarcodeDetector' };
  }
  /* Secours : html5-qrcode (version exacte, depuis cdn.jsdelivr.net), seulement si la caméra répond */
  release();
  await loadScript(HTML5QRCODE_URL);
  const box = document.createElement('div');
  box.id = 'h5q-' + Math.random().toString(36).slice(2, 7); box.className = 'ff-h5q';
  host.appendChild(box);
  h5 = new window.Html5Qrcode(box.id, { verbose: false });
  await h5.start({ facingMode: 'environment' }, { fps: 8 }, (txt) => { if (!stopped) onText(txt); }, () => {});
  return { stop: () => { stop(); box.remove(); }, engine: 'html5-qrcode' };
}

/**
 * Branche un écran de scan (classes .ff-scanner du prototype) sur la caméra, la saisie manuelle et le mode démo.
 * opts.onText(text, how) → true si le texte est un vélo accepté. opts.demo(wrong) → texte à utiliser en démo.
 */
export function attachScanner(el, opts) {
  const feed = el.querySelector('.ff-scanner__feed');
  const video = el.querySelector('video');
  const hint = el.querySelector('#hint span');
  const vf = el.querySelector('.ff-viewfinder');
  const sheet = el.querySelector('.ff-sheet'), scrim = el.querySelector('.ff-scrim');
  const form = el.querySelector('form[data-manual]'), input = el.querySelector('#manualId');
  const hintDemo = hint ? hint.textContent : '';
  let mode = 'pending', cam = null, last = '', lastAt = 0, closed = false;

  const setSheet = (open) => {
    sheet.classList.toggle('is-hidden', !open);
    scrim.style.opacity = open ? 1 : 0; scrim.style.pointerEvents = open ? 'auto' : 'none';
    if (open) setTimeout(() => input && input.focus(), 120);
  };
  const handle = (text, how) => {
    const now = Date.now();
    if (text === last && now - lastAt < 2500) return;
    last = text; lastAt = now;
    opts.onText(text, how);
  };

  startCamera(feed, video, (t) => handle(t, 'camera')).then((c) => {
    if (closed) { c.stop(); return; }
    cam = c; mode = 'camera';
    if (c.engine === 'BarcodeDetector') video.classList.add('is-live');
    el.dataset.scanner = 'camera:' + c.engine;
    if (hint) hint.textContent = opts.hintCamera || 'Looking for the QR…';
  }).catch(() => { mode = 'demo'; el.dataset.scanner = 'demo'; if (hint) hint.textContent = hintDemo; });

  const onClick = (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'manual') setSheet(true);
    else if (a === 'manual-close') setSheet(false);
    else if (a === 'viewfinder' && mode !== 'camera' && !vf._held) handle(opts.demo(false), 'demo');
  };
  let hold = null;
  const down = (e) => { if (!e.target.closest('.ff-viewfinder')) return; clearTimeout(hold); hold = setTimeout(() => { vf._held = true; hold = null; if (mode !== 'camera') handle(opts.demo(true), 'demo'); setTimeout(() => { vf._held = false; }, 400); }, 700); };
  const up = () => clearTimeout(hold);
  const submit = (e) => {
    e.preventDefault();
    const v = (input.value || '').trim();
    if (!/^\d{4}$/.test(v)) { input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    input.removeAttribute('aria-invalid'); setSheet(false); handle(v, 'manual');
  };
  el.addEventListener('click', onClick);
  el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  if (form) form.addEventListener('submit', submit);

  return () => { closed = true; clearTimeout(hold); if (cam) cam.stop(); el.removeEventListener('click', onClick); };
}

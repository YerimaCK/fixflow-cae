/* Éléments de page communs : cadre téléphone, page large, toast, ajustement à la fenêtre. */
export const phone = document.getElementById('phone');
export const stage = document.getElementById('stage');
export const wide = document.getElementById('wide');

export function layout(kind) {
  document.documentElement.classList.toggle('is-wide', kind === 'wide');
  stage.hidden = kind === 'wide';
  wide.hidden = kind !== 'wide';
}

let tt;
export function toast(msg) {
  const t = document.getElementById(wide.hidden ? 'toast' : 'toast-wide');
  t.textContent = msg; t.classList.add('is-on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('is-on'), 1800);
}

/** Remplace tout le contenu du téléphone par un écran simple (rôles autres que le technicien). */
export function paintPhone(html, cls = '') {
  const keep = document.getElementById('toast');
  const scrolls = phone.querySelector('.ff-body') ? phone.querySelector('.ff-body').scrollTop : 0;
  [...phone.querySelectorAll('.scr')].forEach((n) => n.remove());
  const el = document.createElement('div');
  el.className = 'scr ' + cls; el.innerHTML = html;
  phone.insertBefore(el, keep);
  const b = el.querySelector('.ff-body'); if (b && scrolls) b.scrollTop = scrolls;
  return el;
}

export const sbIcons = (online) => online
  ? '<svg><use href="#sb-signal"/></svg><svg><use href="#sb-wifi"/></svg><svg style="width:26px"><use href="#sb-battery"/></svg>'
  : '<svg><use href="#sb-nosignal"/></svg><svg style="width:26px"><use href="#sb-battery"/></svg>';

export function fit() {
  const s = Math.min(1, (innerHeight - 40) / 864);
  document.documentElement.style.setProperty('--fit', s > 0 ? s : 1);
}
addEventListener('resize', fit); fit();

export const typing = (e) => e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName);

/* Pages statiques : « Data & privacy » et stickers QR des vélos de démo. */
import { wide } from './shell.js';
import { ic, plate } from './util.js';
import { BIKES } from './data.js';
import { qrSvg } from './qr.js';
import { head, privacyFoot, paintWide } from './wideui.js';
import { register } from './registry.js';

register('privacy', {
  layout: 'wide',
  enter() {
    paintWide(`${head('Data &amp; privacy', 'Short and plain. We track bikes, not people.')}
      <article class="w-text">
        <h2>The rule</h2><p><strong>We track bikes, not people.</strong> FixFlow never records the position of a technician, a swapper or a rider.</p>
        <h2>What a report contains</h2><ul><li>the bike number (4 digits)</li><li>the fault chosen from a short list</li><li>the station where the bike was last seen</li><li>the time of the report</li><li>a photo, only if you add one (please photograph the bike, not people)</li></ul>
        <h2>What we never store</h2><ul><li>GPS position of any person</li><li>name, e-mail, phone number or account</li><li>advertising or analytics identifiers</li></ul>
        <h2>The technician</h2><p>A job shows a first name so that Karim can assign it. There is no location tracking and no activity tracking of the technician.</p>
        <h2>Where the data lives</h2><p>In this demo everything stays in your browser: IndexedDB for the jobs, and localStorage for the numbers of the reports you sent from this phone (so you can follow them). Nothing is sent to a server. The camera image is read on your device, never recorded and never sent.</p>
        <h2>Cookies and third parties</h2><p>No cookies, no tracking. The Barlow fonts come from the public CDN cdn.jsdelivr.net (your browser contacts it to download them). The QR reader library from the same CDN is loaded only if your browser has no built-in QR reader.</p>
        <h2>What the city receives</h2><p>An aggregated CSV by zone and by hour: counts and median times. No bike number, no name, no photo.</p>
        <h2>Fictional case</h2><p>Voltéo, Valmont and all the figures in the demo are made up for a university assignment (NEOMA, team Ctrl+Alt+Elite).</p>
      </article>${privacyFoot}`);
  },
  leave() {}
});

const STICKER_BIKES = ['1187', '0412', '0733', '2056', '1844', '0271', '0518'];
register('stickers', {
  layout: 'wide',
  enter() {
    const base = new URL('./', location.href.split('#')[0]);
    const cards = STICKER_BIKES.map((id) => {
      const url = new URL('report/?bike=' + id, base).href;
      return `<figure class="w-qr">${qrSvg(url, 200, 'QR code of bike ' + id)}<figcaption>${plate(id)}<small>${BIKES[id]}</small><code>${url}</code></figcaption></figure>`;
    }).join('');
    paintWide(`${head('Bike QR codes', 'Stickers for the demo bikes')}
      <p class="w-note">${ic('qr')}<span>Show one on a second screen or print it. Scan it with the <strong>Scan QR</strong> button of the technician (real camera), or with your phone camera: it opens the rider report page for that bike.</span></p>
      <section class="w-qrs">${cards}</section>${privacyFoot}`);
  },
  leave() {}
});

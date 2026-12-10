/* Textes et illustrations du prototype technicien (../index.html), repris tels quels. */
export const COPY = {
  brand: 'FixFlow',
  greeting: 'Morning, Joël',
  jobsCount: (n) => n === 1 ? '1 job today, most urgent first' : n + ' jobs today, most urgent first',
  noJobs: 'All jobs done. Nice work, Joël.',
  syncOnline: (t) => 'Synced ' + t,
  syncOffline: (t) => 'Offline · last sync ' + t,
  syncing: 'Syncing…',
  offlineBanner: '<strong>No network.</strong> Your jobs are saved on this phone. You can still open and close them.',
  urgent: 'URGENT',
  limit24: '24 h limit',
  limit24city: '24 h city limit',
  qrBy: 'by a rider (QR)',
  priority: { urgent: 'Urgent', high: 'High', low: 'Low' },
  detailTitle: (id) => 'Job #' + id,
  riderPhoto: 'Rider photo',
  reportPhoto: 'Report photo',
  bring: (part) => 'Bring: ' + part,
  navigate: 'Navigate',
  toastMaps: 'Opens maps',
  atBike: "I'm at the bike",
  scanQr: 'Scan QR',
  scanTitle: (id) => 'Scan bike ' + id,
  scanSub: 'Point at the QR sticker on the frame',
  scanHint: 'Tap the frame to scan',
  scanning: 'Reading QR…',
  scanned: 'Bike in your hands',
  job: 'Bike to repair',
  matchTitle: 'Right bike <span class="ff-check">✓</span>',
  matchSub: (id) => 'Bike ' + id + ' = job #' + id,
  matchText: 'Go ahead with the repair.',
  wrongTitle: 'Wrong bike',
  wrongSub: (got, want) => 'This is bike ' + got + ', not ' + want,
  wrongText: (id, place) => 'Check the number on the frame. Bike ' + id + ' was reported at ' + place + '.',
  scanAgain: 'Scan again',
  backToJob: 'Back to job',
  repairDone: 'Repair done',
  sheetTitle: (id) => 'Close job #' + id,
  tapCounter: '2 taps',
  step1: 'What did you do?',
  step2: 'Close it',
  fromReport: 'From the report',
  closeJob: 'Close job',
  offlineSaved: '<strong>Offline</strong> · saved on your phone · will sync automatically',
  synced: '<strong>Synced ✓</strong> The live job list is up to date.',
  closedTitle: (id) => 'Job #' + id + ' closed',
  closedText: (choice, id) => (choice === 'Other' ? 'Repair done' : choice) + ' on bike ' + id + '.',
  stepClosed: 'Closed by you',
  stepSaved: 'Saved on your phone',
  stepSync: 'Synced',
  stepSyncWaiting: 'Sync',
  waiting: 'Waiting for network',
  continue: 'Continue',
  backInService: (id) => 'Bike ' + id + ' is back in service',
  reportRepair: 'Report → repair',
  underLimit: 'under 24 h ✓',
  reported: 'Reported',
  nextJob: 'Next job',
  openJob: (id) => 'Open job #' + id,
  backToJobs: 'Back to my jobs',
  footer: 'FixFlow tracks bikes, not people.',
  syncedToast: 'Synced ✓'
};


export const SVG_PHOTO = `<svg viewBox="0 0 358 156" role="img" aria-label="Rider photo: e-bike at a dock, battery gauge empty">
          <rect width="358" height="156" fill="#e3e9f1"/>
          <rect y="112" width="358" height="44" fill="#cfd7e3"/>
          <path d="M0 112h358" stroke="#b9c3d2" stroke-width="2"/>
          <rect x="22" y="30" width="24" height="84" rx="6" fill="#0b2545"/>
          <rect x="27" y="40" width="14" height="10" rx="2" fill="#f16b23"/>
          <path d="M46 92h40" stroke="#0b2545" stroke-width="6" stroke-linecap="round"/>
          <!-- wheels -->
          <g fill="none" stroke="#0b2545" stroke-width="7"><circle cx="104" cy="112" r="36"/><circle cx="318" cy="112" r="36"/></g>
          <g stroke="#8fa0b8" stroke-width="1.5"><path d="M104 80v64M72 112h64M81 89l46 46M127 89l-46 46"/><path d="M318 80v64M286 112h64M295 89l46 46M341 89l-46 46"/></g>
          <circle cx="104" cy="112" r="5" fill="#0b2545"/><circle cx="318" cy="112" r="5" fill="#0b2545"/>
          <!-- frame -->
          <g fill="none" stroke="#34507a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M104 112h84l-20-54"/><path d="M104 112l64-50"/><path d="M168 62h96"/><path d="M268 60l-80 52"/><path d="M268 60l50 52"/>
          </g>
          <rect x="150" y="47" width="36" height="9" rx="4.5" fill="#141110"/>
          <path d="M262 52l10-14h14" fill="none" stroke="#141110" stroke-width="5" stroke-linecap="round"/>
          <!-- battery on down tube, gauge empty -->
          <g transform="translate(228 86) rotate(-33)">
            <rect x="-38" y="-12" width="76" height="24" rx="6" fill="#0b2545"/>
            <rect x="-38" y="-12" width="8" height="24" rx="3" fill="#f16b23"/>
            <g fill="none" stroke="#fde9d9" stroke-width="1.6"><rect x="-20" y="-4" width="9" height="8" rx="1.5" stroke="#ff5a4a" stroke-width="2"/><rect x="-7" y="-4" width="9" height="8" rx="1.5"/><rect x="6" y="-4" width="9" height="8" rx="1.5"/><rect x="19" y="-4" width="9" height="8" rx="1.5"/></g>
          </g>
          <circle cx="226" cy="87" r="30" fill="none" stroke="#f16b23" stroke-width="3" stroke-dasharray="7 5"/>
          <!-- what the app said -->
          <g transform="translate(286 8)">
            <rect width="58" height="70" rx="9" fill="#fff" stroke="#0b2545" stroke-width="2.5"/>
            <text x="29" y="24" text-anchor="middle" font-family="Barlow, system-ui, sans-serif" font-size="10" font-weight="600" fill="#4b5262">App</text>
            <text x="29" y="46" text-anchor="middle" font-family="Barlow Condensed, Barlow, system-ui, sans-serif" font-size="21" font-weight="700" fill="#0b2545">64 %</text>
            <rect x="13" y="54" width="32" height="5" rx="2.5" fill="#e4eaf2"/><rect x="13" y="54" width="20" height="5" rx="2.5" fill="#157a4a"/>
          </g>
        </svg>`;
export const SVG_PHOTO_GENERIC = `<svg viewBox="0 0 200 110" width="164" height="90" aria-hidden="true" style="display:block;margin:4px 0 14px">
          <circle cx="92" cy="58" r="52" fill="#fde9d9"/>
          <g fill="none" stroke="#0b2545" stroke-width="7"><circle cx="52" cy="76" r="24"/><circle cx="134" cy="76" r="24"/></g>
          <g fill="none" stroke="#34507a" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><path d="M52 76h40l-12-34"/><path d="M52 76l30-32"/><path d="M80 42h44"/><path d="M126 40l-34 36"/><path d="M126 40l8 36"/></g>
          <rect x="70" y="33" width="24" height="7" rx="3.5" fill="#141110"/>
          <path d="M120 34l8-10h10" fill="none" stroke="#141110" stroke-width="5" stroke-linecap="round"/>
          <g transform="translate(108 58) rotate(-46)"><rect x="-17" y="-7" width="34" height="14" rx="4" fill="#0b2545"/><rect x="-11" y="-3" width="22" height="6" rx="1.5" fill="#4ed08b"/></g>
          
        </svg>`;
export const SVG_MAP = `<svg viewBox="0 0 96 72" aria-label="Map: Place de la Gare">
              <rect width="96" height="72" fill="#edf0f4"/>
              <rect x="4" y="44" width="30" height="24" rx="3" fill="#d4e9db"/>
              <rect x="62" y="6" width="30" height="16" rx="2" fill="#cdd5e1"/>
              <path d="M0 26L96 22" stroke="#34507a" stroke-width="2"/><path d="M0 26L96 22" stroke="#fff" stroke-width="2" stroke-dasharray="3 4"/>
              <g stroke="#fff" stroke-width="7" fill="none"><path d="M0 38h96"/><path d="M50 30v42"/><path d="M8 0l30 38"/></g>
              <path d="M50 38c-6.5 0-10-4.5-10-9 0-5.5 4.5-9.5 10-9.5s10 4 10 9.5c0 4.5-3.5 9-10 9z" transform="translate(0 -1)" fill="#f16b23"/>
              <path d="M44.5 32l5.5 7 5.5-7" fill="#f16b23"/>
              <circle cx="50" cy="28" r="3.4" fill="#fff"/>
            </svg>`;
export const SVG_DONE_BIKE = `<svg viewBox="0 0 200 110" width="164" height="90" aria-hidden="true" style="display:block;margin:4px 0 14px">
          <circle cx="92" cy="58" r="52" fill="#fde9d9"/>
          <g fill="none" stroke="#0b2545" stroke-width="7"><circle cx="52" cy="76" r="24"/><circle cx="134" cy="76" r="24"/></g>
          <g fill="none" stroke="#34507a" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><path d="M52 76h40l-12-34"/><path d="M52 76l30-32"/><path d="M80 42h44"/><path d="M126 40l-34 36"/><path d="M126 40l8 36"/></g>
          <rect x="70" y="33" width="24" height="7" rx="3.5" fill="#141110"/>
          <path d="M120 34l8-10h10" fill="none" stroke="#141110" stroke-width="5" stroke-linecap="round"/>
          <g transform="translate(108 58) rotate(-46)"><rect x="-17" y="-7" width="34" height="14" rx="4" fill="#0b2545"/><rect x="-11" y="-3" width="22" height="6" rx="1.5" fill="#4ed08b"/></g>
          <circle cx="172" cy="26" r="20" fill="#157a4a"/>
          <path d="M162 26.5l6.5 6.5 13-13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
export const SVG_SCAN_FEED = `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="cam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3f5c"/><stop offset="1" stop-color="#0a1a30"/></linearGradient>
            <linearGradient id="tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7f99"/><stop offset=".5" stop-color="#4a5d79"/><stop offset="1" stop-color="#2d3e57"/></linearGradient>
            <filter id="soft"><feGaussianBlur stdDeviation="2.5"/></filter>
          </defs>
          <rect width="390" height="844" fill="url(#cam)"/>
          <g filter="url(#soft)">
            <circle cx="-30" cy="860" r="190" fill="none" stroke="#1c2c43" stroke-width="30"/>
            <g transform="translate(195 432) rotate(-28)"><rect x="-420" y="-95" width="840" height="190" rx="95" fill="url(#tube)"/></g>
            <rect x="330" y="60" width="40" height="300" rx="14" fill="#14243b"/>
          </g>
          <g transform="translate(195 432) rotate(-6)">
            <rect x="-80" y="-92" width="160" height="186" rx="12" fill="#f4f5f7"/>
            <g transform="translate(-63 -76)" fill="#0b2545"><path d="M0 0h42v6h-42zM60 0h12v6h-12zM84 0h42v6h-42zM0 6h6v6h-6zM36 6h6v6h-6zM48 6h6v6h-6zM60 6h6v6h-6zM84 6h6v6h-6zM120 6h6v6h-6zM0 12h6v6h-6zM12 12h18v6h-18zM36 12h6v6h-6zM48 12h6v6h-6zM72 12h6v6h-6zM84 12h6v6h-6zM96 12h18v6h-18zM120 12h6v6h-6zM0 18h6v6h-6zM12 18h18v6h-18zM36 18h6v6h-6zM60 18h18v6h-18zM84 18h6v6h-6zM96 18h18v6h-18zM120 18h6v6h-6zM0 24h6v6h-6zM12 24h18v6h-18zM36 24h6v6h-6zM48 24h24v6h-24zM84 24h6v6h-6zM96 24h18v6h-18zM120 24h6v6h-6zM0 30h6v6h-6zM36 30h6v6h-6zM48 30h24v6h-24zM84 30h6v6h-6zM120 30h6v6h-6zM0 36h42v6h-42zM48 36h12v6h-12zM66 36h12v6h-12zM84 36h42v6h-42zM48 42h24v6h-24zM12 48h12v6h-12zM36 48h6v6h-6zM48 48h12v6h-12zM78 48h6v6h-6zM114 48h12v6h-12zM12 54h6v6h-6zM30 54h6v6h-6zM48 54h6v6h-6zM66 54h6v6h-6zM78 54h24v6h-24zM108 54h18v6h-18zM6 60h6v6h-6zM18 60h6v6h-6zM30 60h6v6h-6zM78 60h30v6h-30zM114 60h12v6h-12zM0 66h24v6h-24zM30 66h6v6h-6zM60 66h18v6h-18zM114 66h6v6h-6zM0 72h24v6h-24zM36 72h42v6h-42zM84 72h12v6h-12zM120 72h6v6h-6zM54 78h12v6h-12zM102 78h12v6h-12zM0 84h42v6h-42zM48 84h6v6h-6zM66 84h12v6h-12zM84 84h12v6h-12zM102 84h24v6h-24zM0 90h6v6h-6zM36 90h6v6h-6zM48 90h6v6h-6zM78 90h18v6h-18zM114 90h12v6h-12zM0 96h6v6h-6zM12 96h18v6h-18zM36 96h6v6h-6zM48 96h6v6h-6zM96 96h12v6h-12zM120 96h6v6h-6zM0 102h6v6h-6zM12 102h18v6h-18zM36 102h6v6h-6zM48 102h6v6h-6zM60 102h30v6h-30zM96 102h6v6h-6zM120 102h6v6h-6zM0 108h6v6h-6zM12 108h18v6h-18zM36 108h6v6h-6zM48 108h12v6h-12zM66 108h6v6h-6zM78 108h6v6h-6zM90 108h18v6h-18zM114 108h6v6h-6zM0 114h6v6h-6zM36 114h6v6h-6zM54 114h18v6h-18zM84 114h18v6h-18zM108 114h6v6h-6zM0 120h42v6h-42zM66 120h12v6h-12zM90 120h6v6h-6zM102 120h6v6h-6z"/></g>
            <text x="0" y="78" text-anchor="middle" font-family="Barlow Condensed, Barlow, system-ui, sans-serif" font-size="22" font-weight="700" fill="#0b2545" letter-spacing="1">1187</text>
          </g>
        </svg>`;


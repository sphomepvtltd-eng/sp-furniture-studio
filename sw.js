/* SP Furniture Studio service worker: keeps the app working offline.
   Bump VERSION whenever app files change so phones pick up the new version. */
const VERSION = 'spfs-v11';
const FILES = ['./', 'index.html', 'css/app.css', 'css/report.css', 'vendor/html2canvas.min.js', 'vendor/jspdf.umd.min.js', 'js/engine.js', 'js/families.js', 'js/boq.js', 'vendor/xlsx.full.min.js', 'js/views.js', 'js/app.js', 'vendor/three.min.js', 'vendor/qrcode.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'icons/icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) { e.respondWith(fetch(req).catch(() => caches.match(req))); return; }
  // network first for the page so updates arrive; cache first for everything else
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; })));
});

/* SP Furniture Studio service worker: keeps the app working offline.
   Bump VERSION whenever app files change so phones pick up the new version. */
const VERSION = 'spfs-v28', SHARE = 'spfs-share';
const FILES = ['./', 'index.html', 'css/app.css', 'css/report.css', 'vendor/html2canvas.min.js', 'vendor/jspdf.umd.min.js', 'js/engine.js', 'js/families.js', 'js/boq.js', 'vendor/xlsx.full.min.js', 'js/views.js', 'js/app.js', 'vendor/three.min.js', 'vendor/qrcode.js', 'manifest.webmanifest', 'icons/icon-192.png?v=3', 'icons/icon-512.png?v=3', 'icons/icon.svg?v=3', 'icons/icon-maskable-512.png?v=3'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== SHARE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // pictures shared to the app from Pinterest, the gallery or WhatsApp (Android share menu)
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) { e.respondWith(takeShare(req)); return; }
  if (req.method !== 'GET') return;
  if (url.origin !== location.origin) { e.respondWith(fetch(req).catch(() => caches.match(req))); return; }
  // network first for the page so updates arrive; cache first for everything else
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; })));
});

async function takeShare(req) {
  try {
    const fd = await req.formData(), c = await caches.open(SHARE);
    for (const k of await c.keys()) await c.delete(k);
    const files = fd.getAll('img').filter(f => f && f.size).slice(0, 4);
    await Promise.all(files.map((f, i) => c.put(`shared/${i}`, new Response(f, { headers: { 'Content-Type': f.type || 'image/jpeg' } }))));
    await c.put('shared/meta', new Response(JSON.stringify({ n: files.length, title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '' }), { headers: { 'Content-Type': 'application/json' } }));
  } catch (err) { /* fall through to the app */ }
  return Response.redirect('./?shared=1', 303);
}

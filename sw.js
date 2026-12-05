// Cache aset statis (stale-while-revalidate). Panggilan ke Google Apps Script tidak pernah di-cache.
<<<<<<< HEAD
const CACHE = 'sipat-v10', ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/turbo.js', './js/api.js', './js/app.js', './js/admin.js', './js/migrasi.js', './js/ekspor.js', './manifest.json', './icon-192.png', './icon-512.png'];
=======
const CACHE = 'sipat-v9', ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/turbo.js', './js/api.js', './js/app.js', './js/admin.js', './js/migrasi.js', './js/ekspor.js', './manifest.json', './icon-192.png', './icon-512.png'];
>>>>>>> 751e795dd8a8e45bf4cdc3b6cd55fa5391fa5832
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(c => { const n = fetch(e.request).then(r => { if (r.ok) caches.open(CACHE).then(x => x.put(e.request, r.clone())); return r; }).catch(() => c); return c || n; }));
});

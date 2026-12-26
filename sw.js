// Keeps the page and the engine on the device, so the site installs and opens offline.
const CACHE = 'chess-review-4', FILES = ['./', 'engine.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('chess-review-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/engine-full/')) return; // the page keeps the full engine itself
  if (u.pathname.endsWith('/engine.json')) { // big and unchanging: from the device first
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

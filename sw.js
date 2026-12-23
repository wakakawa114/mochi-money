// 先走網路、離線時用快取，更新檔案後不會卡在舊版
const C = 'mochi-v1', F = ['./', 'index.html', 'style.css', 'store.js', 'mascot.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const k = r.clone(); if (r.ok) caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });

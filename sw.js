// 先用手機裡的版本立刻開啟；發現新版時整組下載好再一次換過去，不會新舊混用。
// 版本號由 deploy.sh 依檔案內容產生。
const C = 'mochi-v96993970', F = ['./', 'index.html', 'style.css', 'i18n.js', 'lang-zh-Hans.js', 'lang-en.js', 'lang-ja.js', 'lang-ko.js', 'lang-es.js', 'sky.js', 'currency.js', 'catalog.js', 'art.js', 'debt.js', 'store.js', 'stats.js', 'brain.js', 'debtui.js', 'incui.js', 'mascot.js', 'app.js', 'manifest.webmanifest', 'art.webp', 'sky-dawn.webp', 'sky-day.webp', 'sky-dusk.webp', 'sky-night.webp', 'subs.webp', 'grain.webp', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mochi-v') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });

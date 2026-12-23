// TIT NEV service worker – network first, offline fallback (same-origin files only)
const CACHE = 'tit-nev-v2';
const FILES = ['./', './index.html', './admin.html', './info.html', './app.css', './style.css', './app.js', './admin.js',
  './common.js', './places.js', './firebase-config.js', './manifest.json', './icon-192.png', './icon-512.png',
  './images/campus.jpg', './images/main-building.jpg', './images/library.jpg', './images/cafeteria.jpg',
  './images/computer-lab.jpg', './images/academic-block.jpg', './images/garden.jpg', './images/entrance.jpg',
  './images/i-love-tit.jpg', './images/classroom.jpg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});

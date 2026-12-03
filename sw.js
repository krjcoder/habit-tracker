// Caches the app files so it opens offline. Charts still need the CDN the first time.
const CACHE = 'habit-journal-v1';
const FILES = ['./', './index.html', './style.css', './script.js', './manifest.json', './assets/icons/icon-192.png', './assets/icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request))));

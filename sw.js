const CACHE = 'sora-v1-3';
const FILES = ['./','./index.html','./app.js','./style.css','./manifest.json','./data/quotes.js','./data/flashcards.js','./assets/sora/sora-normal.png','./assets/sora/sora-happy.png','./assets/sora/sora-angry.png','./assets/sora/sora-sleepy.png','./assets/sora/sora-proud.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => k!==CACHE ? caches.delete(k) : null)))); });
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
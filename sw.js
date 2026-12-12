const CACHE_NAME = 'love-app-v3';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app.html',
  './carteapp.html',
  './cuoreapp.html',
  './giochiapp.html',
  './auth.js',
  './css/index.css',
  './css/app.css',
  './css/carteapp.css',
  './css/cuoreapp.css',
  './css/giochiapp.css',
  './js/index-part-1.js',
  './js/app-part-1.js',
  './js/carteapp-part-1.js',
  './js/cuoreapp-part-1.js',
  './js/cuoreapp-part-2.js',
  './js/cuoreapp-part-3.js',
  './js/giochiapp-part-1.js',
  './js/giochiapp-part-2.js',
  './js/giochiapp-part-3.js',
  './js/shared-cuore-giochi-part-2.js',
  './js/shared-cuore-giochi-part-3.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

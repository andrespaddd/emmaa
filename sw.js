const CACHE_NAME = 'love-app-v4';
const APP_SHELL = [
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
  './js/giochiapp-part-1.js',
  './js/shared-cuore-giochi-part-2.js',
  './js/shared-cuore-giochi-part-3.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('love-app-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Non intercettare Firebase, API esterne o richieste cross-origin.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match(request)) ||
          (await caches.match(new URL('./app.html', self.location.href).toString())) ||
          new Response('Sei offline e questa pagina non è ancora disponibile in cache.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  // Cache-first solo per risorse statiche locali; mai cache per risposte API.
  const isStaticAsset = /\.(?:css|js|png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

const CACHE_NAME = 'love-app-v208';
const APP_SHELL = [
  './',
  './index.html',
  './app.html',
  './home.html',
  './carteapp.html',
  './cuoreapp.html',
  './giochiapp.html',
  './auth.js',
  './js/page-transitions.js',
  './css/index.css',
  './css/app.css?v=40',
  './css/carteapp.css',
  './css/cuoreapp.css?v=cuore-21',
  './css/album-cover.css?v=album-22',
  './css/album-pages.css?v=album-pages-17',
  './css/giochiapp.css',
  './js/index-part-1.js',
  './js/app-part-1.js?v=97',
  './js/carteapp-part-1.js',
  './js/cuoreapp-part-1.js?v=cuore-21',
  './js/album-interaction.js?v=album-16',
  './js/album-pages.js?v=album-pages-17',
  './js/giochiapp-part-1.js',
  './js/shared-cuore-giochi-part-2.js',
  './js/shared-cuore-giochi-part-3.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js'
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
  const isFirebaseSdk = url.origin === 'https://www.gstatic.com' &&
    /\/firebasejs\/10\.14\.1\/firebase-(app|firestore|auth)-compat\.js$/.test(url.pathname);

  // Le sole richieste cross-origin gestite sono gli SDK Firebase necessari
  // all'autenticazione e alla lettura locale offline. Le API restano escluse.
  if (url.origin !== self.location.origin && !isFirebaseSdk) return;

  if (isFirebaseSdk) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedPage = await cache.match(request);

      // Se la pagina è già in cache, mostriamola subito: l'aggiornamento
      // dal server avviene in background e non blocca più il cambio scheda.
      const refresh = fetch(request).then(async (response) => {
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      });

      if (cachedPage) {
        event.waitUntil(refresh.catch(() => {}));
        return cachedPage;
      }

      try {
        return await refresh;
      } catch (error) {
        return (await cache.match(new URL('./index.html', self.location.href).toString())) ||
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
const CACHE_NAME = 'love-app-v235';
const APP_SHELL = [
  './',
  './index.html',
  './app.html',
  './home.html',
  './carteapp.html',
  './cuoreapp.html',
  './giochiapp.html',
  './auth.js?v=41',
  './js/page-transitions.js',
  './css/index.css',
  './css/app.css?v=40',
  './css/carteapp.css',
  './css/cuoreapp.css?v=cuore-32',
  './css/album-cover.css?v=album-27',
  './css/album-pages.css?v=album-pages-29',
  './css/giochiapp.css',
  './js/index-part-1.js?v=20261221-stabilization',
  './js/app-part-1.js?v=98',
  './js/carteapp-part-1.js?v=6',
  './js/cuoreapp-part-1.js?v=cuore-29',
  './js/album-interaction.js?v=album-22',
  './js/album-pages.js?v=album-pages-30',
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
      .then(async (cache) => {
        await cache.addAll(APP_SHELL.filter(url => !url.startsWith('https://')));
        // Uno SDK esterno indisponibile non deve impedire l'installazione della shell.
        await Promise.allSettled(APP_SHELL.filter(url => url.startsWith('https://')).map(url => cache.add(url)));
      })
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
      // Online: usa sempre la pagina aggiornata dal server. La cache serve
      // soltanto come ripiego offline, evitando di mostrare HTML obsoleto.
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cachedPage = await cache.match(request);
        if (cachedPage) return cachedPage;
        return (await cache.match(new URL(url.pathname.split('/').pop() === 'index.html' || url.pathname.endsWith('/') ? './index.html' : './app.html', self.location.href).toString())) ||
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
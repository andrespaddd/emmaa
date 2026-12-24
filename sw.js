const CACHE_NAME = 'love-app-v318-letter-ready';
const APP_SHELL = [
  './',
  './index.html',
  './assets/emma-letter-kitten.webp',
  './assets/gifts/paper-ball.webp',
  './assets/gifts/pink-body.webp',
  './assets/gifts/pink-lid.webp',
  './assets/gifts/blue-body.webp',
  './assets/gifts/blue-lid.webp',
  './assets/gifts/lilac-body.webp',
  './assets/gifts/lilac-lid.webp',
  './assets/love-meter/decor-birds.webp',
  './assets/love-meter/decor-camera.webp',
  './assets/love-meter/decor-photo.webp',
  './assets/love-meter/decor-note.webp',
  './assets/love-meter/decor-vinyl.webp',
  './assets/love-meter/decor-plane.webp',
  './assets/love-meter/decor-envelope.webp',
  './assets/love-meter/decor-heart.webp',
  './assets/love-meter/cat-0.webp',
  './assets/love-meter/cat-0-still.webp',
  './assets/love-meter/cat-1.webp',
  './assets/love-meter/cat-1-still.webp',
  './assets/love-meter/cat-2.webp',
  './assets/love-meter/cat-2-still.webp',
  './assets/love-meter/cat-3.webp',
  './assets/love-meter/cat-3-still.webp',
  './assets/love-meter/cat-4.webp',
  './assets/love-meter/cat-4-still.webp',
  './assets/love-meter/cat-5.webp',
  './assets/love-meter/cat-5-still.webp',
  './app.html',
  './home.html',
  './css/emma-home-widgets.css?v=203',
  './js/emma-home-widgets.js?v=193',
  './js/emma-film.js?v=5',
  './css/emma-film.css?v=4',
  './js/emma-kitchen.js?v=2',
  './css/emma-kitchen.css?v=2',
  './js/emma-garden-3d.js?v=5',
  './js/emma-extra-widgets.js?v=24',
  './assets/emma-garden.webp',
  './assets/emma-plant-growth.webp',
  './assets/emma-garden-landscape.webp',
  './assets/emma-garden-spring.webp',
  './assets/emma-garden-autumn.webp',
  './assets/emma-garden-winter.webp',
  './assets/emma-garden-props.webp',
  './assets/emma-garden-moon.webp',
  './assets/emma-garden-watering-can.webp',
  './carteapp.html',
  './cuoreapp.html',
  './album-fase-3.html?v=15',
  './giochiapp.html',
  './auth.js',
  './js/page-transitions.js',
  './css/index.css?v=316-gifts',
  './css/app.css?v=43',
  './css/carteapp.css?v=267',
  './css/cuoreapp.css?v=cuore-33',
  './css/album-cover.css?v=album-28',
  './css/album-pages.css?v=album-pages-32',
  './css/giochiapp.css',
  './js/story-sync.js?v=1',
  './js/index-part-1.js?v=318-letter-ready',
  './js/letter-unfold.js?v=12',
  './assets/gifts/paper-physics.bin',
  './js/app-part-1.js?v=167',
  './js/carteapp-part-1.js',
  './js/cuoreapp-part-1.js?v=cuore-29',
  './js/album-interaction.js?v=album-23',
  './js/album-pages.js?v=album-pages-42',
  './js/giochiapp-part-1.js',
  './js/shared-cuore-giochi-part-2.js',
  './js/shared-cuore-giochi-part-3.js',
  './manifest.json',
  './js/romantic-theme.js?v=romantic-1',
  './css/romantic-glass.css?v=romantic-1',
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
      // Online: usa sempre la pagina aggiornata dal server. La cache serve
      // soltanto come ripiego offline, evitando di mostrare HTML obsoleto.
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cachedPage = await cache.match(request);
        if (cachedPage) return cachedPage;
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
  const isStaticAsset = /\.(?:css|js|png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname) || /\/assets\/gifts\/paper-physics\.bin$/.test(url.pathname);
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

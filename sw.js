const CACHE_NAME = 'love-app-v401-platform-landscape';
// Cache degli asset immutabili riutilizzata tra gli aggiornamenti; niente risposte delle API.
const RUNTIME_CACHE = 'emma-offline-resources-v1';
const DATA_CACHE = 'emma-offline-data-v1';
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
  './js/emma-home-widgets.js?v=194',
  './js/emma-film.js?v=6',
  './css/emma-film.css?v=4',
  './js/emma-kitchen.js?v=3',
  './css/emma-kitchen.css?v=2',
  './js/emma-garden-3d.js?v=6',
  './js/emma-extra-widgets.js?v=25',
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
  './album-fase-3.html?v=16',
  './giochiapp.html',
  './auth.js',
  './js/page-transitions.js',
  './css/index.css?v=316-gifts',
  './css/app.css?v=45',
  './css/carteapp.css?v=267',
  './css/cuoreapp.css?v=cuore-33',
  './css/album-cover.css?v=album-28',
  './css/album-pages.css?v=album-pages-32',
  './css/giochiapp.css?v=2',
  './css/emma-arcade.css?v=49',
  './assets/arcade/fusion-textures-v368.webp',
  './assets/arcade/fusion-cover-v372.webp',
  './assets/arcade/memory-art.webp?v=1',
  './assets/arcade/memory-art-2.webp?v=1',
  './js/story-sync.js?v=1',
  './js/index-part-1.js?v=321-app-entry',
  './js/letter-unfold.js?v=12',
  './assets/gifts/paper-physics.bin',
  './js/emma-notifications.js?v=2',
  './js/app-part-1.js?v=249',
  './js/carteapp-part-1.js',
  './js/cuoreapp-part-1.js?v=cuore-30',
  './js/album-interaction.js?v=album-23',
  './js/album-pages.js?v=album-pages-43',
  './js/giochiapp-part-1.js',
  './js/emma-arcade-engine.js?v=14',
  './js/emma-arcade-records.js?v=6',
  './js/emma-arcade-extra.js?v=33',
  './js/emma-arrows.js?v=6',
  './js/emma-arcade-play.js?v=30',
  './js/emma-coop-engine.js?v=14',
  './js/emma-coop-peer.js?v=1',
  './js/emma-coop.js?v=16',
  './css/emma-coop.css?v=14',
  './js/emma-solo-icons.js?v=2',
  './js/emma-games.js?v=35',
  './js/shared-cuore-giochi-part-2.js',
  './js/shared-cuore-giochi-part-3.js',
  './manifest.json',
  './js/romantic-theme.js?v=romantic-2',
  './css/romantic-glass.css?v=romantic-2',
  './icon-192.png',
  './icon-512.png',
  './icon-launch-192.png',
  './icon-launch-512.png',
  './icon-maskable-512.png',
  './icon-notification-badge.png',
  './icon-launch-clean-192.png',
  './icon-launch-clean-512.png',
  './icon-maskable-clean-512.png',
  './auth.js?v=40',
  './js/emma-card-deck.js?v=2',
  './js/carteapp-part-1.js?v=7',
  './album-fase-3.html',
  './assets/emma-dates.webp',
  './copertina.jpg',
  './gatto0.jpg',
  './gatto1.jpg',
  './gatto2.jpg',
  './gatto3.jpg',
  './gatto4.jpg'
];
const CORE_EXTERNAL = [
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js',
  'https://cdn.tailwindcss.com'
];
const FONT_CSS = [
  'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Dancing+Script:wght@600;700&family=Nunito:wght@600;700;800;900&family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Quicksand:wght@500;600;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css'
];
// Risorse già appartenenti al progetto. Il file musicale viene semplicemente
// conservato dal browser dell'utente insieme agli altri asset, senza modificarlo.
const OPTIONAL_LOCAL = ['./lettera.txt','./album/album.json','./canzone.m4a'];
const SCOPE = new URL('./',self.location.href);
const absolute = path => new URL(path,SCOPE).href;
const PAGE_PATHS = new Map(APP_SHELL
  .filter(path=>path==='./'||/\.html(?:\?|$)/.test(path))
  .map(path=>[new URL(path,SCOPE).pathname,absolute(path)]));
const MUTABLE_DATA = new Set(['lettera.txt','album/album.json','album/lettera.json'].map(absolute));
const MEDIA = new Set(['canzone.m4a'].map(absolute));
const isLocal = url => url.origin===SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
const canonical = url => url.origin + url.pathname;
const firebaseSdk = url => url.origin==='https://www.gstatic.com' &&
  /^\/firebasejs\/10\.14\.1\/firebase-(app|firestore|auth)-compat\.js$/.test(url.pathname);
const isFontFile = url =>
  (url.origin==='https://fonts.gstatic.com' && /^\/s\/.+\.(woff2?|ttf)$/.test(url.pathname)) ||
  (url.origin==='https://cdnjs.cloudflare.com' &&
   /^\/ajax\/libs\/font-awesome\/(6\.4\.0|6\.5\.0)\/webfonts\/fa-[\w-]+\.(woff2?|ttf)$/.test(url.pathname));
const isExternalDependency = url => firebaseSdk(url) || CORE_EXTERNAL.includes(url.href) || FONT_CSS.includes(url.href) || isFontFile(url);
const canStore = response => response && (response.ok || response.type==='opaque') && response.status!==206;
async function fetchTimed(request,timeout=5000,options={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{return await fetch(request,{...options,signal:controller.signal});}
  finally{clearTimeout(timer);}
}
async function tryPut(cache,key,response){
  if(canStore(response)){try{await cache.put(key,response.clone());}catch(error){console.warn('Cache Emma non disponibile:',error);}}
}
async function fetchDependency(url){
  // CORS permette di leggere i CSS e scoprire i rispettivi font.
  // Se un CDN non lo supporta, solo gli asset consentiti possono usare no-cors.
  let response;
  try{response=await fetchTimed(new Request(url,{mode:'cors',credentials:'omit',cache:'reload'}));}
  catch(error){}
  if(response){
    if(canStore(response))return response;
    throw Error('Dipendenza non disponibile: '+url+' ('+response.status+')');
  }
  response=await fetchTimed(new Request(url,{mode:'no-cors',credentials:'omit',cache:'reload'}));
  if(!canStore(response))throw Error('Dipendenza non disponibile: '+url);
  return response;
}
async function ensureDependency(cache,url,required=false){
  // Gli SDK e i fogli CSS già presenti non vengono riscaricati a ogni release.
  const available=await caches.match(url);
  if(available){await cache.put(url,available.clone());return available;}
  try{
    const response=await fetchDependency(url);
    await cache.put(url,response.clone());
    return response;
  }catch(error){
    // Una versione già installata non va persa se il CDN è irraggiungibile.
    const previous=await caches.match(url);
    if(previous){await cache.put(url,previous.clone());return previous;}
    if(required)throw error;
    return null;
  }
}
async function warmFonts(shell,runtime){
  const responses=await Promise.all(FONT_CSS.map(url=>ensureDependency(shell,url).catch(()=>null)));
  const fonts=new Set();
  for(let i=0;i<responses.length;i++){
    const response=responses[i];if(!response||response.type==='opaque')continue;
    try{
      const css=await response.text();
      // Google Fonts: solo i subset latini (italiano). Font Awesome: webfont WOFF2.
      const blocks=i===0?[...css.matchAll(/\/\* latin(?:-ext)? \*\/\s*(@font-face\s*\{[^}]+\})/g)].map(m=>m[1]):[css];
      for(const block of (blocks.length?blocks:[css])){
        if(fonts.size>=24)break;
        for(const m of block.matchAll(/url\(\s*['"]?([^\s'")]+\.woff2)['"]?\s*\)/g)){
          const url=new URL(m[1],FONT_CSS[i]);if(isFontFile(url))fonts.add(url.href);
          if(fonts.size>=24)break;
        }
      }
    }catch(error){}
  }
  // Anche se il foglio CSS è opaco il set standard è disponibile offline.
  for(const version of ['6.4.0','6.5.0'])for(const kind of ['solid-900','regular-400','brands-400']){
    fonts.add('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/'+version+'/webfonts/fa-'+kind+'.woff2');
  }
  await Promise.allSettled([...fonts].map(async url=>{
    if(!await runtime.match(url)){
      const response=await fetchDependency(url);await runtime.put(url,response);
    }
  }));
}
async function warmOptional(runtime,data){
  await Promise.allSettled(OPTIONAL_LOCAL.map(async path=>{
    const url=absolute(path),cache=MUTABLE_DATA.has(url)?data:runtime;
    if(MEDIA.has(url)&&await cache.match(url))return;
    const response=await fetchTimed(url,10000,{cache:'no-store'});
    if(response.ok)await cache.put(url,response);
  }));
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const shell=await caches.open(CACHE_NAME);
    // Solo le risorse indispensabili possono bloccare un'installazione.
    // Una cache locale incompleta non deve sostituire quella precedente.
    await shell.addAll(APP_SHELL.map(path=>new Request(absolute(path),{cache:'reload'})));
    await Promise.all(CORE_EXTERNAL.map(url=>ensureDependency(shell,url,true)));
    const runtime=await caches.open(RUNTIME_CACHE),data=await caches.open(DATA_CACHE);
    await Promise.allSettled([warmFonts(shell,runtime),warmOptional(runtime,data)]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('love-app-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
const unavailable=()=>new Response('Risorsa non disponibile offline. Collegati a Internet e riprova.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
async function navigation(request,url){
  const shell=await caches.open(CACHE_NAME);
  const known=PAGE_PATHS.get(url.pathname);
  const fallback=async()=>await shell.match(request)|| (known?await shell.match(known):null);
  try{
    const response=await fetchTimed(request,3500,{cache:'no-store'});
    if(response.ok){if(known)await tryPut(shell,known,response);return response;}
    if(response.status>=500)return (await fallback())||response;
    return response;
  }catch(error){return (await fallback())||unavailable();}
}
async function localData(request,url){
  const cache=await caches.open(DATA_CACHE),key=canonical(url);
  try{
    const response=await fetchTimed(request,3500,{cache:'no-store'});
    if(response.ok){await tryPut(cache,key,response);return response;}
    if(response.status>=500)return (await cache.match(key))||response;
    // Un file eliminato intenzionalmente non viene riproposto come dato corrente.
    if(response.status===404||response.status===410)await cache.delete(key).catch(()=>{});
    return response;
  }catch(error){return (await cache.match(key))||unavailable();}
}
async function rangeResponse(response,range){
  if(!range)return response;
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  const blob=await response.blob(),size=blob.size;
  if(!match||(!match[1]&&!match[2])||!size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  let start,end;
  if(match[1]===''){const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});start=Math.max(0,size-suffix);end=size-1;}
  else{start=Number(match[1]);end=match[2]===''?size-1:Math.min(Number(match[2]),size-1);}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const headers=new Headers({'Content-Range':'bytes '+start+'-'+end+'/'+size,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Type':response.headers.get('Content-Type')||blob.type||'application/octet-stream'});
  return new Response(blob.slice(start,end+1),{status:206,headers});
}
async function cachedResource(request,url){
  const shell=await caches.open(CACHE_NAME),runtime=await caches.open(RUNTIME_CACHE);
  const media=MEDIA.has(canonical(url)),range=media?request.headers.get('Range'):null;
  const key=media?canonical(url):request;
  let cached=await shell.match(key)||await runtime.match(key);
  // Una risposta opaca non è utilizzabile per una richiesta CORS.
  if(cached?.type==='opaque'&&request.mode==='cors')cached=null;
  if(cached)return range?rangeResponse(cached,range):cached;
  try{
    const response=await fetch(request);
    if(canStore(response)&&!range){
      const target=isFontFile(url)||media||/\.(?:png|jpe?g|webp|svg|ico)$/i.test(url.pathname)?runtime:shell;
      await tryPut(target,key,response);
    }
    return response;
  }catch(error){return unavailable();}
}
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Niente cache delle API Cloudflare/Firebase, richieste di login o dati personali remoti.
  if(isExternalDependency(url)){event.respondWith(cachedResource(request,url));return;}
  if(!isLocal(url))return;
  if(request.mode==='navigate'){event.respondWith(navigation(request,url));return;}
  if(MUTABLE_DATA.has(canonical(url))){event.respondWith(localData(request,url));return;}
  const isStatic=/\.(?:css|js|png|jpe?g|webp|svg|ico|woff2?|ttf)$/i.test(url.pathname)||
    /\/assets\/gifts\/paper-physics\.bin$/.test(url.pathname)||MEDIA.has(canonical(url))||url.pathname===new URL('./manifest.json',SCOPE).pathname;
  if(isStatic)event.respondWith(cachedResource(request,url));
});


// Avvisi push anche a scheda chiusa; nessun contenuto privato nel payload.
const PUSH_LABELS={"thought":"ha scritto un nuovo pensiero.","reaction":"ha reagito a un tuo pensiero.","spark":"ti ha scritto nel Daily Spark.","note":"ha aggiunto una nota.","photo":"ti ha inviato una foto.","voice":"ti ha inviato un vocale.","mood":"ha aggiornato il suo umore.","drawing":"ha salvato un disegno.","memory":"ha aggiornato un ricordo.","album":"ha salvato delle modifiche all’album.","wishlist":"ha aggiunto un desiderio.","garden":"ha annaffiato il giardino.","date":"ha risposto nel widget appuntamenti.","film":"ha aggiornato la lista dei film.","kitchen":"ha aggiornato una ricetta."};
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    let data={};try{data=event.data?.json()||{}}catch(_){}
    const kind=typeof data.kind==='string'?data.kind:'update',sender=['Emma','Andrea'].includes(data.sender)?data.sender:'L’altra persona';
    const body=kind==='test'?'Le notifiche di Emma funzionano!':Object.hasOwn(PUSH_LABELS,kind)?sender+' '+PUSH_LABELS[kind]:'Hai un nuovo aggiornamento in Emma.';
    const id=typeof data.id==='string'&&/^[a-zA-Z0-9_-]{10,100}$/.test(data.id)?data.id:String(Date.now());
    await self.registration.showNotification('Emma',{body,icon:absolute('./icon-192.png'),badge:absolute('./icon-notification-badge.png'),tag:'emma-'+id,renotify:false,data:{kind}});
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const app=absolute('./app.html');
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=windows.find(c=>new URL(c.url).pathname===new URL(app).pathname);
    if(client){await client.focus();client.postMessage({type:'emma:notification-open'});return;}
    await self.clients.openWindow(app);
  })());
});

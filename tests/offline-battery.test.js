const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const base = 'https://emma.test/emmaa/';
const url = p => new URL(p, base).href;

function serviceWorker() {
  const handlers = {}, stores = new Map(), calls = [];
  let network = async () => { throw Error('offline'); };
  const keyOf = value => typeof value === 'string' ? url(value) : value.url;
  const caches = {
    async open(name) {
      if (!stores.has(name)) {
        const items = new Map();
        stores.set(name, {
          async match(key) { return items.get(keyOf(key))?.clone(); },
          async put(key,value) { items.set(keyOf(key),value.clone()); },
          async delete(key) { return items.delete(keyOf(key)); },
          async addAll(requests) {
            for (const request of requests) await this.put(request,new Response('local:'+request.url));
          },
          items
        });
      }
      return stores.get(name);
    },
    async match(key) {
      for (const c of stores.values()) { const r = await c.match(key); if (r) return r; }
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };
  let activated = false;
  const context = vm.createContext({
    self: {location:{href:url('sw.js')},addEventListener:(name,fn)=>handlers[name]=fn,
      skipWaiting:async()=>{ activated=true; },clients:{claim:async()=>{}}},
    caches, URL, Request, Response, Headers, AbortController, setTimeout, clearTimeout, console,
    fetch: async (...args) => { calls.push(keyOf(args[0])); return network(...args); }
  });
  vm.runInContext(read('sw.js')+';globalThis.api={APP_SHELL,CACHE_NAME,DATA_CACHE,RUNTIME_CACHE,CORE_EXTERNAL,navigation,localData,cachedResource,rangeResponse};',context);
  return {api:context.api, handlers,caches,calls,setNetwork:fn=>network=fn,activated:()=>activated};
}

test('Offline: gli script e gli stili con query esatte sono nella cache iniziale', () => {
  const {api} = serviceWorker();
  const entries = new Set(api.APP_SHELL.map(url));
  for (const page of ['index.html','app.html','home.html','carteapp.html','cuoreapp.html','giochiapp.html','album-fase-3.html']) {
    for (const match of read(page).matchAll(/(?:src|href)=["']([^"'#]+)["']/g)) {
      const ref = match[1];
      if (/^(?:https?:|data:|mailto:|\/\/)/i.test(ref)) continue;
      if (/\.(?:js|css|webp|jpg|png)(?:\?|$)/i.test(ref)) assert.ok(entries.has(url(ref)),page+' '+ref);
    }
  }
});

test('Offline: ritorna la pagina corretta anche con query nuova, non la landing', async () => {
  const {api,caches} = serviceWorker();
  const shell = await caches.open(api.CACHE_NAME);
  for (const page of ['index.html','home.html','album-fase-3.html']) await shell.put(url(page),new Response(page));
  for (const page of ['home.html','album-fase-3.html']) {
    const target = new URL(url(page+'?v=999'));
    assert.equal(await (await api.navigation(new Request(target),target)).text(),page);
  }
  const unknown = new URL(url('unknown.html'));
  assert.equal((await api.navigation(new Request(unknown),unknown)).status,503);
});

test('Offline: fallimento font opzionali non blocca installazione; cache precedente conservata fino ad activate', async () => {
  const sw = serviceWorker(), {api,caches,handlers} = sw;
  const previous = await caches.open('love-app-v318-letter-ready');
  await previous.put(url('home.html'),new Response('old'));
  for (const dependency of api.CORE_EXTERNAL) await previous.put(dependency,new Response('sdk'));
  let installing;
  handlers.install({waitUntil:p=>installing=p});
  await installing;
  assert.equal(sw.activated(),true);
  assert.ok((await caches.keys()).includes('love-app-v318-letter-ready'));
  let activating;
  handlers.activate({waitUntil:p=>activating=p});
  await activating;
  assert.ok(!(await caches.keys()).includes('love-app-v318-letter-ready'));
  const shell = await caches.open(api.CACHE_NAME);
  assert.ok(await shell.match(url('auth.js?v=40')));
});

test('Offline: un file dati locale usa la copia salvata, non mischia query e cancellazioni', async () => {
  const sw = serviceWorker(), {api} = sw;
  const target = new URL(url('lettera.txt?t=17'));
  sw.setNetwork(async()=>new Response('test'));
  await api.localData(new Request(target),target);
  sw.setNetwork(async()=>{throw Error('offline');});
  const next = new URL(url('lettera.txt?t=18'));
  assert.equal(await (await api.localData(new Request(next),next)).text(),'test');
  sw.setNetwork(async()=>new Response('',{status:404}));
  assert.equal((await api.localData(new Request(next),next)).status,404);
  sw.setNetwork(async()=>{throw Error('offline');});
  assert.equal((await api.localData(new Request(next),next)).status,503);
});

test('Offline: nessuna cache per API cloud e risposte parziali gestite correttamente', async () => {
  const {api,handlers} = serviceWorker();
  let handled = false;
  handlers.fetch({request:new Request('https://firestore.googleapis.com/v1/projects/emma'),respondWith:()=>{handled=true;}});
  assert.equal(handled,false);
  const ranged = await api.rangeResponse(new Response('abcdef'),'bytes=1-3');
  assert.equal(ranged.status,206);
  assert.equal(ranged.headers.get('Content-Range'),'bytes 1-3/6');
  assert.equal(await ranged.text(),'bcd');
  assert.equal((await api.rangeResponse(new Response('abcdef'),'bytes=12-')).status,416);
});

function gps() {
  const source = read('js/app-part-1.js');
  const declarations = source.slice(source.indexOf('        let locationWatchId = null;'),source.indexOf('        function computeHaversineKm'));
  const behavior = source.slice(source.indexOf('        function mayTrackLocation('),source.indexOf('        async function promptBrowserNotificationsNow('));
  const timers = new Map(), events = {}, watches = [], cleared = [];
  let count=0, saved=null, saves=0, active=true, permission='granted';
  const frame={classList:{contains:name=>name==='emma-frame'||(name==='active'&&active)}};
  let observer;
  const c=vm.createContext({
    window:{frameElement:frame,LoveAuth:{role:'Andrea'},addEventListener:(n,fn)=>events[n]=fn},
    document:{hidden:false,addEventListener:(n,fn)=>events[n]=fn,getElementById:()=>null},
    navigator:{onLine:true,geolocation:{
      watchPosition:(success,error,options)=>{watches.push({success,error,options});return watches.length;},
      clearWatch:id=>cleared.push(id)
    }},
    hasLoggedUser:true,currentUser:'Andrea',STORAGE_KEYS:{widgetLocationPerm:'p'},
    localStorage:{getItem:()=>permission,setItem:(key,value)=>{permission=value;}},
    MAX_ACCEPTED_LOCATION_ACCURACY_METERS:75,
    getSavedUserCoords:()=>saved, handleLocationPosition:pos=>{
      if(pos.coords.accuracy>75)return false;
      saves++;saved={updatedAt:Date.now(),accuracy:pos.coords.accuracy};return true;
    },
    updateLiveDistanceWidgetUi:()=>{},syncWidgetPermissionsUi:()=>{},
    setTimeout:(fn,delay)=>{const id=++count;timers.set(id,{fn,delay});return id;},
    clearTimeout:id=>timers.delete(id),
    MutationObserver:class {constructor(fn){observer=fn;}observe(){}}
  });
  vm.runInContext(declarations+behavior+';globalThis.api={ensureLocationWatcherStarted,stopLocationWatcher,syncLocationLifecycle};',c);
  return {api:c.api,c,watches,cleared,timers,events,saves:()=>saves,
    hideFrame:()=>{active=false;observer();},showFrame:()=>{active=true;observer();},
    permission:value=>{permission=value;},expire:()=>{saved=null;}};
}

test('Batteria: un solo GPS, chiuso appena arriva una posizione precisa', () => {
  const g=gps();
  g.api.ensureLocationWatcherStarted();
  g.api.ensureLocationWatcherStarted();
  assert.equal(g.watches.length,1);
  assert.equal(g.watches[0].options.enableHighAccuracy,true);
  g.watches[0].success({coords:{accuracy:150}});
  assert.equal(g.cleared.length,0);
  g.watches[0].success({coords:{accuracy:20}});
  assert.deepEqual(g.cleared,[1]);
  assert.equal(g.saves(),1);
  assert.deepEqual([...g.timers.values()].map(t=>t.delay),[60000]);
});

test('Batteria: si ferma uscendo dalla Home, offline, dopo il logout e ignora callback in coda',()=>{
  const g=gps();
  g.api.ensureLocationWatcherStarted();
  g.hideFrame();
  assert.deepEqual(g.cleared,[1]);assert.equal(g.timers.size,0);
  g.watches[0].success({coords:{accuracy:20}});assert.equal(g.saves(),0);
  g.showFrame();assert.equal(g.watches.length,2);
  g.c.navigator.onLine=false;g.events.offline();
  assert.deepEqual(g.cleared,[1,2]);assert.equal(g.timers.size,0);
  g.c.navigator.onLine=true;g.events.online();assert.equal(g.watches.length,3);
  g.c.hasLoggedUser=false;g.api.stopLocationWatcher();
  g.watches[2].success({coords:{accuracy:20}});
  assert.equal(g.saves(),0);assert.equal(g.timers.size,0);
  assert.match(read('js/app-part-1.js'),/hasLoggedUser = false;\s*stopLocationWatcher\(\);/);
});

test('Batteria: limite di 20 secondi anche senza callback e nessun GPS senza permesso',()=>{
  const g=gps();
  g.permission('prompt');g.api.ensureLocationWatcherStarted();assert.equal(g.watches.length,0);
  g.permission('granted');g.api.ensureLocationWatcherStarted();
  assert.equal(g.watches.length,1);
  const burst=[...g.timers.values()][0];
  assert.equal(burst.delay,20000);burst.fn();
  assert.deepEqual(g.cleared,[1]);
  assert.deepEqual([...g.timers.values()].map(t=>t.delay),[90000]);
  g.c.document.hidden=true;g.events.visibilitychange();
  assert.equal(g.timers.size,0);
  g.c.document.hidden=false;g.events.visibilitychange();
  assert.equal(g.watches.length,2);
  g.events.pagehide();assert.equal(g.timers.size,0);
  assert.deepEqual(g.cleared,[1,2]);
});

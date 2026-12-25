const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const URL_BASE='https://andrespaddd.github.io/emmaa/';
const TARGET=URL_BASE+'app.html';
const installSource=read('js/index-part-1.js').split('(function initPwaSmartInstaller() {')[1].split('\n\n\n// Registra il service worker')[0];
function installer({ua='',standalone=false,apps,local={},href=URL_BASE+'?app=0#letter=example'}={}){
 const elements={},events={},navigations=[],storage=new Map(Object.entries(local));
 function get(id){return elements[id]??=( {textContent:'',href:'',classList:{add(){},remove(){}},addEventListener:(type,fn)=>{elements[id][type]=fn}});}
 const navigator={userAgent:ua,standalone};
 if(apps!==undefined)navigator.getInstalledRelatedApps=async()=>apps;
 const window={navigator,location:{href,assign:target=>navigations.push(target)},matchMedia:()=>({matches:standalone}),addEventListener:(name,fn)=>events[name]=fn};
 const ctx=vm.createContext({window,navigator,document:{getElementById:get},URL,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},triggerHapticFeedback(){},showToast(){},spawnHeartBurst(){},encodeURIComponent});
 vm.runInContext('(function initPwaSmartInstaller() {'+installSource,ctx);
 return {elements,events,navigations,storage,window};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('PWA: il link punta alla Home e non usa query o hash della lettera',()=>{
 const i=installer();
 assert.equal(i.elements.pwaOpenAppMiniBtn.href,TARGET);
 assert.match(read('index.html'),/<a href="\.\/app\.html" id="pwaOpenAppMiniBtn"/);
 assert.doesNotMatch(installSource,/showBookPageImmediately|#open-app|setTimeout/);
});
test('PWA: intento Android punta ad app.html, con fallback HTTPS nativo',()=>{
 const i=installer({ua:'Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36'});
 const href=i.elements.pwaOpenAppMiniBtn.href;
 assert.ok(href.startsWith('intent://andrespaddd.github.io/emmaa/app.html#Intent;'));
 assert.ok(href.includes('S.browser_fallback_url='+encodeURIComponent(TARGET)+';end'));
 assert.doesNotMatch(href,/letter=|app=1/);
});
test('PWA: Safari, WebView e app già aperta usano un collegamento HTTPS reale',()=>{
 for(const args of [{ua:'iPhone Safari'},{ua:'Mozilla/5.0 (Linux; Android 14; Pixel; wv) Version/4.0 Chrome/130.0 Mobile'},{ua:'Android Chrome/130.0',standalone:true}]){
  const i=installer(args); assert.equal(i.elements.pwaOpenAppMiniBtn.href,TARGET);
 }
});
test('PWA: apertura con pulsante principale parte dal tocco senza ulteriore attesa',async()=>{
 const i=installer({ua:'Android Chrome/130.0',apps:[{platform:'webapp',url:URL_BASE+'manifest.json'}]});
 await tick();
 assert.equal(i.elements.pwaMainActionBtn.textContent,'Apri');
 const promise=i.elements.pwaMainActionBtn.click();
 assert.ok(i.navigations[0].startsWith('intent://andrespaddd.github.io/emmaa/app.html'));
 await promise;
});
test('PWA: il flag storico della landing non viene scambiato per un’app installata',async()=>{
 const i=installer({local:{loveGiftPwaInstalledFlag_v1:'1'}});
 await tick();
 assert.equal(i.elements.pwaMainActionBtn.textContent,'Installa');
 assert.equal(i.storage.has('loveGiftPwaInstalledFlag_v2'),false);
 i.events.appinstalled();
 assert.equal(i.elements.pwaMainActionBtn.textContent,'Apri');
 assert.equal(i.storage.get('loveGiftPwaInstalledFlag_v2'),'1');
});
test('PWA: vecchi link app=1 e #open-app redirezionati; lettera normale non toccata',()=>{
 const html=read('index.html'),script=html.match(/<script>\s*(if \(new URLSearchParams\(location.search\)[\s\S]*?)<\/script>/)[1];
 for(const [suffix,redirect] of [['?app=1#letter=example',true],['#open-app',true],['#letter=example',false],['?foo=1#letter=example',false]]){
  let redirected=null;const u=new URL(URL_BASE+suffix);const c=vm.createContext({URL,URLSearchParams,location:{href:u.href,hash:u.hash,search:u.search,replace:url=>redirected=url}});
  vm.runInContext(script,c);assert.equal(redirected,redirect?TARGET:null);
 }
});
test('PWA: manifest conserva il punto di entrata e scope, gestisce la finestra installata',()=>{
 const manifest=JSON.parse(read('manifest.json'));
 assert.equal(new URL(manifest.start_url,URL_BASE+'manifest.json').href,TARGET);assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');assert.equal(manifest.launch_handler.client_mode,'navigate-existing');
 assert.ok(manifest.related_applications.some(a=>a.platform==='webapp'&&a.url===URL_BASE+'manifest.json'));
});

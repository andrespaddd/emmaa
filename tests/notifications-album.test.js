const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');

function album(){
 const text=read('album-fase-3.html'),start=text.indexOf('function addAlbumPage()'),end=text.indexOf('function setEditing()',start);
 const cover={title:'cover'},one={title:'one',photos:[{id:'photo1'}]},two={title:'two',photos:[{id:'photo2'}]},three={title:'three',photos:[{id:'photo3'}]};
 const state={pages:[cover,one,two,three],pageIndex:2};let changed=0,confirm=async()=>true;
 const c=vm.createContext({ready:true,editing:true,state,selectedPage:2,selection:null,flipState:new Set(),blank:()=>({title:'',photos:[],stickers:[]}),clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),toast:()=>{},layoutChanged:()=>changed++,confirmApp:(...args)=>confirm(...args)});
 vm.runInContext(text.slice(start,end),c);
 return {c,state,cover,one,two,three,changeCount:()=>changed,setConfirm:fn=>confirm=fn};
}
test('Album: aggiunge esattamente una pagina e non cambia i ricordi',()=>{
 const a=album();assert.equal(a.c.addAlbumPage(),true);assert.equal(a.state.pages.length,5);assert.equal(a.state.pages[1],a.one);assert.equal(a.state.pages[2],a.two);assert.equal(a.state.pages[3],a.three);assert.equal(a.state.pageIndex,4);assert.equal(a.changeCount(),1);
});
test('Album: elimina solo quella selezionata e mantiene la copertina e le foto adiacenti',async()=>{
 const a=album();assert.equal(await a.c.deleteAlbumPage(),true);assert.equal(a.state.pages.length,3);assert.equal(a.state.pages[0],a.cover);assert.equal(a.state.pages[1],a.one);assert.equal(a.state.pages[2],a.three);assert.equal(a.changeCount(),1);
 assert.equal(await a.c.deleteAlbumPage(),true);assert.equal(a.state.pages.length,2);assert.equal(await a.c.deleteAlbumPage(),false);
});
test('Album: annullamento e aggiornamento remoto durante conferma non eliminano nulla',async()=>{
 const a=album();a.setConfirm(async()=>false);assert.equal(await a.c.deleteAlbumPage(),false);assert.equal(a.state.pages.length,4);
 a.setConfirm(async()=>{a.state.pages[2]={title:'new'};return true});assert.equal(await a.c.deleteAlbumPage(),false);assert.equal(a.state.pages.length,4);assert.equal(a.changeCount(),0);
});
test('Album: il validatore cloud accetta sia una, sia due, sia tre pagine interne',()=>{
 const script=read('js/album-pages.js'),start=script.indexOf('function validate(s)'),end=script.indexOf('let backdrop=',start);
 const c=vm.createContext({maxPages:240,maxBytes:950000,bytes:o=>Buffer.byteLength(JSON.stringify(o))});
 vm.runInContext(script.slice(start,end),c);
 const blank={photos:[],stickers:[]};
 for(const n of [2,3,4,239,240])assert.doesNotThrow(()=>c.validate({cover:{},pages:Array.from({length:n},()=>blank)}));
 for(const n of [1,241])assert.throws(()=>c.validate({cover:{},pages:Array.from({length:n},()=>blank)}));
});
function frontend(permission='granted'){
 const map=new Map(),calls=[];let current=permission,sub=null;
 const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'abc',auth:'def'}}),unsubscribe:async()=>{sub=null;return true}};
 const registration={active:true,pushManager:{getSubscription:async()=>sub,subscribe:async()=>{sub=subscription;return sub}},getNotifications:async()=>[]};
 const window={location:{href:'https://andrespaddd.github.io/emmaa/home.html',origin:'https://andrespaddd.github.io'},LoveAuth:{role:'Andrea',auth:{currentUser:{getIdToken:async()=>'TEST'}}},PushManager:function(){},Notification:{get permission(){return current},requestPermission:async()=>{current='granted';return current}}};window.top=window;
 const c=vm.createContext({window,navigator:{serviceWorker:{getRegistration:async()=>registration}},localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},URL,Uint8Array,atob,crypto:webcrypto,AbortSignal,console,fetch:async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,json:async()=>({ok:true,accepted:1})}}});
 vm.runInContext(read('js/emma-notifications.js'),c);
 return {api:window.EmmaNotifications,window,calls,map,setPermission:p=>current=p};
}
test('Notifiche: permesso reale, 15 categorie, preferenze per profilo e connessione push',async()=>{
 const f=frontend('default');assert.equal(f.api.state(),'default');assert.equal(f.api.categories.length,15);assert.equal(f.api.getPrefs().spark,true);assert.equal(f.api.getPrefs().garden,false);
 assert.equal(await f.api.activate(),'active');assert.equal(f.calls[0].action,'subscribe');await f.api.setPreference('spark',false);assert.equal(f.calls.at(-1).preferences.spark,false);
 f.window.LoveAuth.role='Emma';assert.equal(f.api.getPrefs().spark,true);assert.equal(f.api.enabled(),false);
});
test('Notifiche: nessuna finta autorizzazione e prova inviata al server',async()=>{
 const f=frontend('denied');assert.equal(await f.api.activate(),'denied');assert.equal(f.calls.length,0);
 f.setPermission('granted');await f.api.activate();assert.equal(await f.api.test(),true);assert.equal(f.calls.at(-1).action,'test');
 await f.api.deactivate();assert.equal(f.api.enabled(),false);assert.equal(f.calls.at(-1).action,'unsubscribe');
});
test('Notifiche: il service worker riceve avviso, senza testo privato, e apre Emma',async()=>{
 const handlers={},notices=[],windows=[];
 const ctx=vm.createContext({self:{location:{href:'https://andrespaddd.github.io/emmaa/sw.js'},addEventListener:(k,fn)=>handlers[k]=fn,registration:{showNotification:async(...a)=>notices.push(a)},clients:{matchAll:async()=>[],openWindow:async url=>windows.push(url)}},URL,Request,Response,Headers,AbortController,setTimeout,clearTimeout,console});
 vm.runInContext(read('sw.js'),ctx);
 let wait;handlers.push({data:{json:()=>({kind:'voice',sender:'Emma',id:'valid_test_123',text:'PRIVATE'})},waitUntil:p=>wait=p});await wait;
 assert.equal(notices[0][0],'Emma');assert.match(notices[0][1].body,/vocale/);assert.doesNotMatch(notices[0][1].body,/PRIVATE/);
 handlers.notificationclick({notification:{close(){}},waitUntil:p=>wait=p});await wait;assert.deepEqual(windows,['https://andrespaddd.github.io/emmaa/app.html']);
});
test('Notifiche server: solo endpoint push affidabili e preferenze esplicite',async()=>{
 const w=await import(pathToFileURL(path.join(root,'cloudflare/emma-notifications/worker.mjs')).href);
 assert.equal(w.KINDS.length,15);
 assert.ok(w.validEndpoint('https://fcm.googleapis.com/fcm/send/test'));
 assert.ok(w.validEndpoint('https://web.push.apple.com/token'));
 for(const endpoint of ['http://fcm.googleapis.com/a','https://fcm.googleapis.com.evil.example/a','https://localhost/a','https://evil.example/a','https://fcm.googleapis.com:444/a'])assert.equal(w.validEndpoint(endpoint),false,endpoint);
 const p=w.normalizePrefs({spark:true,photo:false,unknown:true});assert.equal(p.spark,true);assert.equal(p.photo,false);assert.equal(p.unknown,undefined);
 const refusal=await w.default.fetch(new Request('https://test.workers.dev/',{method:'POST',body:'{}'}),{});assert.equal(refusal.status,401);
});
test('Notifiche server: cifratura AES128GCM decifrabile dal destinatario secondo RFC 8291',async()=>{
 if(!globalThis.crypto)globalThis.crypto=webcrypto;
 const w=await import(pathToFileURL(path.join(root,'cloudflare/emma-notifications/worker.mjs')).href);
 const recipient=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const ua=new Uint8Array(await crypto.subtle.exportKey('raw',recipient.publicKey));
 const auth=crypto.getRandomValues(new Uint8Array(16));
 const payload={kind:'spark',sender:'Emma',id:'test_event_01'};
 const body=await w.encryptPush({p256dh:Buffer.from(ua).toString('base64url'),auth:Buffer.from(auth).toString('base64url')},payload);
 const salt=body.slice(0,16),len=body[20],as=body.slice(21,21+len),ciphertext=body.slice(21+len);
 assert.equal(len,65);assert.equal(new DataView(body.buffer,body.byteOffset).getUint32(16),4096);
 const pub=await crypto.subtle.importKey('raw',as,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const shared=await crypto.subtle.deriveBits({name:'ECDH',public:pub},recipient.privateKey,256);
 const ikm=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:auth,info:Buffer.concat([Buffer.from('WebPush: info\0'),Buffer.from(ua),Buffer.from(as)])},await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveBits']),256);
 const ik=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
 const cek=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info:Buffer.from('Content-Encoding: aes128gcm\0')},ik,128);
 const nonce=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info:Buffer.from('Content-Encoding: nonce\0')},ik,96);
 const decoded=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce},await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['decrypt']),ciphertext));
 assert.equal(decoded.at(-1),2);assert.deepEqual(JSON.parse(Buffer.from(decoded.slice(0,-1)).toString()),payload);
});

test('Impostazioni notifiche: due gruppi chiusi, categorie uniche e stato scelto indipendente dal predefinito',()=>{
 const s=read('js/app-part-1.js'),f=frontend(),prefs=f.api.getPrefs();
 prefs.spark=false;prefs.garden=true;
 const ctx=vm.createContext({});
 vm.runInContext(s.slice(s.indexOf('function profileSwitch('),s.indexOf('const profileSections =')),ctx);
 const html=ctx.renderNotificationGroups(f.api.categories,prefs);
 assert.equal((html.match(/aria-expanded="false"/g)||[]).length,2);
 assert.equal((html.match(/ inert>/g)||[]).length,2);
 const [preset,optional]=html.split('data-notification-group="optional"');
 assert.match(preset,/Notifiche preimpostate/);assert.match(preset,/7\/8 attive/);
 assert.match(optional,/Notifiche facoltative/);assert.match(optional,/1\/7 attive/);
 for(const [id,,,enabled] of f.api.categories){
  const pattern=new RegExp('data-notification-kind="'+id+'"[^>]*>');
  assert.equal((html.match(new RegExp(pattern.source,'g'))||[]).length,1);
  assert.match(enabled?preset:optional,pattern);
  assert.equal(/\bchecked\b/.test(html.match(pattern)[0]),prefs[id],id);
 }
 assert.equal((html.match(/role="switch"/g)||[]).length,15);
});
test('Impostazioni notifiche: conteggio dopo una selezione o ripristino e interruttori animati accessibili',()=>{
 const s=read('js/app-part-1.js'),ctx=vm.createContext({});
 vm.runInContext(s.slice(s.indexOf('function profileSwitch('),s.indexOf('const profileSections =')),ctx);
 const values=[{checked:true},{checked:false}],count={textContent:''};
 const input={closest:()=>({querySelectorAll:()=>values,querySelector:()=>count})};
 ctx.updateNotificationGroupCount(input);assert.equal(count.textContent,'1/2 attive');
 values[1].checked=true;ctx.updateNotificationGroupCount(input);assert.equal(count.textContent,'2/2 attive');
 const css=read('css/app.css');
 assert.match(css,/\.profile-switch input:checked\+\.profile-switch-track::before/);
 assert.match(css,/\.profile-switch input:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(s,/panel\.inert=!open/);
 assert.match(s,/finally\{all\.forEach\(el=>el\.disabled=false\);updateNotificationGroupCount\(input\);\}/);
});

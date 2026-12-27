const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pages = ['index.html', 'app.html', 'home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html', 'album-fase-3.html'];

test('tutte le pagine principali esistono', () => {
  for (const page of pages) assert.ok(fs.existsSync(path.join(root, page)), page);
});

test('gli script JavaScript del progetto hanno sintassi valida', () => {
  const files = ['auth.js', 'sw.js', ...fs.readdirSync(path.join(root, 'js'))
    .filter((name) => name.endsWith('.js')).map((name) => 'js/' + name)];
  files.push('js/page-transitions.js');
  for (const file of files) {
    assert.doesNotThrow(() => new vm.Script(read(file), { filename: file }), file);
  }
});

test('ogni risorsa locale referenziata nelle pagine esiste', () => {
  for (const page of pages) {
    const html = read(page);
    const refs = [
      ...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"'#]+)["']/gi)
    ].map((match) => match[1]);
    for (const ref of refs) {
      if (/^(?:https?:|data:|mailto:|tel:|javascript:|\/\/)/i.test(ref)) continue;
      const clean = decodeURIComponent(ref.split('?')[0]);
      const target = path.resolve(root, path.dirname(page), clean);
      assert.ok(target.startsWith(root + path.sep) || target === root, page + ' -> ' + ref);
      assert.ok(fs.existsSync(target), page + ' -> risorsa mancante: ' + ref);
    }
  }
});

test('tutte le risorse locali della cache iniziale del service worker esistono', () => {
  const sw = read('sw.js');
  const match = sw.match(/const\s+APP_SHELL\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, 'APP_SHELL non trovato');
  const refs = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((item) => item[1]);
  for (const ref of refs) {
    if (/^https?:\/\//i.test(ref)) continue;
    const clean = decodeURIComponent(ref.replace(/^\.\//, '').split('?')[0].split('#')[0]);
    const target = path.resolve(root, clean);
    assert.ok(fs.existsSync(target), 'Risorsa APP_SHELL mancante: ' + ref);
  }
});

test('i contratti dati e le regole di accesso attesi sono documentati', () => {
  const docs = read('docs/DATI-E-MANUTENZIONE.md');
  const rules = read('firestore.rules');
  for (const collection of ['profileLocks_v1', 'loveAppShared', 'loveGiftShared']) {
    assert.ok(docs.includes(collection), 'Documentazione mancante: ' + collection);
    assert.ok(rules.includes(collection), 'Regole Firestore mancanti: ' + collection);
  }
  assert.match(docs, /non eseguire migrazioni automatiche/i);
});


test('la shell SPA mantiene le quattro sezioni e sincronizza il tema senza polling continuo', () => {
  const shell = read('app.html');
  const router = read('js/page-transitions.js');
  for (const page of ['home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html']) {
    assert.ok(shell.includes(page), 'Sezione SPA mancante: ' + page);
    assert.ok(router.includes(page), 'Rotta SPA mancante: ' + page);
  }
  assert.match(shell, /emma:theme-change/);
  assert.match(shell, /addEventListener\(['"]storage['"]/);
  assert.doesNotMatch(shell, /setInterval\(applyDockTheme/);
});

test('la sezione Red/Green Flag è nella vista All e ha un gruppo Answered dedicato', () => {
  const html = read('carteapp.html');
  const logic = read('js/carteapp-part-1.js');
  const panelAllStart = html.indexOf('id="panelAll"');
  const panelAnsweredStart = html.indexOf('id="panelAnswered"');
  const flagsStart = html.indexOf('id="drawFlagsBanner"');
  assert.ok(panelAllStart >= 0 && panelAnsweredStart > panelAllStart);
  assert.ok(flagsStart > panelAllStart && flagsStart < panelAnsweredStart);
  assert.match(logic, /key:\s*['"]flags['"]/);
});



test('Album fase 3: copertina unica e compatibilità documenti esistenti', () => {
  const bridge = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  const editor = read('album-fase-3.html');
  const html = read('cuoreapp.html');
  const manifest = JSON.parse(read('manifest.json'));
  for (const source of [bridge, interaction, editor]) {
    assert.doesNotMatch(source, /\b(?:prompt|alert|confirm)\s*\(/i);
    assert.doesNotMatch(source, /requestFullscreen|webkitRequestFullscreen|lockOrientation|unlockOrientation|album-force-landscape|orientation\s*(?:\?\.)?\s*(?:\.\s*|\[\s*['"])(?:lock|unlock)\b|orientation\s*\?\.\s*(?:lock|unlock)\b/i);
  }
  assert.match(bridge, /emma_album_pages_v1/);
  assert.match(bridge, /dataURL/);
  assert.match(bridge, /album_phase3_page_v2_/);
  assert.match(bridge, /album_phase3_meta_v2/);
  assert.match(editor, /Gira foto e leggi dedica/);
  assert.match(editor, /makePageText/);
  assert.match(editor, /Aggiungi '\+label/);
  assert.doesNotMatch(editor, /demo:lake|Ripristina solo la demo|id="theme"/);
  assert.doesNotMatch(html, /albumDraggableKey|albumUnlockYes/);
  assert.match(html, /albumPreviewStage/);
  assert.match(interaction, /album-reading-mode/);
  assert.match(interaction, /window\.parent/);
  assert.match(html, /album-cover\.css\?v=album-28/);
  assert.match(html, /album-pages\.css\?v=album-pages-32/);
  assert.match(html, /album-interaction\.js\?v=album-23/);
  assert.match(html, /album-pages\.js\?v=album-pages-43/);
  assert.equal(manifest.orientation, undefined, 'La PWA non deve imporre l’orientamento a tutte le sezioni');
});

test('Album fase 3: orientamento, uscita e cache', () => {
  const html = read('cuoreapp.html');
  const cover = read('css/album-cover.css');
  const pages = read('css/album-pages.css');
  const editor = read('album-fase-3.html');
  const bridge = read('js/album-pages.js');
  const sw = read('sw.js');
  assert.match(editor, /preview-stage/);
  assert.match(editor, /rotate\(90deg\)/);
  assert.match(editor, /--logical-h/);
  assert.match(editor, /orientationHost/);
  assert.match(editor, /host.addEventListener\('orientationchange'/);
  assert.match(bridge, /function morph\(/);
  assert.doesNotMatch(pages, /transition:top \./);
  assert.match(editor, /Aggiungi foto/);
  assert.match(editor, /is-spread/);
  assert.match(editor, /matchMedia\('\(orientation: landscape\)'\)/);
  assert.match(editor, /emmaRomanticTheme_v1/);
  assert.match(editor, /Esci dall’album/);
  assert.match(bridge, /event.source!==frame.contentWindow/);
  assert.match(bridge, /emma:album:open/);
  assert.match(bridge, /function mount\(/);
  assert.doesNotMatch(bridge, /frame\?\.remove\(/);
  assert.match(bridge, /emma:album:exit/);
  assert.match(bridge, /send\('closing'\)/);
  assert.match(pages, /emma-album-phase3-frame/);
  assert.match(cover, /body\.album-reading-mode \.liquid-dock-container/);
  assert.match(sw, /love-app-v394/);
  assert.match(sw, /album-fase-3\.html\?v=16/);
  const inline = editor.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(inline);
  assert.doesNotThrow(()=>new vm.Script(inline[1]));
});

test('Album fase 3: migrazione non distruttiva e transazioni condivise', () => {
  const bridge = read('js/album-pages.js');
  const editor = read('album-fase-3.html');
  const sw = read('sw.js');
  assert.match(bridge, /where\('type','==','albumPage'\)/);
  assert.match(bridge, /onSnapshot/);
  assert.match(bridge, /runTransaction/);
  assert.match(bridge, /m.data\(\).revision!==revision/);
  assert.doesNotMatch(bridge, /tx\.delete|batch\.delete/);
  assert.match(editor, /p\.photos\.length>=4/);
  assert.match(editor, /175000/);
  assert.match(sw, /album-pages\.js/);
  // Isola e verifica la migrazione senza connettersi a Firebase.
  const source = bridge.replace('let frame=null,', 'globalThis.migrateForTest=migrate;let frame=null,');
  const stub={style:{setProperty(){}}};
  const context={document:{getElementById:()=>stub,body:{dataset:{}},addEventListener(){}},window:{addEventListener(){}},TextEncoder,crypto:require('node:crypto').webcrypto};
  vm.createContext(context);vm.runInContext(source,context);
  const original={pages:[{title:'Copertina',photos:[{src:'data:image/jpeg;base64,abc',title:'Foto copertina',dedication:'Per te'}]},{title:'Prima',photos:['data:image/jpeg;base64,def']},{title:'Seconda',photos:[]}]};
  const before=JSON.stringify(original),result=context.migrateForTest(original);
  assert.equal(JSON.stringify(original),before);
  assert.equal(result.cover.title,'Copertina');
  assert.equal(result.pages[1].photos[0].dedication,'Per te');
  assert.equal(result.pages[2].photos[0].src,'data:image/jpeg;base64,def');
  assert.equal((result.pages.length-1)%2,0);
});

test('Album Auto: orientamento reale, sensori e ritorno in verticale', () => {
  const editor = read('album-fase-3.html');
  const start = editor.indexOf('const orientationHost=');
  const end = editor.indexOf('function dimension()', start);
  assert.ok(start >= 0 && end > start);
  const top = {innerWidth:393,innerHeight:852,location:{origin:'https://emma.test'}};
  top.parent=top;
  const middle={parent:top,innerWidth:393,innerHeight:852,location:top.location};
  const child={parent:middle,location:top.location};
  let now=0,refreshes=0;
  const context={window:child,location:top.location,innerWidth:393,innerHeight:852,
    performance:{now:()=>now},refreshOrientation:()=>refreshes++,
    view:'auto',previewMode:false,state:{pageIndex:2,pages:[0,1,2,3,4]}};
  vm.createContext(context);
  vm.runInContext(editor.slice(start,end)+';globalThis.api={isWide,isRotated,pageIndices,onDeviceMotion,onDeviceOrientation,orientationHost}',context);
  const a=context.api;
  const pages=()=>Array.from(a.pageIndices());
  const motion=(x,y)=>a.onDeviceMotion({accelerationIncludingGravity:{x,y}});
  const settle=(x,y)=>{motion(x,y);now+=170;motion(x,y)};
  assert.equal(a.orientationHost(),top);
  assert.equal(a.isWide(),false);assert.deepEqual(pages(),[2]);
  top.innerWidth=852;top.innerHeight=393;context.innerWidth=852;context.innerHeight=393;
  assert.equal(a.isWide(),true);assert.equal(a.isRotated(),false);assert.deepEqual(pages(),[1,2]);
  top.innerWidth=393;top.innerHeight=852;context.innerWidth=393;context.innerHeight=852;
  assert.equal(a.isWide(),false);assert.deepEqual(pages(),[2]);
  motion(9,0);now+=100;motion(9,0);assert.equal(a.isWide(),false);
  now+=70;motion(9,0);assert.equal(a.isWide(),true);assert.equal(a.isRotated(),true);
  assert.deepEqual(pages(),[1,2]);assert.equal(refreshes,1);
  settle(5,5);settle(0,0);settle(NaN,9);assert.equal(a.isWide(),true);
  settle(0,9);assert.equal(a.isWide(),false);assert.deepEqual(pages(),[2]);assert.equal(refreshes,2);
  a.onDeviceOrientation({beta:0,gamma:-80});now+=170;a.onDeviceOrientation({beta:0,gamma:-80});
  assert.equal(a.isWide(),true);
  a.onDeviceOrientation({beta:80,gamma:0});now+=170;a.onDeviceOrientation({beta:80,gamma:0});
  assert.equal(a.isWide(),false);
  settle(9,0);assert.equal(a.isWide(),true);
  top.innerWidth=852;top.innerHeight=393;context.innerWidth=852;context.innerHeight=393;
  assert.equal(a.isWide(),true);assert.equal(a.isRotated(),false);
  top.innerWidth=393;top.innerHeight=852;context.innerWidth=393;context.innerHeight=852;
  assert.equal(a.isWide(),false,'un sensore rimasto orizzontale non deve riaprire il libro dopo la rotazione nativa');
  context.view='landscape';assert.equal(a.isWide(),true);
  context.view='portrait';settle(-9,0);assert.equal(a.isWide(),false);
  context.view='auto';assert.equal(a.isWide(),true);
  context.previewMode=true;assert.equal(a.isWide(),false);
});

test('Album: ascolto orientamento consentito, blocco nativo vietato', () => {
  const forbidden = /requestFullscreen|webkitRequestFullscreen|lockOrientation|unlockOrientation|album-force-landscape|orientation\s*(?:\?\.)?\s*(?:\.\s*|\[\s*['"])(?:lock|unlock)\b|orientation\s*\?\.\s*(?:lock|unlock)\b/i;
  for(const code of ["screen.orientation.addEventListener('change', refresh)", "screen.orientation?.addEventListener?.('change', refresh)"]) assert.doesNotMatch(code,forbidden);
  for(const code of ["screen.orientation.lock('landscape')","screen.orientation?.lock?.('portrait')","screen.orientation['lock']('landscape')","screen.orientation.unlock()","screen.lockOrientation('landscape')","element.requestFullscreen()"]) assert.match(code,forbidden);
  const editor=read('album-fase-3.html');
  assert.match(editor,/screen\.orientation\?\.addEventListener/);
  assert.match(editor,/addEventListener\('devicemotion',onDeviceMotion\)/);
  assert.match(editor,/addEventListener\('deviceorientation',onDeviceOrientation\)/);
});

test('Album Auto: transizione ancorata alla pagina e coordinata con la rotazione', async () => {
  const editor = read('album-fase-3.html');
  const start = editor.indexOf('const orientationMotion=');
  const end = editor.indexOf('function setView(', start);
  const animationCalls = [];
  const classes = initial => {
    const set = new Set(initial);
    return {contains:k=>set.has(k),add:(...ks)=>ks.forEach(k=>set.add(k)),remove:(...ks)=>ks.forEach(k=>set.delete(k))};
  };
  const makeNode = (rect, cls=[]) => ({
    classList:classes(cls),style:{setProperty(){}},offsetLeft:0,offsetTop:0,offsetWidth:rect.w,offsetHeight:rect.h,
    getClientRects:()=>[rect],getBoundingClientRect:()=>({left:rect.x-rect.w/2,top:rect.y-rect.h/2,width:rect.w,height:rect.h}),
    removeAttribute(){},setAttribute(){},querySelectorAll:()=>[],remove(){this.removed=true},
    cloneNode(){return makeNode(rect,cls)},
    animate(frames,options){let resolve;const finished=new Promise(r=>resolve=r);const a={frames,options,finished,resolve,cancel(){this.cancelled=true}};animationCalls.push(a);return a}
  });
  const docEl=makeNode({x:195,y:425,w:390,h:850});
  const app=makeNode({x:195,y:425,w:390,h:850});
  const book=makeNode({x:195,y:400,w:300,h:400});
  const anchor=makeNode({x:195,y:400,w:300,h:400});
  const companion=makeNode({x:150,y:190,w:240,h:320},['left']);
  const control=makeNode({x:195,y:780,w:40,h:40});
  const state={pageIndex:2,pages:[0,1,2,3,4]};
  let wide=false,rotated=false,renderCount=0,reduce=false;
  app.querySelector=k=>k==='#next'?control:null;
  book.querySelector=k=>k.includes(':not')?(app.classList.contains('landscape')?companion:null):anchor;
  book.querySelectorAll=()=>[];book.append=()=>{};app.append=()=>{};
  const context={app,book,state,document:{documentElement:docEl},innerWidth:390,innerHeight:850,
    getComputedStyle:()=>({visibility:'visible',display:'flex',opacity:'1'}),
    previewMode:false,closingAlbum:false,turning:false,drag:null,resizeDrag:null,selection:null,swipe:null,selectedPage:2,activeTool:'',
    reducedMotion:()=>reduce,isWide:()=>wide,isRotated:()=>rotated,
    stopResize(){},clearHold(){},applyOrientation(){wide?app.classList.add('landscape'):app.classList.remove('landscape');rotated?docEl.classList.add('forced-rotation'):docEl.classList.remove('forced-rotation')},
    renderBook(){renderCount++},renderInspector(){}};
  vm.createContext(context);
  vm.runInContext(editor.slice(start,end)+';globalThis.motion={orientationMotion,rememberOrientation,transitionOrientation,orientationDelta,cancelOrientationMotion}',context);
  const api=context.motion;
  api.rememberOrientation();
  wide=true;rotated=true;api.transitionOrientation();
  assert.equal(state.pageIndex,2);assert.equal(renderCount,1);
  assert.equal(api.orientationMotion.busy,true);
  assert.ok(animationCalls[0].frames[0].transform.includes('rotate(-90deg)'));
  assert.ok(animationCalls[1].frames[0].transform.includes('rotateY'));
  assert.ok(animationCalls[2].frames[0].translate);
  const first=animationCalls[0];
  wide=false;rotated=false;api.transitionOrientation();
  assert.equal(first.cancelled,true);
  assert.equal(state.pageIndex,2);assert.equal(renderCount,2);
  assert.equal(api.orientationMotion.ghosts.length,1);
  const second=api.orientationMotion.animations[0];
  assert.ok(second.frames[0].transform.includes('rotate(90deg)'));
  first.resolve();await Promise.resolve();
  assert.equal(api.orientationMotion.busy,true,'un vecchio callback non deve terminare il nuovo movimento');
  second.resolve();await Promise.resolve();
  assert.equal(api.orientationMotion.busy,false);
  assert.equal(api.orientationMotion.ghosts.length,0);
  assert.equal(app.classList.contains('orientation-moving'),false);
  assert.equal(state.pages.length,5);
  const count=animationCalls.length;reduce=true;wide=true;api.transitionOrientation();
  assert.equal(animationCalls.length,count);assert.equal(api.orientationMotion.busy,false);assert.equal(state.pageIndex,2);
});

test('Album Auto: rispetta movimento ridotto e non forza la rotazione nativa', () => {
  const editor=read('album-fase-3.html');
  assert.match(editor,/const animate=!!old&&!previewMode&&!closingAlbum&&!reducedMotion\(\)/);
  assert.match(editor,/main\.finished\.then\(\(\)=>\{if\(m\.epoch!==epoch\)return/);
  assert.match(editor,/if\(old!==wide\|\|rotated!==wasRotated\)\{transitionOrientation\(\)\}/);
  assert.match(editor,/window\.visualViewport\?\.addEventListener\('resize',refreshOrientation\)/);
  const script=editor.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(()=>new vm.Script(script));
});

test('Emma 1.00.394: versione visibile e cache coerenti', () => {
  for(const name of ['index.html','home.html','js/app-part-1.js']){
    assert.match(read(name),/1\.00\.394/);
    assert.doesNotMatch(read(name),/1\.00\.393/);
  }
  assert.match(read('home.html'),/app-part-1\.js\?v=242/);
  assert.match(read('sw.js'),/app-part-1\.js\?v=242/);
  assert.match(read('js/album-pages.js'),/album-fase-3\.html\?v=16/);
});


test('Cuore: intestazione e selettore centrati con cache coerente', () => {
  const css = read('css/cuoreapp.css');
  assert.match(css, /#memoriesHome > \.memories-header\s*\{\s*text-align:\s*center/);
  assert.match(css, /#memoriesHome > \.memories-header > p\s*\{\s*margin-inline:\s*auto/);
  assert.match(css, /#memoriesHome > \.memory-section-switch\s*\{\s*margin-inline:\s*auto/);
  assert.match(read('cuoreapp.html'), /cuoreapp\.css\?v=cuore-33/);
  assert.match(read('sw.js'), /cuoreapp\.css\?v=cuore-33/);
});

test('Album: apertura e chiusura reciproche, dorso stabile e uscita dopo la copertina', async () => {
  const editor=read('album-fase-3.html');
  const start=editor.indexOf('const coverMotion='),end=editor.indexOf('function transitionOrientation()',start);
  const state={pageIndex:0,pages:[{},{photos:[{id:'memory'}]},{}]};
  const animations=[];let wide=true,reduce=false,rotated=false,done=0;
  const node=(name,x=0,w=240,h=320)=>({
    name,offsetLeft:x,offsetTop:0,offsetWidth:w,offsetHeight:h,
    classList:{add(){},remove(){}},
    style:{setProperty(){},removeProperty(){}},
    cloneNode(){return node(name,x,w,h)},append(){},setAttribute(){},querySelectorAll(){return []},
    remove(){this.removed=true},
    animate(frames,options){let resolve;const finished=new Promise(r=>resolve=r);const a={frames,options,resolve,finished,cancel(){this.cancelled=true}};animations.push(a);return a}
  });
  const book=node('book');
  book.querySelector=selector=>{
    if(selector==='.cover')return state.pageIndex===0?node('cover'):null;
    if(selector==='.paper.right')return state.pageIndex!==0&&wide?node('right',240):null;
    if(selector==='.paper.left')return state.pageIndex!==0&&wide?node('left'):null;
    return state.pageIndex!==0?node('single'):null;
  };
  const ctx={book,state,app:node('app'),selectedPage:0,selection:null,turning:false,activeTool:'',
    reducedMotion:()=>reduce,isRotated:()=>rotated,
    motionRect:n=>n&&({x:n.offsetLeft+n.offsetWidth/2,y:n.offsetHeight/2}),
    makeCover:()=>node('cover'),el:(_,name)=>node(name),clearHold(){},persist(){throw Error('Navigation must not serialize the album')},renderBook(){},
    renderInspector(){},closeTool(){},rememberOrientation(){},flipState:new Set()};
  vm.createContext(ctx);
  vm.runInContext(editor.slice(start,end)+';globalThis.api={coverMotion,coverTransition,finishCoverMotion}',ctx);
  const {coverMotion,coverTransition,finishCoverMotion}=ctx.api;
  coverTransition(1);assert.equal(state.pageIndex,1);assert.equal(ctx.turning,true);
  assert.match(animations[0].frames[0].transform,/translate\(-240px,0px\)/);
  assert.equal(animations[1].frames[0].transform,'rotateY(0deg)');
  assert.equal(animations[0].options.duration,720);assert.equal(animations[0].options.easing,'cubic-bezier(.33,.04,.24,1)');
  assert.ok(animations[0].frames.every(f=>!('transformOrigin' in f)));
  assert.equal(state.spreadIndex,1);
  assert.equal(animations[1].frames.at(-1).transform,'rotateY(-180deg)');
  animations[0].resolve();await Promise.resolve();assert.equal(coverMotion.active,null);
  coverTransition(0,()=>done++);assert.equal(state.pageIndex,0);assert.equal(state.spreadIndex,0);assert.equal(done,0);
  assert.equal(animations[3].frames[0].transform,'rotateY(-180deg)');
  assert.equal(animations[3].frames.at(-1).transform,'rotateY(0deg)');
  animations[2].resolve();await Promise.resolve();assert.equal(done,1);
  wide=false;coverTransition(1);assert.equal(animations[5].frames.at(-1).opacity,0);
  const interrupted=animations[4];finishCoverMotion();coverTransition(0,()=>done++);
  interrupted.resolve();await Promise.resolve();assert.equal(ctx.turning,true);assert.equal(done,1);
  finishCoverMotion();assert.equal(done,2);assert.equal(ctx.turning,false);
  reduce=true;const count=animations.length;coverTransition(1);assert.equal(animations.length,count);
  assert.equal(state.pages[1].photos[0].id,'memory');
  assert.match(editor,/coverTransition\(0,returnToPreview\)/);
  assert.match(editor,/const to=motionRect\(book\),ready=\(\)=>tell\('closing-ready'\)/);
  const bridge=read('js/album-pages.js');
  assert.match(bridge,/emma:album:closing-ready'\)finishAlbumClose\?\.\(\)/);
  assert.match(bridge,/timer=setTimeout\(\(\)=>finishAlbumClose\?\.\(\),1800\);send\('closing'\)/);
});

test('Album verticale: foglio contenuto nel libro e ripiegato dietro la pagina, in entrambe le direzioni', () => {
  const editor=read('album-fase-3.html');
  assert.match(editor,/\.portrait-leaf-window\{[^}]*overflow:hidden[^}]*clip-path:inset\(0/);
  assert.match(editor,/\.book\.portrait-turning>\.paper\{[^}]*z-index:1/);
  assert.match(editor,/@keyframes portrait-layer\{0%\{z-index:40\}50%,100%\{z-index:0\}\}/);
  assert.match(editor,/100%\{transform:translateX\(100%\) rotateY\(-180deg\)\}/);
  assert.match(editor,/100%\{transform:translateX\(-100%\) rotateY\(180deg\)\}/);
  const cssNormal=editor.match(/@keyframes leaf-forward\{[^}]+\}[^}]+\}\}/)?.[0];
  assert.match(cssNormal,/rotateY\(-179deg\)/);
  let wide=false,reduce=false,callback;
  const node=(name='',parent=null)=>{
    const classes=new Set(name.split(' '));const n={parent,children:[],isConnected:true,
      classList:{contains:k=>classes.has(k),add:(...ks)=>ks.forEach(k=>classes.add(k)),remove:(...ks)=>ks.forEach(k=>classes.delete(k))},
      cloneNode:()=>node(name),querySelectorAll:()=>[],setAttribute(){},append(...children){for(const c of children){c.parent=n;n.children.push(c)}},
      remove(){n.isConnected=false;if(n.parent)n.parent.children=n.parent.children.filter(c=>c!==n)},
      addEventListener(type,fn){if(type==='animationend')callback=fn}};
    return n;
  };
  const book=node(),state={pageIndex:1,pages:[0,1,2,3,4]};
  book.querySelector=()=>node('paper');book.animate=()=>{};
  const ctx={book,state,previewMode:false,turning:false,drag:null,resizeDrag:null,zoomItem:null,orientationMotion:{busy:false},
    selection:null,selectedPage:1,activeTool:'',flipState:new Set(),clearHold(){},persist(){},rememberOrientation(){},
    pageIndices:()=>wide?[1,2]:[state.pageIndex],isWide:()=>wide,matchMedia:()=>({matches:reduce}),el:(_,name)=>node(name),
    renderBook(){book.children=[];if(wide)book.classList.add('is-spread');else book.classList.remove('is-spread')},
    requestAnimationFrame:fn=>fn(),setTimeout(){},clamp:(v,a,b)=>Math.max(a,Math.min(v,b))};
  const source=editor.slice(editor.indexOf('function turn(direction,to=null)'),editor.indexOf("book.addEventListener('pointerup'",editor.indexOf('function turn(direction,to=null)')));
  vm.createContext(ctx);vm.runInContext(source+';globalThis.go=turn',ctx);
  ctx.go(1);
  assert.equal(state.pageIndex,2);assert.equal(ctx.turning,true);
  let layer=book.children[0];assert.ok(layer.classList.contains('portrait-leaf-window'));
  assert.ok(layer.children[0].classList.contains('turning'));assert.ok(!layer.children[0].classList.contains('reverse'));
  callback();assert.equal(book.children.length,0);assert.equal(ctx.turning,false);
  ctx.go(-1);assert.equal(state.pageIndex,1);layer=book.children[0];assert.ok(layer.children[0].classList.contains('reverse'));
  callback();assert.equal(ctx.turning,false);
  wide=true;ctx.go(1);assert.equal(state.pageIndex,3);assert.ok(book.children[0].classList.contains('flip-leaf'));callback();
  wide=false;reduce=true;ctx.go(-1,2);assert.equal(state.pageIndex,2);assert.equal(book.children.length,0);assert.equal(ctx.turning,false);
});

test('Album verticale: tutti gli strumenti spostano i comandi ai lati e li ripristinano', async () => {
  const editor=read('album-fase-3.html');
  assert.match(editor,/\.workspace\.panel-controls>\.bookspace\{padding-inline:var\(--editor-gutter\)\}/);
  assert.match(editor,/\.workspace\.panel-controls>\.bottom\{position:static;flex-basis:0/);
  assert.match(editor,/\.workspace\.panel-controls>\.inspector\.open\{flex-basis:clamp\(124px,32%,300px\)\}/);
  assert.match(editor,/workspace\.style\.setProperty\('--editor-book-area',area\)/);
  assert.match(editor,/function openTool\(key\)\{[^\n]*setPanelControls\(true\)/);
  assert.match(editor,/function closeTool\(\)\{[^\n]*setPanelControls\(false\)/);
  assert.doesNotMatch(editor,/class="brand-logo glass"/);
  let on=false,wide=false,reduce=false,dimensions=0;
  const calls=[];
  const workspace={classList:{contains:()=>on,toggle:(_,v)=>{on=v}}};
  const ids=['cover-link','prev','next','exit'];
  const nodes=Object.fromEntries(ids.map((id,i)=>[id,{
    getBoundingClientRect:()=>on?{left:i<3?0:300,top:50+i*35,width:35,height:38}:{left:i*50,top:400,width:40,height:38},
    animate(frames,options){let resolve;const finished=new Promise(r=>resolve=r);const a={frames,options,resolve,finished,cancelled:false,cancel(){this.cancelled=true}};calls.push(a);return a}
  }]));
  const ctx={$:id=>id==='workspace'?workspace:nodes[id],isWide:()=>wide,previewMode:false,closingAlbum:false,orientationMotion:{busy:false},reducedMotion:()=>reduce,dimension:()=>dimensions++};
  vm.createContext(ctx);
  vm.runInContext(editor.slice(editor.indexOf('const panelControlIds='),editor.indexOf('function openTool(key)'))+';globalThis.move=setPanelControls',ctx);
  ctx.move(true);assert.equal(on,true);assert.equal(calls.length,4);assert.equal(dimensions,1);
  assert.match(calls[0].frames[0].transform,/translate\(2.5px,350px\)/);
  ctx.move(true);assert.equal(calls.length,4,'switching tools must not restart the drawer');
  ctx.move(false);assert.equal(on,false);assert.equal(calls.length,8);assert.ok(calls.slice(0,4).every(a=>a.cancelled));
  calls[0].resolve();await Promise.resolve();
  ctx.move(true);assert.equal(calls.length,12);wide=true;ctx.move(false);assert.equal(on,false);assert.equal(calls.length,12);
  wide=false;reduce=true;ctx.move(true);assert.equal(on,true);assert.equal(calls.length,12);
  ctx.move(false);assert.equal(on,false);assert.equal(calls.length,12);
});

test('Album mobile: the hinge retains its timing and keeps the expensive shadow off the animated subtree', () => {
  const editor=read('album-fase-3.html');
  assert.match(editor,/\.app\.cover-moving \.book\{[^}]*filter:none;will-change:transform/);
  assert.match(editor,/\.app\.cover-moving \.book::before\{filter:drop-shadow\(0 13px 15px var\(--page-shadow\)\)/);
  assert.match(editor,/book.style.transformOrigin=origin/);
  assert.match(editor,/book.style.removeProperty\('transform-origin'\)/);
  assert.match(editor,/state.pages.slice\(1,3\)/);
  assert.match(editor,/if\(job!==warmAlbumJob\|\|!previewMode\|\|openRequested\)return/);
  assert.match(editor,/requestIdleCallback\(run,\{timeout:1000\}\)/);
});

test('Album: la copertina già visibile resta montata durante il rientro e la lettura',()=>{
  const editor=read('album-fase-3.html');
  const cover={name:'existing-cover'};let builds=0,replaces=0,dimensions=0;
  const book={firstElementChild:cover,childElementCount:1,
    replaceChildren(...children){replaces++;this.firstElementChild=children[0];this.childElementCount=children.length}};
  const ctx={book,state:{pageIndex:0},selectedPage:0,pageIndices:()=>[0],
    makeCover(){builds++;return {name:'new'}},dimension(){dimensions++},updateNav(){},syncSelection(){},rememberOrientation(){}};
  vm.createContext(ctx);
  vm.runInContext(editor.slice(editor.indexOf('function renderBook('),editor.indexOf('function updateNav('))+';globalThis.render=renderBook',ctx);
  ctx.render(cover);assert.equal(book.firstElementChild,cover);assert.equal(replaces,0);assert.equal(builds,0);assert.equal(dimensions,1);
  ctx.render();assert.equal(builds,1);assert.equal(replaces,1,'real cover edits must still rebuild');
  assert.match(editor,/const oldLeft=!opening\?book\.querySelector\('\.paper\.left'\):null/);
  assert.match(editor,/const oldRight=!opening\?oldAnchor:null/);
  assert.match(editor,/const inside=opening\?left\.cloneNode\(true\):left/);
  assert.equal((editor.match(/renderBook\(book\.querySelector\('\.cover'\)\)/g)||[]).length,2);
  assert.match(editor,/duration:280,easing:'cubic-bezier\(\.22,\.78,\.22,1\)'/);
  assert.match(editor,/duration:230,easing:'cubic-bezier\(\.2,\.8,\.2,1\)'/);
});

test('Album: la sincronizzazione remota si accoda durante la chiusura e riprende senza perdere revisioni',async()=>{
  const bridge=read('js/album-pages.js'),sent=[];let reads=0,resolveRead;
  const ctx={moving:true,reading:false,readAgain:false,generation:1,
    send:(type,data)=>sent.push({type,data}),
    readState:()=>{reads++;return new Promise(resolve=>{resolveRead=resolve})}};
  vm.createContext(ctx);
  vm.runInContext(bridge.slice(bridge.indexOf('let deferredRemote=null;'),bridge.indexOf('async function start(g)'))+';globalThis.api={publishRemote,flushRemote}',ctx);
  const {publishRemote,flushRemote}=ctx.api;
  await publishRemote(1);await publishRemote(1);assert.equal(reads,0);assert.equal(sent.length,0);
  ctx.moving=false;flushRemote();assert.equal(reads,1);
  ctx.moving=true;resolveRead({revision:2,state:{pages:['memory']}});await new Promise(setImmediate);
  assert.equal(sent.length,0,'no structured clone during motion');
  await publishRemote(1);ctx.moving=false;flushRemote();assert.equal(sent[0].data.revision,2);assert.equal(reads,2);
  resolveRead({revision:3,state:{pages:['updated']}});await new Promise(setImmediate);
  assert.deepEqual(sent.map(x=>x.data.revision),[2,3]);
  assert.match(bridge,/frame\.classList\.add\('moving'\);\s*let timer/);
  assert.match(bridge,/send\('closed'\);flushRemote\(\)/);
  assert.match(bridge,/const duration=\(\)=>matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\?0:390/);
  assert.match(bridge,/easing:'cubic-bezier\(\.22,\.85,\.25,1\)'/);
});

test('HEX: parsing rigoroso e conversione fedele dei colori RGB', () => {
  const script=read('js/app-part-1.js');
  const ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('function hsvToHex('),script.indexOf('function bindPickerHex(')),ctx);
  for(const hex of ['#000000','#FFFFFF','#12ABEF','#F4A8C4','#FF0000','#00FF00','#0000FF','#808080']){
    const hsv=ctx.hexToHsv(hex);
    assert.equal(ctx.hsvToHex(hsv.h,hsv.s,hsv.v),hex);
  }
  assert.equal(ctx.normalizePickerHex('  a1b2c3  '),'#A1B2C3');
  for(const bad of ['','#','#12345','#1234567','#12345678','#GGGGGG','red','##123456','12 3456','123456!']) assert.equal(ctx.normalizePickerHex(bad),null,bad);
});

test('HEX: modifica live, errore persistente, correzione, conferma e selezione grafica', () => {
  const script=read('js/app-part-1.js');
  const ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('function normalizePickerHex('),script.indexOf('const appHexEditor =')),ctx);
  const listeners={}, attrs={}, applied=[];
  const input={value:'#F4A8C4',addEventListener:(type,fn)=>listeners[type]=fn,setAttribute:(k,v)=>attrs[k]=v,focus(){this.focused=true},blur(){listeners.blur()}};
  const error={hidden:true};
  let controller;
  controller=ctx.bindPickerHex(input,error,hex=>{applied.push(hex);controller.sync(hex)});
  input.value='#ZZ12';listeners.input();
  assert.equal(error.hidden,false);assert.equal(attrs['aria-invalid'],'true');assert.equal(applied.length,0);
  controller.sync('#FFFFFF');assert.equal(input.value,'#ZZ12','refresh must not erase the invalid draft');
  listeners.blur();assert.equal(controller.requireValid(),false);assert.equal(input.focused,true);
  input.value='12abef';listeners.input();assert.equal(applied.at(-1),'#12ABEF');assert.equal(error.hidden,true);
  assert.equal(controller.requireValid(),true);assert.equal(input.value,'#12ABEF');
  input.value='wrong';listeners.input();controller.replace('#AB1234');
  assert.equal(controller.valid(),true);assert.equal(input.value,'#AB1234');assert.equal(error.hidden,true);
  assert.match(script,/function closeAppColorVignette\(\)\s*\{\s*if \(!appHexEditor.requireValid\(\)\) return;/);
  assert.match(script,/saveWidgetDoodleBtn.addEventListener\('click', async \(\) => \{\s*if \(!doodleHexEditor.requireValid\(\)\) return;/);
  assert.match(script,/if \(!doodleMemoryModal \|\| activeDoodleMemoryEditId\) return;\s*if \(!doodleHexEditor.requireValid\(\)\) return;/);
  for(const id of ['pickerHexCode','doodlePickerHex']) assert.match(read('home.html'),new RegExp('<input id="'+id+'"[^>]*type="text"[^>]*aria-describedby="'+id+'Error"'));
  for(const file of ['home.html','sw.js']) assert.match(read(file),/css\/app\.css\?v=45/);
});

test('Photo Drop e Voice Love: scadono 24 ore esatte dopo l’invio, anche per dati già salvati', () => {
  const script=read('js/emma-home-widgets.js'),ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('const MEDIA_LIFETIME_MS='),script.indexOf('const today=')),ctx);
  const sent=1700000000000,day=86400000,photo={url:'data:image/jpeg;base64,abc',updatedAt:sent},voice={url:'data:audio/webm;codecs=opus;base64,abc',updatedAt:sent};
  for(const [kind,d] of [['photo',photo],['voice',voice]]){
    assert.equal(vm.runInContext('mediaExpiry',ctx)(d),sent+day);
    assert.equal(ctx.visibleMediaData(kind,d,sent+day-1),d);
    assert.equal(ctx.visibleMediaData(kind,d,sent+day),null);
    assert.equal(ctx.visibleMediaData(kind,d,sent+day+1),null);
    assert.equal(ctx.visibleMediaData(kind,{url:d.url},sent),null);
    assert.ok(ctx.visibleMediaData(kind,{...d,updatedAt:sent+day-1},sent+day));
  }
  for(const file of ['home.html','sw.js'])assert.match(read(file),/emma-home-widgets\.js\?v=194/);
});

test('Media scaduti: pulizia transazionale non cancella invii nuovi o di un profilo non autorizzato',async()=>{
  const script=read('js/emma-home-widgets.js'),ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('const MEDIA_LIFETIME_MS='),script.indexOf('const today=')),ctx);
  const old={url:'data:image/jpeg;base64,abc',updatedAt:1700000000000},now=old.updatedAt+86400000;
  let current=old,deletes=0,own=true;
  const db={runTransaction:async fn=>fn({get:async()=>({exists:Boolean(current),data:()=>current}),delete:()=>deletes++})};
  const clean=()=>ctx.deleteExpiredMedia(db,{},old,()=>own,()=>now);
  current={...old,updatedAt:now};assert.equal(await clean(),false);
  current={...old,url:'data:image/jpeg;base64,new'};assert.equal(await clean(),false);
  current=old;own=false;assert.equal(await clean(),false);
  own=true;assert.equal(await ctx.deleteExpiredMedia(db,{},old,()=>true,()=>now-1),false);
  assert.equal(deletes,0);
  assert.equal(await clean(),true);assert.equal(deletes,1);
  current=null;assert.equal(await clean(),false);assert.equal(deletes,1);
});

test('Media: timer alla scadenza, aggiornamento della Home e stop della riproduzione',()=>{
  const script=read('js/emma-home-widgets.js');
  const sent=1700000000000;let now=sent,delay,scheduled,previews=0,details=0,released=0,removed=0;
  const entry={dataset:{mediaKey:'voice_Andrea'},replaceChildren(){removed++}};
  const ctx=vm.createContext({Date:{now:()=>now},mediaIds:['photo_Emma','voice_Andrea'],data:{
    photo_Emma:{url:'data:image/jpeg;base64,abc',updatedAt:sent+1000},
    voice_Andrea:{url:'data:audio/webm;base64,abc',updatedAt:sent}
  },active:'voice',expiryTimer:0,visibleMediaKeys:new Set(),clearTimeout(){},setTimeout(fn,ms){scheduled=fn;delay=ms;return 1},
  cleanupExpiredOwned(){},detail:{body:{querySelectorAll:()=>[entry]}},releaseMedia(){released++},node(){return{}},
  renderPreviews(){previews++},renderDetailData(){details++}});
  vm.runInContext(script.slice(script.indexOf('const MEDIA_LIFETIME_MS='),script.indexOf('const today=')),ctx);
  vm.runInContext(script.slice(script.indexOf('function refreshMediaExpiration('),script.indexOf('function releaseMedia(')),ctx);
  ctx.refreshMediaExpiration();assert.equal(delay,86400000);assert.equal(previews,0);
  now=sent+86400000;scheduled();assert.equal(delay,1000);assert.equal(previews,1);assert.equal(details,1);assert.equal(released,1);assert.equal(removed,1);
  now+=1000;scheduled();assert.equal(previews,2);assert.equal(details,1);
});

test('Home: righe indipendenti, migrazione e spazi vuoti persistenti',()=>{
  const script=read('js/emma-home-widgets.js'),ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('function appendHomeWidget('),script.indexOf('function start(')),ctx);
  const small=id=>['mood','photo','wishlist','voice'].includes(id),plain=x=>JSON.parse(JSON.stringify(x));
  const order=['thoughts','mood','photo','spark','voice','notes','wishlist','widgets'];
  const original=ctx.normalizeHomeRows(order,[],null,small);
  assert.deepEqual(plain(original),[['thoughts'],['mood','photo'],['spark'],['voice',null],['notes'],['wishlist',null],['widgets']]);
  let rows=ctx.relocateHomeWidget(original,'photo',{kind:'insert',row:3,col:1},small);
  assert.deepEqual(plain(rows),[['thoughts'],['mood',null],['spark'],[null,'photo'],['voice',null],['notes'],['wishlist',null],['widgets']]);
  assert.deepEqual(plain(ctx.normalizeHomeRows(order,[],rows,small)),plain(rows),'spazi vuoti non ricompattati al ricaricamento');
  rows=ctx.relocateHomeWidget(rows,'mood',{kind:'slot',row:3,col:0},small);
  assert.deepEqual(plain(rows),[['thoughts'],['spark'],['mood','photo'],['voice',null],['notes'],['wishlist',null],['widgets']]);
  rows=ctx.relocateHomeWidget(rows,'photo',{kind:'slot',row:3,col:0},small);
  assert.deepEqual(plain(rows[2]),['mood',null]);assert.deepEqual(plain(rows[3]),['photo','voice']);
  const unchanged=ctx.relocateHomeWidget(rows,'spark',{kind:'slot',row:2,col:0},small);
  assert.equal(unchanged,rows,'un widget grande non entra in una cella quadrata');
  const removed=ctx.normalizeHomeRows(order,['voice'],rows,small);
  assert.deepEqual(plain(removed[2]),['mood',null]);assert.deepEqual(plain(removed[3]),['photo',null]);
  assert.equal(removed.flat().filter(Boolean).length,order.length-1);
  const restored=ctx.normalizeHomeRows(order,[],removed,small);
  assert.equal(restored.flat().filter(Boolean).length,order.length);
  for(const row of restored)assert.ok(row.length===1?!small(row[0]):row.every(id=>id===null||small(id)));
});

test('Home: bersagli di trascinamento consentono righe singole, metà vuote e inserimenti tra sezioni grandi',()=>{
  const script=read('js/emma-home-widgets.js'),ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('function appendHomeWidget('),script.indexOf('function start(')),ctx);
  const rows=[['thoughts'],['mood',null],['spark'],['photo','voice']],rects=[{top:0,bottom:200},{top:220,bottom:370},{top:390,bottom:590},{top:610,bottom:760}];
  const hit=(small,x,y)=>JSON.parse(JSON.stringify(ctx.homeDropTarget(rows,rects,'photo',small,x,y,0,320)));
  assert.deepEqual(hit(true,240,290),{kind:'slot',row:1,col:1});
  assert.deepEqual(hit(true,80,224),{kind:'insert',row:1,col:0});
  assert.deepEqual(hit(true,240,380),{kind:'insert',row:2,col:1});
  assert.deepEqual(hit(true,240,530),{kind:'insert',row:3,col:1});
  assert.deepEqual(hit(true,240,800),{kind:'insert',row:4,col:1});
  assert.deepEqual(hit(false,240,290),{kind:'insert',row:1,col:1});
  assert.deepEqual(hit(true,240,-5),{kind:'insert',row:0,col:1});
  for(const file of ['home.html','sw.js']){
    assert.match(read(file),/emma-home-widgets\.js\?v=194/);
    assert.match(read(file),/emma-home-widgets\.css\?v=203/);
  }
  assert.match(read('css/emma-home-widgets.css'),/#emmaHomeGrid>\.emma-square\.emma-square-solo\{width:calc\(\(100% - var\(--emma-home-grid-gap\)\) \/ 2\);justify-self:center\}/);
});

test('Slancio: settimane perfette, Freeze, interruzioni e confini del mese', () => {
  const script=read('js/app-part-1.js'), ctx=vm.createContext({});
  vm.runInContext(script.slice(script.indexOf('function utcMsToDateKey('),script.indexOf('// Aggiorna la streak')),ctx);
  vm.runInContext(script.slice(script.indexOf('function buildSlancioCalendarCells('),script.indexOf('function renderSlancioCalendarMonth(')),ctx);
  const history={'2026-11-30':'lit'};
  for(let day=1;day<=13;day++)history['2026-12-'+String(day).padStart(2,'0')]='lit';
  history['2026-12-08']='freeze';
  history['2026-12-16']='lit';history['2026-12-17']='lit';history['2026-12-18']='lit';
  const cells=ctx.buildSlancioCalendarCells(2026,11,history,'2026-12-17');
  const get=day=>cells.find(c=>c?.day===day);
  assert.equal(get(1).perfect,true);assert.equal(get(6).perfect,true);
  assert.equal(get(1).start,true);assert.equal(get(6).end,true);
  assert.equal(get(7).start,true);assert.equal(get(7).perfect,false);
  assert.equal(get(8).status,'freeze');assert.equal(get(8).start,false);assert.equal(get(8).end,false);
  assert.equal(get(13).terminal,true);assert.equal(get(14).status,'');
  assert.equal(get(16).start,true);assert.equal(get(17).terminal,true);
  assert.equal(get(18).future,true);assert.equal(get(18).status,'');
  delete history['2026-11-30'];
  assert.equal(ctx.buildSlancioCalendarCells(2026,11,history,'2026-12-17').find(c=>c?.day===1).perfect,false);
});

test('Carte: il selettore scuro conserva la pillola arrotondata animata',()=>{
  const css=read('css/carteapp.css');
  assert.match(css,/:root\[data-emma-theme="dark"\] \.segmented-bar \.seg-btn\.is-active\s*\{[^}]*background:\s*transparent !important/);
  assert.match(css,/:root\[data-emma-theme="dark"\] \.segmented-bar \.segmented-pill\s*\{[^}]*border-radius:\s*9999px/);
  for(const name of ['carteapp.html','sw.js'])assert.match(read(name),/css\/carteapp\.css\?v=267/);
});

test('Slancio: solo le settimane perfette hanno una barra intensa e nessuna sagoma sotto',()=>{
  const css=read('css/app.css');
  assert.match(css,/\.slancio-day-cell\.is-streak-run:not\(\.is-perfect-week\)::before\s*\{[^}]*background:/);
  assert.match(css,/\.slancio-day-cell\.is-perfect-week::before\s*\{[^}]*border:\s*0;[^}]*box-shadow:\s*none/);
  assert.doesNotMatch(css,/\.slancio-day-cell\.is-lit-day\.is-run-terminal/);
});
test('Lettera: fotografia e pieghe appartengono a un solo foglio continuo', () => {
  const script=read('js/letter-unfold.js');
  const end=script.indexOf('/* ---------- Si appallottola');
  assert.ok(end>0);
  const mesh=vm.runInNewContext(script.slice(0,end)+'return {NX,NY,NV,index};})()');
  const edges=new Map();
  for(let i=0;i<mesh.index.length;i+=3)for(let k=0;k<3;k++){
    const a=mesh.index[i+k],b=mesh.index[i+(k+1)%3];
    const key=Math.min(a,b)*mesh.NV+Math.max(a,b);
    edges.set(key,(edges.get(key)||0)+1);
  }
  assert.equal([...edges.values()].filter(n=>n===1).length,2*(mesh.NX+mesh.NY));
  assert.ok([...edges.values()].every(n=>n===1||n===2));
  assert.equal((script.match(/gl\.drawElements\(/g)||[]).length,2); // ombra + foglio unico
  assert.doesNotMatch(script,/photoMesh|photoAnchors|ART_GRID/);
  assert.match(script,/uArtDepth/);
  for(const name of ['index.html','sw.js'])assert.match(read(name),/letter-unfold\.js\?v=12/);
});

test('Lettera: ombre e fotografia condividono la luce senza cambiare la mesh', () => {
  const script=read('js/letter-unfold.js');
  assert.match(script,/function\* bakeReferenceLight\(pose\)/);
  assert.match(script,/bakeReferenceLight\(pose\);/);
  assert.match(script,/photoPalette\(foldLight\)\/max\(photoPalette\(vRefTone\)/);
  assert.match(script,/photoVisibility\(auv,vArtUv\.w\)/);
  assert.match(script,/dot\(slope,o\)/);
  assert.match(script,/const KEYS = \[\[0, 1\], \[320, 1\], \[820, \.66\]/);
  assert.match(script,/relight: artReady \? smooth\(80,780,t\)\*\.86 : 0/);
  assert.equal((script.match(/gl\.drawElements\(/g)||[]).length,2);
});


test('Lettera: colore fotografico in apertura e carta finale crema chiara senza grinze', () => {
  const script=read('js/letter-unfold.js'),css=read('css/index.css');
  const start=script.indexOf('function paperColorFromPixels('),end=script.indexOf('function paperRgb()',start);
  const ctx=vm.createContext({});
  vm.runInContext(script.slice(start,end),ctx);
  const rgba=[];
  for(let i=0;i<80;i++)rgba.push(120,90,60,255); // ombra
  for(let i=0;i<200;i++)rgba.push(239,217,183,255); // carta
  for(let i=0;i<60;i++)rgba.push(255,255,255,255,255,0,0,0); // riflessi e trasparenza
  assert.deepEqual(Array.from(ctx.paperColorFromPixels(rgba)),[239,217,183]);
  assert.equal(ctx.paperColorFromPixels([255,0,0,0]),null);
  assert.match(css,/--letter-paper-color:\s*#[0-9A-F]{6};/);
  assert.match(css,/background-color:\s*var\(--letter-paper-color\)/);
  assert.ok(script.includes('if(rgb){photographicRgb=rgb;calibratedPaper=true;}'));
  assert.ok(script.includes('g.fillStyle = getComputedStyle(paper).backgroundColor'));
  assert.ok(script.includes('renderer.textures(paperImage,creaseImage,photographicRgb,paperRgb())'));
  assert.ok(script.includes('vec3 flatPaper=base*creaseTone'));
  assert.ok(script.includes('vec3 c=mix(gl_FrontFacing?t.rgb:uFinalColor,litPaper,folded)'));
  assert.ok(script.includes('crease: smooth(.015,.23,pose.s),'));
  assert.ok(script.includes("paper.querySelector('.lu-crease')?.remove()"));
  assert.doesNotMatch(script,/function creaseOverlay\(/);
  assert.match(css,/--letter-paper-color:\s*#FFF7EB/);
  assert.doesNotMatch(script,/#F6EDD9/i);
  for(const name of ['index.html','sw.js'])assert.ok(read(name).includes('css/index.css?v=316-gifts'));
});
test('Lettera: dettagli delle grinze ricavati dalla simulazione, con una sola superficie', () => {
  const script=read('js/letter-unfold.js');
  const meshEnd=script.indexOf('/* ---------- Si appallottola');
  const start=script.indexOf('function creaseEdges('),end=script.indexOf('function* creaseTexture(',start);
  const result=vm.runInNewContext(script.slice(0,meshEnd)+script.slice(start,end)+
    'return {count:creaseEdges(Array.from({length:7},()=>flat)).length,angles:creaseEdges(Array.from({length:7},()=>flat)).map(e=>e.strength)};})()');
  assert.ok(result.count>1000);
  assert.ok(result.angles.every(a=>a<.002),'un foglio piatto non ha pieghe marcate');
  assert.ok(script.includes('creaseCache=creaseEdges(frames)'));
  assert.ok(script.includes('wrinkleNormal(n,vPos,height)'));
  assert.ok(script.includes('dFdx(height)*r1+dFdy(height)*r2'));
  assert.equal((script.match(/gl\.drawElements\(/g)||[]).length,2);
});


test('Regali: hub e tre pagine hanno lo stesso sfondo e i ricordi non sono trasparenti',()=>{
  const css=read('css/index.css'),html=read('index.html');
  assert.match(css,/#spatialWorld, #giftPanelHub, #giftPanelTop, #giftPanelRight, #giftPanelBottom\s*\{\s*background:\s*var\(--gift-page-bg\);\s*background-image:\s*none/);
  assert.match(css,/#giftPanelTop \.story-section-card\s*\{\s*background:\s*#FFF9FB/);
  assert.match(css,/#giftPanelTop \.story-section-copy\s*\{\s*background:\s*#FFF9FB/);
  assert.doesNotMatch(html,/class="spatial-panel panel-(right|bottom)[^"]*(song-collage-bg|letter-watercolor-bg)/);
  assert.ok(html.includes('id="storySectionsSaveStatus"'));
  for(const name of ['index.html','sw.js']){
    assert.ok(read(name).includes('story-sync.js?v=1'));
    assert.ok(read(name).includes('index-part-1.js?v=321-app-entry'));
    assert.ok(read(name).includes('letter-unfold.js?v=12'));
  }
});

test('Lettera mobile: orologio legato ai fotogrammi, non al tempo di blocco',()=>{
  const script=read('js/letter-unfold.js');
  const start=script.indexOf('function advanceTimeline('),end=script.indexOf('function tick(',start);
  const c=vm.createContext({END:3350});vm.runInContext(script.slice(start,end),c);
  assert.equal(c.advanceTimeline(0,100,116),16);
  assert.equal(c.advanceTimeline(200,100,5100),250,'un blocco di cinque secondi non salta la lettera');
  assert.equal(c.advanceTimeline(3300,0,5000),3350);
  assert.equal(c.advanceTimeline(200,500,200),200);
  assert.match(script,/if\(!renderer\.presented\(\)\)\{raf=requestAnimationFrame\(tick\);return;\}/);
  assert.match(script,/gl\.clientWaitSync\(fence,0,0\)/);
  assert.match(script,/gl\.fenceSync\(gl\.SYNC_GPU_COMMANDS_COMPLETE,0\)/);
  assert.doesNotMatch(script,/while\s*\(!work\(1000\)\)/);
  assert.match(script,/gl\.drawBuffers\(\[gl\.NONE\]\); gl\.readBuffer\(gl\.NONE\)/);
  assert.match(script,/const NX = 24, NY = 40/);
  assert.match(script,/SIZE = 1024/);
});
test('Lettera mobile: dati fisici originali completi disponibili anche nella cache',()=>{
  const script=read('js/letter-unfold.js'),asset=fs.readFileSync(path.join(root,'assets/gifts/paper-physics.bin'));
  const start=script.indexOf('function decodePhysics('),end=script.indexOf('const source =',start);
  const c=vm.createContext({NV:1025,FRAMES:40});vm.runInContext(script.slice(start,end),c);
  const raw=asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength);
  const decoded=c.decodePhysics(raw);
  assert.equal(decoded.frames.length,40);
  assert.ok(decoded.frames.every(f=>f.length===3075));
  assert.equal(decoded.edges.length,2816);
  assert.ok(decoded.frames[0].every((v,i)=>i%3!==2||v===0));
  assert.ok(decoded.frames[39].some((v,i)=>i%3===2&&Math.abs(v)>.04));
  assert.throws(()=>c.decodePhysics(raw.slice(0,99)));
  assert.match(read('sw.js'),/assets\/gifts\/paper-physics\.bin/);
});

test('Lettera: l’ultimo fotogramma passa al testo DOM senza foglio bianco',()=>{
    const script=read('js/letter-unfold.js');
    const revealStart=script.indexOf('function reveal()'),revealEnd=script.indexOf('function decorate()',revealStart);
    const frameStart=script.indexOf('function frame(t)'),frameEnd=script.indexOf('// Avanza solo',frameStart);
    const rendered=[],classes=new Set(),ctx=vm.createContext({
      shown:false,paper:{querySelector:()=>null},sheet:{classList:{add:(...args)=>args.forEach(x=>classes.add(x))}},
      renderer:{canvas:{style:{display:'block',opacity:'1'}}},REVEAL:2950,layoutNow:{},lastRendered:0,
      render:(t)=>rendered.push(t)
    });
    vm.runInContext(script.slice(revealStart,revealEnd)+script.slice(frameStart,frameEnd),ctx);
    ctx.frame(2940);
    assert.deepEqual(rendered,[2940]);assert.equal(ctx.renderer.canvas.style.display,'block');
    ctx.frame(2950);
    assert.equal(classes.has('is-unfolded'),true);assert.equal(ctx.renderer.canvas.style.display,'none');
    assert.deepEqual(rendered,[2940],'nessuna posa vuota viene disegnata dopo il passaggio');
    ctx.frame(3100);assert.deepEqual(rendered,[2940]);
});
test('Lettera condivisa: testo e font disponibili prima di IndexedDB e della rete',async()=>{
    const script=read('js/index-part-1.js');
    const start=script.indexOf('async function loadLetterFromGitHubOrStorage()');
    const end=script.indexOf('\n        /**',start);
    assert.ok(start>=0&&end>start);
    const textarea={value:''},select={value:''};
    let idbReads=0,saves=0;
    const c=vm.createContext({letterTextarea:textarea,letterFontSelect:select,letterFontSize:20,FONT_CLASSES:['font-caveat'],
      decodeLetterFromHash:()=>({text:'Testo già pronto',font:'font-caveat',size:24}),
      applyLetterFont:()=>{},applyLetterSize:()=>{},saveLetterState:()=>saves++,
      idbGet:()=>{idbReads++;return new Promise(()=>{});}});
    vm.runInContext(script.slice(start,end),c);
    const loading=c.loadLetterFromGitHubOrStorage();
    assert.equal(textarea.value,'Testo già pronto');
    assert.equal(select.value,'font-caveat');
    assert.equal(idbReads,0);assert.equal(saves,1);
    await loading;
});


test('Icona di avvio: nuove risorse PWA, dimensioni corrette e cache offline', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const expected = [['icon-launch-clean-192.png',192,'any'],['icon-launch-clean-512.png',512,'any'],['icon-maskable-clean-512.png',512,'maskable']];
  for (const [file,size,purpose] of expected) {
    assert.ok(manifest.icons.some(icon => icon.src === './'+file && icon.sizes === size+'x'+size && icon.purpose === purpose));
    const png = fs.readFileSync(path.join(root,file));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
    assert.ok(read('sw.js').includes("'./"+file+"'"));
  }
});


test('Icona di avvio: anche i percorsi storici restituiscono PNG opachi senza sfondo nero', () => {
  const aliases = {'icon-192.png':'icon-launch-clean-192.png','icon-512.png':'icon-launch-clean-512.png','icon-launch-192.png':'icon-launch-clean-192.png','icon-launch-512.png':'icon-launch-clean-512.png','icon-maskable-512.png':'icon-maskable-clean-512.png'};
  for (const [legacy,clean] of Object.entries(aliases)) {
    const png=fs.readFileSync(path.join(root,legacy));
    assert.deepEqual(png,fs.readFileSync(path.join(root,clean)),legacy);
    assert.equal(png[25],2,'PNG RGB, nessun canale alpha: '+legacy);
    assert.ok(read('sw.js').includes("'./"+legacy+"'"));
  }
  assert.ok(read('sw.js').includes("badge:absolute('./icon-notification-badge.png')"));
});

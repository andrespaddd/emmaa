const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E=require('../js/emma-arcade-engine.js');
const source=fs.readFileSync(path.join(__dirname,'../js/emma-arcade-play.js'),'utf8');
class Target{
 constructor(){this.listeners=new Map()}
 addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(fn)}
 removeEventListener(name,fn){this.listeners.get(name)?.delete(fn)}
 emit(name,event={}){for(const fn of [...(this.listeners.get(name)||[])])fn(event)}
}
class Element extends Target{
 constructor(tag){super();this.tagName=tag;this.children=[];this.parentElement=null;this.className='';this.dataset={};this.attributes={};this.style={setProperty(k,v){this[k]=v}};this.disabled=false;this.textContent='';this.capture=new Set();
  this.classList={contains:c=>this.className.split(/\s+/).includes(c),toggle:(c,force)=>{const a=new Set(this.className.split(/\s+/).filter(Boolean));const yes=force??!a.has(c);yes?a.add(c):a.delete(c);this.className=[...a].join(' ');return yes},add:(...cs)=>cs.forEach(c=>this.classList.toggle(c,true)),remove:(...cs)=>cs.forEach(c=>this.classList.toggle(c,false))};
 }
 append(...children){for(const c of children){if(c.parentElement)c.remove();c.parentElement=this;this.children.push(c)}}
 replaceChildren(...children){this.children.forEach(c=>c.parentElement=null);this.children=[];this.append(...children)}
 insertBefore(node,ref){if(node.parentElement)node.remove();const i=this.children.indexOf(ref);node.parentElement=this;this.children.splice(i<0?this.children.length:i,0,node)}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(c=>c!==this);this.parentElement=null}
 get firstElementChild(){return this.children[0]||null}
 closest(tag){if(this.tagName===tag)return this;return this.parentElement?.closest(tag)||null}
 contains(node){return this===node||this.children.some(c=>c.contains(node))}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null}
 querySelectorAll(selector){const out=[];for(const c of this.children){if(selector.startsWith('.')&&c.classList.contains(selector.slice(1)))out.push(c);out.push(...c.querySelectorAll(selector))}return out}
 setAttribute(k,v){this.attributes[k]=v}
 setPointerCapture(id){this.capture.add(id)}
 hasPointerCapture(id){return this.capture.has(id)}
 releasePointerCapture(id){this.capture.delete(id)}
 getBoundingClientRect(){
  const p=this.parentElement;
  if(p?.classList.contains('arc-grid')&&this.classList.contains('arc-tile')){
   const i=p.children.indexOf(this),left=20+(i%8)*45,top=100+Math.floor(i/8)*45;return {left,top,width:40,height:40,right:left+40,bottom:top+40};
  }
  if(p?.classList.contains('arc-mini')){
   const b=p.parentElement,slot=b.parentElement.children.indexOf(b),left=40+slot*100,top=445;return {left,top,width:17,height:17,right:left+17,bottom:top+17};
  }
  return {left:20,top:100,width:350,height:350,right:370,bottom:450};
 }
 get offsetWidth(){return parseFloat(this.style.width)||((this.parentElement?.classList.contains('arc-grid')&&this.classList.contains('arc-tile'))?40:this.getBoundingClientRect().width)}
 get offsetHeight(){return parseFloat(this.style.height)||((this.parentElement?.classList.contains('arc-grid')&&this.classList.contains('arc-tile'))?40:this.getBoundingClientRect().height)}
 get offsetLeft(){return this.parentElement?.classList.contains('arc-grid')&&this.classList.contains('arc-tile')?(this.parentElement.children.indexOf(this)%8)*45:this.getBoundingClientRect().left-20}
 get offsetTop(){return this.parentElement?.classList.contains('arc-grid')&&this.classList.contains('arc-tile')?Math.floor(this.parentElement.children.indexOf(this)/8)*45:this.getBoundingClientRect().top-100}
 getContext(){const self=this;return {setTransform(){},clearRect(){},beginPath(){},roundRect(x,y,w,h){self.lastRect={x,y,w,h}},fill(){},fillRect(){}}}
 getAnimations(){return []}
}
test('Interazione simulata: il pezzo segue il dito sollevato, anteprima e rilascio coincidono',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;
 window.EmmaArcadeEngine={...E,newGarden:()=>{const s=E.newGarden(()=>0);s.tray=Array.from({length:3},()=>({cells:[[0,0]],color:1}));return s}};
 window.innerWidth=400;window.innerHeight=800;const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const context={window,document,performance,setTimeout,clearTimeout,localStorage};vm.runInNewContext(source,context);
 const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);
 let record=0;const game=window.EmmaArcadePlay.mount(content,{id:'blocchi-mici',art:'cat-4-still',description:'test'},value=>{record=Math.max(record,value)},()=>record||null);
 const tray=content.querySelector('.arc-tray'),buttons=tray.children,board=content.querySelector('.arc-garden-board');
 const pointer=(x,y,id=1)=>({pointerId:id,clientX:x,clientY:y,isPrimary:true,button:0,pointerType:'touch',cancelable:true,preventDefault(){}});
 // An animated cell reports a scaled/shifted visual rectangle, but layout is unchanged.
 board.children[0].getBoundingClientRect=()=>({left:35,top:115,width:10,height:10,right:45,bottom:125});
 buttons[2].emit('pointerdown',pointer(248.5,453.5));assert.equal(buttons[2].attributes['aria-pressed'],'true');assert.equal(buttons[0].attributes['aria-pressed'],'false');
 let proxy=dialog.querySelector('.arc-drag-piece');assert.ok(proxy);assert.equal(proxy.style.background,'transparent');assert.equal(proxy.parentElement,board);
 window.emit('pointermove',pointer(375,275));assert.equal(proxy.style.transform,'translate3d(315px,99px,0)');window.emit('pointermove',pointer(170,235));assert.equal(board.children[1*8+2].dataset.preview,'1');window.emit('pointermove',pointer(170,275));assert.equal(board.children[1*8+2].dataset.preview,'0');assert.equal(proxy.style.transform,'translate3d(90px,99px,0)');assert.equal(board.children[2*8+2].dataset.preview,'1');assert.equal(proxy.children.length,1);assert.equal(proxy.children[0].style.width,'40px');
 window.emit('pointerup',pointer(170,275));assert.equal(buttons[2].disabled,true);assert.equal(buttons[0].disabled,false);assert.equal(buttons[1].disabled,false);assert.equal(board.children[2*8+2].dataset.value,'1');assert.equal(record,1);
 assert.equal(dialog.querySelector('.arc-drag-piece'),null);
 // Invalid drop is cancelled, and the same piece can be picked up immediately.
 buttons[1].emit('pointerdown',pointer(148.5,453.5));window.emit('pointermove',pointer(5,70));window.emit('pointerup',pointer(5,70));
 assert.equal(buttons[1].disabled,false);assert.equal(record,1);assert.equal(dialog.querySelector('.arc-drag-piece'),null);
 // An occupied nearest cell must never redirect into the adjacent free cell.
 buttons[1].emit('pointerdown',pointer(148.5,453.5));window.emit('pointermove',pointer(191,266));assert.equal(board.children[2*8+3].dataset.preview,'0');
 window.emit('pointermove',pointer(183,266));assert.equal(board.children[2*8+3].dataset.preview,'0');
 window.emit('pointermove',{...pointer(194,266),timeStamp:20});assert.equal(board.children[2*8+3].dataset.preview,'1');
 window.emit('pointermove',{...pointer(235,266),timeStamp:19});assert.equal(board.children[2*8+3].dataset.preview,'1');
 // The final touch sample must select the actual closest cell, even if the last move was elsewhere.
 window.emit('pointermove',{...pointer(191,266),timeStamp:21});assert.equal(board.children[2*8+3].dataset.preview,'0');
 window.emit('pointerup',{...pointer(194,266),timeStamp:22});
 assert.equal(board.children[2*8+3].dataset.value,'1');assert.equal(buttons[1].disabled,true);assert.equal(buttons[0].disabled,false);assert.equal(record,2);
 // An interrupted gesture doesn't consume a piece, or leave a floating proxy.
 buttons[0].emit('pointerdown',pointer(48.5,453.5));window.emit('pointercancel',pointer(48.5,453.5));assert.equal(buttons[0].disabled,false);assert.equal(dialog.querySelector('.arc-drag-piece'),null);
 game.destroy();assert.equal(window.listeners.get('pointermove').size,0);
 const reopened=new Element('div');dialog.append(reopened);
 const next=window.EmmaArcadePlay.mount(reopened,{id:'blocchi-mici',art:'cat-4-still',description:'test'},value=>{record=Math.max(record,value)},()=>record||null);
 assert.equal(reopened.querySelector('.arc-garden-board').children.length,64);
 assert.equal(reopened.querySelector('.arc-garden-board').children[18].dataset.value,'1');
 assert.equal(reopened.querySelector('.arc-tray').children[1].disabled,true);
 assert.equal(reopened.querySelector('.arc-tray').children[2].disabled,true);
 assert.equal(reopened.querySelector('.arc-footer'),null);
 assert.equal(record,2);
 const stylesButton=reopened.querySelector('.arc-skin-open'),menu=reopened.querySelector('.arc-skin-menu'),wrap=reopened.querySelector('.arc-play');
 const progress=reopened.querySelector('.arc-skin-fill'),preview=reopened.querySelector('.arc-skin-preview');
 assert.equal(stylesButton.hidden,true);assert.equal(menu.hidden,true);assert.equal(preview.dataset.previewSkin,'sorbet');
 record=650;next.refreshRecord();assert.equal(progress.style.width,'65%');assert.equal(stylesButton.hidden,true);
 const testButton=reopened.querySelector('.arc-skin-test');assert.equal(testButton.hidden,false);
 testButton.emit('click');assert.equal(menu.hidden,false);assert.equal(menu.querySelectorAll('.arc-skin-choice').length,5);
 menu.querySelectorAll('.arc-skin-choice')[4].emit('click');assert.equal(wrap.dataset.blockSkin,'titanium');assert.equal(reopened.querySelector('.arc-skin-active').textContent,'Titanio · Anteprima');assert.equal(progress.style.width,'65%');assert.equal(record,650);assert.equal(stylesButton.hidden,true);
 reopened.querySelector('.arc-tray').children[0].emit('pointerdown',pointer(48.5,453.5));assert.equal(dialog.querySelector('.arc-drag-piece').dataset.blockSkin,'titanium');window.emit('pointercancel',pointer(48.5,453.5));
 assert.equal(JSON.parse(storage.get('emmaBlocksRound_v2_anteprima')).skin,'classic');
 testButton.emit('click');menu.querySelector('.arc-skin-reset').emit('click');assert.equal(wrap.dataset.blockSkin,'classic');assert.equal(menu.hidden,true);

 record=1000;next.refreshRecord();assert.equal(stylesButton.hidden,false);assert.equal(preview.dataset.previewSkin,'jewel');
 stylesButton.emit('click');assert.equal(menu.hidden,false);assert.deepEqual(menu.querySelectorAll('.arc-skin-choice').map(o=>o.dataset.skin),['classic','sorbet']);
 document.emit('pointerdown',{target:board});assert.equal(menu.hidden,true);
 record=3000;next.refreshRecord();stylesButton.emit('click');assert.equal(menu.hidden,false);
 assert.deepEqual(menu.querySelectorAll('.arc-skin-choice').map(o=>o.dataset.skin),['classic','sorbet','jewel']);
 menu.querySelectorAll('.arc-skin-choice')[2].emit('click');assert.equal(wrap.dataset.blockSkin,'jewel');assert.equal(menu.hidden,true);assert.equal(reopened.querySelector('.arc-skin-active').textContent,'Cristallo');
 testButton.emit('click');menu.querySelectorAll('.arc-skin-choice')[3].emit('click');assert.equal(wrap.dataset.blockSkin,'pixel');testButton.emit('click');menu.querySelector('.arc-skin-reset').emit('click');assert.equal(wrap.dataset.blockSkin,'jewel');
 record=15000;next.refreshRecord();assert.equal(reopened.querySelector('.arc-skin-lock').hidden,true);assert.equal(progress.style.width,'100%');assert.equal(preview.dataset.previewSkin,'jewel');assert.equal(reopened.querySelector('.arc-skin-next-name').textContent,'Tutti gli stili sbloccati');
 next.destroy();
 const third=new Element('div');dialog.append(third);
 const last=window.EmmaArcadePlay.mount(third,{id:'blocchi-mici',art:'cat-4-still',description:'test'},value=>{record=Math.max(record,value)},()=>record||null);
 assert.equal(third.querySelector('.arc-play').dataset.blockSkin,'jewel');last.destroy();
});

test('Touch nativo: movimento verso destra e basso con viewport scalato e senza eventi duplicati',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;
 window.ontouchstart=null;window.onpointerrawupdate=null;window.innerWidth=400;window.innerHeight=800;
 window.EmmaArcadeEngine={...E,newGarden:()=>({...E.newGarden(()=>0),tray:Array.from({length:3},()=>({cells:[[0,0]],color:1}))})};
 const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage});
 const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);
 let record=0;const game=window.EmmaArcadePlay.mount(content,{id:'blocchi-mici',description:'test',art:'cat-4-still'},v=>record=v,()=>record||null);
 const board=content.querySelector('.arc-garden-board'),slot=content.querySelector('.arc-tray').children[0];
 let left=20,top=100;const scale=.8;
 Object.defineProperty(board,'offsetWidth',{value:350});Object.defineProperty(board,'offsetHeight',{value:350});
 board.getBoundingClientRect=()=>({left,top,width:350*scale,height:350*scale});
 const touch=(x,y)=>({identifier:7,clientX:x,clientY:y});
 const evt=(t,end=false)=>({touches:end?[]:[t],changedTouches:[t],cancelable:true,preventDefault(){}});
 const start=touch(48.5,453.5);
 slot.emit('pointerdown',{...start,pointerId:7,pointerType:'touch',isPrimary:true,button:0});
 assert.equal(content.querySelector('.arc-block-drag-sprite'),null);
 slot.emit('touchstart',evt(start));
 const sprite=content.querySelector('.arc-block-drag-sprite');assert.ok(sprite.classList.contains('arc-native-touch'));
 const point=(col,row)=>touch(left+scale*(col*45+20)+40,top+scale*(row*45+20)+56);
 const move=(col,row)=>window.emit('touchmove',evt(point(col,row)));
 move(2,2);assert.equal(board.children[18].dataset.preview,'1');
 move(2.9,2);assert.equal(board.children[18].dataset.preview,'0');assert.equal(board.children[19].dataset.preview,'1');
 move(3,2.9);assert.equal(board.children[19].dataset.preview,'0');assert.equal(board.children[27].dataset.preview,'1');
 // Duplicate or delayed pointer events must not change the native touch position.
 window.emit('pointerrawupdate',{pointerId:7,pointerType:'touch',clientX:10,clientY:10});
 window.emit('pointerup',{pointerId:7,pointerType:'touch',clientX:10,clientY:10});
 assert.equal(board.children[27].dataset.preview,'1');
 left=28;top=114;move(4,4);
 assert.equal(board.children[27].dataset.preview,'0');assert.equal(board.children[36].dataset.preview,'1');
 assert.ok(Math.abs(parseFloat(sprite.style.left)-180)<.01);assert.ok(Math.abs(parseFloat(sprite.style.top)-180)<.01);
 // Touchend can advance one more column without an intervening touchmove.
 window.emit('touchend',evt(point(5,4),true));
 assert.equal(board.children[37].dataset.value,'1');assert.equal(board.children[36].dataset.value,'0');assert.equal(record,1);
 board.children[36].emit('click',{detail:1});assert.equal(record,1);
 game.destroy();assert.equal(window.listeners.get('touchmove').size,0);
});

test('Blocchi: pezzo impossibile attenuato e nuovamente attivo quando si libera spazio',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;
 window.EmmaArcadeEngine=E;
 const s=E.newGarden(()=>0);s.board=E.empty(8).map((r,y)=>r.map((_,x)=>(x+y)%2));s.board[0].fill(1);s.board[0][0]=0;
 s.tray=[{cells:[[0,0],[1,0]],color:2},{cells:[[0,0]],color:1},null];
 const storage=new Map([['emmaBlocksRound_v2_anteprima',JSON.stringify({round:E.serializeGarden(s),skin:'classic',best:0})]]);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage});
 const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);
 const game=window.EmmaArcadePlay.mount(content,{id:'blocchi-mici',art:'cat-4-still',description:'test'},()=>{},()=>null);
 const buttons=content.querySelector('.arc-tray').children,board=content.querySelector('.arc-garden-board');
 assert.equal(buttons[0].disabled,true);assert.ok(buttons[0].classList.contains('arc-piece-blocked'));
 assert.equal(buttons[1].disabled,false);assert.equal(buttons[1].attributes['aria-pressed'],'true');
 buttons[0].emit('pointerdown',{pointerId:1,isPrimary:true,button:0});assert.equal(dialog.querySelector('.arc-drag-piece'),null);
 board.children[0].emit('click');assert.equal(buttons[0].disabled,false);assert.equal(buttons[0].classList.contains('arc-piece-blocked'),false);
 assert.equal(buttons[0].attributes['aria-pressed'],'true');game.destroy();
});

test('Blocchi: fine partita animata, ripartenza a 3 secondi, record e chiusura preservati',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;
 window.EmmaArcadeEngine={...E,newGarden:()=>{const s=E.newGarden(()=>0);s.tray=Array.from({length:3},()=>({cells:[[0,0]],color:1}));return s}};
 const s=E.newGarden(()=>0);s.board=E.empty(8).map((r,y)=>r.map((_,x)=>(x+y)%2));
 s.tray=[{cells:[[0,0]],color:1},{cells:[[0,0],[1,0]],color:2},null];s.score=120;
 const key='emmaBlocksRound_v2_anteprima',storage=new Map([[key,JSON.stringify({round:E.serializeGarden(s),skin:'classic',best:120})]]);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 let clock=10000,id=0;const timers=new Map();
 const setTimeout=(fn,delay)=>{timers.set(++id,{fn,at:clock+delay});return id};
 const clearTimeout=id=>timers.delete(id);
 function advance(ms){const goal=clock+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=goal).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn()}clock=goal}
 vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage,Date:{now:()=>clock}});
 let record=120;
 const open=()=>{const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);return {content,game:window.EmmaArcadePlay.mount(content,{id:'blocchi-mici',art:'cat-4-still',description:'test'},value=>record=Math.max(record,value),()=>record)}};
 const a=open(),board=a.content.querySelector('.arc-garden-board');
 board.children[0].emit('click');assert.ok(a.content.querySelector('.arc-block-end'));assert.equal(a.content.querySelector('.arc-block-end-score').textContent,'121');assert.equal(a.content.querySelector('.arc-block-end-count').textContent,'Nuova partita tra 3 s');
 assert.equal(JSON.parse(storage.get(key)).restartAt,13000);assert.equal(record,121);assert.equal(a.content.querySelector('.arc-primary'),null);
 advance(1000);assert.equal(a.content.querySelector('.arc-block-end-count').textContent,'Nuova partita tra 2 s');
 advance(1999);assert.ok(a.content.querySelector('.arc-block-end'));assert.equal(JSON.parse(storage.get(key)).round.score,121);
 advance(1);assert.equal(a.content.querySelector('.arc-block-end'),null);assert.equal(JSON.parse(storage.get(key)).round.score,0);assert.equal(JSON.parse(storage.get(key)).best,121);assert.equal(record,121);assert.equal(board.children.every(c=>c.dataset.value==='0'),true);assert.equal(timers.size,0);
 a.game.destroy();
 // Close during the countdown, then reopen after its deadline: fresh game already waiting.
 storage.set(key,JSON.stringify({round:E.serializeGarden(s),skin:'classic',best:121}));
 const b=open();b.content.querySelector('.arc-garden-board').children[0].emit('click');advance(1000);b.game.destroy();assert.equal(timers.size,0);advance(2000);
 const c=open();assert.equal(c.content.querySelector('.arc-block-end'),null);assert.equal(JSON.parse(storage.get(key)).round.score,0);assert.equal(record,121);c.game.destroy();
});

test('Blocchi: Titanio migrato e combo animata senza modificare il punteggio',async()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:false});document.hidden=false;
 window.EmmaArcadeEngine=E;
 const s=E.newGarden(()=>0);s.board[0].fill(1);s.board[0][0]=0;s.score=30;s.combo=2;
 s.tray=[{cells:[[0,0]],color:2},{cells:[[0,0]],color:1},null];
 const storage=new Map([['emmaBlocksRound_v2_anteprima',JSON.stringify({round:E.serializeGarden(s),skin:'mono',best:15000})]]);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const pending=[];
 Element.prototype.animate=function(frames,options){let resolve;const finished=new Promise(r=>resolve=r);pending.push({node:this,frames,options,resolve});return {finished,cancel:resolve,finish:resolve}};
 try{
  vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage});
  const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);
  const game=window.EmmaArcadePlay.mount(content,{id:'blocchi-mici',art:'cat-4-still',description:'test'},()=>{},()=>15000);
  assert.equal(content.querySelector('.arc-play').dataset.blockSkin,'titanium');
  assert.equal(JSON.parse(storage.get('emmaBlocksRound_v2_anteprima')).skin,'titanium');
  const board=content.querySelector('.arc-garden-board');board.children[0].emit('click');
  const pop=content.querySelector('.arc-combo-pop');assert.ok(pop);assert.equal(pop.dataset.tier,'mid');assert.equal(pop.querySelector('.arc-combo-number').textContent,'×3');assert.equal(pop.querySelector('.arc-combo-points').textContent,'+31 punti');
  assert.equal(JSON.parse(storage.get('emmaBlocksRound_v2_anteprima')).round.score,61);
  assert.ok(content.querySelector('.arc-combo-halo'));assert.ok(content.querySelectorAll('.arc-combo-spark').length>=8);assert.ok(content.querySelectorAll('.arc-combo-spark').length<=24);
  assert.ok(pending.some(a=>a.node===pop&&a.options.duration===1050));
  pending.forEach(a=>a.resolve());await new Promise(r=>setImmediate(r));assert.equal(content.querySelector('.arc-combo-layer'),null);
  game.destroy();
 }finally{delete Element.prototype.animate}
});

test('Fusioni: swipe immediato, salvataggio, stili e anteprima senza alterare record',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;window.EmmaArcadeEngine=E;
 const s=E.newNumbers(()=>0);s.board=E.empty(5);s.board[0]=[0,2,2,0,0];s.turns=20;s.highest=2;s.nextTurn=21;s.nextNumber=4;
 const key='emmaNumbersRound_v1_anteprima',storage=new Map([[key,JSON.stringify({round:E.serializeNumbers(s),skin:'classic',best:2})]]);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage});
 const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);let record=2;
 const game=window.EmmaArcadePlay.mount(content,{id:'numeri-mici',art:'cat-3-still',description:'test'},v=>{record=Math.max(record,v)},()=>record);
 const board=content.querySelector('.arc-number-board'),wrap=content.querySelector('.arc-play'),menu=content.querySelector('.arc-skin-menu');
 assert.equal(board.children.length,25);assert.equal(content.querySelector('.arc-footer'),null);assert.equal(content.querySelector('.arc-next-number').textContent,'4');
 const pointer=(x,y)=>({isPrimary:true,button:0,pointerId:1,clientX:x,clientY:y,cancelable:true,preventDefault(){}});
 board.emit('pointerdown',pointer(180,120));board.emit('pointermove',pointer(140,120));
 assert.equal(board.children[0].textContent,'4');assert.equal(JSON.parse(storage.get(key)).round.turns,21);
 board.emit('pointerup',pointer(100,120));assert.equal(JSON.parse(storage.get(key)).round.turns,21);
 assert.equal(record,4);
 const testButton=content.querySelector('.arc-skin-test');testButton.emit('click');assert.equal(menu.querySelectorAll('.arc-skin-choice').length,5);
 menu.querySelectorAll('.arc-skin-choice')[4].emit('click');assert.equal(wrap.dataset.blockSkin,'titanium');assert.equal(JSON.parse(storage.get(key)).skin,'classic');
 record=128;game.refreshRecord();const owned=content.querySelector('.arc-skin-open');assert.equal(owned.hidden,false);owned.emit('click');assert.deepEqual(menu.querySelectorAll('.arc-skin-choice').map(x=>x.dataset.skin),['classic','sorbet']);menu.querySelectorAll('.arc-skin-choice')[1].emit('click');
 assert.equal(JSON.parse(storage.get(key)).skin,'sorbet');game.destroy();
 const reopened=new Element('div');dialog.append(reopened);const game2=window.EmmaArcadePlay.mount(reopened,{id:'numeri-mici',art:'cat-3-still',description:'test'},v=>{record=Math.max(record,v)},()=>record);
 assert.equal(reopened.querySelector('.arc-play').dataset.blockSkin,'sorbet');assert.equal(reopened.querySelector('.arc-number-board').children[0].textContent,'4');assert.equal(reopened.querySelector('.arc-number-turns').textContent,'21 mosse');game2.destroy();
});

test('Caduta: salvataggio del pezzo attivo e prova stili senza sblocco',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;window.EmmaArcadeEngine=E;
 const s=E.newRain(()=>0);s.score=100;s.active={cells:[[0,0],[1,0]],color:2,x:3,y:2};
 const key='emmaRainRound_v1_anteprima',storage=new Map([[key,JSON.stringify({round:E.serializeRain(s),skin:'classic',best:100})]]);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(source,{window,document,performance,setTimeout,clearTimeout,localStorage,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}});
 const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);let record=100;
 const game=window.EmmaArcadePlay.mount(content,{id:'pioggia-mici',art:'cat-5-still',description:'test'},v=>{record=Math.max(record,v)},()=>record);
 assert.equal(content.querySelector('.arc-footer'),null);const start=content.querySelector('.arc-primary');assert.equal(start.textContent,'Riprendi');start.emit('click');
 content.querySelector('.arc-arrows').children[0].emit('click');assert.equal(JSON.parse(storage.get(key)).round.active.x,2);
 const testButton=content.querySelector('.arc-skin-test'),menu=content.querySelector('.arc-skin-menu');testButton.emit('click');assert.equal(menu.querySelectorAll('.arc-skin-choice').length,5);
 menu.querySelectorAll('.arc-skin-choice')[4].emit('click');assert.equal(content.querySelector('.arc-play').dataset.blockSkin,'titanium');assert.equal(JSON.parse(storage.get(key)).skin,'classic');assert.equal(record,100);
 game.destroy();const reopened=new Element('div');dialog.append(reopened);const g2=window.EmmaArcadePlay.mount(reopened,{id:'pioggia-mici',art:'cat-5-still',description:'test'},v=>{record=Math.max(record,v)},()=>record);
 assert.equal(reopened.querySelector('.arc-play').dataset.blockSkin,'classic');assert.equal(JSON.parse(storage.get(key)).round.active.x,2);assert.equal(reopened.querySelector('.arc-primary').textContent,'Riprendi');g2.destroy();
});

test('Riflessi: falso avvio escluso, tempo e storico salvati, senza stili',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:true});document.hidden=false;window.EmmaArcadeEngine=E;
 let now=1000,record=null,id=0;const timers=new Map(),frames=new Map(),storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const context={window,document,performance:{now:()=>now},localStorage,setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i),requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:i=>frames.delete(i)};
 vm.runInNewContext(source,context);const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);
 const game=window.EmmaArcadePlay.mount(content,{id:'riflessi',description:'test',art:'cat-3-still'},v=>{record=record==null?v:Math.min(v,record)},()=>record);
 const light=content.querySelector('.arc-reflex-light'),press=()=>light.emit('pointerdown',{isPrimary:true,button:0,preventDefault(){}});
 const run=map=>{const [key,fn]=[...map][0];map.delete(key);fn()};
 press();assert.equal(light.dataset.light,'wait');press();assert.equal(light.dataset.light,'early');assert.equal(record,null);assert.equal(timers.size,0);
 press();run(timers);run(frames);assert.equal(light.dataset.light,'go');now+=245;press();assert.equal(record,245);assert.equal(light.dataset.light,'done');assert.equal(content.querySelector('.arc-reflex-medal').hidden,false);
 const key='emmaReflex_v1_anteprima';assert.deepEqual(JSON.parse(storage.get(key)).history,[245]);
 assert.equal(content.querySelector('.arc-skin-menu'),null);assert.equal(content.querySelector('.arc-skin-test'),null);assert.equal(JSON.parse(storage.get(key)).skin,undefined);
 game.destroy();const r=new Element('div');dialog.append(r);const g2=window.EmmaArcadePlay.mount(r,{id:'riflessi',description:'test',art:'cat-3-still'},()=>{},()=>record);assert.equal(r.querySelector('.arc-reflex-result').textContent,'245 ms');assert.equal(r.querySelector('.arc-skin-card'),null);g2.destroy();
});

test('Contatore punti: rotelle, riporto, aggiornamento rapido e reset immediato',()=>{
 const window={matchMedia:()=>({matches:false})},document={body:new Element('body'),createElement:tag=>new Element(tag)};
 const animations=[];
 class ReelElement extends Element{
  animate(frames,options){const a={frames,options,playState:'running',effect:{getComputedTiming:()=>({progress:.5})},cancel(){this.playState='idle'}};animations.push(a);return a}
  removeAttribute(k){delete this.attributes[k]}
 }
 document.createElement=tag=>new ReelElement(tag);
 vm.runInNewContext(source.replace('window.EmmaArcadePlay={mount:gameUI};','window.testCounter=scoreCounter;'),{window,document});
 const value=new ReelElement('strong'),counter=window.testCounter(value,false);
 counter.set(99);assert.equal(value.textContent,'99');
 counter.set(100);assert.equal(value.attributes['aria-label'],'100');assert.equal(value.querySelectorAll('.arc-score-reel').length,3);assert.equal(animations.length,3);
 assert.deepEqual(value.querySelectorAll('.arc-score-strip').map(x=>x.children.at(-1).textContent),['1','0','0']);
 counter.set(107);assert.equal(value.attributes['aria-label'],'107');assert.ok(animations.slice(0,3).every(x=>x.playState==='idle'));
 assert.deepEqual(value.querySelectorAll('.arc-score-strip').map(x=>x.children.at(-1).textContent),['1','0','7']);
 counter.set(0);assert.equal(value.textContent,'0');assert.equal(value.attributes['aria-label'],undefined);
 window.matchMedia=()=>({matches:true});counter.set(250);assert.equal(value.textContent,'250');
});


test('Memory: anteprima temporizzata, animazioni coppie, ripresa e progressione fino al livello 300',()=>{
 const window=new Target(),document=new Target();document.body=new Element('body');document.createElement=tag=>new Element(tag);window.matchMedia=()=>({matches:false});document.hidden=false;
 window.EmmaArcadeEngine=E;let clock=10000,id=0;const timers=new Map();
 const setTimeout=(fn,delay)=>{timers.set(++id,{fn,at:clock+delay});return id};
 const clearTimeout=id=>timers.delete(id);
 function advance(ms){const goal=clock+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=goal).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn()}clock=goal}
 const key='emmaExtraRound_v1_memory-mici_anteprima',storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const context={window,document,performance,setTimeout,clearTimeout,localStorage,Date:{now:()=>clock},requestAnimationFrame:()=>0,cancelAnimationFrame(){}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arcade-extra.js'),'utf8'),context);
 window.EmmaArcadeExtra=context.EmmaArcadeExtra;vm.runInNewContext(source,context);
 const X=window.EmmaArcadeExtra;
 assert.equal(X.newMemory(1).cards.length,12);assert.equal(X.newMemory(3).cards.length,12);assert.equal(X.newMemory(4).cards.length,16);
 assert.equal(X.memoryDifficulty(1).previewMs,3000);assert.equal(X.memoryDifficulty(301).previewMs,3000);
 assert.deepEqual([1,2,3,4,12,25,55,95,135,175,225,250,300,301].map(n=>{const d=X.memoryDifficulty(n);return [d.pairs*2,d.limit,d.timeMs/1000]}),[[12,9,45],[12,8,44],[12,7,43],[16,10,57],[18,12,64],[20,13,69],[24,14,79],[28,15,85],[32,15,89],[36,15,92],[40,14,90],[42,13,88],[42,9,76],[42,9,76]]);
 for(let n=1;n<=300;n++){
  const a=X.memoryDifficulty(n),b=X.memoryDifficulty(n+1),deck=X.newMemory(n);
  assert.equal(deck.cards.length,a.pairs*2);assert.equal(new Set(deck.cards).size,a.pairs);for(const value of new Set(deck.cards))assert.equal(deck.cards.filter(v=>v===value).length,2);
  assert.ok(b.pairs>=a.pairs);assert.ok(b.missHoldMs<=a.missHoldMs);
  if(a.pairs===b.pairs){assert.ok(b.timeMs<=a.timeMs);assert.equal(b.previewMs,3000);assert.ok(b.limit<=a.limit)}
 }
 assert.equal(X.newMemory(6,()=>.4,'time',10).cards.length,20);
 let record=0;function open(){const dialog=new Element('dialog'),content=new Element('div');dialog.append(content);return {content,game:window.EmmaArcadePlay.mount(content,{id:'memory-mici',score:'Livelli',art:'cat-2-still'},n=>record=Math.max(record,n),()=>record||null)}}
 const a=open(),grid=a.content.querySelector('.arc-memory-grid'),status=a.content.querySelector('.arc-memory-remaining'),number=status.children[1];
 assert.equal(grid.children.length,12);assert.equal(a.content.querySelector('.arc-extra-hint'),null);assert.equal(status.children[0].textContent,'Errori rimasti');assert.equal(number.textContent,'9');
 advance(180);assert.ok(grid.children.every(c=>c.classList.contains('is-open')&&c.disabled));
 grid.children[0].emit('click');assert.equal(JSON.parse(storage.get(key)).state.matched.length,0);
 advance(3000);assert.ok(grid.children.every(c=>!c.classList.contains('is-open')&&c.disabled));
 advance(400);assert.ok(grid.children.every(c=>!c.disabled));
 const cards=JSON.parse(storage.get(key)).state.cards,groups=[...new Set(cards)].map(v=>cards.map((x,i)=>x===v?i:-1).filter(i=>i>=0));
 const [first,wrongA,wrongB,second]=groups;
 function tap(i){assert.equal(grid.children[i].disabled,false);grid.children[i].emit('click')}
 // Complete a correct pair, a wrong pair, and another correct pair without
 // advancing the animation clock at all.
 first.forEach(tap);
 assert.equal(JSON.parse(storage.get(key)).state.matched.length,2);
 tap(wrongA[0]);tap(wrongB[0]);assert.equal(number.textContent,'8');
 assert.equal(grid.children[wrongA[0]].disabled,true);assert.equal(grid.children[wrongB[0]].disabled,true);
 second.forEach(tap);assert.equal(JSON.parse(storage.get(key)).state.matched.length,4);
 assert.ok(grid.children[wrongA[0]].classList.contains('is-open'));
 advance(400);assert.ok(grid.children[first[0]].classList.contains('is-match-flash'));assert.ok(grid.children[second[0]].classList.contains('is-match-flash'));
 advance(1050);assert.equal(grid.children[wrongA[0]].disabled,false);assert.equal(grid.children[wrongA[0]].classList.contains('is-open'),false);
 a.game.destroy();const b=open(),grid2=b.content.querySelector('.arc-memory-grid');
 assert.equal(grid2.children.filter(c=>c.classList.contains('is-open')).length,4);assert.equal(b.content.querySelector('.arc-memory-stage').dataset.phase,'waiting');
 advance(180);assert.ok(grid2.children.every(c=>c.classList.contains('is-open')&&c.disabled));assert.equal(b.content.querySelector('.arc-memory-preview-text').textContent,'Tempo per ripassare');
 advance(3000+400);assert.equal(grid2.children.filter(c=>c.classList.contains('is-open')).length,4);assert.equal(b.content.querySelector('.arc-memory-stage').dataset.phase,'play');assert.equal(JSON.parse(storage.get(key)).state.mistakes,1);
 const modes=b.content.querySelector('.arc-memory-mode-switch').children,panel=b.content.querySelector('.arc-memory-panel'),timeKey=key+'_time';
 modes[1].emit('click');assert.equal(panel.dataset.slide,'exit-left');advance(240);assert.equal(panel.dataset.slide,'enter-right');advance(260+180+3000+400);
 assert.equal(JSON.parse(storage.get(timeKey)).state.mode,'time');assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,45000);const timed=b.content.querySelector('.arc-memory-remaining');assert.equal(timed.children[0].textContent,'Tempo rimasto');assert.equal(timed.children[1].textContent,'0:45');assert.equal(timed.dataset.urgent,'false');
 advance(1200);
 document.hidden=true;document.emit('visibilitychange');assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,43800);advance(15000);
 document.hidden=false;document.emit('visibilitychange');advance(180);assert.ok(grid2.children.every(c=>c.classList.contains('is-open')&&c.disabled));
 advance(3000+400);assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,43800);assert.equal(timed.children[1].textContent,'0:44');modes[0].emit('click');assert.equal(panel.dataset.slide,'exit-right');advance(240);assert.equal(panel.dataset.slide,'enter-left');advance(260);
 assert.equal(JSON.parse(storage.get(key)).state.matched.length,4);assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,43800);
 modes[1].emit('click');advance(500+180+3000+400);assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,43800);advance(33800);assert.equal(timed.children[1].textContent,'0:10');assert.equal(timed.dataset.urgent,'true');assert.equal(timed.dataset.ticking,'true');advance(10000);assert.equal(timed.children[1].textContent,'0:00');assert.equal(timed.dataset.ticking,'false');assert.equal(JSON.parse(storage.get(timeKey)).state.ended,true);advance(3000);assert.equal(JSON.parse(storage.get(timeKey)).state.level,1);
 b.game.destroy();storage.set(key+'_mode','errors');
 const end=X.newMemory(3,()=>.4);const last=end.cards.findIndex((v,i)=>i>0&&v===end.cards[0]);end.previewed=true;end.matched=Array.from({length:12},(_,i)=>i).filter(i=>i!==0&&i!==last);
 storage.set(key,JSON.stringify({state:end,best:2}));
 const c=open(),grid3=c.content.querySelector('.arc-memory-grid'),win=c.content.querySelector('.arc-memory-win');advance(180+X.memoryDifficulty(3).previewMs+400);grid3.children[0].emit('click');grid3.children[last].emit('click');
 assert.equal(record,3);assert.equal(win.hidden,true);advance(400);assert.equal(win.hidden,false);assert.equal(c.content.querySelector('.arc-memory-win-title').textContent,'Livello 3 completato!');assert.equal(grid3.children.length,12);
 advance(1100);assert.equal(win.dataset.motion,'out');assert.equal(grid3.dataset.levelTransition,'exit');advance(260);assert.equal(win.hidden,true);assert.equal(grid3.children.length,16);assert.equal(grid3.dataset.levelTransition,'enter');advance(260+180);
 assert.ok(grid3.children.every(card=>card.classList.contains('is-open')&&card.disabled));assert.equal(JSON.parse(storage.get(key)).state.limit,10);c.game.destroy();
 // A timed level's clock stays frozen while its success animation runs,
 // then the new deck receives the freshly calculated time.
 const timedEnd=X.newMemory(4,()=>.4,'time'),lastTimed=timedEnd.cards.findIndex((v,i)=>i>0&&v===timedEnd.cards[0]);timedEnd.previewed=true;timedEnd.remainingMs=12345;timedEnd.matched=Array.from({length:16},(_,i)=>i).filter(i=>i!==0&&i!==lastTimed);
 storage.set(key+'_mode','time');storage.set(timeKey,JSON.stringify({state:timedEnd,best:3}));const d=open(),grid4=d.content.querySelector('.arc-memory-grid');advance(180+X.memoryDifficulty(4).previewMs+400);
 grid4.children[0].emit('click');grid4.children[lastTimed].emit('click');advance(1000);
 assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,12345);assert.equal(d.content.querySelector('.arc-memory-win').hidden,false);advance(760);
 assert.equal(JSON.parse(storage.get(timeKey)).state.level,5);assert.equal(JSON.parse(storage.get(timeKey)).state.remainingMs,57000);d.game.destroy();
 // The final planned difficulty is not a hard end: level 301 is playable.
 const final=X.newMemory(300,()=>.4,'time'),lastFinal=final.cards.findIndex((v,i)=>i>0&&v===final.cards[0]);final.previewed=true;final.matched=Array.from({length:42},(_,i)=>i).filter(i=>i!==0&&i!==lastFinal);
 storage.set(timeKey,JSON.stringify({state:final,best:299}));const e=open(),grid5=e.content.querySelector('.arc-memory-grid');advance(180+X.memoryDifficulty(300).previewMs+400);grid5.children[0].emit('click');grid5.children[lastFinal].emit('click');advance(400);
 assert.equal(e.content.querySelector('.arc-memory-win-title').textContent,'300 livelli completati!');advance(1100+260);assert.equal(JSON.parse(storage.get(timeKey)).state.level,301);assert.equal(grid5.children.length,42);e.game.destroy();assert.equal(timers.size,0);
 // Campaign picker: only completed levels and the next one, separate mode saves.
 record=0;storage.set(key+'_mode','errors');
 const frontier=X.newMemory(50,()=>.35,'errors');frontier.previewed=true;frontier.matched=[0,frontier.cards.findIndex((v,i)=>i>0&&v===frontier.cards[0])];frontier.mistakes=2;
 storage.set(key,JSON.stringify({state:frontier,best:49}));storage.set(timeKey,JSON.stringify({state:X.newMemory(3,()=>.4,'time'),best:2}));
 const f=open(),pick=()=>f.content.querySelector('.arc-level-open').emit('click'),tiles=()=>f.content.querySelectorAll('.arc-level-tile');
 pick();assert.equal(tiles().length,300);assert.equal(tiles()[48].dataset.status,'done');assert.equal(tiles()[49].dataset.status,'available');assert.equal(tiles()[50].disabled,true);assert.equal(tiles()[51].disabled,true);
 tiles()[51].emit('click');assert.equal(JSON.parse(storage.get(key)).state.level,50);
 tiles()[0].emit('click');assert.equal(JSON.parse(storage.get(key)).state.level,1);assert.equal(JSON.parse(storage.get(key)).best,49);assert.equal(JSON.parse(storage.get(key)).parked.level,50);
 f.game.destroy();record=0;const g=open();g.content.querySelector('.arc-level-open').emit('click');g.content.querySelectorAll('.arc-level-tile')[49].emit('click');
 let restored=JSON.parse(storage.get(key));assert.equal(restored.state.level,50);assert.deepEqual(restored.state.matched,[...frontier.matched]);assert.equal(restored.state.mistakes,2);assert.equal(restored.best,49);
 // Complete a replay; it returns to the parked frontier without raising the record.
 g.content.querySelector('.arc-level-open').emit('click');g.content.querySelectorAll('.arc-level-tile')[0].emit('click');advance(180+3000+400);
 const rg=g.content.querySelector('.arc-memory-grid'),rc=JSON.parse(storage.get(key)).state.cards;
 for(const v of new Set(rc)){const indices=rc.map((x,i)=>x===v?i:-1).filter(i=>i>=0);indices.forEach(i=>rg.children[i].emit('click'))}
 advance(400+1100+260);restored=JSON.parse(storage.get(key));assert.equal(restored.state.level,50);assert.equal(restored.best,49);assert.equal(restored.state.mistakes,2);
 // The real record API is per mode; this test's legacy mock has one shared value.
 record=0;g.content.querySelector('.arc-memory-mode-switch').children[1].emit('click');advance(500);record=0;
 g.content.querySelector('.arc-level-open').emit('click');const timeTiles=g.content.querySelectorAll('.arc-level-tile');assert.equal(timeTiles[2].dataset.status,'available');assert.equal(timeTiles[3].disabled,true);assert.equal(timeTiles[49].disabled,true);
 // Both QA buttons intentionally bypass locks only in a disposable session.
 const trials=g.content.querySelectorAll('.arc-level-trial');assert.deepEqual(trials.map(b=>b.dataset.level),['150','300']);
 const oldTime=JSON.parse(storage.get(timeKey));trials[0].emit('click');assert.equal(g.content.querySelector('.arc-level-current').textContent,'Prova · Livello 150');
 assert.equal(g.content.querySelector('.arc-memory-grid').children.length,X.memoryDifficulty(150).pairs*2);assert.deepEqual(JSON.parse(storage.get(timeKey)),oldTime);
 g.content.querySelector('.arc-level-exit').emit('click');assert.equal(g.content.querySelector('.arc-memory-grid').children.length,oldTime.state.cards.length);
 g.content.querySelector('.arc-level-open').emit('click');g.content.querySelectorAll('.arc-level-trial')[1].emit('click');
 advance(180);const trialGrid=g.content.querySelector('.arc-memory-grid'),trialNames=trialGrid.children.map(b=>b.attributes['aria-label']);
 assert.equal(trialNames.length,42);advance(3000+400);
 for(const name of new Set(trialNames))trialNames.forEach((v,i)=>{if(v===name)trialGrid.children[i].emit('click')});
 advance(400);assert.equal(g.content.querySelector('.arc-memory-win-next').textContent,'Fine della prova · Ritorno alla partita');assert.equal(JSON.parse(storage.get(timeKey)).best,2);
 advance(1100+260);assert.equal(JSON.parse(storage.get(timeKey)).state.level,3);assert.ok(record<=2);
 g.content.querySelector('.arc-level-open').emit('click');assert.equal(g.content.querySelectorAll('.arc-level-tile')[299].disabled,true);
 g.content.querySelectorAll('.arc-level-trial')[1].emit('click');g.game.destroy();assert.equal(JSON.parse(storage.get(timeKey)).state.level,3);assert.equal(timers.size,0);
});

test('Frutti mobile: i movimenti touch vengono accorpati e i fotogrammi fermi non ridisegnati',()=>{
 const window=new Target(),document=new Target(),storage=new Map(),slides=[];document.body=new Element('body');document.hidden=false;window.matchMedia=()=>({matches:false});
 class Canvas extends Element{
  constructor(){super('canvas');this.clears=0;const grad=()=>({addColorStop(){}});this.context=new Proxy({globalAlpha:1,clearRect:()=>this.clears++,createRadialGradient:grad,createLinearGradient:grad},{get:(target,key)=>key in target?target[key]:()=>{}})}
  getContext(){return this.context}
  animate(frames,options){const animation={frames,options,cancel(){this.cancelled=true}};slides.push(animation);return animation}
 }
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);
 let raf=null,clean=null,now=100,timerId=0;const timers=new Map(),reports=[];
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:fn=>{raf=fn;return 1},cancelAnimationFrame(){raf=null},setTimeout:fn=>{timers.set(++timerId,fn);return timerId},clearTimeout:id=>timers.delete(id),performance};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arcade-extra.js'),'utf8'),context);
 const board=new Element('div'),controls=new Element('div');
 context.EmmaArcadeExtra.mount({game:{id:'frutti-mici',title:'Frutti'},board,controls,update:(value,record,id)=>reports.push({value,record,id}),setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});
 const canvas=board.querySelector('.arc-extra-canvas');
 const tick=()=>{now+=16.7;const fn=raf;raf=null;fn(now)};
 const initial=canvas.clears;for(let i=0;i<5;i++)tick();assert.equal(canvas.clears,initial);
 const event=x=>({pointerId:1,clientX:x,isPrimary:true,button:0,preventDefault(){}});
 canvas.emit('pointerdown',event(100));for(let i=0;i<15;i++)canvas.emit('pointermove',event(100+i*3));
 assert.equal(canvas.clears,initial);tick();assert.equal(canvas.clears,initial+1);
 canvas.emit('pointerup',event(155));tick();assert.equal(canvas.clears,initial+2);
 assert.equal(JSON.parse(storage.get('emmaExtraRound_v1_frutti-mici_anteprima')).state.balls.length,1);
 // Switch worlds without discarding the fruit round, then trigger the final sweet.
 const modeButtons=controls.querySelectorAll('.arc-fusion-mode');
 assert.equal(modeButtons.length,4);assert.ok(modeButtons.every(b=>!b.disabled));
 const sweets=context.EmmaArcadeExtra.newFruit(()=>0,'sweets');sweets.score=200;sweets.balls=[{kind:19,x:160,y:240,vx:0,vy:0,age:0},{kind:19,x:160,y:240,vx:0,vy:0,age:0}];
 const sweetKey='emmaExtraRound_v1_frutti-mici_anteprima_sweets';
 storage.set(sweetKey,JSON.stringify({state:sweets,best:200}));
 modeButtons[1].emit('click');assert.equal(modeButtons[1].attributes['aria-pressed'],'true');
 assert.equal(slides[0].frames[1].transform,'translateX(-100%)');assert.equal(slides[1].frames[0].transform,'translateX(100%)');assert.ok(board.querySelector('.arc-fusion-slide-old'));slides[1].onfinish();assert.equal(board.querySelector('.arc-fusion-slide-old'),null);tick();
 const won=JSON.parse(storage.get(sweetKey));assert.equal(won.state.won,true);assert.equal(won.state.score,300);assert.equal(won.best,300);
 assert.ok(reports.some(r=>r.id==='dolci-mici'&&r.value===300&&r.record));
 assert.equal(timers.size,1);const [id,fn]=[...timers][0];timers.delete(id);fn();
 const reset=JSON.parse(storage.get(sweetKey));assert.equal(reset.state.score,0);assert.equal(reset.state.balls.length,0);assert.equal(reset.best,300);
 modeButtons[2].emit('click');assert.equal(JSON.parse(storage.get('emmaExtraRound_v1_frutti-mici_anteprima_animals')).state.theme,'animals');
 modeButtons[3].emit('click');assert.equal(JSON.parse(storage.get('emmaExtraRound_v1_frutti-mici_anteprima_space')).state.theme,'space');
 modeButtons[0].emit('click');assert.equal(JSON.parse(storage.get('emmaExtraRound_v1_frutti-mici_anteprima')).state.balls.length,1);
 assert.equal(slides.at(-2).frames[1].transform,'translateX(100%)');assert.equal(slides.at(-1).frames[0].transform,'translateX(-100%)');assert.equal(board.querySelectorAll('.arc-fusion-slide-old').length,1);
 clean();
});

test('Colori: travaso animato, mosse illegali, undo persistente e nuovo livello',()=>{
 const window=new Target(),document=new Target(),storage=new Map();document.body=new Element('body');document.hidden=false;let reduced=false;window.matchMedia=()=>({matches:reduced});
 class Canvas extends Element{
  constructor(){super('canvas');this.clears=0;const grad=()=>({addColorStop(){}});this.context=new Proxy({clearRect:()=>this.clears++,createLinearGradient:grad},{get:(target,key)=>key in target?target[key]:()=>{}})}
  getContext(){return this.context}
 }
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);
 let raf=null,clean=null,now=0,timerId=0;const timers=new Map(),reports=[];
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:fn=>{raf=fn;return 1},cancelAnimationFrame(){raf=null},setTimeout:fn=>{timers.set(++timerId,fn);return timerId},clearTimeout:id=>timers.delete(id),performance};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arcade-extra.js'),'utf8'),context);
 const key='emmaExtraRound_v1_colori-mici_anteprima',X=context.EmmaArcadeExtra;
 const data=()=>JSON.parse(storage.get(key)),set=(tubes,level=1)=>{const s=X.newColors(level,()=>.46);s.tubes=tubes;s.initial=tubes.map(t=>t.slice());s.moves=0;storage.set(key,JSON.stringify({state:s,best:level-1}))};
 const open=()=>{const board=new Element('div'),controls=new Element('div');X.mount({game:{id:'colori-mici',title:'Colori'},board,controls,update:(value,record)=>reports.push({value,record}),setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});return {board,controls,tubes:()=>board.querySelectorAll('.arc-tube'),undo:()=>controls.querySelectorAll('.arc-secondary')[0],retry:()=>controls.querySelectorAll('.arc-secondary')[1]}};
 const tick=(dt=16)=>{now+=dt;const fn=raf;raf=null;fn?.(now)};
 const timer=()=>{const [id,fn]=[...timers][0];timers.delete(id);fn()};
 const initial=[[0,1,1,2],[2,2,0,1],[0,2,1,0],[],[]];set(initial);let a=open();
 a.tubes()[0].emit('click');assert.equal(a.tubes()[0].attributes['aria-pressed'],'true');assert.ok(a.tubes()[3].classList.contains('is-target'));
 a.tubes()[1].emit('click');assert.equal(data().state.moves,0);assert.equal(a.tubes()[0].attributes['aria-pressed'],'true');
 a.tubes()[3].emit('click');assert.equal(data().state.moves,1);assert.deepEqual(data().state.tubes[3],[2]);assert.ok(a.tubes().every(t=>t.disabled));assert.equal(a.board.querySelector('.arc-colors-pour').hidden,false);assert.equal(a.undo().disabled,true);
 a.tubes()[2].emit('click');assert.equal(data().state.moves,1);
 tick();tick(410);assert.ok(a.board.querySelector('.arc-colors-pour').clears>0);tick(420);
 assert.equal(a.board.querySelector('.arc-colors-pour').hidden,true);assert.ok(a.tubes().every(t=>!t.disabled));assert.equal(a.undo().disabled,false);
 clean();a=open();assert.equal(a.undo().disabled,false);a.undo().emit('click');assert.deepEqual(data().state.tubes,initial);assert.equal(data().state.moves,0);
 a.tubes()[0].emit('click');a.tubes()[3].emit('click');clean();assert.equal(raf,null);a=open();assert.equal(data().state.moves,1);a.retry().emit('click');assert.deepEqual(data().state.tubes,initial);assert.equal(a.undo().disabled,true);clean();
 // A final legal transfer completes the level and records it before the animation.
 set([[0,0,0],[0],[1,1,1,1],[2,2,2,2],[]],4);a=open();a.tubes()[1].emit('click');a.tubes()[0].emit('click');assert.equal(data().best,4);assert.ok(reports.some(r=>r.value===4&&r.record));
 tick();tick(810);assert.equal(a.board.querySelector('.arc-colors-win').hidden,false);timer();timer();assert.equal(data().state.level,5);assert.equal(data().state.score,4);assert.equal(a.board.querySelector('.arc-colors-win').hidden,true);clean();
 reduced=true;set(initial);a=open();a.tubes()[0].emit('click');a.tubes()[3].emit('click');assert.equal(raf,null);assert.equal(a.board.querySelector('.arc-colors-pour').hidden,true);assert.equal(data().state.moves,1);clean();
 // Last campaign puzzle: 12 tubes, preserved record and seamless expert continuation.
 const expert=[[0,0,0],[0],...Array.from({length:9},(_,i)=>Array(4).fill(i+1)),[]];
 set(expert,300);a=open();assert.equal(a.tubes().length,12);a.tubes()[1].emit('click');a.tubes()[0].emit('click');
 assert.equal(data().best,300);assert.equal(a.board.querySelector('.arc-colors-win-title').textContent,'300 livelli completati!');
 timer();timer();assert.equal(data().state.level,301);assert.equal(data().state.score,300);assert.equal(data().best,300);
 assert.equal(a.tubes().length,12);assert.ok(X.colorsDifficulty(data().state.tubes).minimumMoves>=24);
 clean();a=open();assert.equal(data().state.level,301);assert.equal(a.tubes().length,12);clean();
 // Replay a solved level without losing the exact paused puzzle and undo history.
 const current=X.newColors(50,()=>.4);X.colorsMove(current,...current.solution[0]);current.history=[current.initial.map(t=>t.slice())];
 storage.set(key,JSON.stringify({state:current,best:49}));a=open();
 a.board.querySelector('.arc-level-open').emit('click');let levels=a.board.querySelectorAll('.arc-level-tile');assert.equal(levels.length,300);
 assert.equal(levels[48].dataset.status,'done');assert.equal(levels[49].dataset.status,'available');assert.equal(levels[50].disabled,true);
 levels[51].emit('click');assert.equal(data().state.level,50);levels[0].emit('click');assert.equal(data().state.level,1);assert.equal(data().best,49);assert.equal(data().parked.moves,1);
 clean();a=open();a.board.querySelector('.arc-level-open').emit('click');a.board.querySelectorAll('.arc-level-tile')[49].emit('click');
 assert.equal(data().state.level,50);assert.equal(data().state.moves,1);assert.deepEqual(data().state.tubes,JSON.parse(JSON.stringify(current.tubes)));assert.equal(a.undo().disabled,false);
 a.board.querySelector('.arc-level-open').emit('click');a.board.querySelectorAll('.arc-level-tile')[0].emit('click');
 const solution=data().state.solution;for(const [from,to] of solution){a.tubes()[from].emit('click');a.tubes()[to].emit('click')}
 assert.equal(data().best,49);timer();timer();assert.equal(data().state.level,50);assert.equal(data().state.moves,1);assert.equal(data().best,49);clean();
 a=open();const original=JSON.stringify(data()),beforeReports=reports.length;
 a.board.querySelector('.arc-level-open').emit('click');const demo=a.board.querySelectorAll('.arc-level-trial');assert.equal(demo.length,2);
 demo[0].emit('click');assert.equal(a.board.querySelector('.arc-level-current').textContent,'Prova · Livello 150');assert.equal(a.tubes().length,X.newColors(150).tubes.length);
 a.board.querySelector('.arc-level-exit').emit('click');assert.equal(JSON.stringify(data()),original);
 a.board.querySelector('.arc-level-open').emit('click');a.board.querySelectorAll('.arc-level-trial')[1].emit('click');
 assert.equal(a.tubes().length,12);assert.equal(JSON.stringify(data()),original);
 for(const [from,to] of X.newColors(300).solution){a.tubes()[from].emit('click');a.tubes()[to].emit('click')}
 assert.equal(JSON.stringify(data()),original);assert.ok(reports.slice(beforeReports).every(r=>!r.record||r.value<=49));
 timer();timer();assert.equal(data().state.level,50);assert.equal(data().best,49);assert.equal(data().state.moves,1);
 a.board.querySelector('.arc-level-open').emit('click');assert.equal(a.board.querySelectorAll('.arc-level-tile')[299].disabled,true);
 a.board.querySelectorAll('.arc-level-trial')[1].emit('click');clean();a=open();assert.equal(data().state.level,50);assert.equal(data().state.moves,1);clean();
});

test('Frecce: dieci gioco, tap, vite, pinch, reset zoom e prove senza record',()=>{
 const A=require('../js/emma-arrows.js'),window=new Target(),document=new Target(),storage=new Map(),reports=[],records=[];
 document.body=new Element('body');document.hidden=false;window.matchMedia=()=>({matches:true});
 class Canvas extends Element{constructor(){super('canvas');const grad=()=>({addColorStop(){}});this.context=new Proxy({createLinearGradient:grad},{get:(t,k)=>k in t?t[k]:()=>{}})}getContext(){return this.context}}
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);
 let clean;const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout,clearTimeout,performance};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arrows.js'),'utf8'),context);
 const key='emmaArrowsRound_v1_anteprima',read=()=>JSON.parse(storage.get(key)),open=()=>{const board=new Element('div'),controls=new Element('div');context.EmmaArrows.mount({board,controls,update:(value,record)=>reports.push({value,record}),saveBest:n=>records.push(n),setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});return {board,controls,canvas:board.querySelector('.arc-arrows-canvas')}};
 let a=open(),s=A.newRound(1);
 const pointer=(x,y,id=1)=>({pointerId:id,clientX:20+x*350/360,clientY:100+y*350/384,pointerType:'touch',button:0,preventDefault(){}});
 const tapPath=(p,size)=>{const v=A.view(size),[x,y]=p.points[0],ev=pointer(v.x+x*v.scale,v.y+y*v.scale);a.canvas.emit('pointerdown',ev);a.canvas.emit('pointerup',ev)};
 assert.equal(a.board.querySelectorAll('.arc-arrows-heart').length,3);assert.equal(a.board.querySelector('.arc-arrows-reset').hidden,true);
 a.canvas.emit('pointerdown',pointer(130,150,1));a.canvas.emit('pointerdown',pointer(220,150,2));a.canvas.emit('pointermove',pointer(290,150,2));a.canvas.emit('pointerup',pointer(290,150,2));a.canvas.emit('pointerup',pointer(130,150,1));
 assert.equal(a.board.querySelector('.arc-arrows-reset').hidden,false);assert.equal(read().state.remaining.length,s.paths.length);assert.equal(read().state.lives,3);
 a.board.querySelector('.arc-arrows-reset').emit('click');assert.equal(a.board.querySelector('.arc-arrows-reset').hidden,true);
 const blocked=s.remaining.find(id=>A.blockers(s,id).length);tapPath(s.paths[blocked],s.size);assert.equal(read().state.lives,2);assert.equal(read().state.remaining.length,s.paths.length);
 const old=JSON.stringify(read());
 a.board.querySelector('.arc-level-open').emit('click');assert.equal(a.board.querySelectorAll('.arc-level-tile').length,50);assert.equal(a.board.querySelectorAll('.arc-level-tile')[1].disabled,true);
 a.board.querySelectorAll('.arc-level-trial')[1].emit('click');assert.equal(a.board.querySelector('.arc-level-current').textContent,'Prova · Livello 1000');const count1000=A.newRound(1000).paths.length;assert.equal(a.board.querySelector('.arc-arrows-left').textContent,count1000+' / '+count1000);assert.equal(JSON.stringify(read()),old);
 a.board.querySelector('.arc-arrows-zoom-btn').emit('click');assert.equal(a.board.querySelector('.arc-arrows-reset').hidden,false);
 a.board.querySelector('.arc-level-exit').emit('click');assert.equal(JSON.stringify(read()),old);
 for(const id of s.solution)tapPath(s.paths[id],s.size);
 assert.equal(read().best,1);assert.equal(read().state.remaining.length,0);assert.deepEqual(records,[1]);
 const done=a.board.querySelector('.arc-arrows-overlay');assert.equal(done.hidden,false);done.querySelector('.arc-level-open').emit('click');assert.equal(read().state.level,2);assert.equal(read().state.lives,3);
 a.board.querySelector('.arc-level-open').emit('click');assert.equal(a.board.querySelectorAll('.arc-level-tile')[0].dataset.status,'done');assert.equal(a.board.querySelectorAll('.arc-level-tile')[2].disabled,true);
 a.board.querySelectorAll('.arc-level-trial')[0].emit('click');clean();a=open();assert.equal(read().state.level,2);assert.equal(read().best,1);
 a.board.querySelector('.arc-level-open').emit('click');a.board.querySelectorAll('.arc-level-trial')[0].emit('click');const demo=A.newRound(500);
 for(const id of demo.solution)tapPath(demo.paths[id],demo.size);
 assert.equal(a.board.querySelector('.arc-arrows-result').textContent,'Prova completata');assert.equal(read().best,1);assert.equal(read().state.level,2);assert.deepEqual(records,[1,1]);
 a.board.querySelector('.arc-arrows-overlay').querySelector('.arc-level-open').emit('click');assert.equal(read().state.level,2);clean();
});

test('Frecce: l’animazione percorre la distanza reale, perde la vita al contatto e torna indietro',()=>{
 const A=require('../js/emma-arrows.js'),window=new Target(),document=new Target(),storage=new Map();document.body=new Element('body');document.hidden=false;window.matchMedia=()=>({matches:false});
 class Canvas extends Element{constructor(){super('canvas');this.strokes=[];const q={beginPath(){},moveTo(x,y){q.start=[x,y]},stroke:()=>this.strokes.push({start:q.start.slice(),color:q.strokeStyle}),clearRect:()=>{this.strokes=[]}};this.context=new Proxy(q,{get:(t,k)=>k in t?t[k]:()=>{}})}getContext(){return this.context}}
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);let raf,clean;
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:fn=>{raf=fn;return 1},cancelAnimationFrame(){raf=null},setTimeout,clearTimeout,performance};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arrows.js'),'utf8'),context);
 const s=A.newRound(1),key='emmaArrowsRound_v1_anteprima',id=s.remaining.find(i=>A.blockers(s,i).length),v=A.view(s.size),motion=A.collisionMotion(A.traceEscape(s,id).contact,v.scale),[x,y]=s.paths[id].points[0];
 const board=new Element('div'),controls=new Element('div');context.EmmaArrows.mount({board,controls,update(){},setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});
 const canvas=board.querySelector('.arc-arrows-canvas'),motionCanvas=board.querySelector('.arc-arrows-motion-canvas'),hearts=board.querySelector('.arc-arrows-hearts'),ev={pointerId:1,clientX:20+(v.x+x*v.scale)*350/360,clientY:100+(v.y+y*v.scale)*350/384,pointerType:'touch',button:0,preventDefault(){}};
 const tick=t=>{const f=raf;raf=null;f(t)};
 canvas.emit('pointerdown',ev);canvas.emit('pointerup',ev);assert.equal(hearts.attributes['aria-label'],'3 vite rimaste');
 tick(0);const initial=motionCanvas.strokes.at(-1);tick(motion.forward/2);assert.notDeepEqual(motionCanvas.strokes.at(-1).start,initial.start);assert.equal(motionCanvas.strokes.at(-1).color,initial.color);
 tick(motion.forward);assert.equal(motionCanvas.strokes.at(-1).color,'#d84962');assert.equal(hearts.attributes['aria-label'],'2 vite rimaste');const lifeFx=board.querySelector('.arc-arrows-life-fx');assert.equal(lifeFx.hidden,false);assert.equal(lifeFx.querySelectorAll('.arc-arrows-particle').length,12);assert.equal(lifeFx.querySelectorAll('.arc-arrows-life-half').length,2);assert.ok(lifeFx.querySelector('.arc-arrows-life-orbit'));assert.ok(hearts.children[2].classList.contains('is-draining'));
 tick(motion.forward+motion.hold+motion.back/2);assert.equal(motionCanvas.strokes.at(-1).color,'#d84962');
 tick(motion.duration);assert.equal(raf,null);assert.ok(motionCanvas.strokes.every(x=>x.color!=='#d84962'));const saved=JSON.parse(storage.get(key));assert.equal(saved.state.lives,2);assert.equal(saved.state.remaining.length,s.paths.length);clean();
});

test('Frecce: tocchi rapidi concorrenti, un solo RAF, campo statico non ridisegnato e nessuna vita duplicata',()=>{
 const A=require('../js/emma-arrows.js'),window=new Target(),document=new Target(),storage=new Map(),records=[];document.body=new Element('body');document.hidden=false;window.matchMedia=()=>({matches:false});
 class Canvas extends Element{constructor(){super('canvas');this.clears=0;this.strokes=0;this.context=new Proxy({clearRect:()=>{this.clears++;this.strokes=0},stroke:()=>this.strokes++},{get:(t,k)=>k in t?t[k]:()=>{}})}getContext(){return this.context}}
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);let raf=null,clean=null,scheduled=0;
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:fn=>{assert.equal(raf,null,'only one frame may be pending');raf=fn;scheduled++;return scheduled},cancelAnimationFrame(){raf=null},setTimeout,clearTimeout,performance};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arrows.js'),'utf8'),context);
 const key='emmaArrowsRound_v1_anteprima',read=()=>JSON.parse(storage.get(key)),open=()=>{const board=new Element('div'),controls=new Element('div');context.EmmaArrows.mount({board,controls,update(){},saveBest:n=>records.push(n),setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});return {board,canvas:board.querySelector('.arc-arrows-canvas'),motion:board.querySelector('.arc-arrows-motion-canvas'),overlay:board.querySelector('.arc-arrows-overlay'),hearts:board.querySelector('.arc-arrows-hearts')}};
 let a=open(),s=A.newRound(1);
 const tap=id=>{const v=A.view(s.size),[x,y]=s.paths[id].points[0],ev={pointerId:1,clientX:20+(v.x+x*v.scale)*350/360,clientY:100+(v.y+y*v.scale)*350/384,pointerType:'touch',button:0,preventDefault(){}};a.canvas.emit('pointerdown',ev);a.canvas.emit('pointerup',ev)};
 const tick=t=>{assert.ok(raf);const fn=raf;raf=null;fn(t)};
 for(const id of s.solution.slice(0,3))tap(id);
 assert.equal(read().state.remaining.length,s.paths.length-3);assert.equal(scheduled,1);
 tick(0);assert.equal(a.motion.strokes,3);const staticClears=a.canvas.clears;
 tick(80);assert.equal(a.motion.strokes,3);assert.equal(a.canvas.clears,staticClears);
 for(const id of s.solution.slice(3))tap(id);
 assert.equal(read().state.remaining.length,0);assert.equal(read().best,1);assert.deepEqual(records,[1]);assert.equal(a.overlay.hidden,true);
 tick(100);assert.equal(a.motion.strokes,s.paths.length);assert.equal(a.canvas.clears,staticClears+1);
 tick(440);assert.equal(a.motion.strokes,s.paths.length-3);assert.equal(a.canvas.clears,staticClears+1);assert.equal(a.overlay.hidden,true);
 tick(540);assert.equal(a.motion.strokes,0);assert.equal(a.overlay.hidden,false);assert.equal(raf,null);clean();
 storage.clear();a=open();s=A.newRound(1);
 const blocked=s.remaining.filter(id=>A.blockers(s,id).length),first=blocked[0];
 tap(first);tap(first);tap(first);assert.equal(read().state.lives,2);assert.equal(a.hearts.attributes['aria-label'],'3 vite rimaste');
 tap(blocked[1]);tap(s.solution[0]);tap(blocked[2]);assert.equal(read().state.remaining.length,s.paths.length-1);assert.equal(read().state.lives,0);
 tick(0);assert.equal(a.motion.strokes,4);assert.equal(a.overlay.hidden,true);tick(1000);assert.equal(a.motion.strokes,0);assert.equal(a.hearts.attributes['aria-label'],'0 vite rimaste');assert.equal(a.overlay.hidden,false);assert.equal(a.overlay.dataset.result,'lost');assert.ok(a.overlay.querySelector('.arc-arrows-result-medal'));assert.equal(a.overlay.querySelectorAll('.arc-arrows-particle').length,12);assert.equal(a.board.querySelector('.arc-arrows-life-fx').hidden,true);assert.equal(read().state.remaining.length,s.paths.length-1);assert.equal(raf,null);a.overlay.querySelector('.arc-level-open').emit('click');assert.equal(a.overlay.hidden,true);assert.equal(a.hearts.attributes['aria-label'],'3 vite rimaste');clean();
});

test('Frecce: colori neri iniziali, sblocco autentico, mix e scelta persistente',()=>{
 const A=require('../js/emma-arrows.js'),window=new Target(),document=new Target(),storage=new Map(),records=[];
 document.body=new Element('body');document.hidden=false;window.matchMedia=()=>({matches:true});
 class Canvas extends Element{constructor(){super('canvas');this.strokes=[];const q={stroke:()=>this.strokes.push(q.strokeStyle),clearRect:()=>{this.strokes=[]}};this.context=new Proxy(q,{get:(t,k)=>k in t?t[k]:()=>{}})}getContext(){return this.context}}
 document.createElement=tag=>tag==='canvas'?new Canvas():new Element(tag);let clean;
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout,clearTimeout,performance};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-arrows.js'),'utf8'),context);
 const key='emmaArrowsRound_v1_anteprima',s=A.newRound(10);storage.set(key,JSON.stringify({state:A.serialize(s),best:9,replay:false,parked:null}));
 const open=()=>{const board=new Element('div'),controls=new Element('div');context.EmmaArrows.mount({board,controls,update(){},saveBest:n=>records.push(n),setMessage(){},listen:(target,name,fn)=>target.addEventListener(name,fn),onCleanup:fn=>clean=fn});return {board,controls,canvas:board.querySelector('.arc-arrows-canvas'),tab:controls.querySelector('.arc-arrows-style-open'),choice:id=>controls.querySelectorAll('.arc-arrows-style-choice').find(e=>e.dataset.style===id)}};
 let a=open();assert.deepEqual([...new Set(a.canvas.strokes)],['#101216']);
 a.tab.emit('click');assert.equal(a.choice('mix').disabled,true);a.choice('mix').emit('click');assert.equal(storage.has(key+'_appearance'),false);
 const v=A.view(s.size);for(const id of s.solution){const [x,y]=s.paths[id].points[0],ev={pointerId:1,clientX:20+(v.x+x*v.scale)*350/360,clientY:100+(v.y+y*v.scale)*350/384,pointerType:'touch',button:0,preventDefault(){}};a.canvas.emit('pointerdown',ev);a.canvas.emit('pointerup',ev)}
 assert.equal(JSON.parse(storage.get(key)).best,10);
 const overlay=a.board.querySelector('.arc-arrows-overlay');assert.match(overlay.querySelector('.arc-arrows-unlock-reward').textContent,/Blu oceano.*Colori misti/);
 overlay.querySelector('.arc-level-open').emit('click');a.tab.emit('click');assert.equal(a.choice('mix').disabled,false);assert.equal(a.choice('red').disabled,true);
 a.choice('mix').emit('click');assert.equal(JSON.parse(storage.get(key+'_appearance')).color,'mix');assert.deepEqual(new Set(a.canvas.strokes),new Set(['#101216','#225bb0']));clean();
 a=open();assert.deepEqual(new Set(a.canvas.strokes),new Set(['#101216','#225bb0']));assert.deepEqual(records,[9,10,10]);clean();
});

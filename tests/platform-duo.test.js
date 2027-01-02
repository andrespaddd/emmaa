const test=require('node:test'),assert=require('node:assert/strict'),E=require('../js/emma-coop-engine.js');
const game=E.ids[3],dt=1/60;
test('500 distinct courses, both bot roles can wait and finish without a lost life',()=>{
 const layouts=new Set();
 for(let level=1;level<=500;level++){
  const m=E.course(level);layouts.add(JSON.stringify(m.ground));
  for(let idle=0;idle<2;idle++){
   let s=E.initial(game,level);
   for(let f=0;f<12000&&!s.over&&s.level===level;f++){
    s.practicePilot=1-idle;
    const inputs=E.roles.map((_,i)=>idle===i&&f<240?{}:E.platformBot(s,i));
    const p=s.players[idle];
    if(f>=240&&!s.chamber&&p.ground&&m.gates.some((g,k)=>g.jump&&!s.secured[k]&&p.tile===g.index&&s.players[1-idle].tile===g.index)){
     inputs[idle]={action:'jump',held:true,seq:(idle?s.seqA:s.seqE)+1,dir:0};
    }
    s=E.step(s,{Emma:inputs[0],Andrea:inputs[1]},dt);
    assert.equal(s.lives,3,'fall at '+level);
   }
   assert.equal(s.level,Math.min(500,level+1),level+" "+m.route+" "+JSON.stringify(s.players));assert.equal(s.won,level===500);assert.equal(s.over,s.won);
  }
 }
 assert.equal(layouts.size,500);
});
test('switches require contact, unlocked portal requires entry and partner',()=>{
 const s=E.initial(game);s.players[1].x=244;s.players[1].y=125;s.players[1].ground=false;
 E.step(s,{},dt);assert(!s.switchA);
 Object.assign(s.players[1],{x:235,y:196,ground:true});s.players[0].x=92;E.step(s,{},dt);assert(s.switchE&&s.switchA);
 for(let n=0;n<31;n++){E.step(s,{},dt);assert.equal(E.lockedTile(s),1)}
 E.step(s,{},dt);assert.equal(E.lockedTile(s),-1);
 s.players[0].x=361;s.players[1].x=380;E.step(s,{},dt);assert(!s.players[0].finished&&s.players[1].finished);
 s.players[0].x=380;E.step(s,{},dt);assert(s.players.every(p=>p.finished));
 let next=s;for(let i=0;i<36;i++)next=E.step(next,{},dt);assert.equal(next.level,2);
});
test('short and long jump, missed heartbeat and retry isolation',()=>{
 const heights=[false,true].map(held=>{
  const s=E.initial(game);let min=196;
  for(let f=0;f<60;f++){E.step(s,{Emma:{action:'jump',seq:1,held}},dt);min=Math.min(min,s.players[0].y)}
  return min;
 });
 assert(heights[0]>heights[1]+15);
 const s=E.initial(game,3);s.players[0].y=250;s.players[0].checkpoint=3;s.lit[1]=true;
 const x=s.players[1].x;E.step(s,{},dt);assert.equal(s.lives,2);assert.equal(s.players[1].x,x);assert.equal(s.players[0].tile,3);assert(s.lit[1]);
 E.step(s,{Andrea:{action:'jump',seq:1,actionLevel:49}},dt);assert.equal(s.players[1].vy,0);
});
function mockRoom(animations=null,reduced=false){
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 let frame=null,time=0;
 const epoch=1740000000000,clock={now:()=>epoch+time};
 const gradient={addColorStop(){}},ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:String(k).includes('Gradient')?()=>gradient:()=>{}});
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.events={};this.hidden=false;this.disabled=false;this.textContent='';this.style={setProperty(){}};this.classList={toggle(){},contains(){return false}}}
  append(...els){for(const e of els){e.parentElement=this;this.children.push(e)}}
  insertBefore(el,anchor){el.parentElement=this;this.children.splice(this.children.indexOf(anchor),0,el)}
  replaceChildren(...els){this.children=[];this.append(...els)}
  setAttribute(){}
  addEventListener(type,fn){this.events[type]=fn}
  getContext(){return ctx}
  getBoundingClientRect(){return {left:0,top:0,width:400,height:400}}
  setPointerCapture(){}
  emit(k,event={}){return this.events[k]?.(event)}
 }
 if(animations)Element.prototype.animate=function(frames,options){
  const effect={node:this,frames,options,cancel(){this.cancelled=true;this.oncancel?.()}};
  animations.push(effect);return effect;
 };
 const root=new Element('root'),document={createElement:t=>new Element(t),documentElement:{dataset:{}},body:new Element('body')};
 const dialog=new Element('dialog'),dialogClasses=new Set();
 dialog.classList.toggle=(k,on)=>on?dialogClasses.add(k):dialogClasses.delete(k);
 dialog.removeEventListener=k=>delete dialog.events[k];root.closest=()=>dialog;
 const A=require("../js/emma-arrows.js"),id=E.ids[3],s=E.initial(id);
 const roomId='existing-room',key='emmaCoopMatch_v1_'+roomId,ptr='emmaCoopRoom_v4_'+id;
 const docs=new Map([[ptr,{id:roomId}],[key,{game:id,host:'Emma',state:s,started:true,updatedAt:epoch-86400000,rev:1}],['emmaCoopInput_v1_'+roomId+'_Andrea',{active:true,at:epoch,seq:0,action:null}]]),subs=new Map(),clone=x=>x==null?x:structuredClone(x);
 const snap=id=>({data:()=>clone(docs.get(id)),metadata:{fromCache:false}}),emit=id=>{for(const fn of subs.get(id)||[])fn(snap(id))};
 const get=id=>({id,get:async()=>snap(id),onSnapshot:(opt,fn)=>{if(typeof opt==='function')fn=opt;let set=subs.get(id);if(!set)subs.set(id,set=new Set());set.add(fn);fn(snap(id));return()=>set.delete(fn)},set:async d=>{docs.set(id,clone(d));emit(id)},update:async d=>{docs.set(id,{...docs.get(id),...clone(d)});emit(id)}});
 const db={collection:()=>({doc:get}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d)})};
 const listeners={},window={innerWidth:844,innerHeight:390,EmmaArrows:A,EmmaCoopEngine:E,LoveAuth:{role:'Emma',uidByRole:{Emma:'1',Andrea:'2'},auth:{currentUser:{uid:'1',isAnonymous:false}},db},addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]},matchMedia:()=>({matches:reduced})};
 const storage=new Map(),sandbox={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window,document,navigator:{onLine:true},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>time},Date:clock,Math,Number,JSON,crypto:{randomUUID:()=> 'new-room'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id,title:'Platform Duo'}),find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 async function advance(count){while(count--){frame(time+=1000/60);await Promise.resolve();await Promise.resolve()}}

 const entry=root.children[0].children.find(el=>el.textContent==='Entra in partita');
 return {advance,docs,find,entry,storage,mounted,dialog,dialogClasses,key,ptr,emit,clock,resize:(w,h)=>{window.innerWidth=w;window.innerHeight=h;listeners.resize()}};
}
test('single phone practice: touch jump, local progress, no shared writes, return to co-op',async()=>{
 const {advance,docs,find,storage,mounted}=mockRoom(),before=structuredClone([...docs]);
 await advance(3);const button=find('brick-practice-btn');button.emit('click');await advance(4);
 assert.equal(button.textContent,'Torna al co-op');assert.equal(storage.get('emmaPlatformBot_v2_Emma'),'1');
 const [,right,jump]=find('coop-controls').children,down={button:0,pointerId:1,preventDefault(){}};
 right.emit('pointerdown',down);await advance(41);
 jump.emit('pointerdown',{...down,pointerId:2});await advance(51);jump.emit('pointerup',{pointerId:2});
 await advance(44);jump.emit('pointerdown',{...down,pointerId:2});await advance(70);
 right.emit('pointerup',down);jump.emit('pointerup',{pointerId:2});await advance(54);
 assert.equal(storage.get('emmaPlatformBot_v2_Emma'),'2');
 button.emit('click');await advance(2);assert.deepEqual([...docs],before);
 assert.equal(button.textContent,'Gioca con il bot');
 button.emit('click');await advance(2);assert.equal(find('coop-summary').children[0].children[1].textContent,'2 / 500');
 mounted.destroy();
});
test('stale remote movement pauses until fresh input without draining lives',async()=>{
 const {advance,docs,find,entry,key,emit,clock,mounted}=mockRoom();
 await advance(2);const remote='emmaCoopInput_v1_existing-room_Andrea';
 docs.get(remote).dir=1;
 await entry.emit('click');await advance(400);
 assert.match(find('coop-status').textContent,/pausa/);assert(docs.get(key).state.lives>=2);
 docs.set(remote,{active:true,at:clock.now(),seq:2,dir:0});emit(remote);await advance(8);
 assert.match(find('coop-status').textContent,/pedana/);mounted.destroy();
});
test('500 increasingly long routes have different sequences and alternate the keeper',()=>{
 const seen=new Set();let width=0;
 for(let l=1;l<=500;l++){
  const m=E.course(l);assert(m.width>width);width=m.width;
  assert(!seen.has(m.route));seen.add(m.route);
  const holds=m.gates.filter(b=>b.hold);
  for(let j=1;j<holds.length;j++)assert.notEqual(holds[j].owner,holds[j-1].owner);
  if(l>20)assert(m.gates.length>=2);
 }
});
function place(s,i,index,x){
 const g=E.course(s.level).ground[index];
 Object.assign(s.players[i],{tile:index,x:x??g.x+20,y:g.y-14,ground:true,vx:0,vy:0});
}
test('doors and bridges retract when released and lock only after a safe crossing',()=>{
 for(const level of [2,4]){
  const m=E.course(level),s=E.initial(game,level),b=m.gates[0],pad=m.plates[b.k],j=b.index,g=m.ground[j];
  assert.equal(b.bridge,level===4);
  place(s,b.owner,j,pad.x);place(s,1-b.owner,j);
  for(let n=0;n<35;n++)E.step(s,{},dt);
  assert.equal(E.lockedTile(s,b.owner),j);assert.equal(E.lockedTile(s,1-b.owner),m.gates[1]?.index??-1);
  const runner=s.players[1-b.owner];runner.x=g.x+g.w+16;runner.ground=false;runner.y-=8;
  s.players[b.owner].x+=21;E.step(s,{},dt);
  assert(!s.lit[b.k]);assert.equal(E.lockedTile(s),j);assert.equal(runner.x,g.x+g.w+16,'closing must not teleport the runner');
  for(let n=0;n<21;n++)E.step(s,{},dt);
  assert.equal(E.gateProgress(s,0),0);
  place(s,b.owner,j,pad.x);
  for(let n=0;n<35;n++)E.step(s,{},dt);
  place(s,1-b.owner,j+1);E.step(s,{},dt);
  s.players[b.owner].x+=22;E.step(s,{},dt);
  assert(s.secured[0]);assert.equal(E.lockedTile(s,b.owner),m.gates[1]?.index??-1);
 }
});
test('simultaneous plates and jump cannot be solved individually',()=>{
 const s=E.initial(game,5),m=E.course(5);
 const [a,b]=m.plates;
 place(s,a.owner,a.index,a.x);E.step(s,{},dt);
 s.players[a.owner].x+=20;place(s,b.owner,b.index,b.x);E.step(s,{},dt);assert(!s.secured[0]);
 place(s,a.owner,a.index,a.x);E.step(s,{},dt);assert(s.secured[0]);
 const u=E.initial(game,8),j=E.course(8).gates[0].index;
 place(u,0,j);place(u,1,j);
 const jump={seq:1,action:'jump',held:true};
 for(let f=0;f<6;f++)E.step(u,{Emma:jump},dt);
 assert(!u.secured[0]);
 for(let f=0;f<6;f++)E.step(u,{Andrea:jump},dt);
 assert(u.secured[0]);
});
test('portrait prevents starting, pauses active input, and resize keeps canvas aspect',async()=>{
 const {find,resize,advance,storage,mounted}=mockRoom();
 const c=find('coop-field'),b=find('brick-practice-btn');
 resize(390,844);await advance(5);b.emit('click');await advance(3);assert.equal(storage.size,0);
 for(const [w,h] of [[568,320],[844,390],[932,430],[1024,768]]){
  resize(w,h);await advance(2);assert.equal(c.width/c.height,w/h);
 }
 b.emit('click');await advance(3);const r=find('coop-controls').children[1];
 r.emit('pointerdown',{button:0,pointerId:1,preventDefault(){}});await advance(10);
 resize(390,844);await advance(500);resize(844,390);await advance(120);
 assert.equal(find('coop-summary').children[1].children[1].textContent,'♥♥♥');mounted.destroy();
});
test('wide camera draws all visible terrain at spawn, midway and at the exit',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const window={EmmaCoopEngine:E},document={documentElement:{dataset:{}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),{window,document});
 const grass=new Set(),noop=()=>{};
 const ctx=new Proxy({roundRect(x,y,w,h){if(h===9)grass.add(x)},createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop});
 for(let level=1;level<=500;level++){
  const m=E.course(level),s=E.initial(game,level);
  for(const g of m.gates){
   const tile=m.ground[g.index];assert(!tile.warp&&!tile.spring&&!tile.beam,'gate conflict at '+level);
  }
  for(const [width,height] of [[568,320],[844,390],[932,430],[1024,768]]){
   const span=Math.max(300*width/height,400);
   for(const pos of [30,m.width/2,m.exit]){
    const left=m.width<span?(m.width-span)/2:Math.max(0,Math.min(m.width-span,pos-span*.36));
    grass.clear();s.players[0].x=pos;window.EmmaCoop.drawFrame({width,height,getContext:()=>ctx},s);
    for(const g of m.ground)if(g.x<left+span-1e-6&&g.x+g.w>left)assert( grass.has(g.x),'missing island at '+level+' / '+width);
   }
  }
 }
});
test('gate is physically solid until the end of the animation',()=>{
 const s=E.initial(game);
 s.players[0].x=92;s.players[1].x=235;E.step(s,{},dt);
 s.players[0].x=272;
 for(let f=0;f<31;f++){
  E.step(s,{Emma:{dir:1}},dt);
  assert(E.gateProgress(s,0)<1);assert.equal(s.players[0].x,272);
 }
 E.step(s,{Emma:{dir:1}},dt);assert.equal(E.gateProgress(s,0),1);assert(s.players[0].x>272);
});
test('peer rotation pauses both simulation and movement until landscape resumes',async()=>{
 const {advance,docs,entry,key,emit,clock,mounted,find}=mockRoom();
 await advance(2);await entry.emit('click');await advance(5);
 const remote='emmaCoopInput_v1_existing-room_Andrea';
 docs.set(remote,{active:true,portrait:true,at:clock.now(),seq:5,dir:1});emit(remote);await advance(24);
 assert.match(find('coop-status').textContent,/ruotare/);assert.equal(docs.get(key).state.players[1].x,58);
 docs.set(remote,{active:true,portrait:false,at:clock.now(),seq:6,dir:1});emit(remote);await advance(14);
 assert(docs.get(key).state.players[1].x>58);mounted.destroy();
});

test('10 worlds, 50 challenges and cooperative rooms use serializable state',()=>{
 const worlds=Array(10).fill(0),seen=new Set();let trials=0;
 for(let l=1;l<=500;l++){
  const m=E.course(l);worlds[m.world]++;
  if(m.challenge){trials++;assert(m.gates.some(g=>g.rooms?.length>1))}
  for(const g of m.gates)for(const kind of g.rooms||[])seen.add(kind);
 }
 assert.deepEqual(worlds,Array(10).fill(50));assert.equal(trials,50);assert.equal(seen.size,10);
});
function enter(l){
 const s=E.initial(game,l),m=E.course(l),k=m.gates.findIndex(g=>g.rooms),j=m.gates[k].index;
 for(let t=0;t<k;t++){s.secured[t]=true;s.opened[t]=0}
 s.time=1;place(s,0,j);place(s,1,j);E.step(s,{},dt);
 assert(s.chamber);return JSON.parse(JSON.stringify(s));
}
test('lava costs a life, expired doors reset both lanes, retry remains solvable',()=>{
 for(const level of [401,451]){
  let s=enter(level);
  const k=s.chamber.k;
  for(let n=0;n<600&&s.chamber.age<9;n++){
   const prev=s.chamber.age;s=E.step(s,{Emma:E.platformBot(s,0)},dt);
   if(s.chamber.age<prev)break;
  }
  assert.equal(s.lives,level===401?2:3);assert.equal(s.chamber.age,0);
  for(let f=0;f<600&&!s.secured[k];f++)s=E.step(s,{Emma:E.platformBot(s,0),Andrea:E.platformBot(s,1)},dt);
  assert(s.secured[k]);
 }
});
test('bot waits for human before synced jumps and before starting lava or timer',()=>{
 for(const l of [401,451]){
  const s=enter(l);s.practicePilot=1;
  for(let n=0;n<600;n++)E.step(s,{Andrea:E.platformBot(s,1)},dt);
  assert(!s.chamber.armed);assert.equal(s.lives,3);
 }
 const s=E.initial(game,8),j=E.course(8).gates[0].index;s.practicePilot=0;
 place(s,0,j);place(s,1,j);
 for(let n=0;n<600;n++){const a=E.platformBot(s,0);assert(!a.action);E.step(s,{Emma:a},dt)}
});
test('touch practice in the mirrored warehouse: partner pushes while Emma climbs',async()=>{
 const {find,storage,mounted,advance}=mockRoom();
 await advance(3);storage.set('emmaPlatformBot_v2_Emma','3');
 find('brick-practice-btn').emit('click');await advance(45);
 const [left,right,jump]=find('coop-controls').children;
 const down=(b,id)=>b.emit('pointerdown',{button:0,pointerId:id,preventDefault(){}});
 const up=(b,id)=>b.emit('pointerup',{pointerId:id});
 assert.match(find('coop-status').textContent,/Sali/);
 down(right,1);await advance(32);up(right,1);down(jump,2);await advance(52);up(jump,2);
 down(jump,3);down(left,4);await advance(34);up(left,4);up(jump,3);await advance(80);
 assert.match(find('coop-status').textContent,/Salta verso destra/);
 mounted.destroy();
});
test('temporary picker exposes 500 levels, leaves local and shared progress unchanged and resumes',async()=>{
 const {find,storage,mounted,docs,advance,dialog}=mockRoom(),before=structuredClone([...docs]);
 const key='emmaPlatformBot_v2_Emma',open=find('platform-picker-open'),picker=find('platform-picker');
 storage.set(key,'37');await advance(3);find('brick-practice-btn').emit('click');await advance(3);
 const level=()=>find('coop-summary').children[0].children[1].textContent;
 assert.equal(level(),'37 / 500');
 open.emit('click');assert(!picker.hidden);
 const worlds=find('platform-worlds'),levels=find('platform-levels');
 assert.equal(worlds.children.length,10);
 for(let i=0;i<10;i++){
  worlds.children[i].emit('click');
  assert.equal(levels.children.length,50);
  assert.deepEqual(levels.children.map(n=>Number(n.textContent)),Array.from({length:50},(_,j)=>i*50+j+1));
 }
 levels.children[49].emit('click');await advance(15);assert.equal(level(),'500 / 500');
 assert(picker.hidden);assert.equal(storage.get(key),'37');
 open.emit('click');await advance(600);assert.equal(level(),'500 / 500');
 dialog.emit('cancel',{preventDefault(){}});assert(picker.hidden);
 open.emit('click');worlds.children[3].emit('click');levels.children[0].emit('click');await advance(4);
 assert.equal(level(),'151 / 500');open.emit('click');find('platform-resume').emit('click');await advance(3);
 assert.equal(level(),'37 / 500');assert.equal(storage.get(key),'37');
 assert.deepEqual([...docs],before);mounted.destroy();
});
test('locked portrait can rotate locally, use touch controls, and return without saving a trial',async()=>{
 const {find,storage,mounted,resize,advance,dialogClasses}=mockRoom();
 resize(390,844);await advance(2);
 const turn=find('platform-turn-btn'),canvas=find('coop-field');
 turn.emit('click');await advance(2);assert(dialogClasses.has('platform-forced'));
 assert.equal(canvas.width,844);assert.equal(canvas.height,390);
 find('platform-picker-open').emit('click');find('platform-levels').children[0].emit('click');await advance(3);
 const [left,right]=find('coop-controls').children;
 left.getBoundingClientRect=()=>({bottom:80});right.getBoundingClientRect=()=>({top:96});
 let direction=0;left.classList.toggle=(k,v)=>{if(v)direction=-1};right.classList.toggle=(k,v)=>{if(v)direction=1};
 left.emit('pointerdown',{button:0,pointerId:3,preventDefault(){}});assert.equal(direction,-1);
 left.emit('pointermove',{pointerId:3,clientX:12,clientY:122});assert.equal(direction,1);
 left.emit('pointerup',{pointerId:3});
 find('platform-restore').emit('click');assert(!dialogClasses.has('platform-forced'));
 turn.emit('click');resize(844,390);assert(!dialogClasses.has('platform-forced'));
 resize(390,844);turn.emit('click');mounted.destroy();assert(!dialogClasses.has('platform-forced'));
 assert.equal(storage.size,0);
});
test('rotation and picker effects can reverse mid-animation and release on close',async()=>{
 const animations=[],{find,resize,advance,mounted,dialog}=mockRoom(animations);
 resize(390,844);await advance(1);
 const turn=find('platform-turn-btn'),back=find('platform-restore'),open=find('platform-picker-open');
 turn.emit('click');const first=animations.at(-1);
 assert.equal(first.node,dialog);assert.match(first.frames[1].transform,/90deg/);
 back.emit('click');assert(first.cancelled);assert.match(animations.at(-1).frames[0].transform,/-90deg/);
 turn.emit('click');await advance(2);open.emit('click');find('platform-worlds').children[9].emit('click');
 assert(animations.some(a=>a.node===find('platform-levels')));
 find('platform-back').emit('click');const exit=animations.at(-1);
 open.emit('click');exit.onfinish();assert(!find('platform-picker').hidden);
 find('platform-levels').children[3].emit('click');animations.at(-1).onfinish();
 assert(find('platform-picker').hidden);await advance(4);
 assert(animations.some(a=>a.node===find('platform-cover')));
 mounted.destroy();assert(animations.at(-1).cancelled);
});
test('reduced motion skips effects and still allows selection and rotation',async()=>{
 const animations=[],{find,resize,advance,mounted}=mockRoom(animations,true);
 resize(390,844);find('platform-turn-btn').emit('click');find('platform-picker-open').emit('click');
 find('platform-worlds').children[9].emit('click');find('platform-levels').children[49].emit('click');
 await advance(5);assert.equal(animations.length,0);assert(find('platform-picker').hidden);
 assert.equal(find('coop-summary').children[0].children[1].textContent,'500 / 500');mounted.destroy();
});

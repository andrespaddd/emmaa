const test=require('node:test'),assert=require('node:assert/strict'),E=require('../js/emma-coop-engine.js');
const game=E.ids[3],dt=1/60;
test('500 distinct courses, both bot roles can wait and finish without a lost life',()=>{
 const layouts=new Set();
 for(let level=1;level<=500;level++){
  const m=E.course(level);layouts.add(JSON.stringify(m.ground));
  for(let idle=0;idle<2;idle++){
   let s=E.initial(game,level);
   for(let f=0;f<3000&&!s.over&&s.level===level;f++){
    const inputs=E.roles.map((_,i)=>idle===i&&f<240?{}:E.platformBot(s,i));
    s=E.step(s,{Emma:inputs[0],Andrea:inputs[1]},dt);
    assert.equal(s.lives,3,'fall at '+level);
   }
   assert.equal(s.level,Math.min(500,level+1));assert.equal(s.won,level===500);assert.equal(s.over,s.won);
  }
 }
 assert.equal(layouts.size,500);
});
test('switches require contact, unlocked portal requires entry and partner',()=>{
 const s=E.initial(game);s.players[1].x=244;s.players[1].y=125;s.players[1].ground=false;
 E.step(s,{},dt);assert(!s.switchA);
 Object.assign(s.players[1],{x:235,y:196,ground:true});s.players[0].x=92;E.step(s,{},dt);assert(s.switchE&&s.switchA);
 s.players[0].x=361;s.players[1].x=380;E.step(s,{},dt);assert(!s.players[0].finished&&s.players[1].finished);
 s.players[0].x=380;assert.equal(E.step(s,{},dt).level,2);
});
test('short and long jump, missed heartbeat and retry isolation',()=>{
 const heights=[false,true].map(held=>{
  const s=E.initial(game);let min=196;
  for(let f=0;f<60;f++){E.step(s,{Emma:{action:'jump',seq:1,held}},dt);min=Math.min(min,s.players[0].y)}
  return min;
 });
 assert(heights[0]>heights[1]+15);
 const s=E.initial(game,50);s.players[0].y=250;s.players[0].checkpoint=3;s.lit[0]=true;
 const x=s.players[1].x;E.step(s,{},dt);assert.equal(s.lives,2);assert.equal(s.players[1].x,x);assert.equal(s.players[0].tile,3);assert(s.lit[0]);
 E.step(s,{Andrea:{action:'jump',seq:1,actionLevel:49}},dt);assert.equal(s.players[1].vy,0);
});
function mockRoom(){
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
 const root=new Element('root'),document={createElement:t=>new Element(t),documentElement:{dataset:{}},body:new Element('body')};
 const A=require("../js/emma-arrows.js"),id=E.ids[3],s=E.initial(id);
 const roomId='existing-room',key='emmaCoopMatch_v1_'+roomId,ptr='emmaCoopRoom_v3_'+id;
 const docs=new Map([[ptr,{id:roomId}],[key,{game:id,host:'Emma',state:s,started:true,updatedAt:epoch-86400000,rev:1}],['emmaCoopInput_v1_'+roomId+'_Andrea',{active:true,at:epoch,seq:0,action:null}]]),subs=new Map(),clone=x=>x==null?x:structuredClone(x);
 const snap=id=>({data:()=>clone(docs.get(id)),metadata:{fromCache:false}}),emit=id=>{for(const fn of subs.get(id)||[])fn(snap(id))};
 const get=id=>({id,get:async()=>snap(id),onSnapshot:(opt,fn)=>{if(typeof opt==='function')fn=opt;let set=subs.get(id);if(!set)subs.set(id,set=new Set());set.add(fn);fn(snap(id));return()=>set.delete(fn)},set:async d=>{docs.set(id,clone(d));emit(id)},update:async d=>{docs.set(id,{...docs.get(id),...clone(d)});emit(id)}});
 const db={collection:()=>({doc:get}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d)})};
 const listeners={},window={innerWidth:844,innerHeight:390,EmmaArrows:A,EmmaCoopEngine:E,LoveAuth:{role:'Emma',uidByRole:{Emma:'1',Andrea:'2'},auth:{currentUser:{uid:'1',isAnonymous:false}},db},addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]},matchMedia:()=>({matches:false})};
 const storage=new Map(),sandbox={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window,document,navigator:{onLine:true},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>time},Date:clock,Math,Number,JSON,crypto:{randomUUID:()=> 'new-room'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id,title:'Platform Duo'}),find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 async function advance(count){while(count--){frame(time+=1000/60);await Promise.resolve();await Promise.resolve()}}

 const entry=root.children[0].children.find(el=>el.textContent==='Entra in partita');
 return {advance,docs,find,entry,storage,mounted,key,ptr,emit,clock,resize:(w,h)=>{window.innerWidth=w;window.innerHeight=h;listeners.resize()}};
}
test('single phone practice: touch jump, local progress, no shared writes, return to co-op',async()=>{
 const {advance,docs,find,storage,mounted}=mockRoom(),before=structuredClone([...docs]);
 await advance(3);const button=find('brick-practice-btn');button.emit('click');await advance(4);
 assert.equal(button.textContent,'Torna al co-op');assert.equal(storage.get('emmaPlatformBot_v2_Emma'),'1');
 const [,right,jump]=find('coop-controls').children,down={button:0,pointerId:1,preventDefault(){}};
 right.emit('pointerdown',down);await advance(41);
 jump.emit('pointerdown',{...down,pointerId:2});await advance(51);jump.emit('pointerup');
 await advance(27);jump.emit('pointerdown',{...down,pointerId:2});await advance(61);
 right.emit('pointerup');jump.emit('pointerup');await advance(10);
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
test('the first ten missions introduce different rules and preserve gate animation timing',()=>{
 const maps=Array.from({length:10},(_,i)=>E.course(i+1));
 assert.equal(new Set(maps.map(m=>m.title)).size,10);
 assert.equal(maps[1].gates.length,0);
 assert(maps[2].plates.every(b=>b.gem));
 assert(maps[3].ground.some(g=>g.spring));
 assert(maps[4].ground.some(g=>g.amp));
 assert(maps[5].gates.some(g=>g.meet));
 assert(maps[6].ground.some(g=>g.beam));
 assert(maps[7].moon);
 assert(maps[8].ground.some(g=>g.warp));
 assert(maps[9].plates.some(g=>g.gem)&&maps[9].ground.some(g=>g.spring));
 const s=E.initial(game);s.players[0].x=92;s.players[1].x=235;
 E.step(s,{},dt);assert.equal(s.opened[0],dt);E.step(s,{},dt);assert.equal(s.opened[0],dt);
 const meeting=E.initial(game,6),g=maps[5].ground[1];
 Object.assign(meeting.players[0],{x:g.x+35,y:g.y-14,tile:1});
 E.step(meeting,{},dt);assert.equal(E.lockedTile(meeting),1);
 Object.assign(meeting.players[1],{x:g.x+60,y:g.y-14,tile:1});
 E.step(meeting,{},dt);assert.notEqual(E.lockedTile(meeting),1);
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

const test=require('node:test'),assert=require('node:assert/strict'),E=require('../js/emma-coop-engine.js');
test('catalog contains four cooperative game IDs, separate from solo',()=>{const C=require('../js/emma-games.js');assert.deepEqual(C.byMode('coop').map(g=>g.id),E.ids);assert.equal(C.byMode('solo').length,10)});
test('every tested maze is solvable and only assigned axis moves',()=>{for(let level=1;level<=30;level++){let s=E.initial(E.ids[1],level),seen=new Set([s.pos]),q=[s.pos];while(q.length){const p=q.shift();for(const d of [1,-1,s.n,-s.n])if(s.cells[p+d]===0&&!seen.has(p+d)){seen.add(p+d);q.push(p+d)}}assert(seen.has(s.goal))}let s=E.initial(E.ids[1]);const p=s.pos;E.applyAction(s,'Emma',{seq:1,action:-1});assert.equal(s.pos,p)});
test('Arrow Duo: all 500 solo layouts solve with both owners and no points',()=>{
 for(let level=1;level<=E.ARROW_MAX;level++){
  let s=E.initial(E.ids[2],level),seq=0;
  const {solution}=E.arrowBoard(s),owners=new Set();
  for(const action of solution){
   const role=E.arrowOwner(level,action),other=E.roles.find(r=>r!==role);owners.add(role);
   const count=s.remaining.length;
   s=E.applyAction(s,other,{seq:++seq,action,actionLevel:level});
   assert.equal(s.remaining.length,count);
   s=E.applyAction(s,role,{seq:++seq,action,actionLevel:level});
   assert.equal(s.lives,3);assert.equal(s.score,0);
   if(count>1)assert.equal(s.remaining.length,count-1);
  }
  assert.equal(owners.size,2);assert.equal(s.level,Math.min(500,level+1));assert.equal(s.won,level===500);
 }
});
test('Arrow Duo: collisions, retries and stale input',()=>{
 const A=require('../js/emma-arrows.js'),s=E.initial(E.ids[2],50),b=E.arrowBoard(s);
 const action=s.remaining.find(i=>A.blockers(b,i).length),role=E.arrowOwner(50,action);
 E.applyAction(s,role,{seq:1,action,actionLevel:49});assert.equal(s.lives,3);
 for(let seq=2;seq<=4;seq++){const tap={seq,action,actionLevel:50};E.applyAction(s,role,tap);E.applyAction(s,role,tap);assert.equal(s.lives,4-seq)}
 assert.ok(s.over&&!s.won);assert.equal(E.initial(s.id,s.level).lives,3);
});
test('paddles rebound, missed balls lose lives',()=>{let s=E.initial(E.ids[0]);s.ball={x:200,y:26,vx:0,vy:-100};s=E.step(s,{},.033);assert(s.ball.vy>0);s.ball={x:15,y:-6,vx:0,vy:-100};s=E.step(s,{},.033);assert.equal(s.lives,2)});
test('platform requires both assigned switches and both players at exit',()=>{let s=E.initial(E.ids[3]);s.players[0].x=92;s.players[1].x=235;s=E.step(s,{},.033);assert(s.switchE&&s.switchA);for(let n=0;n<34;n++)s=E.step(s,{},1/60);s.players.forEach(p=>{p.x=380;p.y=196;p.vy=0});s=E.step(s,{},.033);assert(s.players.every(p=>p.finished));for(let n=0;n<36;n++)s=E.step(s,{},1/60);assert.equal(s.level,2)});

test('Co-op and solo share vivid tiles and compact co-op dialog with a square puzzle field',()=>{const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');const css=read('css/emma-coop.css'),js=read('js/emma-coop.js'),catalog=read('js/emma-games.js');for(const tint of ['candy','mango','aqua','grape','memory','tower','snake','fruit','colors','arrows'])assert(css.includes('#gamesSoloGrid .games-tint-'+tint));for(const id of E.ids)assert(css.includes('.arc-icon-'+id));assert.match(catalog,/game.mode==='coop'[^]*?arc-widget-icon arc-icon-/);assert.match(css,/height:fit-content;min-height:0;max-height:calc/);assert.match(css,/\.coop-field-square\{aspect-ratio:1/);assert.match(js,/fieldX=\(ratio,square\)=>ratio\*\(square\?240:400\)\+\(square\?80:0\)/)});

function mazeDistances(s){
 const dist=new Int32Array(s.cells.length).fill(-1),parent=new Int32Array(s.cells.length).fill(-1),q=[s.start];dist[s.start]=0;let edges=0,deadEnds=0;
 for(let k=0;k<q.length;k++){
  const p=q[k],x=p%s.n,y=Math.floor(p/s.n);let degree=0;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,ny=y+dy,v=ny*s.n+nx;if(nx<0||ny<0||nx>=s.n||ny>=s.n||s.cells[v])continue;
   edges++;degree++;if(dist[v]===-1){dist[v]=dist[p]+1;parent[v]=p;q.push(v)}
  }
  if(degree===1)deadEnds++;
 }
 return {dist,parent,q,edges:edges/2,deadEnds};
}
test('all 500 mazes are unique, connected, have solid borders, dead ends and strictly longer solutions',()=>{
 const crypto=require('node:crypto'),seen=new Set();let previousSize=0,previousDistance=0;
 for(let level=1;level<=E.MAZE_MAX;level++){
  const s=E.initial(E.ids[1],level),{dist,q,edges,deadEnds}=mazeDistances(s);
  if(level>=100)assert(s.mazeFeatures.filter(f=>f.trigger>=0).every(f=>f.detour>=2&&f.detour<=10),'advanced mechanism detour quality at '+level);
  assert.equal(s.mazeV,3);assert(s.n>=previousSize);assert.equal(s.n%2,1);
  assert.equal(q.length,s.cells.filter(v=>!v).length);assert.equal(edges,q.length-1);assert(deadEnds>=3);
  assert.equal(dist[s.goal],s.routeLength);assert.equal(dist[s.goal],24+2*(level-1));assert(dist[s.goal]>previousDistance);
  for(let i=0;i<s.n;i++){assert.equal(s.cells[i],1);assert.equal(s.cells[(s.n-1)*s.n+i],1);assert.equal(s.cells[i*s.n],1);assert.equal(s.cells[i*s.n+s.n-1],1)}
  const hash=crypto.createHash('sha256').update(Buffer.from(s.cells)).digest('hex');assert(!seen.has(hash));seen.add(hash);
  assert(JSON.stringify(s).length<60000);previousSize=s.n;previousDistance=dist[s.goal];
 }
 assert.equal(seen.size,500);assert.equal(previousSize,85);assert.equal(previousDistance,1022);
});
function solveMazeLevel(level){
 let s=E.initial(E.ids[1],level),seq=1,waits=0,moves=0;
 const original=s,features=structuredClone(s.mazeFeatures);
 const targets=[...features.filter(f=>f.trigger>=0).map(f=>f.trigger),s.goal];
 for(const target of targets){
  const path=E.mazeRoute(s,s.pos,target).slice(1);
  for(const p of path){
   const delta=p-s.pos,role=Math.abs(delta)===1?'Emma':'Andrea';
   let waitsHere=0;
   while(!E.mazeCanEnter(s,p)){
    const gate=s.mazeFeatures.find(f=>f.gate===p);
    assert.equal(gate?.kind,'moving','level '+level+' gate inaccessible before trigger');
    assert(waitsHere++<6,'moving gate did not open');
    s=E.applyAction(s,role,{seq:seq++,action:'wait',actionLevel:level});waits++;
   }
   const before=s.pos;s=E.applyAction(s,role,{seq:seq++,action:Math.sign(delta),actionLevel:level});moves++;
   assert(s.level!==level||s.over||s.pos!==before,'level '+level+' motion blocked');
  }
 }
 assert.equal(moves,original.requiredMoves,'level '+level+' planned movement count');
 assert(waits<=features.filter(f=>f.kind==='moving').length*6);assert.equal(s.score,0);
 if(level===500){assert(s.over&&s.won);assert.equal(s.level,500);assert.equal(s.pos,s.goal);assert.equal(s.moves,moves)}
 else{assert.equal(s.level,level+1);assert(!s.over)}
 return {moves,waits};
}
test('all 500 levels are actually solvable with real keys, switches, timed passages and legal moves',()=>{
 for(let level=1;level<=E.MAZE_MAX;level++)solveMazeLevel(level);
});
test('new mechanics unlock one by one and all gates have a bounded, safe cycle',()=>{
 for(const [level,kinds] of [[7,[]],[8,['key']],[19,['key']],[20,['key','switch']],[39,['key','switch']],[40,['key','switch','moving']],[500,['key','switch','moving','key','switch','moving','key','switch','moving']]]){
  const s=E.initial(E.ids[1],level);assert.deepEqual(s.mazeFeatures.map(f=>f.kind),kinds);
  const gates=new Set(),triggers=new Set();for(const [i,f] of s.mazeFeatures.entries()){
   assert(!gates.has(f.gate));gates.add(f.gate);assert.equal(s.cells[f.gate],0);
   if(f.kind==='moving'){
    const states=[];for(let t=0;t<f.period;t++){s.mazeTurn=t;states.push(E.mazeFeatureOpen(s,f,i))}
    assert(states.includes(true)&&states.includes(false));assert(f.openTurns>=3);
   }else{assert(!triggers.has(f.trigger));triggers.add(f.trigger);assert.equal(s.cells[f.trigger],0);assert(!E.mazeCanEnter(s,f.gate));s.mazeOpened|=1<<i;assert(E.mazeCanEnter(s,f.gate));assert(f.detour<=10)}
  }
 }
});
test('maze ignores an action queued for the previous level',()=>{
 let s=E.initial(E.ids[1],2),pos=s.pos;E.applyAction(s,'Emma',{seq:1,action:1,actionLevel:1});assert.equal(s.pos,pos);assert.equal(s.seqE,1);
});
test('maze UI contains only the game, resumes its room without points, holds to move and supports smooth zoom',async()=>{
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
 const id=E.ids[1],s=E.initial(id,500),n=s.n;
 for(let i=0;i<s.cells.length;i++)if(i%n<n-5&&[0,1,2,3,4].every(k=>s.cells[i+k]===0)){s.pos=i;break}
 s.score=987;const initialPos=s.pos,roomId='existing-room',key='emmaCoopMatch_v1_'+roomId,ptr='emmaCoopRoom_v3_'+id;
 const docs=new Map([[ptr,{id:roomId}],[key,{game:id,host:'Emma',state:s,started:true,updatedAt:epoch-86400000,rev:1}],['emmaCoopInput_v1_'+roomId+'_Andrea',{active:true,at:epoch,seq:0,action:null}]]),subs=new Map(),clone=x=>x==null?x:structuredClone(x);
 const snap=id=>({data:()=>clone(docs.get(id)),metadata:{fromCache:false}}),emit=id=>{for(const fn of subs.get(id)||[])fn(snap(id))};
 const get=id=>({id,get:async()=>snap(id),onSnapshot:(opt,fn)=>{if(typeof opt==='function')fn=opt;let set=subs.get(id);if(!set)subs.set(id,set=new Set());set.add(fn);fn(snap(id));return()=>set.delete(fn)},set:async d=>{docs.set(id,clone(d));emit(id)},update:async d=>{docs.set(id,{...docs.get(id),...clone(d)});emit(id)}});
 const db={collection:()=>({doc:get}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d)})};
 const window={EmmaCoopEngine:E,LoveAuth:{role:'Emma',uidByRole:{Emma:'1',Andrea:'2'},auth:{currentUser:{uid:'1',isAnonymous:false}},db},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 const sandbox={window,document,navigator:{onLine:true},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>time},Date:clock,Math,Number,JSON,crypto:{randomUUID:()=> 'new-room'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id,title:'Co-op Maze'}),find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 async function advance(count){while(count--){frame(time+=1000/60);await Promise.resolve();await Promise.resolve()}}
 await advance(2);
 const initialDocs=structuredClone([...docs]);
 assert(!find('maze-preview-toggle'));assert(!find('maze-preview-panel'));assert(!find('maze-world-toggle'));assert(!find('coop-record'));
 const stats=find('coop-summary');assert.deepEqual(stats.children.map(card=>card.children[0].textContent),['Livello','Mappa']);
 assert.deepEqual([...docs],initialDocs);
 await find('coop-primary').emit('click');await advance(4);
 assert.equal(docs.get(ptr).id,roomId);assert.equal(docs.get(key).state.level,500);
 assert.match(find('coop-status').textContent,/Collegamento cloud/);assert(find('coop-primary').hidden);
 assert.equal(find('maze-world-label').textContent,'Laboratorio futuristico');
 const overview=find('maze-overview-btn'),zoom=find('maze-zoom-value'),board=find('coop-field');
 assert(!overview.hidden);assert.equal(overview.textContent,'Mappa intera');overview.emit('click');await advance(30);
 assert.equal(overview.textContent,'Torna al percorso');assert.equal(zoom.textContent,'1×');
 const finger=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0,preventDefault(){}});
 board.emit('pointerdown',finger(1,145,200));board.emit('pointerdown',finger(2,255,200));
 board.emit('pointermove',finger(1,90,200));board.emit('pointermove',finger(2,310,200));await advance(30);assert(parseFloat(zoom.textContent)>1.8);
 board.emit('pointermove',finger(1,145,200));board.emit('pointermove',finger(2,255,200));
 board.emit('pointerup',finger(1,145,200));board.emit('pointerup',finger(2,255,200));await advance(30);assert.equal(zoom.textContent,'1×');
 find('maze-zoom-plus').emit('click');await advance(30);assert(parseFloat(zoom.textContent)>1);
 find('maze-zoom-minus').emit('click');await advance(30);assert.equal(zoom.textContent,'1×');
 board.emit('wheel',{clientX:240,clientY:190,deltaY:-300,deltaMode:0,preventDefault(){}});await advance(30);assert(parseFloat(zoom.textContent)>1.3);
 const oldZoom=zoom.textContent;board.emit('pointerdown',finger(1,180,185));board.emit('pointermove',finger(1,260,230));board.emit('pointerup',finger(1,260,230));await advance(30);assert.equal(zoom.textContent,oldZoom);
 find('maze-follow-btn').emit('click');await advance(30);
 const right=find('maze-arrow-right');assert(right);assert(find('maze-arrow-left'));assert(!find('maze-arrow-up'));
 right.emit('pointerdown',{button:0,pointerId:1,preventDefault(){}});await advance(64);right.emit('pointerup');await advance(12);
 assert(docs.get(key).state.pos>=initialPos+3);assert.equal(docs.get(key).state.score,0);assert(!docs.has('emmaCoopRecord_v1_'+id));const ended=docs.get(key).state.pos;await advance(30);assert.equal(docs.get(key).state.pos,ended);
 mounted.destroy();
 // An old v2 room migrates its level into a fresh v3 puzzle without
 // placing the token behind a newly inserted closed gate.
 root.replaceChildren();docs.delete(ptr);const legacy=E.initial(id,200);legacy.mazeV=2;legacy.score=12345;legacy.pos=legacy.goal;
 docs.set('emmaCoopRoom_v2_'+id,{id:'legacy'});docs.set('emmaCoopMatch_v1_legacy',{game:id,host:'Emma',state:legacy,started:true,updatedAt:epoch-86400000});
 const migratedUI=window.EmmaCoop.mount(root,{id,title:'Co-op Maze'});await advance(2);await find('coop-primary').emit('click');await advance(5);
 const migrated=docs.get('emmaCoopMatch_v1_'+docs.get(ptr).id).state;
 assert.equal(migrated.level,200);assert.equal(migrated.score,0);assert.equal(migrated.mazeV,3);assert.equal(migrated.pos,migrated.start);assert(migrated.mazeFeatures.length>0);
 migratedUI.destroy();
});

test('maze world chapters cover all levels and smooth zoom remains anchored and bounded',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const window={EmmaCoopEngine:E};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),{window,Math,Number,Date,JSON});
 const A=window.EmmaCoop,s=E.initial(E.ids[1],500),cam=A.makeMazeCamera(s,true);
 for(let l=1;l<=500;l++){const w=A.mazeWorld(l);assert(l>=w.first&&l<=w.last)}
 assert.equal(new Set(A.mazeWorlds.map(w=>w.id)).size,5);
 A.setMazeCamera(cam,40,42.5,42.5,false);A.stepMazeCamera(cam,1,true,1,1);
 const anchor=cam.tx+(.75-.5)*cam.ts,oldSpan=cam.span;
 A.zoomMazeCamera(cam,.5,.75,.6);
 assert(Math.abs(cam.tx+(.75-.5)*cam.ts-anchor)<1e-8);
 A.stepMazeCamera(cam,1/60,false,1,1);assert(cam.span<oldSpan&&cam.span>cam.ts);
 for(let i=0;i<60;i++)A.stepMazeCamera(cam,1/60,false,1,1);
 assert.equal(cam.span,cam.ts);
 for(let i=0;i<20;i++)A.zoomMazeCamera(cam,.3,.2,.3);A.stepMazeCamera(cam,1,true,1,1);assert.equal(cam.span,7);
 A.setMazeCamera(cam,7,-500,999);A.stepMazeCamera(cam,1,true,1,1);assert.equal(cam.x,3.5);assert.equal(cam.y,81.5);
 A.setMazeCamera(cam,1000,0,0);A.stepMazeCamera(cam,1,true,1,1);assert.equal(cam.span,85);assert.equal(cam.x,42.5);assert.equal(cam.y,42.5);
 A.setMazeCamera(cam,19,0,0,true);A.stepMazeCamera(cam,1,true,40,50);assert.equal(cam.x,40.5);assert.equal(cam.y,50.5);
});
test('Arrow Duo touch: wrong owner and zoom ignored, own tap synced',async()=>{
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
 const A=require("../js/emma-arrows.js"),id=E.ids[2],s=E.initial(id);
 const roomId='existing-room',key='emmaCoopMatch_v1_'+roomId,ptr='emmaCoopRoom_v2_'+id;
 const docs=new Map([[ptr,{id:roomId}],[key,{game:id,host:'Emma',state:s,started:true,updatedAt:epoch-86400000,rev:1}],['emmaCoopInput_v1_'+roomId+'_Andrea',{active:true,at:epoch,seq:0,action:null}]]),subs=new Map(),clone=x=>x==null?x:structuredClone(x);
 const snap=id=>({data:()=>clone(docs.get(id)),metadata:{fromCache:false}}),emit=id=>{for(const fn of subs.get(id)||[])fn(snap(id))};
 const get=id=>({id,get:async()=>snap(id),onSnapshot:(opt,fn)=>{if(typeof opt==='function')fn=opt;let set=subs.get(id);if(!set)subs.set(id,set=new Set());set.add(fn);fn(snap(id));return()=>set.delete(fn)},set:async d=>{docs.set(id,clone(d));emit(id)},update:async d=>{docs.set(id,{...docs.get(id),...clone(d)});emit(id)}});
 const db={collection:()=>({doc:get}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d)})};
 const window={EmmaArrows:A,EmmaCoopEngine:E,LoveAuth:{role:'Emma',uidByRole:{Emma:'1',Andrea:'2'},auth:{currentUser:{uid:'1',isAnonymous:false}},db},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 const sandbox={window,document,navigator:{onLine:true},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>time},Date:clock,Math,Number,JSON,crypto:{randomUUID:()=> 'new-room'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id,title:'Arrow Duo'}),find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 async function advance(count){while(count--){frame(time+=1000/60);await Promise.resolve();await Promise.resolve()}}
 await advance(2);

 await find('coop-primary').emit('click');await advance(5);
 assert(!find('coop-record'));
 assert.deepEqual(find('coop-summary').children.map(card=>card.children[0].textContent),['Livello','Vite']);
 const c=find('coop-field'),b=E.arrowBoard(s),v=A.view(b.size);
 const tap=(id,pointerId=1)=>{const [x,y]=b.paths[id].points[0];return {pointerId,clientX:(v.x+v.scale*x)*400/360,clientY:(v.y+v.scale*y)*400/384,button:0}};
 const other=tap(1),mine=tap(0,2);
 c.emit('pointerdown',other);c.emit('pointerup',other);
 c.emit('pointerdown',mine);c.emit('pointerdown',other);c.emit('pointerup',other);c.emit('pointerup',mine);
 await advance(12);assert.deepEqual(docs.get(key).state.remaining,s.remaining);
 c.emit('pointerdown',mine);c.emit('pointerup',mine);await advance(36);
 assert.deepEqual(docs.get(key).state.remaining,s.remaining.slice(1));assert.equal(docs.get(key).state.lives,3);
 mounted.destroy();
});

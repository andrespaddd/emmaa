const test=require('node:test'),assert=require('node:assert/strict'),E=require('../js/emma-coop-engine.js');
test('catalog contains four cooperative game IDs, separate from solo',()=>{const C=require('../js/emma-games.js');assert.deepEqual(C.byMode('coop').map(g=>g.id),E.ids);assert.equal(C.byMode('solo').length,10)});
test('every tested maze is solvable and only assigned axis moves',()=>{for(let level=1;level<=30;level++){let s=E.initial(E.ids[1],level),seen=new Set([s.pos]),q=[s.pos];while(q.length){const p=q.shift();for(const d of [1,-1,s.n,-s.n])if(s.cells[p+d]===0&&!seen.has(p+d)){seen.add(p+d);q.push(p+d)}}assert(seen.has(s.goal))}let s=E.initial(E.ids[1]);const p=s.pos;E.applyAction(s,'Emma',{seq:1,action:-1});assert.equal(s.pos,p)});
test('arrows can be solved from each generated board with ownership constraints',()=>{const ds=[[1,0],[0,1],[-1,0],[0,-1]];for(let level=1;level<=25;level++){let s=E.initial(E.ids[2],level),seq=1;while(s.level===level){const i=s.cells.findIndex((v,i)=>{if(!v)return false;const[dx,dy]=ds[(v-1)%4];for(let x=i%s.n+dx,y=Math.floor(i/s.n)+dy;x>=0&&y>=0&&x<s.n&&y<s.n;x+=dx,y+=dy)if(s.cells[y*s.n+x])return false;return true});assert(i>=0);const role=E.roles[Math.floor((s.cells[i]-1)/4)];s=E.applyAction(s,role,{seq:seq++,action:i})}assert(s.score>0);assert.equal(s.lives,3)}});
test('paddles rebound, missed balls lose lives',()=>{let s=E.initial(E.ids[0]);s.ball={x:200,y:26,vx:0,vy:-100};s=E.step(s,{},.033);assert(s.ball.vy>0);s.ball={x:15,y:-6,vx:0,vy:-100};s=E.step(s,{},.033);assert.equal(s.lives,2)});
test('platform requires both assigned switches and both players at exit',()=>{let s=E.initial(E.ids[3]);s.players[0].x=92;s.players[1].x=235;s=E.step(s,{},.033);assert(s.switchE&&s.switchA);s.players.forEach(p=>{p.x=380;p.y=196;p.vy=0});s=E.step(s,{},.033);assert.equal(s.level,2)});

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
  assert.equal(s.mazeV,2);assert(s.n>=previousSize);assert.equal(s.n%2,1);
  assert.equal(q.length,s.cells.filter(v=>!v).length);assert.equal(edges,q.length-1);assert(deadEnds>=3);
  assert.equal(dist[s.goal],s.routeLength);assert.equal(dist[s.goal],24+2*(level-1));assert(dist[s.goal]>previousDistance);
  for(let i=0;i<s.n;i++){assert.equal(s.cells[i],1);assert.equal(s.cells[(s.n-1)*s.n+i],1);assert.equal(s.cells[i*s.n],1);assert.equal(s.cells[i*s.n+s.n-1],1)}
  const hash=crypto.createHash('sha256').update(Buffer.from(s.cells)).digest('hex');assert(!seen.has(hash));seen.add(hash);
  assert(JSON.stringify(s).length<60000);previousSize=s.n;previousDistance=dist[s.goal];
 }
 assert.equal(seen.size,500);assert.equal(previousSize,85);assert.equal(previousDistance,1022);
});
test('maze uses legal cooperative moves to complete every final-level step and ends at 500, never 501',()=>{
 let s=E.initial(E.ids[1],500),seq=1;const {parent}=mazeDistances(s),path=[];
 for(let p=s.goal;p!==s.start;p=parent[p])path.push(p);
 for(const p of path.reverse()){const delta=p-s.pos,role=Math.abs(delta)===1?'Emma':'Andrea';s=E.applyAction(s,role,{seq:seq++,action:Math.sign(delta),actionLevel:500})}
 assert.equal(s.level,500);assert(s.over&&s.won);assert.equal(s.pos,s.goal);assert.equal(s.moves,1022);
 assert.equal(E.initial(E.ids[1],501).level,500);
});
test('maze ignores an action queued for the previous level',()=>{
 let s=E.initial(E.ids[1],2),pos=s.pos;E.applyAction(s,'Emma',{seq:1,action:1,actionLevel:1});assert.equal(s.pos,pos);assert.equal(s.seqE,1);
});
test('maze UI resumes an old room, supports hold-to-move and toggles the overview',async()=>{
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
  setPointerCapture(){}
  emit(k,event={}){return this.events[k]?.(event)}
 }
 const root=new Element('root'),document={createElement:t=>new Element(t),documentElement:{dataset:{}},body:new Element('body')};
 const id=E.ids[1],s=E.initial(id,500),n=s.n;
 for(let i=0;i<s.cells.length;i++)if(i%n<n-5&&[0,1,2,3,4].every(k=>s.cells[i+k]===0)){s.pos=i;break}
 const initialPos=s.pos,roomId='existing-room',key='emmaCoopMatch_v1_'+roomId,ptr='emmaCoopRoom_v2_'+id;
 const docs=new Map([[ptr,{id:roomId}],[key,{game:id,host:'Emma',state:s,started:true,updatedAt:epoch-86400000,rev:1}],['emmaCoopInput_v1_'+roomId+'_Andrea',{active:true,at:epoch,seq:0,action:null}]]),subs=new Map(),clone=x=>x==null?x:structuredClone(x);
 const snap=id=>({data:()=>clone(docs.get(id)),metadata:{fromCache:false}}),emit=id=>{for(const fn of subs.get(id)||[])fn(snap(id))};
 const get=id=>({id,get:async()=>snap(id),onSnapshot:(opt,fn)=>{if(typeof opt==='function')fn=opt;let set=subs.get(id);if(!set)subs.set(id,set=new Set());set.add(fn);fn(snap(id));return()=>set.delete(fn)},set:async d=>{docs.set(id,clone(d));emit(id)},update:async d=>{docs.set(id,{...docs.get(id),...clone(d)});emit(id)}});
 const db={collection:()=>({doc:get}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d)})};
 const window={EmmaCoopEngine:E,LoveAuth:{role:'Emma',uidByRole:{Emma:'1',Andrea:'2'},auth:{currentUser:{uid:'1',isAnonymous:false}},db},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 const sandbox={window,document,navigator:{onLine:true},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>time},Date:clock,Math,Number,JSON,crypto:{randomUUID:()=> 'new-room'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id,title:'Co-op Maze'}),find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 async function advance(count){while(count--){frame(time+=1000/60);await Promise.resolve();await Promise.resolve()}}
 await advance(2);await find('coop-primary').emit('click');await advance(4);
 assert.equal(docs.get(ptr).id,roomId);assert.equal(docs.get(key).state.level,500);
 assert.match(find('coop-status').textContent,/Collegamento cloud/);assert(find('coop-primary').hidden);
 const overview=find('maze-overview-btn');assert(!overview.hidden);assert.equal(overview.textContent,'Mappa intera');overview.emit('click');await advance(1);assert.equal(overview.textContent,'Torna al percorso');overview.emit('click');
 const right=find('maze-arrow-right');assert(right);assert(find('maze-arrow-left'));assert(!find('maze-arrow-up'));
 right.emit('pointerdown',{button:0,pointerId:1,preventDefault(){}});await advance(64);right.emit('pointerup');await advance(12);
 assert(docs.get(key).state.pos>=initialPos+3);const ended=docs.get(key).state.pos;await advance(30);assert.equal(docs.get(key).state.pos,ended);
 mounted.destroy();
});

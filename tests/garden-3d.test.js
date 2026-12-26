const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/emma-garden-3d.js'),'utf8'),ctx={window:{}};vm.runInNewContext(src,ctx);
const G=ctx.window.EmmaGarden3D;
const mask=(n,fn)=>Uint8Array.from({length:n*n},(_,i)=>fn((i%n+.5)/n,(Math.floor(i/n)+.5)/n)?255:0);
test('Level 12 reconstructs every original garden object as a textured front/back volume and edge caps',()=>{
 const n=40,alpha=mask(n,(x,y)=>((x-.5)/.37)**2+((y-.5)/.38)**2<1);
 for(const type of ['pot','plant','tree','fence','arch','path','pond','flower','lantern','butterfly','fruit','bouquet']){
  assert.ok(G.types.includes(type));
  const m=G.buildRelief(type,alpha,n);
  assert.ok(m.indices.length>0&&m.indices.length%3===0);
  assert.equal(m.vertices.length%9,0);
  assert.ok(m.vertices.every(Number.isFinite));
  assert.ok(m.indices.every(i=>i<m.vertices.length/9));
  assert.ok(m.front.some((v,i)=>v-m.back[i]>(type==='path'?.012:.025)),type+' has real thickness');
  const sides=new Set();for(let i=6;i<m.vertices.length;i+=9)sides.add(m.vertices[i]);
  assert.ok(sides.has(0)&&sides.has(1)&&sides.has(2),type+' has front, back and side surfaces');
  for(let i=0;i<2*(n+1)**2*9;i+=9){
   assert.equal(m.vertices[i],m.vertices[i+7]);assert.equal(m.vertices[i+1],m.vertices[i+8]);
  }
 }
 const pot=G.buildRelief('pot',alpha,n);
 assert.ok(pot.front[20*(n+1)+20]>pot.front[20*(n+1)+7], 'curved ceramic body, not an extruded rectangle');
});
test('Relief geometry preserves the photographed arch opening and other transparent detail',()=>{
 const n=40,alpha=mask(n,(x,y)=>Math.hypot(x-.5,y-.5)<.44&&Math.hypot(x-.5,y-.5)>.22);
 const model=G.buildRelief('arch',alpha,n),center=20*(n+1)+20;
 assert.ok(!model.indices.includes(center),'the center of the arch is open');
 assert.ok(!model.indices.includes(center+(n+1)**2),'the rear preserves that opening too');
});
test('Perspective preserves the level 11 frontal composition exactly at every depth',()=>{
 const box={width:370,height:260},p=[112,173];
 for(const z of [-100,-20,0,30,85,110]){
  const q=G.projectPoint(p,z,box,0,0);
  assert.ok(Math.abs(q.x-p[0])<1e-8&&Math.abs(q.y-p[1])<1e-8);
 }
 const near=G.projectPoint(p,75,box,23,0),far=G.projectPoint(p,-50,box,23,0);
 assert.ok(Math.abs(near.x-far.x)>30,'different surfaces move according to their real depth');
 const left=G.projectPoint(p,75,box,-23,0),up=G.projectPoint(p,75,box,0,8);
 assert.ok(left.x>near.x);assert.ok(Math.abs(up.y-p[1])>5);
});
test('3D reuses the two original photographic atlases and respects local availability',()=>{
 assert.ok(src.includes('./assets/emma-garden-props.webp')&&src.includes('./assets/emma-plant-growth.webp'));
 assert.ok(src.includes('texture2D(uAtlas'));
 assert.ok(src.includes('root.style.opacity=String(1-weight)'));
 assert.equal(G.create({getContext:()=>null}),null);
 const m=G.colorMatrix('brightness(0.65) saturate(1)');
 assert.ok(Math.abs(m[0]-.65)<1e-8&&Math.abs(m[4]-.65)<1e-8&&Math.abs(m[8]-.65)<1e-8);
 const home=fs.readFileSync(path.join(__dirname,'../home.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 const gardenScript=home.indexOf('emma-garden-3d.js?v=6'),widgetsScript=home.search(/emma-extra-widgets\.js\?v=\d+/);
 assert.ok(gardenScript>=0&&widgetsScript>gardenScript,'i widget devono essere caricati dopo il renderer del giardino');
 assert.ok(sw.includes('./js/emma-garden-3d.js?v=6')&&sw.includes('./assets/emma-plant-growth.webp'));
});
test('The lawn and all contacts use one ground plane and rotate around the pot foot',()=>{
 const view={width:370,height:260};
 const pivot=G.groundPoint([185,228],view);view.pivot=pivot;
 const k=.12/2.35;
 for(const p of [[75,185],[285,211],[183,246],[100,164]]){
  const pt=G.groundPoint(p,view);
  assert.ok(Math.abs(pt[1]+k*pt[2]+view.height*.41)<1e-8);
  const turned=G.orbitPoint(pt,view,28,0);
  assert.ok(Math.abs(turned[1]+k*turned[2]+view.height*.41)<1e-8);
 }
 for(const a of [-28,0,28])for(const b of [-8,0,8]){
  const q=G.projectWorld(G.orbitPoint(pivot,view,a,b),view);
  assert.ok(Math.abs(q.x-185)<1e-8&&Math.abs(q.y-228)<1e-8);
 }
});
test('The pot has an actual circular rolled rim, interior soil and a fixed ground anchor',()=>{
 const view={width:370,height:260},box={origin:[132,139],axisX:[106,0],axisY:[0,106],size:106};
 const pot=G.buildPot(box,view);
 assert.ok(pot.vertices.every(Number.isFinite)&&pot.indices.every(i=>i<pot.vertices.length/9));
 assert.ok(pot.indices.length>3000&&pot.indices.length<4000);
 assert.ok(pot.soil[1]>pot.base[1]&&pot.mouth[1]>pot.soil[1]);
 const k=.12/2.35;
 assert.ok(Math.abs(pot.base[1]+k*pot.base[2]+view.height*.41)<1e-8);
 const far=G.projectWorld(pot.soil,view);
 assert.ok(Math.abs(far.y-(139+106*.249))<1e-8);
});
test('Seasonal terrain is an extended indexed surface with distinct spatial depths',()=>{
 const view={width:370,height:260},mesh=G.buildTerrain();
 assert.ok(mesh.indices.length>20000&&mesh.indices.length<30000&&mesh.indices.every(i=>i<mesh.vertices.length/9));
 assert.ok(mesh.vertices[0]<-1);
 assert.ok(G.terrainDepth(.5,.2,view)<G.terrainDepth(.5,.48,view));
 assert.ok(G.terrainDepth(.5,.48,view)<G.terrainDepth(.5,.82,view));
 assert.ok(Math.abs(G.terrainDepth(.5,.91,view)-G.groundDepth(view.height*.91,view))<1e-6);
 for(const season of ['landscape','spring','autumn','winter'])assert.ok(fs.existsSync(path.join(__dirname,'../assets/emma-garden-'+season+'.webp')));
});
test('Camera smoothing is frame-rate independent and returns without snapping',()=>{
 let a=0,b=0;for(let i=0;i<60;i++)a=G.smoothView(a,28,1/60);
 for(let i=0;i<120;i++)b=G.smoothView(b,28,1/120);
 assert.ok(Math.abs(a-b)<1e-8);
 assert.ok(G.smoothView(28,0,1/60,true)>G.smoothView(28,0,1/60,false));
});

test('The pond has a recessed water surface, individually rounded stone ridges and raised reeds',()=>{
 const water=G.pondHeight(.505,.598),frontRim=G.pondHeight(.505,.80),leftRim=G.pondHeight(.12,.598);
 assert.ok(frontRim>water+.04&&leftRim>water+.025);
 assert.ok(G.pondHeight(.255,.315)>water+.08);
 const a=G.buildRelief('pond',mask(48,(x,y)=>Math.hypot((x-.5)/.49,(y-.5)/.48)<1),48);
 const at=(u,v)=>a.front[Math.round(v*48)*49+Math.round(u*48)];
 assert.ok(at(.505,.80)>at(.505,.598)+.025);
 assert.ok(a.indices.length<30000);
});
test('Calibrated pot rings keep one physical plane and carry the original decorative texture',()=>{
 const view={width:370,height:260},box={origin:[132,139],axisX:[106,0],axisY:[0,106],size:106};
 const p=G.buildPot(box,view),k=.12/2.35,D=260*2.35;
 // Ring geometry must remain level even after the photographic UV fit.
 for(let ring=0;ring<12;ring++){
  let first=null;
  for(let j=0;j<=48;j++){
   const i=(ring*49+j)*9,z=p.base[2]+p.vertices[i+2]*box.size;
   const y=(view.height/2-(box.origin[1]+p.vertices[i+1]*box.axisY[1]))*(D-z)/D;
   const plane=y+k*z;if(first===null)first=plane;
   assert.ok(Math.abs(plane-first)<.001);
  }
 }
 assert.ok(p.vertices.some((val,i)=>i%9===6&&val===1),'the rear side has a real surface');
});
test('Camera matrix equals the grounded orbit and render tiers cap mobile work',()=>{
 const view={width:370,height:260,pivot:[0,0,0]},p=[21,-17,48],m=G.cameraMatrix(28,6.5);
 const expected=G.orbitPoint(p,view,28,6.5);
 for(let i=0;i<3;i++)assert.ok(Math.abs(expected[i]-(m[i]*p[0]+m[3+i]*p[1]+m[6+i]*p[2]))<1e-8);
 assert.ok(G.renderRatio(370,260,3,0)<=2);
 assert.ok(G.renderRatio(370,260,3,2)<G.renderRatio(370,260,3,0));
 let q={tier:0,slow:0};for(let n=0;n<6;n++)q=G.performanceTier(q,34);
 assert.equal(q.tier,0);q=G.performanceTier(q,34);assert.equal(q.tier,1);
 for(let n=0;n<7;n++)q=G.performanceTier(q,31);assert.equal(q.tier,2);
 assert.equal(G.performanceTier(q,500).tier,2);
 assert.ok(G.meshSizes.plant<72&&G.meshSizes.tree<68&&G.meshSizes.fence<60&&G.meshSizes.pond>=48);
});
test('Mobile starts sharp within a capped pixel budget and degrades quickly only under sustained load',()=>{
 const w=370,h=260;
 // Sharp on a capable phone, never more than half a megapixel.
 assert.ok(G.renderRatio(w,h,3,0,true)>=2&&G.renderRatio(w,h,3,0,true)<=2.2);
 assert.ok(w*h*G.renderRatio(w,h,3,0,true)**2<=480001);
 let q={tier:0,slow:0};
 for(let i=0;i<2;i++)q=G.performanceTier(q,37,true);assert.equal(q.tier,0);
 q=G.performanceTier(q,37,true);assert.equal(q.tier,1);
 for(let i=0;i<6;i++)q=G.performanceTier(q,37,true);assert.equal(q.tier,3);
 assert.ok(G.renderRatio(w,h,3,3,true)<1);
 assert.ok(G.mobileMeshSizes.arch<G.meshSizes.arch&&G.mobileMeshSizes.plant<G.meshSizes.plant);
});
test('Repeated objects are baked together into GPU batches, with original UVs, colors and depth',()=>{
 const view={width:370,height:260},model=G.buildRelief('pond',mask(24,(x,y)=>Math.hypot((x-.5)/.49,(y-.5)/.48)<1),24,true);
 const color=[.8,0,0,0,.8,0,0,0,.8],mesh={model,texture:0,tile:[0,.25,1/3,.25]};
 const item={type:'pond',origin:[19,150],axisX:[85,0],axisY:[0,85],size:85,layer:0,mode:1,opacity:.9,color,mesh};
 const second={...item,origin:[201,148]};
 const b=G.batchScene([item,second],view);
 assert.equal(b.length,1);assert.equal(b[0].kind,'props');
 assert.equal(b[0].indices.length,model.indices.length*2);
 assert.ok(b[0].indices.every(i=>i<b[0].vertices.length/G.batchStride));
 const pt=G.batchWorld(item,model,123,view),offset=123*G.batchStride;
 for(let j=0;j<3;j++)assert.ok(Math.abs(b[0].vertices[offset+j]-pt[j])<.0001);
 assert.ok(Math.abs(b[0].vertices[offset+6]-.9)<1e-6);
 for(let j=0;j<9;j++)assert.ok(Math.abs(b[0].vertices[offset+7+j]-color[j])<1e-6);
 const full=G.buildRelief('pond',mask(24,(x,y)=>Math.hypot((x-.5)/.49,(y-.5)/.48)<1),24);
 assert.ok(model.indices.length<full.indices.length*.65,'hidden underside is not drawn on phones');
 assert.ok(Math.max(...model.front)>.07,'visible height field retains real rock geometry');
});
test('Pointer frames use static GPU batches and no layout reads or geometry uploads',()=>{
 const draw=src.slice(src.indexOf(' function draw(now)'),src.indexOf(' function schedule()'));
 assert.doesNotMatch(draw,/getBoundingClientRect|clientWidth|bufferData|placement\(/);
 assert.match(src,/antialias:!mobile/);
 assert.match(src,/is-volume-exclusive/);
 assert.match(src,/releaseBatches\(\)/);
});
test('Far supports stay close enough to remain in view while the camera turns',()=>{
 const view={width:370,height:260},D=260*2.35;
 assert.equal(G.depthAt(.91*260,view),G.groundDepth(.91*260,view));
 assert.equal(G.depthAt(.8*260,view),G.groundDepth(.8*260,view));
 let last=-Infinity;
 for(let y=.45;y<=.95;y+=.05){const z=G.depthAt(y*260,view);assert.ok(z>=last&&z>-.69*D);last=z;}
});
test('Blossoms get their own domed layer just in front of the leaves',()=>{
 const n=24,leaves=mask(n,(x,y)=>Math.hypot(x-.5,y-.5)<.45),flowers=mask(n,(x,y)=>Math.hypot(x-.35,y-.35)<.12);
 const base=G.buildRelief('plant',leaves,n,true,true),front=G.buildFront(base,flowers,n,.02);
 assert.ok(front.indices.length>0&&front.indices.length<base.indices.length*.4);
 for(const i of front.indices)assert.ok(front.front[i]>=base.front[i]+.02-1e-6);
});

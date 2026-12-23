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
  assert.ok(m.front.some((v,i)=>v-m.back[i]>.025),type+' has real thickness');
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
 assert.ok(home.indexOf('emma-garden-3d.js?v=3')<home.indexOf('emma-extra-widgets.js?v=21'));
 assert.ok(sw.includes('./js/emma-garden-3d.js?v=3')&&sw.includes('./assets/emma-plant-growth.webp'));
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
 assert.ok(pot.indices.length>4000);
 assert.ok(pot.soil[1]>pot.base[1]&&pot.mouth[1]>pot.soil[1]);
 const k=.12/2.35;
 assert.ok(Math.abs(pot.base[1]+k*pot.base[2]+view.height*.41)<1e-8);
 const far=G.projectWorld(pot.soil,view);
 assert.ok(Math.abs(far.y-(139+106*.249))<1e-8);
});
test('Seasonal terrain is an extended indexed surface with distinct spatial depths',()=>{
 const view={width:370,height:260},mesh=G.buildTerrain();
 assert.ok(mesh.indices.length>30000&&mesh.indices.every(i=>i<mesh.vertices.length/9));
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

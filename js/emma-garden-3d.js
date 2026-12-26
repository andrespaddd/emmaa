/*
 * Emma — the photographed garden as a grounded spatial diorama.
 * A common camera, lawn, relief hills, celestial sky and object contact points
 * replace independent sprite offsets. The ceramic pot is a lathed mesh with
 * an open rim and soil. Sculpted reliefs reuse the level 11 photographic art.
 * Hidden/back detail is inferred from the source views, not a 360° scan.
 */
(() => {
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,t)=>a+(b-a)*t;
const rad=d=>d*Math.PI/180;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const norm=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]};
const ATLAS=[
 ['path','fence','tree'],
 ['pond','arch','flower'],
 ['butterfly','bouquet','lantern'],
 ['pot','fruit','cloud']
];
const TYPES={path:{ground:true},fence:{foot:[.5,.84]},tree:{foot:[.5,.941]},pond:{ground:true},arch:{foot:[.5,.926]},
 flower:{foot:[.488,.809]},butterfly:{air:true},bouquet:{foot:[.484,.902]},lantern:{foot:[.516,.902]},
 pot:{foot:[.496,.832]},fruit:{attached:true},plant:{foot:[.484,.922],attached:true},shadow:{ground:true},cloud:{sky:true}};
const LANDSCAPES=['estate','primavera','autunno','inverno'];
const LAND_PATHS=['landscape','spring','autumn','winter'].map(name=>'./assets/emma-garden-'+name+'.webp');
// Full-resolution photographic textures do the fine detail; the geometry
// budget follows the size and silhouette of each object on a phone.
const MESH_SIZE={plant:58,tree:46,pot:40,arch:50,path:34,pond:48,fence:38,bouquet:36,lantern:36,flower:30,butterfly:26,fruit:24,cloud:26};
const MOBILE_MESH_SIZE={plant:40,tree:30,pot:32,arch:34,path:24,pond:34,fence:26,bouquet:24,lantern:24,flower:20,butterfly:18,fruit:18,cloud:18};
function mobileRenderer(){
 return !!(window.matchMedia?.('(pointer: coarse)')?.matches||((window.navigator?.maxTouchPoints||0)>0&&(window.innerWidth||800)<1100));
}
function pondHeight(u,v){
 const x=(u-.505)/.395,y=(v-.598)/.209,r=Math.hypot(x,y),a=Math.atan2(y,x);
 // The photographed stones are individually rounded. The calm water is
 // below the stone crest, not a tilted decal. Vegetation rises behind it.
 const rock=Math.exp(-(((r-.985)/.192)**2));
 const rounded=.62+.38*(.5+.5*Math.cos(a*15+.65));
 const reeds=.14*Math.exp(-(((u-.255)/.155)**2)-(((v-.315)/.13)**2));
 const moss=.065*Math.exp(-(((u-.71)/.22)**2)-(((v-.34)/.09)**2));
 const lilies=.013*Math.exp(-(((u-.51)/.115)**2)-(((v-.585)/.085)**2));
 return .009+.087*rock*rounded+reeds+moss+lilies;
}
const LEAVES=[[.35,.31,.16,.13,.11],[.65,.18,.17,.13,.12],[.73,.40,.19,.16,.10],[.27,.53,.18,.17,.095],[.53,.61,.20,.18,.16],[.73,.77,.15,.15,.11],[.38,.80,.14,.18,.09]];
function leafRelief(u,v){
 let h=0;
 for(const [x,y,rx,ry,z] of LEAVES)h=Math.max(h,z*Math.exp(-2*((u-x)**2/rx**2+(v-y)**2/ry**2)));
 return h;
}
// Chamfer distance to transparent space. It creates rounded contours instead
// of a uniform extruded silhouette, and preserves holes (e.g. the rose arch).
function distanceField(alpha,n){
 const d=new Float32Array(n*n);
 for(let i=0;i<d.length;i++)d[i]=alpha[i]>24?1e4:0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x;if(x===0||y===0||x===n-1||y===n-1)d[i]=Math.min(d[i],1);
  if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y)d[i]=Math.min(d[i],d[i-n]+1);
  if(x&&y)d[i]=Math.min(d[i],d[i-n-1]+1.414);
  if(y&&x<n-1)d[i]=Math.min(d[i],d[i-n+1]+1.414);
 }
 for(let y=n-1;y>=0;y--)for(let x=n-1;x>=0;x--){
  const i=y*n+x;if(x<n-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<n-1)d[i]=Math.min(d[i],d[i+n]+1);
  if(x<n-1&&y<n-1)d[i]=Math.min(d[i],d[i+n+1]+1.414);
  if(y<n-1&&x)d[i]=Math.min(d[i],d[i+n-1]+1.414);
 }return d;
}
function buildRelief(type,alpha,n,mobile=false,flat=false){
 if(alpha.length!==n*n||n<4||n>96)throw Error('Invalid garden relief mask');
 const distances=distanceField(alpha,n),rows=[];
 for(let y=0;y<n;y++){
  let left=n,right=-1;for(let x=0;x<n;x++)if(alpha[y*n+x]>20){left=Math.min(left,x);right=Math.max(right,x);}
  rows.push(right>=left?[(left+.5)/n,(right+.5)/n]:[.5,.5]);
 }
 const surfaceOnly=flat||(mobile&&['path','pond','cloud'].includes(type)),softContour=flat||mobile&&['plant','tree','arch','flower','bouquet','butterfly','cloud'].includes(type);
 const width=n+1,vCount=width*width,front=new Float32Array(vCount),back=new Float32Array(vCount),verts=[],indices=[];
 const sample=(x,y)=>distances[clamp(y,0,n-1)*n+clamp(x,0,n-1)]/n;
 const inside=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&alpha[y*n+x]>3;
 // Keep an extra cell of margin so the original antialiasing is sampled from
 // the source texture, not replaced with the geometry's pixel resolution.
 const solid=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&alpha[y*n+x]>100;
 const visible=(x,y)=>inside(x,y)||inside(x-1,y)||inside(x+1,y)||inside(x,y-1)||inside(x,y+1)||inside(x-1,y-1)||inside(x+1,y+1)||inside(x+1,y-1)||inside(x-1,y+1);
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const u=x/n,v=y/n,i=y*width+x;
  const d=(sample(x-1,y-1)+sample(x,y-1)+sample(x-1,y)+sample(x,y))/4;
  const r=Math.sqrt(clamp(d/.155,0,1)),edge=smooth(0,.026,d);
  let center=0,half=.006+.095*r;
  const [l,h]=rows[clamp(y,0,n-1)],rowRadius=(h-l)/2,rowMid=(l+h)/2;
  const curve=Math.sqrt(Math.max(0,1-((u-rowMid)/Math.max(rowRadius,.008))**2));
  switch(type){
   case 'pot':{
    // Round tapered ceramic body, oval mouth and raised lip. Its texture is
    // the real terracotta from level 11, including the heart and fine grain.
    const rim=.025*Math.exp(-(((v-.26)/.055)**2));
    half=.008+(rowRadius*.73*curve+rim)*edge;center=.018*Math.sin((v-.1)*Math.PI);break;
   }
   case 'fruit':half=.008+rowRadius*.86*curve*edge;center=.016;break;
   case 'tree':{
    const crown=1-smooth(.59,.76,v);
    half=.007+(.04+.19*crown)*r;
    center=crown*(.013*Math.sin(29*u+9*v)+.012*Math.cos(21*v-5*u))*edge;break;
   }
   case 'plant':{
    const h=leafRelief(u,v);
    const crown=1-smooth(.78,.93,v);
    center=(h*.72-.025+Math.sin(22*u+7*v)*.009)*edge*crown;
    half=.003+(.12*r+h*.29)*edge*crown;break;
   }
   case 'bouquet':center=(leafRelief(u,v)*.58+Math.sin(u*19-v*11)*.016)*edge;half=.006+.18*r;break;
   case 'arch':half=.006+.098*r;center=.008*Math.cos(u*22)*edge;break;
   case 'fence':half=.006+.047*r;center=.011*Math.cos(u*68)*edge;break;
   case 'pond':center=pondHeight(u,v)*edge;half=.003+.015*r*edge;break;
   case 'path':center=.004*edge;half=.0025+.007*r+.003*Math.sin(v*53)*edge;break;
   case 'flower':center=.025*Math.sin(u*24)*edge;half=.006+.085*r;break;
   case 'lantern':half=.008+rowRadius*.56*curve*edge;center=.01;break;
   case 'butterfly':center=(Math.abs(u-.5)*.23-.04)*edge;half=.004+.023*r;break;
  }
  front[i]=center+half;back[i]=center-half;
 }
 const at=(grid,x,y)=>grid[clamp(y,0,n)*width+clamp(x,0,n)];
 function push(u,v,z,normal,side,tu=u,tv=v){verts.push(u,v,z,...normal,side,tu,tv);return verts.length/9-1;}
 for(const [grid,side,sign] of (surfaceOnly?[[front,0,1]]:[[front,0,1],[back,1,-1]]))for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const dx=(at(grid,x+1,y)-at(grid,x-1,y))*n/2,dy=(at(grid,x,y+1)-at(grid,x,y-1))*n/2;
  push(x/n,y/n,grid[y*width+x],norm(-dx*sign,dy*sign,sign),side);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(!visible(x,y))continue;
  const a=y*width+x,b=a+1,c=a+width+1,d=a+width;
  indices.push(a,d,b,b,d,c);
  if(!surfaceOnly)indices.push(a+vCount,b+vCount,d+vCount,b+vCount,c+vCount,d+vCount);
  // Close the shell on its opaque outline (not the padded antialias margin).
  // Closing the padded margin creates tiny detached dark slivers in an orbit.
  // The back of ground relief is fully hidden by the 3D lawn; thin foliage
  // uses its original alpha contour rather than opaque square edge caps.
  if(surfaceOnly||softContour||!solid(x,y))continue;
  // On these side walls sample the
  // nearest opaque source texel, so the photographic material wraps the edge.
  for(const [nx,ny,p,q,nn] of [[x,y-1,a,b,[0,1,0]],[x+1,y,b,c,[1,0,0]],[x,y+1,c,d,[0,-1,0]],[x-1,y,d,a,[-1,0,0]]]){
   if(solid(nx,ny))continue;
   let sx=x,sy=y,best=-1;
   for(let j=Math.max(0,y-3);j<=Math.min(n-1,y+3);j++)for(let k=Math.max(0,x-3);k<=Math.min(n-1,x+3);k++){
    const score=alpha[j*n+k]-Math.hypot(k-x,j-y)*18;
    if(score>best){best=score;sx=k;sy=j;}
   }
   // Geometry coordinates and texture coordinates coincide at the front. For
   // the narrow side closing strip the shader samples a small inward offset.
   const vv=[p,q].map(k=>[k%width/n,Math.floor(k/width)/n,k]);
   const start=verts.length/9,tu=(sx+.5)/n,tv=(sy+.5)/n;
   for(const [u,v,k] of vv)push(u,v,front[k],nn,2,tu,tv);
   for(const [u,v,k] of vv)push(u,v,back[k],nn,2,tu,tv);
   indices.push(start,start+2,start+1,start+1,start+2,start+3);
  }
 }
 // Indexed faces share the two grids; the boundary faces close the volume.
 return {vertices:new Float32Array(verts),indices:new Uint16Array(indices),front,back,n};
}
// The blossom layer: the same sculpted surface, lifted forward, with every
// flower gently domed.
function buildFront(base,alpha,n,lift){
 const width=n+1,vertices=new Float32Array(width*width*9),front=new Float32Array(width*width),indices=[],field=distanceField(alpha,n);
 const at=(x,y)=>clamp(y,0,n)*width+clamp(x,0,n);
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const d=field[clamp(y,0,n-1)*n+clamp(x,0,n-1)]/n;
  front[at(x,y)]=base.front[at(x,y)]+lift+.045*Math.sqrt(clamp(d/.05,0,1));
 }
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const i=at(x,y),dx=(front[at(x+1,y)]-front[at(x-1,y)])*n/2,dy=(front[at(x,y+1)]-front[at(x,y-1)])*n/2;
  vertices.set([x/n,y/n,front[i],...norm(-dx,dy,1),0,x/n,y/n],i*9);
 }
 const inside=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&alpha[y*n+x]>3;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let seen=false;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)seen=seen||inside(x+k,y+j);
  if(!seen)continue;
  const a=y*width+x,b=a+1,c=a+width+1,d=a+width;indices.push(a,d,b,b,d,c);
 }
 return {vertices,indices:new Uint16Array(indices),front,back:front,n};
}
// A single Euclidean scene: the lawn is a plane with a visible horizon.
const HORIZON=.38,GROUND=.91,FOCAL=2.35;
function groundDepth(y,view){
 const h=view.height,D=h*FOCAL,v=y/h;
 return clamp(D*(v-GROUND)/Math.max(.012,v-HORIZON),-D*3.4,D*.78);
}
// Far supports are drawn nearer than a strict ground plane would put them, so
// fence and trees stay in the picture while the camera turns.
function depthAt(y,view){
 const z=groundDepth(y,view),D=view.height*FOCAL,near=.3*D,far=.68*D;
 return z>=-near?z:-(near+(far-near)*(1-Math.exp((z+near)/(far-near))));
}
function unproject(p,z,view){
 const {width:w,height:h}=view,D=h*FOCAL;
 return [(p[0]-w/2)*(D-z)/D,(h/2-p[1])*(D-z)/D,z];
}
function groundPoint(p,view){return unproject(p,groundDepth(p[1],view),view);}
function projectWorld(p,view){
 const D=view.height*FOCAL;
 return {x:view.width/2+p[0]*D/(D-p[2]),y:view.height/2-p[1]*D/(D-p[2]),z:p[2]};
}
function orbitPoint(p,view,yaw=0,pitch=0){
 const k=(.5-HORIZON)/FOCAL,inv=1/Math.hypot(1,k);
 const pivot=view.pivot||groundPoint([view.width*.5,view.height*GROUND],view);
 const x=p[0]-pivot[0],y=p[1]-pivot[1],z=p[2]-pivot[2];
 const gy=(y+k*z)*inv,gz=(z-k*y)*inv,a=rad(yaw),b=rad(pitch);
 const rx=Math.cos(a)*x-Math.sin(a)*gz,rz=Math.sin(a)*x+Math.cos(a)*gz;
 const ry=Math.cos(b)*gy-Math.sin(b)*rz,zz=Math.sin(b)*gy+Math.cos(b)*rz;
 return [rx+pivot[0],(ry-k*zz)*inv+pivot[1],(k*ry+zz)*inv+pivot[2]];
}
function projectPoint(p,z,view,yaw=0,pitch=0){return projectWorld(orbitPoint(unproject(p,z,view),view,yaw,pitch),view);}
function point(box,u,v){return [box.origin[0]+box.axisX[0]*u+box.axisY[0]*v,box.origin[1]+box.axisX[1]*u+box.axisY[1]*v];}
function depthCenter(model,u,v){
 if(!model?.front)return 0;const n=model.n,i=clamp(Math.round(v*n),0,n)*(n+1)+clamp(Math.round(u*n),0,n);
 return (model.front[i]+model.back[i])*.5;
}
function terrainTile(view){
 const aspect=view.width/view.height,ratio=1.5, sx=Math.min(1,aspect/ratio),sy=Math.min(1,ratio/aspect);
 return [(1-sx)/2,(1-sy)/2,sx,sy];
}
// The extended textured surface wraps around the garden. Its actual depth is
// solved in the vertex shader: flat lawn, raised hedge, distant hills, sky.
function buildTerrain(nx=72,ny=52){
 const verts=[],indices=[];
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  const u=-2.2+x/nx*5.4,v=-1.05+y/ny*3.1;
  verts.push(u,v,0,0,1,0,0,u,v);
 }
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const a=y*(nx+1)+x,b=a+1,c=a+nx+1,d=c+1;indices.push(a,c,b,b,c,d);
 }
 return {vertices:new Float32Array(verts),indices:new Uint16Array(indices)};
}
function terrainDepth(u,v,view){
 const tile=terrainTile(view),tv=tile[1]+v*tile[3],tx=tile[0]+u*tile[2],D=view.height*FOCAL;
 const ground=depthAt(v*view.height,view);
 const hedge=.565-.028*Math.cos(tx*2*Math.PI);
 const far=-D*(1.7+.16*Math.cos(tx*3.7));
 const hill=mix(far,-D*.8,smooth(.29,hedge,tv));
 return mix(hill,ground,smooth(hedge-.025,hedge+.024,tv));
}
function smoothView(current,target,dt,returning=false,mobile=false){
 return mix(current,target,1-Math.exp(-clamp(dt,0,.1)/(returning?(mobile?.085:.115):(mobile?.026:.045))));
}
// Calibrated to the actual pot tile: the reference rings follow the original
// tapered silhouette, curved lip and oval opening rather than a generic pot.
// Every reference point is unprojected onto a fixed 3D ring. The hidden clay
// wraps around the side; the decorative heart is only on the photographed face.
const POT_PROFILE=[
 [.832,.215,.038],[.811,.239,.038],[.716,.267,.040],[.612,.294,.041],[.512,.321,.043],
 [.422,.343,.049],[.368,.355,.053],[.346,.375,.060],[.285,.386,.069],
 [.215,.388,.087],[.214,.338,.065],[.229,.321,.050]
];
function buildPot(box,view,segments=48){
 const D=view.height*FOCAL,k=(.5-HORIZON)/FOCAL,inv=1/Math.hypot(1,k),foot=point(box,.496,POT_PROFILE[0][0]),base=groundPoint(foot,view);
 const centerAt=v=>{
  const sy=view.height/2-point(box,.496,v)[1],rise=(sy*(D-base[2])/D-base[1])/(inv*(1+sy*k/D));
  return [base[0],base[1]+rise*inv,base[2]+rise*k*inv];
 };
 const mouth=centerAt(.215),soil=centerAt(.249),verts=[],indices=[];
 // The entire pot is a stable surface of revolution with a slightly
 // oval footprint, fitted to the reference photo. Keeping every ring level
 // and the same aspect ratio avoids a lip that changes shape during orbit.
 const det=box.axisX[0]*box.axisY[1]-box.axisX[1]*box.axisY[0];
 function local(p){
  const x=p.x-box.origin[0],y=p.y-box.origin[1];
  return [(x*box.axisY[1]-y*box.axisY[0])/det,(y*box.axisX[0]-x*box.axisX[1])/det];
 }
 function ring([v,r,ry],idx,kind='body'){
  const c0=centerAt(idx===POT_PROFILE.length-1?.249:v);
  const radiusX=r*box.size*(D-c0[2])/D,radiusZ=radiusX*mix(1.16,1.42,1-smooth(.22,.83,v));
  for(let j=0;j<=segments;j++){
   const a=j/segments*Math.PI*2,s=Math.sin(a),c=Math.cos(a),u=.496+r*s,pv=v+ry*c;
   const z=c0[2]+radiusZ*c*inv;
   const projected=projectWorld([c0[0]+radiusX*s,c0[1]-k*radiusZ*c*inv,z],view);
   const [physicalU,physicalV]=local(projected);
   // Front UV is the exact reference view. At the rear, sample clay from
   // the nearest flank rather than duplicating the heart and leaf motif.
   let tu=u,tv=pv;
   if(kind==='soil'){tu=.496+r*s*.94;tv=.221+ry*c*.90;}
   else if(c<0&&idx<9){
    const t=-c,flank=.496+(s<0?-1:1)*r*.74;
    tu=mix(.496+r*s,flank,smooth(0,.84,t));tv=v+ry*Math.abs(c)*.72;
   }else if(c<0&&idx===9){tv=v+ry*c;}
   const inset=kind==='soil'?0:.0035;
   tu=mix(tu,.496,inset/Math.max(r,.01));
   // Ring normals are stable in world space, not derived from texture UVs.
   const n=kind==='soil'||idx>=9?[0,inv,k*inv]:norm(s,-k*c*inv,c*inv*.84);
   verts.push(physicalU,physicalV,(z-base[2])/box.size,...n,c<0?1:0,tu,tv);
  }
 }
 POT_PROFILE.forEach((r,i)=>ring(r,i));
 for(let i=0;i<POT_PROFILE.length-1;i++)for(let j=0;j<segments;j++){
  const a=i*(segments+1)+j,b=a+1,c=a+segments+1,d=c+1;indices.push(a,c,b,b,c,d);
 }
 // The soil closes the interior below the inside of the lip, not above it.
 const outer=(POT_PROFILE.length-1)*(segments+1),mid=verts.length/9;
 verts.push(.496,.249,(soil[2]-base[2])/box.size,0,inv,k*inv,0,.496,.229);
 for(let j=0;j<segments;j++)indices.push(outer+j,mid,outer+j+1);
 const bottom=verts.length/9;verts.push(.496,POT_PROFILE[0][0],0,0,-inv,-k*inv,1,.496,.830);
 for(let j=0;j<segments;j++)indices.push(j,j+1,bottom);
 return {vertices:new Float32Array(verts),indices:new Uint16Array(indices),soil,base,mouth};
}
function cameraMatrix(yaw,pitch){
 const v={width:1,height:1,pivot:[0,0,0]};
 return [[1,0,0],[0,1,0],[0,0,1]].flatMap(p=>orbitPoint(p,v,yaw,pitch));
}
// Cap physical pixels, not texture resolution. Reduce only the drawing buffer
// on slower devices, retaining the source art and the same model geometry.
const PIXEL_TIERS=[{dpr:2,pixels:700000},{dpr:1.6,pixels:430000},{dpr:1.25,pixels:250000}];
const MOBILE_PIXEL_TIERS=[{dpr:2.2,pixels:480000},{dpr:1.7,pixels:290000},{dpr:1.3,pixels:170000},{dpr:.95,pixels:95000}];
function renderRatio(w,h,dpr=1,tier=0,mobile=false){
 const tiers=mobile?MOBILE_PIXEL_TIERS:PIXEL_TIERS,q=tiers[clamp(tier,0,tiers.length-1)];
 return Math.max(mobile?.8:1,Math.min(dpr,q.dpr,Math.sqrt(q.pixels/Math.max(1,w*h))));
}
function performanceTier(state,ms,mobile=false){
 if(ms<1||ms>(mobile?400:100))return state;
 const slow=ms>(mobile?22:25)?state.slow+1:Math.max(0,state.slow-1);
 if(slow>=(mobile?3:7)&&state.tier<(mobile?MOBILE_PIXEL_TIERS:PIXEL_TIERS).length-1)return {tier:state.tier+1,slow:0};
 return {tier:state.tier,slow};
}
const ID=[1,0,0,0,1,0,0,0,1];
function multiply(a,b){const r=new Array(9).fill(0);for(let c=0;c<3;c++)for(let i=0;i<3;i++)for(let k=0;k<3;k++)r[c*3+i]+=a[k*3+i]*b[c*3+k];return r;}
function colorMatrix(filter){
 let out=ID;
 for(const m of String(filter||'').matchAll(/\b(brightness|saturate|hue-rotate)\((-?[\d.]+)(%|deg|rad|turn)?\)/g)){
  let v=Number(m[2]);if(m[3]==='%')v/=100;
  let a;
  if(m[1]==='brightness')a=[v,0,0,0,v,0,0,0,v];
  else if(m[1]==='saturate')a=[.213+.787*v,.213-.213*v,.213-.213*v,.715-.715*v,.715+.285*v,.715-.715*v,.072-.072*v,.072-.072*v,.072+.928*v];
  else{
   const t=m[3]==='rad'?v:m[3]==='turn'?v*2*Math.PI:rad(v),c=Math.cos(t),s=Math.sin(t);
   a=[.213+.787*c-.213*s,.213-.213*c+.143*s,.213-.213*c-.787*s,
    .715-.715*c-.715*s,.715+.285*c+.140*s,.715-.715*c+.715*s,
    .072-.072*c+.928*s,.072-.072*c-.283*s,.072+.928*c+.072*s];
  }
  out=multiply(a,out);
 }return out;
}
function cssNumber(value,base=1){return String(value).endsWith('%')?parseFloat(value)*base/100:parseFloat(value)||0;}
function placement(el,root){
 // Reuse the exact CSS composition rather than guessing new positions.
 // Includes the canopy's live movement, mirrored decorations, the pot scale,
 // and different phone aspect ratios. No layout reads occur in the draw loop.
 let matrix=new DOMMatrix(),col=ID,opacity=1,cur=el,w=el.offsetWidth,h=el.offsetHeight;
 if(!w||!h)return null;
 while(cur&&cur!==root){
  const style=getComputedStyle(cur),cw=cur.offsetWidth,ch=cur.offsetHeight;
  const origin=style.transformOrigin.split(/\s+/),ox=cssNumber(origin[0],cw),oy=cssNumber(origin[1],ch);
  let local=new DOMMatrix().translate(cur.offsetLeft+ox,cur.offsetTop+oy);
  const t=style.translate||'none';if(t!=='none'){const a=t.split(/\s+/);local=local.translate(cssNumber(a[0],cw),cssNumber(a[1]||0,ch));}
  const rotate=style.rotate||'none';if(rotate!=='none')local=local.rotate(parseFloat(rotate)||0);
  const scale=style.scale||'none';if(scale!=='none'){const a=scale.split(/\s+/).map(Number);local=local.scale(a[0],a[1]??a[0]);}
  if(style.transform&&style.transform!=='none')local=local.multiply(new DOMMatrix(style.transform));
  matrix=local.translate(-ox,-oy).multiply(matrix);col=multiply(colorMatrix(style.filter),col);
  opacity*=Number(style.opacity||1);cur=cur.parentElement;
 }
 if(cur!==root)return null;
 const a=matrix.transformPoint({x:0,y:0}),b=matrix.transformPoint({x:w,y:0}),c=matrix.transformPoint({x:0,y:h});
 return {origin:[a.x,a.y],axisX:[b.x-a.x,b.y-a.y],axisY:[c.x-a.x,c.y-a.y],
  size:Math.hypot(b.x-a.x,b.y-a.y),color:col,opacity};
}
function loadImage(path){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Garden texture not available'));image.src=path;});}
function extractAlpha(image,columns,rows,x,y,n){
 const c=document.createElement('canvas');c.width=n;c.height=n;const ctx=c.getContext('2d',{willReadFrequently:true});
 const w=(image.naturalWidth||image.width)/columns,h=(image.naturalHeight||image.height)/rows;ctx.drawImage(image,x*w,y*h,w,h,0,0,n,n);
 const data=ctx.getImageData(0,0,n,n).data,alpha=new Uint8Array(n*n);for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];return alpha;
}
// Split the pink blossoms from the leaves: they get their own layer in front,
// and the hole they leave is filled with the surrounding foliage.
function separateBlossoms(image,regions){
 const W=image.naturalWidth||image.width,H=image.naturalHeight||image.height;
 const base=document.createElement('canvas'),front=document.createElement('canvas');
 base.width=front.width=W;base.height=front.height=H;
 const b=base.getContext('2d',{willReadFrequently:true}),f=front.getContext('2d');
 b.drawImage(image,0,0);
 for(const [x,y,w,h] of regions){
  const photo=b.getImageData(x,y,w,h),p=photo.data,flowers=f.createImageData(w,h),q=flowers.data;
  let mask=new Uint8Array(w*h),holes=[];
  for(let i=0;i<mask.length;i++){const j=i*4;mask[i]=p[j+3]>60&&p[j]>150&&p[j]-p[j+1]>32&&p[j+2]>p[j+1]-22?1:0;}
  // Grow the mask so petal edges and golden centres travel with the flower.
  for(let pass=0;pass<2;pass++){const grown=mask.slice();for(let i=w;i<mask.length-w;i++)if(!mask[i]&&p[i*4+3]>60&&(mask[i-1]||mask[i+1]||mask[i-w]||mask[i+w]))grown[i]=1;mask=grown;}
  // Anything enclosed by petals (the golden centre) belongs to the flower too.
  const open=new Uint8Array(w*h),queue=[];
  const visit=i=>{if(!open[i]&&!mask[i]){open[i]=1;queue.push(i);}};
  for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
  while(queue.length){const i=queue.pop(),x=i%w;if(x)visit(i-1);if(x<w-1)visit(i+1);if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w);}
  for(let i=0;i<mask.length;i++)if(!mask[i]&&!open[i]&&p[i*4+3]>60)mask[i]=1;
  // Flowers on the outline leave nothing behind, so the sky shows through.
  const outline=i=>{for(let d=1;d<=7;d+=2)for(const k of [i-d,i+d,i-d*w,i+d*w])if(k<0||k>=w*h||p[k*4+3]<60)return true;return false;};
  const rim=[];
  for(let i=0;i<mask.length;i++)if(mask[i]){for(let c=0;c<4;c++)q[i*4+c]=p[i*4+c];if(outline(i))rim.push(i);else holes.push(i);}
  for(const i of rim){p[i*4+3]=0;mask[i]=0;}
  for(let pass=0;pass<24&&holes.length;pass++){
   const left=[],filled=[];
   for(const i of holes){
    let r=0,g=0,l=0,n=0;
    for(const k of [i-1,i+1,i-w,i+w,i-w-1,i+w+1]){if(k<0||k>=mask.length||mask[k]||p[k*4+3]<140)continue;r+=p[k*4];g+=p[k*4+1];l+=p[k*4+2];n++;}
    if(n){p[i*4]=r/n*.985;p[i*4+1]=g/n*.99;p[i*4+2]=l/n*.985;filled.push(i);}else left.push(i);
   }
   for(const i of filled)mask[i]=0;holes=left;
  }
  for(const i of holes){p[i*4]=70;p[i*4+1]=96;p[i*4+2]=46;}
  b.putImageData(photo,x,y);f.putImageData(flowers,x,y);
 }
 return {base,front};
}
// Keep CPU geometry in memory for quick repeated previews. GPU resources
// belong only to the currently open level-12 scene and are released on exit.
const artworkPromises=new Map();
function prepareArtwork(mobile=mobileRenderer()){
 if(!artworkPromises.has(mobile)){
  const promise=Promise.all([loadImage('./assets/emma-garden-props.webp'),loadImage('./assets/emma-plant-growth.webp'),...LAND_PATHS.map(loadImage),loadImage('./assets/emma-garden-moon.webp')]).then(([props,plant,...landscapes])=>{
   const models=[],sizes=mobile?MOBILE_MESH_SIZE:MESH_SIZE;
   const tw=props.naturalWidth/3,th=props.naturalHeight/4,half=plant.naturalWidth/2,tall=plant.naturalHeight/2;
   // arch, bouquet and flower bed have blossoms worth a layer of their own
   const garden=separateBlossoms(props,[[tw,th,tw,th],[tw,th*2,tw,th],[tw*2,th,tw,th]]);
   const crown=separateBlossoms(plant,[[half,tall,half,tall]]);
   for(let y=0;y<ATLAS.length;y++)for(let x=0;x<ATLAS[y].length;x++){
    const type=ATLAS[y][x];if(type==='pot')continue;const n=sizes[type],tile=[x/3,y/4,1/3,1/4];
    const geometry=buildRelief(type,extractAlpha(garden.base,3,4,x,y,n),n,mobile,true);
    models.push({type,geometry,texture:0,tile});
    if(['arch','bouquet','flower'].includes(type))models.push({type:type+'-front',geometry:buildFront(geometry,extractAlpha(garden.front,3,4,x,y,n),n,.02),texture:3,tile});
   }
   const n=sizes.plant,leaves=buildRelief('plant',extractAlpha(crown.base,2,2,1,1,n),n,mobile,true);
   models.push({type:'plant',geometry:leaves,texture:1,tile:[.5,.5,.5,.5]});
   models.push({type:'plant-front',geometry:buildFront(leaves,extractAlpha(crown.front,2,2,1,1,n),n,.025),texture:4,tile:[.5,.5,.5,.5]});
   return {images:[garden.base,crown.base,...landscapes,garden.front,crown.front],models};
  }).catch(error=>{artworkPromises.delete(mobile);throw error;});
  artworkPromises.set(mobile,promise);
 }return artworkPromises.get(mobile);
}
// One baked world position per vertex; only the camera and a few uniforms move.
const BATCH_STRIDE=20;
function vertexDepth(item,view,u,vv,depth,px,py){
 const D=view.height*FOCAL,k=(.5-HORIZON)/FOCAL;
 if(item.mode===1)return depthAt(py,view)+item.layer+depth*item.size/Math.max(.075,k-(view.height*.5-py)/D);
 if(item.mode===2)return terrainDepth(u,vv,view)-.6;
 // "bend" curves fence and trees towards the viewer at the sides, around the garden.
 const side=(px-view.width*.5)/(view.width*.5);
 return item.layer+depth*item.size+(item.bend||0)*D*side*side;
}
function batchWorld(item,model,vertex,view){
 const v=model.vertices,i=vertex*9,p=point(item,v[i],v[i+1]);
 return unproject(p,vertexDepth(item,view,v[i],v[i+1],v[i+2],p[0],p[1]),view);
}
const KIND_ORDER={terrain:0,cloud:1,shadow:2,props:3,propsFront:4,plant:5,plantFront:6};
function batchKind(item){
 if(item.type==='terrain'||item.type==='cloud'||item.type==='shadow')return item.type;
 return ['props','plant','','propsFront','plantFront'][item.mesh.texture];
}
function batchScene(items,view){
 const out=[],open=new Map();
 for(const item of items){
  const m=item.mesh;if(!m?.model?.indices.length)continue;
  const kind=batchKind(item),count=m.model.vertices.length/9;let b=open.get(kind);
  if(!b||b.vertexCount+count>65000){b={kind,texture:m.texture,entries:[],vertexCount:0,indexCount:0};out.push(b);open.set(kind,b);}
  b.entries.push(item);b.vertexCount+=count;b.indexCount+=m.model.indices.length;
 }
 const D=view.height*FOCAL;
 return out.sort((a,b)=>KIND_ORDER[a.kind]-KIND_ORDER[b.kind]).map(b=>{
  const vertices=new Float32Array(b.vertexCount*BATCH_STRIDE),indices=new Uint16Array(b.indexCount);
  const ground=b.kind==='terrain'||b.kind==='shadow';let base=0,offset=0;
  for(const item of b.entries){
   const model=item.mesh.model,tile=item.mesh.tile,v=model.vertices,type=item.type,c=item.color||ID;
   const shadeStrength=type==='pond'?.85:type==='pot'?.35:.48;
   const sway=item.sway||0,flag=type==='butterfly'?2:type==='cloud'?1:0;
   const centerX=item.origin[0]+item.axisX[0]*.5+item.axisY[0]*.5;
   for(let j=0;j<v.length;j+=9){
    const u=v[j],vv=v[j+1];
    const px=item.origin[0]+item.axisX[0]*u+item.axisY[0]*vv,py=item.origin[1]+item.axisX[1]*u+item.axisY[1]*vv;
    const z=vertexDepth(item,view,u,vv,v[j+2],px,py),i=(base+j/9)*BATCH_STRIDE,f=(D-z)/D;
    vertices[i]=(px-view.width*.5)*f;vertices[i+1]=(view.height*.5-py)*f;vertices[i+2]=z;
    vertices[i+3]=ground?v[j+7]:tile[0]+clamp(v[j+7],.001,.999)*tile[2];
    vertices[i+4]=ground?v[j+8]:tile[1]+clamp(v[j+8],.001,.999)*tile[3];
    const nx=v[j+3]*(item.axisX[0]<0?-1:1);
    vertices[i+5]=(.085*(nx*-.436+v[j+4]*.698+v[j+5]*.567)-.015*smooth(.15,1,v[j+6]))*shadeStrength;
    vertices[i+6]=item.opacity;
    for(let n=0;n<9;n++)vertices[i+7+n]=c[n];
    const rise=sway?clamp((item.swayFoot-py)/item.swayHeight,0,1):0;
    vertices[i+16]=sway*rise*rise;vertices[i+17]=item.id||0;
    vertices[i+18]=flag===2?(px-centerX)*f:0;vertices[i+19]=flag;
   }
   for(const i of model.indices)indices[offset++]=base+i;
   base+=v.length/9;
  }
  return {kind:b.kind,texture:b.texture,vertices,indices};
 });
}
const VERTEX_SHADER=`
 attribute vec3 aPosition;attribute vec2 aTex;attribute vec2 aMeta;
 attribute vec3 aColor0,aColor1,aColor2;attribute vec4 aAnim;
 uniform vec3 uPivot,uHit;uniform mat3 uRotation;uniform vec4 uProjection,uLamp;
 uniform float uTime,uWind,uLampRadius;uniform vec2 uHazeRange;
 varying vec2 vUV,vMeta;varying vec3 vColor0,vColor1,vColor2;varying float vHaze,vGlow;
 void main(){
   vec3 p=aPosition;float id=aAnim.y;
   if(aAnim.x>0.){
     float t=uTime*1.45+id*2.1+p.y*.021;
     p.x+=(sin(t)*.72+sin(t*2.3+1.3)*.28)*aAnim.x*uWind;
     if(abs(id-uHit.x)<.5)p.x+=sin(uHit.y*19.)*aAnim.x*3.4*uHit.z;
   }
   if(aAnim.w>1.5){
     float flap=abs(sin(uTime*7.5+id*3.));
     p.x+=sin(uTime*.55+id)*17.-aAnim.z*flap*.62;
     p.y+=sin(uTime*1.3+id*2.)*9.+flap*abs(aAnim.z)*.16;
     p.z+=cos(uTime*.55+id)*24.;
   }else if(aAnim.w>.5){p.x+=sin(uTime*.04+id*2.)*24.;}
   vHaze=clamp((-p.z-uHazeRange.x)/(uHazeRange.y-uHazeRange.x),0.,1.);
   vec3 l=(p-uLamp.xyz)/uLampRadius;vGlow=uLamp.w/(1.+dot(l,l)*dot(l,l)*3.);
   vec3 view=uRotation*(p-uPivot)+uPivot;
   float w=uProjection.z-view.z;
   gl_Position=vec4(view.x*uProjection.x,view.y*uProjection.y,uProjection.w*w-uProjection.z*.120724346,w);
   vUV=aTex;vMeta=aMeta;vColor0=aColor0;vColor1=aColor1;vColor2=aColor2;
 }`;
const FRAGMENT_SHADER=`
 precision mediump float;
 uniform sampler2D uAtlas,uMoonArt;uniform vec4 uTile,uSky,uSun,uMoon;
 uniform mat3 uColor;uniform vec2 uViewport,uRim;
 uniform float uShade,uMode,uRimAmount;uniform vec3 uHazeColor,uRimColor;
 varying vec2 vUV,vMeta;varying vec3 vColor0,vColor1,vColor2;varying float vHaze,vGlow;
 float mirrorUV(float v){return 1.-abs(mod(v,2.)-1.);}
 vec3 lamp(vec3 c){return c+c*vGlow*vec3(.95,.6,.24)+vec3(.085,.052,.015)*vGlow;}
 void main(){
  if(uMode>.5&&uMode<1.5){vec2 q=(vUV-.5)*2.;float r=max(0.,1.-dot(q,q));float a=r*r*.34*vMeta.y;gl_FragColor=vec4(vec3(.07,.11,.09)*a,a);return;}
  if(uMode>1.5){
   vec2 t=uTile.xy+vUV*uTile.zw;
   float ty=t.y;
   // Continue the photographed clouds and grass outside the source framing
   // without stretching the image's first/last row into vertical stripes.
   if(ty<0.)ty=.25*mirrorUV(-ty/.25);
   if(ty>1.)ty=1.-.33*mirrorUV((ty-1.)/.33);
   vec2 tex=vec2(clamp(mirrorUV(t.x),.001,.999),clamp(ty,.001,.999));
   vec3 color=clamp(uColor*texture2D(uAtlas,tex).rgb,0.,1.);
   float sky=1.-smoothstep(.24,.56,t.y);float daylight=uSky.x,night=uSky.y,warm=uSky.z,cover=uSky.w;
   color=mix(color,vec3(.07,.12,.25),night*(.23+.61*sky));
   color=mix(color,vec3(.73,.88,.99),max(0.,daylight-warm)*sky*.27);
   if(sky>.005&&uSun.z>.005){
    vec2 sun=(vUV-uSun.xy)*vec2(uViewport.x/uViewport.y,1.);
    float glow=exp(-dot(sun,sun)*42.)*.48+exp(-dot(sun,sun)*320.)*.72;
    color=mix(color,vec3(1.,.89,.63),clamp(glow*uSun.z*sky*(1.-cover*.82),0.,1.));
   }
   if(sky>.005&&night>.005){
    vec2 moon=(vUV-uMoon.xy)*vec2(uViewport.x/uViewport.y,1.)/.165+.5;
    if(moon.x>0.&&moon.y>0.&&moon.x<1.&&moon.y<1.){
     vec4 m=texture2D(uMoonArt,moon);color=mix(color,m.rgb/max(m.a,.004),m.a*night*sky*(1.-cover*.85));
    }
    vec2 st=(t+vec2(.073,.021))*vec2(65.,36.);
    vec2 cell=floor(st),delta=fract(st)-.5;
    vec2 h=fract(cell*vec2(.1031,.11369));h+=dot(h,h.yx+19.19);float rnd=fract(h.x*h.y);
    float star=(1.-smoothstep(.025,.12,length(delta)))*step(.89,rnd)*night*sky*(1.-cover);
    color=mix(color,vec3(.89,.95,1.),star*.86);
   }
   color=mix(color,mix(vec3(.58,.63,.69),vec3(.21,.27,.39),night),cover*sky*.77);
   gl_FragColor=vec4(mix(lamp(color),color,sky),1.);return;
  }
  vec4 art=texture2D(uAtlas,vUV,vHaze*.5-.7);
  if(art.a<.03)discard;
  vec3 rgb=art.rgb/art.a;
  vec3 color=clamp((vColor0*rgb.r+vColor1*rgb.g+vColor2*rgb.b)*(1.+vMeta.x*uShade),0.,1.);
  // Rim light: the edges facing the sun (or the moon) catch a little light.
  float edge=max(art.a-texture2D(uAtlas,vUV+uRim).a,0.);
  color+=uRimColor*edge*uRimAmount;
  color=mix(color,uHazeColor,vHaze*.13);
  float a=art.a*vMeta.y;
  gl_FragColor=vec4(clamp(lamp(color),0.,1.)*a,a);
 }`;
// Fireflies and pond ripples: a handful of points, all moved on the GPU.
const SPARK_VERTEX=`
 attribute vec4 aSeed;
 uniform vec3 uPivot;uniform mat3 uRotation;uniform vec4 uProjection,uRipple;uniform vec2 uViewport;
 uniform float uTime,uPixel;uniform mediump float uMode;
 varying float vLight;
 void main(){
  float D=uProjection.z,size;vec3 p;
  if(uMode>.5){p=uRipple.xyz;size=(20.+74.*uRipple.w)*uPixel;vLight=1.-uRipple.w;}
  else{
   float t=uTime*(.22+aSeed.w*.3);
   p=vec3((aSeed.x-.5)*uViewport.x*1.1+sin(t+aSeed.z*31.)*24.,uViewport.y*(-.33+aSeed.y*.55)+sin(t*1.7+aSeed.x*17.)*13.,D*(aSeed.z*.62-.4));
   p.xy*=(D-p.z)/D;
   vLight=smoothstep(.2,1.,.5+.5*sin(uTime*(1.+aSeed.w*1.6)+aSeed.y*40.));
   size=(9.+aSeed.w*8.)*uPixel;
  }
  vec3 view=uRotation*(p-uPivot)+uPivot;float w=D-view.z;
  gl_Position=vec4(view.x*uProjection.x,view.y*uProjection.y,uProjection.w*w-D*.120724346,w);
  gl_PointSize=size*D/max(w,1.);
 }`;
const SPARK_FRAGMENT=`
 precision mediump float;uniform float uMode;varying float vLight;
 void main(){
  vec2 q=(gl_PointCoord-.5)*2.;
  if(uMode>.5){q.y*=2.7;float ring=1.-smoothstep(0.,.2,abs(length(q)-.78));float a=ring*vLight*.7;gl_FragColor=vec4(vec3(.88,.96,1.)*a,a);return;}
  float d=dot(q,q);float glow=max(0.,exp(-d*20.)+exp(-d*4.)*.34-.012)*vLight;
  gl_FragColor=vec4(vec3(1.,.87,.5)*glow,0.);
 }`;
const SWAY={plant:2.5,fruit:2.5,tree:2.1,arch:.8,flower:2,bouquet:1.6};
const BEND={fence:.1,tree:.06};
const FRONT_LIFT={plant:.065,arch:.045,bouquet:.055,flower:.035};
const SHADOWED=['fence','tree','arch','flower','bouquet','lantern'];
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function create(canvas,motion=()=>true,onLost=()=>{}){
 const mobile=mobileRenderer();
 const options={alpha:true,antialias:!mobile,premultipliedAlpha:true,depth:true,powerPreference:'high-performance'};
 const modern=canvas.getContext('webgl2',options),gl=modern||canvas.getContext('webgl',options);if(!gl)return null;
 const world=canvas.parentElement,root=world?.querySelector('.garden-objects');if(!root)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
 const link=(vertex,fragment,uniforms,attributes)=>{
  const p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(p,vs);gl.attachShader(p,fs);
  attributes.forEach((name,i)=>gl.bindAttribLocation(p,i,name));
  gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc={};for(const n of uniforms)loc[n]=gl.getUniformLocation(p,n);
  return {p,loc};
 };
 const scene=link(VERTEX_SHADER,FRAGMENT_SHADER,['uViewport','uRotation','uProjection','uMode','uPivot','uSky','uSun','uMoon','uMoonArt','uAtlas','uTile','uColor','uShade','uTime','uWind','uHit','uLamp','uLampRadius','uHazeRange','uHazeColor','uRim','uRimColor','uRimAmount'],
  ['aPosition','aTex','aMeta','aColor0','aColor1','aColor2','aAnim']);
 const spark=link(SPARK_VERTEX,SPARK_FRAGMENT,['uPivot','uRotation','uProjection','uRipple','uViewport','uTime','uPixel','uMode'],['aSeed']);
 const SPARKS=mobile?18:28,seeds=new Float32Array(SPARKS*4);
 for(let i=0;i<seeds.length;i++){const v=Math.sin(i*91.7+13.1)*43758.5453;seeds[i]=v-Math.floor(v);}
 const seedBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,seedBuffer);gl.bufferData(gl.ARRAY_BUFFER,seeds,gl.STATIC_DRAW);
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const meshes=new Map(),textures=[],art=[];let batches=[];
 let dead=false,ready=false,raf=0,idleTimer=0,yaw=0,pitch=0,goalYaw=0,goalPitch=0,dirty=true,items=[],lastKey='',width=0,height=0,env={},baked={},view=null,lastFrame=0,wasBusy=false,breath=0,landImages=[],landTexture=null,landIndex=-1,moonTexture=null,potKey='',perf={tier:0,slow:0},resizeDirty=false,warmTimer=0,settleTimer=0,visible=true,hit=null,flash=0,ripple=null,lamp=null,pondSpot=null;
 let skyState=null,layoutObserver=null,sightObserver=null;
 const orbiting=()=>Math.hypot(yaw,pitch,goalYaw,goalPitch)>.03;
 function uploadTexture(image){
  const t=gl.createTexture();textures.push(t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  // Mipmaps keep the artwork crisp and calm while it turns (WebGL 2).
  if(modern){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}
  else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
  return t;
 }
 function landscapeTexture(season){
  if(landIndex===season&&landTexture)return landTexture;
  if(landTexture){gl.deleteTexture(landTexture);const i=textures.indexOf(landTexture);if(i>=0)textures.splice(i,1);}
  landTexture=uploadTexture(landImages[season]);landIndex=season;return landTexture;
 }
 function releaseBatches(){for(const b of batches){gl.deleteBuffer(b.v);gl.deleteBuffer(b.i);}batches=[];}
 function uploadBatches(models){
  // Buffers change only with the scene, not the camera. Never upload vertex
  // or index data during ordinary pointer motion.
  releaseBatches();
  for(const b of models){
   const v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,b.vertices,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.indices,gl.STATIC_DRAW);
   batches.push({v,i,kind:b.kind,texture:b.texture,count:b.indices.length});
  }
 }
 function cacheSky(){
  const night=env.night??0,warm=env.warm??0;
  skyState={
   tile:terrainTile(view),season:Math.max(0,LANDSCAPES.indexOf(env.seasonName)),
   sky:[env.daylight??1,night,warm,env.cover??0],
   sun:[(env.sunX??20)/100,(env.sunY??10)/100+.039,env.sunOpacity??1,0],
   moon:[(env.moonX??20)/100,(env.moonY??10)/100+.088,0,0],
   color:colorMatrix('brightness('+(env.landLight??1)+') saturate('+(.65+(env.daylight??1)*.35)+')'),
   haze:mix3(mix3([.93,.87,.91],[1,.8,.68],warm),[.1,.14,.28],night),
   rimColor:mix3(mix3([1,.95,.82],[1,.7,.42],warm),[.5,.66,1],night),
   rim:[((night>.5?env.moonX:env.sunX)??20)<50?-.005:.005,-.005],
   rimAmount:(.2+.22*warm)*(1-(env.cover??0)*.6),
   wind:1+clamp((env.wind??0)/22,0,1.6)
  };
 }
 function queueWarm(delay=90){
  if(dead)return;clearTimeout(warmTimer);
  warmTimer=setTimeout(()=>{warmTimer=0;if(!dead&&ready&&!orbiting()&&canvas.isConnected&&(dirty||!batches.length||resizeDirty)){try{collect();schedule();}catch(_){if(!dead)onLost();}}},delay);
 }
 prepareArtwork(mobile).then(({images,models})=>{
  if(dead)return;
  art[0]=uploadTexture(images[0]);art[1]=uploadTexture(images[1]);art[3]=uploadTexture(images[7]);art[4]=uploadTexture(images[8]);
  for(const m of models)meshes.set(m.type,{model:m.geometry,texture:m.texture,tile:m.tile});
  landImages=images.slice(2,6);moonTexture=uploadTexture(images[6]);
  landscapeTexture(Math.max(0,LANDSCAPES.indexOf(env.seasonName)));
  meshes.set('terrain',{model:mobile?buildTerrain(48,38):buildTerrain(),texture:2,tile:[0,0,1,1]});
  meshes.set('shadow',{model:{vertices:new Float32Array([0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,1,1,1,0,0,0,1,0,1,1]),indices:new Uint16Array([0,2,1,1,2,3])},texture:0,tile:[0,0,1,1]});
  ready=true;dirty=true;queueWarm(75);if(orbiting())schedule();
 }).catch(()=>{if(!dead)onLost();});
 if(typeof ResizeObserver==='function'){
  layoutObserver=new ResizeObserver(()=>{if(!dead&&(canvas.clientWidth!==width||canvas.clientHeight!==height)){resizeDirty=true;dirty=true;if(orbiting())schedule();else queueWarm();}});
  layoutObserver.observe(canvas);
 }
 if(typeof IntersectionObserver==='function'){
  // Off screen the garden stops drawing completely.
  sightObserver=new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;if(visible&&ready)schedule();});
  sightObserver.observe(canvas);
 }
 const selectors={path:'.garden-path',fence:'.garden-fence',tree:'.garden-tree',pond:'.garden-pond',arch:'.garden-arch',flower:'.garden-bed-flower',butterfly:'.garden-butterfly',bouquet:'.garden-bouquet',lantern:'.garden-lantern',pot:'.garden-pot',fruit:'.garden-fruit',plant:'.foliage-4',shadow:'.garden-shadow',cloud:'.garden-cloud'};
 function collect(){
  width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return false;items=[];
  view={width,height};lamp=null;pondSpot=null;
  const D=height*FOCAL;
  for(const [type,sel] of Object.entries(selectors))for(const el of (type==='cloud'?world:root).querySelectorAll(sel)){
   const box=placement(el,type==='cloud'?world:root);if(!box||box.opacity<.025||(type==='butterfly'&&env.badWeather))continue;
   const spec=TYPES[type],mesh=meshes.get(type),foot=spec.foot||[.5,.90],base=point(box,...foot);
   let layer=spec.ground?0:spec.sky?-D*2:spec.air?depthAt(height*.79,view):depthAt(base[1],view)-depthCenter(mesh?.model,...foot)*box.size;
   items.push({type,el,...box,foot,layer,mesh,mode:spec.ground?1:0,id:items.length+1,bend:BEND[type]||0,
    depth:spec.ground?depthAt(point(box,.5,.5)[1],view):layer,
    sway:(SWAY[type]||0)*clamp(box.size/110,.55,1.5),swayFoot:base[1],swayHeight:Math.max(8,Math.abs(box.axisY[1])*.9)});
  }
  const pot=items.find(i=>i.type==='pot'),plant=items.find(i=>i.type==='plant');
  if(pot){
   const key=[width,height,...pot.origin,...pot.axisX,...pot.axisY].map(v=>Math.round(v*4)).join(':');
   if(key!==potKey||!meshes.has('pot-live')){
    meshes.set('pot-live',{model:buildPot(pot,view,mobile?40:48),texture:0,tile:[0,.75,1/3,1/4]});potKey=key;
   }
   pot.mesh=meshes.get('pot-live');const model=pot.mesh.model;pot.layer=pot.depth=model.base[2];view.pivot=model.base;
   if(plant){
    const soil=projectWorld(model.soil,view),stem=point(plant,...plant.foot);
    const dx=soil.x-stem[0],dy=soil.y-stem[1];
    // Plant, fruits and pot are one assembly. The stem ends on the soil.
    plant.origin=[plant.origin[0]+dx,plant.origin[1]+dy];plant.swayFoot+=dy;
    plant.layer=plant.depth=model.soil[2]-depthCenter(plant.mesh.model,...plant.foot)*plant.size;
    for(const fruit of items.filter(i=>i.type==='fruit')){
     fruit.origin=[fruit.origin[0]+dx,fruit.origin[1]+dy];
     fruit.layer=fruit.depth=plant.layer+plant.size*.2;
     // Fruit hangs from the canopy, so it moves exactly with it.
     fruit.id=plant.id;fruit.sway=plant.sway;fruit.swayFoot=plant.swayFoot;fruit.swayHeight=plant.swayHeight;
    }
   }
   const shadow=items.find(i=>i.type==='shadow');
   if(shadow){
    const f=projectWorld(model.base,view);
    shadow.origin=[f.x-shadow.axisX[0]*.5,f.y-shadow.axisY[1]*.5];shadow.layer=.5;
   }
  }
  if(!view.pivot)view.pivot=groundPoint([width*.5,height*GROUND],view);
  const lantern=items.find(i=>i.type==='lantern'),pond=items.find(i=>i.type==='pond');
  if(lantern){const flame=point(lantern,.52,.6);lamp={at:unproject(flame,lantern.layer+lantern.size*.12,view),radius:Math.max(lantern.size*1.5,width*.24)};}
  if(pond){const water=point(pond,.505,.6);pondSpot={item:pond,at:unproject(water,depthAt(water[1],view)+6,view)};}
  // Soft contact shadows, leaning away from the sun.
  const lean=((env.sunX??20)<50?1:-1)*(env.night>.5?.03:.09);
  for(const item of [...items]){
   if(!SHADOWED.includes(item.type))continue;
   const pos=point(item,...item.foot),w=item.size*(item.type==='fence'?.95:.6),h=item.size*.13;
   items.push({type:'shadow',el:item.el,origin:[pos[0]-w*(.5-lean),pos[1]-h*.46],axisX:[w,0],axisY:[0,h],size:w,layer:.4,depth:0,mode:1,foot:[.5,1],mesh:meshes.get('shadow'),color:ID,opacity:.62*item.opacity});
  }
  // Blossoms sit on their own layer in front of the leaves.
  for(const item of [...items]){
   const lift=FRONT_LIFT[item.type],front=meshes.get(item.type+'-front');
   if(lift&&front)items.push({...item,mesh:front,front:true,layer:item.layer+item.size*lift});
  }
  items.sort((a,b)=>(a.type==='cloud'?-1:a.type==='shadow'?0:1)-(b.type==='cloud'?-1:b.type==='shadow'?0:1)||a.layer-b.layer);
  const terrain={type:'terrain',origin:[0,0],axisX:[width,0],axisY:[0,height],layer:0,mode:2,size:1,color:ID,opacity:1,mesh:meshes.get('terrain')};
  uploadBatches(batchScene([terrain,...items],view));cacheSky();landscapeTexture(skyState.season);
  dirty=false;resizeDirty=false;baked={...env};return batches.length>0;
 }
 function show(weight){
  root.style.opacity=String(1-weight);canvas.style.opacity=String(weight);
  world.classList.toggle('is-volume-exclusive',weight>=.999);
 }
 function draw(now){
  if(dead)return;raf=0;if(!ready)return;
  const turning=Math.abs(goalYaw-yaw)+Math.abs(goalPitch-pitch)>.015;
  const busy=turning||orbiting()||!!(hit&&now<hit.until)||!!(ripple&&now<ripple.until);
  const elapsed=lastFrame?now-lastFrame:0;
  // At rest 30 frames a second are plenty; dragging uses every frame.
  if(!busy&&elapsed&&elapsed<30){later();return;}
  if(busy&&wasBusy&&elapsed>0)perf=performanceTier(perf,elapsed,mobile);
  wasBusy=busy;
  const dt=elapsed>0?Math.min(.1,elapsed/1000):1/60;lastFrame=now;
  const returning=Math.abs(goalYaw)+Math.abs(goalPitch)<.01;
  yaw=smoothView(yaw,goalYaw,dt,returning,mobile);pitch=smoothView(pitch,goalPitch,dt,returning,mobile);
  if(Math.abs(yaw-goalYaw)<.06)yaw=goalYaw;if(Math.abs(pitch-goalPitch)<.06)pitch=goalPitch;
  // No DOM measurements, style evaluation or model uploads on normal drag
  // frames. Only a genuinely resized/unprepared scene needs another bake.
  if(!batches.length||resizeDirty||(dirty&&!busy&&!warmTimer)){if(!collect()){show(0);return;}}
  const ratio=renderRatio(width,height,window.devicePixelRatio||1,perf.tier,mobile),px=Math.max(1,Math.round(width*ratio)),py=Math.max(1,Math.round(height*ratio));
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  gl.viewport(0,0,px,py);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const moving=motion(),time=moving?(now/1000)%3600:0,D=height*FOCAL,sky=skyState;
  // A very slow breathing of the camera shows the depth even without touching.
  breath=smoothView(breath,moving&&!orbiting()?1:0,dt*.12);
  const rotation=cameraMatrix(yaw+Math.sin(time*.38)*1.5*breath,pitch+Math.sin(time*.27)*.35*breath);
  const projection=[2*D/width,2*D/height,D,1.012072435];
  const night=sky.sky[1],boost=hit&&hit.lamp&&now<hit.until?(hit.until-now)/900:0;flash=boost;
  const poked=hit&&now<hit.until?[hit.id,(now-hit.start)/1000,(hit.until-now)/(hit.until-hit.start)]:[-9,0,0];
  const u=scene.loc;gl.useProgram(scene.p);
  gl.uniform4fv(u.uProjection,projection);gl.uniform2f(u.uViewport,width,height);
  gl.uniformMatrix3fv(u.uRotation,false,rotation);gl.uniform1i(u.uAtlas,0);gl.uniform3fv(u.uPivot,view.pivot);
  gl.uniform1f(u.uTime,time);gl.uniform1f(u.uWind,moving?sky.wind:0);gl.uniform3fv(u.uHit,poked);
  gl.uniform4f(u.uLamp,...(lamp?lamp.at:[0,0,0]),lamp?night*(.92+.08*Math.sin(time*9)*Math.sin(time*3.7))+flash*.8:0);
  gl.uniform1f(u.uLampRadius,lamp?lamp.radius:1);
  gl.uniform2f(u.uHazeRange,.2*D,.95*D);gl.uniform3fv(u.uHazeColor,sky.haze);
  gl.uniform2fv(u.uRim,sky.rim);gl.uniform3fv(u.uRimColor,sky.rimColor);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.uniform1i(u.uMoonArt,1);gl.activeTexture(gl.TEXTURE0);
  gl.uniform4fv(u.uSky,sky.sky);gl.uniform4fv(u.uSun,sky.sun);gl.uniform4fv(u.uMoon,sky.moon);
  gl.uniform4fv(u.uTile,sky.tile);gl.uniformMatrix3fv(u.uColor,false,sky.color);
  gl.uniform1f(u.uShade,.6+.4*smooth(0,19,Math.hypot(yaw,pitch)));
  let boundTexture=null;
  for(const b of batches){
   const terrain=b.kind==='terrain',shadow=b.kind==='shadow',cloud=b.kind==='cloud';
   const texture=terrain?landscapeTexture(sky.season):art[b.texture];
   if(boundTexture!==texture){gl.bindTexture(gl.TEXTURE_2D,texture);boundTexture=texture;}
   gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
   for(let i=0;i<7;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,2,2,3,3,3,4][i],gl.FLOAT,false,BATCH_STRIDE*4,[0,12,20,28,40,52,64][i]);}
   gl.uniform1f(u.uMode,terrain?2:shadow?1:0);gl.uniform1f(u.uRimAmount,cloud?0:sky.rimAmount);
   gl.depthMask(!shadow&&!cloud);gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
  }
  const fireflies=moving&&night>.35&&!env.badWeather,rippling=pondSpot&&ripple&&now<ripple.until;
  if(fireflies||rippling){
   const s=spark.loc;gl.useProgram(spark.p);gl.depthMask(false);
   for(let i=1;i<7;i++)gl.disableVertexAttribArray(i);
   gl.bindBuffer(gl.ARRAY_BUFFER,seedBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
   gl.uniform4fv(s.uProjection,projection);gl.uniform2f(s.uViewport,width,height);gl.uniformMatrix3fv(s.uRotation,false,rotation);
   gl.uniform3fv(s.uPivot,view.pivot);gl.uniform1f(s.uTime,time);gl.uniform1f(s.uPixel,ratio);
   if(fireflies){gl.uniform1f(s.uMode,0);gl.drawArrays(gl.POINTS,0,SPARKS);}
   if(rippling){
    const age=(now-ripple.start)/(ripple.until-ripple.start);
    gl.disable(gl.DEPTH_TEST);gl.uniform1f(s.uMode,1);
    for(const delay of [0,.28]){if(age<delay)continue;gl.uniform4f(s.uRipple,...pondSpot.at,age-delay);gl.drawArrays(gl.POINTS,0,1);}
   }
  }
  gl.depthMask(true);
  world.classList.toggle('is-rendering-volume',orbiting());show(1);
  if(busy)schedule();else if(moving&&visible)later();else lastFrame=0;
 }
 function schedule(){if(dead||raf)return;clearTimeout(idleTimer);idleTimer=0;raf=requestAnimationFrame(draw);}
 function later(){if(!dead&&!raf&&!idleTimer&&visible)idleTimer=setTimeout(()=>{idleTimer=0;schedule();},24);}
 function update(g){
  const next=[g.level,g.pot,...(g.equipped||[])].join(':');
  if(next!==lastKey){
   lastKey=next;dirty=true;queueWarm(90);
   // CSS growth/decoration transitions may still be settling. Refresh once,
   // off the interaction path, so the cache reflects the final artwork.
   clearTimeout(settleTimer);settleTimer=setTimeout(()=>{if(!dead){dirty=true;queueWarm();}},1150);
  }
 }
 function prepare(){
  if(!ready||dead||orbiting())return;
  if(canvas.clientWidth!==width||canvas.clientHeight!==height)resizeDirty=true;
  if(resizeDirty||!batches.length||dirty){try{collect();}catch(_){if(!dead)onLost();}}
 }
 function soil(){
  const pot=root.querySelector('.garden-pot'),p=pot&&placement(pot,root);
  return p?{x:p.origin[0]+p.axisX[0]*.5+p.axisY[0]*.25,y:p.origin[1]+p.axisX[1]*.5+p.axisY[1]*.25}:{x:NaN,y:NaN};
 }
 // A touched object answers in the 3D scene itself.
 function poke(item){
  if(!item||!motion())return;
  const now=performance.now();
  if(item.type==='pond'){ripple={start:now,until:now+1300};}
  else{
   const id=item.type==='fruit'?items.find(i=>i.type==='plant')?.id??item.id:item.id;
   hit={id,start:now,until:now+900,lamp:item.type==='lantern'};
  }
  schedule();
 }
 function tap(x,y,target){
  const direct=target?.dataset?.gardenTouch?target:null;
  if(!ready||!view||direct?.dataset.gardenTouch==='star')return direct;
  let best=null;
  for(const item of items){
   if(item.front||item.type==='shadow'||!item.el?.dataset?.gardenTouch)continue;
   const q=projectPoint(point(item,.5,.5),item.depth,view,yaw,pitch);
   if(Math.abs(x-q.x)<Math.abs(item.axisX[0])*.4&&Math.abs(y-q.y)<Math.abs(item.axisY[1])*.42&&(!best||item.depth>best.depth))best=item;
  }
  if(!best)return direct;
  poke(best);return best.el;
 }
 const lost=e=>{e.preventDefault();onLost();};canvas.addEventListener('webglcontextlost',lost);
 return {update,prepare,setView(y,p){goalYaw=motion()?clamp(y,-24,24):0;goalPitch=motion()?clamp(p,-6.5,6.5):0;if(ready)schedule();},
 setEnvironment(next){
  env={...env,...next};
  if(view)cacheSky();
  const moved=key=>Math.abs((baked[key]??0)-(env[key]??0));
  // Small changes of light only need new uniforms, not a new scene.
  if(baked.seasonName!==env.seasonName||baked.badWeather!==env.badWeather||moved('night')>.05||moved('light')>.04||moved('warm')>.08||moved('cover')>.15){
   dirty=true;queueWarm(180);
   clearTimeout(settleTimer);settleTimer=setTimeout(()=>{if(!dead){dirty=true;queueWarm();}},1150);
  }
 },
 tap,tapPlant(){poke(items.find(i=>i.type==='plant'&&!i.front));},projectSoil:soil,
 dispose(){dead=true;cancelAnimationFrame(raf);raf=0;clearTimeout(idleTimer);clearTimeout(warmTimer);clearTimeout(settleTimer);layoutObserver?.disconnect();sightObserver?.disconnect();show(0);world.classList.remove('is-rendering-volume');canvas.removeEventListener('webglcontextlost',lost);releaseBatches();gl.deleteBuffer(seedBuffer);for(const t of textures)gl.deleteTexture(t);gl.deleteProgram(scene.p);gl.deleteProgram(spark.p);}};
}
window.EmmaGarden3D={create,preload:()=>{prepareArtwork().catch(()=>{});},buildRelief,buildFront,buildTerrain,buildPot,pondHeight,meshSizes:MESH_SIZE,mobileMeshSizes:MOBILE_MESH_SIZE,batchScene,batchWorld,batchStride:BATCH_STRIDE,cameraMatrix,renderRatio,performanceTier,groundPoint,groundDepth,depthAt,terrainDepth,terrainTile,smoothView,orbitPoint,projectPoint,projectWorld,colorMatrix,types:Object.keys(TYPES),vertexShader:VERTEX_SHADER,fragmentShader:FRAGMENT_SHADER};
})();

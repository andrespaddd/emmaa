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
function buildRelief(type,alpha,n,mobile=false){
 if(alpha.length!==n*n||n<4||n>96)throw Error('Invalid garden relief mask');
 const distances=distanceField(alpha,n),rows=[];
 for(let y=0;y<n;y++){
  let left=n,right=-1;for(let x=0;x<n;x++)if(alpha[y*n+x]>20){left=Math.min(left,x);right=Math.max(right,x);}
  rows.push(right>=left?[(left+.5)/n,(right+.5)/n]:[.5,.5]);
 }
 const surfaceOnly=mobile&&['path','pond','cloud'].includes(type),softContour=mobile&&['plant','tree','arch','flower','bouquet','butterfly','cloud'].includes(type);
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
// A single Euclidean scene: the lawn is a plane with a visible horizon.
const HORIZON=.38,GROUND=.91,FOCAL=2.35;
function groundDepth(y,view){
 const h=view.height,D=h*FOCAL,v=y/h;
 return clamp(D*(v-GROUND)/Math.max(.012,v-HORIZON),-D*3.4,D*.78);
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
 const ground=groundDepth(v*view.height,view);
 const hedge=.565-.028*Math.cos(tx*2*Math.PI);
 const far=-D*(3.05+.22*Math.cos(tx*3.7));
 const hill=mix(far,-D*1.48,smooth(.29,hedge,tv));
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
const PIXEL_TIERS=[{dpr:1.75,pixels:310000},{dpr:1.4,pixels:220000},{dpr:1.13,pixels:155000}];
const MOBILE_PIXEL_TIERS=[{dpr:1.04,pixels:115000},{dpr:.88,pixels:79000},{dpr:.73,pixels:56000},{dpr:.62,pixels:42000}];
function renderRatio(w,h,dpr=1,tier=0,mobile=false){
 const tiers=mobile?MOBILE_PIXEL_TIERS:PIXEL_TIERS,q=tiers[clamp(tier,0,tiers.length-1)];
 return Math.max(mobile?.60:.80,Math.min(dpr,q.dpr,Math.sqrt(q.pixels/Math.max(1,w*h))));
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
 const w=image.naturalWidth/columns,h=image.naturalHeight/rows;ctx.drawImage(image,x*w,y*h,w,h,0,0,n,n);
 const data=ctx.getImageData(0,0,n,n).data,alpha=new Uint8Array(n*n);for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];return alpha;
}
// Keep CPU geometry in memory for quick repeated previews. GPU resources
// belong only to the currently open level-12 scene and are released on exit.
const artworkPromises=new Map();
function prepareArtwork(mobile=mobileRenderer()){
 if(!artworkPromises.has(mobile)){
  const promise=Promise.all([loadImage('./assets/emma-garden-props.webp'),loadImage('./assets/emma-plant-growth.webp'),...LAND_PATHS.map(loadImage),loadImage('./assets/emma-garden-moon.webp')]).then(([props,plant,...landscapes])=>{
   const models=[],sizes=mobile?MOBILE_MESH_SIZE:MESH_SIZE;
   for(let y=0;y<ATLAS.length;y++)for(let x=0;x<ATLAS[y].length;x++){
    const type=ATLAS[y][x];if(type==='pot')continue;const n=sizes[type];
    models.push({type,geometry:buildRelief(type,extractAlpha(props,3,4,x,y,n),n,mobile),texture:0,tile:[x/3,y/4,1/3,1/4]});
   }
   const n=sizes.plant;
   models.push({type:'plant',geometry:buildRelief('plant',extractAlpha(plant,2,2,1,1,n),n,mobile),texture:1,tile:[.5,.5,.5,.5]});
   return {images:[props,plant,...landscapes],models};
  }).catch(error=>{artworkPromises.delete(mobile);throw error;});
  artworkPromises.set(mobile,promise);
 }return artworkPromises.get(mobile);
}
// Bake the reference projection, supports, height fields, and material
// colors ONCE. At every camera frame only the camera matrix changes.
// One batch per atlas/transparent material instead of a draw per decoration.
const BATCH_STRIDE=16;
function batchWorld(item,model,vertex,view){
 const v=model.vertices,i=vertex*9,u=v[i],vv=v[i+1],depth=v[i+2];
 const p=point(item,u,vv),D=view.height*FOCAL,k=(.5-HORIZON)/FOCAL;
 let z=item.layer+depth*item.size;
 if(item.mode===1)z=groundDepth(p[1],view)+item.layer+depth*item.size/Math.max(.075,k-(view.height*.5-p[1])/D);
 else if(item.mode===2)z=terrainDepth(u,vv,view)-.6;
 return unproject(p,z,view);
}
function batchScene(items,view){
 const out=[],open=new Map();
 for(const item of items){
  const m=item.mesh;if(!m?.model?.indices.length)continue;
  const type=item.type,kind=type==='terrain'?'terrain':type==='cloud'?'cloud':type==='shadow'?'shadow':m.texture===1?'plant':'props';
  let b=open.get(kind);
  const count=m.model.vertices.length/9;
  if(!b||b.vertexCount+count>65000){
   b={kind,texture:m.texture,entries:[],vertexCount:0,indexCount:0};out.push(b);open.set(kind,b);
  }
  b.entries.push(item);b.vertexCount+=count;b.indexCount+=m.model.indices.length;
 }
 const order={terrain:0,cloud:1,shadow:2,props:3,plant:4};
 // Allocate typed buffers directly. No huge temporary JS number arrays or
 // per-vertex objects remain for the phone's garbage collector.
 return out.sort((a,b)=>order[a.kind]-order[b.kind]).map(b=>{
  const vertices=new Float32Array(b.vertexCount*BATCH_STRIDE),indices=new Uint16Array(b.indexCount);
  let base=0,offset=0;
  const D=view.height*FOCAL,k=(.5-HORIZON)/FOCAL;
  for(const item of b.entries){
   const model=item.mesh.model,tile=item.mesh.tile,v=model.vertices,type=item.type,kind=b.kind;
   const shadeStrength=type==='pond'?.85:type==='pot'?.35:.48,c=item.color||ID;
   for(let j=0;j<v.length;j+=9){
    const u=v[j],vv=v[j+1],depth=v[j+2];
    const px=item.origin[0]+item.axisX[0]*u+item.axisY[0]*vv,py=item.origin[1]+item.axisX[1]*u+item.axisY[1]*vv;
    let z=item.layer+depth*item.size;
    if(item.mode===1)z=groundDepth(py,view)+item.layer+depth*item.size/Math.max(.075,k-(view.height*.5-py)/D);
    else if(item.mode===2)z=terrainDepth(u,vv,view)-.6;
    const i=(base+j/9)*BATCH_STRIDE,f=(D-z)/D;
    vertices[i]=(px-view.width*.5)*f;vertices[i+1]=(view.height*.5-py)*f;vertices[i+2]=z;
    vertices[i+3]=kind==='terrain'||kind==='shadow'?v[j+7]:tile[0]+clamp(v[j+7],.001,.999)*tile[2];
    vertices[i+4]=kind==='terrain'||kind==='shadow'?v[j+8]:tile[1]+clamp(v[j+8],.001,.999)*tile[3];
    const nx=v[j+3]*(item.axisX[0]<0?-1:1);
    vertices[i+5]=(.085*(nx*-.436+v[j+4]*.698+v[j+5]*.567)-.015*smooth(.15,1,v[j+6]))*shadeStrength;
    vertices[i+6]=item.opacity;
    for(let n=0;n<9;n++)vertices[i+7+n]=c[n];
   }
   for(const i of model.indices)indices[offset++]=base+i;
   base+=v.length/9;
  }
  return {kind:b.kind,texture:b.texture,vertices,indices};
 });
}
const VERTEX_SHADER=`
 attribute vec3 aPosition;attribute vec2 aTex;attribute vec2 aMeta;
 attribute vec3 aColor0,aColor1,aColor2;
 uniform vec3 uPivot;uniform mat3 uRotation;uniform vec4 uProjection;
 varying vec2 vUV,vMeta;varying vec3 vColor0,vColor1,vColor2;
 void main(){
   vec3 view=uRotation*(aPosition-uPivot)+uPivot;
   float w=uProjection.z-view.z;
   gl_Position=vec4(view.x*uProjection.x,view.y*uProjection.y,uProjection.w*w-uProjection.z*.120724346,w);
   vUV=aTex;vMeta=aMeta;vColor0=aColor0;vColor1=aColor1;vColor2=aColor2;
 }`;
const FRAGMENT_SHADER=`
 precision mediump float;
 uniform sampler2D uAtlas,uMoonArt;uniform vec4 uTile,uSky,uSun,uMoon;
 uniform mat3 uColor;uniform vec2 uViewport;
 uniform float uShade,uMode;
 varying vec2 vUV,vMeta;varying vec3 vColor0,vColor1,vColor2;
 float mirrorUV(float v){return 1.-abs(mod(v,2.)-1.);}
 void main(){
  if(uMode>.5&&uMode<1.5){vec2 q=(vUV-.5)*2.;float r=max(0.,1.-dot(q,q));gl_FragColor=vec4(.10,.18,.10,r*r*.26*vMeta.y);return;}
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
     vec4 m=texture2D(uMoonArt,moon);color=mix(color,m.rgb,m.a*night*sky*(1.-cover*.85));
    }
    vec2 st=(t+vec2(.073,.021))*vec2(65.,36.);
    vec2 cell=floor(st),delta=fract(st)-.5;
    vec2 h=fract(cell*vec2(.1031,.11369));h+=dot(h,h.yx+19.19);float rnd=fract(h.x*h.y);
    float star=(1.-smoothstep(.025,.12,length(delta)))*step(.89,rnd)*night*sky*(1.-cover);
    color=mix(color,vec3(.89,.95,1.),star*.86);
   }
   color=mix(color,mix(vec3(.58,.63,.69),vec3(.21,.27,.39),night),cover*sky*.77);
   gl_FragColor=vec4(color,1.);return;
  }
  vec4 art=texture2D(uAtlas,vUV);
  if(art.a<.025)discard;
  vec3 color=clamp((vColor0*art.r+vColor1*art.g+vColor2*art.b)*(1.+vMeta.x*uShade),0.,1.);
  gl_FragColor=vec4(color,art.a*vMeta.y);
 }`;
function create(canvas,motion=()=>true,onLost=()=>{}){
 const mobile=mobileRenderer();
 // Mobile photo textures are already antialiased; MSAA multiplies the
 // framebuffer bandwidth on tile-based phone GPUs and is not required.
 const gl=canvas.getContext('webgl',{alpha:true,antialias:!mobile,premultipliedAlpha:true,depth:true,powerPreference:'high-performance',desynchronized:true});if(!gl)return null;
 const world=canvas.parentElement,root=world?.querySelector('.garden-objects');if(!root)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VERTEX_SHADER),fs=shader(gl.FRAGMENT_SHADER,FRAGMENT_SHADER);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc={};for(const n of ['uViewport','uRotation','uProjection','uMode','uPivot','uSky','uSun','uMoon','uMoonArt','uAtlas','uTile','uColor','uShade'])loc[n]=gl.getUniformLocation(program,n);
 const attrs=['aPosition','aTex','aMeta','aColor0','aColor1','aColor2'].map(n=>gl.getAttribLocation(program,n));
 const meshes=new Map(),textures=[];let batches=[];
 let dead=false,ready=false,raf=0,yaw=0,pitch=0,goalYaw=0,goalPitch=0,dirty=true,items=[],lastKey='',width=0,height=0,env={},view=null,lastFrame=0,landImages=[],landTexture=null,landIndex=-1,moonTexture=null,propsTexture=null,plantTexture=null,potKey='',perf={tier:0,slow:0},visibleWeight=-1,resizeDirty=false,warmTimer=0,settleTimer=0;
 let skyState=null,layoutObserver=null;
 const orbiting=()=>Math.hypot(yaw,pitch,goalYaw,goalPitch)>.03;
 function uploadTexture(image){
  const t=gl.createTexture();textures.push(t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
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
  skyState={
   tile:terrainTile(view),season:Math.max(0,LANDSCAPES.indexOf(env.seasonName)),
   sky:[env.daylight??1,env.night??0,env.warm??0,env.cover??0],
   sun:[(env.sunX??20)/100,(env.sunY??10)/100+.039,env.sunOpacity??1,0],
   moon:[(env.moonX??20)/100,(env.moonY??10)/100+.088,0,0],
   color:colorMatrix('brightness('+(env.landLight??1)+') saturate('+(.65+(env.daylight??1)*.35)+')')
  };
 }
 function queueWarm(delay=90){
  if(dead)return;clearTimeout(warmTimer);
  warmTimer=setTimeout(()=>{warmTimer=0;if(!dead&&ready&&!orbiting()&&canvas.isConnected&&(dirty||!batches.length||resizeDirty)){try{collect();}catch(_){if(!dead)onLost();}}},delay);
 }
 prepareArtwork(mobile).then(({images,models})=>{
  if(dead)return;propsTexture=uploadTexture(images[0]);plantTexture=uploadTexture(images[1]);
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
 const selectors={path:'.garden-path',fence:'.garden-fence',tree:'.garden-tree',pond:'.garden-pond',arch:'.garden-arch',flower:'.garden-bed-flower',butterfly:'.garden-butterfly',bouquet:'.garden-bouquet',lantern:'.garden-lantern',pot:'.garden-pot',fruit:'.garden-fruit',plant:'.foliage-4',shadow:'.garden-shadow',cloud:'.garden-cloud'};
 function collect(){
  width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return false;items=[];
  view={width,height};
  for(const [type,sel] of Object.entries(selectors))for(const el of (type==='cloud'?world:root).querySelectorAll(sel)){
   const box=placement(el,type==='cloud'?world:root);if(!box||box.opacity<.025||(type==='butterfly'&&env.badWeather))continue;
   const spec=TYPES[type],mesh=meshes.get(type),foot=spec.foot||[.5,.90];
   let layer=spec.ground?0:spec.sky?-height*FOCAL*2:spec.air?groundDepth(height*.79,view):groundDepth(point(box,...foot)[1],view)-depthCenter(mesh?.model,...foot)*box.size;
   items.push({type,el,...box,foot,layer,mesh,mode:spec.ground?1:0});
  }
  const pot=items.find(i=>i.type==='pot'),plant=items.find(i=>i.type==='plant');
  if(pot){
   const key=[width,height,...pot.origin,...pot.axisX,...pot.axisY].map(v=>Math.round(v*4)).join(':');
   if(key!==potKey||!meshes.has('pot-live')){
    meshes.set('pot-live',{model:buildPot(pot,view,mobile?32:48),texture:0,tile:[0,.75,1/3,1/4]});potKey=key;
   }
   pot.mesh=meshes.get('pot-live');const model=pot.mesh.model;pot.layer=model.base[2];view.pivot=model.base;
   if(plant){
    const soil=projectWorld(model.soil,view),stem=point(plant,...plant.foot);
    const dx=soil.x-stem[0],dy=soil.y-stem[1];
    // Plant, fruits and pot are one assembly. The stem ends on the soil.
    plant.origin=[plant.origin[0]+dx,plant.origin[1]+dy];
    plant.layer=model.soil[2]-depthCenter(plant.mesh.model,...plant.foot)*plant.size;
    for(const fruit of items.filter(i=>i.type==='fruit')){
     fruit.origin=[fruit.origin[0]+dx,fruit.origin[1]+dy];
     fruit.layer=plant.layer+plant.size*.105;
    }
   }
   const shadow=items.find(i=>i.type==='shadow');
   if(shadow){
    const f=projectWorld(model.base,view);
    shadow.origin=[f.x-shadow.axisX[0]*.5,f.y-shadow.axisY[1]*.5];shadow.layer=.5;
   }
  }
  if(!view.pivot)view.pivot=groundPoint([width*.5,height*GROUND],view);
  // Contact shadows are on the same lawn as their supports, and never
  // follow the upper canopy or float in front of other objects.
  for(const item of [...items]){
   if(!(mobile?['tree','arch','lantern']:['fence','tree','arch','flower','bouquet','lantern']).includes(item.type))continue;
   const pos=point(item,...item.foot),w=item.size*.43,h=item.size*.095;
   items.push({type:'shadow',el:item.el,origin:[pos[0]-w*.5,pos[1]-h*.47],axisX:[w,0],axisY:[0,h],size:w,layer:.4,mode:1,foot:[.5,1],mesh:meshes.get('shadow'),color:ID,opacity:.64});
  }
  items.sort((a,b)=>(a.type==='cloud'?-1:a.type==='shadow'?0:1)-(b.type==='cloud'?-1:b.type==='shadow'?0:1)||a.layer-b.layer);
  const terrain={type:'terrain',origin:[0,0],axisX:[width,0],axisY:[0,height],layer:0,mode:2,size:1,color:ID,opacity:1,mesh:meshes.get('terrain')};
  uploadBatches(batchScene([terrain,...items],view));cacheSky();landscapeTexture(skyState.season);
  dirty=false;resizeDirty=false;return batches.length>0;
 }
 function show(weight){
  if(Math.abs(weight-visibleWeight)<.001)return;
  visibleWeight=weight;
  root.style.opacity=String(1-weight);canvas.style.opacity=String(weight);
  world.classList.toggle('is-rendering-volume',weight>.01);
  world.classList.toggle('is-volume-exclusive',weight>=.999);
 }
 function draw(now){
  if(dead)return;raf=0;if(!ready)return;
  const elapsed=lastFrame?now-lastFrame:0;
  if(elapsed>0)perf=performanceTier(perf,elapsed,mobile);
  const dt=elapsed>0?Math.min(.1,elapsed/1000):1/60;lastFrame=now;
  const returning=Math.abs(goalYaw)+Math.abs(goalPitch)<.01;
  yaw=smoothView(yaw,goalYaw,dt,returning,mobile);pitch=smoothView(pitch,goalPitch,dt,returning,mobile);
  if(Math.abs(yaw-goalYaw)<.06)yaw=goalYaw;if(Math.abs(pitch-goalPitch)<.06)pitch=goalPitch;
  const angle=Math.hypot(yaw,pitch);
  if(angle<.06&&Math.hypot(goalYaw,goalPitch)<.06){
   yaw=pitch=0;lastFrame=0;show(0);if(dirty||resizeDirty)queueWarm();return;
  }
  // No DOM measurements, style evaluation or model uploads on normal drag
  // frames. Only a genuinely resized/unprepared scene needs another bake.
  if(!batches.length||resizeDirty){if(!collect()){show(0);return;}}
  const ratio=renderRatio(width,height,window.devicePixelRatio||1,perf.tier,mobile),px=Math.max(1,Math.round(width*ratio)),py=Math.max(1,Math.round(height*ratio));
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;gl.viewport(0,0,px,py);}
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const D=height*FOCAL;
  gl.uniform4f(loc.uProjection,2*D/width,2*D/height,D,1.012072435);
  gl.uniform2f(loc.uViewport,width,height);gl.uniformMatrix3fv(loc.uRotation,false,cameraMatrix(yaw,pitch));gl.uniform1i(loc.uAtlas,0);gl.uniform3fv(loc.uPivot,view.pivot);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.uniform1i(loc.uMoonArt,1);gl.activeTexture(gl.TEXTURE0);
  const sky=skyState;
  gl.uniform4fv(loc.uSky,sky.sky);gl.uniform4fv(loc.uSun,sky.sun);gl.uniform4fv(loc.uMoon,sky.moon);
  gl.uniform4fv(loc.uTile,sky.tile);gl.uniformMatrix3fv(loc.uColor,false,sky.color);
  gl.uniform1f(loc.uShade,smooth(0,19,angle));
  let boundTexture=null;
  for(const b of batches){
   const terrain=b.kind==='terrain',shadow=b.kind==='shadow',cloud=b.kind==='cloud';
   const texture=terrain?landscapeTexture(sky.season):b.texture===1?plantTexture:propsTexture;
   if(boundTexture!==texture){gl.bindTexture(gl.TEXTURE_2D,texture);boundTexture=texture;}
   gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
   attrs.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,[3,2,2,3,3,3][i],gl.FLOAT,false,BATCH_STRIDE*4,[0,12,20,28,40,52][i]);});
   gl.uniform1f(loc.uMode,terrain?2:shadow?1:0);
   gl.depthMask(!shadow&&!cloud);gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
  }
  gl.depthMask(true);show(smooth(.04,mobile?1.4:3.2,angle));
  if(Math.abs(goalYaw-yaw)+Math.abs(goalPitch-pitch)>.015)schedule();else lastFrame=0;
 }
 function schedule(){if(!dead&&!raf)raf=requestAnimationFrame(draw);}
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
 function tap(x,y,target){return target?.dataset?.gardenTouch?target:null;}
 const lost=e=>{e.preventDefault();onLost();};canvas.addEventListener('webglcontextlost',lost);
 return {update,prepare,setView(y,p){goalYaw=motion()?clamp(y,-28,28):0;goalPitch=motion()?clamp(p,-6.5,6.5):0;if(ready)schedule();},
 setEnvironment(next){
  const previous=env,old=JSON.stringify(env);env={...env,...next};
  if(old!==JSON.stringify(env)){
   dirty=true;queueWarm(180);
   if(previous.seasonName!==env.seasonName||Math.abs((previous.night??0)-(env.night??0))>.15||Math.abs((previous.cover??0)-(env.cover??0))>.15){
    clearTimeout(settleTimer);settleTimer=setTimeout(()=>{if(!dead){dirty=true;queueWarm();}},1150);
   }
  }
 },
 tap,tapPlant(){},projectSoil:soil,
 dispose(){dead=true;cancelAnimationFrame(raf);raf=0;clearTimeout(warmTimer);clearTimeout(settleTimer);layoutObserver?.disconnect();show(0);canvas.removeEventListener('webglcontextlost',lost);releaseBatches();for(const t of textures)gl.deleteTexture(t);gl.deleteProgram(program);}};
}
window.EmmaGarden3D={create,preload:()=>{prepareArtwork().catch(()=>{});},buildRelief,buildTerrain,buildPot,pondHeight,meshSizes:MESH_SIZE,mobileMeshSizes:MOBILE_MESH_SIZE,batchScene,batchWorld,batchStride:BATCH_STRIDE,cameraMatrix,renderRatio,performanceTier,groundPoint,groundDepth,terrainDepth,terrainTile,smoothView,orbitPoint,projectPoint,projectWorld,colorMatrix,types:Object.keys(TYPES),vertexShader:VERTEX_SHADER,fragmentShader:FRAGMENT_SHADER};
})();

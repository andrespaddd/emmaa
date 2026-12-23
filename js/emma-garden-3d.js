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
function buildRelief(type,alpha,n){
 if(alpha.length!==n*n||n<4||n>96)throw Error('Invalid garden relief mask');
 const distances=distanceField(alpha,n),rows=[];
 for(let y=0;y<n;y++){
  let left=n,right=-1;for(let x=0;x<n;x++)if(alpha[y*n+x]>20){left=Math.min(left,x);right=Math.max(right,x);}
  rows.push(right>=left?[(left+.5)/n,(right+.5)/n]:[.5,.5]);
 }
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
 for(const [grid,side,sign] of [[front,0,1],[back,1,-1]])for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const dx=(at(grid,x+1,y)-at(grid,x-1,y))*n/2,dy=(at(grid,x,y+1)-at(grid,x,y-1))*n/2;
  push(x/n,y/n,grid[y*width+x],norm(-dx*sign,dy*sign,sign),side);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(!visible(x,y))continue;
  const a=y*width+x,b=a+1,c=a+width+1,d=a+width;
  indices.push(a,d,b,b,d,c,a+vCount,b+vCount,d+vCount,b+vCount,c+vCount,d+vCount);
  // Close the shell on its opaque outline (not the padded antialias margin).
  // Closing the padded margin creates tiny detached dark slivers in an orbit.
  if(!solid(x,y))continue;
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
function smoothView(current,target,dt,returning=false){
 return mix(current,target,1-Math.exp(-clamp(dt,0,.065)/(returning?.115:.045)));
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
function buildPot(box,view){
 const D=view.height*FOCAL,k=(.5-HORIZON)/FOCAL,inv=1/Math.hypot(1,k),foot=point(box,.496,POT_PROFILE[0][0]),base=groundPoint(foot,view);
 const centerAt=v=>{
  const sy=view.height/2-point(box,.496,v)[1],rise=(sy*(D-base[2])/D-base[1])/(inv*(1+sy*k/D));
  return [base[0],base[1]+rise*inv,base[2]+rise*k*inv];
 };
 const mouth=centerAt(.215),soil=centerAt(.249),verts=[],indices=[],segments=48;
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
function renderRatio(w,h,dpr=1,tier=0){
 const q=PIXEL_TIERS[clamp(tier,0,PIXEL_TIERS.length-1)];
 return Math.max(.80,Math.min(dpr,q.dpr,Math.sqrt(q.pixels/Math.max(1,w*h))));
}
function performanceTier(state,ms){
 if(ms<1||ms>100)return state;
 const slow=ms>25?state.slow+1:Math.max(0,state.slow-1);
 if(slow>=7&&state.tier<PIXEL_TIERS.length-1)return {tier:state.tier+1,slow:0};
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
let artworkPromise=null;
function prepareArtwork(){
 if(!artworkPromise)artworkPromise=Promise.all([loadImage('./assets/emma-garden-props.webp'),loadImage('./assets/emma-plant-growth.webp'),...LAND_PATHS.map(loadImage),loadImage('./assets/emma-garden-moon.webp')]).then(([props,plant,...landscapes])=>{
  const models=[];
  for(let y=0;y<ATLAS.length;y++)for(let x=0;x<ATLAS[y].length;x++){
   const type=ATLAS[y][x];if(type==='pot')continue;const n=MESH_SIZE[type];
   models.push({type,geometry:buildRelief(type,extractAlpha(props,3,4,x,y,n),n),texture:0,tile:[x/3,y/4,1/3,1/4]});
  }
  const n=MESH_SIZE.plant;
  models.push({type:'plant',geometry:buildRelief('plant',extractAlpha(plant,2,2,1,1,n),n),texture:1,tile:[.5,.5,.5,.5]});
  return {images:[props,plant,...landscapes],models};
 }).catch(error=>{artworkPromise=null;throw error;});
 return artworkPromise;
}
const VERTEX_SHADER=`
 attribute vec2 aUV;attribute float aDepth;attribute vec3 aNormal;attribute float aSide;attribute vec2 aTex;
 uniform mediump vec2 uViewport;uniform vec2 uOrigin,uAxisX,uAxisY;uniform vec3 uPivot;uniform mat3 uRotation;
 uniform float uLayer,uSize,uSway,uAnchor;uniform mediump float uMode;uniform mediump vec4 uTile;
 varying vec2 vUV;varying vec3 vNormal;varying float vSide;
 float ground(float y,float D){float v=y/uViewport.y;return clamp(D*(v-.91)/max(.012,v-.38),-D*3.4,D*.78);}
 void main(){
   vec2 p=uOrigin+uAxisX*aUV.x+uAxisY*aUV.y;
   float D=uViewport.y*2.35,k=.12/2.35;float z=uLayer+aDepth*uSize;
   // For landscape objects, aDepth is real height above the lawn, not
   // a camera-facing Z decal. Solve the ground ray for that height.
   if(uMode>.5&&uMode<1.5)z=ground(p.y,D)+uLayer+aDepth*uSize/max(.075,k-(uViewport.y*.5-p.y)/D);
   if(uMode>1.5){
     vec2 t=uTile.xy+aUV*uTile.zw;
     float hedge=.565-.028*cos(t.x*6.2831853);
     float hill=mix(-D*(3.05+.22*cos(t.x*3.7)),-D*1.48,smoothstep(.29,hedge,t.y));
     z=mix(hill,ground(p.y,D),smoothstep(hedge-.025,hedge+.024,t.y))-.6;
   }
   vec2 q=vec2(p.x-uViewport.x*.5,uViewport.y*.5-p.y)*(D-z)/D;
   q.x+=uSway*max(0.,1.-aUV.y/max(.01,uAnchor));
   vec3 view=uRotation*(vec3(q,z)-uPivot)+uPivot;
   float w=D-view.z;float n=D*.06;float f=D*10.;
   gl_Position=vec4(view.x*2.*D/uViewport.x,view.y*2.*D/uViewport.y,(f+n)/(f-n)*w-2.*f*n/(f-n),w);
   vec3 normal=aNormal;
   if(uAxisX.x<0.)normal.x=-normal.x;
   vNormal=normal;vUV=aTex;vSide=aSide;
 }`;
const FRAGMENT_SHADER=`
 precision mediump float;
 uniform sampler2D uAtlas,uMoonArt;uniform vec4 uTile,uSky,uSun,uMoon;
 uniform mat3 uColor;uniform vec2 uViewport;
 uniform float uOpacity,uShade,uShadow,uPulse,uMode;
 varying vec2 vUV;varying vec3 vNormal;varying float vSide;
 float mirrorUV(float v){return 1.-abs(mod(v,2.)-1.);}
 void main(){
  if(uShadow>.5){vec2 q=(vUV-.5)*2.;float a=pow(max(0.,1.-dot(q,q)),2.)*.26;gl_FragColor=vec4(.10,.18,.10,a*uOpacity);return;}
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
    float rnd=fract(sin(dot(cell,vec2(12.9898,78.233)))*4375.13);
    float star=(1.-smoothstep(.025,.12,length(delta)))*step(.89,rnd)*night*sky*(1.-cover);
    color=mix(color,vec3(.89,.95,1.),star*.86);
   }
   color=mix(color,mix(vec3(.58,.63,.69),vec3(.21,.27,.39),night),cover*sky*.77);
   gl_FragColor=vec4(color,1.);return;
  }
  vec2 uv=clamp(vUV,.001,.999);
  vec4 art=texture2D(uAtlas,uTile.xy+uv*uTile.zw);
  if(art.a<.025)discard;
  vec3 n=normalize(vNormal);float shade=1.+.085*dot(n,vec3(-.436,.698,.567));
  float material=mix(1.,shade,uShade);
  material*=mix(1.,.985,smoothstep(.15,1.,vSide)*uShade);
  vec3 color=clamp(uColor*art.rgb*material+uPulse*vec3(.11,.09,.045),0.,1.);
  gl_FragColor=vec4(color,art.a*uOpacity);
 }`;
function create(canvas,motion=()=>true,onLost=()=>{}){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true,powerPreference:'low-power'});if(!gl)return null;
 const world=canvas.parentElement,root=world?.querySelector('.garden-objects');if(!root)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VERTEX_SHADER),fs=shader(gl.FRAGMENT_SHADER,FRAGMENT_SHADER);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc={};for(const n of ['uViewport','uOrigin','uAxisX','uAxisY','uRotation','uLayer','uSize','uSway','uMode','uAnchor','uPivot','uSky','uSun','uMoon','uMoonArt','uAtlas','uTile','uColor','uOpacity','uShade','uShadow','uPulse'])loc[n]=gl.getUniformLocation(program,n);
 const attrs=['aUV','aDepth','aNormal','aSide','aTex'].map(n=>gl.getAttribLocation(program,n));
 const meshes=new Map(),textures=[],taps=new Map();
 let dead=false,ready=false,raf=0,yaw=0,pitch=0,goalYaw=0,goalPitch=0,dirty=true,items=[],lastKey='',width=0,height=0,env={},view=null,lastFrame=0,landImages=[],landTexture=null,landIndex=-1,moonTexture=null,propsTexture=null,potKey='',perf={tier:0,slow:0};
 function uploadTexture(image){
  const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
 }
 function uploadMesh(type,model,tex,tile){
  const v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,model.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
  const old=meshes.get(type);if(old){gl.deleteBuffer(old.v);gl.deleteBuffer(old.i);}
  meshes.set(type,{v,i,count:model.indices.length,tex,tile,model});
 }
 function landscapeTexture(season){
  if(landIndex===season&&landTexture)return landTexture;
  if(landTexture){gl.deleteTexture(landTexture);const i=textures.indexOf(landTexture);if(i>=0)textures.splice(i,1);}
  landTexture=uploadTexture(landImages[season]);landIndex=season;return landTexture;
 }
 prepareArtwork().then(({images,models})=>{
  if(dead)return;const tex=images.slice(0,2).map(uploadTexture);propsTexture=tex[0];
  for(const m of models)uploadMesh(m.type,m.geometry,tex[m.texture],m.tile);
  landImages=images.slice(2,6);moonTexture=uploadTexture(images[6]);
  const activeLand=landscapeTexture(Math.max(0,LANDSCAPES.indexOf(env.seasonName)));
  uploadMesh('terrain',buildTerrain(),activeLand,[0,0,1,1]);
  uploadMesh('shadow',{vertices:new Float32Array([0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,1,1,1,0,0,0,1,0,1,1]),indices:new Uint16Array([0,2,1,1,2,3])},propsTexture,[0,0,1,1]);
  ready=true;dirty=true;if(Math.abs(goalYaw)+Math.abs(goalPitch)>.01)schedule();
 }).catch(()=>{if(!dead)onLost();});
 const selectors={path:'.garden-path',fence:'.garden-fence',tree:'.garden-tree',pond:'.garden-pond',arch:'.garden-arch',flower:'.garden-bed-flower',butterfly:'.garden-butterfly',bouquet:'.garden-bouquet',lantern:'.garden-lantern',pot:'.garden-pot',fruit:'.garden-fruit',plant:'.foliage-4',shadow:'.garden-shadow',cloud:'.garden-cloud'};
 function collect(){
  width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return false;items=[];
  view={width,height};
  for(const [type,sel] of Object.entries(selectors))for(const el of (type==='cloud'?world:root).querySelectorAll(sel)){
   const box=placement(el,type==='cloud'?world:root);if(!box||box.opacity<.025)continue;
   const spec=TYPES[type],mesh=meshes.get(type),foot=spec.foot||[.5,.90];
   let layer=spec.ground?0:spec.sky?-height*FOCAL*2:spec.air?groundDepth(height*.79,view):groundDepth(point(box,...foot)[1],view)-depthCenter(mesh?.model,...foot)*box.size;
   items.push({type,el,...box,foot,layer,mesh,mode:spec.ground?1:0});
  }
  const pot=items.find(i=>i.type==='pot'),plant=items.find(i=>i.type==='plant');
  if(pot){
   const key=[width,height,...pot.origin,...pot.axisX,...pot.axisY].map(v=>Math.round(v*4)).join(':');
   if(key!==potKey||!meshes.has('pot-live')){
    uploadMesh('pot-live',buildPot(pot,view),propsTexture,[0,.75,1/3,1/4]);potKey=key;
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
   if(!['fence','tree','arch','flower','bouquet','lantern'].includes(item.type))continue;
   const pos=point(item,...item.foot),w=item.size*.43,h=item.size*.095;
   items.push({type:'shadow',el:item.el,origin:[pos[0]-w*.5,pos[1]-h*.47],axisX:[w,0],axisY:[0,h],size:w,layer:.4,mode:1,foot:[.5,1],mesh:meshes.get('shadow'),color:ID,opacity:.64});
  }
  items.sort((a,b)=>(a.type==='cloud'?-1:a.type==='shadow'?0:1)-(b.type==='cloud'?-1:b.type==='shadow'?0:1)||a.layer-b.layer);
  dirty=false;return items.length>0;
 }
 function show(weight){
  // The actual original front art is used as the reference at rest. The
  // handoff to the photo-textured geometry happens over the first few degrees.
  // This retains exact shadows, color filters and tiny live animations at zero.
  root.style.opacity=String(1-weight);canvas.style.opacity=String(weight);
  world.classList.toggle('is-rendering-volume',weight>.01);
 }
 function draw(now){
  if(dead)return;raf=0;if(!ready)return;
  const elapsed=lastFrame?now-lastFrame:0;
  if(elapsed>0)perf=performanceTier(perf,elapsed);
  const dt=elapsed>0?Math.min(.065,elapsed/1000):1/60;lastFrame=now;
  const returning=Math.abs(goalYaw)+Math.abs(goalPitch)<.01;
  yaw=smoothView(yaw,goalYaw,dt,returning);pitch=smoothView(pitch,goalPitch,dt,returning);
  if(Math.abs(yaw-goalYaw)<.04)yaw=goalYaw;if(Math.abs(pitch-goalPitch)<.04)pitch=goalPitch;
  const angle=Math.hypot(yaw,pitch);if(angle<.04&&Math.hypot(goalYaw,goalPitch)<.04){yaw=pitch=0;lastFrame=0;show(0);items=[];dirty=true;return;}
  if(dirty||width!==canvas.clientWidth||height!==canvas.clientHeight){if(!collect()){show(0);return;}}
  const ratio=renderRatio(width,height,window.devicePixelRatio||1,perf.tier),px=Math.round(width*ratio),py=Math.round(height*ratio);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  gl.viewport(0,0,px,py);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(loc.uViewport,width,height);gl.uniformMatrix3fv(loc.uRotation,false,cameraMatrix(yaw,pitch));gl.uniform1i(loc.uAtlas,0);gl.uniform3fv(loc.uPivot,view.pivot);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.uniform1i(loc.uMoonArt,1);gl.activeTexture(gl.TEXTURE0);
  gl.uniform4f(loc.uSky,env.daylight??1,env.night??0,env.warm??0,env.cover??0);
  gl.uniform4f(loc.uSun,(env.sunX??20)/100,(env.sunY??10)/100+.039,env.sunOpacity??1,0);
  gl.uniform4f(loc.uMoon,(env.moonX??20)/100,(env.moonY??10)/100+.088,0,0);
  const terrain=meshes.get('terrain'),tile=terrainTile(view);
  const season=Math.max(0,LANDSCAPES.indexOf(env.seasonName));
  const landColor=colorMatrix('brightness('+(env.landLight??1)+') saturate('+(.65+(env.daylight??1)*.35)+')');
  let boundMesh=null,boundTexture=null;
  function bindMesh(m){
   if(boundTexture!==m.tex){gl.bindTexture(gl.TEXTURE_2D,m.tex);boundTexture=m.tex;}
   if(boundMesh!==m){
    gl.bindBuffer(gl.ARRAY_BUFFER,m.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);
    attrs.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,[2,1,3,1,2][i],gl.FLOAT,false,36,[0,8,12,24,28][i]);});boundMesh=m;
   }
  }
  terrain.tex=landscapeTexture(season);bindMesh(terrain);
  gl.uniform2f(loc.uOrigin,0,0);gl.uniform2f(loc.uAxisX,width,0);gl.uniform2f(loc.uAxisY,0,height);
  gl.uniform1f(loc.uMode,2);gl.uniform1f(loc.uSize,1);gl.uniform1f(loc.uSway,0);gl.uniform1f(loc.uLayer,0);gl.uniform1f(loc.uAnchor,1);
  gl.uniform4fv(loc.uTile,tile);gl.uniformMatrix3fv(loc.uColor,false,landColor);gl.uniform1f(loc.uOpacity,1);gl.uniform1f(loc.uShadow,0);gl.uniform1f(loc.uPulse,0);
  gl.depthMask(true);gl.drawElements(gl.TRIANGLES,terrain.count,gl.UNSIGNED_SHORT,0);
  const orbitShade=smooth(0,19,angle);
  for(const item of items){
   const {mesh:m}=item;if(!m)continue;
   if(item.type==='butterfly'&&env.badWeather)continue;
   const age=now-(taps.get(item.el)??-1e9),impact=age<850?Math.sin(clamp(age/850,0,1)*Math.PI):0;
   const sway=motion()&&['plant','tree','flower','butterfly'].includes(item.type)?Math.sin(now*.0016+item.origin[0]*.013)*item.size*(.0035+(env.wind||0)*.005)*smooth(0,4,angle)+Math.sin(age*.013)*impact*item.size*.034:0;
   gl.depthMask(!['shadow','cloud'].includes(item.type));bindMesh(m);
   gl.uniform1f(loc.uMode,item.mode);gl.uniform1f(loc.uAnchor,item.foot[1]);
   gl.uniform1f(loc.uShade,orbitShade*(item.type==='pond'?.85:item.type==='pot'?.35:.48));
   gl.uniform2fv(loc.uOrigin,item.origin);gl.uniform2fv(loc.uAxisX,item.axisX);gl.uniform2fv(loc.uAxisY,item.axisY);
   gl.uniform1f(loc.uLayer,item.layer);gl.uniform1f(loc.uSize,item.size);gl.uniform4fv(loc.uTile,m.tile);
   gl.uniformMatrix3fv(loc.uColor,false,item.color);gl.uniform1f(loc.uOpacity,item.opacity);
   gl.uniform1f(loc.uShadow,item.type==='shadow'?1:0);
   gl.uniform1f(loc.uSway,sway);
   gl.uniform1f(loc.uPulse,(motion()&&['pond','lantern'].includes(item.type)?impact*.7:0)+(item.type==='lantern'?(env.night||0)*.18:0));
   gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
  }
  gl.depthMask(true);show(smooth(.04,3.2,angle));
  if(Math.abs(goalYaw-yaw)+Math.abs(goalPitch-pitch)>.015)schedule();else lastFrame=0;
 }
 function schedule(){if(!dead&&!raf)raf=requestAnimationFrame(draw);}
 function update(g){const next=[g.pot,...(g.equipped||[])].join(':');if(next!==lastKey){lastKey=next;dirty=true;}}
 function soil(){
  const pot=root.querySelector('.garden-pot'),p=pot&&placement(pot,root);
  return p?{x:p.origin[0]+p.axisX[0]*.5+p.axisY[0]*.25,y:p.origin[1]+p.axisX[1]*.5+p.axisY[1]*.25}:{x:NaN,y:NaN};
 }
 function tap(x,y,target){
  // Pointer events are resolved on the same original elements, so tapping
  // still animates exactly the plant/flower/lantern/pond the user recognizes.
  if(target?.dataset?.gardenTouch){taps.set(target,performance.now());if(target.dataset.gardenTouch==='plant'){const foliage=root.querySelector('.foliage-4');if(foliage)taps.set(foliage,performance.now());}return target;}
  return null;
 }
 const lost=e=>{e.preventDefault();onLost();};canvas.addEventListener('webglcontextlost',lost);
 return {update,setView(y,p){goalYaw=motion()?clamp(y,-28,28):0;goalPitch=motion()?clamp(p,-6.5,6.5):0;if(ready)schedule();},
 setEnvironment(next){const old=JSON.stringify(env);env={...env,...next};if(old!==JSON.stringify(env)){dirty=true;if(ready&&Math.hypot(yaw,pitch)>.04)schedule();}},
 tap,tapPlant(){const foliage=root.querySelector('.foliage-4');if(foliage)taps.set(foliage,performance.now());},projectSoil:soil,
 dispose(){dead=true;cancelAnimationFrame(raf);raf=0;show(0);canvas.removeEventListener('webglcontextlost',lost);for(const m of meshes.values()){gl.deleteBuffer(m.v);gl.deleteBuffer(m.i);}for(const t of textures)gl.deleteTexture(t);gl.deleteProgram(program);}};
}
window.EmmaGarden3D={create,preload:()=>{prepareArtwork().catch(()=>{});},buildRelief,buildTerrain,buildPot,pondHeight,meshSizes:MESH_SIZE,cameraMatrix,renderRatio,performanceTier,groundPoint,groundDepth,terrainDepth,terrainTile,smoothView,orbitPoint,projectPoint,projectWorld,colorMatrix,types:Object.keys(TYPES),vertexShader:VERTEX_SHADER,fragmentShader:FRAGMENT_SHADER};
})();

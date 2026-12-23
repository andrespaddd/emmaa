/*
 * Emma — the level 11 artwork, reconstructed as textured, closed relief volumes.
 * Front-projection UVs preserve the original artwork at zero yaw. A perspective
 * camera reveals the sculpted surfaces, including thickness, occlusion and backs.
 * Back/side detail is an approximation from the single original view, not a new sprite set.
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
const TYPES={path:{layer:-.015},fence:{layer:-.31},tree:{layer:-.22},pond:{layer:.11},arch:{layer:-.10},
 flower:{layer:.24},butterfly:{layer:.37},bouquet:{layer:.31},lantern:{layer:.32},pot:{layer:.19},
 fruit:{layer:.40},plant:{layer:.15},shadow:{layer:.14}};
const MESH_SIZE={plant:72,tree:68,pot:68,arch:68,path:60,pond:60,fence:60,bouquet:60,lantern:54,flower:54,butterfly:48,fruit:48};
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
    half=.007+(.035+.23*crown)*r;
    center=crown*(.024*Math.sin(29*u+9*v)+.023*Math.cos(21*v-5*u))*edge;break;
   }
   case 'plant':{
    const h=leafRelief(u,v);
    center=(h-.045+Math.sin(22*u+7*v)*.018)*edge;
    half=.006+(.15*r+h*.55)*edge;break;
   }
   case 'bouquet':center=(leafRelief(u,v)*.58+Math.sin(u*19-v*11)*.016)*edge;half=.006+.18*r;break;
   case 'arch':half=.006+.098*r;center=.016*Math.cos(u*22)*edge;break;
   case 'fence':half=.006+.047*r;center=.011*Math.cos(u*68)*edge;break;
   case 'pond':center=(v-.5)*.64;half=.006+.044*r;break;
   case 'path':center=(v-.5)*.72;half=.006+.043*r+.009*Math.sin(v*53)*edge;break;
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
// Perspective unprojection of a photographed point onto a chosen depth plane.
// This is why a curved, thick mesh still aligns with the level-11 artwork from
// the original camera: (x,y) is recovered exactly when yaw = pitch = 0.
function projectPoint(p,z,view,yaw=0,pitch=0){
 const {width:w,height:h}=view,D=h*2.35,a=rad(yaw),b=rad(pitch);
 const x=(p[0]-w/2)*(D-z)/D,y=(h/2-p[1])*(D-z)/D;
 const rx=Math.cos(a)*x-Math.sin(a)*z,rz=Math.sin(a)*x+Math.cos(a)*z;
 const ry=Math.cos(b)*y-Math.sin(b)*rz,zz=Math.sin(b)*y+Math.cos(b)*rz;
 return {x:w/2+rx*D/(D-zz),y:h/2-ry*D/(D-zz),z:zz};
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
 if(!artworkPromise)artworkPromise=Promise.all([loadImage('./assets/emma-garden-props.webp'),loadImage('./assets/emma-plant-growth.webp')]).then(([props,plant])=>{
  const models=[];
  for(let y=0;y<ATLAS.length;y++)for(let x=0;x<ATLAS[y].length;x++){
   const type=ATLAS[y][x];if(type==='cloud')continue;const n=MESH_SIZE[type];
   models.push({type,geometry:buildRelief(type,extractAlpha(props,3,4,x,y,n),n),texture:0,tile:[x/3,y/4,1/3,1/4]});
  }
  const n=MESH_SIZE.plant;
  models.push({type:'plant',geometry:buildRelief('plant',extractAlpha(plant,2,2,1,1,n),n),texture:1,tile:[.5,.5,.5,.5]});
  return {images:[props,plant],models};
 }).catch(error=>{artworkPromise=null;throw error;});
 return artworkPromise;
}
const VERTEX_SHADER=`
 attribute vec2 aUV;attribute float aDepth;attribute vec3 aNormal;attribute float aSide;attribute vec2 aTex;
 uniform vec2 uViewport,uOrigin,uAxisX,uAxisY,uAngles;uniform float uLayer,uSize,uSway;
 varying vec2 vUV;varying vec3 vNormal;varying float vSide;varying float vDepth;
 void main(){
   vec2 p=uOrigin+uAxisX*aUV.x+uAxisY*aUV.y;
   float D=uViewport.y*2.35;float z=uLayer+aDepth*uSize;
   vec2 q=vec2(p.x-uViewport.x*.5,uViewport.y*.5-p.y)*(D-z)/D;
   q.x+=uSway*(1.-aUV.y);
   float cy=cos(uAngles.x),sy=sin(uAngles.x),cp=cos(uAngles.y),sp=sin(uAngles.y);
   vec3 r=vec3(cy*q.x-sy*z,q.y,sy*q.x+cy*z);
   vec3 view=vec3(r.x,cp*r.y-sp*r.z,sp*r.y+cp*r.z);
   float w=D-view.z;float n=D*.1;float f=D*4.;
   gl_Position=vec4(view.x*2.*D/uViewport.x,view.y*2.*D/uViewport.y,(f+n)/(f-n)*w-2.*f*n/(f-n),w);
   vec3 normal=aNormal;
   if(uAxisX.x<0.)normal.x=-normal.x;
   vNormal=normal;vUV=aTex;vSide=aSide;vDepth=aDepth;
 }`;
const FRAGMENT_SHADER=`
 precision mediump float;
 uniform sampler2D uAtlas;uniform vec4 uTile;uniform mat3 uColor;
 uniform float uOpacity,uShade,uShadow,uPulse;
 varying vec2 vUV;varying vec3 vNormal;varying float vSide;varying float vDepth;
 void main(){
  if(uShadow>.5){vec2 q=(vUV-.5)*2.;float a=pow(max(0.,1.-dot(q,q)),2.)*.26;gl_FragColor=vec4(.10,.18,.10,a*uOpacity);return;}
  vec2 uv=clamp(vUV,.001,.999);
  vec4 art=texture2D(uAtlas,uTile.xy+uv*uTile.zw);
  if(art.a<.025)discard;
  vec3 n=normalize(vNormal);float shade=.98+.14*dot(n,normalize(vec3(-.5,.8,.65)));
  float material=mix(1.,shade,uShade);
  material*=mix(1.,.96,smoothstep(.15,1.,vSide)*uShade);
  vec3 color=clamp(uColor*art.rgb*material+uPulse*vec3(.11,.09,.045),0.,1.);
  gl_FragColor=vec4(color,art.a*uOpacity);
 }`;
function create(canvas,motion=()=>true,onLost=()=>{}){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true});if(!gl)return null;
 const world=canvas.parentElement,root=world?.querySelector('.garden-objects');if(!root)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VERTEX_SHADER),fs=shader(gl.FRAGMENT_SHADER,FRAGMENT_SHADER);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc={};for(const n of ['uViewport','uOrigin','uAxisX','uAxisY','uAngles','uLayer','uSize','uSway','uAtlas','uTile','uColor','uOpacity','uShade','uShadow','uPulse'])loc[n]=gl.getUniformLocation(program,n);
 const attrs=['aUV','aDepth','aNormal','aSide','aTex'].map(n=>gl.getAttribLocation(program,n));
 const meshes=new Map(),textures=[],taps=new Map();
 let dead=false,ready=false,raf=0,yaw=0,pitch=0,goalYaw=0,goalPitch=0,dirty=true,items=[],lastKey='',width=0,height=0,env={};
 function uploadTexture(image){
  const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
 }
 function uploadMesh(type,model,tex,tile){
  const v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,model.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
  meshes.set(type,{v,i,count:model.indices.length,tex,tile});
 }
 prepareArtwork().then(({images,models})=>{
  if(dead)return;const tex=images.map(uploadTexture);
  for(const m of models)uploadMesh(m.type,m.geometry,tex[m.texture],m.tile);
  const propsTex=tex[0];
  uploadMesh('shadow',{vertices:new Float32Array([0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,1,1,1,0,0,0,1,0,1,1]),indices:new Uint16Array([0,2,1,1,2,3])},propsTex,[0,0,1,1]);
  ready=true;dirty=true;if(Math.abs(goalYaw)+Math.abs(goalPitch)>.01)schedule();
 }).catch(()=>{if(!dead)onLost();});
 const selectors={path:'.garden-path',fence:'.garden-fence',tree:'.garden-tree',pond:'.garden-pond',arch:'.garden-arch',flower:'.garden-bed-flower',butterfly:'.garden-butterfly',bouquet:'.garden-bouquet',lantern:'.garden-lantern',pot:'.garden-pot',fruit:'.garden-fruit',plant:'.foliage-4',shadow:'.garden-shadow'};
 function collect(){
  width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return false;items=[];
  for(const [type,sel] of Object.entries(selectors))for(const el of root.querySelectorAll(sel)){
   const box=placement(el,root);if(!box||box.opacity<.025)continue;
   const layer=TYPES[type].layer+(type==='flower'||type==='bouquet'?(box.origin[1]/height-.6)*.18:0);
   items.push({type,el,...box,layer:layer*height,mesh:meshes.get(type)});
  }
  items.sort((a,b)=>a.layer-b.layer);dirty=false;return items.length>0;
 }
 function show(weight){
  // The actual original front art is used as the reference at rest. The
  // handoff to the photo-textured geometry happens over the first 2 degrees.
  // This retains exact shadows, color filters and tiny live animations at zero.
  root.style.opacity=String(1-weight);canvas.style.opacity=String(weight);
  world.classList.toggle('is-rendering-volume',weight>.01);
 }
 function draw(now){
  if(dead)return;raf=0;if(!ready)return;
  yaw+=(goalYaw-yaw)*.28;pitch+=(goalPitch-pitch)*.28;
  if(Math.abs(yaw-goalYaw)<.04)yaw=goalYaw;if(Math.abs(pitch-goalPitch)<.04)pitch=goalPitch;
  const angle=Math.hypot(yaw,pitch);if(angle<.04&&Math.hypot(goalYaw,goalPitch)<.04){yaw=pitch=0;show(0);items=[];dirty=true;return;}
  if(dirty||width!==canvas.clientWidth||height!==canvas.clientHeight){if(!collect()){show(0);return;}}
  const ratio=Math.min(2,window.devicePixelRatio||1),px=Math.round(width*ratio),py=Math.round(height*ratio);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  gl.viewport(0,0,px,py);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(loc.uViewport,width,height);gl.uniform2f(loc.uAngles,rad(yaw),rad(pitch));gl.uniform1i(loc.uAtlas,0);
  gl.uniform1f(loc.uShade,smooth(0,19,angle)*.64);
  for(const item of items){
   const {mesh:m}=item;if(!m)continue;
   if(item.type==='butterfly'&&env.badWeather)continue;
   const age=now-(taps.get(item.el)??-1e9),impact=age<850?Math.sin(clamp(age/850,0,1)*Math.PI):0;
   const sway=motion()&&['plant','tree','flower','butterfly'].includes(item.type)?Math.sin(now*.0016+item.origin[0]*.013)*item.size*(.005+(env.wind||0)*.007)*smooth(0,4,angle)+Math.sin(age*.013)*impact*item.size*.034:0;
   gl.depthMask(item.type!=='shadow');gl.bindBuffer(gl.ARRAY_BUFFER,m.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);
   attrs.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,[2,1,3,1,2][i],gl.FLOAT,false,36,[0,8,12,24,28][i]);});
   gl.uniform2fv(loc.uOrigin,item.origin);gl.uniform2fv(loc.uAxisX,item.axisX);gl.uniform2fv(loc.uAxisY,item.axisY);
   gl.uniform1f(loc.uLayer,item.layer);gl.uniform1f(loc.uSize,item.size);gl.uniform4fv(loc.uTile,m.tile);
   gl.uniformMatrix3fv(loc.uColor,false,item.color);gl.uniform1f(loc.uOpacity,item.opacity);
   gl.uniform1f(loc.uShadow,item.type==='shadow'?1:0);
   gl.uniform1f(loc.uSway,sway);
   gl.uniform1f(loc.uPulse,(motion()&&['pond','lantern'].includes(item.type)?impact*.7:0)+(item.type==='lantern'?(env.night||0)*.18:0));
   gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
  }
  gl.depthMask(true);show(smooth(.04,2.1,angle));
  if(Math.abs(goalYaw-yaw)+Math.abs(goalPitch-pitch)>.015||Math.hypot(goalYaw,goalPitch)>.04)schedule();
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
 return {update,setView(y,p){goalYaw=motion()?clamp(y,-23,23):0;goalPitch=motion()?clamp(p,-8,8):0;if(ready)schedule();},
 setEnvironment(next){const old=JSON.stringify(env);env={...env,...next};if(old!==JSON.stringify(env))dirty=true;},
 tap,tapPlant(){const foliage=root.querySelector('.foliage-4');if(foliage)taps.set(foliage,performance.now());},projectSoil:soil,
 dispose(){dead=true;cancelAnimationFrame(raf);raf=0;show(0);canvas.removeEventListener('webglcontextlost',lost);for(const m of meshes.values()){gl.deleteBuffer(m.v);gl.deleteBuffer(m.i);}for(const t of textures)gl.deleteTexture(t);gl.deleteProgram(program);}};
}
window.EmmaGarden3D={create,preload:()=>{prepareArtwork().catch(()=>{});},buildRelief,projectPoint,colorMatrix,types:Object.keys(TYPES),vertexShader:VERTEX_SHADER,fragmentShader:FRAGMENT_SHADER};
})();

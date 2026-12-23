/* Emma's level-12 miniature garden. Original procedural meshes, no external engine or network. */
(() => {
'use strict';
const PI=Math.PI,TAU=PI*2,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
const rgb=(hex,a=1)=>[parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255,a];
const palette={leaf:rgb('69934d'),deep:rgb('427044'),light:rgb('a0b86a'),wood:rgb('8d6743'),pink:rgb('e9a1ad'),rose:rgb('cb718b'),cream:rgb('fff1d2'),gold:rgb('c7a263'),soil:rgb('60452f'),rock:rgb('b5a58e')};
function rng(seed=2981){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function mesh(name,pivot,radius){return {name,pivot,radius,data:[]}}
function vertex(m,p,n,c){m.data.push(...p,...n,...c)}
function tri(m,a,b,c,color,normal){
 const n=unit(cross(sub(b,a),sub(c,a)));
 vertex(m,a,normal?.[0]||n,color);vertex(m,b,normal?.[1]||n,color);vertex(m,c,normal?.[2]||n,color);
}
function quad(m,a,b,c,d,color){tri(m,a,b,c,color);tri(m,a,c,d,color)}
function sphere(m,c,r,color,seg=10,rings=6,angle=0,basis=null){
 const cs=Math.cos(angle),sn=Math.sin(angle);
 const rotate=p=>{const q=[p[0]*cs-p[1]*sn,p[0]*sn+p[1]*cs,p[2]];return basis?add(add(mul(basis[0],q[0]),mul(basis[1],q[1])),mul(basis[2],q[2])):q;};
 const point=(u,v)=>{const n=[Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v)];return [add(c,rotate(n.map((x,i)=>x*r[i]))),unit(rotate(n.map((x,i)=>x/r[i])))];};
 for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
  const a=point(i*TAU/seg,j*PI/rings),b=point((i+1)*TAU/seg,j*PI/rings),d=point(i*TAU/seg,(j+1)*PI/rings),e=point((i+1)*TAU/seg,(j+1)*PI/rings);
  tri(m,a[0],b[0],e[0],color,[a[1],b[1],e[1]]);tri(m,a[0],e[0],d[0],color,[a[1],e[1],d[1]]);
 }
}
function tube(m,a,b,ra,rb,color,segments=8){
 const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
 for(let i=0;i<segments;i++){
  const dir=j=>add(mul(u,Math.cos(j*TAU/segments)),mul(v,Math.sin(j*TAU/segments))),n=dir(i),q=dir(i+1);
  const a0=add(a,mul(n,ra)),a1=add(a,mul(q,ra)),b0=add(b,mul(n,rb)),b1=add(b,mul(q,rb));
  tri(m,a0,a1,b1,color,[n,q,q]);tri(m,a0,b1,b0,color,[n,q,n]);tri(m,a,a1,a0,color);tri(m,b,b0,b1,color);
 }
}
function box(m,c,s,color){
 const p=(x,y,z)=>add(c,[x*s[0]/2,y*s[1]/2,z*s[2]/2]);
 for(const f of [[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]])quad(m,...f.map(v=>p(...v)),color);
}
function lathe(m,c,profile,color){
 for(let j=0;j<profile.length-1;j++){
  const [y0,r0]=profile[j],[y1,r1]=profile[j+1],dy=y1-y0,dr=r1-r0;
  for(let i=0;i<32;i++){
   const a=i*TAU/32,b=(i+1)*TAU/32,p=(r,y,t)=>add(c,[r*Math.cos(t),y,r*Math.sin(t)]),n=t=>unit([dy*Math.cos(t),-dr,dy*Math.sin(t)]);
   const v0=p(r0,y0,a),v1=p(r0,y0,b),v2=p(r1,y1,b),v3=p(r1,y1,a);
   tri(m,v0,v2,v1,color,[n(a),n(b),n(b)]);tri(m,v0,v3,v2,color,[n(a),n(a),n(b)]);
  }
 }
}
function leaf(m,base,tip,width,color){
 const axis=sub(tip,base),side0=unit(cross(axis,Math.abs(unit(axis)[1])>.92?[1,0,0]:[0,1,0])),bend0=unit(cross(side0,axis));
 const roll=Math.sin(base[0]*41+base[1]*67+base[2]*29)*.77;
 const side=add(mul(side0,Math.cos(roll)),mul(bend0,Math.sin(roll))),bend=unit(cross(side,axis));
 const p=(i,j)=>{const t=i/5,w=j*Math.sin(t*PI)*width;return add(add(add(base,mul(axis,t)),mul(side,w)),mul(bend,Math.sin(t*PI)*width*.36-Math.abs(w)*.24));};
 for(let i=0;i<5;i++)for(let j of [-1,0])quad(m,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),color);
 // A fine midrib adds volume and a natural vein, rather than a flat leaf card.
 tube(m,base,add(base,mul(axis,.72)),width*.035,width*.012,palette.light,4);
}
function flower(m,c,size,color,rand,normal=[0,.85,.52]){
 const phase=rand()*TAU,n=unit(normal),u=unit(cross(n,[0,0,1])),v=cross(u,n),basis=[u,n,v];
 for(let layer=0;layer<2;layer++)for(let i=0;i<6;i++){
  const a=i*TAU/6+phase+layer*.45,r=size*(layer?.27:.49);
  const pos=add(c,add(add(mul(u,Math.cos(a)*r),mul(v,Math.sin(a)*r)),mul(n,layer*size*.14)));
  sphere(m,pos,[size*.39,size*.19,size*.32],color,6,3,a*.3,basis);
 }
 sphere(m,add(c,mul(n,size*.21)),[size*.18,size*.14,size*.18],palette.gold,7,3,0,basis);
}
function shadow(m,x,z,rx,rz){
 const c=[x,.012,z],a=rgb('333725',.28),edge=rgb('333725',0);
 for(let i=0;i<28;i++){
  vertex(m,c,[0,1,0],a);
  for(const j of [i,i+1])vertex(m,[x+Math.cos(j*TAU/28)*rx,.012,z+Math.sin(j*TAU/28)*rz],[0,1,0],edge);
 }
}
function buildGarden(options={}){
 const rand=rng(),groups=[],put=(n,p,r)=>{const m=mesh(n,p,r);groups.push(m);return m;};
 const greens=[palette.leaf,palette.deep,palette.light,rgb('82a35a'),rgb('527e45'),rgb('a0b76c')];const pick=()=>greens[Math.floor(rand()*greens.length)];
 const decor=options.equipped||[],shade=put('shade',[0,0,0],0);
 const pot=put('pot',[0,0,.62],.65),pc=options.pot==='cream'?rgb('d8c8a9'):options.pot==='rose'?rgb('c88b97'):rgb('b67053');
 lathe(pot,[0,.02,.62],[[0,.32],[.045,.39],[.12,.40],[.57,.49],[.61,.53],[.68,.53],[.71,.49],[.69,.45],[.59,.43]],pc);
 lathe(pot,[0,.02,.62],[[.59,.43],[.60,.48],[.63,.49],[.67,.49]],rgb('e1af8a'));
 sphere(pot,[0,.637,.62],[.45,.045,.45],palette.soil,26,6);
 // Sculpted heart on the front of the pot.
 for(const x of [-.061,.061])sphere(pot,[x,.37,1.10],[.075,.075,.026],palette.cream,9,5);
 tri(pot,[-.123,.37,1.115],[.123,.37,1.115],[0,.225,1.077],palette.cream);
 shadow(shade,0,.62,.75,.65);
 const plant=put('plant',[0,.64,.62],1.28);
 for(let k=0;k<15;k++){
  const a=k*2.399,b=[Math.cos(a)*(.16+.27*rand()),.92+rand()*.63,.62+Math.sin(a)*(.2+.24*rand())],tip=[Math.cos(a)*(.40+.26*rand()),1.76+rand()*.64,.62+Math.sin(a)*(.38+.22*rand())];
  tube(plant,[0,.64,.62],b,.025,.013,palette.wood);tube(plant,b,tip,.014,.006,palette.leaf);
  for(let i=0;i<7;i++){
   const t=(i+1)/8,origin=add(b,mul(sub(tip,b),t)),ang=a+i*2.37,endpoint=add(origin,[Math.cos(ang)*(.27+rand()*.27),.16+rand()*.34,Math.sin(ang)*(.27+rand()*.27)]);
   leaf(plant,origin,endpoint,.115+rand()*.065,pick());
  }
  if(k%2===0)flower(plant,tip,.14+rand()*.075,k%4===0?palette.rose:palette.pink,rand,[Math.cos(a)*.45,.75,Math.sin(a)*.45+.2]);
 }
 for(let k=0;k<4;k++){
  const a=k*TAU/4+.4,c=[Math.cos(a)*.47,1.55+rand()*.35,.62+Math.sin(a)*.41];
  sphere(plant,c,[.095,.108,.095],rgb(k%2?'e7ac72':'d8867d'),12,8);leaf(plant,add(c,[0,.08,0]),add(c,[.16,.14,.05]),.04,palette.deep);
 }
 // Background miniature trees have trunks, branching crowns and hundreds of curved leaves.
 for(const x of [-2.15,2.1]){
  const z=-.82,m=put('tree',[x,0,z],1),height=1.95+rand()*.28;shadow(shade,x,z,.69,.52);
  tube(m,[x,0,z],[x,.97,z],.095,.055,palette.wood);
  for(let i=0;i<14;i++){
   const a=i*2.399,origin=[x+Math.cos(a)*(.18+rand()*.32),height-.46+rand()*.42,z+Math.sin(a)*(.17+rand()*.29)];
   tube(m,[x,.76,z],origin,.032,.009,palette.wood);
   for(let j=0;j<5;j++){const q=j*2.399; sphere(m,add(origin,[Math.cos(q)*.115,(rand()-.5)*.16,Math.sin(q)*.115]),[.125+rand()*.06,.135+rand()*.05,.125+rand()*.06],pick(),8,5);}
   for(let j=0;j<21;j++){const az=rand()*TAU,yy=rand()*2-1,r=Math.sqrt(1-yy*yy),base=add(origin,[Math.cos(az)*r*.20,yy*.19,Math.sin(az)*r*.20]);leaf(m,base,add(base,[Math.cos(az)*(.13+rand()*.12),.05+rand()*.16,Math.sin(az)*(.13+rand()*.12)]),.07+rand()*.025,pick());}
   if(i%3===0)flower(m,add(origin,[0,.15,.13]),.055,palette.cream,rand);
  }
 }
 const fence=put('fence',[0,.45,-1.55],2.65),wood=rgb('d1b18d');
 for(let i=0;i<15;i++){
  const x=-2.75+i*.39;if(Math.abs(x)<.79)continue;
  box(fence,[x,.40,-1.65],[.145,.78,.09],wood);
  const a=[x-.073,.79,-1.60],b=[x+.073,.79,-1.60],c=[x,.93,-1.60];tri(fence,a,b,c,wood);
  tri(fence,[a[0],a[1],-1.70],[c[0],c[1],-1.70],[b[0],b[1],-1.70],wood);
 }
 for(const x of [-1.76,1.76])for(const y of [.23,.59])box(fence,[x,y,-1.72],[1.92,.075,.12],rgb('a78b6e'));
 const arch=put('arch',[0,.05,-1.22],1.55);
 for(const side of [-1,1])tube(arch,[side*.92,0,-1.22],[side*.92,1.5,-1.22],.066,.061,palette.wood);
 for(let i=0;i<20;i++){const a=i*PI/20,b=(i+1)*PI/20;const p=t=>[Math.cos(t)*.92,1.5+Math.sin(t)*.82,-1.22];tube(arch,p(a),p(b),.064,.064,wood);}
 for(let k=0;k<35;k++){
  const a=k*PI/34,base=[Math.cos(a)*.92,1.5+Math.sin(a)*.82,-1.18+Math.sin(k*2)*.08];
  if(k%3===0)flower(arch,base,.12,palette.pink,rand,[0,.42,1]);
  for(let j=0;j<3;j++)leaf(arch,base,add(base,[(rand()-.5)*.36,(rand()-.4)*.26,.16+rand()*.06]),.055,pick());
 }
 for(const side of [-1,1])for(let i=0;i<9;i++){const base=[side*.92,i*.17+.12,-1.17];leaf(arch,base,add(base,[side*(rand()-.35)*.24,.24,.1]),.07,pick());if(i%3===0)flower(arch,base,.10,palette.rose,rand,[0,.42,1]);}
 const path=put('path',[0,0,1.76],1);
 for(let row=0;row<5;row++)for(let col=-1;col<=1;col++){
  const z=1.08+row*.36,x=col*.27+Math.sin(row*.6)*.13;
  sphere(path,[x,.035,z],[.14+rand()*.045,.035+rand()*.025,.16+rand()*.05],rgb(['c8b49b','ad9e88','d4c3a9'][Math.floor(rand()*3)]),9,4);
 }
 const pond=put('pond',[1.61,.02,1.12],.81);shadow(shade,1.61,1.12,.85,.67);
 sphere(pond,[1.61,.05,1.12],[.72,.05,.53],rgb('6faaa6'),30,5);
 for(let i=0;i<24;i++){const a=i*TAU/24;sphere(pond,[1.61+Math.cos(a)*.70,.065,1.12+Math.sin(a)*.51],[.11+rand()*.05,.075+rand()*.03,.10+rand()*.04],palette.rock,8,4);}
 for(let i=0;i<4;i++){const x=1.31+rand()*.55,z=.91+rand()*.36;sphere(pond,[x,.11,z],[.15,.016,.105],palette.leaf,14,4);if(i%2===0)flower(pond,[x,.13,z],.07,palette.pink,rand);}
 for(const [x,z] of [[-1.45,.38],[-2.35,1.12],[1.28,-.38],[2.43,.42],[-.95,1.5],[2.2,1.82]]){
  const bed=put('flower',[x,0,z],.46);
  for(let i=0;i<7+(decor.includes('flowers')?4:0);i++){const a=rand()*TAU,b=[x+(rand()-.5)*.52,.04,z+(rand()-.5)*.38],tip=add(b,[Math.cos(a)*.045,.22+rand()*.24,Math.sin(a)*.07]);tube(bed,b,tip,.009,.005,palette.deep,5);leaf(bed,add(b,[0,.09,0]),add(b,[Math.cos(a)*.16,.18,Math.sin(a)*.16]),.045,pick());flower(bed,tip,.062+rand()*.045,i%3===0?palette.cream:i%3===1?palette.pink:palette.rose,rand);}
 }
 if(decor.includes('lantern')){
  const m=put('lantern',[-2.4,.51,1.34],.5),x=-2.4,z=1.34,metal=rgb('9e7547');
  lathe(m,[x,.04,z],[[0,.18],[.05,.21],[.09,.16],[.14,.13]],metal);
  lathe(m,[x,.15,z],[[0,.12],[.34,.15],[.40,.11]],rgb('f9d79c'));
  for(let i=0;i<6;i++){const a=i*TAU/6;tube(m,[x+Math.cos(a)*.14,.16,z+Math.sin(a)*.14],[x+Math.cos(a)*.15,.53,z+Math.sin(a)*.15],.018,.018,metal,6);}
  lathe(m,[x,.52,z],[[0,.17],[.06,.20],[.16,.06],[.20,.04]],metal);
  for(let i=0;i<10;i++){const a=i*TAU/10,b=(i+1)*TAU/10;tube(m,[x+Math.cos(a)*.07,.77+Math.sin(a)*.07,z],[x+Math.cos(b)*.07,.77+Math.sin(b)*.07,z],.013,.013,metal,5);}
 }
 if(decor.includes('butterflies'))for(const [x,y,z] of [[-1.23,1.34,.20],[1.57,1.51,.34]]){
  const m=put('butterfly',[x,y,z],.26);
  sphere(m,[x,y,z],[.025,.11,.022],rgb('79543c'),8,5);
  for(const side of [-1,1]){sphere(m,[x+side*.10,y+.05,z],[.108,.14,.024],palette.pink,12,7,side*-.3);sphere(m,[x+side*.084,y-.085,z],[.085,.095,.019],palette.rose,10,6,side*.4);sphere(m,[x+side*.115,y+.063,z+.021],[.035,.051,.009],palette.cream,8,4);}
 }
 return groups;
}
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function multiply(a,b){const r=new Array(16).fill(0);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r}
function camera(yaw,pitch,aspect){
 const a=yaw*PI/180,p=(15+pitch)*PI/180,d=7.65,target=[0,1.05,.10],eye=add(target,[Math.sin(a)*Math.cos(p)*d,Math.sin(p)*d,Math.cos(a)*Math.cos(p)*d]);
 const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);
 const view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
 const f=1/Math.tan(36*PI/360),near=.1,far=40,proj=[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
 return multiply(proj,view);
}
function project(mat,p,width,height){const v=[...p,1],out=[0,1,2,3].map(i=>v.reduce((sum,n,j)=>sum+n*mat[j*4+i],0));return {x:(out[0]/out[3]+1)*width/2,y:(1-out[1]/out[3])*height/2,z:out[2]/out[3]};}
function create(canvas,motion=()=>true,onLost=()=>{}){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
 const vs=shader(gl.VERTEX_SHADER,`
 attribute vec3 aPos,aNormal;attribute vec4 aColor;uniform mat4 uCamera;uniform vec3 uPivot;uniform float uTilt,uFlutter,uLift;varying vec3 vPos,vNormal;varying vec4 vColor;
 void main(){vec3 p=aPos-uPivot;float c=cos(uTilt),s=sin(uTilt);p.x*=uFlutter;p.xy=mat2(c,s,-s,c)*p.xy;p+=uPivot;p.y+=uLift;vPos=p;vNormal=aNormal;vNormal.xy=mat2(c,s,-s,c)*vNormal.xy;vColor=aColor;gl_Position=uCamera*vec4(p,1.);}
 `),fs=shader(gl.FRAGMENT_SHADER,`
 precision mediump float;varying vec3 vPos,vNormal;varying vec4 vColor;uniform float uLight,uWarm,uNight,uSeason,uPulse;uniform vec3 uSun;
 void main(){vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;float diffuse=max(dot(n,normalize(uSun)),0.);float bounce=max(n.y,0.);float grain=fract(sin(dot(floor(vPos*240.),vec3(12.9898,78.233,39.425)))*43758.5453)-.5;
 vec3 col=vColor.rgb;float green=clamp((col.g-col.r)*4.,0.,1.);col=mix(col,col*vec3(1.+uSeason*.25,1.-uSeason*.13,1.-uSeason*.10),green);
 float lighting=(.68+.37*diffuse+.09*bounce)*uLight;vec3 tint=mix(vec3(1.,.98,.93),vec3(1.13,.91,.77),uWarm);tint=mix(tint,vec3(.69,.80,1.03),uNight*.85);
 col=col*lighting*tint*(1.+grain*.13)+vec3(.10,.09,.07)*uPulse;gl_FragColor=vec4(clamp(col,0.,1.),vColor.a);}
 `);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const attr=['aPos','aNormal','aColor'].map(n=>gl.getAttribLocation(program,n));const loc={};for(const n of ['uCamera','uPivot','uTilt','uFlutter','uLift','uLight','uWarm','uNight','uSeason','uPulse','uSun'])loc[n]=gl.getUniformLocation(program,n);
 let groups=[],key='',yaw=0,pitch=0,goalYaw=0,goalPitch=0,env={light:1,warm:0,night:0,season:0},raf=0,dead=false,last=0,mat=identity(),width=1,height=1,taps=new Map();
 function update(options){const k=[options.pot,...options.equipped].join(':');if(k===key)return;key=k;for(const m of groups)gl.deleteBuffer(m.buffer);groups=buildGarden(options).map(m=>{const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);return {...m,data:null,buffer,size:m.data.length/10};});}
 function frame(now){
  if(dead)return;raf=requestAnimationFrame(frame);if(now-last<30)return;last=now;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!groups.length)return;width=w;height=h;
  const dpr=Math.min(1.65,window.devicePixelRatio||1),px=Math.round(w*dpr),py=Math.round(h*dpr);if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  yaw+=(goalYaw-yaw)*.24;pitch+=(goalPitch-pitch)*.24;mat=camera(yaw,pitch,w/h);
  gl.viewport(0,0,px,py);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniformMatrix4fv(loc.uCamera,false,mat);gl.uniform1f(loc.uLight,env.light);gl.uniform1f(loc.uWarm,env.warm);gl.uniform1f(loc.uNight,env.night);gl.uniform1f(loc.uSeason,env.season);gl.uniform3fv(loc.uSun,[(env.sunX??25)/50-1,.85,.53]);
  const moving=motion(),t=now*.001;
  for(const m of groups){
   if(m.name==='butterfly'&&env.badWeather)continue;
   const age=Math.max(0,(now-(taps.get(m)??-1e9))/900),amount=age<1?Math.sin(age*PI):0;
   let tilt=0,flutter=1,lift=0,pulse=0;
   if(moving){if(m.name==='plant'||m.name==='tree'||m.name==='flower')tilt=Math.sin(t*1.35+m.pivot[0])*(.009+(env.wind||0)*.014)+Math.sin(age*TAU)*amount*.095+(m.name==='plant'?(env.lean||0)*PI/180:0);
    if(m.name==='butterfly'){flutter=.6+.4*Math.abs(Math.sin(t*8));lift=Math.sin(t*2+m.pivot[0])*.08+amount*.23;}
    if(m.name==='pond'||m.name==='lantern')pulse=amount*.7;
    if(m.name==='pot'||m.name==='arch'||m.name==='fence'||m.name==='path')tilt=Math.sin(age*TAU)*amount*.035;
   }
   gl.depthMask(m.name!=='shade');gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);attr.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,i===2?4:3,gl.FLOAT,false,40,[0,12,24][i]);});gl.uniform3fv(loc.uPivot,m.pivot);gl.uniform1f(loc.uTilt,tilt);gl.uniform1f(loc.uFlutter,flutter);gl.uniform1f(loc.uLift,lift);gl.uniform1f(loc.uPulse,pulse);gl.drawArrays(gl.TRIANGLES,0,m.size);
  }gl.depthMask(true);
 }
 const lost=e=>{e.preventDefault();dead=true;cancelAnimationFrame(raf);onLost();};canvas.addEventListener('webglcontextlost',lost);
 raf=requestAnimationFrame(frame);
 return {update,setView(y,p){goalYaw=y;goalPitch=p;},setEnvironment(next){env={...env,...next};},tap(x,y){
  let best=null,score=Infinity;for(const m of groups){if(m.name==='shade'||m.name==='butterfly'&&env.badWeather)continue;const focus=add(m.pivot,[0,m.name==='plant'?.92:m.name==='tree'?.95:m.name==='arch'?1.25:m.name==='fence'?.3:m.name==='flower'?.25:.12,0]),p=project(mat,focus,width,height),q=project(mat,add(focus,[m.radius,0,0]),width,height),r=Math.max(16,Math.abs(q.x-p.x));const d=Math.hypot(p.x-x,p.y-y)/r;if(d<1&&d<score){score=d;best=m;}}
  if(best)taps.set(best,performance.now());
 },tapPlant(){const m=groups.find(g=>g.name==='plant');if(m)taps.set(m,performance.now());},projectSoil(){return project(camera(0,0,width/height),[0,.65,.62],width,height);},dispose(){dead=true;cancelAnimationFrame(raf);canvas.removeEventListener('webglcontextlost',lost);for(const m of groups)gl.deleteBuffer(m.buffer);gl.deleteProgram(program);}};
}
window.EmmaGarden3D={create,buildGarden,camera,project};
})();

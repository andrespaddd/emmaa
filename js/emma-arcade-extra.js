/* Emma Arcade — five original solo games, independent game rules and mobile UI. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaArcadeExtra=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const ids=['memory-mici','torre-mici','serpente-mici','frutti-mici','colori-mici'];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const rand=(n,r=Math.random)=>Math.min(n-1,Math.floor(r()*n));
const shuffle=(a,r=Math.random)=>{for(let i=a.length-1;i>0;i--){const j=rand(i+1,r);[a[i],a[j]]=[a[j],a[i]]}return a};
const memoryNames=['Gattino','Coniglietto','Orsetto','Pinguino','Fragola','Cupcake','Luna e stella','Farfalla','Volpe','Tartaruga','Palloncino','Balena','Fiore','Funghetto','Arcobaleno','Sole','Macchinina','Pallone da calcio','Pallone da basket','Gelato','Razzo','Mela','Paperella','Palla da spiaggia','Cactus','Regalo','Aquilone','Barca a vela','Trenino','Ape','Ombrello'];
const palette=['#f43b88','#ffbf2f','#16c68f','#258fe9','#9055f4','#ff7438','#06c5dc','#e73449','#a2d528','#d637ba','#5269ef','#d28b23','#bb40e4','#018f8a','#ff619b'];
const shade=(hex,amount)=>'#'+hex.slice(1).match(/../g).map(part=>{const n=parseInt(part,16),v=amount>=0?n+(255-n)*amount:n*(1+amount);return Math.round(v).toString(16).padStart(2,'0')}).join('');
// A full 300-level curve: new deck sizes keep arriving throughout the campaign.
const memoryStages=[[1,6],[4,8],[12,9],[25,10],[40,11],[55,12],[75,13],[95,14],[115,15],[135,16],[155,17],[175,18],[200,19],[225,20],[250,21]];
function memoryDifficulty(level,minimumPairs=0){
 const step=Math.max(0,level-1),progress=Math.min(1,step/299);
 let pairs=6;
 for(const [at,size] of memoryStages){if(level<at)break;pairs=size}
 // Existing older games never lose cards when moving onto the longer curve.
 pairs=Math.max(pairs,Math.min(21,Math.floor(minimumPairs)||0));
 const early=Math.min(2,step);
 // The peek always lasts three seconds; the deck, mistake budget and
 // playing time per pair still scale through level 300.
 return {pairs,previewMs:3000,
  limit:Math.max(4,Math.floor(pairs*(1.5-progress)-early*.5)),
  timeMs:Math.round(pairs*(7.5-early*.15-3.6*progress))*1000,
  missHoldMs:Math.round(650-300*progress)};
}
function newMemory(level=1,random=Math.random,mode='errors',minimumPairs=0){const {pairs,limit,timeMs}=memoryDifficulty(level,minimumPairs),all=Array.from({length:memoryNames.length},(_,i)=>i),featured=level===1?[15,16,17]:[],chosen=[...featured,...shuffle(all.filter(i=>!featured.includes(i)),random).slice(0,pairs-featured.length)];return {level,score:level-1,mode,difficultyVersion:3,cards:shuffle([...chosen,...chosen],random),matched:[],mistakes:0,limit,remainingMs:timeMs,previewed:false,ended:false}}
function memoryMatch(s,a,b){if(s.ended||a===b||s.matched.includes(a)||s.matched.includes(b)||a<0||b<0||a>=s.cards.length||b>=s.cards.length)return 'invalid';if(s.cards[a]===s.cards[b]){s.matched.push(a,b);if(s.matched.length===s.cards.length){s.score=s.level;return 'complete'}return 'match'}s.mistakes++;if(s.mode!=='time'&&s.mistakes>=s.limit)s.ended=true;return 'miss'}
// Tower: real 3D world coordinates, alternating axes and a tolerant perfect chain.
const towerSize=120,towerHeight=18,towerGrowth=3.5;
const towerMaterials=[
 {id:'classic',name:'Classico',at:0,colors:['#F4779D','#F3A36C','#F2C85D','#5AC9A6','#59A9E3','#9A88E7','#DD81C5']},
 {id:'wood',name:'Legno',at:12,colors:['#bd8249','#d6a86a','#9c6238','#e2b77f']},
 {id:'crystal',name:'Cristallo',at:30,colors:['#4dc5d5','#92b3fb','#b38be9','#6edac0']},
 {id:'mosaic',name:'Mosaico',at:55,colors:['#f36891','#f6af44','#4fbbac','#668de7','#9c77dc']},
 {id:'titanium',name:'Titanio',at:90,colors:['#8797ad','#bac7d0','#718196','#a1b0c5']},
 {id:'obsidian',name:'Ossidiana',at:150,colors:['#32264c','#26364d','#302747','#403249']}
];
const towerBackgrounds=[
 {id:'emma',name:'Emma',at:0},{id:'lagoon',name:'Laguna',at:8},{id:'dunes',name:'Dune',at:22},
 {id:'night',name:'Notte stellata',at:45},{id:'aurora',name:'Aurora',at:75},{id:'galaxy',name:'Galassia',at:125}
];
const towerOptions=(kind)=>kind==='material'?towerMaterials:towerBackgrounds;
function towerCanCustomize(s){return !s.ended&&!s.begun&&s.score===0}
function towerUnlocked(kind,record){return towerOptions(kind).filter(option=>option.at<=record)}
// Material textures are painted into the actual projected faces, including falling pieces.
const towerTextures=new Map(),towerPatterns=new WeakMap();
function towerTexture(id){
 if(towerTextures.has(id))return towerTextures.get(id);
 const c=document.createElement('canvas');c.width=c.height=96;const q=c.getContext('2d');
 let seed=427;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 if(id==='wood'){
  for(let i=0;i<34;i++){
   const y=i*3+random()*2;q.beginPath();q.moveTo(-2,y);
   q.bezierCurveTo(22,y+Math.sin(i)*4,60,y-Math.sin(i*.62)*5,98,y);
   q.strokeStyle=i%3?'#5c2c1126':'#fff4c34d';q.lineWidth=.55+random()*1.1;q.stroke();
  }
  for(let i=0;i<4;i++){q.beginPath();q.ellipse(32,40,9+i*4,2+i*1.35,-.1,0,Math.PI*2);q.strokeStyle='#55250836';q.lineWidth=.75;q.stroke()}
 }else if(id==='mosaic'){
  for(let y=0;y<96;y+=12)for(let x=0;x<96;x+=12){
   q.fillStyle=random()>.48?'#ffffff32':'#38234e24';q.fillRect(x+1,y+1,10,10);
   q.fillStyle='#fff9';q.fillRect(x+1,y+1,10,.75);q.fillStyle='#38234e60';q.fillRect(x+1,y+10,10,.8);
  }
  q.strokeStyle='#33203965';q.lineWidth=.8;
  for(let x=0;x<96;x+=12){q.beginPath();q.moveTo(x,0);q.lineTo(x,96);q.stroke();q.beginPath();q.moveTo(0,x);q.lineTo(96,x);q.stroke()}
 }else if(id==='titanium'){
  for(let y=0;y<96;y++){q.fillStyle=random()>.46?'#ffffff35':'#1c314333';q.fillRect(0,y,96,random()*.8+.15)}
 }else if(id==='crystal'){
  const facets=[[0,0,54,0,31,42],[54,0,96,0,96,50],[0,0,31,42,0,96],[31,42,96,50,53,96],[0,96,31,42,53,96],[54,0,31,42,96,50],[53,96,96,50,96,96]];
  facets.forEach((v,i)=>{q.beginPath();q.moveTo(v[0],v[1]);q.lineTo(v[2],v[3]);q.lineTo(v[4],v[5]);q.closePath();q.fillStyle=i%2?'#ffffff38':'#164b8426';q.fill();q.strokeStyle='#ffffff35';q.lineWidth=.8;q.stroke()});
 }else if(id==='obsidian'){
  const paths=[[0,14,24,17,31,44,55,49,67,81,96,90],[12,0,24,17,58,14,78,36,96,39],[0,68,31,44,38,96],[55,49,78,36,90,0]];
  for(const path of paths){q.beginPath();for(let i=0;i<path.length;i+=2)i?q.lineTo(path[i],path[i+1]):q.moveTo(path[i],path[i+1]);q.strokeStyle='#c37bff38';q.lineWidth=3.4;q.stroke();q.strokeStyle='#b9a2ffbd';q.lineWidth=.8;q.stroke()}
 }
 towerTextures.set(id,c);return c;
}
function towerPattern(ctx,id){let map=towerPatterns.get(ctx);if(!map)towerPatterns.set(ctx,map=new Map());if(!map.has(id))map.set(id,ctx.createPattern(towerTexture(id),'repeat'));return map.get(id)}
function towerPolygon(ctx,points){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath()}
function towerPaintFace(ctx,f,material){
 const p=f.points;const [a,b,,d]=p;const u=f.u||96,v=f.v||18;
 towerPolygon(ctx,p);ctx.fillStyle=f.fill;ctx.fill();ctx.strokeStyle=f.fill;ctx.lineWidth=.55;ctx.stroke();
 if(material!=='classic'&&u>.01&&v>.01&&Math.abs((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]))>9){
  ctx.save();ctx.clip();ctx.transform((b[0]-a[0])/u,(b[1]-a[1])/u,(d[0]-a[0])/v,(d[1]-a[1])/v,a[0],a[1]);
  if(material==='crystal'||material==='titanium'){
   const gradient=ctx.createLinearGradient(0,0,u,v);
   if(material==='crystal'){gradient.addColorStop(0,'#ffffff8c');gradient.addColorStop(.33,'#ffffff10');gradient.addColorStop(.68,'#2171a62a');gradient.addColorStop(1,'#ffffff69')}
   else{gradient.addColorStop(0,'#233a4a45');gradient.addColorStop(.26,'#ffffff45');gradient.addColorStop(.43,'#ffffffa0');gradient.addColorStop(.65,'#53617130');gradient.addColorStop(1,'#101d334b')}
   ctx.fillStyle=gradient;ctx.fillRect(0,0,u,v);
  }
  const pattern=towerPattern(ctx,material);if(pattern){ctx.fillStyle=pattern;ctx.fillRect(0,0,u,v)}
  // Bevels are tied to the face, so they also rotate with the offcuts.
  if(material==='crystal'||material==='titanium'||material==='obsidian'){
   const edge=Math.min(2.2,u/5,v/5);
   ctx.fillStyle=material==='obsidian'?'#ad8df28c':'#ffffff8a';ctx.fillRect(0,0,u,edge);ctx.fillRect(0,0,edge,v);
   ctx.fillStyle='#15233b65';ctx.fillRect(0,v-edge,u,edge);ctx.fillRect(u-edge,0,edge,v);
  }
  ctx.restore();
 }
 if(f.top){towerPolygon(ctx,p);ctx.strokeStyle=material==='crystal'?'#e1ffffc9':'#ffffff35';ctx.lineWidth=.85;ctx.stroke()}
}
function towerMaterialPreview(canvas,option){
 const ctx=canvas.getContext('2d');canvas.width=108;canvas.height=72;
 for(let i=0;i<3;i++){
  const y=43-i*11,x=54,w=35-i*4,d=17-i*2,tone=option.colors[i%option.colors.length];
  const a=[x-w,y],b=[x,y-d],c=[x+w,y],e=[x,y+d],a2=[a[0],a[1]+11],c2=[c[0],c[1]+11],e2=[e[0],e[1]+11];
  for(const face of [{points:[a,e,e2,a2],fill:shade(tone,-.22)},{points:[e,c,c2,e2],fill:shade(tone,-.07)},{points:[a,b,c,e],fill:shade(tone,.19),top:true}]){
   face.u=70;face.v=face.top?70:18;towerPaintFace(ctx,face,option.id);
  }
 }
}
function towerBounds(s){
 const p=s.stack.at(-1),axis=s.axis,size=axis==='x'?p.w:p.d,range=Math.max(100,size+12);
 return {min:p[axis]-range,max:p[axis]+range};
}
function newTower(){const s={format:2,score:0,begun:false,stack:[{x:-towerSize/2,z:-towerSize/2,w:towerSize,d:towerSize}],axis:'x',pos:0,dir:1,streak:0,ended:false};s.pos=towerBounds(s).min;return s}
function towerMoving(s){return {...s.stack.at(-1),[s.axis]:s.pos}}
function towerTolerance(p,axis){const size=axis==='x'?p.w:p.d,scale=Math.max(1,Math.max(p.w,p.d)/towerSize);return Math.min(size*.35,Math.max(2.6,Math.min(5.5*scale,size*.065)))}
function towerSpeed(s){
 const p=s.stack.at(-1);
 return (.085+.22*(1-Math.exp(-s.score/90)))*Math.max(1,Math.max(p.w,p.d)/towerSize);
}
function towerOverview(s){
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 s.stack.forEach((p,i)=>{
  minX=Math.min(minX,.82*(p.x-p.z-p.d));maxX=Math.max(maxX,.82*(p.x+p.w-p.z));
  minY=Math.min(minY,.42*(p.x+p.z)-.95*(i+1)*towerHeight);
  maxY=Math.max(maxY,.42*(p.x+p.w+p.z+p.d)-.95*i*towerHeight);
 });
 const top=s.stack.at(-1),zoom=Math.min(.85,.9*towerSize/Math.max(top.w,top.d),290/(maxX-minX),210/(maxY-minY)),x=(minX+maxX)/(4*.82);
 return {x,z:-x,y:(277-292)/(.95*zoom)-(minY+maxY)/(2*.95),zoom};
}
function towerAdvance(s,dt,speed=towerSpeed(s)){
 if(s.ended)return;
 const {min,max}=towerBounds(s);
 s.pos+=s.dir*speed*Math.max(0,dt);
 if(s.pos>max){s.pos=Math.max(min,2*max-s.pos);s.dir=-1}else if(s.pos<min){s.pos=Math.min(max,2*min-s.pos);s.dir=1}
}
function towerDrop(s){
 if(s.ended)return null;
 const last=s.stack.at(-1),axis=s.axis,dimension=axis==='x'?'w':'d',moving=towerMoving(s),delta=moving[axis]-last[axis],side=delta>=0?1:-1,layer=s.stack.length;
 const perfect=Math.abs(delta)<=towerTolerance(last,axis),start=Math.max(last[axis],moving[axis]),end=Math.min(last[axis]+last[dimension],moving[axis]+moving[dimension]);
 if(!perfect&&end-start<=.01){s.ended=true;s.streak=0;return {placed:false,perfect:false,grew:false,fragment:{...moving,axis,side,layer}}}
 let row={...last},fragment=null,grew=false;
 if(perfect){
  s.streak++;
  if(s.streak>=10){grew=true;row.x-=towerGrowth/2;row.z-=towerGrowth/2;row.w+=towerGrowth;row.d+=towerGrowth}
 }else{
  s.streak=0;row[axis]=start;row[dimension]=end-start;
  // The cut fragment is the exact remainder of the moving cuboid.
  fragment={...moving,[axis]:side>0?end:moving[axis],[dimension]:side>0?moving[axis]+moving[dimension]-end:start-moving[axis],axis,side,layer};
 }
 s.stack.push(row);s.score++;s.axis=axis==='x'?'z':'x';s.dir=s.score%4<2?1:-1;
 const bounds=towerBounds(s);s.pos=s.dir>0?bounds.min:bounds.max;
 return {placed:true,perfect,grew,fragment,row,from:last,layer,streak:s.streak};
}
function restoreTower(old){
 if(!old||!Number.isSafeInteger(old.score)||old.score<0||!Array.isArray(old.stack)||old.stack.length!==old.score+1||!old.stack.length||!old.stack.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.w)&&p.w>0))return newTower();
 if(old.format===2&&old.stack.every(p=>Number.isFinite(p.z)&&Number.isFinite(p.d)&&p.d>0)&&['x','z'].includes(old.axis)&&Number.isFinite(old.pos)&&[1,-1].includes(old.dir)){
  const s={...old,streak:Number.isSafeInteger(old.streak)&&old.streak>=0?old.streak:0};const bounds=towerBounds(s);s.pos=clamp(s.pos,bounds.min,bounds.max);return s
 }
 // Keep the 2D round and its record, mapping the old horizontal cuts onto the X axis.
 const scale=towerSize/164,s={format:2,score:old.score,stack:old.stack.map(p=>({x:(p.x-160)*scale,z:-towerSize/2,w:p.w*scale,d:towerSize})),axis:'x',dir:old.dir===-1?-1:1,streak:0,ended:!!old.ended,pos:0};
 const bounds=towerBounds(s);s.pos=Number.isFinite(old.x)?clamp((old.x-160)*scale,bounds.min,bounds.max):s.dir===1?bounds.min:bounds.max;return s;
}
const N=14,dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const snakeSkins=[
 {id:'classic',name:'Classico',at:0,colors:['#187451','#36b77c','#7ade94','#58cc8b','#abf0a3']},
 {id:'python',name:'Pitone',at:10,colors:['#5c4327','#b78a43','#ebc879','#d2a652','#ffdda0']},
 {id:'coral',name:'Corallo',at:20,colors:['#342438','#e24e55','#ff8a71','#dc354c','#ffbe95']},
 {id:'robot',name:'Robot',at:34,colors:['#40516a','#829bad','#d9e8ed','#b6c8d6','#f1f8fb']},
 {id:'dragon',name:'Drago',at:50,colors:['#344e77','#5d81cb','#a1b6ff','#789de5','#dce9ff']},
 {id:'galactic',name:'Cosmico',at:75,colors:['#28213f','#654dae','#a68dea','#7f6bd1','#d8caff']}
];
const snakeScenes=[
 {id:'grass',name:'Prato',at:0,tiles:['#c9e6a1','#d9efb6'],shade:'#426e3527'},
 {id:'sand',name:'Deserto',at:8,tiles:['#f2ce91','#f9dfa9'],shade:'#b479352e'},
 {id:'ice',name:'Ghiaccio',at:16,tiles:['#afdaed','#c5ebf5'],shade:'#457ea13b'},
 {id:'night',name:'Notte',at:28,tiles:['#2e3c60','#37496e'],shade:'#10152d66'},
 {id:'lava',name:'Vulcano',at:43,tiles:['#79524d','#8a5d51'],shade:'#48213455'},
 {id:'space',name:'Galassia',at:65,tiles:['#4b3b73','#584583'],shade:'#1d1b3c70'}
];
const snakeFoods=[
 {id:'apple',name:'Mela',at:0},{id:'strawberry',name:'Fragola',at:7},{id:'orange',name:'Arancia',at:12},
 {id:'pear',name:'Pera',at:19},{id:'cherry',name:'Ciliegie',at:28},{id:'melon',name:'Anguria',at:40},
 {id:'pineapple',name:'Ananas',at:55},{id:'grapes',name:'Uva',at:70}
];
const snakeMix={id:'mix',name:'Frutti misti',at:7};
const snakeOptions=kind=>kind==='skin'?snakeSkins:kind==='scene'?snakeScenes:[...snakeFoods,snakeMix];
const snakeUnlocked=(kind,record)=>snakeOptions(kind).filter(o=>o.at<=record);
function snakeChooseFood(choice,record,random=Math.random){
 const options=snakeFoods.filter(o=>o.at<=record);
 if(choice==='mix'&&record>=snakeMix.at)return options[rand(options.length,random)].id;
 return (options.find(o=>o.id===choice)||options[0]).id;
}
function snakeCanCustomize(s){return !s.ended&&!s.begun&&s.score===0}
function snakeScenePaint(ctx,scene,size){
 const cell=size/N;
 if(scene.id==='space'){
  // A distinct cosmic landscape under the readable 14 × 14 playing grid.
  ctx.save();ctx.scale(size/320,size/320);
  const sky=ctx.createLinearGradient(0,0,320,320);sky.addColorStop(0,'#181636');sky.addColorStop(.43,'#432250');sky.addColorStop(1,'#153f63');ctx.fillStyle=sky;ctx.fillRect(0,0,320,320);
  const cloud=(x,y,rx,ry,angle,core,outer)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
   const fog=ctx.createRadialGradient(0,0,0,0,0,1);fog.addColorStop(0,core);fog.addColorStop(.48,outer);fog.addColorStop(1,'#00000000');ctx.fillStyle=fog;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  cloud(148,185,223,76,-.62,'#e552b3a5','#954cba7a');
  cloud(99,223,145,38,-.72,'#e882cf94','#b049af48');
  cloud(216,112,142,55,-.56,'#5dced9a0','#468fcb60');
  cloud(252,74,97,46,-.48,'#7896f68a','#544ab349');
  // Deterministic starlight so the scene stays still as the serpent moves.
  let seed=8461;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<96;i++){
   const x=random()*320,y=random()*320,r=.35+random()*.85;
   ctx.fillStyle=i%4===0?'#ffe9c9b0':'#e6e8ff90';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  for(const [x,y] of [[43,48],[293,168],[86,276],[204,32]]){
   ctx.strokeStyle='#e2f5ff95';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();ctx.fillStyle='#fff4f3';ctx.beginPath();ctx.arc(x,y,1.3,0,Math.PI*2);ctx.fill();
  }
  // Ringed planet with a shaded surface, rather than a second starry night.
  ctx.save();ctx.translate(246,76);ctx.rotate(-.30);
  ctx.strokeStyle='#d5b9ef74';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,49,13,0,0,Math.PI*2);ctx.stroke();
  const globe=ctx.createRadialGradient(-12,-16,2,4,5,39);globe.addColorStop(0,'#e9b8d7');globe.addColorStop(.48,'#a97db6');globe.addColorStop(1,'#42315d');ctx.beginPath();ctx.arc(0,0,29,0,Math.PI*2);ctx.fillStyle=globe;ctx.fill();
  ctx.save();ctx.clip();ctx.strokeStyle='#fee1c931';ctx.lineWidth=4;for(const y of [-12,-2,10]){ctx.beginPath();ctx.moveTo(-33,y);ctx.quadraticCurveTo(0,y+7,33,y);ctx.stroke()}ctx.restore();
  ctx.strokeStyle='#ebd2f8bd';ctx.lineWidth=4.2;ctx.beginPath();ctx.ellipse(0,0,49,13,0,0,Math.PI);ctx.stroke();ctx.restore();
  // Subtle tiles and thin separators retain the collision-grid readability.
  const tile=320/N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){ctx.fillStyle=(x+y)%2?'#10102d25':'#ffffff09';ctx.fillRect(x*tile,y*tile,tile+.1,tile+.1)}
  ctx.strokeStyle='#e8d8ff29';ctx.lineWidth=.55;
  for(let i=1;i<N;i++){const t=i*tile;ctx.beginPath();ctx.moveTo(t,0);ctx.lineTo(t,320);ctx.moveTo(0,t);ctx.lineTo(320,t);ctx.stroke()}
  ctx.restore();return;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const px=x*cell,py=y*cell;ctx.fillStyle=scene.tiles[(x+y)%2];ctx.fillRect(px,py,cell+.25,cell+.25);
  if(scene.id==='sand'){
   ctx.strokeStyle='#bd854a26';ctx.lineWidth=cell*.035;ctx.beginPath();ctx.moveTo(px+cell*.12,py+cell*.72);ctx.quadraticCurveTo(px+cell*.48,py+cell*.55,px+cell*.88,py+cell*.67);ctx.stroke();
   ctx.fillStyle='#aa79352c';ctx.fillRect(px+cell*.28,py+cell*.27,cell*.05,cell*.05);
  }else if(scene.id==='ice'){
   ctx.strokeStyle='#ffffff63';ctx.lineWidth=cell*.04;ctx.beginPath();ctx.moveTo(px+cell*.14,py+cell*.7);ctx.lineTo(px+cell*.65,py+cell*.14);ctx.lineTo(px+cell*.86,py+cell*.14);ctx.stroke();
  }else if(scene.id==='night'){
   if((x*13+y*7)%7<2){ctx.fillStyle='#d4e4ffb0';ctx.beginPath();ctx.arc(px+cell*(.22+(x%3)*.23),py+cell*(.22+(y%3)*.23),cell*.045,0,Math.PI*2);ctx.fill()}
  }else if(scene.id==='lava'){
   ctx.strokeStyle='#ef995b73';ctx.lineWidth=cell*.045;ctx.beginPath();ctx.moveTo(px,py+cell*.55);ctx.lineTo(px+cell*.35,py+cell*.38);ctx.lineTo(px+cell*.53,py+cell*.64);ctx.lineTo(px+cell,py+cell*.48);ctx.stroke();
  }
 }
 const vignette=ctx.createRadialGradient(size*.45,size*.34,size*.09,size*.5,size*.5,size*.72);vignette.addColorStop(0,'#ffffff14');vignette.addColorStop(1,scene.shade);ctx.fillStyle=vignette;ctx.fillRect(0,0,size,size);
}
function snakeBodyPath(ctx,points,cell){
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],d1=Math.hypot(a[0]-b[0],a[1]-b[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(cell*.29,d1*.5,d2*.5);
  if(!r){ctx.lineTo(...b);continue}
  ctx.lineTo(b[0]+(a[0]-b[0])*r/d1,b[1]+(a[1]-b[1])*r/d1);ctx.quadraticCurveTo(...b,b[0]+(c[0]-b[0])*r/d2,b[1]+(c[1]-b[1])*r/d2);
 }
 ctx.lineTo(...points.at(-1));
}
function snakePaintCreature(ctx,points,cell,skin,angle=0,lick=0,blink=false){
 const [edge,base,light,mid,headLight]=skin.colors,id=skin.id;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const stroke=(color,width,dash=[])=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])};
 ctx.save();ctx.translate(0,1.9);snakeBodyPath(ctx,points,cell);stroke('#182a3b45',cell*.83);ctx.restore();
 snakeBodyPath(ctx,points,cell);stroke(edge,cell*.76);stroke(base,cell*.65);stroke(light,cell*.43);stroke(mid,cell*.28);
 if(id==='python'){
  stroke('#593a2c',cell*.47,[cell*.26,cell*.45]);stroke('#e6bb6d',cell*.19,[cell*.09,cell*.62]);
 }else if(id==='coral'){
  ctx.lineCap='butt';stroke('#292436',cell*.65,[cell*.22,cell*.39]);stroke('#fff3bc',cell*.65,[cell*.065,cell*.545]);ctx.lineDashOffset=-cell*.22;stroke('#fff3bc',cell*.65,[cell*.065,cell*.545]);ctx.lineDashOffset=0;ctx.lineCap='round';
 }else if(id==='robot'){
  ctx.lineCap='butt';stroke('#28394e',cell*.66,[cell*.075,cell*.32]);ctx.lineDashOffset=-cell*.095;stroke('#f3faff',cell*.48,[cell*.06,cell*.335]);ctx.lineDashOffset=0;ctx.lineCap='round';stroke('#48f0ed',cell*.085,[cell*.085,cell*.31]);
 }else if(id==='dragon'){
  stroke('#4255a5',cell*.48,[cell*.29,cell*.13]);stroke('#e3d2fd',cell*.20,[cell*.09,cell*.33]);
 }else if(id==='galactic'){
  stroke('#c3a6ff',cell*.34,[cell*.09,cell*.34]);ctx.lineDashOffset=-cell*.2;stroke('#f8df9b',cell*.1,[cell*.045,cell*.38]);ctx.lineDashOffset=0;
 }else stroke('#1f8d6257',2,[1.2,cell*.35]);
 ctx.restore();
 const [hx,hy]=points[0];ctx.save();ctx.translate(hx,hy);ctx.rotate(angle);ctx.scale(cell/24,cell/24);
 if(lick>0){const reach=7*Math.sin(Math.PI*clamp(lick/245,0,1));ctx.strokeStyle=id==='robot'?'#62f1ff':'#e74868';ctx.lineWidth=1.7;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(11+reach,0);ctx.lineTo(14+reach,-2.4);ctx.moveTo(11+reach,0);ctx.lineTo(14+reach,2.4);ctx.stroke()}
 if(id==='dragon'){
  for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(-2,sign*6);ctx.quadraticCurveTo(-8,sign*16,-12,sign*14);ctx.lineTo(-8,sign*4);ctx.closePath();ctx.fillStyle='#e3c2ff';ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.8;ctx.stroke()}
 }
 if(id==='robot'){
  ctx.beginPath();ctx.roundRect(-11,-9,23,18,4);
 }else if(id==='python'){
  ctx.beginPath();ctx.moveTo(-11,-5);ctx.bezierCurveTo(-6,-10,5,-11,11,-4);ctx.quadraticCurveTo(13,0,11,4);ctx.bezierCurveTo(5,11,-6,10,-11,5);ctx.closePath();
 }else if(id==='dragon'){
  ctx.beginPath();ctx.moveTo(-10,-8);ctx.lineTo(4,-10);ctx.quadraticCurveTo(10,-6,13,-2);ctx.quadraticCurveTo(15,0,13,2);ctx.quadraticCurveTo(10,6,4,10);ctx.lineTo(-10,8);ctx.closePath();
 }else{
  ctx.beginPath();ctx.moveTo(-9,-7);ctx.bezierCurveTo(-3,-11,6,-10,10,-6);ctx.quadraticCurveTo(14,0,10,6);ctx.bezierCurveTo(6,10,-3,11,-9,7);ctx.quadraticCurveTo(-13,0,-9,-7);ctx.closePath()
 }
 const headShade=ctx.createRadialGradient(-4,-5,1,1,1,15);headShade.addColorStop(0,headLight);headShade.addColorStop(.55,mid);headShade.addColorStop(1,base);ctx.fillStyle=headShade;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1.1;ctx.stroke();
 if(id==='python'){ctx.fillStyle='#795035';ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-3,-5);ctx.lineTo(2,0);ctx.lineTo(-3,5);ctx.closePath();ctx.fill()}
 if(id==='coral'){ctx.fillStyle='#312438';ctx.beginPath();ctx.roundRect(-9,-7,4,14,2);ctx.fill();ctx.fillStyle='#fff3bc';ctx.fillRect(-6,-7,1.2,14)}
 if(id==='galactic'){ctx.fillStyle='#fff0c8';for(const [x,y,r] of [[-5,-3,1.1],[-3,4,.65],[1,-.5,.9]]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}}
 for(const side of [-1,1]){
  if(id==='robot'){
   ctx.fillStyle='#233249';ctx.beginPath();ctx.roundRect(2,side*4-2.6,7,5.2,1.2);ctx.fill();ctx.fillStyle=blink?'#1c656d':'#65fff3';ctx.fillRect(3,side*4-.8,5,1.6);continue
  }
  ctx.fillStyle=edge;ctx.beginPath();ctx.ellipse(4,side*5.2,3.55,blink?.65:3.1,0,0,Math.PI*2);ctx.fill();
  if(!blink){ctx.fillStyle=id==='python'||id==='dragon'?'#ffe9a7':'#fff';ctx.beginPath();ctx.ellipse(4.5,side*5.2,2.7,2.35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#17362c';ctx.beginPath();ctx.ellipse(5.5,side*5.1,id==='python'||id==='dragon'?.7:1.35,1.75,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(5.2,side*5.1-.65,.55,0,Math.PI*2);ctx.fill()}
 }
 ctx.fillStyle=edge;for(const side of [-1,1]){ctx.beginPath();ctx.arc(10.3,side*1.7,.65,0,Math.PI*2);ctx.fill()}
 ctx.restore();
}

let cachedSnakeApple=null;
function snakeAppleSprite(){
 if(cachedSnakeApple)return cachedSnakeApple;
 const apple=document.createElement('canvas');apple.width=apple.height=120;const ag=apple.getContext('2d');
  // Natural apple silhouette, shaded red skin, specular highlights, stem, leaf and lenticels.
  ag.beginPath();ag.moveTo(60,35);ag.bezierCurveTo(44,13,16,24,14,54);ag.bezierCurveTo(11,83,34,105,46,103);ag.bezierCurveTo(54,102,57,98,63,100);ag.bezierCurveTo(76,110,92,95,101,72);ag.bezierCurveTo(112,38,86,17,68,31);ag.quadraticCurveTo(64,35,60,35);ag.closePath();
  const appleSkin=ag.createRadialGradient(39,43,4,66,68,55);appleSkin.addColorStop(0,'#fff0ad');appleSkin.addColorStop(.17,'#ffb35b');appleSkin.addColorStop(.38,'#f85e40');appleSkin.addColorStop(.69,'#e72737');appleSkin.addColorStop(.92,'#a50f29');appleSkin.addColorStop(1,'#720e24');ag.fillStyle=appleSkin;ag.fill();
  ag.save();ag.clip();
  const sheen=ag.createLinearGradient(22,20,91,104);sheen.addColorStop(0,'#fff6b06b');sheen.addColorStop(.45,'#ffdc9222');sheen.addColorStop(1,'#35071e50');ag.fillStyle=sheen;ag.fillRect(0,0,120,120);
  let seed=217;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<110;i++){const x=18+random()*84,y=30+random()*71;ag.fillStyle=i%4?'#ffe5a744':'#850e2a35';ag.beginPath();ag.ellipse(x,y,.5+random()*.65,.5+random()*.45,0,0,Math.PI*2);ag.fill()}
  ag.fillStyle='#fff9e280';ag.beginPath();ag.ellipse(32,43,7,13,.44,0,Math.PI*2);ag.fill();ag.restore();
  ag.beginPath();ag.moveTo(51,35);ag.quadraticCurveTo(61,42,71,33);ag.strokeStyle='#7d1b26a0';ag.lineWidth=3;ag.lineCap='round';ag.stroke();
  ag.beginPath();ag.moveTo(61,35);ag.quadraticCurveTo(58,22,66,12);ag.strokeStyle='#6b3b22';ag.lineWidth=5.5;ag.stroke();ag.strokeStyle='#b38d4d';ag.lineWidth=1.8;ag.stroke();
  ag.beginPath();ag.moveTo(63,24);ag.bezierCurveTo(76,3,95,9,101,10);ag.bezierCurveTo(95,29,77,34,63,24);ag.closePath();const leaf=ag.createLinearGradient(66,8,90,31);leaf.addColorStop(0,'#a4d94c');leaf.addColorStop(.5,'#439c45');leaf.addColorStop(1,'#1c633e');ag.fillStyle=leaf;ag.fill();ag.beginPath();ag.moveTo(64,23);ag.quadraticCurveTo(80,17,96,12);ag.strokeStyle='#d5ec83a0';ag.lineWidth=1.2;ag.stroke();
 cachedSnakeApple=apple;return apple;
}
const fruitSprites=new Map();
  function realFruitSprite(kind){
   if(kind==='apple')return snakeAppleSprite();
   if(fruitSprites.has(kind))return fruitSprites.get(kind);
   const cv=document.createElement('canvas');cv.width=cv.height=120;const q=cv.getContext('2d');
   const gradient=(x,y,r,colors)=>{const a=q.createRadialGradient(x,y,2,60,62,r);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a};
   const oval=(x,y,rx,ry,fill,rot=0)=>{q.beginPath();q.ellipse(x,y,rx,ry,rot,0,Math.PI*2);q.fillStyle=fill;q.fill()};
   const leaf=(x,y,angle=0)=>{q.save();q.translate(x,y);q.rotate(angle);q.beginPath();q.moveTo(0,0);q.bezierCurveTo(10,-22,27,-18,31,-13);q.bezierCurveTo(23,4,9,7,0,0);q.closePath();const a=q.createLinearGradient(0,-18,30,4);a.addColorStop(0,'#b3d84f');a.addColorStop(1,'#176e36');q.fillStyle=a;q.fill();q.restore()};
   const stalk=(x,y,tx,ty)=>{q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x-3,ty+9,tx,ty);q.strokeStyle='#6b442d';q.lineWidth=4;q.lineCap='round';q.stroke()};
   if(kind==='strawberry'){
    q.beginPath();q.moveTo(60,25);q.bezierCurveTo(31,13,12,35,22,60);q.bezierCurveTo(31,84,48,107,60,109);q.bezierCurveTo(73,107,91,82,99,59);q.bezierCurveTo(108,33,86,13,60,25);q.closePath();q.fillStyle=gradient(36,38,57,['#ffd89c','#f75650','#e3253b','#8b1028']);q.fill();q.save();q.clip();
    for(let y=34;y<108;y+=13)for(let x=25;x<100;x+=15){const px=x+(y%2?7:0);oval(px,y,1.6,2.4,'#ffe292',.18);oval(px,y+2,1.2,.7,'#942b32')}
    q.restore();for(let i=0;i<5;i++){q.save();q.translate(57,30);q.rotate((i-2)*.7);q.beginPath();q.moveTo(0,0);q.lineTo(-7,-12);q.lineTo(0,-24);q.lineTo(8,-10);q.closePath();q.fillStyle=i%2?'#4c9f39':'#77b94a';q.fill();q.restore()}
   }else if(kind==='orange'){
    oval(60,64,43,43,gradient(36,38,58,['#ffe7a0','#ffb43d','#f78319','#c34b16']));q.save();q.beginPath();q.ellipse(60,64,42,42,0,0,Math.PI*2);q.clip();
    for(let i=0;i<115;i++){const x=17+(i*29%85),y=22+(i*43%84);oval(x,y,.75,.9,i%2?'#ffedb85c':'#b862234a')}q.restore();oval(59,25,5,3,'#905d27');stalk(59,25,62,15);leaf(62,23,-.3);
   }else if(kind==='pear'){
    q.beginPath();q.moveTo(59,22);q.bezierCurveTo(38,18,41,43,28,58);q.bezierCurveTo(4,86,27,107,59,108);q.bezierCurveTo(93,109,113,83,91,56);q.bezierCurveTo(78,39,81,18,59,22);q.closePath();q.fillStyle=gradient(39,44,58,['#faf0a7','#c8d95b','#83b142','#4c7b37']);q.fill();q.save();q.clip();for(let i=0;i<70;i++)oval(20+(i*31%80),35+(i*19%65),.9,.8,'#96703550');q.restore();stalk(59,24,66,8);leaf(64,22,-.25);
   }else if(kind==='cherry'){
    q.strokeStyle='#44773a';q.lineWidth=3.4;q.lineCap='round';q.beginPath();q.moveTo(39,68);q.quadraticCurveTo(42,34,72,19);q.quadraticCurveTo(77,42,84,67);q.stroke();leaf(71,20,-.35);
    oval(40,78,25,25,gradient(28,60,55,['#ffb4a1','#f34e48','#be1538','#730b31']));oval(84,79,24,24,gradient(76,60,48,['#ffb0ac','#f24a55','#b81236','#680c30']));oval(31,68,4,7,'#fff0d478',.45);oval(76,70,4,6,'#fff0d478',.4);
   }else if(kind==='melon'){
    q.beginPath();q.moveTo(11,60);q.lineTo(109,60);q.arc(60,60,49,0,Math.PI);q.closePath();q.fillStyle='#267b42';q.fill();
    q.beginPath();q.moveTo(16,60);q.lineTo(104,60);q.arc(60,60,44,0,Math.PI);q.closePath();q.fillStyle='#d5ec83';q.fill();
    q.beginPath();q.moveTo(22,59);q.lineTo(98,59);q.arc(60,59,38,0,Math.PI);q.closePath();q.fillStyle=gradient(46,57,51,['#ffb9a2','#fa6d70','#e43c4b','#b51f42']);q.fill();
    for(const [x,y,rot] of [[37,70,-.4],[55,76,-.15],[75,72,.25],[66,88,.1],[47,88,-.3],[88,65,.4]])oval(x,y,2,4.2,'#432537',rot);
    q.beginPath();q.moveTo(12,60);q.lineTo(60,17);q.lineTo(109,60);q.closePath();q.fillStyle='#fa777d';q.fill();q.beginPath();q.moveTo(60,23);q.lineTo(100,58);q.lineTo(20,58);q.closePath();q.fillStyle='#f95762';q.fill();for(const [x,y] of [[58,37],[41,49],[74,49],[62,52]])oval(x,y,1.8,3.7,'#58303b',.18);
   }else if(kind==='pineapple'){
    for(let i=0;i<7;i++){q.save();q.translate(60,40);q.rotate((i-3)*.31);q.beginPath();q.moveTo(-5,3);q.quadraticCurveTo(-9,-17,0,-36+i%2*4);q.quadraticCurveTo(10,-14,5,3);q.closePath();q.fillStyle=i%2?'#379b50':'#76b955';q.fill();q.restore()}
    oval(60,76,34,35,gradient(38,54,49,['#fff09a','#eeb748','#bd7e24','#996022']));q.save();q.beginPath();q.ellipse(60,76,33,34,0,0,Math.PI*2);q.clip();q.strokeStyle='#8c5c256d';q.lineWidth=2;for(let i=-45;i<125;i+=13){q.beginPath();q.moveTo(i,42);q.lineTo(i+70,111);q.stroke();q.beginPath();q.moveTo(i,111);q.lineTo(i+70,42);q.stroke()}q.restore();
   }else if(kind==='blueberry'){
    for(const [x,y,r] of [[43,42,27],[80,48,25],[60,79,31]]){
     const a=q.createRadialGradient(x-9,y-12,1,x,y,r);a.addColorStop(0,'#c7dcf6');a.addColorStop(.38,'#768ec4');a.addColorStop(.8,'#465b9f');a.addColorStop(1,'#24346e');oval(x,y,r,r,a);
     q.beginPath();for(let i=0;i<10;i++){const angle=i*Math.PI/5,rr=i%2?3:7;const px=x-4+Math.cos(angle)*rr,py=y-7+Math.sin(angle)*rr;i?q.lineTo(px,py):q.moveTo(px,py)}q.closePath();q.fillStyle='#28365d';q.fill();
    }
   }else if(kind==='peach'){
    q.beginPath();q.moveTo(60,25);q.bezierCurveTo(35,12,12,29,13,59);q.bezierCurveTo(14,86,39,106,60,109);q.bezierCurveTo(81,108,109,88,107,57);q.bezierCurveTo(106,25,81,12,60,25);q.closePath();q.fillStyle=gradient(36,38,64,['#fff0bd','#ffc27e','#f68e70','#d94d60']);q.fill();
    q.save();q.clip();const blush=q.createRadialGradient(87,65,5,85,65,49);blush.addColorStop(0,'#e34d628f');blush.addColorStop(1,'#ffb18800');q.fillStyle=blush;q.fillRect(0,0,120,120);for(let i=0;i<90;i++)oval(15+i*29%91,24+i*43%82,.65,.6,'#fff2c64f');q.restore();
    q.beginPath();q.moveTo(60,26);q.bezierCurveTo(72,49,71,81,60,107);q.strokeStyle='#b848544d';q.lineWidth=2.1;q.stroke();stalk(60,28,64,15);leaf(64,24,-.35);
   }else if(kind==='lemon'){
    q.save();q.translate(60,63);q.rotate(-.43);q.beginPath();q.moveTo(-50,0);q.quadraticCurveTo(-40,-3,-39,-9);q.bezierCurveTo(-24,-46,25,-46,40,-9);q.quadraticCurveTo(43,-3,51,0);q.quadraticCurveTo(43,3,40,9);q.bezierCurveTo(24,44,-24,44,-39,9);q.quadraticCurveTo(-43,3,-50,0);q.closePath();const a=q.createRadialGradient(-20,-18,1,7,5,58);a.addColorStop(0,'#fff9b8');a.addColorStop(.45,'#ffdf45');a.addColorStop(.8,'#eeb925');a.addColorStop(1,'#c78c21');q.fillStyle=a;q.fill();q.clip();for(let i=0;i<115;i++)oval(-44+i*31%88,-36+i*19%72,.65,.7,'#ad882b45');q.restore();leaf(91,41,-.5);
   }else if(kind==='coconut'){
    oval(60,65,44,43,gradient(38,43,58,['#d7ad75','#a57749','#745033','#432b24']));
    q.save();q.beginPath();q.ellipse(60,65,43,42,0,0,Math.PI*2);q.clip();
    for(let i=0;i<45;i++){const x=18+i*19%85;q.beginPath();q.moveTo(x,23);q.bezierCurveTo(x-15,47,x+16,77,x-5,109);q.strokeStyle=i%3?'#e1b98740':'#482b204f';q.lineWidth=.8+i%3*.45;q.stroke()}q.restore();
    for(const [x,y] of [[76,38],[87,44],[75,51]]){oval(x,y,5,4,'#583729');oval(x,y,2.4,2.5,'#352623')}
   }else if(kind==='watermelon'){
    oval(60,63,49,44,gradient(35,39,64,['#c2e283','#73b64c','#3d8b45','#145b3b']));
    q.save();q.beginPath();q.ellipse(60,63,49,44,0,0,Math.PI*2);q.clip();q.lineCap='round';
    for(let i=-2;i<5;i++){const x=60+i*20;q.beginPath();q.moveTo(60+i*7,19);q.bezierCurveTo(x-15,43,x+13,72,60+i*8,107);q.strokeStyle=i%2?'#20673fbb':'#185d3b9c';q.lineWidth=6.5;q.stroke()}q.restore();oval(36,41,9,16,'#e6f4bd40',.65);stalk(60,21,65,12);
   }else if(kind==='grapes'){
    stalk(61,29,69,10);leaf(66,22,-.2);
    for(const [x,y,r] of [[41,37,17],[72,35,17],[28,58,16],[57,57,20],[87,58,16],[42,78,18],[73,80,18],[58,96,16]]){
     const a=q.createRadialGradient(x-5,y-7,1,x,y,r);a.addColorStop(0,'#e1c4f7');a.addColorStop(.4,'#a178cf');a.addColorStop(1,'#563379');oval(x,y,r,r,a);
    }
   }
   fruitSprites.set(kind,cv);return cv;
  }

function snakeWidgetPreview(canvas){
 canvas.width=288;canvas.height=176;
 const ctx=canvas.getContext('2d');ctx.scale(2,2);
 for(let y=0;y<4;y++)for(let x=0;x<6;x++){ctx.fillStyle=snakeScenes[0].tiles[(x+y)%2];ctx.fillRect(x*24,y*22,24.2,22.2)}
 const vignette=ctx.createRadialGradient(65,30,7,72,44,90);vignette.addColorStop(0,'#ffffff14');vignette.addColorStop(1,'#426e3527');ctx.fillStyle=vignette;ctx.fillRect(0,0,144,88);
 // Use the identical in-game skin and apple, with a fully extended tongue.
 snakePaintCreature(ctx,[[84,26],[45,26],[45,64],[19,64]],28,snakeSkins[0],0,122.5,false);
 ctx.fillStyle='#3b653737';ctx.beginPath();ctx.ellipse(125,37,8,3,0,0,Math.PI*2);ctx.fill();
 ctx.drawImage(snakeAppleSprite(),109,10,32,32);
}
function snakeFood(body,random=Math.random){const free=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!body.some(p=>p.x===x&&p.y===y))free.push({x,y});return free.length?free[rand(free.length,random)]:null}
function newSnake(random=Math.random){const body=[{x:6,y:7},{x:5,y:7},{x:4,y:7}];return {body,dir:'right',next:'right',food:snakeFood(body,random),score:0,begun:false,ended:false}}
function snakeTurn(s,dir){if(!dirs[dir]||s.next!==s.dir)return false;const [dx,dy]=dirs[dir],[x,y]=dirs[s.dir];if(dx===-x&&dy===-y)return false;s.next=dir;return true}
function snakeStep(s,random=Math.random){if(s.ended)return false;s.dir=s.next;const [dx,dy]=dirs[s.dir],p={x:s.body[0].x+dx,y:s.body[0].y+dy},eat=s.food&&p.x===s.food.x&&p.y===s.food.y;const collision=s.body.slice(0,eat?s.body.length:-1).some(q=>q.x===p.x&&q.y===p.y);if(p.x<0||p.y<0||p.x>=N||p.y>=N||collision){s.ended=true;return false}s.body.unshift(p);if(eat){s.score++;s.food=snakeFood(s.body,random);if(!s.food)s.ended=true}else s.body.pop();return true}
function snakeQueueTurn(queue,travel,dir){
 if(!dirs[dir]||queue.length>=2)return false;
 const last=queue.at(-1)||travel,[dx,dy]=dirs[last],[x,y]=dirs[dir];
 if(dir===last||(dx===-x&&dy===-y))return false;
 queue.push(dir);return true;
}
function snakeTrace(s,travel,fraction){
 const t=clamp(fraction,0,1),[dx,dy]=dirs[travel],body=s.body,head=body[0];
 const next={x:head.x+dx,y:head.y+dy},eat=s.food&&next.x===s.food.x&&next.y===s.food.y;
 const points=[{x:head.x+dx*t,y:head.y+dy*t},...body];
 if(!eat&&body.length>1){const tail=body.at(-1),prev=body.at(-2);points[points.length-1]={x:tail.x+(prev.x-tail.x)*t,y:tail.y+(prev.y-tail.y)*t}}
 return points.filter((p,i)=>!i||Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y)>1e-6);
}
// Fruit fusion: fixed-step silhouette contacts, with upright fruit artwork.
const fruitKinds=['cherry','blueberry','strawberry','peach','lemon','orange','apple','pear','pineapple','coconut','watermelon'];
const fruitNames=['Ciliegia','Mirtillo','Fragola','Pesca','Limone','Arancia','Mela','Pera','Ananas','Cocco','Anguria'];
const radii=[13,17,21,26,32,39,47,56,66,77,91];
const fruitColors=['#ed2861','#7770d0','#f73957','#ff9965','#ffdc28','#ff991d','#ee3549','#8dd63a','#ffc02d','#c58045','#25ca80'];
// Contacts generated from the solid fruit bodies (decorative leaves and stems do not support weight) at 3x resolution.
const fruitBounds=[[-11.5,-1.83,12.17,10.83],[-14.5,-14.83,14.83,16.5],[-16.83,-15.83,16.83,20.17],[-23.83,-20.5,23.83,24.83],[-28.17,-21.5,28.5,24.5],[-32.83,-29.83,32.83,35.83],[-42.5,-33.5,39.83,39.5],[-46.17,-42.17,43.83,52.5],[-43.83,-24.5,43.83,65.83],[-66.17,-57.17,66.17,72.17],[-87.17,-72.83,87.17,83.5]];
const fruitContactContours=[
 [[[-23.64,-0.33],[-23.27,-3.33],[-21.91,-6.67],[-19.33,-9.61],[-16.67,-11.48],[-13.0,-12.61],[-9.33,-12.58],[-5.67,-11.31],[-2.0,-12.58],[1.33,-12.62],[6.33,-11.15],[8.67,-11.91],[13.33,-11.95],[17.0,-10.82],[22.15,-5.67],[23.58,-1.67],[23.62,1.33],[21.91,6.67],[19.33,9.61],[16.67,11.48],[13.0,12.61],[9.33,12.57],[5.67,11.31],[2.0,12.57],[-1.33,12.62],[-6.33,11.15],[-8.67,11.91],[-13.33,11.95],[-17.0,10.82],[-22.15,5.67],[-23.27,3.0]],[[-26.31,8.0],[-25.15,2.67],[-21.67,-2.24],[-20.48,-8.0],[-17.91,-12.33],[-15.0,-15.15],[-8.0,-18.24],[-2.33,-18.24],[1.0,-17.24],[9.67,-17.58],[16.0,-14.58],[20.48,-9.33],[22.24,-4.33],[22.31,0.33],[24.82,3.33],[26.27,6.67],[26.58,13.67],[23.91,19.67],[20.67,22.91],[16.33,25.24],[9.33,25.62],[6.0,24.82],[3.33,25.61],[-2.67,25.58],[-8.67,22.82],[-16.0,22.57],[-21.0,19.91],[-25.24,14.33],[-26.24,11.0]],[[-28.31,10.33],[-27.91,5.67],[-25.91,-0.33],[-19.24,-12.0],[-12.0,-19.24],[-8.33,-21.24],[-4.67,-21.95],[1.0,-19.82],[4.67,-21.24],[8.0,-21.24],[14.33,-17.62],[19.27,-12.33],[24.15,-4.67],[28.27,5.0],[28.98,10.33],[28.27,15.33],[26.15,19.67],[22.33,23.57],[18.0,25.91],[6.67,25.94],[0.33,26.64],[-6.0,25.96],[-11.67,26.64],[-17.0,25.91],[-22.0,22.96],[-25.24,19.67],[-26.61,17.33],[-27.94,13.67]],[[-35.31,6.33],[-34.91,-1.33],[-32.48,-8.33],[-27.58,-15.67],[-22.0,-20.57],[-15.0,-24.48],[-9.33,-26.24],[-3.67,-26.58],[0.67,-25.32],[8.0,-25.94],[13.33,-24.58],[21.0,-20.58],[24.33,-17.95],[29.91,-12.0],[34.15,-4.67],[35.27,-1.0],[35.94,2.67],[35.94,10.67],[34.15,17.67],[31.91,21.67],[27.33,26.58],[22.33,29.58],[15.67,30.95],[8.67,30.31],[-0.67,31.15],[-8.0,30.48],[-15.0,31.15],[-19.0,30.58],[-23.33,28.82],[-29.91,23.0],[-33.91,15.33]],[[-39.82,15.67],[-39.15,12.67],[-36.67,8.73],[-35.27,-1.67],[-31.24,-10.67],[-24.67,-18.24],[-20.0,-21.57],[-14.33,-24.24],[-4.67,-26.3],[15.33,-24.91],[23.0,-21.82],[30.0,-16.98],[36.67,-15.48],[39.82,-12.33],[39.82,-7.33],[36.67,-3.18],[36.61,4.0],[35.58,9.0],[32.15,17.0],[25.33,24.91],[21.33,27.91],[15.0,30.91],[7.0,32.31],[-10.0,32.27],[-15.67,31.24],[-23.33,27.91],[-30.48,22.67],[-34.0,22.24],[-36.67,21.15],[-38.82,19.0]],[[-44.31,2.0],[-43.58,-5.67],[-41.15,-14.0],[-37.57,-20.33],[-32.95,-26.0],[-27.0,-30.91],[-20.67,-34.48],[-13.0,-36.91],[-6.33,-37.64],[14.67,-36.24],[21.33,-34.15],[29.0,-29.61],[36.82,-22.0],[42.15,-13.33],[44.24,-5.67],[44.98,1.33],[44.24,9.67],[42.15,16.67],[38.94,22.67],[34.24,28.67],[27.67,34.15],[21.0,37.82],[14.0,39.91],[6.33,40.65],[0.67,40.15],[-7.0,40.62],[-13.0,39.91],[-20.0,37.82],[-26.67,34.24],[-33.58,28.33],[-38.24,22.33],[-42.61,12.67],[-43.58,9.33]],[[-51.31,7.67],[-50.91,0.0],[-48.91,-8.0],[-46.48,-14.0],[-41.24,-23.67],[-36.94,-29.33],[-29.33,-36.58],[-24.33,-39.48],[-18.67,-41.27],[-12.33,-41.24],[-9.67,-40.32],[-0.67,-40.61],[1.33,-39.98],[6.33,-41.3],[12.67,-41.24],[15.33,-40.32],[24.33,-40.61],[31.67,-37.58],[40.27,-30.67],[47.91,-20.33],[52.15,-11.0],[54.61,1.67],[54.24,15.0],[52.15,23.0],[48.57,30.33],[45.29,34.67],[39.0,40.27],[31.67,43.58],[26.67,44.27],[8.0,43.91],[2.67,42.24],[-2.0,39.27],[-6.33,40.94],[-11.33,41.61],[-18.33,40.98],[-25.0,41.61],[-30.0,40.94],[-33.67,39.57],[-40.33,34.96],[-44.24,31.0],[-47.24,26.33],[-50.91,16.0]],[[-55.31,-13.33],[-55.24,-20.67],[-53.57,-27.0],[-50.24,-33.67],[-45.67,-39.58],[-39.33,-44.94],[-31.67,-49.15],[-21.0,-52.91],[-12.67,-54.27],[12.33,-53.57],[20.67,-52.57],[33.67,-48.82],[43.33,-43.48],[51.24,-36.33],[53.58,-33.33],[56.48,-27.67],[58.27,-19.0],[57.91,-12.33],[55.48,-4.0],[52.15,2.33],[40.67,18.91],[33.48,36.67],[30.58,42.0],[27.24,46.33],[23.0,49.91],[18.0,52.27],[13.33,52.94],[-14.67,52.57],[-21.0,50.48],[-24.33,47.62],[-28.82,42.67],[-39.33,19.95],[-50.57,3.0],[-53.91,-5.0]],[[-55.31,-15.33],[-54.24,-26.67],[-51.82,-35.0],[-47.24,-44.33],[-41.61,-51.33],[-34.33,-57.91],[-26.0,-62.82],[-17.33,-65.91],[-7.33,-67.62],[2.0,-66.82],[9.33,-66.94],[17.67,-65.58],[26.67,-62.48],[35.0,-57.58],[42.94,-50.33],[48.82,-42.67],[52.82,-34.33],[54.15,-30.0],[55.95,-19.0],[55.57,-9.33],[54.61,-3.33],[52.48,3.67],[48.61,11.33],[42.91,18.67],[34.33,26.27],[26.67,30.82],[17.67,33.91],[8.67,35.29],[-8.0,35.27],[-16.67,33.91],[-25.33,30.91],[-33.0,26.58],[-41.62,19.0],[-47.91,11.0],[-51.91,2.67],[-53.58,-2.67]],[[-77.64,0.0],[-77.61,-6.67],[-76.24,-17.0],[-72.15,-30.67],[-65.48,-42.67],[-56.57,-53.33],[-45.33,-62.27],[-33.33,-68.48],[-20.0,-72.57],[-8.67,-73.95],[10.67,-73.27],[23.0,-71.61],[33.33,-68.48],[47.0,-61.24],[57.58,-52.67],[66.24,-42.33],[70.15,-36.0],[73.15,-30.0],[76.57,-18.67],[78.29,-6.33],[78.27,2.0],[77.24,10.0],[73.61,23.0],[70.15,30.67],[61.91,42.67],[56.0,48.58],[45.67,56.57],[34.0,62.82],[21.67,66.58],[10.33,67.95],[-9.67,67.94],[-22.0,66.27],[-33.0,62.82],[-42.0,58.24],[-47.0,54.91],[-54.67,48.91],[-61.24,42.33],[-69.24,30.67],[-72.91,22.67],[-75.94,13.0]],[[-98.64,-3.33],[-98.24,-10.0],[-96.61,-19.0],[-94.15,-27.0],[-90.82,-34.67],[-86.61,-42.33],[-80.57,-50.67],[-69.33,-62.24],[-55.67,-71.82],[-40.67,-79.27],[-25.33,-83.57],[-10.0,-85.27],[-0.33,-85.27],[27.0,-82.91],[41.33,-78.94],[56.33,-71.48],[70.0,-61.91],[81.57,-50.0],[87.82,-41.33],[93.15,-31.33],[97.24,-19.33],[98.91,-10.33],[99.27,6.67],[97.24,18.0],[95.27,24.67],[91.82,33.0],[87.82,40.33],[83.48,46.67],[78.27,52.67],[70.0,60.91],[63.0,66.58],[50.67,74.15],[41.33,77.94],[28.33,81.61],[12.33,83.61],[-11.33,83.61],[-26.0,81.91],[-45.67,75.91],[-56.0,70.58],[-64.67,64.82],[-73.67,56.31],[-80.91,48.67],[-86.48,41.0],[-92.24,30.0],[-96.91,16.0],[-98.61,6.33]]],
 [[[-29.32,-2.0],[-28.91,-7.0],[-27.24,-10.67],[-24.67,-13.91],[-23.58,-19.33],[-20.61,-24.33],[-16.67,-28.15],[-11.0,-30.91],[-1.67,-31.24],[4.33,-28.65],[10.0,-28.61],[12.67,-27.91],[16.67,-25.94],[20.57,-22.67],[23.91,-17.33],[24.91,-13.67],[25.0,-9.58],[27.24,-6.67],[28.94,-2.67],[29.24,5.67],[27.24,10.67],[24.67,13.91],[24.27,17.33],[22.61,21.33],[17.33,27.61],[9.67,31.24],[1.67,31.24],[-4.33,28.65],[-10.0,28.61],[-12.67,27.91],[-16.67,25.94],[-20.58,22.67],[-24.15,16.67],[-25.0,9.57],[-28.24,4.67],[-29.24,1.33]],[[-31.32,-1.0],[-30.91,-6.0],[-28.57,-12.67],[-24.91,-19.67],[-20.91,-25.33],[-16.33,-30.15],[-12.0,-33.24],[-7.67,-34.91],[-3.67,-34.94],[3.0,-31.82],[8.0,-32.29],[11.0,-31.48],[16.33,-28.24],[19.91,-24.67],[25.24,-17.0],[28.91,-10.0],[31.24,-3.0],[31.61,4.0],[29.94,9.67],[27.0,13.91],[24.61,21.67],[22.91,24.33],[18.33,28.82],[11.33,31.91],[-0.33,31.64],[-9.0,32.27],[-12.67,31.58],[-17.67,29.24],[-23.61,23.33],[-26.58,16.67],[-27.0,11.62],[-30.58,5.33]],[[-38.32,-5.33],[-38.24,-11.0],[-36.27,-18.0],[-32.82,-24.33],[-27.33,-30.62],[-21.0,-35.24],[-14.67,-38.24],[-9.0,-39.57],[-3.0,-39.57],[4.67,-36.99],[10.67,-36.58],[18.33,-33.82],[25.0,-29.61],[30.24,-24.67],[34.58,-18.67],[37.58,-11.67],[38.61,-6.67],[38.57,3.0],[37.24,8.33],[33.33,15.48],[30.57,23.33],[27.61,27.67],[21.67,32.94],[15.33,35.91],[11.0,36.57],[3.0,36.24],[0.33,35.32],[-6.0,36.82],[-13.33,36.57],[-17.33,35.27],[-22.33,32.57],[-27.27,28.0],[-29.61,24.67],[-32.61,18.0],[-33.67,12.27],[-36.91,5.67],[-38.24,-0.67]],[[-42.82,4.0],[-42.24,1.33],[-39.67,-2.91],[-38.91,-11.0],[-37.61,-15.33],[-33.48,-23.33],[-26.33,-31.24],[-20.33,-35.24],[-14.0,-37.82],[-7.33,-39.24],[-1.0,-39.27],[5.33,-38.24],[9.15,-36.67],[17.33,-35.57],[24.67,-32.48],[31.67,-27.66],[38.33,-26.15],[40.82,-24.33],[42.48,-21.67],[42.82,-16.67],[41.82,-14.33],[39.33,-11.33],[39.24,-3.67],[37.82,2.33],[29.58,20.67],[25.91,25.67],[20.0,31.24],[15.0,34.3],[8.67,36.91],[2.33,37.96],[-5.67,37.94],[-10.0,37.27],[-18.0,34.24],[-26.96,28.0],[-30.0,27.82],[-34.33,25.82],[-36.48,23.67],[-38.15,20.67],[-38.48,15.33],[-37.91,13.0],[-41.48,10.0],[-42.82,7.0]],[[-47.32,-8.67],[-46.58,-17.33],[-44.48,-24.67],[-39.82,-33.0],[-34.0,-39.61],[-28.0,-44.27],[-21.33,-47.82],[-14.67,-49.91],[-2.33,-50.61],[3.33,-49.91],[10.48,-47.67],[15.33,-47.24],[23.0,-44.82],[29.33,-41.29],[35.33,-36.58],[40.95,-29.67],[44.82,-22.67],[46.91,-15.0],[47.61,-3.67],[46.91,1.67],[45.29,7.0],[41.33,14.91],[39.61,20.33],[35.27,28.0],[29.33,34.91],[23.33,39.58],[14.33,43.95],[8.67,45.58],[-3.0,46.27],[-10.0,45.27],[-18.33,42.24],[-24.33,38.91],[-29.33,34.91],[-32.91,31.0],[-36.57,26.0],[-40.15,19.0],[-42.33,10.3],[-44.48,6.33],[-46.57,-0.33]],[[-54.32,-1.0],[-53.91,-11.67],[-51.91,-19.67],[-48.94,-26.67],[-43.94,-35.67],[-39.94,-41.0],[-31.0,-49.57],[-26.33,-52.24],[-20.33,-54.27],[-11.67,-54.24],[-5.33,-51.65],[3.67,-54.24],[13.33,-54.24],[19.61,-51.67],[25.67,-51.48],[33.33,-48.24],[41.91,-41.67],[46.91,-35.67],[50.91,-29.33],[53.82,-23.33],[55.91,-16.67],[57.27,-7.67],[56.94,6.67],[55.91,11.33],[48.58,29.33],[45.58,34.67],[42.29,39.0],[35.33,45.24],[29.67,48.15],[21.33,49.94],[12.33,49.57],[8.0,48.27],[3.0,45.82],[-2.33,41.96],[-9.67,45.94],[-16.67,47.27],[-25.67,46.61],[-34.33,42.61],[-41.91,35.67],[-46.27,28.67],[-48.58,22.67],[-49.67,17.57],[-53.57,7.67]],[[-58.32,-27.67],[-58.24,-32.33],[-56.91,-37.67],[-53.57,-44.67],[-48.91,-51.0],[-40.67,-58.15],[-33.0,-62.24],[-21.33,-66.24],[-14.33,-67.27],[0.0,-67.3],[9.33,-66.24],[17.27,-64.0],[27.33,-62.15],[35.33,-59.48],[44.0,-54.91],[52.91,-47.33],[57.58,-40.67],[60.57,-31.67],[60.96,-24.67],[59.27,-15.33],[52.61,0.33],[48.29,8.0],[39.67,19.96],[29.57,43.0],[24.24,50.67],[18.67,55.24],[12.67,57.94],[7.67,58.62],[-6.0,58.63],[-12.33,57.91],[-18.67,55.15],[-24.62,49.67],[-27.15,46.33],[-30.58,40.0],[-37.67,23.63],[-47.24,9.67],[-51.15,2.0],[-53.67,-7.09],[-55.48,-10.67],[-57.91,-18.67]],[[-58.32,-27.33],[-56.91,-40.0],[-53.91,-48.67],[-48.82,-58.0],[-40.67,-66.94],[-33.67,-72.48],[-23.0,-77.61],[-12.0,-80.24],[-2.0,-80.61],[18.33,-76.58],[27.33,-73.57],[35.33,-69.24],[43.91,-62.0],[51.24,-52.67],[55.48,-43.67],[58.24,-31.67],[58.61,-20.0],[57.24,-11.33],[55.58,-5.67],[51.33,2.91],[49.61,8.0],[44.94,16.67],[37.0,25.96],[29.67,31.91],[18.67,37.58],[6.67,40.58],[-3.67,40.94],[-13.67,39.24],[-23.0,35.62],[-30.67,31.24],[-39.91,23.0],[-46.24,14.67],[-50.57,5.67],[-52.67,-2.39],[-54.91,-7.0],[-56.91,-13.67],[-58.24,-22.33]],[[-80.65,-12.67],[-80.61,-18.33],[-79.24,-28.67],[-75.48,-41.33],[-68.48,-54.33],[-57.33,-67.24],[-47.0,-75.24],[-33.0,-82.24],[-21.67,-85.58],[-10.67,-86.94],[-1.0,-86.95],[10.33,-85.58],[19.15,-83.0],[23.67,-82.61],[35.0,-79.15],[47.67,-72.61],[59.0,-63.91],[69.15,-51.67],[75.82,-39.33],[79.57,-26.33],[80.94,-16.0],[80.95,-6.33],[79.27,5.33],[76.24,15.0],[69.58,30.33],[61.24,44.0],[52.67,53.27],[42.33,61.27],[28.67,68.48],[16.33,72.24],[5.33,73.61],[-5.0,73.62],[-17.67,71.94],[-31.33,67.24],[-43.33,60.57],[-52.33,53.57],[-58.91,47.0],[-67.57,34.33],[-70.91,27.33],[-78.94,3.33],[-80.58,-7.67]],[[-101.65,-13.33],[-101.24,-21.67],[-99.61,-30.67],[-97.24,-38.33],[-93.24,-47.33],[-89.15,-54.67],[-83.57,-62.33],[-69.0,-76.91],[-57.67,-84.57],[-40.67,-92.82],[-27.0,-96.57],[-11.67,-98.27],[0.33,-98.27],[15.67,-96.57],[43.0,-89.61],[58.0,-82.15],[72.67,-71.91],[81.58,-63.0],[87.27,-55.67],[90.24,-51.33],[95.82,-40.67],[99.91,-28.67],[101.57,-19.67],[101.94,-1.33],[100.24,8.33],[97.91,16.67],[89.58,36.0],[85.24,44.0],[78.58,53.33],[62.67,69.24],[51.0,76.91],[35.33,83.82],[19.33,87.91],[7.0,89.27],[-7.0,89.27],[-23.0,87.27],[-25.95,86.0],[-36.0,83.61],[-45.33,79.82],[-53.67,75.24],[-62.67,69.24],[-75.27,57.0],[-84.82,44.67],[-92.91,28.0],[-99.91,6.33],[-101.61,-3.33]]],
 [[[-33.64,-0.33],[-32.58,-7.67],[-28.95,-16.33],[-24.24,-24.0],[-18.0,-30.82],[-13.67,-33.91],[-9.33,-35.58],[-3.0,-35.58],[0.0,-34.65],[7.0,-35.95],[11.67,-34.91],[16.0,-32.48],[24.48,-23.33],[28.62,-16.33],[32.24,-8.0],[33.58,-2.33],[33.62,2.33],[32.24,8.67],[28.24,17.67],[24.24,24.0],[18.0,30.82],[13.67,33.91],[9.33,35.57],[3.0,35.58],[0.0,34.65],[-7.0,35.95],[-11.67,34.91],[-16.0,32.48],[-24.24,23.67],[-31.24,10.67],[-33.24,4.33]],[[-40.64,-3.33],[-40.27,-11.67],[-37.82,-19.33],[-32.57,-27.67],[-26.67,-33.24],[-19.33,-37.61],[-12.67,-39.91],[-0.33,-39.91],[7.67,-40.61],[15.0,-38.91],[23.0,-34.91],[26.67,-32.27],[33.91,-24.67],[37.62,-18.33],[39.61,-13.0],[40.61,-8.0],[40.61,1.33],[38.58,9.67],[34.57,18.67],[29.24,27.0],[21.67,34.91],[16.67,38.24],[12.0,39.91],[4.67,39.91],[0.0,38.3],[-4.33,39.94],[-9.0,40.48],[-13.67,39.61],[-19.0,36.94],[-24.31,32.33],[-28.94,27.0],[-33.82,19.0],[-37.57,11.0],[-39.91,3.33]],[[-45.15,4.67],[-44.24,1.0],[-41.99,-2.33],[-41.24,-9.67],[-39.94,-14.67],[-35.94,-23.0],[-33.57,-26.33],[-28.0,-31.91],[-22.0,-35.91],[-15.67,-38.48],[-8.67,-39.94],[2.67,-39.65],[7.0,-40.31],[18.33,-38.91],[26.0,-35.58],[32.63,-31.0],[37.33,-30.15],[40.33,-28.82],[43.15,-26.0],[44.48,-23.0],[44.82,-18.0],[41.33,-8.85],[41.24,-5.0],[39.61,2.33],[36.58,10.33],[33.24,16.67],[27.57,25.0],[21.0,32.15],[13.0,37.91],[6.67,40.57],[1.33,41.58],[-3.67,41.62],[-11.0,40.15],[-18.67,36.27],[-24.24,32.0],[-28.33,31.48],[-32.0,29.48],[-35.82,25.67],[-40.82,18.0],[-44.82,8.67]],[[-49.64,-7.67],[-48.91,-16.0],[-46.48,-25.0],[-42.94,-31.67],[-38.57,-37.33],[-31.33,-43.82],[-23.0,-48.48],[-16.33,-50.57],[-10.33,-51.29],[0.67,-50.99],[7.67,-51.64],[14.33,-50.91],[23.0,-48.48],[30.0,-44.82],[37.95,-38.0],[43.15,-31.33],[47.24,-22.67],[49.62,-10.67],[48.91,0.33],[45.94,10.33],[40.24,22.0],[34.58,30.33],[28.67,37.15],[19.33,44.24],[10.67,48.15],[0.67,49.95],[-7.0,49.24],[-14.33,46.91],[-22.0,42.58],[-30.57,35.0],[-37.24,26.33],[-44.58,13.0],[-48.58,1.33]],[[-56.64,-3.33],[-56.24,-10.33],[-53.91,-20.0],[-50.94,-27.0],[-45.94,-36.0],[-41.94,-41.33],[-32.67,-50.24],[-28.0,-52.91],[-22.0,-54.94],[24.0,-55.27],[28.33,-54.27],[33.67,-51.91],[39.33,-47.91],[44.27,-43.33],[49.15,-37.33],[52.24,-32.33],[55.48,-25.67],[57.24,-20.33],[59.27,-9.0],[58.94,5.33],[57.58,11.67],[53.57,22.67],[48.24,32.33],[42.91,39.67],[34.33,47.94],[27.67,51.82],[19.33,53.61],[14.0,53.24],[9.67,51.91],[4.33,48.82],[-2.0,43.65],[-10.0,48.91],[-13.67,50.27],[-18.67,50.94],[-25.0,49.91],[-33.0,45.57],[-42.27,36.33],[-51.27,21.33],[-55.91,8.0]],[[-60.64,-25.0],[-60.57,-31.0],[-58.91,-38.0],[-54.15,-47.33],[-49.0,-53.24],[-42.33,-58.82],[-34.67,-62.91],[-24.33,-66.58],[-15.67,-67.95],[11.0,-68.3],[20.33,-67.24],[28.33,-65.48],[39.33,-61.29],[44.0,-58.82],[49.67,-54.57],[56.58,-47.33],[60.94,-39.0],[62.95,-29.33],[62.24,-20.0],[58.24,-7.67],[52.24,3.67],[42.33,17.65],[35.27,35.0],[30.24,44.0],[22.15,54.33],[17.33,58.24],[11.67,61.27],[5.67,62.29],[-5.0,62.27],[-11.0,61.48],[-16.67,58.58],[-25.91,49.33],[-34.27,35.33],[-41.33,19.24],[-48.95,8.33],[-54.94,-2.67],[-58.91,-13.0],[-60.57,-20.67]],[[-60.64,-25.33],[-59.24,-39.0],[-56.91,-46.67],[-52.58,-55.67],[-46.91,-63.0],[-37.67,-71.58],[-30.33,-75.82],[-20.67,-79.58],[-10.67,-81.29],[0.0,-80.99],[8.67,-81.62],[17.67,-80.27],[28.33,-76.82],[37.33,-71.82],[46.94,-63.0],[52.57,-55.67],[57.61,-44.67],[59.27,-39.0],[60.62,-29.67],[60.24,-18.67],[59.24,-12.33],[56.91,-4.33],[50.24,10.0],[44.24,19.0],[35.0,29.48],[25.67,36.61],[15.67,41.61],[10.33,43.24],[1.33,44.62],[-10.67,43.24],[-19.0,40.27],[-28.33,34.91],[-39.24,25.0],[-48.57,12.33],[-55.57,-1.67],[-59.27,-13.67]],[[-82.98,-11.67],[-82.91,-17.33],[-81.27,-29.0],[-77.48,-41.67],[-70.48,-54.67],[-61.57,-65.33],[-49.33,-75.48],[-35.67,-82.48],[-23.33,-86.24],[-12.0,-87.62],[10.0,-87.95],[23.33,-86.24],[35.67,-82.58],[49.67,-75.24],[61.58,-65.33],[70.24,-55.0],[73.48,-49.67],[77.48,-41.67],[81.24,-29.33],[82.95,-17.0],[82.94,-7.33],[81.61,2.67],[77.58,16.33],[70.24,32.0],[58.91,48.33],[51.67,55.82],[42.67,62.94],[30.0,70.58],[15.67,75.61],[3.0,77.29],[-3.67,77.27],[-14.67,75.91],[-26.0,72.48],[-40.67,64.48],[-50.0,57.24],[-56.95,50.33],[-67.91,35.33],[-75.91,20.0],[-81.24,3.67]],[[-103.98,-10.67],[-103.57,-20.33],[-101.94,-29.67],[-99.61,-37.67],[-95.91,-46.33],[-91.57,-54.33],[-85.58,-62.67],[-70.67,-77.57],[-59.33,-85.24],[-51.33,-89.58],[-43.0,-93.27],[-30.0,-96.91],[-13.33,-98.94],[11.0,-99.29],[30.0,-96.94],[43.0,-93.27],[51.33,-89.58],[68.0,-79.57],[72.67,-75.91],[83.91,-64.67],[91.58,-54.33],[95.91,-46.33],[99.94,-36.67],[101.91,-30.0],[103.91,-18.67],[103.95,-3.0],[101.94,8.67],[99.24,18.0],[94.58,29.33],[89.24,39.33],[78.58,54.67],[62.0,71.48],[47.0,81.58],[34.0,87.27],[19.67,91.24],[5.0,92.94],[-5.0,92.95],[-20.0,91.24],[-33.67,87.48],[-42.67,83.82],[-60.33,72.91],[-74.29,59.33],[-85.48,45.0],[-95.91,25.67],[-101.91,8.0],[-103.91,-3.33]]],
 [[[-47.66,-1.67],[-47.27,-10.33],[-44.15,-20.33],[-37.57,-30.67],[-30.33,-37.24],[-23.67,-41.24],[-15.33,-44.24],[-8.0,-44.95],[-0.67,-43.66],[4.67,-44.95],[12.0,-44.91],[19.67,-42.61],[27.33,-38.58],[32.33,-34.63],[39.58,-26.67],[44.29,-18.0],[46.61,-10.67],[47.61,-4.67],[47.58,8.33],[45.24,17.67],[41.24,25.67],[34.33,33.96],[27.33,39.24],[19.0,43.24],[13.33,44.58],[7.67,44.94],[0.67,43.66],[-4.67,44.95],[-12.0,44.91],[-19.67,42.61],[-27.33,38.58],[-31.67,35.27],[-38.58,28.0],[-41.82,23.0],[-45.24,15.67],[-47.27,7.33]],[[-52.15,6.33],[-50.82,0.67],[-48.98,-2.67],[-47.91,-10.0],[-46.27,-15.67],[-41.24,-25.67],[-38.27,-29.67],[-31.67,-35.91],[-26.33,-39.48],[-18.33,-42.82],[-8.0,-44.62],[1.67,-43.65],[11.67,-44.82],[20.33,-43.58],[29.33,-39.82],[35.96,-35.33],[43.0,-33.48],[47.82,-29.33],[50.82,-23.33],[51.82,-18.33],[51.48,-9.33],[48.33,-2.18],[48.24,1.67],[46.61,9.33],[42.24,19.67],[35.57,29.0],[29.33,34.91],[20.67,40.62],[10.0,44.94],[2.0,46.29],[-9.0,45.61],[-20.0,41.82],[-29.62,36.0],[-34.0,34.58],[-39.0,31.91],[-46.15,25.67],[-48.82,22.0],[-51.82,14.67]],[[-56.65,-5.67],[-55.91,-14.67],[-52.82,-26.0],[-46.61,-36.67],[-42.95,-41.0],[-36.67,-46.61],[-27.33,-52.15],[-19.0,-54.91],[-10.0,-55.95],[-0.33,-55.3],[10.33,-56.15],[18.33,-55.24],[29.0,-51.48],[38.0,-45.57],[45.48,-38.0],[51.82,-27.67],[54.61,-19.33],[56.57,-8.0],[56.61,1.67],[55.57,9.0],[52.15,19.33],[46.94,28.67],[39.0,38.24],[29.33,45.61],[19.33,50.82],[10.0,53.58],[-1.67,54.61],[-9.0,53.61],[-20.33,49.82],[-30.33,44.15],[-40.91,35.0],[-47.61,26.33],[-52.82,16.33],[-55.94,5.33]],[[-63.66,1.67],[-63.24,-9.0],[-60.24,-21.0],[-56.61,-29.33],[-51.24,-38.67],[-46.94,-44.33],[-37.33,-53.48],[-28.33,-58.24],[-21.67,-59.61],[-16.33,-59.61],[-11.0,-58.64],[-5.0,-59.82],[8.33,-59.62],[14.0,-58.65],[19.33,-59.82],[25.67,-59.82],[31.33,-58.62],[38.0,-55.58],[48.94,-46.67],[57.24,-35.33],[60.82,-28.33],[63.58,-20.67],[66.27,-5.67],[65.94,12.0],[64.91,17.33],[61.15,28.33],[55.61,37.67],[47.67,46.61],[40.33,51.94],[30.0,56.61],[20.67,58.27],[13.67,57.91],[8.67,56.62],[3.0,54.48],[-2.0,51.64],[-11.67,54.91],[-17.33,55.61],[-23.0,55.24],[-31.67,52.61],[-40.33,47.91],[-45.0,44.27],[-51.57,37.67],[-57.94,28.0],[-60.61,22.0],[-62.91,14.0]],[[-67.66,-21.67],[-67.58,-29.67],[-65.24,-39.0],[-60.29,-48.67],[-54.0,-56.24],[-45.67,-62.95],[-36.67,-67.57],[-25.67,-71.24],[-15.33,-72.62],[13.33,-72.82],[24.33,-71.58],[38.33,-67.48],[46.67,-63.48],[55.0,-57.27],[59.91,-52.33],[63.29,-47.67],[67.61,-38.33],[69.24,-32.0],[69.95,-26.0],[69.24,-13.0],[65.91,-2.33],[61.24,6.67],[50.33,22.31],[43.48,39.33],[39.24,47.0],[32.24,55.67],[25.33,60.91],[16.33,65.27],[7.0,66.95],[-5.67,66.91],[-11.0,66.27],[-16.0,64.82],[-25.33,59.91],[-34.91,51.0],[-41.24,41.33],[-49.67,22.48],[-58.91,9.0],[-63.82,-0.67],[-67.27,-12.67]],[[-67.66,-23.33],[-67.58,-28.67],[-66.24,-37.67],[-61.91,-50.67],[-58.91,-56.67],[-54.57,-63.0],[-44.33,-73.24],[-38.33,-77.48],[-32.67,-80.48],[-22.0,-84.24],[-10.67,-85.94],[-0.67,-85.27],[10.67,-86.15],[22.67,-84.24],[33.0,-80.48],[42.67,-74.61],[54.24,-63.33],[57.91,-58.0],[61.48,-51.0],[65.24,-40.67],[67.61,-26.67],[67.61,-14.67],[65.91,-4.0],[62.48,6.33],[55.91,18.33],[49.57,26.33],[45.33,30.57],[34.67,38.61],[24.0,44.24],[12.0,47.94],[3.33,49.24],[-2.33,49.27],[-13.0,47.48],[-21.0,44.91],[-28.33,41.48],[-38.33,35.27],[-49.57,25.0],[-57.91,14.0],[-63.24,3.0],[-66.57,-9.33],[-67.61,-17.0]],[[-89.99,-9.0],[-89.91,-16.0],[-88.27,-27.67],[-83.82,-42.67],[-75.48,-57.67],[-64.0,-70.91],[-54.67,-78.24],[-49.33,-81.58],[-37.33,-87.24],[-27.33,-90.27],[-12.0,-92.27],[-0.67,-91.66],[4.67,-92.48],[12.0,-92.48],[25.33,-90.91],[39.67,-86.48],[54.67,-78.27],[64.0,-70.91],[70.48,-64.0],[78.24,-53.0],[84.27,-40.67],[88.58,-24.67],[89.94,-14.0],[89.94,-0.67],[87.94,12.67],[81.82,30.0],[72.95,44.67],[68.58,50.33],[62.0,56.91],[48.0,67.57],[32.33,75.82],[15.67,80.61],[4.67,81.94],[-4.0,81.94],[-16.67,80.27],[-31.0,75.82],[-36.0,73.48],[-50.67,64.91],[-60.0,57.57],[-68.57,49.0],[-79.24,33.67],[-84.24,23.0],[-88.58,8.0],[-89.94,-2.33]],[[-110.99,-4.0],[-110.58,-19.0],[-108.94,-28.33],[-105.94,-38.67],[-97.91,-55.33],[-90.57,-65.67],[-86.97,-69.67],[-75.67,-80.57],[-65.0,-87.94],[-55.67,-93.24],[-45.67,-97.61],[-31.33,-101.58],[-13.0,-103.61],[13.0,-103.82],[32.0,-101.61],[48.0,-96.82],[56.0,-93.15],[70.33,-84.57],[77.67,-78.91],[88.57,-68.0],[96.91,-56.67],[102.82,-45.67],[105.94,-38.0],[108.57,-29.0],[110.94,-15.0],[110.91,4.33],[108.61,17.0],[105.91,26.0],[101.82,35.67],[96.91,44.67],[90.15,54.33],[84.94,60.33],[70.67,73.91],[56.0,83.58],[49.0,87.15],[39.67,90.94],[24.33,95.27],[6.33,97.61],[-5.67,97.61],[-18.0,96.24],[-35.67,91.82],[-50.0,86.15],[-60.67,79.91],[-70.33,73.24],[-88.24,55.33],[-96.48,44.0],[-100.27,37.0],[-105.58,25.33],[-108.61,15.33],[-110.91,2.67]]],
 [[[-56.48,25.67],[-53.24,19.67],[-52.15,9.0],[-49.33,2.18],[-46.82,-10.0],[-42.91,-18.67],[-36.58,-27.67],[-31.33,-32.94],[-24.67,-37.94],[-18.67,-41.24],[-10.0,-44.29],[-1.0,-45.91],[6.67,-45.94],[14.33,-44.91],[22.0,-42.57],[33.91,-36.0],[40.0,-34.15],[44.67,-31.48],[49.91,-27.33],[56.48,-25.67],[53.24,-19.67],[52.15,-9.0],[49.33,-2.18],[46.82,10.0],[42.91,18.67],[36.57,27.67],[31.33,32.94],[24.67,37.94],[18.67,41.24],[10.0,44.29],[1.0,45.91],[-6.67,45.94],[-14.33,44.91],[-22.0,42.57],[-33.91,36.0],[-40.0,34.15],[-44.67,31.48],[-49.91,27.33]],[[-60.82,12.0],[-60.15,5.0],[-58.48,-1.0],[-57.0,-3.58],[-56.58,-8.0],[-54.24,-17.67],[-52.82,-21.67],[-47.62,-31.0],[-41.27,-39.0],[-34.33,-45.27],[-27.33,-49.94],[-16.67,-54.62],[-11.0,-56.24],[-3.0,-57.24],[5.0,-57.29],[13.67,-56.24],[23.0,-53.48],[29.67,-50.27],[36.3,-46.0],[40.33,-44.82],[46.0,-41.82],[51.0,-37.82],[54.15,-34.33],[58.82,-26.67],[61.15,-15.67],[60.48,-7.0],[57.33,1.15],[56.58,7.0],[54.94,12.67],[51.15,21.67],[45.94,30.0],[38.67,38.24],[29.0,45.48],[18.67,50.58],[10.0,52.91],[1.0,54.24],[-9.33,53.63],[-20.33,51.24],[-26.67,48.57],[-35.15,43.67],[-40.33,42.15],[-49.0,36.82],[-55.48,29.67],[-59.15,22.0],[-60.15,18.67]],[[-67.82,16.0],[-67.48,10.67],[-65.82,4.0],[-64.0,-0.15],[-61.57,-12.67],[-57.57,-23.0],[-51.91,-33.33],[-45.24,-42.33],[-35.33,-51.91],[-28.0,-56.61],[-19.67,-59.91],[-14.0,-60.94],[-5.0,-60.96],[3.33,-59.32],[10.0,-60.91],[20.33,-60.95],[25.0,-60.24],[31.0,-58.24],[38.67,-54.24],[42.97,-51.0],[45.0,-50.82],[49.67,-48.91],[56.67,-43.82],[63.15,-36.0],[68.82,-24.33],[70.82,-13.67],[70.48,-1.67],[67.0,8.82],[64.91,19.0],[61.82,27.33],[57.91,34.33],[53.58,40.33],[47.33,46.61],[40.33,51.58],[32.33,55.27],[22.67,57.58],[15.0,57.95],[5.33,56.58],[-4.82,52.33],[-11.67,54.24],[-19.0,55.27],[-30.0,54.24],[-35.33,52.58],[-41.67,49.58],[-47.61,45.67],[-51.67,44.82],[-56.0,42.82],[-62.15,37.33],[-65.48,31.67],[-67.48,25.33]],[[-71.82,-7.33],[-70.82,-14.0],[-68.33,-19.15],[-68.24,-23.0],[-65.48,-34.0],[-61.91,-41.67],[-56.24,-50.0],[-48.33,-57.91],[-41.0,-63.27],[-27.67,-69.61],[-17.67,-72.57],[-8.0,-73.94],[8.33,-73.94],[21.33,-72.24],[35.33,-68.15],[62.0,-54.48],[70.15,-46.67],[72.15,-43.33],[74.15,-37.33],[74.15,-29.0],[71.0,-20.18],[70.24,-15.0],[67.27,-5.0],[61.91,5.67],[51.0,21.31],[41.94,42.67],[34.91,52.67],[30.0,57.24],[21.67,62.61],[12.67,65.58],[5.67,66.61],[-6.33,66.64],[-18.0,65.24],[-27.0,61.48],[-33.58,57.0],[-40.67,55.15],[-43.0,53.15],[-46.48,49.33],[-48.48,45.67],[-57.48,25.33],[-66.15,13.33],[-69.48,7.0],[-71.82,-1.33]],[[-71.82,-7.33],[-70.48,-17.67],[-67.67,-25.24],[-66.24,-34.0],[-64.15,-41.0],[-58.82,-52.33],[-55.24,-58.0],[-45.67,-68.62],[-36.67,-75.91],[-27.0,-81.15],[-15.33,-85.27],[-3.33,-87.24],[5.67,-87.27],[18.0,-85.27],[30.0,-81.15],[41.3,-74.67],[51.33,-70.15],[57.67,-65.15],[65.48,-56.0],[69.48,-47.67],[69.82,-45.0],[70.82,-43.33],[72.15,-33.33],[72.15,-28.33],[70.82,-20.0],[67.67,-11.42],[66.91,-6.0],[64.61,1.67],[58.58,14.33],[50.27,25.33],[40.0,34.61],[26.33,42.82],[15.0,46.61],[-0.33,48.98],[-5.0,48.91],[-18.0,46.91],[-29.33,42.91],[-39.95,37.0],[-45.0,35.48],[-52.33,31.48],[-60.15,24.67],[-65.15,18.33],[-69.15,10.0],[-70.48,5.33]],[[-94.15,9.33],[-94.15,3.67],[-92.82,-6.33],[-89.82,-15.0],[-88.57,-22.67],[-84.48,-36.67],[-80.15,-45.67],[-74.61,-54.67],[-62.0,-69.24],[-50.0,-78.61],[-34.33,-86.82],[-19.67,-91.58],[-4.67,-93.58],[2.33,-93.66],[7.33,-93.58],[22.33,-91.58],[38.0,-86.58],[62.33,-74.24],[74.67,-65.15],[83.82,-54.33],[89.82,-43.33],[90.15,-40.33],[93.15,-32.0],[94.48,-22.0],[94.48,-15.33],[93.15,-4.67],[84.94,23.33],[80.82,32.33],[75.27,41.33],[69.57,49.0],[62.0,56.61],[48.0,67.24],[33.67,74.82],[17.67,79.58],[0.33,81.65],[-6.67,81.57],[-22.0,79.58],[-37.0,74.82],[-64.0,61.48],[-74.0,53.82],[-79.15,48.67],[-86.48,38.0],[-89.48,31.67],[-91.48,24.0],[-92.48,22.33]],[[-115.15,7.67],[-114.82,0.67],[-113.82,-2.33],[-113.48,-7.0],[-110.33,-16.15],[-109.24,-23.33],[-106.48,-33.0],[-102.48,-42.33],[-96.91,-52.67],[-88.61,-64.0],[-73.67,-78.94],[-58.67,-89.24],[-41.0,-97.91],[-23.33,-102.91],[-5.33,-104.94],[6.0,-104.98],[27.67,-102.58],[45.0,-97.48],[75.33,-82.24],[88.33,-73.15],[97.48,-64.0],[103.15,-56.67],[108.15,-48.0],[111.82,-39.67],[113.82,-32.67],[114.15,-28.0],[115.48,-23.0],[115.15,-7.0],[113.48,1.0],[110.33,9.96],[109.91,13.67],[106.94,24.0],[102.48,34.67],[97.58,43.67],[89.24,55.33],[72.0,72.58],[56.67,82.82],[50.33,86.15],[39.33,90.48],[24.33,94.61],[17.0,95.91],[4.67,97.27],[-7.67,97.29],[-28.67,94.61],[-41.67,90.94],[-49.67,87.91],[-63.15,81.0],[-70.0,78.48],[-79.0,73.15],[-84.33,69.48],[-95.82,58.33],[-104.15,47.67],[-109.48,37.33],[-113.15,26.67],[-115.15,16.0]]],
 [[[-65.65,0.0],[-64.24,-13.33],[-60.82,-25.0],[-54.62,-36.33],[-46.0,-46.91],[-35.33,-55.27],[-25.0,-60.82],[-13.67,-64.24],[1.67,-65.64],[13.67,-64.24],[26.33,-60.24],[35.67,-55.15],[46.91,-46.0],[54.62,-36.33],[60.82,-25.0],[64.24,-13.33],[65.61,-3.0],[65.64,2.0],[64.24,13.33],[60.82,25.0],[54.62,36.33],[46.0,46.91],[35.33,55.27],[25.0,60.82],[13.67,64.24],[-1.67,65.64],[-13.67,64.24],[-26.33,60.24],[-35.67,55.15],[-46.91,46.0],[-54.62,36.33],[-60.82,25.0],[-64.24,13.33]],[[-72.65,5.0],[-71.57,-7.67],[-67.95,-20.67],[-59.94,-37.0],[-53.61,-46.0],[-45.0,-55.24],[-35.67,-62.24],[-25.67,-66.91],[-19.67,-68.58],[-13.67,-69.29],[-6.67,-69.24],[1.33,-67.66],[10.67,-69.29],[23.67,-68.57],[33.67,-65.24],[39.33,-62.24],[46.33,-57.24],[52.57,-52.0],[59.27,-44.0],[67.24,-31.0],[69.82,-25.67],[73.24,-14.67],[75.29,-0.67],[74.91,13.67],[71.58,29.0],[67.61,38.33],[61.61,47.67],[52.0,57.57],[42.67,63.61],[39.0,65.48],[30.0,68.24],[20.67,69.29],[7.33,68.24],[-4.0,64.32],[-8.0,65.57],[-17.0,66.61],[-29.33,65.57],[-38.0,62.82],[-47.0,57.94],[-54.0,52.27],[-59.82,46.0],[-63.91,40.0],[-67.82,32.67],[-71.58,20.0]],[[-76.65,-16.33],[-75.91,-28.33],[-72.82,-39.0],[-66.48,-51.0],[-58.67,-60.48],[-48.0,-69.15],[-33.67,-76.48],[-20.33,-80.58],[-7.67,-82.29],[5.67,-82.27],[19.67,-80.58],[25.33,-79.27],[37.33,-75.48],[51.67,-67.82],[63.58,-57.67],[71.24,-47.33],[75.15,-39.33],[76.94,-33.67],[78.95,-21.33],[77.91,-8.67],[74.15,4.33],[67.24,17.0],[59.0,28.3],[52.15,45.0],[44.57,58.0],[39.0,64.57],[29.0,71.94],[23.33,74.82],[18.0,76.48],[7.33,77.95],[-10.0,77.58],[-17.33,76.58],[-23.0,74.82],[-30.33,71.15],[-40.91,62.0],[-46.48,54.67],[-52.15,44.0],[-57.67,30.91],[-66.15,18.67],[-71.82,8.0],[-75.91,-6.67]],[[-76.65,-17.67],[-74.91,-34.33],[-71.24,-46.67],[-63.62,-61.33],[-52.67,-74.24],[-41.0,-83.48],[-27.0,-90.48],[-15.0,-93.91],[-3.33,-95.58],[2.33,-95.63],[16.67,-93.61],[30.33,-89.15],[43.0,-82.15],[55.58,-71.33],[64.91,-59.33],[71.48,-46.0],[75.24,-32.33],[76.61,-22.0],[76.63,-14.0],[74.57,0.33],[71.15,12.0],[63.61,26.0],[52.33,39.24],[40.67,48.27],[27.33,55.15],[15.67,58.58],[3.67,60.24],[-2.67,60.3],[-17.33,58.24],[-31.0,53.58],[-42.0,47.48],[-55.27,36.33],[-64.94,24.0],[-71.48,11.0],[-74.91,-1.67]],[[-98.98,-4.67],[-98.61,-12.67],[-96.91,-24.67],[-91.82,-41.67],[-82.82,-58.33],[-69.67,-74.24],[-55.0,-85.82],[-37.67,-94.82],[-20.67,-99.91],[-4.33,-101.94],[3.67,-101.96],[22.33,-99.58],[37.0,-95.15],[55.0,-85.82],[69.91,-74.0],[82.82,-58.33],[91.82,-41.67],[96.91,-24.67],[98.94,-9.33],[98.96,0.0],[96.61,17.0],[90.48,35.67],[86.48,43.33],[80.91,52.0],[74.57,60.0],[69.0,65.58],[54.0,77.24],[38.0,85.82],[21.33,90.91],[5.0,92.94],[-4.33,92.96],[-21.33,90.91],[-38.0,85.82],[-56.0,75.91],[-66.67,67.58],[-74.57,60.0],[-83.57,48.0],[-91.82,32.67],[-96.91,15.67],[-98.91,1.0]],[[-119.98,-3.33],[-119.62,-12.33],[-117.58,-25.33],[-113.82,-38.0],[-110.24,-46.33],[-103.91,-58.0],[-99.95,-63.67],[-92.24,-73.33],[-83.33,-82.24],[-71.33,-91.57],[-65.0,-95.57],[-45.33,-105.48],[-26.0,-110.91],[-5.33,-113.27],[5.0,-113.29],[27.67,-110.58],[43.33,-106.15],[50.33,-103.24],[71.0,-91.82],[83.33,-82.24],[92.24,-73.33],[103.91,-58.0],[111.82,-43.0],[113.82,-38.0],[117.58,-25.33],[119.24,-16.0],[119.95,-10.0],[119.95,5.0],[118.91,13.33],[115.91,26.33],[113.48,34.33],[108.57,45.0],[103.94,53.33],[96.24,64.0],[87.95,73.0],[77.0,83.24],[58.33,95.24],[50.0,99.15],[40.33,102.48],[24.33,106.58],[6.67,108.61],[-6.33,108.62],[-26.67,106.24],[-50.0,99.15],[-56.0,96.48],[-68.67,89.15],[-77.0,83.24],[-85.0,75.94],[-94.24,66.33],[-101.91,56.33],[-111.82,38.33],[-117.57,20.0],[-119.91,5.67]]],
 [[[-82.32,3.33],[-81.57,-13.0],[-78.94,-24.0],[-74.58,-35.33],[-67.91,-47.33],[-61.94,-55.33],[-50.33,-66.24],[-42.67,-70.48],[-36.0,-72.57],[-32.67,-72.91],[-22.33,-72.58],[-17.33,-70.95],[-11.67,-72.58],[-0.33,-72.91],[2.67,-72.57],[9.15,-70.33],[14.33,-69.91],[19.67,-67.98],[26.33,-69.91],[35.67,-70.27],[41.0,-69.48],[49.33,-65.91],[55.67,-61.58],[61.62,-56.33],[66.91,-50.33],[71.24,-44.0],[77.94,-30.33],[80.61,-21.33],[81.95,-13.0],[82.29,3.0],[80.94,16.0],[77.24,29.0],[69.58,44.67],[62.24,55.0],[51.67,65.27],[42.67,70.48],[36.0,72.58],[32.67,72.91],[22.33,72.58],[17.33,70.95],[11.67,72.58],[0.33,72.91],[-2.67,72.58],[-9.15,70.33],[-14.33,69.91],[-19.67,67.98],[-26.33,69.91],[-36.0,70.24],[-42.67,68.91],[-51.0,64.91],[-58.67,59.15],[-63.57,54.33],[-68.91,47.67],[-74.27,38.67],[-77.94,30.33],[-80.61,21.33],[-81.95,13.0]],[[-86.32,-22.0],[-85.91,-33.67],[-82.94,-45.0],[-77.58,-56.33],[-70.91,-65.33],[-61.33,-73.91],[-52.0,-79.24],[-38.0,-84.24],[-26.33,-85.94],[-9.67,-85.61],[-1.33,-84.57],[6.0,-82.65],[11.67,-83.27],[23.33,-83.27],[35.33,-81.91],[48.67,-78.15],[55.0,-75.29],[61.0,-71.95],[67.33,-67.15],[76.58,-57.33],[80.24,-51.33],[83.15,-44.33],[85.24,-36.67],[85.94,-30.0],[85.24,-14.33],[81.57,-0.67],[72.58,17.67],[63.67,29.99],[58.58,42.67],[51.58,56.33],[43.57,67.33],[36.0,74.57],[27.0,79.82],[19.0,81.61],[3.67,81.62],[-1.33,80.99],[-5.67,81.62],[-20.67,81.64],[-27.33,80.91],[-34.67,77.82],[-45.0,69.62],[-51.57,62.0],[-55.15,56.33],[-60.24,46.67],[-65.67,33.66],[-74.27,21.33],[-80.82,8.67],[-83.95,-1.0],[-85.91,-10.33]],[[-86.32,-21.33],[-85.94,-32.33],[-84.91,-39.67],[-81.48,-52.33],[-75.91,-64.67],[-69.57,-74.0],[-56.67,-86.61],[-46.33,-92.82],[-34.33,-97.24],[-21.33,-99.27],[-15.67,-99.27],[-6.0,-97.91],[4.67,-94.82],[16.67,-96.61],[30.67,-95.24],[40.67,-92.27],[52.33,-86.29],[60.33,-79.91],[65.94,-74.33],[69.61,-70.0],[73.91,-63.33],[77.94,-55.0],[80.82,-46.67],[82.24,-41.0],[83.61,-30.33],[83.24,-13.67],[80.82,-0.67],[78.58,7.0],[75.91,13.33],[66.57,30.33],[59.24,39.67],[53.98,45.0],[42.67,54.24],[30.67,60.27],[23.33,62.58],[14.67,63.94],[6.33,63.94],[-2.0,62.65],[-9.67,63.94],[-18.33,63.95],[-27.33,62.58],[-34.33,60.29],[-41.67,56.91],[-47.33,53.48],[-56.0,46.91],[-61.58,41.67],[-70.24,31.0],[-74.24,24.67],[-79.48,14.0],[-83.94,0.0],[-85.94,-12.33]],[[-108.66,-7.0],[-108.27,-19.67],[-106.91,-30.0],[-101.82,-48.0],[-94.27,-63.0],[-85.82,-74.67],[-78.0,-82.91],[-68.67,-90.27],[-57.0,-96.91],[-51.67,-99.48],[-38.33,-103.61],[-22.67,-105.61],[-14.33,-105.61],[-0.33,-103.91],[7.0,-101.82],[15.33,-102.94],[22.0,-102.94],[36.33,-101.24],[50.67,-96.91],[66.0,-88.82],[76.67,-80.48],[80.58,-76.67],[89.24,-66.33],[94.82,-57.33],[98.82,-49.33],[103.24,-35.33],[105.94,-17.67],[105.94,-3.67],[104.57,8.0],[102.94,15.67],[99.24,27.67],[90.91,45.33],[79.61,62.0],[68.0,73.91],[58.67,81.27],[52.0,85.57],[41.67,90.82],[34.33,93.24],[27.33,95.24],[16.33,96.61],[4.67,96.61],[-1.67,95.66],[-8.0,96.61],[-20.0,96.62],[-32.67,94.91],[-45.33,90.82],[-55.67,85.58],[-72.67,73.24],[-80.24,66.0],[-87.24,57.33],[-95.57,44.33],[-99.48,36.33],[-105.91,17.33],[-108.27,2.33]],[[-129.66,-4.0],[-128.91,-23.0],[-126.61,-35.0],[-123.82,-44.33],[-118.58,-56.67],[-114.91,-63.33],[-103.91,-78.67],[-89.67,-92.58],[-77.0,-101.24],[-66.67,-106.82],[-59.33,-110.15],[-42.33,-114.91],[-23.67,-116.94],[-13.0,-116.91],[5.0,-114.91],[9.0,-113.66],[23.0,-114.27],[43.33,-111.91],[59.0,-107.24],[68.33,-102.91],[81.0,-95.48],[90.33,-88.48],[102.91,-76.0],[112.91,-62.0],[118.82,-50.67],[121.82,-43.0],[124.91,-32.0],[126.94,-18.67],[126.96,0.33],[126.24,7.67],[120.91,29.33],[116.63,39.67],[110.27,52.0],[105.58,59.67],[97.91,70.0],[78.33,89.58],[63.33,99.58],[53.67,104.15],[41.33,108.24],[32.67,110.58],[18.0,112.27],[3.33,112.29],[-1.67,111.66],[-6.67,112.29],[-21.67,112.29],[-36.67,110.57],[-50.33,106.82],[-62.0,102.15],[-73.0,95.82],[-83.33,88.57],[-96.29,76.33],[-103.58,68.0],[-110.82,58.0],[-117.64,45.67],[-122.82,34.0],[-126.58,21.67],[-129.24,7.0]]],
 [[[-89.97,0.0],[-89.58,-6.33],[-88.58,-10.67],[-85.15,-20.67],[-80.58,-29.33],[-70.0,-44.31],[-61.82,-64.0],[-54.57,-75.0],[-44.67,-83.94],[-35.0,-89.24],[-24.33,-92.94],[-12.67,-94.62],[9.33,-94.61],[21.33,-93.24],[29.0,-91.58],[35.33,-89.48],[44.33,-85.15],[52.33,-78.91],[57.58,-73.67],[60.82,-69.33],[64.24,-63.33],[72.33,-44.97],[79.62,-34.67],[83.91,-27.33],[87.61,-18.0],[89.95,-6.33],[89.57,6.33],[86.15,18.33],[80.58,29.33],[70.0,44.31],[63.15,61.33],[56.91,72.0],[49.0,80.57],[39.0,87.3],[32.0,90.48],[24.33,92.94],[12.67,94.62],[-9.33,94.61],[-21.33,93.24],[-29.0,91.58],[-35.33,89.48],[-44.33,85.15],[-52.67,78.61],[-57.58,73.67],[-60.82,69.33],[-64.24,63.33],[-72.33,44.97],[-79.62,34.67],[-83.91,27.33],[-86.15,22.33],[-89.24,11.67]],[[-89.97,3.0],[-88.58,-12.33],[-84.58,-26.0],[-77.91,-39.33],[-68.0,-53.3],[-60.61,-71.0],[-53.57,-83.0],[-45.67,-91.91],[-36.33,-99.15],[-24.0,-104.91],[-19.33,-106.27],[-8.0,-107.94],[10.33,-107.57],[18.67,-106.27],[25.0,-104.48],[30.67,-102.15],[37.67,-98.15],[49.27,-87.67],[55.48,-79.67],[60.61,-70.0],[67.0,-55.3],[75.58,-43.0],[80.27,-34.0],[85.24,-20.33],[87.61,-7.0],[87.58,7.0],[86.27,15.33],[83.58,25.0],[76.58,39.0],[67.91,50.0],[55.67,60.58],[41.67,68.48],[25.33,74.24],[8.67,76.94],[-6.67,76.91],[-17.67,75.57],[-29.0,73.24],[-42.0,68.82],[-58.0,60.15],[-66.67,53.24],[-71.94,48.0],[-80.91,36.0],[-84.91,27.67],[-86.91,21.67],[-89.24,11.0]],[[-112.31,13.0],[-110.27,-4.0],[-106.15,-18.33],[-103.91,-23.67],[-95.82,-38.33],[-88.67,-47.98],[-83.15,-61.67],[-76.27,-74.67],[-68.57,-85.33],[-62.91,-91.67],[-49.67,-101.91],[-36.0,-108.82],[-31.0,-110.48],[-23.33,-112.57],[-9.67,-114.24],[7.67,-114.29],[26.0,-111.82],[35.0,-109.15],[47.33,-103.15],[61.67,-92.24],[72.61,-79.67],[80.24,-66.67],[87.67,-49.96],[94.91,-39.67],[102.82,-24.67],[108.58,-4.67],[109.94,5.67],[109.95,20.33],[107.27,36.0],[104.24,45.67],[98.91,57.0],[93.24,66.0],[87.82,73.0],[79.0,81.58],[69.67,88.91],[62.0,93.91],[49.0,100.48],[29.33,106.94],[10.33,109.61],[-7.67,109.62],[-29.0,106.91],[-50.33,100.48],[-68.0,91.27],[-83.67,79.27],[-93.91,68.33],[-100.24,59.0],[-104.94,50.0],[-110.58,32.33],[-112.27,19.33]],[[-133.31,14.0],[-132.58,4.33],[-130.27,-7.33],[-126.91,-18.0],[-122.57,-27.67],[-115.24,-40.67],[-108.33,-49.98],[-100.57,-68.33],[-95.29,-77.67],[-85.24,-91.0],[-76.33,-99.91],[-67.33,-106.82],[-60.33,-111.24],[-43.67,-119.48],[-25.67,-123.94],[-10.33,-125.61],[8.67,-125.62],[29.67,-123.24],[43.33,-119.48],[53.0,-115.15],[65.67,-107.82],[73.0,-102.24],[87.91,-87.33],[96.95,-74.0],[101.91,-64.67],[107.67,-51.32],[116.29,-38.67],[124.82,-21.0],[128.94,-7.0],[130.91,4.33],[130.95,25.0],[128.91,36.67],[125.91,47.33],[121.48,57.67],[116.58,66.67],[110.48,75.67],[103.57,83.67],[93.0,93.94],[86.33,99.48],[73.33,107.91],[65.67,111.82],[51.67,117.48],[34.67,122.27],[12.0,125.27],[-9.33,125.29],[-34.33,122.24],[-58.0,115.48],[-73.67,108.48],[-82.67,103.15],[-93.67,95.24],[-106.96,82.33],[-112.24,76.33],[-118.48,67.67],[-124.91,55.67],[-128.15,47.67],[-131.24,36.67],[-133.27,24.0]]],
 [[[-87.66,-0.67],[-87.27,-8.67],[-85.24,-21.67],[-81.27,-34.33],[-73.29,-50.0],[-66.58,-58.67],[-60.67,-64.97],[-47.67,-75.61],[-32.67,-83.58],[-19.0,-87.91],[-4.0,-90.24],[3.33,-90.29],[19.0,-87.91],[35.0,-82.48],[49.33,-74.48],[59.0,-66.58],[64.24,-61.33],[74.58,-48.0],[82.15,-32.0],[85.24,-21.33],[86.29,-15.33],[87.61,-5.0],[87.62,5.33],[85.24,21.67],[81.94,32.67],[79.62,38.0],[71.91,52.0],[66.58,58.67],[59.0,66.58],[47.67,75.61],[32.67,83.57],[19.0,87.91],[4.0,90.24],[-3.33,90.29],[-19.0,87.91],[-35.0,82.48],[-49.33,74.48],[-59.0,66.58],[-63.94,61.67],[-74.57,48.0],[-81.91,32.67],[-85.95,17.33],[-87.57,5.33]],[[-109.99,13.67],[-109.91,6.67],[-107.27,-11.67],[-102.15,-28.67],[-92.48,-47.0],[-84.24,-57.67],[-76.0,-66.57],[-60.67,-78.57],[-52.67,-83.15],[-40.0,-89.15],[-22.67,-94.24],[-5.0,-96.61],[4.33,-96.63],[24.33,-93.94],[42.33,-88.24],[61.33,-78.15],[78.58,-64.0],[92.48,-47.0],[97.27,-38.67],[102.48,-27.67],[106.94,-12.67],[108.27,-5.67],[109.94,7.67],[109.96,19.0],[107.27,38.33],[102.61,53.33],[99.91,59.67],[95.91,67.67],[88.94,78.33],[82.91,85.67],[75.67,92.91],[59.0,105.82],[40.0,115.48],[22.67,120.58],[5.33,122.94],[-4.67,122.96],[-24.33,120.27],[-43.33,114.15],[-62.0,103.82],[-75.67,92.91],[-83.24,85.33],[-89.61,77.33],[-95.91,67.67],[-102.24,54.33],[-107.61,36.67],[-109.61,23.0]],[[-130.99,14.67],[-130.57,3.67],[-127.94,-12.33],[-124.27,-24.67],[-119.91,-34.67],[-113.57,-46.67],[-107.62,-55.0],[-100.91,-63.33],[-89.67,-74.57],[-77.67,-83.91],[-71.33,-87.91],[-59.0,-94.82],[-47.67,-99.82],[-31.0,-104.57],[-24.0,-105.91],[-6.0,-107.94],[5.67,-107.95],[29.67,-104.94],[47.67,-99.82],[58.0,-95.24],[69.67,-88.91],[80.0,-82.24],[89.67,-74.57],[100.91,-63.33],[113.58,-46.67],[119.94,-34.67],[124.48,-24.0],[127.94,-12.0],[130.27,1.0],[130.95,7.0],[130.95,24.0],[129.58,34.33],[125.94,49.67],[122.58,59.33],[117.24,70.67],[112.94,78.33],[105.24,89.0],[94.31,100.67],[83.33,110.91],[68.67,120.82],[60.0,125.48],[47.67,130.48],[31.0,135.27],[22.0,136.91],[7.0,138.61],[-6.67,138.62],[-29.67,135.61],[-47.67,130.48],[-60.0,125.48],[-71.33,119.15],[-81.33,112.48],[-94.0,100.98],[-105.24,89.0],[-111.61,80.33],[-121.24,62.33],[-124.48,54.33],[-127.94,42.67],[-130.91,24.67]]],
 [[[-132.33,0.0],[-131.95,-10.33],[-129.58,-27.0],[-122.82,-49.33],[-116.82,-61.67],[-110.48,-72.0],[-103.24,-81.67],[-92.67,-92.91],[-73.33,-107.94],[-50.67,-119.82],[-28.33,-126.57],[-6.67,-129.27],[6.0,-129.3],[30.0,-126.24],[50.0,-120.15],[73.33,-107.94],[90.67,-94.58],[97.57,-88.0],[103.24,-81.67],[112.15,-69.33],[118.61,-58.33],[122.82,-49.33],[129.94,-25.0],[132.27,-7.0],[132.3,6.33],[129.24,28.67],[121.48,52.33],[116.82,61.67],[110.48,72.0],[103.24,81.67],[92.67,92.91],[73.33,107.94],[50.67,119.82],[28.33,126.58],[6.67,129.27],[-6.0,129.3],[-30.0,126.24],[-50.0,120.15],[-73.33,107.94],[-90.67,94.58],[-97.57,88.0],[-103.24,81.67],[-112.15,69.33],[-118.61,58.33],[-122.82,49.33],[-129.58,27.0],[-131.95,10.33]],[[-153.33,3.0],[-152.94,-10.33],[-149.91,-29.33],[-144.94,-45.33],[-141.61,-53.33],[-134.91,-66.33],[-126.94,-78.33],[-119.91,-87.33],[-108.33,-98.96],[-96.67,-108.58],[-87.33,-115.24],[-69.0,-125.57],[-58.33,-130.48],[-33.67,-137.57],[-7.33,-140.62],[7.67,-140.61],[33.67,-137.58],[58.33,-130.48],[74.67,-122.57],[84.67,-116.91],[91.33,-112.58],[104.33,-102.58],[121.61,-85.33],[131.58,-71.67],[138.58,-59.67],[144.58,-46.33],[149.91,-29.33],[153.29,-7.67],[153.27,11.67],[151.94,22.33],[149.91,33.0],[144.48,51.0],[139.91,61.33],[131.48,76.33],[123.15,87.67],[114.24,97.67],[103.0,108.58],[93.33,116.15],[82.0,123.57],[67.33,131.15],[53.33,136.48],[35.33,141.57],[8.0,144.95],[-8.33,144.94],[-33.67,141.91],[-57.67,135.15],[-66.67,131.48],[-84.67,121.91],[-93.67,115.91],[-103.0,108.58],[-114.24,97.67],[-124.91,85.33],[-131.48,76.33],[-141.27,58.33],[-144.82,50.0],[-149.91,33.0],[-152.95,14.67]]],
 [[[-174.33,0.67],[-173.95,-14.67],[-170.58,-33.67],[-166.61,-47.0],[-159.91,-62.67],[-152.57,-76.0],[-143.15,-89.33],[-136.57,-97.0],[-120.33,-113.24],[-114.67,-118.24],[-98.67,-129.27],[-86.0,-136.61],[-71.0,-143.58],[-60.0,-147.24],[-39.0,-152.91],[-9.0,-156.29],[9.33,-156.27],[39.0,-152.91],[66.0,-145.49],[82.33,-138.49],[89.67,-134.49],[101.33,-127.58],[114.67,-118.15],[122.0,-111.62],[139.58,-93.67],[148.95,-81.33],[154.24,-73.0],[161.27,-59.67],[166.82,-46.33],[170.58,-33.67],[174.29,-12.33],[174.29,11.0],[173.58,17.67],[170.57,33.67],[166.61,47.0],[159.91,62.67],[152.57,76.0],[143.15,89.33],[134.96,98.67],[114.67,118.24],[98.67,129.27],[82.33,138.48],[66.0,145.48],[40.33,152.61],[9.0,156.29],[-9.33,156.27],[-39.0,152.91],[-66.0,145.48],[-82.33,138.49],[-89.67,134.48],[-104.0,125.82],[-116.67,116.58],[-134.31,99.33],[-141.24,91.67],[-152.15,76.67],[-161.27,59.67],[-166.82,46.33],[-170.58,33.67],[-174.24,13.0]]]
];
const fruitArtBounds=[[-11.5,-15.17,12.17,10.83],[-14.5,-14.83,14.83,16.5],[-16.83,-21.83,16.83,20.17],[-23.83,-30.17,23.83,24.83],[-28.17,-28.83,32.5,24.5],[-32.83,-45.5,32.83,35.83],[-42.5,-47.17,40.17,39.83],[-46.17,-65.17,43.83,52.5],[-43.83,-69.17,43.83,65.83],[-66.17,-57.17,66.17,72.17],[-87.17,-88.83,87.17,83.5]];
// Each pair contour is the Minkowski difference of the two solid-body alpha masks.
// A relative center inside this contour means their fruit bodies overlap (leaves and stems are decorative).
function fruitContact(a,b){
 const reversed=a.kind>b.kind,first=reversed?b:a,second=reversed?a:b;
 const x=second.x-first.x,y=second.y-first.y,aa=fruitBounds[first.kind],bb=fruitBounds[second.kind];
 if(x<aa[0]-bb[2]||x>aa[2]-bb[0]||y<aa[1]-bb[3]||y>aa[3]-bb[1])return null;
 const poly=fruitContactContours[first.kind][second.kind-first.kind];
 let inside=false,best=Infinity,nearX=0,nearY=0;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [ax,ay]=poly[j],[bx,by]=poly[i];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  const ex=bx-ax,ey=by-ay,l=ex*ex+ey*ey;
  if(!l)continue;
  const t=clamp(((x-ax)*ex+(y-ay)*ey)/l,0,1),qx=ax+t*ex-x,qy=ay+t*ey-y,d2=qx*qx+qy*qy;
  if(d2<best){best=d2;nearX=qx;nearY=qy}
 }
 if(!inside||best<1e-10)return null;
 const overlap=Math.sqrt(best),sign=reversed?-1:1;
 return {overlap,nx:nearX/overlap*sign,ny:nearY/overlap*sign};
}
function fruitAim(kind,x){const [left,top,right]=fruitArtBounds[kind];return {x:clamp(x,2-left,318-right),y:3-top}}
function newFruit(random=Math.random){return {score:0,balls:[],next:rand(4,random),queued:rand(4,random),cool:0,overflow:0,ended:false}}
function fruitDrop(s,x,random=Math.random){
 if(s.ended||s.cool>0||s.balls.length>=75)return false;
 const kind=s.next,aim=fruitAim(kind,x);s.balls.push({kind,...aim,vx:0,vy:0,age:0,angle:0,spin:0,impact:0,mergeLock:0});
 s.next=s.queued;s.queued=rand(4,random);s.cool=19;return true;
}
function fruitStep(s,dt=1,onMerge){
 if(s.ended)return;
 // Substeps also keep the legacy 60 Hz rules API stable for saved games/tests.
 const steps=Math.max(1,Math.ceil(dt*2)),h=dt/steps,b=s.balls;
 for(let step=0;step<steps&&!s.ended;step++){
  s.cool=Math.max(0,s.cool-h);
  for(const p of b){
   p.age=(p.age||0)+h;p.mergeLock=Math.max(0,(p.mergeLock||0)-h);p.impact=(p.impact||0)*Math.pow(.82,h);
   p.angle=0;p.spin=0; // Normalize older saved rounds as well.
   p.vx=(Number.isFinite(p.vx)?p.vx:0)*Math.pow(.998,h);p.vy=Math.min(14,(Number.isFinite(p.vy)?p.vy:0)+.34*h);
   p.x+=p.vx*h;p.y+=p.vy*h
  }
  function boundary(p,impulse=true){
   const [left,top,right,bottom]=fruitBounds[p.kind];
   if(p.x<-left){p.x=-left;if(impulse&&p.vx<0){p.impact=Math.max(p.impact,Math.min(1,-p.vx*.12));p.vx=-p.vx*.24}}
   if(p.x>320-right){p.x=320-right;if(impulse&&p.vx>0){p.impact=Math.max(p.impact,Math.min(1,p.vx*.12));p.vx=-p.vx*.24}}
   if(p.y>380-bottom){
    p.y=380-bottom;if(impulse&&p.vy>0){const v=p.vy;p.impact=Math.max(p.impact,Math.min(1,v*.11));p.vy=v>1.3?-v*.2:0;
     const friction=clamp(p.vx*.45,-.45*v,.45*v);p.vx=(p.vx-friction)*.985;
    }
   }
  }
  for(const p of b)boundary(p);
  for(let iter=0;iter<(b.length>20?10:8);iter++){
   let fused=false,worst=0;
   outer:for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
    const a=b[i],c=b[j],ra=radii[a.kind],rb=radii[c.kind],contact=fruitContact(a,c);
    if(!contact)continue;
    const {overlap,nx,ny}=contact;
    if(a.kind===c.kind&&a.kind<radii.length-1&&!a.mergeLock&&!c.mergeLock){
     const kind=a.kind+1,[left,top,right,bottom]=fruitBounds[kind],x=clamp((a.x+c.x)/2,-left,320-right),y=Math.min(380-bottom,(a.y+c.y)/2),points=10*(kind+1);
     const merged={kind,x,y,vx:(a.vx+c.vx)*.43,vy:Math.max(-2.2,(a.vy+c.vy)*.38-.6),angle:0,spin:0,age:Math.max(a.age,c.age)*.35,impact:.45,mergeLock:5};
     b.splice(j,1);b[i]=merged;s.score+=points;
     onMerge?.({kind,x,y,points,from:[{kind:a.kind,x:a.x,y:a.y,angle:a.angle},{kind:c.kind,x:c.x,y:c.y,angle:c.angle}],ball:merged});
     fused=true;break outer;
    }
    worst=Math.max(worst,overlap);const ia=1/(ra*ra),ib=1/(rb*rb),total=ia+ib,correct=Math.max(0,overlap-.012)*.84/total;
    a.x-=nx*correct*ia;a.y-=ny*correct*ia;c.x+=nx*correct*ib;c.y+=ny*correct*ib;
    const dvx=c.vx-a.vx,dvy=c.vy-a.vy,vn=dvx*nx+dvy*ny;
    if(vn<0){
     const restitution=vn<-1.65?.19:0,jolt=-(1+restitution)*vn/total;
     a.vx-=nx*jolt*ia;a.vy-=ny*jolt*ia;c.vx+=nx*jolt*ib;c.vy+=ny*jolt*ib;
     const tx=-ny,ty=nx,vt=dvx*tx+dvy*ty,friction=clamp(-vt/total,-.32*jolt,.32*jolt);
     a.vx-=tx*friction*ia;a.vy-=ty*friction*ia;c.vx+=tx*friction*ib;c.vy+=ty*friction*ib;
     const bump=Math.min(1,-vn*.10);a.impact=Math.max(a.impact,bump);c.impact=Math.max(c.impact,bump)
    }
   }
   for(const p of b)boundary(p);
   if(fused)continue;
   if(iter>=3&&worst<.035)break;
  }
  const full=b.some(p=>p.age>95&&p.y+fruitBounds[p.kind][1]<65);s.overflow=full?s.overflow+h:Math.max(0,s.overflow-3*h);
  if(s.overflow>100||b.length>=75)s.ended=true;
 }
}
// Restore the natural silhouettes used before the spherical artwork.
function fruitDrawSprite(ctx,kind,x,y,r,scale=1,squash=0,alpha=1){
 const img=realFruitSprite(fruitKinds[kind]);ctx.save();ctx.translate(x,y);
 ctx.scale(scale*(1+.07*squash),scale*(1-.09*squash));ctx.globalAlpha*=alpha;
 const size=r*2.35;ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();
}
function fruitWidgetPreview(canvas){
 canvas.width=288;canvas.height=176;const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const bg=ctx.createLinearGradient(0,0,144,88);bg.addColorStop(0,'#fff1c8');bg.addColorStop(1,'#ffc4c9');ctx.fillStyle=bg;ctx.fillRect(0,0,144,88);
 ctx.fillStyle='#fff9';ctx.beginPath();ctx.roundRect(11,10,122,69,13);ctx.fill();ctx.strokeStyle='#e7a5a66b';ctx.lineWidth=1.5;ctx.stroke();
 ctx.setLineDash([3,3]);ctx.strokeStyle='#cf61765c';ctx.beginPath();ctx.moveTo(18,25);ctx.lineTo(126,25);ctx.stroke();ctx.setLineDash([]);
 for(const [kind,x,y,r] of [[10,92,59,25],[6,47,61,17],[4,24,64,11],[3,69,34,11],[2,39,39,9],[1,24,37,8]])fruitDrawSprite(ctx,kind,x,y,r);
 fruitDrawSprite(ctx,0,94,12,8);
}
const CAP=4,top=a=>a.at(-1),run=a=>{let n=0;for(let i=a.length-1;i>=0&&a[i]===top(a);i--)n++;return n};
function colorsSolved(s){return s.tubes.every(t=>!t.length||(t.length===CAP&&t.every(v=>v===t[0])))}
function colorsMove(s,a,b){if(a===b||!s.tubes[a]?.length||!s.tubes[b]||s.tubes[b].length===CAP||(s.tubes[b].length&&top(s.tubes[a])!==top(s.tubes[b])))return false;const from=s.tubes[a],to=s.tubes[b],n=Math.min(run(from),CAP-to.length);to.push(...from.splice(-n));s.moves++;return true}
// Scramble backwards using reversible legal pours; each generated board has a solution.
function newColors(level=1,random=Math.random){const count=Math.min(8,3+Math.floor((level-1)/3));let tubes,solution=[];for(let attempt=0;attempt<6;attempt++){
 tubes=Array.from({length:count},(_,i)=>Array(CAP).fill(i)).concat([[],[]]);solution=[];
 for(let step=0;step<24+Math.min(level*3,45);step++){
  const options=[];for(let a=0;a<tubes.length;a++)for(let b=0;b<tubes.length;b++){const from=tubes[a],to=tubes[b];if(a===b||!from.length||to.length===CAP||top(from)===top(to)||solution[0]?.[0]===a&&solution[0]?.[1]===b)continue;const max=Math.min(CAP-to.length,run(from)-Number(run(from)<from.length));if(max>0)options.push([a,b,max])}
  if(!options.length)break;const [a,b,max]=options[rand(options.length,random)],n=1+rand(max,random);tubes[b].push(...tubes[a].splice(-n));solution.unshift([b,a]);
 }if(tubes.some(t=>new Set(t).size>1))break;
 }
 return {level,score:level-1,tubes,moves:0,initial:tubes.map(t=>t.slice()),solution,ended:false};
}
const rules={snakeSkins,snakeScenes,snakeFoods,snakeChooseFood,snakeUnlocked,snakeCanCustomize,towerMaterials,towerBackgrounds,towerUnlocked,towerCanCustomize,memoryDifficulty,newMemory,memoryMatch,newTower,towerDrop,towerBounds,towerMoving,towerTolerance,towerSpeed,towerOverview,towerAdvance,restoreTower,newSnake,snakeTurn,snakeStep,snakeQueueTurn,snakeTrace,newFruit,fruitDrop,fruitStep,fruitContact,fruitBounds,newColors,colorsMove,colorsSolved};
function mount(c){
 const {game,board,controls,update,setMessage,listen,onCleanup}=c,id=game.id;
 const factories={'memory-mici':newMemory,'torre-mici':newTower,'serpente-mici':newSnake,'frutti-mici':newFruit,'colori-mici':newColors};
 const baseKey='emmaExtraRound_v1_'+id+'_'+(window.LoveAuth?.role||'anteprima'),modeKey=baseKey+'_mode';let mode='errors';
 if(id==='memory-mici')try{if(localStorage.getItem(modeKey)==='time')mode='time'}catch(_){}
 const recordKey=()=>id==='memory-mici'&&mode==='time'?'memory-mici-time':id;
 let key=mode==='time'?baseKey+'_time':baseKey;
 const loadSaved=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch(_){return null}};
 let saved=loadSaved();
 const valid=s=>s&&Number.isSafeInteger(s.score)&&s.score>=0&&({'memory-mici':()=>Array.isArray(s.cards)&&Array.isArray(s.matched)&&s.cards.length>=12&&s.cards.length<=42&&s.cards.every(v=>Number.isInteger(v)&&v>=0&&v<memoryNames.length)&&Number.isInteger(s.level),'torre-mici':()=>Array.isArray(s.stack)&&s.stack.length>0&&s.stack.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.w)),'serpente-mici':()=>Array.isArray(s.body)&&s.body.length>0&&dirs[s.dir]&&dirs[s.next],'frutti-mici':()=>Array.isArray(s.balls)&&s.balls.length<=75&&s.balls.every(p=>Number.isInteger(p.kind)&&radii[p.kind]&&Number.isFinite(p.x)&&Number.isFinite(p.y)),'colori-mici':()=>Array.isArray(s.tubes)&&Array.isArray(s.initial)&&s.tubes.every(t=>Array.isArray(t)&&t.length<=4)})[id]();
 const createState=()=>id==='memory-mici'?newMemory(1,Math.random,mode):factories[id]();
 const restore=saved=>{if(id==='torre-mici')return restoreTower(saved?.state);const s=valid(saved?.state)?saved.state:createState();if(id==='memory-mici'){s.mode=mode;if(!Number.isFinite(s.remainingMs))s.remainingMs=memoryDifficulty(s.level,s.cards.length/2).timeMs;if(typeof s.previewed!=='boolean')s.previewed=s.matched.length>0||s.mistakes>0;if(s.difficultyVersion!==3&&!s.previewed&&!s.ended&&!s.matched.length&&!s.mistakes){const difficulty=memoryDifficulty(s.level,s.cards.length/2);s.limit=difficulty.limit;s.remainingMs=difficulty.timeMs;s.difficultyVersion=3}}return s};
 let state=restore(saved),best=Number.isSafeInteger(saved?.best)?saved.best:0,frame=0,timeout=0,disposed=false;
 const el=(tag,cls,text)=>{const a=document.createElement(tag);a.className=cls||'';if(text!=null)a.textContent=text;return a};
 const button=(cls,label,fn)=>{const a=el('button',cls,label);a.type='button';a.addEventListener('click',fn);return a};
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify({state,best}))}catch(_){}};
 const report=(value=state.score,record=true)=>{if(record)best=Math.max(best,value);update(value,record,recordKey());persist()};
 c.localRecord?.(()=>best||null,recordKey);if(best>0)c.saveBest?.(best,recordKey());
 const hint=el('div','arc-extra-hint');if(id!=='memory-mici')controls.append(hint);
 const end=el('div','arc-extra-end');end.hidden=true;let resetGame=()=>{};
 function finish(message){if(disposed)return;end.hidden=false;end.textContent=message+' · Nuova partita tra 3 s';persist();clearTimeout(timeout);timeout=setTimeout(()=>{if(!disposed){end.hidden=true;resetGame()}},3000)}
 function stage(cls){const a=el('div','arc-extra-stage '+cls);board.append(a);a.append(end);return a}
 function setHint(text){hint.textContent=text}
 function animate(a,frames,options){if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)a.animate?.(frames,options)}
 function loop(tick){let previous=0;function run(now){if(disposed)return;const dt=previous?Math.min(50,now-previous):0;previous=now;if(!document.hidden)tick(dt,now);frame=requestAnimationFrame(run)}frame=requestAnimationFrame(run)}
 function canvasStage(cls,h){const wrap=stage(cls),canvas=el('canvas','arc-extra-canvas');canvas.width=640;canvas.height=h*2;canvas.style.aspectRatio='320 / '+h;canvas.setAttribute('aria-label',game.title);wrap.insertBefore(canvas,end);const g=canvas.getContext('2d');g.scale(2,2);return {wrap,canvas,g,h}}
 function panel(g,x,y,w,h,color,r=8){g.beginPath();g.roundRect(x,y,w,h,r);const gradient=g.createLinearGradient(x,y,x,y+h);gradient.addColorStop(0,shade(color,.10));gradient.addColorStop(.62,color);gradient.addColorStop(1,shade(color,-.13));g.fillStyle=gradient;g.fill();g.beginPath();g.roundRect(x+1,y+1,Math.max(1,w-2),Math.min(4,h-1),2);g.fillStyle='#ffffff45';g.fill();g.beginPath();g.roundRect(x+1,y+h-4,Math.max(1,w-2),3,2);g.fillStyle='#34203b24';g.fill()}
 function pointer(canvas,fn,move){let active=null;listen(canvas,'pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();active=e.pointerId;try{canvas.setPointerCapture(active)}catch(_){};if(move)move(e)} ,{passive:false});listen(canvas,'pointermove',e=>{if(active===e.pointerId&&move){e.preventDefault();move(e)}},{passive:false});listen(canvas,'pointerup',e=>{if(active!==e.pointerId)return;e.preventDefault();active=null;fn(e)},{passive:false});listen(canvas,'pointercancel',()=>{active=null});}
 function xAt(e,canvas){const r=canvas.getBoundingClientRect();return clamp((e.clientX-r.left)*320/r.width,0,320)}
 if(id==='memory-mici'){
  const box=stage('arc-memory-stage'),grid=el('div','arc-memory-grid');box.insertBefore(grid,end);
  const win=el('div','arc-memory-win'),winConfetti=el('div','arc-memory-win-confetti'),winContent=el('div','arc-memory-win-content'),winMedal=el('span','arc-memory-win-medal'),winTitle=el('strong','arc-memory-win-title'),winNext=el('span','arc-memory-win-next');
  winMedal.append(el('i','arc-memory-win-check'));winContent.append(winMedal,winTitle,winNext);win.append(winConfetti,winContent);win.hidden=true;win.setAttribute('aria-hidden','true');box.insertBefore(win,end);
  const winColors=['#fbc44c','#ff78a6','#a38bfc','#37cda1','#6fc6f2'];
  for(let i=0;i<18;i++){const piece=el('i','arc-memory-win-piece'),angle=i*Math.PI*2/18,radius=78+(i%3)*16;piece.style.setProperty('--burst-x',Math.round(Math.cos(angle)*radius)+'px');piece.style.setProperty('--burst-y',Math.round(Math.sin(angle)*radius)+'px');piece.style.setProperty('--burst-color',winColors[i%winColors.length]);piece.style.setProperty('--burst-rotate',((i%2?1:-1)*(110+i*29))+'deg');piece.style.setProperty('--burst-delay',(i%5*25)+'ms');winConfetti.append(piece)}
  function resetCelebration(){win.hidden=true;delete win.dataset.motion;delete grid.dataset.levelTransition}
  const preview=el('div','arc-memory-preview-status'),previewText=el('span','arc-memory-preview-text'),count=el('strong','arc-memory-preview-count'),track=el('span','arc-memory-preview-track'),fill=el('span','arc-memory-preview-fill');
  track.append(fill);preview.append(previewText,count,track);preview.hidden=true;controls.hidden=true;controls.append(preview);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion'),flipMs=reduced?0:400;
  let chosen=[],phase='waiting',deadline=0,switchBusy=false,switchTimer=0,clockTimer=0,clockAnchor=null,lastClockSave=0;
  const missed=new Set(),locked=new Set(),pairTimers=new Set();
  function pairLater(fn,ms){const timer=setTimeout(()=>{pairTimers.delete(timer);if(!disposed)fn()},ms);pairTimers.add(timer)}
  function clearPairs(){for(const timer of pairTimers)clearTimeout(timer);pairTimers.clear();missed.clear();locked.clear();chosen=[]}
  function showPreview(show){preview.hidden=!show;controls.hidden=!show}
  const modeSwitch=el('div','arc-memory-mode-switch'),errorsBtn=button('arc-memory-mode-button','Errori',()=>switchMode('errors')),timeBtn=button('arc-memory-mode-button','Tempo',()=>switchMode('time'));
  modeSwitch.setAttribute('aria-label','Modalità Memory');modeSwitch.append(errorsBtn,timeBtn);(c.memoryModeHost||controls).append(modeSwitch);
  function paintMode(){for(const [btn,value] of [[errorsBtn,'errors'],[timeBtn,'time']]){btn.setAttribute('aria-pressed',String(mode===value));btn.disabled=switchBusy||phase==='covering'}}
  function art(index){const second=index>=15,i=second?index-15:index,a=el('span','arc-memory-art'+(second?' arc-memory-art-2':''));a.style.setProperty('--art-x',((i%4)*100/3)+'%');a.style.setProperty('--art-y',(Math.floor(i/4)*100/3)+'%');a.setAttribute('aria-hidden','true');return a}
  function render(){
   grid.replaceChildren();
   const columns=state.cards.length>=24?6:4,rows=Math.ceil(state.cards.length/columns);
   grid.style.setProperty('--memory-cols',columns);box.style.setProperty('--memory-fit',String(columns*.92/rows));
   state.cards.forEach((v,i)=>{
    const b=button('arc-memory-card','',()=>flip(i));b.style.setProperty('--peek-delay',Math.min(i*12,155)+'ms');b.style.setProperty('--win-delay',Math.min(i*17,190)+'ms');
    const inner=el('span','arc-memory-inner'),back=el('span','arc-memory-back'),front=el('span','arc-memory-front');
    front.append(art(v));inner.append(back,front);b.append(inner);grid.append(b);
   });paint();
  }
  function updateStatus(){
   const status=c.memoryStatus;if(!status)return;
   const seconds=Math.max(0,Math.ceil(state.remainingMs/1000)),remaining=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),isTime=mode==='time';
   const label=isTime?'Tempo rimasto':'Errori rimasti',value=isTime?remaining:String(Math.max(0,state.limit-state.mistakes));
   if(status.a.firstElementChild.textContent!==label)status.a.firstElementChild.textContent=label;
   if(status.value.textContent!==value)status.value.textContent=value;
   const urgent=isTime&&seconds<=10;
   status.a.dataset.urgent=String(urgent);status.a.dataset.ticking=String(urgent&&seconds>0&&clockAnchor!==null&&!switchBusy&&phase==='play');
  }
  function paint(){
   box.dataset.phase=phase;
   [...grid.children].forEach((b,i)=>{
    const matched=state.matched.includes(i),open=phase==='preview'||matched||chosen.includes(i)||missed.has(i);
    b.classList.toggle('is-open',open);b.classList.toggle('is-matched',matched);b.classList.toggle('is-miss',missed.has(i));
    b.disabled=matched||phase!=='play'||state.ended||chosen.includes(i)||locked.has(i)||switchBusy;
    b.setAttribute('aria-label',matched?'Coppia trovata: '+memoryNames[state.cards[i]]:open?memoryNames[state.cards[i]]:'Carta coperta '+(i+1));
   });updateStatus();paintMode();
  }
  function consumeTime(){if(clockAnchor!==null){const now=Date.now();state.remainingMs=Math.max(0,state.remainingMs-(now-clockAnchor));clockAnchor=now}}
  function stopClock(){consumeTime();clearTimeout(clockTimer);clockAnchor=null;updateStatus()}
  function expire(){stopClock();clearTimeout(timeout);state.ended=true;phase='ended';clearPairs();paint();finish('Tempo scaduto')}
  function clockTick(){if(disposed||clockAnchor===null)return;consumeTime();if(state.remainingMs<=0){expire();return}updateStatus();if(Date.now()-lastClockSave>=1000){persist();lastClockSave=Date.now()}clockTimer=setTimeout(clockTick,Math.min(200,state.remainingMs))}
  function startClock(){if(mode!=='time'||state.ended||!state.previewed||switchBusy||document.hidden||clockAnchor!==null||phase!=='play')return;clockAnchor=Date.now();lastClockSave=clockAnchor;clockTick()}
  function tickPreview(){
   if(disposed||phase!=='preview')return;
   const remaining=Math.max(0,deadline-Date.now());count.textContent=Math.ceil(remaining/1000)+' s';
   if(!remaining){
    phase='covering';state.previewed=true;showPreview(false);chosen=[];paint();persist();setMessage('Preparati…');
    timeout=setTimeout(()=>{phase='play';paint();setMessage('Trova tutte le coppie!');startClock()},flipMs);return;
   }
   timeout=setTimeout(tickPreview,Math.min(remaining,180));
  }
  function startPreview(){
   const review=state.previewed;
   stopClock();clearTimeout(timeout);clearPairs();resetCelebration();phase='waiting';showPreview(false);paint();
   setMessage(review?'Ripassa le carte':'Memorizza le carte');
   timeout=setTimeout(()=>{
    if(disposed||document.hidden)return;
    const duration=memoryDifficulty(state.level,state.cards.length/2).previewMs;
    phase='preview';paint();showPreview(true);previewText.textContent=review?'Tempo per ripassare':'Tempo per memorizzare';deadline=Date.now()+duration;
    fill.style.setProperty('--peek-duration',duration+'ms');fill.classList.remove('is-running');void fill.offsetWidth;fill.classList.add('is-running');
    tickPreview();
   },reduced?0:180);
  }
  function sparkle(b){if(!reduced){b.classList.add('is-match-flash');animate(b,[{transform:'scale(1)'},{transform:'scale(.96)',offset:.4},{transform:'scale(1)'}],{duration:420,easing:'ease-out'})}}
  function next(){
   stopClock();clearPairs();resetCelebration();state=newMemory(state.level+1,Math.random,mode,state.cards.length/2);phase='waiting';report();render();setMessage('Livello '+state.level+' · Memorizza le carte');
   grid.dataset.levelTransition='enter';timeout=setTimeout(()=>startPreview(),reduced?0:260);
  }
  function celebrateLevel(){
   // The final pair and the score finish first; the next deck only appears after the celebration.
   timeout=setTimeout(()=>{
    if(disposed||phase!=='complete'||switchBusy)return;
    winTitle.textContent=state.level%50===0?state.level+' livelli completati!':'Livello '+state.level+' completato!';
    winNext.textContent='Prossimo livello: '+(state.level+1);
    win.hidden=false;win.dataset.motion='in';grid.dataset.levelTransition='celebrate';
    timeout=setTimeout(()=>{
     win.dataset.motion='out';grid.dataset.levelTransition='exit';
     timeout=setTimeout(next,reduced?0:260);
    },reduced?650:1100);
   },flipMs);
  }
  function flip(i){
   if(switchBusy||phase!=='play'||state.ended||chosen.includes(i)||state.matched.includes(i)||locked.has(i))return;
   consumeTime();if(mode==='time'&&state.remainingMs<=0){expire();return}
   chosen.push(i);
   if(chosen.length===1){paint();return}
   // Evaluate on the second tap, not on animation completion. Only the two
   // cards being resolved are unavailable; other pairs remain interactive.
   const pair=chosen.slice(),result=memoryMatch(state,...pair);chosen=[];
   if(result==='match'||result==='complete'){
    if(result==='complete'){stopClock();phase='complete'}
    paint();pairLater(()=>pair.forEach(i=>sparkle(grid.children[i])),flipMs);
    setMessage(result==='complete'?'Livello '+state.level+' completato!':'Coppia trovata!');
    if(result==='complete'){report();celebrateLevel()}else persist();
   }else if(result==='miss'){
    pair.forEach(i=>{missed.add(i);locked.add(i)});
    if(state.ended){stopClock();phase='ended'}
    paint();persist();setMessage('Non sono uguali');
    if(!reduced)pairLater(()=>pair.forEach(i=>animate(grid.children[i],[{transform:'translateX(0)'},{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'translateX(0)'}],{duration:270})),flipMs);
    const hold=memoryDifficulty(state.level,state.cards.length/2).missHoldMs;
    pairLater(()=>{
     pair.forEach(i=>missed.delete(i));paint();
     pairLater(()=>{pair.forEach(i=>locked.delete(i));paint()},flipMs);
    },flipMs+hold);
    if(state.ended)timeout=setTimeout(()=>{clearPairs();paint();finish('Tentativi finiti')},flipMs*2+hold);
   }
  }
  resetGame=()=>{stopClock();clearPairs();resetCelebration();state=newMemory(1,Math.random,mode);phase='waiting';report(0,false);render();startPreview()};
  function prepare(){clearPairs();resetCelebration();if(state.matched.length===state.cards.length)state=newMemory(state.level+1,Math.random,mode,state.cards.length/2);phase=state.ended?'ended':'waiting';render();report()}
  function resume(){
   if(state.ended){finish(mode==='time'?'Tempo scaduto':'Tentativi finiti');return}
   if(mode==='time'&&state.remainingMs<=0){expire();return}
   // Re-entering always gives a new peek at the same deck. Matched cards,
   // mistakes, progress and the running time budget are never reset.
   startPreview();
  }
  function switchMode(target){
   if(target===mode||switchBusy||phase==='covering')return;
   switchBusy=true;stopClock();clearTimeout(timeout);clearPairs();persist();paintMode();
   const panel=c.memoryPanel,viewport=c.memoryViewport,forward=target==='time';
   if(viewport&&panel)viewport.style.minHeight=panel.offsetHeight+'px';
   if(panel)panel.dataset.slide=forward?'exit-left':'exit-right';
   switchTimer=setTimeout(()=>{
    if(disposed)return;mode=target;key=mode==='time'?baseKey+'_time':baseKey;
    try{localStorage.setItem(modeKey,mode)}catch(_){}
    saved=loadSaved();state=restore(saved);best=Number.isSafeInteger(saved?.best)?saved.best:0;
    showPreview(false);end.hidden=true;prepare();if(best>0)c.saveBest?.(best,recordKey());
    setMessage(state.previewed?'Ripassa le carte':'Memorizza le carte');
    if(panel)panel.dataset.slide=forward?'enter-right':'enter-left';
    switchTimer=setTimeout(()=>{if(disposed)return;if(panel)delete panel.dataset.slide;if(viewport)viewport.style.minHeight='';switchBusy=false;paint();resume()},reduced?0:260);
   },reduced?0:240);
  }
  prepare();resume();
  function pauseForReturn(){
   stopClock();persist();
   if(switchBusy||state.ended||phase==='complete')return;
   clearTimeout(timeout);clearPairs();resetCelebration();phase='waiting';showPreview(false);paint();
  }
  listen(document,'visibilitychange',()=>{
   if(document.hidden)pauseForReturn();
   else if(!switchBusy&&!state.ended&&phase!=='complete')resume();
  });
  listen(window,'pagehide',pauseForReturn);
  listen(window,'pageshow',event=>{if(event.persisted&&!document.hidden&&!switchBusy&&!state.ended&&phase==='waiting')resume()});
  onCleanup(()=>{stopClock();clearTimeout(switchTimer);clearPairs();persist();modeSwitch.remove()});
 }else if(id==='torre-mici'){
  const {wrap,canvas,g,h}=canvasStage('arc-tower-stage',400);
  const feedback=el('div','arc-tower-feedback');feedback.hidden=true;feedback.setAttribute('aria-hidden','true');wrap.append(feedback);
  canvas.setAttribute('aria-label','Torre tridimensionale: tocca per posare il blocco');canvas.tabIndex=0;
  const resultCard=el('div','arc-tower-result');resultCard.hidden=true;resultCard.setAttribute('role','status');
  const resultLabel=el('span','arc-tower-result-label','Punteggio finale'),resultValue=el('strong','arc-tower-result-score'),recordBadge=el('span','arc-tower-result-record'),countdown=el('span','arc-tower-result-countdown');
  resultCard.append(resultLabel,resultValue,recordBadge,countdown);wrap.append(resultCard);
  const remoteBest=()=>c.getRecord?.(id)||0;
  if(!Number.isSafeInteger(state.recordBefore))state.recordBefore=Math.max(best,remoteBest());
  let started=false,falling=[],pulse=null,growth=null,feedbackTimer=0,ending=null,moveSpeed=towerSpeed(state);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
  const styleKey=baseKey+'_appearance',high=()=>Math.max(best,remoteBest());
  let appearance={};try{appearance=JSON.parse(localStorage.getItem(styleKey)||'{}')||{}}catch(_){}
  let material=towerUnlocked('material',high()).find(o=>o.id===appearance.material)||towerMaterials[0],background=towerUnlocked('background',high()).find(o=>o.id===appearance.background)||towerBackgrounds[0];
  state.begun=!!state.begun||state.score>0||state.ended||state.pos!==(state.dir>0?towerBounds(state).min:towerBounds(state).max);
  const collection=el('section','arc-tower-collection'),collectionRow=el('div','arc-tower-collection-row'),menu=el('div','arc-tower-collection-menu');menu.hidden=true;
  const tabs={};let openKind=null,lastHigh=-1;
  for(const [kind,label] of [['material','Blocchi'],['background','Sfondo']]){
   const tab=button('arc-tower-collection-tab','',()=>{if(!towerCanCustomize(state))return;openKind=openKind===kind?null:kind;refreshCollection()});
   tab.setAttribute('aria-expanded','false');const sample=kind==='material'?el('canvas','arc-tower-sample'):el('span','arc-tower-scene-sample'),info=el('span','arc-tower-tab-info'),title=el('strong','',label),selected=el('span','arc-tower-tab-selected'),next=el('small','arc-tower-tab-next');
   info.append(title,selected,next);tab.append(sample,info,el('span','arc-tower-tab-arrow','›'));collectionRow.append(tab);tabs[kind]={tab,sample,selected,next};
  }
  collection.append(collectionRow,menu);controls.append(collection);
  function paintSample(sample,kind,option){if(kind==='material')towerMaterialPreview(sample,option);else sample.dataset.towerBg=option.id}
  function refreshCollection(){
   const allowed=towerCanCustomize(state),record=high();lastHigh=record;collection.dataset.active=String(!allowed);
   if(!allowed)openKind=null
   for(const kind of ['material','background']){
    const option=kind==='material'?material:background,tab=tabs[kind],next=towerOptions(kind).find(o=>o.at>record);
    paintSample(tab.sample,kind,option);tab.selected.textContent=option.name;tab.next.textContent=!allowed?'Dopo la partita':next?'Prossimo a '+next.at:'Tutti sbloccati';tab.tab.disabled=!allowed;tab.tab.setAttribute('aria-expanded',String(openKind===kind));
   }
   menu.hidden=!openKind;if(!openKind)return;
   const kind=openKind,selected=kind==='material'?material:background;
   menu.replaceChildren();
   const title=el('div','arc-tower-menu-title'),actions=el('div','arc-tower-menu-actions');
   actions.append(el('span','','Record: '+record));
   title.append(el('strong','',kind==='material'?'Materiali dei blocchi':'Sfondi'),actions);menu.append(title);
   const list=el('div','arc-tower-choice-grid');
   for(const option of towerOptions(kind)){
    const locked=option.at>record,choice=button('arc-tower-choice','',()=>{
     if(!towerCanCustomize(state)||option.at>high())return;
     if(kind==='material'){material=option;refreshColors()}else{background=option;applyBackground()}
     appearance={material:material.id,background:background.id};try{localStorage.setItem(styleKey,JSON.stringify(appearance))}catch(_){}
     openKind=null;refreshCollection();draw();
    });
    choice.disabled=locked;choice.setAttribute('aria-pressed',String(selected.id===option.id));choice.dataset.locked=String(locked);
    const sample=kind==='material'?el('canvas','arc-tower-sample'):el('span','arc-tower-scene-sample');paintSample(sample,kind,option);
    const status=el('small','',locked?'🔒 '+option.at+' punti':selected.id===option.id?'✓ Selezionato':'Sbloccato');
    choice.append(sample,el('strong','',option.name),status);list.append(choice);
   }
   menu.append(list);
  }
  function applyBackground(){canvas.dataset.towerBg=background.id}
  applyBackground();
  const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1).match(/../g)[i],16)*t).toString(16).padStart(2,'0')).join('');
  let colors=[];
  function refreshColors(){const tones=material.colors;colors=Array.from({length:tones.length*5},(_,i)=>mix(tones[Math.floor(i/5)],tones[(Math.floor(i/5)+1)%tones.length],i%5/5))}
  refreshColors();
  const colorAt=layer=>layer===0&&material.id==='classic'?'#B7A1CA':colors[Math.max(0,layer-1)%colors.length];
  const cameraTarget=()=>{const p=state.stack.at(-1),zoom=Math.min(1,towerSize/Math.max(p.w,p.d)),top=state.stack.length*towerHeight;return {x:p.x+p.w/2,z:p.z+p.d/2,y:Math.max(0,top-145/(.95*zoom)),zoom}};
  let camera=cameraTarget(),cameraVelocity={x:0,z:0,y:0,zoom:0};
  const cameraKeys=['x','z','y','zoom'];
  function followCamera(dt){
   const target=cameraTarget(),omega=2/320,decay=Math.exp(-omega*dt);let moving=false;
   for(const k of cameraKeys){
    const d=camera[k]-target[k],v=cameraVelocity[k],step=(v+omega*d)*dt;
    if(reduced||(Math.abs(d)<.0005&&Math.abs(v)<.00001)){camera[k]=target[k];cameraVelocity[k]=0}
    else{camera[k]=target[k]+(d+step)*decay;cameraVelocity[k]=(v-omega*step)*decay;moving=true}
   }
   return moving;
  }
  function project(v){const x=v[0]-camera.x,y=v[1]-camera.y,z=v[2]-camera.z,k=camera.zoom;return [160+(x-z)*.82*k,292+((x+z)*.42-y*.95)*k]}
  // Orthographic 3D camera: transform rotating solid cuboids, cull back faces,
  // then depth-sort visible faces. No external 3D engine is required.
  const sides=[
   {indices:[0,1,2,3],n:[0,-1,0]},
   {indices:[4,5,6,7],n:[0,1,0]},
   {indices:[0,3,7,4],n:[-1,0,0]},
   {indices:[1,2,6,5],n:[1,0,0]},
   {indices:[0,1,5,4],n:[0,0,-1]},
   {indices:[3,2,6,7],n:[0,0,1]}
  ];
  const depth=v=>v[0]+v[1]*.884+v[2];
  const faceColors=new Map();
  function faceColor(tone,light,rotating){const amount=-.22+light*.43;if(rotating)return shade(tone,amount);const key=tone+':'+light;if(!faceColors.has(key))faceColors.set(key,shade(tone,amount));return faceColors.get(key)}
  function cuboid(faces,p,y,tone,rotation){
   const hw=p.w/2,hd=p.d/2,hh=towerHeight/2,cx=p.x+hw,cz=p.z+hd,cy=y+hh;
   const [rx,ry,rz]=rotation||[0,0,0],sx=Math.sin(rx),cxr=Math.cos(rx),sy=Math.sin(ry),cyr=Math.cos(ry),sz=Math.sin(rz),czr=Math.cos(rz);
   const rotate=v=>{if(!rotation)return v;let [x,y,z]=v;[y,z]=[y*cxr-z*sx,y*sx+z*cxr];[x,z]=[x*cyr+z*sy,-x*sy+z*cyr];[x,y]=[x*czr-y*sz,x*sz+y*czr];return [x,y,z]};
   const verts=[[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd],[-hw,hh,-hd],[hw,hh,-hd],[hw,hh,hd],[-hw,hh,hd]].map(v=>{const t=rotate(v);return [t[0]+cx,t[1]+cy,t[2]+cz]});
   for(const face of sides){const n=rotate(face.n);if(depth(n)<=.0001)continue;const world=face.indices.map(i=>verts[i]),points=world.map(project),light=Math.max(0,n[1]*.94+n[2]*.36-n[0]*.15),fill=faceColor(tone,light,rotation);faces.push({points,fill,depth:world.reduce((sum,v)=>sum+depth(v),0)/4,top:face.n[1]===1,u:Math.hypot(...world[1].map((x,i)=>x-world[0][i])),v:Math.hypot(...world[3].map((x,i)=>x-world[0][i]))})}
  }
  function polygon(points){g.beginPath();points.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath()}
  function draw(){
   g.clearRect(0,0,320,h);
   const base=state.stack[0],ground=project([base.x+base.w/2,-1,base.z+base.d/2]),r=Math.max(12,(base.w+base.d)*.43*camera.zoom);
   if(ground[1]<h+100){g.save();g.fillStyle='#45243a16';g.beginPath();g.ellipse(ground[0],ground[1]+9,r,r*.44,0,0,Math.PI*2);g.fill();g.restore()}
   function drawFaces(faces){faces.sort((a,b)=>a.depth-b.depth);for(const f of faces){if(f.points.every(p=>p[1]<-2)||f.points.every(p=>p[1]>h+2))continue;towerPaintFace(g,f,material.id)}}
   // Draw the far fragments, the solid tower from bottom to top, then the
   // near fragments. Sorting centroids across touching layers can otherwise
   // draw a lower top face through the next block.
   const far=[],near=[],first=ending?0:Math.max(0,state.stack.length-Math.ceil(460/(towerHeight*.95*camera.zoom))-3);
   for(const p of falling)cuboid(p.side<0?far:near,p,p.y,colorAt(p.layer),[p.rx,p.ry,p.rz]);
   drawFaces(far);
   for(let layer=first;layer<state.stack.length;layer++){
    let p=state.stack[layer];
    if(growth&&growth.layer===layer){const t=1-(1-Math.min(1,growth.age/190))**3,old=growth.from;p={x:old.x+(p.x-old.x)*t,z:old.z+(p.z-old.z)*t,w:old.w+(p.w-old.w)*t,d:old.d+(p.d-old.d)*t}}
    const faces=[];cuboid(faces,p,layer*towerHeight,colorAt(layer));drawFaces(faces)
   }
   if(!state.ended){const faces=[];cuboid(faces,towerMoving(state),state.stack.length*towerHeight,colorAt(state.stack.length));drawFaces(faces)}
   drawFaces(near);
   if(pulse){
    const t=Math.min(1,pulse.age/620),p=pulse.row,expand=(3+t*18)/camera.zoom,y=(pulse.layer+1)*towerHeight+.3,points=[[p.x-expand,y,p.z-expand],[p.x+p.w+expand,y,p.z-expand],[p.x+p.w+expand,y,p.z+p.d+expand],[p.x-expand,y,p.z+p.d+expand]].map(project);
    g.save();g.globalAlpha=(1-t)*.9;g.strokeStyle=pulse.grew?'#ffcd58':'#fff';g.lineWidth=pulse.grew?2.8:2.1;g.shadowColor=pulse.grew?'#ffc653':'#fff';g.shadowBlur=7;polygon(points);g.stroke();g.restore();
   }
  }
  function addFall(fragment){
   if(!fragment||fragment.w<=.01||fragment.d<=.01)return;
   const {axis,side}=fragment,k=Math.max(1,Math.max(fragment.w,fragment.d)/towerSize);
   falling.push({...fragment,y:fragment.layer*towerHeight,vy:-.012*k,vx:axis==='x'?side*.055*k:0,vz:axis==='z'?side*.055*k:0,rx:0,ry:0,rz:0,age:0});
  }
  function clearFeedback(){clearTimeout(feedbackTimer);feedback.hidden=true;feedback.classList.remove('is-active')}
  function showPerfect(result){
   clearFeedback();feedback.textContent='Perfetto ×'+result.streak+(result.grew?' · + spazio':'');feedback.dataset.grow=String(result.grew);feedback.hidden=false;
   void feedback.offsetWidth;feedback.classList.add('is-active');feedbackTimer=setTimeout(clearFeedback,820);
   if(!reduced){pulse={row:result.row,layer:result.layer,grew:result.grew,age:0};if(result.grew)growth={layer:result.layer,from:result.from,age:0}}
  }
  function guide(){setHint('Perfetti di fila: '+state.streak+(state.streak>=10?' · Crescita attiva':' / 10'))}
  function press(){
   if(state.ended)return;
   if(!started){started=true;state.begun=true;refreshCollection();persist();setMessage('Tocca quando i blocchi sono allineati.');return}
   const knownBest=remoteBest();if(knownBest>state.score)state.recordBefore=Math.max(state.recordBefore,knownBest);
   const result=towerDrop(state);if(!result)return;
   addFall(result.fragment);guide();
   if(result.placed){
    report();
    if(result.perfect){showPerfect(result);setMessage(result.grew?'Perfetto! Piattaforma più grande.':'Perfetto!')}
    else{clearFeedback();pulse=null;growth=null;setMessage('Serie interrotta. Continua!')}
   }else{beginEnding()}
   draw();
  }
  listen(canvas,'pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();press()},{passive:false});
  listen(window,'keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.target?.closest?.('button')){e.preventDefault();press()}});
  listen(document,'visibilitychange',()=>{if(document.hidden&&!state.ended){started=false;persist();setMessage(state.begun?'Tocca per riprendere.':'Tocca per iniziare.')}});
  function showResult(){
   if(disposed)return;
   const record=Math.max(best,remoteBest()),isRecord=state.score>0&&state.score>state.recordBefore&&state.score>=record;
   resultValue.textContent=state.score.toLocaleString('it-IT');recordBadge.textContent=isRecord?'✦ Nuovo record!':'Record: '+record.toLocaleString('it-IT');
   resultCard.dataset.record=String(isRecord);resultCard.hidden=false;
   const deadline=Date.now()+3000;
   function tick(){
    if(disposed)return;
    const remaining=deadline-Date.now();
    if(remaining<=0){resetGame();return}
    countdown.textContent='Nuova partita tra '+Math.ceil(remaining/1000)+' s';
    timeout=setTimeout(tick,Math.min(remaining,remaining%1000||1000));
   }
   tick();
  }
  function beginEnding(){
   started=false;clearFeedback();pulse=null;growth=null;persist();setMessage('Partita terminata');
   ending={from:{...camera},target:towerOverview(state),elapsed:0,done:false};
   if(reduced){camera={...ending.target};ending.done=true;showResult()}
  }
  resetGame=()=>{
   clearTimeout(timeout);clearFeedback();resultCard.hidden=true;ending=null;state=newTower();state.recordBefore=Math.max(best,remoteBest());started=false;falling=[];pulse=null;growth=null;moveSpeed=towerSpeed(state);
   camera=cameraTarget();cameraVelocity={x:0,z:0,y:0,zoom:0};report(0,false);setMessage('Tocca per iniziare.');guide();refreshCollection();draw()
  };
  loop(dt=>{
   if(towerCanCustomize(state)&&lastHigh!==high()){
    const preferredMaterial=towerUnlocked('material',high()).find(o=>o.id===appearance.material),preferredBackground=towerUnlocked('background',high()).find(o=>o.id===appearance.background);
    if(preferredMaterial&&preferredMaterial!==material){material=preferredMaterial;refreshColors();draw()}
    if(preferredBackground&&preferredBackground!==background){background=preferredBackground;applyBackground()}
    refreshCollection();
   }
   const hadEffects=falling.length||pulse||growth;
   if(started&&!state.ended){moveSpeed+=(towerSpeed(state)-moveSpeed)*(1-Math.exp(-dt/240));towerAdvance(state,dt,moveSpeed)}
   for(const p of falling){p.age+=dt;p.vy-=.00058*dt/camera.zoom;p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.rx+=(p.axis==='z'?p.side*.004:.0014)*dt;p.rz+=(p.axis==='x'?-p.side*.004:.0013)*dt;p.ry+=p.side*.0012*dt}
   falling=falling.filter(p=>p.age<1550&&project([p.x+p.w/2,p.y,p.z+p.d/2])[1]<h+140);
   if(pulse&&(pulse.age+=dt)>=620)pulse=null;if(growth&&(growth.age+=dt)>=190)growth=null;
   let movingCamera=false;
   if(ending){
    if(!ending.done){
     ending.elapsed+=dt;const t=Math.min(1,Math.max(0,(ending.elapsed-100)/1150)),ease=t*t*(3-2*t);
     for(const k of cameraKeys)camera[k]=ending.from[k]+(ending.target[k]-ending.from[k])*ease;
     movingCamera=true;
     if(t>=1){ending.done=true;showResult()}
    }
   }else movingCamera=followCamera(dt);
   if(started||hadEffects||movingCamera)draw();
  });
  onCleanup(clearFeedback);report();guide();refreshCollection();setMessage(state.begun?'Tocca per riprendere.':'Tocca per iniziare.');if(state.ended)beginEnding();draw();
 }else if(id==='serpente-mici'){
  const {wrap,canvas,g}=canvasStage('arc-snake-stage',320),cell=320/N;
  canvas.setAttribute('aria-label','Serpente: scorri per cambiare direzione');canvas.tabIndex=0;
  let started=false,elapsed=0,travel=state.dir,queue=[],gesture=null,age=0,fruitAge=240,lickAt=1600,lick=0,eatFlash=null,frozen=0;
  const delay=()=>Math.max(72,215-state.score*4);let segmentMs=delay();
  const angles={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2};
  const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const styleKey=baseKey+'_appearance',high=()=>Math.max(best,c.getRecord?.(id)||0),dialog=wrap.closest('dialog');
  let appearance={};try{appearance=JSON.parse(localStorage.getItem(styleKey)||'{}')||{}}catch(_){}
  let skin=snakeUnlocked('skin',high()).find(o=>o.id===appearance.skin)||snakeSkins[0],scene=snakeUnlocked('scene',high()).find(o=>o.id===appearance.scene)||snakeScenes[0],foodMode=snakeUnlocked('food',high()).find(o=>o.id===appearance.food)||snakeFoods[0];
  state.begun=!!state.begun||state.score>0||state.ended||state.dir!=='right'||state.body[0].x!==6||state.body[0].y!==7;
  if(!snakeFoods.some(o=>o.id===state.foodKind&&o.at<=high())||foodMode.id!=='mix')state.foodKind=snakeChooseFood(foodMode.id,high());
  const grass=document.createElement('canvas');grass.width=grass.height=640;const gr=grass.getContext('2d');gr.scale(2,2);
  function paintBoard(){snakeScenePaint(gr,scene,320)}
  paintBoard();
  const fruitSprite=realFruitSprite;
  const collection=el('section','arc-tower-collection arc-snake-collection'),collectionRow=el('div','arc-tower-collection-row'),menu=el('div','arc-tower-collection-menu');menu.hidden=true;
  const tabs={};let openKind=null,lastHigh=-1;
  const SNAKE_PREVIEW_ENABLED=true; // Temporary visual QA only, not a reward unlock.
  let testing=false;
  const previewChoices={skin:null,scene:null,food:null};
  const chooseRoundFood=(record=high())=>snakeChooseFood(foodMode.id,testing?Infinity:record);
  function togglePreview(){
   if(!snakeCanCustomize(state))return;
   testing=!testing;
   if(!testing){
    previewChoices.skin=previewChoices.scene=previewChoices.food=null;
    skin=snakeUnlocked('skin',high()).find(o=>o.id===appearance.skin)||snakeSkins[0];
    scene=snakeUnlocked('scene',high()).find(o=>o.id===appearance.scene)||snakeScenes[0];
    foodMode=snakeUnlocked('food',high()).find(o=>o.id===appearance.food)||snakeFoods[0];paintBoard();
   }
   state.foodKind=chooseRoundFood();fruitAge=240;persist();refreshCollection();draw();
  }
  for(const [kind,label] of [['skin','Serpente'],['scene','Sfondo'],['food','Frutto']]){
   const tab=button('arc-tower-collection-tab','',()=>{if(!snakeCanCustomize(state))return;openKind=openKind===kind?null:kind;refreshCollection()});
   tab.setAttribute('aria-expanded','false');const sample=el('canvas','arc-snake-choice-sample'),info=el('span','arc-tower-tab-info'),title=el('strong','',label),selected=el('span','arc-tower-tab-selected'),next=el('small','arc-tower-tab-next');
   info.append(title,selected,next);tab.append(sample,info);collectionRow.append(tab);tabs[kind]={tab,sample,selected,next};
  }
  collection.append(collectionRow,menu);controls.append(collection);
  function selectedOption(kind){return kind==='skin'?skin:kind==='scene'?scene:foodMode}
  function paintSample(cv,kind,option){
   cv.width=112;cv.height=70;const q=cv.getContext('2d');
   if(kind==='skin')snakePaintCreature(q,[[87,25],[63,25],[42,25],[42,46],[20,46]],19,option,0,110,false);
   else if(kind==='scene'){q.save();q.scale(1.6,1);snakeScenePaint(q,option,70);q.restore()}
   else if(option.id==='mix'){for(const [j,id] of ['apple','strawberry','orange'].entries())q.drawImage(fruitSprite(id),7+j*27,12+(j%2)*10,43,43)}
   else q.drawImage(fruitSprite(option.id),23,2,66,66);
  }
  function refreshCollection(){
   const allowed=snakeCanCustomize(state),record=high();lastHigh=record;if(!allowed)openKind=null;
   if(dialog)dialog.dataset.snakeGesture=openKind?'menu':'play';
   for(const kind of ['skin','scene','food']){
    const option=selectedOption(kind),t=tabs[kind],next=snakeOptions(kind).filter(o=>o.at>record).sort((a,b)=>a.at-b.at)[0];
    paintSample(t.sample,kind,option);t.selected.textContent=option.name;t.next.textContent=previewChoices[kind]||(kind==='food'&&testing&&option.id==='mix')?'In prova':!allowed?'Dopo la partita':next?'A '+next.at:'Completo';t.tab.disabled=!allowed;t.tab.setAttribute('aria-expanded',String(openKind===kind));
   }
   menu.hidden=!openKind;if(!openKind)return;
   const kind=openKind,selected=selectedOption(kind),title=el('div','arc-tower-menu-title'),list=el('div','arc-tower-choice-grid');
   const actions=el('div','arc-tower-menu-actions');actions.append(el('span','','Record: '+record));
   if(SNAKE_PREVIEW_ENABLED){
    const tryButton=button('arc-skin-open arc-snake-try',testing?'Fine prova':'Prova',togglePreview);tryButton.setAttribute('aria-pressed',String(testing));actions.append(tryButton);
   }
   title.append(el('strong','',kind==='skin'?'Stili del serpente':kind==='scene'?'Sfondi':'Frutti'),actions);menu.replaceChildren(title,list);
   for(const option of snakeOptions(kind)){
    const locked=option.at>record,choice=button('arc-tower-choice','',()=>{
     if(!snakeCanCustomize(state)||(option.at>high()&&!testing))return;
     if(kind==='skin')skin=option;else if(kind==='scene'){scene=option;paintBoard()}else{foodMode=option;state.foodKind=chooseRoundFood();fruitAge=240;persist()}
     if(option.at>high()){previewChoices[kind]=option.id}
     else{previewChoices[kind]=null;appearance={...appearance,[kind]:option.id};try{localStorage.setItem(styleKey,JSON.stringify(appearance))}catch(_){}}
     openKind=null;refreshCollection();draw();
    });
    choice.disabled=locked&&!testing;choice.setAttribute('aria-pressed',String(selected.id===option.id));const sample=el('canvas','arc-snake-choice-sample');paintSample(sample,kind,option);
    choice.append(sample,el('strong','',option.name),el('small','',locked?(option.id===selected.id?'✓ In prova':testing?'Prova · '+option.at:'🔒 '+option.at):option.id===selected.id?'✓ Selezionato':'Sbloccato'));list.append(choice);
   }
  }
  onCleanup(()=>{if(dialog)delete dialog.dataset.snakeGesture});
  function draw(){
   g.clearRect(0,0,320,320);g.drawImage(grass,0,0,320,320);
   if(state.food){
    const x=(state.food.x+.5)*cell,y=(state.food.y+.5)*cell,spawn=fruitAge>=230?1:.72+.28*(1-(1-fruitAge/230)**3),size=cell*1.14*spawn;
    g.fillStyle='#3b653737';g.beginPath();g.ellipse(x,y+cell*.28,cell*.31,cell*.13,0,0,Math.PI*2);g.fill();g.drawImage(fruitSprite(state.foodKind||'apple'),x-size/2,y-size/2,size,size);
   }
   const t=state.ended?frozen:started?clamp(elapsed/segmentMs,0,1):0,points=snakeTrace(state,travel,t).map(p=>[(p.x+.5)*cell,(p.y+.5)*cell]);
   const a=angles[state.dir],b=angles[travel],turnProgress=started?Math.min(1,t/.42):0,angle=a+angleDelta(a,b)*(turnProgress*turnProgress*(3-2*turnProgress));
   snakePaintCreature(g,points,cell,skin,angle,state.ended?0:lick,age%4400>4290);
   if(eatFlash){const p=eatFlash.age/400;g.save();g.globalAlpha=Math.max(0,1-p);g.fillStyle='#fff4a8';for(let i=0;i<7;i++){const a=i*Math.PI*2/7,r=6+14*p;g.beginPath();g.arc(eatFlash.x+Math.cos(a)*r,eatFlash.y+Math.sin(a)*r,1.7*(1-p)+.5,0,Math.PI*2);g.fill()}g.restore()}
  }
  function turn(dir){
   if(state.ended||!dirs[dir])return;
   if(!started){const [x,y]=dirs[state.dir],[dx,dy]=dirs[dir];if(x===-dx&&y===-dy)return;started=true;state.begun=true;elapsed=0;queue=[];travel=dir;segmentMs=delay();refreshCollection();persist();setMessage('Scorri per cambiare direzione.');draw();return}
   // A turn is accepted as soon as a swipe crosses the threshold, and the next
   // grid junction consumes it. Two fast consecutive turns are buffered.
   if(elapsed<segmentMs*.045&&!queue.length&&dir!==travel){const [x,y]=dirs[state.dir],[dx,dy]=dirs[dir];if(!(x===-dx&&y===-dy)){travel=dir;return}}
   snakeQueueTurn(queue,travel,dir);
  }
  function swipe(e){
   if(!gesture||gesture.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,threshold=Math.max(7,Math.min(11,canvas.clientWidth/N*.4));
   if(Math.max(Math.abs(dx),Math.abs(dy))<threshold)return;
   const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
   if(dir!==gesture.last){turn(dir);gesture.last=dir}
   gesture.x=e.clientX;gesture.y=e.clientY;
  }
  // The playing dialog and its backdrop form one continuous input surface.
  // Pointer capture preserves swipes even if the finger leaves the canvas.
  const inputSurface=dialog||canvas;
  listen(document,'pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||state.ended||openKind||e.target?.closest?.('button,a,input,select,textarea,summary,[role="button"]'))return;
   if(dialog&&!dialog.open)return;
   e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:null};
   try{inputSurface.setPointerCapture(e.pointerId)}catch(_){}
  },{capture:true,passive:false});
  listen(document,'pointermove',e=>{if(gesture?.id!==e.pointerId)return;e.preventDefault();swipe(e)},{capture:true,passive:false});
  listen(document,'pointerup',e=>{if(gesture?.id!==e.pointerId)return;e.preventDefault();swipe(e);gesture=null},{capture:true,passive:false});
  listen(document,'pointercancel',e=>{if(gesture?.id===e.pointerId)gesture=null},true);
  listen(inputSurface,'lostpointercapture',()=>{gesture=null});
  listen(window,'keydown',e=>{const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(dir){e.preventDefault();turn(dir)}});
  function pause(){if(state.ended)return;started=false;elapsed=0;travel=state.dir;queue=[];gesture=null;persist();setMessage('Scorri per riprendere.');draw()}
  listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
  resetGame=()=>{state=newSnake();state.foodKind=chooseRoundFood();started=false;elapsed=0;travel=state.dir;queue=[];gesture=null;frozen=0;fruitAge=240;eatFlash=null;segmentMs=delay();refreshCollection();draw();report(state.body.length,false);setMessage('Scorri per iniziare.');setHint('Raccogli il cibo ed evita le pareti.')};
  loop(dt=>{
   if(snakeCanCustomize(state)&&lastHigh!==high()){
    const savedSkin=snakeUnlocked('skin',high()).find(o=>o.id===appearance.skin),savedScene=snakeUnlocked('scene',high()).find(o=>o.id===appearance.scene),savedFood=snakeUnlocked('food',high()).find(o=>o.id===appearance.food);
    if(!previewChoices.skin&&savedSkin)skin=savedSkin;if(!previewChoices.scene&&savedScene&&savedScene!==scene){scene=savedScene;paintBoard()}
    if(!previewChoices.food&&savedFood&&savedFood!==foodMode){foodMode=savedFood;state.foodKind=chooseRoundFood();persist()}
    refreshCollection();draw();
   }
   if(state.ended)return;
   const wasLicking=lick>0,wasBlinking=age%4400>4290,wasFlash=!!eatFlash;age+=dt;fruitAge+=dt;
   if(age>=lickAt){lick=245;lickAt=age+1900+Math.random()*2500}
   lick=Math.max(0,lick-dt);if(eatFlash&&(eatFlash.age+=dt)>=400)eatFlash=null;
   if(started){
    elapsed+=dt;
    while(elapsed>=segmentMs&&!state.ended){
     elapsed-=segmentMs;const previous=state.score,food=state.food;state.next=travel;snakeStep(state);
     if(state.score!==previous){state.foodKind=chooseRoundFood(Math.max(high(),state.body.length));fruitAge=0;eatFlash=food?{x:(food.x+.5)*cell,y:(food.y+.5)*cell,age:0}:null;lick=245;report(state.body.length);setHint('Lunghezza: '+state.body.length)}else persist();
     if(state.ended){frozen=state.score!==previous?0:.88;started=false;draw();finish('Partita terminata');return}
     travel=queue.shift()||state.dir;segmentMs=delay();
    }
   }
   if(started||wasLicking||lick>0||wasBlinking||age%4400>4290||wasFlash||eatFlash)draw();
  });
  report(state.body.length,state.score>0);refreshCollection();draw();setMessage(state.begun?'Scorri per riprendere.':'Scorri per iniziare.');setHint('Lunghezza: '+state.body.length);if(state.ended)finish('Partita terminata');
 }else if(id==='frutti-mici'){
  const {wrap,canvas,g,h}=canvasStage('arc-fruit-stage',380),fixed=1000/120;
  canvas.setAttribute('aria-label','Fusione dei frutti: trascina per mirare e rilascia per far cadere il frutto');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
  let aim=160,acc=0,lastSave=0,previous=new WeakMap(),effects=[],discoverQueue=[],bannerAge=0,showing=false,endShown=false;
  state.cool=Number.isFinite(state.cool)?Math.max(0,state.cool):0;state.overflow=Number.isFinite(state.overflow)?Math.max(0,state.overflow):0;
  const foundKey=baseKey+'_discovered';let found=new Set();
  try{const values=JSON.parse(localStorage.getItem(foundKey)||'[]');if(Array.isArray(values))found=new Set(values.filter(n=>Number.isInteger(n)&&n>0&&n<fruitKinds.length))}catch(_){}
  // Large fruits in a legacy saved round were necessarily crafted already.
  for(const p of state.balls)if(p.kind>=4)found.add(p.kind);
  const saveFound=()=>{try{localStorage.setItem(foundKey,JSON.stringify([...found]))}catch(_){}};
  saveFound();
  hint.classList.add('arc-fruit-hint');
  const next=el('canvas','arc-fruit-next-art'),nextLabel=el('span','arc-fruit-next-label'),progress=el('span','arc-fruit-discovered');
  next.width=next.height=76;hint.replaceChildren(next,nextLabel,progress);
  const banner=el('div','arc-fruit-discovery');banner.hidden=true;banner.setAttribute('role','status');
  const bannerArt=el('canvas','arc-fruit-discovery-art'),bannerCopy=el('div','arc-fruit-discovery-copy'),bannerTitle=el('span','','Nuovo frutto!'),bannerName=el('strong','');bannerArt.width=bannerArt.height=108;bannerCopy.append(bannerTitle,bannerName);banner.append(bannerArt,bannerCopy);wrap.append(banner);
  function paintIcon(c,kind){const q=c.getContext('2d');q.clearRect(0,0,c.width,c.height);fruitDrawSprite(q,kind,c.width/2,c.height/2,c.width*.40)}
  function guide(){paintIcon(next,state.queued);nextLabel.textContent='Prossimo: '+fruitNames[state.queued];progress.textContent=found.size+'/10 scoperte'}
  function showNextDiscovery(){
   if(!discoverQueue.length){banner.hidden=true;showing=false;return}
   const kind=discoverQueue.shift();banner.hidden=false;showing=true;bannerAge=0;paintIcon(bannerArt,kind);bannerName.textContent=fruitNames[kind];banner.classList.remove('is-active');void banner.offsetWidth;banner.classList.add('is-active');
  }
  function merged(event){
   const fresh=!found.has(event.kind);
   if(fresh){found.add(event.kind);saveFound();guide();discoverQueue.push(event.kind);if(!showing)showNextDiscovery()}
   const effect={...event,age:0,fresh,particles:[]},count=reduced?0:fresh?22:12;
   for(let i=0;i<count;i++){const a=i/count*Math.PI*2+Math.random()*.23,speed=(.045+Math.random()*.075)*(fresh?1.4:1);effect.particles.push({a,speed,size:1.6+Math.random()*2.2})}
   effects.push(effect);if(effects.length>20)effects.shift().age=1000;
  }
  function drawEffect(e){
   const t=e.age/(e.fresh?780:540),r=radii[e.kind];
   if(t>=1)return;
   g.save();
   const ring=Math.min(1,e.age/390);
   if(ring<1){
    g.globalAlpha=(1-ring)*.8;g.strokeStyle=e.fresh?'#fff08c':'#fff9e8';g.lineWidth=e.fresh?3.5:2.1;g.beginPath();g.arc(e.x,e.y,r*(.66+.85*ring)+7,0,Math.PI*2);g.stroke();
    if(e.fresh){g.strokeStyle=fruitColors[e.kind];g.lineWidth=1.5;g.beginPath();g.arc(e.x,e.y,r*(.55+1.15*ring)+10,0,Math.PI*2);g.stroke()}
   }
   for(let i=0;i<e.particles.length;i++){
    const p=e.particles[i],age=e.age,x=e.x+Math.cos(p.a)*p.speed*age,y=e.y+Math.sin(p.a)*p.speed*age+.00014*age*age;
    g.globalAlpha=(1-t)*.95;g.fillStyle=i%3===0?'#fff7b2':i%3===1?fruitColors[e.kind]:'#fff';
    g.save();g.translate(x,y);g.beginPath();if(e.fresh&&i%3===0)g.rect(-p.size*.5,-p.size*.5,p.size,p.size);else g.arc(0,0,p.size*(1-t*.55),0,Math.PI*2);g.fill();g.restore();
   }
   g.restore();
   g.save();g.globalAlpha=Math.min(1,t*8)*(1-t);g.font='800 '+(e.fresh?17:14)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.5;g.strokeStyle='#fff9f3';g.fillStyle='#be456f';const y=Math.max(77,e.y-r*.45-35*t);g.strokeText('+'+e.points,e.x,y);g.fillText('+'+e.points,e.x,y);g.restore();
  }
  function draw(){
   g.clearRect(0,0,320,h);
   const full=Math.min(1,state.overflow/100);
   g.fillStyle=full>0?'rgba(246,80,104,'+(.03+full*.14)+')':'#fff7ed38';g.fillRect(0,0,320,65);
   g.setLineDash([6,5]);g.strokeStyle=full>0?'#ee365b':'#e17e9f9e';g.lineWidth=1.5+full;g.beginPath();g.moveTo(0,65);g.lineTo(320,65);g.stroke();g.setLineDash([]);
   if(!state.ended){
    const {x,y}=fruitAim(state.next,aim);
    g.strokeStyle='#d54f7c42';g.lineWidth=1.15;g.setLineDash([3,5]);g.beginPath();g.moveTo(x,Math.max(32,y+fruitBounds[state.next][3]));g.lineTo(x,380);g.stroke();g.setLineDash([]);
   }
   const t=state.ended?1:Math.min(1,acc/fixed),rendered=[];
   for(const p of state.balls){
    const old=previous.get(p)||p,x=old.x+(p.x-old.x)*t,y=old.y+(p.y-old.y)*t,r=radii[p.kind];
    rendered.push({kind:p.kind,x,y,r});
    // The floor shadow stays beneath the actual tangent point, not the sprite center.
    const gap=h-(y+fruitBounds[p.kind][3]);
    if(gap<r*.8){g.save();g.globalAlpha=Math.max(0,1-gap/(r*.8));g.fillStyle='#5e38594d';g.beginPath();g.ellipse(x,h-1,Math.max(3,r*.63),Math.max(1,r*.07),0,0,Math.PI*2);g.fill();g.restore()}
   }
   for(const p of rendered)fruitDrawSprite(g,p.kind,p.x,p.y,p.r);
   for(const e of effects)drawEffect(e);
   if(!state.ended){const r=radii[state.next],{x,y}=fruitAim(state.next,aim);fruitDrawSprite(g,state.next,x,y,r,1,0,state.cool>0?.36:1)}
  }
  // Pointer movement is rendered immediately; the fixed-step simulation is
  // independent of touch events and screen refresh rate.
  pointer(canvas,e=>{aim=xAt(e,canvas);if(fruitDrop(state,aim)){guide();persist()}draw()},e=>{aim=xAt(e,canvas);draw()});
  resetGame=()=>{state=newFruit();acc=0;previous=new WeakMap();effects=[];discoverQueue=[];showing=false;banner.hidden=true;endShown=false;report(0,false);guide();draw();setMessage('Trascina per mirare e rilascia per far cadere il frutto.')};
  loop((dt,now)=>{
   if(!state.ended){
    acc+=dt;const previousScore=state.score;
    while(acc>=fixed&&!state.ended){
     for(const p of state.balls)previous.set(p,{x:p.x,y:p.y});
     fruitStep(state,.5,merged);acc-=fixed;
    }
    if(state.score!==previousScore)report();
    if(now-lastSave>1000){lastSave=now;persist()}
   }
   for(const e of effects)e.age+=dt;effects=effects.filter(e=>e.age<(e.fresh?780:540));
   if(showing&&(bannerAge+=dt)>1700)showNextDiscovery();
   draw();
   if(state.ended&&!endShown){endShown=true;finish('Contenitore pieno')}
  });
  draw();report();guide();setMessage('Tocca o trascina e rilascia per far cadere il frutto.');if(state.ended){endShown=true;finish('Contenitore pieno')}
 }else if(id==='colori-mici'){
  const box=stage('arc-colors-stage'),grid=el('div','arc-tube-grid');box.insertBefore(grid,end);let selected=-1,locked=false,history=[];
  function draw(){grid.replaceChildren();state.tubes.forEach((t,i)=>{const b=button('arc-tube','',()=>choose(i));b.classList.toggle('is-selected',selected===i);b.setAttribute('aria-label','Provetta '+(i+1)+', '+t.length+' su 4');const liquid=el('span','arc-tube-liquid');for(const v of t){const layer=el('span','arc-liquid-layer');layer.style.background=palette[v];liquid.append(layer)}b.append(liquid);grid.append(b)});setHint('Livello '+state.level+' · Mosse '+state.moves)}
  function next(){state=newColors(state.level+1);selected=-1;locked=false;history=[];report();draw();setMessage('Raggruppa i colori.')}
  function choose(i){if(locked)return;if(selected<0){if(state.tubes[i].length)selected=i;draw();return}if(selected===i){selected=-1;draw();return}const snapshot=state.tubes.map(t=>t.slice());if(colorsMove(state,selected,i)){history.push(snapshot);if(history.length>60)history.shift();selected=-1;draw();animate(grid.children[i],[{transform:'translateY(-5px)'},{transform:'translateY(0)'}],{duration:230});persist();if(colorsSolved(state)){state.score=state.level;locked=true;report();setMessage('Livello completato!');timeout=setTimeout(next,850)}}else{selected=state.tubes[i].length?i:-1;draw();setMessage('Puoi versare solo sullo stesso colore o in una provetta vuota.')}}
  const actions=el('div','arc-extra-actions');actions.append(button('arc-secondary','↶ Annulla',()=>{if(locked||!history.length)return;state.tubes=history.pop();state.moves=Math.max(0,state.moves-1);selected=-1;draw();persist()}),button('arc-secondary','Riprova livello',()=>{if(locked)return;state.tubes=state.initial.map(t=>t.slice());state.moves=0;history=[];selected=-1;draw();persist()}));controls.append(actions);
  if(colorsSolved(state))state=newColors(state.level+1);draw();report();setMessage('Tocca una provetta e poi quella in cui vuoi versare.');
 }
 onCleanup(()=>{disposed=true;clearTimeout(timeout);cancelAnimationFrame(frame);persist()});
}
return {ids,mount,snakeWidgetPreview,fruitWidgetPreview,...rules};
});

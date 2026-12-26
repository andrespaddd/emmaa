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

const cachedSnakeApples=new Map();
function snakeAppleSprite(quality=1){
 if(cachedSnakeApples.has(quality))return cachedSnakeApples.get(quality);
 const apple=document.createElement('canvas');apple.width=apple.height=120*quality;const ag=apple.getContext('2d');ag.scale(quality,quality);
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
 cachedSnakeApples.set(quality,apple);return apple;
}
const fruitSprites=new Map();
  function realFruitSprite(kind,quality=1){
   if(kind==='apple')return snakeAppleSprite(quality);
   const cacheKey=kind+'_'+quality;if(fruitSprites.has(cacheKey))return fruitSprites.get(cacheKey);
   const cv=document.createElement('canvas');cv.width=cv.height=120*quality;const q=cv.getContext('2d');q.scale(quality,quality);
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
   fruitSprites.set(cacheKey,cv);return cv;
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
// Original illustrated fusion sets. Shapes are expressed in the same 120px
// canvas coordinates as their collision polygons, so rotation stays aligned.
// Keep the original atlas stride and saved kind IDs across versions.
const finalLevel=9;
const fusionModes=[
 {id:'fruit',label:'Frutti',record:'frutti-mici',icon:'🍓',colors:['#fff0c8','#f56f91','#e85272'],names:['Ciliegia','Mirtillo','Fragola','Pesca','Limone','Arancia','Mela','Pera','Ananas','Cocco']},
 {id:'sweets',label:'Dolci',record:'dolci-mici',icon:'🍩',colors:['#ffe6b4','#ff83ba','#b95ee2'],names:['Caramella','Cioccolatino','Macaron','Biscotto','Donut','Cupcake','Cornetto','Waffle','Gelato','Fetta di torta']},
 {id:'animals',label:'Animaletti',record:'animaletti-mici',icon:'🐾',colors:['#fff0cf','#79bfa4','#db9c61'],names:['Topolino','Criceto','Scoiattolo','Coniglietto','Gattino','Volpe','Cagnolino','Panda','Leone','Orso']},
 {id:'space',label:'Universo',record:'universo-mici',icon:'🪐',colors:['#f5e1a3','#7c9bff','#c68cff'],names:['Asteroide','Luna','Mercurio','Marte','Venere','Terra','Nettuno','Urano','Saturno','Giove']}
].map((mode,i)=>({...mode,offset:i*11}));
const fusionMode=id=>fusionModes.find(m=>m.id===id)||fusionModes[0];
const fusionModeForKind=kind=>fusionModes[Math.floor(kind/11)]||fusionModes[0];
const fusionLevel=kind=>kind%11;
const fusionEllipse=(x,y,rx,ry,n=24)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return [x+rx*Math.cos(a),y+ry*Math.sin(a)]});
const fusionRect=(x,y,w,h,r=8)=>[[x+w-r,y+r],[x+w-r,y+h-r],[x+r,y+h-r],[x+r,y+r]].flatMap(([cx,cy],i)=>Array.from({length:6},(_,j)=>{const a=(-Math.PI/2+i*Math.PI/2+j*Math.PI/10);return [cx+r*Math.cos(a),cy+r*Math.sin(a)]}));
const fusionCandyBodies=[
 [fusionEllipse(60,60,32,28),[[5,35],[35,43],[35,77],[5,85]],[[115,35],[85,43],[85,77],[115,85]]],
 [fusionRect(21,24,78,72,16)],
 [fusionEllipse(60,60,47,33)],
 [fusionEllipse(60,60,44,44)],
 [fusionEllipse(60,60,46,46)],
 [[[27,64],[93,64],[81,105],[39,105]],fusionEllipse(60,54,43,27),fusionEllipse(60,38,28,21)],
 [[[25,46],[46,55],[42,78],[27,96],[14,100],[13,79],[17,59]],fusionEllipse(60,47,33,26),[[95,46],[74,55],[78,78],[93,96],[106,100],[107,79],[103,59]]],
 [fusionRect(17,17,86,86,12)],
 [fusionEllipse(60,39,39,34),[[30,62],[90,62],[60,114]]],
 [[[16,78],[46,27],[106,47],[106,91],[50,104],[16,94]],fusionRect(26,60,67,33,8)],
 [fusionRect(14,59,92,44,13),fusionRect(28,28,64,43,12),fusionEllipse(60,24,28,15)]
];
const fusionAnimalBodies=Array.from({length:11},(_,i)=>[fusionEllipse(60,i===3?68:63,i===10?43:44,i===3?40:43)]);
const fusionSpaceBodies=Array.from({length:11},(_,i)=>i===0?[[[14,40],[30,17],[66,11],[94,29],[108,61],[91,89],[67,109],[31,99],[13,76]]]:[fusionEllipse(60,60,i===8?39:45,i===8?39:45,32)]);
const fusionBodies=[...fusionCandyBodies,...fusionAnimalBodies,...fusionSpaceBodies];
const fusionExtraColors=['#ed5ca4','#92512f','#e99bdb','#d3a26e','#e66ca8','#f99cbf','#e3ad52','#e5b35d','#98d5ca','#f78799','#f1b3d5','#b8a8ca','#e0a668','#bf784e','#eee9e5','#c1b6ac','#ef8650','#ad855f','#e8e4dc','#daa34e','#a97b54','#adbbc9','#a8a6ac','#c3c6ce','#ad9180','#dc7253','#dec074','#4ca3d8','#6279df','#92dadd','#d9be86','#e5af7e','#ffd05a'];
const fusionSpriteCache=new Map();
function fusionThemeSprite(kind){
 if(fusionSpriteCache.has(kind))return fusionSpriteCache.get(kind);
 const mode=fusionModeForKind(kind),i=fusionLevel(kind),cv=document.createElement('canvas');cv.width=cv.height=240;const q=cv.getContext('2d');q.scale(2,2);
 const grad=(x,y,r,colors)=>{const g=q.createRadialGradient(x-r*.28,y-r*.35,1,x,y,r);colors.forEach((v,j)=>g.addColorStop(j/(colors.length-1),v));return g};
 const ellipse=(x,y,rx,ry,fill,rot=0)=>{q.beginPath();q.ellipse(x,y,rx,ry,rot,0,Math.PI*2);q.fillStyle=fill;q.fill()};
 const shape=(points,fill,stroke=null,width=1)=>{q.beginPath();points.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.fillStyle=fill;q.fill();if(stroke){q.strokeStyle=stroke;q.lineWidth=width;q.lineJoin='round';q.stroke()}};
 const line=(points,color,width=2)=>{q.beginPath();points.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.strokeStyle=color;q.lineWidth=width;q.lineCap='round';q.lineJoin='round';q.stroke()};
 const gloss=(x,y,rx,ry)=>ellipse(x,y,rx,ry,'#ffffff50',-.48);
 let seed=kind*7919+71;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 if(mode.id==='sweets'){
  const bodies=fusionCandyBodies[i],c=fusionExtraColors[kind-11],cream='#fff0d6';
  if(i===0){shape(bodies[1],grad(22,59,28,['#ffe0f4','#f778b1','#b84384']));shape(bodies[2],grad(98,59,28,['#ffe0f4','#f778b1','#b84384']));shape(bodies[0],grad(60,60,32,['#fff4c9','#ff96bc','#d83a84']));for(let j=0;j<3;j++)line([[42+j*14,40],[35+j*14,78]],'#fff4dc88',4);gloss(48,43,9,4)}
  else if(i===1){shape(bodies[0],grad(60,60,50,['#e8b483','#9b572f','#4e271f']),'#71351d');for(let y=36;y<=79;y+=21)for(let x=29;x<=76;x+=23){shape(fusionRect(x,y,20,17,4),grad(x+10,y+8,15,['#c88955','#7f3f27','#61301e']));line([[x+2,y+2],[x+15,y+2]],'#f6c99b77',1.5)}}
  else if(i===2){shape(bodies[0],grad(60,60,47,['#fff3f6','#ef9fca','#c96ca5']));ellipse(60,65,45,11,'#a9508d');ellipse(60,64,43,6,'#ffefe5');ellipse(60,49,45,22,grad(60,49,46,['#ffebf5','#eb9dce','#ca76b6']));for(let j=0;j<65;j++)ellipse(20+rng()*80,57+rng()*7,.8,.8,'#90326f55');gloss(42,40,12,4)}
  else if(i===3){shape(bodies[0],grad(60,60,49,['#fff0bd','#dca86e','#9b592d']));for(let j=0;j<36;j++){const a=rng()*6.28,r=Math.sqrt(rng())*37,x=60+Math.cos(a)*r,y=60+Math.sin(a)*r;ellipse(x,y,2+rng()*3,2+rng()*3,j%3?'#74452f':'#eec78d');}q.save();q.beginPath();q.ellipse(60,60,43,43,0,0,Math.PI*2);q.clip();for(let j=0;j<125;j++){const x=17+rng()*86,y=17+rng()*86,rr=.35+rng()*1.25;ellipse(x,y,rr,rr*.6,j%3?'#7b411d56':'#fff0c47a')}q.restore()}
  else if(i===4){shape(bodies[0],grad(60,60,48,['#ffe8b1','#dc9a52','#a95630']));ellipse(60,58,43,40,grad(60,58,45,['#ffd5ef','#f28dbf','#d85a9e']));ellipse(60,61,17,17,grad(60,61,21,['#793d38','#b96265','#f5bfad']));ellipse(60,59,12,12,'#8e4964');for(let j=0;j<20;j++){const a=j*Math.PI/10,r=27+4*rng(),x=60+Math.cos(a)*r,y=59+Math.sin(a)*r;line([[x-2,y-2],[x+2,y+2]],['#fff8c2','#81d8db','#a879e9','#fff'][j%4],2.7)}}
  else if(i===5){shape(bodies[0],grad(60,84,38,['#ffdfae','#cf8c58','#ad613d']));for(let x=35;x<90;x+=10)line([[x,68],[x+(60-x)*.3,101]],'#9c5e4544',2);for(let n=1;n<3;n++)shape(bodies[n],grad(60,48-n*4,42,['#fff7ef','#f8aac9','#d96a9b']));ellipse(60,21,8,8,grad(60,20,10,['#ffd1de','#f16283','#a52e62']));gloss(42,42,10,5)}
  else if(i===6){for(let j=0;j<3;j++)shape(bodies[j],grad(33+j*27,j===1?52:65,37,['#fff4c8','#e7b264','#b36a31']));line([[34,37],[47,50],[45,62]],'#fff2ad77',4);line([[57,24],[64,48],[63,68]],'#fff2ad77',4);line([[87,39],[74,51],[76,66]],'#fff2ad77',4);line([[20,64],[32,72],[28,86]],'#b576315a',3);line([[100,64],[88,72],[92,86]],'#b576315a',3);for(let n=0;n<6;n++){const a=n*4;line([[28+a*.65,41+a],[46+a*.32,51+a*.6],[42+a*.2,67+a*.3]],'#a15b2b66',1.1);line([[92-a*.65,41+a],[74-a*.32,51+a*.6],[78-a*.2,67+a*.3]],'#a15b2b66',1.1);line([[48,28+a],[60,31+a],[72,28+a]],'#fff1ba80',1.3)}}
  else if(i===7){shape(bodies[0],grad(60,60,60,['#ffedb9','#d7a056','#a86b32']));for(let y=26;y<=80;y+=18)for(let x=26;x<=80;x+=18){shape(fusionRect(x,y,12,12,3),'#a76732a0');line([[x+1,y+1],[x+10,y+1],[x+10,y+10]],'#ffebb18a',1.7)}ellipse(61,56,17,12,grad(61,56,19,['#fffbe6','#ffe8a0','#dfa65a']));shape([[47,48],[63,44],[76,50],[60,55]],'#fff9cd');shape([[60,55],[76,50],[76,57],[60,63]],'#eec272')}
  else if(i===8){shape(bodies[1],grad(60,75,46,['#ffe3a2','#cf9652','#9a532f']));q.save();q.beginPath();q.moveTo(30,62);q.lineTo(90,62);q.lineTo(60,114);q.closePath();q.clip();for(let x=-15;x<110;x+=14){line([[x,62],[x+55,116]],'#9c5e3677',1.7);line([[x,116],[x+55,62]],'#fff1ba77',1.5)}q.restore();shape(bodies[0],grad(60,39,41,['#fff9e8','#a7e4dc','#62b9b4']));for(let j=0;j<10;j++)ellipse(32+rng()*56,20+rng()*34,2,2,'#765244');gloss(42,22,10,5)}
  else if(i===9){shape(bodies[0],grad(62,64,65,['#ffe8b8','#d99169','#b47756']));shape([[16,78],[50,93],[106,76],[106,86],[50,103],[16,93]],'#f7b7bf');shape([[16,78],[46,27],[106,47],[50,64]],grad(55,43,48,['#fff8e4','#ffaec5','#e97da5']));line([[51,72],[104,59]],'#fff1dc',5);line([[50,86],[103,73]],'#fff1dc',4);ellipse(65,40,8,6,'#e95578')}
  else{shape(bodies[0],grad(60,80,54,['#fff3d4','#f6a3bd','#db799c']));shape(bodies[1],grad(60,48,42,['#fff3d4','#f7a9ce','#de7da7']));shape(bodies[2],grad(60,24,34,['#fff9e5','#fbd5e4','#eba4bb']));for(let x=23;x<99;x+=13)ellipse(x,73,4,4,'#fff5e3');for(let x=35;x<90;x+=12)ellipse(x,43,3.5,4,'#fff6dc');for(let x=45;x<79;x+=15){line([[x,21],[x,10]],'#a56ec8',3);ellipse(x,8,2.2,4,'#ffdc62')}gloss(35,63,12,4)}
 }else if(mode.id==='animals'){
  const fur=['#c1b3d1','#e9bc85','#c7814b','#f4e7e4','#cfbdae','#efa26f','#c49b71','#f3eee5','#e6b45e','#b78e6a','#b8c5d5'][i],dark=['#8b7b9d','#ac764a','#9e592e','#bfa9af','#957c70','#b65e35','#896344','#292f39','#ae783c','#79543d','#8495aa'][i],light='#fff8e9',cy=i===3?68:63,ry=i===3?40:43;
  const ear=(x,y,rx,ey,rot=0)=>{ellipse(x,y,rx,ey,grad(x,y,Math.max(rx,ey),[fur,dark]),rot);ellipse(x,y,rx*.65,ey*.70,grad(x,y,Math.max(rx,ey)*.75,i===7?['#84909b','#3e444d','#24262e']:['#ffe2d5','#e7a1ad','#a96b80']),rot)};
  if(i===3){ear(41,25,12,23,-.15);ear(79,24,12,24,.15)}
  else if(i===4||i===5||i===2){shape([[18,46],[22,9],[51,30]],grad(32,27,35,[fur,dark]));shape([[102,46],[98,9],[69,30]],grad(88,27,35,[fur,dark]));shape([[25,35],[28,19],[44,34]],'#ecabb2');shape([[95,35],[92,19],[76,34]],'#ecabb2')}
  else if(i===6){ear(19,58,15,32,.16);ear(101,58,15,32,-.16)}
  else if(i===7){ellipse(29,25,19,19,'#30353d');ellipse(91,25,19,19,'#30353d')}
  else if(i===8){for(let n=0;n<12;n++){const a=n*Math.PI/6;ellipse(60+Math.cos(a)*40,62+Math.sin(a)*38,17,17,grad(60,60,60,['#e3aa57','#9d562d']))}ear(32,34,11,12);ear(88,34,11,12)}
  else if(i===10){ear(18,62,18,34,-.16);ear(102,62,18,34,.16)}
  else{ear(28,26,i===0?19:14,i===0?19:15);ear(92,26,i===0?19:14,i===0?19:15)}
  shape(fusionAnimalBodies[i][0],grad(60,cy,49,[light,fur,dark]));
  if(i===5){shape([[18,58],[60,80],[102,58],[84,98],[60,106],[36,98]],'#fff2dc')}
  if(i===7){ellipse(40,61,15,19,'#343c46',.36);ellipse(80,61,15,19,'#343c46',-.36)}
  if(i===4){for(const x of [44,60,76])line([[x,31],[x+(60-x)*.3,40]],'#a28d7e88',3)}
  if(i===10){ellipse(60,83,12,24,grad(60,83,24,['#dfe5ee',fur,dark]));ellipse(60,102,12,7,fur);line([[55,102],[56,105]],dark,1.8);line([[64,102],[65,105]],dark,1.8)}
  else{ellipse(49,82,17,13,grad(49,82,18,['#fffdf4','#f4e3d1','#c4a99a']));ellipse(71,82,17,13,grad(71,82,18,['#fffdf4','#f4e3d1','#c4a99a']));ellipse(60,75,6,4,grad(60,75,7,['#b89490','#68454b','#3a2a32']));ellipse(58,74,1.8,.7,'#fff4e8a0');line([[60,79],[60,83],[54,87]],'#735556',1.8);line([[60,83],[66,87]],'#735556',1.8)}
  for(const x of [43,77]){ellipse(x,61,8,10,grad(x,61,10,[dark,fur,dark]));ellipse(x,60,6.6,8.5,grad(x,60,9,['#79605a','#2e222a','#140f1b']));ellipse(x,63,4.6,4.1,grad(x,63,5,['#211b25','#674b37','#1b131b']));ellipse(x-2,57,2.4,2.4,'#fff9ef');ellipse(x+2,64,1,.95,'#f9d6ad99')}ellipse(31,74,7,4,'#e88d9d65');ellipse(89,74,7,4,'#e88d9d65');
  if(i===0||i===4||i===5)for(const side of [-1,1])for(let n=0;n<2;n++)line([[60+side*20,80+n*4],[60+side*37,76+n*7]],'#725a626e',1.2);
  if(i===2)shape([[50,26],[56,14],[63,25],[73,18],[71,35]],fur);if(i===1||i===2){ellipse(29,74,10,8,'#f3bf9760');ellipse(91,74,10,8,'#f3bf9760')}if(i===6){ellipse(36,47,10,12,'#80533265',-.3);ellipse(83,46,9,12,'#80533265',.3)}if(i===10){for(let j=0;j<4;j++)line([[52,83+j*4],[60,85+j*4],[68,83+j*4]],'#6f829b55',1.2)}
 }else{
  const c=[['#eee2d8','#a89b94','#666271'],['#f5f2e8','#b9bec5','#6a7485'],['#e1c8b3','#ae9181','#655a63'],['#ffd0a0','#cd6b49','#7d3b39'],['#fff4b1','#d9ad64','#956b43'],['#c4f4f2','#519fdf','#21518a'],['#b9d7ff','#5b78df','#333778'],['#d7fbf6','#8bcfdf','#4c8ca9'],['#fff4c3','#d8b27a','#957850'],['#fff1c9','#dca67e','#995f58'],['#fffbc7','#ffcf54','#ef7e27']][i];
  const body=fusionSpaceBodies[i][0],r=i===8?39:45;
  if(i===8){q.save();q.translate(60,60);q.rotate(-.43);ellipse(0,0,56,14,'#bf985c');ellipse(0,0,53,11,'#f1d49e');ellipse(0,0,47,7,'#947d69');q.restore()}
  if(i===10)for(let n=0;n<18;n++){const a=n*Math.PI/9;shape([[60+Math.cos(a-.10)*40,60+Math.sin(a-.10)*40],[60+Math.cos(a)*57,60+Math.sin(a)*57],[60+Math.cos(a+.10)*40,60+Math.sin(a+.10)*40]],'#ffaf39a0')}
  shape(body,grad(60,60,i===0?50:r,c));q.save();q.beginPath();body.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.clip();
  if(i<=3){for(let j=0;j<17;j++){const a=rng()*6.28,d=Math.sqrt(rng())*(r-5),x=60+Math.cos(a)*d,y=60+Math.sin(a)*d,rr=2+rng()*7;ellipse(x,y,rr,rr*.8,'#514c633e');ellipse(x-1,y-1,rr*.7,rr*.55,'#ffffff39')}}
  else if(i===5){shape([[20,31],[35,19],[50,29],[45,40],[54,47],[39,52],[30,44],[22,57],[16,42]],'#72bb78');shape([[47,62],[62,55],[72,66],[64,84],[55,99],[49,85]],'#7bc486');shape([[80,35],[92,29],[106,45],[93,52],[83,67],[73,56],[88,47]],'#78ca84');line([[20,42],[42,37],[63,45],[91,39]],'#fff9e499',3);line([[28,79],[43,73],[71,81],[95,74]],'#fff9e466',4)}
  else{for(let n=0;n<11;n++){const y=20+n*8;line([[13,y],[35,y+Math.sin(n)*6],[65,y+3],[107,y-3]],n%3===0?c[0]+'69':c[2]+'42',i===9?5.5:3.2)}if(i===9)ellipse(79,77,13,7,'#aa543f9e',-.12);if(i===10)for(let j=0;j<40;j++)ellipse(20+rng()*80,20+rng()*80,1+rng()*3,1+rng()*3,'#fff5a861')}
  q.restore();
  if(i===8){q.save();q.translate(60,60);q.rotate(-.43);q.beginPath();q.ellipse(0,0,55,14,0,0,Math.PI);q.strokeStyle='#e7c68e';q.lineWidth=5;q.stroke();q.beginPath();q.ellipse(0,0,52,10,0,0,Math.PI);q.strokeStyle='#fff0b5';q.lineWidth=2;q.stroke();q.restore()}
 }
 fusionSpriteCache.set(kind,cv);return cv;
}

// A pre-rendered atlas avoids material generation on the phone during play.
let fusionAtlas=null,fusionAtlasRevision=0;
if(typeof Image!=='undefined'){
 fusionAtlas=new Image();fusionAtlas.onload=()=>{fusionAtlasRevision++};
 fusionAtlas.src='./assets/arcade/fusion-textures-v368.webp';
}
function fusionArtwork(kind){
 return kind<11?realFruitSprite(fruitKinds[kind]):fusionThemeSprite(kind);
}

// Fruit fusion: fixed-step solid-body contacts with motion-coupled rolling.
const fruitKinds=['cherry','blueberry','strawberry','peach','lemon','orange','apple','pear','pineapple','coconut','watermelon'];
const fruitNames=fusionModes.flatMap(m=>m.names);
const fusionName=k=>fusionModeForKind(k).names[fusionLevel(k)];
const fruitBaseRadii=[13,17,21,26,32,39,47,56,66,77,91],radii=fusionModes.flatMap(()=>fruitBaseRadii);
const fruitColors=['#ed2861','#7770d0','#f73957','#ff9965','#ffdc28','#ff991d','#ee3549','#8dd63a','#ffc02d','#c58045','#25ca80',...fusionExtraColors];
// Convex hulls of the solid sprite bodies; cherries and blueberries use multiple individual berries.
const fruitCenters=[[0.27,4.707],[-0.126,-0.131],[0.082,-0.373],[0.174,0.88],[0.113,1.402],[-0.005,3.05],[-1.875,2.76],[-0.53,9.897],[0.0,20.714],[0.0,7.528],[-0.021,5.258]];
const fruitPolygons=[
 [[[1.273,4.582],[0.961,6.549],[0.057,8.324],[-1.351,9.732],[-3.125,10.636],[-5.092,10.947],[-7.058,10.636],[-8.833,9.732],[-10.241,8.324],[-11.145,6.549],[-11.456,4.583],[-11.145,2.616],[-10.241,0.841],[-8.833,-0.567],[-7.058,-1.471],[-5.092,-1.782],[-3.125,-1.471],[-1.351,-0.567],[0.057,0.841],[0.961,2.616]],[[12.22,4.837],[11.921,6.725],[11.053,8.428],[9.701,9.78],[7.998,10.648],[6.11,10.947],[4.222,10.648],[2.519,9.78],[1.167,8.428],[0.299,6.725],[0.0,4.837],[0.299,2.949],[1.167,1.246],[2.519,-0.106],[4.222,-0.974],[6.11,-1.273],[7.998,-0.974],[9.701,-0.106],[11.053,1.246],[11.921,2.949]]],
 [[[3.329,-5.993],[2.889,-3.215],[1.612,-0.709],[-0.376,1.28],[-2.882,2.556],[-5.66,2.996],[-8.437,2.556],[-10.943,1.28],[-12.932,-0.709],[-14.208,-3.215],[-14.648,-5.992],[-14.208,-8.77],[-12.932,-11.276],[-10.943,-13.265],[-8.437,-14.541],[-5.66,-14.981],[-2.882,-14.541],[-0.376,-13.265],[1.612,-11.276],[2.889,-8.77]],[[14.981,-3.995],[14.574,-1.423],[13.392,0.897],[11.55,2.738],[9.23,3.921],[6.658,4.328],[4.086,3.921],[1.766,2.738],[-0.075,0.897],[-1.257,-1.423],[-1.665,-3.995],[-1.257,-6.567],[-0.075,-8.887],[1.766,-10.728],[4.086,-11.911],[6.658,-12.318],[9.23,-11.911],[11.55,-10.728],[13.392,-8.887],[14.574,-6.567]],[[10.32,6.325],[9.815,9.515],[8.349,12.392],[6.066,14.675],[3.189,16.141],[0.0,16.646],[-3.189,16.141],[-6.066,14.675],[-8.349,12.392],[-9.815,9.515],[-10.32,6.325],[-9.815,3.136],[-8.349,0.259],[-6.066,-2.024],[-3.189,-3.49],[-0.0,-3.995],[3.189,-3.49],[6.066,-2.024],[8.349,0.259],[9.815,3.136]]],
 [[[-0.617,19.946],[-3.084,18.712],[-8.019,13.777],[-13.366,5.141],[-16.244,-1.851],[-16.656,-4.318],[-16.244,-8.431],[-15.011,-11.309],[-12.543,-13.777],[-8.842,-15.422],[8.842,-15.422],[12.543,-13.777],[15.011,-11.309],[16.656,-6.786],[16.244,-1.439],[12.543,7.197],[8.842,12.954],[3.084,18.712]]],
 [[[-13.493,-19.094],[-11.965,-19.603],[10.947,-20.112],[15.02,-18.585],[20.112,-14.002],[22.149,-9.929],[23.676,-3.819],[23.167,5.855],[19.603,13.493],[12.984,20.112],[5.855,23.676],[-0.764,24.695],[-5.855,23.167],[-10.947,20.621],[-19.094,12.984],[-23.167,4.328],[-23.676,-5.346],[-22.658,-9.42],[-20.621,-13.493],[-16.548,-17.566]]],
 [[[-27.887,14.727],[-23.5,-2.193],[-20.993,-8.46],[-15.98,-14.727],[-7.833,-19.74],[-4.073,-20.993],[6.58,-20.993],[10.967,-19.74],[28.513,-10.967],[23.5,5.953],[21.62,10.34],[18.487,14.727],[14.727,18.487],[8.46,22.247],[0.94,24.127],[-8.46,23.5]]],
 [[[-32.459,6.492],[-32.459,-0.382],[-30.932,-7.256],[-27.877,-14.129],[-25.586,-17.184],[-20.239,-22.531],[-15.657,-25.586],[-8.019,-28.641],[-3.437,-29.404],[3.437,-29.404],[8.019,-28.641],[12.602,-27.113],[20.239,-22.531],[25.586,-17.184],[28.641,-12.602],[30.932,-7.256],[32.459,-0.382],[32.459,6.492],[30.932,13.366],[28.641,18.712],[25.586,23.294],[17.184,30.932],[8.019,34.751],[2.673,35.514],[-8.019,34.751],[-12.602,33.223],[-20.239,28.641],[-25.586,23.294],[-28.641,18.712],[-30.932,13.366]]],
 [[[-41.879,5.983],[-41.879,-9.664],[-40.038,-16.107],[-36.356,-23.471],[-29.914,-29.914],[-23.471,-32.675],[-13.346,-32.675],[23.471,-29.914],[28.993,-27.152],[34.516,-21.63],[37.277,-17.028],[39.118,-10.585],[39.118,4.142],[37.277,11.505],[33.595,19.789],[28.993,27.152],[19.789,36.356],[13.346,39.118],[-17.948,39.118],[-23.471,36.356],[-30.834,29.914],[-35.436,23.471],[-39.118,16.107]]],
 [[[-40.028,4.935],[-19.192,-33.448],[-14.805,-38.932],[-10.418,-41.125],[10.418,-41.125],[12.612,-40.028],[18.095,-34.545],[42.222,10.418],[43.318,14.805],[43.318,25.772],[41.125,32.352],[36.738,38.932],[30.158,44.415],[21.385,48.802],[14.805,50.995],[8.225,52.092],[-7.128,52.092],[-19.192,49.898],[-27.965,46.608],[-33.448,43.318],[-38.932,38.932],[-42.222,34.545],[-44.415,30.158],[-45.512,26.868],[-45.512,18.095],[-44.415,13.708]]],
 [[[-25.204,57.516],[-35.544,47.176],[-40.714,36.836],[-43.299,26.496],[-43.299,14.864],[-42.006,8.401],[-36.836,-3.231],[-34.251,-7.109],[-26.496,-14.864],[-22.619,-17.449],[-14.864,-21.326],[-4.524,-23.911],[4.524,-23.911],[10.986,-22.619],[22.619,-17.449],[26.496,-14.864],[34.251,-7.109],[36.836,-3.231],[40.714,4.524],[43.299,14.864],[43.299,26.496],[42.006,32.959],[40.714,36.836],[35.544,47.176],[25.204,57.516],[14.864,62.686],[4.524,65.271],[-4.524,65.271],[-10.986,63.979],[-14.864,62.686]]],
 [[[-65.594,14.325],[-65.594,0.754],[-62.579,-12.817],[-58.055,-23.373],[-52.023,-32.42],[-44.484,-39.96],[-36.944,-45.991],[-24.881,-52.023],[-15.833,-55.039],[-6.786,-56.547],[6.786,-56.547],[15.833,-55.039],[24.881,-52.023],[36.944,-45.991],[44.484,-39.96],[52.023,-32.42],[58.055,-23.373],[62.579,-12.817],[65.594,0.754],[65.594,14.325],[61.071,32.42],[58.055,38.452],[52.023,47.499],[42.976,56.547],[36.944,61.071],[24.881,67.102],[15.833,70.118],[5.278,71.626],[-5.278,71.626],[-15.833,70.118],[-24.881,67.102],[-36.944,61.071],[-42.976,56.547],[-52.023,47.499],[-58.055,38.452],[-61.071,32.42]]],
 [[[-86.431,15.148],[-86.431,-4.455],[-82.867,-18.712],[-75.739,-32.969],[-72.174,-38.315],[-56.136,-54.354],[-45.443,-61.482],[-38.315,-65.046],[-27.622,-68.61],[-9.801,-72.174],[9.801,-72.174],[27.622,-68.61],[38.315,-65.046],[45.443,-61.482],[56.136,-54.354],[72.174,-38.315],[75.739,-32.969],[82.867,-18.712],[86.431,-4.455],[86.431,13.366],[84.649,24.058],[82.867,29.404],[75.739,43.661],[72.174,49.007],[57.918,63.264],[50.789,68.61],[32.969,77.521],[20.494,81.085],[8.019,82.867],[-8.019,82.867],[-20.494,81.085],[-27.622,79.303],[-32.969,77.521],[-50.789,68.61],[-56.136,65.046],[-72.174,49.007],[-75.739,43.661],[-82.867,29.404],[-84.649,24.058]]]
];
const fruitArtBounds=[[-11.5,-15.17,12.17,10.83],[-14.5,-14.83,14.83,16.5],[-16.83,-21.83,16.83,20.17],[-23.83,-30.17,23.83,24.83],[-28.17,-28.83,32.5,24.5],[-32.83,-45.5,32.83,35.83],[-42.5,-47.17,40.17,39.83],[-46.17,-65.17,43.83,52.5],[-43.83,-69.17,43.83,65.83],[-66.17,-57.17,66.17,72.17],[-87.17,-88.83,87.17,83.5]];
// Extend the optimized collision engine with shapes matching the new art.
for(let i=0;i<fusionBodies.length;i++){
 const kind=i+11,scale=radii[kind]*2.35/120,parts=fusionBodies[i].map(poly=>poly.map(([x,y])=>[(x-60)*scale,(y-60)*scale]));
 fruitPolygons.push(parts);
 const vertices=parts.flat(),left=Math.min(...vertices.map(v=>v[0])),right=Math.max(...vertices.map(v=>v[0])),top=Math.min(...vertices.map(v=>v[1])),bottom=Math.max(...vertices.map(v=>v[1]));
 fruitCenters.push([(left+right)/2,(top+bottom)/2]);
 fruitArtBounds.push([-radii[kind]*1.09,-radii[kind]*1.09,radii[kind]*1.09,radii[kind]*1.09]);
}
// Support points sampled from individual 240px sprites. Keep compound
// silhouettes for cherries and croissant, and exclude decorative planet rings.
const atlasContours={"1":[[210,162],[208,180],[204,193],[200,198],[192,207],[183,212],[174,216],[159,217],[69,216],[59,213],[51,208],[40,197],[36,190],[32,178],[30,171],[32,152],[73,63],[77,57],[105,32],[133,31],[134,31],[136,32],[163,58],[167,66],[208,155]],"11":[[230,99],[226,154],[225,158],[216,172],[213,175],[118,185],[24,175],[21,172],[19,169],[18,167],[10,127],[12,89],[14,84],[16,80],[30,66],[31,66],[118,55],[217,62],[218,62],[220,64],[229,96]],"12":[[198,51],[198,189],[197,191],[196,194],[195,194],[194,195],[192,196],[106,196],[47,196],[46,195],[43,193],[43,192],[42,190],[43,51],[44,49],[47,45],[49,45],[106,44],[193,44],[195,45],[195,46],[197,47]],"13":[[214,134],[214,137],[208,159],[204,166],[197,173],[187,179],[163,187],[116,192],[76,188],[55,182],[46,177],[34,165],[33,164],[26,140],[30,87],[32,80],[34,77],[44,68],[53,62],[75,54],[116,48],[163,53],[183,60],[196,67],[205,75],[209,81],[210,84]],"14":[[208,115],[206,137],[197,162],[189,175],[171,192],[159,198],[138,206],[114,208],[101,207],[81,200],[61,186],[47,170],[42,162],[33,136],[32,129],[37,98],[39,93],[52,69],[80,44],[89,39],[105,34],[124,32],[140,33],[159,40],[168,46],[191,66],[198,78],[207,103]],"15":[[212,118],[209,139],[205,153],[191,176],[180,188],[158,202],[143,207],[108,210],[95,207],[82,203],[62,191],[47,176],[35,156],[30,139],[28,126],[29,102],[34,87],[45,68],[63,49],[83,36],[100,32],[110,30],[148,33],[175,45],[176,46],[190,63],[206,88],[209,99]],"16":[[205,121],[198,158],[172,206],[167,211],[154,215],[127,219],[82,215],[71,211],[69,210],[64,206],[39,157],[35,136],[37,111],[44,100],[91,57],[93,57],[145,57],[196,101],[201,108],[204,116]],"18":[[206,167],[205,180],[203,185],[202,187],[197,192],[196,193],[192,194],[106,205],[47,195],[45,194],[42,192],[38,190],[37,188],[34,181],[40,56],[43,46],[45,43],[48,40],[52,38],[56,36],[174,35],[188,35],[192,36],[194,38],[200,43],[201,45],[202,51]],"19":[[197,88],[197,94],[123,227],[122,227],[120,229],[116,229],[112,225],[43,93],[45,75],[46,72],[68,32],[70,30],[89,19],[105,12],[114,11],[134,11],[153,19],[173,32],[175,34],[195,75]],"20":[[212,90],[209,188],[209,190],[207,191],[205,192],[44,209],[35,209],[34,208],[33,208],[33,207],[28,130],[29,123],[30,120],[62,71],[63,70],[86,70],[178,70],[185,73],[206,84],[210,88]],"21":[[216,198],[215,203],[214,206],[213,207],[202,213],[184,218],[120,223],[42,215],[40,214],[29,209],[27,207],[25,203],[24,201],[28,141],[54,82],[56,79],[56,78],[69,70],[81,67],[82,67],[159,67],[172,71],[184,77],[185,78],[186,80],[212,141]],"22":[[224,85],[222,99],[202,176],[199,182],[190,191],[182,196],[162,204],[120,210],[78,204],[64,199],[46,188],[46,187],[38,176],[18,103],[16,92],[17,74],[22,61],[30,46],[40,37],[48,33],[54,31],[56,30],[188,31],[192,32],[202,37],[211,46],[217,56],[222,70]],"23":[[218,145],[217,153],[210,170],[200,181],[182,192],[156,199],[120,205],[76,198],[54,190],[44,184],[34,175],[28,165],[23,154],[22,145],[41,59],[42,53],[46,47],[52,41],[57,38],[63,36],[67,35],[179,36],[182,38],[189,42],[193,46],[196,51],[199,57]],"24":[[216,163],[215,170],[213,178],[208,186],[200,194],[186,202],[159,210],[115,216],[76,210],[48,200],[39,194],[33,189],[27,181],[24,171],[39,25],[40,24],[196,24],[198,34]],"25":[[209,179],[208,188],[202,201],[200,205],[191,213],[182,220],[161,227],[129,231],[75,225],[63,221],[48,211],[43,206],[35,195],[32,187],[31,184],[46,37],[51,22],[54,19],[56,15],[60,14],[62,13],[170,9],[178,10],[183,13],[186,17],[188,20],[193,33]],"26":[[216,142],[216,158],[214,163],[208,176],[199,186],[188,194],[161,204],[127,209],[78,203],[58,195],[43,185],[38,179],[28,163],[27,160],[24,146],[32,54],[36,41],[40,35],[42,33],[43,32],[44,32],[194,31],[196,31],[198,32],[200,33],[202,35],[204,40],[208,54]],"27":[[219,153],[219,154],[218,157],[205,177],[194,187],[170,201],[145,209],[128,212],[84,206],[60,196],[47,188],[27,168],[22,161],[21,158],[28,44],[31,35],[32,32],[33,31],[35,30],[195,28],[200,28],[201,29],[202,29],[204,32],[211,55]],"28":[[225,104],[221,137],[219,141],[191,180],[190,180],[172,193],[132,206],[122,206],[92,200],[69,192],[56,183],[53,180],[22,141],[16,120],[15,110],[16,97],[20,88],[25,82],[66,40],[67,39],[70,38],[122,34],[169,37],[173,38],[177,41],[216,82],[221,89],[224,96]],"29":[[218,68],[217,155],[214,167],[206,179],[196,190],[185,196],[161,203],[128,208],[67,200],[55,195],[47,191],[35,180],[29,171],[25,159],[22,81],[22,68],[25,62],[32,49],[40,42],[45,39],[59,34],[178,32],[187,34],[191,35],[201,40],[210,49],[215,59]],"30":[[226,118],[222,152],[220,156],[204,186],[198,193],[173,206],[144,217],[121,221],[94,216],[67,206],[39,192],[35,188],[18,157],[17,153],[14,124],[20,85],[22,79],[40,52],[47,45],[76,28],[82,26],[114,19],[163,27],[167,28],[193,44],[197,49],[218,83],[220,89]],"31":[[218,71],[214,163],[209,176],[205,182],[195,192],[180,201],[167,205],[118,211],[73,205],[60,201],[44,191],[33,180],[28,171],[25,160],[22,76],[23,64],[27,52],[33,43],[38,37],[45,33],[53,30],[59,29],[190,31],[193,32],[200,37],[207,42],[211,49],[217,61]],"32":[[231,106],[226,146],[224,151],[212,172],[211,172],[179,194],[151,203],[108,210],[101,209],[61,194],[32,175],[27,170],[18,154],[14,145],[9,114],[11,95],[22,67],[31,56],[43,48],[52,46],[121,30],[123,30],[197,49],[209,56],[214,62],[222,75],[230,96]],"33":[[216,97],[216,101],[209,128],[205,133],[169,176],[142,194],[98,215],[82,218],[75,218],[73,217],[72,216],[35,181],[32,176],[31,172],[24,138],[28,105],[31,97],[34,91],[91,37],[94,35],[145,22],[149,22],[174,36],[211,81],[212,84]]};
for(const [id,points] of Object.entries(atlasContours)){
 const kind=Number(id),unit=radii[kind]*2.35/240;
 const vertices=points.map(([x,y])=>[(x-120)*unit,(y-120)*unit]);
 const xs=vertices.map(v=>v[0]),ys=vertices.map(v=>v[1]);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 fruitPolygons[kind]=[vertices];fruitCenters[kind]=[(left+right)/2,(top+bottom)/2];
 fruitArtBounds[kind]=[left,Math.min(top,fruitArtBounds[kind][1]),right,bottom];
}
// Fixed convex pieces are rotated about the illustrated body's center of mass.
// The same pivot and angle are used by rendering, walls and collisions.
// The local edge normals/projections never change. Rotate them once per changed
// angle rather than rebuilding the projections for every collision iteration.
const fruitGeometryCache=new WeakMap(),fruitUprightGeometry=[];
const fruitLocalGeometry=fruitPolygons.map((pieces,kind)=>{
 const [cx,cy]=fruitCenters[kind];
 return pieces.map(source=>{
  const vertices=new Float64Array(source.length*2);
  for(let i=0;i<source.length;i++){vertices[i*2]=source[i][0]-cx;vertices[i*2+1]=source[i][1]-cy}
  const axes=new Float64Array(source.length*4);
  for(let i=0;i<source.length;i++){
   const j=i*2,k=(j+2)%vertices.length,dx=vertices[k]-vertices[j],dy=vertices[k+1]-vertices[j+1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
   let min=Infinity,max=-Infinity;
   for(let v=0;v<vertices.length;v+=2){const d=vertices[v]*nx+vertices[v+1]*ny;if(d<min)min=d;if(d>max)max=d}
   axes.set([nx,ny,min,max],i*4);
  }
  return {vertices,axes};
 });
});
function fruitGeometry(p){
 const angle=Number.isFinite(p.angle)?p.angle:0,cached=fruitGeometryCache.get(p);
 if(cached&&cached.kind===p.kind&&cached.angle===angle)return cached;
 if(angle===0&&fruitUprightGeometry[p.kind])return fruitUprightGeometry[p.kind];
 const [cx,cy]=fruitCenters[p.kind],cos=Math.cos(angle),sin=Math.sin(angle);
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 const pieces=fruitLocalGeometry[p.kind].map(source=>{
  const vertices=new Float64Array(source.vertices.length),axes=new Float64Array(source.axes.length);
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(let i=0;i<vertices.length;i+=2){
   const x=source.vertices[i],y=source.vertices[i+1],px=cx+x*cos-y*sin,py=cy+x*sin+y*cos;
   vertices[i]=px;vertices[i+1]=py;
   if(px<l)l=px;if(px>r)r=px;if(py<t)t=py;if(py>b)b=py;
  }
  for(let i=0;i<axes.length;i+=4){
   const x=source.axes[i],y=source.axes[i+1],nx=x*cos-y*sin,ny=x*sin+y*cos,shift=cx*nx+cy*ny;
   axes[i]=nx;axes[i+1]=ny;axes[i+2]=source.axes[i+2]+shift;axes[i+3]=source.axes[i+3]+shift;
  }
  left=Math.min(left,l);top=Math.min(top,t);right=Math.max(right,r);bottom=Math.max(bottom,b);
  return {vertices,axes,bounds:[l,t,r,b],pairs:new WeakMap()};
 });
 const value={kind:p.kind,angle,pieces,bounds:[left,top,right,bottom]};
 if(angle===0)fruitUprightGeometry[p.kind]=value;else fruitGeometryCache.set(p,value);
 return value;
}
function fruitAabbOverlap(a,b,dx,dy){return dx+b[2]>a[0]&&dx+b[0]<a[2]&&dy+b[3]>a[1]&&dy+b[1]<a[3]}
// Cache the expensive SAT projection intervals while both orientations are the same.
// A collision iteration now only needs the relative translation and four scalars per axis.
function fruitPairAxes(a,b){
 const previous=a.pairs.get(b);if(previous)return previous;
 const axes=new Float64Array(a.axes.length+b.axes.length);
 function fill(p,q,offset,sign){
  const pa=p.axes,qv=q.vertices;
  for(let i=0;i<pa.length;i+=4){
   const nx=pa[i],ny=pa[i+1];let lo=Infinity,hi=-Infinity;
   for(let j=0;j<qv.length;j+=2){const d=qv[j]*nx+qv[j+1]*ny;if(d<lo)lo=d;if(d>hi)hi=d}
   axes[offset+i]=nx*sign;axes[offset+i+1]=ny*sign;
   axes[offset+i+2]=pa[i+3]-lo;axes[offset+i+3]=hi-pa[i+2];
  }
 }
 fill(a,b,0,1);fill(b,a,a.axes.length,-1);a.pairs.set(b,axes);return axes;
}
function fruitConvexContact(a,b,dx,dy){
 if(!fruitAabbOverlap(a.bounds,b.bounds,dx,dy))return null;
 const axes=fruitPairAxes(a,b);let overlap=Infinity,nx=0,ny=0;
 for(let i=0;i<axes.length;i+=4){
  const ax=axes[i],ay=axes[i+1],offset=dx*ax+dy*ay,forward=axes[i+2]-offset,backward=axes[i+3]+offset;
  if(forward<=0||backward<=0)return null;
  const depth=forward<=backward?forward:backward;
  if(depth<overlap){overlap=depth;const side=forward<=backward?1:-1;nx=ax*side;ny=ay*side}
 }
 return {overlap,nx,ny};
}
function fruitContactGeometry(ag,bg,dx,dy){
 if(!fruitAabbOverlap(ag.bounds,bg.bounds,dx,dy))return null;
 let best=null;
 for(const pa of ag.pieces)for(const pb of bg.pieces){
  const c=fruitConvexContact(pa,pb,dx,dy);if(c&&(!best||c.overlap>best.overlap))best=c;
 }
 return best;
}
function fruitContact(a,b){return fruitContactGeometry(fruitGeometry(a),fruitGeometry(b),b.x-a.x,b.y-a.y)}
const fruitBounds=fruitPolygons.map((_,kind)=>fruitGeometry({kind,angle:0}).bounds);
const wallInset=24,dangerTime=54;
const fieldScale=320/(320-2*wallInset),fieldTop=380-380/fieldScale,limitY=fieldTop+65;
// Weight small pieces more heavily. Reduce back-to-back duplicates while
// keeping the preview fixed and independent of touch timing and position.
function fusionPick(offset,previous,random){
 const weights=[32,29,23,16],last=previous-offset;
 if(last>=0&&last<4)weights[last]*=.22;
 let n=random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<4;i++)if((n-=weights[i])<0)return offset+i;
 return offset+3;
}
function fruitAim(kind,x){const [left,top,right]=fruitArtBounds[kind];return {x:clamp(x,wallInset+2-left,318-wallInset-right),y:fieldTop+3-top}}
function newFruit(random=Math.random,mode="fruit"){const theme=fusionMode(mode),next=fusionPick(theme.offset,-1,random);return {theme:theme.id,score:0,balls:[],next,queued:fusionPick(theme.offset,next,random),cool:0,overflow:0,ended:false,won:false}}
function fruitDrop(s,x,random=Math.random){
 if(s.ended||s.cool>0||s.balls.length>=75)return false;
 const kind=s.next,aim=fruitAim(kind,x);s.balls.push({kind,...aim,vx:0,vy:0,age:0,angle:0,spin:0,impact:0,mergeLock:0});
 s.next=s.queued;s.queued=fusionPick(fusionMode(s.theme).offset,s.next,random);s.cool=32;return true;
}
// Sleep is transient. A drop, external impulse or restored round wakes the pile.
const quietPiles=new WeakMap();
function fruitStep(s,dt=1,onMerge){
 if(s.ended)return;
 // Substeps also keep the legacy 60 Hz rules API stable for saved games/tests.
 const steps=Math.max(1,Math.ceil(dt*2)),h=dt/steps,b=s.balls,airDrag=Math.pow(.998,h),impactDecay=Math.pow(.82,h),spinDrag=Math.pow(.987,h);
 let rest=quietPiles.get(s);
 if(!rest||rest.count!==b.length){rest={count:b.length,time:0};quietPiles.set(s,rest)}
 if(rest.time>=18){
  if(b.every((p,i)=>p===rest.items[i]&&!p.vx&&!p.vy&&!p.spin&&p.x===rest.x[i]&&p.y===rest.y[i]&&p.angle===rest.a[i])){
   s.cool=Math.max(0,s.cool-dt);return;
  }
  rest.time=0;
 }
 for(let step=0;step<steps&&!s.ended;step++){
  s.cool=Math.max(0,s.cool-h);
  for(const p of b){
   p.age=(p.age||0)+h;p.mergeLock=Math.max(0,(p.mergeLock||0)-h);p.impact=(p.impact||0)*impactDecay;
   p.angle=Number.isFinite(p.angle)?p.angle:0;p.spin=Number.isFinite(p.spin)?p.spin:0;
   p.vx=(Number.isFinite(p.vx)?p.vx:0)*airDrag;p.vy=Math.min(14,(Number.isFinite(p.vy)?p.vy:0)+.34*h);
   // Airborne pieces retain angular momentum. Only contacts apply torque.
   p.spin=clamp(p.spin*spinDrag,-.18,.18);
   if(Math.abs(p.spin)<.0006)p.spin=0;
   p.angle=(p.angle+p.spin*h)%(Math.PI*2);
   p.x+=p.vx*h;p.y+=p.vy*h
  }
  const geometries=b.map(fruitGeometry);
  function boundary(p,geometry,impulse=true){
   const [left,top,right,bottom]=geometry.bounds;
   if(p.x<wallInset-left){p.x=wallInset-left;if(impulse&&p.vx<0){p.impact=Math.max(p.impact,Math.min(1,-p.vx*.12));p.vx=Math.abs(p.vx)>1?-p.vx*.16:0}}
   if(p.x>320-wallInset-right){p.x=320-wallInset-right;if(impulse&&p.vx>0){p.impact=Math.max(p.impact,Math.min(1,p.vx*.12));p.vx=Math.abs(p.vx)>1?-p.vx*.16:0}}
   if(p.y>380-bottom){
    p.y=380-bottom;if(impulse&&p.vy>0){const v=p.vy;p.impact=Math.max(p.impact,Math.min(1,v*.11));p.vy=v>2?-v*.13:0;
     const radius=Math.max(6,bottom-fruitCenters[p.kind][1]);
     const drag=clamp((p.vx-radius*p.spin)/3,-.48*v,.48*v);
     p.vx-=drag;p.spin+=2*drag/radius;
     const brake=Math.min(1,.085*v/Math.max(.001,Math.abs(p.vx)));
     p.vx*=1-brake;p.spin*=1-brake;
     if(Math.abs(p.vx)<.055&&Math.abs(p.spin)*radius<.09)p.vx=p.spin=0;
    }
   }
  }
  for(let i=0;i<b.length;i++)boundary(b[i],geometries[i]);
  for(let iter=0;iter<14;iter++){
   let fused=false,worst=0;
   outer:for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
    const a=b[i],c=b[j],contact=fruitContactGeometry(geometries[i],geometries[j],c.x-a.x,c.y-a.y);
    if(!contact)continue;
    const {overlap,nx,ny}=contact,ra=radii[a.kind],rb=radii[c.kind];
    if(a.kind===c.kind&&fusionLevel(a.kind)<finalLevel&&!a.mergeLock&&!c.mergeLock){
     const kind=a.kind+1,[left,top,right,bottom]=fruitBounds[kind],x=clamp((a.x+c.x)/2,wallInset-left,320-wallInset-right),y=Math.min(380-bottom,(a.y+c.y)/2),points=10*(fusionLevel(kind)+1);
     const merged={kind,x,y,vx:(a.vx+c.vx)*.43,vy:Math.max(-2.2,(a.vy+c.vy)*.38-.6),angle:0,spin:0,age:Math.max(a.age,c.age)*.35,impact:.45,mergeLock:5};
     b.splice(j,1);b[i]=merged;geometries.splice(j,1);geometries[i]=fruitGeometry(merged);s.score+=points;
     if(fusionLevel(kind)===finalLevel){s.won=true;s.ended=true}
     onMerge?.({kind,x,y,points,from:[{kind:a.kind,x:a.x,y:a.y,angle:a.angle},{kind:c.kind,x:c.x,y:c.y,angle:c.angle}],ball:merged});
     fused=true;break outer;
    }
    worst=Math.max(worst,overlap);const ia=1/(ra*ra),ib=1/(rb*rb),total=ia+ib,correct=Math.max(0,overlap-.005)*.94/total;
    a.x-=nx*correct*ia;a.y-=ny*correct*ia;c.x+=nx*correct*ib;c.y+=ny*correct*ib;
    const dvx=c.vx-a.vx,dvy=c.vy-a.vy,vn=dvx*nx+dvy*ny;
    if(vn<0){
     const restitution=vn<-2?.14:0,jolt=-(1+restitution)*vn/total;
     a.vx-=nx*jolt*ia;a.vy-=ny*jolt*ia;c.vx+=nx*jolt*ib;c.vy+=ny*jolt*ib;
     // Contact slip includes both surface speeds. Disk inertia I=mr²/2.
     const tx=-ny,ty=nx,armA=.84*ra,armB=.84*rb;
     const slip=dvx*tx+dvy*ty-armA*a.spin-armB*c.spin;
     const friction=clamp(-slip/(3*total),-.47*jolt,.47*jolt);
     a.spin-=2*friction*ia/armA;c.spin-=2*friction*ib/armB;
     // Rolling resistance is load dependent and cannot reverse rotation.
     const stopA=.18*jolt*ia/armA,stopB=.18*jolt*ib/armB;
     a.spin-=clamp(a.spin,-stopA,stopA);c.spin-=clamp(c.spin,-stopB,stopB);
     a.vx-=tx*friction*ia;a.vy-=ty*friction*ia;c.vx+=tx*friction*ib;c.vy+=ty*friction*ib;
     const bump=Math.min(1,-vn*.10);a.impact=Math.max(a.impact,bump);c.impact=Math.max(c.impact,bump)
    }
   }
   for(let i=0;i<b.length;i++)boundary(b[i],geometries[i]);
   if(s.ended)break;
   if(fused)continue;
   if(iter>=2&&worst<.026)break;
  }
  const full=b.some((p,i)=>p.age>24&&p.y+geometries[i].bounds[1]<limitY);s.overflow=full?s.overflow+h:Math.max(0,s.overflow-3*h);
  if(s.overflow>=dangerTime||b.length>=75)s.ended=true;
  const quiet=!s.ended&&!s.overflow&&b.length&&b.every((p,i)=>!p.mergeLock&&p.y+geometries[i].bounds[1]>=limitY&&Math.abs(p.vx)<.065&&Math.abs(p.vy)<.12&&Math.abs(p.spin)*radii[p.kind]<.09);
  rest.time=quiet?rest.time+h:0;
  if(rest.time>=18){
   for(const p of b)p.spin=p.vx=p.vy=0;
   rest.items=b.slice();rest.x=b.map(p=>p.x);rest.y=b.map(p=>p.y);rest.a=b.map(p=>p.angle);
  }
 }
}
// Restore the natural silhouettes used before the spherical artwork.
function fruitDrawSprite(ctx,kind,x,y,r,scale=1,squash=0,alpha=1,angle=0){
 ctx.save();ctx.translate(x,y);
 if(angle){const ratio=r/radii[kind],[cx,cy]=fruitCenters[kind];ctx.translate(cx*ratio,cy*ratio);ctx.rotate(angle);ctx.translate(-cx*ratio,-cy*ratio)}
 ctx.scale(scale*(1+.07*squash),scale*(1-.09*squash));ctx.globalAlpha*=alpha;
 const size=r*2.35;if(fusionAtlas?.complete&&fusionAtlas.naturalWidth===2640){ctx.drawImage(fusionAtlas,(kind%11)*240,Math.floor(kind/11)*240,240,240,-size/2,-size/2,size,size)}else ctx.drawImage(fusionArtwork(kind),-size/2,-size/2,size,size);ctx.restore();
}
function fruitWidgetPreview(canvas){
 if(fusionAtlas&&!fusionAtlas.complete)fusionAtlas.addEventListener('load',()=>fruitWidgetPreview(canvas),{once:true});
 canvas.width=288;canvas.height=176;const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const bg=ctx.createLinearGradient(0,0,144,88);bg.addColorStop(0,'#fff1c8');bg.addColorStop(1,'#ffc4c9');ctx.fillStyle=bg;ctx.fillRect(0,0,144,88);
 ctx.fillStyle='#fff9';ctx.beginPath();ctx.roundRect(11,10,122,69,13);ctx.fill();ctx.strokeStyle='#e7a5a66b';ctx.lineWidth=1.5;ctx.stroke();
 ctx.setLineDash([3,3]);ctx.strokeStyle='#cf61765c';ctx.beginPath();ctx.moveTo(18,25);ctx.lineTo(126,25);ctx.stroke();ctx.setLineDash([]);
 for(const [kind,x,y,r] of [[9,92,59,25],[6,47,61,17],[4,24,64,11],[3,69,34,11],[2,39,39,9],[1,24,37,8]])fruitDrawSprite(ctx,kind,x,y,r);
 fruitDrawSprite(ctx,0,94,12,8);
}
const CAP=4,top=a=>a.at(-1),run=a=>{let n=0;for(let i=a.length-1;i>=0&&a[i]===top(a);i--)n++;return n};
// The same glass renderer is used by the board, moving tube and catalogue preview.
const colorTones=['#db4e83','#e5b02e','#20aa83','#397fdb','#9256c8','#e77643','#19aebf','#d9434b','#a2bf3b','#8a6045'];
const colorNames=['rosa','giallo','verde','blu','viola','arancione','turchese','rosso','lime','marrone'];
const colorComplete=t=>t.length===CAP&&t.every(v=>v===t[0]);
function colorPourAmount(s,a,b){
 if(a===b||!s.tubes[a]?.length||!s.tubes[b]||s.tubes[b].length===CAP||(s.tubes[b].length&&top(s.tubes[a])!==top(s.tubes[b])))return 0;
 return Math.min(run(s.tubes[a]),CAP-s.tubes[b].length);
}
function liquidLevels(t,removed=0,added=0,color){
 const levels=[];
 for(let i=0;i<t.length;i++){const value=t[i],amount=clamp(t.length-removed-i,0,1);if(amount<=0)continue;const last=levels.at(-1);if(last?.color===value)last.amount+=amount;else levels.push({color:value,amount})}
 if(added>0){const last=levels.at(-1);if(last?.color===color)last.amount+=added;else levels.push({color,amount:added})}
 return levels;
}
function glassTube(q,x,y,w,h,levels,angle=0,dark=false){
 q.save();q.translate(x,y);q.rotate(angle);q.scale(w/56,h/128);
 const body=()=>{q.beginPath();q.moveTo(-21,10);q.lineTo(-21,101);q.bezierCurveTo(-21,118,-12,124,0,124);q.bezierCurveTo(12,124,21,118,21,101);q.lineTo(21,10);q.closePath()};
 const cavity=()=>{q.beginPath();q.moveTo(-18,10);q.lineTo(-18,101);q.quadraticCurveTo(-18,119,0,120);q.quadraticCurveTo(18,119,18,101);q.lineTo(18,10);q.closePath()};
 body();const glass=q.createLinearGradient(-22,0,22,0);glass.addColorStop(0,dark?'#bbd5ee44':'#849eb73c');glass.addColorStop(.14,'#ffffff8c');glass.addColorStop(.27,'#ffffff16');glass.addColorStop(.7,'#c7e4ff16');glass.addColorStop(.92,dark?'#e4f2ff55':'#96aec94e');glass.addColorStop(1,'#ffffff74');q.fillStyle=glass;q.fill();
 q.save();cavity();q.clip();
 let total=levels.reduce((sum,v)=>sum+v.amount,0);const slope=clamp(-Math.tan(angle),-1.6,1.6);
 // Fill from top to bottom so the lower liquid occludes the upper fill.
 for(let i=levels.length-1;i>=0;i--){
  const {color,amount}=levels[i],base=colorTones[color]||palette[color]||'#95bfd8',surface=120-total*24.5;
  const left=surface-slope*20,right=surface+slope*20;
  const dye=q.createLinearGradient(-19,0,19,0);dye.addColorStop(0,shade(base,-.15));dye.addColorStop(.20,shade(base,.19));dye.addColorStop(.47,base);dye.addColorStop(.82,shade(base,-.10));dye.addColorStop(1,shade(base,-.25));
  q.beginPath();q.moveTo(-22,left-slope*2);q.quadraticCurveTo(0,surface+2.6,22,right+slope*2);q.lineTo(22,165);q.lineTo(-22,165);q.closePath();q.fillStyle=dye;q.fill();
  q.beginPath();q.moveTo(-18,surface-slope*18);q.quadraticCurveTo(0,surface+4,18,surface+slope*18);q.strokeStyle=shade(base,.56)+'cc';q.lineWidth=1.35;q.stroke();
  total-=amount;
 }
 // Specular highlights and a restrained glass caustic at the rounded bottom.
 const reflection=q.createLinearGradient(-19,0,19,0);reflection.addColorStop(0,'#ffffff00');reflection.addColorStop(.10,'#ffffff56');reflection.addColorStop(.21,'#ffffff0d');reflection.addColorStop(.76,'#ffffff00');reflection.addColorStop(.9,'#ffffff45');reflection.addColorStop(1,'#ffffff00');q.fillStyle=reflection;q.fillRect(-21,10,42,115);
 q.restore();body();q.strokeStyle=dark?'#c5d6ef88':'#8297ae85';q.lineWidth=1.45;q.stroke();
 q.beginPath();q.moveTo(-16,17);q.lineTo(-16,99);q.quadraticCurveTo(-16,113,-7,117);q.strokeStyle='#ffffffb8';q.lineWidth=2;q.lineCap='round';q.stroke();
 q.beginPath();q.moveTo(16,28);q.lineTo(16,96);q.strokeStyle='#ffffff64';q.lineWidth=1;q.stroke();
 q.beginPath();q.ellipse(0,8,24,5.4,0,0,Math.PI*2);const lip=q.createLinearGradient(0,2,0,14);lip.addColorStop(0,'#ffffffcf');lip.addColorStop(.5,dark?'#8facc9ad':'#c3d0dfb8');lip.addColorStop(1,'#ffffff82');q.fillStyle=lip;q.fill();q.strokeStyle=dark?'#dceaff9e':'#8ca0b6aa';q.lineWidth=1.1;q.stroke();
 q.beginPath();q.ellipse(0,7.2,19.5,2.9,0,0,Math.PI*2);q.fillStyle=dark?'#28354d90':'#98a9be50';q.fill();q.beginPath();q.ellipse(0,6.6,21,3.8,0,Math.PI,Math.PI*2);q.strokeStyle='#ffffffd8';q.stroke();
 q.restore();
}
function colorsWidgetPreview(canvas){
 canvas.width=480;canvas.height=300;const q=canvas.getContext('2d');q.scale(2,2);
 const bg=q.createLinearGradient(0,0,240,150);bg.addColorStop(0,'#e1eff8');bg.addColorStop(1,'#eadff5');q.fillStyle=bg;q.fillRect(0,0,240,150);
 const floor=q.createLinearGradient(0,104,0,150);floor.addColorStop(0,'#ffffff00');floor.addColorStop(1,'#ffffff70');q.fillStyle=floor;q.fillRect(0,104,240,46);
 const sets=[[0,3,2],[3,1,0,2],[1,1,3],[2,0,1,0]];
 for(let i=0;i<4;i++){const x=43+i*51,y=i%2?10:17;q.fillStyle='#7486ab26';q.beginPath();q.ellipse(x,y+124,19,3.8,0,0,Math.PI*2);q.fill();glassTube(q,x,y,53,128,liquidLevels(sets[i]))}
}

function colorsSolved(s){return s.tubes.every(t=>!t.length||(t.length===CAP&&t.every(v=>v===t[0])))}
function colorsMove(s,a,b){const n=colorPourAmount(s,a,b);if(!n)return false;const from=s.tubes[a],to=s.tubes[b];to.push(...from.splice(-n));s.moves++;return true}
// Scramble backwards using reversible legal pours; each generated board has a solution.
function validColorTubes(tubes){
 if(!Array.isArray(tubes)||tubes.length<5||tubes.length>12||!tubes.every(t=>Array.isArray(t)&&t.length<=CAP&&t.every(v=>Number.isInteger(v)&&v>=0&&v<tubes.length-2)))return false;
 const counts=Array(tubes.length-2).fill(0);for(const t of tubes)for(const v of t)counts[v]++;
 return counts.every(n=>n===CAP);
}
// 300 fixed, verified reversible puzzles, ordered by colour count and group-count lower bound.
// Each entry encodes bottom-to-top tubes, then a legal solution as pairs of base-36 tube indices.
const colorCampaign=[
 "//1110/0002/2212|4030234204",
 "2220//0001//1121|434123340210",
 "/1112/2202/0001/|2010312320",
 "2220///1112/0010|4101304314",
 "0220//1112//1002|430420034042",
 "/112/0002/2/1102|4313234241",
 "1110//0/2220/210|4202403234",
 "1120/0002/112//2|1401042402",
 "202//1112/2/0001|30010310204234",
 "220/0/1110/2210/|302404320314",
 "0002/21//112/012|32421302431240",
 "1110/020//220/12|31121301214340",
 "0021/001//1/2212|02234013430410",
 "1121/0/0/2220/10|124204320340",
 "1202/1110/002/2/|230310020310",
 "112/2/2/0001/012|24410140323402",
 "1102/220/10/120/|3412033102032432",
 "012//221/001/201|4132434021020103",
 "2021/20/001/112/|02302312010201",
 "01/2001/21//2201|4312024010234121",
 "031/2221/1/0003//3321|0424541451053530",
 "0001/1/301//2331/2223|21014120544254",
 "1110/3302/130/0/2223/|23421413210320",
 "1120/3331/1002/3220//|35244302042512342031",
 "1113//23/2220/30/0013|02525045243523",
 "332/20/0002//3112/113|20120150414504",
 "/0002/3320/3/123/1112|5043102140205423",
 "2223/1003//1112/0303/|4212414202301413",
 "2/3301/112/3301/002/2|0225451214323431",
 "2230/30/1112//0332/10|1505014041205425",
 "0002//23/123/1113/302|312135025241435015",
 "3121/3330/0002/21//21|045434250504121035",
 "3321//0001/2330/21/12|0450244504323034",
 "/113/023/0332/220/110|214524103452301523",
 "0012/332/0031/23//112|1531532503052102",
 "32//32/0132/0003/1112|322032010251354234",
 "2213/3/0021/113//0023|0153310323255025",
 "/1332/3312//0001/0212|20505323155012433145",
 "/2220/2001/13/3313/01|4345253453122521",
 "3332/1/1/0002/2031/21|2151410535404345",
 "/1123/0032//0013/2231|50135321154204234124",
 "2221//3030/1/001/3321|5343032450252425",
 "/113/113/203/0220/023|21101235435045345354",
 "2323//1112/0102/3003/|3501054034253243400150",
 "3320/10/2210/3321/10/|0554241545322141023230",
 "/12/321/1012/3330/002|30152131503545203124",
 "120//201/321/3331/002|21203152050232104043",
 "1223/10/1103/2230/30/|15352342253421040310",
 "32//112/032/0113/0032|31520145213042505343",
 "0303/320/1112/10/223/|05540140131401243023",
 "1113/2204/04/330//440/2213|54432532151263036016",
 "2/1110/4440/0032//332/4123|34456350351360612362",
 "332/32/4441//1123/402/0001|13034143105364245625",
 "14/0010//441/224/3331/2203|045365161030614364",
 "1114/0432/0001/4432/223/3/|16413646153503201312",
 "4412//112/0443/3330/2/0012|650560254634023063",
 "112//001/212/3334/4440/302|303263032056624564",
 "112/3340/2//3301/4442/0021|026040145262461541",
 "4440/20/3334/20//1112/1320|14636134042062536531",
 "24/3312/0002/4/4/3312/1104|40031063502062511615",
 "4440/3320/2201/3342/01/1/1|56261231460430241231",
 "12/2/4441/3312/2/0004/3031|10340460233063526563",
 "4302/330/220/442/1114/310/|5626023243165406053015",
 "42//1143/202/1102/004/3334|3140340113655026204524",
 "3332/2224/3440/01//4101/01|3664545654263615012502",
 "34/0014/4221/3332/1104//20|1040462414612536560230",
 "/0014/2243//3313/4401/2201|406320434053121356256126",
 "34//220/2204/0034/1113/134|3106416132462456326056",
 "320/003/4443/2402/113/112/|1435300150462632034560",
 "4/0004/4/24/3112/1103/3223|1202506032635106434564",
 "/1243/2334/0004/0243/1112/|104026413616413420125215",
 "0001//12/4432/12/3323/4401|4121314253510235626063",
 "1/401/3330/1/0230/441/2224|01135365214142461451",
 "02/3331/21/431/442/12/0004|32542515314064026043",
 "113/440/23/0023/2213//4401|4532256432051640636124",
 "13/0004/334/2213/2204//141|3042636515250230064134",
 "3/13/2402/0001/13/4442/213|046014614041562631232526",
 "13/1440/4210/41/2202/3330/|265605201642301310462432",
 "3321/3301/420/4441/202//10|264265061614024524013632",
 "113/2221/0340/304//21/4430|642460362634230342155051",
 "4142/0421///0003/3331/4212|6316311263026206030116534514",
 "/3324/101/220/41/0041/3324|200423544215641654356361",
 "4430/1120/0/320/2443//1132|15233562316305400340144216",
 "30/430//2221/120/1440/3314|02421252105135436154655406",
 "3324//30/1113/2210/4240/04|614226563251010543545120",
 "4023//0001/5542/223/3/1114/3554|0545340463260230707357",
 "/5550/4101/4443/3335/221/02/012|765065201626412070343267",
 "4442/1143/23/1130/3550//220/550|371365754547062462341013",
 "250/4310/4441/110/20/5552//3332|401621063654051374174021",
 "/1110/0004/5/445/3331/4252/2325|7367466324127651756746",
 "2205/1113/1224/005//4443/35/305|746304347003675725172021",
 "431/334//2110/5554/221/0004/523|050710406052713632357574",
 "5532/0045/2/4445/112/3032//1103|02547556065765103013427174",
 "0003/5552/134/223/34//5112/1404|25450375703224137527636761",
 "5501/5512/4/3331/44/2032/4/0021|6242761716065436535074070154",
 "/1/551/2225/0014/2154/3340/0334|50404264762135607652517453",
 "5440/31//5531/2351/223/441/0002|32421235435141547462070630",
 "//5553/4031/2113/2445/0004/3212|7071703143412752046537365345",
 "342/5553//42/502/0001/3314/1142|32724002736303571067450614",
 "/501/001/151/240/2235/4445/3332|32302313504212614674105754",
 "42/12/1134//3331/0005/5542/4052|73631303412657602476127507",
 "004/4/3304/1150/2225/1553//2143|20320120527271365675463547",
 "2424//054/3331/1112/0003/525/54|21620706700146602734765352",
 "0054/3312/1102/3302/4/4/24/5551|540664162636237212073031",
 "/441/5532/003/2201/4423/13/5510|56362573602047761643725415",
 "/23/553/0012/4415/342/0042/1153|1051612042563170507243643763",
 "3224/1//2451/0004/021/5514/3353|6235615102053632705342457670",
 "10/5553//4421/3210/0140/334/225|50405654053040431471376364",
 "0541/5550//3332/12/421/2004/341|5245277404673507160160567537",
 "4445/003/3112//220/43/1535/1250|6361630315714173742426520567",
 "13/13//0013/2503/4442/4225/5501|4232020312317147734767546465",
 "4442/1003/215//50/150/4215/3332|5462432554266576171315026206",
 "1123/0505/004/2254/1132//4/3354|75523525651712132132720740034704",
 "325/220/4441/1250//3335/50/4101|3461035636140331507374732372",
 "5530//3503//4230/4442/2112/1150|7103201323432724524142015470626762",
 "4334/5/1110/1002/045/5/3224/235|51417104647067064024373423",
 "0013/1434///2223/4013/5552/5014|127213535712037157014364706725",
 "1534/2220/3314/545//003/1145/20|0405246030643403265275061571",
 "413/53//2205/2205/0153/113/4404|520112455162560631457073350743",
 "440/331/224/105/51/0205/3315/24|4172645434055357352027136316",
 "1224/1405/54/405/0015/231/3332/|371731234727451401601351560501",
 "5350/2110/5332/302/4441/042//15|360370651347175154352123020320",
 "2353//4405//5035/0312/0442/1112|01234003044142435070576051256265",
 "5503/1045//3/1112/203/0452/4423|52037350235765751617016067451641",
 "4430/10//2212/4450/352/510/3315|024235623612535461057646407175",
 "4410/2216/5505/50//4436/1162/60/3332|2427423723725702171481406158670605",
 "2/0116/62/5332/2/3556/4441/1563/0004|4232732057725735126186731781",
 "/4565/0004/06/6113/2236/1124/552/334|701753684513061781586546213432",
 "5332/641/4446/0516/006//335/2220/151|818634451825125138637407063034",
 "6665/1424/0062/3314/3114/5532///0052|3617671656478634532608174120348528",
 "510/360/4432/2221/4436/10/6610//5553|670515410657651635814123210842",
 "323/1145/3606/06/1130/440/2226//5554|273723672702060245538518421514",
 "/1436/4443//6002/3365/5502/5620/1112|60737063174043567480765421151281",
 "1346/3334/1112/005/5/5506/2246/4206/|435878086857603573761707260120",
 "0003//1224/5102/434/43/6665/553/2116|514541255432073071678683283237",
 "5060/120/4443/1114/265//650/3335/226|050865468401157660462732181348",
 "1156/2242/4353/6665/35/1104/0024/03/|27482824745262167512380308615605",
 "0012/5534//3364/14/0016/5526/64/2231|32537467064284125037811368040516",
 "0001/1436/536//46/356/2220/2554/4113|13254353745715821481254872016076",
 "5513/4440//6213/5564/223/3/6601/1020|3273655202878516863835414308760473",
 "2234/4556/56//436/356/0024/0031/1112|53245243134512416186780105607567",
 "6641//4421/6602//0241/3501/3335/5502|546421044150543235652484028503766867",
 "1150/224//6654/513/663/052/3314/0024|32826863128106687245470470345735",
 "3552/641/1165/206//3336/45/0014/2204|24647617861623313872038704513805",
 "/424/365/1145/0001/6642/25/3331/0625|30608013201656512531438673857284",
 "4462/2256/1/4430/1/3325/6630/0015/51|42825874840510147251376763063530",
 "463//6132/335/6614/0014/224/552/1005|41618326765137035485234804102842",
 "0004/6641/225/2263/415//31/5563/0413|65428684144576368437147104272380",
 "2210/660/3440/442//351/0551/531/3662|01706454560475672616833023258185",
 "3346/621/5225/01//5564/264/0003/1134|64843154780673562504801812612625",
 "4403/21//0054/6660/3365/2251/4321/51|71628268581276160740547537380370",
 "/665/461/0051/4405/531/4223/2206/331|5080854158302072357368431521672464",
 "36/4441/136/16/2251/0054/2203/5503/6|230320383260127051427645576546",
 "6535/2226/45/2106/003//4441/365/1103|75020402307087472534846310383162",
 "1546/2035/2221///3336/4065/4461/0015|8313047863541574076416038068202167",
 "4413/60//3336/0615/2225/605/441/1205|42478662811641316452618503780807",
 "/1245/664/235/3062/0005/1116/2334/54|80381821105870416437424513167473",
 "/345/2331/41/1664/3016/2226/545/0005|50357143734017541387581560242526",
 "5512//3335/0316/106/4424/220/106/546|7184416758315685063028473273047480",
 "5660/63/515/205/441/2220/4143/330/16|2307804828327317670164206864365635",
 "604//0034/220/325/1126/1145/556/3643|0121820370816458478028325361435684",
 "1115/52/6610/32/2335/4042/0453//6640|5331634643146156018527208657656782",
 "/5514/6254/3365/121/330/0041/6602/42|8018414064143126702168207637562753",
 "/16/6640/005/2561/331/5243/2201/4435|45147183276826514285346873674674",
 "51/4460//3364/651/6332/401/2225/0150|6204864216408082683670141657345354",
 "2210/6624/130/5553/664/1014/4253//03|278207545085285752680238636016461041",
 "20/340/4663//240/1152/5553/2116/6304|1340810383501481217228614256754070",
 "315/665/216/4001/4223//3345/0024/165|6581051521327681022872376346424306",
 "6031/5550/32/5041/42/2/6661/3443/012|8238247245740834022713628238080631",
 "646/2236/1145/215//4436/0031/0025/53|540423021485384063145425327871643176",
 "713/5553/6667/1110/0527/643/73//4004/2242|6046570794853817954941840320065852",
 "35/2224/715/6437/4373/1112/0004//6665/075|9720073943498740301451346438259296",
 "/3575/10/2226/4442/0001/3351/7736/4765/61|1069805925609239894318107917768748",
 "/2263/7171/4536/5550//0001/6637/2247/4431|20258575202590721231176092893246813439",
 "/1332/5520/417/2207/6006/4446/3317/5561/7|3979734924831217585031654085246328",
 "5537//5506/314/7771/2224/064/3321/64/1006|6183312873682651439896390430750702",
 "607/2664/107/1140/5537//07/4451/2226/3335|052556300265804513102672974974183732",
 "2217//3334/5127/0027/1665/6640//4401/5537|018731684143079184263068925956375793",
 "023/20/5576//1223/664/7775/0061/3354/4114|9593897359682775268240081701417034",
 "1164/7773/2217/3330/504/2240/1650//4/6556|5708454790589437136764216909260625",
 "/4474//2226/0005/5052/5137/1717/6663/3314|10129101727972976289386967465350540665",
 "1145/3343//2276/7110/5546/0056/2204/7736/|398959691875526547057601401281483837",
 "7770/6675/12/6604/321/5553/441//2432/0031|46248492628986364854941509391013",
 "5152/13/763/0004/4447/6605/7726/2113/253/|892119625806790871018068467834532526",
 "71/2256/557/2256/37/13/664/4471/0003/0314|7047968490540594897067162012363231",
 "2225/65//1113/7771/4460/05/3605/4370/2643|716286125676753743849702875195915890",
 "451/71/3336/6647/257/57/3401/2226/0005/14|3410930980410430514569736874236062",
 "0643/73/51/2273/0005/3224/41/15/7741/6665|2672864267310180389256065315810940",
 "772/0065//4446/7715/53/2103/1123/423/6605|728262524515959619613978640686384740",
 "0157//2257/3330/47/6661/1124/5424/57/0036|218104416474762062087456950630879390",
 "557/26/667/42/0026/5470/72/1114/3304/3315|2012426134064173545653059597838489",
 "142/3217/3342/2//0017/5557/6610/3660/4457|941420035415026450137570858796292881",
 "04/210/704//5336/1157/3374/5104/2225/6667|730362237110562085171892624946547574",
 "0521/565/3006/7770//4447/251/421/332/6631|640794746107879810190129322028765375",
 "024/5573/5531/2231/6667//0061/3214/4/7704|787508079865250935327317416496271912",
 "4773/6635/3726/3445/0004/061/551/721//221|755825987968162936012043073032125145",
 "/1152/0413/0006/5771//2573/6723/4442/6653|60702017904264456494397675798614212823",
 "4410/1136/442//3376/5557/2132/0067/67/250|788362177897485443956107140629619620",
 "1773/35/002/3446/6115/0063/51/7745/226/42|7192416438163901790731514084542825",
 "1176//6413/34/224/7770/5513/5506/0062/423|3423639326429429725702848205786067",
 "3337/076//020/76/5513/4441/5506/2427/1162|724184379812926901831486387350315957",
 "4345//2227/17/6602/0674/3335/1110/04/7565|580108610625428091535954489491397837",
 "647/43/2043/6661/5504/2273//1115/723/0057|26561886415021582482457498940801593730",
 "4343//7770/116/53/664/5563/2104/0025/2271|014105600163647050358493279289787397",
 "403/6601/2274/13//2275/5556/771/6413/0034|843404188328019880941981615673255752",
 "3331/1465/005/2246/710//7223/7756/440/516|84127915183595016038196391297976424164",
 "0021/4414//3315/665/6630/27/772/1027/5543|863403628776065827809538191891495354",
 "342//5543/6671/2/0074/4327/0075/5661/1132|61946029049602396031898326567228755157",
 "0036//6005/5574/2221/674/1123/74/1374/365|81317138235185579395058069092025486468",
 "2242/6/436/7747/5573/346/1123/5001/6/0015|18610652285045523421026032439476967947",
 "1115//4635/4056/7245/7770/0036//3216/2234|6787374394210131809289683628434956542732",
 "5470/2116/4420/3270/5521/667/70/156/3334/|09366953293615234175430647028270173183",
 "0004/176/4441/3325/5532//0527/76/216/3176|91781517859767892968364302914938640639",
 "6/5532/5474/26/3320/7302/4416/1110/6/7750|0883403853145015439054916895706726252612",
 "5427/115//6612/004/257/662/4075/4317/3330|0206048270571072503583653197637689486478",
 "1126/476/0003/3317/5534/5226//241/0754/76|06195696190539814170713043578554238982",
 "6631//0057/5523/1674/4747/143/0051/3/2226|68514556516541060840762138649072392327",
 "2263/6554/31/7774//4631/6252/001/753/0041|5427058294525095747915183501873860676016",
 "0116/2275/0002/67/4462/13/4461/3573/75/53|791895717989182138415703656443054602",
 "/1742/4426/1725/7751/0164/26/3335/0003/65|90296930162612705236594540143413538758",
 "2220/881/7756/3337/0016/3557/864/441/5208//641|a91979a72a674a816a6126523256354908848068",
 "5552//2227/1186/0076/3/7784/5843/863/1103/4460|9575853148a96781a17a683746260278943970",
 "75/332/4027//4435/1110/8885/2875/6437/6661/002|7327400312706376808427a7412a42825a9589",
 "7773/0073/2564/6642/8861/52//0082/4418/335/115|36766587234824295295a58a38094374191017",
 "01/8340/5558/30/41/4314/6887/10/2223/7775/6662|130470307451478314571353452192a869616a",
 "7782/3505/6771/8884/1123/441/3205/6664/003/25/|6a1a619a69484909248618541a167535032072",
 "7778/2223/51/6015//001/336/4446/7882/8436/5051|96a43a342554a2a335a2736396971681088908",
 "201/1/3873/3365/4225/7764/8887/1/6006/551/4420|7991398301870749a7382340a05a4a5865252623",
 "82/182/7708/4445/5172/6661/3364//0058/3372/501|9747174907a421a2108051a84134846328926569",
 "48/7006/418/218//6271/3335/0048/3667/1227/5554|740334242302537285181791519539a253856a86",
 "6024/7226/831/1/0005//5663/2583/4448/7771/5813|3225a3a52373a7637247a782081601049560761791",
 "8//5556/6664/1337/008/5221/3734/2180/4182/7740|50a11585803a68969098a979234a747a4761628418",
 "8848/3306/62/776/3351/1147/0012/4027//862/5554|98622832127392095378054690715765a94a791614",
 "8073/6173//0004//5538/4662/1153/4428/7758/2261|0452741492798210175468a7a1618a689509380302",
 "6603/4447//538/352/4218/581/7775/118/0063/2260|526563825832450346933473a09a096317a05a15",
 "8886/1116/05/253/5862/4440/72/0014/63/773/3725|39a33298a663a98a6943044818402452757172",
 "1176/4480/8817/226/7264/0552/004//156/537/3338|07874634475443095815a194249a201289618065",
 "1103/24/4646/5576/8827//746/0057/228/3338/1105|2535652125436112764136849409a381a07307a0",
 "/7751/076/2257/660/5510/8846/8442/3330/1823/41|20545a32601a1521420435829879679396a97a67",
 "0042/5552/1168/4413/0016/7775/6328/3764//82/38|9869a96808296a7072461851753a26a743320304",
 "0552/57/1147/7335/886/4807/84/3301/201/226/664|2149624651785756a59a25820978303713018098",
 "7710//1184/3305/8824/6625/2663/05/054/7713/824|5131718a8108389363784754a72765a6464a2a920209",
 "105/687/0532/6667/8832/7752//1114/52/4430/4380|46868056089058a01526351a3142a4a923289379029a07",
 "0247/2213//1048/3338/1125/5567/0067/4468/6578/|9a923a726202308a594a679689087905143007135135",
 "263/6815/4476/3328/446/2208/1150/001/57/775/83|24a08219715a3a67685716351a03984001502924",
 "86/5514/3547/0221/4408/2286/1776/3008//3351/67|a8a0506a68287512360a405047351624962991737929",
 "1860//7352/0/8836/7773/3240/5548/460/1114/6225|01618131087067482654a2a38a637898274626250490",
 "4441/65/5883/6645/7227/2830/620/8370/1117/350/|7a69475a9a25914659847479253257650830361216",
 "7442/25/53/446/3806/003/778/662/1513/8870/5112|a7828a4352458146a8249512a271370103906960",
 "027/4317/5531/881/323/0048/4664/775//2208/6651|a37a38289317530718414024a214616a5616950905",
 "06/2643/5548/468/887/1114/6057/73/0031/37/2225|179423791247673430538501236289680816a2a1",
 "668/234/8815/5546/003/1162/774/34/7758/02/1032|7659a9351347a11791948028a42a02505a39836986",
 "65/4441/1681/7774/25/30/535/6602/883/7180/0223|6040a87a5765a406859a98197a29702820319293",
 "/87/515/2238/4113/6672/3445/0547/0027/138/6608|7110a980913162762749426436588396a829505a7278",
 "2271/568/887/3332/0467//3080/7251/61/5546/4401|75a80802856a161871702762a6989a4791484a643063",
 "06/5576/8824/36/7720/220/5510/413/8814/63/1743|307993a309657619a7274087a1508a244528146a61",
 "6/5176//8447/356/7701/3825/3382/0002/1856/4412|a2905a1069624072825831941597a919413a76634667",
 "8112/663/4125/543/0063//7772/1064/8854/7853/20|3595298345157347a40a712a027427329383986a6908",
 "03/2130/1471/6665/4225/7735/7241/4886/30/8850/|180190801821596158259a3a4a737926126764416574",
 "5537/412/62/774/005/8808/876/1425/26/0416/3331|747173128628929117396203a763560a9140595694",
 "7486/5551/2203//8893/693/5727/1112/063/0076/98/4449|23538343549505a0854a04ba280b6090897262176016",
 "262/643/5514/93/8883/7717/9998/125/446/005/3001/762|b079138b211807b001705b57a2b543276492a93a63",
 "5737/9992/0043/6661/1537/0014//4416/2895//5237/8882|09064946840904a926a652ba1a3573818ba84a74542725",
 "2292/8880/9003/6664/6157/4992/7/57/7/3351/1448/0315|8776b84678489b9829b4b91ba13a2b075752a5024a4307",
 "286/9993/16/551/4337/0028/2854//8441/0036/7779/5216|07b25027b397b519823268b663a1064a4b9b8468500695",
 "7736//6734/5550/9928/1115/2268/6048/1037//0992/3448|697971b9b121062b0b80208b78627238a6495346a48a85",
 "70/69/1432/8979/3367/4406/8885/0240//2279/1113/5556|183851759850759379072940b43038a24124252a6b63",
 "6673//5547/473/73/0952/2263/8884/6092/1118/104/9905|01346141200460342356b2a373ab52978658b59a8b8508",
 "3680/8865/9229/2284//5005/447/1191/3313/07/667/9457|b6695b36940959b51503b6a42b0a1a312380787bb28780",
 "0058/2290/7774//9385/10/9513/4442/316/8896/7215/663|4315989149090350a3b48b648648656314467127a5a1a2",
 "112/583/667/92/74/2258/476/0004/3379/0539/1149/8856|30a34a8393b62891626484b9185b1b590591a6a07679",
 "2760/4496/7310/96/8835//1496/3309/8871/04/5551/2227|15356513636191a6290926864a73792782470548b202b0",
 "4441/7736/3680/9292/5458/220//6776/8890/0/1193/3551|3689255956383642832812a1a30aba4b40b4721b71272b",
 "6625//6638/90/1280/90/5589/1140/2289/7717/3375/4434|415131653571b724b2857b684306408347a69a9708a92a02",
 "43/2254/19/8887/36/6119/7753/963/8129/7004/552/0046|67828a525870470475b510279bb0169b39a182386a96",
 "2485//9079/0064/7772/395/3309/8121/448/6668/321/551|a1717ab15b710b4a65259780380708a024392352636a5a",
 "7774//41/4220/8887/961/0059/683/1293/3349/2605/5561|5287b25b6885a63a9583280992794074b76ba6a73a23",
 "6663/2012/1109/8174/774/3304/829/5559/0732/8865/94/|5bab3b6a864b7a082a3452169785842812901832613669",
 "9952//3119/6669/8765/8771/5530/7813/20/4402/830/442|6a9b810891b8a19b6a067a20463072592943a2a745745754",
 "7778/6605/35/4476/9915/6448/0089//1123/8292/305/213|a71742a1278bba984b2a64569489b89b69091631305315",
 "3114/7705///8876/2676/9125/0092/1852/3338/9440/4956|b3534354536b866518a10a6075b2b7ab82766a981741840809",
 "6980/2229/0/3981/9330//7541/2747/5543/410/8871/6665|650292a53595427a76840310a7893a69306876b84317040b",
 "3385/2660/2215//998/5437/0043/79/6678/258/1171/4049|948309b74329740360a25a50b665b65b87a716182a951929",
 "058/4415/1730/6625/3459/7770/9908//6638/3219/2241/8|170b6b076037208b5046a19628472512a492399a89384194",
 "/4452/59/6713/2115/8890/4468/3375/62/7720/1360/9980|a050b0906b52a6b519412b3a72347398a7394a1284681683",
 "3197/1546/46/997/8889//2826/7354/0006/3301/554/7212|2515721265a217859103b67a98407937b16b0364b6017b90",
 "/5902//8870/6637/1390/4469/7532/1117/4302/9552/8864|1250729210a2309079a75195b943616b1a96715949873785b4b3",
 "57/625/3342/7835/2347//6620/0094/1609/8884/957/1119|a0311a752140453487952542396861141603a07a8786ba8b",
 "5024/9976/3553/834/7762/004/1192/24/8785//6689/1130|05576079a63947b50714052b82208a8132a838b24a14616b",
 "27/0227/880/1195/1664/73/6659/3057/4448/803/93/9152|1070b15a7b05107221979129a789326a3ab262b348ba4634",
 "4439/8891/4820/0553/360/7089/62//112/7774/2369/5561|242787187651b8072517a751ab45a06a4604b692343b025359",
 "/8886/2443/4240/1920/3350/6605/1375//1129/7795/9867|6070a058504825b7389a1b6832b639b123ab7a9275424b4997",
 "9880/443/9543/8271/551//0996/63/1364/7761/2257/2008|94218298758785a9671548a4213839243a6206b00302b6ab",
 "338/841/2034/71/9084//0081/4771/5596/9257/6693/2265|65317597730627a215b94117416120268b46a8ba842b989b94",
 "1180/705/3418/8705/7691/2228//6905/4442/5/3369/9367|7907391913207642b136a73153032085ba28b24b7b47a741a2",
 "7641/2280/5621/08/675/9931/3994/881/7704/3603/4552/|2b0b57951913807b379383a121294aa2840a6a094094596569",
 "8823/621/510/4447/7896/3530/1105/993/7762//250/4869|a95929576a6921165aa2811a487505b40ab1474b813484b03b",
 "/629/2440/428/5517/7809/3351/89/0029/3318/1674/5667|7037801050388128235895a31257baa5ab69b1459ab64a6496",
 "0642/5471/3558/773/828/403/6641/9995/9382//112/7060|8948a9491a0984246a063513615806b5b6b0503b1572218278",
 "7732/6669/152/432/1940//5843/9118/0007/6945/8785/32|2505a2b33560033b8048929463a6a043194976746a26974291"
];
function decodeColorPuzzle(index){
 const [layout,path]=colorCampaign[index].split('|'),decode=c=>parseInt(c,36);
 const tubes=layout.split('/').map(t=>[...t].map(decode)),solution=[];
 for(let i=0;i<path.length;i+=2)solution.push([decode(path[i]),decode(path[i+1])]);
 return {tubes,solution};
}
// Every legal move reduces the number of contiguous colour groups by at most one.
// This gives a certified lower bound (not necessarily an optimal solution length).
function colorsDifficulty(tubes){
 const colors=tubes.length-2,groups=tubes.reduce((sum,t)=>sum+t.filter((v,i)=>!i||v!==t[i-1]).length,0);
 return {colors,tubes:tubes.length,minimumMoves:groups-colors};
}
function extraColorPuzzle(random){
 // Generate fresh expert boards by reversing legal pours. Bound the work on phones.
 // The pre-verified expert boards provide a fallback if the random candidate is simpler.
 const count=10;
 for(let attempt=0;attempt<14;attempt++){
  const tubes=Array.from({length:count},(_,i)=>Array(CAP).fill(i)).concat([[],[]]),solution=[];
  for(let step=0;step<95;step++){
   const options=[];let total=0;
   for(let a=0;a<tubes.length;a++)for(let b=0;b<tubes.length;b++){
    const from=tubes[a],to=tubes[b];
    if(a===b||!from.length||to.length===CAP||top(from)===top(to)||solution[0]?.[0]===a&&solution[0]?.[1]===b)continue;
    const streak=run(from),max=Math.min(CAP-to.length,streak-Number(streak<from.length));
    for(let n=1;n<=max;n++){
     if(!to.length&&n===from.length)continue;
     const gain=Number(n<streak)+Number(!!to.length)-1,weight=gain>0?5:gain===0?1:.25;
     total+=weight;options.push([a,b,n,total]);
    }
   }
   if(!options.length)break;
   const pick=random()*total,[a,b,n]=options.find(o=>o[3]>pick)||options.at(-1);
   tubes[b].push(...tubes[a].splice(-n));solution.unshift([b,a]);
   if(colorsDifficulty(tubes).minimumMoves>=24)return {tubes,solution};
  }
 }
 const expert=decodeColorPuzzle(294+rand(6,random));
 const shuffle=arr=>{for(let i=arr.length-1;i>0;i--){const j=rand(i+1,random);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
 const order=shuffle(expert.tubes.map((_,i)=>i)),colors=shuffle(Array.from({length:count},(_,i)=>i)),inverse=[];
 order.forEach((v,i)=>inverse[v]=i);
 return {tubes:order.map(i=>expert.tubes[i].map(v=>colors[v])),solution:expert.solution.map(([a,b])=>[inverse[a],inverse[b]])};
}
function newColors(level=1,random=Math.random){
 level=Number.isSafeInteger(level)&&level>=1?level:1;
 const {tubes,solution}=level<=colorCampaign.length?decodeColorPuzzle(level-1):extraColorPuzzle(random);
 return {level,score:level-1,tubes,moves:0,initial:tubes.map(t=>t.slice()),solution,ended:false};
}
const rules={snakeSkins,snakeScenes,snakeFoods,snakeChooseFood,snakeUnlocked,snakeCanCustomize,towerMaterials,towerBackgrounds,towerUnlocked,towerCanCustomize,memoryDifficulty,newMemory,memoryMatch,newTower,towerDrop,towerBounds,towerMoving,towerTolerance,towerSpeed,towerOverview,towerAdvance,restoreTower,newSnake,snakeTurn,snakeStep,snakeQueueTurn,snakeTrace,newFruit,fruitDrop,fruitStep,fruitContact,fruitBounds,fruitGeometry,fusionModes,fusionMode,fruitNames,newColors,colorsMove,colorsSolved,colorPourAmount,colorsDifficulty};
function mount(c){
 let cleanupFusion=()=>{};
 const {game,board,controls,update,setMessage,listen,onCleanup}=c,id=game.id;
 const factories={'memory-mici':newMemory,'torre-mici':newTower,'serpente-mici':newSnake,'frutti-mici':newFruit,'colori-mici':newColors};
 const baseKey='emmaExtraRound_v1_'+id+'_'+(window.LoveAuth?.role||'anteprima'),modeKey=baseKey+'_mode';let mode='errors';
 if(id==='memory-mici')try{if(localStorage.getItem(modeKey)==='time')mode='time'}catch(_){}
 let fruitMode='fruit';
 if(id==='frutti-mici')try{fruitMode=fusionMode(localStorage.getItem(baseKey+'_fusionmode')).id}catch(_){}
 const recordKey=()=>id==='memory-mici'&&mode==='time'?'memory-mici-time':id==='frutti-mici'?fusionMode(fruitMode).record:id;
 const fruitRoundKey=()=>fruitMode==='fruit'?baseKey:baseKey+'_'+fruitMode;
 let key=id==='frutti-mici'?fruitRoundKey():mode==='time'?baseKey+'_time':baseKey;
 const loadSaved=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch(_){return null}};
 let saved=loadSaved();
 const valid=s=>s&&Number.isSafeInteger(s.score)&&s.score>=0&&({'memory-mici':()=>Array.isArray(s.cards)&&Array.isArray(s.matched)&&s.cards.length>=12&&s.cards.length<=42&&s.cards.every(v=>Number.isInteger(v)&&v>=0&&v<memoryNames.length)&&Number.isInteger(s.level),'torre-mici':()=>Array.isArray(s.stack)&&s.stack.length>0&&s.stack.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.w)),'serpente-mici':()=>Array.isArray(s.body)&&s.body.length>0&&dirs[s.dir]&&dirs[s.next],'frutti-mici':()=>{const offset=fusionMode(fruitMode).offset,inMode=k=>Number.isInteger(k)&&k>=offset&&k<=offset+finalLevel;return (!s.theme||s.theme===fruitMode)&&inMode(s.next)&&inMode(s.queued)&&Array.isArray(s.balls)&&s.balls.length<=75&&s.balls.every(p=>inMode(p.kind)&&Number.isFinite(p.x)&&Number.isFinite(p.y))},'colori-mici':()=>Number.isSafeInteger(s.level)&&s.level>=1&&Number.isSafeInteger(s.moves)&&s.moves>=0&&validColorTubes(s.tubes)&&validColorTubes(s.initial)&&s.initial.length===s.tubes.length})[id]();
 const createState=()=>id==='memory-mici'?newMemory(1,Math.random,mode):id==='frutti-mici'?newFruit(Math.random,fruitMode):factories[id]();
 const restore=saved=>{if(id==='torre-mici')return restoreTower(saved?.state);const s=valid(saved?.state)?saved.state:createState();if(id==='frutti-mici'){s.theme=fruitMode;if(s.balls.some(p=>fusionLevel(p.kind)===finalLevel))s.won=s.ended=true;}if(id==='memory-mici'){s.mode=mode;if(!Number.isFinite(s.remainingMs))s.remainingMs=memoryDifficulty(s.level,s.cards.length/2).timeMs;if(typeof s.previewed!=='boolean')s.previewed=s.matched.length>0||s.mistakes>0;if(s.difficultyVersion!==3&&!s.previewed&&!s.ended&&!s.matched.length&&!s.mistakes){const difficulty=memoryDifficulty(s.level,s.cards.length/2);s.limit=difficulty.limit;s.remainingMs=difficulty.timeMs;s.difficultyVersion=3}}return s};
 let state=restore(saved),best=Number.isSafeInteger(saved?.best)?saved.best:0,frame=0,timeout=0,disposed=false;
 const el=(tag,cls,text)=>{const a=document.createElement(tag);a.className=cls||'';if(text!=null)a.textContent=text;return a};
 const button=(cls,label,fn)=>{const a=el('button',cls,label);a.type='button';a.addEventListener('click',fn);return a};
 const leveled=id==='memory-mici'||id==='colori-mici';
 let replaying=leveled&&saved?.replaying===true,parked=leveled&&valid(saved?.parked)?saved.parked:null,trial=null;
 const highestLevel=()=>{const remote=c.getRecord?.(recordKey());return Math.max(0,best,Number.isSafeInteger(remote)?remote:0)};
 const freshLevel=(level,minimum=0)=>id==='memory-mici'?newMemory(level,Math.random,mode,minimum):newColors(level);
 function selectLevel(level){
  const high=highestLevel();if(!Number.isSafeInteger(level)||level<1||level>high+1)return false;
  best=Math.max(best,high);
  if(!replaying&&state.level===high+1&&state.level!==level)parked=state;
  replaying=level<=high;
  if(!replaying&&parked?.level===level){state=parked;parked=null}
  else {state=freshLevel(level);if(!replaying)parked=null}
  return true;
 }
 // Temporary preview sessions never write progress or submit records.
 const trialLevels=[150,300];
 function startTrial(level){
  if(trial||!trialLevels.includes(level))return false;
  persist();trial={state,replaying,parked};state=freshLevel(level);replaying=false;parked=null;return true;
 }
 function endTrial(){
  if(!trial)return false;({state,replaying,parked}=trial);trial=null;return true;
 }
 function levelAction(level,action){return action==='trial'?startTrial(level):action==='exit'?endTrial():!trial&&selectLevel(level)}
 function advanceLevel(){
  if(trial){endTrial();return}
  if(replaying){selectLevel(highestLevel()+1);return}
  state=freshLevel(state.level+1,id==='memory-mici'?state.cards.length/2:0);
 }
 const persist=()=>{if(trial)return;try{localStorage.setItem(key,JSON.stringify(leveled?{state,best,replaying,parked}:{state,best}))}catch(_){}};
 const report=(value=state.score,record=true)=>{if(trial)record=false;if(record)best=Math.max(best,value);update(value,record,recordKey());persist()};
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
 // One shared campaign picker; opening it never changes the active round.
 function createLevelPicker(box,choose,canOpen,onOpen=()=>{},onClose=()=>{}){
  const bar=el('div','arc-level-bar'),current=el('span','arc-level-current'),open=button('arc-level-open','',show),icon=el('span','arc-level-icon');
  icon.setAttribute('aria-hidden','true');open.append(icon,el('span','','Livelli'));open.setAttribute('aria-expanded','false');
  const exit=button('arc-level-exit','Esci dalla prova',()=>{if(trial&&canOpen()){choose(null,'exit');sync()}});exit.hidden=true;
  bar.append(current,open,exit);board.insertBefore(bar,box);
  const panel=el('section','arc-level-panel'),head=el('div','arc-level-head'),heading=el('div','arc-level-heading'),title=el('strong','','Scegli livello'),summary=el('span','arc-level-summary'),close=button('arc-level-close','×',()=>hide(true));
  close.setAttribute('aria-label','Chiudi selezione livelli');heading.append(title,summary);head.append(heading,close);
  const scroll=el('div','arc-level-scroll'),levels=el('div','arc-level-grid'),extra=button('arc-level-extra','',()=>pick(highestLevel()+1));
  const trialBox=el('div','arc-level-trials'),trialTitle=el('span','arc-level-trials-title','Prove temporanee · senza record'),trialButtons=el('div','arc-level-trials-buttons');
  for(const level of trialLevels){const b=button('arc-level-trial','Prova '+level,()=>{if(!panel.hidden&&!trial&&canOpen()){hide(false);choose(level,'trial');sync()}});b.dataset.level=String(level);trialButtons.append(b)}
  trialBox.append(trialTitle,trialButtons);
  scroll.append(levels);panel.append(head,scroll,extra,trialBox);panel.hidden=true;panel.setAttribute('aria-label','Selezione livelli');board.append(panel);
  function sync(){current.textContent=trial?'Prova · Livello '+state.level:'Livello '+state.level+(state.level<=300?' / 300':' · Extra');bar.classList.toggle('is-trial',!!trial);open.hidden=!!trial;exit.hidden=!trial;open.disabled=exit.disabled=!canOpen()}
  function hide(resume=false){if(panel.hidden)return;panel.hidden=true;box.hidden=false;open.setAttribute('aria-expanded','false');if(resume)onClose();sync();open.focus?.()}
  function pick(level){if(trial||panel.hidden||!canOpen()||level>highestLevel()+1||level<1)return;if(level===state.level){hide(true);return}hide(false);choose(level);sync()}
  function show(){
   if(trial||!canOpen()||!panel.hidden)return;
   onOpen();const high=highestLevel(),active=state.level;summary.textContent=Math.min(high,300)+' / 300 completati';levels.replaceChildren();
   let focusTile=null;
   for(let level=1;level<=300;level++){
    const done=level<=high,available=level<=high+1,b=button('arc-level-tile',String(level),()=>pick(level));
    b.dataset.status=done?'done':available?'available':'locked';b.disabled=!available;b.setAttribute('aria-label','Livello '+level+(done?', completato':available?', disponibile':', bloccato'));
    if(level===active){b.classList.add('is-current');b.setAttribute('aria-current','true');focusTile=b}
    const mark=el('span','arc-level-mark',done?'✓':available?'›':'');mark.setAttribute('aria-hidden','true');b.append(mark);levels.append(b);
   }
   extra.hidden=high<300;extra.textContent='Continua al livello '+(high+1)+' · Extra';
   panel.hidden=false;box.hidden=true;open.setAttribute('aria-expanded','true');
   scroll.scrollTop=focusTile?Math.max(0,focusTile.offsetTop-scroll.offsetTop-70):0;close.focus?.();
  }
  sync();return {sync,hide,isOpen:()=>!panel.hidden};
 }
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
   });updateStatus();paintMode();levelPicker.sync();
  }
  function consumeTime(){if(clockAnchor!==null){const now=Date.now();state.remainingMs=Math.max(0,state.remainingMs-(now-clockAnchor));clockAnchor=now}}
  function stopClock(){consumeTime();clearTimeout(clockTimer);clockAnchor=null;updateStatus()}
  function expire(){stopClock();clearTimeout(timeout);state.ended=true;phase='ended';clearPairs();paint();finish('Tempo scaduto')}
  function clockTick(){if(disposed||clockAnchor===null)return;consumeTime();if(state.remainingMs<=0){expire();return}updateStatus();if(Date.now()-lastClockSave>=1000){persist();lastClockSave=Date.now()}clockTimer=setTimeout(clockTick,Math.min(200,state.remainingMs))}
  function startClock(){if(mode!=='time'||state.ended||!state.previewed||switchBusy||document.hidden||clockAnchor!==null||phase!=='play'||levelPicker.isOpen())return;clockAnchor=Date.now();lastClockSave=clockAnchor;clockTick()}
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
   stopClock();clearPairs();resetCelebration();advanceLevel();phase='waiting';report();render();setMessage('Livello '+state.level+' · Memorizza le carte');
   grid.dataset.levelTransition='enter';timeout=setTimeout(()=>startPreview(),reduced?0:260);
  }
  function celebrateLevel(){
   // The final pair and the score finish first; the next deck only appears after the celebration.
   timeout=setTimeout(()=>{
    if(disposed||phase!=='complete'||switchBusy)return;
    winTitle.textContent=!trial&&!replaying&&state.level%50===0?state.level+' livelli completati!':'Livello '+state.level+' completato!';
    winNext.textContent=trial?'Fine della prova · Ritorno alla partita':replaying?'Torna al livello '+(highestLevel()+1):'Prossimo livello: '+(state.level+1);
    win.hidden=false;win.dataset.motion='in';grid.dataset.levelTransition='celebrate';
    timeout=setTimeout(()=>{
     win.dataset.motion='out';grid.dataset.levelTransition='exit';
     timeout=setTimeout(next,reduced?0:260);
    },reduced?650:1100);
   },flipMs);
  }
  function flip(i){
   if(levelPicker.isOpen()||switchBusy||phase!=='play'||state.ended||chosen.includes(i)||state.matched.includes(i)||locked.has(i))return;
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
    if(result==='complete'){report(state.score,!replaying);celebrateLevel()}else persist();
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
  resetGame=()=>{stopClock();clearPairs();resetCelebration();state=newMemory(state.level,Math.random,mode,state.cards.length/2);phase='waiting';report(state.score,false);render();startPreview()};
  function prepare(){clearPairs();resetCelebration();if(state.matched.length===state.cards.length)advanceLevel();phase=state.ended?'ended':'waiting';render();report()}
  function resume(){
   if(state.ended){finish(mode==='time'?'Tempo scaduto':'Tentativi finiti');return}
   if(mode==='time'&&state.remainingMs<=0){expire();return}
   // Re-entering always gives a new peek at the same deck. Matched cards,
   // mistakes, progress and the running time budget are never reset.
   startPreview();
  }
  function switchMode(target){
   if(target===mode||switchBusy||phase==='covering')return;
   levelPicker.hide(false);switchBusy=true;stopClock();clearTimeout(timeout);clearPairs();endTrial();persist();paintMode();levelPicker.sync();
   const panel=c.memoryPanel,viewport=c.memoryViewport,forward=target==='time';
   if(viewport&&panel)viewport.style.minHeight=panel.offsetHeight+'px';
   if(panel)panel.dataset.slide=forward?'exit-left':'exit-right';
   switchTimer=setTimeout(()=>{
    if(disposed)return;mode=target;key=mode==='time'?baseKey+'_time':baseKey;
    try{localStorage.setItem(modeKey,mode)}catch(_){}
    saved=loadSaved();state=restore(saved);best=Number.isSafeInteger(saved?.best)?saved.best:0;replaying=saved?.replaying===true;parked=valid(saved?.parked)?saved.parked:null;
    showPreview(false);end.hidden=true;prepare();if(best>0)c.saveBest?.(best,recordKey());
    setMessage(state.previewed?'Ripassa le carte':'Memorizza le carte');
    if(panel)panel.dataset.slide=forward?'enter-right':'enter-left';
    switchTimer=setTimeout(()=>{if(disposed)return;if(panel)delete panel.dataset.slide;if(viewport)viewport.style.minHeight='';switchBusy=false;paint();resume()},reduced?0:260);
   },reduced?0:240);
  }
  const levelPicker=createLevelPicker(box,(level,action)=>{
   stopClock();clearTimeout(timeout);clearPairs();resetCelebration();end.hidden=true;
   if(levelAction(level,action)){phase='waiting';render();report(state.score,false);resume()}
  },()=>!switchBusy&&phase!=='complete'&&phase!=='ended',()=>{
   stopClock();persist();
   if(phase!=='play')pauseForReturn();
  },()=>{if(phase==='play')startClock();else resume()});
  prepare();resume();
  function pauseForReturn(){
   stopClock();persist();
   if(switchBusy||state.ended||phase==='complete')return;
   clearTimeout(timeout);clearPairs();resetCelebration();phase='waiting';showPreview(false);paint();
  }
  listen(document,'visibilitychange',()=>{
   if(levelPicker.isOpen()){stopClock();persist();return}
   if(document.hidden)pauseForReturn();
   else if(!switchBusy&&!state.ended&&phase!=='complete')resume();
  });
  listen(window,'pagehide',pauseForReturn);
  listen(window,'pageshow',event=>{if(event.persisted&&!document.hidden&&!switchBusy&&!state.ended&&phase==='waiting'&&!levelPicker.isOpen())resume()});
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
  g.scale(fieldScale,fieldScale);g.translate(-wallInset,-fieldTop);
  const targetX=e=>wallInset+xAt(e,canvas)/fieldScale;
  canvas.setAttribute('aria-label','Fusione dei frutti: trascina per mirare e rilascia per far cadere il frutto');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
  let atlasRevision=fusionAtlasRevision,aim=160,acc=0,lastSave=0,previous=new WeakMap(),lastPaint=null,effects=[],discoverQueue=[],bannerAge=0,showing=false,endShown=false;
  state.cool=Number.isFinite(state.cool)?Math.max(0,state.cool):0;state.overflow=Number.isFinite(state.overflow)?Math.max(0,state.overflow):0;
  let theme=fusionMode(fruitMode),found=new Set();
  const foundKey=()=>key+'_discovered';
  function loadFound(){
   found=new Set();
   try{const values=JSON.parse(localStorage.getItem(foundKey())||'[]');if(Array.isArray(values))found=new Set(values.filter(n=>Number.isInteger(n)&&n>theme.offset&&n<=theme.offset+finalLevel))}catch(_){}
   for(const p of state.balls)if(fusionLevel(p.kind)>=4)found.add(p.kind);
   saveFound();
  }
  function saveFound(){try{localStorage.setItem(foundKey(),JSON.stringify([...found]))}catch(_){}}
  loadFound();
  const modeBar=el('div','arc-fusion-modes');modeBar.setAttribute('role','group');modeBar.setAttribute('aria-label','Modalità di fusione');
  const modeButtons=fusionModes.map(option=>{
   const btn=button('arc-fusion-mode','',()=>switchFusion(option.id));btn.dataset.fusionMode=option.id;
   btn.append(el('span','arc-fusion-mode-icon',option.icon),el('span','arc-fusion-mode-name',option.label));modeBar.append(btn);return btn;
  });
  controls.insertBefore(modeBar,hint);
  function paintMode(){wrap.dataset.fusionMode=theme.id;for(const btn of modeButtons)btn.setAttribute('aria-pressed',String(btn.dataset.fusionMode===theme.id))}
  paintMode();
  hint.classList.add('arc-fruit-hint');
  const next=el('canvas','arc-fruit-next-art'),nextLabel=el('span','arc-fruit-next-label'),progress=el('span','arc-fruit-discovered');
  next.width=next.height=76;hint.replaceChildren(next,nextLabel,progress);
  const banner=el('div','arc-fruit-discovery');banner.hidden=true;banner.setAttribute('role','status');
  const bannerArt=el('canvas','arc-fruit-discovery-art'),bannerCopy=el('div','arc-fruit-discovery-copy'),bannerTitle=el('span','','Nuova scoperta!'),bannerName=el('strong','');bannerArt.width=bannerArt.height=108;bannerCopy.append(bannerTitle,bannerName);banner.append(bannerArt,bannerCopy);wrap.append(banner);
  function paintIcon(c,kind){const q=c.getContext('2d');q.clearRect(0,0,c.width,c.height);fruitDrawSprite(q,kind,c.width/2,c.height/2,c.width*.40)}
  function guide(){paintIcon(next,state.queued);nextLabel.textContent='Prossimo: '+fusionName(state.queued);progress.textContent=(found.size+1)+'/10 scoperte'}
  function showNextDiscovery(){
   if(!discoverQueue.length){banner.hidden=true;showing=false;return}
   const kind=discoverQueue.shift();banner.hidden=false;showing=true;bannerAge=0;paintIcon(bannerArt,kind);bannerName.textContent=fusionName(kind);bannerTitle.textContent=fusionLevel(kind)===finalLevel?'Ultima evoluzione!':theme.id==='fruit'?'Nuovo frutto!':'Nuova scoperta!';banner.classList.remove('is-active');void banner.offsetWidth;banner.classList.add('is-active');
  }
  function merged(event){
   const fresh=!found.has(event.kind);
   if(fresh){found.add(event.kind);saveFound();guide();discoverQueue.push(event.kind);if(!showing)showNextDiscovery()}
   const effect={...event,age:0,fresh,particles:[]},count=reduced?0:fresh?22:12;
   for(let i=0;i<count;i++){const a=i/count*Math.PI*2+Math.random()*.23,speed=(.045+Math.random()*.075)*(fresh?1.4:1);effect.particles.push({dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,size:1.6+Math.random()*2.2})}
   effects.push(effect);if(effects.length>20)effects.shift().age=1000;
  }
  function drawEffect(e){
   const t=e.age/(e.fresh?780:540),r=radii[e.kind];
   if(t>=1)return;
   g.save();
   const ring=Math.min(1,e.age/390);
   if(ring<1){
    g.globalAlpha=(1-ring)*.8;g.strokeStyle=e.fresh?theme.colors[0]:theme.colors[1];g.lineWidth=e.fresh?3.5:2.1;g.beginPath();g.arc(e.x,e.y,r*(.66+.85*ring)+7,0,Math.PI*2);g.stroke();
    if(e.fresh){g.strokeStyle=fruitColors[e.kind];g.lineWidth=1.5;g.beginPath();g.arc(e.x,e.y,r*(.55+1.15*ring)+10,0,Math.PI*2);g.stroke()}
   }
   for(let i=0;i<e.particles.length;i++){
    const p=e.particles[i],age=e.age,x=e.x+p.dx*age,y=e.y+p.dy*age+(theme.id==='space'?0:.00014*age*age);
    g.globalAlpha=(1-t)*.95;g.fillStyle=i%3===0?theme.colors[0]:i%3===1?fruitColors[e.kind]:theme.colors[2];
    g.save();g.translate(x,y);g.beginPath();const z=p.size*(1-t*.35);
    if(theme.id==='space'){for(let n=0;n<8;n++){const a=n*Math.PI/4,d=n%2?z*.35:z*1.6;n?g.lineTo(Math.cos(a)*d,Math.sin(a)*d):g.moveTo(Math.cos(a)*d,Math.sin(a)*d)}g.closePath()}
    else if(theme.id==='animals'){g.moveTo(0,z);g.bezierCurveTo(-z*2,-z*.3,-z,-z*1.8,0,-z*.55);g.bezierCurveTo(z,-z*1.8,z*2,-z*.3,0,z);g.closePath()}
    else if(theme.id==='sweets'){g.roundRect(-z*.45,-z*1.2,z*.9,z*2.4,z*.35)}
    else if(e.fresh&&i%3===0)g.rect(-z*.5,-z*.5,z,z);else g.arc(0,0,z,0,Math.PI*2);
    g.fill();g.restore();
   }
   g.restore();
   g.save();g.globalAlpha=Math.min(1,t*8)*(1-t);g.font='800 '+(e.fresh?17:14)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.5;g.strokeStyle=theme.id==='space'?'#252b61':'#fff9f3';g.fillStyle=theme.id==='space'?'#f7e0a1':theme.colors[2];const y=Math.max(limitY+12,e.y-r*.45-35*t);g.strokeText('+'+e.points,e.x,y);g.fillText('+'+e.points,e.x,y);g.restore();
  }
  // Paint at most once per display frame and skip unchanged frames entirely.
  // Interpolation remains tied to the fixed 120 Hz physics clock.
  function draw(force=true){
   const full=Math.min(1,state.overflow/dangerTime),t=state.ended?1:Math.min(1,acc/fixed),rendered=[];
   let changed=force||!lastPaint||effects.length>0||lastPaint?.effects||lastPaint.aim!==aim||lastPaint.full!==full||lastPaint.next!==state.next||lastPaint.cool!==(state.cool>0)||lastPaint.ended!==state.ended||lastPaint.fruits.length!==state.balls.length;
   for(let i=0;i<state.balls.length;i++){
    const p=state.balls[i],old=previous.get(p)||p,x=old.x+(p.x-old.x)*t,y=old.y+(p.y-old.y)*t,r=radii[p.kind];
    const before=old.angle||0,delta=(p.angle||0)-before,angle=before+(Math.abs(delta)>Math.PI?Math.atan2(Math.sin(delta),Math.cos(delta)):delta)*t;
    rendered.push({p,kind:p.kind,x,y,r,angle});
    if(!changed){
     const last=lastPaint.fruits[i];
     changed=last.p!==p||Math.abs(last.x-x)>.06||Math.abs(last.y-y)>.06||Math.abs(last.angle-angle)>.0008;
    }
   }
   if(!changed)return false;
   lastPaint={aim,full,next:state.next,cool:state.cool>0,ended:state.ended,fruits:rendered,effects:effects.length>0};
   g.clearRect(0,0,320,h);
   g.fillStyle=full>0?'rgba(246,80,104,'+(.03+full*.14)+')':theme.colors[0]+'20';g.fillRect(0,fieldTop,320,65);
   g.setLineDash([6,5]);g.strokeStyle=full>0?'#ee365b':theme.colors[1]+'aa';g.lineWidth=1.5+full;g.beginPath();g.moveTo(0,limitY);g.lineTo(320,limitY);g.stroke();g.setLineDash([]);
   if(!state.ended){
    const {x,y}=fruitAim(state.next,aim);
    g.strokeStyle=theme.colors[1]+'55';g.lineWidth=1.15;g.setLineDash([3,5]);g.beginPath();g.moveTo(x,Math.max(32,y+fruitBounds[state.next][3]));g.lineTo(x,380);g.stroke();g.setLineDash([]);
   }
   for(const {p,x,y,r} of rendered){
    const gap=h-(y+fruitGeometry(p).bounds[3]);
    if(gap<r*.8){g.save();g.globalAlpha=Math.max(0,1-gap/(r*.8));g.fillStyle='#5e38594d';g.beginPath();g.ellipse(x,h-1,Math.max(3,r*.63),Math.max(1,r*.07),0,0,Math.PI*2);g.fill();g.restore()}
   }
   for(const p of rendered)fruitDrawSprite(g,p.kind,p.x,p.y,p.r,1,0,1,p.angle);
   for(const e of effects)drawEffect(e);
   if(!state.ended){const r=radii[state.next],{x,y}=fruitAim(state.next,aim);fruitDrawSprite(g,state.next,x,y,r,1,0,state.cool>0?.36:1)}
   return true;
  }
  // Coalesce high-rate touch input into the next animation frame. A drag
  // no longer redraws the entire pile several times within a phone refresh.
  pointer(canvas,e=>{if(fusionSlide)return;aim=targetX(e);if(fruitDrop(state,aim)){guide();persist()}},e=>{if(!fusionSlide)aim=targetX(e)});
  function clearFusionVisuals(){acc=0;previous=new WeakMap();lastPaint=null;effects=[];discoverQueue=[];showing=false;banner.hidden=true;endShown=false;end.hidden=true}
  function fusionMessage(){setMessage(theme.id==='fruit'?'Tocca o trascina e rilascia per far cadere il frutto.':'Tocca o trascina per far cadere gli oggetti uguali.')}
  function finishFusion(){if(endShown)return;endShown=true;report(state.score,state.score>0);finish(state.won?'Hai raggiunto '+theme.names[finalLevel]+'! '+state.score.toLocaleString('it-IT')+' punti':'Contenitore pieno')}
  resetGame=()=>{state=newFruit(Math.random,fruitMode);clearFusionVisuals();report(0,false);guide();draw();fusionMessage()};
  let fusionSlide=null;
  cleanupFusion=stopFusionSlide;
  function stopFusionSlide(){
   if(!fusionSlide)return;
   const slide=fusionSlide;fusionSlide=null;slide.oldAnimation?.cancel();slide.newAnimation?.cancel();slide.old.remove();
  }
  function captureFusionSlide(id){
   stopFusionSlide();
   if(reduced||typeof canvas.animate!=='function')return null;
   const old=el('canvas','arc-extra-canvas arc-fusion-slide-old');
   old.width=canvas.width;old.height=canvas.height;old.setAttribute('aria-hidden','true');
   // Copy the old frame before painting the destination; keep its own theme background.
   old.getContext('2d').drawImage(canvas,0,0);
   if(typeof window.getComputedStyle==='function'){
    const style=window.getComputedStyle(canvas);
    old.style.background=style.background;old.style.backgroundImage=style.backgroundImage;old.style.backgroundSize=style.backgroundSize;old.style.backgroundColor=style.backgroundColor;
   }
   wrap.insertBefore(old,end);
   const direction=fusionModes.findIndex(m=>m.id===id)>fusionModes.findIndex(m=>m.id===fruitMode)?1:-1;
   return fusionSlide={old,direction};
  }
  function runFusionSlide(slide){
   if(!slide)return;
   const {old,direction}=slide,options={duration:320,easing:'cubic-bezier(.22,.75,.22,1)',fill:'both'};
   slide.oldAnimation=old.animate([{transform:'translateX(0)'},{transform:'translateX('+(-direction*100)+'%)'}],options);
   slide.newAnimation=canvas.animate([{transform:'translateX('+(direction*100)+'%)'},{transform:'translateX(0)'}],options);
   slide.newAnimation.onfinish=()=>{if(fusionSlide===slide)stopFusionSlide()};
  }
  function switchFusion(id){
   if(id===fruitMode)return;
   const slide=captureFusionSlide(id);
   if(state.ended)state=newFruit(Math.random,fruitMode);persist();clearTimeout(timeout);fruitMode=id;theme=fusionMode(id);key=fruitRoundKey();
   try{localStorage.setItem(baseKey+'_fusionmode',fruitMode)}catch(_){}
   saved=loadSaved();state=restore(saved);best=Number.isSafeInteger(saved?.best)?saved.best:0;
   state.cool=Number.isFinite(state.cool)?Math.max(0,state.cool):0;state.overflow=Number.isFinite(state.overflow)?Math.max(0,state.overflow):0;
   clearFusionVisuals();loadFound();paintMode();if(best>0)c.saveBest?.(best,recordKey());
   report(state.score,state.score>0);guide();draw();runFusionSlide(slide);fusionMessage();if(state.ended)finishFusion();
  }
  loop((dt,now)=>{
   if(!state.ended&&(state.balls.length||state.cool>0)){
    acc=Math.min(acc+dt,fixed*6);const previousScore=state.score;
    while(acc>=fixed&&!state.ended){
     for(const p of state.balls){let snapshot=previous.get(p);if(!snapshot){snapshot={};previous.set(p,snapshot)}snapshot.x=p.x;snapshot.y=p.y;snapshot.angle=p.angle||0}
     fruitStep(state,.5,merged);acc-=fixed;
    }
    if(state.score!==previousScore)report();
    if(now-lastSave>1000){lastSave=now;persist()}
   }
   for(const e of effects)e.age+=dt;effects=effects.filter(e=>e.age<(e.fresh?780:540));
   if(showing&&(bannerAge+=dt)>1700)showNextDiscovery();
   if(atlasRevision!==fusionAtlasRevision){atlasRevision=fusionAtlasRevision;guide();draw()}else draw(false);
   if(state.ended&&!endShown)finishFusion()
  });
  draw();report();guide();fusionMessage();if(state.ended)finishFusion()
 }else if(id==='colori-mici'){
  const box=stage('arc-colors-stage'),grid=el('div','arc-tube-grid'),progress=el('div','arc-colors-progress');
  const progressText=el('span','arc-colors-progress-label'),track=el('span','arc-colors-progress-track'),fill=el('span','arc-colors-progress-fill');track.append(fill);progress.append(progressText,track);
  const win=el('div','arc-colors-win');win.hidden=true;win.setAttribute('role','status');
  box.insertBefore(progress,end);box.insertBefore(grid,end);box.insertBefore(win,end);
  const overlay=el('canvas','arc-colors-pour');overlay.hidden=true;overlay.setAttribute('aria-hidden','true');box.append(overlay);
  const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
  const dark=()=>document.documentElement?.dataset.emmaTheme==='dark';
  let selected=-1,locked=false,colorFrame=0,buttons=[],art=[],history=Array.isArray(state.history)?state.history.filter(entry=>validColorTubes(entry)&&entry.length===state.tubes.length).slice(-60):[];
  state.history=history;
  const actions=el('div','arc-extra-actions arc-colors-actions');
  const undo=button('arc-secondary','↶ Annulla',undoMove),retry=button('arc-secondary','Riprova livello',retryLevel);actions.append(undo,retry);controls.append(actions);
  function paint(index,levels=liquidLevels(state.tubes[index])){
   const canvas=art[index],q=canvas.getContext('2d');q.clearRect(0,0,canvas.width,canvas.height);glassTube(q,canvas.width/2,0,canvas.width,canvas.height,levels,0,dark());
  }
  function status(visible=state.tubes){
   const solved=visible.filter(colorComplete).length,total=visible.length-2;
   progressText.textContent=solved+' / '+total+' colori completati';fill.style.width=(100*solved/total)+'%';track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(total));track.setAttribute('aria-valuenow',String(solved));track.setAttribute('aria-label','Colori completati');
   setHint('Mosse '+state.moves);undo.disabled=locked||!history.length;retry.disabled=locked||state.moves===0;levelPicker.sync();
   for(let i=0;i<buttons.length;i++){
    const t=visible[i],b=buttons[i];b.disabled=locked;b.classList.toggle('is-selected',selected===i);b.classList.toggle('is-target',selected!==-1&&!!colorPourAmount(state,selected,i));b.classList.toggle('is-complete',colorComplete(t));b.setAttribute('aria-pressed',String(selected===i));b.setAttribute('aria-label','Provetta '+(i+1)+': '+(t.length?t.map(v=>colorNames[v]||'colore').join(', ')+' dal basso, '+t.length+' su 4':'vuota')+(colorComplete(t)?', completata':''));
   }
  }
  function draw(){
   grid.replaceChildren();buttons=[];art=[];
   const cols=state.tubes.length<=5?state.tubes.length:Math.ceil(state.tubes.length/2);grid.style.setProperty('--tube-cols',String(cols));grid.dataset.rows=state.tubes.length>cols?'2':'1';
   state.tubes.forEach((t,i)=>{
    const b=button('arc-tube','',()=>choose(i)),canvas=el('canvas','arc-tube-art'),complete=el('span','arc-tube-check','✓');canvas.width=112;canvas.height=256;canvas.setAttribute('aria-hidden','true');complete.setAttribute('aria-hidden','true');b.append(canvas,complete);grid.append(b);buttons.push(b);art.push(canvas);paint(i);
   });status();
  }
  function choose(i){
   if(locked||levelPicker.isOpen())return;
   if(selected<0){if(state.tubes[i].length){selected=i;setMessage('Scegli una provetta illuminata per versare.')}status();return}
   if(selected===i){selected=-1;status();setMessage('Tocca una provetta per selezionarla.');return}
   const from=selected,n=colorPourAmount(state,from,i);
   if(!n){animate(buttons[i],[{translate:'0px 0px'},{translate:'-3px 0px'},{translate:'3px 0px'},{translate:'0px 0px'}],{duration:220});setMessage('Serve una provetta vuota o con lo stesso colore in cima.');return}
   const old=state.tubes.map(t=>t.slice()),dye=top(old[from]);
   // Capture the source pose before removing the raised selection.
   const sourceRect=art[from].getBoundingClientRect(),targetRect=art[i].getBoundingClientRect();
   colorsMove(state,from,i);history.push(old);if(history.length>60)history.shift();selected=-1;locked=true;
   const won=colorsSolved(state);if(won){state.score=state.level;report(state.score,!replaying)}else persist();
   setMessage('Travaso in corso…');
   if(reduce()||!sourceRect.width||!targetRect.width){paint(from);paint(i);afterPour(i,won);return}
   pour(from,i,n,dye,old,sourceRect,targetRect,won);
  }
  function afterPour(i,won){
   locked=won;status();
   if(colorComplete(state.tubes[i]))animate(buttons[i],[{scale:1},{scale:1.055},{scale:1}],{duration:270,easing:'ease-out'});
   if(won){showWin();return}
   setMessage('Tocca una provetta e poi dove vuoi versare.');
  }
  function pour(from,to,n,dye,old,startRect,targetRect,won){
   const bounds=box.getBoundingClientRect(),ratio=Math.min(2,window.devicePixelRatio||1),w=startRect.width,h=startRect.height;
   overlay.width=Math.ceil(bounds.width*ratio);overlay.height=Math.ceil(bounds.height*ratio);overlay.hidden=false;
   const q=overlay.getContext('2d');q.scale(ratio,ratio);
   const sx=startRect.left-bounds.left+w/2,sy=startRect.top-bounds.top,tx=targetRect.left-bounds.left+targetRect.width/2,ty=targetRect.top-bounds.top;
   // Pour towards the destination from the side with clearance for the tilted glass.
   const side=tx<bounds.width*.37?-1:tx>bounds.width*.63?1:tx>=sx?1:-1;
   const angle=side*.91,d=18*w/56,px=tx-side*d,py=Math.max(2,ty-22*h/128),duration=800;
   const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
   buttons[from].classList.add('is-pouring');status(old);
   let started=null,lastAmount=-1;
   function step(now){
    if(disposed)return;
    if(started===null)started=now;
    const t=clamp((now-started)/duration,0,1),progress=clamp((t-.28)/.44,0,1),amount=n*ease(progress);
    let x,y,a;
    if(t<.28){const f=ease(t/.28);x=lerp(sx,px,f);y=lerp(sy,py,f)-Math.sin(Math.PI*f)*10;a=angle*f}
    else if(t<.72){x=px;y=py;a=angle}
    else{const f=ease((t-.72)/.28);x=lerp(px,sx,f);y=lerp(py,sy+6,f)-Math.sin(Math.PI*f)*8;a=angle*(1-f)}
    q.clearRect(0,0,bounds.width,bounds.height);
    if(t>.28&&t<.72){
     const mouthX=x+side*24*w/56*Math.cos(a),mouthY=y+24*w/56*Math.sin(Math.abs(a))+7*h/128;
     const surface=ty+targetRect.height*(120-(old[to].length+amount)*24.5)/128;
     const color=colorTones[dye];q.beginPath();q.moveTo(mouthX,mouthY);q.quadraticCurveTo(tx+side*1,ty+10,tx,Math.max(ty+12,surface));q.strokeStyle=color;q.lineWidth=Math.max(2,w*.10)*Math.min(1,progress*12,(1-progress)*12);q.lineCap='round';q.stroke();
     q.strokeStyle=shade(color,.40)+'b0';q.lineWidth=1.1;q.stroke();
    }
    glassTube(q,x,y,w,h,liquidLevels(old[from],amount),a,dark());
    if(lastAmount!==amount){paint(to,liquidLevels(old[to],0,amount,dye));lastAmount=amount}
    if(t<1){colorFrame=requestAnimationFrame(step);return}
    overlay.hidden=true;buttons[from].classList.remove('is-pouring');colorFrame=0;paint(from);paint(to);afterPour(to,won);
   }
   colorFrame=requestAnimationFrame(step);
  }
  function showWin(){
   locked=true;status();win.hidden=false;win.replaceChildren(el('span','arc-colors-win-check','✓'),el('strong','arc-colors-win-title',!trial&&!replaying&&state.level===300?'300 livelli completati!':'Livello '+state.level+' completato!'),el('span','arc-colors-win-moves',state.moves+' mosse'));
   setMessage('Tutti i colori sono al loro posto.');win.dataset.motion='in';
   timeout=setTimeout(()=>{if(disposed)return;win.dataset.motion='out';grid.dataset.transition='out';timeout=setTimeout(next,reduce()?0:230)},reduce()?500:850);
  }
  function loadHistory(){history=Array.isArray(state.history)?state.history.filter(entry=>validColorTubes(entry)&&entry.length===state.tubes.length).slice(-60):[];state.history=history}
  function showLevel(){selected=-1;locked=false;loadHistory();win.hidden=true;grid.dataset.transition='in';draw();report(state.score,false);setMessage('Tocca una provetta e poi dove vuoi versare.')}
  function next(){if(disposed)return;advanceLevel();showLevel()}
  function undoMove(){if(locked||levelPicker.isOpen()||!history.length)return;state.tubes=history.pop();state.moves=Math.max(0,state.moves-1);selected=-1;draw();persist();setMessage('Mossa annullata.')}
  function retryLevel(){if(locked||levelPicker.isOpen())return;state.tubes=state.initial.map(t=>t.slice());state.moves=0;history.length=0;selected=-1;draw();persist();setMessage('Livello ricominciato.')}
  cleanupFusion=()=>{cancelAnimationFrame(colorFrame);overlay.hidden=true};
  const levelPicker=createLevelPicker(box,(level,action)=>{controls.hidden=false;if(levelAction(level,action))showLevel()},()=>!locked,()=>{controls.hidden=true},()=>{controls.hidden=false});
  if(colorsSolved(state)){best=Math.max(best,state.level);advanceLevel();loadHistory();c.saveBest?.(best,recordKey())}
  draw();report();setMessage('Tocca una provetta e poi dove vuoi versare.');
 }
 onCleanup(()=>{disposed=true;clearTimeout(timeout);cancelAnimationFrame(frame);cleanupFusion();persist()});
}
return {ids,mount,snakeWidgetPreview,fruitWidgetPreview,colorsWidgetPreview,...rules};
});

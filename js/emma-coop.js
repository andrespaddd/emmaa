/* Emma Co-op: two-device rooms, shared state and mobile controls. */
(()=>{
'use strict';
const E=window.EmmaCoopEngine,P=window.EmmaCoopPeer, colors=['#ff8ab9','#80dcff'], names=E.roles, labels={ 'rimbalzo-duo':'Tre vite a testa: elimina il tuo avversario. XL e scudo a chi rompe il blocco speciale, ×2 per due palline. Nel duello finale le zone turbo si allargano ogni secondo.', 'labirinto-duo':'Emma controlla sinistra e destra, Andrea su e giù. Raggiungete la stella insieme. Tenete premute le frecce per avanzare.', 'frecce-duo':'Tocca solo le frecce del tuo colore. Tre errori totali.', 'doppio-salto':'Attivate entrambi gli interruttori del vostro colore, poi raggiungete il portale.'};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const button=(txt,fn,cls='coop-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const isPuzzle=id=>id===E.ids[1]||id===E.ids[2];
const canvas=(cls,square=false)=>{const c=el('canvas',cls+(square?' coop-field-square':''));c.width=square?480:800;c.height=480;return c};
const fieldX=(ratio,square)=>ratio*(square?240:400)+(square?80:0);
function rect(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function dot(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
// Expensive decorative scenery is rendered only once per arena/theme.
// The live renderer has a single background blit, preserving mobile fps.
const arenaCache=new Map();
function shade(hex,k){if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;const n=parseInt(hex.slice(1),16);return '#'+[n>>16&255,n>>8&255,n&255].map(v=>Math.round(k>0?v+(255-v)*k:v*(1+k)).toString(16).padStart(2,'0')).join('')}
function arenaBackground(layout,dark){
 const key=layout.theme+':'+dark;if(arenaCache.has(key))return arenaCache.get(key);
 const c=document.createElement('canvas');c.width=800;c.height=480;const g=c.getContext('2d');g.scale(2,2);
 const [a,b,d]=layout.colors,p=layout.palette,base=g.createLinearGradient(0,0,85,240);
 base.addColorStop(0,p[dark?2:0]);base.addColorStop(.58,p[dark?3:1]);base.addColorStop(1,p[dark?2:0]);g.fillStyle=base;g.fillRect(0,0,400,240);
 const line=(pts,col,w=1)=>{g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.strokeStyle=col;g.lineWidth=w;g.stroke()};
 const face=(pts,col)=>{g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=col;g.fill()};
 for(let side=0;side<2;side++){
  g.save();if(side){g.translate(400,240);g.rotate(Math.PI)}
  if(layout.theme==='rainbow'){
   for(let j=0;j<12;j++){const h=j*4;line([[0,80-h],[74-h,6],[130-h,6]], [a,b,d][Math.floor(j/4)]+'48',2)}
  }else if(layout.theme==='diamond'){
   for(let j=0;j<6;j++){const x=j*44;face([[x,0],[x+44,0],[x+12,26+(j%3)*12]],j%2?a+'24':b+'20');line([[x,0],[x+12,26+(j%3)*12],[x+44,0]],d+'29')}
  }else if(layout.theme==='space'){
   for(let j=0;j<45;j++){const x=j*79%400,y=j*37%120;g.fillStyle='#c9e6ff55';g.fillRect(x,y,1,1);if(j%6===0)line([[x,y],[x+18,y-9]],a+'3b',1.5)}
   for(let j=0;j<4;j++)line([[0,46+j*6],[44,23+j*6],[25,23+j*6],[65,3+j*6]],b+'46',2);
  }else if(layout.theme==='castle'){
   for(let j=0;j<17;j++){const x=j*25,h=12+(j*13%31);g.fillStyle=a+'1b';g.fillRect(x,0,23,h);g.fillRect(x+5,h,13,6);g.fillStyle=b+'26';g.fillRect(x+9,h-7,4,6)}
  }else if(layout.theme==='nebula'){
   for(let j=0;j<13;j++){const pts=[];for(let x=0;x<=400;x+=4)pts.push([x,9+j*3+Math.sin(x*.033+j*.16)*13]);line(pts,[a,b,d][j%3]+'32',1.4)}
  }else{
   for(let j=0;j<9;j++){const x=j*42+12;line([[x,0],[x,25],[x+15,40],[x+15,49]],a+'42',1.6);rect(g,x+13,47,5,5,1,d+'55')}
  }
  g.restore();
 }
 for(let y=52;y<200;y+=8)for(let x=8;x<400;x+=8){g.fillStyle='#ffffff0b';g.fillRect(x,y,1,1)}
 for(const x of [3,394]){rect(g,x,9,3,222,1,'#ffffff22');for(const y of [20,185])rect(g,x,y,3,35,1,a+'bc')}
 for(const y of [34,205])line([[12,y],[388,y]],'#ffffff13');
 if(arenaCache.size>=4)arenaCache.delete(arenaCache.keys().next().value);arenaCache.set(key,c);return c;
}
const powerColors=['#ffd16a','#70e7ee','#d7adff'];
function drawPowerIcon(ctx,kind,cx,cy,scale=1){
 ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=1.6;ctx.lineCap='round';ctx.lineJoin='round';
 if(kind===0){ctx.font='800 10.5px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('XL',0,0)}
 else if(kind===1){ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(0,-7);ctx.lineTo(5,-5);ctx.lineTo(4,1);ctx.quadraticCurveTo(3,5,0,7);ctx.quadraticCurveTo(-3,5,-4,1);ctx.closePath();ctx.stroke()}
 else {ctx.font='800 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('×2',0,0)}
 ctx.restore();
}
// Each world uses a distinct tile atlas and ambient animation. Only the static
// terrain is cached: no rebuilding textures while the camera moves.
const MAZE_TILE=24,mazeArtCache=new Map(),mazeTileCache=new Map();
const mazeWorlds=[
 {id:'temple',name:'Tempio del Sole',first:1,last:100,sample:20,floor:'#352618',wall:'#c39a61',light:'#f2d6a0',shadow:'#795332',edge:'#e6b86d',ambient:'#ffd580'},
 {id:'crystal',name:'Grotte di Cristallo',first:101,last:200,sample:120,floor:'#121c36',wall:'#448ab4',light:'#a1edff',shadow:'#29436f',edge:'#73d6f9',ambient:'#b0f3ff'},
 {id:'castle',name:'Castello antico',first:201,last:300,sample:240,floor:'#262930',wall:'#8b8995',light:'#d0c8b3',shadow:'#494b59',edge:'#b4aa9c',ambient:'#ffb66c'},
 {id:'forest',name:'Foresta incantata',first:301,last:400,sample:340,floor:'#19291c',wall:'#52834b',light:'#a9cf72',shadow:'#284934',edge:'#7fb369',ambient:'#e6f4a1'},
 {id:'lab',name:'Laboratorio futuristico',first:401,last:500,sample:450,floor:'#111c29',wall:'#557184',light:'#a2c6d6',shadow:'#253b4c',edge:'#69e2d9',ambient:'#5af5d9'}
];
const mazeWorld=level=>mazeWorlds[Math.max(0,Math.min(4,Math.floor((level-1)/100)))];
const mazeHash=(x,y)=>((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>0);
function mazePoly(g,points,color){g.fillStyle=color;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()}
function mazeLine(g,points,color,w=1){g.strokeStyle=color;g.lineWidth=w;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.stroke()}
function mazeTile(world,solid,variant){
 const key=world.id+':'+solid+':'+variant;if(mazeTileCache.has(key))return mazeTileCache.get(key);
 const c=document.createElement('canvas');c.width=c.height=MAZE_TILE;const g=c.getContext('2d'),v=variant;
 const grad=g.createLinearGradient(0,0,24,24),base=solid?world.wall:world.floor;grad.addColorStop(0,shade(base,.055+(v%3)*.035));grad.addColorStop(1,shade(base,-.15));g.fillStyle=grad;g.fillRect(0,0,24,24);
 if(world.id==='temple'){
  if(solid){
   // Cut sandstone blocks, chipped edges and engraved golden inlay.
   g.fillStyle='#75502f48';g.fillRect(0,11,24,1.3);g.fillRect(v%2?7:15,0,1.2,12);g.fillRect(v%2?15:7,12,1.1,12);
   g.fillStyle='#fff0c52d';g.fillRect(0,12.4,24,1);g.fillRect(3,3,7,1);g.fillRect(13,17,7,1);
   if(v%3===0){mazeLine(g,[[6,6],[12,3],[18,6]],'#f7e1af55');mazeLine(g,[[5,18],[12,15],[19,18]],'#71523466')}
  }else{
   g.strokeStyle='#c5885138';g.lineWidth=.8;g.strokeRect(2,2,20,20);mazePoly(g,[[12,5],[19,12],[12,19],[5,12]],'#b5824926');mazeLine(g,[[12,8],[16,12],[12,16],[8,12],[12,8]],'#d6a26244');
   g.fillStyle='#e6b77745';g.fillRect((v*5)%17+3,(v*7)%17+3,1,1);
  }
 }else if(world.id==='crystal'){
  if(solid){
   mazePoly(g,[[0,0],[24,0],[13,10],[0,17]],'#9ae8ff40');mazePoly(g,[[13,10],[24,0],[24,24],[9,24]],'#17396370');mazePoly(g,[[0,17],[13,10],[9,24],[0,24]],'#78d7fb48');
   if(v%3!==1){const x=4+v%3*3;mazePoly(g,[[x,20],[x-3,10],[x+3,3],[x+9,9],[x+7,20]],'#83c9e7');mazePoly(g,[[x+3,3],[x+9,9],[x+4,20],[x+2,11]],'#c4f7ff96');mazePoly(g,[[x-3,10],[x+2,11],[x+4,20],[x,20]],'#427ba9');}
  }else{mazeLine(g,[[0,17],[6,14],[12,18],[18,9],[24,11]],'#4979a52d');mazePoly(g,[[4,4],[12,5],[8,10]],'#738ee12c');dot(g,18,19,1,'#77c6ee66')}
 }else if(world.id==='castle'){
  if(solid){
   // Staggered granite masonry with recessed mortar and chipped corners.
   g.fillStyle='#252b3766';g.fillRect(0,7,24,1.3);g.fillRect(0,16,24,1.3);
   for(const [x,y,h] of [[v%2?8:15,0,8],[v%2?15:7,8,9],[v%2?9:17,17,7]])g.fillRect(x,y,1.3,h);
   g.fillStyle='#e5ded32a';g.fillRect(1,2,8,1);g.fillRect(12,10,9,1);g.fillRect(2,18,10,1);
   if(v%4===0){g.fillStyle='#657b4a66';g.fillRect(2,19,6,2);g.fillRect(7,21,5,1)}
  }else{
   g.strokeStyle='#77777b39';g.lineWidth=.8;for(let j=0;j<3;j++)g.strokeRect(j%2?2:0,j*8,22,7);mazeLine(g,[[4,0],[6,8],[3,12]],'#080f1c48');g.fillStyle='#b9b3a23b';g.fillRect(v%5+9,15,2,1);
  }
 }else if(world.id==='forest'){
  if(solid){
   // Organic layered leaf clusters and bark, rather than stone blocks.
   for(let j=0;j<6;j++){const x=(j*7+v*3)%23,y=(j*11+v*5)%23;g.fillStyle=j%2?'#325f3e99':'#96c86470';g.beginPath();g.ellipse(x,y,6,3,(j%3)*.9,0,Math.PI*2);g.fill();mazeLine(g,[[x-3,y],[x+3,y]],'#254b3166',.7)}
   mazeLine(g,[[1,22],[6,15],[12,16],[19,8],[24,5]],'#304f31a5',1.8);
  }else{
   for(let j=0;j<4;j++){const x=(j*7+v*3)%22+1,y=(j*9+v*4)%22+1;g.fillStyle=j%2?'#65774c43':'#b0a37526';g.beginPath();g.ellipse(x,y,2,1.3,j,0,Math.PI*2);g.fill()}
   mazeLine(g,[[1,17],[5,15],[8,21]],'#72935236',.8)
  }
 }else{
  if(solid){
   // Brushed metal panels, inlaid circuits, bolts and caution markings.
   g.fillStyle='#172c3b90';g.fillRect(2,2,20,20);g.fillStyle='#84a1b13d';g.fillRect(3,3,18,18);mazeLine(g,[[3,3],[21,3],[21,21]],'#c5e0e54c',.8);
   for(const [x,y] of [[5,5],[19,5],[5,19],[19,19]])dot(g,x,y,1,'#0e223599');
   mazeLine(g,[[4,12],[9,12],[9,8],[15,8],[15,15],[21,15]],'#57e5d0aa',.9);dot(g,15,15,1.4,'#a2fff1');
   if(v%4===0){for(let j=0;j<3;j++)mazePoly(g,[[3+j*5,18],[5+j*5,18],[7+j*5,21],[5+j*5,21]],'#e4b85c93')}
  }else{
   g.strokeStyle='#53798a45';g.lineWidth=.9;g.strokeRect(1,1,22,22);mazeLine(g,[[0,12],[6,12],[8,10],[16,10],[18,12],[24,12]],'#4edcc02d');g.fillStyle='#77d9cf45';g.fillRect(11,11,2,2)
  }
 }
 mazeTileCache.set(key,c);return c;
}
function mazeArt(s,dark){
 const world=mazeWorld(s.level),key=s.mazeV+':'+s.level+':'+s.n+':'+world.id+':'+dark;
 if(mazeArtCache.has(key)){const cached=mazeArtCache.get(key);mazeArtCache.delete(key);mazeArtCache.set(key,cached);return cached}
 const n=s.n,u=MAZE_TILE,c=document.createElement('canvas');c.width=c.height=n*u;const g=c.getContext('2d');
 const solid=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&s.cells[y*n+x]===1;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const px=x*u,py=y*u,wall=solid(x,y);g.drawImage(mazeTile(world,wall,mazeHash(x,y)%8),px,py);
  if(!wall)continue;
  if(!solid(x,y-1)){g.fillStyle=world.light;g.fillRect(px,py,u,1.8)}
  if(!solid(x-1,y)){g.fillStyle=world.light;g.fillRect(px,py,1.8,u)}
  if(!solid(x,y+1)){g.fillStyle=world.shadow;g.fillRect(px,py+u-2.8,u,2.8)}
  if(!solid(x+1,y)){g.fillStyle=world.shadow;g.fillRect(px+u-2.5,py,2.5,u)}
 }
 const start=s.start??n+1,sx=(start%n+.5)*u,sy=(Math.floor(start/n)+.5)*u;
 g.strokeStyle='#b8f5d6';g.lineWidth=1.5;g.beginPath();g.roundRect(sx-5,sy-5,10,10,2);g.stroke();
 const gx=(s.goal%n+.5)*u,gy=(Math.floor(s.goal/n)+.5)*u;
 g.fillStyle='#ffd36d';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4:9;g.lineTo(gx+Math.cos(a)*r,gy+Math.sin(a)*r)}g.closePath();g.fill();
 if(mazeArtCache.size>=2)mazeArtCache.delete(mazeArtCache.keys().next().value);mazeArtCache.set(key,c);return c;
}
const mazeOverviewCache=new Map();
function mazeOverviewArt(s){
 const world=mazeWorld(s.level),key=s.mazeV+':'+s.level+':'+s.n;
 if(mazeOverviewCache.has(key))return mazeOverviewCache.get(key);
 const n=s.n,u=4,c=document.createElement('canvas');c.width=c.height=n*u;const g=c.getContext('2d');
 g.fillStyle=shade(world.floor,-.13);g.fillRect(0,0,c.width,c.height);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(s.cells[y*n+x]){
  g.fillStyle=world.wall;g.fillRect(x*u,y*u,u,u);
  if(y===0||!s.cells[(y-1)*n+x]){g.fillStyle=world.light;g.fillRect(x*u,y*u,u,.75)}
  if(y===n-1||!s.cells[(y+1)*n+x]){g.fillStyle=world.shadow;g.fillRect(x*u,y*u+3.3,u,.7)}
 }
 if(mazeOverviewCache.size>=3)mazeOverviewCache.delete(mazeOverviewCache.keys().next().value);mazeOverviewCache.set(key,c);return c;
}
// Deliberately light, world-specific animated details; no animated obstacle has
// collision, and zoomed-out views omit small particles for mobile performance.
function mazeAmbient(x,s,world,left,top,span,ox,oy,a,clock){
 if(span>32)return;const n=s.n;
 x.save();x.translate(ox-left*a,oy-top*a);x.scale(a,a);
 let count=0;
 for(let y=Math.max(1,Math.floor(top));y<Math.min(n-1,Math.ceil(top+span))&&count<46;y++)for(let xx=Math.max(1,Math.floor(left));xx<Math.min(n-1,Math.ceil(left+span))&&count<46;xx++){
  const hash=mazeHash(xx,y),wall=s.cells[y*n+xx],phase=(hash%100)*.137,t=clock+phase,pulse=.5+.5*Math.sin(t*2.7);
  if(hash%13!==0)continue;
  if(world.id==='temple'&&!wall){
   count++;const fx=xx+.27+.36*(.5+.5*Math.sin(t*.8)),fy=y+.8-((t*.21)%1+1)%1*.6;
   x.globalAlpha=.22+.45*pulse;dot(x,fx,fy,.045,world.ambient);dot(x,fx+.17,fy+.11,.022,'#fff0b0');
  }else if(world.id==='crystal'&&wall){
   count++;const r=.10+pulse*.11,px=xx+.5,py=y+.35; x.globalAlpha=.2+pulse*.75;
   mazeLine(x,[[px-r,py],[px+r,py]],'#e4fdff',.04);mazeLine(x,[[px,py-r],[px,py+r]],'#e4fdff',.04);dot(x,px,py,.035,'#ffffff');
  }else if(world.id==='castle'&&wall){
   count++;const px=xx+.5,py=y+.60,r=.11+.035*Math.sin(t*13);
   x.globalAlpha=.25+.2*pulse;dot(x,px,py-.12,.33,'#f3a955');x.globalAlpha=1;
   mazeLine(x,[[px-.10,py+.12],[px+.10,py+.12],[px+.05,py+.30]],'#34303c',.07);
   mazePoly(x,[[px-r,py],[px-.10,py-.16],[px+Math.sin(t*9)*.055,py-.35],[px+r,py-.09],[px+.035,py+.05]],'#ffac56');
   mazePoly(x,[[px-.045,py],[px,py-.21],[px+.06,py-.025]],'#fff0ae');
  }else if(world.id==='forest'&&!wall){
   count++;const px=xx+.5+.31*Math.sin(t*.9),py=y+.5+.29*Math.cos(t*1.25);
   x.globalAlpha=.13+.22*pulse;dot(x,px,py,.18,'#d7f68b');x.globalAlpha=.5+.4*pulse;dot(x,px,py,.047,'#f5ffb2');
  }else if(world.id==='lab'&&wall){
   count++;const px=xx+.16+((t*.55)%1+1)%1*.68; x.globalAlpha=.25+.55*pulse;
   rect(x,px-.065,y+.45,.13,.09,.015,'#9bfff2');mazeLine(x,[[xx+.12,y+.48],[px,y+.48]],'#4bead0',.032);
  }
 }
 x.restore();
}
const mazeFeatureColors={key:'#ffd36d',switch:'#60e6d2',moving:'#a9a7ff'};
function drawMazeFeature(x,s,f,i,a,left,top,ox,oy,full,fx){
 const tone=mazeFeatureColors[f.kind],open=E.mazeFeatureOpen(s,f,i),slide=fx?.mazeGateSlide?.[i]??(open?1:0),coord=p=>[ox+(p%s.n+.5-left)*a,oy+(Math.floor(p/s.n)+.5-top)*a];
 const [gx,gy]=coord(f.gate),vertical=f.gate%s.n%2===0;
 if(gx>=ox-a&&gx<=ox+216+a&&gy>=oy-a&&gy<=oy+216+a){
  x.save();x.translate(gx,gy);if(!vertical)x.rotate(Math.PI/2);
  const w=Math.max(full?1.7:0,a*.26),h=Math.max(full?3.5:0,a*.94);
  const panel=h*(.5-slide*.38),g=x.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,shade(tone,.32));g.addColorStop(.5,tone);g.addColorStop(1,shade(tone,-.4));
  rect(x,-w/2-.6,-h/2-.5,w+1.2,h+1,1,'#11162880');
  rect(x,-w/2,-h/2,w,panel,1,g);rect(x,-w/2,h/2-panel,w,panel,1,g);
  if(slide>.85){rect(x,-w/2,-h/2,w,h,1,'#43e6a438')}
  if(a>6&&slide<.1){x.fillStyle='#1b203e9c';x.fillRect(-w/2,-.55,w,1.1);x.fillRect(-w/2,-h/3,w,.7);x.fillRect(-w/2,h/3,w,.7)}
  x.restore();
  if(!full&&f.kind!=='moving'&&s.mazeFeatures.filter(p=>p.kind===f.kind).length>1){
   x.fillStyle='#192137';dot(x,gx+a*.35,gy-a*.35,a*.19,'#192137');x.fillStyle=tone;x.textAlign='center';x.textBaseline='middle';x.font='800 '+Math.max(3.2,a*.28)+'px system-ui';x.fillText(String(s.mazeFeatures.slice(0,i+1).filter(p=>p.kind===f.kind).length),gx+a*.35,gy-a*.35);
  }
 }
 if(f.trigger<0||open)return;
 const [tx,ty]=coord(f.trigger);if(tx<ox-a||tx>ox+216+a||ty<oy-a||ty>oy+216+a)return;
 const r=Math.max(full?2.1:0,a*.36);x.save();x.translate(tx,ty);
 dot(x,0,0,r*1.35,tone+'32');dot(x,0,0,r,'#17243a');x.strokeStyle=tone;x.fillStyle=tone;x.lineWidth=Math.max(.65,r*.23);x.lineCap='round';x.lineJoin='round';
 if(f.kind==='key'){
  x.beginPath();x.arc(-r*.21,-r*.19,r*.31,0,Math.PI*2);x.stroke();
  x.beginPath();x.moveTo(r*.02,r*.04);x.lineTo(r*.48,r*.5);x.lineTo(r*.73,r*.23);x.moveTo(r*.30,r*.33);x.lineTo(r*.53,r*.07);x.stroke();
 }else{
  rect(x,-r*.59,-r*.59,r*1.18,r*1.18,r*.21,tone);rect(x,-r*.32,-r*.32,r*.64,r*.64,r*.11,'#1b635f');
 }
 x.restore();
 if(!full&&s.mazeFeatures.filter(p=>p.kind===f.kind).length>1){
  dot(x,tx+a*.35,ty-a*.35,a*.19,'#192137');x.fillStyle=tone;x.textAlign='center';x.textBaseline='middle';x.font='800 '+Math.max(3.2,a*.28)+'px system-ui';x.fillText(String(s.mazeFeatures.slice(0,i+1).filter(p=>p.kind===f.kind).length),tx+a*.35,ty-a*.35);
 }
}
// A local camera, independent of the authoritative maze state. All coordinates
// use grid units; pinch, pan and wheel share the same anchored zoom math.
const mazeClamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function clampMazeCamera(cam,target=true){
 const span=target?cam.ts:cam.span,x=target?'tx':'x',y=target?'ty':'y';
 cam[x]=mazeClamp(cam[x],span/2,cam.n-span/2);cam[y]=mazeClamp(cam[y],span/2,cam.n-span/2);
}
function makeMazeCamera(s,full=false,detail=19){
 const span=full?s.n:Math.min(s.n,detail),x=s.pos%s.n+.5,y=Math.floor(s.pos/s.n)+.5;
 const cam={level:s.level,n:s.n,span,x,y,ts:span,tx:x,ty:y,follow:!full,animating:false};
 clampMazeCamera(cam);clampMazeCamera(cam,false);return cam;
}
function setMazeCamera(cam,span,x,y,follow=false){
 cam.ts=mazeClamp(span,Math.min(7,cam.n),cam.n);cam.tx=x;cam.ty=y;cam.follow=follow;clampMazeCamera(cam);cam.animating=true;
}
function zoomMazeCamera(cam,factor,u=.5,v=.5,follow=false){
 const next=mazeClamp(cam.ts*factor,Math.min(7,cam.n),cam.n),x=cam.tx+(u-.5)*(cam.ts-next),y=cam.ty+(v-.5)*(cam.ts-next);
 setMazeCamera(cam,next,x,y,follow);
}
function stepMazeCamera(cam,dt,reduced,playerX,playerY){
 if(cam.follow){cam.tx=playerX+.5;cam.ty=playerY+.5;clampMazeCamera(cam)}
 const f=reduced?1:1-Math.exp(-Math.max(0,dt)*20);
 const diff=Math.abs(cam.ts-cam.span)+Math.abs(cam.tx-cam.x)+Math.abs(cam.ty-cam.y);
 if(diff<.008||reduced){cam.span=cam.ts;cam.x=cam.tx;cam.y=cam.ty;cam.animating=false}
 else{cam.span+=(cam.ts-cam.span)*f;cam.x+=(cam.tx-cam.x)*f;cam.y+=(cam.ty-cam.y)*f;cam.animating=true}
 clampMazeCamera(cam,false);return diff>.008;
}
function bindMazeGestures(canvas,getCamera,changed){
 const pointers=new Map();let gesture=null,moved=false;
 const point=e=>{const b=canvas.getBoundingClientRect();return {u:((e.clientX-b.left)/b.width*240-12)/216,v:((e.clientY-b.top)/b.height*240-12)/216}};
 const begin=()=>{
  const cam=getCamera();if(!cam||!pointers.size){gesture=null;return}
  const pts=Array.from(pointers.values()),a=pts[0],b=pts[1];
  if(b){const u=(a.u+b.u)/2,v=(a.v+b.v)/2;gesture={pinch:true,d:Math.max(.015,Math.hypot(a.u-b.u,a.v-b.v)),span:cam.ts,ax:cam.tx+(u-.5)*cam.ts,ay:cam.ty+(v-.5)*cam.ts};moved=true}
  else gesture={pinch:false,u:a.u,v:a.v,span:cam.ts,x:cam.tx,y:cam.ty};
 };
 canvas.addEventListener('pointerdown',e=>{
  if(e.button>0||pointers.size>=2)return;const p=point(e);if(p.u<0||p.u>1||p.v<0||p.v>1)return;
  if(!pointers.size)moved=false;e.preventDefault?.();pointers.set(e.pointerId,p);canvas.setPointerCapture?.(e.pointerId);begin();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;const cam=getCamera();if(!cam)return;
  pointers.set(e.pointerId,point(e));const pts=Array.from(pointers.values()),a=pts[0],b=pts[1];
  if(gesture.pinch&&b){
   const u=(a.u+b.u)/2,v=(a.v+b.v)/2,d=Math.max(.015,Math.hypot(a.u-b.u,a.v-b.v)),span=mazeClamp(gesture.span*gesture.d/d,Math.min(7,cam.n),cam.n);
   setMazeCamera(cam,span,gesture.ax-(u-.5)*span,gesture.ay-(v-.5)*span);
  }else if(!gesture.pinch){
   const dx=a.u-gesture.u,dy=a.v-gesture.v;if(!moved&&Math.hypot(dx,dy)<.009)return;moved=true;
   setMazeCamera(cam,gesture.span,gesture.x-dx*gesture.span,gesture.y-dy*gesture.span);
  }
  e.preventDefault?.();changed();
 });
 const end=(e,tap)=>{
  if(!pointers.has(e.pointerId))return;const p=pointers.get(e.pointerId),cam=getCamera(),single=pointers.size===1;
  pointers.delete(e.pointerId);
  if(tap&&single&&!moved&&cam&&cam.ts>=cam.n-.01&&cam.n>7){
   // A tap on the whole map focuses that location, not the player position.
   const x=cam.tx+(p.u-.5)*cam.ts,y=cam.ty+(p.v-.5)*cam.ts;setMazeCamera(cam,Math.min(15,cam.n*.65),x,y);changed();
  }
  begin();
 };
 canvas.addEventListener('pointerup',e=>end(e,true));canvas.addEventListener('pointercancel',e=>end(e,false));canvas.addEventListener('lostpointercapture',e=>end(e,false));
 canvas.addEventListener('wheel',e=>{
  const cam=getCamera();if(!cam)return;const p=point(e);e.preventDefault?.();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
  zoomMazeCamera(cam,Math.exp(mazeClamp(delta,-400,400)*.0018),mazeClamp(p.u,0,1),mazeClamp(p.v,0,1));changed();
 },{passive:false});
}
function mazeZoomBar(getCamera,changed,main=false){
 const row=el('div','maze-zoom-bar'),value=el('span','maze-zoom-value','1×');
 const minus=button('−',()=>{const cam=getCamera();if(cam){zoomMazeCamera(cam,1.35,.5,.5,cam.follow);changed()}},'coop-btn maze-zoom-minus');
 const plus=button('+',()=>{const cam=getCamera();if(cam){zoomMazeCamera(cam,1/1.35,.5,.5,cam.follow);changed()}},'coop-btn maze-zoom-plus');
 minus.setAttribute('aria-label','Rimpicciolisci mappa');plus.setAttribute('aria-label','Ingrandisci mappa');
 const overview=button('Mappa intera',()=>{const cam=getCamera();if(!cam)return;if(main&&cam.ts>=cam.n-.01&&cam.n>19){setMazeCamera(cam,Math.min(19,cam.n),cam.tx,cam.ty,true)}else setMazeCamera(cam,cam.n,cam.n/2,cam.n/2,false);changed()},'coop-btn maze-overview-btn');
 const follow=main?button('Segui pallina',()=>{const cam=getCamera();if(cam){setMazeCamera(cam,Math.min(cam.ts,19),cam.tx,cam.ty,true);changed()}},'coop-btn maze-follow-btn'):null;
 row.append(minus,value,plus,overview);if(follow)row.append(follow);let lastFull=null,lastFollow=null;
 return {row,value,minus,plus,overview,follow,update(){
  const cam=getCamera();if(!cam)return;
  const full=cam.ts>=cam.n-.01,txt=(cam.n/cam.span).toFixed(1).replace('.0','')+'×';if(value.textContent!==txt)value.textContent=txt;
  const min=cam.ts<=Math.min(7,cam.n)+.01;if(minus.disabled!==full)minus.disabled=full;if(plus.disabled!==min)plus.disabled=min;
  const label=main&&full&&cam.n>19?'Torna al percorso':'Mappa intera';if(overview.textContent!==label)overview.textContent=label;
  if(lastFull!==full){overview.setAttribute('aria-pressed',String(full));lastFull=full}const disabled=full&&(!main||cam.n<=19);if(overview.disabled!==disabled)overview.disabled=disabled;
  if(follow){if(lastFollow!==cam.follow){follow.setAttribute('aria-pressed',String(cam.follow));lastFollow=cam.follow}const active=cam.follow&&cam.ts<=19;if(follow.disabled!==active)follow.disabled=active}
 }};
}
function drawMaze(x,s,preview,fx,dark){
 const n=s.n,world=mazeWorld(s.level),cam=fx?.mazeCamera,span=preview?n:cam?.span??(fx?.mazeOverview||n<=19?n:19),distant=span>30,a=216/span,ox=92,oy=12;
 const mx=fx?.mazeX??s.pos%n,my=fx?.mazeY??Math.floor(s.pos/n);
 const cameraX=cam?.x??((fx?.mazeViewX??mx)+.5),cameraY=cam?.y??((fx?.mazeViewY??my)+.5);
 const left=Math.max(0,Math.min(n-span,cameraX-span/2)),top=Math.max(0,Math.min(n-span,cameraY-span/2));
 rect(x,87,7,226,226,10,world.shadow);rect(x,89,9,222,222,8,world.edge);x.save();x.beginPath();x.rect(ox,oy,216,216);x.clip();
 const blend=mazeClamp((span-30)/16,0,1);
 if(blend<1){const art=mazeArt(s,dark);x.drawImage(art,left*MAZE_TILE,top*MAZE_TILE,span*MAZE_TILE,span*MAZE_TILE,ox,oy,216,216)}
 if(blend>0){const art=mazeOverviewArt(s);x.save();x.globalAlpha=blend;x.drawImage(art,left*4,top*4,span*4,span*4,ox,oy,216,216);x.restore()}
 if(!preview)mazeAmbient(x,s,world,left,top,span,ox,oy,a,fx?.clock||0);
 for(const [i,f] of (s.mazeFeatures||[]).entries())drawMazeFeature(x,s,f,i,a,left,top,ox,oy,distant,fx);
 if(distant){const gx=ox+(s.goal%n+.5)*a,gy=oy+(Math.floor(s.goal/n)+.5)*a;dot(x,gx,gy,Math.max(2.1,a*.35),'#ffcd70')}
 const px=ox+(mx+.5-left)*a,py=oy+(my+.5-top)*a,r=Math.max(distant?1.8:0,a*.33);
 if(px>=ox&&px<=ox+216&&py>=oy&&py<=oy+216){
  dot(x,px,py,r+Math.max(.7,a*.13),'#ffd0ed65');
  const g=x.createRadialGradient(px-r*.35,py-r*.35,0,px,py,r);g.addColorStop(0,'#fff0f8');g.addColorStop(.32,'#ffb0d7');g.addColorStop(.75,'#ef5ca3');g.addColorStop(1,'#9b286f');dot(x,px,py,r,g);
 }
 x.restore();
 if(s.over&&s.won&&!preview){rect(x,106,94,188,52,10,'#19152eea');x.fillStyle='#fff0c8';x.textAlign='center';x.textBaseline='middle';x.font='800 16px system-ui';x.fillText('500 livelli completati!',200,120)}
}
// Reconstruct short legal movement paths so interpolation cannot cut through a corner.
function mazeMotionPath(s,from,to){
 if(from===to)return [];
 const n=s.n,parents=new Int32Array(n*n).fill(-1),q=[from];parents[from]=from;
 for(let k=0;k<q.length&&parents[to]===-1;k++){
  const p=q[k],x=p%n,y=Math.floor(p/n);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,ny=y+dy,v=ny*n+nx;
   if(nx>=0&&nx<n&&ny>=0&&ny<n&&!s.cells[v]&&parents[v]===-1){parents[v]=p;q.push(v)}
  }
 }
 if(parents[to]===-1)return null;
 const path=[];for(let p=to;p!==from;p=parents[p]){path.push(p);if(path.length>10)return null}
 return path.reverse();
}
function draw(c,s,preview=false,fx=null){
 const x=c.getContext('2d'),square=c.width===c.height,scale=c.width/(square?240:400),dark=document.documentElement.dataset.emmaTheme==='dark';
 x.setTransform(scale,0,0,c.height/240,square?-80*scale:0,0);
 const palettes={
  'rimbalzo-duo':['#e9f4ff','#c6ddfa','#284b80','#1c3353'],
  'labirinto-duo':['#f3edff','#e1d3fa','#3f365d','#28233f'],
  'frecce-duo':['#e4f9ef','#c6ede2','#245046','#193a36'],
  'doppio-salto':['#fff0d6','#f9d1b3','#62423e','#362c36']
 };
 const palette=palettes[s.id],bg=x.createLinearGradient(0,0,400,240);bg.addColorStop(0,preview?'#1c2948':palette[dark?2:0]);bg.addColorStop(1,preview?'#10162a':palette[dark?3:1]);x.fillStyle=bg;x.fillRect(0,0,400,240);
 const defaultTones=['#f6ce66','#c88df8','#68dcb3','#8ea8c7','#a1b5d1','#52e3ed','#ee83b5'];
 const glossy=(px,py,w,h,r,tone)=>{if(!preview){rect(x,px,py+2,w,h,r,dark?'#00000030':'#42355c28');const g=x.createLinearGradient(px,py,px,py+h);g.addColorStop(0,shade(tone,.20));g.addColorStop(1,shade(tone,-.12));rect(x,px,py,w,h,r,g);rect(x,px+2,py+2,w-4,Math.min(3,h*.25),r,'#ffffff85');rect(x,px+2,py+h-3,w-4,1.5,2,'#30304b20')}else rect(x,px,py,w,h,r,tone)};
 const orb=(px,py,r,tone)=>{if(preview){dot(x,px,py,r,tone);return}dot(x,px,py+2,r+1,'#24365b28');const g=x.createRadialGradient(px-r*.3,py-r*.35,0,px,py,r);g.addColorStop(0,'#fff');g.addColorStop(.28,tone);g.addColorStop(1,tone);dot(x,px,py,r,g);dot(x,px-r*.28,py-r*.34,r*.17,'#ffffffb5')};
 const arrowTile=(px,py,a,v,alpha=1)=>{x.save();x.globalAlpha=alpha;glossy(px+2,py+2,a-4,a-4,Math.min(7,a*.13),colors[Math.floor((v-1)/4)]);x.translate(px+a/2,py+a/2);x.rotate((v-1)%4*Math.PI/2);x.strokeStyle='#263045';x.lineWidth=Math.max(2,a*.065);x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-a*.23,0);x.lineTo(a*.23,0);x.moveTo(a*.07,-a*.15);x.lineTo(a*.23,0);x.lineTo(a*.07,a*.15);x.stroke();x.restore()};

 if(s.id===E.ids[0]){
  const layout=E.brickMap(s),turbo=s.boostTime>0,clock=fx?.clock||0;
  const themed=!!layout.theme,arenaDark=themed||dark,tones=themed?[...layout.colors,'#71869d','#9fb3cb',layout.colors[1],layout.colors[2]]:defaultTones;
  if(themed)x.drawImage(arenaBackground(layout,dark),0,0,400,240);
  else if(!preview){
   const wash=x.createRadialGradient(200,120,15,200,120,220);wash.addColorStop(0,layout.accent+'38');wash.addColorStop(1,layout.accent+'05');x.fillStyle=wash;x.fillRect(0,0,400,240);
   rect(x,7,5,386,230,18,dark?'#ffffff08':'#ffffff41');
   x.strokeStyle=dark?'#ffffff25':'#496c9b32';x.lineWidth=1;x.setLineDash([4,6]);x.beginPath();x.moveTo(12,120);x.lineTo(388,120);x.stroke();x.setLineDash([]);
  }
  for(const [i,z] of E.brickBoosters(s).entries()){
   const active=turbo&&s.boostIndex===i;
   x.save();x.translate(z.x,z.y);if(i)x.rotate(Math.PI);
   const w=z.w||15,h=z.h||40;
   rect(x,-w/2,-h/2,w,h,2,active?'#ffbd42':s.duel?'#c16b235c':'#186c88');
   x.strokeStyle=active?'#ffe9a8':s.duel?'#ffc068':'#5ce7ff';x.lineWidth=1;x.beginPath();x.roundRect(-w/2+.5,-h/2+.5,w-1,h-1,2);x.stroke();
   const cols=Math.max(1,Math.floor(w/18)),rows=Math.max(1,Math.floor(h/13));
   for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const px=(j+.5)*w/cols-w/2,y=(k+.5)*h/rows-h/2;
    x.globalAlpha=(s.duel?.35:.72)+.25*Math.sin(clock*8-k*1.6);x.strokeStyle='#fff';x.lineWidth=1.8;x.beginPath();x.moveTo(px-4,y+2);x.lineTo(px,y-2);x.lineTo(px+4,y+2);x.stroke();
   }x.restore();
  }
  s.bricks.forEach((v,i)=>{
   if(!v)return;const b=E.brickRect(i,s);if(!b)return;
   const {w,h}=b,cx=b.x+w/2,cy=b.y+h/2,kind=b.power??-1,tone=kind>=0?powerColors[kind]:tones[v-1],damage=fx?.damage?.[i]||0;
   x.save();x.translate(cx,cy);if(damage)x.scale(1+damage*.1,1+damage*.1);
   const l=-w/2,t=-h/2;
   rect(x,l,t+2,w,h,2,'#060d23a8');rect(x,l,t,w,h,2,shade(tone,-.36));
   rect(x,l,t,w,h-2,2,tone);rect(x,l+1,t+1,w-2,1.5,1,'#ffffff72');
   x.fillStyle='#ffffff1f';x.beginPath();x.moveTo(l+2,t+3);x.lineTo(3,t+3);x.lineTo(-5,-t-3);x.lineTo(l+2,-t-3);x.fill();
   if(kind>=0){
    rect(x,-11,-6.5,22,12,2,'#17243d');drawPowerIcon(x,kind,0,-.5,.87);
    x.strokeStyle='#ffffffcd';x.lineWidth=1;x.beginPath();x.roundRect(l+.5,t+.5,w-1,h-1,2);x.stroke();
   }else if(v===4||v===5){
    x.strokeStyle='#edf6ff';x.lineWidth=2;
    for(const n of [-5,0,5]){x.beginPath();x.moveTo(n-2,3);x.lineTo(n+2,-4);x.stroke()}
    if(v===5){x.strokeStyle='#17223a';x.beginPath();x.moveTo(3,-8);x.lineTo(-3,-1);x.lineTo(2,1);x.lineTo(-2,8);x.stroke()}
   }
   x.restore();
  });
  if(s.mapV>=3)for(let i=0;i<2;i++)if(s.shieldTime[i]>0){
   const y=i===0?4:236,g=x.createLinearGradient(0,y-3,0,y+3);g.addColorStop(0,'#52e3ed00');g.addColorStop(.5,'#52e3edcc');g.addColorStop(1,'#52e3ed00');
   rect(x,7,y-3,386,6,3,g);
  }
  s.paddles.forEach((p,i)=>{const b=E.paddleRect(p,i,s),impact=fx?.paddleHit?.[i]||0;glossy(b.x,b.y,b.w,b.h,b.corner,preview?colors[i]:['#e74f9a','#2699d9'][i]);if(s.wideTime?.[i]>0){x.strokeStyle='#ffde81';x.lineWidth=1.5;x.beginPath();x.roundRect(b.x,b.y,b.w,b.h,b.corner);x.stroke()}if(impact>0)rect(x,b.x,b.y,b.w,b.h,b.corner,'rgba(255,255,255,'+(impact*.65)+')')});
  if(!preview&&fx){
   fx.trail.forEach((p,i)=>{const a=Math.max(0,1-p.age/.18),hot=p.hot||false;x.globalAlpha=a*(hot?.53:.28);dot(x,p.x,p.y,(hot?6:4)*a+1,hot?'#ffb84f':p.extra?'#dca1ff':arenaDark?'#beebff':'#639be8')});x.globalAlpha=1;
   for(const ring of fx.rings){const k=1-ring.life/ring.max;x.globalAlpha=1-k;x.strokeStyle=ring.color;x.lineWidth=1.8;x.beginPath();x.roundRect(ring.x-13-k*12,ring.y-5-k*7,26+k*24,10+k*14,2);x.stroke()}x.globalAlpha=1;
  }
  for(const [i,b] of [s.ball,s.extraBall].entries())if(b){
   const hot=s.mapV>=3?b.boostTime>0:turbo,tone=hot?'#ffc653':i?'#d8a3ff':preview||arenaDark?'#eaf7ff':'#466bc9';
   if(!preview)dot(x,b.x,b.y,hot?13:10,hot?'#ffb84f66':i?'#d8a3ff66':arenaDark?'#a1d6ff66':'#3466b633');orb(b.x,b.y,E.brickPhysics.radius,tone);
  }
  if(!preview&&fx?.powerToast>0){
   const t=Math.min(1,fx.powerToast*3),label=(E.powerNames[s.powerKind]||'')+(s.powerPlayer===0?' · Rosa':s.powerPlayer===1?' · Azzurro':' · Entrambi');
   x.save();x.globalAlpha=t;rect(x,105,40,190,20,10,'#223351e0');x.font='700 11px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(label,200,50);x.restore();
  }
  if(!preview&&s.serveTime>0){x.save();x.globalAlpha=Math.min(1,s.serveTime*4);rect(x,160,108,80,24,12,'#233954c9');x.fillStyle='#fff';x.font='700 12px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('Pronti…',200,120);x.restore()}
  if(!preview&&s.over&&s.mapV>=3){rect(x,73,91,254,58,18,'#16263be8');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 20px system-ui';x.fillText(s.mapV>=6?(s.winner===0?'Vince Rosa!':'Vince Azzurro!'):(s.won?'Vittoria!':'Partita terminata'),200,120)}

 }
 if(s.id===E.ids[1])drawMaze(x,s,preview,fx,dark);
 if(s.id===E.ids[2]){
  const n=s.n,a=216/n,ox=92,oy=12;
  s.cells.forEach((v,i)=>{const px=ox+i%n*a,py=oy+Math.floor(i/n)*a;if(!v){if(!preview)rect(x,px+2,py+2,a-4,a-4,6,dark?'#ffffff0d':'#ffffff65');return}
   arrowTile(px,py,a,v)});
  if(fx)fx.exits.forEach(e=>{const f=1-e.life/e.max,dx=[1,0,-1,0][(e.v-1)%4],dy=[0,1,0,-1][(e.v-1)%4],travel=260*f*f;arrowTile(ox+e.i%n*a+dx*travel,oy+Math.floor(e.i/n)*a+dy*travel,a,e.v,Math.max(0,1-f))});
 }
 if(s.id===E.ids[3]){
  if(!preview){dot(x,324,49,22,dark?'#ffcb7666':'#ffce87');x.fillStyle=dark?'#ffffff12':'#fff6e3';x.beginPath();x.moveTo(0,190);x.quadraticCurveTo(55,121,120,190);x.quadraticCurveTo(200,114,267,190);x.quadraticCurveTo(336,118,400,190);x.lineTo(400,240);x.lineTo(0,240);x.fill()}
  if(!preview){const cloud=dark?'#ffffff14':'#fff9e9';for(const [cx,cy] of [[54,42],[156,69],[252,24]]){dot(x,cx,cy,12,cloud);dot(x,cx+14,cy+3,9,cloud);dot(x,cx-12,cy+4,8,cloud);rect(x,cx-18,cy+4,42,7,5,cloud)}}
  E.platforms(s.level).forEach(g=>{const h=g.y>=210?240-g.y+5:13;rect(x,g.x,g.y,g.w,h,4,preview?'#586b9b':dark?'#80564e':'#c88a5c');rect(x,g.x,g.y,g.w,5,2,preview?'#a2bbdc':dark?'#bacd85':'#8bd29b');if(!preview)for(let i=8;i<g.w-4;i+=18)rect(x,g.x+i,g.y+8,10,2,1,'#ffffff29')});
  glossy(84,202,16,8,3,s.switchE?'#d8ffb0':colors[0]);glossy(227,202,16,8,3,s.switchA?'#d8ffb0':colors[1]);rect(x,298,140,8,70,3,s.switchE&&s.switchA?'#76d4b0':'#e4889e');rect(x,370,172,23,38,10,'#b68ced');if(!preview){rect(x,375,177,13,31,7,'#efe0ff');rect(x,379,181,5,23,3,s.switchE&&s.switchA?'#8beac6':'#b59bfd')}
  s.players.forEach((p,i)=>{if(!preview&&p.ground)rect(x,p.x-8,p.y+13,16,3,2,'#33243c26');glossy(p.x-8,p.y,16,14,5,colors[i]);dot(x,p.x-3,p.y+5,1.4,'#28334b');dot(x,p.x+3,p.y+5,1.4,'#28334b');if(!preview){dot(x,p.x-5,p.y+8,1.5,'#ffb1b8');dot(x,p.x+5,p.y+8,1.5,'#ffb1b8');rect(x,p.x-2,p.y+9,4,1.5,1,'#684c6e')}});
 }
 if(fx&&!preview){for(const p of fx.particles){x.globalAlpha=Math.max(0,p.life/p.max);s.id===E.ids[0]?rect(x,p.x,p.y,p.r*2,p.r,0,p.color):dot(x,p.x,p.y,p.r,p.color)}x.globalAlpha=1;if(fx.flash>0){x.globalAlpha=fx.flash*.12;rect(x,0,0,400,240,0,'#ef4e82');x.globalAlpha=1}}
}
function makeEffects(){return {level:0,lives:0,cells:[],bricks:[],trail:[],particles:[],exits:[],mazeX:null,mazeY:null,mazePath:[],mazeTarget:null,mazeOverview:false,mazeCamera:null,mazeGateSlide:[],mazeGateAnimating:false,flash:0,players:[],clock:0,trailTick:0,damage:[],rings:[],paddleHit:[0,0],prevBall:null,boostEvent:0,powerEvent:0,shieldEvent:0,powerToast:0}}
function animateEffects(f,s,dt,reduced){
 f.clock=reduced?0:f.clock+dt;const reset=f.level!==s.level;if(reset){f.level=s.level;f.cells=[];f.bricks=[];f.trail=[];f.exits=[];f.mazeX=null;f.mazeY=null;f.mazePath=[];f.mazeTarget=null;f.mazeOverview=false;f.mazeGateSlide=[];f.mazeGateAnimating=false;f.players=[];f.damage=[];f.rings=[];f.paddleHit=[0,0];f.prevBall=null;f.boostEvent=0;f.trailTick=0;f.powerToast=0;f.powerEvent=0;f.shieldEvent=0}
 function burst(px,py,color,n=8){if(reduced)return;for(let i=0;i<n;i++){const angle=i/n*Math.PI*2,v=25+Math.random()*40;f.particles.push({x:px,y:py,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,r:1.5+Math.random()*1.7,color,life:.36,max:.36})}}
 if(s.id===E.ids[0]){
  if(!reduced){
   const b=s.ball,prev=f.prevBall;f.trailTick+=dt;
   f.trail.forEach(p=>p.age+=dt);f.trail=f.trail.filter(p=>p.age<.18);
   if(f.trailTick>=1/60){f.trailTick%=1/60;f.trail.push({x:b.x,y:b.y,age:0,hot:s.mapV>=3?b.boostTime>0:s.boostTime>0});if(s.extraBall)f.trail.push({x:s.extraBall.x,y:s.extraBall.y,age:0,extra:true,hot:s.extraBall.boostTime>0})}
   const ripple=(x,y,color)=>f.rings.push({x,y,color,life:.32,max:.32});
   s.bricks.forEach((v,i)=>{const old=f.bricks[i],r=E.brickRect(i,s);if(!r||!old||v===old)return;const cx=r.x+r.w/2,cy=r.y+r.h/2,tone=r.power>=0?powerColors[r.power]:(E.brickMap(s).colors?.[(old-1)%3]||['#f6ce66','#c88df8','#68dcb3','#90a9cc','#a1b5d1','#52e3ed','#ee83b5'][old-1]);burst(cx,cy,tone,v?5:13);ripple(cx,cy,tone);f.damage[i]=1});
   f.damage=f.damage.map(v=>Math.max(0,v-dt*6));
   if(prev&&Math.sign(prev.vy)!==Math.sign(b.vy)){const i=b.y<41?0:b.y>199?1:-1;if(i!==-1){f.paddleHit[i]=1;burst(b.x,b.y,colors[i],7);ripple(b.x,b.y,colors[i])}}
   f.paddleHit=f.paddleHit.map(v=>Math.max(0,v-dt*7));
   if(s.powerEvent>f.powerEvent){f.powerToast=1.35;burst(s.powerX,s.powerY,'#fff4a8',22);ripple(s.powerX,s.powerY,'#fff4a8')}
   if(s.shieldEvent>f.shieldEvent){burst(b.x,b.y,'#52e3ed',20);ripple(b.x,b.y,'#52e3ed')}
   f.powerToast=Math.max(0,f.powerToast-dt);
   if(s.boostEvent>f.boostEvent){const z=E.brickBoosters(s)[s.boostIndex];if(z){burst(z.x,z.y,'#ffb84f',18);ripple(z.x,z.y,'#ffd56b')}}
   f.rings=f.rings.slice(-18).filter(p=>(p.life-=dt)>0);
  }
  f.prevBall={...s.ball};f.boostEvent=s.boostEvent||0;f.powerEvent=s.powerEvent||0;f.shieldEvent=s.shieldEvent||0;f.bricks=[...s.bricks]
 }
 if(s.id===E.ids[1]){
  f.mazeGateAnimating=false;
  f.mazeGateSlide=(s.mazeFeatures||[]).map((feature,i)=>{
   const target=E.mazeFeatureOpen(s,feature,i)?1:0,old=f.mazeGateSlide[i]??target,delta=target-old;
   const val=reduced||Math.abs(delta)<.012?target:old+delta*(1-Math.exp(-dt*20));
   if(Math.abs(val-target)>.012)f.mazeGateAnimating=true;return val;
  });
  const snap=()=>{f.mazeX=s.pos%s.n;f.mazeY=Math.floor(s.pos/s.n);f.mazeTarget=s.pos;f.mazePath=[]};
  if(reduced||f.mazeTarget==null)snap();
  else if(f.mazeTarget!==s.pos){const path=mazeMotionPath(s,f.mazeTarget,s.pos);if(!path||f.mazePath.length+path.length>12)snap();else{f.mazePath.push(...path);f.mazeTarget=s.pos}}
  let travel=dt*15;
  while(f.mazePath.length&&travel>0){const target=f.mazePath[0],xx=target%s.n,yy=Math.floor(target/s.n),dist=Math.abs(xx-f.mazeX)+Math.abs(yy-f.mazeY);
   if(dist<=travel+.001){f.mazeX=xx;f.mazeY=yy;f.mazePath.shift();travel-=dist}
   else{f.mazeX+=(xx-f.mazeX)*travel/dist;f.mazeY+=(yy-f.mazeY)*travel/dist;travel=0}
  }
 }
 if(s.id===E.ids[2]){if(!reduced)s.cells.forEach((v,i)=>{if(!v&&f.cells[i])f.exits.push({i,v:f.cells[i],life:.28,max:.28})});f.cells=[...s.cells]}
 if(s.id===E.ids[3]){s.players.forEach((p,i)=>{if(p.ground&&f.players[i]&&!f.players[i].ground)burst(p.x,p.y+13,colors[i],5)});f.players=s.players.map(p=>({ground:p.ground}))}
 if(f.lives>s.lives){f.trail=[];if(!reduced)f.flash=1;}f.lives=s.lives;f.flash=Math.max(0,f.flash-dt*3);
 if(reduced){f.trail=[];f.particles=[];f.exits=[];f.rings=[];f.damage=[];f.paddleHit=[0,0];f.flash=0;f.powerToast=0}
 f.particles=f.particles.slice(-80).filter(p=>(p.life-=dt)>0);f.particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=50*dt});f.exits=f.exits.slice(-18).filter(e=>(e.life-=dt)>0);
}

function widgetPreview(game){const c=canvas('coop-mini-canvas'),s=game.id===E.ids[0]?E.newBrickMatch(()=>0):E.initial(game.id);if(game.id===E.ids[2])s.cells[2]=s.cells[6]=0;if(game.id===E.ids[3]){s.players[1].x=188;s.players[1].y=152;s.switchE=true}draw(c,s,true);return c}
function mount(root,game){
 const brickGame=game.id===E.ids[0],mazeGame=game.id===E.ids[1];
 const validGameState=s=>s?.id===game.id&&(!brickGame||s.mapV===6)&&(!mazeGame||s.mazeV===3);
 const shell=el('section','coop-play coop-play-'+game.id), summary=el('div','coop-summary'), presence=el('div','coop-presence'), status=el('p','coop-status','Per giocare dovete entrare entrambi.'), c=canvas('coop-field',isPuzzle(game.id)), controls=el('div','coop-controls'), record=el('p','coop-record','Record di coppia: —'), info=el('p','coop-help',labels[game.id]), entry=button('Entra in partita',join,'coop-btn coop-primary');
 status.setAttribute('aria-live','polite');c.setAttribute('aria-label','Campo di gioco '+game.title);const stat=(label)=>{const card=el('div','coop-stat');const value=el('strong','','—');card.append(el('span','',label),value);summary.append(card);return value};const levelStat=brickGame?null:stat('Livello'),scoreStat=brickGame?null:stat('Punti'),mazeSizeStat=mazeGame?stat('Mappa'):null,lifeStat=brickGame||game.id===E.ids[1]?null:stat('Vite');shell.append(presence);if(!brickGame)shell.append(summary);shell.append(c,controls,status,entry,info);if(!brickGame)shell.append(record);root.append(shell);
 const mapLine=brickGame?el('div','brick-map-line'):null,mapLabel=brickGame?el('span','brick-map-name'):null,turboLabel=brickGame?el('span','brick-turbo','⚡ Turbo'):null,practiceButton=brickGame?button('Gioca con il bot',togglePractice,'coop-btn brick-practice-btn'):null;
 if(brickGame){mapLine.append(mapLabel,turboLabel);shell.insertBefore(mapLine,c);const actions=el('div','brick-practice-actions');actions.append(practiceButton);shell.insertBefore(actions,info);c.tabIndex=0;c.setAttribute('aria-label','Campo di Brick Bounce: trascina o usa le frecce della tastiera')}
 // The camera and both kinds of preview are local; none writes to the room.
 let mainZoom=null,mazeWorldLabel=null,previewState=null,previewFx=null,previewPanel=null,previewTick=()=>{};
 let mazeWaitButton=null,mazeMechanicLine=null;
 function mainCamera(){
  if(!fx.mazeCamera||fx.mazeCamera.level!==state.level||fx.mazeCamera.n!==state.n)fx.mazeCamera=makeMazeCamera(state);
  return fx.mazeCamera;
 }
 if(mazeGame){
  c.tabIndex=0;
  mazeWorldLabel=el('div','maze-world-label');shell.insertBefore(mazeWorldLabel,c);
  mainZoom=mazeZoomBar(mainCamera,()=>{lastRenderKey='';mainZoom.update()},true);
  shell.insertBefore(mainZoom.row,controls);
  bindMazeGestures(c,mainCamera,()=>{lastRenderKey='';mainZoom.update()});
  const toolbar=el('div','maze-tools'),previewToggle=button('Anteprima livelli',()=>openPreview('levels'),'coop-btn maze-preview-toggle'),worldToggle=button('Ambienti',()=>openPreview('worlds'),'coop-btn maze-world-toggle');
  shell.insertBefore(toolbar,controls);toolbar.append(previewToggle,worldToggle);previewToggle.setAttribute('aria-expanded','false');worldToggle.setAttribute('aria-expanded','false');
  mazeWaitButton=button('Attendi un turno',()=>{mazeHeld=0;action('wait')},'coop-btn maze-wait-btn');mazeWaitButton.hidden=true;toolbar.append(mazeWaitButton);
  mazeMechanicLine=el('p','maze-mechanic-line');mazeMechanicLine.hidden=true;shell.insertBefore(mazeMechanicLine,controls);
  previewPanel=el('section','maze-preview-panel');previewPanel.hidden=true;
  const previewHead=el('div','maze-preview-head'),previewTitle=el('strong','','Anteprima livelli'),previewClose=button('Chiudi',closePreview,'coop-btn maze-preview-close');previewHead.append(previewTitle,previewClose);
  const tabs=el('div','maze-preview-tabs'),worldTabs=el('div','maze-world-tabs'),previewStats=el('p','maze-preview-stats'),previewCanvas=canvas('coop-field maze-preview-canvas',true),hint=el('p','maze-preview-hint','Pizzica per zoomare, trascina la mappa o usa + e −. Oro: chiave; turchese: interruttore; viola: cancello mobile.');
  let previewMode='levels',previewDirty=true;
  const previewZoom=mazeZoomBar(()=>previewFx?.mazeCamera,()=>{previewDirty=true;previewZoom.update()});
  const advanceButton=button('Simula passaggi mobili',()=>{if(previewState){previewState.mazeTurn++;previewDirty=true}},'coop-btn maze-preview-step');
  for(const level of [200,400,500]){const tab=button(''+level,()=>selectPreview(level,false),'coop-btn maze-preview-level');tab.setAttribute('aria-label','Anteprima livello '+level);tabs.append(tab)}
  for(const [i,world] of mazeWorlds.entries()){const tab=button(['Tempio','Cristallo','Castello','Foresta','Lab'][i],()=>selectPreview(world.sample,true),'coop-btn maze-preview-world');tab.style.setProperty('--world-color',world.edge);tab.setAttribute('aria-label','Anteprima '+world.name);worldTabs.append(tab)}
  previewCanvas.setAttribute('aria-label','Anteprima del labirinto, ingrandisci con due dita o trascina');
  bindMazeGestures(previewCanvas,()=>previewFx?.mazeCamera,()=>{previewDirty=true;previewZoom.update()});
  const actions=el('div','maze-preview-actions');actions.append(advanceButton);
  previewPanel.append(previewHead,tabs,worldTabs,previewStats,previewCanvas,previewZoom.row,actions,hint);shell.insertBefore(previewPanel,info);
  function selectPreview(level,worldMode){
   previewState=E.initial(E.ids[1],level);previewFx=makeEffects();previewFx.mazeCamera=makeMazeCamera(previewState,!worldMode,11);previewFx.mazeCamera.follow=false;
   for(const [i,tab] of Array.from(tabs.children).entries()){const active=[200,400,500][i]===level;tab.classList.toggle('is-active',active);tab.setAttribute('aria-pressed',String(active))}
   for(const [i,tab] of Array.from(worldTabs.children).entries()){const active=mazeWorld(level)===mazeWorlds[i];tab.classList.toggle('is-active',active);tab.setAttribute('aria-pressed',String(active))}
   const feats=previewState.mazeFeatures,count=kind=>feats.filter(f=>f.kind===kind).length,world=mazeWorld(level);
   previewStats.textContent=worldMode?world.name+' · Livelli '+world.first+'–'+world.last+' · Anteprima del livello '+level:world.name+' · '+previewState.n+' × '+previewState.n+' · '+previewState.requiredMoves+' passi (senza attese) · '+count('key')+' chiavi · '+count('switch')+' interruttori · '+count('moving')+' passaggi mobili';
   previewDirty=true;advanceButton.hidden=!previewState.mazeFeatures.some(f=>f.kind==='moving');previewZoom.update();draw(previewCanvas,previewState,false,previewFx);
  }
  function closePreview(){previewPanel.hidden=true;previewToggle.setAttribute('aria-expanded','false');worldToggle.setAttribute('aria-expanded','false');(previewMode==='worlds'?worldToggle:previewToggle).scrollIntoView?.({block:'nearest',behavior:'smooth'})}
  function openPreview(mode){
   if(!previewPanel.hidden&&previewMode===mode){closePreview();return}
   previewMode=mode;previewPanel.hidden=false;tabs.hidden=mode!=='levels';worldTabs.hidden=mode!=='worlds';
   previewTitle.textContent=mode==='worlds'?'Anteprima ambienti':'Anteprima livelli';
   previewToggle.setAttribute('aria-expanded',String(mode==='levels'));worldToggle.setAttribute('aria-expanded',String(mode==='worlds'));
   selectPreview(mode==='worlds'?mazeWorld(state.level).sample:200,mode==='worlds');
   previewPanel.scrollIntoView?.({block:'start',behavior:'smooth'});
  }
  previewTick=(dt,reduced)=>{
   if(previewPanel.hidden||!previewState||!previewFx)return;
   const cam=previewFx.mazeCamera;
   if(previewDirty||cam.animating||previewFx.mazeGateAnimating||(!reduced&&cam.span<=32)){
    animateEffects(previewFx,previewState,dt,reduced);stepMazeCamera(cam,dt,reduced,previewFx.mazeX,previewFx.mazeY);
    draw(previewCanvas,previewState,false,previewFx);previewZoom.update();previewDirty=false;
   }
  };
 }
 const fresh=()=>brickGame?E.newBrickMatch():E.initial(game.id);
 const auth=window.LoveAuth,fx=makeEffects();let peer=null,peerKey='',peerRemote='',lastPeerTry=0,lastDirectInput=0,lastDirectState=0,lastReceivedRev=0,stateRev=Date.now()*1000,lastRemoteStateAt=0,accumulator=0;
 const newInput=()=>({seq:Date.now()*1000,action:null,dir:0,target:200,at:0,active:true,peerToken:P?.token()||'legacy_'+Date.now(),wire:0});
 let role=null,db=null,ptr=null,roomRef=null,room=null,roomId=null,state=fresh(),inputs={},stopped=false,joined=false,subs=[],roomSubs=[],timer=0,raf=0,hostWrite=false,inputWrite=false,dirty=false,onlineSnap=false,serverReady=false,lastStateSend=0,lastInputSend=0,lastFrame=0,lastRecord=0,recordValue=0,recordPending=false,statePending=false;
 let mazeHeld=0,mazeHeldLevel=0,mazeRepeatAt=0;
 let input=newInput(),queuedActions=[],practice=false,botBrain={},practiceRole=null,lastPracticeMap=-1;
 let statusText='', lastHud='', lastPlayers='', lastEntry=null, lastVisual=null, prevRoomAt=0,pointerListening=false,lastRenderKey='';
 const meKey=()=>role==='Emma'?'seqE':'seqA';
 const isHost=()=>!!room&&room.host===role;
 const active=()=>!stopped&&role&&auth.auth.currentUser?.uid===auth.uidByRole[role]&&!auth.auth.currentUser.isAnonymous;
 const live=r=>{const v=inputs[r];return v?.active===true&&Date.now()-v.at<13000&&Date.now()-v.at>-15000};
 const direct=()=>!!peer?.ready;
 const together=()=>active()&&navigator.onLine&&(direct()||onlineSnap&&serverReady)&&names.every(live);
 const canPlay=()=>practice?!state.over:joined&&room?.started&&!state.over&&together();
 const col=()=>db.collection('loveAppShared');
 const inputRef=r=>col().doc('emmaCoopInput_v1_'+roomId+'_'+r);
 const matchRef=id=>col().doc('emmaCoopMatch_v1_'+id);
 const recordRef=()=>col().doc('emmaCoopRecord_v1_'+game.id);
 const fail=()=>{if(!stopped&&!practice&&joined){onlineSnap=false;status.textContent='Connessione non disponibile. Riprova quando torna la rete.'}};
 function say(t){if(t!==statusText){statusText=t;status.textContent=t}}
 function showEntry(t){if(t!==lastEntry){lastEntry=t;entry.textContent=t||'';entry.hidden=!t}}
 function hud(){
  if(brickGame){
   const ready=practice||!!room,line=ready?E.brickMap(state).name:'Mappa casuale';
   if(mapLabel.textContent!==line)mapLabel.textContent=line;
   turboLabel.hidden=!(state.boostTime>0||state.duel);turboLabel.classList.toggle('is-active',state.boostTime>0||state.duel);
   const turboText=state.duel?'⚡ Duello · '+Math.floor((state.duelTime||0)+1e-7)+' s':'⚡ Turbo';if(turboLabel.textContent!==turboText)turboLabel.textContent=turboText;
   practiceButton.hidden=!practice&&joined&&canPlay();practiceButton.parentElement.hidden=practiceButton.hidden;practiceButton.disabled=entry.disabled;
   const practiceText=practice?'Torna al co-op':'Gioca con il bot';if(practiceButton.textContent!==practiceText)practiceButton.textContent=practiceText;
   const playerLabels=names.map((r,i)=>{
    const label=practice?(r===practiceRole?'Tu':'Bot'):r+(r===role?' (tu)':'');
    const lives=state.playerLives?.[i]??3,power=(state.wideTime?.[i]>0?' · XL':'')+(state.shieldTime?.[i]>0?' · Scudo':'');
    return {label,lives,power};
   });
   const k=JSON.stringify(playerLabels);if(lastPlayers!==k){lastPlayers=k;presence.replaceChildren(...playerLabels.map(({label,lives,power},i)=>{
    const item=el('span','coop-player brick-player');item.style.setProperty('--player',colors[i]);item.append(el('span','brick-player-name',label+power),el('strong','brick-hearts','♥'.repeat(lives)+'♡'.repeat(3-lives)));item.setAttribute('aria-label',label+', '+lives+' vite'+power);return item;
   }))}
   if(practice){say(state.over?(names[state.winner]===practiceRole?'Hai vinto!':'Ha vinto il bot!'):state.duel?'Duello finale! Il turbo cresce ogni secondo.':'Sfida contro il bot');showEntry(state.over?'Nuova partita':'');return}
   if(!joined)return;
   if(state.over){say(names[state.winner]+' ha vinto!');showEntry('Nuova partita');return}
   if(!navigator.onLine||!direct()&&(!onlineSnap||!serverReady)){say('Connessione in attesa… la partita è in pausa.');return}
   showEntry('');if(!names.every(live)){say('In attesa dell’altro giocatore…');if(!isHost()&&Date.now()-prevRoomAt>60000)showEntry('Riapri la stanza')}
   else if(!room?.started)say('Entrambi presenti. Avvio della partita…');else say(state.duel?'Duello finale! Il turbo cresce ogni secondo.':'Tre vite a testa. Elimina il tuo avversario!');return;
  }
  const v='Livello '+state.level+' · '+state.score+' punti'+(game.id===E.ids[1]?'':' · '+state.lives+' vite');if(v!==lastHud){lastHud=v;levelStat.textContent=mazeGame?state.level+' / '+E.MAZE_MAX:state.level;scoreStat.textContent=state.score;if(lifeStat)lifeStat.textContent=state.lives;if(mazeSizeStat)mazeSizeStat.textContent=state.n+' × '+state.n}
  if(mazeWaitButton){const features=state.mazeFeatures||[],moving=features.some(f=>f.kind==='moving');
   mazeWaitButton.hidden=!moving;mazeWaitButton.disabled=!canPlay();
   if(features.length){
    const help=features.some(f=>f.kind==='moving')?'Raccogli le chiavi dorate e attiva le piastre turchesi. I cancelli viola si aprono e chiudono con le mosse: usa Attendi un turno se sono chiusi.':features.some(f=>f.kind==='switch')?'Raccogli le chiavi dorate e passa sulle piastre turchesi per aprire i rispettivi cancelli.':'Raccogli la chiave dorata per aprire il cancello dello stesso colore.';
    if(info.textContent!==help)info.textContent=help;
    const labels=[];for(const [kind,name] of [['key','Chiavi'],['switch','Interruttori']]){const total=features.filter(f=>f.kind===kind).length;if(total){const done=features.filter((f,i)=>f.kind===kind&&E.mazeFeatureOpen(state,f,i)).length;labels.push(name+' '+done+'/'+total)}}
    if(moving)labels.push('Passaggi mobili: cambiano a ogni turno');
    const text=labels.join(' · ');if(mazeMechanicLine.textContent!==text)mazeMechanicLine.textContent=text;mazeMechanicLine.hidden=false;
   }else{mazeMechanicLine.hidden=true;if(info.textContent!==labels[game.id])info.textContent=labels[game.id]}
  }
  if(mainZoom){mainZoom.update();const world=mazeWorld(state.level),label=world.name;if(mazeWorldLabel.textContent!==label){mazeWorldLabel.textContent=label;mazeWorldLabel.style.setProperty('--maze-world',world.edge);mazeWorldLabel.style.setProperty('--maze-shadow',world.shadow)}}
  const p=names.map(r=>r+' '+(live(r)?'●':'○')).join('   ');if(p!==lastPlayers){lastPlayers=p;presence.replaceChildren(...names.map((r,i)=>{const item=el('span','coop-player',r+(r===role?' (tu)':'')+' '+(live(r)?'●':'○'));item.style.setProperty('--player',colors[i]);return item}))}
  if(!joined)return;
  if(!navigator.onLine||!direct()&&(!onlineSnap||!serverReady)){say('Connessione in attesa… la partita è in pausa.');return}
  if(state.over){say(mazeGame&&state.won?'Avete completato tutti i 500 livelli!':'Partita conclusa! Punteggio di coppia: '+state.score);showEntry('Nuova partita');return}
  showEntry('');
  if(!names.every(live)){say('In attesa dell’altro giocatore…');if(!isHost()&&Date.now()-prevRoomAt>60000)showEntry('Riapri la stanza');}
  else if(!room?.started)say('Entrambi presenti. Avvio della partita…');
  else say((direct()?'Diretto'+(Number.isFinite(peer.latency)?' · '+Math.round(peer.latency)+' ms':''):'Collegamento cloud')+' · '+(role==='Emma'?'Rosa':'Azzurro'));
 }
 const otherRole=()=>names.find(r=>r!==role);
 function localPacket(){return {...input,wire:++input.wire,at:Date.now(),active:true}}
 function updateLocal(){if(role)inputs[role]={...input,at:Date.now(),active:true}}
 function acceptInput(name,v,viaPeer=false){
  if(name===role||!v||typeof v!=='object')return;
  if(viaPeer&&v.peerToken!==peerRemote)return;
  if(P?.safeToken(v.peerToken)){
   if(!viaPeer&&peerRemote&&v.peerToken!==peerRemote&&inputs[name]?.peerToken!==v.peerToken){peer?.close();peer=null;peerKey='';peerRemote=''}
   if(!P.newer(v,inputs[name]))return;
  }else if(viaPeer||inputs[name]?.at>v.at)return;
  if(!viaPeer&&Math.abs(Date.now()-Number(v.at))>20000&&v.active)return;
  inputs[name]={...v,at:viaPeer?Date.now():Number(v.at)||0};
 }
 function acceptState(msg){
  if(isHost()||!validGameState(msg?.state)||!Number.isSafeInteger(msg.rev)||msg.rev<=lastReceivedRev)return;
  lastReceivedRev=msg.rev;lastRemoteStateAt=performance.now();state=msg.state;if(room)room.started=!!msg.started;
 }
 function ensurePeer(){
  if(!P||!active()||!room||!roomId||!navigator.onLine)return;const remote=otherRole(),rt=inputs[remote]?.peerToken;
  if(!P.safeToken(rt)||!live(remote))return;const key=input.peerToken+'_'+rt;
  if(peerKey===key){if(peer?.failed&&isHost()&&Date.now()-lastPeerTry>23000){input.peerToken=P.token();input.wire=0;peerKey='';peerRemote='';queue()}return}
  peer?.close();peer=null;peerKey=key;peerRemote=rt;lastPeerTry=Date.now();lastDirectInput=0;lastDirectState=0;
  peer=P.create({db,id:roomId,role,host:room.host,localToken:input.peerToken,remoteToken:rt,onMessage:m=>{if(stopped||peerKey!==key)return;if(m.type==='input')acceptInput(remote,m.data,true);if(m.type==='state')acceptState(m)},onStatus:st=>{if(stopped||peerKey!==key)return;if(st==='direct'){dirty=true;sendInput(true);if(isHost())sendDirectState(true)}hud()}});
 }
 function queue(){dirty=true;updateLocal();sendInput(true)}
 async function sendInput(force=false){
  if(!joined||!roomId||!active()||!navigator.onLine)return;
  const now=Date.now(),fast=direct();let data=null;
  if(fast&&(force||now-lastDirectInput>=(input.action!==null||input.dir!==0||dirty?P.INPUT_PERIOD:220))){
   data=localPacket();inputs[role]=data;if(peer.send({type:'input',data}))lastDirectInput=now;
  }
  const elapsed=now-lastInputSend;
  if(inputWrite||!dirty&&elapsed<1800||!force&&elapsed<(fast?850:P?.INPUT_FALLBACK||95))return;
  inputWrite=true;dirty=false;lastInputSend=now;data=data||localPacket();inputs[role]=data;const id=roomId;
  try{await inputRef(role).set(data)}catch(_){if(roomId===id){dirty=true;if(!direct())fail()}}finally{if(roomId===id)inputWrite=false}
 }
 function action(v){if(!canPlay())return;if(input.seq>state[meKey()]&&input.action!==null){if(isPuzzle(game.id)&&queuedActions.length<3)queuedActions.push({v,level:state.level});return}input.seq++;input.action=v;if(mazeGame)input.actionLevel=state.level;queue()}
 function direction(v){if(!canPlay()&&v!==0)return;input.dir=v;queue()}
 function setControls(){controls.replaceChildren();if(mazeGame){
  for(const [v,label,dir] of role==='Emma'?[[-1,'Sinistra','left'],[1,'Destra','right']]:[[-1,'Su','up'],[1,'Giù','down']]){
   const b=button('',e=>{if(!e.detail)action(v)},'coop-btn maze-arrow maze-arrow-'+dir);
   b.style.setProperty('--maze-key',role==='Emma'?'#ad5893':'#4388b6');
   b.append(el('span','maze-arrow-icon'),el('span','maze-arrow-label',label));b.setAttribute('aria-label',label);
   b.addEventListener('pointerdown',e=>{if(!canPlay()||e.button>0)return;e.preventDefault();b.setPointerCapture(e.pointerId);mazeHeld=v;mazeHeldLevel=state.level;mazeRepeatAt=performance.now()+240;action(v)});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{if(mazeHeld===v)mazeHeld=0});
   controls.append(b)
  }
 }
  if(game.id===E.ids[3]){for(const [v,label] of [[-1,'←'],[1,'→']]){const b=button(label,()=>{});b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);direction(v)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>direction(0));b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction(v)}});b.addEventListener('keyup',()=>direction(0));controls.append(b)}controls.append(button('Salta',()=>action('jump'),'coop-btn coop-primary'))}
 }
 function movePaddle(px){
  if(!canPlay())return;
  input.target=Math.max(38,Math.min(362,px));if(practice)return;dirty=true;updateLocal();sendInput()
 }
 function fieldInput(e){if(!canPlay())return;const b=c.getBoundingClientRect(),px=fieldX((e.clientX-b.left)/b.width,isPuzzle(game.id)),py=(e.clientY-b.top)/b.height*240;
  if(brickGame)movePaddle(px);
  if(game.id===E.ids[2]&&e.type==='pointerdown'){const a=216/state.n,x=Math.floor((px-92)/a),y=Math.floor((py-12)/a);if(x>=0&&y>=0&&x<state.n&&y<state.n)action(y*state.n+x)}
 }
 if(!mazeGame){c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);fieldInput(e)});c.addEventListener('pointermove',e=>{if(brickGame&&c.hasPointerCapture(e.pointerId))fieldInput(e)})}
 if(mazeGame)c.addEventListener('keydown',e=>{const key=role==='Emma'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'],i=key.indexOf(e.key);if(i>=0){e.preventDefault();action(i===0?-1:1)}});
 if(brickGame)c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();movePaddle(input.target+(e.key==='ArrowLeft'?-1:1)*22)}});
 function signalDeparture(){
  if(joined&&roomId&&active()&&navigator.onLine){const v={...input,wire:++input.wire,dir:0,active:false,at:Date.now()};peer?.send({type:'input',data:v});inputRef(role).set(v).catch(()=>{})}
 }
 function resetPractice(){
  state=E.newBrickMatch(Math.random,lastPracticeMap);if(practice)lastPracticeMap=state.mapIndex;input=newInput();botBrain={};accumulator=0;lastVisual=null;lastHud='';lastPlayers='';lastRenderKey='';Object.assign(fx,makeEffects());
 }
 function togglePractice(){
  if(!brickGame||stopped||entry.disabled)return;
  if(practice){
   practice=false;practiceRole=null;resetPractice();showEntry('Entra in partita');say('Per giocare dovete entrare entrambi.');hud();return;
  }
  if(joined&&canPlay())return;
  signalDeparture();joined=false;subs.forEach(fn=>fn());subs=[];pointerListening=false;detachRoom();ptr=null;
  practice=true;practiceRole=names.includes(auth?.role)?auth.role:'Andrea';resetPractice();hud();
 }
 function detachRoom(){peer?.close();peer=null;peerKey='';peerRemote='';lastReceivedRev=0;lastRemoteStateAt=0;lastDirectInput=0;lastDirectState=0;accumulator=0;inputWrite=false;roomSubs.forEach(fn=>fn());roomSubs=[];room=null;roomId=null;roomRef=null;inputs={};mazeHeld=0;onlineSnap=false;serverReady=false;hostWrite=false;prevRoomAt=0;lastVisual=null;lastRenderKey='';Object.assign(fx,makeEffects())}
 function attach(id){if(stopped||roomId===id)return;detachRoom();roomId=id;roomRef=matchRef(id);state=fresh();input=newInput();queuedActions=[];lastRecord=0;recordPending=false;statePending=false;lastStateSend=0;
  roomSubs.push(roomRef.onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const d=snap.data();if(!d||d.game!==game.id||!names.includes(d.host)||!validGameState(d.state))return;const wasHost=isHost(),started=room?.started;room={...d,started:!!(d.started||started)};onlineSnap=!snap.metadata.fromCache;serverReady=onlineSnap;if(isHost()){if(!wasHost){state=d.state;stateRev=Math.max(Date.now()*1000,Number(d.rev)||0)}}else if(!d.rev&&!direct()||Number(d.rev)>lastReceivedRev){lastReceivedRev=Number(d.rev)||0;state=d.state;lastRemoteStateAt=performance.now()}prevRoomAt=d.updatedAt||0;hud()},fail));
  for(const name of names)roomSubs.push(inputRef(name).onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const v=snap.data();if(v&&!snap.metadata.fromCache&&name!==role)acceptInput(name,v);hud()},fail));
  queue();
 }
 async function createOrJoin(){const completedRoom=(brickGame||mazeGame)&&state.over?roomId:null;const id=await db.runTransaction(async tx=>{
  const p=await tx.get(ptr),old=p.data()?.id;let previous=-1,mazeLevel=1,mazeScore=0,mazeLegacyState=null;
  if(old){const r=await tx.get(matchRef(old)),d=r.data();if(brickGame&&d?.state?.mapV===6)previous=d.state.mapIndex;if(old!==completedRoom&&d&&d.game===game.id&&validGameState(d.state)&&(mazeGame||!d.state?.over&&Date.now()-d.updatedAt<60000))return old}
  // Migrate old progress to a separate versioned room, without mixing clients.
  if(mazeGame&&!old){
   for(const version of [2,1]){
    const legacy=await tx.get(col().doc('emmaCoopRoom_v'+version+'_'+game.id)),legacyId=legacy.data()?.id;
    if(!legacyId)continue;
    const previousRoom=(await tx.get(matchRef(legacyId))).data();
    if(previousRoom?.game!==game.id)continue;
    mazeLegacyState=previousRoom.state;
    mazeLevel=Math.max(1,Math.min(E.MAZE_MAX,Math.floor(Number(mazeLegacyState?.level)||1)));mazeScore=Math.max(0,Math.min(1e9,Number(mazeLegacyState?.score)||0));break;
   }
  }
  let mazeStart=mazeGame?{...E.initial(game.id,mazeLevel),score:mazeScore}:null;
  if(mazeStart&&mazeLegacyState?.mazeV===2&&!mazeStart.mazeFeatures.length&&mazeLegacyState.n===mazeStart.n&&!mazeStart.cells[mazeLegacyState.pos]){
   mazeStart.pos=mazeLegacyState.pos;mazeStart.moves=Math.max(0,Number(mazeLegacyState.moves)||0);
  }
  if(mazeStart&&mazeLegacyState?.won&&mazeLegacyState?.over&&mazeLevel===E.MAZE_MAX){mazeStart.pos=mazeStart.goal;mazeStart.over=true;mazeStart.won=true}
  const newId=crypto.randomUUID?.()||Date.now()+'_'+Math.random().toString(36).slice(2);
  tx.set(matchRef(newId),{game:game.id,host:role,state:brickGame?E.newBrickMatch(Math.random,previous):mazeGame?mazeStart:E.initial(game.id),started:false,updatedAt:Date.now()});tx.set(ptr,{id:newId});return newId;
 });if(!stopped)attach(id)}
 async function join(){
  if(stopped||entry.disabled)return;if(practice){resetPractice();hud();return}entry.disabled=true;
  try{if(!auth||stopped)return;role=auth.role;db=auth.db;if(!active()){if(!(await auth.ensurePageAccess())||stopped)return;role=auth.role;db=auth.db;}if(!names.includes(role)||!active())throw Error('Profilo non valido');if(!navigator.onLine)throw Error('Offline');
   if(!joined){joined=true;ptr=col().doc((brickGame?'emmaCoopRoom_v5_':mazeGame?'emmaCoopRoom_v3_':'emmaCoopRoom_v1_')+game.id);setControls();if(!brickGame)subs.push(recordRef().onSnapshot(snap=>{recordValue=Number(snap.data()?.score)||0;if(!practice&&joined)record.textContent='Record di coppia: '+(recordValue||'—')},()=>{}))}
   say('Collegamento alla stanza…');await createOrJoin();if(!pointerListening&&!stopped){pointerListening=true;subs.push(ptr.onSnapshot(snap=>{if(joined&&!snap.metadata?.fromCache&&snap.data()?.id)attach(snap.data().id)},fail))}showEntry('');

  }catch(_){say('Impossibile collegarsi. Controlla la rete e riprova.');showEntry('Riprova')}
  finally{entry.disabled=false}
 }
 async function saveRecord(){if(brickGame||practice||!joined)return;const score=state.score;if(score<=Math.max(recordValue,lastRecord))return;lastRecord=score;try{await db.runTransaction(async tx=>{const r=await tx.get(recordRef());if(score>(r.data()?.score||0))tx.set(recordRef(),{score,updatedAt:Date.now()})})}catch(_){lastRecord=0}}
 function sendDirectState(force=false){
  if(!isHost()||!direct()||!active())return;const now=Date.now();if(now-lastDirectState<(force?20:P.STATE_PERIOD))return;
  const msg={type:'state',state,started:room.started,rev:++stateRev};if(peer.send(msg))lastDirectState=now;
 }
 async function publish(force=false){
  if(!isHost()||!active()||!navigator.onLine||!onlineSnap||hostWrite||!roomRef)return;
  const now=Date.now(),motion=state.id===E.ids[0]||state.id===E.ids[3],interval=direct()?1800:motion?(P?.STATE_FALLBACK||150):1000;
  if(!force&&now-lastStateSend<interval)return;
  hostWrite=true;statePending=false;lastStateSend=now;const ref=roomRef,id=roomId,payload={state:JSON.parse(JSON.stringify(state)),started:room.started,updatedAt:now,rev:++stateRev};
  try{await ref.update(payload);if(roomId===id&&recordPending){recordPending=false;saveRecord()}}catch(_){if(!direct())fail()}finally{if(roomId===id)hostWrite=false}
 }
 function frame(t){
  if(stopped)return;const dt=Math.min(.075,Math.max(0,(t-(lastFrame||t))/1000));lastFrame=t;
  if(practice){
   if(!state.over){accumulator=Math.min(.1,accumulator+dt);while(accumulator>=1/120&&!state.over){
    const i=names.indexOf(practiceRole),bot=1-i;
    const localInputs={[practiceRole]:{target:input.target},[names[bot]]:E.botInput(state,bot,botBrain,1/120)};
    state=E.step(state,localInputs,1/120);accumulator-=1/120;
   }}else accumulator=0;
  }
  if(joined&&roomId){ensurePeer();sendInput()}
  if(isHost()&&room&&active()&&(onlineSnap||direct())){
   if(together()&&!room.started&&!state.over){room.started=true;sendDirectState(true);publish(true)}
   if(canPlay()){
    const oldLevel=state.level,wasOver=state.over,wasDuel=state.duel,oldSeq=state.seqE+state.seqA,motion=state.id===E.ids[0]||state.id===E.ids[3];
    if(motion){const tick=brickGame?1/120:1/60;accumulator=Math.min(.1,accumulator+dt);while(accumulator>=tick&&!state.over){state=E.step(state,inputs,tick);accumulator-=tick}}else state=E.step(state,inputs,dt);
    const changed=state.level!==oldLevel||state.over!==wasOver||state.duel!==wasDuel||state.seqE+state.seqA!==oldSeq;
    if(!brickGame&&(state.level!==oldLevel||state.over!==wasOver))recordPending=true;
    if(changed)statePending=true;
    if(motion||changed||Date.now()-lastDirectState>300)sendDirectState(changed);
    if(statePending||motion)publish(statePending)
   }else{accumulator=0;if(state.over||room.started)sendDirectState(false)}
   if(statePending||Date.now()-lastStateSend>5000)publish(true);
  }
  if(input.action!==null&&state[meKey()]>=input.seq){input.action=null;const next=queuedActions.shift();if(next?.level===state.level)action(next.v);else queuedActions=[]}
  if(mazeHeld){if(!canPlay()||mazeHeldLevel!==state.level)mazeHeld=0;else if(input.action===null&&t>=mazeRepeatAt){mazeRepeatAt=t+125;
   const n=state.n,delta=role==='Emma'?mazeHeld:mazeHeld*n;
   if(E.mazeCanEnter(state,state.pos+delta))action(mazeHeld)
  }}
  let visual=state;
  if(!practice&&!isHost()&&(state.id===E.ids[0]||state.id===E.ids[3])){
   if(!lastVisual||lastVisual.level!==state.level||lastVisual.lives!==state.lives)lastVisual=JSON.parse(JSON.stringify(state));
   else{const k=1-Math.exp(-dt*(direct()?24:15)),age=Math.min(direct()?.09:.16,Math.max(0,(t-lastRemoteStateAt)/1000));
    if(state.id===E.ids[0]){
     // Predict with the same collision engine as the host; linear extrapolation
     // used to show the ball crossing a brick or a paddle before reversing.
     const estimate=canPlay()?E.predictBricks(state,inputs,age):state;
     const valid=estimate.level===state.level&&estimate.lives===state.lives&&estimate.over===state.over;
     lastVisual.ball={...(valid?estimate.ball:state.ball)};lastVisual.extraBall=state.extraBall&&valid&&estimate.extraBall?{...estimate.extraBall}:state.extraBall;
     lastVisual.paddles=(valid?estimate.paddles:state.paddles).slice()
    }else state.players.forEach((p,i)=>{const dir=canPlay()&&names[i]===role?input.dir:0,target=Math.max(8,Math.min(state.switchE&&state.switchA?392:298,p.x+dir*110*age));lastVisual.players[i].x+=(target-lastVisual.players[i].x)*k;lastVisual.players[i].y+=(p.y-lastVisual.players[i].y)*k});
   }
   visual={...state,...(state.id===E.ids[0]?{ball:lastVisual.ball,extraBall:lastVisual.extraBall,paddles:lastVisual.paddles}:{players:lastVisual.players})}
  }
  const reduced=document.body.classList.contains('games-reduce-motion')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const cam=mazeGame?mainCamera():null,moving=canPlay()&&(state.id===E.ids[0]||state.id===E.ids[3]),key=[state.level,state.score,state.lives,state.seqE,state.seqA,state.pos,document.documentElement.dataset.emmaTheme,state.over,state.duel,state.winner,Math.floor(state.duelTime||0),state.mazeOpened,state.mazeTurn,practice,state.boostEvent,state.mapIndex,state.destroyed,state.missEvent,state.powerEvent,state.shieldEvent].join(':');
  const animating=fx.particles.length||fx.exits.length||fx.rings.length||fx.powerToast>0||fx.flash>0||mazeGame&&(fx.mazePath.length>0||fx.mazeGateAnimating||cam.animating||!reduced&&cam.span<=32&&(!previewPanel||previewPanel.hidden));
  if(moving||key!==lastRenderKey||animating){
   animateEffects(fx,visual,dt,reduced);
   if(cam)stepMazeCamera(cam,dt,reduced,fx.mazeX,fx.mazeY);
   draw(c,visual,false,fx);lastRenderKey=key;
  }
  previewTick(dt,reduced);hud();raf=requestAnimationFrame(frame)
 }

 function leave(){if(stopped)return;signalDeparture();stopped=true;peer?.close();peer=null;clearInterval(timer);cancelAnimationFrame(raf);subs.forEach(f=>f());roomSubs.forEach(f=>f());window.removeEventListener('pagehide',leave);window.removeEventListener('blur',releaseControls)}
 function releaseControls(){mazeHeld=0;if(input.dir!==0){input.dir=0;queue()}}
 timer=setInterval(()=>{if(joined&&roomId){dirty=true;sendInput();if(!navigator.onLine)hud()}},1800);
 window.addEventListener('pagehide',leave);window.addEventListener('blur',releaseControls);raf=requestAnimationFrame(frame);
 return {destroy:leave,refreshRecord(){}};
}
window.EmmaCoop={mount,widgetPreview,drawFrame:draw,mazeWorlds,mazeWorld,makeMazeCamera,setMazeCamera,zoomMazeCamera,stepMazeCamera};
})();

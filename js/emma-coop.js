/* Emma Co-op: two-device rooms, shared state and mobile controls. */
(()=>{
'use strict';
const E=window.EmmaCoopEngine,P=window.EmmaCoopPeer, colors=['#ff8ab9','#80dcff'], names=E.roles, labels={ 'rimbalzo-duo':'Rompi i blocchi speciali: XL a chi colpisce, scudo a chi ha meno vite (a parità, a chi colpisce), doppia pallina per entrambi.', 'labirinto-duo':'Emma muove in orizzontale, Andrea in verticale. Raggiungete la stella.', 'frecce-duo':'Tocca solo le frecce del tuo colore. Tre errori totali.', 'doppio-salto':'Attivate entrambi gli interruttori del vostro colore, poi raggiungete il portale.'};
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
 const c=document.createElement('canvas');c.width=800;c.height=480;const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);
 const colors=layout.palette,base=g.createLinearGradient(0,0,400,240);base.addColorStop(0,colors[dark?2:0]);base.addColorStop(1,colors[dark?3:1]);g.fillStyle=base;g.fillRect(0,0,400,240);
 const tint=layout.accent,night=dark||layout.theme==='space'||layout.theme==='nebula';
 const glow=(x,y,r,col)=>{const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)};
 const path=(pts,color,width=1,close=false)=>{g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();g.stroke()};
 const poly=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 const arc=(x,y,r,a,b,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,a,b);g.stroke()};
 glow(200,120,190,tint+(night?'23':'2c'));
 if(layout.theme==='rainbow'){
  for(let i=0;i<5;i++){const col=['#f5a1bc','#facb83','#e2c36e','#79dccc','#8eabf3'][i]+(night?'34':'55');arc(-5,5,45+i*9,.08,Math.PI*.52,col,6);arc(405,235,45+i*9,Math.PI*1.08,Math.PI*1.52,col,6)}
  for(const [x,y] of [[48,43],[352,43],[46,198],[351,200]]){for(const [dx,dy,r] of [[-13,2,7],[0,-2,10],[13,2,7]])dot(g,x+dx,y+dy,r,night?'#ffffff0d':'#ffffff98')}
 }else if(layout.theme==='diamond'){
  for(const [x,y,dir] of [[0,0,1],[400,240,-1],[0,240,1],[400,0,-1]]){
   const sy=y===0?1:-1;poly([[x,y],[x+dir*73,y],[x+dir*42,y+sy*60]],tint+'42');poly([[x,y],[x+dir*42,y+sy*60],[x,y+sy*93]],'#bfa9f537');
   path([[x+dir*73,y],[x+dir*42,y+sy*60],[x,y+sy*93]],'#ffffff35',1.2);
  }
  for(const x of [30,370])for(const y of [63,180])path([[x,y-9],[x+6,y],[x,y+9],[x-6,y],[x,y-9]],tint+'65',1.3);
 }else if(layout.theme==='space'||layout.theme==='nebula'){
  if(layout.theme==='space'){
   glow(350,48,105,'#587fe145');dot(g,355,42,26,'#6a89c52a');g.save();g.translate(355,42);g.rotate(-.43);g.strokeStyle='#e2d2ff43';g.lineWidth=3;g.beginPath();g.ellipse(0,0,42,11,0,0,Math.PI*2);g.stroke();g.restore();
   g.strokeStyle='#8dc5fd26';g.lineWidth=1;for(const r of [78,105]){g.beginPath();g.ellipse(200,120,r*1.6,r*.67,0,0,Math.PI*2);g.stroke()}
  }else{
   glow(70,80,155,'#e56cbf4f');glow(325,150,155,'#8568ed63');glow(180,120,100,'#68e0ee27');
   for(let j=0;j<3;j++){g.strokeStyle=['#f2a9ee30','#c2b1ff27','#8cddf02b'][j];g.lineWidth=6-j;g.beginPath();g.moveTo(-20,52+j*22);g.bezierCurveTo(100,5+j*25,235,265-j*20,420,150+j*25);g.stroke()}
  }
  for(let i=0;i<68;i++){const x=(i*83+21)%400,y=(i*47+13)%240;dot(g,x,y,i%7===0?1.4:.75,i%6===0?'#ffe9bda0':'#eaf6ff55')}
 }else if(layout.theme==='castle'){
  const mortar=night?'#cfaf8e25':'#9f775e26';
  for(let y=35;y<220;y+=19)for(const edge of [0,350])for(let x=edge-22+(Math.floor(y/19)%2)*17;x<edge+50;x+=34){rect(g,x,y,32,17,3,mortar);path([[x+3,y+3],[x+29,y+3]],'#ffffff22')}
  for(const x of [65,335]){g.strokeStyle=tint+'58';g.lineWidth=3;g.beginPath();g.moveTo(x-17,60);g.lineTo(x-17,45);g.quadraticCurveTo(x,24,x+17,45);g.lineTo(x+17,60);g.stroke()}
  for(const x of [29,371]){glow(x,120,30,'#ffb96b4a');poly([[x-4,120],[x+4,120],[x,110]],'#ffcf75bd')}
 }else if(layout.theme==='circuit'){
  for(const edge of [0,1])for(let i=0;i<6;i++){const yy=39+i*32,dir=edge?-1:1,xx=edge?400:0,turn=18+(i%3)*10;path([[xx,yy],[xx+dir*turn,yy],[xx+dir*(turn+14),yy+((i%2)?9:-9)]],tint+'70',1.3);dot(g,xx+dir*(turn+14),yy+((i%2)?9:-9),2.3,tint+'90')}
  for(let i=0;i<15;i++){const x=50+i*21;path([[x,37],[x,46],[x+7,53]],tint+'60',1);path([[x,203],[x,194],[x-7,187]],tint+'60',1)}
  g.strokeStyle=night?'#75f4e945':'#2e9e9c48';g.lineWidth=1.5;g.beginPath();g.roundRect(44,55,312,130,14);g.stroke();
 }
 g.strokeStyle=night?'#ffffff35':'#ffffffad';g.lineWidth=1.4;g.beginPath();g.roundRect(6,5,388,230,18);g.stroke();
 g.strokeStyle=tint+'40';g.lineWidth=1;g.setLineDash([3,8]);g.beginPath();g.moveTo(12,120);g.lineTo(388,120);g.stroke();g.setLineDash([]);
 if(arenaCache.size>=4)arenaCache.delete(arenaCache.keys().next().value);arenaCache.set(key,c);return c;
}
const powerColors=['#ffd16a','#70e7ee','#d7adff'];
function drawPowerIcon(ctx,kind,cx,cy,scale=1){
 ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=1.6;ctx.lineCap='round';ctx.lineJoin='round';
 if(kind===0){ctx.font='800 10.5px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('XL',0,0)}
 else if(kind===1){ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(0,-7);ctx.lineTo(5,-5);ctx.lineTo(4,1);ctx.quadraticCurveTo(3,5,0,7);ctx.quadraticCurveTo(-3,5,-4,1);ctx.closePath();ctx.stroke()}
 else {dot(ctx,-3,-1,3,'#fff');ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(4,2,3.2,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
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
  const themed=!!layout.theme,arenaDark=dark||layout.theme==='space'||layout.theme==='nebula',tones=themed?[...layout.colors,'#71869d','#9fb3cb',layout.colors[1],layout.colors[2]]:defaultTones;
  if(themed)x.drawImage(arenaBackground(layout,dark),0,0,400,240);
  else if(!preview){
   const wash=x.createRadialGradient(200,120,15,200,120,220);wash.addColorStop(0,layout.accent+'38');wash.addColorStop(1,layout.accent+'05');x.fillStyle=wash;x.fillRect(0,0,400,240);
   rect(x,7,5,386,230,18,dark?'#ffffff08':'#ffffff41');
   x.strokeStyle=dark?'#ffffff25':'#496c9b32';x.lineWidth=1;x.setLineDash([4,6]);x.beginPath();x.moveTo(12,120);x.lineTo(388,120);x.stroke();x.setLineDash([]);
  }
  for(const [i,z] of layout.boosters.entries()){
   const active=turbo&&s.boostIndex===i,pulse=preview?0:Math.sin(clock*6+i)*.5+.5;
   dot(x,z.x,z.y,z.r+3+pulse*2,active?'#ffcd6866':'#50ddec33');
   dot(x,z.x,z.y,z.r,active?'#ffbd42':'#168eae');
   x.strokeStyle=active?'#fff5b4':'#9ef9ff';x.lineWidth=1.5;x.beginPath();x.arc(z.x,z.y,z.r-2,0,Math.PI*2);x.stroke();
   x.fillStyle='#fff';x.beginPath();x.moveTo(z.x+2,z.y-8);x.lineTo(z.x-5,z.y+1);x.lineTo(z.x,z.y+1);x.lineTo(z.x-2,z.y+8);x.lineTo(z.x+6,z.y-2);x.lineTo(z.x+1,z.y-2);x.closePath();x.fill();
  }
  s.bricks.forEach((v,i)=>{
   if(!v)return;const b=E.brickRect(i,s);if(!b)return;
   const cx=b.x+b.w/2,cy=b.y+b.h/2,kind=b.power??-1,tone=kind>=0?powerColors[kind]:(v===7&&themed?layout.colors[i%layout.colors.length]:tones[v-1]||tones[0]),damage=fx?.damage?.[i]||0;
   x.save();if(damage){x.translate(cx,cy);x.scale(1+damage*.14,1+damage*.14);x.translate(-cx,-cy)}
   if(b.corner===b.w/2&&b.h===b.w){orb(cx,cy,b.w/2,tone);x.strokeStyle='#ffffff8a';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,b.w/2-3,0,Math.PI*2);x.stroke();if(v===4||v===5){x.strokeStyle='#425474bc';x.lineWidth=2;x.beginPath();x.arc(cx,cy,b.w/2-5,0,v===4?Math.PI*2:Math.PI);x.stroke()}else if(kind<0)dot(x,cx,cy,3,'#fff8')}
   else{
    glossy(b.x,b.y,b.w,b.h,b.corner,tone);
    if(v===4||v===5){x.strokeStyle='#405478aa';x.lineWidth=1.2;for(const dx of [-1,1])dot(x,cx+dx*Math.min(6,b.w*.22),cy,2.1,v===4?'#fff':'#405478');if(v===5){x.beginPath();x.moveTo(cx+3,cy-b.h*.4);x.lineTo(cx-2,cy);x.lineTo(cx+2,cy+2);x.lineTo(cx-3,cy+b.h*.4);x.stroke()}}
    if(v===6&&kind<0){x.fillStyle='#ffffffbc';x.beginPath();x.moveTo(cx,cy-b.h*.35);x.lineTo(cx+Math.min(8,b.w*.3),cy);x.lineTo(cx,cy+b.h*.35);x.lineTo(cx-Math.min(8,b.w*.3),cy);x.closePath();x.fill()}
   }
   if(kind>=0){
    const glow=preview?0:(Math.sin(clock*4+i)*.5+.5);x.strokeStyle=shade(powerColors[kind],.5);x.lineWidth=1.5+glow*.6;x.beginPath();x.roundRect(b.x+1,b.y+1,b.w-2,b.h-2,Math.max(1,b.corner-1));x.stroke();
    const w=b.w===b.h?b.w*.62:Math.min(23,b.w-5);rect(x,cx-w/2,cy-7,w,14,7,'#233047d8');drawPowerIcon(x,kind,cx,cy,b.h<18?.82:1);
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
   for(const ring of fx.rings){const k=1-ring.life/ring.max;x.globalAlpha=1-k;x.strokeStyle=ring.color;x.lineWidth=1.8;x.beginPath();x.arc(ring.x,ring.y,5+k*26,0,Math.PI*2);x.stroke()}x.globalAlpha=1;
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
  if(!preview&&s.over&&s.mapV>=3){rect(x,73,91,254,58,18,'#16263be8');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 20px system-ui';x.fillText(s.won?'Vittoria!':'Partita terminata',200,120)}

 }
 if(s.id===E.ids[1]){
  const n=s.n,a=216/n,ox=92,oy=12;rect(x,ox-3,oy-3,222,222,8,preview?'#252d4a':dark?'#241d38':'#bfa8e7');
  s.cells.forEach((v,i)=>{const px=ox+i%n*a+1,py=oy+Math.floor(i/n)*a+1;rect(x,px,py,a-2,a-2,Math.min(4,a*.16),v?(preview?'#6c68b1':dark?'#8f79c7':'#9f82d8'):(preview?'#303e5a':dark?'#4c406d':'#fff8ff'));if(v&&!preview)rect(x,px+1,py+1,a-4,Math.min(2,a*.12),2,'#ffffff44')});
  const gx=ox+(s.goal%n+.5)*a,gy=oy+(Math.floor(s.goal/n)+.5)*a;
  if(preview)dot(x,gx,gy,a*.31,'#ffde84');else{x.fillStyle='#ffcb54';x.beginPath();for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,r=i%2?a*.14:a*.37;x.lineTo(gx+Math.cos(t)*r,gy+Math.sin(t)*r)}x.closePath();x.fill()}
  const px=ox+((fx?.mazeX??s.pos%n)+.5)*a,py=oy+((fx?.mazeY??Math.floor(s.pos/n))+.5)*a;orb(px,py,a*.34,preview?'#fef4ff':'#e65ca6');
 }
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
 if(fx&&!preview){for(const p of fx.particles){x.globalAlpha=Math.max(0,p.life/p.max);dot(x,p.x,p.y,p.r,p.color)}x.globalAlpha=1;if(fx.flash>0){x.globalAlpha=fx.flash*.12;rect(x,0,0,400,240,0,'#ef4e82');x.globalAlpha=1}}
}
function makeEffects(){return {level:0,lives:0,cells:[],bricks:[],trail:[],particles:[],exits:[],mazeX:null,mazeY:null,flash:0,players:[],clock:0,trailTick:0,damage:[],rings:[],paddleHit:[0,0],prevBall:null,boostEvent:0,powerEvent:0,shieldEvent:0,powerToast:0}}
function animateEffects(f,s,dt,reduced){
 f.clock+=dt;const reset=f.level!==s.level;if(reset){f.level=s.level;f.cells=[];f.bricks=[];f.trail=[];f.exits=[];f.mazeX=null;f.mazeY=null;f.players=[];f.damage=[];f.rings=[];f.paddleHit=[0,0];f.prevBall=null;f.boostEvent=0;f.trailTick=0;f.powerToast=0;f.powerEvent=0;f.shieldEvent=0}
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
   if(s.boostEvent>f.boostEvent){const z=E.brickMap(s).boosters[s.boostIndex];if(z){burst(z.x,z.y,'#ffb84f',18);ripple(z.x,z.y,'#ffd56b')}}
   f.rings=f.rings.slice(-18).filter(p=>(p.life-=dt)>0);
  }
  f.prevBall={...s.ball};f.boostEvent=s.boostEvent||0;f.powerEvent=s.powerEvent||0;f.shieldEvent=s.shieldEvent||0;f.bricks=[...s.bricks]
 }
 if(s.id===E.ids[1]){const xx=s.pos%s.n,yy=Math.floor(s.pos/s.n),k=reduced?1:1-Math.exp(-dt*22);f.mazeX=f.mazeX==null?xx:f.mazeX+(xx-f.mazeX)*k;f.mazeY=f.mazeY==null?yy:f.mazeY+(yy-f.mazeY)*k}
 if(s.id===E.ids[2]){if(!reduced)s.cells.forEach((v,i)=>{if(!v&&f.cells[i])f.exits.push({i,v:f.cells[i],life:.28,max:.28})});f.cells=[...s.cells]}
 if(s.id===E.ids[3]){s.players.forEach((p,i)=>{if(p.ground&&f.players[i]&&!f.players[i].ground)burst(p.x,p.y+13,colors[i],5)});f.players=s.players.map(p=>({ground:p.ground}))}
 if(f.lives>s.lives){f.trail=[];if(!reduced)f.flash=1;}f.lives=s.lives;f.flash=Math.max(0,f.flash-dt*3);
 if(reduced){f.trail=[];f.particles=[];f.exits=[];f.rings=[];f.damage=[];f.paddleHit=[0,0];f.flash=0;f.powerToast=0}
 f.particles=f.particles.slice(-80).filter(p=>(p.life-=dt)>0);f.particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=50*dt});f.exits=f.exits.slice(-18).filter(e=>(e.life-=dt)>0);
}

function widgetPreview(game){const c=canvas('coop-mini-canvas'),s=game.id===E.ids[0]?E.newBrickMatch(()=>0):E.initial(game.id);if(game.id===E.ids[2])s.cells[2]=s.cells[6]=0;if(game.id===E.ids[3]){s.players[1].x=188;s.players[1].y=152;s.switchE=true}draw(c,s,true);return c}
function mount(root,game){
 const brickGame=game.id===E.ids[0];
 const shell=el('section','coop-play coop-play-'+game.id), summary=el('div','coop-summary'), presence=el('div','coop-presence'), status=el('p','coop-status','Per giocare dovete entrare entrambi.'), c=canvas('coop-field',isPuzzle(game.id)), controls=el('div','coop-controls'), record=el('p','coop-record','Record di coppia: —'), info=el('p','coop-help',labels[game.id]), entry=button('Entra in partita',join,'coop-btn coop-primary');
 status.setAttribute('aria-live','polite');c.setAttribute('aria-label','Campo di gioco '+game.title);const stat=(label)=>{const card=el('div','coop-stat');const value=el('strong','','—');card.append(el('span','',label),value);summary.append(card);return value};const levelStat=brickGame?null:stat('Livello'),scoreStat=brickGame?null:stat('Punti'),lifeStat=brickGame||game.id===E.ids[1]?null:stat('Vite');shell.append(presence);if(!brickGame)shell.append(summary);shell.append(c,controls,status,entry,info);if(!brickGame)shell.append(record);root.append(shell);
 const mapLine=brickGame?el('div','brick-map-line'):null,mapLabel=brickGame?el('span','brick-map-name'):null,turboLabel=brickGame?el('span','brick-turbo','⚡ Turbo'):null,practiceButton=brickGame?button('Gioca con il bot',togglePractice,'coop-btn brick-practice-btn'):null;
 if(brickGame){mapLine.append(mapLabel,turboLabel);shell.insertBefore(mapLine,c);const actions=el('div','brick-practice-actions');actions.append(practiceButton);shell.insertBefore(actions,info);c.tabIndex=0;c.setAttribute('aria-label','Campo di Brick Bounce: trascina o usa le frecce della tastiera')}
 const fresh=()=>brickGame?E.newBrickMatch():E.initial(game.id);
 const auth=window.LoveAuth,fx=makeEffects();let peer=null,peerKey='',peerRemote='',lastPeerTry=0,lastDirectInput=0,lastDirectState=0,lastReceivedRev=0,stateRev=Date.now()*1000,lastRemoteStateAt=0,accumulator=0;
 const newInput=()=>({seq:Date.now()*1000,action:null,dir:0,target:200,at:0,active:true,peerToken:P?.token()||'legacy_'+Date.now(),wire:0});
 let role=null,db=null,ptr=null,roomRef=null,room=null,roomId=null,state=fresh(),inputs={},stopped=false,joined=false,subs=[],roomSubs=[],timer=0,raf=0,hostWrite=false,inputWrite=false,dirty=false,onlineSnap=false,serverReady=false,lastStateSend=0,lastInputSend=0,lastFrame=0,lastRecord=0,recordValue=0,recordPending=false,statePending=false;
 let input=newInput(),queuedActions=[],practice=false,botBrain={},practiceRole=null,lastPracticeMap=-1;
 let statusText='', lastHud='', lastPlayers='', lastEntry='', lastVisual=null, prevRoomAt=0,pointerListening=false,lastRenderKey='';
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
   turboLabel.hidden=!(state.boostTime>0);turboLabel.classList.toggle('is-active',state.boostTime>0);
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
   if(practice){say(state.over?(state.won?'Avete vinto!':'Avete perso!'):'Allenamento con il bot');showEntry(state.over?'Nuova partita':'');return}
   if(!joined)return;
   if(state.over){say(state.won?'Avete vinto!':'Avete perso!');showEntry('Nuova partita');return}
   if(!navigator.onLine||!direct()&&(!onlineSnap||!serverReady)){say('Connessione in attesa… la partita è in pausa.');return}
   showEntry('');if(!names.every(live)){say('In attesa dell’altro giocatore…');if(!isHost()&&Date.now()-prevRoomAt>60000)showEntry('Riapri la stanza')}
   else if(!room?.started)say('Entrambi presenti. Avvio della partita…');else say('Distruggete tutti gli oggetti!');return;
  }
  const v='Livello '+state.level+' · '+state.score+' punti'+(game.id===E.ids[1]?'':' · '+state.lives+' vite');if(v!==lastHud){lastHud=v;levelStat.textContent=state.level;scoreStat.textContent=state.score;if(lifeStat)lifeStat.textContent=state.lives}
  const p=names.map(r=>r+' '+(live(r)?'●':'○')).join('   ');if(p!==lastPlayers){lastPlayers=p;presence.replaceChildren(...names.map((r,i)=>{const item=el('span','coop-player',r+(r===role?' (tu)':'')+' '+(live(r)?'●':'○'));item.style.setProperty('--player',colors[i]);return item}))}
  if(!joined)return;
  if(!navigator.onLine||!direct()&&(!onlineSnap||!serverReady)){say('Connessione in attesa… la partita è in pausa.');return}
  if(state.over){say('Partita conclusa! Punteggio di coppia: '+state.score);showEntry('Nuova partita');return}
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
  if(isHost()||msg?.state?.id!==game.id||brickGame&&msg.state.mapV!==4||!Number.isSafeInteger(msg.rev)||msg.rev<=lastReceivedRev)return;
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
 function action(v){if(!canPlay())return;if(input.seq>state[meKey()]&&input.action!==null){if(isPuzzle(game.id)&&queuedActions.length<3)queuedActions.push({v,level:state.level});return}input.seq++;input.action=v;queue()}
 function direction(v){if(!canPlay()&&v!==0)return;input.dir=v;queue()}
 function setControls(){controls.replaceChildren();if(game.id===E.ids[1]){controls.append(button(role==='Emma'?'←':'↑',()=>action(-1)),button(role==='Emma'?'→':'↓',()=>action(1)))}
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
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);fieldInput(e)});c.addEventListener('pointermove',e=>{if(brickGame&&c.hasPointerCapture(e.pointerId))fieldInput(e)});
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
 function detachRoom(){peer?.close();peer=null;peerKey='';peerRemote='';lastReceivedRev=0;lastRemoteStateAt=0;lastDirectInput=0;lastDirectState=0;accumulator=0;inputWrite=false;roomSubs.forEach(fn=>fn());roomSubs=[];room=null;roomId=null;roomRef=null;inputs={};onlineSnap=false;serverReady=false;hostWrite=false;prevRoomAt=0;lastVisual=null;lastRenderKey='';Object.assign(fx,makeEffects())}
 function attach(id){if(stopped||roomId===id)return;detachRoom();roomId=id;roomRef=matchRef(id);state=fresh();input=newInput();queuedActions=[];lastRecord=0;recordPending=false;statePending=false;lastStateSend=0;
  roomSubs.push(roomRef.onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const d=snap.data();if(!d||d.game!==game.id||!names.includes(d.host)||brickGame&&d.state?.mapV!==4)return;const wasHost=isHost(),started=room?.started;room={...d,started:!!(d.started||started)};onlineSnap=!snap.metadata.fromCache;serverReady=onlineSnap;if(isHost()){if(!wasHost){state=d.state;stateRev=Math.max(Date.now()*1000,Number(d.rev)||0)}}else if(!d.rev&&!direct()||Number(d.rev)>lastReceivedRev){lastReceivedRev=Number(d.rev)||0;state=d.state;lastRemoteStateAt=performance.now()}prevRoomAt=d.updatedAt||0;hud()},fail));
  for(const name of names)roomSubs.push(inputRef(name).onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const v=snap.data();if(v&&!snap.metadata.fromCache&&name!==role)acceptInput(name,v);hud()},fail));
  queue();
 }
 async function createOrJoin(){const completedRoom=brickGame&&state.over?roomId:null;const id=await db.runTransaction(async tx=>{
  const p=await tx.get(ptr),old=p.data()?.id;let previous=-1;
  if(old){const r=await tx.get(matchRef(old)),d=r.data();if(brickGame&&d?.state?.mapV===4)previous=d.state.mapIndex;if(old!==completedRoom&&d&&d.game===game.id&&(!brickGame||d.state?.mapV===4)&&!d.state?.over&&Date.now()-d.updatedAt<60000)return old}
  const newId=crypto.randomUUID?.()||Date.now()+'_'+Math.random().toString(36).slice(2);
  tx.set(matchRef(newId),{game:game.id,host:role,state:brickGame?E.newBrickMatch(Math.random,previous):E.initial(game.id),started:false,updatedAt:Date.now()});tx.set(ptr,{id:newId});return newId;
 });if(!stopped)attach(id)}
 async function join(){
  if(stopped||entry.disabled)return;if(practice){resetPractice();hud();return}entry.disabled=true;
  try{if(!auth||stopped)return;role=auth.role;db=auth.db;if(!active()){if(!(await auth.ensurePageAccess())||stopped)return;role=auth.role;db=auth.db;}if(!names.includes(role)||!active())throw Error('Profilo non valido');if(!navigator.onLine)throw Error('Offline');
   if(!joined){joined=true;ptr=col().doc((brickGame?'emmaCoopRoom_v3_':'emmaCoopRoom_v1_')+game.id);setControls();if(!brickGame)subs.push(recordRef().onSnapshot(snap=>{recordValue=Number(snap.data()?.score)||0;if(!practice&&joined)record.textContent='Record di coppia: '+(recordValue||'—')},()=>{}))}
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
    const oldLevel=state.level,wasOver=state.over,oldSeq=state.seqE+state.seqA,motion=state.id===E.ids[0]||state.id===E.ids[3];
    if(motion){const tick=brickGame?1/120:1/60;accumulator=Math.min(.1,accumulator+dt);while(accumulator>=tick&&!state.over){state=E.step(state,inputs,tick);accumulator-=tick}}else state=E.step(state,inputs,dt);
    const changed=state.level!==oldLevel||state.over!==wasOver||state.seqE+state.seqA!==oldSeq;
    if(!brickGame&&(state.level!==oldLevel||state.over!==wasOver))recordPending=true;
    if(changed)statePending=true;
    if(motion||changed||Date.now()-lastDirectState>300)sendDirectState(changed);
    if(statePending||motion)publish(statePending)
   }else{accumulator=0;if(state.over||room.started)sendDirectState(false)}
   if(statePending||Date.now()-lastStateSend>5000)publish(true);
  }
  if(input.action!==null&&state[meKey()]>=input.seq){input.action=null;const next=queuedActions.shift();if(next?.level===state.level)action(next.v);else queuedActions=[]}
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
  const reduced=document.body.classList.contains('games-reduce-motion')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;const moving=canPlay()&&(state.id===E.ids[0]||state.id===E.ids[3]),key=[state.level,state.score,state.lives,state.seqE,state.seqA,state.pos,document.documentElement.dataset.emmaTheme,state.over,practice,state.boostEvent,state.mapIndex,state.destroyed,state.missEvent,state.powerEvent,state.shieldEvent].join(':');const animating=fx.particles.length||fx.exits.length||fx.rings.length||fx.powerToast>0||fx.flash>0||state.id===E.ids[1]&&(Math.abs((fx.mazeX??0)-state.pos%state.n)>.008||Math.abs((fx.mazeY??0)-Math.floor(state.pos/state.n))>.008);if(moving||key!==lastRenderKey||animating){animateEffects(fx,visual,dt,reduced);draw(c,visual,false,fx);lastRenderKey=key}hud();raf=requestAnimationFrame(frame)
 }

 function leave(){if(stopped)return;signalDeparture();stopped=true;peer?.close();peer=null;clearInterval(timer);cancelAnimationFrame(raf);subs.forEach(f=>f());roomSubs.forEach(f=>f());window.removeEventListener('pagehide',leave);window.removeEventListener('blur',releaseControls)}
 function releaseControls(){if(input.dir!==0){input.dir=0;queue()}}
 timer=setInterval(()=>{if(joined&&roomId){dirty=true;sendInput();if(!navigator.onLine)hud()}},1800);
 window.addEventListener('pagehide',leave);window.addEventListener('blur',releaseControls);raf=requestAnimationFrame(frame);
 return {destroy:leave,refreshRecord(){}};
}
window.EmmaCoop={mount,widgetPreview,drawFrame:draw};
})();

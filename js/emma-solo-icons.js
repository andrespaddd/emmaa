/* Emma Arcade: original hand-drawn, high-DPI game icon illustrations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaSoloIcons=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const themes={
 'blocchi-mici':['#fa79bd','#9f326f'],'numeri-mici':['#ffca76','#b65d34'],'pioggia-mici':['#61d5f1','#2166ab'],
 'riflessi':['#b39aff','#6542bc'],'memory-mici':['#eb9ff8','#9944b2'],'torre-mici':['#ffa67e','#b85c43'],
 'serpente-mici':['#71dcb0','#19775d'],'frutti-mici':['#ff9da7','#ba365b'],'colori-mici':['#97c2ff','#315fba'],'frecce-mici':['#75dbd0','#237b77'],
 'rimbalzo-duo':['#86b7ff','#345cae'],'labirinto-duo':['#c1a8ff','#7350ba'],'frecce-duo':['#8be2cd','#258879'],'doppio-salto':['#ffca91','#c36e43']
};
function round(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
function gradient(c,x,y,w,h,a,b){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function disk(c,x,y,r,f){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=f;c.fill()}
function poly(c,points,f){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=f;c.fill()}
function stroke(c,points,col,w){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
function shadow(c,fn){c.save();c.shadowColor='#22143b64';c.shadowBlur=5;c.shadowOffsetY=3;fn();c.restore()}
function gem(c,x,y,w,h,a,b,r=5){shadow(c,()=>round(c,x,y,w,h,r,gradient(c,x,y,w,h,a,b)));round(c,x+2,y+2,w-4,Math.min(4,h/3),2,'#ffffff7a')}
function star(c,x,y,r,fill){const pts=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,l=i%2?r*.46:r;return[x+Math.cos(a)*l,y+Math.sin(a)*l]});poly(c,pts,fill)}
function arrow(c,x,y,angle,dark='#27344b'){c.save();c.translate(x,y);c.rotate(angle);stroke(c,[[-8,0],[8,0]],dark,3.8);stroke(c,[[2,-6],[8,0],[2,6]],dark,3.8);c.restore()}
function card(c,x,y,ang){c.save();c.translate(x,y);c.rotate(ang);gem(c,-13,-19,26,38,'#fff8ff','#e1caff',6);star(c,0,0,9,'#b76be0');c.restore()}
function tower(c,x,y,w,depth,top,front,side){const p=w*.22;poly(c,[[x,y],[x+w-p,y-depth],[x+w,y],[x+p,y+depth]],top);poly(c,[[x,y],[x+p,y+depth],[x+p,y+depth+7],[x,y+7]],side);poly(c,[[x+p,y+depth],[x+w,y],[x+w,y+7],[x+p,y+depth+7]],front)}
function tube(c,x,y,colors){c.save();c.translate(x,y);shadow(c,()=>round(c,0,0,15,40,7,'#e7f2ff'));c.beginPath();c.roundRect(2,2,11,36,5);c.clip();colors.forEach((v,i)=>round(c,2,16+i*7.4,11,8,1,v));round(c,3,3,2,32,1,'#ffffffa0');c.restore();round(c,x-1,y,17,4,2,'#e7f2ff')}
function draw(canvas,id){
 const theme=themes[id];if(!theme)return false;canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,64,64);
 const bg=gradient(c,0,0,64,64,theme[0],theme[1]);round(c,1,1,62,62,15,bg);
 const shine=c.createRadialGradient(13,5,0,13,5,51);shine.addColorStop(0,'#ffffff50');shine.addColorStop(1,'#ffffff00');round(c,1,1,62,62,15,shine);
 c.beginPath();c.roundRect(1.7,1.7,60.6,60.6,14);c.strokeStyle='#ffffff68';c.lineWidth=1.4;c.stroke();
 switch(id){
  case 'blocchi-mici':
   gem(c,12,12,18,18,'#ffe7a0','#f2a448');gem(c,32,12,18,18,'#a4eaff','#4cacec');
   gem(c,12,32,18,18,'#ffb8d7','#eb61a4');gem(c,32,32,18,18,'#9af0c2','#35bf80');break;
  case 'numeri-mici':
   c.save();c.translate(22,25);c.rotate(-.13);gem(c,-13,-13,26,26,'#fff4d6','#f4bd6d',6);c.fillStyle='#9a5d31';c.font='900 20px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('2',0,1);c.restore();
   c.save();c.translate(41,40);c.rotate(.12);gem(c,-14,-14,28,28,'#ffd7aa','#ff8b67',6);c.fillStyle='#873b35';c.font='900 22px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('4',0,1);c.restore();break;
  case 'pioggia-mici':
   stroke(c,[[16,7],[16,12]],'#e5f7ff99',2.5);stroke(c,[[39,7],[39,12]],'#e5f7ff99',2.5);
   gem(c,20,10,14,14,'#f9d1ff','#bb7bfa',3);gem(c,35,10,14,14,'#f9d1ff','#bb7bfa',3);gem(c,35,25,14,14,'#f9d1ff','#bb7bfa',3);
   gem(c,10,44,14,12,'#ffd983','#eeaa3d',3);gem(c,25,44,14,12,'#ffd983','#eeaa3d',3);gem(c,40,44,14,12,'#a1f0c4','#38bc86',3);break;
  case 'riflessi':
   round(c,27,7,10,6,2,'#ece2ff');round(c,30,11,4,6,1,'#ece2ff');shadow(c,()=>disk(c,32,34,21,'#eae3ff'));disk(c,32,34,17,'#61469f');
   for(let i=0;i<8;i++){const a=i*Math.PI/4;disk(c,32+Math.cos(a)*13,34+Math.sin(a)*13,1.1,'#e7ddff')}
   stroke(c,[[32,34],[32,24]],'#fff',3.3);stroke(c,[[32,34],[41,31]],'#fff',3.3);disk(c,32,34,2.4,'#aef6b9');disk(c,48,48,8,'#48dc95');stroke(c,[[44.5,48],[47,51],[51.8,45.5]],'#fff',2.5);break;
  case 'memory-mici':
   card(c,23,30,-.20);card(c,41,34,.18);break;
  case 'torre-mici':
   shadow(c,()=>{tower(c,8,45,48,5,'#bcebd7','#3faf9c','#277f8c');tower(c,11,35,43,5,'#b7ddff','#5b9fde','#4679bc');tower(c,15,25,36,5,'#ffe8a3','#e5ac50','#bf7440');tower(c,19,15,28,5,'#ffd0e8','#dc78b4','#b64b87')});break;
  case 'serpente-mici':
   shadow(c,()=>stroke(c,[[12,43],[25,43],[25,29],[16,29],[16,17],[38,17],[38,32],[50,32]],'#266d53',12));
   stroke(c,[[12,40],[25,40],[25,27],[16,27],[16,15],[38,15],[38,29],[50,29]],'#a5ef7e',10);
   disk(c,49,29,6,'#a5ef7e');disk(c,51,26.5,1.8,'#264e39');disk(c,51,31.5,1.8,'#264e39');
   shadow(c,()=>disk(c,45,46,8,'#f96d82'));stroke(c,[[45,40],[46,36]],'#80513a',2.4);poly(c,[[46,39],[50,35],[52,38]],'#b2ec81');break;
  case 'frutti-mici':
   shadow(c,()=>disk(c,23,36,14,gradient(c,9,22,28,28,'#fff29a','#f7a353')));stroke(c,[[23,23],[25,16]],'#83533c',2.8);poly(c,[[25,19],[32,14],[34,19],[28,22]],'#9ae8a2');
   shadow(c,()=>{c.fillStyle=gradient(c,30,24,24,26,'#ffbdc7','#e95178');c.beginPath();c.moveTo(31,30);c.bezierCurveTo(35,21,52,21,56,30);c.bezierCurveTo(58,38,47,51,44,53);c.bezierCurveTo(39,50,28,39,31,30);c.fill()});poly(c,[[34,27],[36,21],[43,24],[48,20],[53,27],[43,31]],'#9bef9e');for(const [x,y] of [[37,34],[47,34],[42,40],[45,46]])disk(c,x,y,1,'#fff0bb');break;
  case 'colori-mici':
   tube(c,14,12,['#f397cb','#ffd26e','#75daca']);tube(c,35,12,['#8bd9ff','#a48df5','#f8a26e']);break;
  case 'frecce-mici':
   gem(c,10,11,27,27,'#c7fbf0','#7dd9c7',6);arrow(c,23.5,24.5,-Math.PI/2,'#287d75');gem(c,28,28,27,27,'#e7ddff','#b3aff5',6);arrow(c,41.5,41.5,0,'#5345a1');break;
  case 'rimbalzo-duo':
   shadow(c,()=>round(c,8,7,48,50,12,gradient(c,8,7,48,50,'#365998','#253866')));
   stroke(c,[[16,35],[48,35]],'#a7c7ff60',1.3);
   gem(c,15,12,34,6,'#ffd3e8','#ef73b2',3);gem(c,15,46,34,6,'#c2f0ff','#6bc6f7',3);
   gem(c,13,22,11,8,'#ffec9e','#f2bf57',2);gem(c,26,22,11,8,'#e6ceff','#b98afb',2);gem(c,39,22,11,8,'#a9f6cc','#58ce98',2);
   disk(c,35,36,5,'#fff7fd');break;
  case 'labirinto-duo':
   shadow(c,()=>round(c,8,8,48,48,11,gradient(c,8,8,48,48,'#ede5ff','#bfa9f3')));
   stroke(c,[[13,22],[38,22],[38,13]],'#8065c3',4.5);stroke(c,[[22,22],[22,42],[13,42]],'#8065c3',4.5);
   stroke(c,[[33,31],[51,31]],'#8065c3',4.5);stroke(c,[[33,31],[33,50]],'#8065c3',4.5);
   stroke(c,[[46,31],[46,42],[51,42]],'#8065c3',4.5);disk(c,16,15,4,'#e968aa');star(c,46,49,6,'#f8bc43');break;
  case 'frecce-duo':
   gem(c,9,10,27,27,'#ffd1e7','#f080b6',6);arrow(c,22.5,23.5,0,'#a63772');
   gem(c,28,28,27,27,'#c6f0ff','#78c9ee',6);arrow(c,41.5,41.5,-Math.PI/2,'#275e9b');
   break;
  case 'doppio-salto':
   shadow(c,()=>round(c,7,44,28,8,3,gradient(c,7,44,28,8,'#e9b27c','#ad6743')));round(c,7,43,28,3,1.5,'#9bdfa1');
   shadow(c,()=>round(c,36,28,22,8,3,gradient(c,36,28,22,8,'#e9b27c','#ad6743')));round(c,36,27,22,3,1.5,'#9bdfa1');
   gem(c,14,30,15,14,'#ffd1e7','#ee7cb4',5);gem(c,40,13,15,14,'#c5f2ff','#68c9f3',5);
   for(const [x,y] of [[19,35],[24,35],[45,18],[50,18]])disk(c,x,y,1.2,'#443b61');
   stroke(c,[[28,26],[31,22],[35,19]],'#fff9e0',2.2);break;

 }
 return true;
}
const coopIds=Object.freeze(['rimbalzo-duo','labirinto-duo','frecce-duo','doppio-salto']);
return {ids:Object.freeze(Object.keys(themes).filter(id=>!coopIds.includes(id))),coopIds,draw};
});

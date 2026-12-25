/* Emma Arcade: original puzzle and reflex mechanics, independent of the UI. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaArcadeEngine=api;
})(typeof globalThis==='object'?globalThis:this,()=>{
 'use strict';
 const empty=(w,h=w)=>Array.from({length:h},()=>Array(w).fill(0));
 const copy=b=>b.map(r=>r.slice());
 const pick=(a,random=Math.random)=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
 const color=random=>1+Math.min(5,Math.floor(random()*6));
 const rectangle=(w,h)=>Array.from({length:w*h},(_,i)=>[i%w,Math.floor(i/w)]);
 const SHAPES=[
 [[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],
 [[0,0],[1,0],[1,1]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[0,1],[1,1]],
 [[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[0,2],[1,2]],
 [[0,0],[1,0],[1,1],[2,1]],[[1,0],[0,1],[1,1],[2,1],[1,2]],
 [[0,0],[1,0],[2,0],[0,1],[2,1]],[[0,0],[1,0],[2,0],[3,0]],
 rectangle(3,2),rectangle(2,3),rectangle(3,3),rectangle(1,4),rectangle(5,1),rectangle(1,5),
 [[0,0],[0,1],[0,2],[1,2],[2,2]],[[0,0],[1,0],[2,0],[2,1],[2,2]],
 [[0,0],[1,0],[2,0],[0,1],[0,2]],[[2,0],[2,1],[0,2],[1,2],[2,2]],
 [[0,0],[1,0],[0,1]],[[1,0],[0,1],[1,1]]
 ];
 const fits=(b,cells,x,y,above=false)=>cells.every(([dx,dy])=>{
  const xx=x+dx,yy=y+dy;return xx>=0&&xx<b[0].length&&yy<b.length&&(yy>=0?!b[yy][xx]:above);
 });
 const available=(b,cells)=>b.some((r,y)=>r.some((_,x)=>fits(b,cells,x,y)));
 const rotate=cells=>{
  const h=Math.max(...cells.map(c=>c[1]));return cells.map(([x,y])=>[h-y,x]);
 };
 // The finger stays on the cell (and fractional point) originally grabbed.
 // A tap in a gap selects the closest occupied cell instead of a blank corner.
 function grabCell(cells,x,y){
  let nearest=null,best=Infinity;
  for(const [cx,cy] of cells){
   const fx=Math.max(0,Math.min(1,x-cx)),fy=Math.max(0,Math.min(1,y-cy));
   const distance=(x-cx-fx)**2+(y-cy-fy)**2;
   if(distance<best){best=distance;nearest={cx,cy,fx:distance?0.5:fx,fy:distance?0.5:fy}}
  }
  return nearest;
 }
 function dragPosition(point,geometry,grab){
  const {left,top,pitchX,pitchY,cellW,cellH,w,h}=geometry;
  const x=point.x-grab.cx*pitchX-grab.fx*cellW,y=point.y-grab.cy*pitchY-grab.fy*cellH;
  return {x,y,col:Math.round((x-left)/pitchX),row:Math.round((y-top)/pitchY),
   inBoard:point.x>=left&&point.y>=top&&point.x<=left+(w-1)*pitchX+cellW&&point.y<=top+(h-1)*pitchY+cellH};
 }
 // Match the visible squares by their actual overlap, including grid gaps.
 // No previous target or distant free slot can influence this decision.
 function gardenDropTarget(board,cells,position,geometry){
  const {left,top,pitchX,pitchY,cellW,cellH}=geometry;
  const x=(position.x-left)/pitchX,y=(position.y-top)/pitchY;
  if(!Number.isFinite(x)||!Number.isFinite(y)||!(pitchX>0&&pitchY>0&&cellW>0&&cellH>0))return null;
  let minCol=0,minRow=0,maxCol=board[0].length-1,maxRow=board.length-1;
  for(const [dx,dy] of cells){minCol=Math.max(minCol,-dx);minRow=Math.max(minRow,-dy);maxCol=Math.min(maxCol,board[0].length-1-dx);maxRow=Math.min(maxRow,board.length-1-dy)}
  const candidates=[];
  for(let row=Math.max(minRow,Math.floor(y));row<=Math.min(maxRow,Math.ceil(y));row++){
   for(let col=Math.max(minCol,Math.floor(x));col<=Math.min(maxCol,Math.ceil(x));col++){
    const dx=Math.abs(x-col)*pitchX,dy=Math.abs(y-row)*pitchY;
    const overlap=Math.max(0,1-dx/cellW)*Math.max(0,1-dy/cellH);
    if(overlap>=.16)candidates.push({col,row,overlap,distance:dx*dx+dy*dy});
   }
  }
  candidates.sort((a,b)=>b.overlap-a.overlap||a.distance-b.distance||b.row-a.row||b.col-a.col);
  if(!candidates.length)return null;
  const closest=candidates[0];
  const best=candidates.find(p=>closest.overlap-p.overlap<=.25&&fits(board,cells,p.col,p.row));
  return best?{col:best.col,row:best.row}:null;
 }
 function clearLines(b,columns=false){
  const rows=[],cols=[];
  b.forEach((r,y)=>{if(r.every(Boolean))rows.push(y)});
  if(columns)b[0].forEach((_,x)=>{if(b.every(r=>r[x]))cols.push(x)});
  if(columns){
   let count=0;const next=b.map((r,y)=>r.map((v,x)=>{if(rows.includes(y)||cols.includes(x)){count+=!!v;return 0}return v}));
   return {board:next,lines:rows.length+cols.length,count,rows,cols};
  }
  const next=b.filter((_,y)=>!rows.includes(y)).map(r=>r.slice());
  while(next.length<b.length)next.unshift(Array(b[0].length).fill(0));
  return {board:next,lines:rows.length,count:rows.length*b[0].length,rows,cols};
 }
 function newGarden(random=Math.random){
  const s={board:empty(8),tray:[],score:0,combo:0,comboMisses:0,ended:false};
  refillGarden(s,random);return s;
 }
 // Evaluate all legal placements once per refill, not while the player drags.
 // A line clear outranks proximity to a line; adjacency rewards compact layouts.
 function gardenCandidates(board,role){
  const n=board.length,row=board.map(r=>r.filter(Boolean).length),col=board[0].map((_,x)=>board.filter(r=>r[x]).length),out=[];
  for(const cells of SHAPES){
   const w=Math.max(...cells.map(c=>c[0]))+1,h=Math.max(...cells.map(c=>c[1]))+1;
   const rowAdded=Array(h).fill(0),colAdded=Array(w).fill(0);
   for(const [dx,dy] of cells){rowAdded[dy]++;colAdded[dx]++}
   let best=null,placements=0;
   for(let y=0;y<=n-h;y++)for(let x=0;x<=n-w;x++){
    if(!fits(board,cells,x,y))continue;
    placements++;let touches=0,edges=0,lines=0,gain=0;
    for(const [dx,dy] of cells){
     const xx=x+dx,yy=y+dy;
     edges+=Number(xx===0)+Number(xx===n-1)+Number(yy===0)+Number(yy===n-1);
     touches+=Number(!!board[yy][xx-1])+Number(!!board[yy][xx+1])+Number(!!board[yy-1]?.[xx])+Number(!!board[yy+1]?.[xx]);
    }
    for(let i=0;i<h;i++){
     if(!rowAdded[i])continue;
     const before=row[y+i],after=before+rowAdded[i];if(after===n)lines++;
     gain+=Math.max(0,after-3)**2-Math.max(0,before-3)**2;
    }
    for(let i=0;i<w;i++){
     if(!colAdded[i])continue;
     const before=col[x+i],after=before+colAdded[i];if(after===n)lines++;
     gain+=Math.max(0,after-3)**2-Math.max(0,before-3)**2;
    }
    // The follow-up roles reward building a near-complete line, or filling
    // awkward spaces compactly; clearing remains useful but isn't mandatory.
    const score=role===0?lines*1000+gain*3+touches*.4+edges*.2+cells.length*.2:
      role===1?lines*100+gain*4+touches*2+edges*.6+cells.length*.4:
      lines*75+gain*3+touches*2.5+edges*.9+cells.length*.3;
    if(!best||score>best.score)best={cells,x,y,lines,gain,touches,edges,score};
   }
   if(best){
    best.placements=placements;
    if(role===2)best.score+=Math.min(16,placements)*.45;
    out.push(best);
   }
  }
  return out;
 }
 // Plan all three pieces against successive board states. One targets the
 // strongest clear, one prepares future lines, one prioritizes compactness and
 // flexibility. Randomness only breaks ties among sufficiently useful shapes.
 function gardenPlan(board,random=Math.random){
  let planned=copy(board);const plan=[],used=new Set();
  for(let i=0;i<3;i++){
   const choices=gardenCandidates(planned,i);
   if(!choices.length){plan.push({cells:SHAPES[0],x:0,y:0,role:i,lines:0,gain:0,touches:0,edges:0,score:0,placements:0});continue}
   let pool;
   if(i===0&&!planned.flat().some(Boolean)){
    // No line is underway on an empty board: choose a varied opening piece.
    pool=choices;
   }else if(i===0){
    const maxLines=Math.max(...choices.map(c=>c.lines));
    pool=choices.filter(c=>c.lines===maxLines).sort((a,b)=>b.score-a.score).slice(0,3);
   }else{
    const ranked=choices.slice().sort((a,b)=>b.score-a.score);
    // All supporting shapes must be reasonably competitive, not random
    // among every shape that happens to fit. Prefer a different silhouette.
    const cutoff=ranked[0].score*(i===1?.72:.62);
    pool=ranked.filter(c=>c.score>=cutoff).slice(0,i===1?4:5);
    const diverse=pool.filter(c=>!used.has(c.cells));if(diverse.length)pool=diverse;
   }
   const choice=pick(pool,random);used.add(choice.cells);plan.push({...choice,role:i});
   for(const [dx,dy] of choice.cells)planned[choice.y+dy][choice.x+dx]=1;
   planned=clearLines(planned,true).board;
  }
  return plan;
 }
 function gardenTray(board,random=Math.random){
  const tray=gardenPlan(board,random).map(p=>({cells:p.cells.map(c=>c.slice()),color:color(random)}));
  // Hide the internal suggested ordering: all slots remain freely selectable.
  for(let i=tray.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[tray[i],tray[j]]=[tray[j],tray[i]]}
  return tray;
 }
 function refillGarden(s,random){s.tray=gardenTray(s.board,random)}
 function gardenMove(s,index,x,y,random=Math.random){
  s.lastMove=null;const p=s.tray[index];if(s.ended||!p||!Number.isInteger(x)||!Number.isInteger(y)||!fits(s.board,p.cells,x,y))return false;
  const placed=p.cells.map(([dx,dy])=>({x:x+dx,y:y+dy,color:p.color}));
  placed.forEach(c=>s.board[c.y][c.x]=c.color);s.tray[index]=null;
  const cleared=clearLines(s.board,true),vanished=[];
  s.board.forEach((r,yy)=>r.forEach((v,xx)=>{if(v&&(cleared.rows.includes(yy)||cleared.cols.includes(xx)))vanished.push({x:xx,y:yy,color:v})}));
  s.board=cleared.board;
  const previousCombo=s.combo;
  if(cleared.lines){s.combo++;s.comboMisses=0}
  else if(s.combo>0){s.comboMisses=(s.comboMisses||0)+1;if(s.comboMisses>=2){s.combo=0;s.comboMisses=0}}
  const baseLineBonus=10*cleared.lines*cleared.lines,lineBonus=baseLineBonus*Math.max(1,s.combo),comboBonus=lineBonus-baseLineBonus,earned=p.cells.length+lineBonus;
  s.lastMove={placed,vanished,lines:cleared.lines,rows:cleared.rows,cols:cleared.cols,combo:s.combo,comboMisses:s.comboMisses,comboLost:previousCombo>0&&s.combo===0,comboBonus,baseLineBonus,lineBonus,earned};
  s.score+=earned;
  if(s.tray.every(p=>!p))refillGarden(s,random);
  s.ended=!s.tray.some(p=>p&&available(s.board,p.cells));
  return true;
 }
 // Versioned save format. Old 7×7 games cannot be mixed with new scoring.
 function restoreGarden(data){
  if(!data||data.version!==2||!Array.isArray(data.board)||data.board.length!==8||
     data.board.some(r=>!Array.isArray(r)||r.length!==8||r.some(v=>!Number.isInteger(v)||v<0||v>6))||
     !Array.isArray(data.tray)||data.tray.length!==3||!Number.isSafeInteger(data.score)||data.score<0||data.score>1000000000)return null;
  const validPiece=p=>p===null||(p&&Number.isInteger(p.color)&&p.color>=1&&p.color<=6&&Array.isArray(p.cells)&&SHAPES.some(shape=>JSON.stringify(shape)===JSON.stringify(p.cells)));
  if(!data.tray.every(validPiece)||data.tray.every(p=>!p))return null;
  const s={board:copy(data.board),tray:data.tray.map(p=>p?{color:p.color,cells:p.cells.map(c=>c.slice())}:null),score:data.score,combo:Number.isSafeInteger(data.combo)&&data.combo>=0&&data.combo<=data.score?data.combo:0,ended:false};
  s.comboMisses=s.combo>0&&data.comboMisses===1?1:0;
  s.ended=!s.tray.some(p=>p&&available(s.board,p.cells));return s;
 }
 function serializeGarden(s){return {version:2,board:copy(s.board),tray:s.tray.map(p=>p?{color:p.color,cells:p.cells.map(c=>c.slice())}:null),score:s.score,combo:s.combo,comboMisses:s.comboMisses||0}}
 function compress(values){
  const v=values.filter(Boolean),out=[];
  for(let i=0;i<v.length;i++){
   if(v[i]===v[i+1]){out.push(v[i]*2);i++}else out.push(v[i]);
  }
  while(out.length<values.length)out.push(0);return out;
 }
 const scale=turn=>Math.min(1024,2**(1+Math.floor(turn/20)));
 const numberOptions=turn=>Array.from({length:Math.log2(scale(turn))},(_,i)=>2**(i+1));
 const chooseNumber=(turn,random=Math.random)=>pick(numberOptions(turn),random);
 function nextNumber(s,random=Math.random){
  if(s.nextTurn!==s.turns+1||!numberOptions(s.turns+1).includes(s.nextNumber)){s.nextTurn=s.turns+1;s.nextNumber=chooseNumber(s.nextTurn,random)}
  return s.nextNumber;
 }
 function spawnNumber(s,random=Math.random,chosen=null){
  const free=[];s.board.forEach((r,y)=>r.forEach((v,x)=>{if(!v)free.push([x,y])}));
  if(!free.length)return null;
  const [x,y]=pick(free,random),value=numberOptions(s.turns).includes(chosen)?chosen:chooseNumber(s.turns,random);s.board[y][x]=value;return {x,y,value};
 }
 function numberCanMove(b){return b.some((r,y)=>r.some((v,x)=>!v||v===r[x+1]||v===b[y+1]?.[x]))}
 function newNumbers(random=Math.random){
  const s={board:empty(5),turns:0,highest:2,combo:0,comboMisses:0,ended:false};spawnNumber(s,random,2);spawnNumber(s,random,2);nextNumber(s,random);return s;
 }
 // Produce a deterministic movement map, including both tiles in each merge.
 function numberPlan(b,dir){
  if(!['left','right','up','down'].includes(dir))return null;
  const n=b.length,vertical=dir==='up'||dir==='down',rev=dir==='right'||dir==='down',next=empty(n),motions=[],merges=[];
  const point=(line,step)=>vertical?[line,rev?n-1-step:step]:[rev?n-1-step:step,line];
  for(let i=0;i<n;i++){
   const filled=[];
   for(let j=0;j<n;j++){const [x,y]=point(i,j);if(b[y][x])filled.push({x,y,value:b[y][x]})}
   let out=0;
   for(let j=0;j<filled.length;j++){
    const [x,y]=point(i,out++),first=filled[j],second=filled[j+1];
    motions.push({fromX:first.x,fromY:first.y,toX:x,toY:y,value:first.value});
    let value=first.value;
    if(second&&first.value===second.value){
     motions.push({fromX:second.x,fromY:second.y,toX:x,toY:y,value:second.value});
     value*=2;merges.push({x,y,value});j++;
    }
    next[y][x]=value;
   }
  }
  return {board:next,motions,merges,changed:next.some((r,y)=>r.some((v,x)=>v!==b[y][x]))};
 }
 function numberMove(s,dir,random=Math.random){
  s.lastMove=null;if(s.ended)return false;const plan=numberPlan(s.board,dir);
  if(!plan||!plan.changed)return false;
  const chosen=s.nextTurn===s.turns+1?s.nextNumber:null;
  s.board=plan.board;s.turns++;const spawn=spawnNumber(s,random,chosen);nextNumber(s,random);
  if(plan.merges.length){s.combo=(s.combo||0)+1;s.comboMisses=0}
  else if(s.combo>0){s.comboMisses=(s.comboMisses||0)+1;if(s.comboMisses>=2){s.combo=0;s.comboMisses=0}}
  s.lastMove={motions:plan.motions,merges:plan.merges,spawn,combo:s.combo||0};
  s.highest=Math.max(s.highest,...s.board.flat());s.ended=!numberCanMove(s.board);return true;
 }
 // Saved Fusioni sessions use only valid powers of two and a complete 5×5 board.
 function restoreNumbers(data){
  const power=v=>Number.isSafeInteger(v)&&v>=2&&v<=2**52&&Number.isInteger(Math.log2(v));
  if(!data||data.version!==1||!Array.isArray(data.board)||data.board.length!==5||data.board.some(r=>!Array.isArray(r)||r.length!==5||r.some(v=>v!==0&&!power(v)))||!data.board.flat().some(Boolean)||!Number.isSafeInteger(data.turns)||data.turns<0||!power(data.highest)||data.highest<Math.max(...data.board.flat()))return null;
  const combo=Number.isSafeInteger(data.combo)&&data.combo>=0&&data.combo<=data.turns?data.combo:0;
  const s={board:copy(data.board),turns:data.turns,highest:data.highest,combo,comboMisses:combo>0&&data.comboMisses===1?1:0,ended:!numberCanMove(data.board),nextTurn:data.nextTurn,nextNumber:data.nextNumber};nextNumber(s);return s;
 }
 function serializeNumbers(s){nextNumber(s);return {version:1,board:copy(s.board),turns:s.turns,highest:s.highest,combo:s.combo||0,comboMisses:s.comboMisses||0,nextTurn:s.nextTurn,nextNumber:s.nextNumber}}
 // Smaller and irregular original pieces, not the seven-piece classic set.
 const RAIN_SHAPES=[
 [[0,0],[1,0]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[2,0]],
 [[0,0],[1,0],[2,0],[2,1],[2,2]],[[0,0],[1,0],[2,0],[1,1],[1,2]],
 [[0,0],[0,1],[1,1],[1,2],[2,2]],[[0,0],[1,0],[0,1],[1,1],[2,1]],
 [[0,0],[1,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[3,0],[4,0]]
 ];
 const rainPiece=random=>({cells:pick(RAIN_SHAPES,random).map(c=>c.slice()),color:color(random)});
 function spawnRain(s,random){
  const p=s.next;s.next=rainPiece(random);s.active={...p,x:Math.floor((s.board[0].length-1-Math.max(...p.cells.map(c=>c[0])))/2),y:0};
  if(!fits(s.board,p.cells,s.active.x,s.active.y))s.ended=true;
 }
 function newRain(random=Math.random){
  const s={board:empty(8,14),score:0,lines:0,combo:0,comboMisses:0,ended:false,next:rainPiece(random),active:null};spawnRain(s,random);return s;
 }
 const rainInterval=s=>Math.max(135,780-Math.floor(s.lines/4)*75);
 function rainShift(s,dx,dy){
  const p=s.active;if(s.ended||!fits(s.board,p.cells,p.x+dx,p.y+dy))return false;p.x+=dx;p.y+=dy;return true;
 }
 function rainRotate(s){
  if(s.ended)return false;const p=s.active,cells=rotate(p.cells);
  for(const [dx,dy] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1]])if(fits(s.board,cells,p.x+dx,p.y+dy)){p.cells=cells;p.x+=dx;p.y+=dy;return true}
  return false;
 }
 function rainGhost(s){let y=s.active.y;while(fits(s.board,s.active.cells,s.active.x,y+1))y++;return y}
 function lockRain(s,random){
  const p=s.active;p.cells.forEach(([x,y])=>s.board[p.y+y][p.x+x]=p.color);
  const c=clearLines(s.board),vanished=[],shifted=[];
  if(c.lines)s.board.forEach((row,y)=>row.forEach((v,x)=>{
   if(!v)return;if(c.rows.includes(y))vanished.push({x,y,color:v});
   else{const delta=c.rows.filter(r=>r>y).length;if(delta)shifted.push({x,y,toY:y+delta,color:v})}
  }));
  if(c.lines){s.combo=(s.combo||0)+1;s.comboMisses=0}
  else if(s.combo>0){s.comboMisses=(s.comboMisses||0)+1;if(s.comboMisses>=2){s.combo=0;s.comboMisses=0}}
  const earned=p.cells.length*3+c.lines*c.lines*100*Math.max(1,s.combo||0);
  s.lastLock={vanished,shifted,lines:c.lines,combo:s.combo||0,earned,rows:c.rows};s.board=c.board;s.lines+=c.lines;s.score+=earned;
  spawnRain(s,random);
 }
 function rainStep(s,random=Math.random){s.lastLock=null;if(s.ended)return false;if(!rainShift(s,0,1))lockRain(s,random);return true}
 function rainDrop(s,random=Math.random){s.lastLock=null;if(s.ended)return false;const y=rainGhost(s);s.score+=(y-s.active.y)*2;s.active.y=y;lockRain(s,random);return true}
 // Save the active piece and its exact orientation/position.
 function restoreRain(data){
  const validShape=p=>p&&Number.isInteger(p.color)&&p.color>=1&&p.color<=6&&Array.isArray(p.cells)&&p.cells.length>=2&&p.cells.length<=5&&p.cells.every(c=>Array.isArray(c)&&c.length===2&&c.every(v=>Number.isInteger(v)&&v>=0&&v<5))&&RAIN_SHAPES.some(shape=>{let rotated=shape;const key=c=>c.map(x=>x.join(',')).sort().join(';');for(let i=0;i<4;i++){if(key(rotated)===key(p.cells))return true;rotated=rotate(rotated)}return false});
  if(!data||data.version!==1||!Array.isArray(data.board)||data.board.length!==14||data.board.some(r=>!Array.isArray(r)||r.length!==8||r.some(v=>!Number.isInteger(v)||v<0||v>6))||!Number.isSafeInteger(data.score)||data.score<0||data.score>1000000000||!Number.isSafeInteger(data.lines)||data.lines<0||!validShape(data.next)||!validShape(data.active)||!Number.isInteger(data.active.x)||!Number.isInteger(data.active.y)||data.active.x<0||data.active.y<0||data.active.cells.some(([x,y])=>data.active.x+x>=8||data.active.y+y>=14))return null;
  const board=copy(data.board),piece=p=>({cells:p.cells.map(c=>c.slice()),color:p.color}),active={...piece(data.active),x:data.active.x,y:data.active.y},ended=!fits(board,active.cells,active.x,active.y);
  const combo=Number.isSafeInteger(data.combo)&&data.combo>=0&&data.combo<=data.lines?data.combo:0;
  return {board,active,next:piece(data.next),score:data.score,lines:data.lines,combo,comboMisses:combo>0&&data.comboMisses===1?1:0,ended};
 }
 function serializeRain(s){return {version:1,board:copy(s.board),score:s.score,lines:s.lines,combo:s.combo||0,comboMisses:s.comboMisses||0,active:{...s.active,cells:s.active.cells.map(c=>c.slice())},next:{...s.next,cells:s.next.cells.map(c=>c.slice())}}}
 const validScore=(id,value)=>Number.isSafeInteger(value)&&value>=1&&value<=(id==='riflessi'?60000:1000000000);
 const better=(id,a,b)=>validScore(id,a)&&(!validScore(id,b)||(id==='riflessi'?a<b:a>b));
 return {empty,copy,fits,rotate,available,grabCell,dragPosition,gardenDropTarget,clearLines,newGarden,gardenPlan,gardenTray,gardenMove,restoreGarden,serializeGarden,compress,scale,numberOptions,nextNumber,newNumbers,numberPlan,numberMove,numberCanMove,restoreNumbers,serializeNumbers,newRain,rainShift,rainRotate,rainGhost,rainStep,rainDrop,rainInterval,restoreRain,serializeRain,validScore,better};
});

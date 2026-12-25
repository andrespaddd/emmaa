const test=require('node:test');
const assert=require('node:assert/strict');
const X=require('../js/emma-arcade-extra.js');
test('Cinque giochi: regole base, collisioni, fusioni e soluzioni dei livelli',()=>{
 const m=X.newMemory(1,()=>.3),i=m.cards.findIndex((v,i)=>i>0&&v===m.cards[0]);
 assert.equal(X.memoryMatch(m,0,i),'match');assert.deepEqual(m.matched,[0,i]);assert.equal(X.memoryMatch(m,0,i),'invalid');
 const t=X.newTower();t.x=81;assert.equal(X.towerDrop(t),true);assert.equal(t.stack.at(-1).w,164);t.x=100;assert.equal(X.towerDrop(t),true);assert.equal(t.stack.at(-1).w,142);t.x=300;assert.equal(X.towerDrop(t),false);assert.equal(t.ended,true);
 const s=X.newSnake();s.food={x:7,y:7};assert.equal(X.snakeTurn(s,'left'),false);assert.ok(X.snakeStep(s));assert.equal(s.body.length,4);assert.equal(s.score,1);assert.ok(X.snakeTurn(s,'down'));X.snakeStep(s);assert.deepEqual(s.body[0],{x:7,y:8});s.body[0]={x:7,y:13};assert.equal(X.snakeStep(s),false);
 const f=X.newFruit(()=>0);assert.ok(X.fruitDrop(f,160,()=>0));assert.equal(X.fruitDrop(f,160,()=>0),false);for(let n=0;n<100;n++)X.fruitStep(f);assert.ok(X.fruitDrop(f,160,()=>0));for(let n=0;n<100;n++)X.fruitStep(f);assert.equal(f.balls.length,1);assert.equal(f.balls[0].kind,1);assert.ok(f.score>0);
 let seed=341;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 for(const level of [1,4,10,20]){const c=X.newColors(level,random);assert.equal(X.colorsSolved(c),false);for(const move of c.solution)assert.ok(X.colorsMove(c,...move),'invalid reverse move '+JSON.stringify(move));assert.ok(X.colorsSolved(c));}
});

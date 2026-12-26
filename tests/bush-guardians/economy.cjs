'use strict';
const assert=require('node:assert/strict');
const legacy=require('./legacy.json');
let saved=JSON.stringify(legacy),actions;
const storage={getItem:()=>saved,setItem:(key,value)=>{saved=value}};
// Capture the real Sanctuary purchase handlers without mounting the menu.
const {fresh,readProfile,open,buildings,newRun,harvest,exportProgress,parseProgress}=
 new Function('$','localStorage','relic','cue','capture',require('./source.cjs')+`
 popup=(kind,title,html,handlers)=>capture(handlers);
 notify=()=>{};
 return {fresh,readProfile,open(p){profile=p;sanctuary()},buildings,newRun,harvest,exportProgress,parseProgress}
 `)(()=>({scrollTop:0}),storage,()=>'',()=>{},a=>{actions=a});
const prices=buildings.map(b=>b[3]);
assert.deepEqual(prices.map(row=>row.length),[4,4,3,3,2,2]);
assert.equal(prices.flat().reduce((s,v)=>s+v,0),5100);

// Old levels and seeds are retained. Only a new purchase costs the new price.
let old=readProfile();
assert.deepEqual(old.levels,legacy.levels);
assert.equal(old.seeds,370);
open(old);
actions.build0(); // 560 for the last Heartwood tier, unaffordable.
assert.equal(old.seeds,370);
const buyForge=actions.build1;
buyForge();buyForge(); // A stale click cannot charge twice.
old=parseProgress(exportProgress(readProfile()));
assert.deepEqual(old.levels,[3,1,0,0,0,0]);
assert.equal(old.seeds,295);
assert.deepEqual(old.run.levels,legacy.run.levels);
assert.deepEqual(newRun(0,'story',old,75).levels,old.levels);

// Fixed Expedition income before the Seed store bonus. No other spending or discounts.
function wins(base,storeOrder){
 const p=fresh();
 for(let n=1;n<=8;n++){
  const r=newRun(0,'story',p,n);
  r.seeds=base;
  p.seeds+=harvest(r);
  open(p);
  for(;;){
   const next=prices.map((row,i)=>({i,cost:row[p.levels[i]]})).filter(v=>v.cost);
   if(!next.length)return n;
   next.sort((a,b)=>storeOrder*((a.i===3)-(b.i===3))||a.cost-b.cost);
   const {i,cost}=next[0];
   if(cost>p.seeds)break;
   const before=p.seeds;
   actions['build'+i]();
   assert.equal(p.seeds,before-cost)
  }
 }
 assert.fail('Sanctuary took more than eight wins')
}
for(const [order,expected] of [[-1,[6,6,6]],[0,[7,7,6]],[1,[8,8,8]]]){
 assert.deepEqual([640,670,700].map(base=>wins(base,order)),expected)
}
console.log('Sanctuary prices, 6–8 win pacing, legacy purchases, balances and active run passed.');

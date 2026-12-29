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
assert.deepEqual(prices,[
 [60,225,400,675],[75,240,475,750],[90,300,525],
 [100,320,540],[95,425],[145,560]
]);
assert.equal(prices.flat().reduce((s,v)=>s+v,0),6000);

// Old levels and seeds are retained. Only a new purchase costs the new price.
let old=readProfile();
assert.deepEqual(old.levels,legacy.levels);
assert.equal(old.seeds,370);
open(old);
actions.build0(); // 675 for the last Heartwood tier, unaffordable.
assert.equal(old.seeds,370);
const buyForge=actions.build1;
buyForge();buyForge(); // A stale click cannot charge twice.
old=parseProgress(exportProgress(readProfile()));
assert.deepEqual(old.levels,[3,1,0,0,0,0]);
assert.equal(old.seeds,295);
assert.deepEqual(old.run.levels,legacy.run.levels);
assert.deepEqual(newRun(0,'story',old,75).levels,old.levels);
open(old);
actions.build1(); // A second Forge level now costs 240.
assert.equal(readProfile().seeds,55);
assert.deepEqual(readProfile().levels,[3,2,0,0,0,0]);
assert.deepEqual(readProfile().run.levels,legacy.run.levels);

// The Seed store boosts gross income before any market purchase is deducted.
function wins(gross,storeOrder,spent=0){
 const p=fresh();
 for(let n=1;n<=10;n++){
  const r=newRun(0,'story',p,n);
  r.seeds=gross;r.spent=spent;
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
 assert.fail('Sanctuary still incomplete after ten wins')
}
// Seed store first, cheapest upgrade first, and Seed store last.
for(const [order,expected,lowerIncome] of [[-1,6,[7,7,7]],[0,7,[8,8,7]],[1,8,[10,9,9]]]){
 // Median winning Expedition on seeds 90001–90025, excluding non-recurring awards.
 assert.equal(wins(806,order,40),expected);
 assert.equal(wins(766,order),expected);
 assert.equal(wins(800,order),expected);
 assert.deepEqual([640,670,700].map(base=>wins(base,order)),lowerIncome)
}
console.log('Sanctuary prices, 6–8 win pacing, legacy purchases, balances and active run passed.');

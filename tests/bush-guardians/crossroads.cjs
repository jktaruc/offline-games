'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=require('./source.cjs');
let cache;const storage={getItem(){return cache},setItem(k,v){cache=v}};
const {readProfile,save,bank,fresh,newRun,weeklyTrial,recordTrial,prepareFork,swapFork,takeRoute,stallGoods,buildWork,routeTick,completePath,
      startWave,helpers,hit,defeat,waveEnd,takeChoice,step,special,dodge,compute,harvest,mergedPaths,starCount,purchaseGuardian,missionList,assign}=
 new Function('$','localStorage',src+'\nreturn {readProfile,save,bank,fresh,newRun,weeklyTrial,recordTrial,prepareFork,swapFork,takeRoute,stallGoods,buildWork,routeTick,completePath,startWave,helpers,hit,defeat,waveEnd,takeChoice,step,special,dodge,compute,harvest,mergedPaths,starCount,purchaseGuardian,missionList,assign(p){profile=p}}')(()=>null,storage);
const copy=r=>JSON.parse(JSON.stringify(r));
const names=['cave','rescue','market','hunt'];
function fork(p,kind,mode='story',wave=4){
 const r=newRun(0,mode,p,8);r.wave=wave;r.seeds=100;r.evo=2;startWave(r);
 defeat(r,r.mobs[0]);waveEnd(r);assert.equal(r.phase,'region');
 const v=r.travel;
 assert.equal(new Set(v.fork).size,2);
 if(kind)v.fork=[kind,names.find(k=>k!==kind)];
 return r
}
function replay(r){
 const a=copy(r),b=copy(r);
 for(let t of [a,b])for(let j=0;j<253;j++){
  if(j===23)special(t);if(j===47)dodge(t,.3,.9);
  step(t,1/30,Math.sin(j*.061),Math.cos(j*.061));
 }
 assert.deepEqual(a,b);assert(!JSON.stringify(a).includes('NaN'));
}
let p=fresh();p.seeds=5000;assign(p);
for(let k of names){
 const r=fork(p,k);
 assert.equal(mergedPaths(p,r).length,p.paths.length);
 const raw=JSON.stringify(r);prepareFork(r);assert.equal(JSON.stringify(r),raw);
 assert(!swapFork(r));assert(!takeRoute(r,'unknown'));
 const start=harvest(r);r.p.hp=4;
 assert(takeRoute(r,k,1));assert.equal(r.wave,5);assert.equal(r.region,1);
 const v=r.travel,a=v.active;assert.equal(a.kind,k);assert(!takeRoute(r,k,1));
 replay(r);
 if(k==='cave'){
  assert.equal(a.left,24);assert.equal(a.marks.length,3);
  for(let m of a.marks.slice()){Object.assign(r.p,m);step(r,1/60,0,0)}
  assert.equal(harvest(r),start+45);completePath(r);assert.equal(harvest(r),start+45)
 }else if(k==='rescue'){
  Object.assign(r.p,a.marks[0]);routeTick(r,.02);assert.equal(a.marks.length,2);
  for(let m of a.marks.slice()){Object.assign(r.p,m);r.p.dash=.1;routeTick(r,.02)}
  assert.equal(a.marks.length,0);assert.equal(a.status,'open');
  Object.assign(r.p,a.cage);routeTick(r,.02);
  assert.deepEqual(r.pals,[1]);assert.equal(r.p.hp,7);
  waveEnd(r);takeChoice(r,0);assert.equal(r.pod,null)
 }else if(k==='market'){
  assert.equal(start-harvest(r),28);assert.equal(r.rerolls,3)
 }else{
  const e=r.mobs.find(e=>e.brute);e.arm=0;
  const power=r.stats.power;
  hit(r,e,1000);hit(r,e,1000);assert.equal(e.max,e.hp);
  hit(r,e,1000);assert.equal(r.stats.power,power*1.12);
  compute(r);assert.equal(r.stats.power,power*1.12)
 }
 assert.equal(a.status,'won');assert.equal(v.found.length,1);
 assert.equal(missionList(p,r)[6].n,p.paths.length+1);
 assert(!purchaseGuardian(p,9));p.run=r;save();p=readProfile();assign(p);
 const resumed=p.run;assert.deepEqual(resumed.travel,v);resumed.phase='lost';
 bank(resumed);const paid=p.seeds;bank(resumed);assert.equal(p.seeds,paid);assert(p.paths.includes(k))
}
assert.equal(p.paths.length,4);const price=p.seeds;assert(!purchaseGuardian(p,9));p.passedTrials=[9];assert(purchaseGuardian(p,9));assert.equal(p.seeds,price-400);assert(!purchaseGuardian(p,9));
console.log('Four routes, combat objectives, live counters, saved progress, rewards and Thylacine passed.');
p=fresh();assign(p);p.seeds=1975;
for(let j=0;j<3;j++){assert(buildWork(p,j));assert(!buildWork(p,j))}
assert.equal(p.seeds,0);
let r=fork(p,'market','wild');
const baseline=harvest(r);assert.equal(stallGoods(r)[2].cost,35);assert(!takeRoute(r,'market',0));
assert(takeRoute(r,'market',2));assert.equal(harvest(r),baseline-35);
r=fork(p,'market');r.seeds=0;assert(!takeRoute(r,'market',1));
r=fork(p);let v=r.travel;
const [first,second]=v.fork;
assert(swapFork(r));assert(!swapFork(r));assert.equal(v.fork[0],first);assert(!v.fork.includes(second));
r=fork(p,'cave');takeRoute(r,'cave');assert.equal(r.travel.active.left,30);routeTick(r,30);assert.equal(r.travel.active.status,'missed');
assert.equal(r.phase,'fight');completePath(r);assert.deepEqual(r.travel.found,[]);
r=fork(p,'hunt');takeRoute(r,'hunt');assert.equal(r.travel.active.left,31);
routeTick(r,32);defeat(r,r.mobs.find(e=>e.brute));assert(!r.travel.power);
p.paths=['market','rescue','hunt'];r=fork(p);
assert.equal(r.travel.fork[0],'cave');
takeChoice(r,0);assert(!r.travel.active);assert.equal(r.wave,5);
for(let i=0;i<80;i++){
 r=newRun(1,'wild',p,i+3);
 for(let w=0;w<20;w++){
  if(r.activeBoss)defeat(r,r.mobs[0]);waveEnd(r);
  if(r.phase==='region'){
   const k=r.travel.fork[0];assert(!r.travel.taken.includes(k));assert(takeRoute(r,k,1));
  }else if(r.phase!=='won')takeChoice(r,0)
 }
 assert.equal(r.travel.taken.length,3);assert.equal(r.phase,'won')
}
r=fork(p);delete r.travel;p.run=r;delete p.works;delete p.paths;delete p.trials;delete p.weekStars;save();
p=readProfile();assign(p);r=p.run;prepareFork(r);assert.equal(r.travel.fork.length,2);assert(takeRoute(r,r.travel.fork[0],1));replay(r);
console.log('Route rotation, prices, timeouts, projects, main path and migration from a legacy fork passed.');
p=fresh();assign(p);
for(let e=0;e<3;e++){
 r=newRun(9,'story',p,70);r.evo=e;compute(r);r.p.x=400;r.p.y=250;r.p.dx=1;r.p.dy=0;
 special(r);assert.equal(r.p.x,515);if(e===0)assert(r.p.inv>=1.35);if(e===1)assert(r.fields.some(f=>f.kind==='star'));if(e===2)assert.equal(r.bullets.length,12);
 replay(r)
}
const a=weeklyTrial(Date.parse('2026-12-21T00:00Z'));
assert.deepEqual(a,weeklyTrial(Date.parse('2026-12-27T23:59Z')));
assert.notEqual(a.stamp,weeklyTrial(Date.parse('2026-12-28T00:00Z')).stamp);
p.levels.fill(3);p.settings.assist=true;
for(let duration of [39,44,27]){
 r=newRun(0,'weekly',p,43);assert.deepEqual(r,newRun(2,'weekly',fresh(),9));
 assert(!r.assist);assert(!r.talent);assert(r.activeBoss);assert(!r.travel);replay(r);
 r.total=duration;defeat(r,r.mobs[0]);waveEnd(r);assert.equal(r.phase,'won');bank(r);
 assert.equal(p.weekStars,3);assert.equal(p.forms.length,0);assert.equal(p.wins,0);assert.equal(p.masters.length,0);
 assert.equal(p.trials[r.week.stamp],Math.min(39,duration))
}
assert.equal(starCount(p),3+p.board.earned);
console.log('All three Blink evolutions, weekly rollover, fixed stats, best times and single weekly payout passed.');

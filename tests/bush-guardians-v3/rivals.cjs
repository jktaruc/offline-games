'use strict';
const assert=require('node:assert/strict');
const {fresh,newRun,step,heroes,naturalRivals,enemies,startWave,waveEnd,spawnRivals,behavior,defeat,bank,exportProgress,parseProgress,createGuardianTrial,dropLoot,assign}=
 new Function('$','localStorage',require('./source.cjs')+'\nreturn {fresh,newRun,step,heroes,naturalRivals,enemies,startWave,waveEnd,spawnRivals,behavior,defeat,bank,exportProgress,parseProgress,createGuardianTrial,dropLoot,assign:p=>profile=p}')(()=>null,{setItem(){}});
const names=['shadowDingo','dingoPack','peregrine','waterPython','shadowOwl','giantGoanna','rivalDevil','phantomFox','feralPack','ancientDingo'];
assert.equal(heroes.length,10);
assert.deepEqual(naturalRivals.map(v=>v.key),names);
const dt=1/60;
function encounter(hero=0,wave=1,assist=false){
 const p=fresh();assign(p);p.settings.assist=assist;
 const r=p.run=newRun(hero,'story',p,932);
 r.wave=wave;startWave(r);r.clock=3;
 const n=spawnRivals(r,2);
 assert.equal(n,[1,8].includes(hero)?2:1);
 const [e,mate]=r.mobs;
 return {p,r,e,mate}
}
function ready(r,e,dx=90){
 e.x=e.hunt.homeX=r.p.x-dx;e.y=e.hunt.homeY=r.p.y;
 e.arm=0;e.cast=0;r.p.inv=0
}
for(let i=0;i<10;i++){
 // Real scheduled spawns across all modes that support normal waves.
 for(const mode of ['story','endless','quick','wild','legend','daily']){
  const run=newRun(i,mode,fresh(),111);
  for(let n=0;n<320;n++)step(run,dt,0,0);
  assert(!run.wildRivals&&!run.mobs.some(m=>m.hunt));
  run.wave=1;startWave(run);
  for(let n=0;n<320&&!run.wildRivals.faced;n++)step(run,dt,0,0);
  const rivals=run.mobs.filter(m=>m.hunt);
  assert.equal(rivals.length,[1,8].includes(run.hero)?2:1);
  assert(rivals.every(m=>m.kind===names[run.hero]&&!m.elite&&!m.hunt.thief));
  assert.equal(run.wildRivals.regions,1<<run.region);
  run.wave=4;startWave(run);run.clock=5;
  assert(run.activeBoss);assert.equal(spawnRivals(run,3),0);
  if(run.travel){
   run.wave=5;run.travel.pending='cave';startWave(run);run.clock=5;
   assert.equal(spawnRivals(run,3),0)
  }
 }
 const {p,r,e,mate}=encounter(i);
 if(mate){
  assert.equal(e.hunt.group,mate.hunt.group);
  assert.equal(e.hunt.side,-mate.hunt.side);
  assert(mate.cast-e.cast>(i===8?.7:.2));
  assert((e.x-r.p.x)*(mate.x-r.p.x)+(e.y-r.p.y)*(mate.y-r.p.y)<0)
 }
 ready(r,e);r.p.walk=true;r.p.dx=0;r.p.dy=1;
 behavior(r,e,dt);
 assert(e.warn>=.74&&e.hunt.reach>90);
 if([2,9].includes(i))assert(e.aim>.3);
 else assert.equal(e.aim,0);
 if(i===2)assert(e.warn>.8&&e.hunt.rush>300);
 const copy=parseProgress(exportProgress(p)).run;
 // A change of direction cannot redirect an already telegraphed attack.
 const aim=e.aim;
 for(const run of [r,copy]){
  const hunter=run.mobs[0];run.p.y-=50;
  for(let n=0;n<95;n++)behavior(run,hunter,dt);
  assert.equal(hunter.aim,aim);assert(hunter.hunt.rest>0);
  for(let n=0;n<125;n++)step(run,dt,.35,.2)
 }
 assert.equal(JSON.stringify(r),JSON.stringify(copy));
}
console.log('Ten matchups, six modes, opening wave, bosses, side routes, warning locks and mid-attack save replay passed.');
{
 const trial=createGuardianTrial(3),weekly=newRun(0,'weekly',fresh(),123);
 for(const r of [trial,weekly]){r.wave=2;r.clock=4;assert.equal(spawnRivals(r,2),0)}
 const {r,e}=encounter();ready(r,e);e.cast=1;
 behavior(r,e,dt);assert.notEqual(e.y,r.p.y); // flank
}
for(const hero of [3,7]){
 const {r,e}=encounter(hero);ready(r,e,135);e.cast=1;
 behavior(r,e,dt);assert(e.hunt.hidden);
 e.cast=0;behavior(r,e,dt);assert(!e.hunt.hidden&&e.warn>0)
}
for(const hero of [4,6]){
 const {r,e}=encounter(hero);ready(r,e,183);
 behavior(r,e,dt);assert(Math.abs(e.x-e.hunt.homeX)<.1);
 if(hero===6)e.hp=e.max*.4;
 else r.p.x-=55;
 behavior(r,e,dt);assert(hero===6?e.x-e.hunt.homeX>1:e.warn>0)
}
{
 const {r,e}=encounter(5);ready(r,e);r.p.inv=1;r.p.cd=3;
 behavior(r,e,dt);assert(!e.warn&&e.x<e.hunt.homeX);
 r.p.inv=0;behavior(r,e,dt);assert(e.warn>0)
}
{
 const {r,mate}=encounter(8);ready(r,mate);r.p.walk=true;r.p.dy=1;r.p.dx=0;
 behavior(r,mate,dt);assert(mate.aim>.4)
}
// Force a seeded draw into a given weight band without changing the game RNG.
function drawAt(r,fraction){
 r.seed=Math.round((fraction*4294967296-1013904223)/1664525);
 r.clock=r.wildRivals.next;return spawnRivals(r,3)
}
{
 const {p,r,e}=encounter(0,7);
 assert.equal(drawAt(r,.5),0);assert.equal(drawAt(r,.90),1);
 const alpha=r.mobs[1];assert(alpha.elite&&!alpha.sigil);
 ready(r,alpha);ready(r,e,130);e.cast=4;
 behavior(r,alpha,dt);assert.equal(r.wildRivals.call,1);assert(e.cast<1.2);
 assert.throws(()=>parseProgress(exportProgress({...p,run:{...r,hero:3}})));
 const copy=parseProgress(exportProgress(p));assert(copy.run.mobs[1].warn>0);
 defeat(r,alpha);defeat(r,alpha);r.phase='lost';bank(r);bank(r);
 assert.deepEqual(p.rivalBook.shadowDingo,{faced:2,alphas:1,regions:2});
 assert.equal(p.seen.shadowDingo,1);
 assert.deepEqual(parseProgress(exportProgress(p)).rivalBook,p.rivalBook);
 p.run=newRun(0,'story',p,1);p.run.wave=1;startWave(p.run);p.run.clock=3;
 spawnRivals(p.run,2);p.run.phase='lost';bank(p.run);
 assert.deepEqual(p.rivalBook.shadowDingo,{faced:3,alphas:1,regions:3})
}
{
 const {r,e}=encounter(0,2,true);ready(r,e);behavior(r,e,dt);
 assert(e.warn>1);assert.equal(drawAt(r,.9),1);assert(!r.mobs[1].elite);assert.equal(drawAt(r,.8),0)
}
for(const end of ['kill','time','wave']){
 const {r,p}=encounter();p.seeds=400;r.seeds=13;
 assert.equal(drawAt(r,.975),1);
 const thief=r.mobs[1];assert(thief.hunt.thief);
 thief.arm=0;dropLoot(r,'seed',thief,0);r.drops[0].pulling=true;
 behavior(r,thief,dt);assert.equal(r.drops.length,1);
 r.drops[0].pulling=false;behavior(r,thief,dt);
 assert(thief.hunt.carrying);assert.equal(r.drops.length,0);assert.equal(r.seeds,13);
 assert.equal(parseProgress(exportProgress(p)).run.mobs[1].hunt.carrying,thief.hunt.carrying);
 if(end==='wave'){waveEnd(r);assert.equal(r.seeds,17)}
 else{
  if(end==='kill')defeat(r,thief);
  else{thief.ice=6;r.clock+=3;step(r,dt,0,0)}
  assert.equal(r.drops.filter(d=>d.kind==='seed').length,1);
  assert(!thief.hunt.carrying)
 }
 assert.equal(p.seeds,400)
}
console.log('Species tactics, recruitment and weekly exclusions, alphas, journal totals, Assist and all three seed returns passed.');

// v2.10 keeps each old delay (including Assist scaling) and adds four seconds.
for(let hero=0;hero<10;hero++){
 assert.deepEqual(enemies[names[hero]].slice(2),[8,54,35,13]);
 for(const assist of [false,true]){
  const {r,e,mate}=encounter(hero,1,assist);
  const hp=8*1.058*(mate?.79:1);
  assert.equal(e.max,hp);assert.equal(e.hp,hp);
  if(mate)assert.equal(mate.max,hp);
  const due=3+(mate?2.4:1.25)*(assist?1.7:1)+4;
  assert.equal(r.wildRivals.next,due);
  r.mobs=[];
  r.clock=due-.001;const seed=r.seed;assert.equal(spawnRivals(r,2),0);
  assert.equal(r.seed,seed);assert.equal(drawAt(r,.7),mate?2:1)
 }
}
function alphaWave(p,wave){
 const r=p.run;r.wave=wave;startWave(r);r.clock=3;
 if(!r.wildRivals.faced){spawnRivals(r,2);r.mobs=[]}
 assert.equal(drawAt(r,.90),2);
 return r.mobs[0]
}
for(const mode of ['story','quick','wild','legend','endless']){
 const p=fresh();assign(p);
 const r=p.run=newRun(1,mode,p,155);
 for(const wave of mode==='quick'?[2]:mode==='endless'?[2,5,10,15,20,25]:[2,5,10,15]){
  const alpha=alphaWave(p,wave);
  assert(alpha.elite);assert.equal(r.wildRivals.alphaBlock,Math.floor(wave/5));
  assert(Math.abs(alpha.max/r.mobs[1].max-1.9*.81)<1e-10);
  assert.equal(r.mobs.filter(e=>e.elite).length,1);
  if(wave%2===0)defeat(r,alpha); // Escapes also consume the slot.
  r.mobs=[];
  const saved=exportProgress(p);
  for(const copy of [p,parseProgress(saved),JSON.parse(JSON.stringify(p))]){
   copy.run.mobs=[];
   assert.equal(drawAt(copy.run,.90),2);
   assert(copy.run.mobs.every(m=>!m.elite&&!m.hunt.thief));
   assert(!alphaWave(copy,wave+1).elite)
  }
 }
}
{
 const {p,r}=encounter(0,2);r.mobs=[];
 drawAt(r,.9);const old=r.mobs[0];old.max*=.5;old.hp=old.max-1;
 delete r.wildRivals.alphaBlock;
 const copy=parseProgress(exportProgress(p)).run;
 assert.deepEqual(copy.mobs[0],old);
 copy.mobs=[];drawAt(copy,.9);assert(!copy.mobs[0].elite);
 copy.wave=5;startWave(copy);drawAt(copy,.9);assert(copy.mobs[0].elite);
 for(const invalid of [-2,2.5,9,null,'1']){
  r.wildRivals.alphaBlock=invalid;assert.throws(()=>parseProgress(exportProgress(p)))
 }
 delete r.wildRivals;r.mobs=[];
 const legacy=parseProgress(exportProgress(p)).run;
 assert.equal(spawnRivals(legacy,2),0);
 legacy.wave=3;startWave(legacy);legacy.clock=3;assert.equal(spawnRivals(legacy,2),1)
}
console.log('v2.10 health, all ten gaps, Assist, alpha limits, Endless rollover, exports, reloads and old runs passed.');

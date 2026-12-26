// Guard the balance invariants separately from the statistical bot benchmark.
'use strict';
const assert=require('node:assert/strict');
const {fresh,newRun,startWave,spawnMob,schedule,tuning,step,special,healthScale,
 waveEnd,biomes,enemies,bossStages,behavior}=new Function('$',require('./source.cjs')+
 '\nreturn {fresh,newRun,startWave,spawnMob,schedule,tuning,step,special,healthScale,waveEnd,biomes,enemies,bossStages,behavior}')(()=>null);
function runAt(mode,wave,assist=false){
 const p=fresh();p.settings.assist=assist;
 const r=newRun(0,mode,p,16821);
 r.wave=wave;startWave(r);return r
}
function close(actual,expected){assert(Math.abs(actual-expected)<1e-8,actual+' vs '+expected)}
for(const [i,factor] of [1,1.15,1.30,1.45].entries()){
 const boss=runAt('story',i*5+4).mobs[0];
 const hp=enemies[biomes[i].boss][2]*(1+i*.116+(i===3?.15:0))*factor;
 close(boss.hp,hp);close(boss.max,hp);assert.equal(boss.plates,Math.ceil(hp*.046));
 const r=runAt('story',i*5);
 const mob=spawnMob(r,'wisp');
 close(mob.max,3*(1+i*.29)*(mob.elite?1.9:1)*(1+i*.1+(i===3?.1:0))*factor);
 // The first roll in later biomes can add a bonus mob. Compare exactly the
 // same spawn rolls, with and without the specified group size increase.
 for(let stage=0;stage<4;stage++){
  const normal=runAt('story',i*5+stage),reference=runAt('story',i*5+stage,true);
  for(const t of [normal,reference]){t.clock=5;t.spawn=0;schedule(t)}
  assert.equal(normal.mobs.length-reference.mobs.length,[0,1,1,2][i]);
  assert.equal(normal.spawn,reference.spawn)
 }
}
// Legendary keeps its native spawn cadence and has no extra wave recovery.
for(const [i,factor] of [1,1.05,1.10,1.15].entries()){
 const normal=runAt('legend',i*5),reference=runAt('legend',i*5,true);
 assert.equal(healthScale(normal),factor);
 for(const r of [normal,reference]){r.clock=5;r.spawn=0;schedule(r)}
 assert.equal(normal.spawn,reference.spawn);
 const boss=runAt('legend',i*5+4).mobs[0];
 const hp=enemies[biomes[i].boss][2]*(1.49+i*.14)*(1+i*.116+(i===3?.15:0))*factor;
 close(boss.max,hp);assert.equal(boss.plates,Math.ceil(hp*.08));
}
for(const [mode,expected] of [['story',2],['legend',2],['wild',3]]){
 const r=runAt(mode,6);r.p.hp=1;waveEnd(r);assert.equal(r.p.hp,expected)
}
for(const mode of ['story','quick','wild','legend']){
 for(const wave of [0,2,3,4,5,7,9,13,19]){
  if(mode==='quick'&&wave>=5)continue;
  assert.equal(healthScale(runAt(mode,wave,true)),1);
  const r=runAt(mode,wave);
  if(wave<(mode==='quick'?2:5))assert.equal(healthScale(r),1)
 }
}
for(const mode of ['weekly','daily','trial','endless']){
 const r=runAt(mode,0);assert(!tuning(r));assert.equal(healthScale(r),1)
}
const quick=runAt('quick',4);assert(quick.mobs[0].max>138*1.12);
for(const mode of ['story','wild','legend']){
 for(const [kind,n] of [['invasion',2],['carrier',1]]){
  const r=runAt(mode,8);
  r.bush.scene={kind,phase:'wait',start:0,left:14};
  for(let j=0;j<35;j++)spawnMob(r,'wisp');
  r.spawn=0;step(r,1/60,0,0);
  assert.equal(r.mobs.length,36);assert.equal(r.bush.scene.phase,'wait');
  r.mobs.splice(0,n);step(r,1/60,0,0);
  assert.equal(r.mobs.length,36);assert.equal(r.bush.scene.phase,'live');
  assert.equal(r.bush.scene.left,14);
  close(r.mobs.at(-1).max,(kind==='invasion'?15*1.36:22)*healthScale(r))
 }
}
// Both the last boss's phase changes and its summon attack can add enemies.
for(const wave of [4,19]){
 const r=runAt(wave===4?'quick':'story',wave),boss=r.mobs[0];
 for(let j=0;j<34;j++)spawnMob(r,'wisp');
 boss.hp=boss.max*.6;bossStages(r,boss,1/60);
 assert.equal(r.mobs.length,36);
 r.mobs.pop();
 Object.assign(boss,{warn:.001,move:'summon',arm:0});
 behavior(r,boss,1/60);
 assert.equal(r.mobs.length,36);
 assert.equal(r.mobs.at(-1).kind,'bat')
}
// Only Iron Fortress in normal Expedition loses reflected damage after the grove.
for(const [mode,wave,assist,expected] of [
 ['story',3,false,10],['story',5,false,8],['story',13,false,6],['story',18,false,4],
 ['story',5,true,10],['quick',3,false,10],['wild',8,false,10],['legend',11,false,10],['endless',6,false,10]
]){
 const r=runAt(mode,wave,assist);r.evo=0;
 const e=spawnMob(r,'wisp');
 Object.assign(e,{arm:0,armour:0,elite:false,sigil:'',role:'',hp:99,max:99,x:r.p.x,y:r.p.y});
 const hp=r.p.hp;r.p.inv=0;
 behavior(r,e,1/60);
 assert.equal(99-e.hp,expected,mode+' '+wave);
 assert.equal(hp-r.p.hp,1)
}
// A save cannot refresh a consumed Fortress shield. Gumlight Grove,
// Assist and untouched modes still shield on every cast.
for(const [mode,wave,assist,limited] of [
 ['story',3,false,false],['story',5,false,true],['quick',4,false,true],['wild',8,false,true],
 ['legend',11,false,true],['story',8,true,false],['quick',4,true,false],['endless',9,false,false]
]){
 let r=runAt(mode,wave,assist);r.evo=0;
 special(r);assert.equal(r.p.wards,1);
 r=JSON.parse(JSON.stringify(r));r.p.wards=0;r.p.cd=0;special(r);
 assert.equal(r.p.wards,limited?0:1);
 startWave(r);special(r);assert.equal(r.p.wards,1)
}
for(const mode of ['story','quick','wild','legend']){
 const r=runAt(mode,mode==='quick'?3:7,true);
 r.p.hp=1;waveEnd(r);assert.equal(r.p.hp,3)
}
console.log('Spawn sizes, health, armour, cap, protected modes, recovery and shield persistence passed.');

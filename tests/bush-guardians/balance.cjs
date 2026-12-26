'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=require('./source.cjs');
const {newRun,fresh,buildings,compute,step,special,attack,shots,startWave,helpers,dropLoot,smash,defeat,spawnMob,harvest,behavior,waveEnd}=new Function('$',src+'\nreturn {newRun,fresh,buildings,compute,step,special,attack,shots,startWave,helpers,dropLoot,smash,defeat,spawnMob,harvest,behavior,waveEnd}')(()=>null);
const max=fresh(); max.levels=buildings.map(b=>b[3].length);
assert.deepEqual(max.levels,[4,4,3,3,2,2]);
function build(id,evo){
 const r=newRun(id,'story',max,80);
 r.wave=19;r.evo=evo;r.level=15;r.buffs={might:2,crit:2,focus:1,glass:1};compute(r);startWave(r);
 const b=r.mobs[0];b.arm=0;r.p.x=b.x;r.p.y=b.y;r.p.inv=0;
 return r
}
// One overlapping attack and special, including outbound and return hits.
for(const [id,evo] of [[1,2],[5,0],[5,2],[8,1],[8,2]]){
 const r=build(id,evo),boss=r.mobs[0];
 special(r);attack(r);
 for(let i=0;i<67;i++)shots(r,1/60);
 assert(boss.hp>boss.max*.4,'point blank attack skipped last stand');
 assert(boss.hp<boss.max);
 console.log('Hero',id,'form',evo,'point blank damage',Math.round(boss.max-boss.hp),'of',Math.round(boss.max))
}
let r=build(5,0);r.buffs.focus=3;compute(r);special(r);
assert(r.p.inv<=r.p.cd*.30);
r=build(7,2);r.buffs.focus=3;compute(r);r.p.hp=2;special(r);assert.equal(r.p.hp,3);
r.total=2;r.p.cd=0;special(r);assert.equal(r.p.hp,3);
r.total=7.1;r.p.cd=0;special(r);assert.equal(r.p.hp,4);
r=build(6,0);r.p.rage=2;const hp=r.p.hp;
behavior(r,r.mobs[0],1/60);assert.equal(r.p.hp,hp-1);
r.p.inv=0;r.p.rage=0;behavior(r,r.mobs[0],1/60);assert.equal(r.p.hp,hp-3);
// Base recovery is 1 HP here. A max Spring adds 2 HP only on the even wave.
r=newRun(1,'story',max,5);r.wave=6;startWave(r);r.p.hp=1;waveEnd(r);assert.equal(r.p.hp,2);
r.wave=7;startWave(r);waveEnd(r);assert.equal(r.p.hp,5);
// Advance a warning frame by frame with all other threats disabled.
function warning(move,assist=false){
 let p=fresh();p.settings.assist=assist;
 let r=newRun(4,'story',p,901);r.wave=8;startWave(r);r.spawn=r.zoneCD=100;r.p.inv=0;
 r.cross=.01;step(r,1/60,1,0);
 const z=r.zones.filter(z=>z.cross);
 assert.equal(z.length,assist?0:5);
 if(!assist)assert(z.every(v=>v.t>1&&v.x>r.p.x+v.rad));
 let copy=JSON.parse(JSON.stringify(r));
 for(let t of [r,copy])for(let j=0;j<68;j++)step(t,1/60,move,0);
 assert.deepEqual(r,copy);
 return r.p.max-r.p.hp
}
assert.equal(warning(1),2);assert.equal(warning(-1),0);assert.equal(warning(1,true),0);
// Loot is readable as a pair even at a wall. Full health hearts remain.
r=newRun(0,'wild',fresh(),800);r.kills=109;
const foe=spawnMob(r,'wisp');foe.x=48;defeat(r,foe);
assert.deepEqual(r.drops.map(d=>d.kind),['seed','heart']);
assert(r.drops[0].x>=60&&r.drops[1].x-r.drops[0].x>=30);
r.drops=[];smash(r,r.objects[0],3,2);assert.equal(r.drops.length,2);
r.drops=[];dropLoot(r,'seed',r.p,0);dropLoot(r,'seed',r.p,0);dropLoot(r,'heart',r.p,0);
helpers(r,1/60);assert.equal(r.drops.length,1);assert.equal(harvest(r),4);
assert.deepEqual(r.effects.filter(f=>f.kind==='loot').map(f=>f.num),[4]);
r.p.hp--;helpers(r,1/60);assert.equal(r.p.hp,r.p.max);assert.equal(r.drops.length,0);
assert.equal(r.effects.find(f=>f.item==='heart').num,1);
console.log('Boss burst limits, recovery, warning timing, Assist, resuming and drop feedback passed.');

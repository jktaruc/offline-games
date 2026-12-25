'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=require('./source.cjs');
let cache=fs.readFileSync('tests/bush-guardians/legacy.json','utf8'),storage={getItem(){return cache},setItem(k,v){cache=v}};
const api=new Function('$','localStorage',src+'\nreturn {readProfile,bank,fresh,deal,compute,today,checkBadges,recordRun,migrate,step,takeChoice,special,dodge,newRun,startWave,gifts,combos,spawnMob,smash,helpers,hit,hurt,waveEnd,dailyScore,assign(p){profile=p}}')(()=>null,storage);
const {readProfile,bank,fresh,deal,compute,checkBadges,recordRun,migrate,step,takeChoice,special,dodge,newRun,startWave,gifts,combos,spawnMob,smash,helpers,hit,hurt,waveEnd,dailyScore,assign}=api;
let p=readProfile(),r=p.run;
assert.equal(p.settings.left,true);assert.equal(p.settings.quality,1);assert.equal(p.seeds,370);assert.equal(r.wave,9);assert.equal(r.p.max,20);assert.equal(r.evo,0);assert.equal(r.edition,2);
assert.equal(r.mobs[0].kind,'scorpion');assert.equal(migrate(r).evo,0);assert.deepEqual(p.unlocked,[0,1,2,4]);assert.deepEqual(p.saved,[0]);
const both=(r,n)=>{let copy=JSON.parse(JSON.stringify(r));for(let t of [r,copy])for(let i=0;i<n;i++){
 if(i%122===0)special(t);if(i%186===13)dodge(t,0,1);step(t,1/30,Math.sin(i*.1),Math.cos(i*.1));
}assert.equal(JSON.stringify(r),JSON.stringify(copy))};
both(r,273);assert(r.total>2);console.log('Version 1 profile and in-flight boss resume passed.');
let preset=fresh();preset.levels.fill(2);preset.settings.assist=true;
r=newRun(2,'daily',preset,2);
assert.deepEqual(r,newRun(6,'daily',fresh(),127));assert(!r.assist);
const before=fresh();assign(before);
for(let j=0;j<5;j++){
 assert.equal(r.wave,j);if(r.activeBoss)assert.equal(r.region,r.day.region);
 waveEnd(r);if(j<4)takeChoice(r,0);
}
assert.equal(r.phase,'won');assert(dailyScore(r)>1300);bank(r);
assert(before.daily[r.day.stamp].won);assert.equal(before.wins,0);assert.equal(before.quick,0);
const best=before.daily[r.day.stamp].score;
bank(newRun(0,'daily',fresh()));assert.equal(before.daily[r.day.stamp].score,best);
console.log('Daily seed, hero, equal start, rewards and best-score retention passed.');
p=fresh();assign(p);r=newRun(1,'endless',p,55);
for(let j=0;j<145;j++){
 assert.equal(r.region,Math.floor(j/5)%4);assert.equal(r.wave,j);
 waveEnd(r);
 if(j===24){recordRun(p,r,false);assert.equal(p.bestWave,25)}
 if(r.phase==='gift')assert.equal(new Set(r.choices).size,3);
 takeChoice(r,j%3);assert.equal(r.phase,'fight')
}
bank(r);assert.equal(p.wins,0);assert.equal(p.bestWave,145);assert(p.achieved.includes(9));
console.log('Endless rollover, 145 wave transitions and full gift pool passed.');
for(let j=0;j<4;j++){
 r=newRun(j,'story',fresh(),j);r.wave=5*j+1;startWave(r);r.p.x=r.pod.x;r.p.y=r.pod.y;helpers(r,.11);assert(r.pals.includes(j));assert.equal(r.pod,null);smash(r,r.objects[0],12,2);assert.equal(r.broken,1);
 r.wave+=3;startWave(r);let m=r.mobs[0];m.hp=m.max*.64;m.arm=0;step(r,.01,0,0);assert.equal(m.stage,2);m.hp=m.max*.26;step(r,.01,0,0);assert.equal(m.stage,3);both(r,120);
}
assert.equal(combos.length,11);
for(let j=0;j<10;j++)for(let k=0;k<3;k++){
 r=newRun(j,'story',fresh(),45);r.evo=k;r.wave=14;r.buffs=Object.fromEntries(Object.keys(gifts).map(k=>[k,1]));compute(r);startWave(r);
 for(let key of ['beetle','ant','frog','owl'])spawnMob(r,key);
 both(r,215);const check=o=>{if(typeof o==='number')assert(Number.isFinite(o));else if(o&&typeof o==='object')Object.values(o).forEach(check)};check(r);
}
console.log('All regions, four rescues, three boss stages, 30 forms with all gift combinations and save replay passed.');
r=newRun(2,'quick',fresh(),7);r.evo=2;r.p.hp=1;r.p.inv=0;hurt(r,2);assert(r.phoenix&&r.p.hp>0);r.p.inv=0;hurt(r,100);assert.equal(r.p.hp,0);
p=fresh();p.forms=Array(27).fill(1);p.levels[0]=4;p.unlocked=Array(9).fill(0);assert(checkBadges(p).length===3);assert.deepEqual(checkBadges(p),[]);
console.log('Single-use revival and badge deduplication passed.');

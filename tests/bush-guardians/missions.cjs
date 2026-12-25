'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=require('./source.cjs');
let cache=fs.readFileSync('tests/bush-guardians/legacy.json','utf8');
const storage={getItem(){return cache},setItem(k,v){cache=v}};
const {readProfile,save,bank,fresh,newRun,special,dodge,startWave,helpers,defeat,waveEnd,takeChoice,heroes,
 missionList,activeTarget,dayTasks,dailyProgress,logMissions,starCount,mastery,recruitStatus,purchaseGuardian,boardDay,rewardTab,starLabel,assign}=
 new Function('$','localStorage',src+'\nreturn {readProfile,save,bank,fresh,newRun,special,dodge,startWave,helpers,defeat,waveEnd,takeChoice,heroes,missionList,activeTarget,dayTasks,dailyProgress,logMissions,starCount,mastery,recruitStatus,purchaseGuardian,boardDay,rewardTab,starLabel,assign(p){profile=p}}')(()=>null,storage);

let p=readProfile();
assert.equal(p.settings.trail,'off');
assert.deepEqual(p.unlocked,[0,1,2,4]);
assert.equal(recruitStatus(p,4).owned,true);
assert(!purchaseGuardian(p,4));
assert.equal(p.seeds,370);
assert(p.run.missionDay);
assert(!p.board);
assert.equal(activeTarget(fresh()).id,3);
assert.equal(starLabel(1),'1 star');
p=fresh();p.seeds=50000;
for(let i=0;i<9;i++)assert(!purchaseGuardian(p,i));
assert.equal(p.seeds,50000);
assert.deepEqual(p.unlocked,[0,1,2]);
p.forms=[0];p.seeds=39;
assert(!purchaseGuardian(p,3));
p.seeds++;assert(!purchaseGuardian(p,3));assert(recruitStatus(p,3).needsTrial);p.passedTrials=[3];assert(purchaseGuardian(p,3));assert(!purchaseGuardian(p,3));assert.equal(p.seeds,0);
console.log('Existing recruits retained, seed-only purchases blocked, exact prices and single purchases passed.');

// A suspended run contributes a live preview but its rewards are never immediately spendable.
p=fresh();assign(p);p.target='hero4';p.seeds=40;
let r=p.run=newRun(0,'story',p,32);
special(r);special(r);dodge(r,1,0);dodge(r,1,0);
assert.equal(r.specials,1);assert.equal(r.dodges,1);
function advance(r,evo=0){
 if(r.pod){r.p.x=r.pod.x;r.p.y=r.pod.y;helpers(r,.05)}
 if(r.activeBoss)defeat(r,r.mobs[0]);
 waveEnd(r);if(r.phase!=='won')takeChoice(r,r.phase==='evolve'?evo:0)
}
for(let n=0;n<7;n++)advance(r);
const pristine=JSON.stringify(p);
for(let i=0;i<4;i++){
 const preview=missionList(p,r);
 assert.deepEqual(preview.slice(0,3).map(t=>t.n),[1,2,1]);
 assert(!preview[0].can);assert(!purchaseGuardian(p,3));assert.equal(activeTarget(p,r).id,4);
}
assert.equal(pristine,JSON.stringify(p));save();
p=readProfile();assign(p);r=p.run;
assert.equal(r.specials,1);assert.equal(r.dodges,1);assert.equal(p.target,'hero4');
r.phase='lost';const paid=bank(r);assert.equal(p.seeds,40+paid);
assert.deepEqual(p.saved,[0,1]);assert.equal(p.seen.shade,1);
assert.equal(p.run,null);assert(recruitStatus(p,3).needsTrial);assert(!recruitStatus(p,3).can);
assert.equal(rewardTab({...r,trailRewards:['Golden leaves']}),0);
assert(r.missionWins.some(s=>s.includes('Koala')));
const once=JSON.stringify(p);
assert.equal(bank(r),paid);assert.equal(JSON.stringify(p),once);
assert.equal(cache,once);
r=newRun(0,'endless',p,89);r.bestChain=89;bank(r);
assert(!recruitStatus(p,6).met);
r=newRun(1,'endless',p,90);r.bestChain=90;bank(r);
assert(recruitStatus(p,6).met);
console.log('Live projections, cooldowns, saved progress, defeats, retirement and duplicate banking passed.');

p=fresh();assign(p);p.seeds=595;
function clear(id,evo,mode){
 const r=newRun(id,mode,p,150+evo);r.bestChain=90;
 for(let j=0;j<(mode==='quick'?5:20);j++)advance(r,evo);
 assert.equal(r.phase,'won');bank(r);return r
}
clear(0,0,'story');
assert.deepEqual(missionList(p).slice(0,6).map(t=>t.needsTrial),[true,true,false,true,false,false]);
assert.equal(mastery(p,0),2);
clear(0,0,'quick');assert.equal(mastery(p,0),2);assert(recruitStatus(p,5).met);
clear(1,0,'quick');assert.deepEqual(p.masters,[0]);
clear(1,0,'wild');clear(2,0,'story');
assert(recruitStatus(p,8).met);
p.target='master0';
for(let i=0;i<3;i++)clear(i,1,'quick');
assert(recruitStatus(p,7).met);
for(let i=0;i<3;i++){
 const last=clear(i,2,'quick');
 assert.equal(mastery(p,i),4);assert.equal(last.starsEarned,1)
}
assert.equal(p.target,'');const total=starCount(p);
assert.equal(total,p.board.earned+3);
assert.equal(clear(1,2,'quick').starsEarned,0);
const seeds=p.seeds;
assert(!purchaseGuardian(p,9));
p.passedTrials=[3,4,5,6,7,8];for(let i=3;i<9;i++)assert(purchaseGuardian(p,i));
assert.equal(p.seeds,seeds-595);assert.equal(p.unlocked.length,9);
p.settings.trail='leaf';save();assert.deepEqual(readProfile(),p);
console.log('Boss, form, rescue and crown conditions, mastery stars and saved trail selection passed.');

// 3 x 4 x 5 rotating tasks. Cover every combination and cumulative reward guard.
const date=i=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
p=fresh();const combos=new Set();
for(let day=0;day<60;day++){
 const stamp=date(day),tasks=dayTasks(stamp);
 assert.deepEqual(tasks,dayTasks(stamp));assert.equal(tasks.length,3);
 combos.add(tasks.map(t=>t.key).join(','));
 assert.deepEqual(dailyProgress(p,null,stamp).progress,{});
 const a={missionDay:stamp,kills:120,broken:6,bossWins:1,evo:1,hero:0,dodges:9,specials:9,pickups:10,bestChain:60,wave:4,pals:[0],phase:'won',mode:'daily'};
 const b={...a,hero:1,mode:'quick'};
 logMissions(p,a);logMissions(p,b);logMissions(p,b);
 assert.equal(starCount(p),(day+1)*3);
 assert(tasks.every(t=>p.board.progress[t.key]===t.goal));
}
assert.equal(combos.size,60);
const prior=JSON.stringify(p.board);
logMissions(p,{missionDay:date(1)});assert.equal(JSON.stringify(p.board),prior);
const stamp=date(62);
p=fresh();assign(p);r=newRun(0,'story',p,290);
Object.assign(r,{missionDay:stamp,phase:'lost',wave:5,kills:46,broken:5,pickups:9,pals:[0],specials:8,dodges:8});
bank(r);
assert(r.trailRewards.includes('Golden leaves'));assert.equal(r.starsEarned,2);
assert.equal(starCount(readProfile()),2);
assert.equal(dailyProgress(p,null,date(63)).earned,2);
console.log('60 daily combinations, rollover, star persistence and trail rewards passed.');

p=fresh();assign(p);r=p.run=newRun(1,'quick',p,183);
r.missionDay=date(0);
const [first]=dayTasks(date(0));
p.target='day'+date(0)+first.key;
assert.equal(boardDay(p),date(0));assert.equal(activeTarget(p,r,boardDay(p)).key,p.target);
Object.assign(r,{kills:48,phase:'lost',wave:4,pickups:11});
bank(r);assert.equal(p.target,'');assert.equal(p.board.day,date(0));
assert.equal(rewardTab(r),3);assert.equal(starCount(p),1);
r=newRun(0,'quick',p,184);r.missionDay=date(1);bank(r);
assert.equal(p.board.day,date(1));assert.equal(starCount(p),1);
console.log('Overnight tracking and recruit versus trail reward navigation passed.');

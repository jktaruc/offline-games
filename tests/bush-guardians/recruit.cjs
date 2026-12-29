'use strict';
const assert=require('node:assert/strict');
let cache;
const storage={getItem:()=>cache,setItem(k,v){cache=v}};
const {fresh,createGuardianTrial,step,trialHint,trialStatus,trialBank,recruitStatus,purchaseGuardian,missionList,dist,special,dodge,bank,save,readProfile,assign}=new Function('$','localStorage',require('./source.cjs')+'\nreturn {fresh,createGuardianTrial,step,trialHint,trialStatus,trialBank,recruitStatus,purchaseGuardian,missionList,dist,special,dodge,bank,save,readProfile,assign(p){profile=p}}')(()=>null,storage);
function runBot(r,seconds=80,strategy='active',hz=30){
 const dt=1/hz,hero=r.hero,a=r.trial,p=r.p;
 for(let j=0;j<seconds*hz&&r.phase==='fight';j++){
  let dx=0,dy=0;
  if(strategy==='circle'){
   dx=Math.sin(r.total);dy=Math.cos(r.total);
   if(r.mobs.some(e=>dist(r.p,e)<110))special(r)
  }
  if(strategy==='active'){
   const m=r.mobs.filter(e=>!e.dead&&e.arm<=0).sort((u,v)=>dist(p,u)-dist(p,v))[0];
   let target=a.marks.find(t=>!t.safe&&!t.follow);
   let gap=4;
   if(hero===9&&a.stage===1&&target&&dist(target,p)<100&&p.dashCD<=0)dodge(r,target.x-p.x,target.y-p.y);
   if(hero===9&&a.stage===1)gap=59;
   if(hero===7&&!target)target=a.home;
   if(hero===5){target=a.home;if(m&&dist(m,a.home)<125)special(r)}
   if(hero===6){target={x:410+160*Math.cos(r.total*.77),y:315+154*Math.sin(r.total*.77)}}
   if(target){
    if(dist(p,target)>gap){dx=target.x-p.x;dy=target.y-p.y}
   }else if(m){
    const angle=Math.atan2(m.y-p.y,m.x-p.x);
    const theta=angle+Math.acos(Math.min(1,Math.max(-1,(dist(p,m)-r.stats.range*.5)/45)));
    dx=Math.cos(theta);dy=Math.sin(theta)
   }
   if(hero!==5&&m&&dist(m,p)<110)special(r);
   if(hero===6||hero===8||hero===9&&a.stage>1){
    const z=r.zones.find(z=>dist(p,z)<z.rad&&z.t<.53&&z.t>0);
    if(z){dx=p.x-z.x;dy=p.y-z.y;if(z.t<.36)dodge(r,dx,dy)}
    if(m?.warn>0&&m.warn<.17&&m.move==='charge')dodge(r,Math.cos(m.aim+1.57),Math.sin(m.aim+1.57))
   }
  }
  const n=Math.hypot(dx,dy)||1;
  step(r,dt,dx/n,dy/n)
 }
 return r
}
function ready(){
 const p=fresh();
 p.seeds=995;p.forms=[0,1,2,3,4,5];p.masters=[0,1,2];
 p.saved=[0,1];p.seen={shade:5};p.bestChain=90;
 p.paths=['market','cave','rescue','hunt'];return p
}
for(let id=3;id<=9;id++){
 let p=ready();assign(p);
 assert(!purchaseGuardian(p,id));assert(recruitStatus(p,id).needsTrial);
 const r=createGuardianTrial(id);
 assert.equal(r.hero,id);assert(r.trial);assert(!r.bush);assert(!r.buddy);
 assert(!r.talent);assert(!r.travel);
 const idle=runBot(createGuardianTrial(id),90,'idle');
 assert.equal(idle.phase,'lost','Idle win '+id);
 const circle=runBot(createGuardianTrial(id),90,'circle');
 assert.equal(circle.phase,'lost','Circling won '+id);
 assert.equal(runBot(createGuardianTrial(id),90,'circle',60).phase,'lost','Circling won at 60Hz '+id);
 assert.equal(runBot(createGuardianTrial(id),90,'active',60).phase,'won','Active run failed at 60Hz '+id);
 const before=JSON.stringify(p);
 trialBank(p,idle);assert.equal(JSON.stringify(p),before);
 runBot(r,2);
 assert(trialHint(r));assert(trialStatus(r));p.run=r;save();
 assert.deepEqual(missionList(p,r),missionList(p));
 p=readProfile();assign(p);
 const replay=p.run;
 assert.deepEqual(replay,r);
 runBot(r);runBot(replay);
 assert.deepEqual(replay,r);
 console.log('Trial',id,r.phase,trialStatus(r),r.p.hp+' HP',Math.round(r.total)+'s');
 assert.equal(r.phase,'won','Active trial '+id);
 const n=p.seeds;
 assert.equal(bank(replay),0);assert.equal(bank(replay),0);
 assert.equal(p.seeds,n);assert.equal(replay.seeds,0);assert.equal(p.wins,0);assert.equal(p.runs,0);
 assert.deepEqual(p.passedTrials,[id]);assert.equal(p.run,null);
 assert(recruitStatus(p,id).can);assert(purchaseGuardian(p,id));
 assert(!purchaseGuardian(p,id));assert(!recruitStatus(p,id).needsTrial);
 assert(!recruitStatus(p,id).can)
}
console.log('All seven recruitment trials, idle and circling losses, saved runs, gates and reward isolation passed.');
// A returning player can earn all seven trial marks even if every hero is unlocked.
const existing=fresh();existing.unlocked=[0,1,2,3,4,5,6,7,8,9];assign(existing);
for(let id=3;id<=9;id++){
 const trial=runBot(createGuardianTrial(id,true));
 assert.equal(trial.phase,'won');bank(trial);
 assert.equal(existing.passedTrials.length,id-2);
 assert.equal(existing.target,'');
}
assert(existing.achieved.includes(17));assert.equal(existing.seeds,0);
bank(runBot(createGuardianTrial(3)));
assert.equal(existing.passedTrials.length,7);
console.log('Legacy guardians can earn Seven trials in Assist, without re-purchasing or duplicate credit.');

const fs=require('node:fs'),assert=require('node:assert/strict')
const src=require('./source.cjs');
const api=new Function('$',src+'\nreturn {fresh,newRun,step,special,dodge,heroes,dist,roll,gifts,deal,takeChoice,startWave,harvest,compute,modes,buildings}')(()=>null)
const {fresh,newRun,step,special,dodge,heroes,dist,gifts,deal,takeChoice,startWave,harvest,compute,modes,buildings}=api;
let profile=fresh();
const hz=Math.max(30,Math.min(120,Number(process.argv[7])||30));
for(let i=0;i<heroes.length;i++){
 for(let e=0;e<3;e++){
  let r=newRun(i,'story',profile,i+e);r.wave=2;r.phase='evolve';takeChoice(r,e);assert.equal(r.evo,e);
  r.wave=19;startWave(r);
  for(let j=0;j<180;j++){if(j===46)special(r);if(j===73)dodge(r,1,0);step(r,1/30,Math.sin(j/28),Math.cos(j/28))}
  let copy=JSON.parse(JSON.stringify(r));for(let t of [r,copy])for(let j=0;j<120;j++)step(t,1/30,.3,.3);
  assert.equal(JSON.stringify(copy),JSON.stringify(r));assert(!JSON.stringify(r).includes('NaN'));
 }
}
console.log('All 30 evolutions and deterministic mid-boss resumes passed.')
function simulate(id,mode,seed,bot,lv=0){
 let p=fresh();p.levels=buildings.map(b=>lv==='max'?b[3].length:Math.min(Number(lv)||0,b[3].length));
 p.settings.assist=lv==='assist';
 let r=newRun(id,mode,p,seed),path=[],hp=[];
 let dx=0,dy=0;
 for(let j=0;j<60*hz*24;j++){
  if(r.phase==='lost'||r.phase==='won')return {won:r.phase==='won',wave:r.wave+1,hp:r.p.hp,t:Math.round(r.total),kills:r.kills,seeds:harvest(r),path,line:hp};
  if(r.phase!=='fight'){
   let k=0;hp.push(r.p.hp);
   if(r.phase==='gift'){
    let rank=['orbit','speed','blast','might','venom','ward','regen','frost','life','crit','reach','moon','focus','suck','swift'];
    if(bot==='hunt')k=r.choices.indexOf(r.choices.slice().sort((a,b)=>(rank.includes(a)?rank.indexOf(a):10)-(rank.includes(b)?rank.indexOf(b):10))[0]);path.push(r.choices[k]);
   }else if(r.phase==='evolve')k=seed%3;
   takeChoice(r,k)
  }
  if(bot!=='idle'){
   let a=r.clock*1.04;dx=Math.cos(a);dy=Math.sin(a);
   if(bot==='hunt'){
    let m=r.mobs.slice().sort((a,b)=>dist(a,r.p)-dist(b,r.p))[0],p=r.p;
    if(m){let d=dist(p,m),t=Math.atan2(m.y-p.y,m.x-p.x),k=Math.max(-1,Math.min(1,(d-Math.min(r.stats.range*.65,100))/55));
     let v=t+Math.acos(k);dx=Math.cos(v);dy=Math.sin(v)
    }
    let danger=r.zones.find(z=>dist(z,p)<z.rad+3);
    if(danger&&danger.t<.6){a=Math.atan2(p.y-danger.y,p.x-danger.x);dx=Math.cos(a);dy=Math.sin(a);if(danger.t<.3)dodge(r,dx,dy)}
   }
   if(r.mobs.some(e=>e.arm<=0&&dist(e,r.p)<124))special(r)
  }
  step(r,1/hz,dx,dy)
 }
 return {wave:r.wave+1,t:Math.round(r.total),hp:r.p.hp,stalled:r.mode!=='endless'}
}
// Replay 108 consecutive weekly builds. Each controller faces identical seeds.
if(process.argv[2]==='weeks'){
 const now=Date.now,start=Date.parse('2026-12-21T16:00:00Z');
 const count=108,results={};
 try{
  for(const bot of ['hunt','circle','idle']){
   let wins=0;
   for(let i=0;i<count;i++){
    Date.now=()=>start+7*i*86400000;
    const trial=simulate(0,'weekly',42,bot);
    assert(!trial.stalled,'Weekly challenge stalled at week '+i);
    wins+=Number(trial.won);
   }
   results[bot]=wins;
   console.log('Weekly',bot,wins+'/'+count);
  }
 }finally{Date.now=now}
 assert.equal(results.idle,0,'An idle player should not beat a weekly boss');
 assert(results.hunt>results.circle,'Dodging should outperform continuous circling');
 process.exit()
}
if(process.argv[2]==='economy'){
 for(const mode of ['quick','story','wild','legend'])for(const bot of ['circle','hunt']){
  const rewards=[];
  for(let id=0;id<3;id++)for(let seed=173;seed<178;seed++){
   const result=simulate(id,mode,seed,bot);
   assert(!result.stalled&&Number.isSafeInteger(result.seeds)&&result.seeds>=0);
   rewards.push(result.seeds)
  }
  rewards.sort((a,b)=>a-b);
  console.log(mode,bot,'base harvest (min, median, max)',rewards[0],rewards[7],rewards[14])
 }
 process.exit()
}
if(!process.argv[2]){console.log("Smoke tests passed.");process.exit()}
for(let mode of process.argv[2].split(','))for(let bot of process.argv[3].split(',')){
 for(let i=0;i<heroes.length;i++){
  let a=Array.from({length:+process.argv[4]},(_,j)=>simulate(i,mode,(+process.argv[6]||173)+j,bot,process.argv[5]||0));
  console.log(mode,bot,heroes[i].id,a.filter(x=>x.won).length+'/'+a.length, a.map(s=>s.wave+':'+s.t+'s/'+s.hp+(s.stalled?' STALL':'')).join(' '))
 }
}

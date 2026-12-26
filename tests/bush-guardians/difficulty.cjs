// From the project root: node tests/difficulty.cjs story decent 25
// Arguments: mode, controller, seeds per starter, upgrade profile, first seed.
// Against the published repo use node tests/bush-guardians/difficulty.cjs ...
'use strict';
const assert=require('node:assert/strict');
const {newRun,step,fresh,dist,takeRoute,takeChoice,special,dodge,harvest}=new Function('$',require('./source.cjs')+
 '\nreturn {newRun,step,fresh,dist,takeRoute,takeChoice,special,dodge,harvest}')(()=>null);
const [mode='story',bot='decent',count='25',level='fresh',first='7311']=process.argv.slice(2);
assert(['quick','story','wild','legend'].includes(mode));
assert(['decent','clumsy','random'].includes(bot));
assert(['fresh','high'].includes(level));
// Same route, evolution, gift and special policy for all three controllers.
// Random means only steering is random. Its RNG never modifies the game seed.
assert(Number.isInteger(+count)&&+count>0&&Number.isSafeInteger(+first));
const hz=60,period=bot==='decent'?18:30;
const gifts=['speed','orbit','blast','might','ward','regen','venom','frost','life','crit','reach','focus','swift','moon','suck'];
function choose(r){
 if(r.phase==='region'){
  const route=['hunt','market','rescue','cave'].find(key=>r.travel.fork.includes(key));
  if(takeRoute(r,route,2))return
 }
 let index=0;
 if(r.phase==='evolve')index=[0,0,2][r.hero]; // Fortress, Thunder Striker, Solar Phoenix
 if(r.phase==='gift'){
  const pick=gifts.find(g=>r.choices.includes(g));
  if(pick)index=r.choices.indexOf(pick)
 }
 takeChoice(r,index)
}
function simulate(hero,seed){
 const p=fresh();
 if(level==='high')p.levels=[3,3,2,2,1,2];
 const r=newRun(hero,mode,p,seed);
 let dx=0,dy=0,delay=0,peak=0,checks=0,nearCap=0,rs=(seed^0xb5297a4d)>>>0;
 // Separate input RNG. Never draw from the game's loot/spawn sequence.
 function random(){rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296}
 for(let frame=0;frame<hz*1200;frame++){
  if(r.mobs.length>peak)peak=r.mobs.length;
  if(r.phase==='lost'||r.phase==='won')return {won:r.phase==='won',wave:r.wave+1,peak,nearCap,checks,base:harvest(r),dashes:r.dodges};
  if(r.phase!=='fight'){choose(r);delay=0;continue}
  if(delay--<=0){
   delay=period-1;checks++;if(r.mobs.length>=30)nearCap++;
   const player=r.p;
   let closest,range=Infinity;
   for(const e of r.mobs){
    const d=dist(player,e);
    if(d<range){closest=e;range=d}
   }
   if(range<124)special(r);
   let angle;
   if(bot==='random'){
    angle=random()*Math.PI*2
   }else{
    // Circle the nearest enemy at weapon range. Both bots seek the yellow cages.
    const m=closest,goal=r.pod;
    angle=m?Math.atan2(m.y-player.y,m.x-player.x)+Math.acos(Math.max(-1,Math.min(1,(range-Math.min(100,r.stats.range*.65))/55))):r.clock;
    if(goal)angle=Math.atan2(goal.y-player.y,goal.x-player.x);
    const hazard=r.zones.find(z=>z.t>0&&z.t<.7&&dist(z,player)<z.rad+6);
    const charging=m&&m.move==='charge'&&m.warn>0&&m.warn<.4&&range<235;
    if(hazard)angle=Math.atan2(player.y-hazard.y,player.x-hazard.x);
    else if(charging)angle=m.aim+Math.PI/2;
    if((hazard&&hazard.t<.32||charging)&&(bot==='decent'||random()<.08))dodge(r,Math.cos(angle),Math.sin(angle))
   }
   dx=Math.cos(angle);dy=Math.sin(angle)
  }
  step(r,1/hz,dx,dy)
 }
 throw Error('Stalled '+[hero,seed,mode,bot])
}
const list=[],wins=[];
for(let hero=0;hero<3;hero++){
 const results=Array.from({length:Number(count)},(_,i)=>simulate(hero,+first+i));
 list.push(...results);wins.push(results.filter(r=>r.won).length)
}
const n=list.length,sum=k=>list.reduce((s,r)=>s+r[k],0),rewards=list.filter(r=>r.won).map(r=>r.base).sort((a,b)=>a-b);
const losses={};for(const r of list)if(!r.won)losses[r.wave]=(losses[r.wave]||0)+1;
console.log(JSON.stringify({mode,bot,level,first,n,wins,total:sum('won'),pct:+(100*sum('won')/n).toFixed(1),avgDodge:+(sum('dashes')/n).toFixed(1),peak:Math.max(...list.map(x=>x.peak)),busyPct:+(100*sum('nearCap')/sum('checks')).toFixed(2),medianBase:rewards[Math.floor(rewards.length/2)],losses}))

// Runs inside the actual game page. Only play actions, no damage or HP edits.
// Record an unwounded or wounded live encounter in every region of a winning run.
module.exports=function expedition({snapshot,seed=90001}={}){
 const json=x=>JSON.parse(JSON.stringify(x));
 const p=fresh();p.settings.assist=true;p.levels=buildings.map(b=>b[3].length);
 const r=snapshot||newRun(0,'story',p,seed),scenes={};
 const priority=['orbit','speed','blast','might','venom','ward','regen','frost','life','crit','reach','moon','focus','suck','swift'];
 let x=0,y=0,n=0;
 for(let t=0;t<60*1200;t++){
  if(r.phase==='lost'||r.phase==='won')break;
  if(r.phase!=='fight'){
   const key=priority.find(g=>r.choices.includes(g));
   takeChoice(r,r.phase==='gift'&&key?r.choices.indexOf(key):0);n=0;continue
  }
  if(!snapshot&&r.kills>0){
   const type=r.activeBoss?'boss':'rival',label=type+r.region;
   const alive=r.mobs.some(e=>(r.activeBoss?e.boss:e.hunt)&&e.arm<=0&&e.hp>0);
   if(!scenes[label]&&r.clock>2&&alive&&Object.keys(r.buffs).length)scenes[label]=json(r)
  }
  if(n++%18===0){
   const m=r.mobs.reduce((best,e)=>!best||dist(e,r.p)<dist(best,r.p)?e:best,null);
   const a=m?dist(m,r.p):Infinity;
   if(a<124)special(r);
   let angle=m?Math.atan2(m.y-r.p.y,m.x-r.p.x)+Math.acos(Math.max(-1,Math.min(1,(a-Math.min(100,r.stats.range*.65))/55))):r.clock;
   if(r.pod)angle=Math.atan2(r.pod.y-r.p.y,r.pod.x-r.p.x);
   const hazard=r.zones.find(z=>z.t>0&&z.t<.7&&dist(z,r.p)<z.rad+6);
   const charging=m&&m.move==='charge'&&m.warn>0&&m.warn<.4&&a<235;
   if(hazard)angle=Math.atan2(r.p.y-hazard.y,r.p.x-hazard.x);
   else if(charging)angle=m.aim+Math.PI/2;
   x=Math.cos(angle);y=Math.sin(angle);
   if(hazard&&hazard.t<.32||charging)dodge(r,x,y)
  }
  step(r,1/60,x,y)
 }
 if(!snapshot){
  // Boss waves exclude rivals in real play. Also exercise the loader with
  // a combined stress fixture using the same region's two genuine snapshots.
  for(let k=0;k<4;k++){
   const boss=scenes['boss'+k],rival=scenes['rival'+k];
   if(!boss||!rival)continue;
   const both=scenes['combined'+k]=json(boss);
   both.wildRivals=json(rival.wildRivals);
   for(const m of rival.mobs.filter(e=>e.hunt)){
    const clone=json(m);clone.id=both.nextId++;both.mobs.push(clone)
   }
  }
 }
 return {scenes,result:json({phase:r.phase,hp:r.p.hp,kills:r.kills,wave:r.wave,seed:r.seed,gifts:r.buffs,seeds:r.seeds})}
}

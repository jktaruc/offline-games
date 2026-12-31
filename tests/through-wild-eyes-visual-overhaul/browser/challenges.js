() => {
 const g=window.__twe,$=id=>document.getElementById(id);
 const slots=tree=>g.branches.siblings({tree,id:-1}).filter(s=>s.r>=.012&&s.height>3);
 window.challenge=(sp,i)=>{
  const info=[];
  try {
   g.save.settings.tips=false;
   g.setMode('free');if(sp!==g.animal.species.id)g.setSpecies(sp);
   g.hud.openMenu();$('mCareer').click();document.querySelectorAll('[data-go]')[i].click();
   const a=g.animal,run=g.run,m=run.mission,id=run.def.id,home=a.site;
   const seat=s=>{if(!s)throw Error('missing site');a.placeOnSite(s);tick(3)};
   const eat=n=>{
     if (!n) throw Error('missing food');
     seat(slots(n.tree)[0]);
     const before=n.uses;
     $('bLand').click();tick(95);
     if(n.uses>=before)throw Error('no nectar taken '+n.tree);
     info.push([n.tree,g.run?.target()?.tree,g.rec().stats.pollinated]);};
   const skim=()=>{const r=g.riverPoint();a.act('takeoff');a.state='fly';a.site=null;a.pos.set(r.x,g.env.waterLevel+.46,r.z);a.speed=6;a.vy=0;tick(5)};
   const camp=g.camp.sites.find(s=>s.height>6&&Math.hypot(s.bottom.x-372,s.bottom.z+472)<35);
   const approach=s=>{a.act('takeoff');a.state='fly';a.site=null;a.pos.copy(s.top);a.pos.y+=3;a.act('perchAt',{site:s});tick(75)};
   tick(3);
   if(id==='sc_agility') {
    for(const c of run.cps.filter(c=>c.type==='ring')) {
     a.state='fly';a.site=null;a.pos.copy(c.c).addScaledVector(c.n,-.1);a.yaw=Math.atan2(-c.n.x,-c.n.z);a.speed=11;a.vy=0;tick(2);
    }
    seat(home);
   } else if(id==='sc_perch') {
    for(const c of run.cps)seat(c.site);
   } else if(id==='sc_steward') {
    approach(m.sites[0]);approach(m.sites[1]);info.push(m.phase);
    for(let j=0;j<70&&m.phase==='warn';j++){tick(12);const p=g.kit.walkerObj.pos;if(Math.hypot(p.x-m.patch.x,p.z-m.patch.z)<42)$('bCall').click()}
    info.push(m.phase);a.placeOnGround(m.refuge.x,m.refuge.z,0);tick(251);info.push(m.phase);seat(slots(m.roost.tree)[0])
   } else if(id==='ff_forage') {
    for(let j=0;j<3;j++){
     const n=g.res.nodes.filter(n=>n.kind==='blossom'&&n.uses&&!n.dormant&&slots(n.tree).length&&n.tree!==g.lastBlossomTree)
       .sort((x,y)=>Math.hypot(a.pos.x-x.x,a.pos.z-x.z)-Math.hypot(a.pos.x-y.x,a.pos.z-y.z))[0];
     eat(n)
    }
    run.t=run.def.limit-.05;tick(3)
   } else if(id==='ff_return'){skim();seat(camp)}
   else if(id==='ff_pathfinder'){eat(m.food);eat(m.food);skim();seat(camp)}
   return {id,info,done:!g.run&&!!g.save.career[id]?.runs,step:g.run?.text(),summary:$('sumBody').querySelector('h2')?.innerText,saved:g.save.career[id]?.runs}
  } catch(e) {return {sp,i,info,error:e.stack.slice(0,200)}}
 }
}

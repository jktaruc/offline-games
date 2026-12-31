() => {
 const g=window.__twe,$=id=>document.getElementById(id);
 const click=id=>$(id).click(),near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),camp={x:372,z:-472};
 const slots=(tree)=>g.branches.siblings({tree,id:-1}).filter(s=>s.r>.016&&s.height>4);
 const grass=()=>g.res.nodes.filter(n=>n.kind==='lawn'&&n.uses);
 const stop=()=>g.story?.step?.id||($('summary').classList.contains('on')?$('sumBody').querySelector('h2').innerText:'idle');
 const seat=s=>{if(!s)throw Error('no branch');g.animal.placeOnSite(s);g.onEvent('grip','perch');tick(2)};
 const ground=n=>{g.animal.placeOnGround(n.x,n.z,0);tick(3)};
 const eat=n=>{
  if(!n)throw Error('no food');
  if(n.tree!=null)seat(slots(n.tree)[0]);else ground(n);
  if(g.food?.kind!==n.kind)throw Error('wanted '+n.kind+' got '+g.food?.kind);
  const uses=n.uses;click('bLand');tick(96);
  if(n.uses>=uses)throw Error('no meal '+n.kind);
 };
 const food=(kind,exclude=new Set())=>g.res.nodes.find(n=>n.kind===kind&&n.uses&&!n.dormant&&!exclude.has(n.tree)&&(n.tree==null||slots(n.tree).length));
 const atCamp=(check=()=>true)=>g.camp.sites.find(s=>s.r>.013&&near(s.bottom,camp)<40&&check(s));
 const flock=()=>{const c=g.flock.centre();ground({x:c.x+3,z:c.z});click('bCall');tick(5)};
 const skim=()=>{
  // Start inside a clear reach, not on a bank where the first step can
  // leave the river. The flight motor must still emit its own skim event.
  const marker=g.riverPoint(),a=g.animal;
  let p;
  for(let radius=0;radius<=24&&!p;radius+=2)for(let k=0;k<16&&!p;k++){
    const x=marker.x+radius*Math.cos(k*Math.PI/8),z=marker.z+radius*Math.sin(k*Math.PI/8);
    if([-2,0,2].every(dx=>[-2,0,2].every(dz=>g.env.overWater(x+dx,z+dz)&&
      g.env.roofAt(x+dx,z+dz)===-Infinity)))p={x,z};
  }
  if(!p)throw Error('no open river reach near the marker');
  a.act('takeoff');a.state='fly';a.site=null;a.pos.set(p.x,g.env.waterLevel+.46,p.z);a.speed=6;a.vy=0;tick(3);
 };
 const long=(n,id)=>{for(let k=0;k<n&&stop()===id;k+=15)tick(15)};
 const firstDay=()=>{
  const t=g.animal.site?.tree;
  const s=g.branches.treesNear(g.animal.pos.x,g.animal.pos.z,65).filter(x=>x!==t).flatMap(slots);
  seat(s[0]);click('bSense');tick(3);eat(grass()[0]);eat(food('water'));flock();
  // Sharing an occupied perch causes an alarm. Wait at a distinct
  // nearby grip while both birds settle, especially with the Low flock of two.
  for(let i=0;i<160&&stop()==='flock';i++){
    const birds=g.flock.birds,c=g.flock.centre();
    if(!g.story.flags.joined&&i%8===0){
      ground({x:c.x+3,z:c.z});click('bCall');
    }
    if(i%4===0){
      const nearby=g.branches.treesNear(c.x,c.z,36).flatMap(slots)
        .filter(s=>birds.every(b=>b.pos.distanceTo(s.top)>2));
      const count=s=>g.flock.nearPlayer({pos:s.top},29);
      const best=nearby.sort((u,v)=>count(v)-count(u)||near(c,u.top)-near(c,v.top))[0];
      if(best&&(i===0||count(best)>=2))seat(best);
    }
    long(15,'flock');
  }
  if(stop()==='roost'){g.clock.h=g.clock.sunset-.8;tick(2);seat(slots(g.flock.roostTree)[0])}
 };
 const firstNight=()=>{
  ground({x:300,z:210});tick(18);click('bSense');tick(4);
  eat(food('blossom'));eat(food('blossom',g.story.flags.blossomTrees));skim();seat(atCamp());
 };
 window.chapter=(sp,i)=>{
  const states=[];
  try {
   if(g.paused)g.hud.closeMenu();
   g.setMode('free');if(g.animal.species.id!==sp)g.setSpecies(sp);
   g.save.settings.tips=false;g.rec().life.chapter=Math.max(i-1,0);
   g.setMode(i===0?'story':'life',{restart:true});tick(3);
   const a=g.animal,st=g.story,def=st.def.id;
   const log=()=>states.push(stop());log();
   switch(def){
    case 'firstDay':case 'c2':firstDay();break;
    case 'firstNight':case 'f2':firstNight();break;
    case 'c1': {
     for(let k=0;k<5&&stop()==='hop';k++){click('bAlt');tick(25)}
     log();const parent=g.kit.parent;
     if(stop()==='parent')seat(parent.a.site);
     log();for(let j=0;j<24&&parent.at!=='lawn';j++)tick(25);ground(parent.pos);tick(4);log();
     if(stop()==='feed')eat(g.kit.patch||grass().sort((a,b)=>near(a,parent.pos)-near(b,parent.pos))[0]);break}
    case 'c3': {
     for(let k=0;k<4&&stop()==='places';k++){ground(g.kit.nextPlace(st.flags));tick(19)}
     log();for(const n of grass().slice(0,3))eat(n);
     log();ground(g.kit.nearestRoof());g.onEvent('touchdown','ground');tick(4);
     log();
     for(let i=0;i<4&&stop()==='rings';i++){const r=g.kit.ringRun.next();a.state='fly';a.site=null;a.pos.copy(r.c);a.speed=8;tick(2)}break}
    case 'c4': {
     flock();log();const n=g.kit.patch;
     const v=g.branches.treesNear(n.x,n.z,36).flatMap(slots).filter(s=>s.height>6).sort((u,v)=>near(n,u.top)-near(n,v.top))[0];
     seat(v);long(1900,'watch');log();
     if(stop()==='alarm'){for(let j=0;j<75&&stop()==='alarm';j++){tick(12);if(near(g.kit.walkerObj.pos,n)<43)click('bCall')}}
     log();if(stop()==='lead'){
       // Retargeting depends on the player being airborne. Fly the route,
       // then allow time for the alarm and rest cycles to finish.
       const patch=g.kit.patch2;
       pilot('objective',35);
       if(stop()==='lead'&&(a.state!=='ground'||near(a.pos,patch)>patch.r))ground(patch);
       long(2400,'lead');
     }break}
    case 'c5':{
     flock();log();click('bSense');tick(2);const nest=g.kit.hollows.list[0];seat(nest);log();
     for(let k=0;k<3;k++){eat(grass()[0]);seat(nest)}
     log();long(620,'fledge');break}
    case 'f1':{
     for(let j=0;j<4;j++)seat(atCamp(s=>!st.flags.campTrees.has(s.tree)));
     log();click('bAlt');tick(25);click('bCall');tick(2);log();
     if(g.kit.mother)seat(g.kit.mother.a.site);break}
    case 'f3':{
     for(let j=0;j<3;j++)eat(food('blossom',st.flags.blossomTrees));
     log();eat(food('fig'));log();ground({x:50,z:400});tick(12);seat(atCamp());break}
    case 'f4': {
     seat(atCamp(s=>s.height>8));log();seat(atCamp(s=>s.height<7));log();
     g.clock.h=g.clock.sunset-.31;tick(8);log();skim();break}
    case 'f5':{
     for(let j=0;j<2;j++)eat(food('blossom',st.flags.blossomTrees));
     log();seat(g.kit.crecheSpot);log();
     for(let j=0;j<2;j++)eat(food('blossom',st.flags.blossomTrees));
     log();seat(g.kit.crecheSpot);log();
     g.onAction('primary-down');g.input.stick.id=91;g.input.stick.x=.4;
     g.input.held.primary=true;tick(810);g.input.stick.id=null;g.input.held.primary=false;states.push(Math.floor(g.kit.pupF.lesson));seat(g.kit.crecheSpot);long(500,'pupflight');break}
   }
   log();const unsettled=g.story&&sp==='cockatoo'?{mode:g.flock.mode,joined:st.flags.joined,
     player:a.state,near:g.flock.nearPlayer(a,30),birds:g.flock.birds.map(b=>[b.state,b.pos.distanceTo(a.pos),b.brain.rest])}:undefined;
   return {def,states,unsettled,passed:!g.story&&/complete/i.test(stop()),errors:g.nanFixes||0};
  }catch(e){return {sp,i,states,at:stop(),error:e.stack.slice(0,200)}}
 };
}

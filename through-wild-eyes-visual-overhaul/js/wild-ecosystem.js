// Only a handful of affected places persist. The live layout owns all meshes,
// actors and branch indices. Never transfer an ecological change to a neighbour.
import { CAMP } from './ambient.js?v=a9fa3c7d43';
import { FOOD } from './resources.js?v=a9fa3c7d43';
import { advanceMemory, caution, foodKey, foods, manual, mealMemory, memory, point, restoreForage, supported } from './wild-memory.js?v=a9fa3c7d43';
import { advanceHabitat, closed, distance, homeKey, inRange, nodeKey, usableFood, wildRecord } from './wild-goals.js?v=a9fa3c7d43';

const bird=g=>g.animal.species.id==='cockatoo';
const hours=g=>memory(g)?.hours||0;
const clean=new WeakSet();
const recent=(a,n)=>Array.isArray(a)?a.slice(0,n):[];
const location=(v,kind)=>typeof v==='string' && v.startsWith(kind+'@') &&
  foodKey(kind==='lawn'?'cockatoo':'flyingfox',v);
const exact=(g,key)=>g.res.nodes.find(n=>nodeKey(n)===key);
const danger=(g,n)=>g.eco.threats.some(t=>distance(t,n)<Math.max(25,t.r||0) &&
  (t.kind==='crew'||n.kind==='lawn' && ['dog','crowd'].includes(t.kind)));

export function ecosystem(g,create=false) {
  if(!supported(g.animal.species.id)) return null;
  const raw=g.rec().wild?.ecosystem;
  if(clean.has(raw)) return raw;
  if((Number.isInteger(raw?.v)&&raw.v>1)||(!create&&!raw)) return null;
  const m=memory(g,create);
  if(!m) return null;
  const time=m.hours, r=raw?.v===1?raw:{}, e={v:1};
  const future=(v,max)=>Number.isFinite(v)&&v>time&&v<=time+max;
  if(bird(g)) {
    e.lawns=[];
    for(const p of recent(r.lawns,8)) {
      if(!location(p?.key,'lawn') || e.lawns.some(x=>x.key===p.key)) continue;
      const patch={key:p.key};
      for(const key of ['first','quiet','thin','flock']) if(future(p[key],key==='thin'?36:12)) patch[key]=p[key];
      if(Object.keys(patch).length>1) e.lawns.push(patch);
    }
  } else {
    e.damage=[];
    for(const p of recent(r.damage,4)) if(location(p?.key,'blossom') && future(p.until,24) &&
      !e.damage.some(x=>x.key===p.key)) e.damage.push({key:p.key,until:p.until});
    for(const key of ['pollen','seed','flower']) {
      const p=r[key];
      if(location(p?.key,'blossom') && future(p.until,key==='pollen'?12:24)) e[key]={key:p.key,until:p.until};
    }
    if(typeof r.shade?.key==='string' && /^-?\d{1,5}\/-?\d{1,5}$/.test(r.shade.key) && future(r.shade.until,6))
      e.shade={key:r.shade.key,until:r.shade.until};
  }
  clean.add(e);
  return wildRecord(g).ecosystem=e;
}
function lawn(g,n) {
  const e=ecosystem(g,true);
  if(!e) return null;
  const key=nodeKey(n),i=e.lawns.findIndex(p=>p.key===key);
  const p=i<0?{key}:e.lawns.splice(i,1)[0];
  e.lawns.unshift(p);
  if(e.lawns.length>8) e.lawns.pop();
  return p;
}
export function lawnState(g,n) {
  if(!bird(g)||n?.kind!=='lawn'||!['free','survival'].includes(g.mode)) return null;
  return ecosystem(g)?.lawns.find(p=>p.key===nodeKey(n));
}
export function avoidLawn(g,n) {
  const p=lawnState(g,n);
  return !!p && (p.quiet>hours(g)||p.thin>hours(g));
}
function notice(g,text) {
  if(g.mode==='survival'?!g.rec().wild?.quiet:g.save.settings.suggestions) g.hud.toast(text,3200);
}

// Called exactly once after a real portion has been removed. The third missing
// portion delays the next seed crop once, even when several birds share a lawn.
export function forage(g,n,who='meals',role=null,safe=true) {
  if(!manual(g)||!supported(g.animal.species.id)||!g.res.nodes.includes(n)) return;
  if(bird(g) && n.kind==='lawn' && n.uses===2 && n.regrow>0) {
    const p=lawn(g,n),t=hours(g);
    if(p && !(p.thin>t)) {
      n.regrow=Math.min(12,n.regrow+6);
      p.thin=t+n.regrow/(g.res.renew||1);
      notice(g,'This lawn needs longer to recover. Try another patch.');
    }
  }
  const learned=mealMemory(g,n,who,role,safe);
  if(!learned||bird(g)||n.kind!=='blossom'||who!=='meals') return learned;
  const e=ecosystem(g,true), t=hours(g);
  if(!e) return learned;
  const key=nodeKey(n);
  // Guided pollen flights have their own delayed reward when the route ends.
  if(e.pollen && e.pollen.until>t && e.pollen.key!==key && !e.seed && !wildRecord(g).guided) {
    e.seed={key,until:t+24};
    notice(g,'Pollen carried between gums. Check for new flowers tomorrow.');
  }
  e.pollen={key,until:t+12};
  return learned;
}

// A flock alarm is a single event, even if several birds take off together.
export function scatter(g,alarm) {
  if(!manual(g)||!bird(g)||!['dog','crew','crowd','person'].includes(alarm.kind) ||
      distance(g.animal.pos,alarm)>100) return;
  const n=g.res.nodes.find(n=>n.kind==='lawn' && distance(n,alarm)<n.r+8);
  if(!n) return;
  const p=lawn(g,n), t=hours(g);
  if(!p||p.quiet>t) return;
  if(p.first>t) {
    p.quiet=t+12;delete p.first;
    notice(g,'Two alarms here. The flock will feed elsewhere for 12 game hours.');
  } else p.first=t+12;
  g.persist();
}
function compete(g,dt) {
  const flock=g.flock;
  const watch=g.grazing ||= new Map();
  const active=new Set();
  for(const a of flock.birds) {
    const n=a.brain.node;
    if(a.parked||a.state!=='ground'||!a.brain.foraging||n?.kind!=='lawn'||n.uses<2||
       distance(a.pos,n)>n.r || distance(g.animal.pos,n)>95 || !g.res.nodes.includes(n) ||
       danger(g,n)||avoidLawn(g,n)||lawnState(g,n)?.flock>hours(g) ||
       g.feeding===n||g.food===n||g.dyn.target()===n||g.pair?.company?.scout?.node===n||
       g.pair?.company?.trip?.meal===n || (g.growth?.meal===n &&
         (g.growth.active || g.growth.leading)) || active.has(n)) continue;
    active.add(n);
    const elapsed=(watch.get(n)||0)+dt;
    if(elapsed<5) {watch.set(n,elapsed);continue;}
    const p=lawn(g,n);
    if(!p) continue;
    p.flock=hours(g)+6;
    watch.delete(n);
    g.res.consume(n);
    forage(g,n,'flock',null,false);
    notice(g,'The flock ate here. '+n.uses+' portions left.');
    g.persist();
  }
  for(const n of watch.keys()) if(!active.has(n)) watch.delete(n);
}

// Real, reachable grips in a shaded part of the existing camp.
function safeShade(g,s) {
  return s.r>=.012 && s.height>3 && !closed(g,s.tree) && inRange(g,s.bottom) &&
    distance(s.bottom,CAMP)<CAMP.r-2 && g.env.floor(s.bottom.x,s.bottom.z)<s.bottom.y-1 &&
    !danger(g,s.bottom) && g.eco.shaded?.({state:'hang',site:s,pos:s.bottom});
}
export function refuge(g) {
  if(g.animal.species.id!=='flyingfox'||!['free','survival'].includes(g.mode)) return null;
  const shade=ecosystem(g)?.shade;
  if(!shade||shade.until<=hours(g)) return null;
  return g.camp.sites.find(s=>homeKey(g,s.tree)===shade.key && safeShade(g,s))||null;
}
function heatShift(g) {
  if(g.eco.heat<.75||refuge(g)) return;
  const site=g.camp.sites.filter(s=>safeShade(g,s)).sort((a,b)=>distance(b.bottom,CAMP)-distance(a.bottom,CAMP))[0];
  if(!site) return;
  const e=ecosystem(g,true);
  if(!e) return;
  e.shade={key:homeKey(g,site.tree),until:hours(g)+6};g._foodAcc=0;
  notice(g,'The heat has moved part of the camp into shade. Follow them home.');
  g.persist();
}
export function watchHabitat(g,dt) {
  if(!manual(g)||!supported(g.animal.species.id)) return;
  g.habitatScan=(g.habitatScan||0)+dt;
  if(g.habitatScan<.5) return;
  const step=Math.min(.6,g.habitatScan);
  g.habitatScan=0;
  if(bird(g)) compete(g,step);
  else heatShift(g);
}

// Storm loss applies only to gums actually stripped by Ecology. The last
// viable sites are left open and recovery never replaces a closed tree.
export function stormLoss(g,done) {
  if(!manual(g)||g.animal.species.id!=='flyingfox') return;
  const known=memory(g)?.food;
  if(!known?.length) return;
  const hit=done.filter(n=>n.dormant && n.kind==='blossom' && known.some(f=>f.key===nodeKey(n)));
  if(!hit.length) return;
  const e=ecosystem(g,true);
  if(!e) return;
  for(const n of hit) {
    const key=nodeKey(n);
    e.damage=[{key,until:hours(g)+24},...e.damage.filter(p=>p.key!==key)].slice(0,4);
    if(e.flower?.key===key) delete e.flower;
    const f=known.find(f=>f.key===key);
    delete f.left;delete f.due;
  }
  g.persist();return true;
}
export function damaged(g,n) {
  if(g.mode==='free' && g.park?.habitat?.damaged?.(n))return true;
  return g.animal.species.id==='flyingfox' && ['free','survival'].includes(g.mode) &&
    !!ecosystem(g)?.damage.some(x=>x.key===nodeKey(n)&&x.until>hours(g));
}
export function resumeHabitat(g) {
  g.habitatScan=0;g.grazing?.clear();g._foodAcc=0;
  if(g.mode!=='free'||!supported(g.animal.species.id)) return;
  if(!g.started) g.clock.day=1+Math.floor(hours(g)/24);
  if(bird(g)) return;
  const e=ecosystem(g);
  if(!e) return;
  for(const p of e.damage) {
    const n=exact(g,p.key);
    if(n && !n.dormant && g.res.nodes.some(x=>x!==n&&x.kind==='blossom'&&usableFood(g,x))) g.res.strip(n);
  }
  const n=e.flower && exact(g,e.flower.key);
  if(n && n.dormant && !damaged(g,n)) {
    g.res.bloom(n);
    restoreForage(g.save,g.res,FOOD,n);
  }
}
export function openGum(g,e,p) {
  const origin=point(p.key);
  const pick=g.res.nodes.filter(n=>n.kind==='blossom' && n.dormant && !damaged(g,n) &&
    !danger(g,n) && usableFood(g,{...n,uses:1,dormant:false})).sort((a,b)=>
    distance(a,origin)-distance(b,origin) || nodeKey(a).localeCompare(nodeKey(b)))[0];
  if(!pick) return null;
  g.res.bloom(pick);pick.found=true;g._foodAcc=0;
  e.flower={key:nodeKey(pick),until:hours(g)+24};
  return pick;
}
function expire(g,e,time) {
  if(bird(g)) {
    for(const p of e.lawns) for(const field of ['flock','first','quiet','thin']) if(p[field]<=time) delete p[field];
    e.lawns=e.lawns.filter(p=>Object.keys(p).length>1);
    return;
  }
  if(e.pollen?.until<=time) delete e.pollen;
  if(e.flower?.until<=time) delete e.flower;
  if(e.shade?.until<=time) delete e.shade;
  let message='';
  e.damage=e.damage.filter(p=>{
    if(p.until>time) return true;
    const n=exact(g,p.key);
    if(n?.dormant && !closed(g,n.tree)) {g.res.bloom(n);message='A storm-stripped gum is flowering again.';}
    return false;
  });
  if(e.seed?.until<=time) {
    const opened=openGum(g,e,e.seed);
    delete e.seed;
    message=opened?'Your pollen route helped another gum flower. Check the Field guide.':'No new gum opened this time. Look for fresh blossom.';
    if(opened) g.dyn.urgent('bloom',[opened]);
  }
  if(message) {notice(g,message);g.persist();}
  return message;
}
export function passHours(g,delta) {
  if(!supported(g.animal.species.id)||!manual(g)||!(delta>0)||!Number.isFinite(delta)) return;
  const m=memory(g,true);
  const before=m?.hours||0, e=ecosystem(g);
  advanceMemory(g,delta);
  g.park?.habitat?.advance(delta);
  let message;
  if(e && Math.floor(before*60)!==Math.floor(m.hours*60)) message=expire(g,e,m.hours);
  const event=g.rec().wild?.habitat;
  const pending=event?.v===1 && event.remaining>0;
  advanceHabitat(g,delta);
  if(pending && event.remaining===0 && event.change==='flower' && !bird(g) && m) {
    const state=ecosystem(g,true);
    if(state) state.flower={key:event.place,until:m.hours+24};
  }
  return message;
}

export function restReason(g) {
  if(g.mode!=='free'||g.needs.on) return 'Rest a full day in Free Roam with needs off.';
  const a=g.animal;
  if(g.bench||g.photo||g.blackout||g.autopilot?.on||a.feedT>0||!a.site||
      !['perch','hang'].includes(a.state)||closed(g,a.site.tree)) return 'Settle on a safe branch to rest.';
  if(g.growth?.active || g.growth?.leading) return 'Pause the family lesson or finish following your youngster to rest.';
  if(g.pair?.company?.rescue || g.rec().wild?.family?.rescue) return 'Finish or end the storm search to rest.';
  if(g.pair?.company?.scout?.away||g.pair?.company?.trip||g.rec().wild?.family?.trip||g.rec().wild?.guided)
    return 'Finish the family flight, pause the guide or recall your scout to rest.';
  if(['building','storm'].includes(g.eco.weather.phase)||danger(g,a.pos)) return 'Wait until the danger has passed.';
  return '';
}
export function restDay(g) {
  if(!supported(g.animal.species.id)||!manual(g)||restReason(g)) return false;
  const kinds=g.park?.habitat?['blossom','fig','gumnut','lawn']:foods(g.animal.species.id);
  // Resolve each due portion once. Keep the original partial interval.
  for(const n of g.res.nodes) {
    if(!kinds.includes(n.kind)||!n.regrow||n.dormant||!g.res.renew) continue;
    const step=FOOD[n.kind].renewH;
    const elapsed=24*g.res.renew-n.regrow;
    if(elapsed<0) {n.regrow=-elapsed;continue;}
    n.uses=Math.min(n.max,n.uses+1+Math.floor(elapsed/step));
    n.regrow=n.uses<n.max?step-elapsed%step:0;
    g.res.showUses(n);
  }
  g.res.refreshGlow();
  g.clock.day++;
  g.eco.setDay?.(g.clock.day);
  const message=passHours(g,24);
  g._foodAcc=0;
  g.persist();
  g.hud.toast(message||'A day has passed. Check the Field guide for changes.',3200);
  return true;
}

// A compressed flowering cycle steers the evening stream. Its direction is
// a gameplay choice. The canopy and the current safety checks always win.
export function season(g) {
  const h=hours(g),i=Math.floor(h/72)%4;
  return {i,label:['North','East','South','West'][i],remaining:Math.ceil((72-h%72)/24)};
}
export function seasonalFood(g,limit=6) {
  const e=ecosystem(g),{i}=season(g),m=memory(g);
  const open=g.res.nodes.filter(n=>['blossom','fig'].includes(n.kind) && usableFood(g,n) &&
    !danger(g,n) && !e?.damage.some(p=>p.key===nodeKey(n)));
  const score=n=>{
    const dx=n.x-CAMP.x,dz=n.z-CAMP.z,d=Math.max(1,Math.hypot(dx,dz));
    return (e?.flower?.key===nodeKey(n)?-4000:0) + (caution(m,n)?2000:0) +
      d*.35 - [-dz,dx,dz,-dx][i]/d*360 - n.uses*25;
  };
  return open.sort((a,b)=>score(a)-score(b)||nodeKey(a).localeCompare(nodeKey(b))).slice(0,limit);
}

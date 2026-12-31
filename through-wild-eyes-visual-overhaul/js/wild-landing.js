// Keep the marker and landing button on the requested tree when a guided
// stop is in front of the animal. The pilot still has to steer and land.
import { closed, inRange } from './wild-goals.js?v=f48e638c51';

export function routeGrip(g) {
  const a=g.animal;
  if (!g.save.settings.assist || g.autopilot?.on || g.bench || g.photo || a.state!=='fly') return null;
  const card=g.dyn.cur, trip=card?.family && g.pair.company?.trip;
  let tree, exact;
  const rescue=g.pair?.company?.rescue;
  if (card?.rescue && rescue) exact=rescue.grip();
  else if (card?.growth) {
    const x=g.growth;
    if(x.piloting)tree=x.control.headingOut?x.meal?.tree:x.home?.tree;
    else if(x.state.stage==='lesson' || x.leading)tree=x.meal?.tree;
    else if(['home','ready','proved'].includes(x.state.stage))tree=x.home?.tree;
  }
  else if (trip) {
    if (trip.company.warning) return null;
    tree=trip.state.step==='home'?trip.home?.tree:trip.meal?.tree;
  } else if (card?.scout) tree=g.pair.company?.scout?.node?.tree;
  else if (card?.encounter) {
    const e=g.encounters.active;
    if(e?.kind==='food')tree=e.node.tree;
    else if(e?.kind==='wing'||e?.kind==='lost')tree=g.neighbours.home[0].tree;
  }
  else if (card?.guide) tree=card.tree;
  else if (g.run?.def.id==='sc_perch') exact=g.run.cur()?.site;
  else if (g.run?.def.id==='sc_steward') {
    const m=g.run.mission;
    if (m?.phase==='scout') exact=m.sites.find(s=>!m.scouted.has(s.tree));
    if (m?.phase==='roost') tree=m.roost?.tree;
  }
  else if (g.story?.def.id==='c5' && g.story.flags.carrying) exact=g.kit.hollow;
  else if (g.story?.def.id==='f5' && ['creche','reunite'].includes(g.story.step?.id)) exact=g.kit.crecheSpot;
  else if (g.story?.step?.id==='roost') tree=g.flock.roostTree;
  else if ((g.story||g.run) && ['blossom','fig'].includes(g.objTarget?.kind)) tree=g.objTarget.tree;
  if (exact) tree=exact.tree;
  const trunk=g.env.trees[tree];
  if (!trunk || closed(g,tree)) return null;
  const k=a.contact,minR=(a.species.perch||a.species.hang).minR;
  const pilot=card?.growth && g.growth?.control;
  const max=Math.min(a.F.range,24+(pilot?5*pilot.traits.confidence:0));
  if (Math.hypot(trunk.x-a.pos.x,trunk.z-a.pos.z)>max+15) return null;
  let best=null, gap=max;
  for (const s of exact?[exact]:g.env.branches.siblings({tree,id:-1})) {
    const p=s[k],d=p.distanceTo(a.pos);
    if(pilot && g.growth.actor.site && p.distanceTo(g.growth.actor.pos)<.65)continue;
    if(card?.encounter && g.neighbours.targets?.some(t=>t.pos.distanceTo(p)<.75))continue;
    if (s.r<minR || d>gap || !inRange(g,p) || p.y<=g.env.floor(p.x,p.z)+.4) continue;
    const dx=p.x-a.pos.x,dz=p.z-a.pos.z;
    if (Math.hypot(dx,dz)>4 && -dx*Math.sin(a.yaw)-dz*Math.cos(a.yaw)<.40*Math.hypot(dx,dz)) continue;
    best=s;gap=d;
  }
  return best;
}

// A route marker names a real grip only after the ordinary branch selector
// has acquired it. Do not steer, extend the reach, or grant a landing.
export function markerLabel(g,site) {
  if (site?.tree==null) return '';
  const job=g.dyn.cur,trip=g.pair?.company?.trip;
  if (job?.rescue && g.pair.company?.rescue?.landing(site)) {
    const r=g.pair.company.rescue;
    return r.state.step==='escort'?'Shelter':r.name;
  }
  if(job?.growth) {
    const x=g.growth;
    if(x.piloting)return x.control.headingOut?
      (x.meal?.tree===site.tree?'Blossom':''):(x.home?.tree===site.tree?'Home':'');
    if((x.state.stage==='lesson' || x.leading) && x.meal?.tree===site.tree)return 'Blossom';
    if(['home','ready','proved'].includes(x.state.stage) && x.home?.tree===site.tree)return 'Home';
  }
  if (job?.scout && g.pair?.company?.scout?.node?.tree===site.tree) return g.pair.company.scout.node.kind==='fig'?'Figs':'Blossom';
  if (!job?.family || !trip) return '';
  if (trip.state.step==='home') return site.tree===trip.home?.tree?'Home':'';
  if(site.tree!==trip.meal?.tree) return '';
  return {fig:'Figs',gumnut:'Gum nuts',blossom:'Blossom'}[trip.meal.kind]||'';
}

export function flightTarget(g) {
  const a=g.animal;
  const chosen=routeGrip(g) || a.target();
  const trip=g.pair?.company?.trip;
  if (!g.save.settings.assist && g.dyn.cur?.family && trip && !g.autopilot?.on) {
    if (markerLabel(g,chosen)) {
      trip.lastGrip=chosen;
      trip.gripTime=g.t;
    } else {
      // Keep a valid marker steady as a finger moves onto the landing button.
      const prev=trip.lastGrip;
      trip.lastGrip=null;
      if (prev && g.t-trip.gripTime<.5 && markerLabel(g,prev) && !closed(g,prev.tree)) {
        const point=prev[a.contact], dx=point.x-a.pos.x, dz=point.z-a.pos.z;
        if (point.distanceTo(a.pos)<=a.F.range && inRange(g,point) &&
            -dx*Math.sin(a.yaw)-dz*Math.cos(a.yaw)>.5*Math.hypot(dx,dz)) {
          trip.lastGrip=prev;
          return prev;
        }
      }
    }
  }
  return chosen;
}

// Evaluate on departure or when the current destination changes. Never swap a
// remembered site for a nearby one just because the layout was regenerated.
import {distance,nodeKey,caution,memory} from './wild-memory.js?v=b5270038ba';
import {usableFood} from './wild-goals.js?v=b5270038ba';
import {avoidLawn,damaged,ecosystem,season} from './wild-ecosystem.js?v=b5270038ba';
import {foodCost,nature} from './wild-character.js?v=b5270038ba';
import {disturbance} from './wild-scout.js?v=b5270038ba';
import {foodStop} from './wild-solo-flight.js?v=b5270038ba';

export const diet=g=>g.animal.species.id==='cockatoo'?'lawn':'blossom';
export function safe(g,n) {
  return n?.kind===diet(g) && usableFood(g,n) && !damaged(g,n) && !disturbance(g,n) && g.res.nodes.includes(n);
}
export function restingPatch(g,n) {
  return avoidLawn(g,n) || !!caution(memory(g),n);
}

function busy(g,n) {
  const r=g.neighbours;
  return n===r?.node && !r.friendly && (r.phase==='feed'||r.phase==='out');
}

// The first solo flight favours the parent's exact lesson. An independent
// flyer can scout an extra route on request. An experienced flyer remembers
// the last successful detour, separately from what the parent taught.
export function pickMeal(x,independent,explore=false) {
  const {g,state:s}=x;
  const home=x.home?.point || g.animal.pos;
  const find=key=>key && g.res.nodes.find(n=>nodeKey(n)===key);
  const reachable=n=>safe(g,n) && foodStop(g,n,g.neighbours?.adult);
  const trusted=n=>n && !restingPatch(g,n) && !(independent && busy(g,n)) && reachable(n);
  const taught=find(s.patch);
  if(!explore && trusted(taught))return taught;
  const reserve=find(s.reserve);
  if(trusted(reserve))return reserve;
  const fox=diet(g)==='blossom',trait=nature(x.name),history=memory(g);
  const favoured=fox?ecosystem(g)?.flower?.key:null,dir=fox?season(g).i:0;
  const options=[];
  for(const n of g.res.nodes) {
    if(n===taught || !safe(g,n))continue;
    const d=distance(n,home);
    if(d<=12 || d>=420 || n.tree!=null && n.tree===x.home?.tree)continue;
    const key=nodeKey(n),known=history?.food.some(e=>e.key===key);
    const quiet=!restingPatch(g,n) && !busy(g,n);
    if(!quiet && (explore || independent || s.kin))continue;
    let cost=foodCost(trait,d,n.uses,known,distance(n,g.animal.pos),s.trips>=2,s.kin);
    if(fox && trait==='Adventurous' && !s.kin) {
      const dx=n.x-home.x,dz=n.z-home.z;
      cost-=32*[-dz,dx,dz,-dx][dir]/d;
      if(key===favoured)cost-=130;
    }
    options.push({n,cost:cost+(quiet?0:950)});
  }
  options.sort((a,b)=>a.cost-b.cost);
  const option=options.find(o=>reachable(o.n));
  if(option)return option.n;
  // With no alternative, a lesson may still finish at a safe recovering
  // patch with food. Independent animals wait instead of following a warning.
  return !independent && !explore && reachable(taught)?taught:null;
}

export function routeReason(g,s) {
  const n=g.res.nodes.find(n=>nodeKey(n)===s.patch);
  if(!n)return 'The old stop has moved.';
  if(damaged(g,n))return 'A storm stripped the usual gum.';
  if(n.dormant)return 'The usual gum has stopped flowering.';
  if(!n.uses)return 'The usual stop is empty.';
  if(avoidLawn(g,n))return 'The usual lawn needs a rest.';
  if(caution(memory(g),n)||disturbance(g,n))return 'There was a warning near the old stop.';
  if(busy(g,n))return 'Another family is feeding there.';
  if(!usableFood(g,n))return 'The usual stop is closed.';
  return '';
}

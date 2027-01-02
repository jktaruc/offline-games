// Living Wild tasks only use events emitted by the current player, never lifetime totals.
import { CAMP } from './ambient.js?v=92422ff06f';
import { bestStops, caution, distance, memory, nodeKey, point, pointKey, supported, wildRecord } from './wild-memory.js?v=92422ff06f';
export { distance, nodeKey, pointKey, supported, wildRecord };
export const homeKey = (g, tree) => pointKey(g.env.trees[tree]);
export const closed = (g, tree) => g.eco?.closed?.has(tree) || g.env.branches.closed?.has(tree);
export const inRange = (g,p) => !!pointKey(p) && distance(g.env.center,p) < g.env.radius - 2;

export function usableFood(g, n) {
  if (!n || n.uses <= 0 || n.dormant || !inRange(g,n) || closed(g,n.tree)) return false;
  if (g.env.roofAt(n.x,n.z) > -Infinity) return false;
  if (n.kind === 'blossom' || n.kind === 'fig') {
    if (!g.env.trees[n.tree]) return false;
    return g.env.branches.siblings({tree:n.tree,id:-1}).some(s =>
      s.height > 3 && s.r >= 0.012 && inRange(g,s.bottom) && g.env.roofAt(s.bottom.x,s.bottom.z) < s.bottom.y - 1);
  }
  return !g.env.overWater(n.x,n.z);
}

// Minimum instance scale rounded up across both park meshes. See wild-routes.test.mjs.
// Used for ranking only. Always check the actual branch, roof and park boundary too.
export const sharedScale=[.857,.323,.357,.481,.239];
function commonCanopy(g,n) {
  if (n.kind!=='blossom' && n.kind!=='fig') return true;
  const t=g.env.trees[n.tree];
  return t && t.s>=sharedScale[t.t];
}

// Prefer a patch without a dog, a crowd or tree work. Ties do not depend on array order.
export function routeFood(g, kinds, used = [], from = g.animal.pos) {
  const list = g.res.nodes.filter(n => kinds.includes(n.kind) && !used.includes(nodeKey(n))
    && n.uses > 0 && !n.dormant && !closed(g,n.tree));
  const m=['free','survival'].includes(g.mode) && !g.autopilot?.on && !g.bench ? memory(g) : null;
  const score=n=>distance(from,n)+(m && g.flock.avoidPatch?.(n)?2200:0) + (g.eco.threats.some(t=>distance(n,t)<35)?(m?5000:160):0) +
    (caution(m,n)?2500:0);
  list.sort((a,b) => score(a)-score(b) || (nodeKey(a) < nodeKey(b) ? -1 : 1));
  return list.find(n=>commonCanopy(g,n) && usableFood(g,n)) || list.find(n=>usableFood(g,n)) || null;
}

const plans = {
  cockatoo: {
    id:'flock-flight', title:'A place in the flock', memory:'You found a feeding patch and brought company to the roost.',
    steps:['look','forage','call','roost']
  },
  flyingfox: {
    id:'pollen-flight', title:'A trail of blossom', memory:'You carried pollen between two gums and returned to camp.',
    steps:['sniff','nectar','pollen','camp']
  }
};
export function guidePlan(sp) { return supported(sp) ? plans[sp] : null; }
export function guideState(g) {
  const plan=guidePlan(g.animal.species.id), r=wildRecord(g), s=r.route;
  if (s?.version===1 && s.id===plan.id && plan.steps.includes(s.step) &&
      Array.isArray(s.visited) && s.visited.length<=2 && s.visited.every(v=>typeof v==='string' && v.length<64)
      && (s.step!=='pollen'||s.visited.length===1) && (s.step!=='camp'||s.visited.length===2)) return s;
  return r.route={version:1,id:plan.id,step:plan.steps[0],visited:[],status:'offered'};
}
const words = {
  look:'Tap Look to find food on the ground.',
  sniff:'Tap Sniff to find a flowering gum.',
  forage:'Land on the grass and tap Forage.',
  nectar:'Hang in a flowering gum and feed.',
  pollen:'Feed in a different flowering gum.',
  roost:'Perch in the tall roost tree.',
  camp:'Return to camp and hang in a tree.'
};
export function guideText(g,step) {
  if (step==='call') return g.mode==='free' ? 'Tap Call to invite two companions.' : 'Screech close to the flock.';
  return words[step];
}
export function remember(g, key, value) {
  const r=wildRecord(g);
  if (typeof value==='string' && value.length<80) r[key]=value;
}
export function roostTarget(g) {
  const tree=g.flock.roostFor();
  if (tree==null || closed(g,tree) || !g.env.trees[tree]) return null;
  const s=g.env.branches.siblings({tree,id:-1}).find(s=>s.r>=g.animal.species.perch.minR && s.height>3 && inRange(g,s.top));
  return s ? { tree, point:s.top } : null;
}

// One guided outing per species. A paused outing stores only stable locations and stage IDs.
export function guideCard(g) {
  const sp=g.animal.species.id, plan=guidePlan(sp), s=guideState(g), step=s.step;
  const i=plan.steps.indexOf(step), a=g.animal;
  let node, home;
  if (step==='nectar' || step==='pollen' || step==='forage') {
    node=outingFood(g,step==='forage'?'lawn':'blossom',s.visited);
    if (!node) { s.status='blocked'; return null; }
    s.target=nodeKey(node);
  } else if (step==='roost') {
    home=roostTarget(g);
    if (!home) { s.status='blocked'; return null; }
    s.target=homeKey(g,home.tree);
  } else delete s.target;
  s.status='active';
  const since=g.t;
  return {
    id:plan.id, guide:true, tree:node?.tree ?? home?.tree, stage:step, ordinal:(i+1)+'/'+plan.steps.length, text:guideText(g,step),
    target:()=>node || home?.point || (step==='camp'?CAMP:step==='call' && g.mode==='survival'?g.flock.centre():null),
    valid:()=>node ? g.res.nodes.includes(node) && node.uses>0 && !node.dormant && !closed(g,node.tree) :
      !home || !closed(g,home.tree),
    check:()=>{
      if (step==='look' || step==='sniff') return g.wildSenseT>since;
      if (step==='call') return g.mode==='free'?!!g.pair.members:g.wildFlockT>since;
      if (step==='camp') return a.state==='hang' && distance(a.pos,CAMP)<CAMP.r;
      if (home) return a.state==='perch' && a.site?.tree===home.tree && !closed(g,home.tree);
      return g.lastFedT>since && g.lastFedNode===node.id && nodeKey(node)===s.target &&
        (step==='forage'?a.state==='ground':a.state==='hang' && a.site?.tree===node.tree);
    },
    finish:()=>{
      if (s.step!==step || s.status!=='active') return false;
      if (node) s.visited.push(nodeKey(node));
      if (i+1<plan.steps.length) { s.step=plan.steps[i+1]; s.status='offered'; return false; }
      s.status='completed';
      const r=wildRecord(g);
      if (!r.firstRoute) { r.firstRoute=plan.id; g.addXP('knowledge',1); }
      remember(g,'lastHome',homeKey(g,a.site?.tree));
      r.lastRoute=s.visited.slice();
      r.habitat={v:1,remaining:24};
      return true;
    }
  };
}

// One previous route and one pending habitat change per animal. Distances allow
// last season's feeding area to carry over when a new map seed moves the food.
function previousPatches(r,kind) {
  if (!Array.isArray(r.lastRoute)) return [];
  const points=[];
  for(const key of r.lastRoute.slice(0,2)) {
    if (typeof key!=='string' || key.length>64 || !key.startsWith(kind+'@')) continue;
    const [x,z]=key.slice(kind.length+1).split('/').map(Number);
    if (Number.isInteger(x) && Number.isInteger(z) && Math.abs(x)+Math.abs(z)<40000)
      points.push({x:x/10,z:z/10});
  }
  return points;
}
const risk=(g,n)=>g.eco.threats.some(t=>distance(n,t)<35);
export function outingFood(g,kind,visited) {
  const r=wildRecord(g), m=memory(g), familiar=previousPatches(r,kind);
  const known=bestStops(m).filter(e=>e.key.startsWith(kind+'@')).map(e=>point(e.key));
  for(const p of familiar) if(!known.some(q=>distance(p,q)<1)) known.push(p);
  const nearest=()=>routeFood(g,[kind],visited);
  if (!known.length || !['return','explore'].includes(r.preference)) return nearest();
  const options=g.res.nodes.filter(n=>n.kind===kind && !visited.includes(nodeKey(n)) &&
    !risk(g,n) && !caution(m,n) && !g.flock.avoidPatch?.(n) && commonCanopy(g,n) && usableFood(g,n));
  if(r.preference==='return') {
    for(const goal of known) {
      const match=options.filter(n=>distance(n,goal)<90).sort((a,b)=>distance(a,goal)-distance(b,goal))[0];
      if(match) return match;
    }
  } else {
    const fresh=options.filter(n=>known.every(p=>distance(p,n)>90)).sort((a,b)=>distance(a,g.animal.pos)-distance(b,g.animal.pos));
    if(fresh.length) return fresh[0];
  }
  return nearest();
}

// Delayed, compressed habitat feedback. No wall-clock decay, cross-mode carry of
// simulated time, or changes to ranked resource layouts.
export function advanceHabitat(g,hours) {
  if (!(hours>0) || !['free','survival'].includes(g.mode) || g.autopilot?.on || g.bench || g.photo) return;
  const r=g.rec().wild, h=r?.habitat;
  if (h?.v!==1 || !Number.isFinite(h.remaining) || h.remaining<=0 || h.remaining>24) return;
  h.remaining=Math.max(0,h.remaining-hours);
  if (h.remaining>0) return;
  const bat=g.animal.species.id==='flyingfox', kind=bat?'blossom':'lawn';
  const patches=previousPatches(r,kind),point=patches[patches.length-1];
  if (!point) return;
  const damage=bat && Array.isArray(r.ecosystem?.damage)?r.ecosystem.damage.slice(0,4):[];
  const candidates=g.res.nodes.filter(n=>n.kind===kind && (bat?n.dormant:n.uses<n.max) &&
    !damage.some(p=>p?.key===nodeKey(n) && p.until>r.memory?.hours) &&
    distance(n,point)<360 && !risk(g,n)).sort((a,b)=>distance(a,point)-distance(b,point));
  const patch=candidates.find(n=>commonCanopy(g,n) && usableFood(g,{...n,uses:1,dormant:false}));
  if (patch) {
    if (bat) g.res.bloom(patch);
    else {patch.uses=patch.max;patch.regrow=0;g.res.showUses(patch);}
    patch.found=true;
    const entry=memory(g)?.food.find(e=>e.key===nodeKey(patch));
    if(entry) {delete entry.left;delete entry.due;}
    h.change=bat?'flower':'seed';
    h.place=nodeKey(patch);
  } else h.change='rested';
  if (r.guided || (g.mode==='survival'?!r.quiet:g.save.settings.suggestions)) g.hud.toast(habitatNote(r),4000);
  g.persist();
}
export function habitatNote(r) {
  const h=r.habitat;
  if (h?.v!==1) return '';
  if (h.remaining>0 && h.remaining<=24)
    return 'Next habitat check in '+Math.ceil(h.remaining)+' game hours. Time flows in Survival or with time passing in Free Roam.';
  if (h.change==='flower') return 'A new gum has opened near your pollen route. Look for the marked blossom.';
  if (h.change==='seed') return 'A feeding lawn near your old route has fresh seed. Look for the marked patch.';
  return 'The feeding area has rested. Use your senses to check what is available.';
}

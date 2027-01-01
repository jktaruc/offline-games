import {foodCost,nature} from './wild-character.js?v=bfde4ecc2e';
import {offerGesture} from './ronin-wildlife/family-motion.js?v=bfde4ecc2e';
// Optional family flights run in the existing Free Roam and Survival worlds.
// Store a food location and the completed decision, never an actor or mesh.
import { avoidLawn, forage, refuge } from './wild-ecosystem.js?v=bfde4ecc2e';
import { bestStops, caution, foods, homeMemory, memory, point } from './wild-memory.js?v=bfde4ecc2e';
import { CAMP } from './ambient.js?v=bfde4ecc2e';
import { closed, distance, homeKey, inRange, nodeKey, roostTarget, usableFood, wildRecord } from './wild-goals.js?v=bfde4ecc2e';
import { bond, family, learnedPatch, manual, partners, returned } from './wild-family.js?v=bfde4ecc2e';
import { dangerAt, disturbance } from './wild-scout.js?v=bfde4ecc2e';

const bird=g=>g.animal.species.id==='cockatoo';
const kind=g=>bird(g)?'lawn':'blossom';
const nearPatch=(g,a,n)=>bird(g)?(a.state==='ground' && distance(a.pos,n)<n.r) ||
  (n.kind==='gumnut' && a.state==='perch' && a.site?.tree===n.tree):
  a.state==='hang' && a.site?.tree===n.tree;
function available(g,n) {
  if(!n || !foods(g.animal.species.id).includes(n.kind) || disturbance(g,n) ||
      dangerAt(g,n) || !usableFood(g,n)) return false;
  if(n.kind!=='gumnut') return true;
  return g.env.branches.siblings({tree:n.tree,id:-1}).some(s=>s.height>3 &&
    s.r>=g.animal.species.perch.minR && inRange(g,s.top) && g.env.floor(s.top.x,s.top.z)<s.top.y-1);
}

// Only substitute a nearby patch when a new layout has moved the food.
// A stripped or closed tree is still there and should read as unavailable.
export function rememberedStops(g) {
  const m=memory(g), known=bestStops(m), used=new Set();
  const index=new Map(g.res.nodes.map(n=>[nodeKey(n),n]));
  for(const e of known) if(index.has(e.key)) used.add(index.get(e.key));
  return known.map(entry=>{
    const anchor=point(entry.key), kind=entry.key.split('@')[0], original=index.get(entry.key);
    let node=original, status='moved';
    if(original) {
      status=original.dormant?'out of bloom':original.uses<=0?'depleted':
        closed(g,original.tree)?'closed':disturbance(g,original)||dangerAt(g,original)?'disturbed':'unavailable';
      if(!available(g,original)) node=null;
    } else {
      node=g.res.nodes.filter(n=>n.kind===kind && !used.has(n) && distance(n,anchor)<90 &&
        !caution(m,n) && available(g,n)).sort((a,b)=>distance(a,anchor)-distance(b,anchor) ||
          nodeKey(a).localeCompare(nodeKey(b)))[0];
      if(node) used.add(node);
    }
    const risk=caution(m,node||{...anchor,kind});
    return {entry,node,kind,anchor,risk,status:node?(original?'here':'nearby'):status};
  });
}
function windCost(g,n) {
  const {wind}=g.env,p=g.animal.pos;
  const length=Math.max(1,distance(n,p));
  return -((n.x-p.x)*wind.x+(n.z-p.z)*wind.z)/length;
}
function safeHome(g) {
  const f=family(g),a=g.animal;
  const remembered=memory(g)?.home || f.links.find(x=>x.gen===f.gen-1)?.home;
  if(bird(g)) {
    if (remembered) {
      const p=point(remembered);
      const tree=g.env.branches.treesNear(p.x,p.z,1).find(t=>homeKey(g,t)===remembered);
      if (tree!=null && !closed(g,tree)) {
        const s=g.env.branches.siblings({tree,id:-1}).find(s=>s.height>4 && s.r>=.012 && inRange(g,s.top) &&
          g.env.roofAt(s.top.x,s.top.z)<s.top.y-1);
        if(s) return {tree,point:s.top};
      }
    }
    return roostTarget(g);
  }
  const cooler=refuge(g);
  if(cooler) return {tree:cooler.tree,point:cooler.bottom,shade:true};
  const safe=g.camp.sites.filter(s=>s.r>=.012 && !closed(g,s.tree) && distance(s.bottom,CAMP)<CAMP.r-2 &&
    g.env.floor(s.bottom.x,s.bottom.z)<s.bottom.y-1 && inRange(g,s.bottom));
  const pick=safe.find(s=>g.eco.heat>.6 && g.eco.shaded?.({state:'hang',pos:s.bottom,site:s})) ||
    safe.find(s=>remembered && homeKey(g,s.tree)===remembered) || safe[0];
  return pick?{tree:pick.tree,point:pick.bottom}:null;
}
export function flightOptions(g) {
  const f=family(g),from=g.animal.pos;
  const m=memory(g);
  const choices=g.res.nodes.filter(n=>n.kind===kind(g) && available(g,n));
  const quiet=choices.filter(n=>!caution(m,n) && !avoidLawn(g,n));
  const open=(quiet.length?quiet:choices).sort((a,b)=>distance(a,from)-distance(b,from));
  if(!open.length) return [];
  const options=[];
  const add=(node,why)=>{
    if(!node || options.some(o=>o.node===node)) return;
    const headwind=windCost(g,node);
    const wind=headwind>1.2?' · headwind':headwind< -1.2?' · tailwind':'';
    if(avoidLawn(g,node)) why+=' · recovering';
    if(caution(m,node)) why+=' · recent warning';
    options.push({node,label:why+' · '+Math.round(distance(from,node))+' m · '+node.uses+' left'+wind});
  };
  const patch=f.links.find(x=>x.gen===f.gen-1)?.patch;
  const past=patch||f.patch;
  if (past && past.startsWith(kind(g)+'@')) {
    const p=point(past);
    add(open.filter(n=>distance(n,p)<120).sort((a,b)=>distance(a,p)-distance(b,p))[0],
      patch?'Parent’s route':'Familiar stop');
  }
  add(open[0],'Nearest');
  const remaining=open.filter(n=>!options.some(o=>o.node===n));
  const cost=n=>distance(from,n)*(1+Math.max(-.35,Math.min(.5,windCost(g,n)*.09)))-n.uses*50;
  const other=remaining.sort((a,b)=>cost(a)-cost(b))[0];
  add(other,other?.uses>open[0].uses?'More food':'Another patch');
  // Leave route order and manual choices intact. Recommend a real option
  // using the companion's own position, appetite for novelty and memory.
  if(options.length>1) {
    const partner=partners(g)[1],trait=nature(partner.name);
    const guest=g.pair?.members?.[1]?.a?.pos || from;
    const score=n=>foodCost(trait,distance(from,n),n.uses,
      m?.food.some(f=>f.key===nodeKey(n)),distance(guest,n),!!f.bonds[partner.role]?.length);
    const safe=options.filter(o=>!avoidLawn(g,o.node) && !caution(m,o.node));
    const best=safe.sort((a,b)=>score(a.node)-score(b.node))[0];
    if(best)best.suggested=true;
  }
  return options;
}
// A taught route is a specific food source. Never silently replace it with a
// nearby patch and give the companion credit for a trip they didn't learn.
export function followOption(g) {
  const key=learnedPatch(g);
  if (!key) return null;
  const node=g.res.nodes.find(n=>nodeKey(n)===key);
  const who=partners(g)[1];
  return {who,node:available(g,node)?node:null};
}
export function followCompanion(g) {
  if (family(g).trip) return false;
  const option=followOption(g);
  return !!option?.node && startFlight(g,option.node,option.who.role);
}
export function startFlight(g,node,lead=null) {
  if (g.growth?.active || g.growth?.leading || g.pair?.company?.rescue || !['survival','free'].includes(g.mode)||g.bench||g.photo||g.blackout) return false;
  const f=family(g),resume=!node && f.trip;
  if (lead && (f.trip || !node || partners(g)[1].role!==lead || learnedPatch(g)!==nodeKey(node))) return false;
  if (node && (f.rescue || f.trip)) return false;
  if (!resume && (!available(g,node)||!g.res.nodes.includes(node))) return false;
  if(g.autopilot?.on) g.setAutopilot(false);
  g.dyn.reset();g.dyn.next=0;
  const r=wildRecord(g);r.guided=false;r.quiet=false;
  if(!g.pair.members) g.pair.call(g.animal);
  if(!resume) f.trip={step:'meal',patch:nodeKey(node),shared:false};
  const company=g.pair.company;
  if (lead) f.trip.lead=lead;
  company.scout?.cancel();
  company.trip=new FamilyFlight(g,company,f.trip);
  company.scan=0;
  if (company.trip.guiding()) {
    const name=company.profiles[1].name;
    g.hud.toast('Follow the gold tag above '+name+'.',3000,true);
  }
  g.persist();return true;
}
export function pauseFlight(g) {
  const company=g.pair?.company;
  if (!company?.trip) return;
  company.trip=null;company.scan=0;
  if (g.dyn.cur?.family) g.dyn.clearCard();
  g.dyn.next=35;
  g.persist();
}
class FamilyFlight {
  constructor(g,company,state) {
    this.g=g;this.company=company;this.state=state;
    this.meal=g.res.nodes.find(n=>nodeKey(n)===state.patch);
    this.scan=0;this.startedAt=g.t;this.retarget();
  }
  guiding() {
    return this.state.step==='meal' && this.state.lead===this.company.profiles[1].role && !!this.meal;
  }
  target() {return this.state.step==='home'?this.home?.point:this.meal;}
  retarget() {
    const g=this.g;
    if (this.state.step==='home') {this.home=safeHome(g);return;}
    const alarm=disturbance(g,this.meal);
    const warned=alarm && distance(this.company.members[0].a.pos,this.meal)<50;
    if (warned) this.company.scout?.announceDanger(alarm,this.meal);
    if (available(g,this.meal) && g.res.nodes.includes(this.meal)) return;
    const old=this.meal;
    if (this.state.lead) {
      const n=g.res.nodes.find(n=>nodeKey(n)===this.state.patch);
      this.meal=available(g,n)?n:null;
      if (!!old!==!!this.meal) {
        this.company.scan=0;
        g.hud.toast(this.meal?'The feeding spot is open again.':'The usual spot is unsafe or empty. Your companion will wait.',2700);
      }
      return;
    }
    this.meal=flightOptions(g)[0]?.node;
    if(this.meal) {
      this.state.patch=nodeKey(this.meal);
      if (!warned) g.hud.toast(old && dangerAt(g,old)?'Disturbance ahead. Follow the new route.':'The first patch is unavailable. Follow the new route.',2500);
    }
  }
  canOffer() {
    const g=this.g;
    if (this.state.step!=='meal'||!this.meal||!manual(g)||!g.dyn.cur?.family||
        !nearPatch(g,g.animal,this.meal)||!this.meal.uses||this.meal.dormant||
        closed(g,this.meal.tree)||dangerAt(g,this.meal)||this.company.warning) return false;
    if(bird(g)&&g.mode==='survival' && g.eco.threats.some(t=>t.kind==='dog' &&
        g.flock.birds.some(b=>b.state==='ground'&&distance(t,b.pos)<45))) return false;
    return true;
  }
  companionReady() {
    const g=this.g;
    const follower=this.company.members[1].a;
    const gap=follower.pos.distanceTo(g.animal.pos);
    // Near the rim, the companion can land just outside the lawn. Only
    // the player must be inside it to pass a portion to a neighbour.
    const beside=bird(g) && follower.state==='ground' && gap<2;
    return beside || (gap<=14 && nearPatch(g,follower,this.meal));
  }
  offer() {
    const g=this.g;
    if (!this.canOffer()) return false;
    if (g.animal.feedT>0) return true;
    const follower=this.company.members[1].a,who=this.company.profiles[1];
    if (!this.companionReady()) {
      g.hud.toast('Wait for '+who.name+' to settle beside you.',1700);return true;
    }
    if (g.res.at(g.animal)!==this.meal || !available(g,this.meal)) return true;
    g.res.consume(this.meal);
    forage(g,this.meal,'shares',who.role);
    offerGesture(g.animal,follower,this.meal.kind);
    this.company.sharedAt=g.t;
    g.food=g.res.at(g.animal);
    bond(g,who.role,'shared');
    this.headBack(true);return true;
  }
  fed(n) {
    if (!manual(this.g) || this.state.step!=='meal' || this.meal!==n || !nearPatch(this.g,this.g.animal,n)) return;
    this.headBack(false);return true;
  }
  headBack(shared) {
    const g=this.g;
    this.state.step='home';this.state.shared=shared;this.company.scan=0;
    this.home=safeHome(g);
    const who=this.company.profiles[1].name;
    g.hud.toast(shared?who+' ate first. Lead the pair home.':'You ate first. Lead the pair home.',2300);
    g.persist();
  }
  atHome(a) {
    if(!this.home || !a.site || closed(this.g,a.site.tree)) return false;
    return bird(this.g)?a.state==='perch' && a.site.tree===this.home.tree:
      a.state==='hang' && distance(a.pos,CAMP)<CAMP.r && (!this.home.shade || a.site.tree===this.home.tree);
  }
  message() {
    const g=this.g,who=this.company.profiles[1].name;
    if(!this.target()) return this.state.lead && this.state.step==='meal'?
      'The usual spot is closed or empty. Wait or tap to pause.':'No safe stop yet. Explore or tap to pause.';
    if(this.state.step==='home') {
      if (this.atHome(g.animal)) return 'Let '+who+' settle near you.';
      if (bird(g) && g.animal.state==='perch' && distance(g.animal.pos,this.target())<22)
        return 'Nearby tree. Take off and look for Home on the marker.';
      if(this.home.shade) return 'Follow the colony into shade. Hang in the marked camp tree.';
      return bird(g)?'Lead '+who+' home. Perch in the marked tree.':'Bring '+who+' back to camp. Hang in a tree.';
    }
    if(this.company.warning) return 'Your companions are taking cover. Stay close or find shelter.';
    if (!bird(g) && g.animal.state==='hang' && !nearPatch(g,g.animal,this.meal) && distance(g.animal.pos,this.meal)<22)
      return 'Nearby tree. Let go and look for '+(this.meal.kind==='fig'?'Figs':'Blossom')+' on the marker.';
    const action={lawn:'Forage',gumnut:'Eat gum nuts',fig:'Eat figs',blossom:'Feed on blossom'}[this.meal.kind];
    if (this.canOffer()) {
      if (!this.companionReady()) return 'Wait for '+who+' to settle, or feed yourself.';
      return action+' for yourself or Share with '+who+' · '+this.meal.uses+' left';
    }
    const where={lawn:'Land on the marked lawn',gumnut:'Perch in the marked gum',
      fig:'Hang in the marked fig tree',blossom:'Hang in the flowering gum'};
    if (this.guiding()) {
      if (distance(g.animal.pos,this.meal)<35) return where[this.meal.kind]+' near '+who+'.';
      return (g.animal.state==='fly'?'Follow ':'Take off and follow ')+who+' to the feeding spot.';
    }
    return where[this.meal.kind]+' · '+this.meal.uses+' left';
  }
  update(dt) {
    const g=this.g;
    if(!manual(g)) return;
    if((this.scan-=dt)<=0) {
      this.scan=1;
      if (this.state.step==='meal'|| !this.home || closed(g,this.home.tree) ||
          (!bird(g) && (this.home.shade?this.home.tree:null)!==(refuge(g)?.tree??null))) this.retarget();
    }
    if (g.dyn.cur?.family) g.dyn.cur.text=this.message();
    if (this.state.step!=='home' || !this.atHome(g.animal)) return;
    const close=this.company.members[1].a;
    if (!this.atHome(close) || close.pos.distanceTo(g.animal.pos)>14 || !returned(g,this.state)) return;
    if(g.dyn.cur?.family) g.dyn.clearCard();
    this.company.trip=null;this.company.returnedAt=g.t;g.dyn.next=40;
    const {name,role}=partners(g)[1];
    homeMemory(g,role);
    g.voices.grip();g.persist();
    this.company.returnNotice=this.state.lead?name+' showed the way.':this.state.shared?name+' learned the route.':'Home together.';
    const detail=this.state.lead?' You brought the pair home.':this.state.shared?
      (available(g,this.meal)?' Try Follow '+name+' in the Field guide.':' The spot needs time to recover.'):
      ' Your feeding area is remembered.';
    g.hud.toast(this.company.returnNotice+detail,3500);
  }
  card() {
    return {id:'family',family:true,text:this.message(),target:()=>this.target(),
      valid:()=>this.company.trip===this,check:()=>false};
  }
}

export function newBloom(g,key) {
  const n=g.res.nodes.find(n=>nodeKey(n)===key);
  return n?.kind==='blossom' && available(g,n)?n:null;
}

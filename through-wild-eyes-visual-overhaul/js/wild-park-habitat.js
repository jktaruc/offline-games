// One Free Roam food layout per profile. A park can outlive its current player.
// Store physical supplies and short-lived observations, never meshes, branch
// indices, story objectives or an animal's private memories.
import {distance,manual,memory,nodeKey,restoreForage,supported} from './wild-memory.js?v=37dcc9346c';
import {ecosystem,openGum} from './wild-ecosystem.js?v=37dcc9346c';
import {closed} from './wild-goals.js?v=37dcc9346c';
import {FOOD} from './resources.js?v=37dcc9346c';

const kinds=['lawn','gumnut','blossom','fig'];
const people=['dog','crew','picnic'];
const recent=(list,max)=>Array.isArray(list)?list.slice(0,max):[];
const between=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const integer=(v,min,max)=>Number.isInteger(v)&&between(v,min,max);
const visible=g=>supported(g.animal?.species.id) && !g.bench && !g.autopilot?.on &&
  !g._switching && !g.blackout && !g.photo;
const shared=g=>g.mode==='free' && visible(g);
const onMap=p=>between(p?.x,-2200,2200) && between(p?.z,-2200,2200);
const labels={crew:'Tree crew',dog:'Dog walker',picnic:'Picnic'};
const seedOK=s=>integer(s,1,2147483645);
export function parkSeed(save,fallback) {
  const r=save?.parkHabitat;
  return r?.v===1 && seedOK(r.seed)?r.seed:fallback;
}

function sight(person,t,day) {
  if(!people.includes(person?.kind)||!onMap(person)||!between(person.at,t-24,t)||
     !integer(person.day,1,day))return null;
  const {x,z,kind,at}=person;
  const p={kind,x,z,at,day:person.day};
  if(kind==='dog'&&integer(person.route,0,8)&&between(person.start,0,24)&&between(person.s,0,20000)) {
    p.route=person.route;p.start=person.start;p.s=person.s;p.dir=person.dir===-1?-1:1;
  }
  if(kind==='picnic'&&integer(person.crumbs,0,3))p.crumbs=person.crumbs;
  return p;
}
function readPark(g,raw,sites) {
  const s=raw?.v===1?raw:{};
  const age=between(s.age,0,1e8)?s.age:0;
  const day=integer(s.day,1,5e6)?s.day:integer(g.clock.day,1,5e6)?g.clock.day:1;
  const state={v:1,seed:parkSeed(g.save,g.eco.seed),day,age,at:{cockatoo:age,flyingfox:age},food:[],damage:[],seen:[]};
  for(const sp of ['cockatoo','flyingfox']) {
    if(between(s.at?.[sp],0,age))state.at[sp]=s.at[sp];
  }
  const keySet=new Set();
  for(const r of recent(s.food,64)) {
    const n=sites.get(r?.key);
    if(!n||keySet.has(r.key)||!integer(r.left,0,n.max))continue;
    const dormant=r.dormant===true && n.kind==='blossom' && r.left===0;
    const regrow=r.left===n.max||dormant ? 0 : r.regrow;
    if(!dormant && r.left<n.max && !(regrow>0 && between(regrow,0,n.kind==='lawn'?12:FOOD[n.kind].renewH)))continue;
    state.food.push({key:r.key,left:r.left,regrow,dormant});
    keySet.add(r.key);
  }
  const valid=p=>sites.get(p?.key)?.kind==='blossom' && between(p.until,age,age+24) && p.until>age;
  for(const hit of recent(s.damage,28)) if(valid(hit)&&!state.damage.some(p=>p.key===hit.key))
    state.damage.push({key:hit.key,until:hit.until});
  for(const k of ['pending','flower','fresh']) if(valid(s[k]))
    state[k]={key:s[k].key,until:s[k].until};
  for(const rawEvent of recent(s.seen,3)) {
    const e=sight(rawEvent,age,day);
    if(e && age-e.at<24 && !state.seen.some(p=>p.kind===e.kind))state.seen.push(e);
  }
  return state;
}

// An upgrade can first open as the cockatoo. Read the old fox record from
// a disposable view so that its existing storm and pollen changes are kept
// without writing to the absent animal or borrowing its achievement clock.
function importFox(g,s,sites) {
  const wild=g.save.species?.flyingfox?.wild;
  if(wild?.ecosystem?.v!==1 || wild.memory?.v!==1)return;
  const copy={wild:{memory:wild.memory,ecosystem:wild.ecosystem}};
  const view={animal:{species:{id:'flyingfox'}},rec:()=>copy};
  const e=ecosystem(view),now=memory(view)?.hours||0;
  for(const p of e?.damage||[]) {
    const n=sites.get(p.key);
    if(!n)continue;
    if(!n.dormant && g.res.nodes.some(other=>other.kind==='blossom' && other!==n && other.uses>0))
      g.res.strip(n);
    if(n.dormant)s.damage.push({key:p.key,until:p.until-now});
  }
  if(e?.seed && sites.has(e.seed.key))s.pending={key:e.seed.key,until:e.seed.until-now};
  if(e?.flower && sites.has(e.flower.key) && !s.damage.some(p=>p.key===e.flower.key)) {
    const n=sites.get(e.flower.key);
    if(n.dormant) {
      g.res.bloom(n);
      restoreForage(g.save,g.res,FOOD,n);
    }
    s.flower={key:e.flower.key,until:e.flower.until-now};
  }
}

// Private clocks count hours spent as that species. When the animal returns,
// only its temporary physical effects need to catch up with the shared park.
function reconcile(g,s,sites) {
  const sp=g.animal.species.id;
  const away=s.age-(s.at[sp]??s.age);
  s.at[sp]=s.age;
  const e=ecosystem(g);
  if(!e)return;
  const now=memory(g)?.hours||0;
  if(sp==='cockatoo') {
    if(away>0)for(const p of e.lawns)for(const key of ['first','quiet','thin','flock'])
      if(p[key]!=null && (p[key]-=away)<=now)delete p[key];
    return;
  }
  for(const k of ['pollen','seed','flower','shade'])if(e[k] && (e[k].until-=away)<=now)delete e[k];
  e.damage=e.damage.filter(p=>(p.until-=away)>now);
  if(s.flower && s.flower.until>s.age && !sites.get(s.flower.key)?.dormant)
    e.flower={key:s.flower.key,until:now+s.flower.until-s.age};
  if(e.flower && sites.get(e.flower.key)?.dormant)delete e.flower;
}

export class ParkHabitat {
  constructor(g) {
    this.g=g;this.state=null;this.sites=new Map();this.scan=0;
  }
  restore() {
    const g=this.g;
    if(!shared(g))return;
    const raw=g.save.parkHabitat;
    if(Number.isInteger(raw?.v) && raw.v>1) {this.state=null;return;}
    this.sites=new Map(g.res.nodes.filter(n=>kinds.includes(n.kind)).map(n=>[nodeKey(n),n]));
    // At a species switch capture() has just stored this state. A reload
    // instead validates the serialized record against the actual layout.
    const s=this.state=readPark(g,raw,this.sites);
    if(!raw) {
      if(g.animal.species.id==='cockatoo')importFox(g,s,this.sites);
    }
    if(raw?.v===1) {
      g.clock.day=s.day;
      if(g.eco.day!=null && g.eco.day!==s.day && g.eco.planFor) {
        g.eco.day=s.day;g.eco.plan=g.eco.planFor(s.day);
      }
    }
    // Full counts are important too. A fully regrown stop takes precedence
    // over restoreForage's older entry from the inactive player's journal.
    let changed=false;
    for(const f of s.food) {
      const n=this.sites.get(f.key);
      if(n.uses===f.left && n.regrow===f.regrow && !!n.dormant===f.dormant)continue;
      if(n.kind==='blossom')n.dormant=f.dormant;
      n.uses=f.left;n.regrow=f.regrow;g.res.showUses(n);changed=true;
    }
    const gums=Array.from(this.sites.values()).filter(n=>n.kind==='blossom');
    if(gums.length && !gums.some(n=>!n.dormant)) {
      g.res.bloom(gums[0]);s.damage=s.damage.filter(p=>p.key!==nodeKey(gums[0]));
    }
    s.damage=s.damage.filter(p=>this.sites.get(p.key)?.dormant);
    if(changed) {g.res.refreshGlow();g._foodAcc=0;}
    reconcile(g,s,this.sites);
    this.scan=0;
  }
  capture() {
    const g=this.g,s=this.state;
    if(!shared(g)||!s)return;
    const sp=g.animal.species.id;
    s.at[sp]=s.age;s.day=g.clock.day;
    s.food=[];
    for(const [key,n] of this.sites) {
      s.food.push({key,left:n.uses,regrow:n.regrow,dormant:!!n.dormant});
      if(s.food.length>=64)break;
    }
    if(sp==='flyingfox') {
      const e=ecosystem(g),now=memory(g)?.hours||0;
      for(const key of ['pending','flower']) {
        const p=e?.[key==='pending'?'seed':'flower'];
        if(p && p.until>now && this.sites.has(p.key))
          s[key]={key:p.key,until:s.age+(p.until-now)};
        else delete s[key];
      }
      // Import damage known to saves made before the shared park existed.
      for(const p of e?.damage||[])if(p.until>now && this.sites.get(p.key)?.dormant && !this.damaged(this.sites.get(p.key)))
        s.damage.push({key:p.key,until:s.age+(p.until-now)});
    }
    this.observe();
    g.save.parkHabitat=s;
  }
  damaged(n) {
    const s=this.state;
    if(!s||!shared(this.g)||!s.damage.length)return false;
    const key=nodeKey(n);
    return s.damage.some(p=>p.key===key&&p.until>s.age);
  }
  shift(done,born,why) {
    const g=this.g,s=this.state;
    if(!s||!manual(g)||!shared(g))return;
    for(const n of done) {
      const key=nodeKey(n);
      if(s.flower?.key===key)delete s.flower;
      if(s.fresh?.key===key)delete s.fresh;
      if(why==='storm' && !this.damaged(n))s.damage.push({key,until:s.age+24});
    }
    if(born.length)s.fresh={key:nodeKey(born[0]),until:s.age+24};
  }
  advance(hours) {
    const g=this.g,s=this.state;
    if(!s||!shared(g)||!manual(g)||!Number.isFinite(hours)||hours<=0)return;
    const previous=s.age;
    s.age+=hours;
    // Rest swaps the daily blooms before advancing the clock.
    if(hours===24 && s.day!==g.clock.day && s.fresh?.until===s.age)s.fresh.until+=24;
    for(const key of ['flower','fresh'])if(s[key]?.until<=s.age)delete s[key];
    if(s.pending?.until<=s.age) {
      // The active fox already receives this reward via its own ecosystem.
      // If the cockatoo witnessed it, remember the same tree for the fox.
      if(g.animal.species.id==='cockatoo') {
        const n=openGum(g,{},s.pending);
        if(n && s.pending.until+24>s.age)s.flower={key:nodeKey(n),until:s.pending.until+24};
      }
      delete s.pending;
    }
    if(Math.floor(previous*60)===Math.floor(s.age*60))return;
    if(s.seen.length)s.seen=s.seen.filter(p=>s.age-p.at<24);
    if(s.damage.length)s.damage=s.damage.filter(p=>{
      if(p.until>s.age)return true;
      const n=this.sites.get(p.key);
      if(n?.dormant && !closed(g,n.tree)) {
        g.res.bloom(n);g._foodAcc=0;
        s.fresh={key:p.key,until:s.age+24};
      }
      return false;
    });
  }
  // Resume only a matching scheduled outing. At dusk the field guide can
  // report a morning sighting, but it must not conjure another walker.
  resumeHuman(kind,actor) {
    const g=this.g,s=this.state;
    if(!s||!shared(g)||!actor)return;
    const p=s.seen.find(e=>e.kind===kind&&e.day===g.clock.day);
    if(!p)return;
    if(kind==='picnic' && p.crumbs!=null && distance(actor,p)<.1)actor.node.uses=p.crumbs;
    if(kind==='dog' && p.s!=null && p.route===actor.plan.route && p.start===actor.plan.start && p.s<=actor.r.L) {
      const w=g.eco.humans.at(actor.r,p.s,.6);
      actor.s=p.s;actor.dir=p.dir;
      actor.pos.set(w.x,g.env.H(w.x,w.z),w.z);
      actor.dpos.copy(actor.pos);
      if(distance(w,p)<30)actor.dpos.set(p.x,g.env.H(p.x,p.z),p.z);
    }
  }
  live() {
    const g=this.g,h=g.eco.humans,day=g.clock.day,at=this.state?.age||0;
    const rows=[];
    function add(kind,p,extra) {
      if(onMap(p))rows.push({kind,x:p.x,z:p.z,day,at,...extra});
    }
    if(h?.crew)add('crew',h.crew);
    if(h?.picnic && h.picnic.state!=='leaving')add('picnic',h.picnic,{crumbs:h.picnic.node.uses});
    const dog=h?.dogs?.find(d=>!d.leaving);
    if(dog)add('dog',dog.dpos,{s:dog.s,dir:dog.dir,route:dog.plan.route,start:dog.plan.start});
    return rows;
  }
  observe() {
    const s=this.state;
    for(const p of this.live())s.seen=[p,...s.seen.filter(e=>e.kind!==p.kind)];
  }
  update(dt) {
    if(!this.state||!shared(this.g)||!manual(this.g))return;
    this.scan-=dt;
    if(this.scan<=0) {this.observe();this.scan=1;}
  }
  entries() {
    const g=this.g;
    if(!visible(g)||!['free','survival'].includes(g.mode))return [];
    const s=shared(g)?this.state:null,rows=[];
    const add=(kind,text,p)=>{
      if(!onMap(p)||g.env.center && distance(g.env.center,p)>=g.env.radius-2)return;
      rows.push({kind,text,point:{x:p.x,y:Number.isFinite(p.y)?p.y:g.env.H(p.x,p.z),z:p.z}});
    };
    const live=this.live();
    for(const p of live)add(p.kind,labels[p.kind]+' here now',p);
    for(const p of s?.seen||[])if(!live.some(row=>row.kind===p.kind)&&s.age-p.at<24)
      add(p.kind,labels[p.kind]+' seen earlier',p);
    if(s) {
      for(const hit of s.damage)if(hit.until>s.age)add('storm','Storm damage · '+Math.ceil(hit.until-s.age)+' h left',this.sites.get(hit.key));
      for(const key of ['flower','fresh']) {
        const n=this.sites.get(s[key]?.key);
        if(n?.uses && (key==='flower'||s.flower?.key!==s.fresh?.key))
          add('blossom',key==='flower'?'New blossom from pollen':'Fresh blossom',n);
      }
    }
    for(const n of g.res.nodes)if(n.kind==='lawn'&&n.uses<n.max)
      add('lawn',(n.uses<=2?'Heavily grazed lawn':'Grazed lawn')+' · '+n.uses+' of '+n.max+' left',n);
    return rows.sort((a,b)=>distance(a.point,g.animal.pos)-distance(b.point,g.animal.pos));
  }
}

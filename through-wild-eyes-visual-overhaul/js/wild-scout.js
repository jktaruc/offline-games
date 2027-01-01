import {foodCost,nature} from './wild-character.js?v=4279b63b9d';
// The existing scout flies each leg using its ordinary movement controller.
// A search is transient. Reopening a save never consumes another portion.
import { distance, inRange, usableFood } from './wild-goals.js?v=4279b63b9d';
import { avoidLawn, forage, seasonalFood } from './wild-ecosystem.js?v=4279b63b9d';
import { caution, memory, nodeKey, warn } from './wild-memory.js?v=4279b63b9d';
import { family, manual } from './wild-family.js?v=4279b63b9d';

const resting = a => ['perch','hang','ground'].includes(a.state);
const priority = job => job?.guide || job?.family ||
  ['storm','dogwarn','water','dawn','shade','roost','rings'].includes(job?.id);

export function dangerAt(g,p) {
  return g.eco.threats.find(t => ['crew','dog','crowd'].includes(t.kind) &&
    distance(t,p) < Math.max(t.kind === 'dog' ? 20 : 10,t.r || 0));
}

// Look at the actual disturbance and the current home range. A leashed
// dog on the ground doesn't threaten a bat feeding high in a gum.
export function disturbance(g,p) {
  if (!p) return null;
  const low = p.kind === 'lawn' || p.kind === 'gumnut';
  const threat = g.eco.threats.find(t => {
    if (t.kind === 'crew') return distance(t,p) < t.r + 8;
    if (!low) return false;
    if (t.kind === 'dog') return distance(t,p) < Math.max(24,t.r + 5);
    if (t.kind === 'crowd') return distance(t,p) < t.r + 6;
    return false;
  });
  if (threat) return threat.kind;
  if (g.kookas?.intruding && g.kookas.rival?.pos && distance(g.kookas.rival.pos,p)<16) return 'rival';
  if (low && g.eco.threats.some(t => t.kind==='person' && distance(t,p)<5)) return 'person';
  return null;
}
const alarms = {dog:'a dog', crew:'tree work', crowd:'a crowd', rival:'a bird defending its territory', person:'someone crossing the lawn'};
const voice = g => g.animal.species.id==='cockatoo' ? g.voices.screech(0,1) : g.voices.chatter?.(0,1);

function landing(g,n) {
  if (n.kind==='lawn') {
    if (g.env.branches.treesNear(n.x,n.z,1.3).length) return null;
    const pos=g.animal.pos.clone().set(n.x,g.env.floor(n.x,n.z),n.z);
    return {state:'ground',pos};
  }
  const site=g.env.branches.siblings({tree:n.tree,id:-1}).find(s=>
    s.r>=.012 && s.height>3 && inRange(g,s.bottom) &&
    g.env.floor(s.bottom.x,s.bottom.z)<s.bottom.y-1);
  if (site) return {state:'hang',site,pos:site.bottom,yaw:site.yaw};
  return null;
}

// Experienced scouts can take the lead. A new lawn must be unfamiliar.
// Nectar uses the same seasonal corridor as the evening colony.
export function leadChoice(g) {
  const m=memory(g);
  if(!family(g).bonds.scout.length && !m?.friends.some(p=>p.role==='scout' && p.finds)) return null;
  const bird=g.animal.species.id==='cockatoo';
  const source=bird?g.res.nodes.filter(n=>n.kind==='lawn'&&!m?.food.some(e=>e.key===nodeKey(n)))
    .sort((a,b)=>distance(g.animal.pos,a)-distance(g.animal.pos,b)):seasonalFood(g,Infinity);
  for(const n of source) {
    const d=distance(n,g.animal.pos);
    if(n.uses<2 || n===g.food || n.dormant || d<20 || d>245 || caution(m,n) ||
        avoidLawn(g,n)||disturbance(g,n)||!usableFood(g,n)) continue;
    const target=landing(g,n);
    if(target) return {node:n,target};
  }
  return null;
}

export class Scout {
  constructor(company) {
    this.company=company;
    this.g=company.g;
    this.name=company.profiles[0].name;
    this.actor=company.members[0].a;
    this.idle=0;
    this.cooldown=0;
    this.blockCallUntil=-Infinity;
    this.phase='with';
    this.lastAlarm=-Infinity;
  }
  get away() { return this.phase==='out' || this.phase==='waiting'; }
  say(text) {
    this.g.hud.toast(text,3100,true);
  }
  available() {
    const g=this.g;
    return !g.growth?.active && !g.growth?.leading && !this.company.rescue && !family(g).rescue && !this.company.trip && !family(g).trip && !g.rec().wild.guided &&
      !priority(g.dyn.cur) && !this.company.warning && !g.bench && !g.autopilot?.on &&
      !g.photo && !g.blackout && ['free','survival'].includes(g.mode) &&
      !['storm','building'].includes(g.eco.weather.phase);
  }
  // A search only runs on departure. No per-frame resource sort or ray cast.
  choose() {
    const g=this.g, a=g.animal, kind=a.species.id==='cockatoo'?'lawn':'blossom';
    const m=memory(g),trait=nature(this.name);
    const known=new Set(m?.food.map(e=>e.key));
    let best=null, cost=Infinity;
    for (const n of g.res.nodes) {
      if (n.kind!==kind || n.uses<2 || n===g.food || n.dormant) continue;
      const d=distance(n,a.pos);
      const score=foodCost(trait,d,n.uses,known.has(nodeKey(n)),d)+
        (caution(m,n)||avoidLawn(g,n)?500:0);
      if (d<18 || d>185 || score>=cost || disturbance(g,n) || !usableFood(g,n)) continue;
      const target=landing(g,n);
      if (target) {best={node:n,target};cost=score;}
    }
    return best;
  }
  start(explicit=false,lead=false) {
    const g=this.g;
    if (this.phase!=='with' || !this.available()) return false;
    const choice=lead?leadChoice(g):this.choose();
    if (!choice) {this.cooldown=30; return false;}
    this.leading=lead;this.phase='out'; this.node=choice.node; this.target=choice.target;
    this.elapsed=0; this.idle=0;
    this.showGoal=explicit || (g.mode==='free'?!!g.save.settings.suggestions:!g.rec().wild.quiet);
    if (explicit && g.dyn.cur) g.dyn.clearCard();
    if (this.showGoal && !g.dyn.cur) g.dyn.next=0;
    const food=this.node.kind==='lawn'?'seeds':this.node.kind==='fig'?'figs':'blossom';
    this.say(lead?'Follow '+this.name+' to '+food+'.':this.name+' is looking for '+food+'. Follow or use Recall.');
    return true;
  }
  // Never substitute a scout objective for an urgent drink, guide or family outing.
  card() {
    const node=this.node;
    return {id:'scout',scout:true,text:this.message(),target:()=>node,check:()=>false,
      valid:()=>this.away && this.node===node && this.showGoal};
  }
  message() {
    if (this.phase==='out' && this.leading) return 'Follow '+this.name+' to '+(this.node.kind==='lawn'?'a new lawn.':this.node.kind==='fig'?'the fig tree.':'seasonal blossom.');
    if (this.phase==='out') return 'Follow '+this.name+' or tap Recall.';
    return (this.node.kind==='lawn'?'Land and forage':'Hang and feed')+' with '+this.name+' · '+this.node.uses+' left';
  }
  announceDanger(kind,place) {
    const g=this.g;
    if (g.t-this.lastAlarm<9) return;
    this.lastAlarm=g.t;
    if (warn(g,place,kind,true)) g.persist();
    this.actor.call=1;
    voice(g);
    this.say(this.name+' spotted '+alarms[kind]+'. Stay clear.');
  }
  cancel() {
    if (!this.away) return;
    const g=this.g;
    if (this.actor.state==='approach') this.actor.act('abort');
    this.phase='return'; this.node=this.target=null;
    this.company.scan=0;
    this.blockCallUntil=g.t+.55;
    this.cooldown=75; this.idle=0;
    if (g.dyn.cur?.scout) {g.dyn.clearCard();g.dyn.next=4;}
  }
  recall() {
    if (!this.away) return false;
    this.cancel();
    voice(this.g);
    this.say(this.name+' heard you and is coming back.');
    return true;
  }
  decide(dt,player) {
    const g=this.g,a=this.actor;
    if (!manual(g)) {this.cancel();return;}
    this.cooldown=Math.max(0,this.cooldown-dt);
    const gap=player.pos.distanceTo(a.pos);
    if (this.phase==='return') {
      if (gap<=12 && (player.state==='fly' || resting(a))) {
        this.phase='with';
        if (!this.company.trip && !this.company.warning) this.say(this.name+' is back with you.');
      }
      return;
    }
    if (this.phase==='with') {
      // Both companions must have arrived before the scout leaves on its own.
      const friend=this.company.members[1].a;
      if (player.site && resting(player) && resting(a) && resting(friend) &&
          gap<10 && friend.pos.distanceTo(player.pos)<12 && !this.cooldown &&
          !g.dyn.cur && this.available()) this.idle+=dt;
      else this.idle=0;
      if (this.idle>=12) this.start();
      return;
    }
    const n=this.node;
    const risk=disturbance(g,n);
    this.elapsed+=dt;
    if (risk || !this.available() || gap>(this.leading?285:230) || !g.res.nodes.includes(n) ||
        !usableFood(g,n) || (this.phase==='out' && n.uses<=1) || this.elapsed>(this.leading?85:32)) {
      this.cancel();
      if (risk) this.announceDanger(risk,n);
      else if (!this.company.warning && !this.company.trip) this.say(this.name+' is turning back.');
      return;
    }
    if (this.phase==='out' && resting(a) && g.res.at(a)===n) {
      // Keep a portion available for the player, including while they feed.
      if (g.res.at(player)===n || player.feedT>0) {this.cancel();return;}
      g.res.consume(n);
      if(forage(g,n,'finds','scout')) g.persist();
      a.gift={age:0,kind:n.kind,state:a.state,side:0};
      this.phase='waiting';this.elapsed=0;
      this.say(this.name+' found '+(n.kind==='lawn'?'seeds':n.kind==='fig'?'figs':'blossom')+'. '+n.uses+(n.uses===1?' portion left.':' portions left.'));
    }
    if (this.phase==='waiting' && (this.elapsed>=(this.leading?42:18) || (gap<12 && g.res.at(player)===n))) {
      this.cancel();return;
    }
    if (g.dyn.cur?.scout) g.dyn.cur.text=this.message();
    const plan=this.company.plans[0];
    plan.leader=this.target;
    plan.ground=n.kind==='lawn'?this.target.pos:null;
    plan.site=this.target.site || null;
    plan.avoidGround=false;
  }
}

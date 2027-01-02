// A voluntary episode inside the live park. Save only the two tree locations,
// family role and choice already made. Branch meshes vary with the preset.
import {family,partners,manual,bond} from './wild-family.js?v=582495fe46';
import {distance,homeKey,inRange,closed} from './wild-goals.js?v=582495fe46';
import {temperament} from './wild-temper.js?v=582495fe46';
import {pauseFlight} from './wild-outing.js?v=582495fe46';

const bird=g=>g.animal.species.id==='cockatoo';
const rest=g=>bird(g)?'perch':'hang';
const dirs=['north','north-east','east','south-east','south','south-west','west','north-west'];
function safeTree(g,tree) {
  const p=g.env.trees[tree];
  return p && !closed(g,tree) && inRange(g,p) &&
    !g.eco.threats.some(t=>t.kind==='crew' && distance(t,p)<t.r+5);
}
function grips(g,tree) {
  if(!safeTree(g,tree))return [];
  const a=g.animal,k=a.contact,min=(a.species.perch||a.species.hang).minR;
  const sites=g.env.branches.siblings({tree,id:-1}).filter(site=>{
    const pos=site[k];
    return !site.hollow && site.r>=Math.max(.012,min) && site.height>3.2 &&
      inRange(g,pos) && g.env.floor(pos.x,pos.z)<pos.y-1 &&
      g.eco.sheltered({state:rest(g),site,pos});
  });
  // Prefer a pair of separate grips within sight of each other.
  let result=[],best=Infinity;
  const t=g.env.trees[tree];
  for(const s of sites) for(const q of sites) {
    const p=s[k],v=q[k],gap=p.distanceTo(v);
    if (gap<.51 || gap>2.4)continue;
    const across=Math.abs(Math.cos(s.yaw)*(p.x-v.x)-Math.sin(s.yaw)*(p.z-v.z));
    const cost=Math.abs(gap-.76)+1.15*Math.abs(p.y-v.y)+1.3*(gap-across)
      +Math.max(0,1.9-distance(t,p))+.12*Math.abs(s.height-7);
    if(cost<best){best=cost;result=[s,q];}
  }
  return result;
}
function recover(g,key) {
  if(!key)return [];
  const [x,z]=key.split('/').map(v=>Number(v)/10);
  const index=g.env.branches.treesNear(x,z,1).find(t=>homeKey(g,t)===key);
  return index==null?[]:grips(g,index);
}
function choose(g,from,skip,length) {
  const B=g.env.branches, p=g.animal.pos;
  // A gentle turn on the first leg and a real change of heading on return.
  const choices=B.treesNear(from.x,from.z,195).filter(t=>t!==skip && safeTree(g,t))
    .map(t=>{
      const q=g.env.trees[t],d=distance(q,from);
      const facing=((from.x-q.x)*Math.sin(g.animal.yaw)+(from.z-q.z)*Math.cos(g.animal.yaw))/Math.max(d,1);
      const cost=Math.abs(d-length)+(skip==null?32*(1-facing):distance(q,p)*.2);
      return {t,d,cost};
    }).filter(q=>q.d>=52).sort((a,b)=>a.cost-b.cost);
  let fallback=[];
  for(const q of choices) {
    const pair=grips(g,q.t);
    if (!pair.length) continue;
    if (!fallback.length)fallback=pair;
    const k=g.animal.contact, a=pair[0][k],b=pair[1][k];
    if(skip==null || (a.distanceTo(b)<=1.18 && Math.abs(a.y-b.y)<.48 &&
        distance(a,g.env.trees[q.t])>1.45 && distance(b,g.env.trees[q.t])>1.45)) return pair;
  }
  return fallback;
}
function locations(g,saved) {
  let lost=recover(g,saved?.lost);
  if(!lost.length) lost=choose(g,g.animal.pos,null,bird(g)?112:88);
  if(!lost.length)return null;
  let cover=recover(g,saved?.cover);
  if(!cover.length || cover[0].tree===lost[0].tree)
    cover=choose(g,lost[0][g.animal.contact],lost[0].tree,bird(g)?96:72);
  return cover.length?{lost,cover}:null;
}

export function startRescue(g) {
  if (!['free','survival'].includes(g.mode) || g.bench || g.photo || g.blackout ||
      g.autopilot?.on || g.growth?.active || g.growth?.leading || g.pair.company?.rescue) return false;
  const f=family(g),profile=partners(g)[1];
  const old=f.rescue?.role===profile.role?f.rescue:null;
  const picks=locations(g,old);
  if(!picks)return false;
  pauseFlight(g);
  g.dyn.reset();
  if(!g.pair.members)g.pair.call(g.animal);
  const c=g.pair.company;
  c.scout?.cancel();
  c.warning='';c.scan=0;c.reunionAt=-Infinity;
  g.pair.flown=false;
  f.rescue={role:profile.role,step:old?.step||'search',heard:!!old?.heard,
    lost:homeKey(g,picks.lost[0].tree),cover:homeKey(g,picks.cover[0].tree)};
  c.rescue=new StormSearch(g,c,f.rescue,picks);
  g.dyn.activate(c.rescue.card());
  g.hud.toast(c.rescue.state.step==='escort'?'Lead '+profile.name+' to cover.':
    'A gust split the pair. '+profile.name+' is missing.',2700,true);
  g.persist();
  return true;
}

class StormSearch {
  constructor(g,c,state,{lost,cover}) {
    this.g=g;this.c=c;this.state=state;this.lost=lost;this.cover=cover;
    this.trait=temperament(g,c.profiles[1]);
    this.friend=c.members[1].a;this.name=c.profiles[1].name;
    this.started=g.t;this.lastCall=-Infinity;this.replyAt=Infinity;this.scan=0;
    this.arrived=0;this.blocked=false;
    // Set the missing animal on its starting branch at episode entry only.
    // From the first signal onward every move goes through Animal.update.
    if(state.step==='search') {
      const a=this.friend;
      a.placeOnSite(lost[0]);a.approach=null;a.approachTarget=null;a.boost=0;
      a.gift=null;a.feedT=0;a.call=0;a.animate(.01,false);
    }
    for(const [i,m] of c.members.entries()) {
      const plan=c.plans[i];
      plan.guide.active=false;plan.leader=plan.site=plan.ground=plan.aim=null;
      if (m.a.state==='approach')m.a.act('abort');
    }
  }
  strength() {
    // Fixed game time, independent of the clock and persisted weather settings.
    const t=this.g.t-this.started;
    return Math.min(.83,.45+t*.13)*Math.max(0,Math.min(1,(95-t)/30));
  }
  grip() {
    if(!this.target())return null;
    return this.state.step==='escort'?this.cover[0]:this.lost[1];
  }
  landing(site) {
    const grip=this.grip();
    if(!grip || !site || site.tree!==grip.tree)return false;
    if(this.state.step==='search')return site.id!==this.lost[0].id;
    const g=this.g;
    return g.eco.sheltered({state:rest(g),site,pos:site[g.animal.contact]});
  }
  site(){return this.state.step==='search'?this.lost[0]:this.cover[0];}
  target(){
    if(this.blocked || (this.state.step==='search' && !this.state.heard))return null;
    return this.site()[this.g.animal.contact];
  }
  near(){
    return !this.blocked && this.g.animal.pos.distanceTo(this.friend.pos)<=22;
  }
  label(){
    return this.state.step==='escort'?'Call':this.state.heard && this.near()?'Guide':'Call';
  }
  card(){
    return {id:'rescue',rescue:true,text:this.message(),target:()=>this.target(),check:()=>false};
  }
  message(){
    const g=this.g,a=g.animal,s=this.state,n=this.name;
    if(this.blocked)return 'No safe tree yet. Wait or tap to pause.';
    if(s.step==='search') {
      if(!s.heard)return bird(g)?'Call to hear '+n+' answer.':'Call or Sniff to find '+n+'.';
      if(this.near())return 'Tap Guide to bring '+n+' with you.';
      return bird(g)?'Follow the reply. Look for '+n+'.':'Follow the scent. Sniff for '+n+'.';
    }
    if(a.site?.tree===this.cover[0].tree && a.state===rest(g))
      return g.eco.sheltered(a)?'Wait here for '+n+' to settle.':'Too exposed. Try the Shelter marker.';
    if(a.state===rest(g))return 'Take off. Lead '+n+' to Shelter.';
    if(distance(a.pos,this.target())<28)return bird(g)?'Perch on Shelter.':'Hang from Shelter.';
    return 'Lead '+n+' to the marked shelter.';
  }
  voice(pan,vol) {
    const g=this.g;
    if(bird(g))g.voices.screech(pan,vol);
    else g.voices.chatter(pan,vol);
  }
  mark() {
    const a=this.friend;
    this.g.hud.showMarks([{...a.pos,kind:'flock',label:this.name}],5);
  }
  signal(sense=false) {
    const g=this.g,a=g.animal,s=this.state;
    if(!manual(g) || this.blocked || g.t-this.lastCall<.4)return;
    this.lastCall=g.t;
    if(!sense){a.call=1;this.voice(0,.82);}
    if(s.step==='escort') {
      this.replyAt=g.t+.4;
      this.mark();g.hud.toast(this.name+' is '+Math.round(this.friend.pos.distanceTo(a.pos))+' m away.',1500);
      return;
    }
    if(s.heard && this.near() && !sense) {
      s.step='escort';this.c.scan=0;
      this.replyAt=g.t+.35;
      g.hud.showMarks([],0);
      if(this.friend.state==='approach')this.friend.act('abort');
      g.hud.toast(this.name+' answered. Lead the way to Shelter.',2300,true);
    } else {
      s.heard=true;
      if(!sense)this.replyAt=g.t+.45;
      const pos=this.friend.pos;
      const heading=dirs[(Math.round(Math.atan2(pos.x-a.pos.x,a.pos.z-pos.z)*4/Math.PI)+8)%8];
      const clue=sense?(bird(g)?'A flash of white':'Familiar scent'):this.name+' calls';
      g.hud.toast(clue+' to the '+heading+' · '+Math.round(distance(a.pos,pos))+' m',1900);
      if(sense || distance(a.pos,pos)<55)this.mark();
    }
    g.persist();
  }
  // The scout stays on lookout. The companion waits, then follows the player
  // with its normal flight controller. Neither animal moves the player.
  plan(player) {
    const g=this.g,k=player.contact;
    const search=this.state.step==='search';
    for(const [i,plan] of this.c.plans.entries()) {
      plan.site=plan.leader=plan.aim=plan.ground=null;
      plan.avoidGround=true;plan.guide.active=false;
      plan.trail=i?3.5+this.trait.trail:-4;
      // Reserve the second grip on approach, before a follower picks its
      // normal offset from the player. Either grip may be taken manually.
      const seat=player.state==='approach'?player.approachTarget?.site:player.site;
      const arriving=seat?.tree===this.cover[0].tree;
      const s=i && search?this.lost[0]:i && arriving?
        (seat.id===this.cover[1].id?this.cover[0]:this.cover[1]):null;
      if(s && safeTree(g,s.tree)) {
        plan.site=s;
        plan.leader={state:rest(g),site:s,pos:s[k],yaw:s.yaw,contact:k};
      }
    }
  }
  update(dt) {
    const g=this.g,a=g.animal,b=this.friend;
    if(!manual(g))return;
    if(this.c!==g.pair.company || family(g).rescue!==this.state){this.pause();return;}
    if((this.scan-=dt)<=0) {
      this.scan=.5;
      const key=this.state.step==='search'?'lost':'cover';
      if(!safeTree(g,this.site().tree)) {
        const avoid=key==='lost'?this.cover[0].tree:this.lost[0].tree;
        const pair=choose(g,a.pos,avoid,75);
        this.blocked=!pair.length;
        if(!this.blocked) {
          this[key]=pair;
          this.state[key]=homeKey(g,pair[0].tree);
          if(b.state==='approach')b.act('abort');
          this.c.scan=0;g.persist();
          g.hud.toast('Tree work ahead. Follow the new bearing.',2400);
        }
      } else this.blocked=false;
    }
    if(g.t>=this.replyAt) {
      this.replyAt=Infinity;
      const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z;
      const yaw=g.rig?.mode==='third'?g.rig.chase+g.rig.yawOff:a.yaw;
      const pan=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,Math.hypot(dx,dz));
      b.call=1;this.voice(pan*.9,.68);
    }
    if(g.dyn.cur?.rescue)g.dyn.cur.text=this.message();
    const together=!this.blocked && this.state.step==='escort' &&
      [a,b].every(x=>x.state===rest(g) && x.site?.tree===this.cover[0].tree && g.eco.sheltered(x)) &&
      a.pos.distanceTo(b.pos)<12;
    this.arrived=together?this.arrived+dt:0;
    if(this.arrived<.7)return;
    this.c.sharedAt=g.t;
    const first=bond(g,this.state.role,'rescued');
    const f=family(g);f.rescue=null;
    this.c.reunionAt=this.c.returnedAt=g.t;
    this.c.returnNotice=this.name+' is safe.';
    this.c.scout.cooldown=25;
    this.pause(false);
    g.voices.grip();
    g.hud.toast(this.name+' is safe.'+(first?' You earned their trust.':' Together again.'),3500);
    g.persist();
  }
  pause(save=true) {
    const g=this.g;
    this.c.rescue=null;this.c.scan=0;
    if(g.dyn.cur?.rescue)g.dyn.clearCard();
    g.dyn.next=18;g.objTarget=null;g.hud.showMarks([],0);
    if(save)g.persist();
  }
}

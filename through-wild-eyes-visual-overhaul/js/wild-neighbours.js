// Local residents have their own home, feeding schedule and relationship with
// the player. They forage at the edge of a patch. The marked portions belong
// to the existing scout / family / player economy, never to background AI.
import { clearSocialPose, socialPose } from './ronin-wildlife/social-motion.js?v=776d81f730';
import { Follower } from './companions.js?v=776d81f730';
import { manual } from './wild-family.js?v=776d81f730';
import { closed, distance, inRange, nodeKey, pointKey, supported, usableFood, wildRecord } from './wild-goals.js?v=776d81f730';
import { caution, memory as worldMemory } from './wild-memory.js?v=776d81f730';
import { avoidLawn, damaged } from './wild-ecosystem.js?v=776d81f730';
import { disturbance } from './wild-scout.js?v=776d81f730';
import { foodStop, SoloFlight } from './wild-solo-flight.js?v=776d81f730';
import { clearGesture, offerGesture, sideOf } from './ronin-wildlife/family-motion.js?v=776d81f730';

const names={cockatoo:['Banksia','Sprig'],flyingfox:['Acacia','Dew']};
const alertWords={lost:'is calling for help',dog:'spotted a dog',crew:'heard tree work',
  rival:'heard a territorial call',crowd:'spotted a crowd',person:'spotted a walker'};
const count=(n,max)=>Number.isSafeInteger(n)&&n>0?Math.min(n,max):0;
const coords=/^-?\d{1,6}\/-?\d{1,6}$/;
function memory(g) {
  const r=wildRecord(g),m=r.neighbours?.v===1?r.neighbours:{};
  const prefix=g.animal.species.id==='cockatoo'?'lawn@':'blossom@';
  // Keep the last successful feeding location, never a transient tree or
  // resource index. New sites still have to pass every safety check.
  const patch=typeof m.patch==='string' && m.patch.startsWith(prefix) &&
    coords.test(m.patch.slice(prefix.length)) ? m.patch : null;
  const value={v:1,patch,visits:patch?count(m.visits,3):0,home:typeof m.home==='string' && coords.test(m.home)?m.home:null,
    rival:typeof m.rival==='string' && m.rival.startsWith(prefix) && coords.test(m.rival.slice(prefix.length))?m.rival:null,
    meals:count(m.meals,3),adult:count(m.adult,3),young:count(m.young,3),
    helped:m.helped===true,met:m.met===true};
  if(!Number.isInteger(r.neighbours?.v) || r.neighbours.v<=1)r.neighbours=value;
  return value;
}

function reservations(g) {
  return [g.animal,g.growth?.actor,...(g.pair?.members||[]).map(m=>m.a)]
    .map(a=>a?.state==='approach'?a.approachTarget:a).filter(a=>a?.pos && a.state!=='fly');
}
const grip=(site,k)=>({site,pos:site[k],state:k==='top'?'perch':'hang',yaw:site.yaw});
function findHome(g,near,key,allowPlayerTree=false) {
  const k=g.animal.contact,B=g.env.branches;
  const yaw=g.animal.yaw, occupied=reservations(g);
  let best=null,score=Infinity;
  // Favour neighbouring grips on a visible tree. A remembered tree can be
  // recovered on another quality preset even when the branch IDs differ.
  const trees=key?[g.env.trees.findIndex(t=>pointKey(t)===key)]:B.treesNear(near.x,near.z,50);
  for (const tree of trees) {
    if(tree<0 || (!key && !allowPlayerTree && tree===g.animal.site?.tree) || closed(g,tree) || disturbance(g,g.env.trees[tree]))continue;
    const all=B.siblings({tree,id:-1}).filter(s=>s.r>=.012 && s.height>3 &&
      inRange(g,s[k]) &&
      occupied.every(a=>a.pos.distanceTo(s[k])>.95));
    for (const a of all) {
      const p=a[k],d=p.distanceTo(near);
      const cost=d+12*(1-Math.cos(Math.atan2(near.x-p.x,near.z-p.z)-yaw))+Math.abs(p.y-near.y);
      if(cost>=score)continue;
      const clear=v=>Math.max(g.env.floor(v.x,v.z),g.env.roofAt(v.x,v.z))<v.y-1;
      if(!clear(p))continue;
      for(const b of all) {
        const gap=p.distanceTo(b[k]);
        if(gap<.75 || gap>2.45)continue;
        const lateral=Math.abs((p.z-near.z)*(b[k].x-p.x)-(p.x-near.x)*(b[k].z-p.z))/Math.max(.1,d);
        const merit=cost+2*(gap-lateral)+2*Math.abs(gap-1.05)+Math.abs(b[k].y-p.y);
        if (merit<score && clear(b[k])) {score=merit;best=[a,b];}
      }
    }
  }
  return best || (!key && !allowPlayerTree && g.animal.site ? findHome(g,near,null,true) : null);
}
const arrived=(a,stop)=>a.state===stop.state && (stop.site?a.site?.id===stop.site.id:a.pos.distanceTo(stop.pos)<.65);
function heading(g,a) {
  const p=g.animal.pos,q=a.pos;
  const angle=Math.atan2(p.x-q.x,p.z-q.z)-(g.animal.yaw+(g.rig?.yawOff||0));
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  return Math.abs(delta)<.25?'Ahead':Math.abs(delta)>2.65?'Behind you':delta>0?'Look left':'Look right';
}
const fromPlayer=(g,a)=>g.animal.pos.distanceTo(a.pos);
function bearing(g,a) {
  const p=g.animal.pos;
  const compass=['N','NE','E','SE','S','SW','W','NW'];
  return Math.round(fromPlayer(g,a))+'\u00a0m\u00a0'+compass[(8+Math.round(4*Math.atan2(a.pos.x-p.x,p.z-a.pos.z)/Math.PI))%8];
}

export class Neighbours {
  constructor(g) {
    this.g=g;
    this.pool=new Map();
    this.clear();
  }
  clear() {
    if(this.markers && this.g.hud.markPts===this.markers)this.g.hud.showMarks([],0);
    this.endLesson();
    if(this.reaction)this.stopListening();
    this.members?.forEach(m=>{clearSocialPose(m.a);clearGesture(m.a);m.dispose();});
    this.labels=this.markers=this.members=this.adult=this.young=this.home=this.node=this.mem=this.alert=this.phase=null;
    this.flights=this.targets=this.food=this.roost=this.names=null;
    this.watchLeft=this.timer=this.acc=this.retry=this.scan=this.ask=this.block=this.greet=0;
    this.previousRisk=this.deliveryKey=this.reaction=null;
    this.responseCooldown=this.waryUntil=0;
    this.familiar=false;
    this.returned=this.delivery=this.joining=this.shared=this.asked=false;
  }
  get friendly(){return !!(this.mem?.adult && this.mem.young && !this.mem.rival);}
  available(){
    const g=this.g;
    return manual(g) && supported(g.animal.species.id);
  }
  adopt(home) {
    this.home=home;
    this.roost=home.map(s=>grip(s,this.g.animal.contact));
    this.mem.home=pointKey(this.g.env.trees[home[0].tree]);
  }
  start() {
    const g=this.g,a=g.animal,sp=a.species.id;
    if(!this.available())return false;
    this.names=names[sp];
    this.mem=memory(g);
    const home=(this.mem.home && findHome(g,a.pos,this.mem.home))||findHome(g,a.pos);
    if(!home){this.retry=5;return false;}
    this.adopt(home);
    if(!this.pool.has(sp))this.pool.set(sp,[.95,.74].map(size=>{
      const m=new Follower(g.env,g.scene,a.species,a.pos,size);
      m.a.model.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
      return m;
    }));
    this.members=this.pool.get(sp);
    this.flights=this.members.map(m=>new SoloFlight(g,m));
    this.adult=this.members[0].a;this.young=this.members[1].a;
    for(const [i,m] of this.members.entries()){
      const b=m.a;
      g.scene.add(b.model.root);
      b.model.root.visible=home[i][a.contact].distanceTo(a.pos)<170;
      b.call=b.boost=b.lookYaw=b.feedT=b.flare=b.roll=b.pitch=b.flip=m.cool=0;
      b.approach=b.approachTarget=null;
      b.placeOnSite(home[i]);b.events.length=0;
      b.animate(.01,false);
    }
    this.setPhase('rest',this.roost);
    return true;
  }
  endLesson() {
    if(!this.lesson)return;
    for(const a of [this.adult,this.young]) {
      a.model.foodKind=null;
      a.feedT=a.feedAnim=a.lookYaw=0;
    }
    this.lesson=null;
  }
  // The first trip is a delivery. Once a youngster can follow, let it
  // watch a bite before trying its own. Practised foragers need less time.
  beginLesson() {
    const kind=this.node.kind;
    const watch=kind==='lawn' ? 2.15 : 1.83;
    this.lesson={delay:this.mem.meals>1 ? watch*.57 : watch,imitating:false,kind};
    this.adult.model.foodKind=kind;
    this.adult.startFeed(2.3);
    if(this.joining)this.young.lookYaw=-sideOf(this.young,this.adult.pos);
  }
  teach() {
    const lesson=this.lesson;
    if(!lesson || !this.joining || lesson.imitating || this.timer<lesson.delay)return;
    if(!this.food.every((stop,i)=>arrived(this.members[i].a,stop)))return;
    this.young.lookYaw=0;
    this.young.model.foodKind=lesson.kind;
    this.young.startFeed(2.1);
    this.adult.lookYaw=-sideOf(this.adult,this.young.pos);
    lesson.imitating=true;
  }
  setPhase(phase,targets) {
    if(this.phase==='feed')this.endLesson();
    if(this.reaction)this.stopListening();
    for(const [i,m] of this.members.entries()){
      if(m.a.state==='approach' && this.targets?.[i]!==targets[i])m.a.act('abort');
    }
    if(this.phase==='encounter'||this.phase==='rejoined'){
      clearSocialPose(this.adult);clearSocialPose(this.young);
    }
    this.targets=targets;
    this.phase=phase;
    this.timer=0;
  }
  // Reserve neighbours' own landing positions, avoid contested lawns or
  // gums and keep an alternative when the player is teaching a route.
  choose() {
    const g=this.g,mem=this.mem,from=this.roost[0].pos,c=g.pair?.company;
    const kind=g.animal.species.id==='cockatoo'?'lawn':'blossom';
    const warnings=worldMemory(g);
    // A protective adult checks the patch first and avoids leading a young
    // neighbour into a recent disturbance or a badly grazed patch.
    const known=n=>mem.visits>0 && mem.patch===nodeKey(n);
    const recentlyUnsafe=n=>this.waryUntil>g.t && this.previousRisk===nodeKey(n);
    const rank=n=>distance(n,from)
      -(known(n) && n.uses>=2 ? 24+mem.visits*13:0)
      +(recentlyUnsafe(n)?510:0)+(caution(warnings,n)?400:0)+(n.uses<2?80:0)+(nodeKey(n)===mem.rival?800:0)+
      (c?.trip?.meal===n || c?.scout?.node===n || g.growth?.meal===n?500:0)+
      (!this.friendly && (distance(g.animal.pos,n)<12 ||
        (kind==='lawn' && g.flock.birds.some(b=>b.state==='ground' && distance(b.pos,n)<10)))?240:0);
    const choices=g.res.nodes.filter(n=>n.kind===kind && n.uses>0 && !n.dormant &&
      distance(n,from)>18 && distance(n,from)<260 && !disturbance(g,n)).sort((a,b)=>rank(a)-rank(b) || nodeKey(a).localeCompare(nodeKey(b)));
    for(const n of choices) {
      if(!usableFood(g,n) || avoidLawn(g,n) || damaged(g,n))continue;
      const adult=foodStop(g,n,g.animal);
      if(!adult)continue;
      const young=foodStop(g,n,adult);
      if(!young || young.pos.distanceTo(adult.pos)<.7 || young.pos.distanceTo(g.animal.pos)<.7)continue;
      this.familiar=known(n);
      this.node=n;this.food=[adult,young];return true;
    }
    return false;
  }
  speak(a) {
    a.call=1;
    if(fromPlayer(this.g,a)>70)return;
    if(a.species.id==='cockatoo')this.g.voices.screech?.(0,.48);
    else this.g.voices.chatter?.(0,.48);
  }
  // An ordinary call can be overheard by the residents. It must never
  // complete a lesson or take priority over a rescue or the player's flock.
  listen() {
    if(!this.available() || !this.adult || this.phase!=='rest' || this.alert ||
       this.responseCooldown>0 || fromPlayer(this.g,this.adult)>44 ||
       this.g.encounters?.active || this.g.sky?.danger)return;
    const wary=!!this.mem.rival;
    this.reaction={time:0,trust:this.friendly, wary,answered:false};
    this.responseCooldown=7;
  }
  stopListening() {
    this.reaction=null;
    for(const {a} of this.members) a.lookYaw=a.listenSide=a.crestAlarm=0;
  }
  orient(dt) {
    this.responseCooldown=Math.max(0,this.responseCooldown-dt);
    const r=this.reaction;
    if(!r)return;
    const g=this.g,t=r.time+=dt;
    if(this.alert || t>=2.85 || fromPlayer(g,this.adult)>50 ||
       g.sky?.danger || g.encounters?.active || g.eco.weather.storm>.35) {
      this.stopListening();return;
    }
    // Sprig waits for Banksia to look first. Dew turns immediately and
    // Acacia checks on the youngster. Trust shortens the hesitation.
    const bird=this.adult.species.id==='cockatoo';
    const wait=r.wary ? 1.48 : r.trust ? .24 : .88;
    for(const [i,{a}] of this.members.entries()) {
      const checksPartner=bird ? !!i : !i;
      const point=checksPartner && t<wait ? this.members[1-i].a.pos : g.animal.pos;
      const dx=point.x-a.pos.x,dz=point.z-a.pos.z;
      const side=(Math.cos(a.yaw)*dx-Math.sin(a.yaw)*dz)/Math.max(.1,Math.hypot(dx,dz));
      const delay=checksPartner && !r.trust ? .21 : 0;
      const rise=Math.min(1,Math.max(0,(t-delay)*3),Math.max(0,(2.85-t)*2));
      const interest=checksPartner ? .76 : 1.08;
      a.lookYaw=-side*rise*(r.wary?1.1:interest);
      a.listenSide=side*rise;
      a.crestAlarm=rise*(r.trust ? .14 : r.wary ? .92 : .57);
    }
    if(r.trust && !r.answered && t>=(bird ? .83 : .54)) {
      r.answered=true;this.speak(this.young);
    }
  }
  // Never take over a family action. Help is opt-in, while watching, so
  // Call keeps its usual meaning when a player flies past on another trip.
  watching() {
    const g=this.g;
    return this.watchLeft>0 && !g.growth?.active && !g.pair?.company?.rescue && !g.pair?.company?.trip;
  }
  canAnswer() {
    const c=this.g.pair?.company;
    return this.watching() && !!this.alert && this.available() &&
      !c?.scout?.away && !this.g.dyn?.cur?.guide &&
      fromPlayer(this.g,this.young)<=65;
  }
  signal(reason) {
    this.alert=reason; this.ask=12;
    this.speak(this.young);
    if(this.canAnswer())this.g.hud.toast(this.names[1]+' '+alertWords[reason]+'. Tap Call to answer.',4200);
  }
  call() {
    if(this.block>0 && this.available())return true;
    if(!this.canAnswer())return false;
    const g=this.g,m=this.mem;
    this.alert=null;this.block=.5;
    m.adult=Math.min(3,m.adult+1);m.young=Math.min(3,m.young+1);
    m.helped=true;m.rival=null;
    this.speak(g.animal);this.young.call=1;
    this.greet=1;
    g.persist();
    g.hud.toast(this.names[1]+' knows your voice. '+this.names[0]+' is answering.',3200);
    return true;
  }
  fed(n) {
    if(!this.available() || !this.node || n!==this.node || this.shared || fromPlayer(this.g,this.adult)>18 ||
      (this.phase!=='feed' && this.phase!=='out'))return;
    this.shared=true;
    const m=this.mem;
    if(n.uses<1){
      m.rival=nodeKey(n);m.adult=Math.max(0,m.adult-1);
      this.speak(this.adult);
      if(this.watching())this.g.hud.toast(this.names[0]+' will look elsewhere after that last bite.',2600);
    } else {
      m.adult=Math.min(3,m.adult+1);m.rival=null;
      if(fromPlayer(this.g,this.young)<18)m.young=Math.min(3,m.young+1);
      if(this.watching())this.g.hud.toast(this.names[0]+' relaxes and feeds beside you.',2600);
    }
    this.g.persist();
  }
  encounter(actor,name) {
    if(!this.young || !this.available() || !actor?.pos || this.mem.met || this.alert ||
      actor.pos.distanceTo(this.young.pos)>9)return false;
    this.mem.met=true;this.mem.young=Math.min(this.mem.young+1,3);this.mem.rival=null;
    this.speak(this.young);
    if(this.watching())this.g.hud.toast(name+' met '+this.names[1]+'. They recognise each other now.',2600);
    this.g.persist();
    return true;
  }
  goHome(delivery=false) {
    this.deliveryKey=delivery && this.phase==='feed' ? nodeKey(this.node) : null;
    this.delivery=delivery;
    this.node=this.food=null;
    this.setPhase('home',this.roost);
  }
  think() {
    const g=this.g,tree=this.home[0].tree;
    const busy=reservations(g);
    const taken=s=>busy.some(a=>a.pos.distanceTo(s.pos)<.57);
    const bad=closed(g,tree)||disturbance(g,g.env.trees[tree]);
    // A player's landing or an approaching youngster takes precedence.
    // Residents change grips or give up the patch before touching down.
    if(!bad && this.roost.some(taken)) {
      const home=findHome(g,this.roost[0].pos,this.mem.home) || findHome(g,this.roost[0].pos);
      if(home) { this.adopt(home);this.goHome(); }
    }
    if(bad) {
      const newHome=findHome(g,this.roost[0].pos);
      if(newHome) {
        this.adopt(newHome);this.goHome();this.signal('crew');g.persist();
      } else {
        this.clear();this.retry=3;
      }
      return;
    }
    const storm=['building','storm'].includes(g.eco.weather.phase);
    if(this.node) {
      const reason=disturbance(g,this.node);
      if(!reason && (this.phase==='encounter'?taken(this.food[0]):this.food.some(taken))) {
        const adult=foodStop(g,this.node,g.growth?.actor);
        const young=adult && foodStop(g,this.node,adult);
        if(!young || taken(adult) || taken(young)){this.goHome();return;}
        this.food=[adult,young];
        if(this.phase==='encounter')this.setPhase('encounter',[adult,this.roost[1]]);
        else this.setPhase('out',[adult,this.joining?young:this.roost[1]]);
      }
      if(reason || storm || avoidLawn(g,this.node) || damaged(g,this.node) || (this.phase!=='encounter' && this.timer>(g.animal.contact==='top'?52:100)) || !this.node.uses || this.node.dormant ||
         closed(g,this.node.tree) || !g.res.nodes.includes(this.node)){
        if(reason) {
          this.previousRisk=nodeKey(this.node);
          this.waryUntil=g.t+105;
        }
        this.goHome();
        if(reason)this.signal(reason);
        return;
      }
    }
    const m=this.mem;
    if(this.phase==='rejoined' && this.timer>4)this.setPhase('rest',this.roost);
    if(this.phase==='visit' && this.timer>5)this.goHome();
    if(this.phase==='handoff' && this.timer>2)this.goHome(true);
    if(this.phase==='rest') {
      if(storm || this.timer<6 || this.reaction)return;
      if(!this.choose()){this.timer=0;return;}
      this.returned=this.shared=false;
      this.joining=m.meals>0;
      this.setPhase('out',[this.food[0],this.roost[1]]);
    } else if(this.phase==='out') {
      if(!m.helped && !this.alert && !this.asked && this.timer>1.2 && (!this.joining || this.watchLeft>0)) {
        this.asked=true;this.signal('lost');
      }
      const practised=this.familiar && m.visits>=2;
      if(this.joining && this.timer>(m.young?1.2:this.alert?6:practised?1.6:2.5)) {
        // Keep a youngster at home until the parent checks the ground or
        // canopy when the family remembers a recent alarm.
        const wary=this.previousRisk===nodeKey(this.node) && this.waryUntil>g.t;
        if((!wary && !caution(worldMemory(g),this.node)) || arrived(this.adult,this.food[0]))
          this.targets[1]=this.food[1];
      }
      if(!arrived(this.adult,this.food[0]) || (this.joining && !arrived(this.young,this.food[1])))return;
      this.setPhase('feed',this.targets);
      if(g.mode==='free')this.beginLesson();
      else {
        this.adult.startFeed(2.3);
        if(this.joining)this.young.startFeed(2);
      }
    } else if(this.phase==='feed') {
      const finish=this.joining && this.lesson ? this.lesson.delay+2.7 : 3;
      if(this.timer>finish)this.goHome(true);
      else this.teach();
    } else if(this.phase==='home') {
      if(!this.members.every((b,i)=>arrived(b.a,this.roost[i])))return;
      this.alert=null;
      if(!this.delivery){this.setPhase('rest',this.roost);return;}
      this.returned=true;
      this.delivery=false;
      if(!this.joining)offerGesture(this.adult,this.young,this.adult.contact==='top'?'lawn':'blossom');
      else this.speak(this.young);
      // Commit only after a complete return. Returning empty-handed,
      // collecting a gift and an interrupted lesson cannot teach a route.
      let changed=false;
      if(this.deliveryKey && (m.patch!==this.deliveryKey || m.visits<3)) {
        m.visits=m.patch===this.deliveryKey ? m.visits+1 : 1;
        m.patch=this.deliveryKey;
        changed=true;
      }
      this.deliveryKey=null;
      if(m.meals<3){m.meals++;changed=true;}
      if(changed)g.persist();
      if(this.watching())this.g.hud.toast(this.joining?
        this.names[1]+' found the way back with '+this.names[0]+'.':
        this.names[0]+' brought food home. '+this.names[1]+' will join the next flight.',3200);
      this.setPhase('share',this.roost);
    } else if(this.phase==='share' && this.timer>3)this.setPhase('rest',this.roost);
  }
  groupLabels() {
    // A distant pair would otherwise draw two names on top of each other.
    const together=this.adult.pos.distanceTo(this.young.pos)<.15*fromPlayer(this.g,this.young);
    this.markers[0]=this.labels[0];
    this.markers[0].label=together ? this.names.join(' & ') : this.names[0];
    this.markers[1]=together ? null : this.labels[1];
  }
  update(dt) {
    if(!this.available() || !(dt>0))return;
    if(!this.members && ((this.retry-=dt)>0 || !this.start()))return;
    const near=Math.min(fromPlayer(this.g,this.adult),fromPlayer(this.g,this.young));
    this.watchLeft-=dt;this.block-=dt;
    if(this.markers && this.g.hud.markPts===this.markers) {
      if(this.watching())this.groupLabels();
      else this.g.hud.showMarks([],0);
    }
    if(this.alert && (this.ask-=dt)<=0)this.alert=null;
    if(this.greet>0 && (this.greet-=dt)<=0)this.speak(this.adult);
    this.acc+=dt;
    if(this.acc<(near>75?1/15:1/30)-1e-6)return;
    dt=Math.min(.09,this.acc);this.acc=0;
    for(const m of this.members)m.a.model.root.visible=fromPlayer(this.g,m.a)<170;
    if(near>280)return;
    this.timer+=dt;
    if((this.scan-=dt)<=0){this.scan=.36;this.think();if(!this.members)return;}
    this.orient(dt);
    if(this.g.encounters?.active?.kind==='wing')
      socialPose(this.adult,this.young,'rest',(this.timer%6)/6,!!this.g.save.settings.reduced);
    if(this.phase==='rejoined')
      socialPose(this.adult,this.young,'reunion',this.timer/4,!!this.g.save.settings.reduced);
    for(const [i,m] of this.members.entries()){
      const goal=this.targets[i],a=m.a;
      if(!this.reaction)a.crestAlarm=this.alert ? .8 : 0;
      if(a.feedT<=0)a.feedAnim=0;
      this.flights[i].go(dt,goal);
    }
  }
  describe() {
    if(!this.members)return ['Look for another family in the nearby trees. Watch them to learn their calls.'];
    const [parent,child]=this.names,m=this.mem;
    const stage={rejoined:child+' is back with '+parent+'.',handoff:parent+' is collecting the food you left.',visit:child+' is visiting.',encounter:'An encounter is underway.',rest:parent+' is resting with '+child+'.',out:this.joining?
      child+' is learning the route from '+parent+'.':parent+' is searching for food for '+child+'.',
      feed:this.lesson && this.joining ? (this.lesson.imitating?
        child+' tries a bite while '+parent+' watches.':child+' watches how '+parent+' feeds.'):
        parent+' is feeding.',home:parent+' is returning to '+child+'’s tree.',
      share:this.joining?child+' made it home.':parent+' is feeding '+child+'.'};
    return [stage[this.phase]+' '+child+' · '+bearing(this.g,this.young),
      m.rival?parent+' avoids a patch you emptied. Leave food to rebuild trust.':
      this.friendly?'Both recognise you. '+child+' now follows sooner.':
      'Watch and tap Call when '+child+' cries out within 65 m. Leave food when you eat together.',
      ...(this.phase==='out' && this.familiar?[parent+' remembers this '+(this.node.kind==='blossom'?'flowering gum.':'feeding patch.')]:[]),
      ...(m.met?[child+' has met your young one.']:[])];
  }
  watch() {
    if(!this.available())return false;
    if(!this.members && !this.start()){this.g.hud.toast('Move closer to the trees to find neighbours.');return false;}
    if(this.watchLeft<=0)this.asked=false;
    this.watchLeft=65;
    this.labels=this.members.map((m,i)=>({
      get x(){return m.pos.x;},get y(){return m.pos.y+.55;},get z(){return m.pos.z;},
      kind:'flock',label:this.names[i]
    }));
    this.markers=[];
    this.groupLabels();
    this.g.hud.showMarks(this.markers,65);
    this.g.hud.toast(this.canAnswer()?this.names[1]+' is calling. Tap Call to answer.':
      this.names[0]+' and '+this.names[1]+' · '+heading(this.g,this.young)+' · '+bearing(this.g,this.young)+
      (this.friendly?' · They recognise your call.':' · Listen for a cry.'),3300);
    if(this.friendly)this.speak(this.young);
    return true;
  }
}

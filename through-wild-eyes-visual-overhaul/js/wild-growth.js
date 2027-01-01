// A lesson is an outing of its own. Only positions keyed by the environment,
// the pupil's decisions and completed milestones survive leaving the world.
import {FirstSolo,restoreSolo} from './wild-first-solo.js?v=bba269f31e';
import {Follower} from './companions.js?v=bba269f31e';
import {family, identities, bond, growthMemory} from './wild-family.js?v=bba269f31e';
import {manual, wildRecord, distance, nodeKey, foodKey, point, caution, memory, homeMemory} from './wild-memory.js?v=bba269f31e';
import {forage as takePortion, avoidLawn} from './wild-ecosystem.js?v=bba269f31e';
import {diet as forage, safe, restingPatch, pickMeal, routeReason} from './wild-foraging.js?v=bba269f31e';
import {nature} from './wild-character.js?v=bba269f31e';
import {homeKey, closed} from './wild-goals.js?v=bba269f31e';
import {disturbance} from './wild-scout.js?v=bba269f31e';
import {SoloFlight, foodStop, homeStop, kinStop} from './wild-solo-flight.js?v=bba269f31e';
import {offerGesture, clearGesture} from './ronin-wildlife/family-motion.js?v=bba269f31e';
import {socialPose, clearSocialPose} from './ronin-wildlife/social-motion.js?v=bba269f31e';

const phases=['lesson','home','ready','out','feed','return','proved','wild','greet','visit'];
const freeLife=stage=>['wild','greet','visit'].includes(stage);
const realChild=g=>g.rec().life.ready===g.rec().life.gen;
const resting=a=>['hang','perch','ground'].includes(a.state);
const count=n=>Number.isSafeInteger(n) && n>0 ? Math.min(999,n) : 0;
const checked=new WeakSet();

export function growthRecord(g) {
  const r=wildRecord(g),s=r.growth;
  if (!s || s.v!==1 || s.gen!==g.rec().life.gen || s.practice!==(!realChild(g))) return null;
  if (checked.has(s)) return s;
  const valid=k=>foodKey(g.animal.species.id,k) && k.startsWith(forage(g)+'@');
  if (!valid(s.patch) || !phases.includes(s.stage) || typeof s.tree!=='string' ||
      !/^-?\d{1,5}\/-?\d{1,5}$/.test(s.tree)) return null;
  // A flight interrupted while eating has not yet spent a portion. A
  // completed meal changes to "return" before the same synchronous save.
  const stage=freeLife(s.stage)?'wild':s.stage==='feed'?'out':s.stage;
  const wild=stage==='wild';
  const state={v:1,gen:s.gen,practice:s.practice,stage,tree:s.tree,patch:s.patch,
    chosen:valid(s.chosen)?s.chosen:s.patch,visits:wild?count(s.visits):0,
    trips:wild?count(s.trips):0,kin:wild && s.kin===true && count(s.trips)>=2 && count(s.visits)>0};
  restoreSolo(state,s,valid);
  // A reserve is earned by reaching food, never by selecting a waypoint.
  if(valid(s.reserve) && s.reserve!==s.patch && (['return','proved','wild'].includes(stage) || state.pilot==='return'))
    state.reserve=s.reserve;
  r.growth=state;checked.add(state);return state;
}

function eatAt(g,a,n) {
  return n?.kind==='lawn'?a.state==='ground' && distance(a.pos,n)<n.r:
    !!n && a.state==='hang' && a.site?.tree===n.tree;
}
function candidate(g,p,min=22) {
  const m=memory(g);
  return g.res.nodes.filter(n=>n.kind===forage(g) && n.uses>0 && !n.dormant &&
      distance(n,p)>min && distance(n,p)<420 && safe(g,n))
    .map(n=>({n,cost:distance(n,p)+(caution(m,n)?105:0)+(avoidLawn(g,n)?450:0)+(n.uses<2?170:0)}))
    .sort((a,b)=>a.cost-b.cost).map(o=>o.n);
}
function lessonSpots(g,h) {
  const spots=[];
  for (const n of candidate(g,h)) {
    if (!foodStop(g,n) || n.tree!=null && n.tree===h.site?.tree) continue;
    spots.push(n);
    if(spots.length===2)break;
  }
  return spots;
}
function homeTree(g,key) {
  const origin=point(key);
  const tree=g.env.branches.treesNear(origin.x,origin.z,1).find(t=>key===homeKey(g,t));
  return homeStop(g,tree==null?origin:{pos:origin,site:{tree}});
}
const mood=(g,name)=>g.animal.species.id==='cockatoo'?name+' watches where you land.':name+' follows your scent between the gums.';

export class Growing {
  constructor(g) {
    this.g=g;this.pool=new Map();this.actor=null;this.tracking=false;
  }
  get piloting(){return !!this.control;}
  get active(){return this.piloting || !!this.actor && !!this.state && !freeLife(this.state.stage);}
  flyAs(){
    if(this.piloting || this.leading || !this.actor || !this.state)return false;
    return new FirstSolo(this).begin();
  }
  get name(){return identities(this.g).young;}
  get state(){return growthRecord(this.g);}
  get leading(){return !!(this.showing && this.tracking && this.state?.stage==='wild');}
  get visible(){return !!this.actor && (this.active || this.tracking);}
  say(message){this.g.hud.toast(message,3200,true);}
  allowed(){
    const g=this.g,c=g.pair?.company;
    return (g.mode==='free'||g.mode==='survival') && !g.autopilot?.on && !g.photo &&
      !g.bench && !g.blackout && !c?.trip && !c?.rescue && !c?.scout?.away &&
      !g.rec().wild?.family?.rescue && !g.rec().wild?.family?.trip &&
      !g.rec().wild?.guided && !(g.rec().wild?.growth?.v>1);
  }
  options(){
    const g=this.g;
    const anchor=homeStop(g,g.animal);
    return anchor?lessonSpots(g,anchor.pos):[];
  }
  start(index=0) {
    const g=this.g, h=homeStop(g,g.animal);
    if (!h || !this.allowed() || this.state) return false;
    const meal=lessonSpots(g,h.pos)[index];
    if (!meal) return false;
    const patch=nodeKey(meal);
    wildRecord(g).growth={v:1,practice:!realChild(g),gen:g.rec().life.gen,
      patch,chosen:patch,stage:'lesson',tree:homeKey(g,h.site.tree),visits:0,trips:0,kin:false};
    if(!this.resume()) {delete wildRecord(g).growth;return false;}
    this.say(mood(g,this.name));g.persist();
    return true;
  }
  clear() {
    const g=this.g;
    this.control?.restore();
    if(this.actor) {
      clearGesture(g.animal);clearGesture(this.actor);
      clearSocialPose(g.animal);clearSocialPose(this.actor);
      this.child.dispose();this.descendant?.dispose();
    }
    this.actor=this.child=this.descendant=this.flight=this.home=this.meal=this.stop=null;
    this.tracking=this.showing=false;this.phase=null;this.retryAt=0;this.kinFlight=this.kinStop=this.kinPlayer=this.kinParent=null;this.lock=0;this.scan=0;this.reply=0;
    if (g.dyn?.cur?.growth)g.dyn.clearCard();
  }
  pause(){
    const flight=this.piloting;
    this.clear();this.g.persist();
    this.say(flight?'Solo paused. Resume in the Field guide.':'Lesson paused. Resume in the Field guide.');
  }
  // Keep at most one actor and one later descendant per species across menu changes.
  spawn(key,site,scale) {
    const g=this.g,sp=g.animal.species,id=sp.id+key;
    let m=this.pool.get(id);
    if (!m) {
      m=new Follower(g.env,g.scene,sp,site[g.animal.contact],scale);
      this.pool.set(id,m);
    }
    const a=m.a;m.side=key==='child'?1:-1;m.cool=0;m.t=m.flown=0;
    a.events.length=0;a.feedT=a.feedAnim=a.call=a.roll=a.pitch=a.boost=a.flare=a.flip=a.lookYaw=0;
    a.approachTarget=a.approach=a.hop=null;
    a.placeOnSite(site);g.scene.add(a.model.root);a.model.root.visible=true;
    a.sizeK=scale;a.model.root.scale.setScalar(scale);a.animate(.01,false);
    return m;
  }
  setHome(h) {
    this.home={tree:h.site.tree,point:h.pos,pos:h.pos,site:h.site};
    this.state.tree=homeKey(this.g,h.site.tree);
  }
  resume() {
    const g=this.g,s=this.state;
    if(!s || !this.allowed())return false;
    if(this.actor)return true;
    const h=homeTree(g,s.tree)||homeStop(g,g.animal);
    if(!h)return false;
    if(g.pair.members)g.pair.clear();
    this.setHome(h);
    const independent=freeLife(s.stage);
    this.meal=g.res.nodes.find(n=>nodeKey(n)===s.chosen);
    this.child=this.spawn('child',h.site,independent ? .96:s.stage==='lesson' ? .76:.86);
    this.actor=this.child.a;this.child.lesson=0;
    this.flight=new SoloFlight(g,this.child);
    this.scan=0;this.reply=0;this.age=0;this.lock=0;this.cool=0;this.soloTime=0;
    this.showing=this.aborted=false;
    this.phase=independent?'rest':null;this.stop=h;this.tracking=false;
    if(s.pilot) {
      if(this.flyAs())return true;
      this.clear();
      return false;
    }
    if (independent) {
      s.stage='wild';
      if (s.kin)this.bringKin();
    } else {
      g.dyn.reset();
      if (s.stage==='feed')s.stage='out';
      // Loading a mid-return checkpoint reconstitutes the youngster at the
      // food tree where possible. The completed bite is never debited again.
      if (s.stage==='return' && this.meal) {
        const p=point(s.chosen),origin=homeStop(g,p);
        if(origin)this.actor.placeOnSite(origin.site);
      }
      this.checkStop();
    }
    return true;
  }
  transition(stage,text) {
    const s=this.state;
    s.stage=stage;this.age=0;this.scan=0;this.stop=null;
    if(text)this.say(text);
    this.g.persist();
  }
  updateSize(dt) {
    const a=this.actor,s=this.state;
    const target=freeLife(s.stage) ? .96:s.stage==='proved' ? .92:s.stage==='lesson' ? .76:.85;
    const size=a.sizeK+Math.min(1,dt*1.6)*(target-a.sizeK);
    if(Math.abs(size-a.sizeK)>1e-6){a.sizeK=size;a.model.root.scale.setScalar(size);}
  }
  selectFood(independent) {return pickMeal(this,independent);}
  // An adult offspring can take the player to the alternative it found.
  // The normal landing controller flies every leg, with a short wait for the
  // player at the far end. No food or Life Story credit for a demonstration.
  detour() {
    const {g,state:s}=this;
    if(!s || s.stage!=='wild' || s.pilot || this.piloting || !this.allowed() || this.leading ||
        ['storm','building'].includes(g.eco.weather.phase))return null;
    if(g.pair?.members)return null;
    return pickMeal(this,true,true);
  }
  showRoute(key) {
    let n=this.detour();
    if(!n || nodeKey(n)!==key || (!this.actor && !this.resume()))return false;
    n=this.detour();
    if(!n || nodeKey(n)!==key)return false;
    const s=this.state;
    if(this.actor.state==='approach')this.actor.act('abort');
    this.actor.feedAnim=0;
    this.meal=n;this.stop=null;this.age=this.scan=0;this.phase='out';
    this.aborted=false;this.tracking=this.showing=true;s.chosen=key;
    this.g.dyn.reset();this.g.dyn.next=0;
    this.say('Follow '+this.name+' to '+(n.kind==='lawn'?'another lawn.':'another flowering gum.'));
    this.g.persist();
    return true;
  }
  rememberDetour() {
    const s=this.state;
    const key=nodeKey(this.meal);
    if(!key || key===s.patch || key===s.reserve)return;
    s.reserve=key;
    if(this.tracking || this.active)this.say(this.name+' remembers this second route.');
    this.g.persist();
  }
  stopShowing(){
    this.tracking=this.showing=false;
  }
  canOffer() {
    const g=this.g;
    return this.active && this.state.stage==='lesson' && manual(g) && safe(g,this.meal) &&
      eatAt(g,g.animal,this.meal) && g.res.at(g.animal)===this.meal;
  }
  companionReady(){
    return this.canOffer() && eatAt(this.g,this.actor,this.meal) &&
      this.actor.pos.distanceTo(this.g.animal.pos)<12;
  }
  share() {
    const g=this.g,s=this.state;
    if(!this.companionReady() || g.animal.feedT>0)return false;
    g.res.consume(this.meal);
    takePortion(g,this.meal,'shares',s.practice?null:'young');
    if(!s.practice)bond(g,'young','shared');
    g.food=g.res.at(g.animal);
    offerGesture(g.animal,this.actor,this.meal.kind);
    s.patch=s.chosen=nodeKey(this.meal);
    this.lock=.65;
    this.transition('home',this.name+' watched you share. Fly back to the marked tree.');
    return true;
  }
  launch() {
    if(this.piloting || !this.active || this.state.stage!=='ready' || !this.allowed())return false;
    const g=this.g,s=this.state;
    const n=this.selectFood(false);
    if(!n || !resting(this.actor) || !this.atHome(g.animal))return false;
    this.meal=n;s.chosen=nodeKey(n);
    const why=s.chosen===s.patch?'':routeReason(g,s);
    this.transition('out',s.chosen===s.patch?this.name+' remembers your route. Watch from here.':
      (why?why+' ':'')+this.name+' is trying a different stop.');
    return true;
  }
  release(){
    if (this.piloting || !this.active || !this.allowed() || this.state.stage!=='proved')return false;
    const s=this.state;
    this.tracking=true;this.soloTime=0;
    if(!s.practice)growthMemory(this.g,'left');
    this.transition('wild',this.name+' is independent. Call when you meet again.');
    this.depart();
    return true;
  }
  depart(){
    this.showing=false;
    const n=this.selectFood(true);
    this.phase=n?'out':'rest';this.age=0;this.meal=n;
    if(n)this.state.chosen=nodeKey(n);
    this.stop=null;this.scan=0;
  }
  atHome(a){
    return !!a.site && this.home?.tree===a.site.tree && (a.state==='hang'||a.state==='perch');
  }
  atEarshot(){
    return this.actor && this.state?.stage==='wild' && this.soloTime>=14 &&
      this.actor.pos.distanceTo(this.g.animal.pos)<=70;
  }
  watch(){
    if(this.piloting || this.state?.pilot)return false;
    if (!this.actor && !this.resume())return false;
    const g=this.g;
    this.tracking=true;
    g.hud.showMarks([{...this.actor.pos,kind:'flock',label:this.name}],5);
    return true;
  }
  label(){
    if(!this.actor)return '';
    if(this.canOffer())return this.companionReady()?'Share':'Wait';
    return this.visible || this.atEarshot()?'Call':'';
  }
  call(){
    const g=this.g;
    if(!this.actor || !manual(g))return false;
    if(this.piloting)return this.control.call();
    if(this.lock>0)return true;
    if(this.canOffer()) {
      if(!this.share())this.say('Wait for '+this.name+' to settle beside you.');
      return true;
    }
    if (!this.visible && !this.atEarshot())return false;
    this.lock=.7;
    if(forage(g)==='lawn')g.voices.screech(0,1);
    else g.voices.chatter(0,1);
    g.animal.call=1;
    const stage=this.state.stage;
    if(this.atEarshot()){
      this.showing=false;
      this.actor.feedAnim=0;this.reply=.45;this.tracking=true;
      this.transition('greet',this.name+' knows that call! Settle on a branch together.');
    } else if(stage==='wild') {
      this.say(this.soloTime<14?'Give '+this.name+' a moment to explore.':'Move within 70 m so '+this.name+' can hear you.');
    } else {
      this.reply=.4;
      this.say(this.message());
    }
    return true;
  }
  checkStop(){
    const g=this.g,s=this.state,a=g.animal;
    if(closed(g,this.home.tree) || disturbance(g,{tree:this.home.tree,...this.home.point})){
      const alt=homeStop(g,this.home.point);
      if(alt){this.setHome(alt);this.stop=null;this.say('The family tree is closed. Try the new marker.');}
    }
    const off=s.stage==='wild';
    const phase=off?this.phase:s.stage;
    if(phase==='greet'||phase==='visit'){
      this.stop=resting(a)?homeStop(g,a,g.neighbours?.adult):null;
      return;
    }
    const meal=phase==='out'||phase==='feed'||phase==='lesson';
    if(meal) {
      const blocking=off && ['storm','building'].includes(g.eco.weather.phase);
      const pressure=phase!=='lesson' && this.meal && restingPatch(g,this.meal);
      if(blocking || pressure || !safe(g,this.meal) || !foodStop(g,this.meal,g.neighbours?.adult)){
        const n=blocking?null:pickMeal(this,off,this.leading);
        if(n!==this.meal) {
          this.meal=n;
          if(n) {
            s.chosen=nodeKey(n);
            if(phase==='lesson')s.patch=s.chosen;
            if(!off || this.tracking)this.say('The old stop is unavailable. '+this.name+' is trying another.');
          }
          if (phase==='feed') {
            if(off)this.phase='out';else s.stage='out';
            this.age=0;this.actor.feedAnim=0;
          }
          g.persist();
        }
      }
      if(!this.meal && off){
        if(this.leading)this.say('The route is unsafe. '+this.name+' is heading home.');
        this.showing=false;this.phase='home';this.age=0;this.scan=0;
        this.aborted=true;
      }
      if(this.meal) {
        // Follow the adult until the demonstrator arrives at the actual food.
        this.stop=phase==='lesson' && !eatAt(g,a,this.meal)?null:foodStop(g,this.meal,g.neighbours?.adult);
        return;
      }
    }
    this.stop=homeStop(g,this.home,g.neighbours?.adult);
    if(this.stop && this.stop.site.tree!==this.home.tree)this.setHome(this.stop);
  }
  follow(dt) {
    // Early flights copy the parent's banking a few wing beats later.
    // Move closer as the young one covers the first 120 metres.
    const learning=this.state.stage==='lesson';
    this.child.lesson=learning?this.child.flown:120;
    const a=this.g.animal;
    const lag=learning?Math.max(0,1-this.child.flown/120):0;
    const trait=nature(this.name);
    const space=trait==='Shy'?1.4:trait==='Adventurous'?-.65:trait==='Playful'?-.4:.6;
    this.child.update(dt,a,{trail:3+(3+space)*lag,avoidGround:false});
    this.actor.events.length=0;
  }
  bringKin(arriving=false){
    if(this.descendant)return;
    const h=arriving?homeStop(this.g,this.actor,this.actor):kinStop(this.g,this.actor);
    if(!h)return;
    this.descendant=this.spawn('grandchild',h.site,.72);
    this.kinFlight=new SoloFlight(this.g,this.descendant);
    this.kinScan=0;this.kinParent=this.kinPlayer=this.kinStop=null;
  }
  familyVisit(dt) {
    const a=this.actor;
    if(!this.descendant)return;
    const g=this.g,s=this.state;
    if((this.kinScan-=dt)<=0) {
      this.kinScan=.57;
      // Sample only when either animal changes grip. Search the home
      // tree during the approach, before the returning adult has landed.
      const next=s.stage==='wild' && this.phase==='home' && this.stop?.site ? this.stop : a;
      if (!next.site)this.kinStop=null;
      else if(this.kinParent!==next.site.id || this.kinPlayer!==g.animal.site ||
          !this.kinStop || closed(g,this.kinStop.site.tree) ||
          g.animal.pos.distanceTo(this.kinStop.pos)<.55)
        this.kinStop=kinStop(g,next);
      this.kinParent=next.site?.id;this.kinPlayer=g.animal.site;
    }
    if(this.kinStop && (a.site || s.stage==='wild' && this.phase==='home'))
      this.kinFlight.go(dt,this.kinStop);
    else {
      this.descendant.update(dt,a,{trail:5,avoidGround:false});
      this.descendant.a.events.length=0;
    }
  }
  // The original pupil can return with its own youngster after a reunion
  // and two completed independent trips. Extended family is bounded to one.
  backHome(){
    const s=this.state;
    this.phase='rest';this.age=0;this.showing=false;
    if(this.aborted){this.aborted=false;return;}
    s.trips=count(s.trips+1);
    if (s.visits && s.trips>=2 && !s.kin) {
      if(this.descendant) {
        s.kin=true;
        if(!s.practice)growthMemory(this.g,'grandchild');
        this.say(this.name+' brought a youngster home. Meet '+identities(this.g,s.gen+1).young+'.');
      }
    } else if(this.actor.pos.distanceTo(this.g.animal.pos)<35) {
      this.reply=.1;
      if(this.tracking || s.trips===1)this.say(this.name+' is back at the family tree. Try Call.');
    }
    this.g.persist();
  }
  acknowledge(dt){
    const g=this.g,s=this.state,a=g.animal;
    const near=a.site && resting(a) && this.actor.pos.distanceTo(a.pos)<9;
    if(s.stage==='visit' && (!near || this.age>=8)) {
      clearSocialPose(this.actor);clearSocialPose(a);
      this.tracking=false;this.phase='rest';this.soloTime=0;
      this.transition('wild');this.depart();return;
    }
    if(!this.stop || !a.site || !resting(a)){this.follow(dt);return;}
    const settled=this.flight.go(dt,this.stop);
    if(s.stage==='greet' && settled && near) {
      s.visits=count(s.visits+1);
      if(!s.practice)growthMemory(g,'recognised');
      this.transition('visit',this.name+' flew back to you.'+(s.kin?' Watch for your grandchild.':''));
      this.checkStop();this.reply=.12;
    }
    if(s.stage==='visit' && this.age<=4.5)
      socialPose(a,this.actor,'reunion',this.age/4.5,!!g.save.settings.reduced);
    else { clearSocialPose(a);clearSocialPose(this.actor); }
  }
  finishLesson(){
    const g=this.g,s=this.state;
    if(!s.practice) {
      const f=family(g);bond(g,'young','taught');f.learned.young=s.patch;
      const link=f.links.find(l=>l.gen===f.gen);
      if(link)link.patch=s.patch;
      homeMemory(g,'young');
    }
    this.transition('ready',this.name+' learned the route. Open the Field guide to take the controls or watch.');
  }
  update(dt) {
    const g=this.g;
    if(!manual(g))return;
    const s=this.state;
    if(!s){if(this.actor)this.clear();return;}
    if(!this.actor) {
      if(!s.pilot && freeLife(s.stage) && !g.pair?.members && (this.retryAt||0)<=g.t) {
        this.retryAt=g.t+4;this.resume();
      }
      return;
    }
    if(g.pair?.members){this.clear();return;}
    const off=s.stage==='wild';
    this.age+=dt;this.lock=Math.max(0,this.lock-dt);
    if(this.piloting){this.control.update(dt);return;}
    this.updateSize(dt);
    if(off)this.soloTime+=dt;
    if(this.reply>0 && (this.reply-=dt)<=0) {
      this.actor.call=1;
      if(this.actor.pos.distanceTo(g.animal.pos)<85) {
        if(forage(g)==='lawn')g.voices.screech(.27,.75);else g.voices.chatter(.27,.75);
      }
    }
    if((this.scan-=dt)<=0) {
      this.scan=.55;
      this.checkStop();
      if(off)g.neighbours?.encounter(this.actor,this.name);
    }
    this.familyVisit(dt);
    if(s.stage==='greet' || s.stage==='visit'){this.acknowledge(dt);return;}
    const phase=off?this.phase:s.stage;
    if (phase==='lesson' && !this.stop) {this.follow(dt);return;}
    // Wait a moment for the receiving gesture before the first trip home.
    if (!off && phase==='home' && this.age<1.2) {this.flight.go(dt,null);return;}
    const settled=this.flight.go(dt,this.stop);
    if (!off && phase==='home' && settled && this.atHome(g.animal) && this.atHome(this.actor))this.finishLesson();
    if(phase==='out' && settled && safe(g,this.meal) && eatAt(g,this.actor,this.meal)) {
      if(off){this.phase='feed';this.age=0;}
      else this.transition('feed',this.name+' found food alone!');
    }
    if (phase==='feed') {
      this.actor.feedAnim=settled?1:0;
      if(!settled || !safe(g,this.meal) || !eatAt(g,this.actor,this.meal)){
        this.actor.feedAnim=0;
        if(off)this.phase='out';else s.stage='out';
        this.age=0;this.scan=0;return;
      }
      // A guide waits for its player, then goes home on its own.
      if(this.leading && this.age>2.4 && this.age<32 && !eatAt(g,g.animal,this.meal)) {
        this.rememberDetour();this.actor.feedAnim=0;return;
      }
      if(this.age>2.4) {
        this.actor.feedAnim=0;
        if(off){
          this.rememberDetour();
          this.showing=false;
          if(s.trips>=1 && s.visits && !s.kin)this.bringKin(true);
          this.phase='home';this.age=0;this.scan=0;
        }
        else {
          g.res.consume(this.meal);
          takePortion(g,this.meal,'solo');
          if(s.chosen!==s.patch)s.reserve=s.chosen;
          this.transition('return',this.name+' is flying back. Watch the sky.');
        }
      }
    }
    if (phase==='return' && settled && this.atHome(this.actor)) {
      if(!s.practice)growthMemory(g,'solo');
      this.reply=.25;
      this.transition('proved',this.name+' made it home alone. You can let them go.');
    }
    if (off && phase==='home' && settled && this.atHome(this.actor)) {
      // Never announce the youngster before it has actually arrived.
      const kin=this.descendant?.a;
      if(!kin || s.kin || (kin.site && kin.site.id===this.kinStop?.site.id &&
          kin.pos.distanceTo(this.actor.pos)<15))this.backHome();
    }
    if (off && phase==='rest' && this.age>=16 && !['storm','building'].includes(g.eco.weather.phase))this.depart();
  }
  // Frame a family of three around its widest pair. The original camera
  // continues to handle the user's zoom, reduced motion and branch checks.
  groupView(){
    const a=this.g.animal,b=this.actor,c=this.descendant?.a;
    if (!a.site || !b?.site || !c?.site || a.site.tree!==b.site.tree ||
        b.site.tree!==c.site.tree || b.pos.distanceTo(c.pos)>2.7)return null;
    const target=this.groupPoint??=a.pos.clone();
    const x=a.pos.distanceTo(b.pos),y=a.pos.distanceTo(c.pos),z=b.pos.distanceTo(c.pos);
    if(x>=y && x>=z)return b.pos;
    if(y>=z)return c.pos;
    // The parent sits between the other two.
    target.copy(b.pos).add(c.pos).sub(a.pos);
    target.familySpan=z;
    return target;
  }
  message() {
    if(this.piloting)return this.control.message();
    const s=this.state,n=this.name,bird=forage(this.g)==='lawn';
    if(!s)return '';
    if(this.leading)return this.phase==='feed'?
      (bird?'Land and forage':'Hang and feed')+' beside '+n+'.':
      'Follow '+n+' to '+(bird?'the other lawn.':'the other gum.');
    switch(s.stage) {
      case 'lesson':
        if(!this.meal)return 'No safe stop yet. Wait or tap to pause.';
        if(this.canOffer())return this.companionReady()?'Tap Share so '+n+' can learn.':'Wait for '+n+' to settle next to you.';
        return bird?'Land on the marked lawn. Share with '+n+'.':'Hang in the marked gum. Share with '+n+'.';
      case 'home':return this.atHome(this.g.animal)?'Wait here for '+n+'.':'Lead '+n+' back. '+(bird?'Perch':'Hang')+' at Home.';
      case 'ready':return this.atHome(this.g.animal)?'Field guide → Fly as '+n+' or watch.':'Return to Home for the solo flight.';
      case 'out':return this.meal?n+' is finding food alone. Watch or follow.':n+' is waiting for safe food.';
      case 'feed':return n+' found a meal without you.';
      case 'return':return n+' is coming home. Watch for the gold tag.';
      case 'proved':return 'First solo complete. Field guide → Let '+n+' go.';
      case 'wild':return this.atEarshot()?'Tap Call. '+n+' can hear you.':this.soloTime<14?'Give '+n+' space to explore.':'Get within 70 m of '+n+' and call.';
      case 'greet':return this.g.animal.site?'Wait here for '+n+'.':'Settle on a branch for a visit.';
      case 'visit':return n+' remembers your voice.';
    }
  }
  target() {
    const s=this.state;
    if(!s)return null;
    if(this.piloting)return this.control.target();
    if(s.stage==='lesson' || this.leading && this.phase==='feed')return this.meal;
    if(['home','ready','proved'].includes(s.stage))return this.home?.point;
    return this.actor?.pos;
  }
  card() {
    return {id:'growth',growth:true,text:this.message(),target:()=>this.target(),check:()=>false};
  }
}

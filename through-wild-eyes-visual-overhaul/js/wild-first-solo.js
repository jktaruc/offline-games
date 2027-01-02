// During a pupil's outing the detailed player rig and input always stay
// together. Exchange roles on actual grips. The adult uses its own flight
// motor to come and meet the returning youngster.
import {identities,growthMemory} from './wild-family.js?v=e11ea1f38f';
import {avoidLawn} from './wild-ecosystem.js?v=e11ea1f38f';
import {traitsFor} from './wild-lineage.js?v=e11ea1f38f';
import {nodeKey,point,distance} from './wild-memory.js?v=e11ea1f38f';
import {usableFood,closed} from './wild-goals.js?v=e11ea1f38f';
import {disturbance} from './wild-scout.js?v=e11ea1f38f';
import {homeStop,SoloFlight} from './wild-solo-flight.js?v=e11ea1f38f';
import {clearGesture} from './ronin-wildlife/family-motion.js?v=e11ea1f38f';
import {socialPose,clearSocialPose} from './ronin-wildlife/social-motion.js?v=e11ea1f38f';

const underPressure=(g,n)=>n?.kind==='lawn' && avoidLawn(g,n);
const stable=a=>!!a?.site && !a.hop && ['perch','hang'].includes(a.state);
const open=(g,n)=>n && g.res.nodes.includes(n) && usableFood(g,n) && !disturbance(g,n);
function settle(g,site) {
  const a=g.animal;
  clearGesture(a);clearSocialPose(a);
  a.approach=a.approachTarget=a.hop=null;
  a.events.length=0;
  a.feedT=a.feedAnim=a.call=a.roll=a.pitch=a.boost=a.flare=a.flip=a.lookYaw=a.walk=a.hold=0;
  a.placeOnSite(site);
  a.animate(.01,false);
  g.food=g.res.at(a);g.feeding=g.target=null;
  g.objTarget=null;
}

// Save the journey, never the temporary animal, animation or mesh.
// A visit in progress restarts with a fresh call, never another meal.
export function restoreSolo(state,raw,valid) {
  if(!['ready','proved','wild'].includes(state.stage))return;
  if(raw.flown===true && state.stage!=='ready') {
    state.flown=true;
    if(valid(raw.routeTaken))state.routeTaken=raw.routeTaken;
  }
  if(raw.pilot==='out')state.pilot='out';
  else if(['return','greet'].includes(raw.pilot) && valid(raw.chosen))state.pilot='return';
}

export class FirstSolo {
  constructor(x) {
    this.x=x;this.g=x.g;this.s=x.state;
    this.parent=identities(this.g).self;
    this.traits=traitsFor(this.g,this.s.gen+1);
    this.reach=Math.round(48+52*this.traits.sociability);
    this.scan=this.hello=this.reply=0;
    this.heard=false;this.seat=null;
  }
  begin() {
    const {x,g,s}=this,a=g.animal;
    if(!s || !['ready','proved','wild'].includes(s.stage) || !x.allowed() || a.feedT>0)return false;
    const back=s.pilot==='return' || s.pilot==='greet';
    const n=g.res.nodes.find(p=>nodeKey(p)===s.chosen);
    const stillGood=s.pilot && open(g,n) && !underPressure(g,n);
    const meal=back || stillGood?n:x.selectFood(false);
    if(!back && !meal)return false;
    const here=stable(a) && x.atHome(a) && !closed(g,a.site.tree);
    if(!here && !s.pilot)return false;
    const host=here?a.site:x.home.site;
    const guest=stable(x.actor) && x.actor.site.tree===host.tree &&
      x.actor.site.id!==host.id && x.actor.pos.distanceTo(host[a.contact])>.55 ?
      x.actor.site:homeStop(g,{site:host,pos:host[a.contact]},{site:host,pos:host[a.contact]})?.site;
    if(!guest || host.tree!==guest.tree)return false;
    // A resume after the bite starts on a safe branch by the actual meal.
    // A depleted or stripped patch cannot charge a second portion.
    const origin=back?homeStop(g,point(s.chosen))?.site:guest;
    if(!origin)return false;
    g.storeAnimal();
    this.original=host;
    this.seat={site:host,pos:host[a.contact],state:a.contact==='top'?'perch':'hang'};
    x.child.dispose();x.descendant?.dispose();
    x.descendant=x.kinFlight=x.kinStop=null;
    x.child=x.spawn('mentor',host,1);
    x.actor=x.child.a;x.flight=new SoloFlight(g,x.child);
    x.meal=meal;x.stop=null;x.age=x.lock=x.reply=0;
    x.control=this;
    if(!back)s.chosen=nodeKey(meal);
    s.pilot=back?'return':'out';
    g.applyMods();settle(g,origin);
    g.dyn.reset();
    g.persist();
    x.say(back?'Back to '+this.parent+'. Your meal is saved.':
      'You’re '+x.name+'. '+(s.chosen===s.patch?'Remember the way?':'Follow the new marker to a safer meal.'));
    return true;
  }
  // Applied from the normal skill combiner. Levelling up mid-flight must
  // never remove the young animal's build or compound its bonuses.
  modify(k) {
    k.flapCost*=1-.20*this.traits.endurance;
    k.rangeAdd+=5*this.traits.confidence;
    k.sense*=1+.36*this.traits.curiosity;
  }
  get headingOut(){return this.s.pilot==='out';}
  target(){return this.headingOut?this.x.meal:this.x.home.point;}
  accepts(n) {
    const {g,x}=this,a=g.animal;
    if(!this.headingOut || !open(g,n) || g.res.at(a)!==n)return false;
    return a.contact==='top'?n.kind==='lawn' && a.state==='ground' && distance(a.pos,n)<n.r:
      n.kind==='blossom' && a.state==='hang' && a.site?.tree===n.tree && n.tree!==x.home.tree;
  }
  // Game.event owns the single debit. Change phase in that same synchronous
  // transaction, before memory writes, notifications or a possible save.
  fed(n) {
    const {x,s}=this;
    x.meal=n;s.chosen=nodeKey(n);
    if(s.chosen!==s.patch)s.reserve=s.chosen;
    s.pilot='return';
    x.say(x.name+' found food! Fly home and call '+this.parent+'.');
  }
  message() {
    const {g,x,s}=this,a=g.animal;
    if(this.headingOut) {
      if(a.feedT>0)return 'Finish your meal before taking off.';
      if(this.accepts(g.food))return 'Eat here, then fly home to '+this.parent+'.';
      if(!x.meal)return 'No safe meal yet. Wait here or pause.';
      return a.contact==='top'?'Land on the marked lawn and eat.':'Hang in the marked gum and feed.';
    }
    if(s.pilot==='greet')return this.parent+' knows your call. Rest together.';
    if(x.atHome(a))return this.heard?'Wait for '+this.parent+' to settle.':'You’re home. Tap Call for '+this.parent+'.';
    if(this.heard)return 'Land at Home. '+this.parent+' is coming to meet you.';
    const near=a.pos.distanceTo(x.actor.pos)<=this.reach;
    return near?'Call '+this.parent+' and land at Home.':'Fly home. Call within '+this.reach+' m of '+this.parent+'.';
  }
  call() {
    const {x,g}=this,a=g.animal;
    if(x.lock>0)return true;
    x.lock=.8;a.call=1;
    if(a.contact==='top')g.voices.screech(0,1);else g.voices.chatter(0,1);
    if(a.pos.distanceTo(x.actor.pos)>this.reach){
      x.say(this.parent+' is too far away. Try within '+this.reach+' m.');return true;
    }
    this.reply=.32;
    if(!this.headingOut && !this.heard) {
      this.heard=true;this.scan=0;
      x.say(this.parent+' answers '+x.name+'! '+(x.atHome(a)?'Stay together.':'Land at Home.'));
    } else x.say(this.message());
    return true;
  }
  update(dt) {
    const {g,x,s}=this,a=g.animal,b=x.actor;
    if(this.reply>0 && (this.reply-=dt)<=0) {
      b.call=1;
      if(a.contact==='top')g.voices.screech(.25,.78);else g.voices.chatter(.25,.78);
    }
    if((this.scan-=dt)<=0 || this.grip!==a.site || this.approach!==a.approachTarget?.site) {
      this.scan=.5;this.grip=a.site;this.approach=a.approachTarget?.site;
      if(closed(g,x.home.tree) || disturbance(g,x.home.point)){
        const alternate=homeStop(g,x.home.point);
        if(alternate && alternate.site.tree!==x.home.tree) {
          x.setHome(alternate);this.seat=alternate;
          x.say('The old tree is unsafe. Follow the new Home marker.');g.persist();
        }
      }
      if(this.headingOut && (!open(g,x.meal) || (underPressure(g,x.meal) &&
          g.feeding!==x.meal && !this.accepts(x.meal)))) {
        const next=x.selectFood(false);
        if(next!==x.meal) {
          x.meal=next;
          if(next){s.chosen=nodeKey(next);x.say('That stop changed. Try the new marker.');}
          g.persist();
        }
      }
      // Reserve the grip the player is actually approaching. Otherwise
      // the correct landing button can put the two animals on top of one another.
      const arrival=a.site || this.approach;
      // The parent's launch grip is already valid. Only reconsider it
      // for an incoming youngster, not while they are waiting to launch.
      if(!this.headingOut && arrival?.tree===x.home.tree) {
        const place=homeStop(g,{site:arrival,pos:arrival[a.contact]},g.neighbours?.adult);
        if(place?.site.tree===x.home.tree)this.seat=place;
      }
    }
    // Call from the air to bring the adult off the roost. When the
    // youngster settles, the adult completes a proper landing beside it.
    if(this.heard && a.state==='fly' && a.pos.distanceTo(x.home.point)<this.reach) {
      x.child.update(dt,a,{trail:6,avoidGround:true});b.events.length=0;
    } else x.flight.go(dt,this.seat);
    const together=this.heard && x.atHome(a) && stable(a) && stable(b) &&
      x.atHome(b) && a.site.id!==b.site.id && a.pos.distanceTo(b.pos)<12;
    if(together) {
      if(s.pilot!=='greet') {
        s.pilot='greet';this.hello=0;
        x.say(this.parent+' welcomes '+x.name+' home.');
      }
      this.hello+=dt;
      socialPose(a,b,'reunion',this.hello/4.4,!!g.save.settings.reduced);
      if(this.hello>=4.4)this.finish();
    } else if(s.pilot==='greet') {
      clearSocialPose(a);clearSocialPose(b);
      s.pilot='return';this.hello=0;
    }
  }
  restore() {
    const {g,x}=this;
    const parent=stable(x.actor) && !closed(g,x.actor.site.tree)?x.actor.site:
      this.seat?.site && !closed(g,this.seat.site.tree)?this.seat.site:this.original;
    x.control=null;
    g.applyMods();settle(g,parent);
  }
  finish() {
    const {g,x,s}=this,seat=g.animal.site;
    this.restore();
    x.child.dispose();x.child=x.spawn('child',seat,.9);
    x.actor=x.child.a;x.flight=new SoloFlight(g,x.child);
    x.age=0;x.stop=null;x.scan=0;x.lock=.5;
    s.flown=true;s.routeTaken=s.chosen;delete s.pilot;
    if(!s.practice)growthMemory(g,'solo');
    if(s.stage==='wild') {
      x.phase='rest';x.soloTime=0;
      if(s.kin)x.bringKin();
    } else s.stage='proved';
    x.say('Back as '+this.parent+'. '+x.name+' remembers the way home.');
    g.persist();
  }
}

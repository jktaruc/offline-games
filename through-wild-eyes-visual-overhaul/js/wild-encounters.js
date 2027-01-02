// Encounters borrow the two resident animals. Only a player's invitation can
// change their itinerary. Destinations, timers and actors never enter a save.
import { manual, nodeKey, supported, wildRecord } from './wild-memory.js?v=4c9ac3773d';
import { closed, usableFood } from './wild-goals.js?v=4c9ac3773d';
import { avoidLawn, damaged, forage } from './wild-ecosystem.js?v=4c9ac3773d';
import { disturbance } from './wild-scout.js?v=4c9ac3773d';
import { homeStop } from './wild-solo-flight.js?v=4c9ac3773d';

const outcomes=['found','yielded','shared','last','guarded','visit'];
const ready=(a,stop)=>a.state===stop.state && (stop.site?
  a.site?.id===stop.site.id:a.pos.distanceTo(stop.pos)<.65);
const reward=m=>Math.min(3,m+1);
const grounded=a=>a.state==='perch'||a.state==='hang';

export function journal(g) {
  const v=g.rec().wild?.encounters;
  return v?.v===1 && Array.isArray(v.recent)?
    v.recent.slice(0,6).filter(k=>outcomes.includes(k)):[];
}

export class Encounters {
  constructor(g) {
    this.g=g;
    this.reset();
  }
  reset() {
    this.unmark();
    this.active=null;
    this.scan=this.quiet=this.block=0;
    this.cooldown={};
  }
  get bird(){return this.g.animal.species.id==='cockatoo';}
  get n(){return this.g.neighbours;}
  titles() {
    return this.bird?
      {lost:'Sprig’s lone call',food:'Rivals on the lawn',wing:'A tired wing',visit:'A familiar crest'}:
      {lost:'Dew’s lone call',food:'One flowering gum',wing:'A weary return',visit:'A familiar chatter'};
  }
  notes() {
    const [adult,child]=this.n.names || (this.bird?['Banksia','Sprig']:['Acacia','Dew']);
    return {found:child+' found '+adult+' again.',yielded:'You left a portion for '+adult+'.',
      shared:'You ate beside '+adult+' and left food.',last:adult+' remembers the empty patch.',
      guarded:adult+' rested while you kept watch.',visit:child+' came to visit you.'};
  }
  // Called from the paused Field guide too. Always recheck after it closes.
  reason() {
    const g=this.g,n=this.n,r=g.rec().wild,c=g.pair?.company;
    if(!supported(g.animal.species.id) || !['free','survival'].includes(g.mode) ||
        g.bench || g.autopilot?.on || g.photo || g.blackout)return 'Return to manual flight first.';
    if(g.park?.tracking)return 'Finish tracking or choose Stop tracking under One park before joining an encounter.';
    if(n.watchLeft>0)return 'Watching neighbours · '+Math.ceil(n.watchLeft)+' s left. Listen for a call.';
    if(g.growth?.active || g.growth?.visible || r?.guided || c?.trip || c?.scout?.away || c?.rescue ||
        r?.family?.rescue || r?.family?.trip)
      return 'Finish your current activity first.';
    if(['building','storm'].includes(g.eco.weather.phase) ||
      (g.mode==='survival' && this.bird && g.t-g.dyn.dogT>120 && g.eco.threats.some(t=>t.kind==='dog')) ||
      ['storm','water','dogwarn','shade'].includes(g.dyn.cur?.id) ||
      (g.needs.on && (g.needs.v.water<35 || g.needs.v.food<20 || g.needs.v.health<25)))
      return 'Find safety and tend to your needs first.';
    if(!n.members || closed(g,n.home[0].tree) || disturbance(g,g.env.trees[n.home[0].tree]) ||
        g.animal.pos.distanceTo(n.young.pos)>275)return 'Move closer to the neighbours’ tree.';
    return '';
  }
  safeFood(node) {
    const g=this.g;
    return g.res.nodes.includes(node) && usableFood(g,node) && !avoidLawn(g,node) &&
      !damaged(g,node) && !disturbance(g,node);
  }
  choices() {
    if((this.active && this.active.kind!=='listen') || this.reason())return [];
    const n=this.n,a=this.g.animal,list=[];
    // A familiar youngster can get separated too, but needs a larger gap.
    if(n.phase==='out' && n.adult.pos.distanceTo(n.young.pos)>(n.mem.helped?18:9) &&
       a.pos.distanceTo(n.young.pos)<100)list.push('lost');
    if(n.returned && (n.phase==='rest'||n.phase==='share') && a.pos.distanceTo(n.adult.pos)<90)
      list.push('wing');
    if(n.friendly && grounded(a) && a.site && a.site.tree!==n.home[0].tree &&
       a.pos.distanceTo(n.young.pos)<85 && !n.delivery && ['home','rest','share','out','rejoined'].includes(n.phase) &&
       !disturbance(this.g,this.g.env.trees[a.site.tree]))list.push('visit');
    if(n.node && (n.phase==='out' && n.timer>2 || n.phase==='feed') &&
       this.safeFood(n.node) && !n.shared)list.push('food');
    return list.filter(k=>!(this.cooldown[k]>0));
  }
  join(kind) {
    const g=this.g,n=this.n;
    if(this.active || !manual(g) || this.reason() || (kind!=='listen' && !this.choices().includes(kind)))return false;
    const e={kind,age:0,stage:'start',time:0};
    if(kind==='visit'){
      e.stop=homeStop(g,g.animal,g.growth?.actor || n.roost[0]);
      if(!e.stop || e.stop.pos.distanceTo(g.animal.pos)>10)return false;
      e.anchor=g.animal.site;
      n.node=n.food=null;
      n.setPhase('encounter',[n.roost[0],e.stop]);
    } else if(kind==='food') {
      e.node=n.node;
      e.node.found=true;
      n.setPhase('encounter',[n.food[0],n.roost[1]]);
    } else if(kind==='wing')n.setPhase('encounter',n.roost);
    else if(kind==='lost'){
      // The adult keeps flying until you actually answer the youngster.
      n.setPhase('encounter',[n.food[0],n.roost[1]]);
    }
    if(kind!=='listen'){
      n.alert=null;
      this.mark(kind);
      n.speak(kind==='food'||kind==='wing'?n.adult:n.young);
    }
    this.active=e;
    this.scan=0;
    g.dyn.activate(this.card());
    return true;
  }
  mark(kind) {
    const i=kind==='lost'||kind==='visit'?1:0,actor=this.n.members[i].a;
    this.marker=[{label:this.n.names[i],kind:'flock',resident:true,get x(){return actor.pos.x;},
      get y(){return actor.pos.y+(actor.state==='hang'?-.42:.34);},
      get below(){return actor.state==='hang';},
      get z(){return actor.pos.z;}}];
    if(!this.g.park?.immersive)this.g.hud.showMarks(this.marker,115);
  }
  unmark(){
    if(this.marker && this.g.hud.markPts===this.marker)this.g.hud.showMarks([],0);
    this.marker=null;
  }
  visitor(){
    const n=this.n,a=this.g.animal;
    if((this.active?.kind==='visit' || n?.phase==='visit') && n.young?.state===a.state &&
        grounded(a) && n.young.pos.distanceTo(a.pos)<3.4)return n.young.pos;
    return null;
  }
  target() {
    const e=this.active;
    if(!e || e.kind==='listen')return null;
    return e.node || e.stop?.pos || this.n.roost[e.kind==='wing'?0:1].pos;
  }
  card() {
    return {id:'encounter',encounter:true,text:this.message(),target:()=>this.target()};
  }
  near(range){return this.g.animal.pos.distanceTo(this.target())<=range;}
  label() {
    const e=this.active;
    if(!e || e.kind==='listen')return null;
    return {lost:'Answer',food:'Yield',wing:'Guard',visit:'Greet'}[e.kind];
  }
  message() {
    const e=this.active,n=this.n,[adult,child]=n.names;
    switch(e.kind) {
      case 'listen': return 'Listening for neighbours… Stay near their tree.';
      case 'lost':
        if(e.stage==='start')return child+' lost contact. Tap Answer within 55 m of the tree.';
        return !this.near(35)?'Return to '+child+'’s tree. Stay within 35 m.':
          adult+' is coming back. Stay near '+child+'.';
      case 'food':
        if(!this.near(18))return this.bird?'Follow '+adult+' to the seed patch.':'Follow '+adult+' to the flowering gum.';
        if(!ready(n.adult,n.food[0]))return 'Wait for '+adult+' to land. Leave room.';
        return e.node.uses===1?'Last bite! Yield to '+adult+' or eat and risk a rivalry.':
          'Yield one portion to '+adult+' or eat and leave some.';
      case 'wing':
        if(!this.near(30)||!grounded(this.g.animal))return (this.bird?'Perch':'Hang')+' within 30 m of '+adult+' to keep watch.';
        return e.stage==='start'?adult+' has a tired wing. Tap Guard to keep watch.':
          'Stay '+(this.bird?'perched':'hanging')+' while '+adult+' rests · '+Math.ceil(6-e.time)+' s';
      case 'visit':
        return ready(n.young,e.stop)?'Tap Greet to welcome '+child+' beside you.':
          child+' remembers you. Stay here until '+(this.bird?'the landing.':'you hear chatter.');
    }
  }
  leave(message='') {
    const g=this.g,n=this.n,e=this.active;
    if(!e)return;
    this.unmark();
    this.active=null;
    if(n.phase==='encounter')n.goHome();
    if(g.dyn.cur?.encounter){g.dyn.clearCard();g.dyn.next=2;g.objTarget=null;}
    this.quiet=45;
    this.block=.45;
    if(message)g.hud.toast(message,3000);
  }
  finish(outcome) {
    const g=this.g,n=this.n,m=n.mem,e=this.active;
    this.cooldown[e.kind]=90;
    if(outcome==='last'){
      m.rival=nodeKey(e.node);
      m.adult=Math.max(0,m.adult-1);
    } else {
      m.rival=null;
      m.adult=reward(m.adult);
      if(outcome!=='shared')m.young=reward(m.young);
      if(outcome==='found')m.helped=true;
    }
    const r=wildRecord(g);
    if(!(r.encounters?.v>1))r.encounters={v:1,recent:[outcome,...journal(g)].slice(0,6)};
    n.speak(outcome==='visit'||outcome==='found'?n.young:n.adult);
    if(outcome==='found')n.setPhase('rejoined',n.roost);
    if(outcome==='visit')n.setPhase('visit',n.targets);
    if(outcome==='yielded'){
      n.adult.startFeed(1.8);
      n.joining=false;
      // The portion is already paid for, even if that emptied the patch.
      n.setPhase('handoff',[n.food[0],n.roost[1]]);
      n.node=n.food=null;
    }
    this.leave(this.notes()[outcome]);
    g.persist();
  }
  fed(node) {
    const e=this.active;
    if(!e || e.kind!=='food' || e.node!==node || !manual(this.g))return;
    if(this.reason() || this.n.phase!=='encounter' || disturbance(this.g,node))return this.leave();
    if(!ready(this.n.adult,this.n.food[0])) {
      if(!node.uses)this.leave('The patch is empty. The family turns back.');
      return;
    }
    this.finish(node.uses?'shared':'last');
  }
  call() {
    const g=this.g,n=this.n,e=this.active;
    if(this.block>0 && manual(g))return true;
    if(!e || e.kind==='listen' || !manual(g))return false;
    if(this.reason() || n.phase!=='encounter'){this.leave();return true;}
    if(e.kind==='lost' && this.near(55)) {
      if(e.stage==='start'){
        n.node=n.food=null;
        n.setPhase('encounter',n.roost);
        e.stage='return';
      }
      n.speak(g.animal);n.young.call=1;
      n.greet=.8;
    } else if(e.kind==='food' && this.near(18) && ready(n.adult,n.food[0]) && !(g.animal.feedT>0)) {
      if(!this.safeFood(e.node))this.leave('The feeding spot changed. The family turns back.');
      else {
        g.res.consume(e.node);
        forage(g,e.node,'shares');
        this.finish('yielded');
      }
    } else if(e.kind==='wing' && grounded(g.animal) && this.near(30)){
      e.stage='watch';
      n.speak(g.animal);
    } else if(e.kind==='visit' && ready(n.young,e.stop) && g.animal.site===e.anchor && grounded(g.animal)){
      n.speak(g.animal);
      n.greet=.85;
      this.finish('visit');
    } else g.hud.toast(this.message(),2000);
    return true;
  }
  update(dt) {
    const g=this.g,n=this.n,e=this.active;
    if(!(dt>0) || !manual(g))return;
    this.quiet-=dt;this.block-=dt;
    for(const k in this.cooldown)this.cooldown[k]-=dt;
    const scan=(this.scan-=dt)<=0;
    if(scan)this.scan=.5;
    if(!e || e.kind==='listen') {
      if(e && (this.reason() || (e.age+=dt)>95))return this.leave('Stopped listening for encounters.');
      if(!scan || !n.members)return;
      if(!e && (this.quiet>0 || g.park?.immersive || (g.mode==='free'?!g.save.settings.suggestions:g.rec().wild?.quiet)))return;
      const [kind]=this.choices();
      if(!kind)return;
      if(e){
        this.active=null;
        if(!this.join(kind))this.active=e;
      } else {
        this.quiet=50;
        g.hud.toast(this.titles()[kind]+' · Field guide → Nearby encounters',4500);
      }
      return;
    }
    if(!n.members || n.phase!=='encounter' || (e.age+=dt)>115 ||
      this.reason() || (scan && e.node && !this.safeFood(e.node)))
      return this.leave('The family moves on.');
    // Look and Sniff may borrow the marker layer. Restore the resident
    // when that cue expires or when the player leaves immersive view.
    if(scan && this.marker && !g.park?.immersive && g.hud.markPts!==this.marker &&
        (!g.hud.markPts?.length || g.hud.markUntil<=g.t))
      g.hud.showMarks(this.marker,115-e.age);
    if(e.kind==='lost' && e.stage==='return' && this.near(35) &&
       ready(n.adult,n.roost[0]) && ready(n.young,n.roost[1]))this.finish('found');
    if(e.kind==='wing' && e.stage==='watch') {
      if(!this.near(30) || !grounded(g.animal)){e.time=0;e.stage='start';}
      else if((e.time+=dt)>=6)this.finish('guarded');
    }
    if(e.kind==='visit') {
      if(g.animal.site!==e.anchor || !grounded(g.animal) || closed(g,e.stop.site.tree) ||
         (scan && disturbance(g,g.env.trees[e.stop.site.tree])))return this.leave('The visit can wait until you settle.');
      if(e.stage==='start' && ready(n.young,e.stop)){e.stage='landed';n.speak(n.young);}
    }
  }
}

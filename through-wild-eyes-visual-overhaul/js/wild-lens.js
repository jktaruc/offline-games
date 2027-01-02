// A short lens on the actual wildlife in Free Roam. The chase rig keeps
// updating normally. Only the draw uses this camera, never picking or AI.
import { Vector3, Vector4, Quaternion, MathUtils } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { SignalPanel } from './signal-panel.js?v=582495fe46';
import { cueText } from './wild-signals.js?v=582495fe46';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';

const V=Vector3;
const target=()=>({point:new V(),direction:new V()});
const {sin,cos,exp,max,min}=Math;
const seated=a=>!a.hop && !a.walk && ['perch','hang','ground'].includes(a.state);
const key=s=>s.key ?? s.subject;

// The blocked region may change when the player rotates, increases type
// size or opens a disclosure. Shift the optical centre, never the animals.
// Fractions are measured against the full viewport, with y positive up.
export function frameRoom(w,h,bottom,side,top) {
  const width=max(.2,1-side/w),height=max(.2,1-(bottom+top)/h);
  return {x:side/w,y:(bottom-top)/h,scale:min(1,w/h)/min(height,width*w/h)};
}

export class WildLens {
  constructor(g,ui) {
    this.g=g;
    this.ui=ui;
    this.companion=target();
    this.companion.key=this.companion;
    this.self=target();
    this.family=target();
    this.flock=target();
    this.options=[];
    this.focus=new V();
    this.axis=new V();
    this.eye=new V();
    this.grip=new V();
    this.bearing=new V();
    this.shiftX=this.shiftY=0;
    this.priorEye=new V();
    this.priorTurn=new Quaternion();
    this.fade=new Vector4();
    this.active=false;
    this.show(false);
    if(ui) {
      if(g.communication && ui.identity)this.signals=new SignalPanel(this);
      if(ui.identity)ui.identity.onclick=()=>this.profile(!this.expanded);
      ui.watch.onclick=()=>this.open();
      ui.next.onclick=()=>this.next();
      ui.back.onclick=()=>this.close();
    }
  }
  // The live title doubles as a disclosure for a known pair. The camera
  // keeps following the scene, including when they leave or seek shelter.
  profile(open) {
    const ui=this.ui, pair=this.pair;
    if(!ui?.identity)return;
    this.expanded=!!(open && pair);
    ui.notes.hidden=!this.expanded;
    ui.identity.setAttribute('aria-expanded',String(this.expanded));
    if(!this.expanded)return;
    this.signals?.hide(false);
    if(this.signals)this.signals.open.hidden=true;
    ui.notes.replaceChildren();
    const heading=document.createElement('strong');
    heading.textContent=pair.mood;
    ui.notes.appendChild(heading);
    for(const [name,note] of pair.characters) {
      const row=document.createElement('p'),who=document.createElement('b');
      who.textContent=name;
      row.append(who,' · '+note);
      ui.notes.appendChild(row);
    }
    const history=document.createElement('p');
    const group=pair===this.g.playmates?.birds?'birds':pair===this.g.playmates?.foxes?'foxes':null;
    const known=group ? pair.characters.filter((_,i)=>this.g.communication?.recognises(group,i)).map(([name])=>name) : [];
    history.textContent=pair.note+(known.length===2?' Both recognise your voice.':
      known.length?' '+known[0]+' recognises your voice.':'');
    ui.notes.appendChild(history);
    ui.notes.scrollTop=0;
  }
  caption(s) {
    const ui=this.ui;
    if(!ui)return;
    this.signals?.refresh(s);
    const cue=this.g.communication?.cueFor(s);
    const text=cue?cueText(cue):s.label;
    if(ui.title.textContent!==text)ui.title.textContent=text;
    if(!ui.identity)return;
    const pair=this.g.playmates?.at(s) || null;
    const header=pair ? pair.names : s===this.companion ? s.names : 'LIVE';
    if(ui.header.textContent!==header)ui.header.textContent=header;
    if(pair!==this.pair) {
      this.pair=pair;
      this.profile(false);
      ui.identity.disabled=!pair;
      if(pair)ui.identity.setAttribute('aria-label','About '+pair.names);
      else ui.identity.removeAttribute('aria-label');
    }
    if(pair && (this.lastTurn!==pair.turn || this.lastCaution!==pair.cautious)){
      this.lastTurn=pair.turn;
      this.lastCaution=pair.cautious;
      if(this.expanded)this.profile(true);
    }
  }
  show(available) {
    if(this.ui && this.ui.watch.hidden===available)this.ui.watch.hidden=!available;
  }
  canWatch() {
    const g=this.g;
    return g.mode==='free' && !g.paused && !g.photo && !g.autopilot.on &&
      !g.blackout && !g.bench && !g.sky?.danger && !g.growth?.piloting &&
      ['third','cinematic'].includes(g.rig.mode) && seated(g.animal);
  }
  // Keep the observer's head still in the frame. Use actual animated
  // joints so this works whether the head is above or below the grip.
  portrait() {
    const a=this.g.animal, {root,head}=a.model, fox=a.species.id==='flyingfox';
    if(!head || !root.visible)return;
    const s=this.self;
    s.subject=root;
    head.getWorldPosition(s.point);
    s.point.y+=fox?.018:-.012;
    const yaw=a.yaw+(fox?.63:2.37);
    s.direction.set(sin(yaw),fox?-.16:.14,cos(yaw));
    s.radius=fox?.151:.2;
    s.label=fox?'Grey-headed flying-fox':'Sulphur-crested cockatoo';
    return s;
  }
  neighbours() {
    const n=this.g.neighbours;
    if(!n?.adult || !n.young || !n.adult.model.root.visible || !n.young.model.root.visible)return;
    const a=n.adult,b=n.young;
    const gap=a.pos.distanceTo(b.pos);
    const s=this.family, bird=a.species.id==='cockatoo';
    s.subject=a.model.root;
    // Once chosen, stay with the parent through the outbound flight,
    // the feeding stop and the reunion, even if the young one stays home.
    const air=!seated(a);
    if(gap>4 || air || !seated(b)) {
      s.point.copy(a.pos);
      s.point.y+=air?.04:bird?.16:-.18;
      const yaw=a.yaw+(air?1.01:2.25);
      s.direction.set(sin(yaw),air?.23:bird?.15:-.12,cos(yaw));
      s.radius=air?.81:.31;
      s.label=n.phase==='out' && n.familiar ? (bird?'A familiar lawn':'Back to the same gum'):
        n.phase==='home'?'Returning to the family':n.phase==='feed'?'Gathering food':
        n.joining?'Following a parent':n.names[0]+' on the move';
      return s;
    }
    s.point.lerpVectors(a.pos,b.pos,.5);
    s.point.y+=bird?.16:-.185;
    const dx=b.pos.x-a.pos.x, dz=b.pos.z-a.pos.z;
    const side=(dz*sin(a.yaw)-dx*cos(a.yaw))*(bird?-1:1)>0 ? 1:-1;
    s.direction.set(dz*side,(bird?.16:-.12)*gap,-dx*side);
    s.radius=gap*.54+.29;
    s.label=n.reaction ? (n.reaction.answered ? n.names[1]+' answers' : n.reaction.wary ? 'Keeping their distance' : 'Listening to your call') :
      n.lesson && n.joining ? (n.lesson.imitating ? n.names[1]+' tries a bite':'Learning to forage') :
      n.phase==='share' && !n.joining ? 'Sharing a meal' :
      this.g.playmates ? (bird ? 'Resting on a bough' : 'Side by side at camp') : n.names.join(' & ');
    return s;
  }
  gathering() {
    const g=this.g,s=this.flock, birds=g.flock?.birds;
    if(!birds || g.animal.species.id!=='cockatoo')return;
    // Keep the same lead bird when the flock lifts. A group only gets
    // a wide shot while its members are close enough to see together.
    const following=this.shot===s;
    let lead=following?s.lead:null;
    if(!lead) {
      let best=36;
      for(const b of birds) {
        if(!b.model.root.visible || !seated(b))continue;
        const d=g.animal.pos.distanceTo(b.pos);
        if(d<best){best=d;lead=b;}
      }
    }
    if(!lead?.model.root.visible || lead.pos.distanceTo(g.animal.pos)>85)return;
    let mate=null,gap=4;
    for(const b of birds) {
      if(b===lead || !b.model.root.visible)continue;
      const d=lead.pos.distanceTo(b.pos);
      if(d<gap){mate=b;gap=d;}
    }
    if(!mate && !following)return;
    s.lead=lead;s.subject=lead.model.root;
    s.point.copy(lead.pos);
    const air=!seated(lead);
    if(mate) {
      const mix=.5*(1-MathUtils.smoothstep(gap,2,4));
      s.point.lerp(mate.pos,mix);
      s.direction.subVectors(mate.pos,lead.pos);
      const dx=s.direction.x;
      s.direction.set(s.direction.z,.2*gap,-dx);
      s.radius=(air?.83:.36)+gap*mix;
    } else {
      s.radius=air?.83:.36;
      s.direction.set(sin(lead.yaw+1.2),.18,cos(lead.yaw+1.2));
    }
    s.point.y+=air?.04:.17;
    s.label=air?'Leaving the flock':g.flock.mode==='roost'?'Gathering at the roost':
      mate?'Flock companions':'Back on the branch';
    return s;
  }
  companionView() {
    const g=this.g, c=g.pair?.company;
    if(!c || !g.communication)return;
    const i=g.communication.companionIndex();
    if(i<0)return;
    const a=g.animal,b=c.members[i].a,s=this.companion;
    const bird=a.species.id==='cockatoo',gap=a.pos.distanceTo(b.pos);
    const cue=g.communication.cueFor(s);
    const name=c.profiles[i].name;
    s.names='You & '+name;
    s.label=bird?'On the branch':'At the roost';
    if(a.state==='ground')s.label='On the lawn';
    // When grips are far apart, cut between the caller and the animal
    // answering. Framing the entire tree would hide their expressions.
    if(gap>(bird?.91:.73)) {
      const who=cue && !cue.answering && !g.rig.reduced ? a : b;
      if(s.subject!==who.model.root && this.shot===s)this.fresh=true;
      s.subject=who.model.root;
      s.point.copy(who.pos);
      s.point.y+=bird?.16:-.18;
      const yaw=who.yaw+(bird?2.75:.48);
      s.direction.set(sin(yaw),bird?.18:-.12,cos(yaw));
      s.radius=bird?.28:.235;
    } else {
      s.subject=b.model.root;
      s.point.lerpVectors(a.pos,b.pos,.5);
      s.point.y+=bird?.15:-.175;
      const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z;
      const face=(dx*cos(a.yaw)-dz*sin(a.yaw)>0?1:-1)*(bird?1:-1);
      s.direction.set(dz*face,(bird?.16:-.12)*gap,-dx*face);
      s.radius=gap*.5+(bird?.26:.22);
    }
    return s;
  }
  subjects(bird,fox) {
    const list=this.options;
    list.length=0;
    const g=this.g;
    const companion=this.companionView();
    if(companion)list.push(companion);
    const pair=this.neighbours();
    if(pair && (g.neighbours.watchLeft>0 || (g.neighbours.lesson && pair.point.distanceTo(g.animal.pos)<75)))list.push(pair);
    if(g.animal.species.id==='cockatoo' && bird)list.push(bird);
    if(fox)list.push(fox);
    const river=g.foxLife?.river;
    if(river?.root.visible && river.focus!==fox && river.root.position.distanceTo(g.animal.pos)<43)
      list.push(river.focus);
    const nectar=g.foxLife?.nectar;
    if(nectar?.root.visible)list.push(nectar.focus);
    const play=g.foxLife?.play;
    if(g.animal.species.id==='flyingfox' && play?.root.visible)list.push(play.focus);
    if(pair && !list.includes(pair) && (this.shot===pair || pair.point.distanceTo(g.animal.pos)<=48))list.push(pair);
    const group=this.gathering();
    if(group)list.push(group);
    const portrait=this.portrait();
    if(portrait)list.push(portrait);
  }
  refresh(bird,fox) {
    const available=this.canWatch();
    if(!available){this.show(false);return this.close();}
    this.subjects(bird,fox);
    this.show(this.options.length>0);
    if(!this.active)return;
    const match=this.options.find(s=>key(s)===this.selected);
    if(!match)return this.close();
    this.shot=match;
    if(this.ui) {
      this.caption(match);
      if(this.ui.next.hidden!==(this.options.length<2))this.ui.next.hidden=this.options.length<2;
    }
  }
  open(s=this.options[0]) {
    if(!s || !this.canWatch())return;
    this.g.communication?.cancel();
    this.layout=null;
    this.active=true;
    this.shot=s;
    this.selected=key(s);
    this.elapsed=0;
    this.fresh=true;
    if(this.ui) {
      document.body.classList.add('nearWildlife');
      this.caption(s);
      if(this.ui.next.hidden!==(this.options.length<2))this.ui.next.hidden=this.options.length<2;
      this.ui.back.focus({preventScroll:true});
      if(!this.g.rig.reduced)this.ui.iris.animate?.([{opacity:.9},{opacity:0}],{duration:400,easing:'ease-out'});
    }
  }
  next() {
    if(!this.active)return;
    this.open(this.options[(this.options.indexOf(this.shot)+1)%this.options.length]);
  }
  close() {
    if(!this.active)return;
    this.g.communication?.cancel();
    this.signals?.hide(false);
    this.active=false;
    this.shot=this.selected=null;
    if(this.ui) {
      this.profile(false);
      document.body.classList.remove('nearWildlife');
      if(!this.g.rig.reduced)this.ui.iris.animate?.([{opacity:.68},{opacity:0}],{duration:240});
    }
  }
  input(I) {
    if(this.active && (Math.abs(I.x)>.08 || Math.abs(I.y)>.08 || I.flap || I.ascend ||
        I.descend || I.lookX || I.lookY || I.zoom!==1))this.close();
  }
  room() {
    const bar=this.ui?.bar;
    if(!bar)return {x:0,y:0,scale:1};
    const panel=this.expanded ? this.ui.notes : this.signals?.expanded ? this.signals.panel : null;
    const w=innerWidth,h=innerHeight;
    const label=this.ui.title.textContent;
    const size=document.documentElement.style.getPropertyValue('--ts');
    if(this.layout && this.w===w && this.h===h && this.panel===panel &&
      this.label===label && size===this.size && this.button===this.signals?.open.hidden)return this.layout;
    this.w=w;this.h=h;this.panel=panel;this.label=label;this.size=size;this.button=this.signals?.open.hidden;
    const rect=panel?.getBoundingClientRect();
    const docked=w>=490 && w>h;
    const bottom=h-bar.getBoundingClientRect().top+6+(!docked && this.button===false ? 52:0);
    return this.layout=frameRoom(w,h,bottom,docked && rect?rect.right+10:0,!docked && rect?rect.bottom+8:0);
  }
  // Keep the joint line visible through a tuck or a turn. A small
  // three-quarter angle separates the two bills during an exchange.
  compose(s) {
    const g=this.g,birds=g.birdLife,fox=g.foxLife;
    this.support=null;
    let radius=s.radius;
    if(s===birds?.focus && birds.actors?.length===2 && birds.actors.every(seated)){
      const [a,b]=birds.actors;
      const gap=a.pos.distanceTo(b.pos);
      if(gap<.65){
        this.grip.lerpVectors(a.model.root.position,b.model.root.position,.5);
        this.bearing.subVectors(b.pos,a.pos);
        const dx=this.bearing.x;
        this.bearing.set(this.bearing.z,0,-dx).normalize();
        if(this.bearing.dot(this.eye)<0)this.bearing.negate();
        this.bearing.y=.16;
        this.eye.lerp(this.bearing,.42).normalize();
        this.focus.lerp(this.grip,.22);
        this.focus.y+=.22*.16;
        radius=max(radius,.254+.12*gap);
        if(a.state==='perch' && b.state==='perch')this.support=this.grip;
      }
    }else if(s===fox?.play?.focus || s===fox?.nest?.focus || s===fox?.nectar?.focus){
      this.support=this.grip.copy(s.subject.position);
      const pup=s===fox.nest?.focus;
      this.focus.y=this.grip.y-(pup ? .187 : .158);
      if(s===fox.nectar?.focus)this.focus.y=this.grip.y-.20;
      radius=max(radius,pup ? .222 : .233);
    }
    return radius;
  }
  begin(dt) {
    if(!this.active)return;
    if(!this.canWatch())return this.close();
    const g=this.g, cam=g.camera, env=g.env, s=this.shot;
    if(!s?.subject?.visible || !(s.radius>0))return this.close();
    const reduced=g.rig.reduced, instant=this.fresh || reduced;
    const tight=s===this.self, fov=tight?31:43;
    this.elapsed+=dt;
    const target=s.direction;
    if(target && target.lengthSq()>.00001)this.eye.copy(target).normalize();
    else this.eye.subVectors(g.animal.pos,s.point).setY(.17).normalize();
    if(!instant && tight)this.focus.lerp(s.point,1-exp(-15*dt));
    else this.focus.copy(s.point);
    const radius=this.compose(s);
    const room=this.room();
    const ease=instant || this.expanded || this.signals?.expanded ? 1 : 1-exp(-13*dt);
    this.shiftX=MathUtils.lerp(this.shiftX,room.x,ease);
    this.shiftY=MathUtils.lerp(this.shiftY,room.y,ease);
    // Track translation directly in flight. Ease lens distance and bearing
    // independently so a dive or turn never leaves the subject behind.
    const follow=instant ? 1 : 1-exp(-5*dt);
    if(this.fresh || this.axis.dot(this.eye)<-.98)this.axis.copy(this.eye);
    else this.axis.lerp(this.eye,follow).normalize();
    const push=reduced?0:.069*(1-MathUtils.smoothstep(this.elapsed,0,2.7));
    const distance=radius*(1.06+push)*room.scale/(Math.tan(fov*Math.PI/360)*min(1,cam.aspect));
    this.range=instant?distance:MathUtils.lerp(this.range,distance,follow);
    this.range=max(this.range,distance*.97);
    this.eye.copy(this.focus).addScaledVector(this.axis,this.range);
    const x=this.eye.x,z=this.eye.z;
    const floor=env.overWater(x,z)?env.waterLevel:env.floor(x,z);
    this.eye.y=max(this.eye.y,floor+.12);
    if(!Number.isFinite(this.eye.x+this.eye.y+this.eye.z+this.range))return this.close();
    this.fresh=false;
    this.priorEye.copy(cam.position);
    this.priorTurn.copy(cam.quaternion);
    this.priorFov=cam.fov;
    this.fade.copy(wind.fade.value);
    this.bark=g.W.vegetation.flow.barkView?.value;
    if(this.bark) {
      this.height=this.bark.x;
      this.width=this.bark.y;
      const lift=this.support ? this.focus.y-this.support.y : 0;
      this.bark.set(lift,min(this.support ? .294 : .73,max(.17,radius)));
    }
    wind.fade.value.set((x+this.focus.x)*.5,(this.eye.y+this.focus.y)*.5,(z+this.focus.z)*.5,max(1.18,this.range*1.16));
    cam.position.copy(this.eye);
    cam.lookAt(this.focus);
    cam.fov=fov;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]-=this.shiftX;
    cam.projectionMatrix.elements[9]-=this.shiftY;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    return this;
  }
  end() {
    const cam=this.g.camera;
    cam.position.copy(this.priorEye);
    cam.quaternion.copy(this.priorTurn);
    cam.fov=this.priorFov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    wind.fade.value.copy(this.fade);
    this.bark?.set(this.height,this.width);
  }
}

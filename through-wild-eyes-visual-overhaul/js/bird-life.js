// A pair shares a real bough and forages below it. They have their own flight
// motors, independent of the story flock, the player and the food economy.
import { Vector3, MathUtils } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { BirdDialogue } from './bird-dialogue.js?v=753c2b5710';
import { TwigPlay } from './twig-play.js?v=753c2b5710';
import { PodLesson } from './pod-lesson.js?v=753c2b5710';
import { Follower } from './companions.js?v=753c2b5710';
import { SoloFlight, foodStop } from './wild-solo-flight.js?v=753c2b5710';
import { branchSampler } from './ronin-wildlife/bark.js?v=753c2b5710';
import { contactFrame } from './ronin-wildlife/contact.js?v=753c2b5710';
import { socialPose, clearSocialPose } from './ronin-wildlife/social-motion.js?v=753c2b5710';
import { closed, distance, inRange } from './wild-goals.js?v=753c2b5710';
import { disturbance } from './wild-scout.js?v=753c2b5710';

const {abs,sin,cos,hypot,min}=Math;
const rise=MathUtils.smoothstep;
const pulse=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
const stop=site=>({state:'perch',pos:site.top,site,yaw:site.yaw});
const air=a=>a.state==='fly'||a.state==='approach';
const facing=(v,yaw)=>v.set(-sin(yaw),.12,-cos(yaw)).normalize();

// The ordinary landing index spaces perches for flight clearance. Probe the
// same connected triangles for a second seat within a bill's reach, checking
// support under both feet. Never insert it into the player's landing index.
function seats(g,near,skip) {
  const E=g.env,B=E.branches,p=g.animal;
  const neighbours=[p,g.growth?.actor,...(g.pair?.members||[]).map(m=>m.a),
    g.neighbours?.adult,g.neighbours?.young,...g.flock.birds];
  const busy=q=>neighbours.some(a=>a && !air(a) && a.pos.distanceToSquared(q)<.36);
  const all=[];
  for(const tree of B.treesNear(near.x,near.z,43)){
    if(tree===skip || closed(g,tree) || disturbance(g,E.trees[tree]))continue;
    for(const s of B.siblings({tree,id:-1})) {
      const q=s.top;
      if(s.height<3.3 || s.r<.016 || busy(q) || (E.center && !inRange(g,q)) || q.y<E.roofAt(q.x,q.z)+1)continue;
      // Prefer a site near eye level, visible along the player's heading.
      const d=q.distanceTo(near);
      const forward=-(q.x-near.x)*sin(p.yaw)-(q.z-near.z)*cos(p.yaw);
      all.push({s,cost:d-.36*forward+abs(q.y-near.y)+2*abs(s.dir.y)});
    }
  }
  all.sort((a,b)=>a.cost-b.cost);
  for(const {s} of all.slice(0,18)) {
    const local=B.local[s.type][s.id%64],bark=B.bark[s.type];
    const probe=branchSampler(bark,local,false,E.trees[s.tree].s,0,1);
    if(!probe)continue;
    const flat=hypot(s.dir.x,s.dir.z);
    for(const dx of [.194,-.194,.182,-.182]) {
      for(const dz of [0,.012,-.012,.027,-.027,.041,-.041]) {
        const y=probe(dx,dz);
        if(y==null || abs(y)>.043)continue;
        const l=probe(dx-.034,dz),r=probe(dx+.034,dz);
        if(l==null || r==null || abs(l-r)>.034)continue;
        const top=s.top.clone().addScaledVector(s.dir,dx/flat);
        top.x-=s.dir.z*dz/flat;top.z+=s.dir.x*dz/flat;top.y+=y;
        if(busy(top) || abs(top.y-s.top.y)>.104)continue;
        const b={...s,id:'bough-'+s.id+'-'+dx,top};
        // The higher bird lowers its head for the lower bird to groom.
        return top.y>s.top.y?[stop(b),stop(s)]:[stop(s),stop(b)];
      }
    }
  }
  return null;
}

function lawn(g,origin,previous) {
  const patches=g.res.nodes.filter(n=>n.kind==='lawn' && n.uses>0 && !n.dormant &&
    distance(n,origin)<120 && distance(n,origin)>9 && !g.flock.avoidPatch?.(n));
  const cost=n=>distance(n,origin)+(n===previous?16:0);
  patches.sort((a,b)=>cost(a)-cost(b));
  for(const n of patches) {
    const first=foodStop(g,n), second=first && foodStop(g,n,first);
    if(second)return {node:n,targets:[first,second]};
  }
  return null;
}

export class BirdLife {
  constructor(g) {
    this.g=g;
    this.actors=[];
    this.target=new Vector3();this.tip=new Vector3();
    this.view={point:new Vector3(),direction:new Vector3(),radius:.34};
    this.clear();
  }
  clear(){
    this.dialogue?.end();
    this.pods?.clear();
    this.twigs?.clear();
    for(const a of this.actors) {
      clearSocialPose(a);
      a.model.root.removeFromParent();
    }
    this.phase=this.focus=this.home=this.patch=null;
    this.acc=this.scan=this.delay=this.elapsed=0;
  }
  start() {
    const g=this.g,p=g.animal;
    const nest=seats(g,p.pos);
    if(!nest){this.delay=5;return;}
    if(!this.actors.length) {
      this.motors=nest.map((s,i)=>{
        const m=new Follower(g.env,g.scene,p.species,s.pos,i?.95:1);
        const a=m.a;
        this.actors.push(a);
        const raw=a.model.pose;
        m.blade=a.model.head.getObjectByName('Food · lawn');
        // Supply real branch slope to the light companion rigs as well.
        a.model.pose=state=>{
          if(a.site && a.state==='perch')state.contact=contactFrame(a.site,a.yaw);
          if(!i && !this.dialogue?.active && this.phase==='twig' && this.twigs.swing && !g.rig?.reduced)
            state.step=this.twigs.shuffle(this.elapsed);
          return raw(state);
        };
        a.model.root.name=i?'Cockatoo companion':'Cockatoo forager';
        return new SoloFlight(g,m);
      });
      this.pods=new PodLesson(this);
      this.twigs=new TwigPlay(this);
      this.view.subject=this.actors[0].model.root;
      this.jaw=this.actors[1].model.head.getObjectByName('Lower mandible');
      this.mantle=this.actors[0].model.root.getObjectByName('Pip chest');
      this.chest=this.actors[1].model.root.getObjectByName('Pip chest');
    }
    this.home=nest;
    this.actors.forEach((a,i)=>{
      a.placeOnSite(nest[i].site);
      a.pitch=a.roll=a.call=a.boost=a.lookYaw=a.feedAnim=a.feedT=a.flare=a.crestAlarm=0;
      a.approach=a.approachTarget=null;a.events.length=0;
      a.model.root.visible=true;
      g.scene.add(a.model.root);
    });
    this.set('play');
  }
  set(phase) {
    this.dialogue?.end();
    if(phase==='meal')this.pods.begin();
    else if(this.phase==='meal')this.pods.clear();
    if(this.phase==='twig')this.twigs.clear();
    if(phase==='twig')this.twigs.begin();
    this.phase=phase;this.elapsed=0;
    for(const a of this.actors) {
      a.feedAnim=0;a.crestAlarm=0;clearSocialPose(a);
    }
  }
  hazard(){
    const g=this.g,p=g.animal;
    if(closed(g,this.home[0].site.tree)||disturbance(g,this.home[0].pos))return 'crew';
    if(this.actors.some(a=>p.pos.distanceTo(a.pos)<(air(p)?1.7:.41)))return 'approach';
    if(g.sky?.danger?.pos && this.actors[0].pos.distanceTo(g.sky.danger.pos)<26)return 'predator';
    if(g.eco.weather.storm>.28 || ['building','storm'].includes(g.eco.weather.phase))return 'storm';
    if(this.phase==='feed'||this.phase==='chase'){
      const n=this.patch.node;
      if(!n.uses || n.dormant || g.flock.avoidPatch?.(n))return 'empty';
      const risk=disturbance(g,n);
      if(risk)return risk;
      for(const a of this.actors) {
        if(a.state!=='ground')continue;
        for(const person of g.life?.people||[])
          if(person.m.visible && a.pos.distanceTo(person.pos)<4)return 'walker';
        if(g.flock.birds.some(b=>air(b)&&b.pos.distanceTo(a.pos)<1.3))return 'incoming';
      }
    }
    return null;
  }
  canRespond() {
    // Do not pull Kip back through the bough during an inversion.
    return (this.phase==='play' || this.phase==='preen' || this.phase==='meal' ||
      (this.phase==='twig' && !this.twigs.swing)) && this.actors.every(a=>a.state==='perch');
  }
  decide(occupied=false) {
    const g=this.g,[a,b]=this.actors,t=this.elapsed;
    const danger=this.hazard();
    if(danger && danger!=='storm' && this.phase!=='flee' && this.phase!=='home'){
      if(danger==='empty'){this.set('home');return;}
      const next=seats(g,a.pos,this.home[0].site.tree);
      if(next || occupied || this.phase==='feed' || this.phase==='chase' || this.phase==='twig'){
        if(next)this.home=next;
        if(a.pos.distanceTo(g.animal.pos)<36)g.voices.screech?.(-.12,.37);
        this.set('flee');
        return;
      }
    }
    if(danger==='storm' && this.phase!=='home' && this.phase!=='flee'){
      if(this.phase!=='shelter')this.set(a.state==='perch'&&b.state==='perch'?'shelter':'home');
      return;
    }
    if(occupied)return;
    if(this.phase==='shelter' && t>2)this.set('play');
    if(this.phase==='play' && t>4.6)this.set('preen');
    else if(this.phase==='preen' && t>7.9)this.set('meal');
    else if(this.phase==='meal' && t>5.2)this.set('twig');
    else if(this.phase==='twig' && t>6.4) {
      this.twigs.complete();
      const route=lawn(g,a.pos,this.patch?.node);
      if(route){this.patch=route;this.set('chase');}
      else this.set('play');
    }
    else if(this.phase==='feed' && t>11)this.set('home');
    else if(['home','flee'].includes(this.phase) && (danger==='crew'||
        this.home.some(h=>h.pos.distanceTo(g.animal.pos)<.56) || t>35)){
      const next=seats(g,g.animal.pos,this.home[0].site.tree);
      if(next){this.home=next;this.set('home');}
    }else if(this.phase==='chase' && t>28)this.set('home');
  }

  // An actual bite on the crown. Account for the slope and the two rigs'
  // different heights rather than animating the pair in a common plane.
  preen(t) {
    const [a,b]=this.actors;
    const head=a.model.head,other=b.model.head;
    const side=Math.sign((b.pos.x-a.pos.x)*cos(a.yaw)-(b.pos.z-a.pos.z)*sin(a.yaw));
    const bow=pulse(t,2,3.2,6.7,7.75),attend=pulse(t,2.65,3.6,6.45,7.35);
    if(!bow)return;
    head.rotation.x-=.87*bow;
    // The uphill bird crouches into the stroke. Keep its partner's neck
    // nested in the mantle even when the perch slopes steeply downhill.
    head.position.x+=.034*bow*side;
    head.position.y-=(.069+.92*(a.pos.y-b.pos.y))*bow;
    head.position.z-=.044*bow;
    this.mantle.rotation.x-=.38*bow;
    this.mantle.rotation.z-=.13*bow*side;
    other.rotation.y+=1.48*attend*side;
    other.rotation.x-=.18*attend;
    this.chest.rotation.z+=.32*attend*side;
    this.chest.rotation.x-=.115*attend;
    this.chest.position.y+=.005*attend;
    this.chest.position.x-=.018*attend*side;
    this.target.set(.035*side,.03,-.014+.013*sin(4*t));
    head.localToWorld(this.target);
    b.model.root.worldToLocal(this.target);
    this.tip.set(0,-.056,-.058).applyQuaternion(other.quaternion);
    other.position.lerp(this.target.sub(this.tip),attend);
    this.jaw.rotation.x=-attend*(.11+.08*sin(8*t));
  }
  // The beak reaches the grass before the bird lifts a blade. The bill
  // socket is measured in head space. Ground level is in world metres.
  pluck(i,beat){
    const a=this.actors[i],head=a.model.head;
    const blade=this.motors[i].follower.blade;
    if(beat<.51)blade.visible=false;
    if(a.feedAnim<=0)return;
    const point=this.tip.set(0,-.056,-.058);
    head.localToWorld(point);
    const soil=this.g.env.floor(point.x,point.z);
    head.position.y+=a.feedAnim*(soil+.002-point.y)/a.model.root.scale.y;
    if(blade.visible)blade.scale.setScalar(1.3*(1-rise(beat,1.42,1.76)));
  }
  frame(){
    const [a,b]=this.actors,V=this.view,t=this.elapsed;
    V.point.copy(a.pos);
    const d=a.pos.distanceTo(b.pos), flying=air(a)||air(b);
    if(!flying && d<.45)V.point.lerp(b.pos,.5);
    V.point.y+=flying?.045:this.phase==='feed'?.13:.185;
    V.radius=flying?.84:this.phase==='feed'?.38:.34;
    V.label=({play:'A dance on the bough',preen:t<2?'Preening':'Preening together',
      meal:'Cracking a gumnut',chase:'Chasing over the lawn',feed:'Feeding in turns',
      home:'Returning to the bough',flee:'A sudden alarm',shelter:'Sheltering together'})[this.phase];
    facing(V.direction,a.yaw);
    if(this.dialogue?.active)V.label='On the bough';
    else if(this.phase==='twig')this.twigs.frame(V,t,this.g.rig?.reduced);
    else if(this.phase==='meal')this.pods.frame(V,t,this.g.rig?.reduced);
    if(!flying && this.phase==='feed'){
      // Start wide on both sentries, move in for a bite and ease back out.
      const close=this.g.rig?.reduced ? 0 : pulse(t,2.5,4.25,8.9,10.65);
      V.point.lerp(this.target.copy(b.pos).setY(b.pos.y+.13),.5*(1-close));
      V.radius=(.53*d+.25)*(1-close)+.32*close;
      const axis=this.target.subVectors(b.pos,a.pos);
      const side=axis.z*V.direction.x-axis.x*V.direction.z>0 ? 1 : -1;
      V.direction.set(axis.z*side,.3*d,-axis.x*side).normalize();
      V.direction.applyAxisAngle(this.g.scene.up,.66*close);
    }
    if(flying && d>.4){
      // Look back along the chase. A slight offset separates the wingbeats
      // in projection even when the pair is flying in single file.
      const follow=rise(d,.45,2)*(1-rise(d,8,14));
      const axis=this.target.subVectors(a.pos,b.pos).normalize();
      axis.y=.16;
      axis.applyAxisAngle(this.g.scene.up,.19);
      V.direction.lerp(axis,follow);
      V.radius+=follow*(.17+.063*d);
      V.point.lerp(b.pos,.14*follow);
    }
    this.focus=V.point.distanceTo(this.g.animal.pos)<115 ? V : null;
  }
  update(dt) {
    if(!(dt>0))return;
    if(!this.phase){
      this.delay-=dt;
      if(this.delay<=0)this.start();
      if(!this.phase)return;
    }
    const [a,b]=this.actors,g=this.g;
    const range=min(a.pos.distanceTo(g.animal.pos),b.pos.distanceTo(g.animal.pos));
    if(range>160){this.clear();this.delay=2;return;}
    this.acc+=dt;
    if(this.acc<(range>60?1/12:1/40)-1e-6)return;
    dt=min(.12,this.acc);this.acc=0;
    const cue=this.canRespond() && g.communication?.cueFor(this.view);
    if(!cue)this.elapsed+=dt;
    if((this.scan-=dt)<=0){this.scan=.24;this.decide(!!cue);}
    if(cue && this.canRespond()) {
      this.dialogue??=new BirdDialogue(this);
      this.dialogue.play(cue,dt);
      this.frame();
      return;
    }
    this.dialogue?.end();
    const t=this.elapsed,phase=this.phase;
    const travel=phase==='home'||phase==='flee'||phase==='chase';
    if(travel){
      const targets=phase==='chase'?this.patch.targets:this.home;
      const aloft=air(a);
      const lead=this.motors[0].go(dt,targets[0]);
      if(aloft && lead && a.state==='perch' && range<55)
        g.leafFx?.burst(a.pos,3,g.env.H(a.pos.x,a.pos.z));
      // The second bird waits for the first bird's wings to clear. On the
      // outward chase it aims at its companion, then peels off to feed.
      let second=false;
      if(t>(phase==='flee'?.19:.52)){
        if(phase==='chase' && b.state==='fly' && a.state==='fly' && t<3.5 &&
            a.pos.distanceTo(targets[0].pos)>19){
          const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z;
          const delta=Math.atan2(-dx,-dz)-b.yaw;
          const input=this.motors[1].input;
          input.x=-Math.atan2(sin(delta),cos(delta))*2;
          input.y=(a.pos.y+.9-b.pos.y)*.24;
          input.flap=hypot(dx,dz)>4;
          b.update(dt,input,{assist:true});b.animate(dt,false);b.events.length=0;
        }else second=this.motors[1].go(dt,targets[1]);
      }else b.animate(dt,false);
      if(lead&&second){
        this.set(phase==='chase'?'feed':'play');
      }
    }else{
      const reduced=!!g.rig?.reduced;
      if(phase==='play')socialPose(a,b,'play',t/4.75,reduced);
      if(phase==='shelter')socialPose(a,b,'rest',(t%7)/7,reduced);
      if(phase==='preen' && t<2)socialPose(a,b,'groom',t/2,reduced);
      else if(phase==='preen'){clearSocialPose(a);clearSocialPose(b);}
      for(const [i,o] of this.actors.entries()){
        if(phase==='meal') {
          this.pods.prepare(i,t);
        }else if(phase==='feed') {
          o.model.foodKind='lawn';
          o.feedAnim=pulse((t+i*1.95)%3.9,.08,.56,1.25,1.78);
        }
        this.motors[i].go(dt,null);
        if(phase==='feed')this.pluck(i,(t+i*1.95)%3.9);
      }
      if(phase==='twig')this.twigs.play(t,reduced);
      if(phase==='meal')this.pods.finish(t,dt,reduced);
      if(phase==='preen')this.preen(t);
    }
    this.frame();
  }
}

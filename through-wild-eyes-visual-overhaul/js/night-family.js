// One adult throughout the flight. The young fox is the player's existing
// animal. Neither the growth controller nor Free Roam's nursery is involved.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { flyingFox } from './models/painted-flying-fox.js?v=4830a810e6';
import { wildlifeMesh } from './models/coat.js?v=4830a810e6';
import { CAMP } from './ambient.js?v=4830a810e6';
import { barkSupport } from './ronin-wildlife/contact.js?v=4830a810e6';

const {sin, cos, PI, abs, min, max, atan2, hypot} = Math;
const {smoothstep, clamp} = T.MathUtils;
const V = T.Vector3;
const arc = a => atan2(sin(a),cos(a));
const pulse = (t,a,b,c) => smoothstep(t,a,b)*(1-smoothstep(t,b,c));

// Try a second pair of claws on this limb before considering adjacent
// branches. A missing underside is a gap, never a perch in empty space.
function neighbour(g, home, yaw) {
  const actor = {env:g.env,state:'hang',species:g.animal.species};
  function seat(site,along) {
    if (g.env.branches.closed?.has(site.tree)) return;
    const facing = site.yaw + (cos(site.yaw-yaw)<0 ? PI : 0);
    const contact = barkSupport(Object.assign(actor,{site,along,yaw:facing}));
    if (!contact?.trace || abs(contact.slope)>.74) return;
    for (const x of [-contact.width, contact.width]) {
      const pad=contact.pad(x);
      if (!pad || contact.trace(x,pad.depth)===null) return;
    }
    const pos=site.bottom.clone().addScaledVector(site.dir,along+contact.seat);
    return {site,pos,contact,yaw:facing};
  }
  for (const length of [.32,.27,.24,.39,.46]) {
    for (const sign of [1,-1]) {
      const grip=seat(home,length*sign);
      if (grip && grip.pos.distanceTo(home.bottom)>.215) return grip;
    }
  }
  const near = g.camp.sites.filter(s => s.id!==home.id && s.r>=.012 &&
    s.bottom.distanceTo(home.bottom)<2.1 && s.bottom.distanceTo(home.bottom)>.31);
  const cost = s => s.bottom.distanceTo(home.bottom)+abs(s.bottom.y-home.bottom.y);
  for (const site of near.sort((a,b)=>cost(a)-cost(b))) {
    const grip=seat(site,0);
    if (grip) return grip;
  }
}

// A slightly delayed response in the youngster's ears, jaw and wrists.
// Replay the existing wing deformer and keep both claws on the same bark.
function greeting(model, target, t, young, reduced) {
  if (!model.captureBend || !model.root.visible || t<0 || t>1.87) return;
  const face = model.head, p=model.root.position;
  const yaw = model.root.rotation.y + model.spine.rotation.y;
  const side = Math.sign((target.x-p.x)*cos(yaw) - (target.z-p.z)*sin(yaw));
  const attention = pulse(t,0,.36,1.87);
  // Two short openings followed by the sustained third note in Voices.kin.
  const voice = max(pulse(t,0,.055,.138),pulse(t,.15,.21,.29),pulse(t,.43,.56,.78));
  const spread = pulse(t,.14,.61,1.46)*(young?.49:.78)*(reduced?.55:1);
  const bend = model.captureBend();
  bend[14] += (side*.92-bend[14])*attention;
  bend[15] = max(bend[15],voice*(young?.66:.96));
  if (spread>.001) bend[10] = 1+spread;
  model.showBend(bend,model.captureClaws());
  // The muzzle of a suspended bat points down local Y before the turn.
  face.rotation.reorder('ZXY');
  face.rotation.z += (side*.83-face.rotation.z)*attention;
  const rise = clamp((target.y-p.y)*1.9,-.26,.26);
  face.rotation.x += (-1.54-rise-.18*voice-face.rotation.x)*attention;
}

// Replace a handful of real background sleepers as they release. One
// instanced draw shares the camp's silhouette, shader and wing clock.
class Departure {
  constructor(g) {
    const {camp,animal:a} = g;
    this.camp=camp;
    this.gone=new Set();
    this.members=[];
    const q=new V();
    for(let i=0;i<camp.N;i++){
      const pos=camp.detail.sleeper(i,new V());
      q.copy(pos).sub(a.pos);
      const depth=-sin(a.yaw)*q.x-cos(a.yaw)*q.z;
      if (depth<3 || depth>40 || abs(q.y)>12) continue;
      const across=cos(a.yaw)*q.x-sin(a.yaw)*q.z;
      this.members.push({i,pos,cost:abs(across)+1.2*abs(q.y)+.28*depth});
    }
    this.members.sort((a,b)=>a.cost-b.cost);
    this.members.length=min(8,this.members.length);
    if(!this.members.length) return;
    const {geometry,material}=camp.flyM;
    this.mesh=new T.InstancedMesh(geometry,material,this.members.length);
    this.mesh.name='Leaving the roost';
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.frame=new T.Object3D();
    g.scene.add(this.mesh);
  }
  update(dt,age,lead,yaw,split) {
    if(!this.mesh) return;
    const {mesh,frame}=this;
    let count=0;
    for(const [j,b] of this.members.entries()) {
      const t=age-.09-.38*Math.floor(j/3)-.047*(j%3);
      if(t<=0) continue;
      const side=j%2 ? 1 : -1;
      this.gone.add(b.i);
      const turn=yaw+side*min(1,split*.15);
      const spread=side*(2.1+j*.7+sin(age*.85+j)*.79+min(40,split*4));
      const ahead=4+j*2.7+1.9*cos(age*.61+j);
      const w=smoothstep(t,.11,.85);
      frame.position.set(lead.x+cos(turn)*spread-sin(turn)*ahead,
        lead.y+1+j*.52+.52*sin(age+j),lead.z-sin(turn)*spread-cos(turn)*ahead);
      frame.position.sub(b.pos).multiplyScalar(1-Math.exp(-dt*1.55*w)).clampLength(0,19*dt);
      b.pos.add(frame.position);
      b.pos.y-=(1-w)*dt*2.7;
      frame.position.copy(b.pos);
      frame.rotation.set(0,turn+PI,side*.19*sin(t*.84+j),'YXZ');
      frame.scale.set(1.16*smoothstep(t,0,.4),1,1.08);
      frame.updateMatrix();
      mesh.setMatrixAt(count++,frame.matrix);
    }
    mesh.visible=!!count;
    mesh.count=count;
    mesh.instanceMatrix.needsUpdate=true;
  }
  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
  }
}

export class NightFamily {
  constructor(g,dusk) {
    this.g=g;
    this.dusk=dusk;
    const a=this.player=g.animal;
    const root=this.root=new T.Group();
    root.name='A Night to Remember';
    const coat=wildlifeMesh(g.scene).material;
    root.userData.coat=coat.clone();
    root.userData.coat.uniforms={...coat.uniforms,moonRim:{value:.42}};
    const m=this.mother=flyingFox(root,false,false,g.presetName==='high');
    m.root.name='Mother';
    g.scene.add(root);
    this.size=a.model.head?.scale.clone();
    if(a.model.captureBend) a.model.head.scale.multiply(new V(1.08,1.07,.96));
    this.flight=new Departure(g);
    this.velocity=new V();
    this.goal=new V();
    this.time=this.airtime=this.split=0;
    this.yaw=a.yaw;
    this.hold(dusk.home,a.yaw);
    this.update(0,'leave',0,null);
  }
  get source() {
    return this.mother.root.position;
  }
  reserve() {
    const grips=this.grip ? [this.site.bottom,this.grip.pos] : null;
    this.g.camp.detail?.reserve(grips,this.flight.gone);
    this.departed=this.flight.gone.size;
  }
  hold(site,yaw) {
    this.site=site;
    this.grip=neighbour(this.g,site,yaw);
    this.reserve();
    this.source.copy(this.grip?.pos || site.bottom);
    if(this.grip) this.mother.root.rotation.y=this.grip.yaw;
  }
  // Move with a damped, speed-limited velocity towards a point ahead of
  // the pilot. When they stop to feed, circle above the tree instead.
  fly(dt,beat,reply) {
    const {g,player:a,velocity:v,goal,source:p,mother:m}=this;
    this.airtime+=dt;
    const t=this.airtime;
    const branch=a.state!=='fly';
    if(!this.split && (beat==='city' || beat==='home' ||
      (beat==='bend' && this.dusk.outbound.length<=(this.dusk.wide?10:7)))) {
      this.split=.001;
      // Aim for a crown on the inside bank. Both cuts through the bend
      // use the actual tree line, even if the player turns away early.
      const x=p.x-48*sin(this.yaw)-40*cos(this.yaw);
      const z=p.z-48*cos(this.yaw)+40*sin(this.yaw);
      let best=Infinity;
      this.breakYaw=this.yaw+1;
      this.height=g.env.H(x,z)+14;
      for (const i of g.env.branches.treesNear(x,z,36)) {
        const tree=g.env.trees[i], score=hypot(tree.x-x,tree.z-z);
        if (score>=best) continue;
        best=score;
        this.breakYaw=atan2(p.x-tree.x,p.z-tree.z)-.08;
        this.height=tree.y+12*tree.s;
      }
    }
    if(this.split) {
      this.split+=dt;
      // Bank away on the inside of the bend. After passing out of sight,
      // the same adult is waiting at the roost when the player comes back.
      const turn=this.breakYaw+smoothstep(this.split,3,6)*.84;
      goal.set(-sin(turn)*16,clamp((this.height-p.y)*.63,-4,3),-cos(turn)*16);
    } else {
      const angle=branch ? t*.68 : a.yaw, side=this.side;
      const lead=branch ? 10 : 3.8+sin(t*.81);
      const across=side*(2+.44*sin(t*1.57));
      goal.set(a.pos.x-sin(angle)*lead+cos(angle)*across,
        a.pos.y+(branch?8:1.23)+.46*cos(t*1.88),a.pos.z-cos(angle)*lead-sin(angle)*across);
      goal.sub(p).multiplyScalar(2.4);
      if (!branch) {
        goal.x-=sin(a.yaw)*a.speed;
        goal.z-=cos(a.yaw)*a.speed;
        goal.y+=a.vy;
      }
      goal.clampLength(0,21);
    }
    const lift=smoothstep(t,.16,.52);
    if (t<.52) {
      goal.multiplyScalar(lift);
      goal.y-=3.4*(1-lift);
    }
    v.lerp(goal,1-Math.exp(-dt*5.9));
    p.addScaledVector(v,dt);
    p.y=max(p.y,g.env.floor(p.x,p.z)+2,g.env.roofAt(p.x,p.z)+1.5);
    // At release there is only vertical velocity. Let the feet drop
    // before banking, instead of steering toward atan2(-0,-0).
    const horizontal=hypot(v.x,v.z);
    const turn=arc(atan2(-v.x,-v.z)-this.yaw)*smoothstep(horizontal,.08,2.3);
    this.yaw+=clamp(turn,-dt*3.6,dt*3.6);
    m.root.rotation.y=this.yaw;
    const d=p.distanceTo(a.pos);
    const gone=this.split && d>85;
    if (gone) {
      if (this.flight.mesh) this.flight.mesh.visible=false;
      this.returned=true;
      this.flight.gone.clear();
      this.hold(this.dusk.home,this.dusk.home.yaw);
      m.root.visible=false;
      return;
    }
    this.flight.update(dt,t,p,this.yaw,this.split);
    if(this.departed!==this.flight.gone.size) this.reserve();
    m.root.visible=d<85;
    if(!m.root.visible) return;
    // Move the root each step. Far wings can update less often than a
    // nearby face. Accumulate real elapsed time to preserve beat phase.
    this.wingTime=(this.wingTime||0)+dt;
    if (d>3 && this.wingTime<(d>12 ? 1/15 : 1/30)-1e-6) return;
    m.pose({mode:'fly',dt:this.wingTime,time:this.time,speed:v.length(),flapping:!this.split || v.y>0,
      pitch:atan2(v.y,max(3,horizontal))*.54,roll:clamp(turn,-.58,.58),call:+(reply>1.48)});
    this.wingTime=0;
    m.head.rotation.y+=this.side*.73*pulse(t,.3,.66,1.58);
  }
  update(dt,beat,reply=0,ending=null) {
    const {g,player:a,mother:m}=this;
    this.time+=dt;
    if(!this.launched && (a.state==='fly' || this.grip && a.pos.distanceTo(this.source)<.195)) {
      this.launched=true;
      this.side=cos(a.yaw)*(this.source.x-a.pos.x)-sin(a.yaw)*(this.source.z-a.pos.z)<0?-1:1;
      this.yaw=this.grip?.yaw ?? a.yaw;
      this.velocity.set(0,-2.7,0);
    }
    this.paired=a.nightPair=false;
    if(a.familyView===this.source) { a.familyView=null; a.visitFrame=false; }
    if(this.launched && !this.returned) {
      this.fly(dt,beat,reply);
      return;
    }
    // An alternate camp landing can be many trees from the original
    // perch. Choose the actual grip during approach, before the close-up.
    const site=a.state==='approach' ? a.approachTarget?.site : a.site;
    if(this.returned && beat==='home' && site && site.id!==this.site.id &&
       hypot(site.bottom.x-CAMP.x,site.bottom.z-CAMP.z)<CAMP.r &&
       (ending!=null || a.state==='approach')) this.hold(site,site.yaw);
    const d=a.pos.distanceTo(this.source);
    m.root.visible=!!this.grip && d<42;
    if(!m.root.visible) return;
    if(a.state==='hang' && d<2.2 && !a.hop && !a.feedT) {
      this.paired=a.nightPair=a.visitFrame=true;
      a.familyView=this.source;
    }
    const t=reply>0 ? 2-reply : -1, reduced=!!g.rig?.reduced;
    m.pose({mode:'hang',dt,time:this.time,contact:this.grip.contact,reduced,look:.16});
    greeting(m,a.pos,t,false,reduced);
    if(this.paired && g.rig?.mode!=='first') greeting(a.model,this.source,t-.49,true,reduced);
  }
  dispose() {
    const a=this.player;
    if(this.size) a.model.head.scale.copy(this.size);
    if(a.familyView===this.source) { a.familyView=null; a.visitFrame=false; }
    a.nightPair=false;
    this.g.camp.detail?.reserve();
    this.flight.dispose();
    this.root.removeFromParent();
    this.root.traverse(o=>o.geometry?.dispose());
    this.root.userData.coat.dispose();
  }
}

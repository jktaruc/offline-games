// Instinct cues are observations of the active simulation. No cue owns a
// route, changes the player's heading, stores an animal or takes a portion.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {SENSE} from './senses.js?v=a9fa3c7d43';
import {manual,supported,distance} from './wild-memory.js?v=a9fa3c7d43';
import {usableFood} from './wild-goals.js?v=a9fa3c7d43';
import {disturbance} from './wild-scout.js?v=a9fa3c7d43';
import {avoidLawn,damaged} from './wild-ecosystem.js?v=a9fa3c7d43';

const active=g=>manual(g) && supported(g.animal?.species.id) && !g.pair?.company?.rescue;
const bird=g=>g.animal.species.id==='cockatoo';
const quiet=g=>!!g.save.settings.reduced;
const visiting=g=>g.park?.tracking?.kind==='family' && g.park.close;
const perched=a=>a.state==='ground'||a.state==='perch';
const point=p=>({x:p.x,y:p.y||0,z:p.z});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const side=(a,p)=>((p.x-a.pos.x)*Math.cos(a.yaw)-(p.z-a.pos.z)*Math.sin(a.yaw))/Math.max(.1,distance(a.pos,p));
const forward=(a,p)=>((a.pos.x-p.x)*Math.sin(a.yaw)+(a.pos.z-p.z)*Math.cos(a.yaw))/Math.max(.1,distance(a.pos,p));
const reach=g=>SENSE[g.animal.species.id].range*(g.skill?.sense||1);
const sourceOpen=(g,n)=>n.uses>0 && !n.dormant && !g.eco.closed?.has(n.tree) && !disturbance(g,n) &&
  (n.kind==='lawn'?!avoidLawn(g,n):!damaged(g,n));

function windAt(g) {
  const {x,z}=g.env.wind, speed=Math.hypot(x,z);
  return speed<.06 ? {x:0,z:0,speed:0} : {x:x/speed,z:z/speed,speed};
}

// Smell is strongest downwind. A crosswind can still reveal a far tree
// when the player actively sniffs. A passive whiff needs a real intersection
// with the widening plume, including its height above the crown.
function scent(g,passive) {
  const air=windAt(g),a=g.animal,p=a.pos,range=reach(g);
  let best=null,score=-Infinity;
  for(const n of g.res.scented||g.res.nodes) {
    if(n.kind!=='blossom' && n.kind!=='fig')continue;
    const dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz);
    if(d>range || !sourceOpen(g,n))continue;
    const along=air.x*dx+air.z*dz,across=Math.abs(air.z*dx-air.x*dz);
    if(passive && (along<3 || along>lengthOf(air) || across>n.r+along*.14 ||
      Math.abs(p.y-(n.y+n.r))>10+along*.12))continue;
    const affinity=along/Math.max(1,d);
    const rank=affinity*Math.min(.8,air.speed*.45)+.35*forward(a,n)+
      .22*n.uses/n.max+(n.kind==='blossom'?.4:0)-d/range+
      (g.growth?.meal===n || g.pair?.company?.trip?.meal===n ? 3 : 0);
    if(rank>score && usableFood(g,n)) {best=n;score=rank;}
  }
  return best;
}
const lengthOf=air=>Math.min(132,22+air.speed*33);

// One camera-facing batch, sharing the existing glow texture. Three airy
// strands drift out of the flowering crown. Light falls away with distance
// from the source. The bearing always points back towards food.
class ScentPlume {
  constructor(g) {
    this.g=g;
    this.steps=g.presetName==='low'?18:30;
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,
      map:g.res.glow?.material.map||null,blending:T.AdditiveBlending});
    const mesh=this.mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,this.steps*3);
    mesh.name='Windborne scent';
    mesh.visible=mesh.frustumCulled=false;
    mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.p=new T.Vector3();this.s=new T.Vector3();this.m=new T.Matrix4();this.c=new T.Color();
    g.scene.add(mesh);
  }
  draw(n,drift,fade) {
    const {g,mesh,steps,p,s,m,c}=this;
    const air=windAt(g),span=lengthOf(air),time=quiet(g)?0:drift;
    const scale=n.uses/n.max, camera=g.camera;
    // Reduced motion retains the direction of drift in a stationary pattern.
    const length=air.speed?(quiet(g)?46:span):0;
    let count=0;
    for(let j=0;j<3;j++)for(let i=0;i<steps;i++) {
      const u=((i+.5+j*.37)/steps+time*.036)%1;
      const phase=i*2.4+j*1.71;
      const far=length*u;
      const curl=phase+time*.7;
      const off=Math.sin(u*9+j*.8+time*.33)*(1+u*2.4)+Math.cos(curl)*(.5+u*3);
      const along=far+Math.cos(curl)*n.r*.43;
      const x=air.speed?air.x:1,z=air.speed?air.z:0;
      p.set(n.x+x*along-z*off,n.y+n.r*.7+1.3+3.8*(1-Math.exp(-far*.12))+
        Math.sin(curl)*(1+u*2)+Math.sin(u*8+time*.27),n.z+z*along+x*off);
      const eye=p.distanceTo(camera.position);
      if(eye<.9)continue;
      const k=(1-u*u)*(.72+.27*Math.sin(curl));
      const size=clamp(eye*.022,.07,4.8)*(.5+k);
      s.set(size,size,1);
      m.compose(p,camera.quaternion,s);
      mesh.setMatrixAt(count,m);
      c.setRGB(1,n.kind==='blossom'?.61:.32,.12).multiplyScalar(k*(.56+.44*scale));
      mesh.setColorAt(count++,c);
    }
    mesh.count=count;
    mesh.visible=count>0;
    mesh.material.opacity=fade*(air.speed?.88:.34);
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.material.map=g.res.glow?.material.map||null;
  }
}

// The flock's existing flight-distance rules still decide when to flee.
// A lookout notices movement earlier. Nearby birds relay the alarm in
// sequence, starting with the bird closest to the disturbance.
const warnings={cat:'Cat',raptor:'Raptor',dog:'Dog',crew:'Tree work',crowd:'Crowd',person:'Footsteps'};
function lookout(g) {
  let first=null,score=-Infinity;
  for(const a of g.flock.birds){
    if(a.parked||!perched(a)||distance(a.pos,g.animal.pos)>116)continue;
    for(const t of g.eco.threats){
      const r=t.kind==='dog'?42:t.kind==='crew'?t.r+16:
        a.state==='ground'?(t.kind==='crowd'?17:12):0;
      if(!r || !warnings[t.kind])continue;
      const d=distance(a.pos,t);
      if(d>=r)continue;
      const rank=(t.kind==='dog'?3:t.kind==='crew'?2:1)-d/r;
      if(rank>score){first={a,t};score=rank;}
    }
  }
  return first;
}

function foraging(g) {
  const a=g.animal,range=reach(g),half=Math.cos(SENSE.cockatoo.fov/2);
  let best=null,score=-Infinity;
  for(const n of g.res.nodes) {
    if(n.kind!=='lawn')continue;
    const d=distance(a.pos,n),f=forward(a,n);
    if(d>range||f<half||!sourceOpen(g,n))continue;
    const feeding=g.flock.birds.some(b=>!b.parked && b.state==='ground' &&
      b.brain.foraging && distance(b.pos,n)<n.r);
    const rank=(feeding?2:0)+n.uses/n.max+.35*f-d/range+(g.growth?.meal===n?3:0);
    if(rank>score && usableFood(g,n)){
      best={n,text:feeding?'Flock feeding':n.uses>2?'Thick grass seed':'Some seed left'};
      score=rank;
    }
  }
  return best;
}

export class WildInstincts {
  constructor(g) {this.g=g;this.reset();}
  reset() {
    this.clearRelay();
    if(this.plume)this.plume.mesh.visible=false;
    this.signal=this.node=null;this.left=this.scan=this.drift=0;
    this.barks=new WeakMap();
    this.alarmTime=this.soundTime=this.whiffTime=0;
    this.seen=new WeakMap();this.sample=0;
  }
  clearRelay() {
    for(const r of this.relay||[])r.a.crestAlarm=0;
    this.relay=[];
  }
  cue() {return active(this.g)?this.signal:null;}
  crest() {
    const signal=this.cue();
    if(!signal || !bird(this.g))return 0;
    return (signal.kind==='alarm'?1:signal.kind==='food'?.25:.52)*
      Math.min(1,this.left*2)*(quiet(this.g)?.55:1);
  }
  ear() {
    const signal=this.cue();
    if(!signal?.point || bird(this.g))return 0;
    return side(this.g.animal,signal.point)*Math.min(1,this.left*2)*(quiet(this.g)?.45:.9);
  }
  show(kind,text,p,seconds,node=null) {
    this.signal={kind,text,point:p && point(p)};
    this.node=node;
    this.left=seconds;
    return this.signal;
  }
  trail(n,seconds) {
    const air=windAt(this.g),p=this.g.animal.pos;
    const along=(p.x-n.x)*air.x+(p.z-n.z)*air.z;
    const label=n.kind==='blossom'?'Blossom':'Figs';
    const wind=!air.speed?'still air':along>distance(p,n)*.65?'upwind':'faint scent';
    this.whiffTime=seconds+12;
    return this.show('scent',label+' · '+wind,n,seconds,n);
  }
  alarm({a,t}) {
    const g=this.g;
    this.clearRelay();
    const flock=g.flock.birds.filter(b=>!b.parked && perched(b) && distance(b.pos,a.pos)<=51);
    for(const b of flock)this.relay.push({a:b,age:-distance(b.pos,a.pos)/53,answered:b===a});
    if(!(this.alarmTime>0) && !(a.call>0)){
      a.call=quiet(g)?.4:.75;
      const gain=.15+.34*Math.max(0,1-distance(a.pos,g.animal.pos)/116);
      g.voices?.screech?.(side(g.animal,a.pos)*.8,gain);
    }
    this.alarmTime=14;
    return this.show('alarm',warnings[t.kind]+' · flock alarm',t,4.5);
  }
  react(dt) {
    for(let i=this.relay.length-1;i>=0;i--){
      const r=this.relay[i],b=r.a,t=r.age+=dt;
      if(t>=2 || !perched(b) || b.parked){
        b.crestAlarm=0;this.relay.splice(i,1);continue;
      }
      if(t<0)continue;
      const k=Math.min(1,t*6,(2-t)*1.5)*(quiet(this.g)?.55:1);
      b.crestAlarm=k;
      // The low-detail flock rig drives its crest on its normal call timer.
      // Only the lookout gets a sound. Other crests fan out behind it.
      if(!r.answered){
        b.call=Math.max(b.call,quiet(this.g)?.3:.6);
        r.answered=true;
      }
      // Only the rig's gaze is used. lookYaw would alter takeoff direction.
      if(!b.feedAnim && this.signal?.kind==='alarm')
        b.gaze=(b.gaze||0)+(-side(b,this.signal.point)- (b.gaze||0))*(1-Math.exp(-9*dt*k));
    }
  }
  sense() {
    const g=this.g;
    if(!active(g))return null;
    const guest=visiting(g);
    if(guest){
      if(this.signal?.kind==='alarm')return this.signal;
      // The same sense button recognises a family at close range.
      // Leave the greeting, audio and its progress to the visitor system.
      return this.show('movement',guest.name+' nearby',guest.pos,2.5);
    }
    if(!bird(g)){
      const n=scent(g,false);
      if(n)return this.trail(n,7);
    } else {
      const danger=lookout(g);
      if(danger && this.alarmTime<=0)return this.alarm(danger);
      const safe=foraging(g);
      if(safe)return this.show('food',danger?'Quieter lawn':safe.text,safe.n,6,safe.n);
      if(danger)return this.alarm(danger);
    }
    return this.listen(true) || this.show('movement',bird(g)?'Try another view':'No fresh scent',null,2.5);
  }
  // Listen to the actual actor. Never start a quest, make a family
  // member answer, or report a takeoff on the first observation.
  listen(explicit=false) {
    const g=this.g,a=g.animal;
    let nearest=Infinity,sound=null;
    this.sample++;
    const observe=(b,name)=>{
      if(!b || b.parked || !b.pos)return;
      const old=this.seen.get(b);
      this.seen.set(b,{state:b.state,sample:this.sample});
      const d=distance(a.pos,b.pos);
      if(d>145 || d<.9)return;
      const calls=b.call>0;
      const moved=old?.sample===this.sample-1 && old.state!=='fly' && b.state==='fly';
      if(!calls && !moved && !(explicit && b.state==='fly'))return;
      if(sound && (sound.calls && !calls || sound.calls===calls && d>=nearest))return;
      nearest=d;
      sound={calls,p:b.pos,name};
    };
    for(const v of g.park?.visitors?.nearby?.()||[])observe(v.actor,v.name);
    for(const b of g.flock.birds)observe(b,'Cockatoo');
    if(sound){
      this.soundTime=10;
      return this.show(sound.calls?'call':'movement',sound.name+(sound.calls?' calling':' in flight'),sound.p,3.4);
    }
    return null;
  }
  // Dogs already have sound and caption effects. React only to the onset
  // of a bark, never to an idle dog or a timer left over from a chase.
  heardBark() {
    const g=this.g;
    for(const d of g.eco.humans?.dogs||[]) {
      const old=this.barks.get(d)||0;
      this.barks.set(d,d.chase?d.bark:0);
      if(d.chase && d.bark>old && distance(d.dpos,g.animal.pos)<70) {
        this.soundTime=7;
        return this.show('alarm','Dog barking',d.dpos,3);
      }
    }
    return null;
  }
  update(dt) {
    const g=this.g;
    if(!active(g)){
      if(!g.paused && (this.signal || this.relay.length))this.reset();
      return;
    }
    const guest=visiting(g);
    if(guest && this.node)this.signal=this.node=null;
    this.alarmTime-=dt;this.whiffTime-=dt;this.soundTime-=dt;
    if(this.signal && (this.left-=dt)<=0)this.signal=this.node=null;
    if(this.node && (this.node.dormant || this.node.uses<=0 || g.eco.closed?.has(this.node.tree)))
      this.signal=this.node=null;
    if(this.signal?.kind==='scent' && !quiet(g)){
      const wind=g.env.wind;
      this.drift+=dt*(1+.44*Math.min(6,Math.hypot(wind.x,wind.z)));
    }
    if(this.relay.length)this.react(dt);
    if((this.scan-=dt)>0)return;
    this.scan=.28;
    if(this.node && (!g.res.nodes.includes(this.node)||!sourceOpen(g,this.node)))this.signal=this.node=null;
    if(bird(g) && this.alarmTime<=0){
      const danger=lookout(g);
      if(danger){this.alarm(danger);return;}
    }
    if(this.signal || g.growth?.active || g.pair?.company?.trip || g.pair?.company?.scout?.away){
      this.sample++;
      return;
    }
    if(this.soundTime<=0 && (this.heardBark()||this.listen()))return;
    if(this.soundTime>0)this.sample++;
    if(!guest && !bird(g) && this.whiffTime<=0) {
      const n=scent(g,true);
      if(n)this.trail(n,3.6);
    }
  }
  draw() {
    if(this.cue()?.kind!=='scent' || !this.node || !this.g.camera) {
      if(this.plume)this.plume.mesh.visible=false;
      return;
    }
    this.plume ||= new ScentPlume(this.g);
    this.plume.draw(this.node,this.drift,Math.min(1,this.left*1.6));
  }
}

// A predator makes a single pass. It commits to the original line of flight,
// so a bank, a drop under cover or a takeoff can genuinely beat it.
import {inRange} from './wild-goals.js?v=3241e1914b';
import {distance} from './wild-memory.js?v=3241e1914b';
import {createHunter} from './wild-hunters.js?v=3241e1914b';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const height=(e,p)=>p.y-(e.overWater(p.x,p.z)?e.waterLevel:e.floor(p.x,p.z));
const ahead=(p,yaw,d,right=0)=>({
  x:p.x-Math.sin(yaw)*d+Math.cos(yaw)*right,
  z:p.z-Math.cos(yaw)*d-Math.sin(yaw)*right
});

function clearGrass(g,p) {
  const E=g.env;
  if(!inRange(g,p)||E.overWater(p.x,p.z)||E.roofAt(p.x,p.z)>-Infinity ||
     E.branches.treesNear(p.x,p.z,1.15).length)return false;
  const test={x:p.x,z:p.z};
  E.col?.resolve(test,.25);
  return distance(test,p)<.02;
}
function entry(g,p,yaw,far) {
  for(let d=0;d<=far;d+=.8) {
    const q=ahead(p,yaw,d);
    if(!clearGrass(g,q) || g.eco.threats?.some(t=>distance(t,q)<6))return false;
  }
  return true;
}

// Both practice actions explicitly choose a safe start. Normal encounters
// never reposition the player or change the camera.
export function practiceStart(g,kind) {
  const a=g.animal,E=g.env;
  const lawns=g.res.nodes.filter(n=>n.kind==='lawn')
    .sort((u,v)=>distance(u,a.pos)-distance(v,a.pos));
  for(const n of lawns) {
    if(!clearGrass(g,n))continue;
    const y=E.floor(n.x,n.z);
    for(let i=0;i<12;i++){
      const yaw=Math.atan2(n.x-E.center.x,n.z-E.center.z)+i*Math.PI/6;
      if(!entry(g,n,yaw,9))continue;
      if(kind==='cat' && !entry(g,n,yaw+Math.PI,2))continue;
      if(kind==='raptor'){
        let peak=y;
        for(let d=5;d<=100;d+=5){
          const q=ahead(n,yaw,d);
          peak=Math.max(peak,E.floor(q.x,q.z));
        }
        if(peak>y+10 || !inRange(g,ahead(n,yaw,108)))continue;
        return {x:n.x,z:n.z,y:peak+25,yaw};
      }
      return {x:n.x,z:n.z,y,yaw};
    }
  }
  return null;
}

export function beginPractice(g,p,kind) {
  const a=g.animal;
  a.placeOnGround(p.x,p.z,p.yaw);
  a.approach=a.approachTarget=a.hop=null;
  a.windup=a.feedT=a.feedAnim=a.call=a.roll=a.pitch=a.boost=a.flare=a.flip=a.hold=a.dropTime=a.lookYaw=a.inLeaves=0;
  a.events.length=0;a.flapping=false;a.flight.wing?.reset();
  if(kind==='raptor'){
    a.enter('fly');a.pos.y=p.y;a.speed=a.F.glide;
  }
  g.target=g.food=g.feeding=g.lastTreeView=null;
  g.hud.showMarks([],0);
  a.animate(.01,false);
  g.rig.set('third');g.rig.pos=null;g.rig.yawOff=0;g.rig.pitch=kind==='cat'?.125:.025;
  g.rig.update(0,a,{lookX:0,lookY:0,zoom:1});
}

function alarm(g,kind,p) {
  const bird=g.animal.species.id==='cockatoo';
  if(bird) {
    const lookout=g.flock.birds.find(b=>!b.parked && ['perch','ground'].includes(b.state) &&
      distance(b.pos,g.animal.pos)<48);
    if(lookout)g.instincts?.alarm({a:lookout,t:{kind,x:p.x,y:p.y,z:p.z}});
    else g.voices?.screech?.(-.25,.43);
  } else g.voices?.chatter?.(-.2,.6);
}
function scatter(g,origin,radius) {
  for(const b of g.flock.birds){
    if(b.parked || !b.brain || b.state!=='ground' || distance(b.pos,g.animal.pos)>radius)continue;
    b.brain.flush=true;
    b.brain.flushFrom={x:origin.x,z:origin.z,kind:'alarm'};
  }
}

export class Predator {
  constructor(g) {
    this.g=g;this.models={};this.clear();
  }
  clear() {
    if(this.model) {
      const {root,shadow}=this.model;
      root.removeFromParent();shadow.removeFromParent();
    }
    this.model=this.live=null;
  }
  begin(kind,practice=false) {
    const g=this.g,a=g.animal;
    if(this.live || !['cat','raptor'].includes(kind))return false;
    let yaw=a.yaw;
    if(kind==='cat'){
      if(a.state!=='ground' || !clearGrass(g,a.pos))return false;
      const dir=[.18,-.18,0,.52,-.52,1,-1,1.55,-1.55].find(off=>entry(g,a.pos,yaw+off,7));
      if(dir===undefined)return false;
      yaw+=dir;
    } else if(a.state!=='fly'||height(g.env,a.pos)<6)return false;
    const m=this.model=this.models[kind] ||= createHunter(kind,g.presetName==='low');
    g.scene.add(m.root,m.shadow);
    const origin=a.pos.clone(),pos=origin.clone();
    this.live={kind,origin,pos,yaw,age:0,practice,hidden:0,warned:false,exit:0,
      speed:clamp(a.speed,5,16),side:g.animal.species.id==='cockatoo'?1:-1,phase:'warning'};
    const n=this.live;
    if(kind==='cat'){
      Object.assign(pos,ahead(origin,yaw,6.4));
      pos.y=g.env.H(pos.x,pos.z);
      m.root.rotation.y=yaw+Math.PI;
    } else this.raptor(n,0);
    this.paint(n,0);
    alarm(g,kind,pos);
    return true;
  }
  warn() {
    const g=this.g,n=this.live;
    if(!n || n.exit)return false;
    if(n.warned)return true;
    n.warned=true;
    g.animal.call=1;
    if(g.animal.species.id==='cockatoo')g.voices?.screech?.(0,.9);
    else g.voices?.chatter?.(0,.9);
    scatter(g,n.pos,55);
    return true;
  }
  // Broadside pass, rising turn, then a dive on the predicted line. The
  // raptor does not track lateral changes once the warning starts.
  raptor(n,dt) {
    const g=this.g,a=g.animal,t=n.age,E=g.env,v=n.speed;
    const lock=3.55,dive=2.3,finish=lock+dive;
    const u=clamp(t/lock,0,1),f=clamp((t-lock)/dive,0,1);
    const side=n.side;
    let offset=side*(-14+32*Math.sin(u*Math.PI*.5));
    // Cross at eye level before climbing into the attack. On a portrait
    // screen a high first pass can disappear behind the status panel.
    let lead=5.5+10.5*u*u;
    let up=.16+6.14*u*u*u;
    if(t>lock){
      offset=side*18*(1-f*f);
      lead=16*(1-f*f);
      up=6.3*(1-f*f);
      n.phase='dive';
    }
    const q=ahead(n.origin,n.yaw,v*t+lead,offset);
    const over=E.overWater(q.x,q.z);
    const floor=over?E.waterLevel:E.floor(q.x,q.z);
    const h=n.origin.y+up-Math.min(t,finish)*(a.species.id==='cockatoo'?1.12:.7);
    n.pos.set(q.x,Math.max(h,floor+2.1),q.z);
    n.bank=side*(.43*Math.sin(Math.PI*u)-.48*f);
    n.pitch=.15-.4*f;n.dive=f;
    if(!dt)return;
    const dx=a.pos.x-n.origin.x,dz=a.pos.z-n.origin.z;
    const lateral=Math.abs(dx*Math.cos(n.yaw)-dz*Math.sin(n.yaw));
    const covered=g.eco.sheltered(a)||a.inLeaves>.25||a.wildAir?.shelter>.62;
    n.hidden=covered?n.hidden+dt:0;
    if(n.hidden>=.36)return 'cover';
    if(t>1.15 && lateral>5.4)return 'bank';
    if(t>lock && a.pos.y>n.origin.y+4.5)return 'climb';
    if(t>=finish) {
      if(height(E,a.pos)<1 && !covered && lateral<3)return 'close';
      return n.pos.distanceTo(a.pos)<5.4?'close':'miss';
    }
  }
  cat(n,dt) {
    const g=this.g,a=g.animal,p=n.pos;
    const h=height(g.env,a.pos),d=distance(a.pos,p);
    if(h>2.25 || (a.state==='climb' && a.climb.h>2.25))return 'climb';
    if(distance(a.pos,n.origin)>13)return 'miss';
    const pace=n.age<4.6?.57:Math.min(3.8,1+(n.age-4.6)*2.4);
    n.phase=n.age<4.6?'stalk':'rush';
    n.crouch=n.age<4.6?.88:.18;
    if(d<1.25){
      if(h>.75)return 'climb';
      return 'close';
    }
    const k=Math.min(pace*dt,d-.85)/d;
    const q={x:p.x+(a.pos.x-p.x)*k,z:p.z+(a.pos.z-p.z)*k};
    if(!clearGrass(g,q))return 'cover';
    p.set(q.x,g.env.H(q.x,q.z),q.z);
    if(n.age>9)return 'miss';
  }
  paint(n,dt) {
    const g=this.g,E=g.env,{root,shadow}=this.model,p=n.pos,cat=n.kind==='cat';
    const dx=p.x-root.position.x,dz=p.z-root.position.z;
    const speed=dt?Math.hypot(dx,dz)/dt:0;
    if(speed>.001)root.rotation.y=Math.atan2(-dx,-dz);
    root.position.copy(p);
    const level=E.floor(p.x,p.z);
    shadow.visible=!E.overWater(p.x,p.z) && E.roofAt(p.x,p.z)===-Infinity;
    if(shadow.visible) {
      shadow.position.set(p.x,level+.035,p.z);
      shadow.rotation.y=root.rotation.y;
      if(!cat)shadow.scale.setScalar(clamp(1+(p.y-level)*.015,1,1.65));
    }
    this.model.animate(n.age,{speed,bank:n.bank||0,pitch:n.pitch||0,
      dive:n.dive||0,flap:n.exit?1:n.age<2?.12:.56,crouch:n.crouch||0,reduced:!!g.save.settings.reduced});
  }
  update(dt) {
    const n=this.live;if(!n)return;
    n.age+=dt;
    const p=n.pos,cat=n.kind==='cat',g=this.g;
    if(n.exit){
      n.exit+=dt;
      if(n.exit>3.2){this.clear();return;}
      if(cat){
        const q=ahead(p,n.flyAway,2.1*dt);
        if(clearGrass(g,q))p.set(q.x,g.env.H(q.x,q.z),q.z);
      } else {
        const q=ahead(p,n.flyAway,14*dt);
        p.set(q.x,Math.max(p.y+4*dt,g.env.floor(q.x,q.z)+2),q.z);
        n.pitch=.26;n.dive=0;n.bank*=Math.exp(-dt*2);
      }
      this.paint(n,dt);return;
    }
    if(!n.flushed && n.age>.7){
      n.flushed=true;scatter(g,p,24);
    }
    const outcome=cat?this.cat(n,dt):this.raptor(n,dt);
    this.paint(n,dt);
    if(outcome) {
      n.exit=.001;
      n.flyAway=this.model.root.rotation.y+(cat?Math.PI:0);
      return outcome;
    }
  }
}

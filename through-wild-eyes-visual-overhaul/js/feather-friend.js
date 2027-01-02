// Story-local use of the painted family portrait and the same flight,
// approach and branch motors as other followers. No family save state.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Follower } from './companions.js?v=92422ff06f';
import { TwigPlay } from './twig-play.js?v=92422ff06f';
import { branchSampler } from './ronin-wildlife/bark.js?v=92422ff06f';
import { contactFrame } from './ronin-wildlife/contact.js?v=92422ff06f';

const V=T.Vector3;
const {sin,cos,abs,hypot,atan2,PI,min,max}=Math;
const {smoothstep:ease,clamp}=T.MathUtils;
const pulse=(t,a,b,c)=>ease(t,a,b)*(1-ease(t,b,c));
const flying=a=>a.state==='fly'||a.state==='approach';
const wrap=angle=>atan2(sin(angle),cos(angle));

// As in BirdLife, measure both toe pads against the actual connected
// wood. A private site never changes the player's landing or save index.
export function friendGrip(g,site) {
  const {branches:B,trees}=g.env;
  if (!site || site.hollow || B.closed?.has(site.tree)) return null;
  const local=B.local[site.type][site.id%64], dir=site.dir;
  const sample=branchSampler(B.bark[site.type],local,false,trees[site.tree].s,0,1);
  const flat=hypot(dir.x,dir.z);
  if(!sample || flat<.9) return null;
  const busy=p=>g.flock?.birds.some(a=>!a.parked && !flying(a) &&
    a.pos.distanceToSquared(p)<.105);
  if(busy(site.top)) return null;
  for(const x of [.211,-.211,.196,-.196,.23,-.23]) {
    for(const z of [0,.009,-.009,.019,-.019,.03,-.03]) {
      const y=sample(x,z);
      if(y==null || abs(y)>.045) continue;
      const left=sample(x-.034,z),right=sample(x+.034,z);
      if(left==null || right==null || abs(left-right)>.025) continue;
      const top=site.top.clone().addScaledVector(dir,x/flat);
      top.x-=dir.z*z/flat;
      top.z+=dir.x*z/flat;
      top.y+=y;
      if(busy(top) || abs(top.y-site.top.y)>.076) continue;
      return {...site,top,id:'lostFeather-'+site.id+'-'+x,
        dir:new V(dir.x/flat,dir.y/flat+(right-left)/.068,dir.z/flat).normalize()};
    }
  }
  return null;
}

// A curved, split vane with narrow, irregular barbs. The quill remains
// caught at the top of the branch while its free end flutters in the gust.
function lostPlume() {
  const xyz=[],rgb=[],indices=[],colour=new T.Color();
  const add=(x,y,z,c,k)=>{
    xyz.push(x,y,z);
    colour.setHex(c).multiplyScalar(k);
    rgb.push(colour.r,colour.g,colour.b);
  };
  const curl=t=>.032*t*t;
  for(const side of [-1,1]) {
    for(let i=0;i<=96;i++){
      const u=i/96, t=.1+.9*u, x=.196*t;
      const width=(side===1?.026:.018)*sin(u*PI)**.57*(1-.38*u);
      for(let j=0;j<=3;j++) {
        const k=xyz.length/3, v=j/3;
        const notch=i%31===6 || i%43===18;
        const span=side*width*v*(notch && j===3?.45:1);
        add(x+.76*abs(span),span+curl(t),.017*sin(t*PI)+v*span*.34,
          i<19 ? 0xffec94 : 0xfff9e4, .92+.07*cos(i*3.2+side)-.17*v);
        if(i&&j) indices.push(k-5,k-4,k,k-5,k,k-1);
      }
    }
    for(let i=0;i<=32;i++) {
      const t=i/32,k=xyz.length/3;
      for(const offset of [0,side*.00165*(1-.85*t)])
        add(.196*t,curl(t)+offset,.017*sin(t*PI)+.001,0xe8c36c,1);
      if(i) indices.push(k-2,k-1,k+1,k-2,k+1,k);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.88,emissive:0x958661
  }));
  mesh.name='Caught feather';
  mesh.visible=false;
  return mesh;
}

// One object, held at the same position by both bills at the handover.
// Drive the two-tap rhythm by moving the neck from the painted rest pose.
function offer(model,other,centre,offset,hold,tap,tilt,point) {
  const {root,head}=model;
  const side=Math.sign(root.worldToLocal(point.copy(other.position)).x)||1;
  head.rotation.y+=(-side*1.26-head.rotation.y)*hold;
  head.rotation.x+=(-.12-.09*tap-head.rotation.x)*hold;
  head.rotation.z+=tilt*side;
  const reach=root.worldToLocal(point.copy(centre)).addScaledVector(axis,side*offset);
  reach.y+=.024*(1-tap);
  // Hook at (43,399) in the head atlas. Solve the neck from this point
  // so the bills can share the same nut without merging their crowns.
  reach.sub(tip.set(0,-.042,-.068).multiply(head.scale).applyQuaternion(head.quaternion));
  head.position.lerp(reach,hold);
  return head.localToWorld(point.set(0,-.042,-.068));
}
const axis=new V(1,0,0),tip=new V();

class Exchange {
  constructor(g,hero,pip) {
    this.actors=[hero,pip];
    this.twig=new TwigPlay(this);
    this.nut=pip.model.head.getObjectByName('Food · gumnut').clone();
    this.nut.name='Pip’s gift';
    this.centre=new V();
    this.bills=[new V(),new V()];
    g.scene.add(this.twig.stick,this.nut);
    this.hide();
  }
  hide() {
    this.nut.visible=this.twig.stick.visible=false;
  }
  show(age,nut,returning,quiet) {
    const [a,b]=this.actors;
    if(age>1.78 || a.pos.distanceTo(b.pos)>.33) return;
    const {centre,bills}=this, stick=this.twig.stick;
    const item=nut?this.nut:stick;
    const from=returning || !nut ? 1 : 0;
    const tap=max(pulse(age,.17,.32,.48),pulse(age,.49,.65,.85));
    const check=pulse(age,.78,1.09,1.61);
    const pass=ease(age,.55,.78);
    const still=age<0;
    const size=1-ease(age,1.39,1.77);
    const attention=still?0:ease(age,0,.3)*(1-ease(age,.85,1.55));
    const looking=quiet?.085:.27;
    centre.lerpVectors(a.model.root.position,b.model.root.position,.5);
    centre.y+=.224;
    centre.x-=sin(b.yaw)*.117;
    centre.z-=cos(b.yaw)*.117;
    for(let i=0;i<2;i++) {
      const holding=i===from?1-pass:pass;
      const hold=max(attention,.22*holding*size);
      offer(this.actors[i].model,this.actors[1-i].model.root,centre,nut?-.016:-.058,
        hold,tap,(i===1 ? check : pulse(age,.92,1.28,1.67))*looking,bills[i]);
    }
    item.visible=true;
    item.position.lerpVectors(bills[from],bills[1-from],pass);
    if(nut) {
      item.rotation.set(-.51,b.yaw+.9*pass,.22*sin(age*7));
      item.scale.setScalar(1.68*size);
    } else {
      const side=Math.sign((a.pos.x-b.pos.x)*cos(b.yaw)-(a.pos.z-b.pos.z)*sin(b.yaw));
      item.rotation.set(0,b.yaw,side*(.15-.3*pass),'YXZ');
      item.scale.setScalar(size);
      item.position.addScaledVector(tip.set(1,0,0).applyQuaternion(item.quaternion),side*.058*(1-2*pass));
    }
  }
  dispose() {
    this.nut.removeFromParent(); // cloned geometry belongs to Pip's rig
    this.twig.clear();
    for(const m of [this.twig.stick,this.twig.leaf]){
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}

export class FeatherFriend {
  constructor(g,story) {
    this.g=g;
    this.story=story;
    const p=this.player=g.animal;
    const follower=new Follower(g.env,g.scene,p.species,p.pos,.96);
    const b=this.actor=follower.a;
    b.setMods({size:.96,turn:1.23,climb:1.4});
    b.model.root.name=story.name;
    b.t=.43;
    // AI normally skips branch contact. Supply the exact slope under the
    // additional grip without registering a new branch for the player.
    const pose=b.model.pose;
    b.model.pose=state=>{
      if (b.state==='perch') state.contact=contactFrame(b.site,b.yaw);
      state.wet=.8*story.storm;
      return pose(state);
    };
    this.exchange=new Exchange(g,p,b);
    this.feather=lostPlume();
    this.featherPoint=new V();
    g.scene.add(this.feather);
    this.input={x:0,y:0,flap:false};
    this.elapsed=this.delay=this.age=0;
    this.goal=new V();
    this.escort=false;
    this.paired=this.settled=false;
    // A resumed search begins at the same durable tree. From the first
    // simulated step onward, all travel is owned by the movement motors.
    const home=['play','explore','shelter','ending'].includes(story.step);
    this.target(home?story.home:story.friend);
    if(this.seat) b.placeOnSite(this.seat);
    this.update(0);
  }
  get source(){return this.actor.pos;}
  target(site) {
    if(this.parent?.id===site?.id && this.seat) return;
    this.parent=site;
    this.seat=friendGrip(this.g,site);
  }
  // A moving point over the player's shoulder. Shorten the lead on the
  // way home and catch up after a turn without overriding the pilot.
  steer(dt,site) {
    const {actor:b,player:p,input:I,goal}=this;
    I.x=I.y=0; I.flap=false;
    if(b.state==='approach' && b.approachTarget.site!==site) b.act('abort');
    if(b.state==='perch' && b.site===site) return;
    if(!flying(b)) b.act('takeoff');
    if(b.state!=='fly') return;
    const forward=this.story.step==='leadHome' ? -.9 : 3.4;
    if(site) goal.copy(site.top);
    else {
      const side=1.62+.22*sin(this.elapsed*1.68);
      const ahead=forward+max(2,p.speed*.44);
      goal.set(p.pos.x+side*cos(p.yaw)-ahead*sin(p.yaw),
        p.pos.y+.71+.34*cos(this.elapsed*1.93),
        p.pos.z-side*sin(p.yaw)-ahead*cos(p.yaw));
    }
    const dx=goal.x-b.pos.x,dz=goal.z-b.pos.z,d=hypot(dx,dz),dy=goal.y-b.pos.y;
    if(site && (d<12 || d<27 && abs(dy)<16)){
      b.F.cruise=14;
      b.act('perchAt',{site});
      return;
    }
    const error=wrap(atan2(-dx,-dz)-b.yaw);
    const speed=site ? 16 : clamp(p.speed+(d-max(2,p.speed*.44))*1.25,7,21);
    b.F.glide=b.F.cruise=speed;
    b.yaw+=clamp(error,-.77,.77)*(1-Math.exp(-3.4*dt));
    I.x=-error*1.35;
    const height=dy+(site ? min(11,d*.16) : p.vy*.5);
    I.y=clamp(height*.37,-1,1);
    I.flap=height>-.3 || b.speed<speed-.5;
  }
  move(dt) {
    const {player:p,actor:b,story:s}=this;
    const seeking=s.step!=='explore' && s.step!=='play';
    if(s.step==='leadHome' && s.invited && (flying(p) || p.site?.tree!==s.friend.tree))
      this.escort=true;
    const home=s.step==='ending' || this.escort;
    this.target(home || !seeking ? s.home : s.friend);
    const together=s.step==='explore' || this.escort && s.step==='leadHome';
    const approaching=p.state==='approach' && p.approachTarget?.site?.tree===s.home.tree;
    const atHome=p.state==='perch' && p.site?.tree===s.home.tree;
    const following=together && !(approaching || atHome);
    this.delay=following ? this.delay+dt : 0;
    // Keep Pip on the reunion branch until the player clears his wings.
    if(following && this.delay<=.23 && !flying(b)) {
      this.settled=false;
      this.paired=p.featherPair=false;
      if(p.familyView===this.source) {p.familyView=null;p.visitFrame=false;}
      return;
    }
    const goal=following ? null : this.seat;
    if(dt>0 && (this.seat || flying(b))) {
      this.steer(dt,goal);
      b.update(dt,this.input,{assist:true});
      b.events.length=0;
    }
    this.settled=!!this.seat && b.state==='perch' && b.site===this.seat;
    const close=b.pos.distanceToSquared(p.pos);
    b.model.root.visible=close<125*125;
    this.paired=this.settled && p.state==='perch' && !p.hop && close<1.5;
    if(this.paired) {
      p.familyView=this.source;
      p.featherPair=p.visitFrame=true;
    } else {
      if(p.familyView===this.source) {p.familyView=null;p.visitFrame=false;}
      p.featherPair=false;
    }
  }
  clue() {
    const {story:s,feather:m}=this;
    m.visible=!!s.clue && (s.step==='feather'||s.step==='answer' && s.looked);
    if(!m.visible) return;
    // The clue can be the player's shelter. Catch its shaft beyond the
    // toes, sampling the branch once, and point it toward the search tree.
    if(this.clueSite!==s.clue || this.clueFriend!==s.friend) {
      this.clueFriend=s.friend;
      const site=this.clueSite=s.clue, {branches:B,trees}=this.g.env;
      const local=B.local[site.type][site.id%64];
      const sample=branchSampler(B.bark[site.type],local,false,trees[site.tree].s,0,1);
      const dir=site.dir, flat=hypot(dir.x,dir.z);
      m.position.copy(site.top);
      // Keep the vane clear of both feet. A single middle sample can
      // miss a sloping branch entirely and bury the quill under a toe.
      const angle=atan2(site.top.z-s.friend.top.z,s.friend.top.x-site.top.x);
      let best=-Infinity;
      if(flat>.1 && sample)for(const x of [.31,-.31,.265,-.265,.22,-.22,.17,-.17,.115,-.115,.08,-.08]) {
        for(const z of [0,.014,-.014,.028,-.028]) {
          const y=sample(x,z);
          if(y==null || abs(y)>.065)continue;
          const dx=(dir.x*x-dir.z*z)/flat,dz=(dir.z*x+dir.x*z)/flat;
          const separation=hypot(dx+.12*cos(angle),dz-.12*sin(angle));
          const score=separation+.4*abs(x)-abs(y)-abs(z);
          if(score<=best)continue;
          best=score;
          m.position.set(site.top.x+dx,site.top.y+x*dir.y/flat+y,site.top.z+dz);
        }
      }
    }
    const flutter=this.g.rig?.reduced ? 0 : .075*sin(this.elapsed*4.6);
    const angle=atan2(m.position.z-s.friend.top.z,s.friend.top.x-m.position.x);
    m.rotation.set(-.15,angle,.93+flutter,'YXZ');
    m.localToWorld(this.featherPoint.set(.11,.012,.009));
  }
  update(dt) {
    const {actor:b,player:p,story:s}=this;
    this.elapsed+=dt;
    this.age=this.previous===s.step ? this.age+dt : 0;
    this.previous=s.step;
    this.move(dt);
    this.clue();
    this.exchange.hide();
    const quiet=!!this.g.rig?.reduced;
    const reply=s.reply>0 ? 2-s.reply : -1;
    const exchange=s.step==='play' || s.step==='ending';
    const gift=s.step==='ending';
    if(s.step==='play' && s.shared!=null) this.playAge=(this.playAge||0)+dt;
    const t=gift ? this.age : this.playAge??-1;
    const beat=exchange ? t : reply;
    const tap=max(pulse(beat,.15,.32,.47),pulse(beat,.48,.65,.86));
    b.crestAlarm=min(1,.16+.86*tap+.26*pulse(beat,.64,.95,1.43));
    b.call=reply>=.86 && reply<1.12 ? .94 : 0;
    b.lookYaw=this.paired?0:.63*clamp(wrap(atan2(b.pos.x-p.pos.x,b.pos.z-p.pos.z)-b.yaw),-1,1);
    b.animate(dt,false);
    // Let the gaze settle after the feet make contact. The exchange
    // already drives the neck and must keep both beaks on its prop.
    const glance=this.paired && !p.feedT && !exchange
      ? -.58*Math.sign((p.pos.x-b.pos.x)*cos(b.yaw)-(p.pos.z-b.pos.z)*sin(b.yaw)) : 0;
    this.glance=this.settled ? T.MathUtils.damp(this.glance||0,glance,10,dt) : 0;
    if(!this.settled || !b.model.root.visible) return;
    if(this.paired && exchange && this.g.rig?.mode!=='first' && !p.feedT && !p.hop) {
      this.exchange.show(t,s.shared!==false,gift,quiet);
    } else {
      const head=b.model.head;
      head.rotation.x-=(quiet?.14:.32)*tap;
      head.rotation.z+=(quiet?.09:.33)*pulse(reply,.65,1.04,1.68);
      head.rotation.y+=this.glance;
    }
  }
  dispose() {
    const p=this.player,b=this.actor;
    if(p.familyView===this.source){p.familyView=null;p.visitFrame=false;}
    p.featherPair=false;
    this.exchange.dispose();
    this.feather.removeFromParent();
    this.feather.geometry.dispose();
    this.feather.material.dispose();
    b.model.root.removeFromParent();
    b.model.root.traverse(o=>o.geometry?.dispose());
    b.model.head.getObjectByName('Food · gumnut').material.dispose();
  }
}

// A pair can learn one another's grip. Keep the experience on the two
// resident birds, separate from the player's inventory and family record.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {sin,cos,PI}=Math;
const {smoothstep:ease,clamp}=T.MathUtils;
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));

// Three woody valves in the mouth of the existing capsule. The outer
// edge remains attached to the rim as the tips turn up and out.
function valves(material) {
  const closed=[],open=[],colors=[],faces=[];
  for(let k=0;k<3;k++)for(let i=0;i<=6;i++){
    const phi=2*PI*(k+i/6)/3,x=cos(phi),z=sin(phi);
    const base=closed.length/3;
    for(let j=0;j<3;j++){
      const u=j/2,r=.0102*(1-.94*u),bend=.015*u;
      closed.push(x*r,.008+.004*u,z*r-.003);
      open.push(x*(.0102+bend*.31),.008+.009*u,z*(.0102+bend*.31)-.003);
      if(i===0||i===6)colors.push(.16,.066,.02);
      else colors.push(.83-.25*u,.5-.26*u,.19-.13*u);
      const n=base+j;
      if(i&&j)faces.push(n-4,n-3,n,n-4,n,n-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(closed,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.morphAttributes.position=[new T.Float32BufferAttribute(open,3)];
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const cap=new T.Mesh(geometry,material);
  cap.name='Woody valves';
  return cap;
}

class Chaff {
  constructor(){
    const mesh=this.mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshStandardMaterial({roughness:.95}),7);
    mesh.name='Seeds and husks';
    mesh.frustumCulled=false;
    this.piece=new T.Object3D();
    for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,new T.Color([0xe3b86e,0xb97535,0x704126][i%3]));
    this.clear();
  }
  clear() {
    this.mesh.removeFromParent();
    this.mesh.visible=false;
  }
  release(root,nut,time) {
    this.start=time;
    nut.localToWorld(this.mesh.position.set(0,.011,-.003));
    // Under the body root (never the moving jaw), the release shares
    // the live sag of the bough. Cancel the bird's scale for gravity.
    root.worldToLocal(this.mesh.position);
    this.mesh.scale.setScalar(1/root.scale.y);
    root.add(this.mesh);
    this.mesh.visible=true;
  }
  update(time) {
    if(!this.mesh.visible)return;
    const t=time-this.start;
    if(t>.44){this.clear();return;}
    const p=this.piece;
    for(let i=0;i<this.mesh.count;i++){
      const phi=i*2.39996, speed=.17+.047*i;
      p.position.set(t*speed*sin(phi),(.17+.041*i)*t-4.905*t*t,t*speed*cos(phi));
      p.rotation.set(phi+14*t,11*t,i-19*t);
      const size=(i%3?.0034:.005)*(1-ease(t,.32,.44));
      p.scale.set(size,size*.45,size*1.4);
      p.updateMatrix();
      this.mesh.setMatrixAt(i,p.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate=true;
  }
}

export class PodLesson {
  constructor(pair) {
    this.pair=pair;
    this.skill=[0,0];
    this.fragments=new Chaff();
    this.point=new T.Vector3();
    this.inverse=new T.Quaternion();
    this.nuts=pair.actors.map(a=>{
      const nut=a.model.head.getObjectByName('Food · gumnut');
      const cap=valves(nut.material);
      nut.add(cap);
      return {nut,cap};
    });
  }
  clear(){
    this.fragments.clear();
    this.bout=null;
    for(const {nut,cap} of this.nuts){
      nut.visible=false;
      cap.morphTargetInfluences[0]=0;
    }
  }
  begin(){
    this.clear();
    // Which side presents the split to the bill at this tree?
    this.seam=this.pair.home[0].site.tree%2 ? 1 : -1;
    this.bout=this.skill.map(grip=>({grip,attempts:0,opened:0,watched:0,copied:false}));
  }
  prepare(i,time) {
    const t=time-i*2.16,a=this.pair.actors[i],trial=this.bout[i];
    const learning=trial.grip!==this.seam || trial.missed;
    // An inexperienced animal first squeezes the hard, closed side.
    // Lower the foot to inspect the rim, then re-grip on the opposite side.
    const inspect=learning ? pulse(t,.84,1.1,1.3,1.58):0;
    a.model.foodKind='gumnut';
    a.feedAnim=pulse(t,.02,.56,2.02,2.53)*(1-.35*inspect);
    if(i===1){
      const p=this.pair.g.animal;
      // A nearby screech diverts the observer from the bill. A call
      // from the other side of the park should not spoil this lesson.
      trial.lookingAway=time<2.16 && p.call>.28 && p.pos.distanceToSquared(a.pos)<22*22;
      a.crestAlarm=trial.lookingAway ? 1 : pulse(time,.1,.54,1.68,2.15)*.55;
    }
  }
  observe(time,dt,reduced) {
    const [teacher,pupil]=this.pair.actors;
    const {nut}=this.nuts[0],trial=this.bout[1];
    if(time>2.16 || !nut.visible || !teacher.model.root.visible ||
       pupil.state!=='perch' || teacher.state!=='perch' || pupil.pos.distanceToSquared(teacher.pos)>.16)return;
    const interest=pulse(time,.18,.57,1.82,2.16);
    const head=pupil.model.head;
    if(trial.lookingAway)this.point.copy(this.pair.g.animal.pos);
    else nut.getWorldPosition(this.point);
    pupil.model.root.worldToLocal(this.point);
    const aim=this.point.sub(head.position);
    const yaw=clamp(Math.atan2(-aim.x,-aim.z),-1.62,1.62);
    const pitch=clamp(Math.atan2(aim.y,Math.hypot(aim.x,aim.z)),-.57,.5);
    head.rotation.y+=(yaw-head.rotation.y)*interest;
    head.rotation.x+=(pitch-head.rotation.x)*interest;
    if(!reduced)head.rotation.z+=.24*sin(time*5.9)*interest;
    // Seeing the turn matters. A distracted bird has to find the seam
    // itself, even if it later notices its partner eating.
    const lead=this.bout[0];
    const turning=lead.grip && time>(lead.missed ? 1.05 : .39);
    if(turning && !trial.lookingAway && interest>.8 && !lead.opened){
      aim.normalize().applyQuaternion(this.inverse.copy(head.quaternion).invert());
      if(aim.z<-.72)trial.watched+=dt;
    }
  }
  handle(i,time,reduced) {
    const {nut,cap}=this.nuts[i],t=time-i*2.16;
    if(!nut.visible || this.pair.actors[i].state!=='perch')return;
    const trial=this.bout[i];
    if(t>=.84 && !trial.attempts){
      trial.attempts++;
      if(trial.grip!==this.seam){
        trial.missed=true;
        trial.grip=this.seam;
      }
    }
    const twist=trial.missed ? ease(t,1.05,1.57) : trial.grip ? ease(t,.39,.83) : 0;
    if(trial.missed && t<1.58) {
      // Cock the head and examine the rim while the toes keep their
      // grip. The food socket lives under the head, so pin it in space.
      const inspect=pulse(t,.84,1.1,1.27,1.58),head=nut.parent;
      nut.getWorldPosition(this.point);
      head.rotation.x-=inspect*.29;
      head.rotation.y+=inspect*.29;
      if(!reduced)head.rotation.z-=inspect*.28;
      nut.position.copy(head.worldToLocal(this.point));
    }
    nut.rotation.y=this.seam*twist*1.64;
    nut.rotation.x=-.58-.77*twist;
    nut.rotation.z+=this.seam*(twist-.5)*.61;
    nut.scale.multiplyScalar(1.61);
    if(!trial.opened && t>=(trial.missed?1.74:.9)){
      if(trial.missed)trial.attempts++;
      trial.opened=time;
      this.skill[i]=trial.grip;
      const pupil=this.bout[1];
      if(!i && pupil.watched>.28 && pupil.grip!==trial.grip){
        pupil.grip=trial.grip;
        pupil.copied=true;
      }
      const {g,focus,actors}=this.pair;
      if((focus && g.lens?.active && g.lens.shot===focus) || actors[i].pos.distanceToSquared(g.animal.pos)<6*6){
        g.natureSound?.play('crack','effects',.14);
        if(!reduced)this.fragments.release(actors[i].model.root,nut,time);
      }
    }
    if(trial.opened){
      cap.morphTargetInfluences[0]=ease(time-trial.opened,0,.12);
      nut.scale.multiplyScalar(1-.41*ease(time-trial.opened,0,.44));
    }
  }
  finish(t,dt,reduced) {
    this.observe(t,dt,reduced);
    this.handle(0,t,reduced);
    this.handle(1,t,reduced);
    this.fragments.update(t);
  }
  frame(view,t,reduced) {
    const [a,b]=this.bout;
    view.label=b.lookingAway?'A call nearby':t<2.16 ?
      a.opened?'A twist and a crack':a.missed?'Trying a new grip':a.grip?'A familiar trick':'A stubborn gumnut' :
      b.copied?'Copying the twist':b.missed?'Trying a new grip':b.grip?'A familiar trick':'A turn of its own';
    if(reduced)return;
    const close=pulse(t,0,.66,4.28,5.16);
    view.radius-=.107*close;
    view.direction.applyAxisAngle(this.pair.g.scene.up,.33*close);
    view.point.y+=.038*close;
    view.point.lerp(this.point.copy(this.pair.actors[t<2.16?0:1].pos).setY(view.point.y),
      .24*close*(1-pulse(t,1.65,2.16,2.16,2.67)));
  }
}

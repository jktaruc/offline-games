// Tiny flakes of bark, gumnut seeds, loose pollen and drips. Only the
// occupied part of the buffer is drawn, with no draw when the air is clear.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {sin,cos,exp,min,max}=Math;
const ease=T.MathUtils.smoothstep;
const V=T.Vector3;
export class PlantTraces {
  constructor(root,capacity=24) {
    this.capacity=capacity;
    this.mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshBasicMaterial({toneMapped:false}),capacity);
    this.mesh.name='Windfall';
    this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.at=new V();this.size=new V();this.turn=new T.Euler();
    this.rot=new T.Quaternion();this.matrix=new T.Matrix4();this.color=new T.Color();
    this.mesh.setColorAt(0,this.color);
    root.add(this.mesh);
    this.clear();
  }
  clear() {
    this.mesh.count=0;
    this.mesh.visible=false;
  }
  grain(x,y,z,a,b,c,pitch,yaw,roll,color) {
    const m=this.mesh,i=m.count;
    if(i===this.capacity || a<=0)return;
    this.rot.setFromEuler(this.turn.set(pitch,yaw,roll));
    this.matrix.compose(this.at.set(x,y,z),this.rot,this.size.set(a,b,c));
    m.setMatrixAt(i,this.matrix);
    m.setColorAt(i,this.color.setHex(color));
    m.count++;
  }
  finish() {
    const m=this.mesh;
    if(!m.count)return;
    m.visible=true;
    m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
  }
  // All paths depend only on age and release point. The film can seek
  // backwards into a split husk or a cloud of pollen with no history.
  burst(kind,point,seconds,floor=-Infinity) {
    const pollen=kind==='blossom',wood=kind==='twig'||kind==='shed';
    if(seconds<0 || seconds>1.65)return;
    for(let i=0;i<(pollen?21:kind==='shed'?4:wood?11:8);i++) {
      const age=seconds-.009*i;
      if(age<0)continue;
      const phase=2.4*i+.5, u=cos(phase),v=sin(phase);
      if(pollen) {
        // Small grains entrain quickly in the air, then settle slowly.
        const d=.009+.048*(1-exp(-4*age));
        const radius=(.0011+.00061*sin(i*3.63))*(1-ease(age,.35,1.32));
        this.grain(point.x+u*d+.035*age,
          point.y+v*d-.039*age*age,point.z+d*sin(4.3*i),
          radius,radius*.79,radius,phase,0,age*4,i%3?0xf4ba47:0xffed9e);
        continue;
      }
      const leaf=wood && i%4===1,seed=!wood && i%3!==0;
      const span=leaf?.95:.52;
      const r=(leaf?.039:wood?.012:seed?.0035:.0057)*(1-ease(age,span,span+.32));
      const lift=.23+.21*sin(i*4);
      const down=leaf?1.01*(age-(1-exp(-9*age))/9):4.9*age*age;
      const y=point.y+lift*age-down;
      const hang=leaf?.038*sin(age*11):0;
      const travel=(leaf?.43:wood?.22:.13)*age;
      this.grain(point.x+u*travel+hang,max(y,floor+r*.36),point.z+v*travel+hang*.74,
        r,seed?r*.68:r*.13,leaf?r*.18:r*.46,y<=floor?0:age*21+phase,phase,y<=floor?0:age*7,
        leaf?0x829352:seed?0xf1c678:i%2?0x9d6941:0xc08d59);
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { PlantTraces } from './plant-traces.js?v=9b0461b3b0';

const {sin,cos,min,max}=Math;
const V=Vector3;

// Pick hanging tips from the actual instanced foliage around the subject.
// Sampling is infrequent and bounded even in a crowded colony.
export function leafTips(g,focus,serial,out) {
  const {env,W}=g,ids=env.branches.treesNear(focus.x,focus.z,11);
  let found=0;
  for(let k=0;k<min(6,ids.length);k++) {
    const tree=env.trees[ids[(serial+k)%ids.length]];
    const levels=W.trees.meshes[tree.t];
    const lod=W.P.treeHi?0:1;
    const a=levels[lod].leaves.geometry.attributes.position;
    if(!a?.count)continue;
    const c=cos(tree.r)*tree.s,s=sin(tree.r)*tree.s;
    for(let i=0;i<37;i++) {
      const j=(serial*113+Math.floor(i*a.count/37))%a.count;
      const dx=a.getX(j),dz=a.getZ(j),x=tree.x+c*dx+s*dz,z=tree.z-s*dx+c*dz;
      const y=tree.y+tree.s*a.getY(j);
      if(y<focus.y-.65 || y>focus.y+9 || (x-focus.x)**2+(z-focus.z)**2>23)continue;
      out[found++].set(x,y,z);
      if(found===out.length)return found;
    }
  }
  return found;
}

export class TreeWeather {
  constructor(g) {
    this.g=g;
    const low=g.presetName==='low';
    this.air=new PlantTraces(g.scene,low?54:88);
    this.drops=Array.from({length:low?14:27},()=>({p:new V(),age:4}));
    this.tips=Array.from({length:10},()=>new V());
    this.feeding=Array.from({length:3},()=>({point:new V()}));
    this.release=new V();
    this.reset();
  }
  reset() {
    this.air.clear();
    this.water=this.interval=this.serial=this.count=0;
    this.lastGrip=null;
    this.barkAge=4;
    for(const d of this.drops)d.age=4;
    for(const f of this.feeding){f.animal=f.kind=f.item=null;f.age=0;f.since=4;}
  }
  loosen(site=this.lastGrip) {
    if(!site?.bottom || site.hollow || this.g.rig?.reduced)return;
    this.barkAge=0;
    this.release.copy(site.bottom);
  }
  // Retain some rain after the sky clears, then shed progressively fewer
  // drops. A switch of species or mode clears the whole transient pool.
  drip(dt,focus) {
    const g=this.g,rain=g.eco?.weather?.rain||0;
    if(!rain && this.water===0 && !this.count)return;
    this.water=max(rain,max(0,this.water-dt/24));
    if(this.water && this.count<this.drops.length && (this.interval-=dt)<=0) {
      this.interval=.045+.21*(1-this.water)**2;
      const n=leafTips(g,focus,this.serial++,this.tips);
      for(let i=0;i<min(n,3);i++) {
        const d=this.drops.find(x=>x.age>=3.5);
        if(!d)break;
        d.p.copy(this.tips[i]);d.age=0;
        d.hold=.09+.12*((this.serial+i)%4);
        d.floor=g.env.floor(d.p.x,d.p.z);
        if(g.env.overWater(d.p.x,d.p.z))d.floor=max(d.floor,g.env.waterLevel);
        this.count++;
      }
    }
    for(const d of this.drops) {
      if(d.age>=3.5)continue;
      d.age+=dt;
      const t=max(0,d.age-d.hold),fall=4.9*t*t;
      const p=d.p,y=p.y-fall;
      if(y<=d.floor || d.age>=3.5) {d.age=4;this.count--;continue;}
      const size=.006*min(1,d.age/d.hold);
      this.air.grain(p.x+.049*t,y,p.z-.021*t,size,size*(1.25+min(3,7*t)),size,
        0,0,.025,0xc9e5f3);
    }
  }
  meal(slot,a,dt,focus) {
    const f=this.feeding[slot];
    const kind=a?.feedT>0 && a.model.root.visible ? a.model.foodKind:null;
    if(f.animal!==a || f.kind!==kind) {
      f.animal=a;f.age=0;f.kind=kind;
      f.item=kind==='gumnut'||kind==='blossom' ? a.model.head?.getObjectByName('Food · '+kind) : null;
    }
    if(f.item && f.item.visible) {
      const before=f.age;
      f.age+=dt;
      const pollen=kind==='blossom';
      const mark=pollen ? .48+Math.floor(max(0,f.age-.48)/1.03)*1.03 : 1.12;
      if(before<mark && f.age>=mark && a.pos.distanceToSquared(focus)<22*22) {
        f.item.getWorldPosition(f.point);
        f.since=f.age-mark;f.trace=kind;f.floor=this.g.env.floor(f.point.x,f.point.z);
        if(!pollen)this.g.natureSound?.play('crack','effects',.1);
      }
    }
    if(f.since<=1.65) {
      this.air.burst(f.trace,f.point,f.since,f.floor);
      f.since+=dt;
    }
  }
  update(dt) {
    const g=this.g;
    if(g.bench || (g.mode!=='free' && g.mode!=='survival') ||
       !['cockatoo','flyingfox'].includes(g.animal.species.id) || g.rig?.reduced) {
      if(this.lastGrip || this.air.mesh.visible || this.water || this.feeding[0].animal)this.reset();
      return;
    }
    this.lastGrip=['perch','hang'].includes(g.animal.state)?g.animal.site:null;
    const focus=g.lens?.active?g.lens.shot.point:g.animal.pos;
    const n=g.neighbours;
    this.air.clear();
    this.meal(0,g.animal,dt,focus);
    this.meal(1,n?.adult,dt,focus);this.meal(2,n?.young,dt,focus);
    if(this.barkAge<1.65) {
      this.air.burst('shed',this.release,this.barkAge);
      this.barkAge+=dt;
    }
    this.drip(dt,focus);
    this.air.finish();
  }
}

// Kip and Luma play on their own bough. The stem moves in Luma's frame,
// so even its loose leaf travels with the flex of their shared perch.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const {sin,cos,PI,abs,max,min}=Math;
const {smoothstep:ease}=T.MathUtils;
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const tip=new T.Vector3(0,-.056,-.058);
const bite=.065, loose=.022;
const fall=4.35;

// Bark ridges, lance-shaped leaves, a raised midrib and pale new growth.
// One draw for the sprig, one for the leaf that comes free.
function sprig(single) {
  const pos=[],rgb=[],index=[],colour=new T.Color();
  function strip(m,n,make) {
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++) {
      const k=pos.length/3;
      const [x,y,z,c,f]=make(i/m,j/n);
      pos.push(x,y,z);
      colour.setHex(c).multiplyScalar(f);
      rgb.push(colour.r,colour.g,colour.b);
      if(i && j)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  function leaf(x,size,slant,facing,tint) {
    strip(16,6,(t,u)=>{
      const span=size*(2*u-1)*.142*sin(PI*t)**.76;
      const along=size*(slant*t-.27*t*t);
      const curl=size*(.13*sin(PI*t)-.98*t*t);
      const dx=along+span, dz=.18*size*sin(t*PI)+span*(t-.65)*1.8;
      const vein=abs(u-.5);
      return [x+dx*cos(facing)-dz*sin(facing),curl-abs(span)*.48,
        dx*sin(facing)+dz*cos(facing),vein<.05?0xc3ce68:tint,
        .72+.28*t+.08*sin(50*t-3*vein)];
    });
  }
  if(!single) {
    strip(30,9,(t,u)=>{
      const x=.207*t-.104,r=.0024+.00067*sin(7*u+36*t)+.0012*(1-t);
      const arc=.011*sin(PI*(x-bite)/(.104-bite))*max(0,(abs(x)-bite)/(.104-bite));
      return [x,arc+r*cos(2*PI*u),r*sin(2*PI*u),0xa6703b,.79+.27*sin(38*u+12*t)];
    });
    leaf(-.093,.096,-.22,.11,0x638633);
    leaf(-.08,.076,.8,.48,0x97b64c);
    leaf(.089,.079,.78,-.38,0x859731);
    leaf(.094,.101,-.34,.69,0x537934);
    leaf(-.01,.065,-.3,.6,0xa6b34a);
  }else leaf(0,.099,.52,-.3,0xd2a83c);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
  mesh.name=single?'Falling gum leaf':'Leafy play twig';
  return mesh;
}

export class TwigPlay {
  constructor(pair,template) {
    this.pair=pair;
    this.stick=template?.stick.clone()??sprig(false);
    this.leaf=template?.leaf.clone()??sprig(true);
    this.point=new T.Vector3();
    this.target=new T.Vector3();
    this.mid=new T.Vector3();
    this.axis=new T.Vector3();
    this.spin=new T.Quaternion();
    this.jaws=pair.actors.map(a=>a.model.head.getObjectByName('Lower mandible'));
    this.turn=0;
    this.clear();
  }
  clear() {
    this.stick.removeFromParent();
    this.leaf.removeFromParent();
    this.stick.visible=this.leaf.visible=this.inverted=this.swing=false;
    this.mode=null;
  }
  begin(offered=false) {
    this.offered=offered;
    const {actors:[a,b],g}=this.pair,duo=g.playmates?.birds;
    const turn=duo?.turn??this.turn;
    this.cautious=!!duo?.cautious;
    this.mode=offered ? 'share' : this.cautious || duo?.wary || turn%3===1 ? 'explore' : duo?.familiar || turn%3===2 ? 'share':'squabble';
    const root=b.model.root;
    root.worldToLocal(this.mid.copy(a.pos)).multiplyScalar(.5);
    this.side=Math.sign(this.mid.x)||1;
    this.stick.scale.x=this.leaf.scale.x=this.side;
    this.swing=!this.cautious && this.mode==='explore' && a.site.r<.04 && abs(a.site.dir.y)<.51 && !g.rig?.reduced;
    this.dropped=false;
    this.shift=0;
    this.axis.copy(a.site.dir).normalize();
    if(this.axis.x*cos(a.yaw)-this.axis.z*sin(a.yaw)<0)this.axis.negate();
    if(!this.swing)root.add(this.stick,this.leaf);
  }
  complete() {
    if(!this.mode)return;
    this.turn++;
    this.pair.g.playmates?.birds?.finish(this.mode);
  }
  // One short step towards Luma and back. Opposing local foot offsets
  // cancel the body shift at the planted toes, including on a sloping limb.
  shuffle(t) {
    const u=min(t,6.4-t);
    const step=i=>{
      const f=ease(u,.3*i,.3*(i+1));
      return {x:-this.side*.025*f,lift:.014*sin(PI*f)};
    };
    const left=step(this.side>0?0:1),right=step(this.side>0?1:0);
    this.shift=(left.x+right.x)*.5;
    left.x-=this.shift;
    right.x-=this.shift;
    return {left,right};
  }
  // Rotate around the centre of the occupied branch, preserving both grips.
  // Only the drawn rig rolls. The player and all navigation sites stay put.
  invert(t) {
    const {actors:[a,b],mantle}=this.pair;
    const root=a.model.root,head=a.model.head;
    const swing=pulse(t,.61,2.17,4.12,5.78);
    this.inverted=swing>.85;
    const arc=swing*(2.92+.15*sin(5*t));
    root.position.addScaledVector(this.axis,this.shift*root.scale.x/Math.hypot(this.axis.x,this.axis.z));
    this.spin.setFromAxisAngle(this.axis,-arc);
    const radius=a.site.r;
    root.position.add(this.point.set(0,radius,0).applyQuaternion(this.spin));
    root.position.y-=radius;
    root.quaternion.premultiply(this.spin);
    const curl=.55*sin(PI*swing);
    mantle.rotation.x-=curl;
    head.position.z-=.074*curl;
    head.position.y-=.079*curl;
    head.rotation.x-=.21*curl;
    head.rotation.y+=(-this.side*(2.17+.21*sin(t*4))-head.rotation.y)*swing;
    const look=pulse(t,.68,1.99,4.26,6.08);
    b.model.head.rotation.x-=.87*look;
    b.model.head.rotation.y+=(-this.side*.69-b.model.head.rotation.y)*look;
    b.model.head.position.y-=.05*look;
    this.pair.chest.rotation.x-=.2*look;
  }
  reach(i,hold,look,tilt) {
    const {actors,chest,mantle}=this.pair;
    const {head,root}=actors[i].model;
    const side=i?-this.side:this.side;
    const chestRig=i?chest:mantle;
    head.rotation.y+=(side*.68-head.rotation.y)*look;
    head.rotation.x+=(-.15-head.rotation.x)*look;
    head.rotation.z+=tilt*look;
    chestRig.rotation.x-=.091*hold;
    chestRig.rotation.z+=.09*side*hold;
    if(hold>0) {
      const grip=this.point.set(i?-bite:bite,0,0);
      this.stick.localToWorld(grip);
      root.worldToLocal(grip);
      grip.sub(this.target.copy(tip).applyQuaternion(head.quaternion));
      head.position.lerp(grip,hold);
      this.jaws[i].rotation.x-=.13*hold;
    }
  }
  // Raise the offered end into Luma's reach. A refused sprig withdraws
  // without recording a game, and only an accepted one reaches the bills.
  present(cue,quiet) {
    const t=cue.t-cue.delay;
    if(cue.reply==='yes' && t>.36) {
      this.play((t-.36)*1.5,quiet);
      return;
    }
    const f=ease(cue.t,0,.45)*ease(cue.duration-cue.t,0,.64);
    const stick=this.stick;
    stick.position.copy(this.mid);
    const offer=cue.reply==='yes'?ease(t,0,.36):0;
    const reach=(1-offer)*(quiet?.48:1);
    stick.position.x-=this.side*(.028+reach*(.37-.115*f));
    stick.position.y+=.14-reach*(.11-.083*f);
    stick.position.z-=.153+reach*.10;
    stick.rotation.z=this.side*(.16+.35*reach);
    stick.scale.set(this.side*f,f,f);
    stick.visible=true;
    this.leaf.visible=false;
  }
  play(t,quiet) {
    const {actors:[a,b],g}=this.pair;
    if(this.swing && quiet){
      this.inverted=this.swing=false;
      b.model.root.add(this.stick,this.leaf);
    }
    if(!this.offered && g.playmates?.birds?.cautious && t<1 && !this.swing){
      this.cautious=true;
      this.mode='explore';
    }
    const shared=this.mode==='share', inspect=this.mode==='explore';
    const x=this.side,stick=this.stick,leaf=this.leaf;
    if(this.swing) {
      this.invert(t);
      return;
    }
    // One short pull, a pause under tension, then a longer counter-pull.
    // Both mouths follow the same moving ends throughout the exchange.
    const tug=quiet || inspect || shared ? 0 :
      pulse(t,1.36,1.62,1.74,2.03)-pulse(t,1.88,2.24,2.49,2.86)+.56*pulse(t,2.71,2.95,3,3.27);
    const meet=ease(t,.59,1.61);
    const raise=ease(t,0,.71);
    const pass=inspect?0:ease(t,2.82,3.78);
    const angle=.16-.36*pass+.13*tug+.14*meet;
    const interest=pulse(t,.07,.6,4.38,5.12);
    const kip=pulse(t,.9,1.43,4.34,4.61);
    const luma=pulse(t,.09,.53,inspect?4.34:2.84,inspect?4.61:3.33);
    if(!this.dropped) {
      stick.position.copy(this.mid);
      stick.position.x+=x*(-.028*(1-meet)+.019*tug+.03*pass);
      stick.position.y+=.235-.095*(1-raise)+(quiet?0:.012*sin(5*t)*meet)+.012*tug;
      stick.position.z-=.153+.023*meet;
      stick.rotation.z=x*angle;
      stick.visible=true;
      const size=this.offered?1:ease(t,0,.17);
      stick.scale.set(x*size,size,size);
      leaf.visible=!quiet;
      if(!quiet) {
        leaf.position.copy(this.point.set(loose,0,0).multiply(stick.scale).applyQuaternion(stick.quaternion)).add(stick.position);
        leaf.rotation.set(0,0,stick.rotation.z);
        leaf.scale.copy(stick.scale);
      }
      if(t>=fall) {
        this.dropped=true;
        this.start=t;
        this.origin=stick.position.clone();
        this.rotation=stick.rotation.z;
        this.fallFrom=leaf.position.clone();
        if((g.lens?.active && g.lens.shot===this.pair.focus) || a.pos.distanceToSquared(g.animal.pos)<36)
          g.natureSound?.play('brush','effects',.058);
      }
    }
    if(this.dropped){
      stick.position.copy(this.origin);
      stick.rotation.z=this.rotation;
    }
    this.reach(0,inspect?0:kip,interest*(this.cautious ? .47 : 1),quiet?0:.16*sin(7*t));
    this.reach(1,luma,interest,quiet?0:-.14*sin(4*t));
    if(this.dropped) {
      const dt=t-this.start;
      stick.position.y=this.origin.y-4.9*dt*dt;
      stick.rotation.z=this.rotation+4.3*x*dt;
      stick.visible=dt<(quiet ? .05 : .53);
      leaf.visible=!quiet && dt<1.78;
      if(leaf.visible) {
        leaf.position.copy(this.fallFrom);
        leaf.position.x+=x*(.061*sin(10*dt)+.067*dt);
        leaf.position.y-=.49*(dt-(1-Math.exp(-8*dt))/8);
        leaf.position.z-=.065*dt;
        leaf.rotation.set(.58*sin(dt*11),3*dt,x*(this.rotation*x+sin(dt*9)));
      }
    }
    if(t>fall)for(let i=0;i<2;i++){
      // The last bird holding the twig looks down first. Its partner
      // notices the slower loose leaf a moment later.
      const tracksLeaf=inspect ? i===0 : i===1;
      const age=t-fall-(tracksLeaf ? .19 : 0);
      const follow=pulse(age,0,.49,tracksLeaf ? 1.09 : .88,tracksLeaf ? 1.74 : 1.61);
      const head=(i ? b : a).model.head;
      head.rotation.x-=follow*(quiet ? .42 : tracksLeaf ? .79 : .96);
      head.rotation.y+=x*follow*(quiet ? 0 : tracksLeaf ? .27*sin(10*age) : .1*cos(4*age));
      head.position.y-=.041*follow;
      head.position.z-=.028*follow;
    }
  }
  frame(view,t,reduced) {
    const pull=pulse(t,0,1,5.29,6.35);
    if(this.swing){
      view.label=this.inverted?'Kip upside down':'A daring swing';
      if(!reduced){
        const arc=pulse(t,.2,1.78,4.45,6.22);
        view.direction.applyAxisAngle(this.pair.g.scene.up,this.side*.25*arc);
        view.point.y-=.205*arc;
        view.radius+=.035*arc;
      }
      return;
    }
    view.label=this.dropped?(reduced?'Letting go':'Following the leaf'):
      this.cautious?'Keeping a little distance':this.mode==='explore'?'Inspecting a twig':t<1?'Luma finds a twig':
      this.mode==='share'?'Sharing the twig':t<3.19?'A gentle tug':'Kip takes the twig';
    if(!reduced){
      view.radius-=.068*pull;
      view.point.y+=.021*pull-.127*pulse(t,4.35,5.19,5.31,6.32);
    }
  }
}

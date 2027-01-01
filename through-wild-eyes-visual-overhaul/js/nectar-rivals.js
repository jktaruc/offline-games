// A wild pair can use the small flower sprays along the edge of a flowering
// gum. The tree's stock and condition guide them, but its usable portions
// belong to the player, the family and the scouts.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { hangingFox, feedingSpray } from './film-bats.js?v=776d81f730';
import { PlantTraces } from './plant-traces.js?v=776d81f730';
import { wildlifeMesh } from './models/coat.js?v=776d81f730';
import { barkSupport } from './ronin-wildlife/contact.js?v=776d81f730';
import { closed, distance, usableFood } from './wild-goals.js?v=776d81f730';
import { CAMP } from './ambient.js?v=776d81f730';

const {cos,sin,PI,abs,min,hypot}=Math;
const {damp}=T.MathUtils;
const V=T.Vector3;
const bloom=(g,n)=>n?.kind==='blossom' && !n.dormant && n.uses>0 && !closed(g,n.tree);
const danger=(g,n)=>!!g.eco?.threatNear?.(n,.6);
const threatened=(g,n)=>danger(g,n)||g.eco?.weather.phase==='storm'||g.eco?.weather.phase==='building';

// Probe the underside again a handspan along the *same* piece of bark.
// A branch can be long enough for one grip and split under the next pair
// of claws. Don't fabricate landing sites or change the navigation index.
function findGrip(g,n) {
  const B=g.env.branches;
  const grips=B.siblings({tree:n.tree,id:-1}).filter(s=>
    !s.hollow && s.height>4 && s.r>.011 && s.r<.063 &&
    s.bottom.y>g.env.roofAt(s.bottom.x,s.bottom.z)+1 &&
    s.bottom.distanceTo(g.animal.pos)>.9);
  const score=s=>abs(s.dir.y)+abs(s.r-.02)*3+.04*abs(s.bottom.y-n.y);
  grips.sort((a,b)=>score(a)-score(b));
  for(const site of grips) {
    const yaw=site.yaw+PI;
    const probe=along=>barkSupport({env:g.env,site,yaw,along,state:'hang',species:{id:'flyingfox'}});
    const good=f=>f.pad?.(-f.width)&&f.pad(f.width)&&abs(f.slope)<.72;
    const a=probe(0);
    if(!good(a))continue;
    const flat=hypot(site.dir.x,site.dir.z);
    const side=Math.sign(cos(yaw)*site.dir.x-sin(yaw)*site.dir.z);
    for(const dx of [.218,-.218,.204,-.204]) {
      const along=dx*side/flat,b=probe(along);
      if(!good(b) || abs(along*site.dir.y+b.centre-a.centre)>.137)continue;
      const point=site.bottom.clone().addScaledVector(site.dir,a.seat+along*.5);
      const left=dx<0?b:a,right=dx<0?a:b;
      return {site,point,yaw,left,right,gap:abs(dx),rise:Math.sign(dx)*along*site.dir.y};
    }
  }
}

// Instantiate the two cups once, with a curved flowering stem tied to the
// branch at the grip. Rotation is about the attached end, not the flower.
function flowers(kit,root,rig,grip) {
  const anchor=kit.group(root);
  anchor.position.copy(rig.root.position);
  // Bend the sprays back into the canopy, keeping the faces clear.
  const angle=1.08;
  const x=.108,y=-.29+grip.centre,z=.081+grip.depth;
  const twig=feedingSpray(kit,anchor,false,[
    [x*cos(angle)-z*sin(angle),-y,-x*sin(angle)-z*cos(angle),.007],
    [-.043,.274,-.1,.006],[-.069,.242,-.067,.005],
    [-.105,.172,-.044,.0045],[-.128,.083,-.024,.0037],
    [-.09,.018,-.012,.0032],[-.041,.024,0,.0026],[-.008,0,0,.0015]
  ]);
  twig.position.set(x,y,z);
  twig.rotation.y=angle;
  twig.scale.x=-1;
  return {anchor,twig};
}

const labels={
  check:'Scenting blossom', feed:'A first taste', test:'One flower, two visitors',
  guard:'Defending the flowers', yield:'Giving way', split:'Another spray of nectar',
  known:'Back to familiar flowers', shelter:'Sheltering in the gum'
};

export class NectarRivals {
  constructor(g) {
    this.g=g;
    // Keep the lens target available at camp without paying to draw two
    // detailed rigs in distant trees. Three uses the current draw camera,
    // including the very first frame after switching into Wildlife.
    this.root=new T.LOD();
    this.detail=new T.Group();
    this.root.addLevel(this.detail,0);
    this.root.addLevel(new T.Group(),36);
    this.root.name='At the flowering gum';
    this.focus={point:new V(),radius:.36,direction:new V(),subject:this.root,label:labels.check};
    this.memory=new Map();
    this.clear();
  }
  clear() {
    this.retire();
    this.clock=0;
    this.memory.clear();
  }
  retire() {
    this.root.removeFromParent();
    this.root.visible=false;
    this.node=null;
    this.scan=0;
  }
  select() {
    const g=this.g;
    const score=n=>{
      const m=this.memory.get(n.tree);
      return distance(CAMP,n)+50*(3-n.uses)+
        (g.neighbours?.node===n || g.growth?.meal===n ? 110:0)
        -(m?.tasted?75:0)+(m?.avoid>this.clock?360:0);
    };
    const list=g.res.nodes.filter(n=>bloom(g,n)&&distance(CAMP,n)<450&&!danger(g,n))
      .sort((a,b)=>score(a)-score(b));
    for(const n of list) {
      if(g.env.center&&!usableFood(g,n))continue;
      const grip=findGrip(g,n);
      if(!grip)continue;
      this.node=n;
      this.site=grip.site;
      let record=this.memory.get(n.tree);
      if(!record)this.memory.set(n.tree,record={tasted:false,split:false,avoid:0});
      this.record=record;
      this.prepare(grip);
      return;
    }
  }
  prepare(grip) {
    const {g,root,detail,focus}=this;
    const {point,yaw,left,right,gap,rise}=grip;
    root.position.copy(point);
    root.rotation.y=yaw;
    if(!this.coat) {
      this.source=wildlifeMesh(g.scene).material;
      this.coat=detail.userData.coat=this.source.clone();
      this.coat.uniforms={...this.source.uniforms,moonRim:{value:.16},skyPhase:{value:0},
        rainFilm:{value:0},furDrift:{value:0}};
      this.dust=new PlantTraces(detail,42);
    }
    if(this.arms)for(const arm of this.arms) {
      for(const obj of [arm.rig.root,arm.anchor]) {
        obj.removeFromParent();
        obj.traverse(o=>o.geometry?.dispose());
      }
    }
    const kit=wildlifeMesh(detail);
    this.arms=[left,right].map((frame,i)=>{
      const rig=hangingFox(detail,false,g.presetName==='high',frame);
      const sign=i?1:-1;
      rig.root.position.set(sign*gap*.5,sign*rise*.5,0);
      return {rig,...flowers(kit,detail,rig,frame),last:-2,origin:new V(),sip:0};
    });
    kit.finish();
    focus.direction.set(.06,-.14,1).applyQuaternion(root.quaternion).normalize();
    focus.point.set(.032,-.21,.035).applyQuaternion(root.quaternion).add(point);
    this.t=0;
    this.challenge=this.display=this.retreat=this.alert=0;
    this.enter('check');
    this.pose(0);
  }
  enter(phase) {
    this.phase=phase;
    this.focus.label=labels[phase];
    this.age=0;
  }
  decide(dt) {
    const {g,node,record}=this;
    this.t+=dt;
    const unsafe=threatened(g,node) || g.animal.pos.distanceTo(this.root.position)<.86;
    if(unsafe) {
      record.avoid=this.clock+48;
      this.enter('shelter');
      return;
    }
    const a=this.age+=dt;
    switch(this.phase) {
      case 'shelter': if(a>2)this.enter('check');break;
      case 'check':
        if(a>(record.tasted ? .84 : 1.38))this.enter(record.split?'known':'feed');
        break;
      case 'feed':
        if(a>2.55 && record.tasted)this.enter('test');
        break;
      case 'test':
        if(a>1.42) {
          this.enter('guard');
          if(g.lens?.shot===this.focus || g.animal.pos.distanceTo(this.root.position)<12)
            g.voices?.chatter?.(-.24,.36);
        }
        break;
      case 'guard': if(a>(node.uses>1?1.72:2.42))this.enter('yield');break;
      case 'yield': if(a>1.6)this.enter('split');break;
      case 'split':
      case 'known':
        if(a>4.4)this.enter('check');
        break;
    }
  }
  pose(dt) {
    const {g,t,phase,arms}=this,quiet=g.rig?.reduced;
    const split=phase==='split'||phase==='known',visitor=phase==='test';
    const guard=phase==='guard',rest=phase==='shelter';
    const reach=phase==='feed'||visitor||split;
    const smooth=(x,y,k=5)=>damp(x,+y,k,dt);
    this.challenge=smooth(this.challenge,visitor,3.4);
    this.display=smooth(this.display,guard,6);
    this.retreat=smooth(this.retreat,guard||phase==='yield',4);
    this.alert=smooth(this.alert,rest,5);
    const {challenge,display,retreat,alert}=this;
    const fan=display*(.89+.1*sin(t*9));
    const voice=display*(.58+.42*sin(t*12));
    this.coat.uniforms.skyPhase.value=min(1.58,this.source.uniforms.skyPhase.value);
    this.dust.clear();
    for(let i=0;i<2;i++) {
      const arm=arms[i],u=t+i*.41;
      const sip=arm.sip=smooth(arm.sip,i?split:reach,4.6);
      const lap=sip*(.5+.5*sin(15*u));
      const idle=(quiet?0:.035*sin(u*2.3))*(1-sip);
      const tilt=.108*sip+idle+(i?-.138*challenge+.19*retreat:0);
      const turn=.77*sip+(1-sip)*(i?-.38-.8*challenge+.46*retreat:.14+display);
      arm.rig.hang(u,tilt,i ? .035 : .04+fan,.62*alert+(i ? .2*retreat : 0),
        -1.33-.23*sip+.034*lap-.18*display,turn,.08*sip,
        .73*lap+(i?0:voice),.92*lap,i?-display:cos(t*2),.52*alert);
      // A lick, rather than time spent on this branch, marks a successful
      // visit. The guest remembers the second cup only after tasting it.
      if(sip>.94 && lap>.72 && t-arm.last>.97 && !rest) {
        arm.last=t;
        arm.origin.copy(arm.twig.position).add(arm.anchor.position);
        if(i)this.record.split=true;
        else this.record.tasted=true;
      }
      const age=t-arm.last;
      if(!quiet)this.dust.burst('blossom',arm.origin,age);
      const shake=quiet || age>1 ? 0 : .048*sin(30*age)*Math.exp(-5*age);
      arm.anchor.rotation.z=shake-.012*lap;
    }
    this.focus.radius=.303+.032*display;
    this.dust.finish();
  }
  update(dt,near) {
    const {g,root}=this;
    this.clock+=dt;
    const open=bloom(g,this.node) && g.res.nodes.includes(this.node);
    const close=open && g.animal.pos.distanceTo(root.position)<28;
    if(!near && !close) {
      if(!open || this.record.avoid>this.clock)this.retire();
      else {
        root.visible=false;
        root.removeFromParent();
      }
      return;
    }
    if(!open) {
      root.visible=false;
      root.removeFromParent();
      this.node=null;
      if((this.scan-=dt)>0)return;
      this.scan=3;
      this.select();
      if(!this.node)return;
    }
    root.visible=true;
    if(!root.parent)g.scene.add(root);
    // The high-detail feeding pair is outside the camp. Run its close
    // movements only while a visitor can see them.
    if(!close && g.lens?.shot!==this.focus)return;
    this.decide(dt);
    this.pose(dt);
  }
}

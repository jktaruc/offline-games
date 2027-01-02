// Local residents use the same hands, feet and facial animation as the
// documentaries. They occupy real bark and water throughout the encounter.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { CampPlay } from './camp-play.js?v=4830a810e6';
import { NectarRivals } from './nectar-rivals.js?v=4830a810e6';
import { CAMP } from './ambient.js?v=4830a810e6';
import { makeNursery, wetFurLap } from './film-bats.js?v=4830a810e6';
import { makeFilmRiver, riverSpeed } from './film-river.js?v=4830a810e6';
import { barkSupport } from './ronin-wildlife/contact.js?v=4830a810e6';
import { clawProfile } from './ronin-wildlife/fox-limb.js?v=4830a810e6';

const { PI, sin, cos, abs, hypot, min, max } = Math;
const { smoothstep, lerp, damp } = T.MathUtils;
const V = T.Vector3;
const horizontal = (a,b) => hypot(a.x-b.x,a.z-b.z);
const dark = g => g.clock.isNight || g.clock.h > g.clock.sunset-1 || g.clock.h < g.clock.sunrise+.5;
const windowAt = (t,a,b,c,d) => smoothstep(t,a,b)*(1-smoothstep(t,c,d));
const storm = g => g.eco?.weather.phase==='storm' || g.eco?.weather.phase==='building';
const busy = (g,point) => !!g.eco?.threatNear?.(point, .72);

// Each run is aligned with the channel, with room to bank through both
// turns. The landing coordinates refer to the tree, never to guessed wood.
const reaches = [
  {x:400,z:-468, yaw:PI, tree:{x:384.4,z:-466.9}},
  {x:355,z:140, yaw:-PI/2, tree:{x:353.4,z:165.1}},
];

function gripOn(g,site,yaw) {
  const grip=barkSupport({env:g.env,site,yaw,state:'hang',species:{id:'flyingfox'}});
  const point=site.bottom.clone().addScaledVector(site.dir,grip.seat||0);
  return {site,point,grip,yaw};
}

function findNursery(g) {
  const start=new V(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
  let birthTree=null, closest=Infinity;
  for(const s of g.camp.sites) {
    const d=s.top.distanceToSquared(start);
    if(s.height>6 && s.r>.025 && d<closest){birthTree=s;closest=d;}
  }
  if(!birthTree)return;
  const a=g.animal;
  const keepExit=g.env.gripSpace && a.state==='hang' && a.site && a.branch?.reach(a,g.env)>0;
  let site,score=Infinity;
  for(const s of g.camp.sites) {
    const d=s.bottom.distanceTo(birthTree.bottom);
    if(s.height<4 || d<.64 || d>12 || s.r<.011 || s.r>.08 ||
       s.bottom.distanceTo(g.animal.pos)<.5 || g.env.branches.closed?.has(s.tree))continue;
    const cost=d+abs(s.dir.y)+abs(s.r-.022)*14;
    if(cost>=score)continue;
    // Seat the family once, clear of sleepers and the last open crossing
    // from the player's initial grip. Never displace an established family.
    const {point}=gripOn(g,s,s.yaw+PI);
    const occupied=g.camp.detail?.nearbySleepers?.(point,.55);
    if(occupied?.some(p=>abs(p.y-point.y)<.39 && horizontal(p,point)<.24))continue;
    if(keepExit && !a.branch.reach(a,g.env,{pos:point,kind:'bottom'}))continue;
    site=s;score=cost;
  }
  if(!site)return;
  // Face out from the crown, exposing the pup against its mother’s chest.
  const perch=gripOn(g,site,site.yaw+PI);
  const nest=makeNursery(g,perch.grip), root=nest.root;
  root.position.copy(perch.point);
  root.rotation.y=perch.yaw;
  const direction=new V(-.23,-.08,1).applyQuaternion(root.quaternion).normalize();
  const point=new V(-.01,-.217,.04).applyQuaternion(root.quaternion).add(root.position);
  return {...nest,site,focus:{point,radius:.206,direction,subject:root,label:'Mother and pup'}};
}

function bank(g,reach) {
  const B=g.env.branches;
  const tree=B.treesNear(reach.tree.x,reach.tree.z,1)[0];
  if(tree===undefined || B.closed?.has(tree))return;
  let site, score=Infinity;
  for(const s of B.siblings({tree,id:-1})) {
    if(s.r<.015 || s.r>.065 || s.height<3 || s.bottom.distanceTo(g.animal.pos)<.48)continue;
    const cost=horizontal(s.bottom,reach)+abs(s.r-.03)*23+abs(s.dir.y)+1.5*s.height;
    if(cost<score){site=s;score=cost;}
  }
  if(!site)return;
  // Either side of this limb can be gripped. Turn the muzzle away from
  // the trunk so the belly and licking motion are clear of neighbouring bark.
  const bearing=Math.atan2(site.bottom.x-reach.tree.x,site.bottom.z-reach.tree.z);
  const yaw=site.yaw+(cos(site.yaw-bearing)<0?PI:0);
  return gripOn(g,site,yaw);
}

// At ±1.1 seconds the tracking line becomes an approach curve. Match the
// incoming velocity in both axes, with a nearly vertical drop from the feet
// and a slow rising catch back at the very same spot.
const straight=1.1;
class RiverLoop {
  constructor(g,reach,perch) {
    this.g=g;
    this.reach=reach;
    this.perch=perch;
    this.claws=clawProfile(perch.grip);
    const film=this.film=makeFilmRiver(g);
    const root=this.root=film.root;
    root.position.set(reach.x,g.env.waterLevel,reach.z);
    root.rotation.y=reach.yaw;
    const seat=this.seat=root.worldToLocal(perch.point.clone());
    this.yaw=perch.yaw-reach.yaw;
    const bearing=Math.atan2(perch.point.x-reach.tree.x,perch.point.z-reach.tree.z);
    const view=perch.yaw+(sin(bearing-perch.yaw)<0?-.76:.76);
    this.profile=new V(sin(view),-.08,cos(view)).normalize();
    const leg=this.leg=seat.length()/riverSpeed+.72;
    this.span=straight+leg;
    this.time=-this.span;
    this.pause=.8;
    this.velocity=new V();
    this.turn=(state,bat)=>this.bankToBranch(state,bat);
    this.curves=[-1,1].map(sign=>{
      const entry=new V(0,.047+1.12*(straight-.4),-sign*straight*riverSpeed);
      const tangent=entry.clone().add(new V(0,1.12,-sign*riverSpeed).multiplyScalar(leg/3));
      const shoulder=seat.clone().add(new V(-1.1,-2.6,-sign*2.4));
      return new T.CubicBezierCurve3(entry,tangent,shoulder,seat);
    });
    this.focus={subject:film.bat.root,point:new V(),radius:.55,direction:new V(),label:'A drink on the wing'};
  }
  bankToBranch(state,bat) {
    const s=this.time,u=abs(s),sign=Math.sign(s);
    const age=max(0,s-this.span);
    const {grip}=this.perch;
    const fold=smoothstep(u,this.span-.52,this.span);
    const turn=smoothstep(u,straight,this.span-.24);
    state[4]=fold;
    state[6]=fold*grip.slope;
    state[7]=lerp(.02,min(.045,grip.radius),fold);
    if(u>straight) {
      const path=this.curves[+(sign>0)];
      const k=min(1,(u-straight)/this.leg);
      path.getPoint(k,bat.root.position);
      path.getTangent(k,this.velocity).multiplyScalar(sign);
      const angle=Math.atan2(-this.velocity.x,-this.velocity.z);
      const rotation=Math.atan2(sin(this.yaw-angle),cos(this.yaw-angle));
      bat.root.rotation.y=angle+rotation*fold;
      const pitch=lerp(bat.spine.rotation.x,Math.asin(this.velocity.y)*.7,turn);
      bat.spine.rotation.x=lerp(pitch,-PI/2,fold);
      bat.spine.rotation.z=(1-fold)*lerp(bat.spine.rotation.z,sign*.56*sin(PI*k),turn);
      bat.spine.position.set(0,lerp(-.146*sin(pitch),-.075+(grip.centre||0),fold),
        lerp(.146*cos(pitch),grip.depth||0,fold));
      state[0]*=1-fold;
      state[2]*=1-fold;
    } else bat.root.rotation.y=0;
    const curl=this.wet?windowAt(age,.35,1.65,6.1,7.5):0;
    const lap=curl*wetFurLap(age,this.g.rig?.reduced);
    bat.head.position.y-=fold*(.014+.02*curl);
    bat.head.position.z+=fold*(-.024+.041*curl);
    bat.head.rotation.x=lerp(bat.head.rotation.x,-1.43-.99*curl-.24*lap,fold);
    bat.head.rotation.y=lerp(bat.head.rotation.y,.065*sin(this.g.t*1.7)+.11*curl*sin(age*1.72),fold);
    bat.head.rotation.z=lerp(bat.head.rotation.z,0,fold);
    state[10]=curl?1+.28*curl:0;
    state[13]=min(state[13],abs(this.g.t%4.07-2)*14);
    state[15]=.62*lap;
    state.web[10]=lap;
    bat.showBend(state,fold===1?this.claws:null);
  }
  update(dt,dist) {
    const {g,root,film,focus,span}=this;
    const nearBank=g.animal.pos.distanceTo(this.perch.point)<.92 || busy(g,this.perch.point);
    const ready=(dark(g) || g.eco?.heat>.8) && !storm(g) && !nearBank &&
      !g.env.branches.closed?.has(this.perch.site.tree);
    if(this.time>=span+9) {
      this.time=-span;
      this.pause=4.5;
      this.wet=false;
    }
    const before=this.time;
    if(before>-span || (ready && dist<42 && (this.pause-=dt)<=0)) this.time+=dt;
    const s=this.time;
    if(s<-.8 && s>-span && (storm(g)||busy(g,root.position)||g.animal.pos.distanceTo(root.position)<2.2))
      this.miss=this.miss||s;
    if(s<=-span || s>span)this.miss=false;
    if(!this.miss && before<0 && s>=0){
      this.wet=true;
      if(dist<42)g.voices?.splash?.();
      g.fx?.ring(root.position.x,root.position.z,1.35,1.7,.15);
      g.fx?.ring(root.position.x,root.position.z,.88,1.15,.06);
    }
    film.pass(s,this.turn);
    if(this.miss){
      film.bat.root.position.y+=2.2*windowAt(s,this.miss,-.08,.2,span);
      film.wake.visible=film.drops.visible=false;
    }
    film.coat.uniforms.rainFilm.value=this.wet?.7*(1-smoothstep(s,span+1,span+7)):0;
    const flight=this.flying=abs(s)<span;
    const tucked=smoothstep(abs(s),span-.78,span);
    focus.point.copy(film.bat.root.position);
    focus.point.y-=.224*tucked;
    root.localToWorld(focus.point);
    focus.direction.set(.78,.19,-.58).applyQuaternion(root.quaternion);
    if(tucked>0)focus.direction.lerp(this.profile,tucked).normalize();
    focus.radius=lerp(.54,.205,tucked);
    focus.label=flight ? this.miss?'Circling the river':'A drink on the wing' :
      this.wet && s<span+7?'Licking wet fur':'Resting by the river';
  }
}

export class FoxLife {
  constructor(g) {
    this.g=g;
    this.clear();
  }
  clear() {
    this.play?.clear();
    this.nectar?.clear();
    this.nest?.root.removeFromParent();
    this.river?.root.removeFromParent();
    this.focus=this.reflection=null;
    this.alert=this.time=this.scan=this.elapsed=this.nestTime=0;
    this.active=false;
    // Reuse the rigs across menu changes without keeping an extra scene
    // graph attached, especially while the films have their own actors.
    if(this.river) {
      this.river.time=-this.river.span;
      this.river.pause=.8;
      this.river.miss=this.river.wet=false;
    }
  }
  update(dt) {
    const g=this.g;
    if(g.mode!=='free') {
      if(this.active)this.clear();
      return;
    }
    if(dt<=0)return;
    this.active=true;
    const p=g.animal.pos, camp=horizontal(p,CAMP);
    this.time+=dt;
    this.nestTime+=dt;
    const nectarTime=g.animal.species.id==='flyingfox' && dark(g);
    if(nectarTime && camp<42 && !this.nectar)this.nectar=new NectarRivals(g);
    if(this.nectar) {
      if(nectarTime)this.nectar.update(dt,camp<42);
      else if(this.nectar.node)this.nectar.retire();
    }
    if((this.scan-=dt)<=0){
      this.scan=.45;
      if(camp<38 && !this.nest)this.nest=findNursery(g);
      if(this.river && horizontal(p,this.river.reach)>100) {
        this.river.film.dispose();
        this.river=null;
      }
      for(const reach of reaches) {
        if(this.river || horizontal(p,reach)>46 || !g.env.overWater(reach.x,reach.z))continue;
        const perch=bank(g,reach);
        if(perch)this.river=new RiverLoop(g,reach,perch);
      }
    }
    this.focus=this.reflection=null;
    if(this.nest) {
      const {root,focus,site}=this.nest;
      const distance=p.distanceTo(root.position);
      root.visible=distance<53;
      if(root.visible) {
        const fresh=!root.parent;
        if(fresh)g.scene.add(root);
        const startled=storm(g) || g.sky?.danger || g.env.branches.closed?.has(site.tree) ||
          busy(g,root.position) || distance<(g.animal.state==='fly'?2.4:.39);
        this.alert=damp(this.alert,+!!startled,startled?6:1.4,dt);
        this.nest.blocked=!!startled || this.alert>=.25;
        // Ease back through the grooming poses without a jump at the seam.
        const t=18-18*cos((this.time+10)/18);
        if(fresh || distance<7 || g.lens?.shot===focus || this.nestTime>=1/12) {
          const cue=!this.nest.blocked && g.communication?.cueFor(focus);
          this.nest.pose(t,this.alert,cue);
          this.nestTime=0;
        }
        focus.label=this.alert>.5 || t>21 && t<33?'Sheltering a pup':'Mother and pup';
        if(distance<12)this.focus=focus;
      }
    }
    const playing=g.animal.species.id==='flyingfox' && camp<42;
    if(playing && !this.play)this.play=new CampPlay(g);
    this.play?.update(dt,playing,this.nest);
    if(this.river) {
      const r=this.river,d=horizontal(p,r.reach);
      r.root.visible=d<66;
      if(r.root.visible) {
        const fresh=!r.root.parent;
        if(fresh)g.scene.add(r.root);
        this.elapsed+=dt;
        if(fresh || this.elapsed>=1/12 || d<24 || g.lens?.shot===r.focus || r.flying) {
          r.update(this.elapsed,d);
          this.elapsed=0;
        }
        if(r.flying && !r.miss && abs(r.time)<2.3)this.reflection=r.film.bat.root;
        if(!this.focus && (d<31 || p.distanceTo(r.perch.point)<15))this.focus=r.focus;
      }
    }
  }
}

// Two small painted rigs travel with the subject. They never enter the
// player's family, take food, alter an AI flock or grant progression.
import {Follower} from './companions.js?v=92422ff06f';
import {SoloFlight,kinStop} from './wild-solo-flight.js?v=92422ff06f';
import {socialPose,clearSocialPose} from './ronin-wildlife/social-motion.js?v=92422ff06f';
import {MathUtils as M} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const damp=(rate,dt)=>1-Math.exp(-rate*dt);
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const pool=new WeakMap();
const assist={assist:true};

// Short portraits within selected chapters. Ease in from the shared shot
// and return to it before the next scene. The sign sets the profile side.
const portraits = {
  // Crest, bill and feet, feather structure, then settling back on the bough.
  cockatoo: {0: .56, 1: .62, 4: -.85, 6: .88, 11: -.54},
  // Wing fingers, eyes and muzzle, fruit feeding, then the hanging posture.
  flyingfox: {0: 1.42, 1: -.85, 2: .48, 7: .78, 11: -.45},
};

function companions(g) {
  const p=g.animal;
  if(!pool.has(p)) pool.set(p,[-1,1].map(side=>{
    const member=new Follower(g.env,g.scene,p.species,p.pos,side<0?.96:.9);
    member.side=side;
    // A separate cruise speed lets a lagging wing catch up. The shared
    // species config and player controls remain untouched.
    member.a.setMods({size:side<0?.96:.9});
    member.a.t=side<0?.28:.67;
    return member;
  }));
  return pool.get(p);
}

function ground(g,p,side) {
  const E=g.env;
  for(const angle of [0,.6,-.6,1.3,-1.3]){
    const t=p.yaw+angle;
    const pos=p.pos.clone();
    pos.x+=side*Math.cos(t)*.86;
    pos.z-=side*Math.sin(t)*.86;
    pos.y=E.floor(pos.x,pos.z);
    if(!E.overWater(pos.x,pos.z) && Math.abs(p.pos.y-pos.y)<.5 &&
       !E.branches.treesNear(pos.x,pos.z,.6).length)return {state:'ground',pos};
  }
  return null;
}

// Steer towards a moving lane beside and slightly aft of the leader.
// The flight motor still owns all displacement, wind drift and collisions.
function wing(dt,m,p,side,I) {
  const a=m.a;
  if(a.state==='approach')a.act('abort');
  if(a.state!=='fly')a.act('takeoff');
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const spread=side*((p.species.id==='cockatoo'?1.08:1.24)+.13*Math.sin(a.t*.74+side));
  const trail=(side<0?1.06:1.98)+.36*Math.sin(a.t*.91+side);
  const dx=p.pos.x-a.pos.x+s*trail+c*spread;
  const dz=p.pos.z-a.pos.z+c*trail-s*spread;
  const dy=p.pos.y-a.pos.y+.24+side*.18+.15*Math.sin(a.t*1.17);
  const lead=Math.max(2,p.speed*.55);
  const yaw=Math.atan2(s*lead-dx,c*lead-dz);
  const turn=wrap(yaw-a.yaw);
  const speed=M.clamp(p.speed-(dx*s+dz*c)*1.2,a.F.min,a.F.max);
  a.F.cruise=speed;
  a.F.glide=speed;
  I.flap=p.flapping || dy>.5 || speed>p.F.cruise*1.06 || a.state==='ground';
  I.x=-turn*1.8;
  I.y=M.clamp(dy*.42+p.vy/p.F.climb,-.24,1);
  // Following a moving target through a turn needs heading anticipation.
  // Limit the correction and allow the wing to slip back in a tight bank.
  a.yaw+=M.clamp(turn,-.64,.64)*damp(3.5,dt);
  a.vy+=(M.clamp(p.vy+dy*1.8,-a.F.dive,a.F.climb*1.4)-a.vy)*damp(8,dt);
  a.update(dt,I,assist);
  a.animate(dt,false);
  a.events.length=0;
}

export class TourFlock {
  constructor(g) {
    this.g=g;
    this.bird=g.animal.species.id==='cockatoo';
    this.members=companions(g);
    this.flights=this.members.map(m=>new SoloFlight(g,m));
    this.probe=g.animal.pos.clone();
    this.offset=this.probe.clone().set(0,0,0);
    this.detail=0;
    this.lead=0;
    this.time=0;
  }
  // Select actual footholds on the same wood. Reuse the family solver's
  // measured bark probes if the branch has just one more standard grip.
  perches() {
    const g=this.g,p=g.animal;
    if(p.site && !p.site.hollow) {
      const first=kinStop(g,p);
      const second=first && kinStop(g,first);
      this.stops=[first,second];
      // Start with the neighbour that has room to open a wing. A close
      // companion answers with a bow, without clipping the other animal.
      this.lead=second && second.pos.distanceTo(p.pos)<=2 && second.pos.distanceTo(p.pos)>1 ? 1 : 0;
    } else this.stops=[ground(g,p,-1),ground(g,p,1)];
    this.site=p.site;
    this.state=p.state;
  }
  attach() {
    if(this.active)return;
    this.active=true;
    this.ready=false;
    const g=this.g,p=g.animal;
    this.perches();
    this.members.forEach((m,i)=>{
      const a=m.a,stop=this.stops[i];
      a.F.cruise=p.F.cruise;
      a.F.glide=p.F.glide;
      a.events.length=0;
      a.approach=a.approachTarget=a.hop=null;
      a.pitch=a.roll=a.flare=a.flip=a.walk=a.hold=a.call=0;
      a.flapping=false;
      a.model.root.visible=true;
      g.scene.add(a.model.root);
      if(p.site && stop?.site)a.placeOnSite(stop.site);
      else if(p.state==='ground' && stop)a.placeOnGround(stop.pos.x,stop.pos.z,p.yaw);
      else {
        a.state='fly';a.site=null;a.yaw=p.yaw;
        a.speed=p.F.cruise;a.vy=0;
        a.pos.copy(p.pos);
        a.pos.x+=m.side*1.45*Math.cos(p.yaw)+Math.sin(p.yaw)*2;
        a.pos.z-=m.side*1.45*Math.sin(p.yaw)-Math.cos(p.yaw)*2;
        a.pos.y=Math.max(p.pos.y+.7,g.env.floor(a.pos.x,a.pos.z)+1);
      }
      a.animate(.01,false);
    });
    g.rig.tourFrame=(focus,want,dt,I)=>this.frame(focus,want,dt,I);
  }
  detach() {
    this.active=false;
    this.g.rig.tourFrame=null;
    clearSocialPose(this.g.animal);
    for(const m of this.members) {clearSocialPose(m.a);m.dispose();}
  }
  update(dt) {
    const g=this.g,p=g.animal;
    this.time+=dt;
    const onBranch=p.state==='hang'||p.state==='perch';
    const seated=onBranch||p.state==='ground';
    if(seated && (this.state!==p.state||this.site!==p.site))this.perches();
    if(!seated)this.state=p.state;
    const phase=this.time%18,lead=phase>=6 && phase<12 ? 1-this.lead : this.lead;
    const partner=this.members[lead].a;
    clearSocialPose(this.members[1-lead].a);
    this.display=onBranch && partner.site?.tree===p.site?.tree &&
      socialPose(p,partner,phase<6?'play':phase<12?'reunion':'groom',
        (phase%6)/6,g.rig.reduced);
    if(!this.display){clearSocialPose(partner);clearSocialPose(p);}
    for(let i=0;i<this.members.length;i++){
      const m=this.members[i],stop=this.stops[i],flight=this.flights[i];
      if(seated && stop)flight.go(dt,stop);
      else wing(dt,m,p,m.side,flight.input);
    }
  }
  // Frame only real, nearby actors. Singles and approaches retain a closer
  // shot. The ordinary camera still checks the proposed eye against terrain,
  // tree trunks and rooftops. Respect the player's drag, zoom and camera mode.
  frame(focus,want,dt,I) {
    const g=this.g,p=g.animal,cam=g.camera;
    const resting=p.state==='perch'||p.state==='hang'||p.state==='ground';
    const limit=resting?2:4.6;
    let left=0,right=0,low=0,high=0,far=0;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    for(const m of this.members){
      const a=m.a;
      if(a.state!==p.state || a.pos.distanceToSquared(p.pos)>limit*limit)continue;
      const x=a.pos.x-p.pos.x,z=a.pos.z-p.pos.z,y=a.pos.y-p.pos.y;
      const side=c*x-s*z;
      left=Math.min(left,side);right=Math.max(right,side);
      low=Math.min(low,y);high=Math.max(high,y);
      far=Math.max(far,Math.abs(s*x+c*z));
    }
    const ease=this.ready?damp(3,dt):1;
    const mid=(left+right)*.5;
    this.offset.lerp(this.probe.set(mid*c,(high+low)*.5,-mid*s),ease);
    const chapter=g.tour.chapter;
    const profile=portraits[p.species.id]?.[chapter] || 0;
    const seconds=g.tour.time-g.tour.since;
    const followGroup=g.rig.reduced || I.looking || Math.abs(g.rig.yawOff)>.04 ||
      Math.abs(g.rig.zoom-1)>.02 || p.state==='approach' || (chapter===11 && !resting);
    // Move from the group to the crest or collar as the second caption
    // arrives. Pull back before the wings open for the twelve-second launch.
    const blend=!profile || followGroup ? 0 : chapter===0
      ? M.smoothstep(seconds,1.5,6)*(1-M.smoothstep(seconds,8,11.6))
      : M.smoothstep(seconds,1,8)*(1-M.smoothstep(seconds,17,25));
    this.detail+=(blend-this.detail)*ease;
    focus.addScaledVector(this.offset,1-this.detail);
    const half=Math.tan(cam.fov*Math.PI/360);
    const width=(right-left)*.5+(resting?.24:.46);
    const height=(high-low)*.5+.38;
    const fit=Math.max(width/(half*Math.max(.32,cam.aspect)*.87),height/(half*.64));
    const base=resting?p.species.camera.near*1.1:p.species.camera.dist*1.15;
    // In flight the two wings trail behind the subject. The camera can
    // move a little closer while retaining room for both wing tips.
    const dist=M.clamp(fit+far*(resting?.24:-.24),base,resting?5.7:8.8);
    this.radius=this.ready?this.radius+(dist-this.radius)*ease:dist;
    this.ready=true;
    const arc=g.rig.reduced?0:Math.sin(this.time*.26)*(resting?.3:.19);
    const yaw=p.yaw+Math.PI+(resting?.08:.16)+arc+g.rig.yawOff+profile*this.detail;
    // Keep room for the stroke on a narrow screen. The ordinary camera
    // still checks the final line of sight against wood, roofs and ground.
    const subject=resting ? (this.bird ? .94 : .8) : Math.max(1.52,p.species.size.span/(1.57*half*cam.aspect));
    const radius=M.lerp(this.radius,subject,this.detail)*g.rig.zoom;
    const climb=g.rig.reduced?0:Math.sin(this.time*.14);
    const flight=this.bird?.23+.11*climb:.06-.24*climb;
    const elevation=(p.state==='hang'?-.16:resting?.12:flight)+g.rig.pitch-.18;
    want.set(focus.x+Math.sin(yaw)*radius,
      focus.y+radius*elevation,focus.z+Math.cos(yaw)*radius);
  }
  // The caption is earned by what is in shot, not the time of day.
  highlight() {
    const g=this.g,p=g.animal;
    if(g.rig.mode==='first'||g.rig.mode==='aerial')return '';
    g.camera.updateMatrixWorld();
    const visible=a=>{
      const v=this.probe.copy(a.pos);
      v.y+=a.state==='hang'?-.2:a.state==='perch'||a.state==='ground'?.21:.06;
      v.project(g.camera);
      return a.model.root.visible&&Math.abs(v.x)<.92&&Math.abs(v.y)<.8&&Math.abs(v.z)<1;
    };
    const flying=p.state==='fly';
    if(!visible(p)||(!flying&&!['ground','hang','perch'].includes(p.state)))return '';
    let count=1;
    for(const m of this.members) {
      const a=m.a;
      if(a.state===p.state && a.pos.distanceTo(p.pos)<(flying?5:3.2) && visible(a)) count++;
    }
    if(count===1)return '';
    const scene=flying?'Flying together':p.state==='ground'?'Flock on the grass':
      this.bird?'Flock on a bough':'Hanging together';
    return scene+' · '+count;
  }
}

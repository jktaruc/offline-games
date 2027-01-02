// Two young flying-foxes keep their feet on the same piece of bark. Their
// separate reaches and reactions move the branch, never the landing index.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { foxReply } from './fox-dialogue.js?v=753c2b5710';
import { CAMP } from './ambient.js?v=753c2b5710';
import { hangingFox } from './film-bats.js?v=753c2b5710';
import { wildlifeMesh } from './models/coat.js?v=753c2b5710';
import { barkSupport } from './ronin-wildlife/contact.js?v=753c2b5710';

const {PI,sin,cos,min,abs,hypot,exp}=Math;
const {smoothstep,damp,lerp}=T.MathUtils;
const V=T.Vector3;
const pulse=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d));
const sizes=[.835,.67],span=.186;
const safe=f=>f.pad?.(-f.width)&&f.pad(f.width)&&abs(f.slope)<.46;

// Reject busy colony sites, including low-detail sleepers which don't have
// individual Animal controllers. Only sample the short list when settling.
function perch(g,nest) {
  const start=new V(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
  const sites=[];
  for(const site of g.camp.sites) {
    const p=site.bottom,d=start.distanceTo(p);
    if(d<8 || d>36 || site.hollow || site.height<6 || site.r<.013 || site.r>.041 ||
       abs(site.dir.y)>.325 || g.env.branches.closed?.has(site.tree) || p.distanceToSquared(g.animal.pos)<1 ||
       (nest && p.distanceToSquared(nest.root.position)<1))continue;
    sites.push({site,cost:d+abs(p.y-start.y)+36*abs(site.dir.y)+40*abs(site.r-.021)});
  }
  sites.sort((a,b)=>a.cost-b.cost);
  const roost=g.camp.roost, matrix=roost?.instanceMatrix.array,at=new V();
  function occupied(point) {
    for(let i=0;i<(roost?.count||0);i++)
      if(at.fromArray(matrix,i*16+12).distanceToSquared(point)<.0484)return true;
    return false;
  }
  for(const {site} of sites.slice(0,48)) {
    if(occupied(site.bottom))continue;
    const yaw=site.yaw+(site.dir.y>0?PI:0);
    const grip=along=>barkSupport({env:g.env,site,yaw,along,state:'hang',species:{id:'flyingfox'}});
    const first=grip(0);
    if(!safe(first))continue;
    const {x,y,z}=site.dir;
    const along=Math.sign(cos(yaw)*x-sin(yaw)*z)*span/hypot(x,z);
    for(const sign of [1,-1]) {
      const other=grip(sign*along);
      if(!safe(other)) continue;
      const frames=sign>0?[first,other]:[other,first];
      const rise=along*y+frames[1].centre-frames[0].centre;
      if(abs(rise+.056)>.018 || abs(frames[1].depth-frames[0].depth)>.017)continue;
      const point=site.bottom.clone().addScaledVector(site.dir,first.seat+sign*along*.5);
      if(occupied(point.clone().addScaledVector(site.dir,sign*along*.5)))continue;
      return {site,point,yaw,frames,rise:along*y};
    }
  }
}

// Resample the adult claw profile at juvenile scale, pivoting each body at
// its own measured pad height and depth rather than scaling the bark.
function smallerGrip(frame,size) {
  return {width:frame.width/size,depth:0,centre:0,radius:frame.radius/size,
    tangent:frame.tangent,slope:frame.slope,
    trace(x,z) {
      const height=frame.trace(x*size,frame.depth+z*size);
      return height==null ? null : (height-frame.centre)/size;
    },
    pad(x) {
      const f=frame.pad(x*size);
      return f && {depth:(f.depth-frame.depth)/size};
    }};
}

function juvenile(parent,index,frame,rise,fine) {
  const size=sizes[index],sign=index?1:-1;
  const rig=hangingFox(parent,true,fine,smallerGrip(frame,size));
  rig.root.scale.setScalar(size);
  rig.root.position.set(sign*span*.5,sign*rise*.5+frame.centre,frame.depth);
  rig.root.name=index?'Fern':'Pico';
  // A silver brow and lighter collar distinguish Fern, even before she moves.
  if(index)rig.root.traverse(o=>{
    const a=o.geometry?.attributes;
    if(!a?.surface || o.name==='patagium')return;
    for(let i=0;i<a.surface.count;i++){
      const kind=a.surface.getZ(i);
      if(kind!==1 && kind!==1.25 && kind!==1.125)continue;
      const light=kind===1.125 ? smoothstep(a.position.getY(i),.004,.026) :
        smoothstep(-a.position.getZ(i),.13,.22);
      a.surface.setY(i,a.surface.getY(i)*(1+.61*light));
    }
  });
  return rig;
}

// One ripe fig and two smaller fruits. Their stalk flexes like a pendulum
// under a nose. Nothing here changes the stock at an actual food patch.
function shoot(parent,origin) {
  const kit=wildlifeMesh(parent),twig=kit.group(parent);
  twig.name='Ripening figs';
  twig.position.copy(origin);
  kit.line(twig,[[0,0,0,.004],[-.066,-.045,-.017,.0038],[-.114,-.125,-.006,.0027],
    [-.14,-.178,.021,.0024],[-.132,-.218,.034,.0016]],0x9e6850,6,.6);
  const leaf=(x,y,z,w,h,r,tint)=>{
    kit.grid(twig,18,6,tint,.6,(t,u)=>{
      const half=(u*2-1)*r*sin(PI*t)**.75;
      return [x+w*t+half,y+h*t-half*w/h,z+.009*sin(PI*t)+.021*t*t-.38*abs(half),
        null,null,.7+.6*t+.72*(u===.5)];
    });
  };
  leaf(-.114,-.125,-.006,-.065,-.072,.018,0x6fa658);
  leaf(-.14,-.178,.021,-.023,-.114,.017,0x537b44);
  leaf(-.132,-.218,.034,-.068,-.033,.015,0xba8942);
  function fig(x,y,z,r,color) {
    kit.line(twig,[[-.132,-.218,.034,.0017],[x-.002,y+r,z,.0013]],0x9f9c5e,5,.6);
    kit.grid(twig,16,18,color,.6,(t,u)=>{
      const angle=2*PI*u;
      const radius=r*sin(PI*t)*(.98-.23*cos(PI*t));
      return [x+radius*cos(angle),y+r*1.19*cos(t*PI),z+radius*sin(angle),
        null,null,1.06+.19*cos(t*PI)+.19*sin(175*t+41*u)*cos(21*t-53*u)];
    });
  }
  fig(-.143,-.245,.036,.012,0x93aa44);
  fig(-.12,-.269,.045,.013,0xd98d3e);
  fig(-.086,-.263,.052,.019,0xb73748);
  kit.finish();
  return twig;
}

const names={intro:'A game at the roost',practice:'Pico stretches',watch:'Fern watches',join:'Fern joins in',
  reach:'A playful tussle',flinch:'A little too close',peek:'Keeping a little space',
  care:'A gentle groom',return:'Returning the favour',leaf:'A ripening fig',touch:'Pico sniffs the fig',
  quiet:'Resting together',shelter:'Huddling for cover'};

export class CampPlay {
  constructor(g) {
    this.g=g;
    this.root=new T.LOD();
    this.detail=new T.Group();
    this.root.addLevel(this.detail,0);
    this.root.addLevel(new T.Group(),7);
    this.root.name='Young flying-foxes';
    this.focus={subject:this.root,point:new V(),radius:.25,direction:new V(),label:names.intro};
    this.clear();
  }
  clear() {
    this.root.removeFromParent();
    this.root.visible=false;
    this.t=this.scan=this.alert=this.effort=this.round=0;
    this.phase=null;
    this.bout=null;
    this.blocked=true;
    this.breath=0;
  }
  settle(nest) {
    const seat=perch(this.g,nest);
    if(!seat)return;
    const {root,detail,focus}=this;
    if(this.site) {
      detail.traverse(o=>o.geometry?.dispose());
      detail.clear();
    }
    const {site,point,yaw,frames,rise}=seat;
    this.site=site;
    root.position.copy(point);
    root.rotation.y=yaw;
    const source=this.source=wildlifeMesh(this.g.scene).material;
    const coat=this.coat=detail.userData.coat??=source.clone();
    coat.uniforms={...source.uniforms,moonRim:{value:.19},skyPhase:{value:0},rainFilm:{value:0},furDrift:{value:0}};
    this.rigs=frames.map((f,i)=>juvenile(detail,i,f,rise,this.g.presetName==='high'));
    this.twig=shoot(detail,this.rigs[0].root.position);
    focus.point.set(-.025,-.163,.018).applyQuaternion(root.quaternion).add(point);
    focus.direction.set(-.066,-.128,1).applyQuaternion(root.quaternion).normalize();
    return true;
  }
  begin() {
    const pair=this.g.playmates?.foxes;
    const turn=pair?.turn??this.round;
    const familiar=pair?.familiar??turn>0;
    const wary=!!pair?.wary;
    const rough=!wary && turn%3===2;
    this.bout={familiar,wary,rough,fernFirst:familiar && !wary && !rough && !!(turn%2)};
    this.t=0;
  }
  pose(cue) {
    const {t,rigs,alert}=this;
    const {familiar,wary,rough,fernFirst}=this.bout;
    const quiet=this.g.rig?.reduced;
    const move=quiet ? 0:1;
    const signal=cue && foxReply(cue,quiet);
    const ease=1-alert;
    const first=pulse(t,.8,1.7,2.28,3.04);
    const second=pulse(t,familiar?1.95:2.84,familiar?2.64:3.62,4.05,4.75);
    const offer=pulse(t,4.4,5.12,5.4,5.9)+pulse(t,6.12,6.43,6.7,7.18);
    const answer=pulse(t,5.04,5.55,5.78,6.14)+pulse(t,6.25,6.58,6.87,7.3);
    const retreat=pulse(t,5.37,5.78,6.3,7.52)*(rough||wary ? 1:.37);
    const comfort=wary||rough ? 0 : ease;
    const groom=pulse(t,7.3,8.1,9.36,9.92)*comfort;
    const repay=pulse(t,9.92,10.61,11.49,12.14)*comfort;
    const look=pulse(t,12.1,12.85,15.85,16.58);
    const sniff=pulse(t,12.9,13.6,13.93,14.46)+pulse(t,14.63,15.04,15.3,15.84);
    const stroke=.5+.5*sin(t*12);
    const nudge=sniff*ease*(quiet ? .55:1);
    const brush=groom+repay;
    this.effort=(min(1,first+second+offer+.42*answer))*ease;
    if(signal)this.effort=lerp(this.effort,Math.max(signal.first.fan,signal.second.fan),signal.weight);
    for(let i=0;i<2;i++) {
      const rig=rigs[i],side=i?-1:1,lead=i===+fernFirst;
      const u=t+i*.49;
      const practice=(lead?first:second)*(i&&wary ? .32:1);
      const reach=(lead?offer:answer*(wary||rough?0:1))*ease;
      const recoil=lead?0:retreat;
      const lick=lead?groom:repay,receive=brush-lick;
      const tilt=(move*.018*sin(2.3*u)*(1-brush)-side*(.084*practice+.117*recoil)+
        side*.042*reach+side*((i ? .273:.214)*lick+.134*receive)-(i?-.035*look:.131*nudge))*ease;
      const fan=(.025+practice*(.9+.11*sin(15*u)*move)+.54*reach)*(quiet ? .5:1)*ease;
      const turn=side*(.4+.21*sin(2.43*u)*(1-brush)+.54*reach+.33*recoil+.96*lick-.25*receive);
      const study=i?-1.04:-.99;
      const mouth=lick*stroke+.39*reach;
      const pitch=-1.38-.041*lick+.11*receive+.04*stroke*lick-.13*nudge;
      const gaze=ease*(turn*(1-look)+study*look);
      const wrap=.66*alert+.38*recoil, tuck=.08*lick+.34*alert;
      const tongue=.97*lick*stroke, ear=side*sin(3*u)*move, rest=.78*receive+.4*alert;
      if(signal) {
        const r=i?signal.second:signal.first, w=signal.weight;
        rig.hang(u+this.breath,lerp(tilt,r.tilt,w),lerp(fan,r.fan,w),lerp(wrap,r.wrap,w),
          lerp(pitch,r.pitch,w),lerp(gaze,r.turn,w),lerp(tuck,r.tuck,w),
          lerp(mouth,r.mouth,w),lerp(tongue,r.tongue,w),lerp(ear,r.ear,w),lerp(rest,r.rest,w));
      } else rig.hang(u+this.breath,tilt,fan,wrap,pitch,gaze,tuck,mouth,tongue,ear,rest);
    }
    const shake=age=>age>0 ? sin(age*23)*exp(-4*age):0;
    this.twig.rotation.z=move*(.017*sin(t*2)+.044*look*sin(4*t)-.081*nudge+
      .126*(shake(t-13.74)+shake(t-15.14)));
    this.focus.radius=.255+.025*(first+second)-.048*brush;
    if(signal) {
      this.twig.rotation.z=lerp(this.twig.rotation.z,move*(.044*signal.look-.081*signal.sniff),signal.weight);
      if(!quiet)this.focus.radius=lerp(this.focus.radius,.244+.03*this.effort-.037*signal.brush,signal.weight);
      return;
    }
    let phase;
    if(alert>.34)phase='shelter';
    else if(t<.9)phase='intro';
    else if(t<2.7)phase=fernFirst?'join':'practice';
    else if(t<4.45)phase=wary?'watch':fernFirst?'practice':'join';
    else if(t<7.4)phase=wary?'peek':rough&&t>5.5?'flinch':'reach';
    else if(t<12.15)phase=wary?'peek':rough?'quiet':(t<9.9)!==fernFirst?'care':'return';
    else if(t<16.35)phase=sniff>.4?'touch':'leaf';
    else phase='quiet';
    if(phase!==this.phase) {
      this.phase=phase;
      this.focus.label=names[phase];
      if(!quiet && phase==='reach')this.g.voices?.chatter?.(.13,.23);
    }
  }
  update(dt,near,nest) {
    const {g,root}=this;
    const blocked=this.site && g.env.branches.closed?.has(this.site.tree);
    if(!near||blocked) {
      if(root.visible)this.clear();
      return;
    }
    if(!root.visible) {
      if((this.scan-=dt)>0)return;
      this.scan=.34;
      if(!this.site&&!this.settle(nest))return;
      this.begin();
      this.pose();
      root.visible=true;
      this.blocked=false;
      g.scene.add(root);
    }
    const d=root.position.distanceToSquared(g.animal.pos);
    if(g.lens?.shot!==this.focus && d>49)return;
    const weather=g.eco?.weather;
    const unsafe=g.playmates?.foxes?.cautious || g.sky?.danger || d<(g.animal.state==='fly'?4:.52) || weather?.phase==='building' ||
      weather?.phase==='storm' || weather?.storm>.32 || g.eco?.threatNear?.(root.position,.65);
    this.coat.uniforms.skyPhase.value=min(1.58,this.source.uniforms.skyPhase.value);
    this.alert=damp(this.alert,+!!unsafe,6,dt);
    this.blocked=!!unsafe || this.alert>=.25;
    // Pause the unscripted bout, including any pending relationship change.
    // A player's reply never advances its clock or claims its outcome.
    const cue=!this.blocked && g.communication?.cueFor(this.focus);
    if(cue) {
      this.breath+=dt;
      return this.pose(cue);
    }
    if(unsafe)this.t=0;
    else if(this.alert<.25) {
      // Re-read the relationship after the disturbance has actually passed.
      if(!this.t)this.begin();
      this.t+=dt;
      if(this.t>=17.75) {
        const {rough,wary}=this.bout;
        this.round++;
        g.playmates?.foxes?.finish?.(rough?'squabble':wary?'explore':'share');
        this.begin();
      }
    }
    this.pose();
  }
}

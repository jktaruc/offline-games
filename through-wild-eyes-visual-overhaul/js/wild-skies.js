// A session owns flight cues, predator actors and practice. Only settings
// and bounded observations are saved. Closing the game ends a pursuit.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {sampleAir,findLift,liftAvailable} from './wild-air.js?v=7f26312366';
import {Predator,practiceStart,beginPractice} from './wild-danger.js?v=7f26312366';
import {manual,supported,distance,warn,wildRecord} from './wild-memory.js?v=7f26312366';

const urgent=g=>['storm','water','shade','dogwarn'].includes(g.dyn?.cur?.id) ||
  ['building','storm'].includes(g.eco.weather.phase) || g.eco.weather.storm>.24 ||
  (g.needs.on && (g.needs.v.health<25 || g.needs.v.water<25 || g.needs.v.food<15));
const traveller=g=>g.started && supported(g.animal?.species.id) && !g.autopilot?.on &&
  !g.bench && !g.photo && !g.blackout && !g._switching && ['free','survival'].includes(g.mode);
const activeTask=g=>g.park?.tracking || g.park?.blocked || g.encounters?.active || g.growth?.active ||
  g.growth?.leading || g.growth?.visible || g.pair?.company?.trip || g.pair?.company?.scout?.away ||
  g.pair?.company?.rescue || g.neighbours?.watchLeft>0 || g.rec().wild?.guided;
const clampUnit=v=>Math.min(1,Math.max(0,v));
const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(9999,v):0;
const outcomes={cover:'The canopy hid you.',miss:'You slipped away.',bank:'Your turn broke the chase.',
  climb:'You climbed out of reach.',close:'That was close.'};
export function skyLog(g) {
  const s=g.rec().wild?.sky,valid=s?.v===1?s:{};
  return {v:1,cat:count(valid.cat),raptor:count(valid.raptor),close:count(valid.close),
    drills:count(valid.drills),best:Math.min(1500,count(valid.best))};
}
function remember(g,update) {
  const w=wildRecord(g);
  if(w.sky?.v>1)return;
  const log=skyLog(g);
  update(log);w.sky=log;g.persist();
}

// A single instanced batch of winged seeds spirals with the column.
// Motion-reduced players see the same rising path, stationary.
class LiftSeeds {
  constructor(g){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute([
      -.65,.17,0, -.19,.26,-.04, 0,-.05,.06, -.2,-.12,0,
      .02,.05,-.02, .56,.32,.02, .42,.01,0, .015,-.17,.03
    ],3));
    geom.setIndex([0,1,2,2,3,0,2,4,5,5,6,2,6,7,2,2,7,3]);
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.96,fog:false,depthWrite:false});
    this.size=g.presetName==='low'?48:81;
    const mesh=this.mesh=new T.InstancedMesh(geom,mat,this.size);
    mesh.name='Seeds on rising air';mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.tmp=new T.Object3D();g.scene.add(mesh);
    // Fixed seed positions in the column. Sample only the visible ones
    // close to the camera, keeping distant leaves in the same draw call.
    this.screen=new T.Vector3();
    this.points=Array.from({length:420},(_,i)=>{
      const r=Math.sqrt((i+.5)/420);
      return {x:r*Math.cos(i*2.4),z:r*Math.sin(i*2.4),h:(i*.754877666)%1};
    });
    const colour=new T.Color();
    for(let i=0;i<this.size;i++)mesh.setColorAt(i,colour.set(i<this.size*.4?[0xffed9a,0xf4ffd1,0xb5ecc0][i%3]:0xffdf72));
  }
  draw(g,p,time) {
    const mesh=this.mesh,o=this.tmp,high=g.animal.pos.y;
    mesh.visible=true;
    const drift=g.save.settings.reduced?0:time;
    let j=0;
    const gap=Math.hypot(g.animal.pos.x-p.x,g.animal.pos.z-p.z);
    const near=clampUnit((p.r+22-gap)/18);
    // The wide spiral is visible when approaching from a distance.
    const wide=Math.ceil(this.size*(1-.6*near));
    for(let i=0;i<wide;i++) {
      const u=(i*.61803+drift*.083)%1;
      const phase=drift*.43+i*2.4+u*3;
      const r=p.r*(.12+.14*(i%6))*(.83+.25*u);
      const x=p.x+r*Math.cos(phase),z=p.z+r*Math.sin(phase);
      const y=Math.max(p.y-14,high-11)+u*24;
      if(y>p.y+40)continue;
      o.position.set(x,y,z);
      const dist=o.position.distanceTo(g.camera.position);
      if(dist<1.4)continue;
      const k=Math.min(1.25,.12+dist*.018)*(.48+.52*Math.sin(u*Math.PI));
      o.scale.setScalar(k);
      o.quaternion.copy(g.camera.quaternion);
      o.rotateZ(.6*Math.sin(phase)+.4);o.rotateX(.55*Math.cos(phase*2));
      o.updateMatrix();mesh.setMatrixAt(j++,o.matrix);
    }
    if(near>0) {
      const cs=Math.cos(drift*.12)*p.r,sn=Math.sin(drift*.12)*p.r;
      const v=this.screen;
      for(const point of this.points){
        if(j>=this.size)break;
        const x=p.x+cs*point.x-sn*point.z,z=p.z+sn*point.x+cs*point.z;
        const u=(point.h+drift*.082)%1;
        const y=Math.max(p.y-14,high-12)+u*24;
        if(y>p.y+40)continue;
        o.position.set(x,y,z);
        const d=o.position.distanceTo(g.camera.position);
        if(d<=1.5 || d>=27)continue;
        v.copy(o.position).project(g.camera);
        if(v.z>1 || v.z<0 || Math.abs(v.x)>1.08 || Math.abs(v.y)>1.08)continue;
        const fade=near*clampUnit((27-d)/5)*clampUnit((d-1.5)/2)*clampUnit(Math.sin(u*Math.PI)*2.5);
        const phase=point.h*17+drift*1.7;
        o.scale.setScalar(fade*(.065+.018*d));
        o.quaternion.copy(g.camera.quaternion);
        o.rotateZ(.95*Math.sin(phase)+.23);o.rotateX(.52*Math.cos(phase));
        o.updateMatrix();mesh.setMatrixAt(j++,o.matrix);
      }
    }
    mesh.count=j;mesh.instanceMatrix.needsUpdate=true;
  }
}

export class WildSkies {
  constructor(g) {
    this.g=g;
    this.hunt=new Predator(g);
    this.reset();
  }
  reset() {
    if(this.g.animal)this.g.animal.wildAir=null;
    this.stop();
    this.core=null;this.scan=this.clock=0;
    this.cool=26;this.exposed=0;
    if(this.seeds)this.seeds.mesh.visible=false;
  }
  get enabled(){return this.g.save.settings.wildAir!==false;}
  get roaming(){return this.g.mode==='survival'||this.g.save.settings.roamingPredators===true;}
  get danger(){const n=this.hunt.live;return n && !n.exit?n:null;}
  get busy(){return !!(this.danger || this.target);}
  stop() {
    this.hunt.clear();
    if(this.g.mode!=='survival' || this.hunt.live){this.cool=45;this.exposed=0;}
    this.target=this.notice=null;
    this.resetGlide();
  }
  resetGlide() {
    this.gain=this.glide=this.episode=0;
    this.startY=null;
  }
  reason() {
    const g=this.g;
    if(!traveller(g))return 'Return to manual flight first.';
    if(urgent(g))return 'Find safety and tend to your needs first.';
    if(activeTask(g))return 'Pause your current activity or part company first.';
    if(g.animal.feedT>0 || g.animal.state==='approach')return 'Finish eating or landing first.';
    return '';
  }
  begin(kind) {
    const g=this.g;
    if(this.reason()||this.danger)return false;
    if(kind==='lift'){
      const core=this.enabled && findLift(g);
      if(!core)return false;
      this.stop();this.core=this.target=core;
    } else {
      if(g.mode!=='free'||!['raptor','cat'].includes(kind))return false;
      const site=practiceStart(g,kind);
      if(!site)return false;
      this.stop();this.core=null;this.scan=0;
      beginPractice(g,site,kind);g.instincts?.reset();
      if(!this.hunt.begin(kind,true))return false;
    }
    g.hud.tipClose();g.hud.showMarks([],0);
    return true;
  }
  dismiss() {
    if(!this.card())return false;
    if(!this.danger || this.g.mode==='free')this.stop();
    return true;
  }
  before(dt) {
    const g=this.g,a=g.animal;
    // Scripted tasks and assisted departures keep their original flight paths.
    const play=traveller(g) && !activeTask(g);
    a.wildAir=play && this.enabled?sampleAir(g,dt):null;
  }
  after(dt) {
    const g=this.g,a=g.animal;
    if(!manual(g) || !traveller(g) || !(dt>0))return;
    if(activeTask(g) || urgent(g)){
      if(this.busy || this.hunt.live || this.notice)this.stop();
      this.resetGlide();this.exposed=0;this.core=null;return;
    }
    this.clock+=dt;this.cool-=dt;
    if(this.notice && (this.notice.left-=dt)<=0)this.notice=null;
    if(this.hunt.live){
      if(!this.roaming && !this.hunt.live.practice){this.stop();return;}
      const result=this.hunt.update(dt);
      if(result)this.finish(result);
      return;
    }
    if(this.enabled && (this.scan-=dt)<=0){
      this.core=findLift(g);this.scan=.55;
      if(this.target && !liftAvailable(g,this.target)){
        this.stop();this.notice={title:'Sky watch',text:'The rising air has faded.',left:3};
      }
    }
    if(this.enabled && a.wildAir)this.soar(dt,a);
    else this.resetGlide();
    if(!this.roaming || this.cool>0 || this.notice || a.feedT>0)return;
    const area=g.env,level=area.overWater(a.pos.x,a.pos.z)?area.waterLevel:area.floor(a.pos.x,a.pos.z);
    const high=a.pos.y-level;
    const risk=a.state==='ground'?'cat':a.state==='fly' && high>7 && high<68 &&
      !a.turningBack && !(a.wildAir?.shelter>.35) &&
      g.clock.h>g.clock.sunrise-1 && g.clock.h<g.clock.sunset+1.5?'raptor':null;
    if(this.risk!==risk || !risk){this.exposed=0;this.risk=risk;}
    if(!risk)return;
    this.exposed+=dt;
    if(this.exposed<(risk==='cat'?4:8))return;
    this.exposed=0;
    if(this.hunt.begin(risk)){
      this.resetGlide();this.target=null;this.cool=90;
    } else this.cool=8;
  }
  soar(dt,a) {
    const g=this.g,air=a.wildAir;
    const gliding=a.state==='fly' && !a.flapping && air.lift>a.F.sink+.15 && !a.wantLand;
    if(!gliding){
      this.resetGlide();return;
    }
    if(this.startY==null)this.startY=a.pos.y;
    this.glide+=dt;
    this.gain=Math.max(0,a.pos.y-this.startY);
    if(this.gain<1 || this.glide<1.1)return;
    const goal=this.target && distance(a.pos,this.target)<=this.target.r;
    if(goal) {
      this.target=null;
      this.notice={title:'Riding the lift',text:'You gained height without flapping.',left:4.5};
    }
    const record=Math.min(1500,Math.round(this.gain*10));
    if(record>this.episode){
      this.episode=record;
      if(record<=skyLog(g).best)return;
      // Track personal best continuously in memory. Use the normal autosave
      // for subsequent metres to avoid writing storage on each flight step.
      if(goal || !g.rec().wild?.sky)remember(g,l=>l.best=record);
      else if(g.rec().wild.sky.v===1)g.rec().wild.sky.best=record;
    }
  }
  finish(outcome) {
    const g=this.g,n=this.hunt.live,bad=outcome==='close',survival=g.mode==='survival';
    this.cool=survival?88:112;
    this.exposed=0;
    if(bad && survival && !n.practice){
      const debit=Math.min(9,g.animal.energy);
      g.needs.v.energy=g.animal.energy=Math.max(0,g.animal.energy-debit);
      g.needs.add('safety',-12);
    }
    // Remember where the approach began, even if the escape ended far
    // away. A cancelled pursuit or a practice move leaves no route warning.
    if(!n.practice)warn(g,n.origin,n.kind);
    remember(g,l=>{
      const key=n.practice?'drills':bad?'close':n.kind;
      l[key]=Math.min(9999,l[key]+1);
    });
    this.notice={title:bad?'Close call':'Safe again',text:bad && survival?
      'Energy and safety fell. Rest in cover.':outcomes[outcome],left:4.5};
  }
  cue() {
    const g=this.g,a=g.animal,n=this.danger,b=a.wildAir;
    if(!traveller(g) || activeTask(g) || urgent(g))return null;
    if(n)return {kind:'alarm',text:n.kind==='cat'?'Cat in the grass':'Raptor overhead',point:n.pos};
    if(!b || !this.enabled || a.state!=='fly')return null;
    if(b.lift>a.F.sink+.15)return {kind:'lift',text:this.gain>.1?
      'Glide · +'+this.gain.toFixed(1)+' m':'Lift · '+b.lift.toFixed(1)+' m/s'};
    if(this.target)return {kind:'lift',text:'Rising air',point:this.target};
    if(b.shelter>.55)return {kind:'lift',text:'Sheltered air'};
    if(Math.abs(b.cross)>1.1)return {kind:'wind',text:b.cross>0?'Drifting right':'Drifting left'};
    if(Math.abs(b.tail)>1.55)return {kind:'wind',text:b.tail>0?'Tailwind':'Headwind'};
    return null;
  }
  card() {
    const g=this.g,a=g.animal,n=this.danger;
    if(!traveller(g)||urgent(g)||activeTask(g))return null;
    if(n) {
      const cat=n.kind==='cat';
      const text=cat?(a.state==='ground'?'Hold Take off. Climb away.':'Keep climbing above the cat.'):
        'Bank left or right, or dive into cover.';
      return {title:cat?'Stalking cat':'Raptor flyby',text,fixed:g.mode==='survival',warning:true};
    }
    if(this.notice)return this.notice;
    if(!this.target)return null;
    const ready=a.wildAir?.lift>a.F.sink+.15;
    return {title:this.target.kind==='river'?'River updraft':'Warm updraft',point:this.target,
      text:a.state!=='fly'?'Take off towards the rising leaves.':
        ready?'Release flap. Glide through the leaves.':a.wildAir?.height>42?'Descend towards the leaves.':
        'Fly towards the leaves. Climb above the trees.'};
  }
  draw() {
    const g=this.g,p=this.target||this.core;
    if(!this.enabled || !p || !traveller(g)||this.hunt.live || activeTask(g) || urgent(g) ||
        (!this.target && g.animal.state!=='fly') || distance(g.animal.pos,p)>145) {
      if(this.seeds)this.seeds.mesh.visible=false;
      return;
    }
    (this.seeds ||= new LiftSeeds(g)).draw(g,p,this.clock);
  }
}

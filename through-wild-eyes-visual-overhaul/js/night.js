import { NightFamily } from './night-family.js?v=962e692c3f';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { routePoints } from './riverfront-data.js?v=962e692c3f';

// Distance to the *line*, not the next waypoint. Route targets disappear
// well before they are reached, particularly on the inside of a turn.
export function riverGap(p) {
  let gap=Infinity;
  for(let i=4;i<15;i++){
    const [x,z]=routePoints[i-1], dx=routePoints[i][0]-x,dz=routePoints[i][1]-z;
    const u=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz)));
    gap=Math.min(gap,Math.hypot(p.x-x-u*dx,p.z-z-u*dz));
  }
  return gap;
}

// All timings advance with play. Pausing, replaying or leaving the mode
// cannot leave a wall-clock callback aimed at a different family.
export class KinSignal {
  constructor() {
    this.reply=0; this.wait=.45; this.delay=0; this.outside=0; this.wide=false;
    this.answered=false; this.returned=false; this.beat='leave';
  }
  call(beat) {
    if (this.delay>0 || (beat!=='leave' && beat!=='home')) return false;
    if (beat==='home') this.returned=true;
    else this.answered=true;
    this.wait=beat==='home' ? .86 : .56;
    this.delay=3;
    return true;
  }
  // Give one unprompted bearing as the gums come back into view.
  // A recent exchange already gave the bearing. Never count this as
  // the player's answer or compete with their pending call.
  nearCamp() {
    if (this.nearby) return;
    this.nearby=true;
    if (this.delay || this.reply || this.wait !== null) return;
    this.wait=.4;
    this.delay=2.5;
  }
  tick(dt,beat,p) {
    this.delay=Math.max(0,this.delay-dt);
    this.reply=Math.max(0,this.reply-dt);
    if(this.beat==='leave' && beat!=='leave' && !this.answered) this.wait=.32;
    this.beat=beat;
    if(beat==='bend' && !this.wide && p.z>-145 && p.x<510){
      this.outside=Math.max(0,this.outside+(riverGap(p)>44?dt:-2*dt));
      if(this.outside>.8) this.wide=true;
    }
    if(this.wait===null || (this.wait-=dt)>0) return false;
    this.wait=null; this.reply=2;
    return true;
  }
}

function pollen(head) {
  const dust=new T.InstancedMesh(new T.IcosahedronGeometry(.0019,0),
    new T.MeshBasicMaterial({color:0xffca58}),14);
  const m=new T.Matrix4();
  for(let i=0;i<14;i++){
    const u=i%7;
    dust.setMatrixAt(i,m.makeTranslation((i<7?1:-1)*(.011+.0012*u),
      -.014+.004*Math.sin(13*u),-.062+.0033*u));
  }
  dust.name='Golden pollen · muzzle'; dust.visible=false;
  head.add(dust);
  return dust;
}

export class NightJourney {
  constructor(g,dusk) {
    this.g=g; this.dusk=dusk; this.kin=new KinSignal();
    this.ending=null; this.chorus=0;
    this.family=new NightFamily(g,dusk);
    this.dust=pollen(g.animal.model.head);
    document.body.classList.add('nightFlight');
    this.cue=document.getElementById('kinSignal');
    const points=new T.BufferGeometry();
    points.setAttribute('position',new T.BufferAttribute(new Float32Array(72),3));
    this.plume=new T.Points(points,new T.PointsMaterial({
      color:0xffdf89,size:.31,transparent:true,opacity:.73,depthWrite:false
    }));
    this.plume.frustumCulled=false;
    g.scene.add(this.plume);
    this.scent=0;
    this.update(0);
  }
  call() {
    const {g,dusk,kin}=this;
    // A second tap while Mum answers must not fall through to a flock call.
    if(!kin.call(dusk.step)) return dusk.step==='leave' || dusk.step==='home';
    g.animal.call=1;
    g.voices.kin(0,.78,true);
    g.mark('call');
    return true;
  }
  update(dt) {
    const {g,dusk,kin,family,cue}=this, a=g.animal, beat=this.ending===null?dusk.step:'home';
    if(!beat) return;
    this.scent=Math.max(0,this.scent-dt);
    const mist=this.plume;
    mist.visible=this.scent>0 && a.state==='fly' && (beat==='nectar' || beat==='carry');
    if(mist.visible) {
      const p=dusk.site.bottom, buffer=mist.geometry.attributes.position;
      for(let i=0;i<buffer.count;i++) {
        const t=(i*.61803+(g.rig.reduced?0:this.scent*.12))%1;
        const u=.19+t*.8;
        // Local drift falls to zero at the flowering branch. The gold
        // marker and course label remain fixed on the true source.
        const drift=g.rig.reduced?0:Math.min(1.6,1-u)*.4;
        buffer.setXYZ(i,a.pos.x+(p.x-a.pos.x)*u+Math.sin(i*13+t*8)*.69+g.env.wind.x*drift,
          a.pos.y+(p.y-a.pos.y)*u+.55+Math.sin(t*Math.PI)*3+Math.cos(i*7)*.46,
          a.pos.z+(p.z-a.pos.z)*u+Math.cos(i*17+t*6)*.48+g.env.wind.z*drift);
      }
      buffer.needsUpdate=true;
      mist.material.opacity=.66*Math.min(1,this.scent);
    }
    if (beat==='home' && this.ending===null && a.state==='fly' && dusk.back.length===2)
      kin.nearCamp();
    const pulse=kin.tick(dt,beat,a.pos);
    dusk.wide=kin.wide;
    family.update(dt,beat,kin.reply,this.ending);
    this.dust.visible=!!g.story?.flags.fedBlossom && !g.story.flags.pollinated && g.rig.mode!=='first';
    if(beat==='bend' && !kin.wide && dusk.outbound.length>7 && (this.chorus-=dt)<=0) {
      g.voices.chatter(-.5,.42); this.chorus=3.8;
    }
    const show=kin.reply>0 && this.ending===null && !g.photo;
    if(pulse || show) {
      const p=family.source, dx=p.x-a.pos.x, dz=p.z-a.pos.z;
      const angle=a.yaw-Math.atan2(-dx,-dz);
      const pan=Math.sin(angle);
      if(pulse) g.voices.kin(pan,Math.max(.44,1-Math.hypot(dx,dz)/1400));
      if(show){
        cue.firstElementChild.style.transform='rotate('+angle+'rad)';
        const t=2-kin.reply;
        cue.dataset.beat=g.rig.reduced?'3':t<.15?'1':t<.43?'2':'3';
      }
    }
    cue.hidden=!show;
  }
  finish() {
    if(this.ending!==null) return;
    this.ending=0;
    this.cue.hidden=true;
    this.kin.wait=this.kin.returned?1.36:.42;
    this.kin.reply=0;
    const skip=document.getElementById('nightSkip');
    skip.onclick=()=>this.skip();
    document.body.classList.add('nightEnd');
    document.getElementById('summary').classList.add('reunion');
    skip.hidden=false;
    skip.focus({preventScroll:true});
    this.g.input.consume();
  }
  finalFrame(dt) {
    if(this.over || this.g.paused || this.g.photo) return;
    const {g}=this;
    this.ending+=dt;
    g.t+=dt;
    g.animal.animate(dt,g.rig.mode==='first');
    this.update(dt);
    const u=T.MathUtils.smoothstep(this.ending,2.65,5.7);
    g.animal.nightPull=u;
    g.rig.update(dt,g.animal,g.input.read());
    if(this.ending>=5.9) this.skip();
  }
  skip() {
    this.over=true; this.kin.wait=null;
    if(this.ending<5.9)this.g.tourVoice?.stop();
    document.getElementById('summary').classList.remove('reunion');
    document.getElementById('nightSkip').hidden=true;
    document.getElementById('sumAgain').focus({preventScroll:true});
  }
  dispose() {
    this.family.dispose();
    this.cue.hidden=true;
    this.dust.removeFromParent();
    this.dust.dispose(); this.dust.geometry.dispose(); this.dust.material.dispose();
    this.g.animal.nightPull=0;
    this.plume.removeFromParent();
    this.plume.geometry.dispose(); this.plume.material.dispose();
    document.body.classList.remove('nightEnd','nightFlight');
    document.getElementById('summary').classList.remove('reunion');
    const skip=document.getElementById('nightSkip');
    skip.hidden=true; skip.onclick=null;
  }
}

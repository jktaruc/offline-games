// A player signal borrows the resident birds' rigs. The branch, the original
// twig game and the half-opened gumnuts stay where they were until it ends.
import {MathUtils} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {signalVoice} from './wild-signals.js?v=560845cd25';
import {TwigPlay} from './twig-play.js?v=560845cd25';
import {clearSocialPose} from './ronin-wildlife/social-motion.js?v=560845cd25';

const {smoothstep:rise,clamp}=MathUtils;
const {sin,cos,max}=Math;
const pulse=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
function towards(a,p) {
  const dx=p.x-a.pos.x,dz=p.z-a.pos.z;
  return clamp(Math.atan2(dz*sin(a.yaw)-dx*cos(a.yaw),-dx*sin(a.yaw)-dz*cos(a.yaw)),-1.5,1.5);
}

export class BirdDialogue {
  constructor(pair) {
    this.pair=pair;
  }
  end() {
    if(!this.active)return;
    const {pods,actors}=this.pair;
    this.active=false;
    this.sprig?.clear();
    pods.fragments.mesh.visible=this.scattering;
    for(const [i,a] of actors.entries()) {
      a.feedAnim=a.call=a.crestAlarm=0;
      clearSocialPose(a);
      pods.nuts[i].nut.visible=false;
      pods.nuts[i].cap.morphTargetInfluences[0]=this.valves[i];
    }
  }
  play(cue,dt) {
    const pair=this.pair,{actors,pods,twigs,g}=pair;
    const {kind,reply,index,delay,familiar}=cue;
    const t=cue.t-delay,yes=reply==='yes',quiet=g.rig?.reduced;
    const amplitude=quiet?.36:1;
    if(this.active && (this.kind!==kind || this.time>cue.t))this.end();
    this.kind=kind;
    this.time=cue.t;
    if(!this.active) {
      this.active=true;
      this.scattering=pods.fragments.mesh.visible;
      pods.fragments.mesh.visible=false;
      this.valves=pods.nuts.map(p=>p.cap.morphTargetInfluences[0]);
      twigs.stick.visible=twigs.leaf.visible=false;
      if(kind==='twig') {
        this.sprig??=new TwigPlay(pair,twigs);
        this.sprig.begin(true);
      }
    }
    const alarm=yes && kind==='alarm';
    const ends=cue.duration-cue.t;
    for(const [i,a] of actors.entries()) {
      const lead=i===index,head=a.model.head;
      const u=t-(lead?0:alarm?.13:familiar?.25:.51);
      const listen=rise(cue.t,lead?0:.14,lead?.21:.39)*rise(ends,0,.45);
      const answer=rise(u,0,.4)*rise(ends,0,.57);
      const other=towards(a,actors[1-i].pos);
      const source=towards(a,g.animal.pos);
      const look=source*listen;
      const gesture=a.socialCue??={state:'perch'};
      gesture.look=look*amplitude;
      gesture.crest=.42*listen*amplitude;
      gesture.resting=gesture.groom=gesture.stretch=gesture.nod=0;
      a.crestAlarm=a.feedAnim=0;
      // Only the bird who answers opens its bill. The companion looks up.
      a.call=yes && lead ? signalVoice(kind,u,true):0;
      const {nut,cap}=pods.nuts[i];
      cap.morphTargetInfluences[0]=0;
      let tilt=0,bob=0;
      if(!yes) {
        const refusal=reply==='no';
        // The sprig is presented from Luma's side of the frame, which
        // need not coincide with the player's actual perch.
        const side=kind==='twig' ? this.sprig.side : Math.sign(source)||1;
        const target=refusal ? -side*1.45 : other;
        const glance=answer*(refusal ? 1:1-rise(u,.91,1.46));
        gesture.look=amplitude*(look+(target-look)*glance);
        gesture.crest*=1-glance;
        tilt=(refusal?-.09:.41)*glance;
      }else if(alarm) {
        gesture.crest=listen*(quiet?.47:1);
        gesture.look=amplitude*(look+(other*(2*rise(u,.58,1.23)-1)-look)*answer);
      }else if(kind==='play') {
        // A crest fan and three dips. Luma mirrors Kip with a short delay,
        // or leads the dance herself when she is first to answer.
        const rhythm=pulse(u,.22,.43,2.57,3.19);
        bob=quiet ? pulse(u,.4,1.16,1.35,2.1) : (.5+.5*sin(7.33*u-2.56))*rhythm;
        tilt=.17*sin(3.66*u)*rhythm;
        gesture.crest=amplitude*max(gesture.crest,.97*rhythm);
        gesture.look=amplitude*(look+(other*.53-look)*answer);
      }else if(kind==='food') {
        const bite=t-(lead?.25:2.3);
        a.model.foodKind='gumnut';
        a.feedAnim=pulse(bite,0,.5,1.44,1.92);
        gesture.look=amplitude*(look+(other-look)*answer);
        cap.morphTargetInfluences[0]=rise(bite,.96,1.13);
      }else if(kind==='comfort') {
        gesture.resting=.87*pulse(u,.22,.94,2.95,3.84);
        gesture.crest*=1-answer;
        gesture.look=amplitude*(look+(other*.48-look)*answer);
        tilt=.18*gesture.resting;
      }else if(kind==='contact') {
        bob=pulse(u,.28,.48,.52,.84);
      }else {
        gesture.look*=1-answer;
        gesture.crest*=1-answer;
      }
      pair.motors[i].go(dt,null);
      if(nut.visible)nut.scale.multiplyScalar(1.64);
      if(!yes) {
        head.rotation.z*=1-answer;
        head.rotation.y+=answer*(gesture.look*.82-head.rotation.y);
      }
      head.rotation.z+=tilt*amplitude;
      head.rotation.x+=((alarm?.33*answer:0)-.53*bob)*amplitude;
      head.position.y-=.032*bob*amplitude;
    }
    if(yes && kind==='groom')pair.preen(1.72+1.37*t);
    if(kind==='twig')this.sprig.present(cue,quiet);
  }
}

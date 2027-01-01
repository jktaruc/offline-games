// Short, mono wildlife effects. Use an independent random sequence so the
// mix, the listener and the presence of an audio device never steer the AI.
const {sin,PI,exp,min,max}=Math;
const tau=PI*2,rate=22050;
const duration={chirp:.68,insect:1.22,leaves:1.32,brush:.35,crack:.13,lap:.74};
function randomStream(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

export function soundBuffer(ctx,kind) {
  const len=duration[kind],b=ctx.createBuffer(1,Math.ceil(rate*len),rate);
  const data=b.getChannelData(0),noise=randomStream(761);
  let low=0,mid=0,phase=0;
  for(let i=0;i<data.length;i++) {
    const t=i/rate,white=noise()*2-1;
    low+=.14*(white-low);
    mid+=.64*(white-mid);
    const band=mid-low;
    let v;
    if(kind==='chirp') {
      const u=t%.23;
      phase+=tau*(2450+910*sin(26*u)-690*t+76*sin(185*t))/rate;
      v=sin(phase)*sin(PI*min(1,u/.156))**2*(.56+.06*white);
    } else if(kind==='insect') {
      const pulse=sin(PI*min(1,t%.32/.2))**2;
      phase+=tau*(4210+102*sin(230*t)+55*white)/rate;
      v=pulse*(.5+.5*sin(277*t))*(.52*sin(phase)+.28*band);
    } else if(kind==='crack') {
      const snap=exp(-94*t)+.59*exp(-140*Math.abs(t-.044));
      v=snap*(band+.48*sin(2910*t));
    } else if(kind==='lap') {
      const u=t%.19;
      phase+=tau*(490+3240*u+39*white)/rate;
      v=(low+.22*band+.32*sin(phase)*exp(-34*u))*(.64+.34*sin(17*t));
    } else {
      v=(band+.18*white)*(.6+.18*sin(t*17)+.14*sin(t*91)+.08*sin(t*440));
    }
    const fade=kind==='crack'?min(1,t*1020,(len-t)*190):sin(PI*t/len)**2;
    data[i]=v*fade;
  }
  return b;
}

export function habitatMix(g,{x,y,z},height) {
  const map=g.W.vegetation.field.map;
  const i=Math.floor(x-map.x0),j=Math.floor(z-map.z0);
  const canopy=i<0||j<0||i>=map.width||j>=map.height?0:map.ground[2*(j*map.width+i)]/255;
  const bank=g.env.overWater(x,z)?0:g.parkLight.field.distance(x,z);
  const river=max(0,1-bank/40)**2*max(0,1-Math.abs(y-g.env.waterLevel)/34);
  const shade=canopy*max(0,1-height/24);
  const life=(1-.86*g.parkLight.weather.z)*max(0,1-height/47);
  return {river,shade,life:min(1,life)};
}

export class NatureSound {
  constructor(g) {
    this.g=g;
    this.random=randomStream(200107);
    this.buffers=new Map();
    this.active=0;
    this.nextMix=this.nextCall=this.nextBreeze=0;
  }
  play(kind,bus,volume,pan=0) {
    const {amb,voices,tourVoice}=this.g,c=amb.ctx;
    if(this.g.bench || this.g.paused || this.g.tour?.hold || globalThis.document?.hidden)return;
    if(!c || c.state!=='running' || !amb.levels.master || this.active>=5 || volume<.001)return;
    const effects=bus==='effects';
    if(!(effects?voices.levels.effects:amb.levels[bus]))return;
    const out=effects?voices.bus(bus):amb.bus[bus];
    if(!this.buffers.has(kind))this.buffers.set(kind,soundBuffer(c,kind));
    const s=c.createBufferSource(),gain=c.createGain(),p=c.createStereoPanner?.();
    s.buffer=this.buffers.get(kind);
    s.playbackRate.value=.9+.2*this.random();
    gain.gain.value=volume*(tourVoice?.utterance ? .42 : 1);
    s.connect(gain);
    if(p){p.pan.value=pan;gain.connect(p);p.connect(out);}
    else gain.connect(out);
    this.active++;
    s.onended=()=>{this.active--;s.disconnect();gain.disconnect();p?.disconnect();};
    s.start();
  }
  // Crossings follow the visible animal. Seeking to a shot must not replay
  // all the sounds leading up to it, or double the existing splash effect.
  action(kind,t,delta) {
    if(delta<=0||delta>.5)return;
    const at=mark=>t>=mark&&t-delta<mark;
    if(kind==='gumnut' && at(Math.floor(t/4.65)*4.65+2.35) ||
       kind==='twig' && at(6.93) || kind==='meal' && (at(.53)||at(2.33)))
      this.play('crack','effects',.14);
    if(kind==='preen' && (at(3.8)||at(6.3)||at(11.2)||at(14.7)||at(22)||at(25.6)) ||
       kind==='pup' && (at(4.7)||at(7.4)||at(15.3)||at(24.5)) ||
       kind==='reunion' && at(3.5))
      this.play('brush','effects',.058);
    if(kind==='lick' && (at(1.2)||at(4.7)))this.play('lap','effects',.037);
  }
  closeup() {
    const {lens,birdLife:b,foxLife:f}=this.g,s=lens?.active&&lens.shot;
    let kind='',t=0;
    if(s && s===b?.focus) {kind=b.phase;t=b.elapsed;}
    else if(s && s===f?.river?.focus && f.river.wet) {kind='lick';t=f.river.time-f.river.span;}
    else if(s && s===f?.nest?.focus && f.alert<.1) {kind='pup';t=18-18*Math.cos((f.time+10)/18);}
    if(kind && kind===this.lastKind)this.action(kind,t,t-this.lastTime);
    this.lastKind=kind;this.lastTime=t;
  }
  update(focus,height) {
    const g=this.g,{amb,tour}=g,c=amb.ctx;
    if(!c||c.state!=='running')return;
    const now=c.currentTime;
    const quiet=!g.started||g.paused||g.photo||g.bench||tour?.hold||tour?.ended||globalThis.document?.hidden;
    if(quiet) {
      this.lastKind='';
      if(!this.quiet) {
        amb.riverGain.gain.setTargetAtTime(0,now,.1);
        amb.cityGain.gain.setTargetAtTime(0,now,.1);
        this.quiet=true;
      }
      return;
    }
    this.closeup();
    if(!this.quiet && now<this.nextMix)return;
    this.quiet=false;this.nextMix=now+.12;
    const {river,shade,life}=habitatMix(g,focus,height);
    const duck=g.tourVoice?.utterance ? .38 : 1,night=g.W.atmo.night||0;
    amb.riverGain.gain.setTargetAtTime(.115*river*duck,now,.28);
    amb.cityGain.gain.setTargetAtTime((.043-.025*shade-.011*night)*duck,now,.5);
    if(now>=this.nextCall) {
      this.nextCall=now+2.9+this.random()*4.6;
      const insect=this.random()<night;
      this.play(insect?'insect':'chirp','birds',(.018+.016*shade)*life,this.random()*1.5-.75);
    }
    if(now>=this.nextBreeze) {
      this.nextBreeze=now+2.2+this.random()*3.5;
      if(river>.22 && this.random()<river)this.play('lap','river',.068*river,this.random()-.5);
      else this.play('leaves','wind',.058*shade*(.5+g.parkLight.weather.w),this.random()*1.4-.7);
    }
  }
}

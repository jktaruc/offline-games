// Habitat and close-ups use the position of the visible subject.
import { bearingPan } from './sound.js?v=dd21c0949f';
const {min,max}=Math;
function randomStream(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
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
    this.reset();
  }
  reset() {
    this.beds = new Map();
    this.lastKind = '';
    this.nextMix = this.nextCall = this.nextFlock = 0;
    this.quiet = true;
  }
  play(kind,bus,volume,pan=0) {
    const {amb,voices} = this.g;
    if (bus==='effects') {
      const name = {brush:'preen',lap:'drink',crack:'crack'}[kind];
      voices.effect(name,Math.min(.62,volume*5),.42,name,pan);
    } else {
      amb.play(kind,'ambience',volume,{pan,fade:1.4,rate:.98+.04*this.random(),gap:18,ttl:3});
    }
  }
  bed(id,level,pan) {
    const {amb} = this.g;
    const state = this.beds.get(id);
    if (state) {
      if (level < .008 || !amb.levels.ambience) {
        if (state.source) amb.stop(state.source,.8);
        this.beds.delete(id);
      } else if (state.source) {
        const {gain} = state.source.strip.gain;
        gain.setTargetAtTime(level,amb.ctx.currentTime,.45);
      }
      return;
    }
    if (level < .012 || !amb.levels.ambience) return;
    const slot = {};
    this.beds.set(id,slot);
    const valid = ()=>this.beds.get(id)===slot;
    amb.play(id,'ambience',level,{pan,loop:true,valid,ttl:Infinity,fade:.75,offset:this.random()*5})
      .then(source=>{
        if (source) slot.source=source;
        else if (valid()) this.beds.delete(id);
      });
  }
  // Crossings follow the visible animal. Seeking to a shot must not replay
  // all the sounds leading up to it, or double the existing splash effect.
  action(kind,t,delta) {
    if(delta<=0||delta>.5)return;
    const at=mark=>t>=mark&&t-delta<mark;
    if(kind==='gumnut' && at(Math.floor(t/4.65)*4.65+2.35) ||
       kind==='twig' && at(6.93))
      this.play('crack','effects',.14);
    if(kind==='preen' && (at(3.8)||at(6.3)||at(11.2)||at(14.7)||at(22)||at(25.6)) ||
       kind==='pup' && (at(4.7)||at(7.4)||at(15.3)||at(24.5)) ||
       kind==='reunion' && at(3.5))
      this.play('brush','effects',.058);
    if((kind==='fig'||kind==='graze') && (at(2.1)||at(9.7)||at(17.3))) this.g.voices.meal(kind);
    if(kind==='blossom' && (at(3)||at(12))) this.g.voices.meal('blossom');
    if((kind==='drink'||kind==='fountain'||kind==='lick') && (at(1.2)||at(4.7)))this.play('lap','effects',.037);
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
    const g=this.g,{amb,animal:a,voices}=g;
    if (!amb.audible) {
      if (!this.quiet) amb.silence();
      return;
    }
    this.closeup();
    const now=amb.ctx.currentTime;
    if (now<this.nextMix) return;
    this.quiet=false;this.nextMix=now+.25;
    const {river,shade,life}=habitatMix(g,focus,height);
    const night=g.dusk ? 1 : g.W.atmo.night||0;
    const rain=voices.rainLevel||0;
    this.bed('leaves',.115+.13*shade+.12*rain,-.18);
    this.bed('rain',.24*rain,.1);
    this.bed('river',.29*river,.32);
    this.bed('city',(.052-.032*shade)*(1-.34*night),.08);
    if (now>=this.nextCall) {
      this.nextCall=now+21+this.random()*13;
      this.play(this.random()<night?'night':'morning','ambience',(.085+.13*life)*(1-.72*rain),this.random()-.5);
    }
    if (a.state==='climb' && Math.abs(a.climbV)>.05) voices.step();
    if (now>=this.nextFlock && a.species.id==='cockatoo' && night<.4 && !amb.ducked) {
      this.nextFlock=now+19+this.random()*26;
      const centre=g.flock.centre();
      const dx=centre.x-focus.x,dz=centre.z-focus.z;
      const distance=Math.hypot(dx,dz);
      if (distance<95 && !g.feather && !g.tour)
        amb.play('flock','calls',.21*(1-distance/95),{pan:bearingPan(g,centre,focus),gap:26,fade:1});
    }
  }
}

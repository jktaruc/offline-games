import {manual, wildRecord} from './wild-memory.js?v=753c2b5710';
import {actionsFor, response, signalSound} from './wild-signals.js?v=753c2b5710';
import {canSignalCompanion, companionConfidence, completeCompanionSignal,
  cancelCompanionSignal, temperament} from './wild-temper.js?v=753c2b5710';

const cast = {
  birds:[['Kip','Playful'],['Luma','Affectionate']],
  foxes:[['Pico','Playful'],['Fern','Shy']],
  nursery:[['Mother','Cautious']]
};
const residents=group=>group==='birds'||group==='foxes';
function safe(g) {
  const w=g.eco?.weather;
  return manual(g) && g.mode==='free' && !g.sky?.danger && !g.growth?.piloting &&
    w?.phase!=='storm' && w?.phase!=='building' && !(w?.storm>.28);
}
function spirited(action) {
  return ['play','chase','food','twig','groom'].includes(action);
}

// Only the four residents carry recognition across reloads. Family members
// use the existing per-generation visit history. Keep alarms temporary.
export class Communication {
  constructor(g) {
    this.g=g;
    this.reset();
  }
  reset() {
    this.cancel();
    this.watchful={};
    this.last=null;
    this.chase=null;
    this.friend=1;
    this.chosen={birds:0,foxes:0,nursery:0};
  }
  cancel() {
    if(this.cue?.company)cancelCompanionSignal(this.cue.company,this.cue);
    this.cue=null;
  }
  cueFor(shot) {
    return shot && this.cue?.shot===shot ? this.cue : null;
  }
  forCompany(c) {
    return c && this.cue?.company===c ? this.cue : null;
  }
  companionIndex() {
    const g=this.g,c=g.pair?.company;
    if(!c)return -1;
    if(canSignalCompanion(g,c,this.friend))return this.friend;
    if(canSignalCompanion(g,c,1-this.friend))return 1-this.friend;
    return -1;
  }
  group(shot) {
    const g=this.g;
    if(!shot || !safe(g))return null;
    if(shot===g.lens?.companion && this.companionIndex()>=0)return 'company';
    if(g.animal.species.id==='cockatoo') {
      if(shot===g.birdLife?.focus && g.birdLife.canRespond?.() &&
         !g.playmates.birds.cautious && shot.point.distanceToSquared(g.animal.pos)<=44*44)return 'birds';
    } else if(g.animal.species.id==='flyingfox') {
      const {nest,play}=g.foxLife;
      if(shot===nest?.focus && nest.root.visible && !nest.blocked)return 'nursery';
      if(shot===play?.focus && play.root.visible && !play.blocked && !g.playmates.foxes.cautious &&
         shot.point.distanceToSquared(g.animal.pos)<=44*44)return 'foxes';
    }
    return null;
  }
  target(group,index) {
    const g=this.g;
    if(group==='company'){
      const company=g.pair.company;
      if(!canSignalCompanion(g,company,index))return null;
      const profile=company.profiles[index];
      const recent=this.last?.company===company && this.last.name===profile.name &&
        this.last.reply==='yes' && ['contact','comfort'].includes(this.last.action) &&
        g.t-this.last.end<24;
      return {index,name:profile.name,trait:temperament(g,profile).name,company,
        actor:company.members[index].a,known:recent || companionConfidence(g,company,index)};
    }
    const resident=cast[group]?.[index];
    if(!resident)return null;
    const [name,trait]=resident;
    return {index,name,trait,known:this.recognises(group,index) || !!g.playmates[group]?.familiar};
  }
  recognises(group,index) {
    if(!residents(group))return false;
    const r=this.g.rec().wild?.voices;
    return r?.v===1 && r.heard?.[index]===true;
  }
  remember(cue) {
    const g=this.g;
    if(!residents(cue.group) || this.recognises(cue.group,cue.index))return;
    const r=wildRecord(g);
    if(r.voices?.v>1)return;
    const heard=[0,1].map(i=>this.recognises(cue.group,i));
    heard[cue.index]=true;
    r.voices={v:1,heard};
    g.persist();
  }
  begin(action,index) {
    const g=this.g,lens=g.lens;
    if(this.cue || !lens?.active || !lens.canWatch())return false;
    const shot=lens.shot,group=this.group(shot);
    if(!group || !actionsFor(group).includes(action) || (index!==0 && index!==1))return false;
    const target=this.target(group,index);
    if(!target)return false;
    if(group==='company')this.friend=index;
    else this.chosen[group]=index;
    const previous=this.last;
    const repeat=spirited(action) && previous?.name===target.name &&
      previous.action===action && g.t-previous.end<3.5;
    const uneasy=g.t<this.watchful[group] || (g.playmates[group]?.wary && !target.known);
    const answer=response(action,target.trait,target.known,uneasy,repeat);
    const kind=action==='chase'?'play':action;
    this.cue={...target,...answer,group,shot,kind,action,t:0,answering:false,
      player:g.animal,bird:g.animal.species.id==='cockatoo'};
    this.chase=null;
    signalSound(g,kind);
    return true;
  }
  update(dt) {
    const g=this.g,c=this.cue;
    if(!c)return;
    if(!g.lens.active || g.lens.shot!==c.shot || c.player!==g.animal ||
       this.group(c.shot)!==c.group || !g.lens.canWatch() ||
       (c.company && (c.company!==g.pair.company || c.company.members[c.index]?.a!==c.actor ||
         !canSignalCompanion(g,c.company,c.index))))return this.cancel();
    c.t+=dt;
    if(!c.answering && c.t>=c.delay) {
      c.answering=true;
      if(c.reply==='yes')signalSound(g,c.kind,true,c.index);
    }
    if(c.kind==='contact' && c.reply==='yes' && !c.echo && (c.group==='nursery'||c.group==='foxes') &&
       c.t>=c.delay+(c.group==='nursery'?.61:c.familiar?.42:.72)) {
      c.echo=true;
      signalSound(g,'contact',true,1-c.index);
    }
    if(c.t<c.duration)return;
    const accepted=c.company ? completeCompanionSignal(g,c.company,c) : c.reply==='yes';
    this.cue=null;
    this.last={name:c.name,action:c.action,end:g.t,reply:c.reply,group:c.group,company:c.company};
    if(!accepted)return;
    if(c.kind==='alarm')this.watchful[c.group]=g.t+12;
    else {
      this.watchful[c.group]=0;
      this.remember(c);
    }
    if(c.action==='chase') {
      this.chase={company:c.company,invited:g.t,index:c.index,elapsed:0};
      g.lens.close();
      g.hud.toast(c.name+' is ready! Take off to start the chase.',3600);
    }
  }

  // Follower steering only. Keep the player's stick, flap and landing
  // handling untouched. A warning or real journey takes priority.
  fly(dt) {
    const chase=this.chase;
    if(!chase)return;
    const g=this.g,c=chase.company;
    const stop=()=>{this.chase=null;};
    if(c!==g.pair?.company || !safe(g) || c.warning || c.rescue || c.trip ||
       g.encounters?.active || c.scout?.away || c.scout?.active ||
       c.plans.some(p=>p.leader || p.guide.active || p.avoidGround))return stop();
    if(g.animal.state!=='fly') {
      if(chase.elapsed || g.t-chase.invited>18)return stop();
      return;
    }
    if(!chase.elapsed)signalSound(g,'play',true,chase.index);
    chase.elapsed+=dt;
    if(chase.elapsed>=13)stop();
  }
}

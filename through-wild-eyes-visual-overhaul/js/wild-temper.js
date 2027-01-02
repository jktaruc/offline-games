// A bird or bat keeps its character when its role in the family changes.
// Flight spacing is an offset in metres. A positive value hangs further back.
import {family, manual} from './wild-family.js?v=753c2b5710';
import {closed} from './wild-goals.js?v=753c2b5710';
import {dangerAt} from './wild-scout.js?v=753c2b5710';
import {socialPose, clearSocialPose, signalPose} from './ronin-wildlife/social-motion.js?v=753c2b5710';

import {character} from './wild-character.js?v=753c2b5710';

export function temperament(g,profile) {
  const type=character(profile.name);
  const f=family(g),role=profile.role;
  const known=f.bonds[role]?.includes('rescued') ||
    f.journal.some(e=>e.gen===f.gen && e.role===role && e.event==='rescued');
  return type[known?1:0];
}

// Keep experiences from a single play session across parting and recalling.
// The life object is a weak key, so resetting a save cannot transfer a bond.
const sessions=new WeakMap();
function companyMemory(g) {
  if(g.mode!=='free')return null;
  const life=g.rec().life;
  let memory=sessions.get(life);
  if(!memory || memory.gen!==life.gen || memory.species!==g.animal.species.id) {
    memory={gen:life.gen,species:g.animal.species.id,last:null,run:0,friends:new Map()};
    sessions.set(life,memory);
  }
  return memory;
}

function finishVisit(s) {
  const m=s.memory;
  if(!m || !s.gesture)return;
  const {name,request}=s.gesture;
  const friend=m.friends.get(name) || {turns:0,next:0,invited:false};
  friend.turns=Math.min(2,friend.turns+1);
  friend.next=(friend.next+1)%s.gesture.cycle;
  if(request)friend.invited=true;
  m.friends.set(name,friend);
  m.run=m.last===name?Math.min(2,m.run+1):1;
  m.last=name;
}

function choosePartner(g,c,m,request) {
  const [scout,close]=c.profiles;
  // Someone with a strong connection may go twice. Always leave the
  // other companion a turn if both stay within greeting distance.
  if(m.run>=2)return m.last===close.name?0:1;
  const {bonds}=family(g);
  const preference=p=>{
    const friend=m.friends.get(p.name);
    const prior=(friend?.turns||0)+(friend?.invited?1:0);
    const waiting=!request && m.last===p.name?1.5:0;
    return prior+.4*bonds[p.role].length-waiting;
  };
  return preference(scout)>preference(close)?0:1;
}

export function companionship(g,p) {
  if(g.mode!=='free')return '';
  const active=g.pair?.company?.social;
  const cue=active?.gesture;
  if(cue?.name===p.name) {
    if(active.style==='play')return p.name+(cue.leads?' invites you to play.':' copies your movements.');
    if(active.style==='groom')return p.name+' is grooming beside you.';
    return p.name+' is settling beside you.';
  }
  const life=g.rec().life, memory=sessions.get(life);
  if(!memory || memory.gen!==life.gen || memory.species!==g.animal.species.id)return '';
  const friend=memory.friends.get(p.name);
  if(!friend)return '';
  if(friend.turns===1)return p.name+' settles sooner after spending time with you.';
  return p.name+(character(p.name)[0].name==='Shy'?
    ' now feels safe enough to play with you.':' recognises you and is quick to join in.');
}

// Social cues are local to a single pair. No movement, rewards, timers outside
// the simulation or position changes are needed for either participant.
const duration={groom:4.2,play:3.2,rest:4.8,reunion:4};
function settled(g,a) {
  if (!a || (a.state!=='ground' && a.state!=='perch' && a.state!=='hang') ||
      a.hop || a.walk || a.call>0 || a.feedT>0 || a.feedAnim>0 || a.gift) return false;
  if (a.state!=='ground' && (!a.site || closed(g,a.site.tree))) return false;
  const danger=dangerAt(g,a.pos);
  return !danger || (a.state!=='ground' && danger.kind!=='crew');
}
function available(g,c) {
  const scout=c.scout;
  return manual(g) && !g.sky?.danger && !g.encounters?.active && !c.trip && !c.rescue && !c.warning &&
    !scout?.active && !scout?.away && scout?.phase!=='out' && scout?.phase!=='waiting' &&
    g.eco.weather.phase!=='storm' && g.eco.weather.phase!=='building' && settled(g,g.animal);
}
function nearby(g,c,i,reunion) {
  const a=g.animal,b=c.members[i]?.a;
  if (i===0 && c.scout?.phase==='return') return false;
  if (!settled(g,b) || b.state!==a.state) return false;
  if (reunion) return i===1 && a.pos.distanceTo(b.pos)<=12;
  return (a.state==='ground' || a.site.tree===b.site.tree) &&
    a.pos.distanceTo(b.pos)<=temperament(g,c.profiles[i]).comfort;
}

// A call can reach a shy animal at the far end of the family tree, even
// when it would not approach for an unsolicited greeting.
function inEarshot(g,c,i) {
  const a=g.animal,b=c.members[i]?.a;
  if(!b || b===a || !c.profiles[i] || b.species.id!==a.species.id || b.state!==a.state ||
      !settled(g,b) || b.model?.root?.visible===false || (i===0 && c.scout?.phase==='return'))return false;
  return (a.state==='ground' || a.site.tree===b.site.tree) && a.pos.distanceToSquared(b.pos)<=36;
}

export function canSignalCompanion(g,c,i) {
  if(!c || c!==g.pair?.company || g.mode!=='free' || g.growth?.piloting || !available(g,c))return false;
  const a=g.animal;
  if(a.species.id!=='cockatoo' && !(a.species.id==='flyingfox' && a.state==='hang'))return false;
  const age=g.t-c.reunionAt;
  if(c.social?.style==='reunion' || (age>=0 && age<12 && c.social?.lastReunion!==c.reunionAt))return false;
  return (i===0 || i===1) && inEarshot(g,c,i);
}

export function companionConfidence(g,c,i) {
  const p=c?.profiles[i];
  if(!p || g.mode!=='free')return false;
  return temperament(g,p).confident || companyMemory(g).friends.get(p.name)?.turns>=2;
}

export function stopSocial(c) {
  const s=c?.social;
  if (!s) return;
  if (s.style) {
    clearSocialPose(s.player);
    clearSocialPose(s.partner);
    clearSocialPose(s.listener);
  }
  s.dialogue=s.listener=null;
  s.style=s.player=s.partner=s.gesture=null;
  s.index=-1;
  s.elapsed=0;
}

export function cancelCompanionSignal(c,cue) {
  if(!cue || c?.social?.dialogue!==cue)return;
  stopSocial(c);
  c.social.quiet=3;
}

export function completeCompanionSignal(g,c,cue) {
  const s=c?.social;
  if(!cue || s?.dialogue!==cue || !(cue.t>=cue.duration))return false;
  const accepted=cue.reply==='yes' && canSignalCompanion(g,c,cue.index) &&
    c.members[cue.index].a===cue.actor && s.player===g.animal && s.memory===companyMemory(g);
  // A warning draws attention but is not a quiet visit.
  if(accepted && cue.kind!=='alarm') {
    const p=c.profiles[cue.index];
    finishVisit({memory:s.memory,gesture:{name:p.name,cycle:temperament(g,p).cycle.length,request:true}});
  }
  cancelCompanionSignal(c,cue);
  return accepted;
}

function respond(g,c,s,cue) {
  const {index,actor}=cue;
  if(!canSignalCompanion(g,c,index) || actor!==c.members[index].a) {
    stopSocial(c);
    return false;
  }
  if(s.dialogue!==cue) {
    stopSocial(c);
    s.dialogue=cue;
    s.player=g.animal;
    s.partner=actor;
    s.style='signal';
    s.index=index;
    s.memory=companyMemory(g);
  }
  const other=1-index;
  const listener=inEarshot(g,c,other)?c.members[other].a:null;
  if(s.listener!==listener)clearSocialPose(s.listener);
  s.listener=listener;
  return signalPose(s.player,actor,listener,cue,!!g.save.settings.reduced);
}

function social(g,c,dt,request) {
  if (!c) return false;
  if (!available(g,c)) {
    stopSocial(c);
    return false;
  }
  const s=c.social??={style:null,index:-1,elapsed:0,cycle:[0,0],quiet:0};
  const cue=g.communication?.forCompany?.(c);
  if(cue && s.style!=='reunion')return !request && respond(g,c,s,cue);
  if(s.dialogue)cancelCompanionSignal(c,s.dialogue);
  if(!s.style)s.memory=companyMemory(g);
  const age=g.t-c.reunionAt;
  const reunion=age>=0 && age<12 && s.lastReunion!==c.reunionAt;
  if (s.style) {
    if (request) return false;
    s.elapsed+=dt;
    const ready=!reunion && nearby(g,c,s.index,s.style==='reunion');
    if (!ready || s.elapsed>=duration[s.style]) {
      if(ready)finishVisit(s);
      stopSocial(c);
      s.quiet=10;
      if (!reunion) return false;
    }
  }
  if (!s.style) {
    s.quiet=Math.max(0,s.quiet-dt);
    if (s.quiet && !request && !reunion) return false;
    // A rescue takes priority over every ordinary invitation.
    const close=nearby(g,c,1,reunion);
    const scout=!reunion && nearby(g,c,0,false);
    const i=close && scout && s.memory ? choosePartner(g,c,s.memory,request) : close?1:scout?0:-1;
    if (i!==s.index) {s.index=i;s.elapsed=0;}
    if (i<0) return false;
    const profile=c.profiles[i],t=temperament(g,profile);
    const friend=s.memory?.friends.get(profile.name);
    const turns=friend?.turns||0;
    const familiar=turns>=2 || t.confident;
    const wait=t.wait*(turns>=2 ? .58 : turns ? .79 : 1);
    s.elapsed+=dt;
    if (!request && !reunion && s.elapsed<wait) return false;
    s.style=reunion?'reunion':t.cycle[s.memory ? friend?.next||0 : s.cycle[i]++%t.cycle.length];
    if(!reunion && s.memory) {
      // Shy animals only offer wing play after repeated quiet visits or a
      // remembered rescue. They still alternate play with rest and grooming.
      if(t.name==='Shy' && familiar && (friend?.next===2 || !turns))s.style='play';
      s.gesture={name:profile.name,kind:t.name,cycle:t.cycle.length,request,familiar,
        leads:!request && (t.name!=='Shy' || familiar)};
    }
    if (reunion) s.lastReunion=c.reunionAt;
    s.player=g.animal;s.partner=c.members[i].a;s.elapsed=0;
  }
  const active=socialPose(s.player,s.partner,s.style,s.elapsed/duration[s.style],!!g.save.settings.reduced,s.gesture);
  if (!active) stopSocial(c);
  return active;
}
export function requestSocial(g,company) {return social(g,company,0,true);}
export function updateSocial(g,company,dt) {return social(g,company,dt,false);}

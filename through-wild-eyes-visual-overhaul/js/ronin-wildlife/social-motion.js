// Pairs acknowledge one another from their actual grips. A cue contains only
// weights, never a reference to the other actor, a stored pose or a target.
import {sideOf} from './family-motion.js?v=39153a235b';
import {signalVoice} from '../wild-signals.js?v=39153a235b';
import {MathUtils as M} from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const rise=M.smoothstep;
const beat=(t,start,peak,stop)=>rise(t,start,peak)*(1-rise(t,peak,stop));
const styles=['groom','rest','play','reunion'];
const still=a=>a && !a.hop && !a.walk && !a.gift && !a.feedAnim && !(a.feedT>0) &&
  (a.species.id==='cockatoo' ? a.state==='perch'||a.state==='ground' :
    a.species.id==='flyingfox' && a.state==='hang');

export function clearSocialPose(a) {
  if (a?.socialCue) a.socialCue=null;
}

// Check again at draw time. The player can launch, hop or start a meal
// between company decisions. Do not pan the camera or synthesize a call.
export function socialFrame(a) {
  if (!a.socialCue) return null;
  if (!still(a) || a.state!==a.socialCue.state) {
    clearSocialPose(a);
    return null;
  }
  if (a.crestAlarm>.7 || (!a.ai && Math.abs(a.lookYaw)>.09)) return null;
  return a.socialCue;
}

function reply(a,b,style,t,second,quiet,space) {
  const cue=a.socialCue ||= {};
  cue.state=a.state;
  cue.style=style;
  cue.voice=0;
  // Stagger the imitation. Both animals finish before the end of the
  // encounter, even when the player is perched on a different branch.
  const p=t-(second ? .115 : 0);
  const watch=rise(p,0,.105)*(1-rise(p,.685,.88));
  const side=sideOf(a,b.pos);
  const check=beat(p,.015,.115,.23);
  const playful=style==='play', welcome=style==='reunion';
  const first=beat(p,.09,.175,.31);
  const answer=beat(p,.32,.425,.56);
  const settle=rise(p,.13,.32)*(1-rise(p,.63,.815));
  const groom=style==='groom', rest=style==='rest';
  // Keep the bill clear of the companion. Each bird preens its own
  // shoulder and each hanging fox unwraps its own wrist.
  cue.groom=groom ? settle : 0;
  cue.resting=rest ? settle : 0;
  cue.stretch=playful && !quiet && space ? .64*beat(p,.30,.49,.72) : 0;
  const glance=watch*(groom||rest ? 1-settle : 1);
  cue.look=-side*glance*(quiet ? .46 : 1);
  cue.listen=side*(quiet ? .38*glance : .62*glance+.34*check);
  cue.crest=quiet ? .29*check : Math.max((welcome ? .94 : .64)*check,(welcome||playful) ? .69*answer : 0);
  // A bow eliciting a reply is distinct from a quiet check before sleep.
  // Use the rigs' opposite chin pivots for upright and inverted animals.
  cue.nod=quiet ? .18*beat(p,.03,.23,.48) : playful ? .92*first+.76*answer :
    welcome ? .7*first+.4*answer : .25*check;
}

// Only named companions have these accents. They use the existing head,
// crest, ear and wing rig weights, so bark contacts stay under the motor.
function manner(a,b,gesture,t,room) {
  const cue=a.socialCue, side=sideOf(a,b.pos);
  const lean=gesture.familiar?1:.72;
  switch(gesture.kind) {
    case 'Playful': {
      if(cue.style!=='play')break;
      // Cloud gives three quick bobs, the last accompanied by a crest fan.
      const bounce=beat(t,.05,.14,.24)+beat(t,.24,.33,.42)+beat(t,.43,.57,.78);
      cue.nod=.94*bounce;
      cue.crest=Math.max(cue.crest,.97*beat(t,.33,.515,.74));
      if(room)cue.stretch=.81*beat(t,.29,.48,.7);
      break;
    }
    case 'Adventurous': {
      // Wattle cranes down to inspect the bark and checks back.
      const scan=beat(t,.02,.17,.34);
      cue.nod=Math.max(cue.nod,.97*scan);
      cue.crest=Math.max(cue.crest,.9*scan);
      cue.groom*=rise(t,.24,.39);
      cue.look=M.lerp(cue.look,side<0 ? -.92 : .92,scan);
      break;
    }
    case 'Cautious': {
      // Nectar checks a sound on either side before tending a wrist.
      const first=beat(t,.005,.08,.18),next=beat(t,.13,.22,.36);
      const sign=side<0?-1:1;
      cue.listen=cue.listen*(1-first-next)+sign*(first-next);
      cue.look*=1-first;
      cue.groom*=rise(t,.22,.36);
      break;
    }
    case 'Shy': {
      // Silk peeks out of a loose wrap before relaxing again.
      const peek=beat(t,.24,.39,.56);
      cue.resting*=1-.74*peek;
      cue.look=lean*(cue.look*(1-peek)-side*peek);
      cue.listen=lean*(cue.listen*(1-peek)+side*peek);
      cue.nod*=lean;
      cue.stretch*=.76;
      break;
    }
  }
}

export function socialPose(player,companion,style,phase,reducedMotion=false,gesture=null) {
  if (!Number.isFinite(phase) || phase<0 || phase>=1 || !styles.includes(style) ||
      !still(player) || !still(companion) || player===companion ||
      player.species.id!==companion.species.id || player.pos.distanceTo(companion.pos)>14) {
    clearSocialPose(player);
    clearSocialPose(companion);
    return false;
  }
  const room=player.pos.distanceToSquared(companion.pos)>1;
  const leads=!!gesture?.leads;
  reply(player,companion,style,phase,leads,reducedMotion,room);
  reply(companion,player,style,phase,!leads,reducedMotion,room);
  if(gesture && !reducedMotion)manner(companion,player,gesture,phase-(leads?0:.115),room);
  return true;
}

// A signal starts on the player. The chosen animal first listens, then
// answers in its own time. A bystander can pick up the exchange a beat later.
function signalFrame(a,b,signal,role,quiet,clearance) {
  const cue=a.socialCue ||= {}, {kind,delay,reply,t,duration}=signal;
  const lead=role==='player', listener=role==='listener';
  const side=sideOf(a,b.pos),bird=a.species.id==='cockatoo';
  const u=lead ? t : t-delay-(listener ? .38 : 0);
  const watch=rise(t,0,.28)*(1-rise(t,duration-.63,duration));
  const point=side*watch;
  const listening=lead ? 0 : beat(t,.03,.35,.91);
  const note=beat(u,0,.28,.65);
  const answer=beat(u,.52,.87,1.24);
  cue.state=a.state;
  cue.style=kind;
  cue.voice=lead || (!listener && reply==='yes') ? signalVoice(kind,u,bird) : 0;
  cue.groom=cue.stretch=cue.resting=cue.nod=0;
  cue.look=-.86*point;
  cue.listen=point*(.54+.42*listening);
  cue.crest=.39*listening;
  if(u>=0) {
    if(!lead && reply!=='yes') {
      // A hesitant animal peeks back. A refusal turns its gaze away and
      // leaves the other member watching rather than joining a rejected game.
      if(!listener) {
        const shy=reply==='wait',turn=beat(u,0,.63,shy?1.4:2.34);
        cue.look=M.lerp(cue.look,side>0?.91:-.91,turn);
        cue.resting=shy ? .62*turn : 0;
        cue.nod=shy ? .4*beat(u,1.1,1.54,2) : 0;
        cue.crest=shy ? .25*answer : .91*turn;
        cue.stretch=!bird && !shy ? .64*turn : 0;
        cue.listen=point*(1-1.8*turn);
      }
    } else if(kind==='alarm') {
      // Follow the alert across the canopy, then check the other side.
      const scan=beat(u,0,.49,1.03)-beat(u,.91,1.48,2.16);
      cue.crest=rise(u,0,.18)*(1-rise(u,1.36,2.31));
      cue.listen=scan;
      cue.look=(side<0?-1:1)*.98*scan;
      cue.nod=-.48*cue.crest;
    } else if(kind==='contact') {
      cue.nod=.75*note+.43*answer;
      cue.crest=Math.max(cue.crest,.95*note+.45*answer);
      cue.listen=(side<0?-1:1)*(.94*note-.72*answer);
    } else if(lead && reply!=='yes' && t>delay) {
      cue.nod=.31*beat(u,delay,delay+.6,delay+1.26);
    } else if(kind==='play') {
      const bounce=note+answer+beat(u,1.13,1.58,2.03);
      cue.crest=Math.max(cue.crest,.94*bounce);
      cue.nod=(bird ? .92 : .54)*bounce;
      cue.stretch=(bird ? .59 : .86)*beat(u,.16,1.03,2.37);
      if(!listener && reply==='yes') {
        const echo=beat(t,delay+2.1,delay+(lead?2.66:3.19),delay+(lead?3.23:3.91));
        cue.nod=Math.max(cue.nod,.88*echo);
        cue.crest=Math.max(cue.crest,.95*echo);
        if(!bird)cue.stretch=Math.max(cue.stretch,.78*echo);
      }
    } else if(kind==='groom') {
      // The player preens first. Their companion copies the shoulder or
      // wrist stroke without leaving its own perch.
      cue.nod=.4*note;
      cue.groom=listener?0:rise(u,.36,1.1)*(1-rise(u,2.42,3.25));
      cue.look*=1-cue.groom;
    } else if(kind==='comfort') {
      cue.nod=.41*beat(u,0,.58,1.12);
      cue.resting=rise(u,.55,1.52)*(1-rise(u,3.04,4.2));
      cue.look*=1-cue.resting;
    } else if(kind==='food') {
      // A double dip indicates the ground or a spray of fruit. Actual
      // sharing and consumption stay with the existing foraging system.
      const dip=beat(u,.13,.69,1.16)+beat(u,1.32,1.97,2.47);
      cue.nod=dip;
      cue.crest=.57*answer;
      cue.look*=1-dip;
      cue.listen=point*(1-dip);
    }
  }
  const scale=watch*(listener ? .68 : 1);
  cue.crest*=scale*(quiet ? .34 : 1);
  cue.nod*=scale*(quiet ? .18 : 1);
  cue.stretch*=quiet ? 0 : scale*clearance;
  cue.look*=quiet ? .44 : 1;
  cue.listen*=quiet ? .42 : 1;
  cue.resting*=scale;
  cue.groom*=scale;
}

// Short boughs allow a bow but no wing extension. Each animal checks
// clearance from both neighbours, including the member watching quietly.
const clearance=(a,b)=>b ? rise(a.pos.distanceToSquared(b.pos),.55*.55,1.12*1.12) : 1;
export function signalPose(player,companion,listener,signal,quiet) {
  const room=clearance(player,companion);
  const far=clearance(player,listener),across=clearance(companion,listener);
  signalFrame(player,companion,signal,'player',quiet,Math.min(room,far));
  signalFrame(companion,player,signal,'partner',quiet,Math.min(room,across));
  if(listener)signalFrame(listener,player,signal,'listener',quiet,Math.min(far,across));
  return true;
}

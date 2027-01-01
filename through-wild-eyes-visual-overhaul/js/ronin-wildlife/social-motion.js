// Pairs acknowledge one another from their actual grips. A cue contains only
// weights, never a reference to the other actor, a stored pose or a target.
import {sideOf} from './family-motion.js?v=cb78b3e29f';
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

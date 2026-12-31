// Pairs acknowledge one another from their actual grips. A cue contains only
// weights, never a reference to the other actor, a stored pose or a target.
import {sideOf} from './family-motion.js?v=12976e29d6';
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

export function socialPose(player,companion,style,phase,reducedMotion=false) {
  if (!Number.isFinite(phase) || phase<0 || phase>=1 || !styles.includes(style) ||
      !still(player) || !still(companion) || player===companion ||
      player.species.id!==companion.species.id || player.pos.distanceTo(companion.pos)>14) {
    clearSocialPose(player);
    clearSocialPose(companion);
    return false;
  }
  const room=player.pos.distanceToSquared(companion.pos)>1;
  reply(player,companion,style,phase,false,reducedMotion,room);
  reply(companion,player,style,phase,true,reducedMotion,room);
  return true;
}

// All cues are transient. Neither the save, the food ledger nor any
// navigation target is derived from a rig or from the lifetime of a pose.
import {MathUtils as M} from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function sideOf(a, point) {
  if (!point) return 0;
  const x=point.x-a.pos.x, z=point.z-a.pos.z, d=Math.hypot(x,z);
  return ((Math.cos(a.yaw)*x-Math.sin(a.yaw)*z)/Math.max(.12,d))
    *(1-M.smoothstep(a.pos.distanceTo(point),3,14));
}

export function offerGesture(a, recipient, kind) {
  a.gift={age:0,state:a.state,side:sideOf(a,recipient.pos)};
  recipient.gift={age:0,state:recipient.state,side:sideOf(recipient,a.pos),kind};
}

export function clearGesture(a) {
  if (!a) return;
  a.gift=null;
  a.familyView=null;
  a.listenSide=0;
  a.crestAlarm=0;
  if (a.ai) a.feedAnim=0;
}

export function mealPose(a,dt) {
  const gift=a.gift;
  if (!gift) return null;
  const t=gift.age+=dt;
  if (t>=1.85 || gift.state!==a.state || a.feedT>0 || a.hop) {
    a.gift=null;
    if(a.ai) a.feedAnim=0;
    return null;
  }
  // Look across first. The giver dips once and the recipient takes
  // several small bites at the actual lawn or flowering branch.
  const ramp=M.smoothstep;
  gift.look=-gift.side*ramp(t,0,.22)*(1-ramp(t,.74,1.48));
  gift.bite=gift.kind ? ramp(t,.17,.43)*(1-ramp(t,1.22,1.77)) : 0;
  gift.nod=gift.kind ? 0 : ramp(t,.05,.3)*(1-ramp(t,.31,.72));
  return gift;
}

// Frame just the giver and recipient at a nearby patch, where the default
// portrait chase view can exclude the companion entirely.
export function sharedView(g,a,friend) {
  if (friend && g.growth?.actor===friend && a.state===friend.state && friend.pos.distanceTo(a.pos)<4 &&
      (a.site || a.state==='ground')) return g.growth.groupView()||friend.pos;
  const social=g.pair?.company?.social;
  if (social?.style && social.partner?.state===a.state && a.pos.distanceTo(social.partner.pos)<=2.6)
    return social.partner.pos;
  const trip=g.pair?.company?.trip;
  if (!friend || (a.state!=='ground' && a.state!=='hang') || friend.state!==a.state ||
      (!a.gift && !(trip?.state.step==='meal' && trip.canOffer())) ||
      a.pos.distanceTo(friend.pos)>2.6) return null;
  return friend.pos;
}

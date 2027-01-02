// Plant a paw or a splayed reptile foot in the animal's local frame.
// Skin and joints move. This solver never changes position or collision.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { stride } from './contact.js?v=7f26312366';

const { abs, sin, cos, PI, max, min } = Math;
const V = T.Vector3;
export function stance(body, legs, reptile) {
  const axis = new V(),
    pole = new V(),
    joint = new V(),
    local = new V();
  const inv = new T.Quaternion(), parent = new T.Quaternion();
  const chain = legs.map(({ hip, knee, front, side, paw }) => {
    const pad = reptile
      ? new V(side * 0.01, -0.03, front ? -0.011 : 0.002)
      : new V(0, -0.052, front ? -0.026 : -0.009);
    const upper = knee.position.clone();
    const a = upper.length(),
      b = pad.length();
    const sole = hip.position.clone().add(upper).add(pad);
    const preference = new V(side * (reptile ? 0.9 : 0.12), reptile ? 0.47 : 0, front ? 1 : -1);
    return {
      hip,
      knee,
      front,
      side,
      paw,
      pad: pad.normalize(),
      upper: upper.normalize(),
      a,
      b,
      sole,
      preference,
    };
  });
  let phase = 0,
    amplitude = 0;
  return (s) => {
    const climbing = s.mode === 'climb';
    const branch = !reptile && s.mode === 'branch';
    // The brushtail turns head down. A dragon backs down the trunk.
    const v = climbing ? (reptile ? s.climbV || 0 : abs(s.climbV || 0)) : s.walk || 0;
    const fast = s.mode === 'ground' && v >= (reptile ? 2.2 : 1.6);
    const length = fast ? (reptile ? .37 : .52) : climbing ? (reptile ? 0.064 : 0.127) : reptile ? 0.109 : 0.205;
    const walking = (climbing || branch || s.mode === 'ground') &&
      !s.feed && !s.call;
    if (!walking) {
      for (const { paw } of chain) paw?.quaternion.identity();
      amplitude = 0;
      return;
    }
    phase = (phase + (v * s.dt) / length) % 1;
    amplitude += (+(abs(v) > 0.02) - amplitude) * (1 - Math.exp(-s.dt * 18));
    inv.copy(body.quaternion).invert();
    const r = max(0.014, min(0.22, s.contact?.radius || 0.05));
    for (const { hip, knee, front, side, pad, upper, a, b, sole, preference, paw } of chain) {
      if (fast && reptile && front) {
        // Forelimbs tuck on a two-legged sprint.
        paw?.quaternion.identity();
        continue;
      }
      // Short ground duty at speed. A bound lands in two close pairs,
      // while the dragon alternates hind feet. Re-map only the swing time.
      const offset = fast && !reptile ? (front ? .5 : 0) + (side > 0 ? .056 : 0) :
        (side === 1) === !!front ? .5 : 0;
      const cycle = phase + offset;
      const u = cycle - Math.floor(cycle);
      const duty = fast ? .165 : .5;
      const swing = max(0, (u - duty) / (1 - duty));
      const lift = sin(swing * PI) ** 2 * amplitude;
      const advance = fast ? u - duty / 2 - swing * swing * (3 - 2 * swing) : stride(cycle);
      const centre = fast && reptile ? .043 : fast || climbing ? hip.position.z : sole.z;
      const z = centre + advance * length * amplitude;
      const rise = lift * (reptile ? 0.009 : 0.021);
      let x = branch ? side * min(abs(sole.x), r * 0.57) :
        reptile ? sole.x * (fast ? .63 : climbing ? .79 : .94) : sole.x;
      if (climbing) {
        // The controller follows bark with a 50 mm stand-off. Work in
        // trunk coordinates so neither the step nor the lift follows torso bob.
        const up = body.rotation.y > PI * 0.5 ? -1 : 1;
        const bark = s.contact?.trunk;
        const curve = bark ? bark - Math.sqrt(max(0, bark * bark - x * x)) : 0;
        axis.set(x * up, body.position.y - up * z, -0.05 + rise - curve);
      } else {
        const ground = branch ? Math.sqrt(r * r - x * x) - r : s.contact?.height?.(x, z) || 0;
        if(branch && s.contact?.grasp){
          s.contact.grasp(axis,x,z,ground);
          x=axis.x;
          axis.y+=rise;
        }else axis.set(x, (branch && s.contact?.paw ? s.contact.paw(x,z,ground) : ground) + rise, z);
      }
      axis.sub(body.position).applyQuaternion(inv).divide(body.scale).sub(hip.position);
      const d = min(a + b - 0.00001, max(abs(a - b) + 0.00001, axis.length()));
      axis.normalize();
      const along = (a * a - b * b + d * d) / (2 * d);
      pole.copy(preference).addScaledVector(axis, -preference.dot(axis)).normalize();
      joint
        .copy(axis)
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(max(0, a * a - along * along)));
      local.copy(joint).normalize();
      hip.quaternion.setFromUnitVectors(upper, local);
      local.copy(axis).multiplyScalar(d).sub(joint).normalize();
      knee.quaternion.setFromUnitVectors(pad, local).premultiply(parent.copy(hip.quaternion).invert());
      if (paw) {
        // Counter-rotate the wrist around the pad. Tilt out on a round
        // branch so that the inner digit and the outer claws straddle it.
        parent.copy(hip.quaternion).multiply(knee.quaternion);
        if (!climbing) parent.premultiply(body.quaternion);
        paw.quaternion.copy(parent).invert();
        if (branch) paw.rotateZ(-Math.asin(x / r));
        if (climbing && s.contact?.trunk) paw.rotateZ(-Math.asin(max(-1,min(1,x/s.contact.trunk))));
        if (rise) paw.rotateX(-lift * 0.31);
      }
    }
  };
}

// Short and long glances are keyed independently of render frame rate.
// Lean into a nearby disturbance without overriding deliberate player input.
export function observer(animal) {
  if (animal.ai) return 0;
  let range = 196,
    look = 0;
  for (const item of animal.env.threats || []) {
    const dx = item.x - animal.pos.x,
      dz = item.z - animal.pos.z;
    const d = dx * dx + dz * dz;
    if (d < range) {
      const angle = Math.atan2(-dx, -dz) - animal.yaw;
      look = Math.atan2(sin(angle), cos(angle));
      range = d;
    }
  }
  // Nearby threats take precedence. A reply redirects the head only,
  // with the existing damped return to idle when the caller falls quiet.
  if (range === 196 && animal.peers) {
    let best = 0;
    for (const peer of animal.peers) {
      if (!(peer.call > .03) || peer.denned || peer === animal) continue;
      const distance = animal.pos.distanceTo(peer.pos);
      const weight = Math.min(1, peer.call * 2) * (1 - distance / 26);
      if (weight <= best || distance < .1) continue;
      best = weight;
      const angle = Math.atan2(animal.pos.x - peer.pos.x, animal.pos.z - peer.pos.z) - animal.yaw;
      look = Math.atan2(sin(angle), cos(angle));
    }
    return max(-.6,min(.6,look))*best;
  }
  return max(-0.7, min(0.7, look)) * (1 - range / 196);
}

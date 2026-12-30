// Plant a paw or a splayed reptile foot in the animal's local frame.
// Skin and joints move. This solver never changes position or collision.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { stride } from './contact.js?v=2b2dc7beaf';

const { abs, sin, cos, PI, max, min } = Math;
const V = T.Vector3;
export function stance(body, legs, reptile) {
  const axis = new V(),
    pole = new V(),
    joint = new V(),
    local = new V();
  const inv = new T.Quaternion();
  const chain = legs.map(({ hip, knee, front, side }) => {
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
    const v = s.walk || 0;
    const length = reptile ? 0.109 : 0.205;
    const walking = s.mode === 'ground' && v < (reptile ? 2.2 : 1.6) && !s.feed && !s.call;
    if (!walking) {
      amplitude = 0;
      return;
    }
    phase = (phase + (v * s.dt) / length) % 1;
    amplitude += (+(abs(v) > 0.02) - amplitude) * (1 - Math.exp(-s.dt * 18));
    inv.copy(body.quaternion).invert();
    for (const { hip, knee, front, side, pad, upper, a, b, sole, preference } of chain) {
      const cycle = phase + ((side === 1) === !!front ? 0.5 : 0);
      const lift = max(0, -sin(cycle * 2 * PI)) ** 2 * amplitude;
      const z = sole.z + stride(cycle) * length * amplitude;
      const ground = s.contact?.height?.(sole.x, z) || 0;
      axis
        .set(sole.x, ground + lift * (reptile ? 0.009 : 0.021), z)
        .sub(body.position)
        .applyQuaternion(inv)
        .divide(body.scale)
        .sub(hip.position);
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
      knee.quaternion.setFromUnitVectors(pad, local).premultiply(inv.copy(hip.quaternion).invert());
      inv.copy(body.quaternion).invert();
    }
  };
}

// Short and long glances are keyed independently of render frame rate.
// Lean into a nearby disturbance without overriding deliberate player input.
export function observer(animal) {
  if (animal.ai || !animal.env.threats || !animal.env.threats.length) return 0;
  let range = 196,
    look = 0;
  for (const item of animal.env.threats) {
    const dx = item.x - animal.pos.x,
      dz = item.z - animal.pos.z;
    const d = dx * dx + dz * dz;
    if (d < range) {
      const angle = Math.atan2(-dx, -dz) - animal.yaw;
      look = Math.atan2(sin(angle), cos(angle));
      range = d;
    }
  }
  return max(-0.7, min(0.7, look)) * (1 - range / 196);
}

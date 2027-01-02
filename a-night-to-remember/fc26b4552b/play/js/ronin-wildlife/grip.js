// Deform only the existing digit vertices, keeping shanks and toes in their
// original draw batches. A pose is two curvatures, two tangents, ankle pitch
// and blend. The tour can restore it without consulting a live tree.
const { abs, min, max, sin, cos, atan2, hypot, acos } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const round = (v) => Math.round(v * 1000) * 0.001;

export function digits(mesh, start, kind, centre = 0) {
  const { position, normal } = mesh.geometry.attributes;
  const xyz = position.array.slice(start * 3),
    normals = normal.array.slice(start * 3);
  const parrot = kind === 'cockatoo',
    long = kind === 'ibis';
  const pad = parrot ? 0.0065 : long ? 0.0035 : 0.0026;
  // Unroll the parrot's authored opposed toes, including the pale scutes.
  // The other species have straight, spread toes in their ground pose.
  const map = new Float32Array(xyz.length);
  for (let j = 0; j < xyz.length; j += 3) {
    const y = xyz[j + 1],
      z = xyz[j + 2];
    if (parrot) {
      const base = 0.048,
        radial = base + y - 0.009,
        angle = atan2(z, radial);
      map[j] = base * angle;
      map[j + 1] = hypot(z, radial) - base;
      map[j + 2] = angle;
    } else {
      const length = long ? 0.055 : 0.026;
      const t = min(1, abs(z) / (z < 0 ? length : long ? 0.025 : 0.016));
      map[j] = z;
      map[j + 1] =
        y - ((long ? 0.006 : 0.004) * (1 - t) + (z < 0 ? (long ? 0.001 : 0) : long ? 0.003 : 0.002) * t);
    }
  }
  const state = new Float32Array(6),
    next = new Float32Array(6);
  function apply(values) {
    if (state.every((v, i) => v === values[i])) return;
    state.set(values);
    const [front, rear, slope, pitch, ankle, blend] = state;
    const c = cos(ankle),
      s = sin(ankle),
      cp = cos(pitch),
      sp = sin(pitch);
    for (let j = 0; j < xyz.length; j += 3) {
      const x = xyz[j] - centre,
        y = xyz[j + 1],
        z = xyz[j + 2];
      const length = map[j],
        radius = length < 0 ? front : rear;
      // Zero radii encode a flat parrot foot in the existing replay.
      // Unroll the toe arc while keeping its cross section and knuckles.
      const ground = parrot && radius === 0;
      const a = ground ? 0 : clamp(length / (radius + pad), -2.88, 2.88);
      const skin = radius + pad + map[j + 1];
      const dy = ground ? max(.0001, skin) : skin * cos(a) - radius,
        dz = ground ? length*.69 : skin * sin(a);
      const h = (dy * cp - dz * sp) * hypot(1, slope) + x * slope,
        d = dz * cp + dy * sp;
      const k = start * 3 + j;
      position.array[k + 1] = y + blend * (c * h + s * d - y);
      position.array[k + 2] = z + blend * (c * d - s * h - z);
      // Transport the dorsal and ventral normals with the same bend.
      const turn = blend * (a - map[j + 2] + pitch - ankle);
      normal.array[k + 1] = normals[j + 1] * cos(turn) - normals[j + 2] * sin(turn);
      normal.array[k + 2] = normals[j + 2] * cos(turn) + normals[j + 1] * sin(turn);
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  function pose(contact, padFit, ankle, dt, hold = 1) {
    if (parrot && contact?.ground) {
      next.fill(0);
      next[5] = 1;
      apply(next);
      return;
    }
    if (contact) {
      const r = contact.radius || 0.035;
      // Narrow cockatoo perches can be appreciably thinner than a seed.
      // Keep opposite claw tips on their own side of the lower tangent.
      const lower = parrot ? 0.012 : long ? 0.016 : 0.009;
      next[0] = round(clamp(padFit?.front || r, lower, 0.32));
      next[1] = round(clamp(padFit?.rear || r, lower, 0.32));
      next[2] = round(clamp(Math.tan(contact.slope || 0) + (padFit?.roll || 0), -0.82, 0.82));
      next[3] = -Math.atan(padFit?.pitch || 0);
      next[4] = ankle;
    } else {
      if (!state[5]) return;
      next.set(state);
    }
    const goal = contact ? hold : 0;
    const delta = min(1, dt * 7);
    next[5] = clamp(goal, state[5] - delta, state[5] + delta);
    apply(next);
  }
  mesh.perchDigits = { state, apply };
  return pose;
}

// Fit the ankle and feathered thigh independently. A whole-leg roll on a
// steep branch would move the top of an ibis leg outside the body.
export function perchLeg(leg, kind, contact, dt, step) {
  const { knee, bend } = leg.userData;
  const ibis = kind === 'ibis',
    base = leg.userData.restX ?? leg.position.x,
    shift = base < 0 ? step?.left : step?.right,
    lift = shift?.lift || 0,
    x = base + (shift?.x || 0);
  const surface = contact.pad?.(x);
  const rise =
    x * Math.tan(contact.slope || 0) + (surface?.height ?? contact.bark?.(x) ?? 0) - (contact.lift || 0);
  const y = clamp(rise, ibis ? -0.034 : -0.016, ibis ? 0.038 : 0.018) + lift;
  const shin = ibis ? 0.15 : 0.032,
    thigh = ibis ? 0.14 : 0.021;
  const z = surface?.depth || 0,
    up = (ibis ? 0.257 : 0.05) - y;
  const height = clamp(hypot(up, z), abs(thigh - shin) + 0.0001, shin + thigh - 0.0001);
  const pitch =
    atan2(-z, up) + acos(clamp((height * height + shin * shin - thigh * thigh) / (2 * height * shin), -1, 1));
  leg.position.set(x, y, z);
  leg.rotation.x = pitch;
  knee.rotation.x = -acos(clamp((height * height - shin * shin - thigh * thigh) / (2 * shin * thigh), -1, 1));
  bend(contact, surface, pitch, dt, 1 - min(1, lift / (ibis ? 0.023 : 0.011)));
}

import {
  branchSampler,
  fitPad,
  seatOffset,
  shortStance,
  roostSeat,
  possumSeat,
  pawTarget,
} from './bark.js?v=39153a235b';
// Rig coordinates, metres. Read only a snapshot of the contact. No tree,
// physics or scene references are retained by the animation controller.
export function contactFrame(site, yaw) {
  if (!site?.dir) return null;
  const { x, y, z } = site.dir;
  const along = Math.cos(yaw) * x - Math.sin(yaw) * z;
  return {
    radius: site.r,
    slope: Math.atan2(Math.sign(along) * y, Math.hypot(x, z)),
    heading: Math.atan2(-Math.sign(along) * (Math.sin(yaw) * x + Math.cos(yaw) * z), Math.abs(along)),
  };
}

// Two equal links, with the knee pole on the outside of the hip. The caller
// supplies scratch vectors. Limit the reach before solving the bend.
export function solveKnee(hip, knee, ankle, side, length) {
  const dx = ankle.x - hip.x,
    dy = ankle.y - hip.y,
    dz = ankle.z - hip.z;
  const d = Math.hypot(dx, dy, dz);
  if (d > 2 * length) ankle.lerp(hip, 1 - (2 * length) / d);
  const rise = Math.sqrt(Math.max(0, length * length - d * d * 0.25));
  const radial = Math.hypot(dy, dz);
  knee.lerpVectors(hip, ankle, 0.5);
  if (radial > 1e-6) {
    const k = (side * rise) / (d * radial);
    knee.x += k * radial * radial;
    knee.y -= k * dx * dy;
    knee.z -= k * dx * dz;
  } else knee.y += rise;
}

// Planted half of a stride advances at the substrate speed. The other
// half raises the digits and brings them forward. Phase is measured in cycles.
export function stride(phase) {
  const u = phase - Math.floor(phase);
  return u < 0.5 ? u - 0.25 : 0.25 - (u - 0.5) + Math.sin(4 * Math.PI * u) / (2 * Math.PI);
}

// Height delta at a proposed sole, measured in the player's local frame.
// Use the support already chosen by physics and reject ledges and walls.
export function footSupport(animal) {
  if (animal.ai) return null;
  if (animal.state === 'climb' && animal.climb && animal.env.branches?.trunkR) {
    const { ti, h } = animal.climb;
    return { trunk: animal.env.branches.trunkR(animal.env.trees[ti], h) };
  }
  if (animal.state === 'perch') return barkSupport(animal);
  if (animal.state !== 'ground' || !animal.env.floor || animal.wading) return null;
  const { pos, yaw, env } = animal,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    height(x, z) {
      const rise = env.floor(pos.x + x * c + z * s, pos.z - x * s + z * c) - pos.y;
      return Number.isFinite(rise) && Math.abs(rise) < 0.032 ? rise : 0;
    },
  };
}

export function stepCycle(length, height) {
  let phase = 0,
    strength = 0;
  return (distance, dt, feet, apply) => {
    phase = (phase + distance / length) % 1;
    strength += (+(Math.abs(distance) > 0.0001) - strength) * (1 - Math.exp(-dt * 21));
    for (let i = 0; i < feet.length; i++) {
      const u = phase + i * 0.5;
      const lift = height * strength * Math.max(0, -Math.sin(2 * Math.PI * u)) ** 2;
      apply(feet[i], stride(u) * length * strength, lift, i);
    }
    return strength * Math.sin(2 * Math.PI * phase);
  };
}

// Offset in the local branch frame, including when facing the other way.
// Integrate signed travel. Reversing direction then retraces the same step
// instead of instantly swapping feet. Forget the phase when support changes.
const travels = new WeakMap();
const steps = {
  cockatoo: [0.126, 0.019],
  ibis: [0.114, 0.023],
  kookaburra: [0.073, 0.011],
  flyingfox: [0.064, 0.011],
};
export function branchStep(animal, dt) {
  const site = animal.site,
    spec = steps[animal.species.id];
  if (
    !spec ||
    animal.ai ||
    animal.hop ||
    !site?.dir ||
    (animal.state !== 'perch' && animal.state !== 'hang')
  ) {
    travels.delete(animal);
    return null;
  }
  const along = animal.along || 0,
    { x, z } = site.dir;
  const side = Math.sign(Math.cos(animal.yaw) * x - Math.sin(animal.yaw) * z) || 1;
  const last = travels.get(animal);
  if (!last || site !== last.site || last.side !== side || Math.abs(along - last.along) > 0.08) {
    travels.set(animal, { site, along, side, phase: 0.25, weight: 0 });
    return null;
  }
  const [length, height] = spec;
  const distance = (along - last.along) * Math.hypot(x, z) * side;
  last.along = along;
  last.phase = (last.phase + distance / length) % 1;
  last.weight = distance ? Math.min(1, last.weight + 18 * dt) : Math.max(0, last.weight - 8 * dt);
  if (!last.weight) return null;
  const at = (phase) => ({
    x: -stride(phase) * length * last.weight,
    lift: height * last.weight * Math.max(0, -Math.sin(2 * Math.PI * phase)) ** 2,
  });
  return { left: at(last.phase), right: at(last.phase + 0.5) };
}

// Intersect the vertical plane through the branch with its actual bark triangles.
// Build once per used archetype/site, in unscaled model metres. Cache only
// small height residuals, never the world, mesh or a list of triangle objects.
const profiles = new WeakMap();
const spacing = 0.0125,
  centre = 64;
export function barkProfile(geometry, site, bottom) {
  const key = bottom ? site.bottom : site.top;
  if (profiles.has(key)) return profiles.get(key);
  const pos = geometry.attributes.position,
    index = geometry.index.array;
  const edges = new Float32Array(2 * centre + 1);
  const { x, y, z } = site.dir,
    flat = Math.hypot(x, z),
    dx = x / flat,
    dz = z / flat;
  const u = new Float32Array(pos.count),
    v = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const X = pos.getX(i) - key.x,
      Z = pos.getZ(i) - key.z;
    u[i] = dx * X + dz * Z;
    v[i] = dz * X - dx * Z;
  }
  edges.fill(Infinity);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    if (Math.min(v[a], v[b], v[c]) > 0 || Math.max(v[a], v[b], v[c]) < 0) continue;
    const lo = Math.max(-centre, Math.ceil(Math.min(u[a], u[b], u[c]) / spacing));
    const hi = Math.min(centre, Math.floor(Math.max(u[a], u[b], u[c]) / spacing));
    if (lo > hi) continue;
    const A = u[b] - u[a],
      B = u[c] - u[a],
      C = v[b] - v[a],
      D = v[c] - v[a],
      det = A * D - B * C;
    if (Math.abs(det) < 1e-10) continue;
    // u,v form a right handed basis with Y up. Avoid the opposite wall.
    if ((bottom ? 1 : -1) * det > 0) continue;
    for (let j = lo; j <= hi; j++) {
      const t = j * spacing,
        h = ((t - u[a]) * D + v[a] * B) / det,
        k = (-v[a] * A - (t - u[a]) * C) / det;
      if (h < -0.0001 || k < -0.0001 || h + k > 1.0001) continue;
      const dy = pos.getY(a) * (1 - h - k) + pos.getY(b) * h + pos.getY(c) * k - key.y - (t * y) / flat;
      if (Math.abs(dy) < Math.abs(edges[j + centre])) edges[j + centre] = dy;
    }
  }
  for (let i = 0; i < edges.length; i++) if (!Number.isFinite(edges[i])) edges[i] = 0;
  profiles.set(key, edges);
  return edges;
}

// Keep only the last planted support per player. Neither a stationary
// pose nor breathing should need a new triangle query.
const planted = new WeakMap();
export function barkSupport(animal) {
  const site = animal.site,
    frame = contactFrame(site, animal.yaw);
  if (!frame || animal.ai || site.hollow || animal.hop) return frame;
  const branches = animal.env?.branches,
    geometry = branches?.bark?.[site.type];
  const local = branches?.local?.[site.type]?.[site.id % 64],
    scale = branches?.trees?.[site.tree]?.s;
  if (!geometry || !local || !scale) return frame;
  const hanging = animal.state === 'hang';

  const side = Math.sign(Math.cos(animal.yaw) * site.dir.x - Math.sin(animal.yaw) * site.dir.z) || 1;
  const along = Math.abs(animal.along || 0) < 1e-6 ? 0 : animal.along;
  const isPossum = animal.species.id === 'possum';
  const last = planted.get(animal);
  if (
    last &&
    last.site === site &&
    last.geometry === geometry &&
    last.scale === scale &&
    last.along === along &&
    last.yaw === animal.yaw &&
    last.hanging === hanging &&
    (!isPossum || (last.slope === animal.slope && last.sign === animal.bdir))
  )
    return last.frame;
  const width = animal.species.id === 'cockatoo' ? 0.036 : animal.species.id === 'ibis' ? 0.035 : 0.024;
  let seat = 0,
    landing,
    placement;
  if (Number.isInteger(local.topIndex)) {
    if (
      last?.site === site &&
      last.geometry === geometry &&
      last.scale === scale &&
      last.hanging === hanging
    ) {
      seat = last.seat;
      landing = last.landing;
      placement = last.placement;
    } else {
      const origin = branchSampler(geometry, local, hanging, scale, 0, 1);
      if (origin) {
        const flat = Math.hypot(site.dir.x, site.dir.z);
        if (hanging) landing = roostSeat(origin, site.dir.y / flat, true);
        if (isPossum) placement = possumSeat(origin, flat, site.r);
        seat = placement?.seat ?? (landing ? landing.seat : seatOffset(origin, width)) / flat;
      }
    }
  }
  frame.seat = seat;
  const sample = branchSampler(
    geometry,
    local,
    hanging,
    scale,
    along + seat,
    isPossum ? animal.bdir || 1 : side,
  );
  if (isPossum) {
    if (sample) {
      const slope = animal.slope || 0,
        cos = Math.cos(slope);
      frame.bias = placement?.bias || 0;
      frame.lift = placement?.lift || 0;
      const cross = frame.bias * (animal.bdir || 1);
      // Four slots only. The IK solver reuses its target vector so copy
      // the result before the next leg transforms it to hip coordinates.
      const feet = [];
      frame.grasp = (out, x, z, ground) => {
        const slot = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
        const prior = feet[slot];
        if (prior && prior.x === x && prior.z === z && prior.ground === ground) {
          out.copy(prior.point);
          return;
        }
        pawTarget(sample, slope, cross, frame.lift, out, x, z, ground);
        if (!along) feet[slot] = { x, z, ground, point: out.clone() };
      };
      planted.set(animal, {
        site,
        geometry,
        scale,
        along,
        yaw: animal.yaw,
        hanging,
        frame,
        seat,
        placement,
        slope: animal.slope,
        sign: animal.bdir,
      });
      // A possum travels along -Z rather than straddling the branch axis.
      frame.paw = (x, z, fallback) => {
        const offset = sample(-z * cos, x + cross);
        if (offset === null) return fallback;
        const normal = (offset - frame.lift) * cos;
        return fallback + Math.max(-0.016, Math.min(0.016, normal - fallback));
      };
    }
    return frame;
  }
  if (sample) {
    const pads = new Map();
    const slope = Math.tan(frame.slope);
    const originLanding = landing;
    const shift = animal.species.id === 'kookaburra' ? shortStance(sample, slope, width) : 0;
    if (hanging) {
      if (landing && !along) {
        if (side < 0) landing = { left: -landing.right, right: -landing.left, width: landing.width };
      } else landing = roostSeat(sample, slope, false);
      frame.width = landing.width;
      frame.depth = (landing.left + landing.right) * 0.5;
      frame.trace = sample;
      frame.tangent = slope;
    }
    frame.pad = (x) => {
      if (!pads.has(x)) {
        if (pads.size >= 4) pads.clear();
        const z = landing ? (x < 0 ? landing.left : landing.right) : shift;
        const fit = fitPad(z ? (u, v) => sample(u, v + z) : sample, x, site.r, hanging);
        if (fit) fit.depth += z;
        pads.set(x, fit);
      }
      return pads.get(x);
    };
    planted.set(animal, {
      site,
      geometry,
      scale,
      along,
      yaw: animal.yaw,
      hanging,
      frame,
      seat,
      landing: originLanding,
    });
    frame.bark = (x) => Math.max(-0.012, Math.min(0.012, sample(x, 0) || 0));
    if (hanging) {
      const a = frame.pad(-frame.width),
        b = frame.pad(frame.width);
      // Move the whole suspended body with the mean bark height. The
      // differential controls the hind limbs, independent of that shift.
      const left = a ? sample(-frame.width, a.depth) : 0,
        right = b ? sample(frame.width, b.depth) : 0;
      frame.centre = Math.max(-0.032, Math.min(0.032, (left + right) * 0.5));
      frame.slope = Math.atan(Math.tan(frame.slope) + (right - left) / (2 * frame.width));
      if (a && b) frame.radius = (a.front + b.front + a.rear + b.rear) * 0.25;
    } else {
      // Let the pelvis share the average rise. Only the difference
      // between the two feet has to be supplied by the legs.
      const a = frame.pad(-width),
        b = frame.pad(width);
      if (a && b) frame.lift = Math.max(-0.015, Math.min(0.015, (a.height + b.height) * 0.5));
    }
    return frame;
  }
  // Older BranchIndex data lacks vertex identifiers.
  const offsets = barkProfile(geometry, local, hanging);
  const centreOffset = (animal.along || 0) * Math.hypot(site.dir.x, site.dir.z);
  const correction = (distance) => {
    const at = centre + (centreOffset + side * distance) / (scale * spacing);
    if (at < 0 || at >= offsets.length - 1) return 0;
    const i = Math.floor(at),
      d = (offsets[i] + (at - i) * (offsets[i + 1] - offsets[i])) * scale;
    // Reject discontinuities into other forks. The motor remains authoritative.
    const limit = hanging ? 0.018 : 0.024;
    return (
      Math.max(-limit * 0.5, Math.min(limit * 0.5, d)) *
      Math.max(0, Math.min(1, 2 - (1.3 * Math.abs(d)) / limit))
    );
  };
  if (hanging) {
    const left = correction(-0.024),
      right = correction(0.024);
    frame.centre = (left + right) * 0.5;
    frame.slope = Math.atan(Math.tan(frame.slope) + (right - left) / 0.048);
  } else frame.bark = correction;
  return frame;
}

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
  if (animal.state === 'perch') return contactFrame(animal.site, animal.yaw);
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

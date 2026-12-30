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

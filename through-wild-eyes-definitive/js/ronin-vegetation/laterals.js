// Supplemental gum growth. Work on the instanced render meshes only. In
// particular, leave the park's GLTFs, branch index and trunk radii intact.
import { random } from './field.js?v=9bcd90c681';

// First fork height on the two local models, spread, rise and azimuth.
// Tall gums shed lower branches. River gums carry a wide low lateral.
const habit = {
  0: [10.8, 9.3, 3.7, 4.3, 1.25],
  1: [5.1, 5.06, 2.55, 2.3, -0.48],
  4: [6.9, 7.5, 4.6, 2.6, 1.91],
};

// Find the ring below the fork. The gum generator uses constant v along
// each ring, including the seam vertex. A bounding midpoint ignores the
// extra seam vertex and position quantisation in the packed GLTF.
function collar(T, geometry, y) {
  const { position: p, uv } = geometry.attributes;
  let best = Infinity,
    ring;
  for (let i = 0; i < p.count; i++) {
    const d = Math.abs(p.getY(i) - y);
    if (d < best && uv.getY(i) > 0.5) {
      best = d;
      ring = uv.getY(i);
    }
  }
  if (best > 0.46) return null;
  const box = new T.Box3(),
    q = new T.Vector3();
  for (let i = 0; i < p.count; i++) if (uv.getY(i) === ring) box.expandByPoint(q.fromBufferAttribute(p, i));
  const centre = box.getCenter(q);
  const radius = (box.max.x - box.min.x) * 0.5;
  return radius > 0.12 && radius < 0.9 && box.max.y - box.min.y < 0.4 ? { centre, radius } : null;
}

// Append into a single indexed batch once at load. Avoid a scene node,
// instance matrix, material or draw for each sprig.
function append(T, source, extra) {
  const g = new T.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = source.attributes[name],
      n = a.itemSize;
    const data = new Float32Array(a.count * n + extra[name].length);
    for (let i = 0; i < a.count; i++) {
      data[i * n] = a.getX(i);
      data[i * n + 1] = a.getY(i);
      if (n === 3) data[i * n + 2] = a.getZ(i);
    }
    data.set(extra[name], a.count * n);
    g.setAttribute(name, new T.BufferAttribute(data, n));
  }
  const start = source.attributes.position.count,
    idx = source.index.array;
  const indices = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(
    idx.length + extra.index.length,
  );
  indices.set(idx);
  for (let i = 0; i < extra.index.length; i++) indices[idx.length + i] = start + extra.index[i];
  g.setIndex(new T.BufferAttribute(indices, 1));
  return g;
}
const buffer = () => ({ position: [], normal: [], uv: [], index: [] });
function vertex(b, p, n, u, v) {
  b.position.push(p.x, p.y, p.z);
  b.normal.push(n.x, n.y, n.z);
  b.uv.push(u, v);
}

export function gumLaterals(T, level, species, lod) {
  const shape = habit[species];
  if (!shape || !level.cap) return;
  const { bark, leaves } = level,
    wood = bark.geometry,
    leaf = leaves.geometry;
  if (!wood.index || !leaf.index || !wood.attributes.uv) return;
  const [, , reach, rise, angle] = shape;
  const start = collar(T, wood, shape[lod] * 0.73),
    upper = collar(T, wood, shape[lod] * 0.93);
  if (!start || !upper) return;
  const V = T.Vector3,
    up = new V(0, 1, 0),
    r = random(782 + species);
  const b = buffer(),
    f = buffer();
  function limb(points, radii, sides) {
    const axis = new V(),
      side = new V(),
      top = new V(),
      n = new V(),
      p = new V();
    let distance = 0;
    points.forEach((centre, i) => {
      if (i) distance += centre.distanceTo(points[i - 1]);
      axis.subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
      if (!i) side.crossVectors(axis, up).normalize();
      else side.addScaledVector(axis, -side.dot(axis)).normalize();
      top.crossVectors(axis, side);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(top, Math.sin(a));
        p.copy(centre).addScaledVector(n, radii[i]);
        const k = b.position.length / 3;
        vertex(b, p, n, j / sides, distance * 0.53);
        if (i && j) {
          const s = k - sides - 2;
          b.index.push(s, s + 1, k - 1, s + 1, k, k - 1);
        }
      }
    });
  }
  function tuft(origin, size, az) {
    // Fans drape from their top centre, on different planes. The
    // outermost group opens to the sky, leaving gaps below its leader.
    for (let i = 0; i < (lod ? 2 : 4); i++) {
      const a = az + i * 2.4,
        s = size * (0.77 + r() * 0.47),
        tilt = 0.32 + 0.36 * i;
      const side = new V(Math.cos(a), 0, Math.sin(a));
      const down = new V(-Math.sin(a) * Math.sin(tilt), -Math.cos(tilt), Math.cos(a) * Math.sin(tilt));
      const normal = new V().crossVectors(down, side);
      const k = f.position.length / 3;
      for (const v of [1, 0])
        for (const u of [0, 1]) {
          const p = origin
            .clone()
            .addScaledVector(side, (u - 0.5) * s)
            .addScaledVector(down, (0.97 - v) * s);
          vertex(f, p, normal, u, v);
        }
      f.index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  for (const sign of [1, -1]) {
    const long = sign === 1,
      a = angle + (long ? 0 : 2.08);
    const base = long ? start.centre : upper.centre,
      w = start.radius * (long ? 0.51 : 0.33);
    const forward = new V(Math.cos(a), 0, Math.sin(a)),
      cross = new V(-forward.z, 0, forward.x);
    const point = (x, y, z) =>
      base
        .clone()
        .addScaledVector(forward, x * reach * (long ? 1 : 0.64))
        .addScaledVector(up, rise * y)
        .addScaledVector(cross, z * reach);
    const elbow = point(0.42, 0.32, 0.09),
      joint = point(0.66, 0.46, -0.05);
    const tip = point(1.06, long ? 0.95 : 0.67, -0.14);
    limb(
      [base, point(0.18, 0.23, -0.018), elbow, joint, point(0.97, 0.62, -0.135), tip],
      [1.34 * w, 0.88 * w, 0.69 * w, 0.51 * w, 0.29 * w, 0.014],
      lod ? 4 : 7,
    );
    const outer = point(0.85, 0.65, 0.39),
      leader = point(0.5, 1, 0.15);
    limb([elbow, point(0.57, 0.38, 0.25), outer], [w * 0.55, w * 0.33, 0.011], lod ? 3 : 5);
    limb([joint, point(0.59, 0.79, 0.01), leader], [w * 0.39, w * 0.24, 0.01], lod ? 3 : 5);
    if (!lod) limb([elbow, point(0.5, 0.41, -0.21), point(0.72, 0.5, -0.32)], [w * 0.3, w * 0.13, 0.007], 4);
    const size = (long ? 0.62 : 0.49) * reach;
    tuft(tip, size, a);
    tuft(outer, size * 0.87, a + 1);
    tuft(leader, size * 0.8, a + 2);
    if (long) tuft(joint, size * 0.85, a - 1);
  }
  bark.geometry = append(T, wood, b);
  leaves.geometry = append(T, leaf, f);
  return () => {
    bark.geometry.dispose();
    leaves.geometry.dispose();
    bark.geometry = wood;
    leaves.geometry = leaf;
  };
}

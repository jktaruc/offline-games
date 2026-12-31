import { random, sampleSite, SPECIES } from './field.js?v=9bcd90c681';

// Fallen limbs settle into shaded litter. Use the entire footprint, not
// just the midpoint, to keep wood off tracks, water and precipitous edges.
export function fallenLimb(field, tree) {
  const size = SPECIES[tree.t].radius * tree.s;
  const r = random(Math.floor(tree.x * 411 + tree.z * 107) ^ 9719);
  if (size < 0.31 || r() < 0.57) return null;
  const angle = r() * Math.PI * 2,
    dx = Math.sin(angle),
    dz = Math.cos(angle);
  const reach = size + 0.48 + r() * 1.52;
  const half = 0.66 + r() * 0.98,
    bend = 0.16 + 0.14 * r();
  const radius = Math.min(0.155, size * (0.17 + 0.14 * r()));
  const path = [];
  const steps = Math.ceil(half * 9);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      u = (2 * t - 1) * half;
    const d = reach + Math.sin(t * Math.PI) * bend;
    const x = tree.x + dx * d + dz * u,
      z = tree.z + dz * d - dx * u;
    const site = sampleSite(field, x, z);
    const w = radius * (0.94 + r() * 0.12 - 0.31 * t);
    if (!site || site.shade < 0.06 || (i && Math.abs(site.y - path[i - 1][1] + 0.59 * path[i - 1][3]) > 0.13))
      return null;
    for (const side of [-1, 1]) {
      const edge = sampleSite(field, x + dx * w * side, z + dz * w * side);
      if (!edge || Math.abs(edge.y - site.y) > w * 0.65) return null;
    }
    path.push([x, site.y + 0.59 * w, z, w]);
  }
  return path;
}

export function addLimb(path, sections) {
  const [x, y, z, w] = path[0],
    [u, v, t] = path[path.length - 1];
  const length = Math.hypot(u - x, t - z),
    dx = (u - x) / length,
    dz = (t - z) / length;
  const cap = [x - dx * 0.03, y, z - dz * 0.03, 0.001];
  const tip = [u + dx * 0.07, v, t + dz * 0.07, 0.001];
  sections.push([[cap, ...path, tip], 9, 'wood']);
  // A short broken fork and two narrow ribbons of peeling bark. All pieces
  // share the root mesh, its lighting, contact shade and material.
  const mid = Math.floor(path.length * 0.45);
  const [a, b, c] = path[mid];
  sections.push([
    [
      [a, b, c, w * 0.51],
      [a + 0.08 * dz - 0.04 * dx, b + w * 0.83, c - 0.08 * dx - 0.04 * dz, w * 0.42],
      [a + 0.13 * dz - 0.135 * dx, b + w * 1.27, c - 0.13 * dx - 0.135 * dz, w * 0.28],
      [a + 0.14 * dz - 0.21 * dx, b + w * 1.5, c - 0.14 * dx - 0.21 * dz, w * 0.23],
      [a + 0.14 * dz - 0.23 * dx, b + w * 1.58, c - 0.14 * dx - 0.23 * dz, 0.002],
    ],
    7,
    'wood',
  ]);
  sections.push([
    [
      [a + 0.13 * dz - 0.11 * dx, b + w * 1.24, c - 0.13 * dx - 0.11 * dz, w * 0.14],
      [a + 0.15 * dz - 0.1 * dx, b + w * 1.55, c - 0.15 * dx - 0.1 * dz, w * 0.11],
      [a + 0.19 * dz - 0.08 * dx, b + w * 1.73, c - 0.19 * dx - 0.08 * dz, 0.003],
    ],
    5,
    'peel',
  ]);
  // Small tiered fruiting bodies along the flank, never on bare soil.
  // The stems enter the wood. The lip is the widest part of each cap.
  if (w > 0.072) {
    const seed = random(Math.floor(91 * x + t * 137));
    for (let j = 0; j < 4; j++) {
      const [px, py, pz, r] = path[1 + Math.floor((0.16 + 0.14 * j) * (path.length - 2))];
      // Embed the back of each fan in the flank of the log. The outer
      // edge is widest. Stagger the shelves vertically along the wood.
      const radius = r * (0.36 + 0.22 * seed()),
        side = j === 3 ? -1 : 1;
      const at = (height, width) => [
        px + dz * r * 0.675 * side,
        py + r * (0.27 + 0.11 * (j % 3)) + height * radius,
        pz - dx * r * 0.675 * side,
        width * radius,
      ];
      sections.push([
        [at(-0.19, 0), at(0, 1), at(0.135, 0.917), at(0.265, 0)],
        10,
        'bracket',
        [dz * side, -dx * side, seed() * 6.28],
      ]);
    }
  }
  for (const side of [1, -1]) {
    const strip = path.slice(side > 0 ? 1 : mid, side > 0 ? mid + 2 : -1);
    sections.push([
      strip.map(([px, py, pz, r], i) => {
        const curl = Math.sin((Math.PI * i) / (strip.length - 1));
        return [
          px + dz * r * 0.63 * side,
          py + r * (0.76 + curl * 0.27),
          pz - dx * r * 0.63 * side,
          0.003 + r * 0.088 * curl,
        ];
      }),
      4,
      'peel',
    ]);
  }
}

// Two open arcs and two fans use 40 triangles instead of 42 for a tube.
// Negative u distinguishes the cap from bark within the shared root draw.
export function addShelf([rows, segments, , [outX, outZ, phase]], pts, uv, colors, indices) {
  const base = pts.length / 3;
  const tones = [
    [0.41, 0.27, 0.16],
    [1.45, 1.23, 0.86],
    [1.03, 0.58, 0.27],
    [0.29, 0.115, 0.052],
  ];
  for (let i = 0; i < rows.length; i++) {
    const [x, y, z, r] = rows[i];
    const centre = i === 0 || i === rows.length - 1;
    for (let j = 0; j <= (centre ? 0 : segments); j++) {
      const a = (j / segments - 0.5) * 3.16;
      const wave = Math.cos(5 * a + phase);
      const across = Math.sin(a) * r * (1.24 + 0.06 * wave);
      const reach = Math.cos(a) * r * (1.41 + 0.15 * wave);
      pts.push(
        x + outX * reach - outZ * across,
        y + r * (0.083 * wave + 0.16 * Math.sin(a + phase)),
        z + outZ * reach + outX * across,
      );
      uv.push(-0.92 + (centre ? 0.37 : (0.74 * j) / segments), i * 0.235);
      const tint = centre ? 1 : 1 + 0.16 * wave;
      colors.push(tones[i][0] * tint, tones[i][1] * tint, tones[i][2] * tint);
    }
  }
  const stride = segments + 1,
    end = base + 2 * stride + 1;
  for (let j = 0; j < segments; j++) {
    const a = base + 1 + j,
      b = a + stride;
    indices.push(base, a, a + 1, a, b, a + 1, a + 1, b, b + 1, b, end, b + 1);
  }
}

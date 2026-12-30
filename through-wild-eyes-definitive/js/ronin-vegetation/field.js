// All coordinates are in metres. No world, character or camera globals.
export const PRESETS = {
  low: {
    mobile: true,
    simple: true,
    radius: 10,
    near: 4,
    density: 2.3,
    herbs: 0.12,
    debris: 0.66,
    wind: 0.34,
    card: 256,
  },
  medium: { mobile: true, radius: 15, near: 7, density: 7.8, herbs: 0.41, debris: 3.2, wind: 0.7, card: 512 },
  high: { radius: 20, near: 9, density: 10, herbs: 0.54, debris: 4.1, wind: 1, card: 512 },
  ultra: { radius: 25, near: 12, density: 13, herbs: 0.64, debris: 4.8, wind: 1, card: 512 },
};
export const SPECIES = [
  { name: 'Tall gum', crown: 5.1, radius: 0.45, leaf: 'sickle' },
  { name: 'Gum', crown: 4.2, radius: 0.35, leaf: 'sickle' },
  { name: 'Fig', crown: 8.4, radius: 1, leaf: 'oval' },
  { name: 'Paperbark', crown: 4.1, radius: 0.35, leaf: 'narrow' },
  { name: 'Spreading gum', crown: 6.2, radius: 0.6, leaf: 'sickle' },
];
export const clamp = (x) => Math.min(1, Math.max(0, x));
export function random(seed) {
  let n = seed | 0;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z);
  let u = x - i,
    v = z - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    ((hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
      (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v) /
    4294967296
  );
}

// Rasterise habitat once. Red is open ground, green is canopy shade,
// blue marks the riparian fringe. Keep only RGB-derived bytes on the CPU.
export function habitat({ x0, z0, width, height, land, block, paths, water, trees }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(-x0, -z0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const draw = (p, col, w = 0) => {
    if (!p?.length) return;
    c.beginPath();
    c.moveTo(...p[0]);
    for (let n = 1; n < p.length; n++) c.lineTo(...p[n]);
    if (w) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
  };
  c.fillStyle = '#000';
  c.fillRect(x0, z0, width, height);
  for (const ring of land) draw(ring, '#f00');
  c.globalCompositeOperation = 'lighter';
  for (const ring of water) draw(ring, '#00f', 14);
  c.globalCompositeOperation = 'source-over';
  for (const ring of [...block, ...water]) {
    draw(ring, '#000');
    draw(ring, '#000', 1.25);
  }
  for (const [points, w] of paths) draw(points, '#000', w + 1.2);
  c.globalCompositeOperation = 'lighter';
  // Small cached radial brush, also reused for the terrain contact map.
  const brush = document.createElement('canvas');
  brush.width = brush.height = 32;
  const b = brush.getContext('2d'),
    r = b.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#00ff00');
  r.addColorStop(0.32, '#00ac00');
  r.addColorStop(1, '#000000');
  b.fillStyle = r;
  b.fillRect(0, 0, 32, 32);
  for (const tree of trees) {
    const size = SPECIES[tree.t].crown * tree.s * 1.32;
    c.drawImage(brush, tree.x - size, tree.z - size, 2 * size, 2 * size);
  }
  const data = c.getImageData(0, 0, width, height).data;
  const shade = new Uint8Array(width * height),
    // Only the shade field goes to the GPU. Three land classes fit in
    // two bits, so four neighbouring sites share one CPU byte.
    zoneBits = new Uint8Array(Math.ceil(shade.length / 4));
  for (let k = 0; k < shade.length; k++) {
    shade[k] = data[4 * k + 1];
    const zone = data[4 * k] < 215 ? 0 : data[4 * k + 2] > 50 ? 2 : 1;
    zoneBits[k >> 2] |= zone << (2 * (k & 3));
  }
  canvas.width = canvas.height = 1;
  return { x0, z0, width, height, shade, zoneBits };
}

// Hosts can also supply the original byte-per-site map.
export function zoneAt(map, k) {
  if (!map.zoneBits) return map.zones[k];
  return (map.zoneBits[k >> 2] >> (2 * (k & 3))) & 3;
}

// Sample the triangles actually rendered by a regular height grid. Bilinear
// DEM heights alone leave floating debris on cut banks and coarse Low meshes.
export function gridSampler(geometry) {
  const p = geometry.attributes.position,
    x0 = p.getX(0),
    z0 = p.getZ(0),
    step = p.getX(1) - x0;
  let cols = 1;
  while (cols < p.count && p.getZ(cols) === z0) cols++;
  const rows = p.count / cols;
  return (x, z) => {
    const u = (x - x0) / step,
      v = (z - z0) / step,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= cols - 1 || j >= rows - 1) return -Infinity;
    const a = i + j * cols,
      du = u - i,
      dv = v - j;
    return du + dv < 1
      ? p.getY(a) * (1 - du - dv) + p.getY(a + 1) * du + p.getY(a + cols) * dv
      : p.getY(a + cols + 1) * (du + dv - 1) + p.getY(a + cols) * (1 - du) + p.getY(a + 1) * (1 - dv);
  };
}

export function sampleSite(field, x, z, out = {}) {
  const { map, height, water, mask } = field;
  const i = Math.floor(x - map.x0),
    j = Math.floor(z - map.z0);
  if (i < 0 || j < 0 || i >= map.width || j >= map.height) return null;
  const k = j * map.width + i,
    zone = zoneAt(map, k);
  if (!zone) return null;
  const y = height(x, z);
  if (!(y > water + 0.055)) return null;
  const s = mask?.(x, z);
  if (s && Math.max(s[0], s[1]) > 0.24) return null;
  const bank = zone === 2 || !!(s && s[2] > 0.22);
  const shade = map.shade[k] / 255;
  const cover = 0.62 * noise(x * 0.42, z * 0.42) + 0.38 * noise(x * 0.13 + 1, z * 0.13);
  out.x = x;
  out.y = y;
  out.z = z;
  out.bank = bank;
  out.shade = shade;
  out.cover = cover;
  return out;
}

// Use the same lattice for turf colour and dry clumps. One R8 tile spans
// the detailed park slice. Hardware interpolation uses the same corner
// values and cubic weight as noise(), with 8-bit quantisation.
export const moisture = { frequency: 0.23, offset: 17, size: 256, margin: 40 };
export function moistureGrid() {
  const { size, margin } = moisture;
  const pixels = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) pixels[y * size + x] = hash(x - margin, y - margin) >>> 24;
  return pixels;
}

// The blade mesh, contact map and CPU batches share a single fade window.
export const bladeFade = { start: 0.54, end: 0.79 };
export const SIZE = 5;
// Independent streams keep the origins stable across detail levels.
export function tile(field, p, i, j) {
  const origin = hash(i, j);
  const items = [];
  // Candidate fields are scratch. Only accepted plants enter the tile.
  const candidate = {};
  function scatter(rate, salt, place) {
    const r = random(origin ^ salt);
    for (let k = 0; k < Math.ceil(rate * SIZE * SIZE); k++) {
      const site = sampleSite(field, (i + r()) * SIZE, (j + r()) * SIZE, candidate);
      // The candidate always consumes the same number of random values.
      const u = r(),
        v = r(),
        rot = r() * Math.PI * 2,
        lod = r();
      if (site) place(site, u, v, rot, lod);
    }
  }
  scatter(p.density, 3841, (s, u, v, rot, lod) => {
    const { x, y, z, shade, bank, cover } = s;
    if (u > clamp((cover - 0.08) * 2.2) * (1 - 0.42 * shade)) return;
    const moistureValue = noise(x * moisture.frequency + moisture.offset, z * moisture.frequency);
    const dry = !bank && moistureValue < 0.31 + 0.14 * (u - 0.5);
    const clump = bank || cover > 0.48 || v < 0.35;
    const h = (bank ? 0.32 : clump ? 0.235 : 0.14) * (0.64 + 0.88 * v) * (0.84 + 0.48 * cover);
    const layer = bank ? 'sedge' : clump ? 'tussock' : 'blade';
    items.push({ x, y, z, rot, layer, h, w: h * (1.02 + 0.53 * u), lod, shade, dry });
  });
  scatter(p.herbs * (p.simple ? 1 : 1.85), 9104, (s, u, v, rot, lod) => {
    if (!s.bank && (s.shade < 0.16 || u > s.shade * (s.cover > 0.35 ? 1.74 : 0.72))) return;
    const h = (s.bank ? 0.59 : 0.51) * (0.58 + v * 0.91);
    items.push({
      x: s.x,
      y: s.y,
      z: s.z,
      shade: s.shade,
      bank: s.bank,
      cover: s.cover,
      layer: !p.simple && v > 0.88 ? 'shrub' : 'fern',
      rot,
      lod,
      h,
      w: h * (1.05 + 0.28 * u),
    });
  });
  scatter(p.debris, 5810, (s, u, v, rot, lod) => {
    if (s.shade < 0.1 || u > s.shade * 1.3) return;
    const layer = p.simple ? 'litter' : v < 0.12 ? 'stick' : v < 0.2 ? 'stone' : 'litter';
    const h = (0.5 + v * 0.68) * (layer === 'stone' ? 0.37 : layer === 'stick' ? 0.72 : 0.29);
    items.push({
      x: s.x,
      y: s.y,
      z: s.z,
      shade: s.shade,
      bank: s.bank,
      cover: s.cover,
      layer,
      h,
      w: h,
      rot,
      lod,
      dry: layer === 'litter' && v < 0.56,
    });
  });
  return items;
}

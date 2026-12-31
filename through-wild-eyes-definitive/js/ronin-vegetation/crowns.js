// Keep crossing leaf sprays together. A dense crown can have dozens of
// them in one half-metre cell. Prefer the largest pair at each site.
// Return null for assets that do not use the expected indexed cards.
export function thinSprays(T, source, cell) {
  const p = source.attributes.position,
    indices = source.index?.array;
  if (!indices || indices.length < 12000 || indices.length % 12 || source.groups.length) return null;
  const slots = new Map();
  for (let j = 0; j < indices.length; j += 12) {
    let key, area;
    for (let offset = 0; offset <= 6; offset += 6) {
      const k = j + offset;
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2],
        d = indices[k + 5];
      if (a !== indices[k + 3] || c !== indices[k + 4]) return null;
      const x = (p.getX(a) + p.getX(c)) * 0.5;
      const y = (p.getY(a) + p.getY(c)) * 0.5;
      const z = (p.getZ(a) + p.getZ(c)) * 0.5;
      if (offset) {
        if ((x - key.x) ** 2 + (y - key.y) ** 2 + (z - key.z) ** 2 > 0.0001) return null;
      } else {
        key = { x, y, z };
        area = (p.getX(b) - p.getX(d)) ** 2 + (p.getY(b) - p.getY(d)) ** 2 + (p.getZ(b) - p.getZ(d)) ** 2;
      }
    }
    const id = Math.floor(key.x / cell) + ',' + Math.floor(key.y / cell) + ',' + Math.floor(key.z / cell);
    const prior = slots.get(id);
    if (!prior || prior.area < area) slots.set(id, { j, area });
  }
  if (slots.size * 12 >= indices.length) return null;
  const index = new indices.constructor(slots.size * 12);
  let write = 0;
  for (const { j } of slots.values()) {
    index.set(indices.subarray(j, j + 12), write);
    write += 12;
  }
  const geometry = new T.BufferGeometry();
  for (const [k, a] of Object.entries(source.attributes)) geometry.setAttribute(k, a);
  geometry.setIndex(new T.BufferAttribute(index, 1));
  return geometry;
}

// The park bakes the entire crown into a 1:2 cell padded above and below.
// Crop geometry and UVs together with a guard band for wind and filtering.
// The size and anchor of the visible part remain unchanged.
export function atlasBounds(T, trees) {
  return trees.meshes.map(([hi], i) => {
    const cell = trees.impSize[i],
      span = new T.Vector3(0, 1, 0);
    if (!hi.cap || !cell) return span;
    const box = new T.Box3();
    for (const m of [hi.bark, hi.leaves]) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox);
    }
    const pad = 0.03;
    return span.set(
      Math.max(0, (box.min.y - cell.bottom) / cell.h - pad),
      Math.min(1, (box.max.y - cell.bottom) / cell.h + pad),
      -cell.bottom / cell.h,
    );
  });
}

// Each local spray is a separate indexed quad. Choose its motif once,
// independent of camera order, and mirror some sprays at their midrib.
// Leave unknown layouts alone so the caller can use a single motif.
export function sprayUV(T, geometry, seed) {
  const uv = geometry.attributes.uv,
    ix = geometry.index?.array;
  if (!uv || !ix || uv.count % 4 || ix.length % 6) return null;
  for (let j = 0; j < ix.length; j++) {
    if (ix[j] >> 2 !== ix[j - (j % 6)] >> 2) return null;
  }
  const data = new Uint16Array(uv.count * 2);
  for (let i = 0; i < uv.count; i += 4) {
    // Crossed sprays sample different cells. Both cells have transparent
    // gutters so that the last two meaningful mip levels stay separate.
    const pair = i >> 3;
    const cell = ((i >> 2) ^ (Math.imul(pair + seed, 0x9e3779b1) >>> 31)) & 1;
    const mirror = Math.imul(i + seed, 0x85ebca6b) >>> 31;
    for (let j = i; j < i + 4; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      if ((u !== 0 && u !== 1) || (v !== 0 && v !== 1)) return null;
      data[j * 2] = Math.round((cell + (mirror ? 1 - u : u)) * 32767.5);
      data[j * 2 + 1] = v * 65535;
    }
  }
  return new T.BufferAttribute(data, 2, true);
}

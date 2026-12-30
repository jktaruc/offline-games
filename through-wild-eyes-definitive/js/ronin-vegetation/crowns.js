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

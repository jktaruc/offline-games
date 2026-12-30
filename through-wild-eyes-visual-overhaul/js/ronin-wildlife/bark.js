// Branches can cross without sharing any triangles. Use the connected piece
// containing the exact vertex picked by BranchIndex, even at a tight fork.
// A WeakMap lets a quality switch release the old geometry and its table.
const pieces = new WeakMap();
const { min, max, abs, hypot } = Math;
const bound = (value, limit) => max(-limit, min(limit, value));
function component(geometry, vertex) {
  const ix = geometry.index.array;
  let table = pieces.get(geometry);
  if (!table) {
    const roots = new Uint32Array(geometry.attributes.position.count),
      groups = new Map();
    for (let i = 0; i < roots.length; i++) roots[i] = i;
    function find(i) {
      while (i !== roots[i]) {
        roots[i] = roots[roots[i]];
        i = roots[i];
      }
      return i;
    }
    for (let i = 0; i < ix.length; i += 3) {
      const a = find(ix[i]);
      roots[find(ix[i + 1])] = a;
      roots[find(ix[i + 2])] = a;
    }
    for (let i = 0; i < roots.length; i++) roots[i] = find(i);
    for (let i = 0; i < ix.length; i += 3) {
      const id = roots[ix[i]];
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(i);
    }
    for (const [id, list] of groups) groups.set(id, new Uint32Array(list));
    table = { roots, groups };
    pieces.set(geometry, table);
  }
  return table.groups.get(table.roots[vertex]);
}

// In branch coordinates x follows the perch, z crosses it. Height is the
// residual from the sloping tangent, in metres. A miss is distinct from zero.
export function branchSampler(geometry, local, bottom, scale, along, side) {
  const key = bottom ? local.bottom : local.top;
  const vertex = bottom ? local.bottomIndex : local.topIndex;
  if (!Number.isInteger(vertex) || !geometry?.index) return null;
  const list = component(geometry, vertex);
  if (!list) return null;
  const p = geometry.attributes.position,
    ix = geometry.index.array;
  const { x, y, z } = local.dir,
    flat = hypot(x, z),
    dx = x / flat,
    dz = z / flat;
  const start = along * flat;
  return (across, depth) => {
    const u = (start + side * across) / scale,
      v = (side * depth) / scale;
    const X = key.x + dx * u - dz * v,
      Z = key.z + dz * u + dx * v,
      Y = key.y + (y * u) / flat;
    let best = Infinity;
    for (let j = 0; j < list.length; j++) {
      const i = list[j],
        a = ix[i],
        b = ix[i + 1],
        c = ix[i + 2];
      const ax = p.getX(a),
        bx = p.getX(b),
        cx = p.getX(c);
      if (X < min(ax, bx, cx) - 1e-6 || X > max(ax, bx, cx) + 1e-6) continue;
      const az = p.getZ(a),
        bz = p.getZ(b),
        cz = p.getZ(c);
      const A = bx - ax,
        B = cx - ax,
        C = bz - az,
        D = cz - az,
        det = A * D - B * C;
      if (bottom ? det < 1e-10 : det > -1e-10) continue;
      const w = ((X - ax) * D - (Z - az) * B) / det,
        h = ((Z - az) * A - (X - ax) * C) / det;
      if (w < -0.0001 || h < -0.0001 || w + h > 1.0001) continue;
      const height = (p.getY(a) * (1 - w - h) + p.getY(b) * w + p.getY(c) * h - Y) * scale;
      if (abs(height) < abs(best)) best = height;
    }
    return Number.isFinite(best) ? best : null;
  };
}

// Fit the two sides of a grip separately. A broad, flat facet should not
// close the long toes as tightly as a narrow, round twig.
export function fitPad(sample, x, radius, bottom) {
  // Sites on a facet edge often lack a surface directly below one foot.
  // Search across that same branch. Keep both hanging feet in one plane.
  let base = sample(x, 0),
    depth = 0;
  const limit = bottom ? 0.014 : 0.023;
  if (!bottom && (base === null || abs(base) > limit)) {
    let cost = base === null ? Infinity : abs(base);
    for (const shift of [-0.005, 0.005, -0.01, 0.01, -0.015, 0.015, -0.02, 0.02]) {
      const h = sample(x, shift);
      if (h === null || abs(h) > limit) continue;
      const score = abs(h) + abs(shift) * 0.54;
      if (score < cost) {
        cost = score;
        depth = shift;
        base = h;
      }
    }
  }
  if (base === null || abs(base) > 0.045) return null;
  const front = sample(x, depth - 0.008),
    rear = sample(x, depth + 0.008);
  const left = sample(x - 0.006, depth),
    right = sample(x + 0.006, depth);
  const roll = left === null || right === null ? 0 : bound((right - left) / 0.012, 0.5);
  const pitch = front === null || rear === null ? 0 : bound((rear - front) / 0.016, 0.64);
  const span = min(0.032, max(0.011, radius * 0.75));
  function curve(d) {
    const outer = sample(x, depth + d);
    if (outer === null) return radius;
    const drop = bound((base + pitch * d - outer) * (bottom ? -1 : 1), span);
    if (drop < 0) return radius;
    const fitted = (d * d + drop * drop) / (2 * max(0.0001, drop));
    return max(radius * 0.6, min(radius * 2.5, fitted));
  }
  return { depth, height: bound(base, limit), roll, pitch, front: curve(-span), rear: curve(span) };
}

// Both ankles share a plane through the hanging torso. Prefer an exact
// fit, then the smallest change in stance. Account for the existing limit
// on the rotation of the hips when the two sides have different heights.
export function roostSeat(sample, slope, canSlide) {
  let best = Infinity,
    seat = 0,
    depth = 0;
  for (const x of canSlide ? [0, -0.01, 0.01, -0.024, 0.024, -0.03, 0.03] : [0]) {
    for (const z of [0, -0.005, 0.005, -0.01, 0.01, -0.015, 0.015, -0.02, 0.02]) {
      const a = sample(x - 0.024, z),
        b = sample(x + 0.024, z);
      if (a === null || b === null) continue;
      const tilt = abs(slope + (b - a) / 0.048);
      const cost =
        max(0, abs(a) - 0.014, abs(b) - 0.014) +
        0.024 * max(0, tilt - Math.tan(0.74)) +
        0.03 * max(abs(a), abs(b)) +
        0.04 * (abs(x) + abs(z));
      if (cost < best) {
        best = cost;
        seat = x;
        depth = z;
      }
      if (!x && !z && cost < 0.00042) return { seat, depth };
    }
  }
  return { seat, depth };
}

// The site chosen by gameplay can be the last vertex of a branch. Move the
// rendered stance inwards by at most half a stance plus 6 mm. Pick this at
// landing, in tree coordinates, so turning round never changes the anchor.
export function seatOffset(sample, halfWidth) {
  const limit = 0.023;
  function supported(x) {
    for (const z of [0, -0.005, 0.005, -0.01, 0.01, -0.015, 0.015, -0.02, 0.02]) {
      const y = sample(x, z);
      if (y !== null && abs(y) <= limit) return true;
    }
    return false;
  }
  const left = supported(-halfWidth),
    right = supported(halfWidth);
  if (left && right) return 0;
  for (const margin of [0.006, 0]) {
    const d = halfWidth + margin;
    if (right && supported(margin) && supported(d + halfWidth)) return d;
    if (left && supported(-margin) && supported(-d - halfWidth)) return -d;
  }
  return 0;
}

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
  // A grip needs hundreds of closely spaced samples. Cull whole faces
  // against its footprint once, keeping the full list for longer queries.
  let nearby;
  return (across, depth) => {
    if (!nearby && (bottom || abs(across) > 0.085)) {
      nearby = [];
      const X = key.x + (dx * start) / scale,
        Z = key.z + (dz * start) / scale,
        extent = (bottom ? 0.15 : 0.33) / scale + 0.0001;
      for (const i of list) {
        const a = ix[i],
          b = ix[i + 1],
          c = ix[i + 2];
        if (
          X + extent < min(p.getX(a), p.getX(b), p.getX(c)) ||
          X - extent > max(p.getX(a), p.getX(b), p.getX(c)) ||
          Z + extent < min(p.getZ(a), p.getZ(b), p.getZ(c)) ||
          Z - extent > max(p.getZ(a), p.getZ(b), p.getZ(c))
        )
          continue;
        nearby.push(i);
      }
    }
    const faces =
      nearby && abs(across) <= (bottom ? 0.1 : 0.25) && abs(depth) <= (bottom ? 0.1 : 0.17) ? nearby : list;
    const u = (start + side * across) / scale,
      v = (side * depth) / scale;
    const X = key.x + dx * u - dz * v,
      Z = key.z + dz * u + dx * v,
      Y = key.y + (y * u) / flat;
    let best = Infinity;
    for (let j = 0; j < faces.length; j++) {
      const i = faces[j],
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
  // Hanging feet have already been placed by roostSeat.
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

// Prefer a parallel pair of ankles under the limb. Near a fork the two
// contact patches may be staggered. A small fore/aft offset is cheaper
// and anatomically safer than exceeding the reach of either shank.
const transverse = [0, -0.005, 0.005, -0.01, 0.01, -0.015, 0.015, -0.02, 0.02];
const fine = [
  0, -0.002, 0.002, -0.004, 0.004, -0.006, 0.006, -0.008, 0.008, -0.01, 0.01, -0.012, 0.012, -0.014, 0.014,
  -0.016, 0.016, -0.018, 0.018, -0.02, 0.02,
];
export function roostSeat(sample, slope, canSlide) {
  let best = Infinity,
    seat = 0,
    left = 0,
    right = 0,
    supported = false,
    width = 0.024;
  const spans = new Map();
  // A vertex on a sharp end can support a ray but leave four toes
  // outside the limb. Penalise missing edges and sudden height changes.
  function edge(x, z, h) {
    const key = Math.round(x * 1000) * 128 + Math.round(z * 1000);
    if (spans.has(key)) return spans.get(key);
    let risk = 0;
    for (const d of [-0.0053, 0.0053, -0.0106, 0.0106]) {
      const y = sample(x + d, z);
      risk += y === null ? 0.006 : max(0, abs(y - h) - abs(d) * 0.9);
    }
    spans.set(key, risk);
    return risk;
  }
  function consider(x, z, w, a, b, span = 0.024) {
    if (a === null || b === null) return;
    const rise = abs((a + b) * 0.5);
    const tilt = abs(slope + (b - a) / (2 * span));
    const excess = max(0, rise - 0.032, abs(a) - 0.042, abs(b) - 0.042) + 0.024 * max(0, tilt - 0.84);
    let cost =
      excess * 8 +
      (0.024 - span) * 0.19 +
      0.04 * (abs(x) + max(abs(z), abs(w))) +
      0.055 * max(abs(a), abs(b)) +
      0.065 * abs(w - z);
    if (cost >= best) return;
    const risk = edge(x - span, z, a) + edge(x + span, w, b);
    cost += risk;
    if (cost < best) {
      best = cost;
      width = span;
      seat = x;
      left = z;
      right = w;
      supported = excess < 0.00001 && risk < 0.0001;
    }
  }
  for (const x of canSlide ? [0, -0.01, 0.01, -0.024, 0.024, -0.03, 0.03, -0.036, 0.036] : [0]) {
    for (const z of transverse) {
      consider(x, z, z, sample(x - 0.024, z), sample(x + 0.024, z));
      if (best < 0.00042 && supported) return { seat, left, right, width };
    }
  }
  if (!supported) {
    // Refine only difficult landings, caching each cross-section rather
    // than raycasting for every possible combination of the two feet.
    const a = [],
      b = [];
    for (const span of canSlide ? [0.024, 0.021, 0.018, 0.016] : [0.024]) {
      for (const x of canSlide
        ? [
            0, -0.002, 0.002, -0.004, 0.004, -0.006, 0.006, -0.008, 0.008, -0.012, 0.012, -0.016, 0.016,
            -0.02, 0.02, -0.024, 0.024, -0.026, 0.026, -0.03, 0.03, -0.032, 0.032, -0.034, 0.034, -0.036,
            0.036, -0.04, 0.04,
          ]
        : [0]) {
        for (let j = 0; j < fine.length; j++) {
          a[j] = sample(x - span, fine[j]);
          b[j] = sample(x + span, fine[j]);
        }
        for (let j = 0; j < fine.length; j++) {
          if (a[j] === null) continue;
          for (let k = 0; k < fine.length; k++) {
            if (abs(fine[j] - fine[k]) <= 0.018) consider(x, fine[j], fine[k], a[j], b[k], span);
          }
        }
      }
      if (supported) break;
    }
  }
  return { seat, left, right, width };
}

// A short-legged bird cannot simply split the height difference between
// feet on opposite sides of a ridge. Look for a flatter line of support.
export function shortStance(sample, slope, width) {
  const a = sample(-width, 0),
    b = sample(width, 0);
  const span = 2 * width;
  if (a === null || b === null || abs(span * slope + b - a) < 0.031) return 0;
  let offset = 0,
    best = Infinity;
  for (const z of transverse) {
    const lo = sample(-width, z),
      hi = sample(width, z);
    if (lo === null || hi === null || max(abs(lo), abs(hi)) > 0.023) continue;
    const cost = max(0, abs(span * slope + hi - lo) - 0.03) + 0.08 * abs(z) + 0.12 * abs(lo + hi);
    if (cost < best) {
      offset = z;
      best = cost;
    }
  }
  return offset;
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

// Centre the paws over the usable strip of wood. The origin is a real
// vertex, often on the edge of a branch rather than on the crown.
// Choose in tree space so turning round does not move the body sideways.
export function possumSeat(sample, flat, radius) {
  let best = Infinity,
    seat = 0,
    bias = 0,
    lift = 0;
  const spread = min(0.044, 0.48 * radius);
  for (const offset of [0, -0.026, 0.026, -0.054, 0.054, -0.083, 0.083, -0.108, 0.108, -0.118, 0.118]) {
    for (const cross of [
      0, -0.006, 0.006, -0.012, 0.012, -0.018, 0.018, -0.024, 0.024, -0.032, 0.032, -0.04, 0.04, -0.052,
      0.052,
    ]) {
      if (hypot(offset, cross) > 0.126 || best < 0.12 * abs(offset)) continue;
      for (const width of [spread, 0.014, 0.009, 0.003, 0.001]) {
        let total = 0,
          lo = Infinity,
          hi = -Infinity,
          n = 0,
          ends = 0;
        for (const z of [-0.099, 0.099]) {
          const before = n;
          for (const x of [-width, width]) {
            const h = sample((z + offset) * flat, x + cross);
            if (h === null || abs(h) > 0.037) continue;
            total += h;
            lo = min(lo, h);
            hi = max(hi, h);
            n++;
          }
          const line = sample((z + offset) * flat, cross);
          if (n > before || (line !== null && abs(line) < 0.037)) ends++;
        }
        if (!n) continue;
        const cost =
          0.055 * (4 - n) +
          0.18 * (2 - ends) +
          abs(total / n) * 0.28 +
          (hi - lo) * 0.42 +
          0.12 * hypot(cross, offset) +
          0.11 * abs(spread - width) +
          (width < 0.006 ? 0.015 : 0);
        if (cost < best) {
          best = cost;
          seat = offset;
          bias = cross;
          lift = bound(total / n + 0.005, 0.021);
        }
        if (best < 0.002) return { seat, bias, lift };
      }
    }
  }
  // At a tapered end a single line of bark may be all that remains.
  // Try a staggered fore/hind stance before falling back to the cylinder.
  if (best > 0.04) {
    let merit = Infinity;
    for (const span of best > 0.18 ? [0.088, 0.046] : [0.088])
      for (const along of [seat, 0.116, -0.116, 0.105, -0.105, 0.1, -0.1, 0.05, -0.05, 0.033, -0.033, 0]) {
        for (const across of [0, bias, -0.006, 0.006, -0.015, 0.015, -0.032, 0.032, -0.046, 0.046]) {
          let hits = 0,
            total = 0;
          for (const z of [-span, span]) {
            const h = sample((along + z) * flat, across);
            if (h !== null && abs(h) < 0.035) {
              hits++;
              total += h;
            }
          }
          if (hits !== 2) continue;
          const cost = 0.088 - span + abs(total) * 0.25 + 0.1 * hypot(along, across);
          if (cost < merit) {
            merit = cost;
            seat = along;
            bias = across;
            lift = bound(total / 2 + 0.005, 0.021);
          }
        }
      }
  }
  return { seat, bias, lift };
}

// Solve height in the tilted root frame. Raising a paw on a slope
// changes the horizontal intersection, so refine the hit twice.
export function pawTarget(sample, slope, bias, lift, out, x, z, ground) {
  const c = Math.cos(slope),
    s = Math.sin(slope);
  let best = Infinity;
  out.set(x, ground, z);
  for (const dz of [0, 0.012, -0.012, 0.024, -0.024, 0.036, 0.048, 0.06, 0.072, 0.084]) {
    let v;
    for (const u of [
      x,
      x * 0.8,
      x * 0.6,
      x * 0.45,
      Math.sign(x) * 0.014,
      Math.sign(x) * 0.009,
      Math.sign(x) * 0.005,
      Math.sign(x) * 0.002,
      0,
    ]) {
      v = z - dz * Math.sign(z);
      // Offset opposing wrists fore and aft on a narrow twig.
      if (abs(u) < 0.015) v += (abs(u) < 0.008 ? 0.022 : 0.014) * Math.sign(x);
      if (abs(u) < 0.008 && abs(v - z) > 0.048) continue;
      if (u && dz > (z < 0 ? 0.084 : 0.036)) continue;
      if (!u && dz) continue;
      if (!u) v = Math.sign(z) * (Math.sign(x) > 0 ? 0.062 : 0.091) + z - (z < 0 ? -0.126 : 0.074);
      let y = ground,
        ok = true;
      const cost = 0.32 * abs(dz) + 0.21 * abs(x - u);
      if (best <= cost) continue;
      for (let i = 0; i < 3; i++) {
        const h = sample(-v * c - y * s, u + bias);
        if (h === null) {
          ok = false;
          break;
        }
        const next = (h - lift) * c;
        if (abs(next - y) < 0.0001) {
          y = next;
          break;
        }
        y = next;
      }
      if (!ok || abs(y - ground) > 0.038) continue;
      const front = z < 0;
      const distance = hypot(
        u - Math.sign(x) * (front ? 0.048 : 0.056),
        y - (front ? 0.078 : 0.088),
        v - (front ? -0.105 : 0.095),
      );
      const score =
        4 * max(0, distance - (front ? 0.118 : 0.113)) +
        (abs(u) < 0.008 ? 0.021 : 0) +
        cost +
        0.13 * abs(y - ground) +
        max(0, -y - 0.015);
      if (score < best) {
        out.set(u, bound(y, 0.03), v);
        best = score;
      }
    }
  }
}

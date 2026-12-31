import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wildlifeMesh } from './coat.js?v=9bcd90c681';
// The skull is lofted along its long axis. The extra rings around the nose,
// brow and jaws keep the profile and reveal a narrow snout in front view.
function foxFace(kit, head, young, companion) {
  const { grid, section, line, eyes } = kit,
    { sin, cos, PI } = Math;
  const scale = 0.000224,
    U = (x) => (x - 955) * scale,
    H = (y) => (221 - y) * scale;
  const face = [
    [649, 312, 324, 6],
    [654, 302, 337, 31],
    [673, 291, 350, 48],
    [713, 273, 367, 65],
    [774, 231, 374, 86],
    [809, 169, 375, 110],
    [849, 135, 380, 140],
    [880, 114, 394, 155],
    [925, 97, 394, 165],
    [988, 84, 377, 166],
    [1041, 93, 335, 148],
    [1090, 136, 297, 112],
    [1111, 194, 240, 34],
    [1114, 220, 221, 0.1],
  ];
  function skin(t, a) {
    const [x, top, bottom, w] = section(face, t),
      y = (top + bottom) / 2 + ((top - bottom) / 2) * sin(a);
    // Angle the nape UVs into the fur, leaving the pinna on its own shell.
    return [cos(a) * w * scale, H(y), U(x), x - Math.max(0, x - 991) * 0.87, y, 1.13];
  }
  grid(head, companion ? 13 : 35, companion ? 12 : 32, 0x7e7168, 1, (t, u) => skin(t, 2 * PI * u));
  const blink = eyes(
    head,
    [0.0332, H(207), U(875)],
    [0.0034, 0.0066, 0.0062],
    [875, 207, 27, 29],
    0.0022,
    true,
  );
  const pinnae = [
    [8, 1112, 1118, 0.05],
    [20, 1088, 1124, 0.048],
    [49, 1060, 1127, 0.045],
    [88, 1038, 1130, 0.041],
    [132, 1028, 1114, 0.039],
    [172, 1036, 1088, 0.035],
    [209, 1046, 1061, 0.022],
  ];
  for (const side of [1, -1]) {
    // Concave inner shell, rolled helix and convex back.
    grid(head, companion ? 6 : 14, companion ? 8 : 18, 0x392622, 3, (t, u) => {
      const [v, f, b, r] = section(pinnae, t),
        a = 2 * PI * u,
        w = sin(a),
        z = f + (b - f) * (0.5 + 0.5 * w);
      const rim = Math.exp(-Math.pow((Math.abs(w) - 0.81) * 6, 2)) * 0.0028;
      const x =
        r +
        (cos(a) > 0 ? rim - 0.0031 * (1 - w * w) : -0.0084 * (1 - w * w)) -
        0.005 * w -
        0.006 * t;
      return [side * x, H(v) - 0.001, U(z) - 0.006, z, v, cos(a) > 0 ? 1.1 : 0.54];
    });
    // Black nasal pad, nostril rims and the crease between the jaws.
    grid(head, 8, 12, 0x231b1a, 3, (t, u) => {
      const a = 2 * PI * u,
        w = sin(t * PI);
      return [
        side * (0.006 + 0.0058 * cos(a) * w),
        H(320 + 25 * sin(a) * w),
        U(643 + 41 * t),
        650 + 30 * t,
        320 + 23 * sin(a) * w,
        0.74,
      ];
    });
    if (companion) continue;
    const mouth = [];
    for (let j = 0; j <= 10; j++) {
      const [x, y, z] = skin(0.21 + (0.205 * j) / 10, -0.72 - 0.22 * sin(j * 0.31));
      mouth.push([side * (x + 0.0002), y, z, j === 10 ? 0.00015 : 0.00067]);
    }
    line(head, mouth, 0x231619, 4);
    for (let i = 0; i < 11; i++) {
      const [x, y, z] = skin(0.218 + (0.14 * (i % 5)) / 5, 0.14 * sin(i * 5) - 0.21);
      const down = 0.028 * cos(i * 4.8);
      line(
        head,
        [
          [x * side, y, z, 0.00023],
          [side * (x + 0.011), y + 0.004 + down * 0.36, z - 0.006, 0.00014],
          [side * (x + 0.025), y + down, z - 0.013 + 0.011 * sin(i), 0.000012],
        ],
        i % 4 === 0 ? 0x998273 : 0x392629,
        3,
        1,
      );
    }
  }
  if (companion) return blink;
  // Tapered locks lift guard hairs above the cheek and jawline.
  for (let i = 0; i < 130; i++) {
    const a = 2.4 * i,
      k = 0.552 + (0.25 * ((i * 37) % 131)) / 131;
    grid(head, 3, 2, 0x817365, 1, (t, u) => {
      const p = skin(k + 0.078 * t, a + 0.117 * (u - 0.5) * (1.001 - t));
      p[0] += cos(a) * (0.00015 + 0.0023 * t);
      p[1] += sin(a) * (0.00015 + 0.0026 * t);
      p[5] = 0.92 + 0.34 * t;
      return p;
    });
  }
  return blink;
}

// Each spanwise sample joins the articulated leading edge to a scalloped
// trailing edge. Long fingers diverge from the wrist. The thumb is free.
// Store all rest and flight coordinates once, then blend at the joints.
function foxWing(kit, spine, s, companion) {
  const { grid, build, T } = kit,
    { sin, cos, PI } = Math;
  const holder = {},
    rows = companion ? 20 : 48,
    cols = companion ? 6 : 12;
  const segments = [
    // inner leading x,z  outer x,z  scallop
    [0.019, -0.212, 0.025, 0.048, 0.064],
    [0.167, -0.232, 0.198, -0.011, 0.044],
    [0.252, -0.287, 0.367, -0.048, 0.035],
    [0.273, -0.295, 0.513, -0.106, 0.021],
    [0.564, -0.178, 0.564, -0.178, 0],
  ];
  const coords = [];
  function sample(u, t) {
    const k = Math.min(3, Math.floor(u * 4)),
      v = u * 4 - k,
      a = segments[k],
      b = segments[k + 1],
      arch = sin(v * PI),
      edge = sin(t * PI),
      lead = a[0] + v * (b[0] - a[0]),
      back = a[2] + v * (b[2] - a[2]),
      start = a[1] + v * (b[1] - a[1]) + (k === 0 ? 0.04 : k === 1 ? 0.013 : -0.004) * arch,
      end = a[3] + v * (b[3] - a[3]) - a[4] * arch;
    const x = lead + (back - lead) * t,
      z = start + (end - start) * t;
    const y =
      0.006 + 0.019 * edge * sin(PI * u) - 0.008 * arch + 0.0025 * cos(u * 24 * PI) * edge;
    // At rest the wrist points down the sides of the chest and the
    // fingers tuck behind the ankles. Curved pleats wrap the rib cage.
    const fz =
      (-0.197 - 0.048 * sin(u * PI)) * (1 - u ** 5) +
      0.235 * t * (1 - u ** 5) -
      0.018 * u ** 5;
    const theta = 1.18 - 3.39 * u + 0.29 * t * (1 - u ** 4);
    const reach =
      (0.055 +
        0.023 * sin(t * PI) -
        0.027 * t +
        0.005 * cos(u * 8 * PI) +
        0.01 * sin(u * PI)) *
      (1 - 0.45 * u ** 5);
    const fx = 0.006 + reach * cos(theta),
      fy = reach * sin(theta) - 0.004;

    return [x, y, z, fx, fy, fz];
  }
  grid(holder, rows, cols, 0x4d2926, 2, (u, t) => {
    const a = sample(u, t);
    coords.push(a);
    const rib = Math.abs(sin(u * 4 * PI));
    return [
      s * a[0],
      a[1],
      a[2],
      651 + a[0] * 1022,
      657 + (a[2] + 0.31) * 1491,
      (0.34 + 0.32 * rib) * (0.78 + 0.19 * sin(t * PI)),
    ];
  });
  // Tapered elongated phalanges, forearm and hooked thumb, bound to the
  // same curved surface as the membrane, in a single draw per wing.
  function bone(rows, points, radius) {
    grid(holder, companion ? rows / 2 : rows, companion ? 4 : 6, 0x402726, 3, (t, v) => {
      const [u, w, dx = 0, dy = 0, dz = 0] = points(t),
        a = sample(u, w);
      const r = radius * (1 - 0.81 * t),
        b = 2 * PI * v;
      a[0] += dx + (w > 0 ? r * cos(b) : 0);
      a[1] += dy + r * sin(b);
      a[2] += dz + (w === 0 ? r * cos(b) : 0);
      a[3] += dx + r * cos(b);
      a[4] += dy + r * sin(b);
      a[5] += dz;
      coords.push(a);
      return [s * a[0], a[1], a[2], null, null, 0.75 + 0.42 * t];
    });
  }
  bone(48, (t) => [t, 0], 0.011);
  for (const f of [0.25, 0.5, 0.75]) bone(16, (t) => [f, t], 0.0058);
  bone(10, (t) => [0.74, 0, 0.013 * t, 0.021 * t, -0.025 * sin(1.94 * t)], 0.0044);
  const mesh = build(holder);
  mesh.name = "patagium";
  mesh.frustumCulled = false;
  spine.add(mesh);
  const g = mesh.geometry,
    attr = g.attributes.position;
  attr.setUsage(T.DynamicDrawUsage);
  g.attributes.normal.setUsage(T.DynamicDrawUsage);
  const data = new Float32Array(coords.flat());
  return function flex(a, b, lift, fold) {
    const cx = cos(a),
      cy = sin(a),
      wx = cos(b),
      wy = sin(b);
    for (let j = 0, i = 0; j < attr.count; j++, i += 6) {
      const h = data[i] - 0.021,
        inner = Math.min(h, 0.244),
        outer = h - inner,
        camber = data[i + 1];
      const x = 0.021 + inner * cx + outer * wx - camber * (outer > 0 ? wy : cy);
      const y = 0.011 + inner * cy + outer * wy + camber * (outer > 0 ? wx : cx);
      const z = data[i + 2] + lift * outer;
      attr.setXYZ(
        j,
        s * (x + (data[i + 3] - x) * fold),
        y + (data[i + 4] - y) * fold,
        z + (data[i + 5] - z) * fold,
      );
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  };
}
// Airborne companions share the player's silhouette, coat and membrane motion.
// Fewer surface samples and no individual hairs. Retain toes for shared roosts.
export function flyingFox(scene, young = false, companion = false) {
  const kit = wildlifeMesh(scene),
    { group, grid, section, line, T } = kit,
    { sin, cos, PI } = Math;
  const root = group(scene),
    spine = group(root),
    head = group(spine, 0, 0.001, -0.292);
  head.scale.set(young ? 1.23 : 1.105, young ? 1.22 : 1.13, young ? 0.95 : 1.05);
  const blink = foxFace(kit, head, young, companion);
  // A deep russet mantle tapers into a much darker abdomen.
  const hull = [
    [-0.31, 0.001, 0.009, 0.01, 292],
    [-0.277, 0.005, 0.038, 0.039, 341],
    [-0.254, 0, 0.051, 0.052, 396],
    [-0.216, 0.003, 0.06, 0.057, 484],
    [-0.17, 0.005, 0.055, 0.051, 549],
    [-0.12, 0.002, 0.049, 0.044, 576],
    [-0.042, 0.002, 0.032, 0.032, 603],
    [0.005, 0, 0.016, 0.022, 610],
    [0.019, 0, 0.001, 0.001, 612],
  ];
  function fur(t, a) {
    const [z, c, w, r, v] = section(hull, t);
    const u = 1098 + 116 * sin(a) - 57 * t + 13 * sin(a * 3 + 17 * t);
    return [
      w * cos(a),
      c + r * sin(a),
      z,
      u,
      v + (young ? 33 * (1 - t) : 0) + 8 * sin(3 * a),
      0.98 - 0.32 * t,
    ];
  }
  grid(spine, companion ? 12 : 25, companion ? 14 : 28, 0x703b20, 1, (t, u) => fur(t, 2 * PI * u));
  for (let i = 0; !companion && i < 287; i++) {
    const a = i * 2.399963,
      k = 0.047 + (((43 * i) % 289) / 289) * 0.52;
    grid(spine, 3, 2, 0xaa5621, 1, (t, u) => {
      const b = a + (u - 0.5) * (0.36 - 0.34 * t) - 0.091 * t * cos(i);
      const p = fur(k + (0.072 + 0.036 * sin(i * 7)) * t, b);
      const h = 0.0001 + t * (0.007 + 0.003 * sin(i * 3.6));
      p[0] += h * cos(b);
      p[1] += h * sin(b);
      p[5] *= 0.87 + 0.54 * t;
      return p;
    });
  }
  const flex = [];
  for (const side of [-1, 1]) {
    const x = 0.024 * side;
    line(
      spine,
      [
        [x * 0.52, 0, -0.071, 0.016],
        [x * 1.75, -0.006, -0.015, 0.013],
        [x * 1.36, -0.007, 0.045, 0.0058],
        [x, 0.002, 0.073, 0.0067],
      ],
      0x49302b,
      8,
      1,
    );
    for (let k = -2; k <= 2; k += companion ? 2 : 1) {
      const d = k * 0.0056;
      line(
        spine,
        [
          [x, 0.002, 0.067, 0.0036],
          [x + d, -0.001, 0.082, 0.0033],
          [x + d, 0.004, 0.092, 0.0026],
          [x + d, 0.013, 0.095, 0.0019],
          [x + d, 0.022, 0.09, 0.00024],
        ],
        0x2a1c1c,
        5,
      );
    }
    flex.push(foxWing(kit, spine, side, companion));
  }
  kit.finish();
  let grip = 1,
    power = 0,
    phase = 0,
    stowed = false;
  function pose(dt, t, rest, flap, flare, bank, pitch, first) {
    root.visible = !first;
    const goal = rest ? 1 : flare;
    grip += T.MathUtils.clamp(goal - grip, -dt * 2.7, dt * 3.6);
    const f = grip * grip * (3 - 2 * grip),
      air = 1 - f;
    power = T.MathUtils.damp(power, flap ? 1 : 0, 8.4, dt);
    phase += (young ? 1.1 : 1) * (5.1 + 12.8 * power) * dt;
    // Keep the first stroke small while the feet release. Both membranes
    // open together before the first powered downstroke.
    const stroke = power * T.MathUtils.smoothstep(air, 0.08, 0.92);
    const beat = stroke * sin(phase);
    spine.position.y = -0.09 * f - air * 0.011 * beat;
    spine.position.z = air * 0.17;
    // Unroll from the ankles. Counter the approach yaw as the feet let go.
    spine.rotation.set(
      pitch * air - f * PI * 0.5,
      0.26 * f,
      bank * air + 0.023 * f * sin(t * 1.69),
      "YXZ",
    );
    head.position.z = -0.274 - 0.022 * f;
    head.rotation.set(
      -0.055 - f * (1.36 + 0.123 * cos(1.8 * t)),
      f * (0.25 * sin(1.3 * t) + 0.08 * cos(4 * t)),
      0.075 * cos(t * 2.4) * f,
      "YXZ",
    );
    blink(t, young ? 1.3 : 0.4);
    if (first || (stowed && f === 1)) return;
    const tuck = T.MathUtils.smoothstep(f, 0.2, 0.99);
    bends[0]=beat; bends[1]=bank; bends[2]=stroke; bends[3]=phase; bends[4]=tuck;
    showBend(bends);
    stowed = f === 1;
    return beat;
  }
  const bends = new Float32Array(5);
  function showBend([beat,bank,stroke,phase,tuck]) {
    for (const [i, bend] of flex.entries()) {
      const shoulder = 0.136 + 0.756 * beat + (i ? 1 : -1) * bank * 0.079;
      bend(
        shoulder,
        shoulder - 0.19 + 0.64 * stroke * sin(phase - 0.91),
        0.21 * stroke * (1 - cos(phase)),
        tuck,
      );
    }
  }
  return { root, head, spine, pose, captureBend: () => bends.slice(), showBend };
}

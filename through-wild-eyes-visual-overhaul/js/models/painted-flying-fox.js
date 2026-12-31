import { foxMotion } from "../ronin-wildlife/fox-motion.js?v=64452bd48a";
import { hindLimb } from "../ronin-wildlife/fox-limb.js?v=64452bd48a";
import { wildlifeMesh } from "./coat.js?v=64452bd48a";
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
    return [
      cos(a) * w * scale,
      H(y),
      U(x),
      x - Math.max(0, x - 991) * 0.87,
      y + Math.max(0, 184 - y) * Math.max(0, sin(a)) ** 3 * 0.4,
      0.83 + 0.11 * sin(a),
    ];
  }
  grid(head, companion ? 13 : 35, companion ? 12 : 32, 0x7e7168, 1.125, (t, u) =>
    skin(t, 2 * PI * u),
  );
  const lids = eyes(
    head,
    [0.0319, H(207), U(875)],
    [0.0041, 0.0068, 0.0066],
    [875, 207, 27, 29],
    0.0032,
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
    grid(head, companion ? 6 : 14, companion ? 8 : 18, 0x392622, 3.25, (t, u) => {
      const [v, f, b, r] = section(pinnae, t),
        a = 2 * PI * u,
        w = sin(a),
        z = f + (b - f) * (0.5 + 0.5 * w);
      // Tilt the opening towards the muzzle. A rolled edge surrounds
      // the recessed concha. Both faces meet at each margin and apex.
      const width = (b - f) * scale;
      const lobe = sin(PI * t) ** 0.56;
      const inner = cos(a) > 0;
      const rim = Math.exp(-Math.pow((Math.abs(w) - 0.81) * 6, 2));
      const cup = (inner ? 0.003 * rim - 0.004 * (1 - w * w) : -0.009 * (1 - w * w)) * lobe;
      const across = 0.72 * width * w;
      const centre = 0.014 - 0.019 * t;
      return [
        side * (r + 0.004 * lobe + across * 0.72 + cup * 0.7),
        H(v) * 1.08 + 0.001,
        centre + across * 0.7 - cup * 0.72,
        z,
        v,
        inner ? 0.93 + 0.46 * rim : 0.55,
      ];
    });
    // Black nasal pad, nostril rims and the crease between the jaws.
    grid(head, 8, 12, 0x33282a, 3.1, (t, u) => {
      const a = 2 * PI * u,
        w = sin(t * PI);
      return [
        side * (0.006 + 0.0058 * cos(a) * w),
        H(320 + 25 * sin(a) * w),
        U(643 + 41 * t),
        null,
        null,
        0.9,
      ];
    });
    if (companion) continue;
    // A tapered orbital fold joins the convex cornea to the cheek.
    // The near edge of the eye is further inboard than the temporal corner.
    grid(head, 4, 22, 0x342322, 3, (t, u) => {
      const a = 2 * PI * u;
      const w = 0.95 + 0.42 * t;
      return [
        side * (0.0321 + 0.0032 * w * cos(a) + 0.00036 * sin(PI * t) - 0.0039 * t * t),
        H(207) + 0.00685 * w * sin(a), U(875) + 0.00665 * w * cos(a),
        null, null, 0.67 + 0.38 * sin(PI * t),
      ];
    });
    // Recessed nares, with the lateral flare following the nose pad.
    grid(head, 5, 10, 0x110d10, 3, (t, u) => {
      const a = 2 * PI * u;
      return [
        side * (0.006 + 0.0027 * t * cos(a)),
        H(316) + 0.00164 * t * sin(a),
        U(641) + t * t * 0.00097,
        null,
        null,
        0.35,
      ];
    });
    const mouth = [];
    for (let j = 0; j <= 10; j++) {
      const [x, y, z] = skin(0.21 + (0.205 * j) / 10, -0.72 - 0.22 * sin(j * 0.31));
      mouth.push([side * (x + 0.0002), y, z, j === 10 ? 0.00015 : 0.00067]);
    }
    line(head, mouth, 0x231619, 4, 3.4);
    for (let i = 0; i < 11; i++) {
      const [x, y, z] = skin(0.218 + (0.14 * (i % 5)) / 5, 0.14 * sin(i * 5) - 0.21);
      const down = 0.017 * cos(i * 4.8);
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
  if (companion) return lids;
  // Tapered locks lift guard hairs above the cheek and jawline.
  for (let i = 0; i < 130; i++) {
    const a = 2.4 * i,
      k = 0.58 + (0.24 * ((i * 37) % 131)) / 131;
    grid(head, 3, 2, 0x817365, 1, (t, u) => {
      const p = skin(k + 0.078 * t, a + 0.117 * (u - 0.5) * (1.001 - t));
      p[0] += cos(a) * (0.00015 + 0.0033 * t);
      p[1] += sin(a) * (0.00015 + 0.0036 * t);
      p[5] = 0.92 + 0.34 * t;
      return p;
    });
  }
  // Short frost-tipped hairs run outwards over the bridge and temples.
  for (let i = 0; i < 97; i++) {
    const a = PI * 0.5 + 0.93 * sin(i * 2.4);
    const k = 0.314 + (i % 19) * 0.018;
    grid(head, 2, 1, 0x928580, 1.125, (t, u) => {
      const b = a + (u - 0.5) * 0.086 * (1 - 0.98 * t) - 0.12 * t * cos(a);
      const p = skin(k + 0.061 * t, b);
      const lift = (0.0019 + 0.0006 * sin(7 * i)) * t - 0.00015;
      p[0] += lift * cos(b);
      p[1] += lift * sin(b);
      p[5] *= 0.83 + (0.57 + 0.2 * sin(i)) * t;
      return p;
    });
  }
  return lids;
}

// Each spanwise sample joins the articulated leading edge to a scalloped
// trailing edge. Long fingers diverge from the wrist. The thumb is free.
// Store all rest and flight coordinates once, then blend at the joints.
function foxWing(kit, spine, s, companion) {
  const { grid, build, T } = kit,
    { sin, cos, PI } = Math;
  const holder = {},
    rows = companion ? 20 : 48,
    cols = companion ? 6 : 12,
    { max, min } = Math;
  const segments = [
    // inner leading x,z  outer x,z  scallop
    [0.019, -0.212, 0.041, 0.048, 0.048],
    [0.213, -0.256, 0.214, -0.008, 0.039],
    [0.249, -0.276, 0.383, -0.054, 0.031],
    [0.264, -0.284, 0.51, -0.113, 0.019],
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
    const y = 0.006 + 0.012 * edge * sin(PI * u) - 0.008 * arch + 0.0006 * cos(u * 24 * PI) * edge;
    // At rest the wrist points down the sides of the chest and the
    // fingers tuck behind the ankles. Curved pleats wrap the rib cage.
    const fz =
      -0.178 -
      0.052 * sin(PI * u) +
      t * (0.226 + 0.015 * sin(PI * u)) * (1 - u ** 5) +
      0.177 * u ** 5;
    const theta = 1.41 - 3.12 * u + 0.16 * t + 0.08 * sin(PI * t * 2 + u * 4);
    const reach =
      (0.055 + 0.023 * sin(t * PI) - 0.034 * t + 0.003 * cos(u * 8 * PI) + 0.01 * sin(u * PI)) *
      (1 - 0.45 * u ** 5);
    const fx = 0.006 + reach * cos(theta),
      fy = reach * sin(theta) - 0.004;

    // Smooth skin weights for the wrist, ankle and walking thumb.
    const foot = max(0, 1 - u * 4) * t * t;
    const wrist = sin(PI * u) * (1 - t);
    return [x, y, z, fx, fy, fz, foot, wrist, u, t];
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
      (0.19 + 0.23 * rib) * (0.78 + 0.19 * sin(t * PI)),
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
  bone(48, (t) => [t, 0], 0.0095);
  // Digit II lies beside the leading edge. Thumb and claw remain free.
  bone(16, (t) => [0.73 + 0.263 * t, 0.16 * sin(PI * t)], 0.0032);
  for (const f of [0.25, 0.5, 0.75]) bone(16, (t) => [f, t], 0.0047);
  bone(10, (t) => [0.74, 0, 0.013 * t, 0.021 * t, -0.025 * sin(1.94 * t)], 0.0044);
  const limb = hindLimb(kit, holder, coords.length, s);
  const mesh = build(holder);
  mesh.name = "patagium";
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -0.12), 0.72);
  spine.add(mesh);
  const g = mesh.geometry,
    attr = g.attributes.position;
  attr.setUsage(T.DynamicDrawUsage);
  g.attributes.normal.setUsage(T.DynamicDrawUsage);
  const count = coords.length;
  const data = new Float32Array(coords.flat());
  const sail = new Float32Array(count);
  for (let j=0; j<count; j++) {
    const u=data[10*j+8], t=data[10*j+9];
    sail[j]=sin(PI*t)*Math.abs(sin(4*PI*u));
  }
  const previous = new Float32Array(13).fill(NaN);
  const foldAnchor = sample(0, 1);
  const walkAnchor = sample(0.74, 0);
  const anchors = [0, 12, 24, 36, 48].map((i) => ((i * rows) / 48) * (cols + 1));
  function joints(pts) {
    const point = (i) =>
      new T.Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
    const world = (p) => p.clone().applyMatrix4(mesh.matrixWorld);
    for (let i = 1; i < anchors.length; i++) {
      pts.push(point(anchors[i - 1]), point(anchors[i]));
      if (i < 4) pts.push(point(anchors[i]), point(anchors[i] + cols));
    }
    pts.push(world(limb.hip), world(limb.knee), world(limb.knee), world(limb.ankle));
  }
  let lastClaws = null;
  function flex(state, claws) {
    const [beat, bank, stroke, phase, fold, walk, slope, radius, offset, lift, groom, brake, dive] =
      state;
    // A quiet roost or glide needs no membrane upload or normal rebuild.
    let changed = lastClaws !== claws;
    lastClaws = claws;
    for (let i = 0; i < previous.length; i++) {
      if (i === 3 && !stroke) continue;
      // Positive reach only unwraps the left wing. Preserve the last
      // negative value until the right wing has settled after eating.
      if (i === 10 && s === 1 && groom >= 0 && previous[i] >= 0) continue;
      if (Math.abs(previous[i] - state[i]) < 0.00001) continue;
      changed = true;
      previous[i] = state[i];
    }
    if (!changed) return;
    const wrap = max(0, -brake), flare = max(0, brake);
    // The metacarpals trail the forearm on the upstroke. Change
    // incidence progressively towards the tips, unloading on recovery.
    const outside = s*bank;
    const recovery = stroke * max(0,cos(phase-.24 + .15*outside));
    const twist = .012*stroke*cos(phase-.48) + .024*recovery - .012*flare;
    // Expose more web on the outside of a turn and flatten both
    // hands as airspeed builds. The thumb and wrist still share one arc.
    const load = .007 + .014*stroke*max(0,-cos(phase)) + .007*flare + .004*outside - .006*dive;
    const shoulder = .12 + (.78 + .044*outside)*beat + .094*outside + .26*flare;
    const hand = shoulder - 0.16 + .54 * stroke * sin(phase - 1.04) - .52 * recovery;
    const cx = cos(shoulder),
      cy = sin(shoulder),
      wx = cos(hand),
      wy = sin(hand);
    const sweep = .49*recovery + .54*dive - .11*flare - .09*outside;
    // Rotation about the wrist preserves projected length on recovery.
    // Load acts between the ribs. The leading edge and digits stay attached.
    const cs = cos(sweep), ss = sin(sweep);
    const pressure = .009 * stroke * sin(phase - 1.19) - .004 * flare;
    const arc = fold * (1-fold) * 4;
    const ankle = limb.update(
      attr,
      fold,
      walk,
      slope,
      radius,
      s * offset,
      max(0, s * lift) * 0.022,
      claws,
    );
    const groomSide = s === -1 ? max(0, groom) * (1 - walk) : 0;
    const cup = max(0, -groom) * (1 - walk) * (s === -1 ? 1 : 0.79);
    const ax = ankle.x - s * (0.041 + (foldAnchor[3] - 0.041) * fold);
    const ay = ankle.y - (0.011 + 0.02 * cy + 0.006 * cx) * (1 - fold) - foldAnchor[4] * fold;
    const az = ankle.z - 0.048;
    const plant = (0.065 + walkAnchor[4]) / walkAnchor[7];
    for (let j = 0, i = 0; j < count; j++, i += 10) {
      const u = data[i + 8], t = data[i + 9];
      const h = data[i] - 0.021,
        foot = data[i + 6],
        wrist = data[i + 7];
      // Distribute the change of tangent over 6 cm on either side of the wrist.
      const k = min(1, max(0, (h - 0.184) / 0.12));
      // Same coordinates on the rods and web. The taper goes to zero
      // where both edges meet at the last fingertip.
      const chord = u*(1-u)*4;
      const camber = data[i+1] + pressure*sail[j] + chord*t*(4*(1-t)*load + k*twist);
      const outer = h > 0.304 ? h - 0.244 : 0.06 * k * k;
      const inner = h - outer;
      const x = 0.021 + inner * cx + outer * cs * wx - camber * (cy + (wy - cy) * k);
      const y = 0.011 + inner * cy + outer * cs * wy + camber * (cx + (wx - cx) * k);
      const z = data[i + 2] + ss * outer;
      const open = walk * (1 - t) * (1 - u ** 4);
      // Unwrap the pleats with the wrist. The leading and trailing roots
      // stay on the shoulder and ankle, including on an inclined support.
      const peel = groomSide * wrist;
      const cradle = cup * wrist;
      // The wrists clear the rib cage before the finger tips turn inward.
      // Overlap the free edges unevenly when the bat tucks in its head.
      const wrapEdge = wrap * wrist * (s > 0 ? 1 : .79);
      const fx = data[i + 3] - wrapEdge * (.004 + .046 * u * u) + open * 0.066 + peel * (0.084 + 0.018 * t) + cradle * 0.027;
      const fy = data[i + 4] - .069*wrapEdge - wrist * (plant * walk - max(0, -s * lift) * 0.023) - 0.021 * peel - 0.039 * cradle;
      const fz = data[i + 5] - .075*wrapEdge - 0.042 * peel - 0.056 * cradle - wrist * s * offset;
      attr.setXYZ(
        j,
        s * (x + (fx - x) * fold + arc * wrist * .056) + foot * ax,
        y + (fy - y) * fold + arc * wrist * .038 + foot * ay,
        z + (fz - z) * fold + arc * u * u * .115 + foot * az,
      );
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  }
  return { flex, joints };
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
  const lids = foxFace(kit, head, young, companion);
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
    const u = 1102 + 114 * sin(a) - 91 * t + 8 * sin(a * 3 + 9 * t);
    return [
      w * cos(a),
      c + r * sin(a),
      z,
      u,
      v + (young ? 33 * (1 - t) : 0) + 8 * sin(3 * a),
      0.87 - 0.26 * t,
    ];
  }
  grid(spine, companion ? 12 : 25, companion ? 14 : 28, 0x703b20, 1, (t, u) => fur(t, 2 * PI * u));
  for (let i = 0; !companion && i < 287; i++) {
    const a = i * 2.399963,
      k = 0.103 + (((43 * i) % 289) / 289) * 0.52;
    grid(spine, 3, 2, 0xaa5621, 1.25, (t, u) => {
      const b = a + (u - 0.5) * (0.15 - 0.149 * t) - 0.091 * t * cos(i);
      const p = fur(k + (0.058 + 0.025 * sin(i * 7)) * t, b);
      const h = 0.0001 + t * (0.0036 + 0.0019 * sin(i * 3.6));
      p[0] += h * cos(b);
      p[1] += h * sin(b);
      p[5] *= 0.87 + 0.54 * t;
      return p;
    });
  }
  if (!companion) for (let i = 0; i < 113; i++) {
    const a = i * 2.39996;
    grid(spine, 2, 1, 0x785244, 1.25, (t,u) => {
      const b = a + (u - .5) * .078 * (1 - t);
      const p = fur(.12 + .039 * sin(4.3 * i) + .065*t, b);
      p[0] += cos(a) * (.0002 + .003*t);
      p[1] += sin(a) * (.0002 + .003*t);
      p[3] = 1030 + 54*sin(a) + 20*t;
      p[4] = 338 + 46*t + 14*sin(i);
      p[5] = .69 + .28*t;
      return p;
    });
  }
  const wings = [-1, 1].map((side) => foxWing(kit, spine, side, companion));
  kit.finish();
  spine.name = "Thorax";
  head.name = "Skull";
  spine.scale.z = 0.84;
  head.scale.z /= 0.84;
  const express = faceControls(head, lids, spine, kit.material, companion);
  const motion = foxMotion(root, spine, head, young, express, (state, claws) => {
    for (const wing of wings) wing.flex(state, claws);
  });
  return {
    root,
    head,
    spine,
    ...motion,
    jointLines(pts) {
      for (const w of wings) w.joints(pts);
    },
  };
}

// Sparse weights keep both pinnae and the jaw in the existing head draw.
// The mandible influence fades out at the cheek and at the lip seam.
function faceControls(head, lids, spine, material, companion) {
  const mesh = head.children.find((o) => o.isMesh);
  const { position: p, surface } = mesh.geometry.attributes;
  const mantle = spine.children.find((o) => o.isMesh && o.name !== "patagium");
  const weights = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      kind = surface.getZ(i);
    if (kind === 3.25) {
      weights.push([i, x, y, z, Math.max(0, (y - 0.003) / 0.046), 0]);
    } else if ((kind === 1.125 || kind > 3.35) && z < -0.027 && y < -0.018) {
      const jaw = Math.min(1, (-z - 0.027) / 0.026) * Math.min(1, (-y - 0.018) / 0.014);
      weights.push([i, x, y, z, 0, jaw]);
    }
  }
  let previous = 0;
  return (blink, ear, jaw, breath, wind) => {
    if (!companion) material.uniforms.furDrift.value = wind;
    lids(blink);
    mantle.scale.set(1 + 0.013 * breath, 1 + 0.021 * breath, 1);
    if (!previous && !ear && !jaw) return;
    previous = ear || jaw;
    for (const [i, x, y, z, e, j] of weights) {
      const flick = e * Math.abs(ear) * (x*ear > 0 ? 1 : .28);
      p.setXYZ(
        i,
        x + (x > 0 ? .005 : -.005) * flick,
        y - 0.003 * flick - 0.0055 * j * jaw,
        z + 0.01 * flick + 0.001 * j * jaw,
      );
    }
    p.needsUpdate = true;
  };
}

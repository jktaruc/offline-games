// A hand-shaped Cacatua galerita. The horizontal face contours describe
// pixel height, bill-side edge, nape edge, half-width and cheek apex.
// The two sides meet at the forehead, chin and back of the skull.
function parrotFace(kit, head) {
  const { grid, section } = kit,
    { sin, cos, PI } = Math;
  const unit = 0.000243,
    Z = (u) => (u - 324) * unit,
    Y = (v) => (225 - v) * unit;
  const face = [
    [48, 275, 279, 0.5, 277],
    [58, 200, 388, 49, 286],
    [83, 142, 462, 111, 292],
    [122, 95, 505, 166, 290],
    [172, 74, 550, 203, 285],
    [207, 83, 569, 216, 283],
    [253, 126, 578, 222, 278],
    [294, 170, 588, 220, 293],
    [347, 180, 598, 215, 313],
    [412, 163, 605, 218, 352],
    [465, 160, 604, 218, 367],
    [521, 183, 586, 201, 380],
    [592, 235, 537, 149, 388],
    [617, 337, 456, 60, 390],
    [619, 388, 390, 0.2, 389],
  ];
  function skull(t, s) {
    const [v, a, b, w, mid] = section(face, t),
      q = sin(s),
      u = mid + q * (q < 0 ? mid - a : b - mid);
    // Keep the yellow area in the atlas on the independently moving crest.
    const cap =
      Math.max(0, Math.min(1, (u - 245) / 158)) * Math.max(0, Math.min(1, (204 - v) / 70));
    const U = u - (u - 181) * cap * 0.81;
    return [cos(s) * w * unit, Y(v), Z(u), U, v + cap * 26, 1.07 - 0.2 * Math.pow(t, 5)];
  }
  grid(head, 10, 12, 0xf7f5ed, 0, (t, u) => skull(t, 2 * PI * u));

  function bill(shape, tint, shade) {
    grid(head, 7, 8, tint, 3, (t, f) => {
      const [v, a, b, w] = section(shape, t);
      const z = sin(2 * PI * f),
        u = (a + b) * 0.5 + (b - a) * 0.5 * z;
      return [
        unit * w * cos(2 * PI * f),
        Y(v),
        Z(u),
        u * 0.93 + 0.07 * (a + b) * 0.5,
        v,
        shade,
      ];
    });
  }
  bill(
    [
      [211, 87, 103, 13],
      [233, 74, 142, 69],
      [270, 47, 174, 101],
      [309, 32, 172, 105],
      [348, 28, 133, 83],
      [372, 32, 92, 59],
      [399, 43, 73, 37],
      [431, 60, 76, 20],
      [456, 84, 85, 0.2],
    ],
    0x454044,
    0.74,
  );
  bill(
    [
      [294, 154, 186, 72],
      [334, 116, 189, 90],
      [378, 82, 184, 91],
      [409, 111, 171, 68],
      [428, 154, 160, 5],
    ],
    0x463c38,
    0.68,
  );
}

// Flight feathers are cambered vanes. The shaft sits off centre in each
// primary. Secondary feathers make a continuous fan between wrist and back.
function parrotFan(kit, arm, hand, low = false) {
  const { grid } = kit,
    { sin, cos, PI } = Math;
  function vane(b, x, y, z, X, Y, Z, width, kind, i) {
    const a = Math.atan2(Z - z, X - x),
      sz = cos(a),
      sx = -sin(a);
    grid(b, low ? 5 : 7, low ? 2 : 3, 0xf3f3ed, 0, (t, u) => {
      const e = u * 2 - 1,
        bow = sin(PI * t);
      const d = width * (e + 0.14) * Math.pow(bow + 0.001, 0.36) * (0.76 + 0.44 * t);
      const q = kind === 0 ? 0.006 : kind === 1 ? 0.011 : 0.004;
      const curve = d + q * bow;
      const U = kind === 2 ? 89 + i * 19 + 42 * t + 19 * e : 387 + 184 * t + 15 * e,
        W = kind === 2 ? 708 + i * 6 + 111 * t - 12 * e : 987 + 195 * t - 13 * e;
      return [
        x + (X - x) * t + sx * curve,
        y + (Y - y) * t + bow * (0.01 - 0.002 * e * e) + d * 0.064,
        z + (Z - z) * t + sz * curve,
        U,
        W,
        (0.85 + 0.22 * t + 0.035 * (i % 3)) * (kind === 2 ? 1.23 : 1.07),
      ];
    });
  }
  const tips = [
    [0.137, 0.149],
    [0.169, 0.143],
    [0.194, 0.131],
    [0.222, 0.102],
    [0.257, 0.075],
    [0.284, 0.04],
    [0.294, -0.007],
    [0.268, -0.047],
    [0.228, -0.086],
    [0.169, -0.112],
  ];
  for (let i = 0; i < tips.length; i++) {
    const [x, z] = tips[i];
    vane(
      hand,
      -0.023,
      0.014,
      0.034 - 0.008 * i,
      x,
      -0.032 + 0.0025 * i,
      z,
      0.034 - 0.0017 * i,
      1,
      i,
    );
  }
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    vane(
      arm,
      0.169 * u,
      0.012,
      -0.015 - 0.028 * u,
      -0.006 + u * 0.304,
      -0.016 - 0.002 * u,
      0.138 + 0.024 * sin(u * PI),
      0.029,
      0,
      i,
    );
  }
  for (const b of [arm, hand]) {
    const out = b === hand;
    const depth = out ? 0.19 : 0.198;
    grid(b, low ? 5 : 10, low ? 6 : 12, 0xfcfaf3, 0, (t, u) => {
      const r = out ? Math.pow(1 - t + 0.002, 0.45) : 1 - 0.26 * t;
      const a = 2 * PI * u;
      return [
        depth * t - 0.014,
        (0.021 + cos(a) * 0.026) * r,
        r * sin(a) * 0.084 + (out ? -0.016 - 0.069 * t : 0.002 - 0.024 * t),
        55 + t * 220,
        736 + sin(a) * 60 + 117 * t,
        1.15,
      ];
    });
    for (let row = 0; row < (low ? 1 : 2); row++)
      for (let i = 0; i < (low ? 6 : 10); i++) {
        const u = i / (low ? 5 : 9),
          x = 0.15 * u;
        const z = out ? -0.016 - 0.064 * u : -0.023 * u;
        const length = out ? 0.126 - 0.1 * u : 0.115 + 0.014 * sin(u * PI);
        vane(
          b,
          x - 0.031,
          0.029 + 0.015 * row,
          z - 0.038,
          x + 0.068 + u * (out ? 0.053 : 0.033),
          0.004 + 0.024 * row,
          z + length - 0.048 * row,
          0.028,
          2,
          i,
        );
      }
  }
}
// Pip's face is a pair of side projections with the same landmarks on both
// sides. The eye is at the origin of the UV ruler. Dimensions are metres.
function pipHead(kit, head, young) {
  const { grid, group, section } = kit,
    { sin, cos, PI } = Math;
  const unit = 0.000236,
    Y = (v) => (230 - v) * unit,
    Z = (u) => (u - 315) * unit;
  // Atlas y, forehead, nape, transverse radius and widest point.
  const profile = [
    [29, 284, 332, 13, 309],
    [46, 205, 400, 71, 298],
    [86, 145, 477, 144, 294],
    [136, 98, 518, 199, 290],
    [190, 64, 547, 232, 293],
    [230, 55, 562, 249, 297],
    [258, 57, 570, 252, 299],
    [286, 84, 574, 253, 307],
    [335, 141, 581, 251, 321],
    [400, 172, 586, 246, 333],
    [475, 152, 585, 245, 320],
    [520, 146, 579, 236, 337],
    [565, 138, 589, 233, 332],
    [610, 128, 621, 237, 360],
    [690, 139, 677, 246, 399],
    [762, 287, 619, 130, 458],
  ];
  function skull(t, a) {
    const [v, l, r, w, c] = section(profile, t),
      q = sin(a),
      u = c + q * (q < 0 ? c - l : r - c);
    // Wrap the cheek around the rear of the jaw, keeping the lip and
    // nostril on the bill. Roll the lower neck into the breast.
    const cheek =
      kit.T.MathUtils.smoothstep(v, 242, 315) * (1 - kit.T.MathUtils.smoothstep(v, 473, 532));
    const throat = kit.T.MathUtils.smoothstep(v, 460, 505);
    const U = u + (cheek * 128 + throat * 107) * Math.max(0, (510 - u) / 356);
    const V = v > 510 ? 510 + (v - 510) * 0.414 : v;
    return [cos(a) * w * unit, Y(v), Z(u), Math.min(U, 566), V, 1.045 + 0.065 * sin(t * PI)];
  }
  grid(head, 30, 36, 0xfff8ec, 5, (t, u) => skull(t, 2 * PI * u));
  // The bill's cutting edge hooks around a recessed tongue. Use separate
  // upper and lower contours so the opening remains visible from the side.
  function bill(shape, tint, light) {
    const scale = young ? 0.88 : 1;
    grid(head, 16, 16, tint, 6, (t, f) => {
      const [v, l, r, w] = section(shape, t),
        a = 2 * PI * f;
      const u = (l + r + (r - l) * sin(a)) * 0.5;
      return [
        unit * w * cos(a) * scale,
        Y(268 + (v - 268) * scale),
        Z(225 + (u - 225) * scale - (v < 300 ? 4 : 8)),
        u * 0.91 + 0.045 * (l + r),
        v,
        light,
      ];
    });
  }
  bill(
    [
      [254, 93, 137, 19],
      [267, 83, 162, 69],
      [294, 66, 195, 103],
      [335, 51, 217, 113],
      [370, 47, 191, 100],
      [397, 49, 164, 82],
      [416, 55, 120, 65],
      [446, 67, 108, 43],
      [483, 94, 113, 21],
      [510, 126, 128, 2],
    ],
    0x4e4039,
    0.94,
  );
  bill(
    [
      [333, 226, 246, 36],
      [379, 213, 258, 83],
      [421, 190, 259, 99],
      [450, 166, 253, 88],
      [467, 129, 246, 76],
      [488, 165, 225, 52],
      [491, 172, 211, 20],
    ],
    0x453a34,
    0.82,
  );
  grid(head, 7, 10, 0x7c4435, 3, (t, u) => {
    const r = 0.011 * sin(PI * t);
    return [
      r * cos(2 * PI * u),
      Y(343 + t * 129),
      Z(201 - 32 * t) + r * sin(2 * PI * u),
      null,
      null,
      0.38,
    ];
  });
  // Mouth lining recessed just inside the cutting edge.
  grid(head, 6, 10, 0x251713, 3, (t, u) => [
    0.016 * cos(2 * PI * u) * sin(t * PI),
    Y(288 + 165 * t),
    Z(203) + 0.016 * sin(2 * PI * u),
    null,
    null,
    0.76,
  ]);
  const eyes = group(head, 0, 0, Z(286));
  eyes.name = "Pip eyes";
  for (const side of [-1, 1]) {
    grid(eyes, 6, 18, 0x291606, 7, (t, u) => {
      const s = sin(2 * PI * u) * t,
        c = cos(2 * PI * u) * t;
      return [
        side * (0.0592 + 0.0034 * (1 - t * t) + 0.00035 * c - 0.002 * s),
        0.00765 * s,
        0.00775 * c,
        286 + c * 32,
        230 - s * 32,
        1.08,
      ];
    });
  }
  // Soft contour at the nape, cheeks and brows. Roots sink into the skull.
  for (let i = 0; i < 54; i++) {
    const start = 0.4 + (i % 6) * 0.068,
      a = i * 2.4;
    grid(head, 4, 3, 0xfffbf4, 5, (t, u) => {
      const angle = a + (u - 0.5) * 0.39 * Math.pow(sin(PI * t) + 0.001, 0.34);
      const p = skull(start + t * 0.117, angle);
      const lift = -0.001 + 0.005 * t;
      return [
        p[0] + lift * cos(angle),
        p[1],
        p[2] + lift * sin(angle),
        p[3],
        p[4],
        p[5] * (0.83 + 0.23 * t),
      ];
    });
  }
  return eyes;
}

// Sickle-shaped crest. Control points in the sagittal plane (z,y) in mm.
// The crown fans to both sides of the skull. Each barbed vane twists
// about its own shaft while the entire fan folds at the crown for flight.
function pipCrest(kit, head, young) {
  const crest = kit.group(head, 0, 0.031, -0.022);
  crest.name = "Pip crest";
  const plumes = [
    [-18, -6, 7, 46, -20, 89, -67, 62],
    [-16, -4, 19, 47, 15, 108, -39, 89],
    [-11, -1, 21, 29, 56, 86, -10, 101],
    [-2, 0, 45, 15, 84, 72, 25, 96],
    [6, -3, 47, 9, 97, 46, 72, 72],
    [11, -5, 71, -3, 118, 39, 100, 75],
    [19, -7, 62, -13, 137, -4, 124, 39],
    [25, -8, 67, -29, 120, -23, 120, 1],
    [26, -9, 68, -32, 93, -43, 105, -28],
  ];
  for (let i = 0; i < plumes.length; i++) {
    const [z, y, b, h, c, k, d, l] = plumes[i],
      s = i % 2 ? 1 : -1;
    kit.grid(crest, 13, 3, 0xffd01a, 8, (t, u) => {
      const g = 1 - t,
        e = 2 * u - 1;
      const bez = (a, b, c, d) =>
        g * g * g * a + 3 * t * g * g * b + 3 * t * t * g * c + t * t * t * d;
      const tangent = (a, b, c, d) => g * g * (b - a) + 2 * t * g * (c - b) + t * t * (d - c);
      const dy = tangent(y, h, k, l),
        dz = tangent(z, b, c, d),
        r = Math.hypot(dy, dz);
      const width = (i > 6 ? 15 : 20) * (0.56 + 0.49 * Math.sin(Math.PI * t));
      const w = e * width,
        tilt = 0.69 - 0.27 * t;
      const x = s * ((4 + i * 1.1) * (1 + 0.23 * t) + w * tilt + 2 * (1 - e * e));
      return [
        x * 0.001,
        (bez(y, h, k, l) - (w * dz) / r) * 0.001,
        (bez(z, b, c, d) + (w * dy) / r) * 0.001,
        758 + e * 83 + 42 * Math.sin(t * Math.PI * 0.91),
        1186 - 557 * t,
        0.72 + 0.33 * t + 0.23 * u,
      ];
    });
  }
  crest.scale.setScalar(young ? 0.76 : 1);
  return crest;
}

// Sparse observations from the user's 30 fps clip. The offsets are in
// millimetres in the local frame, with pitch in radians. Ease between
// beats and close the loop on the original stance at frame 210.
const pipBeats = [
  [0, 0, 0, 0],
  [14, -2, 1.6, 0.015],
  [32, -12, -5, -0.077],
  [51, -11, -7, -0.084],
  [71, 2, 1, 0.018],
  [92, 9, 6, 0.051],
  [105, 8, 5, 0.046],
  [124, -2, -2, -0.008],
  [143, -2, 0, 0.004],
  [159, -11, -10, -0.085],
  [177, 5, 2, 0.026],
  [196, 2, -1, -0.006],
  [210, 0, 0, 0],
];
function pipIdle(frame) {
  let i = 1;
  while (frame > pipBeats[i][0]) i++;
  const a = pipBeats[i - 1],
    b = pipBeats[i],
    s = (frame - a[0]) / (b[0] - a[0]);
  const ease = s * s * (3 - 2 * s);
  return [
    a[1] + (b[1] - a[1]) * ease,
    a[2] + (b[2] - a[2]) * ease,
    a[3] + (b[3] - a[3]) * ease,
  ];
}
function pipBody(kit, body, closed, tail, young) {
  const { grid, section } = kit,
    { PI, sin, cos } = Math;
  const profile = [
    [-0.119, 0.012, 0.029, 0.029],
    [-0.091, 0.003, 0.058, 0.055],
    [-0.066, -0.012, 0.077, 0.073],
    [-0.041, -0.018, 0.089, 0.085],
    [-0.002, -0.009, 0.094, 0.094],
    [0.058, -0.006, 0.08, 0.083],
    [0.126, 0.003, 0.049, 0.046],
    [0.164, 0.007, 0.022, 0.022],
    [0.18, 0.002, 0.002, 0.002],
  ];
  function contour(t, a, lift) {
    const [z, y, w, r] = section(profile, t);
    // Project across the chest rather than around a pole under the chin.
    // Rows run down the breast and continue onto the mantle in flight.
    const x = (w + lift) * cos(a),
      h = y + (r + lift) * sin(a);
    const order = kit.T.MathUtils.clamp((0.69 * z - 0.65 * h + 0.124) * 3.8, 0, 1);
    return [
      x,
      h,
      z,
      312 + 2840 * x,
      655 + 554 * order + 9 * sin(4 * a + 7 * t),
      1.09 - 0.19 * t + 0.07 * sin(a),
    ];
  }
  grid(body, 22, 26, 0xfff9ee, 5, (t, u) => {
    const a = 2 * PI * u;
    return contour(t, a, 0);
  });
  // Stagger the edges of the breast, flank and rump feathers. Their normals
  // follow the local contour so the tufts still read as volume from below.
  for (let i = 0; i < 104; i++) {
    const angle = 2.39996 * i,
      start = 0.095 + (0.57 * ((i * 37) % 103)) / 103;
    const len = 0.129 + 0.036 * sin(i * 17);
    grid(body, 4, 3, 0xfff9eb, 5, (t, u) => {
      const a = angle + (u - 0.5) * 0.36 * Math.pow(sin(PI * t) + 0.001, 0.28);
      const lift = -0.001 + 0.007 * t - 0.0025 * Math.abs(2 * u - 1);
      const p = contour(start + t * len, a, lift);
      p[5] *= 0.79 + 0.27 * t + 0.041 * sin(i);
      return p;
    });
  }

  // Folded wing cross sections run between the lower and upper edges of
  // the projected coverts. Store four source coordinates with each band.
  const folds = [
    [-0.116, 0.021, 0.035, 0.043, 0.047, 673, 86, 701, 62],
    [-0.092, -0.023, 0.061, 0.059, 0.049, 671, 196, 800, 21],
    [-0.052, -0.046, 0.076, 0.071, 0.046, 691, 268, 920, 100],
    [0.016, -0.05, 0.073, 0.071, 0.043, 756, 329, 1009, 230],
    [0.077, -0.035, 0.061, 0.059, 0.04, 838, 429, 1082, 342],
    [0.144, -0.017, 0.047, 0.045, 0.038, 974, 548, 1142, 454],
    [0.184, -0.008, 0.039, 0.037, 0.031, 1070, 580, 1175, 509],
    [0.218, 0.001, 0.031, 0.03, 0.025, 1148, 601, 1206, 561],
    [0.24, 0.012, 0.017, 0.024, 0.023, 1212, 607, 1223, 598],
  ];
  for (const s of [-1, 1]) {
    function wing(t, phi, lift) {
      const [z, b, h, l, r, lx, ly, rx, ry] = section(folds, t),
        v = 0.5 + 0.5 * sin(phi);
      const x =
        l +
        (r - l) * v +
        cos(phi) * (0.035 * sin(PI * Math.pow(t, 0.66)) + 0.009) * (1 - 0.58 * t);
      return [
        s * (x + lift * cos(phi)),
        b + (h - b) * v + lift * sin(phi),
        z + 0.033 * (1 - t),
        lx + (rx - lx) * v,
        ly + (ry - ly) * v,
        1.12 + 0.13 * v - 0.14 * t,
      ];
    }
    grid(closed, 30, 20, 0xfffaee, 5, (t, u) => wing(t, 2 * PI * u, 0));
    for (let i = 0; i < 24; i++) {
      const start = 0.09 + 0.081 * (i % 5) + 0.021 * sin(i * 8),
        a = -1.35 + 0.57 * Math.floor(i / 5);
      grid(closed, 4, 3, 0xfffaf1, 5, (t, u) => {
        const p = wing(
          start + t * 0.19,
          a + (u - 0.5) * 0.53 * Math.pow(sin(PI * t) + 0.001, 0.34),
          -0.0012 + 0.005 * t,
        );
        p[5] *= 0.87 + 0.21 * t;
        return p;
      });
    }
    for (let i = 0; i < 5; i++) {
      grid(closed, 9, 3, 0xf6efde, 5, (t, u) => {
        const q = (2 * u - 1) * Math.pow(0.001 + sin(PI * t), 0.41);
        return [
          s * (0.063 - 0.006 * i - 0.032 * t + 0.004 * q),
          -0.004 + 0.011 * i - (0.016 + 0.005 * i) * t + q * 0.014,
          0.061 + (0.109 + 0.018 * i) * t,
          1128 + 50 * q,
          1106 - 446 * t,
          0.91 + 0.15 * t,
        ];
      });
    }
  }
  for (let i = -5; i <= 5; i++) {
    grid(tail, 10, 4, 0xf7e3b3, 5, (t, u) => {
      const k = Math.abs(i) / 5,
        q = (u * 2 - 1) * Math.pow(0.002 + sin(PI * t), 0.12);
      return [
        i * (0.003 + 0.01 * t) + q * 0.016,
        -0.013 * t - 0.017 * k + 0.005 * (1 - q * q),
        0.017 + (0.251 - 0.028 * k - 0.006 * q * q) * t * (young ? 0.8 : 1),
        1126 + q * 54,
        1126 - t * 469,
        0.83 + 0.26 * t,
      ];
    });
  }
}

// Zygodactyl grip. The four toe pads wrap around the park's ~49 mm perch
// radius. A second posture straightens the toes on level ground.
function pipFeet(kit, feet) {
  const { grid, line, group } = kit,
    { PI, sin, cos } = Math;
  const toes = group(feet);
  toes.name = "Pip toes";
  for (const s of [-1, 1]) {
    const x = 0.042 * s;
    grid(feet, 8, 10, 0xfff4db, 5, (t, u) => {
      const r = 0.009 + 0.021 * Math.pow(t, 0.64),
        a = 2 * PI * u;
      return [
        x + cos(a) * r,
        0.039 + 0.065 * t,
        0.008 - 0.015 * t + sin(a) * r,
        316 + sin(a) * 83,
        1165 - 228 * t,
        0.88 + 0.16 * t,
      ];
    });
    for (let i = 0; i < 11; i++) {
      grid(feet, 3, 2, 0xfff8ef, 9, (t, u) => {
        const a = i * 2.4 + (u - 0.5) * 1.22,
          r = 0.021 - 0.009 * t;
        return [
          x + cos(a) * r,
          0.072 - 0.034 * t + 0.004 * cos(i),
          0.006 + sin(a) * r,
          879 + 154 * u,
          1140 - 380 * t,
          0.91 + 0.12 * t,
        ];
      });
    }
    line(
      feet,
      [
        [x, 0.071, 0.009, 0.01],
        [x, 0.044, 0.009, 0.008],
        [x, 0.018, 0, 0.0068],
        [x, 0.008, 0, 0.007],
      ],
      0x827872,
      9,
    );
    for (let i = 0; i < 7; i++)
      line(
        feet,
        [
          [x - 0.006, 0.014 + i * 0.0036, -0.006 + i * 0.001, 0.0005],
          [x, 0.015 + i * 0.0036, -0.007 + i * 0.001, 0.001],
          [x + 0.006, 0.014 + i * 0.0036, -0.006 + i * 0.001, 0.0005],
        ],
        0xb8a99e,
        5,
      );
    for (const h of [-1, 1])
      for (const f of [-1, 1]) {
        const d = h * 0.0098,
          z = f * (h === s ? 0.043 : 0.039);
        const toe = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          toe.push([
            x + d * (0.18 + 0.82 * t),
            0.009 - 0.024 * t * t,
            z * t,
            0.0064 - 0.002 * t + 0.00105 * (k % 2),
          ]);
        }
        line(toes, toe, 0x796f69, 7);
        for (let i = 2; i < 12; i += 2) {
          const [X, Y, Z, r] = toe[i];
          line(
            toes,
            [
              [X - r, Y + 0.001, Z, 0.00035],
              [X, Y + r + 0.0003, Z, 0.0007],
              [X + r, Y + 0.001, Z, 0.00035],
            ],
            0xe3cec0,
            4,
          );
        }
        line(
          toes,
          [
            [x + d, -0.014, z, 0.0046],
            [x + d, -0.021, z * 1.1, 0.0037],
            [x + d * 0.98, -0.031, z * 1.15, 0.0028],
            [x + d * 0.91, -0.037, z * 1.12, 0.0016],
            [x + d * 0.83, -0.042, z * 1.05, 0.0002],
          ],
          0x241d18,
          7,
        );
      }
  }
  return toes;
}

function cockatoo(scene, young = false) {
  const kit = wildlifeMesh(scene),
    { group, T } = kit,
    { sin, cos, PI } = Math;
  pipPlumage(kit.material);
  const root = group(scene),
    body = group(root),
    head = group(root),
    feet = group(root),
    tail = group(body, 0, -0.003, 0.079),
    closed = group(body);
  root.name = young ? "Pip juvenile" : "Pip";
  body.name = "Pip chest";
  feet.name = "Pip grip";
  head.scale.setScalar(young ? 1.06 : 1);
  const eyes = pipHead(kit, head, young),
    crest = pipCrest(kit, head, young);
  pipBody(kit, body, closed, tail, young);
  const toes = pipFeet(kit, feet);
  const wings = [1, -1].map((s) => {
    const arm = group(body, s * 0.045, 0.019, -0.056),
      hand = group(arm, 0.183, 0.006, -0.016);
    parrotFan(kit, arm, hand);
    return { arm, hand, s };
  });
  kit.finish();
  let tuck = 1,
    thrust = 0,
    phase = 0;
  function pose(dt, t, rest, flap, flare, bank, pitch, first, grounded = false) {
    root.visible = !first;
    tuck = T.MathUtils.clamp(tuck + dt * (rest ? 3.8 : -4.6), 0, 1);
    thrust = T.MathUtils.damp(thrust, flap ? 1 : 0, 10, dt);
    phase += dt * (18 + 2 * thrust) * (young ? 1.09 : 1);
    const a = tuck * tuck * (3 - 2 * tuck),
      air = 1 - a,
      heave = thrust * sin(phase),
      cycle = t % 7,
      frame = cycle * 30,
      [reach, lift, nod] = pipIdle(frame),
      breath = sin((6 * PI * cycle) / 7) * 0.00175 * a;
    body.rotation.set(0.761 * a + pitch + 0.28 * flare + 0.037 * heave, 0, bank, "ZXY");
    body.position.set(0, 0.16 + 0.012 * a + breath - 0.009 * heave, 0.008 * a);
    head.position.set(
      0,
      0.202 + 0.116 * a + 0.11 * pitch + breath - 0.004 * heave + a * lift * 0.001,
      -0.134 + 0.078 * a + a * reach * 0.001,
    );
    head.rotation.set(
      0.28 * pitch + a * nod,
      a * (-0.18 + 0.035 * sin((4 * PI * cycle) / 7) + reach * 0.002),
      0.38 * bank + a * nod * 0.38,
      "YXZ",
    );
    const shut = Math.min(Math.abs(frame - 46), Math.abs(frame - 125), Math.abs(frame - 160));
    eyes.scale.y = 0.024 + 0.976 * T.MathUtils.smoothstep(shut, 0, 3.4);
    crest.rotation.x =
      0.57 * air + a * (0.038 * sin((6 * PI * cycle) / 7) - 0.39 * nod) + 0.024 * heave;
    crest.scale.x = (young ? 0.76 : 1) * (1 + 0.31 * air);
    crest.scale.z = (young ? 0.76 : 1) * (1 - 0.56 * air);
    tail.rotation.x = 0.16 * flare + (grounded ? -0.51 : 0.041) * a + 0.039 * heave;
    tail.scale.x = 0.73 + 0.29 * air + 0.6 * flare;
    const pull = air * (1 - flare);
    feet.position.set(0, pull * 0.102, pull * 0.074);
    feet.rotation.x = -pull * 0.94;
    toes.scale.y = grounded ? 0.15 : 1;
    toes.position.y = grounded ? 0.007 : 0;
    closed.visible = a > 0.47;
    for (const { arm, hand, s } of wings) {
      arm.visible = a < 0.82;
      arm.scale.x = s * (1 - 0.92 * a);
      arm.rotation.set(
        0.025 * heave,
        -s * (a * 1.05 + 0.082 * thrust),
        s * (0.108 + 0.805 * heave + 0.12 * flare + 0.02 * sin(t * 3)) + 0.077 * bank,
        "YZX",
      );
      hand.rotation.set(
        0.107 * thrust * cos(phase),
        -0.035 - 0.174 * thrust * (1 - cos(phase)),
        -0.14 + 0.53 * thrust * sin(phase - 0.81) + 0.17 * flare,
      );
    }
  }
  return { root, head, pose };
}

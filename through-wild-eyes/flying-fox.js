// Pteropus study. Toes at the root, nose toward -Z. Rotate around the
// contact, not the chest, when meeting the underside of a limb.
function flyingFox(scene) {
  const T = THREE,
    V = T.Vector3,
    { sin, cos, PI } = Math;
  const root = new T.Group(),
    spine = new T.Group(),
    head = new T.Group();
  scene.add(root);
  root.add(spine);
  spine.add(head);
  head.position.set(0, 0.013, -0.259);
  const fur = new T.MeshStandardMaterial({
    roughness: 0.84,
    vertexColors: true,
    side: T.DoubleSide,
  });
  const batches = new Map();
  // Merge coloured surfaces once per rigid joint.
  function surface(joint, g, tone, noise = 0) {
    if (!batches.has(joint)) batches.set(joint, { v: [], c: [], n: [], index: [] });
    const b = batches.get(joint),
      p = g.attributes.position,
      n = g.attributes.normal,
      start = b.v.length / 3;
    const colour = new T.Color(tone).convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + noise * (sin(x * 1867 + z * 347) + cos(y * 1183 - z * 411));
      b.v.push(x, y, z);
      b.c.push(colour.r * k, colour.g * k, colour.b * k);
      b.n.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    for (const i of g.index.array) b.index.push(i + start);
    g.dispose();
  }
  function oval(j, c, x, y, z, w, h, d, tilt = 0, lean = 0, grain = 0) {
    const g = new T.SphereGeometry(1, grain ? 28 : 14, grain ? 19 : 9);
    g.scale(w, h, d);
    g.rotateX(tilt);
    g.rotateZ(lean);
    g.translate(x, y, z);
    surface(j, g, c, grain);
  }
  function arc(j, c, points, r) {
    surface(
      j,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => new V(...a))), 9, r, 6, false),
      c,
    );
  }
  oval(spine, 0x514039, 0, 0, -0.149, 0.062, 0.054, 0.124, 0, 0, 0.19);
  oval(spine, 0x754432, 0, 0.001, -0.185, 0.067, 0.056, 0.088, 0, 0, 0.18);
  oval(spine, 0xc96429, 0, 0.006, -0.215, 0.072, 0.064, 0.061, 0, 0, 0.22);
  oval(spine, 0xe08c47, 0, 0.009, -0.235, 0.064, 0.061, 0.044, 0, 0, 0.18);
  // Soft guard hairs around the ruff, swept toward the shoulder.
  for (let i = 0; i < 56; i++) {
    const a = (2 * PI * i) / 56;
    arc(
      spine,
      i % 3 === 0 ? 0xbd602b : 0xd97831,
      [
        [0.046 * cos(a), 0.045 * sin(a) + 0.007, -0.25],
        [0.068 * cos(a), 0.06 * sin(a) + 0.007, -0.227],
        [0.069 * cos(a), 0.061 * sin(a) + 0.008, -0.2 + 0.017 * sin(i * 34)],
      ],
      0.0016,
    );
  }
  oval(head, 0x97928a, 0, 0, -0.014, 0.047, 0.046, 0.056, 0, 0, 0.17);
  oval(head, 0x635f5e, 0, -0.01, -0.049, 0.033, 0.027, 0.034, 0.2);
  oval(head, 0x3e3837, 0, -0.018, -0.065, 0.021, 0.017, 0.029, 0.14);
  oval(head, 0x292429, 0, -0.012, -0.089, 0.015, 0.009, 0.009);
  for (const s of [-1, 1]) {
    oval(head, 0x473f3a, s * 0.032, 0.038, 0.005, 0.016, 0.029, 0.011, -0.28, -s * 0.32);
    oval(head, 0x94695e, s * 0.032, 0.038, -0.002, 0.011, 0.022, 0.006, -0.28, -s * 0.32);
    oval(head, 0x554d47, s * 0.025, 0.005, -0.05, 0.017, 0.017, 0.018);
    oval(head, 0x191516, s * 0.028, 0.007, -0.058, 0.0117, 0.012, 0.011);
    oval(head, 0x9b5829, s * 0.029, 0.007, -0.062, 0.009, 0.009, 0.009);
    oval(head, 0x170f11, s * 0.03, 0.007, -0.064, 0.0075, 0.008, 0.008);
    oval(head, 0xfff4d0, s * 0.031, 0.011, -0.071, 0.0021, 0.0021, 0.002);
    oval(head, 0x171418, s * 0.006, -0.011, -0.097, 0.003, 0.002, 0.002);
    arc(
      head,
      0xb9b0a2,
      [
        [s * 0.014, 0.019, -0.061],
        [s * 0.03, 0.022, -0.055],
        [s * 0.039, 0.017, -0.044],
      ],
      0.003,
    );
    arc(
      head,
      0x201c20,
      [
        [0, -0.028, -0.083],
        [s * 0.016, -0.028, -0.073],
        [s * 0.021, -0.024, -0.061],
      ],
      0.0015,
    );
    // Short hind limbs and five flexed digits on each foot.
    arc(
      spine,
      0x4b3630,
      [
        [s * 0.026, 0.002, -0.085],
        [s * 0.036, -0.003, -0.04],
        [s * 0.028, 0, -0.009],
      ],
      0.009,
    );
    for (let i = -2; i <= 2; i++) {
      const x = s * (0.028 + i * 0.0043);
      arc(
        spine,
        0x2a2428,
        [
          [s * 0.028, 0, -0.018],
          [x, 0.001, 0.002],
          [x, 0.008, 0.014],
          [x, 0.015, 0.018],
        ],
        0.0019,
      );
    }
  }
  for (const [joint, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [key, data] of [
      ["position", b.v],
      ["normal", b.n],
      ["color", b.c],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(b.index);
    joint.add(new T.Mesh(g, fur));
  }
  const skin = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.71,
    metalness: 0.015,
  });
  const wings = [];
  // Leading and trailing edges are sampled once. The outer digits
  // converge near the wrist instead of crossing parallel strips.
  const sections = Array.from({ length: 49 }, (_, i) => {
    const u = i / 48,
      n = Math.min(3, Math.floor(i / 12)),
      f = i / 12 - n;
    const at = (a) => T.MathUtils.lerp(a[n], a[n + 1], f);
    return {
      u,
      scallop: sin(f * PI),
      lead: at([-0.207, -0.172, -0.29, -0.248, -0.094]),
      rear: at([-0.026, 0.047, 0.085, 0.091, -0.094]) - 0.041 * sin(f * PI),
      reach: at([0, 0.115, 0.248, 0.315, 0.53]),
      spread: at([0, 0.115, 0.29, 0.432, 0.53]),
    };
  });
  for (const side of [-1, 1]) {
    // Leading edge shoulder, elbow, wrist and tip. Chordwise stations
    // follow the trailing scallops between fingers. Shared vertices keep
    // the web continuous through the wrist and anchor it to the ankle.
    const N = 48,
      M = 12,
      g = new T.BufferGeometry(),
      ix = [],
      col = [],
      p = new T.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3);
    p.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= M; j++) {
        const k = i * (M + 1) + j;
        if (i < N && j < M) ix.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1);
        const rib = i % 12 === 0 || j === 0;
        const c = new T.Color(rib ? 0x1f191b : 0x553a36)
          .convertSRGBToLinear()
          .multiplyScalar(0.72 + 0.26 * sin(j * 0.7 + i * 0.32) + 0.2 * sin(i * 0.9));
        col.push(c.r, c.g, c.b);
      }
    g.setAttribute("position", p);
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    const m = new T.Mesh(g, skin);
    m.frustumCulled = false;
    spine.add(m);
    wings.push({ side, g, p });
  }
  let phase = 0,
    power = 0,
    fold = 1;
  function pose(dt, time, rest, flap, flare, roll, pitch, first) {
    root.visible = !first;
    const target = rest ? 1 : flare;
    fold =
      rest && dt >= 1
        ? 1
        : fold +
          Math.sign(target - fold) * Math.min(Math.abs(target - fold), dt * (rest ? 5 : 3.2));
    power = T.MathUtils.damp(power, flap ? 1 : 0, 8, dt);
    phase += dt * (4 + 15.48 * power);
    const beat = sin(phase) * power,
      open = 1 - fold;
    spine.rotation.set(pitch * open - (fold * PI) / 2, 0, roll * open, "ZXY");
    spine.position.y = open * (0.102 - 0.013 * beat);
    head.rotation.set(
      0.15 + fold * (0.67 + 0.07 * sin(time * 1.5)),
      0.31 * fold * sin(time * 1.23),
      0.08 * fold * cos(time * 2),
      "YXZ",
    );
    if (first) return;
    for (const { side, g, p } of wings) {
      const shoulder = 0.08 + beat * 0.78 + side * 0.09 * roll;
      const wrist = shoulder - 0.09 + 0.62 * power * sin(phase - 0.84);
      const flex = 0.03 * power * (1 - cos(phase));
      for (let i = 0; i <= 48; i++) {
        const { u, scallop, lead, rear, reach, spread } = sections[i];
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            arc = sin(t * PI),
            w = reach + (spread - reach) * t;
          const inner = Math.min(w, 0.255),
            outer = Math.max(0, w - 0.255);
          const x = 0.032 + inner * cos(shoulder) + outer * cos(wrist);
          const y = 0.009 + inner * sin(shoulder) + outer * sin(wrist) - 0.041 * (w / 0.53) ** 3;
          const wrapAngle = (u - 0.5) * 3.13;
          const radius = 0.071 - 0.041 * t * t + 0.008 * arc + 0.002 * cos(35 * u);
          const wrappedX = radius * cos(wrapAngle);
          const wrappedY = 0.005 + radius * sin(wrapAngle);
          const wrappedZ = -0.205 + 0.169 * t + 0.052 * u * (1 - t) - 0.015 * scallop * t;
          p.setXYZ(
            i * 13 + j,
            side * T.MathUtils.lerp(x, wrappedX, fold),
            T.MathUtils.lerp(
              y +
                arc * (0.022 + 0.011 * scallop) * (1 - u) +
                0.015 * t * u * power * sin(phase - 1.2),
              wrappedY,
              fold,
            ),
            T.MathUtils.lerp(lead + (rear - lead) * t + flex * u, wrappedZ, fold),
          );
        }
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
  }
  return { root, pose, head };
}

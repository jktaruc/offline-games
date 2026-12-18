// Local +z points out of each façade. Positions fitted to outlines.json.
// Horizontal placement is OSM-derived. Heights and profiles are photo estimates.
function heritage({ scene, H, detail, solids, quality }) {
  const T = THREE,
    pi = Math.PI,
    V = T.Vector3;
  const stone = "#e2cdb2",
    trim = "#f1e5d0",
    shade = "#a89178",
    glass = "#294050",
    black = "#232d32",
    wall = "#ded4bc";
  const materials = { plain: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) };
  for (const [key, id] of [
    ["brick", "brick_wall_005"],
    ["roof", "roof_slates_02"],
  ]) {
    materials[key] = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
    surface(materials[key], id, quality);
  }
  const stucco = pixels("plastered_wall_02", "#bbafa1", quality);
  materials.render = new T.MeshStandardMaterial({ map: stucco, vertexColors: true, roughness: 0.94 });
  materials.render.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
    vec3 lime=texture2D(map,vUv*.97).rgb;
    float grain=texture2D(map,vUv*5.).g;
    diffuseColor.rgb*=clamp((lime-.69)*2.5+vec3(.93,.98,1.09)+(grain-.69)*.65,.53,1.19);
   `,
    );
  };
  // Bake static geometry once per landmark and material, including face-scale UVs.
  let batches, frame;
  function start(x, y, z, angle) {
    batches = {};
    frame = new T.Matrix4().makeRotationY(angle).setPosition(x, y, z);
  }
  function finish() {
    for (const [key, b] of Object.entries(batches)) {
      const geo = new T.BufferGeometry();
      for (const [name, arr] of Object.entries(b))
        geo.setAttribute(name, new T.Float32BufferAttribute(arr, name === "uv" ? 2 : 3));
      const m = new T.Mesh(geo, materials[key]);
      m.applyMatrix4(frame);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }
  function part(g, x, y, z, c, r = 0, key = "plain") {
    if (key === "plain" && (c === wall || c === stone || c === trim)) key = "render";
    const b = (batches[key] ??= { position: [], color: [], uv: [], normal: [] });
    g.rotateY(r);
    g.translate(x, y, z);
    const { position: p, normal: n } = g.attributes;
    const col = new T.Color(c).convertSRGBToLinear(),
      scale = key === "brick" ? 1.3 : 3;
    for (let j = 0; j < (g.index?.count ?? p.count); j++) {
      const i = g.index ? g.index.getX(j) : j,
        u = p.getX(i),
        v = p.getY(i),
        w = p.getZ(i);
      const a = n.getX(i),
        h = n.getY(i),
        d = n.getZ(i);
      b.position.push(u, v, w);
      b.normal.push(a, h, d);
      const ao =
        (0.6 + 0.4 * Math.min(1, Math.max(0, v * 0.94))) * (key === "render" && v > 7.9 ? 0.86 : 1);
      b.color.push(col.r * ao, col.g * ao, col.b * ao);
      b.uv.push(
        (Math.abs(a) > Math.abs(d) ? w : u) / scale,
        (Math.abs(h) > 0.6 ? (Math.abs(a) > Math.abs(d) ? u : w) : v) / scale,
      );
    }
    g.dispose();
  }
  const box = (x, y, z, w, h, d, c, r = 0, key) =>
    part(new T.BoxGeometry(w, h, d), x, y + h / 2, z, c, r, key);
  const post = (x, y, z, rb, rt, h, c, n = 16, r = 0, key) =>
    part(new T.CylinderGeometry(rt, rb, h, n), x, y + h / 2, z, c, r, key);
  function beam(x, y, u, v, z, s, c) {
    const geo = new T.BoxGeometry(Math.hypot(u - x, v - y) + 0.02, s, s);
    geo.rotateZ(Math.atan2(v - y, u - x));
    part(geo, (x + u) / 2, (y + v) / 2, z, c);
  }
  function solid(x, z, w, d) {
    for (let i = -w / 2 + 0.22; i < w / 2; i += 0.42)
      for (let j = -d / 2 + 0.22; j < d / 2; j += 0.42) {
        if (Math.abs(i) < w / 2 - 0.55 && Math.abs(j) < d / 2 - 0.55) continue;
        const p = new V(x + i, 0, z + j).applyMatrix4(frame);
        solids.push({ x: p.x, z: p.z, r: 0.26 });
      }
  }
  function hip(x, y, z, w, d, h) {
    const a = w / 2,
      b = d / 2,
      u = Math.max(0, a - b),
      v = Math.max(0, b - a);
    const p = [
      [-a, 0, b],
      [a, 0, b],
      [a, 0, -b],
      [-a, 0, -b],
      [-u, h, v],
      [u, h, -v],
    ];
    const idx =
      a > b
        ? [0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4]
        : [0, 1, 4, 1, 2, 5, 1, 5, 4, 2, 3, 5, 3, 0, 4, 3, 4, 5];
    const geo = new T.BufferGeometry().setFromPoints(idx.map((i) => new V(...p[i])));
    geo.computeVertexNormals();
    part(geo, x, y, z, "#999fa9", 0, "roof");
    box(x, y - 0.12, z, w, 0.125, d, "#685e50");
    box(x, y - 0.28, z, w - 0.45, 0.16, d - 0.45, trim);
    box(x, y + h - 0.045, z, 2 * u + 0.12, 0.1, 2 * v + 0.12, "#726e64");
  }
  function sash(x, y, z, ang = 0, shut = false, height = 1.84) {
    function strip(dx, dy, dz, w, h, d, c) {
      box(
        x + Math.cos(ang) * dx + Math.sin(ang) * dz,
        y + dy,
        z + Math.cos(ang) * dz - Math.sin(ang) * dx,
        w,
        h,
        d,
        c,
        ang,
      );
    }
    strip(0, 0, 0.025, 1.18, height, 0.09, black);
    strip(0, 0.045, 0.08, 1.01, height - 0.09, 0.04, glass);
    for (let j = 0; j <= 3; j++)
      strip((j - 1.5) * 0.34, 0, 0.11, j === 0 || j === 3 ? 0.055 : 0.022, height, 0.04, trim);
    for (let j = 0; j <= 6; j++)
      strip(0, (j * height) / 6, 0.115, 1.08, j % 3 ? 0.024 : 0.06, 0.04, trim);
    for (const s of [-1, 1]) {
      const a = s * (shut ? 0.28 : 0.87);
      strip(a, 0, 0.16, 0.56, height, 0.07, black);
      for (let j = 0.06; j < height; j += 0.085) strip(a, j, 0.2, 0.46, 0.024, 0.03, "#3a403f");
    }
    strip(0, -0.11, 0.12, 1.32, 0.12, 0.32, stone);
  }
  // Old Government House and the two linked pavilions.
  start(218.3, H(220, 236), 236.9, pi / 2 - 0.275);
  function block(x, z, w, d, h, rise) {
    box(x, -1, z, w, h + 1, d, wall);
    solid(x, z, w, d);
    box(x, -0.7, z, w + 0.12, 1.16, d + 0.12, "#cbbda6");
    hip(x, h, z, w + 0.99, d + 0.99, rise);
  }
  block(0, 0.5, 21, 16, 8.45, 2.15);
  box(0, 4.46, 0.5, 21.14, 0.105, 16.14, shade);
  for (const x of [-7.95, -5.1, 0, 5.1, 7.95]) {
    sash(x, 5.52, 8.5, 0, x === 0, 1.73);
    if (x) sash(x, 1.25, 8.5, 0, x < 0, 2.35);
    for (const y of [1.25, 5.52]) sash(x, y, -7.5, pi, false, y > 4 ? 1.7 : 2.3);
  }
  for (const s of [-1, 1]) {
    for (const z of [-5, 0, 5]) sash(s * 10.5, 5.5, z, (s * pi) / 2, z === 0);
    for (const x of [4, 9]) box(s * x, 0.08, 8.57, 0.53, 0.3, 0.06, black);
    block(s * 13.65, -1.72, 6.3, 6.46, 3.65, 1);
    const d = s > 0 ? 20.6 : 17;
    block(s * 22, 4.55 - d / 2, 10.9, d, 4.08, 2.12);
    for (const i of [-1, 1]) {
      sash(s * 22 + i * 2, 1, 4.55, 0, i === 1, 2.05);
      sash(s * 13.65 + i * 1.32, 0.88, 1.51, 0, true, 1.93);
    }
    for (const z of [1, -3, -7, -11]) sash(s * 27.45, 1, z, (s * pi) / 2, false);
    for (const z of [-4, -10]) {
      box(s * 20, 5, z, 0.9, 1.95, 1, wall);
      box(s * 20, 6.82, z, 1.12, 0.19, 1.2, trim);
    }
  }
  // Fanlight, six-panel entrance, Doric portico and stepped cornice.
  // Carry the first riser down into the sloping DEM without changing the tread level.
  box(0, -1.1, 9.42, 6.94, 1.24, 3.4, "#b19a7a");
  for (let i = 1; i < 4; i++) box(0, i * 0.135, 9.42, 6.94 - i * 0.25, 0.14, 3.4 - i * 0.39, "#b19a7a");
  box(0, 0.54, 8.56, 2.37, 2.56, 0.15, glass);
  box(0, 0.54, 8.65, 1.4, 2.56, 0.13, "#664526");
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) box(s * 0.33, 0.67 + j * 0.79, 8.73, 0.53, 0.66, 0.04, "#8d6139");
    for (const a of [0.76, 1.14]) box(s * a, 0.54, 8.74, 0.11, 2.61, 0.1, trim);
  }
  part(new T.CircleGeometry(1.18, 32, 0, pi), 0, 3.06, 8.61, glass);
  for (let i = 0; i <= 12; i++) {
    const a = (pi * i) / 12;
    beam(0, 3.06, 1.18 * Math.cos(a), 3.06 + 1.18 * Math.sin(a), 8.72, 0.034, trim);
    if (i)
      beam(
        1.18 * Math.cos(a - pi / 12),
        3.06 + 1.18 * Math.sin(a - pi / 12),
        1.18 * Math.cos(a),
        3.06 + 1.18 * Math.sin(a),
        8.72,
        0.085,
        trim,
      );
  }
  for (const x of [-2.64, -1.55, 1.55, 2.64]) {
    box(x, 0.54, 10, 0.63, 0.18, 0.63, stone);
    post(x, 0.72, 10, 0.22, 0.18, 3.47, stone, 24);
    for (const y of [0.73, 0.82, 3.99, 4.13]) post(x, y, 10, 0.28, 0.28, 0.09, trim, 24);
    box(x, 4.2, 10, 0.64, 0.14, 0.64, trim);
  }
  for (let i = 0; i < 5; i++)
    box(0, 4.34 + i * 0.145, 9.41, 6.08 + i * 0.16, 0.15, 2.56 + i * 0.1, i === 3 ? shade : stone);
  for (let i = -15; i <= 15; i++) box(i * 0.21, 4.77, 10.91, 0.12, 0.13, 0.18, trim);
  finish();

  // Tudor gate. Both passages are open through the full depth.
  start(479.8, H(480, 308), 309.43, pi / 2 - 0.217);
  const brick = "#df9a92",
    base = "#725543";
  function masonry(x, y, z, w, h, d) {
    box(x, y, z, w, h, d, brick, 0, "brick");
  }
  function arch(x, r, spring, rise, top) {
    const a = new T.Shape();
    a.moveTo(-r, top);
    a.lineTo(-r, spring);
    function point(t) {
      return [r * (1 - Math.cos(t)), spring + rise * Math.sin(t)];
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 16; i++) {
        const [u, v] = point(((s < 0 ? i : 16 - i) * pi) / 32);
        a.lineTo(s * (r - u), v);
        if (i) {
          const [w, h] = point(((s < 0 ? i - 1 : 17 - i) * pi) / 32);
          beam(x + s * (r - u), v, x + s * (r - w), h, 2.16, 0.17, trim);
        }
      }
    }
    a.lineTo(r, top);
    a.closePath();
    part(new T.ExtrudeGeometry(a, { bevelEnabled: false, depth: 4.1 }), x, 0, -2.05, stone);
    box(x, top - 0.14, 0, 2 * r + 0.38, 0.18, 4.52, trim);
  }
  function band(x, w, y, z = 2.08) {
    box(x, y, z, w, 0.13, 0.34, shade);
    box(x, y + 0.12, z, w + 0.1, 0.13, 0.43, trim);
  }
  function slit(x, y, z, w, h, r = 0) {
    const t = (a, b, c, d, e, f) => box(x + Math.sin(r) * a, y + b, z + Math.cos(r) * a, c, d, e, f, r);
    t(0.04, -0.11, w + 0.29, h + 0.26, 0.12, stone);
    t(0.12, 0, w, h, 0.09, black);
    t(0.18, 0.09, w - 0.16, h - 0.18, 0.05, glass);
    t(0.22, h * 0.55, w, 0.062, 0.055, black);
    t(0.17, -0.1, w + 0.25, 0.1, 0.18, trim);
  }
  for (const [x, w, h] of [
    [-6.28, 0.72, 5.72],
    [-3.19, 1.46, 5.72],
    [8.14, 11.38, 5.72],
  ]) {
    masonry(x, -0.4, 0, w, h + 0.4, 4.1);
    solid(x, 0, w, 4.1);
    box(x, -0.56, 0, w + 0.1, 1.13, 4.22, base);
    band(x, w, 5.52);
  }
  masonry(6, -0.85, -3.95, 5.2, 6.33, 4.05);
  solid(6, -3.95, 5.2, 4.05);
  arch(0, 2.46, 3.38, 1.65, 5.62);
  arch(-4.925, 1, 2.43, 0.92, 4);
  box(-4.93, 4, 0, 3.33, 1.77, 4.18, stone);
  band(-4.93, 3.75, 3.88);
  band(-4.93, 3.75, 5.53);
  box(-4.93, 5.6, 1.96, 1.95, 0.5, 0.38, trim);
  for (let i = -2; i <= 2; i++) slit(-4.93 + i * 0.51, 4.49, 2.08, 0.31, 0.67);
  box(-4.93, 4.37, 2.36, 0.52, 1.08, 0.09, "#2d4862");
  post(-6.57, 5.6, 2, 0.25, 0.24, 1.18, stone);
  post(-6.57, 6.78, 2, 0.26, 0, 0.35, stone);
  masonry(0, 5.63, 0, 7.64, 4.7, 4.1);
  band(0, 7.7, 9.34);
  band(0, 7.78, 10.25);
  for (let i = -5; i <= 5; i++) {
    masonry(0.72 * i, 10.4, 1.93, 0.42, 0.35, 0.35);
    box(0.72 * i, 10.73, 1.93, 0.5, 0.09, 0.43, trim);
  }
  masonry(-3.1, 10, 0, 0.61, 2.01, 0.71);
  box(-3.1, 11.81, 0, 0.8, 0.22, 0.88, stone);
  // Inset shield and gabled datestone over the two oriel lights.
  const cap = new T.Shape();
  cap.moveTo(-0.73, 10.4);
  cap.lineTo(0, 11.34);
  cap.lineTo(0.73, 10.4);
  cap.closePath();
  part(new T.ExtrudeGeometry(cap, { depth: 0.49, bevelEnabled: false }), 0, 0, 2.87, stone);
  for (let i = -1; i <= 1; i++) box(0.112 * i, 10.61, 3.41, 0.054, 0.094, 0.02, base);
  for (const x of [-6.42, -3.5, -2.56, 2.58, 13.56]) {
    const y = x === -3.5 ? 10.28 : 5.6;
    box(x, 0.57, 2.09, 0.33, y - 0.57, 0.16, stone);
    for (let j = 0.6; j < y - 0.2; j += 0.61) box(x, j, 2.1, 0.57, 0.28, 0.17, stone);
  }
  // Faceted oriel with canted sides.
  for (let j = 0; j < 5; j++)
    box(0, 5.65 + j * 0.105, 2.31, 2.8 + j * 0.19, 0.11, 1.24 + j * 0.16, j % 2 ? stone : shade);
  box(0, 6.15, 2.63, 2.35, 4.48, 1.29, stone);
  for (const s of [-1, 1]) {
    box(s * 1.42, 6.15, 2.54, 1.02, 4.48, 1.21, stone, s * 0.73);
    slit(s * 0.56, 6.92, 3.27, 0.89, 2.12);
    slit(s * 1.79, 6.92, 2.96, 0.55, 2.12, s * 0.73);
    beam(s * 0.72, 10.42, 0, 11.34, 3.41, 0.19, trim);
  }
  for (const y of [6.18, 6.51, 9.45, 10.31]) band(0, 2.56, y, 3.27);
  for (let j = -5; j < 6; j++)
    for (const s of [-1, 1])
      beam(j * 0.21 - 0.1, 6.41 - s * 0.1, j * 0.21 + 0.1, 6.41 + s * 0.1, 3.36, 0.032, shade);
  // Octagonal stair tower and castellated parapet.
  const tx = 4.68,
    tz = 1.42;
  post(tx, -0.38, tz, 1.97, 1.97, 13.45, brick, 8, pi / 8, "brick");
  for (const y of [0.46, 5.5, 9.3, 11.41, 12.93]) post(tx, y, tz, 2.07, 2.04, 0.18, stone, 8, pi / 8);
  for (let j = 0; j < 8; j++) {
    const r = (j * pi) / 4,
      x = tx + 1.84 * Math.sin(r),
      z = tz + 1.84 * Math.cos(r);
    for (const side of [-1, 1]) {
      const u = x + side * 0.65 * Math.cos(r),
        v = z - side * 0.65 * Math.sin(r);
      box(u, 0.43, v, 0.23, 12.62, 0.13, stone, r);
      for (let y = 0.6; y < 12.85; y += 0.64) box(u, y, v, 0.43, 0.29, 0.14, stone, r);
      box(u, 13.04, v, 0.5, 0.45, 0.31, stone, r);
    }
    if (j < 2 || j === 7) {
      slit(x, 1.12, z, 0.5, 1.91, r);
      slit(x, 6.35, z, 0.53, 2.13, r);
    }
  }
  for (const x of [10.14, 11.06]) slit(x, 1, 2.1, 0.78, 2.57);
  band(10.6, 2.44, 3.85);
  for (const x of [10.14, 11.06])
    for (let j = -2; j <= 2; j++) box(x + j * 0.103, 1, 2.34, 0.024, 2.58, 0.03, black);
  for (const x of [9.42, 11.78])
    for (let i = 0; i < 6; i++) box(x, 0.72 + i * 0.55, 2.12, 0.33, 0.23, 0.17, stone);
  for (const s of [-1, 1]) {
    beam(0.1 * s, 5.38, 2.48 * s, 5.38, 2.12, 0.17, trim);
    beam(2.47 * s, 5.38, 2.47 * s, 3.77, 2.12, 0.17, trim);
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4;
      beam(
        2.15 * s,
        4.98,
        2.15 * s + 0.22 * Math.cos(a),
        4.98 + 0.22 * Math.sin(a),
        2.14,
        0.045,
        shade,
      );
    }
  }
  // Park-side gates folded against the reveals.
  for (const x of [-2.38, 2.38]) {
    for (let j = 0; j < 19; j++) post(x, 0, -2 + j * 0.132, 0.02, 0.02, 3.31, black, 6);
    for (const y of [0.31, 1.4, 2.88]) box(x, y, -0.86, 0.078, 0.07, 2.39, black);
  }

  for (const s of [-1, 1]) {
    for (let i = 0; i < 65; i++) {
      const x = (s === 1 ? 13.86 : -6.77) + i * 0.155 * s;
      post(x, 0.43, 1.85, 0.024, 0.024, 1.93, "#294033", 6);
    }
    const x = s === 1 ? 18.8 : -11.7;
    box(x, -0.6, 1.85, 10, 1.1, 0.43, shade);
    for (const y of [0.68, 2.12]) box(x, y, 1.85, 10, 0.06, 0.07, black);
  }
  finish();

  // Actual fence trace, break around the mapped garden gate.
  start(0, 0, 0, 0);
  const fence = detail[1119527210].points;
  for (let i = 1; i < fence.length; i++) {
    if (i >= 9 && i <= 11) continue;
    const [a, b] = fence[i - 1],
      [u, v] = fence[i],
      n = Math.ceil(Math.hypot(a - u, b - v) / 2.65);
    for (let j = 0; j < n; j++) {
      const x = a + ((u - a) * j) / n,
        z = b + ((v - b) * j) / n,
        y = H(x, z),
        dx = (u - a) / n,
        dz = (v - b) / n;
      post(x, y - 0.13, z, 0.045, 0.045, 1.14, black, 8);
      const p = new V(x, y + 0.96, z),
        q = new V(x + dx, H(x + dx, z + dz) + 0.96, z + dz);
      const geo = new T.CylinderGeometry(0.031, 0.031, p.distanceTo(q), 7);
      geo.applyMatrix4(
        new T.Matrix4().makeRotationFromQuaternion(
          new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), q.clone().sub(p).normalize()),
        ),
      );
      part(geo, (x + q.x) / 2, (p.y + q.y) / 2, (z + q.z) / 2, black);
    }
  }
  finish();
  for (const node of Object.values(detail)) {
    if (node.tags.amenity !== "bench") continue;
    const [x, z] = node.points;
    start(x, H(x, z), z, z > 300 ? pi - 0.2 : -0.23);
    for (const s of [-0.72, 0.72]) box(s, -0.12, 0, 0.095, 0.58, 0.43, black);
    for (let j = 0; j < 5; j++) box(0, 0.46, j * 0.1 - 0.2, 1.82, 0.055, 0.085, "#906643");
    for (const s of [-0.72, 0.72]) box(s, 0.41, -0.23, 0.06, 0.55, 0.06, black);
    for (let j = 0; j < 3; j++) box(0, 0.62 + j * 0.12, -0.2, 1.82, 0.1, 0.05, "#906643");
    finish();
  }
}

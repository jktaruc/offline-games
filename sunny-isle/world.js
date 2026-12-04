// Sunny Isle: the island itself. Terrain, water, nature, village and landmarks, all built from code
// (low-poly, flat shaded). Exposes window.WORLD = { height, colliders, spots, build(scene) }.
(() => {
  'use strict';
  const SIZE = 260, SEG = 170;
  const HILL = { x: 46, z: -44, r: 20, h: 13 };          // the lighthouse hill (north-east)
  const POND = { x: -34, z: 30, r: 11 };                  // the pond (south-west of the plaza)
  const PLAZA = { x: 0, z: 4, r: 16 };                    // the flat village plaza
  // dirt paths from the plaza to each area (segments of [x, z] points)
  const PATHS = [
    [[0, 4], [4, 30], [6, 58], [6, 76]],                  // south to the beach and the pier
    [[0, 4], [20, -14], [34, -30], [44, -40]],            // north-east up the hill
    [[0, 4], [-18, 16], [-28, 24]],                       // south-west to the pond
    [[0, 4], [-22, -16], [-44, -34]],                     // north-west into the forest
    [[0, 4], [30, 8], [52, 14]],                          // east to the meadow
  ];

  // ---- deterministic noise ----
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    const s = t => t * t * (3 - 2 * t), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    const su = s(u), sv = s(v);
    return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
  }
  const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 5, y * 2.1) * 0.25 + noise(x * 4.3, y * 4.3 + 9) * 0.125;
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // the little train's loop around the village (an ellipse; t from 0 to 2π)
  const TRACK = { rx: 32, rz: 28 };
  const trackAt = t => ({ x: PLAZA.x + Math.cos(t) * TRACK.rx, z: PLAZA.z + Math.sin(t) * TRACK.rz });
  function trackDist(x, z) {   // shortcut: sampled, accurate to ~0.4 units, fine for keeping trees off the rails
    let d = Infinity;
    for (let i = 0; i < 240; i++) { const p = trackAt(i / 240 * Math.PI * 2); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); }
    return d;
  }
  const coastR = ang => 90 + 9 * Math.sin(ang * 3 + 1) + 5 * Math.sin(ang * 5 + 2);
  function segDist(px, pz, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
  }
  function pathDist(x, z) {
    let d = Infinity;
    for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1]));
    return d;
  }

  // ground height at (x, z); the sea is at y = 0
  function height(x, z) {
    const r = Math.hypot(x, z), R = coastR(Math.atan2(z, x));
    const land = smooth(0, 1, (R - r) / 20);
    let h = -3.2 + land * 5.6 + (fbm(x * 0.05, z * 0.05) - 0.45) * 2.2 * land;
    const dh = Math.hypot(x - HILL.x, z - HILL.z);
    h += HILL.h * Math.exp(-(dh * dh) / (2 * HILL.r * HILL.r));
    const dp = Math.hypot(x - POND.x, z - POND.z);
    h -= 4 * (1 - smooth(POND.r * 0.35, POND.r, dp));
    const dv = Math.hypot(x - PLAZA.x, z - PLAZA.z);
    h += (2.5 - h) * (1 - smooth(PLAZA.r * 0.7, PLAZA.r * 1.5, dv)) * land;   // flatten the village
    return h;
  }

  const C = {
    sand: [0.95, 0.86, 0.62], wetSand: [0.82, 0.72, 0.5], grass: [0.52, 0.8, 0.38], grass2: [0.42, 0.72, 0.33],
    meadow: [0.62, 0.84, 0.4], rock: [0.66, 0.64, 0.56], path: [0.83, 0.7, 0.5], seabed: [0.55, 0.62, 0.55],
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function groundColor(x, z, h) {
    if (h < -0.4) return mix(C.seabed, C.wetSand, smooth(-3, -0.4, h));
    if (h < 0.7) return mix(C.wetSand, C.sand, smooth(-0.4, 0.3, h));
    let c = mix(C.grass, C.grass2, smooth(0.35, 0.75, fbm(x * 0.09, z * 0.09)));
    if (x > 30 && Math.abs(z - 12) < 30) c = mix(c, C.meadow, 0.6);                   // the sunny meadow
    c = mix(C.sand, c, smooth(0.7, 1.3, h));
    if (h > 9) c = mix(c, C.rock, smooth(9, 12, h) * 0.6);
    const pd = pathDist(x, z);
    if (pd < 2.6 && h > 0.8) c = mix(c, C.path, 1 - smooth(1.6, 2.6, pd));
    return c;
  }

  const colliders = [];   // circles the player can't walk through: { x, z, r }
  const spots = {};       // named places for collectibles, friends and the camera

  function build(scene) {
    const R = rng(7);
    const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o });

    // ---- terrain (non-indexed so every face gets one flat colour) ----
    let g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    g = g.toNonIndexed();
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const c = groundColor(cx, cz, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3), j = 0.97 + hash(cx, cz) * 0.06;
      for (let k = 0; k < 3; k++) col.set([c[0] * j, c[1] * j, c[2] * j], (i + k) * 3);
    }
    // smooth look: normals from the height function and a colour per corner, so hills roll and colours blend
    const nrm = new Float32Array(p.count * 3), colSmooth = new Float32Array(p.count * 3), e = 0.6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), hx = height(x + e, z) - height(x - e, z), hz = height(x, z + e) - height(x, z - e);
      const n = new THREE.Vector3(-hx, 2 * e, -hz).normalize(); nrm.set([n.x, n.y, n.z], i * 3);
      const c = groundColor(x, z, p.getY(i)), j = 0.98 + noise(x * 0.4, z * 0.4) * 0.04;
      colSmooth.set([c[0] * j, c[1] * j, c[2] * j], i * 3);
    }
    const colFlat = new THREE.BufferAttribute(col, 3), colSoft = new THREE.BufferAttribute(colSmooth, 3);
    g.setAttribute('color', colFlat); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    ground.receiveShadow = true; ground.name = 'ground'; scene.add(ground);

    // ---- sea (gently moving low-poly waves) ----
    const sg = new THREE.PlaneGeometry(900, 900, 90, 90); sg.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: 0x3fb6e8, transparent: true, opacity: 0.78, flatShading: true }));
    sea.position.y = 0; sea.name = 'sea'; scene.add(sea);
    const sBase = Float32Array.from(sg.attributes.position.array);

    // ---- the village: little houses around the plaza ----
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.r * 0.62, PLAZA.r * 0.66, 0.3, 20), mat(0xe8d8b8));
    plaza.position.set(PLAZA.x, 2.5, PLAZA.z); plaza.receiveShadow = true; scene.add(plaza);
    const fountain = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.8, 12), mat(0xc9c1b0)); basin.position.y = 0.4;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.1, 12), mat(0x5fd0ff)); water.position.y = 0.75;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.8, 8), mat(0xc9c1b0)); spout.position.y = 1.2;
    fountain.add(basin, water, spout); fountain.position.set(PLAZA.x, 2.6, PLAZA.z); scene.add(fountain);
    fountain.traverse(o => { o.castShadow = true; });
    colliders.push({ x: PLAZA.x, z: PLAZA.z, r: 2.6 });
    const HOUSE_COLS = [0xffb3a7, 0xffe08a, 0xa8e0ff, 0xc8f0a8, 0xe0c0ff, 0xffd0a0];
    const ROOF_COLS = [0xe2574c, 0x3f7fd0, 0xe28f3c, 0x8a5ac8, 0x3fa060, 0xd04f7a];
    spots.houses = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 6) + 0.3, d = PLAZA.r + 3.5;
      const x = PLAZA.x + Math.cos(a) * d, z = PLAZA.z + Math.sin(a) * d;
      if (pathDist(x, z) < 4.5) continue;
      const hs = new THREE.Group();
      const w = 4.4, body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, w), mat(HOUSE_COLS[i])); body.position.y = 1.6;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.86, 2.4, 4), mat(ROOF_COLS[i])); roof.position.y = 4.4; roof.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.1), mat(0x8a5a35)); door.position.set(0, 0.95, w / 2 + 0.03);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), mat(0xfff7c8, { emissive: 0x332a00 }));
      const w1 = win.clone(); w1.position.set(-1.35, 2, w / 2 + 0.03); const w2 = win.clone(); w2.position.set(1.35, 2, w / 2 + 0.03);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), mat(0xb0a090)); chim.position.set(1.1, 4.7, -0.8);
      hs.add(body, roof, door, w1, w2, chim);
      hs.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
      hs.position.set(x, height(x, z) - 0.05, z); hs.rotation.y = -a - Math.PI / 2;   // door faces the fountain
      scene.add(hs); colliders.push({ x, z, r: 3.1 }); spots.houses.push({ x, z, a });
    }

    // ---- the lighthouse on the hill ----
    const lh = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.55 - i * 0.2, 1.75 - i * 0.2, 2, 12), mat(i % 2 ? 0xffffff : 0xe2574c));
      seg.position.y = 1 + i * 2; lh.add(seg);
    }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 10), mat(0xfff3a0, { emissive: 0xffd84a, emissiveIntensity: 0.8 })); lamp.position.y = 8.6;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.3, 10), mat(0xe2574c)); cap.position.y = 9.8;
    lh.add(lamp, cap); lh.traverse(o => { o.castShadow = true; });
    const lhx = HILL.x + 3, lhz = HILL.z - 3; lh.position.set(lhx, height(lhx, lhz) - 0.1, lhz); scene.add(lh);
    colliders.push({ x: lhx, z: lhz, r: 2 });
    spots.lighthouse = { x: lhx, z: lhz, y: height(lhx, lhz) };

    // ---- the pier on the south beach ----
    const pier = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 1.3), mat(i % 2 ? 0xb07a48 : 0xa06c3e)); plank.position.set(0, 0.9, i * 1.35); pier.add(plank);
      if (i % 3 === 0) for (const sx of [-1.6, 1.6]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3, 6), mat(0x7a4f2f)); post.position.set(sx, -0.4, i * 1.35); pier.add(post); }
    }
    const pz0 = 76; pier.position.set(6, 0, pz0); pier.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); scene.add(pier);
    spots.pier = { x: 6, z0: pz0 - 0.7, z1: pz0 + 13 * 1.35 + 0.7, w: 1.7, y: 1.02 };

    // ---- collectible spots ----
    // shells: around the beach ring, where the sand is just above the waterline
    spots.shells = [];
    for (let i = 0; i < 12; i++) {
      for (let tries = 0; tries < 40 && spots.shells.length === i; tries++) {
        const a = (i / 12) * Math.PI * 2 + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * 0.03, R0 = coastR(a);
        for (let r = R0 - 24; r < R0; r += 0.4) {
          const x = Math.cos(a) * r, z = Math.sin(a) * r, h = height(x, z);
          if (h > 0.3 && h < 0.75) { if (Math.abs(x - 6) > 6 || z < 60) spots.shells.push({ x, z, y: h }); break; }
        }
      }
    }
    // stars: hidden in fun places
    const H = (x, z) => ({ x, z, y: height(x, z) });
    const hb = spots.houses[2] || spots.houses[0];
    spots.stars = [
      { x: lhx, z: lhz + 3.2, y: height(lhx, lhz + 3.2) },                               // at the lighthouse door
      { x: 6, z: spots.pier.z1 - 1, y: spots.pier.y },                                    // end of the pier
      H(POND.x, POND.z),                                                                   // in the middle of the pond (swim!)
      H(-60, -48),                                                                         // deep in the forest
      H(70, 10),                                                                           // in the meadow
      H(hb.x + Math.cos(hb.a) * 4.2, hb.z + Math.sin(hb.a) * 4.2),                       // behind a house
      H(-72, 22),                                                                          // west beach
      H(24, -66),                                                                          // north shore
      H(HILL.x - 14, HILL.z + 10),                                                        // on the hill slope
      H(-8, 46),                                                                           // in the grass on the way to the beach
    ];
    for (const s of spots.stars) if (s.y < 0) s.y = 0;   // the pond star floats on the water

    // ---- clouds ----
    const clouds = new THREE.Group(), cm = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + R() * 2, 0), cm); b.position.set(k * 2.6 - 4, R() * 1.2, R() * 2 - 1); c.add(b); }
      c.position.set((R() - 0.5) * 300, 34 + R() * 14, (R() - 0.5) * 300); c.userData.v = 0.6 + R() * 0.8; clouds.add(c);
    }
    scene.add(clouds);

    // ---- trees, pines, rocks, bushes, flowers (instanced) ----
    const trunkG = new THREE.CylinderGeometry(0.22, 0.32, 1.6, 6); trunkG.translate(0, 0.8, 0);
    const leafG = new THREE.IcosahedronGeometry(1.4, 0); leafG.translate(0, 2.4, 0);
    const pineG = new THREE.ConeGeometry(1.3, 3.4, 7); pineG.translate(0, 2.7, 0);
    const rockG = new THREE.DodecahedronGeometry(0.9, 0);
    const bushG = new THREE.IcosahedronGeometry(0.7, 0); bushG.translate(0, 0.45, 0);
    const flowerG = new THREE.OctahedronGeometry(0.22, 0); flowerG.translate(0, 0.45, 0);
    const stemG = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 4); stemG.translate(0, 0.22, 0);
    const lists = { trunk: [], leaf: [], pine: [], pineTrunk: [], rock: [], bush: [], flower: [], stem: [] };
    const reserved = [...spots.stars, ...spots.shells];
    const free = (x, z, r) => colliders.every(c => Math.hypot(c.x - x, c.z - z) > c.r + r) && reserved.every(q => Math.hypot(q.x - x, q.z - z) > r + 2.5) &&
      Math.hypot(x - PLAZA.x, z - PLAZA.z) > PLAZA.r + 3 && pathDist(x, z) > 3 && trackDist(x, z) > 3.2 && !(Math.abs(x - spots.pier.x) < 4 && z > spots.pier.z0 - 6);
    const m4 = (x, y, z, s, ry = 0, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, sy, s));
    for (let i = 0; i < 2600 && lists.leaf.length + lists.pine.length < 230; i++) {
      const x = (R() - 0.5) * 190, z = (R() - 0.5) * 190, h = height(x, z);
      if (h < 1.1 || !free(x, z, 1.6)) continue;
      const forest = x < -20 && z < 0, onHill = Math.hypot(x - HILL.x, z - HILL.z) < 26;
      const meadow = x > 30 && Math.abs(z - 12) < 26;
      if (!forest && !onHill && R() > (meadow ? 0.08 : 0.35)) continue;
      const s = 0.8 + R() * 0.6;
      if (onHill || (forest && R() < 0.45)) { lists.pine.push(m4(x, h, z, s, R() * 6)); lists.pineTrunk.push(m4(x, h, z, s * 0.8)); }
      else { lists.trunk.push(m4(x, h, z, s)); lists.leaf.push(m4(x, h, z, s, R() * 6)); }
      colliders.push({ x, z, r: 0.55 * s });
    }
    for (let i = 0; i < 900 && lists.rock.length < 70; i++) {
      const x = (R() - 0.5) * 200, z = (R() - 0.5) * 200, h = height(x, z);
      if (h < -0.2 || !free(x, z, 1.2)) continue;
      const s = 0.5 + R() * 1.1; lists.rock.push(m4(x, h + 0.2 * s, z, s, R() * 6, s * 0.7));
      if (s > 0.8) colliders.push({ x, z, r: 0.75 * s });
    }
    for (let i = 0; i < 1500 && lists.bush.length < 120; i++) {
      const x = (R() - 0.5) * 180, z = (R() - 0.5) * 180, h = height(x, z);
      if (h < 1 || !free(x, z, 0.8)) continue;
      lists.bush.push(m4(x, h, z, 0.8 + R() * 0.7, R() * 6));
    }
    const flowerCols = [];
    for (let i = 0; i < 3000 && lists.flower.length < 420; i++) {
      const meadow = R() < 0.7, x = meadow ? 32 + R() * 46 : (R() - 0.5) * 170, z = meadow ? -14 + R() * 52 : (R() - 0.5) * 170, h = height(x, z);
      if (h < 1 || pathDist(x, z) < 2 || Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r || trackDist(x, z) < 2) continue;
      lists.flower.push(m4(x, h, z, 1, R() * 6)); lists.stem.push(m4(x, h, z, 1));
      flowerCols.push(new THREE.Color([0xff7aa8, 0xffd23f, 0xffffff, 0xb08cff, 0xff8a4c][(R() * 5) | 0]));
    }
    // smoother, rounder versions for the higher graphics levels
    const soft = (geo, y) => { geo.translate(0, y, 0); return geo; };
    const leafSoft = soft(new THREE.IcosahedronGeometry(1.4, 3), 2.4), pineSoft = soft(new THREE.ConeGeometry(1.3, 3.4, 18), 2.7);
    const rockSoft = new THREE.IcosahedronGeometry(0.9, 2), bushSoft = soft(new THREE.IcosahedronGeometry(0.7, 2), 0.45);
    const trunkSoft = new THREE.CylinderGeometry(0.22, 0.32, 1.6, 12); trunkSoft.translate(0, 0.8, 0);
    const meshes = [];
    const inst = (geo, m, list, shadow = true) => {
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((mx, i) => im.setMatrixAt(i, mx)); im.castShadow = shadow; im.receiveShadow = true; scene.add(im); meshes.push(im); return im;
    };
    const swaps = [
      [inst(trunkG, mat(0x8a5a35), lists.trunk), trunkG, trunkSoft], [inst(leafG, mat(0x4caf50), lists.leaf), leafG, leafSoft],
      [inst(trunkG, mat(0x7a4f2f), lists.pineTrunk), trunkG, trunkSoft], [inst(pineG, mat(0x2e8b57), lists.pine), pineG, pineSoft],
      [inst(rockG, mat(0x9e9a8c), lists.rock), rockG, rockSoft], [inst(bushG, mat(0x5cbf4a), lists.bush), bushG, bushSoft],
    ];
    inst(stemG, mat(0x3f8f3f), lists.stem, false);
    const fl = inst(flowerG, mat(0xffffff), lists.flower, false); flowerCols.forEach((c, i) => fl.setColorAt(i, c));

    return {
      // graphics level: smooth = rolling ground + blended colours; round = high-detail trees and rocks
      setDetail({ smooth, round }) {
        ground.material.flatShading = !smooth; g.setAttribute('color', smooth ? colSoft : colFlat);
        sea.material.flatShading = !smooth;
        for (const [im, flat, rnd] of swaps) { im.geometry = round ? rnd : flat; im.material.flatShading = !round; }
        for (const m of [ground.material, sea.material, ...meshes.map(im => im.material)]) m.needsUpdate = true;
        return { ground, swaps };
      },
      update(t, dt) {
        const a = sg.attributes.position.array;
        for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(sBase[i] * 0.15 + t * 1.3) * 0.12 + Math.cos(sBase[i + 2] * 0.12 + t) * 0.1;
        sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
        for (const c of clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 160) c.position.x = -160; }
        lamp.material.emissiveIntensity = 0.6 + Math.sin(t * 2) * 0.3;
      },
    };
  }

  window.WORLD = { trackAt, trackDist, TRACK, height, coastR, colliders, spots, build, PLAZA, HILL, POND, SIZE };
})();

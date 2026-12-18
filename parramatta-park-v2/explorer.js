function initPark(D, detail, grid, quality) {
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI,
    TAU = PI * 2;
  const rnd = ((s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  })(20251218);

  /* ---------- renderer ---------- */
  const cv = $("c");
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: quality >= 2 });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [0.8, 1, 1.25, 2][quality]));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.09, 1600);
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.min(100, Math.max(60, (2 * Math.atan(0.66 / camera.aspect) * 180) / Math.PI));
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  renderer.outputEncoding = THREE.sRGBEncoding;
  const DAY = {
    sky: "#cfdee1",
    hemiS: "#d2e5ff",
    hemiG: "#a59b89",
    hemi: 0.56,
    sun: "#fff1d6",
    sunI: 1.04,
  };
  const NIGHT = {
    sky: "#0c1733",
    hemiS: "#6f86c8",
    hemiG: "#101a12",
    hemi: 0.55,
    sun: "#9fb4ff",
    sunI: 0.42,
  };
  scene.background = new THREE.Color(DAY.sky);
  scene.fog = new THREE.Fog(DAY.sky, 75, 350);
  const hemi = new THREE.HemisphereLight(DAY.hemiS, DAY.hemiG, DAY.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunI);
  sun.position.set(120, 220, 90);
  scene.add(sun);

  /* ---------- geometry helpers ---------- */
  const mats = {};
  const M = (c) =>
    mats[c] ||
    (mats[c] = new THREE.MeshStandardMaterial({
      color: new THREE.Color(c).convertSRGBToLinear(),
      roughness: 0.9,
      flatShading: true,
    }));
  const winMat = new THREE.MeshStandardMaterial({
    color: "#2a3038",
    roughness: 0.4,
    emissive: "#000000",
  });
  function box(w, h, d, c, x, y, z, g) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === "string" ? M(c) : c);
    m.position.set(x, y + h / 2, z);
    (g || scene).add(m);
    return m;
  }
  function cyl(rt, rb, h, c, x, y, z, g, seg = 8) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c));
    m.position.set(x, y + h / 2, z);
    (g || scene).add(m);
    return m;
  }
  function hip(w, d, h, c, x, y, z, g) {
    const ge = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
    ge.rotateY(PI / 4);
    const m = new THREE.Mesh(ge, M(c));
    m.scale.set(w, h, d);
    m.position.set(x, y + h / 2, z);
    (g || scene).add(m);
    return m;
  }
  function cone(r, h, c, x, y, z, g, seg = 8) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c));
    m.position.set(x, y + h / 2, z);
    (g || scene).add(m);
    return m;
  }
  function inst(geo, mat, list) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    list.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z);
      o.rotation.set(0, d.ry || 0, 0);
      o.scale.set(d.sx || 1, d.sy || 1, d.sz || 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (d.c) m.setColorAt(i, col.set(d.c).convertSRGBToLinear());
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    scene.add(m);
    return m;
  }

  /* ---------- distance helpers ---------- */
  const V = (x, z) => new THREE.Vector3(x, 0, z);
  function segDist(px, pz, a, b) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    let t = ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = a.x + dx * t - px,
      z = a.z + dz * t - pz;
    return Math.sqrt(x * x + z * z);
  }
  function polyDist(px, pz, P) {
    let m = 1e9;
    for (let i = 0; i < P.length - 1; i++) {
      const d = segDist(px, pz, P[i], P[i + 1]);
      if (d < m) m = d;
    }
    return m;
  }
  function densify(P, step) {
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i + 1],
        n = Math.max(1, Math.ceil(a.distanceTo(b) / step));
      for (let k = 0; k < n; k++) o.push(a.clone().lerp(b, k / n));
    }
    o.push(P[P.length - 1].clone());
    return o;
  }

  /* ---------- river + terrain ---------- */
  // Vector data © OpenStreetMap contributors, ODbL 1.0.
  // Local metres east / south from 150.995 E, 33.81 S.
  D.bridges[0][2] = 2;
  const P = (a) => a.map(([x, z]) => V(x, z)),
    ring = P(D.ring),
    RP = densify(P(D.river.filter(([x, z]) => z > -700 && x < 600)), 5);
  function H(x, z) {
    const u = Math.max(0, Math.min(383.99, (x + 640) / 4)),
      v = Math.max(0, Math.min(511.99, (z + 960) / 4)),
      i = Math.floor(u) + 385 * Math.floor(v),
      a = u % 1,
      b = v % 1;
    const h = (k) => grid[i + k];
    return (
      ((a + b <= 1
        ? h(0) * (1 - a - b) + h(1) * a + h(385) * b
        : h(386) * (a + b - 1) + h(385) * (1 - a) + h(1) * (1 - b)) -
        12) /
      5
    );
  }
  const minH = (x, z) => H(x, z);
  function inside(x, z, A) {
    let f = false;
    for (let i = 0, j = A.length - 1; i < A.length; j = i++) {
      const [u, v] = A[i],
        [a, b] = A[j];
      if (v > z != b > z && x < ((a - u) * (z - v)) / (b - v) + u) f = !f;
    }
    return f;
  }
  const inPark = (x, z) => D.park.some((a) => inside(x, z, a));
  const sheet = document.createElement("canvas");
  sheet.width = 1536;
  sheet.height = 2048;
  const ink = sheet.getContext("2d");
  ink.setTransform(1, 0, 0, 1, 640, 960);
  function trace(c, A) {
    c.beginPath();
    for (const [x, z] of A) c.lineTo(x, z);
  }
  function fill(A, col) {
    trace(ink, A);
    ink.fillStyle = col;
    ink.fill();
  }
  function line(A, w, col) {
    trace(ink, A);
    ink.lineWidth = w;
    ink.strokeStyle = col;
    ink.stroke();
  }
  function oval(x, z, a, b, c, r = 0) {
    ink.beginPath();
    ink.ellipse(x, z, a, b, r, 0, TAU);
    ink.fillStyle = c;
    ink.fill();
  }
  ink.fillStyle = "#b6b59d";
  ink.fillRect(-640, -960, 1536, 2048);
  D.park.forEach((a) => fill(a, "#95b761"));
  for (let i = 0; i < 19000; i++) {
    let x = rnd() * 1400 - 600,
      z = rnd() * 1800 - 800;
    if (inPark(x, z))
      oval(x, z, 1 + rnd() * 10, 1 + rnd() * 6, i % 2 ? "#e8d5771a" : "#45713912", rnd() * 3);
  }
  D.surfaces.forEach((a, i) =>
    fill(a, ["#79ad59", "#74a858", "#ceac77", "#729850", "#949897", "#afa890"][i]),
  );
  for (const [x, z] of [
    [243, -118],
    [129, 730],
  ]) {
    oval(x, z, 5, 14, "#d3bc84", 0.23);
    for (const s of [-1, 1])
      line(
        [
          [x - 4 - s * 2, z + s * 10 - 1],
          [x + 4 - s * 2, z + s * 10 + 1],
        ],
        0.65,
        "#fff7e3",
      );
  }
  ink.lineCap = ink.lineJoin = "round";
  D.water.forEach((a) => {
    line(a, 5, "#b7aa79");
    fill(a, "#458e96");
  });
  line(D.creek, 7, "#638859");
  line(D.creek, 4, "#418893");
  for (const a of D.tracks) {
    line(a, 4, "#857e72");
    ink.setLineDash([0.6, 1.5]);
    line(a, 3, "#554f46");
    ink.setLineDash([]);
    line(a, 1, "#b9b9ac");
  }
  for (const [a, w] of D.roads) line(a, w + 1, "#ad9f80");
  for (const [a, w] of D.roads.sort((a, b) => a[1] - b[1])) line(a, w, w > 4 ? "#777977" : "#e1d3b3");
  ink.setLineDash([3, 4]);
  line(D.ring, 0.34, "#f4edcc");
  ink.setLineDash([]);
  for (const [a, h] of D.buildings) {
    fill(
      a.map(([x, z]) => [x - h * 0.5, z + h * 0.3]),
      "#30423544",
    );
    fill(a, "#928d80");
  }
  const texture = new THREE.CanvasTexture(sheet);
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.encoding = THREE.sRGBEncoding;
  const nature = landscape({ scene, renderer, quality, D, detail, H, texture, sun, ink, trace });
  const { landMat, water } = nature;
  for (let u = 0; u < 384; u += 64)
    for (let v = 0; v < 512; v += 64) {
      const g = new THREE.PlaneGeometry(256, 256, 64, 64);
      g.rotateX(-PI / 2);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let x = a.getX(i) + 128 + u * 4 - 640,
          z = a.getZ(i) + 128 + v * 4 - 960;
        a.setXYZ(i, x, H(x, z), z);
        g.attributes.uv.setXY(i, (x + 640) / 1536, 1 - (z + 960) / 2048);
      }
      g.computeVertexNormals();
      const tile = new THREE.Mesh(g, landMat);
      tile.receiveShadow = true;
      scene.add(tile);
    }

  const paths = [{ dense: densify(ring, 2) }],
    decks = [];
  for (const [[x, z], [u, v], w] of D.bridges) {
    const l = Math.hypot(u - x, v - z),
      g = new THREE.Group(),
      a = Math.max(1, H(x, z)),
      b = Math.max(1, H(u, v));
    g.position.set((x + u) / 2, (a + b) / 2 + 0.14, (z + v) / 2);
    g.rotation.order = "YXZ";
    g.rotation.y = Math.atan2(u - x, v - z);
    g.rotation.x = Math.atan2(a - b, l);
    scene.add(g);
    box(w, 0.44, l + 0.5, "#ae9b79", 0, -0.44, 0, g);
    for (const s of [-1, 1]) {
      for (let i = 0; i <= l; i += 2.5) box(0.12, 1.2, 0.12, "#45504b", s * w * 0.49, 0, i - l / 2, g);
      for (const y of [0.48, 1.12]) box(0.14, 0.1, l, "#e7dfcd", s * w * 0.49, y, 0, g);
    }
    decks.push({ x, z, u, v, w, l, a, b });
  }
  const lampList = [];
  for (let i = 0; i < paths[0].dense.length - 1; i += 25) {
    let a = paths[0].dense[i],
      b = paths[0].dense[i + 1],
      r = Math.atan2(b.z - a.z, b.x - a.x),
      x = a.x + 5 * Math.sin(r),
      z = a.z - 5 * Math.cos(r);
    lampList.push({ x, z, y: H(x, z) });
  }

  inst(
    new THREE.CylinderGeometry(0.12, 0.15, 5, 6),
    M("#3a3f45"),
    lampList.map((l) => ({ x: l.x, y: l.y + 2.5, z: l.z })),
  );
  const lampMat = new THREE.MeshBasicMaterial({ color: "#8d939a" });
  inst(
    new THREE.SphereGeometry(0.45, 8, 6),
    lampMat,
    lampList.map((l) => ({ x: l.x, y: l.y + 5.1, z: l.z })),
  );

  /* ---------- landmarks ---------- */
  const solids = [];
  function grp(x, z, ry, r) {
    const g = new THREE.Group();
    g.position.set(x, minH(x, z, r), z);
    g.rotation.y = ry || 0;
    scene.add(g);
    return g;
  }
  const LM = [
    {
      id: "ogh",
      name: "Old Government House",
      x: 55,
      z: 5,
      r: 24,
      clear: 30,
      fact: "Country home of the early NSW governors. Governor Hunter replaced Phillip's 1790 cottage with a two-storey Georgian house in 1799, and the Macquaries later enlarged it. It's the oldest surviving public building in Australia and one of 11 UNESCO-listed Australian Convict Sites.",
    },
    {
      id: "crescent",
      name: "The Crescent",
      x: 12,
      z: -28,
      r: 16,
      clear: 20,
      fact: "An ancient natural amphitheatre curving down toward the river, significant to the Dharug people. These days it hosts outdoor concerts and films, and from the top you can pick out the river and the cathedral spires.",
    },
    {
      id: "bath",
      name: "The Bath House",
      x: -6,
      z: -12,
      r: 9,
      clear: 9,
      fact: "Finished in 1823 for Governor Brisbane, with a pumping system that brought water in and heated it. Colonial architects Francis Greenway and Standish Harris are linked to its design. The Park Trustees turned it into the open pavilion you see in 1886.",
    },
    {
      id: "boer",
      name: "Boer War Memorial",
      x: 30,
      z: -17,
      r: 8,
      clear: 7,
      fact: "A sandstone memorial on the crest of the hill, honouring local men who served in the South African (Boer) War. Stairs connect it down to The Crescent and the Bath House.",
    },
    {
      id: "stones",
      name: "Observatory Transit Stones",
      x: 42,
      z: 34,
      r: 8,
      clear: 7,
      fact: "Governor Brisbane, a keen astronomer, built an observatory here in 1822. Two stone piers that steadied its transit telescope survive. Work done here produced one of the first big catalogues of southern-sky stars.",
    },
    {
      id: "dairy",
      name: "Dairy Cottage",
      x: -55,
      z: -118,
      r: 15,
      clear: 18,
      fact: "One of the oldest intact cottages in Australia, from the 1790s. Convicts made its bricks and timber locally. When the Domain opened as a People's Park in 1858, the precinct became the park ranger's home, and a Rangers Cottage was built beside it.",
    },
    {
      id: "river",
      name: "Parramatta River",
      x: 125,
      z: -49,
      r: 16,
      clear: 0,
      fact: 'Burramatta is the Dharug name, often translated as "place where the eels lie down", which is where the Parramatta Eels get their name. Watch for ducks by day, and at dusk the flying-foxes leaving their riverside camp.',
    },
    {
      id: "george",
      name: "George St Gatehouse",
      x: 226,
      z: 16,
      r: 12,
      clear: 14,
      fact: "The Tudor-style gatehouse at the main entrance from the city, built in 1885. From here the old line of George Street carries on as a path straight up the hill to Old Government House.",
    },
    {
      id: "mays",
      name: "Mays Hill Gatehouse",
      x: -108,
      z: 160,
      r: 12,
      clear: 12,
      fact: "A gatekeeper's lodge on the park's southern edge, beside the high ground of the Mays Hill precinct. It's one of the park's six gatehouses and lodges.",
    },
    {
      id: "macq",
      name: "Macquarie St Gatehouse",
      x: 158,
      z: 128,
      r: 12,
      clear: 12,
      fact: "The south-eastern entrance, closest to the city centre after George Street. The path from here passes the rose gardens on its way up to Old Government House.",
    },
    {
      id: "roses",
      name: "Rumsey Rose Garden",
      x: 128,
      z: 62,
      r: 14,
      clear: 16,
      fact: "A heritage rose garden of old-fashioned varieties next to Murray Gardens. It's at its most fragrant in spring, with another flush of flowers in autumn.",
    },
    {
      id: "play",
      name: "Domain Creek Playground",
      x: -42,
      z: 66,
      r: 12,
      clear: 14,
      fact: "A popular play space near Domain Creek. Elsewhere in the park, the Paperbark playground is designed to be fully accessible.",
    },
  ];
  LM.forEach((l, i) => {
    [l.x, l.z] = D.lm[i];
    l.r = [26, 55, 14, 14, 15, 22, 30, 21, 22, 20, 30, 43][i];
    l.clear = Math.max(l.clear, l.r * 0.85);
  });
  const LMid = Object.fromEntries(LM.map((l) => [l.id, l]));

  // The Crescent remains open lawn.

  // Bath House pavilion
  {
    const g = grp(0, 224, 0, 5);
    cyl(5, 5.4, 0.7, "#d8b57a", 0, -0.2, 0, g, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      cyl(0.26, 0.3, 3.2, "#f3ead6", Math.cos(a) * 4.3, 0.5, Math.sin(a) * 4.3, g, 6);
    }
    cone(5.8, 3.2, "#4f6a55", 0, 3.7, 0, g, 8);
    box(1.4, 0.5, 1.4, "#f3ead6", 0, 6.8, 0, g);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      solids.push({ x: 0 + Math.cos(a) * 4.3, z: 224 + Math.sin(a) * 4.3, r: 0.3 });
    }
  }
  // Boer War Memorial
  {
    const g = grp(-3, 179, 0, 3),
      s = "#d7b27a";
    box(5, 1, 5, s, 0, -0.4, 0, g);
    box(3.6, 1.2, 3.6, s, 0, 0.6, 0, g);
    box(2.2, 4, 2.2, "#cfa86f", 0, 1.8, 0, g);
    cyl(0.6, 0.7, 4, s, 0, 5.8, 0, g);
    box(0.9, 1.6, 0.7, "#8b7a5c", 0, 9.8, 0, g);
    solids.push({ x: -3, z: 179, r: 3 });
  }
  // Transit stones
  {
    const g = grp(30, 272, 0, 3);
    for (const x of [-1.8, 1.8]) box(0.8, 1.7, 0.8, "#bfa57a", x, -0.2, 0, g);
    box(0.15, 1.3, 0.15, "#3a3f45", 0, 0, 2.6, g);
    box(1.6, 0.9, 0.1, "#24452f", 0, 1.1, 2.6, g);
  }
  // Dairy precinct
  {
    const g = grp(164, -375, -2.13, 9);
    box(10.4, 3, 6.4, "#cdb58e", 0, -3, 0, g);
    box(10, 3.2, 6, "#f2ede1", 0, 0, 0, g);
    hip(10.8, 6.8, 3, "#6e5440", 0, 3.2, 0, g);
    for (const x of [-3, 3]) box(1, 1.4, 0.2, winMat, x, 1.2, 3.05, g);
    box(1.1, 2.2, 0.2, "#4a3324", 0, 0, 3.05, g);
    box(8.4, 3, 6.4, "#cdb58e", 13, -3, 1, g);
    box(8, 3.4, 6, "#e8d6b0", 13, 0, 1, g);
    hip(8.6, 6.6, 2.6, "#8a3b2a", 13, 3.4, 1, g);
    box(1, 1.4, 0.2, winMat, 13, 1.2, 4.05, g);
    solids.push(
      { x: 164, z: -375, r: 5.6 },
      { x: 164 + Math.cos(2.13) * 13, z: -375 + Math.sin(2.13) * 13 + 1, r: 5 },
    );
  }

  // Mays Hill & Macquarie St lodges
  {
    const g = grp(5, 915, 0, 5);
    box(6.4, 3, 6.4, "#cdb58e", 0, -3, 0, g);
    box(22, 3.6, 6, "#d9c39a", 0, 0, 0, g);
    hip(22.8, 6.8, 3, "#8b3a2e", 0, 3.6, 0, g);
    box(1, 1.3, 0.2, winMat, 0, 1.3, 3.02, g);
    solids.push({ x: 5, z: 915, r: 4.4 });
    for (const s of [-1, 1]) box(0.9, 2.6, 0.9, "#b9a07a", 4 + s * 0, -0.2, -4 + s * 3, g);
  }
  {
    const g = grp(234, 426, -0.25, 5);
    box(6.4, 3, 5.4, "#cdb58e", 0, -3, 0, g);
    box(16, 4, 9, "#cfb48a", 0, 0, 0, g);
    hip(16.6, 9.6, 2.8, "#4b4f55", 0, 4, 0, g);
    box(1, 1.3, 0.2, winMat, 0, 1.5, 2.52, g);
    solids.push({ x: 234, z: 426, r: 4 });
  }
  // Rose garden
  {
    const L = LMid.roses,
      roses = [],
      bush = [],
      cols = ["#e64b6b", "#f6a3b8", "#fff3f0", "#c81d4e", "#ff8c69"];
    for (let bx = -1; bx <= 1; bx++)
      for (let bz = -3; bz <= 3; bz++) {
        if (!bx && !bz) continue;
        for (let i = 0; i < 14; i++) {
          const a = rnd() * TAU,
            r = rnd() * 2.6,
            x = L.x + bx * 8 - bz * 2 + Math.cos(a) * r,
            z = L.z + bz * 7 + Math.sin(a) * r,
            y = H(x, z);
          bush.push({ x, y: y + 0.4, z, sx: 0.6, sy: 0.5, sz: 0.6 });
          roses.push({
            x,
            y: y + 0.85,
            z,
            sx: 0.22,
            sy: 0.22,
            sz: 0.22,
            c: cols[(i + bx * 3 + bz + 10) % 5],
          });
        }
      }
    inst(new THREE.IcosahedronGeometry(1, 0), M("#33602f"), bush);
    inst(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.8, flatShading: true }),
      roses,
    );
    const g = grp(L.x, L.z, 0, 3);
    for (const x of [-2, 2]) for (const z of [-2, 2]) box(0.25, 3, 0.25, "#f6f2ea", x, 0, z, g);
    for (const z of [-2, 0, 2]) box(4.6, 0.2, 0.2, "#f6f2ea", 0, 3, z, g);
  }
  // Playground
  {
    const L = LMid.play,
      g = grp(L.x, L.z, 0.3, 7);
    cyl(8, 8, 0.12, "#d9773b", 0, 0, 0, g, 20);
    box(3, 3, 3, "#2f6fd6", -2, 0, 0, g);
    hip(3.4, 3.4, 1.6, "#ffc928", -2, 3, 0, g);
    const sl = box(1.2, 0.2, 5, "#e23b3b", 1.6, 1.2, 0, g);
    sl.rotation.x = 0.55;
    for (const x of [3.5, 6.5]) box(0.2, 3, 0.2, "#ffc928", x - 1, 0, -3.5, g);
    box(3.4, 0.2, 0.2, "#ffc928", 4, 3, -3.5, g);
    for (const x of [3.2, 4.8]) box(0.6, 0.1, 0.3, "#1f2937", x, 1, -3.5, g);
    solids.push({ x: L.x, z: L.z, r: 2.4 });
  }
  // Context buildings follow the mapped footprint. Heights without tags are illustrative.

  for (const [a, h] of D.buildings) {
    if (a[0][0] === 207.1 && a[0][1] === 216.6) continue;
    const x = a.reduce((s, p) => s + p[0], 0) / a.length,
      z = a.reduce((s, p) => s + p[1], 0) / a.length;
    const y = H(x, z),
      shape = new THREE.Shape(a.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h + 2, bevelEnabled: false });
    geo.rotateX(-PI / 2);
    geo.translate(0, y - 2, 0);
    const m = new THREE.Mesh(geo, M(h > 9 ? "#91a5ae" : "#d6c9ad"));
    scene.add(m);
    const roof = new THREE.ShapeGeometry(shape);
    roof.rotateX(-PI / 2);
    roof.translate(0, y + h + 0.035, 0);
    scene.add(new THREE.Mesh(roof, M(h > 9 ? "#c1c8c5" : "#86786a")));
  }
  // Long, open stadium roof, tiered stands and exposed supports
  {
    const g = grp(468, -155, -0.23, 1);
    box(75, 0.15, 116, "#469455", 0, 0, 0, g);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const y = i * 3;
        box(6, 3, 149, "#405265", s * (44 + i * 5), y, 0, g);
        box(141, 3, 6, "#405265", 0, y, s * (64 + i * 5), g);
      }
    for (const s of [-1, 1]) {
      box(41, 2, 217, "#e3e5e3", s * 64, 27, 0, g);
      box(88, 2, 41, "#e3e5e3", 0, 27, s * 88, g);
      for (let i = -99; i <= 99; i += 9) {
        box(1, 28, 1, "#9aa5aa", s * 81, 0, i, g);
        box(42, 0.8, 0.7, "#b9c2c2", s * 64, 29, i, g);
      }
      for (let i = -39; i <= 39; i += 8) box(1, 28, 1, "#9aa5aa", i, 0, s * 105, g);
    }
  }
  // Aquatic centre and outdoor lanes
  {
    const g = grp(14, 542, -0.25, 2);
    cyl(57, 57, 3, "#a78a68", 0, -1, 0, g, 64);
    cyl(53, 53, 0.3, "#8baf5c", 0, 2, 0, g, 64);
    box(28, 0.4, 53, "#e6dac0", 0, 2.3, 0, g);
    box(25, 0.2, 50, "#4cb2cc", 0, 2.7, 0, g);
    for (let i = -10; i <= 10; i += 2.5) box(0.15, 0.1, 50, "#f5e88b", i, 2.9, 0, g);
  }
  for (const [x, z] of [
    [-229, -300],
    [429, 244],
    [154, -360],
  ]) {
    if (z === -360) continue;
    if (x === 429) {
      let g = grp(x, z, 0, 1);
      for (let i = -2; i <= 2; i++) {
        cyl(0.2, 0.24, 4, "#996139", i * 3, 0, 0, g);
        cone(2.4, 1.2, "#c78843", i * 3, 4, 0, g);
      }
    }
  }
  const trees = [],
    avoid = document.createElement("canvas");
  avoid.width = 1536;
  avoid.height = 2048;
  const ac = avoid.getContext("2d");
  ac.translate(640, 960);
  ac.lineJoin = ac.lineCap = "round";
  for (const [a, w] of D.roads) {
    trace(ac, a);
    ac.lineWidth = w + 5;
    ac.stroke();
  }
  for (const a of [...D.surfaces, ...D.water, ...D.buildings.map((b) => b[0])]) {
    trace(ac, a);
    ac.fill();
    ac.lineWidth = 5;
    ac.stroke();
  }
  for (const id of [
    214519085, 214519091, 214519092, 925449560, 925449559, 1119527209, 1119527212, 1119527213,
  ]) {
    trace(ac, detail[id].points);
    ac.fill();
    ac.lineWidth = 5;
    ac.stroke();
  }
  const busy = ac.getImageData(0, 0, 1536, 2048).data;
  {
    let tries = 0;
    const verge = densify(ring, 11);
    for (const [x, z] of [
      [428.9, 291.4],
      [470, 324],
      [468, 288],
      [453, 327],
      [461, 287],
      [382, 301],
      [387, 284],
      [368, 302],
      [266, 221],
      [269, 271],
      [252, 219],
      [253, 264],
      [292, 233],
      [298, 280],
      [437, 318],
      [449, 283],
      [394, 311],
      [376, 279],
      [327, 243],
      [311, 291],
      [234, 198],
      [216, 276],
    ]) {
      if (x === 428.9 || !busy[4 * (Math.floor(x + 640) + 1536 * Math.floor(z + 960)) + 3])
        trees.push({
          x,
          z,
          y: H(x, z),
          s: x > 456 ? 2.65 : 1.6 + rnd() * 0.55,
          t: x > 456 ? 0.3 : rnd(),
        });
    }
    while (trees.length < 2400 && tries++ < 30000) {
      let x, z;
      if (tries <= verge.length * 2) {
        let j = tries - 1,
          a = verge[j >> 1],
          b = verge[(j >> 1) + 1] || verge[1],
          ang = Math.atan2(b.z - a.z, b.x - a.x),
          d = (j % 2 ? 1 : -1) * (8 + rnd() * 3);
        x = a.x + d * Math.sin(ang);
        z = a.z - d * Math.cos(ang);
      } else if (rnd() < 0.44) {
        let a = RP[Math.floor(rnd() * RP.length)],
          ang = rnd() * TAU,
          d = 21 + rnd() * 26;
        x = a.x + d * Math.sin(ang);
        z = a.z + d * Math.cos(ang);
      } else {
        x = rnd() * 1100 - 450;
        z = rnd() * 1700 - 760;
      }
      if (
        (x > 160 && x < 525 && z > 30 && z < 380 && rnd() < 0.76) ||
        !inPark(x, z) ||
        busy[4 * (Math.floor(x + 640) + 1536 * Math.floor(z + 960)) + 3] ||
        H(x, z) < 0.2
      )
        continue;
      if (
        (x > 212 && x < 313 && Math.abs(z - 236 - (x - 220) * 0.27) < 20) ||
        Math.hypot(x - 74, z - 100) < 68 ||
        Math.hypot(x + 165, z + 203) < 84 ||
        Math.hypot(x - 327, z - 265) < 64
      )
        continue;
      if (
        LM.some((l) => Math.hypot(x - l.x, z - l.z) < l.clear) ||
        trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 23)
      )
        continue;
      const s = 1.05 + rnd() * 0.96;
      trees.push({ x, z, y: H(x, z), t: rnd(), s });
      oval(x - 2 * s, z + 2 * s, 4.3 * s, 3.2 * s, "#19391e43", -0.58);
      oval(x, z, 1.2 * s, 0.9 * s, "#2438234a");
    }

    for (const t of trees) solids.push({ x: t.x, z: t.z, r: 0.42 });
  }
  /* ---------- labels ---------- */
  const labels = [];
  function rr(x, a, b, w, h, r) {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + w, b, r);
    x.closePath();
  }
  function makeLabel(text, x, y, z, gold) {
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d"),
      f = 42,
      font = `700 ${f}px Figtree, system-ui, sans-serif`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 44;
    c.width = w;
    c.height = f + 30;
    ctx.font = font;
    ctx.fillStyle = gold ? "rgba(255,201,40,.95)" : "rgba(22,46,31,.85)";
    rr(ctx, 0, 0, w, c.height, 24);
    ctx.fill();
    ctx.fillStyle = gold ? "#1d2a12" : "#f6f1e4";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 22, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }),
    );
    s.scale.set(w * 0.05, c.height * 0.05, 1);
    s.position.set(x, y, z);
    s.renderOrder = 10;
    scene.add(s);
    return s;
  }
  const labelH = {
    ogh: 15,
    crescent: 8,
    bath: 10,
    boer: 14,
    stones: 5,
    dairy: 10,
    river: 5,
    george: 13,
    mays: 10,
    macq: 10,
    roses: 7,
    play: 8,
  };
  function buildLabels() {
    labels.forEach((l) => {
      scene.remove(l.s);
      l.s.material.map.dispose();
      l.s.material.dispose();
    });
    labels.length = 0;
    LM.forEach((l) =>
      labels.push({
        id: l.id,
        s: makeLabel(
          (visited.has(l.id) ? "✓ " : "") + l.name,
          l.x,
          H(l.x, l.z) + labelH[l.id],
          l.z,
          visited.has(l.id),
        ),
      }),
    );
    labels.push({ id: "stadium", s: makeLabel("CommBank Stadium", 468, H(468, -155) + 38, -155) });
    for (const [name, x, z, y] of [
      ["Old Kings Oval", 243, -118, 10],
      ["Noller Footbridge", 223, 98, 7],
      ["Wistaria Gardens", 218, -696, 13],
      ["Mays Hill Oval", 129, 730, 9],
      ["Parramatta Aquatic Centre", 14, 542, 15],
      ["West Domain", -176, -190, 10],
      ["Paperbark Playground", 429, 244, 10],
      ["Domain Creek", -24, -327, 9],
    ])
      labels.push({ s: makeLabel(name, x, H(x, z) + y, z) });
  }

  // Merge static opaque meshes in spatial cells to reduce mobile draw calls.
  scene.updateMatrixWorld(true);
  {
    const batches = new Map();
    scene.traverse((m) => {
      if (
        m.userData.keep ||
        !m.isMesh ||
        m.isInstancedMesh ||
        m === water ||
        m.material === landMat ||
        m.material === winMat ||
        m.material === lampMat
      )
        return;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      g.computeBoundingBox();
      let center = g.boundingBox.getCenter(new THREE.Vector3()),
        id = Math.floor(center.x / 150) + "," + Math.floor(center.z / 150);
      if (!batches.has(id)) batches.set(id, { p: [], c: [], items: [] });
      const b = batches.get(id),
        p = g.attributes.position,
        col = m.material.color;
      for (let i = 0; i < p.count; i++) {
        b.p.push(p.getX(i), p.getY(i), p.getZ(i));
        b.c.push(col.r, col.g, col.b);
      }
      b.items.push(m);
      g.dispose();
    });
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const b of batches.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      g.computeVertexNormals();
      for (const m of b.items) {
        m.parent.remove(m);
        m.geometry.dispose();
      }
      scene.add(new THREE.Mesh(g, mat));
    }
  }
  heritage({ scene, H, detail, solids, quality });
  nature.plant(trees);
  const bird = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  let fly = false,
    ax = 94,
    az = 93,
    zoom = 1,
    span = 1800;
  function aerial(on) {
    fly = on;
    if (on) buildLabels();
    scene.fog = on ? null : new THREE.Fog(scene.background, 75, 350);
    $("fly").style.display = on ? "block" : "none";
    $("mode").textContent = on ? "Return to walk" : "Aerial view";
    hideCard();
    J.x = J.y = 0;
    joy = null;
    joyB.style.display = "none";
    if (on) {
      ax = 94;
      az = 93;
      zoom = 1;
    }
  }
  $("mapWrap").onclick = () => aerial(!fly);
  $("land").onclick = () => aerial(false);
  $("in").onclick = () => (zoom = Math.min(22, zoom * 1.65));
  $("out").onclick = () => (zoom = Math.max(1, zoom / 1.65));
  $("reset").onclick = () => aerial(true);
  function view() {
    if (!fly) return camera;
    const r = innerWidth / innerHeight;
    span = Math.max(2080, 1240 / r) / zoom;
    bird.top = span / 2;
    bird.bottom = -bird.top;
    bird.right = (span * r) / 2;
    bird.left = -bird.right;
    bird.updateProjectionMatrix();
    bird.position.set(ax, 2400, az + 950);
    bird.lookAt(ax, 0, az);
    bird.updateMatrixWorld();
    return bird;
  }

  /* ---------- player ---------- */
  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(1, 16),
    new THREE.MeshBasicMaterial({
      color: 0x172312,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -PI / 2;
  scene.add(shade);
  const player = new THREE.Group();
  scene.add(player);
  const legs = [],
    arms = [];
  {
    cyl(0.42, 0.48, 1.15, "#1d4ed8", 0, 0.9, 0, player);
    box(0.9, 0.18, 0.96, "#facc15", 0, 1.45, 0, player);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), M("#d9a87e"));
    head.position.y = 2.35;
    player.add(head);
    cyl(0.36, 0.36, 0.16, "#facc15", 0, 2.55, 0, player, 10);
    box(0.5, 0.06, 0.4, "#facc15", 0, 2.56, 0.3, player);
    for (const s of [-1, 1]) {
      const l = new THREE.Group();
      l.position.set(s * 0.22, 0.95, 0);
      box(0.24, 0.9, 0.26, "#1f2937", 0, -0.9, 0, l);
      player.add(l);
      legs.push(l);
      const a = new THREE.Group();
      a.position.set(s * 0.56, 1.95, 0);
      box(0.18, 0.8, 0.2, "#d9a87e", 0, -0.8, 0, a);
      player.add(a);
      arms.push(a);
    }
  }
  const bikeG = new THREE.Group();
  player.add(bikeG);
  bikeG.visible = false;
  {
    for (const z of [-0.75, 0.75]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 6, 16), M("#111827"));
      w.rotation.y = PI / 2;
      w.position.set(0, 0.45, z);
      bikeG.add(w);
    }
    const f = box(0.1, 0.1, 1.5, "#e23b3b", 0, 0.75, 0, bikeG);
    f.rotation.x = 0.1;
    box(0.1, 0.7, 0.1, "#e23b3b", 0, 0.45, -0.2, bikeG);
    box(0.6, 0.08, 0.08, "#111827", 0, 1.25, 0.7, bikeG);
    box(0.1, 0.5, 0.1, "#e23b3b", 0, 0.75, 0.7, bikeG);
  }

  /* ---------- critters & people ---------- */
  const runners = [];
  {
    const RD = paths[0].dense,
      cols = [
        "#ef4444",
        "#10b981",
        "#f97316",
        "#a855f7",
        "#ec4899",
        "#14b8a6",
        "#eab308",
        "#64748b",
        "#3b82f6",
        "#f43f5e",
      ];
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      cyl(0.35, 0.4, 1, cols[i], 0, 0.95, 0, g);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M("#c99a73"));
      h.position.y = 2.2;
      g.add(h);
      const lg = [];
      for (const s of [-1, 1]) {
        const l = new THREE.Group();
        l.position.set(s * 0.2, 0.95, 0);
        box(0.2, 0.9, 0.22, "#1f2937", 0, -0.9, 0, l);
        g.add(l);
        lg.push(l);
      }
      scene.add(g);
      runners.push({ g, lg, s: rnd() * RD.length * 2, v: 2.6 + rnd() * 1.8, off: (rnd() - 0.5) * 3.5 });
    }
  }
  const ibis = [];
  {
    const homes = [
      [76, 101],
      [-175, -189],
      [260, 252],
      [145, -393],
      [310, 195],
      [117, 740],
    ];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), M("#f4f1ea"));
      b.scale.set(1, 0.75, 1.5);
      b.position.y = 0.75;
      g.add(b);
      cyl(0.05, 0.08, 0.7, "#1b1b1b", 0, 0.85, 0.55, g, 5);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), M("#1b1b1b"));
      hd.position.set(0, 1.55, 0.65);
      g.add(hd);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.6, 4), M("#1b1b1b"));
      bk.rotation.x = 2.3;
      bk.position.set(0, 1.38, 0.95);
      g.add(bk);
      const h = homes[i % homes.length];
      const x = h[0] + (rnd() - 0.5) * 10,
        z = h[1] + (rnd() - 0.5) * 10;
      g.position.set(x, H(x, z), z);
      scene.add(g);
      ibis.push({ g, hx: h[0], hz: h[1], tx: x, tz: z, wait: rnd() * 3 });
    }
  }
  const ducks = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), M(i % 3 ? "#7a5c3e" : "#5a4632"));
    b.scale.set(1, 0.7, 1.5);
    g.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 5), M(i % 3 ? "#2f6b3a" : "#6b5236"));
    hd.position.set(0, 0.25, 0.38);
    g.add(hd);
    scene.add(g);
    ducks.push({
      g,
      i: 20 + rnd() * (RP.length - 40),
      d: rnd() < 0.5 ? -1 : 1,
      off: (rnd() - 0.5) * 6,
    });
  }
  const bats = [];
  {
    const ge = new THREE.BufferGeometry();
    ge.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [0, 0, 0.5, -1.1, 0, -0.1, 0, 0, -0.4, 0, 0, 0.5, 0, 0, -0.4, 1.1, 0, -0.1],
        3,
      ),
    );
    const bm = new THREE.MeshBasicMaterial({ color: "#1a1410", side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(ge, bm);
      m.visible = false;
      scene.add(m);
      bats.push({
        m,
        r: 15 + rnd() * 70,
        a: rnd() * TAU,
        w: (0.15 + rnd() * 0.25) * (rnd() < 0.5 ? -1 : 1),
        h: 14 + rnd() * 22,
        ph: rnd() * 9,
      });
    }
  }
  const stars = new THREE.Points(
    (() => {
      const g = new THREE.BufferGeometry(),
        v = [];
      for (let i = 0; i < 700; i++) {
        const a = rnd() * TAU,
          e = 0.08 + rnd() * 1.4,
          r = 700;
        v.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      return g;
    })(),
    new THREE.PointsMaterial({ color: "#fff", size: 2, sizeAttenuation: false, fog: false }),
  );
  stars.visible = false;
  scene.add(stars);

  /* ---------- ground query + collisions ---------- */
  function ground(x, z) {
    let y = H(x, z);
    for (const { x: a, z: b, u, v, w, l, a: h, b: k } of decks) {
      let t = ((x - a) * (u - a) + (z - b) * (v - b)) / (l * l);
      if (t >= 0 && t <= 1 && Math.abs((x - a) * (v - b) - (z - b) * (u - a)) < l * w * 0.52)
        y = Math.max(y, h + t * (k - h) + 0.14);
    }
    return y < -0.3 ? { y: -1.25, water: true } : { y, water: false };
  }

  function collide(p) {
    for (const s of solids) {
      if (s.r !== undefined) {
        const dx = p.x - s.x,
          dz = p.z - s.z,
          m = s.r + 0.45;
        if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
        const d = Math.hypot(dx, dz);
        if (d < m && d > 1e-4) {
          p.x = s.x + (dx / d) * m;
          p.z = s.z + (dz / d) * m;
        }
      } else {
        const m = 0.45;
        if (p.x > s.x0 - m && p.x < s.x1 + m && p.z > s.z0 - m && p.z < s.z1 + m) {
          const l = p.x - (s.x0 - m),
            r = s.x1 + m - p.x,
            t = p.z - (s.z0 - m),
            b = s.z1 + m - p.z,
            mn = Math.min(l, r, t, b);
          if (mn === l) p.x = s.x0 - m;
          else if (mn === r) p.x = s.x1 + m;
          else if (mn === t) p.z = s.z0 - m;
          else p.z = s.z1 + m;
        }
      }
    }
    p.x = Math.max(-530, Math.min(680, p.x));
    p.z = Math.max(-805, Math.min(985, p.z));
  }

  /* ---------- state ---------- */
  const p = { x: 261, z: 247, y: 2 };
  let yaw = PI / 2 - 0.27,
    pitch = 0.217,
    dist = 15,
    rot = -PI / 2,
    walk = 0,
    bike = false,
    night = false,
    started = false,
    near = null;
  const visited = new Set();
  try {
    JSON.parse(localStorage.getItem("ppark-stamps") || "[]").forEach((v) => LMid[v] && visited.add(v));
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem("ppark-stamps", JSON.stringify([...visited]));
    } catch (e) {}
  };

  /* ---------- minimap ---------- */
  const mini = $("mini"),
    MS = 124,
    dpr = Math.min(devicePixelRatio || 1, 1.25);
  mini.width = MS * dpr;
  mini.height = MS * dpr;
  const mx = mini.getContext("2d");
  const mp = (x, z) => [((x + 890) / 1920) * MS, ((z + 865) / 1920) * MS];
  const mbg = document.createElement("canvas");
  mbg.width = MS * dpr;
  mbg.height = MS * dpr;
  {
    const c = mbg.getContext("2d");
    c.scale(dpr, dpr);
    c.fillStyle = "#c3c5ad";
    c.fillRect(0, 0, MS, MS);
    function area(A, color, w) {
      trace(
        c,
        A.map((p) => mp(...p)),
      );
      if (w) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.stroke();
      } else {
        c.fillStyle = color;
        c.fill();
      }
    }
    D.park.forEach((a) => area(a, "#70a55b"));
    area(D.water[0], "#347f9c");
    area(D.creek, "#347f9c", 1.2);
    area(D.ring, "#374f40", 1.6);
    area(D.surfaces[4], "#ece9df");
    c.fillStyle = "#254630";
    c.font = "bold 12px system-ui";
    c.fillText("↑ N", 6, 16);
  }

  function drawMini() {
    mx.setTransform(1, 0, 0, 1, 0, 0);
    mx.drawImage(mbg, 0, 0);
    mx.scale(dpr, dpr);
    LM.forEach((l) => {
      const [a, b] = mp(l.x, l.z);
      mx.beginPath();
      mx.arc(a, b, 2.35, 0, TAU);
      mx.fillStyle = visited.has(l.id) ? "#ffc928" : "#ffffff";
      mx.fill();
      mx.lineWidth = 1;
      mx.strokeStyle = "#1f3d2a";
      mx.stroke();
    });
    const [a, b] = mp(p.x, p.z);
    mx.save();
    mx.translate(a, b);
    mx.rotate(-rot + PI);
    mx.beginPath();
    mx.moveTo(0, -6);
    mx.lineTo(4.5, 5);
    mx.lineTo(-4.5, 5);
    mx.closePath();
    mx.fillStyle = "#e23b3b";
    mx.fill();
    mx.strokeStyle = "#fff";
    mx.lineWidth = 1.5;
    mx.stroke();
    mx.restore();
  }

  /* ---------- UI ---------- */
  const card = $("card"),
    cardBody = $("cardBody");
  let cardFor = null;
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  function showCard(l, stamped, travel) {
    cardFor = l ? l.id : "done";
    cardBody.innerHTML = l
      ? `${stamped ? `<span class="tag">Stamp collected · ${visited.size}/12</span>` : ""}<h3>${esc(l.name)}</h3><p>${esc(l.fact)}</p>${travel ? `<button class="tv" id="tvBtn">Travel here</button>` : ""}`
      : `<span class="tag">Passport complete</span><h3>You've explored the whole park!</h3><p>All 12 stamps collected. Try the night mode and watch the flying-foxes over the river.</p>`;
    card.classList.add("on");
    const tb = $("tvBtn");
    if (tb)
      tb.onclick = () => {
        aerial(false);
        p.x = l.x + l.r * 0.72;
        p.z = l.z;
        if (l.id === "river") {
          p.x = 223;
          p.z = 98;
        }
        if (l.id === "ogh") {
          p.x = 240;
          p.z = 242;
        }
        collide(p);
        yaw = Math.atan2(p.x - l.x, p.z - l.z);
        rot = yaw + PI;
        p.y = ground(p.x, p.z).y;
        camera.position.set(p.x + 12 * Math.sin(yaw), p.y + 7, p.z + 12 * Math.cos(yaw));
        hideCard();
      };
  }
  function hideCard() {
    card.classList.remove("on");
    cardFor = null;
  }
  $("cardX").onclick = hideCard;
  let toastT;
  function toast(t) {
    const e = $("toast");
    e.textContent = t;
    e.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => e.classList.remove("on"), 2200);
  }
  function updateStamps() {
    $("sc").textContent = visited.size + "/12";
  }
  function renderPass() {
    $("plist").innerHTML = LM.map(
      (l) =>
        `<button class="st${visited.has(l.id) ? " got" : ""}" data-id="${l.id}">${visited.has(l.id) ? "✓ " : ""}${esc(l.name)}<i>${visited.has(l.id) ? "Collected" : "Not yet found"}</i></button>`,
    ).join("");
  }
  $("stampBtn").onclick = () => {
    renderPass();
    $("pass").classList.add("on");
  };
  $("passX").onclick = () => $("pass").classList.remove("on");
  $("plist").onclick = (e) => {
    const b = e.target.closest(".st");
    if (!b) return;
    const l = LMid[b.dataset.id];
    $("pass").classList.remove("on");
    showCard(l, false, visited.has(l.id));
  };
  function setBike(v) {
    bike = v;
    bikeG.visible = v;
    $("bikeBtn").setAttribute("aria-pressed", v);
  }
  function setNight(v) {
    night = v;
    const S = v ? NIGHT : DAY;
    scene.background.set(S.sky);
    if (scene.fog) scene.fog.color.set(S.sky);
    hemi.color.set(S.hemiS);
    hemi.groundColor.set(S.hemiG);
    hemi.intensity = S.hemi;
    sun.color.set(S.sun);
    sun.intensity = S.sunI;
    lampMat.color.set(v ? "#ffd27a" : "#8d939a");
    winMat.emissive.set(v ? "#ffb84d" : "#000000");
    stars.visible = v;
    bats.forEach((b) => (b.m.visible = v));
    $("nightBtn").setAttribute("aria-pressed", v);
  }
  $("bikeBtn").onclick = () => setBike(!bike);
  $("nightBtn").onclick = () => setNight(!night);

  /* ---------- input ---------- */
  const keys = {};
  addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (!e.repeat && e.code === "KeyB") setBike(!bike);
    if (!e.repeat && e.code === "KeyN") setNight(!night);
    if (e.code === "Escape") {
      hideCard();
      $("pass").classList.remove("on");
    }
  });
  addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });
  addEventListener("blur", () => {
    for (const k in keys) keys[k] = false;
  });
  let joy = null,
    look = null;
  const J = { x: 0, y: 0 };
  const joyB = $("joyB"),
    joyK = $("joyK");
  cv.addEventListener("pointerdown", (e) => {
    if (!fly && e.pointerType !== "mouse" && e.clientX < innerWidth * 0.45 && !joy) {
      joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
      joyB.style.display = "block";
      joyB.style.left = e.clientX + "px";
      joyB.style.top = e.clientY + "px";
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  cv.addEventListener("pointermove", (e) => {
    if (joy && e.pointerId === joy.id) {
      let dx = e.clientX - joy.x,
        dy = e.clientY - joy.y;
      const l = Math.hypot(dx, dy),
        m = 48;
      if (l > m) {
        dx *= m / l;
        dy *= m / l;
      }
      J.x = dx / m;
      J.y = -dy / m;
      joyK.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (look && e.pointerId === look.id) {
      if (fly) {
        ax = Math.max(-500, Math.min(630, ax - ((e.clientX - look.x) * span) / innerHeight));
        az = Math.max(-790, Math.min(950, az - (((e.clientY - look.y) * span) / innerHeight) * 1.075));
        look.x = e.clientX;
        look.y = e.clientY;
        return;
      }
      yaw -= (e.clientX - look.x) * 0.006;
      pitch = Math.max(first ? -1.3 : 0.06, Math.min(1.25, pitch + (e.clientY - look.y) * 0.004));
      look.x = e.clientX;
      look.y = e.clientY;
    }
  });
  const endP = (e) => {
    if (joy && e.pointerId === joy.id) {
      joy = null;
      J.x = J.y = 0;
      joyB.style.display = "none";
      joyK.style.transform = "";
    }
    if (look && e.pointerId === look.id) look = null;
  };
  cv.addEventListener("pointerup", endP);
  cv.addEventListener("pointercancel", endP);
  cv.addEventListener(
    "wheel",
    (e) => {
      if (fly) {
        zoom = Math.max(1, Math.min(22, zoom * Math.exp(-e.deltaY * 0.001)));
        e.preventDefault();
        return;
      }
      dist = Math.max(6, Math.min(40, dist + e.deltaY * 0.02));
      e.preventDefault();
    },
    { passive: false },
  );

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let T = 0;
  const cam = new THREE.Vector3();
  let lastWhere = "";
  function angLerp(a, b, k) {
    const d = ((b - a + PI * 3) % TAU) - PI;
    return a + d * k;
  }
  const stops = [
    // easting, southing, target, vertical camera angle
    [501, 312.2, 480, 307.5, -0.205],
    [379, 294.6, 244, 273, -0.03],
    [248, 232, 218, 238, -0.106],
    [222.65, 98, 115, 61, 0.02],
  ];
  let first = true,
    photoMode = false;
  function photo(on) {
    photoMode = on;
    document.body.classList.toggle("photo", on);
  }
  function jump(i) {
    aerial(false);
    hideCard();
    const [x, z, tx, tz, a] = stops[i];
    p.x = x;
    p.z = z;
    p.y = ground(x, z).y;
    yaw = Math.atan2(x - tx, z - tz);
    pitch = a;
    first = true;
    near = null;
    $("perspective").textContent = "3rd";
    document
      .querySelectorAll("#stops button")
      .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
  }
  Array.from($("stops").children).forEach((b, i) => (b.onclick = () => jump(i)));
  $("perspective").onclick = () => {
    first = !first;
    pitch = first ? 0 : 0.22;
    $("perspective").textContent = first ? "3rd" : "1st";
  };
  $("photo").onclick = () => {
    photo(true);
    toast("Tap or press H to return");
  };
  cv.addEventListener("click", () => photo(false));
  addEventListener("keydown", (e) => {
    if (e.code === "KeyH") photo(!photoMode);
    if (e.code === "Escape") photo(false);
  });

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    T += dt;
    let ix = J.x,
      iy = J.y;
    if (keys.KeyW || keys.ArrowUp) iy += 1;
    if (keys.KeyS || keys.ArrowDown) iy -= 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1;
    if (keys.KeyD || keys.ArrowRight) ix += 1;
    const il = Math.hypot(ix, iy);
    if (il > 1) {
      ix /= il;
      iy /= il;
    }
    const fx = -Math.sin(yaw),
      fz = -Math.cos(yaw),
      rx = Math.cos(yaw),
      rz = -Math.sin(yaw);
    const vx = fx * iy + rx * ix,
      vz = fz * iy + rz * ix,
      mag = Math.hypot(vx, vz);
    const g0 = ground(p.x, p.z);
    if (started && !fly && mag > 0.05) {
      const sp = (g0.water ? 1 : bike ? 5.6 : 1.65) * (keys.ShiftLeft || keys.ShiftRight ? 2.4 : 1);
      p.x += vx * sp * dt;
      p.z += vz * sp * dt;
      collide(p);
      rot = angLerp(rot, Math.atan2(vx, vz), Math.min(1, dt * 10));
      walk += dt * sp * 1.1 * mag;
    } else walk *= 0.9;
    const g = ground(p.x, p.z);
    p.y += (g.y - p.y) * Math.min(1, dt * 12);
    shade.position.set(p.x - 0.22, g.y + 0.09, p.z + 0.18);
    shade.scale.set(0.7, bike ? 1.45 : 1, 1);
    player.position.set(p.x, p.y + (bike && !g.water ? 0.35 : 0), p.z);
    player.rotation.y = rot;
    const sw = Math.sin(walk) * (mag > 0.05 && started ? 0.7 : 0);
    legs[0].rotation.x = bike ? -1.1 + Math.sin(walk) * 0.5 : sw;
    legs[1].rotation.x = bike ? -1.1 - Math.sin(walk) * 0.5 : -sw;
    arms[0].rotation.x = bike ? -1 : -sw;
    arms[1].rotation.x = bike ? -1 : sw;
    bikeG.visible = bike && !g.water;
    // camera
    const tx = p.x,
      ty = p.y + 2.2,
      tz = p.z;
    cam.set(
      tx + Math.sin(yaw) * Math.cos(pitch) * dist,
      ty + Math.sin(pitch) * dist,
      tz + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.updateMatrixWorld();
    const ch = H(cam.x, cam.z) + 1.2;
    if (cam.y < ch) cam.y = ch;
    camera.position.lerp(cam, Math.min(1, dt * 8));
    camera.lookAt(tx, ty, tz);
    player.visible = shade.visible = !first || fly;
    if (first) {
      camera.position.set(p.x, p.y + 1.65, p.z);
      camera.rotation.set(-pitch, yaw, 0, "YXZ");
    }
    camera.updateMatrixWorld();
    // runners
    const RD = paths[0].dense,
      RL = RD.length - 1;
    runners.forEach((r) => {
      r.s = (r.s + (r.v * dt) / 2) % RL;
      const i = Math.floor(r.s),
        f = r.s - i,
        a = RD[i],
        b = RD[(i + 1) % RL];
      const dx = b.x - a.x,
        dz = b.z - a.z,
        l = Math.hypot(dx, dz) || 1;
      const x = a.x + dx * f - (dz / l) * r.off,
        z = a.z + dz * f + (dx / l) * r.off;
      r.g.position.set(x, ground(x, z).y, z);
      r.g.rotation.y = Math.atan2(dx, dz);
      const s = Math.sin(T * r.v * 2.6 + r.off) * 0.8;
      r.lg[0].rotation.x = s;
      r.lg[1].rotation.x = -s;
    });
    // ibis wander
    ibis.forEach((b) => {
      const o = b.g.position;
      b.wait -= dt;
      if (b.wait <= 0) {
        const dx = b.tx - o.x,
          dz = b.tz - o.z,
          d = Math.hypot(dx, dz);
        if (d < 0.3) {
          b.tx = b.hx + (Math.random() - 0.5) * 14;
          b.tz = b.hz + (Math.random() - 0.5) * 14;
          b.wait = 1 + Math.random() * 4;
        } else {
          o.x += (dx / d) * dt * 1.1;
          o.z += (dz / d) * dt * 1.1;
          b.g.rotation.y = Math.atan2(dx, dz);
        }
      }
      const pd = Math.hypot(p.x - o.x, p.z - o.z);
      if (pd < 3.5) {
        b.tx = o.x + (o.x - p.x) * 3;
        b.tz = o.z + (o.z - p.z) * 3;
        b.wait = 0;
      }
      o.y = H(o.x, o.z) + Math.abs(Math.sin(T * 6 + b.hx)) * 0.05;
    });
    // ducks
    ducks.forEach((d) => {
      d.i += d.d * dt * 0.35;
      if (d.i < 10 || d.i > RP.length - 12) d.d *= -1;
      const i = Math.floor(d.i),
        a = RP[i],
        b = RP[i + 1],
        f = d.i - i,
        dx = b.x - a.x,
        dz = b.z - a.z,
        l = Math.hypot(dx, dz) || 1;
      d.g.position.set(
        a.x + dx * f - (dz / l) * d.off,
        -0.32 + Math.sin(T * 2 + d.off) * 0.03,
        a.z + dz * f + (dx / l) * d.off,
      );
      d.g.rotation.y = Math.atan2(dx * d.d, dz * d.d);
    });
    if (night)
      bats.forEach((b) => {
        b.a += b.w * dt;
        b.m.position.set(
          106 + Math.cos(b.a) * b.r,
          b.h + Math.sin(T + b.ph) * 2,
          -127 + Math.sin(b.a) * b.r * 0.7,
        );
        b.m.rotation.y = b.a + (b.w > 0 ? 0 : PI);
        b.m.scale.x = 0.35 + Math.abs(Math.sin(T * 7 + b.ph)) * 0.9;
      });
    water.position.y = -0.4 + Math.sin(T * 0.8) * 0.03;
    // labels
    labels.forEach((l) => {
      l.s.visible = false;
    });
    // landmarks
    let cur = null;
    for (const l of LM) {
      const d = Math.hypot(p.x - l.x, p.z - l.z);
      if (d < l.r) {
        cur = l;
        break;
      }
    }
    if (cur !== near) {
      near = cur;
      if (cur && started) {
        const first = !visited.has(cur.id);
        if (first) {
          visited.add(cur.id);
          save();
          updateStamps();
          toast("+ Stamp: " + cur.name);
        }
        if (first && !photoMode) showCard(cur, first, false);
        if (first && visited.size === 12) setTimeout(() => showCard(null), 6000);
      } else if (!cur && cardFor && cardFor !== "done" && LMid[cardFor] && !$("tvBtn")) hideCard();
    }
    const wh = fly
      ? "Drag to pan"
      : near
        ? near.name
        : g.water
          ? "Swimming in the river"
          : inPark(p.x, p.z)
            ? bike
              ? "Cycling"
              : "Parramatta Park"
            : "Outside the park";
    if (wh !== lastWhere) {
      $("where").textContent = wh;
      lastWhere = wh;
    }
    drawMini();
    const lens = view();
    scene.background.set(fly ? (night ? "#14242b" : "#d8decd") : night ? NIGHT.sky : DAY.sky);
    if (fly) {
      const used = [];
      for (const l of labels) {
        const pos = l.s.position.clone().project(bird),
          x = ((pos.x + 1) * innerWidth) / 2,
          y = ((1 - pos.y) * innerHeight) / 2;
        const w = (l.s.material.map.image.width / l.s.material.map.image.height) * 20;
        if (
          x < w / 2 ||
          x > innerWidth - w / 2 ||
          y < 45 ||
          y > innerHeight - 65 ||
          (x > innerWidth - 150 && y < 170) ||
          (x < 200 && y < 112) ||
          used.some((q) => Math.abs(x - q.x) < (q.w + w) / 2 + 5 && Math.abs(y - q.y) < 24)
        )
          continue;
        used.push({ x, y, w });
        l.s.visible = true;
        l.s.scale.set((w * span) / innerHeight, (20 * span) / innerHeight, 1);
      }
    }
    nature.update(lens, fly, night, T);
    renderer.render(scene, lens);
    if (fly)
      for (const l of labels) {
        const m = l.s.material.map.image;
        l.s.scale.set(m.width * 0.05, m.height * 0.05, 1);
        l.last = 1;
      }
    requestAnimationFrame(tick);
  }

  function begin() {
    started = true;
    $("intro").style.display = "none";
  }
  $("go").onclick = begin;

  function start(d) {
    d = d || {};
    if (typeof d.x === "number") {
      p.x = d.x;
      p.z = d.z;
      yaw = d.yaw ?? yaw;
      rot = d.rot ?? rot;
    }
    (d.visited || []).forEach((v) => LMid[v] && visited.add(v));
    if (d.night) setNight(true);
    if (d.bike) setBike(true);
    p.y = ground(p.x, p.z).y;
    camera.position.set(p.x + 14, p.y + 7, p.z + 4);
    updateStamps();
    const ready = () => {
      const b = $("go");
      b.disabled = false;
      b.textContent = "Enter the park";
      if (d.started) begin();
    };
    ready();
    jump(startView);
    begin();
    tick();
  }
  start({});
}

// Jeepney City: the town. A grid of streets (keep right, two lanes) between city blocks.
// Builds meshes into a THREE.Scene and exposes the layout for driving, collisions and the mini-map.
window.WORLD = (() => {
  const camPoles = [];   // thin poles the chase camera must not pass through: { x, z }
  const N = 6;                 // blocks per side
  const BLOCK = 56;            // block size (sidewalk included)
  const ROAD = 14;             // road width: two 7 m lanes
  const CELL = BLOCK + ROAD;
  const SIZE = N * CELL + ROAD;          // whole town, edge road to edge road
  const HALF = SIZE / 2;
  const roadC = i => -HALF + ROAD / 2 + i * CELL;            // centre line of road i (0..N)
  const blockC = i => -HALF + ROAD + BLOCK / 2 + i * CELL;   // centre of block i (0..N-1)

  // rand with a fixed seed so the town is the same every visit
  let seed = 20261207;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const pick = a => a[Math.floor(rnd(0, a.length))];

  const blocks = [];   // { x, z, kind } solid areas (the jeep can't drive onto them)
  const SPECIAL = { '2,2': 'plaza', '4,1': 'court', '1,4': 'palengke', '3,4': 'church', '4,2': 'school' };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) blocks.push({ i, j, x: blockC(i), z: blockC(j), kind: SPECIAL[`${i},${j}`] || 'houses' });

  // is (x, z) on a road? (anything inside the town that isn't a block)
  const inBlock = (x, z, pad = 0) => {
    const h = BLOCK / 2 + pad;
    for (const b of blocks) if (Math.abs(x - b.x) < h && Math.abs(z - b.z) < h) return b;
    return null;
  };
  // Probinsya (full edition): a highway east out of town on road row 3, a coast road back on row 5, joined at column 20
  const PROV = { xe: -HALF + ROAD / 2 + 20 * CELL, za: -HALF + ROAD / 2 + 3 * CELL, zb: -HALF + ROAD / 2 + 5 * CELL };
  const extraRoads = [
    { x0: HALF - 1, x1: PROV.xe + ROAD / 2, z0: PROV.za - ROAD / 2, z1: PROV.za + ROAD / 2 },
    { x0: HALF - 1, x1: PROV.xe + ROAD / 2, z0: PROV.zb - ROAD / 2, z1: PROV.zb + ROAD / 2 },
    { x0: PROV.xe - ROAD / 2, x1: PROV.xe + ROAD / 2, z0: PROV.za - ROAD / 2, z1: PROV.zb + ROAD / 2 },
  ];
  const inExtra = (x, z) => extraRoads.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const onRoad = (x, z) => (Math.abs(x) < HALF && Math.abs(z) < HALF && !inBlock(x, z)) || inExtra(x, z);

  // ---------- jeepney routes: loops through road intersections (i, j), driven in this order ----------
  const LANE = ROAD / 4;   // keep right: the curb lane centre is 3.5 m right of the road centre line
  const rightOf = (dx, dz) => ({ x: -dz, z: dx });
  const LANDMARK = { plaza: 'Plaza', court: 'Basketbolan', palengke: 'Palengke', church: 'Simbahan', school: 'Paaralan' };
  function makeRoute(name, sign, IJ, cost, extra = {}) {
    const route = IJ.map(([i, j]) => ({ x: roadC(i), z: roadC(j) }));
    const segs = route.map((a, k) => {
      const b = route[(k + 1) % route.length], len = Math.hypot(b.x - a.x, b.z - a.z);
      return { a, b, len, dx: (b.x - a.x) / len, dz: (b.z - a.z) / len };
    });
    let acc = 0; for (const sg of segs) { sg.s0 = acc; acc += sg.len; }
    // loading/unloading zones: one in the middle of every other block along the route
    const zones = [];
    for (const sg of segs) {
      const cells = Math.round(sg.len / CELL), z0 = zones.length;
      for (let c = 0; c < cells; c++) {
        // shortcut: the first two routes test zones.length (it grows in this loop), so they get a zone on every block; the balance was tuned on that, so only newer routes use every other block
        if (extra.sparse ? (z0 + c) % 2 : (zones.length + c) % 2) continue;
        const t = (c + 0.5) * CELL, r = rightOf(sg.dx, sg.dz);
        const cx = sg.a.x + sg.dx * t, cz = sg.a.z + sg.dz * t;
        const curb = { x: cx + r.x * (ROAD / 2 + 1.5), z: cz + r.z * (ROAD / 2 + 1.5) };
        const lm = blocks.find(bk => LANDMARK[bk.kind] && Math.abs(bk.x - curb.x) < BLOCK / 2 + 2 && Math.abs(bk.z - curb.z) < BLOCK / 2 + 2);
        const mark = (extra.marks || []).find(q => Math.hypot(q.x - curb.x, q.z - curb.z) < q.r);
        zones.push({ s: sg.s0 + t, dx: sg.dx, dz: sg.dz,
          lane: { x: cx + r.x * LANE, z: cz + r.z * LANE },   // where the jeep stops
          curb,                                                // where people wait
          face: Math.atan2(-r.x, -r.z),                        // people face the road
          landmark: mark ? mark.name : lm ? LANDMARK[lm.kind] : null });
      }
    }
    return { name, sign, cost, route, segs, LEN: acc, zones, fareK: 1, ...extra };
  }
  const ROUTES = [
    makeRoute('Bayan Loop', 'BAYAN', [[1, 1], [5, 1], [5, 5], [2, 5], [2, 3], [1, 3]], 0),
    makeRoute('Plaza–Palengke', 'PALENGKE', [[0, 2], [3, 2], [3, 5], [0, 5]], 1500),
    // full edition: the ring road round the whole town; long trips, so fares are 60% higher (1.3 earned less than Plaza–Palengke)
    makeRoute('Terminal Express', 'TERMINAL', [[0, 0], [6, 0], [6, 6], [0, 6]], 3000, { fareK: 1.6, full: true, sparse: true }),
    // full edition: out of town on the highway, through the rice fields to the barangay and its terminal, back along the coast (2.7 km)
    makeRoute('Bayan–Probinsya', 'PROBINSYA', [[3, 3], [3, 5], [20, 5], [20, 3]], 5000, { fareK: 1.8, full: true, sparse: true, noRivals: true,
      marks: [{ x: 1060, z: PROV.za, r: 55, name: 'Airport' }, { x: 1150, z: PROV.zb, r: 55, name: 'Hotel Dalampasigan' }, { x: 1000, z: PROV.zb, r: 140, name: 'Barangay San Isidro' }, { x: 600, z: PROV.za, r: 260, name: 'Palayan' }, { x: 950, z: PROV.zb, r: 260, name: 'Dalampasigan' }, { x: PROV.xe, z: (PROV.za + PROV.zb) / 2, r: 90, name: 'Terminal' }, { x: 1050, z: PROV.za, r: 130, name: 'Barangay San Isidro' }] }),
  ];
  let cur = ROUTES[0];
  // nearest point on the active route's centre line: { d (metres off the line), s (distance along the loop), seg }
  function routeNear(x, z) {
    let best = { d: Infinity, s: 0, seg: cur.segs[0] };
    for (const sg of cur.segs) {
      const t = Math.max(0, Math.min(sg.len, (x - sg.a.x) * sg.dx + (z - sg.a.z) * sg.dz));
      const px = sg.a.x + sg.dx * t, pz = sg.a.z + sg.dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, s: sg.s0 + t, seg: sg };
    }
    return best;
  }
  const routePoint = s => {   // point on the curb lane at distance s along the loop
    s = ((s % cur.LEN) + cur.LEN) % cur.LEN;
    for (const sg of cur.segs) if (s <= sg.s0 + sg.len) { const t = s - sg.s0, r = rightOf(sg.dx, sg.dz); return { x: sg.a.x + sg.dx * t + r.x * LANE, z: sg.a.z + sg.dz * t + r.z * LANE, seg: sg }; }
  };
  const ahead = (from, to) => ((to - from) % cur.LEN + cur.LEN) % cur.LEN;   // route distance from s=from forward to s=to

  // the stretch of road beside the school (kept clear of the gas station); there are no speed limits anywhere
  const school = blocks.find(b => b.kind === 'school');
  const inSchoolZone = (x, z) => Math.abs(x - school.x) < BLOCK / 2 + ROAD + 2 && Math.abs(z - school.z) < BLOCK / 2 + 4;

  // one-way streets (off the route): road `index` along `axis` ('x' = runs east-west, 'z' = runs north-south), allowed direction `dir`
  const ONE_WAY = [{ axis: 'z', index: 3, dir: 1 }, { axis: 'z', index: 4, dir: -1 }, { axis: 'x', index: 4, dir: 1 }];
  function oneWayAt(x, z) {   // the one-way rule for a point on a road strip (not in an intersection), or null
    if (isCrossing(x, z)) return null;
    for (const o of ONE_WAY) {
      const c = roadC(o.index), across = o.axis === 'z' ? x : z;
      if (Math.abs(across - c) < ROAD / 2) return o;
    }
    return null;
  }

  // traffic lights at every intersection any route passes through
  const lights = [];
  const addLight = (x, z) => { if (Math.abs(x) > HALF || Math.abs(z) > HALF) return; if (!lights.some(L => Math.hypot(L.x - x, L.z - z) < 1)) lights.push({ x: roadC(Math.round((x + HALF - ROAD / 2) / CELL)), z: roadC(Math.round((z + HALF - ROAD / 2) / CELL)) }); };
  for (const R of ROUTES) for (const sg of R.segs) {
    const n = Math.round(sg.len / CELL);
    for (let c = 0; c < n; c++) addLight(sg.a.x + sg.dx * c * CELL, sg.a.z + sg.dz * c * CELL);
  }
  lights.forEach((L, k) => { L.off = (k * 7.3) % 22; });
  // each light: north-south traffic gets 9 s green, 2 s yellow, then 11 s red while east-west has its turn
  const CYCLE = 22;
  function lightState(L, t, axis) {
    if (api.lightsOut) return 'off';   // brownout day
    const p = ((t + L.off) % CYCLE + (axis === 'x' ? CYCLE / 2 : 0)) % CYCLE;
    return p < 9 ? 'green' : p < 11 ? 'yellow' : 'red';
  }
  const lightAt = (x, z) => lights.find(L => Math.abs(x - L.x) < ROAD / 2 && Math.abs(z - L.z) < ROAD / 2) || null;

  // traffic enforcers: stand on a corner; they catch speeding and counterflow near them
  const enforcers = [
    { x: roadC(5) - ROAD / 2 - 2, z: roadC(1) + ROAD / 2 + 2 },
    { x: roadC(5) - ROAD / 2 - 2, z: school.z + 6 },
    { x: roadC(2) + ROAD / 2 + 2, z: roadC(5) - ROAD / 2 - 2 },
    { x: roadC(1) + ROAD / 2 + 2, z: roadC(3) + ROAD / 2 + 2 },
    { x: roadC(3) + ROAD / 2 + 2, z: blockC(2) },
  ];

  // ---------- looks shared by every module: soft contact shadows and ground textures ----------
  let shadowMat = null;
  function softShadow(w, l, round = false) {   // a dark, blurry patch on the ground (cheap stand-in for real shadows)
    if (!shadowMat) {
      const mk = rnd => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
        if (rnd) { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
        else for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i * 3, i * 3, 128 - i * 6, 128 - i * 6); }
        return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };
      shadowMat = { box: mk(false), round: mk(true) };
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), round ? shadowMat.round : shadowMat.box); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.userData.soft = true; return m;
  }
  const surfTex = (base, draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256); draw(g);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t; };
  const speckle = (g, n, cols, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * 256, Math.random() * 256, size, size); } };

  // static scenery is built into a scratch group, then merged into one mesh per material (thousands of draw calls -> ~100)
  function mergeStatic(root, scene) {
    root.updateMatrixWorld(true);
    const buckets = new Map(), v = new THREE.Vector3(), nn = new THREE.Vector3(), keep = [];
    root.traverse(o => {
      if (o.isInstancedMesh || o.isLine || o.isPoints) { keep.push(o); return; }
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, m = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(m);
      const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: pos.count, materialIndex: -1 }];
      for (const gr of groups) {
        const mat = gr.materialIndex < 0 ? o.material : o.material[gr.materialIndex];
        let b = buckets.get(mat); if (!b) buckets.set(mat, b = { p: [], n: [], u: [] });
        for (let i = gr.start; i < gr.start + gr.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z);
          nn.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); b.n.push(nn.x, nn.y, nn.z);
          b.u.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
        }
      }
    });
    for (const [mat, b] of buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; scene.add(mesh);
    }
    for (const o of keep) { o.parent.updateMatrixWorld(true); o.applyMatrix4(o.parent.matrixWorld); scene.add(o); }
  }

  function build(realScene) {
    let scene = new THREE.Group();
    const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
    const M = {
      grass: mat(0x7cb35a), road: mat(0x4a4a4f), walk: mat(0xc9c2b2), curb: mat(0xe8e2d0), line: mat(0xf2f2f2), yellow: mat(0xf2c230),
      trunk: mat(0x7a5230), leaf: mat(0x4f9a45), palm: mat(0x5fae4a), roof: mat(0x8a4b2f), tin: mat(0x9aa3a8), court: mat(0xd88b4a), white: mat(0xffffff),
      win: mat(0x2c3e50), door: mat(0x6b4a2b), church: mat(0xf1e6cf), stall: mat(0xe2574c),
    };
    const WALLS = [0xf4d9a6, 0xe8b4b8, 0xb8d8e8, 0xc8e6c9, 0xfff1b8, 0xe0c8f0, 0xf5c28a, 0xd7ccc8, 0xffffff].map(c => mat(c));

    // ground + the road surface under the whole town
    // textured surfaces: asphalt, concrete sidewalk tiles, grass
    const asphalt = surfTex('#4b4b50', g => { speckle(g, 4000, ['#4f4f54', '#47474c', '#535358', '#444449'], 2);
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,0.04)'; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 30, 10 + Math.random() * 20, Math.random() * 3, 0, 7); g.fill(); } }, SIZE / 12);
    M.road.map = asphalt; M.road.color.setHex(0xffffff);
    const concrete = surfTex('#cbc4b4', g => { speckle(g, 2500, ['#d6cfbf', '#bdb6a6', '#c4bdad'], 2); g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }, BLOCK / 6);
    M.walk.map = concrete; M.walk.color.setHex(0xffffff);
    const grassTex = rep => surfTex('#79b158', g => { speckle(g, 6000, ['#6aa24b', '#88c066', '#5f9443', '#93c972'], 3); }, rep);
    M.grass.map = grassTex(BLOCK / 8); M.grass.color.setHex(0xffffff);
    const groundMat = new THREE.MeshLambertMaterial({ map: grassTex(SIZE * 3 / 10) });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 3, SIZE * 3), groundMat);
    // photo textures (Poly Haven, CC0, assets/tex): swapped in once loaded; the painted canvases stay if they can't load
    const photo = (file, mat, rep) => new THREE.TextureLoader().load((window.TEX && window.TEX[file]) || 'assets/tex/' + file, t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
      mat.map = t; mat.needsUpdate = true;
      if (file === 'grass.jpg') mat.color.setHex(0x9fd27a);   // the photo is a dry field: tropical green
    });
    photo('asphalt.jpg', M.road, SIZE / 9); photo('concrete.jpg', M.walk, BLOCK / 4); photo('grass.jpg', M.grass, BLOCK / 9); photo('grass.jpg', groundMat, SIZE * 3 / 9);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), M.road);
    road.rotation.x = -Math.PI / 2; road.position.y = 0; scene.add(road);

    // lane markings: dashed white centre lines, instanced
    const dashG = new THREE.BoxGeometry(3, 0.02, 0.25);
    const dashes = [];
    for (let i = 0; i <= N; i++) for (let s = -HALF; s < HALF; s += 7) dashes.push([roadC(i), s + 1.5, Math.PI / 2], [s + 1.5, roadC(i), 0]);
    const dashOK = dashes.filter(([x, z]) => !isCrossing(x, z));
    const dm = new THREE.InstancedMesh(dashG, M.line, dashOK.length), o = new THREE.Object3D();
    dashOK.forEach(([x, z, r], k) => { o.position.set(x, 0.02, z); o.rotation.set(0, r, 0); o.updateMatrix(); dm.setMatrixAt(k, o.matrix); });
    scene.add(dm);

    // sidewalk slabs (one per block) with a curb edge
    const slabG = new THREE.BoxGeometry(BLOCK, 0.3, BLOCK);
    for (const b of blocks) {
      const s = new THREE.Mesh(slabG, b.kind === 'plaza' || b.kind === 'court' ? M.walk : M.walk); s.position.set(b.x, 0.15, b.z); scene.add(s);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(BLOCK - 8, 0.32, BLOCK - 8), b.kind === 'court' ? M.court : b.kind === 'plaza' ? M.curb : M.grass);
      inner.position.set(b.x, 0.16, b.z); scene.add(inner);
    }

    // ---------- Filipino street buildings: painted hollow-block ground floor, overhanging upper floor, yero roof, grilled windows ----------
    const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    const PAINT = ['#f4d9a6', '#e8b4b8', '#b8d8e8', '#c8e6c9', '#fff1b8', '#e0c8f0', '#f5c28a', '#d7ccc8', '#f7f3ea', '#bfc5c9', '#9fd3c7', '#f2a65a'];
    const SHOPNAMES = ['SARI-SARI STORE', 'TINDAHAN NI ALING NENA', 'CARINDERIA', 'VULCANIZING 24 HRS', 'LUGAWAN', 'BEAUTY SALON', 'HARDWARE', 'WATER REFILLING',
      'BIGASAN', 'PANCITERIA', 'LOAD DITO', 'BARBERYA', 'TAILORING', 'BOTIKA', 'UKAY-UKAY', 'LECHON MANOK', 'KAKANIN', 'PHOTOCOPY', 'COMPUTER SHOP', 'BAKERY'];
    const grill = (g, x, y, w, h) => {   // window with burglar bars (rejas)
      g.fillStyle = '#2c3e50'; g.fillRect(x, y, w, h); g.fillStyle = '#5d7a8c'; g.fillRect(x + 3, y + 3, w / 2 - 4, h - 6);
      g.strokeStyle = '#f4f4f4'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
      for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + k * w / 6, y); g.lineTo(x + k * w / 6, y + h); g.stroke(); }
      g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
      g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 5, 0, 7); g.stroke();
    };
    const tarp = (g, text, y, h) => {   // printed tarpaulin sign
      const bg = pick(['#ffd400', '#e53935', '#1e5eb3', '#ffffff', '#2e9d48']), fg = bg === '#ffd400' || bg === '#ffffff' ? '#c62828' : '#ffffff';
      g.fillStyle = bg; g.fillRect(8, y, 240, h); g.fillStyle = fg; g.font = `900 ${Math.round(h * 0.55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 128, y + h / 2 + 1, 228); g.fillStyle = '#0003'; g.fillRect(8, y + h - 3, 240, 3);
    };
    const wallFill = (g, w, h, paint, blocks) => {
      g.fillStyle = paint; g.fillRect(0, 0, w, h);
      if (blocks) { g.strokeStyle = '#0001'; g.lineWidth = 1; for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 * 12; x < w; x += 24) g.strokeRect(x, y, 24, 10); }   // hollow blocks showing through the paint
    };
    // ground floors: every sign gets a front that sells what the sign says; plain houses have no sign
    const OPEN = (g) => { g.fillStyle = '#2b2118'; g.fillRect(30, 44, 196, 68); };   // open shopfront
    const shutterTop = (g) => { g.fillStyle = '#9aa3a8'; g.fillRect(30, 44, 196, 16); g.strokeStyle = '#7b848a'; g.lineWidth = 1; for (let y = 47; y < 60; y += 4) { g.beginPath(); g.moveTo(30, y); g.lineTo(226, y); g.stroke(); } };
    const sariWindow = (g, colours) => {   // grilled serving window full of goods + side door
      g.fillStyle = '#3b2a1e'; g.fillRect(24, 46, 130, 54);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) { g.fillStyle = pick(colours); g.fillRect(28 + c * 12.5, 50 + r * 16, 9, 11); }
      g.strokeStyle = '#ddd'; g.lineWidth = 2; for (let x = 24; x <= 154; x += 10) { g.beginPath(); g.moveTo(x, 46); g.lineTo(x, 100); g.stroke(); }
      g.fillStyle = '#8d6e63'; g.fillRect(20, 98, 138, 6);
      g.fillStyle = '#6b4a2b'; g.fillRect(180, 44, 46, 68); g.fillStyle = '#d7b98e'; g.fillRect(218, 76, 4, 4);
    };
    const circle = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const FRONTS = {
      'SARI-SARI STORE': g => sariWindow(g, ['#e53935', '#ffd400', '#1e88e5', '#43a047', '#ff8f00', '#f06292']),
      'TINDAHAN NI ALING NENA': g => sariWindow(g, ['#e53935', '#ffd400', '#1e88e5', '#43a047', '#ff8f00']),
      'LOAD DITO': g => { sariWindow(g, ['#e53935', '#ffd400', '#1e88e5']); g.fillStyle = '#fff'; g.fillRect(40, 58, 90, 22); g.fillStyle = '#1565c0'; g.font = '900 16px sans-serif'; g.textAlign = 'center'; g.fillText('📱 LOAD', 85, 74); },
      'BAKERY': g => { sariWindow(g, ['#d7a35a', '#c68642', '#e8c27a']); },   // pandesal trays in the window
      'KAKANIN': g => { sariWindow(g, ['#7b3fa0', '#f0e6c8', '#4caf50', '#ffffff']); },   // ube, puto, pichi-pichi
      'CARINDERIA': g => carinderia(g), 'LUGAWAN': g => carinderia(g), 'PANCITERIA': g => carinderia(g),
      'LECHON MANOK': g => { OPEN(g); g.fillStyle = '#555'; g.fillRect(60, 56, 120, 44); g.fillStyle = '#ff7043'; g.fillRect(64, 60, 112, 36);
        for (let k = 0; k < 4; k++) circle(g, 80 + k * 27, 78, 10, '#a0522d'); g.fillStyle = '#ccc'; g.fillRect(60, 77, 120, 2); },
      'HARDWARE': g => { OPEN(g); shutterTop(g); for (let k = 0; k < 7; k++) { g.fillStyle = '#9e9e9e'; g.fillRect(40 + k * 7, 64, 4, 46); }   // pipes, paint cans, a wheelbarrow
        for (let k = 0; k < 5; k++) { g.fillStyle = pick(['#c62828', '#1565c0', '#fbc02d', '#fff']); g.fillRect(110 + k * 18, 92, 14, 18); } g.fillStyle = '#2e7d32'; g.fillRect(200, 88, 22, 14); },
      'VULCANIZING 24 HRS': g => { OPEN(g); shutterTop(g); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) { circle(g, 60 + k * 34, 98 - r * 15, 14, '#1b1b1b'); circle(g, 60 + k * 34, 98 - r * 15, 6, '#555'); }
        g.fillStyle = '#e53935'; g.fillRect(180, 70, 24, 40); g.fillStyle = '#ffeb3b'; g.font = '900 11px sans-serif'; g.fillText('AIR', 183, 92); },
      'BIGASAN': g => { OPEN(g); shutterTop(g); for (let k = 0; k < 6; k++) { g.fillStyle = '#efe6d2'; g.fillRect(38 + k * 31, 74, 26, 36); g.fillStyle = '#f5f5f5'; g.fillRect(40 + k * 31, 70, 22, 8);
        g.fillStyle = '#c62828'; g.font = '900 9px sans-serif'; g.fillText('₱' + (48 + k * 4), 41 + k * 31, 94); } },
      'UKAY-UKAY': g => { OPEN(g); g.fillStyle = '#999'; g.fillRect(34, 52, 188, 3); for (let k = 0; k < 11; k++) { g.fillStyle = pick(['#e91e63', '#3f51b5', '#ffeb3b', '#4caf50', '#ff9800', '#9c27b0', '#fff']); g.fillRect(38 + k * 17, 55, 13, 34); } },
      'WATER REFILLING': g => { OPEN(g); shutterTop(g); for (let k = 0; k < 7; k++) for (let r = 0; r < 2; r++) { g.fillStyle = '#4fc3f7'; g.fillRect(40 + k * 25, 72 + r * 20, 18, 18); g.fillStyle = '#0288d1'; g.fillRect(46 + k * 25, 68 + r * 20, 6, 5); } },
      'BOTIKA': g => { g.fillStyle = '#e8f5e9'; g.fillRect(30, 44, 196, 68); for (let r = 0; r < 3; r++) { g.fillStyle = '#bdbdbd'; g.fillRect(36, 60 + r * 18, 140, 2); for (let c = 0; c < 12; c++) { g.fillStyle = pick(['#fff', '#e53935', '#1e88e5', '#fdd835']); g.fillRect(38 + c * 11.5, 51 + r * 18, 8, 9); } }
        g.fillStyle = '#2e7d32'; g.fillRect(194, 58, 8, 26); g.fillRect(185, 67, 26, 8); },
      'COMPUTER SHOP': g => { OPEN(g); for (let k = 0; k < 5; k++) { g.fillStyle = '#222'; g.fillRect(40 + k * 37, 64, 30, 22); g.fillStyle = '#4fc3f7'; g.fillRect(43 + k * 37, 67, 24, 16); g.fillStyle = '#555'; g.fillRect(36 + k * 37, 90, 36, 6); } },
      'PHOTOCOPY': g => { OPEN(g); shutterTop(g); g.fillStyle = '#e0e0e0'; g.fillRect(60, 72, 50, 38); g.fillStyle = '#9e9e9e'; g.fillRect(60, 72, 50, 8); g.fillStyle = '#fff'; g.fillRect(140, 70, 60, 40);
        g.fillStyle = '#1565c0'; g.font = '900 12px sans-serif'; g.fillText('₱2/page', 146, 94); },
      'BEAUTY SALON': g => glassFront(g, '#f8bbd0', true), 'BARBERYA': g => glassFront(g, '#cfd8dc', false),
      'TAILORING': g => { glassFront(g, '#fff3e0', false, true); },
    };
    function carinderia(g) {   // a counter of pots (kaldero) and a bench
      OPEN(g); g.fillStyle = '#d7ccc8'; g.fillRect(36, 82, 184, 8); g.fillStyle = '#8d6e63'; g.fillRect(36, 90, 184, 22);
      for (let k = 0; k < 6; k++) { g.fillStyle = '#b0bec5'; g.fillRect(44 + k * 29, 68, 24, 15); g.fillStyle = pick(['#6d4c41', '#ff7043', '#ffca28', '#8d6e63', '#43a047']); g.fillRect(46 + k * 29, 68, 20, 4); }
    }
    function glassFront(g, tint, pinkChair, mannequin) {   // glass door + window, with a barber pole or a mannequin
      g.fillStyle = tint; g.fillRect(30, 44, 196, 68); g.strokeStyle = '#eee'; g.lineWidth = 3; g.strokeRect(30, 44, 196, 68); g.beginPath(); g.moveTo(150, 44); g.lineTo(150, 112); g.stroke();
      g.fillStyle = '#90a4ae'; g.fillRect(50, 54, 40, 28); g.fillStyle = pinkChair ? '#ec407a' : '#37474f'; g.fillRect(56, 86, 28, 20);
      if (mannequin) { circle(g, 120, 62, 7, '#d7b98e'); g.fillStyle = '#7e57c2'; g.fillRect(110, 70, 20, 30); }
      if (!pinkChair && !mannequin) for (let y = 46; y < 108; y += 8) { g.fillStyle = (y / 8) % 2 ? '#e53935' : '#fff'; g.fillRect(208, y, 10, 4); g.fillStyle = '#1e88e5'; g.fillRect(208, y + 4, 10, 2); }   // barber pole
    }
    const GROUND = [];
    for (const name of SHOPNAMES) {
      const paint = pick(PAINT);
      GROUND.push({ paint, sign: true, tex: canvasTex(256, 112, (g, w, h) => { wallFill(g, w, h, paint, true); FRONTS[name](g); tarp(g, name, 6, 32); }) });
    }
    for (let k = 0; k < 8; k++) {   // plain houses: door, grilled window, a potted plant
      const paint = pick(PAINT);
      GROUND.push({ paint, sign: false, tex: canvasTex(256, 112, (g, w, h) => {
        wallFill(g, w, h, paint, true);
        g.fillStyle = '#6b4a2b'; g.fillRect(30, 40, 42, 72); g.fillStyle = '#d7b98e'; g.fillRect(64, 76, 4, 4);
        grill(g, 110, 44, 96, 44);
        g.fillStyle = '#4f9a45'; g.beginPath(); g.arc(224, 96, 12, 0, 7); g.fill(); g.fillStyle = '#a1572f'; g.fillRect(216, 100, 16, 12);
      }) });
    }
    // upper floors: two grilled windows, sometimes capiz-style sliding windows
    const UPPER = [];
    for (let k = 0; k < 10; k++) {
      const paint = pick(PAINT), capiz = k % 3 === 0;
      UPPER.push({ paint, tex: canvasTex(256, 112, (g, w, h) => {
        wallFill(g, w, h, paint, false);
        for (const x of [26, 142]) {
          if (capiz) { g.fillStyle = '#6b4a2b'; g.fillRect(x - 4, 22, 96, 64); g.fillStyle = '#f3ead2'; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) g.fillRect(x + c * 14.6, 26 + r * 14.5, 12, 12); }
          else grill(g, x, 24, 88, 58);
        }
        g.fillStyle = '#0002'; g.fillRect(0, h - 6, w, 6);
      }) });
    }
    // corrugated yero roofing: galvanised, rusty or painted
    const yero = ['#9aa3a8', '#a0522d', '#8b6b52', '#2e7d32', '#c62828', '#1565c0'].map(col => {
      const t = canvasTex(64, 64, (g) => { g.fillStyle = col; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#ffffff22'; g.fillRect(x, 0, 3, 64); g.fillStyle = '#00000026'; g.fillRect(x + 5, 0, 2, 64); }
        if (col === '#9aa3a8') { g.fillStyle = '#8b4a2b55'; for (let k = 0; k < 6; k++) g.fillRect(rnd(0, 56), rnd(0, 56), rnd(4, 12), rnd(3, 8)); } });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1);
      return mat(0xffffff, { map: t });
    });
    const sideMat = {}; const side = paint => sideMat[paint] || (sideMat[paint] = mat(new THREE.Color(paint).getHex()));
    const faceMat = new Map(); const front = (f, paint) => { if (!faceMat.has(f.tex)) faceMat.set(f.tex, mat(0xffffff, { map: f.tex })); return faceMat.get(f.tex); };
    const tankM = mat(0x1f6fb8), unitG = new THREE.BoxGeometry(1, 1, 1), cemM = mat(0xd9d4ca), railM = mat(0x37474f), acM = mat(0xeeeeea), pipeM = mat(0x8d9499);
    const part = (g, geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.x = rx; g.add(o); return o; };
    const pipeG = new THREE.CylinderGeometry(0.07, 0.07, 1, 6);
    // box with its +z face showing `frontMat` (Box material order: +x, -x, +y, -y, +z, -z)
    const facadeBox = (w, h, d, frontMat, sideM) => { const m = new THREE.Mesh(unitG, [sideM, sideM, sideM, sideM, frontMat, sideM]); m.scale.set(w, h, d); return m; };

    // a Filipino street building facing the street at (x, z) looking along angle `face`
    function shop(x, z, face, w, d, h) {
      const g = new THREE.Group(), GH = 3.4;
      const gf = pick(GROUND), body = facadeBox(w, GH, d, front(gf), side(gf.paint)); body.position.y = GH / 2 + 0.3; g.add(body);
      let top = GH + 0.3;
      for (const s of [-1, 1]) part(g, unitG, cemM, s * (w / 2 - 0.15), top / 2, d / 2 + 0.05, 0.4, top, 0.4);   // concrete corner columns
      let fz = d / 2;   // the front face of the top floor
      if (h > 5.2) {   // upper floors overhang the sidewalk side by 0.8 m
        const uf = pick(UPPER), floors = h > 8.8 ? 2 : 1, uh = (h - GH) / floors;
        for (let f = 0; f < floors; f++) {
          part(g, unitG, cemM, 0, top + 0.1, 0.4, w + 0.2, 0.22, d + 1.0);   // floor slab edge between storeys
          const up = facadeBox(w, uh, d + 0.8, front(f ? pick(UPPER) : uf), side(uf.paint)); up.position.set(0, top + uh / 2, 0.4); g.add(up);
          fz = d / 2 + 0.8;
          if (rnd() < 0.45) {   // balcony: slab, railing and posts
            const bw = w * rnd(0.45, 0.7), bz = fz + 0.55;
            part(g, unitG, cemM, 0, top + 0.12, bz, bw, 0.14, 1.1);
            part(g, unitG, railM, 0, top + 1.1, bz + 0.5, bw, 0.06, 0.06);
            for (let k = 0; k <= 8; k++) part(g, unitG, railM, -bw / 2 + k * bw / 8, top + 0.6, bz + 0.5, 0.04, 0.95, 0.04);
          } else if (rnd() < 0.6) part(g, unitG, acM, rnd(-w / 3, w / 3), top + 0.75, fz + 0.28, 0.7, 0.45, 0.5);   // window aircon
          top += uh;
        }
      }
      const roofM = pick(yero);
      if (rnd() < 0.4) {   // gable roof: painted gable walls under a two-slope yero roof (ridge along the street)
        const rh = Math.min(2.2, d * 0.28), D = d + (h > 5.2 ? 0.8 : 0), zc = h > 5.2 ? 0.4 : 0;
        const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rh); tri.closePath();
        const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false }), side(gf.paint)); gab.rotation.y = Math.PI / 2; gab.position.set(-w / 2, top, zc); g.add(gab);
        const sl = Math.hypot(D / 2 + 0.6, rh), ang = Math.atan2(rh, D / 2 + 0.6);
        for (const s of [-1, 1]) part(g, unitG, roofM, 0, top + rh / 2 + 0.05, zc + s * (D / 4 + 0.3), w + 0.7, 0.1, sl, s * ang);
      } else {   // single-slope yero roof falling toward the back, with a fascia board
        const slope = 0.18; part(g, unitG, roofM, 0, top + 0.45, 0.4, w + 0.8, 0.12, d + 1.8, slope);
        part(g, unitG, cemM, 0, top + 0.12, fz + 0.12, w + 0.3, 0.35, 0.12);
      }
      if (rnd() < 0.35) part(g, pipeG, pipeM, (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.05), top / 2, fz + 0.1, 1, top, 1);   // rainwater downpipe
      if (gf.sign) {   // yero awning over the storefront
        const aw = new THREE.Mesh(unitG, roofM); aw.scale.set(w * 0.9, 0.08, 1.6); aw.position.set(0, 2.5, d / 2 + 0.8); aw.rotation.x = 0.28; g.add(aw);   // under the tarpaulin, over the counter
      }
      if (rnd() < 0.22) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 10), tankM); t.position.set(rnd(-w / 4, w / 4), top + 1.4, -d / 4); g.add(t); }   // water tank on the roof
      const sh = softShadow(w + 3, d + 3); sh.position.y = 0.32; g.add(sh);   // contact shadow on the sidewalk
      g.position.set(x, 0, z); g.rotation.y = face; scene.add(g);
    }
    const signTex = text => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#fffdf5'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#d23f2a'; g.font = 'bold 34px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34, 240);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t });
    };

    // power poles along every street with sagging wires (one draw call for all wires)
    {
      const poles = [], WIRE_Y = [8.6, 8.1, 7.4];
      for (let i = 0; i <= N; i++) for (const axis of ['x', 'z']) {
        const c = roadC(i) + ROAD / 2 + 0.7, line = [];
        for (let t = -HALF + 6; t < HALF - 4; t += 23) {
          const x = axis === 'z' ? c : t, z = axis === 'z' ? t : c;
          if (Math.abs(((t - (-HALF + ROAD / 2)) % CELL + CELL) % CELL) < ROAD / 2 + 4 || Math.abs(((t - (-HALF + ROAD / 2)) % CELL + CELL) % CELL - CELL) < ROAD / 2 + 4) continue;   // keep clear of crossings
          if (Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1) continue;
          line.push({ x, z, axis });
        }
        poles.push(...line); camPoles.push(...line);
        line.forEach((p, k) => { p.next = line[k + 1]; });
      }
      const poleM = mat(0x8d8a80), poleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 9, 6), poleM, poles.length);
      const armI = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), mat(0x5b4636), poles.length);
      const o3 = new THREE.Object3D();
      poles.forEach((p, k) => {
        o3.position.set(p.x, 4.8, p.z); o3.rotation.set(0, 0, 0); o3.updateMatrix(); poleI.setMatrixAt(k, o3.matrix);
        o3.position.set(p.x, 8.7, p.z); o3.rotation.set(0, p.axis === 'z' ? 0 : Math.PI / 2, 0); o3.updateMatrix(); armI.setMatrixAt(k, o3.matrix);
      });
      scene.add(poleI, armI);
      const pts = [];
      for (const p of poles) if (p.next) for (let wI = 0; wI < 3; wI++) {
        const off = (wI - 1) * 0.9, ox = p.axis === 'z' ? off : 0, oz = p.axis === 'x' ? off : 0, sag = 0.9;
        for (let s = 0; s < 6; s++) {
          const a = s / 6, b2 = (s + 1) / 6, y = u => WIRE_Y[wI] - sag * 4 * u * (1 - u);
          pts.push(p.x + ox + (p.next.x - p.x) * a, y(a), p.z + oz + (p.next.z - p.z) * a, p.x + ox + (p.next.x - p.x) * b2, y(b2), p.z + oz + (p.next.z - p.z) * b2);
        }
      }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x222222 })));
      const trI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 8), mat(0x6f7b80), Math.ceil(poles.length / 4));
      for (let k = 0; k < trI.count; k++) { const p = poles[k * 4]; o3.position.set(p.x, 7.2, p.z + 0.5); o3.rotation.set(0, 0, 0); o3.updateMatrix(); trI.setMatrixAt(k, o3.matrix); }   // transformers
      scene.add(trI);
    }

    // box trees go in their own group so game.js can hide them once the Poly Pizza tree models load
    const treeG = new THREE.Group(); api.treeSpots = [];
    function tree(x, z, palm) {
      api.treeSpots.push({ x, z, palm, r: rnd() * Math.PI * 2, s: 0.8 + rnd() * 0.4 });
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, palm ? 6 : 3, 6), M.trunk); t.position.set(x, (palm ? 3 : 1.5) + 0.3, z); treeG.add(t);
      const top = palm ? new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 7), M.palm) : new THREE.Mesh(new THREE.IcosahedronGeometry(2, 0), M.leaf);
      top.position.set(x, palm ? 6.6 : 4.2, z); treeG.add(top);
      const sh = softShadow(palm ? 3 : 4.5, palm ? 3 : 4.5, true); sh.position.set(x + 0.6, 0.34, z + 0.4); scene.add(sh);
    }

    for (const b of blocks) {
      const e = BLOCK / 2 - 3;   // building line, 3 m back from the curb
      if (b.kind === 'houses') {
        // shops along all four sides, facing the road
        for (const [dx, dz, face] of [[0, -1, Math.PI], [0, 1, 0], [-1, 0, -Math.PI / 2], [1, 0, Math.PI / 2]]) {
          for (let t = -BLOCK / 2 + 9; t <= BLOCK / 2 - 9; t += 12) {
            if (rnd() < 0.15) { tree(b.x + dx * (e + 1) + (dz ? t : 0), b.z + dz * (e + 1) + (dx ? t : 0), rnd() < 0.5); continue; }
            const w = rnd(7, 10), d = rnd(6, 8), h = rnd() < 0.12 ? rnd(9, 10.5) : rnd(4, 8);   // a few three-storey buildings
            shop(b.x + dx * (e - d / 2) + (dz ? t : 0), b.z + dz * (e - d / 2) + (dx ? t : 0), face, w, d, h);
          }
        }
      } else if (b.kind === 'plaza') {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 1, 16), M.curb); st.position.set(b.x, 0.8, b.z); scene.add(st);
        const ps = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 7, 8), M.white); ps.position.set(b.x, 4.5, b.z); scene.add(ps);
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; tree(b.x + Math.cos(a) * 15, b.z + Math.sin(a) * 15, true); }
      } else if (b.kind === 'court') {
        for (const s of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), M.white); pole.position.set(b.x + s * 16, 2.3, b.z); scene.add(pole);
          const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 2.2), M.white); board.position.set(b.x + s * 15.8, 4.2, b.z); scene.add(board);
        }
        const roof = new THREE.Mesh(new THREE.BoxGeometry(BLOCK - 10, 0.4, BLOCK - 16), M.tin); roof.position.set(b.x, 9, b.z); scene.add(roof);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 9, 6), M.tin); p.position.set(b.x + sx * 22, 4.5, b.z + sz * 19); scene.add(p); }
      } else if (b.kind === 'palengke') {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(BLOCK - 12, 0.5, BLOCK - 12), M.roof); roof.position.set(b.x, 6, b.z); scene.add(roof);
        for (let sx = -2; sx <= 2; sx++) for (let sz = -2; sz <= 2; sz++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 3), sx === 0 && sz === 0 ? M.curb : M.stall); st.position.set(b.x + sx * 8, 0.85, b.z + sz * 8); scene.add(st);
        }
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), signTex('PALENGKE')); sg.position.set(b.x, 7.4, b.z + BLOCK / 2 - 6); scene.add(sg);
      } else if (b.kind === 'school') {
        const wallG = mat(0xf4f1e6), trim = mat(0x3f8f4f);
        const body = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 14), wallG); body.position.set(b.x - 4, 4.3, b.z); scene.add(body);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(35, 0.5, 15), trim); roof.position.set(b.x - 4, 8.5, b.z); scene.add(roof);
        for (let k = -3; k <= 3; k++) { const wn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 2.6), M.win); wn.position.set(b.x + 13.06, 5, b.z + k * 1.9 * 2); if (Math.abs(k) < 4) scene.add(wn); }
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(12, 2), signTex('PAARALAN')); sg.rotation.y = Math.PI / 2; sg.position.set(b.x + 13.1, 7.2, b.z); scene.add(sg);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12, 6), M.white); pole.position.set(b.x + 18, 6.3, b.z - 14); scene.add(pole);
        const flagC = document.createElement('canvas'); flagC.width = 96; flagC.height = 48; const fg = flagC.getContext('2d');
        fg.fillStyle = '#0038a8'; fg.fillRect(0, 0, 96, 24); fg.fillStyle = '#ce1126'; fg.fillRect(0, 24, 96, 24);
        fg.fillStyle = '#fff'; fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(42, 24); fg.lineTo(0, 48); fg.fill(); fg.fillStyle = '#fcd116'; fg.beginPath(); fg.arc(13, 24, 6, 0, 7); fg.fill();
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(flagC), side: THREE.DoubleSide })); flag.position.set(b.x + 19.5, 11.4, b.z - 14); scene.add(flag);
      } else if (b.kind === 'church') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 30), M.church); body.position.set(b.x, 6.3, b.z); scene.add(body);
        const tower = new THREE.Mesh(new THREE.BoxGeometry(7, 22, 7), M.church); tower.position.set(b.x, 11.3, b.z - 17); scene.add(tower);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(5, 5, 4), M.roof); cap.position.set(b.x, 24.8, b.z - 17); cap.rotation.y = Math.PI / 4; scene.add(cap);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(14, 6, 4), M.roof); roof.scale.set(1, 1, 1.8); roof.rotation.y = Math.PI / 4; roof.position.set(b.x, 15.3, b.z + 2); scene.add(roof);
      }
    }
    // a ring of trees around the town so the edge looks like countryside
    for (let k = 0; k < 90; k++) {
      const a = rnd(0, Math.PI * 2), r = HALF + rnd(12, 70);
      tree(Math.cos(a) * r, Math.sin(a) * r, rnd() < 0.5);
    }
    buildProvince(scene, M, mat, tree, shop, softShadow);
    mergeStatic(scene, realScene);
    api.boxTrees = new THREE.Group(); mergeStatic(treeG, api.boxTrees); realScene.add(api.boxTrees);
  }

  // ---------- Probinsya scenery (built for both editions; only the full edition has the route) ----------
  function buildProvince(scene, M, mat, tree, shop, softShadow) {
    const { xe, za, zb } = PROV, x0 = HALF;
    const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
    // a flat strip with UVs scaled like the town's big planes, so textures keep their size
    const strip = (cx, cz, w, l, m, y, rep) => { const g = new THREE.PlaneGeometry(w, l), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * l / rep); const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.set(cx, y, cz); scene.add(o); return o; };
    const len = xe + ROAD / 2 - x0;
    // ground beyond the town, then the roads
    strip(x0 + 700, 0, 1400, SIZE * 3, M.grass, -0.06, BLOCK);
    for (const zz of [za, zb]) {
      strip(x0 + len / 2, zz, len, ROAD, M.road, 0.005, SIZE);   // M.road repeats its texture across SIZE metres
      for (let x = x0 + 4; x < xe - 10; x += 12) strip(x, zz, 5, 0.25, M.line, 0.02, 1);   // dashed centre line
      for (const s of [-1, 1]) strip(x0 + len / 2, zz + s * (ROAD / 2 - 0.4), len, 0.2, M.line, 0.02, 1);
      for (const s of [-1, 1]) strip(x0 + len / 2, zz + s * (ROAD / 2 + 1.5), len, 3, mat(0xb9a98a), 0.01, 4);   // gravel shoulders
    }
    strip(xe, (za + zb) / 2, ROAD, zb - za + ROAD, M.road, 0.006, SIZE);
    // rice fields between the two roads and south of the highway: flooded paddies in rows
    const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d');
    pg.fillStyle = '#7fae4a'; pg.fillRect(0, 0, 128, 128); for (let r = 0; r < 128; r += 8) { pg.fillStyle = r % 16 ? '#9cc85a' : '#5f8f3a'; pg.fillRect(0, r, 128, 3); }
    pg.fillStyle = '#8b7d5a'; pg.fillRect(0, 0, 128, 2); pg.fillRect(0, 0, 2, 128);   // pilapil (dikes)
    const pt = new THREE.CanvasTexture(pc); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.colorSpace = THREE.SRGBColorSpace;
    const paddy = new THREE.MeshLambertMaterial({ map: pt });
    strip(x0 + 300, (za + zb) / 2, 520, zb - za - ROAD - 10, paddy, 0.004, 30);
    strip(x0 + 230, za - 120, 400, 200, paddy, 0.004, 30);   // (the airport takes the land further east)
    // the sea and the beach north of the coast road
    const sand = mat(0xe8d6a8), sea = new THREE.MeshLambertMaterial({ color: 0x2a8fbf, transparent: true, opacity: 0.92 });
    strip(x0 + 700, zb + 55, 1100, 80, sand, 0.003, 20);
    strip(x0 + 700, zb + 400, 1700, 620, sea, 0.05, 50);
    // coconut palms along both roads, and a few groves
    for (let x = x0 + 25; x < xe - 15; x += 38) { tree(x, za - ROAD / 2 - 6 - (x % 7), true); tree(x + 19, zb + ROAD / 2 + 7 + (x % 5), true); if (x % 3 < 1.3) tree(x + 9, za + ROAD / 2 + 9, true); }
    for (let k = 0; k < 40; k++) tree(x0 + 650 + rnd(0, 500), za - 60 - rnd(0, 180), rnd() < 0.8);
    // bahay kubo: bamboo walls on stilts, nipa roofs
    const bamboo = mat(0xc8a56a), nipa = mat(0x9b7a3c), dark = mat(0x4a3a24);
    const kubo = (x, z, ry) => {
      for (const [sx, sz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) add(new THREE.BoxGeometry(0.25, 1.2, 0.25), dark, x + sx, 0.6, z + sz, ry);
      add(new THREE.BoxGeometry(4, 2.4, 4), bamboo, x, 2.4, z, ry);
      const roof = add(new THREE.ConeGeometry(3.6, 2.6, 4), nipa, x, 4.9, z, ry + Math.PI / 4);
      add(new THREE.BoxGeometry(1, 1.4, 0.1), dark, x + Math.sin(ry) * 2.02, 2.2, z + Math.cos(ry) * 2.02, ry);
      return roof;
    };
    for (let k = 0; k < 9; k++) kubo(x0 + 120 + k * 95, za - ROAD / 2 - 16, 0);
    for (let k = 0; k < 5; k++) kubo(x0 + 140 + k * 120, za + ROAD / 2 + 16, Math.PI);
    // the barangay at the end: kubos and concrete houses, a small chapel, a basketball ring and the terminal shed
    for (let k = 0; k < 8; k++) kubo(xe - 300 + k * 32, za - ROAD / 2 - 14 - (k % 2) * 10, 0);
    const walls = [0xf4d9a6, 0xb8d8e8, 0xe8b4b8, 0xc8e6c9].map(c => mat(c)), tin = mat(0x9aa3a8);
    // (the barangay's street of shops is built further down, with the plaza)
    const chapel = mat(0xf1e6cf); add(new THREE.BoxGeometry(10, 6, 16), chapel, xe - 60, 3, za + ROAD / 2 + 26); add(new THREE.BoxGeometry(3, 11, 3), chapel, xe - 60, 5.5, za + ROAD / 2 + 16);
    add(new THREE.BoxGeometry(0.3, 2, 0.3), mat(0x6b4a2b), xe - 60, 12, za + ROAD / 2 + 16); add(new THREE.BoxGeometry(1.4, 0.3, 0.3), mat(0x6b4a2b), xe - 60, 12.4, za + ROAD / 2 + 16);
    // terminal shed beside the far road, with its sign
    const tx = xe + ROAD / 2 + 7, tz = (za + zb) / 2, red = mat(0xd23f2a);
    add(new THREE.BoxGeometry(10, 0.4, 40), red, tx, 4.6, tz); for (const dz of [-18, -6, 6, 18]) add(new THREE.BoxGeometry(0.4, 4.6, 0.4), mat(0x7b848a), tx - 4, 2.3, tz + dz);
    for (const dz of [-12, 0, 12]) add(new THREE.BoxGeometry(1.2, 0.5, 7), mat(0x6b4a2b), tx + 1, 0.5, tz + dz);
    const sign = (text, w, h, bg, fg) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `900 ${c.height * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2, c.width * 0.94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); };
    add(new THREE.PlaneGeometry(14, 2.2), sign('PROBINSYA TERMINAL', 14, 2.2, '#d23f2a', '#fff'), tx - 5.3, 5.8, tz, -Math.PI / 2);
    // a welcome arch over the highway where it leaves town
    const ax = x0 + 40, arch = mat(0x8d6e63);
    for (const zz of [za, zb]) { for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.2, 7, 1.2), arch, ax, 3.5, zz + s * (ROAD / 2 + 1.2)); add(new THREE.BoxGeometry(1.2, 1.4, ROAD + 4), arch, ax, 7.4, zz);
      const p = add(new THREE.PlaneGeometry(ROAD + 2, 1.2), sign(zz === za ? 'MALIGAYANG PAGDATING SA PROBINSYA' : 'SALAMAT PO, BALIK KAYO!', ROAD + 2, 1.2, '#2e7d32', '#fff'), ax - 0.62, 7.4, zz, -Math.PI / 2); p.renderOrder = 1; }
    // fruit stands and carabaos along the highway
    const fruit = [0xffd54f, 0x8bc34a, 0xff7043, 0x7cb342].map(c => mat(c)), wood = mat(0x8d6e63);
    for (let k = 0; k < 5; k++) { const x = x0 + 90 + k * 170, z = za - ROAD / 2 - 5.5; add(new THREE.BoxGeometry(3.4, 1, 1.6), wood, x, 0.5, z); add(new THREE.BoxGeometry(3.8, 0.2, 2.2), nipa, x, 2.6, z); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.15, 2.6, 0.15), wood, x + s * 1.7, 1.3, z - 0.9);
      for (let f = 0; f < 6; f++) add(new THREE.SphereGeometry(0.22, 6, 4), fruit[(f + k) % 4], x - 1.3 + f * 0.5, 1.15, z + (f % 2) * 0.3); }
    const hide = mat(0x4b4f55), horn = mat(0xd7ccc8);
    for (let k = 0; k < 7; k++) { const x = x0 + 120 + k * 75, z = (za + zb) / 2 + rnd(-40, 40), ry = rnd(0, 6.28), g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 2.4), hide); b.position.y = 1.3; g.add(b);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.9), hide); h.position.set(0, 1.6, 1.5); g.add(h);
      for (const s of [-1, 1]) { const hn = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), horn); hn.position.set(s * 0.55, 2.0, 1.4); hn.rotation.z = s * 0.4; g.add(hn); }
      for (const [lx, lz] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), hide); l.position.set(lx, 0.4, lz); g.add(l); }
      g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); }

    // ---- Barangay San Isidro: a street of shops on both roads, a plaza with a covered court, the barangay hall and a school ----
    const BX0 = 860, BX1 = xe - 90;
    for (let x = BX0; x < BX1; x += 13) {
      if (Math.abs(x - 1000) < 8) continue;   // a gap: the lane into the plaza
      const w = rnd(8, 11), d = rnd(6, 8), h = rnd() < 0.2 ? rnd(9, 10) : rnd(4, 8);
      shop(x, za + ROAD / 2 + 3 + d / 2, Math.PI, w, d, h);        // inner side of the highway, facing it
      shop(x + 6, zb - ROAD / 2 - 3 - d / 2, 0, w, d, h);         // inner side of the coast road, facing it
      if (x < BX1 - 60) shop(x + 3, za - ROAD / 2 - 3 - d / 2 - 30, 0, w, d, rnd(4, 6));   // a second row behind the kubos
    }
    const pc0 = { x: 1000, z: (za + zb) / 2 }, concrete = mat(0xcfc8b8), white = mat(0xf5f1e6), courtM = mat(0x2f7d5b), lineM = mat(0xffffff), postM = mat(0x8d9499), tinM = mat(0xa7b0b5);
    add(new THREE.BoxGeometry(70, 0.25, 40), concrete, pc0.x, 0.12, pc0.z);   // plaza paving
    add(new THREE.BoxGeometry(7, 0.26, 30), concrete, pc0.x, 0.13, za + 30);   // walkway from the highway
    // covered basketball court: green court, white lines, hoops, a curved tin roof on posts
    add(new THREE.BoxGeometry(28, 0.3, 15), courtM, pc0.x - 10, 0.15, pc0.z);
    for (const [w2, l2, x2, z2] of [[28, 0.2, -10, -7.4], [28, 0.2, -10, 7.4], [0.2, 15, -24, 0], [0.2, 15, 4, 0], [0.2, 15, -10, 0]]) add(new THREE.BoxGeometry(w2, 0.02, l2), lineM, pc0.x + x2, 0.31, pc0.z + z2);
    for (const s of [-1, 1]) { const hx = pc0.x - 10 + s * 13; add(new THREE.BoxGeometry(0.25, 3.6, 0.25), postM, hx + s * 0.9, 1.8, pc0.z); add(new THREE.BoxGeometry(0.1, 1.1, 1.8), white, hx + s * 0.5, 3.4, pc0.z); add(new THREE.TorusGeometry(0.3, 0.04, 6, 12), mat(0xff6d00), hx, 3.05, pc0.z).rotation.x = Math.PI / 2; }
    for (const sx of [-25, -15, -5, 5]) for (const sz of [-9, 9]) add(new THREE.BoxGeometry(0.35, 8, 0.35), postM, pc0.x + sx, 4, pc0.z + sz);
    add(new THREE.CylinderGeometry(14, 14, 32, 20, 1, true, -0.75, 1.5).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), mat(0xa7b0b5, { side: THREE.DoubleSide }), pc0.x - 10, 8.2 - Math.sqrt(14 * 14 - 81), pc0.z);   // curved tin roof resting on the posts
    // barangay hall with its sign and the flag
    add(new THREE.BoxGeometry(16, 6, 9), white, pc0.x + 22, 3, pc0.z - 6); add(new THREE.BoxGeometry(17, 0.5, 10), mat(0x1e5eb3), pc0.x + 22, 6.2, pc0.z - 6);
    for (const dx of [-6, -2, 2, 6]) add(new THREE.BoxGeometry(0.5, 5.6, 0.5), white, pc0.x + 22 + dx, 2.8, pc0.z - 1.2);
    add(new THREE.PlaneGeometry(14, 1.4), sign('BARANGAY HALL · SAN ISIDRO', 14, 1.4, '#1e5eb3', '#fff'), pc0.x + 22, 5.2, pc0.z - 1.45).rotation.y = 0;
    add(new THREE.CylinderGeometry(0.08, 0.1, 10, 6), postM, pc0.x + 8, 5, pc0.z + 12);
    { const fc = document.createElement('canvas'); fc.width = 96; fc.height = 48; const fg = fc.getContext('2d'); fg.fillStyle = '#0038a8'; fg.fillRect(0, 0, 96, 24); fg.fillStyle = '#ce1126'; fg.fillRect(0, 24, 96, 24); fg.fillStyle = '#fff'; fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(42, 24); fg.lineTo(0, 48); fg.fill(); fg.fillStyle = '#fcd116'; fg.beginPath(); fg.arc(13, 24, 5, 0, 7); fg.fill();
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide }), pc0.x + 9.25, 9.2, pc0.z + 12); }
    // elementary school: a long one-storey block with a covered walk and a sign
    add(new THREE.BoxGeometry(30, 4, 8), mat(0xf3e2b3), pc0.x + 5, 2, pc0.z + 30 - 70 + 70 - 12); add(new THREE.BoxGeometry(31, 0.4, 10), mat(0x2e7d32), pc0.x + 5, 4.2, pc0.z + 18);
    add(new THREE.PlaneGeometry(14, 1.3), sign('SAN ISIDRO ELEMENTARY SCHOOL', 14, 1.3, '#2e7d32', '#fff'), pc0.x + 5, 3.3, pc0.z + 13.95).rotation.y = Math.PI;
    for (const [tx, tz] of [[-30, -16], [-30, 16], [30, 16], [18, 16], [-18, -17]]) tree(pc0.x + tx, pc0.z + tz, false);
    for (const bx of [-20, -14, 8, 14]) { add(new THREE.BoxGeometry(2.4, 0.15, 0.6), mat(0x8d6e63), pc0.x + bx, 0.75, pc0.z - 13); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.15, 0.6, 0.5), postM, pc0.x + bx + s, 0.45, pc0.z - 13); }   // plaza benches
    // welcome sign before the barangay
    add(new THREE.PlaneGeometry(8, 2), sign('BRGY. SAN ISIDRO', 8, 2, '#2e7d32', '#fff'), BX0 - 40, 3.2, za - ROAD / 2 - 4).rotation.y = -Math.PI / 2;
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 3.2, 0.2), postM, BX0 - 40, 1.6, za - ROAD / 2 - 4 + s * 3.5);

    // ---- a river through the fields, with concrete bridges where both roads cross it ----
    const RX = x0 + 300, water = new THREE.MeshLambertMaterial({ color: 0x3f8fb0 });
    strip(RX, (za + zb) / 2, 16, zb - za + 160, water, 0.02, 40);
    strip(RX, za - 160, 16, 300, water, 0.02, 40);
    for (const zz of [za, zb]) {
      strip(RX, zz, 22, ROAD + 1, M.road, 0.03, SIZE);   // the deck
      for (const s of [-1, 1]) { add(new THREE.BoxGeometry(22, 0.9, 0.35), concrete, RX, 0.45, zz + s * (ROAD / 2 + 0.4)); for (let k = -10; k <= 10; k += 5) add(new THREE.BoxGeometry(0.5, 1.1, 0.5), white, RX + k, 0.55, zz + s * (ROAD / 2 + 0.4)); }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) tree(RX + s * 11, za - 30 - k * 24 + rnd(-5, 5), false);   // trees along the river bank

    // ---- the beach: nipa cottages, umbrellas, a little pier and bangka boats ----
    for (let k = 0; k < 6; k++) { const x = 900 + k * 34, z = zb + 52; kubo(x, z, Math.PI); add(new THREE.BoxGeometry(3, 0.12, 2.2), nipa, x, 0.06, z + 4.5); }
    const umb = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047].map(c => mat(c));
    for (let k = 0; k < 10; k++) { const x = 880 + k * 22 + rnd(-4, 4), z = zb + 72 + rnd(-4, 4); add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), postM, x, 1.2, z); add(new THREE.ConeGeometry(1.6, 0.7, 8), umb[k % 4], x, 2.5, z); }
    add(new THREE.BoxGeometry(3, 0.3, 46), mat(0x8d6e63), 1080, 0.6, zb + 95);   // pier
    for (let k = 0; k < 7; k++) { const x = 960 + k * 26 + rnd(-6, 6), z = zb + 112 + rnd(0, 30), ry = rnd(-0.4, 0.4), bg2 = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 7, 8).rotateX(Math.PI / 2), mat([0xffffff, 0x1e88e5, 0xfdd835, 0xe53935][k % 4])); hull.scale.set(1, 0.6, 1); hull.position.y = 0.3; bg2.add(hull);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.08), mat(0x6d4c41)); arm.position.set(s * 0, 0.55, s * 1.6); bg2.add(arm);
        const out = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6).rotateX(Math.PI / 2), mat(0x6d4c41)); out.position.set(s * 1.8, 0.2, 0); bg2.add(out); }
      bg2.position.set(x, 0.05, z); bg2.rotation.y = ry; scene.add(bg2); }

    // ---- waiting sheds at the Probinsya loading zones ----
    const prov = ROUTES.find(r => r.sign === 'PROBINSYA');
    for (const zn of prov ? prov.zones : []) {
      if (Math.abs(zn.curb.x) < HALF + 5 && Math.abs(zn.curb.z) < HALF + 5) continue;
      const ox = zn.curb.x - zn.lane.x, oz = zn.curb.z - zn.lane.z, L2 = Math.hypot(ox, oz) || 1, sx = zn.curb.x + ox / L2 * 2.4, sz = zn.curb.z + oz / L2 * 2.4, ry = Math.atan2(ox, oz), g2 = new THREE.Group();
      const ad = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g2.add(o); };
      for (const s of [-1, 1]) ad(new THREE.BoxGeometry(0.25, 2.6, 0.25), white, s * 1.8, 1.3, -0.6);
      ad(new THREE.BoxGeometry(4.2, 0.15, 2.2), tinM, 0, 2.65, -0.1); ad(new THREE.BoxGeometry(3.6, 2.2, 0.15), mat(0x1e88e5), 0, 1.4, 0.75); ad(new THREE.BoxGeometry(3.2, 0.15, 0.6), mat(0x8d6e63), 0, 0.6, 0.35);
      g2.position.set(sx, 0, sz); g2.rotation.y = ry; scene.add(g2);
    }

    // ---- a small provincial airport south of the highway: runway, terminal, control tower and a parked plane ----
    const AX = 940, AZ = za - 170, asphaltM = mat(0x4a4d52), mark = mat(0xffffff);
    strip(AX, AZ, 460, 34, asphaltM, 0.01, 1);
    for (let k = -200; k <= 200; k += 30) strip(AX + k, AZ, 14, 0.8, mark, 0.02, 1);   // centre line
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) strip(AX + s * 215, AZ - 12 + k * 4.8, 12, 2.2, mark, 0.02, 1);   // threshold stripes
    strip(AX + 120, AZ + 40, 120, 46, asphaltM, 0.01, 1);   // apron
    strip(AX + 120, za - ROAD / 2 - 40, 10, 58, asphaltM, 0.012, 1);   // access road up to the highway
    const glassM = new THREE.MeshStandardMaterial({ color: 0x2b4b63, metalness: 0.6, roughness: 0.2 });
    add(new THREE.BoxGeometry(50, 7, 16), mat(0xeceff1), AX + 120, 3.5, AZ + 74); add(new THREE.BoxGeometry(46, 4.6, 0.3), glassM, AX + 120, 3.4, AZ + 65.9);
    add(new THREE.BoxGeometry(54, 0.8, 20), mat(0x1e5eb3), AX + 120, 7.4, AZ + 74);
    add(new THREE.PlaneGeometry(22, 2.2), sign('SAN ISIDRO AIRPORT', 22, 2.2, '#1e5eb3', '#fff'), AX + 120, 9.0, AZ + 84.2);   // faces the highway
    add(new THREE.CylinderGeometry(1.6, 2, 18, 10), mat(0xeceff1), AX + 160, 9, AZ + 66); add(new THREE.CylinderGeometry(3.4, 2.6, 3.2, 10), glassM, AX + 160, 19.6, AZ + 66); add(new THREE.ConeGeometry(3.6, 1.4, 10), mat(0x1e5eb3), AX + 160, 21.9, AZ + 66);
    { const pl = new THREE.Group(), wM = mat(0xf5f5f5), bM = mat(0x1e5eb3), pa = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); pl.add(o); return o; };
      pa(new THREE.CylinderGeometry(1.5, 1.5, 22, 14).rotateZ(Math.PI / 2), wM, 0, 2.6, 0); pa(new THREE.SphereGeometry(1.5, 14, 10).scale(1.6, 1, 1), wM, 11, 2.6, 0); pa(new THREE.ConeGeometry(1.5, 5, 14).rotateZ(Math.PI / 2), wM, -13.5, 2.9, 0);
      pa(new THREE.BoxGeometry(5, 0.35, 26), wM, 1, 2.0, 0); pa(new THREE.BoxGeometry(3, 4.5, 0.3), bM, -14, 5.2, 0); pa(new THREE.BoxGeometry(2.4, 0.3, 9), wM, -14, 3.4, 0);
      pa(new THREE.BoxGeometry(22, 0.5, 3.08), bM, 0, 2.6, 0);   // blue stripe along the fuselage
      for (const z2 of [-6, 6]) pa(new THREE.CylinderGeometry(0.8, 0.8, 3, 10).rotateZ(Math.PI / 2), mat(0x9e9e9e), 2.5, 1.3, z2);
      for (const [x2, z2] of [[8, 0], [-1, -2.5], [-1, 2.5]]) pa(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8).rotateX(Math.PI / 2), mat(0x222222), x2, 0.4, z2);
      pl.position.set(AX + 110, 0, AZ + 38); pl.rotation.y = 0.3; scene.add(pl); }
    add(new THREE.PlaneGeometry(10, 2), sign('✈ AIRPORT', 10, 2, '#1e5eb3', '#fff'), AX + 128, 3, za - ROAD / 2 - 4);   // at the turn-off on the highway

    // ---- Hotel Dalampasigan on the beach, with a pool and palms ----
    { const HX = 1150, HZ = zb + 38, hc = document.createElement('canvas'); hc.width = 256; hc.height = 256; const hg = hc.getContext('2d');
      hg.fillStyle = '#f6efe2'; hg.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 5; r++) for (let c2 = 0; c2 < 6; c2++) { const x = 10 + c2 * 41, y = 12 + r * 50; hg.fillStyle = '#2b4b63'; hg.fillRect(x, y, 30, 28); hg.fillStyle = '#c9a66b'; hg.fillRect(x - 3, y + 30, 36, 5); hg.fillStyle = '#ffffff55'; hg.fillRect(x + 2, y + 2, 8, 24); }
      const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace;
      const face = new THREE.MeshLambertMaterial({ map: ht }), plain = mat(0xf6efe2);
      const hb = new THREE.Mesh(new THREE.BoxGeometry(26, 18, 12), [plain, plain, plain, plain, face, face]); hb.position.set(HX, 9, HZ); scene.add(hb);
      add(new THREE.BoxGeometry(28, 1, 14), mat(0xb5651d), HX, 18.5, HZ);
      add(new THREE.PlaneGeometry(26, 4), sign('HOTEL DALAMPASIGAN', 26, 4, '#b5651d', '#fff'), HX, 21.5, HZ - 6.2).rotation.y = Math.PI;
      add(new THREE.PlaneGeometry(9, 2.2), sign('HOTEL DALAMPASIGAN', 9, 2.2, '#b5651d', '#fff'), HX - 8, 3, zb + ROAD / 2 + 4.5).rotation.y = Math.PI;   // roadside sign, readable while driving
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 3, 0.2), mat(0x8d9499), HX - 8 + s * 4, 1.5, zb + ROAD / 2 + 4.6);
      add(new THREE.BoxGeometry(16, 0.5, 9), mat(0xe8e0d0), HX - 26, 0.25, HZ + 14); add(new THREE.BoxGeometry(14, 0.3, 7), new THREE.MeshLambertMaterial({ color: 0x4fc3f7 }), HX - 26, 0.42, HZ + 14);   // pool
      for (const [tx, tz] of [[-38, 6], [-38, 22], [-14, 24], [16, 14], [16, -2]]) tree(HX + tx, HZ + tz, true); }

    // ---- farmers in salakot hats, bent over the rice ----
    const shirtF = [0xffffff, 0x90caf9, 0xffcc80, 0xa5d6a7].map(c => mat(c)), skinF = mat(0x8d5a3b), hatF = mat(0xd7b46a), pantF = mat(0x3e2723);
    for (let k = 0; k < 10; k++) { const x = x0 + 60 + rnd(0, 440), z = k < 6 ? (za + zb) / 2 + rnd(-40, 40) : za - 60 - rnd(0, 120), g2 = new THREE.Group();
      if (Math.abs(x - RX) < 12) continue;
      const m2 = (geo, m, px, py, pz, rx2 = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.x = rx2; g2.add(o); };
      for (const s of [-1, 1]) m2(new THREE.CapsuleGeometry(0.1, 0.7, 3, 6), pantF, s * 0.13, 0.5, 0);
      m2(new THREE.CapsuleGeometry(0.22, 0.45, 3, 8), shirtF[k % 4], 0, 1.2, 0.2, 0.9); m2(new THREE.SphereGeometry(0.18, 10, 8), skinF, 0, 1.45, 0.62);
      m2(new THREE.ConeGeometry(0.55, 0.3, 12), hatF, 0, 1.62, 0.66, 0.9);
      g2.position.set(x, 0, z); g2.rotation.y = rnd(0, 6.28); scene.add(g2); }
  }

  // intersections: where a vertical road crosses a horizontal one
  function isCrossing(x, z) {
    const near = v => { for (let i = 0; i <= N; i++) if (Math.abs(v - roadC(i)) < ROAD / 2 + 0.5) return true; return false; };
    return (near(x) && near(z)) || [PROV.za, PROV.zb].some(zz => Math.abs(x - PROV.xe) < ROAD / 2 + 0.5 && Math.abs(z - zz) < ROAD / 2 + 0.5);
  }

  const api = { camPoles, PROV, extraRoads, inExtra, N, BLOCK, ROAD, CELL, SIZE, HALF, LANE, roadC, blockC, blocks, inBlock, onRoad, isCrossing, build, mergeStatic, softShadow,
    ROUTES, setRoute, routeNear, routePoint, ahead, rightOf, school, inSchoolZone,
    ONE_WAY, oneWayAt, lights, lightState, lightAt, CYCLE, enforcers };
  // the active route; W.route / W.segs / W.ROUTE_LEN / W.zones always describe it
  function setRoute(k) { cur = ROUTES[k]; Object.assign(api, { routeIndex: k, ROUTE: cur, route: cur.route, segs: cur.segs, ROUTE_LEN: cur.LEN, zones: cur.zones }); }
  setRoute(0);
  return api;
})();

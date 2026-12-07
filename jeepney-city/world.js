// Jeepney City: the town. A grid of streets (keep right, two lanes) between city blocks.
// Builds meshes into a THREE.Scene and exposes the layout for driving, collisions and the mini-map.
window.WORLD = (() => {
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
  const onRoad = (x, z) => Math.abs(x) < HALF && Math.abs(z) < HALF && !inBlock(x, z);

  // ---------- jeepney routes: loops through road intersections (i, j), driven in this order ----------
  const LANE = ROAD / 4;   // keep right: the curb lane centre is 3.5 m right of the road centre line
  const rightOf = (dx, dz) => ({ x: -dz, z: dx });
  const LANDMARK = { plaza: 'Plaza', court: 'Basketbolan', palengke: 'Palengke', church: 'Simbahan', school: 'Paaralan' };
  function makeRoute(name, sign, IJ, cost) {
    const route = IJ.map(([i, j]) => ({ x: roadC(i), z: roadC(j) }));
    const segs = route.map((a, k) => {
      const b = route[(k + 1) % route.length], len = Math.hypot(b.x - a.x, b.z - a.z);
      return { a, b, len, dx: (b.x - a.x) / len, dz: (b.z - a.z) / len };
    });
    let acc = 0; for (const sg of segs) { sg.s0 = acc; acc += sg.len; }
    // loading/unloading zones: one in the middle of every other block along the route
    const zones = [];
    for (const sg of segs) {
      const cells = Math.round(sg.len / CELL);
      for (let c = 0; c < cells; c++) {
        if ((zones.length + c) % 2) continue;
        const t = (c + 0.5) * CELL, r = rightOf(sg.dx, sg.dz);
        const cx = sg.a.x + sg.dx * t, cz = sg.a.z + sg.dz * t;
        const curb = { x: cx + r.x * (ROAD / 2 + 1.5), z: cz + r.z * (ROAD / 2 + 1.5) };
        const lm = blocks.find(bk => LANDMARK[bk.kind] && Math.abs(bk.x - curb.x) < BLOCK / 2 + 2 && Math.abs(bk.z - curb.z) < BLOCK / 2 + 2);
        zones.push({ s: sg.s0 + t, dx: sg.dx, dz: sg.dz,
          lane: { x: cx + r.x * LANE, z: cz + r.z * LANE },   // where the jeep stops
          curb,                                                // where people wait
          face: Math.atan2(-r.x, -r.z),                        // people face the road
          landmark: lm ? LANDMARK[lm.kind] : null });
      }
    }
    return { name, sign, cost, route, segs, LEN: acc, zones };
  }
  const ROUTES = [
    makeRoute('Bayan Loop', 'BAYAN', [[1, 1], [5, 1], [5, 5], [2, 5], [2, 3], [1, 3]], 0),
    makeRoute('Plaza–Palengke', 'PALENGKE', [[0, 2], [3, 2], [3, 5], [0, 5]], 1500),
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
  const addLight = (x, z) => { if (!lights.some(L => Math.hypot(L.x - x, L.z - z) < 1)) lights.push({ x: roadC(Math.round((x + HALF - ROAD / 2) / CELL)), z: roadC(Math.round((z + HALF - ROAD / 2) / CELL)) }); };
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
    const photo = (file, mat, rep) => new THREE.TextureLoader().load('assets/tex/' + file, t => {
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
    const tankM = mat(0x1f6fb8), unitG = new THREE.BoxGeometry(1, 1, 1);
    // box with its +z face showing `frontMat` (Box material order: +x, -x, +y, -y, +z, -z)
    const facadeBox = (w, h, d, frontMat, sideM) => { const m = new THREE.Mesh(unitG, [sideM, sideM, sideM, sideM, frontMat, sideM]); m.scale.set(w, h, d); return m; };

    // a Filipino street building facing the street at (x, z) looking along angle `face`
    function shop(x, z, face, w, d, h) {
      const g = new THREE.Group(), GH = 3.4;
      const gf = pick(GROUND), body = facadeBox(w, GH, d, front(gf), side(gf.paint)); body.position.y = GH / 2 + 0.3; g.add(body);
      let top = GH + 0.3;
      if (h > 5.2) {   // second floor overhangs the sidewalk side by 0.8 m
        const uf = pick(UPPER), uh = h - GH, up = facadeBox(w, uh, d + 0.8, front(uf), side(uf.paint)); up.position.set(0, top + uh / 2, 0.4); g.add(up); top += uh;
      }
      const roofM = pick(yero), slope = 0.18;   // single-slope yero roof falling toward the back
      const roof = new THREE.Mesh(unitG, roofM); roof.scale.set(w + 0.8, 0.12, d + 1.8); roof.position.set(0, top + 0.45, 0.4); roof.rotation.x = slope; g.add(roof);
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
        poles.push(...line);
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
            const w = rnd(7, 10), d = rnd(6, 8), h = rnd(4, 8);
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
    mergeStatic(scene, realScene);
    api.boxTrees = new THREE.Group(); mergeStatic(treeG, api.boxTrees); realScene.add(api.boxTrees);
  }

  // intersections: where a vertical road crosses a horizontal one
  function isCrossing(x, z) {
    const near = v => { for (let i = 0; i <= N; i++) if (Math.abs(v - roadC(i)) < ROAD / 2 + 0.5) return true; return false; };
    return near(x) && near(z);
  }

  const api = { N, BLOCK, ROAD, CELL, SIZE, HALF, LANE, roadC, blockC, blocks, inBlock, onRoad, isCrossing, build, mergeStatic, softShadow,
    ROUTES, setRoute, routeNear, routePoint, ahead, rightOf, school, inSchoolZone,
    ONE_WAY, oneWayAt, lights, lightState, lightAt, CYCLE, enforcers };
  // the active route; W.route / W.segs / W.ROUTE_LEN / W.zones always describe it
  function setRoute(k) { cur = ROUTES[k]; Object.assign(api, { routeIndex: k, ROUTE: cur, route: cur.route, segs: cur.segs, ROUTE_LEN: cur.LEN, zones: cur.zones }); }
  setRoute(0);
  return api;
})();

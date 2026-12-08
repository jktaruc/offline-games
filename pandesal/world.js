// Pandesal sa Umaga: the barangay. A 3×3 grid of small blocks (rescaled from Jeepney City's town), two eskinita,
// ~45 houses with gates facing the street, and the panaderya. Exposes the layout for riding, gates and the mini-map.
window.WORLD = (() => {
  const N = 3;                 // blocks per side
  const BLOCK = 30;            // block size
  const ROAD = 6;              // one lane each way, no markings
  const CELL = BLOCK + ROAD;
  const SIZE = N * CELL + ROAD;          // 114 m edge road to edge road
  const HALF = SIZE / 2;
  const ZMAX = HALF + CELL;              // Purok 2 (shop): one more row of blocks to the south, z up to 93 m
  const ESK = 2.5;             // eskinita width (bikes only)
  const roadC = i => -HALF + ROAD / 2 + i * CELL;            // centre line of road i (0..N)
  const blockC = i => -HALF + ROAD + BLOCK / 2 + i * CELL;   // centre of block i (0..N-1)

  let seed = 20261208;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const pick = a => a[Math.floor(rnd(0, a.length))];

  const SPECIAL = { '1,1': 'panaderya', '2,2': 'court' };
  const blocks = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) blocks.push({ i, j, x: blockC(i), z: blockC(j), kind: SPECIAL[`${i},${j}`] || 'houses' });
  // Purok 2 blocks go last so the house ids of the first purok never change
  for (let i = 0; i < N; i++) blocks.push({ i, j: N, x: blockC(i), z: blockC(N), kind: 'houses', p2: true });
  // eskinita: east-west footpaths through the middle of the top and bottom middle blocks
  const eskinita = [blocks.find(b => b.i === 1 && b.j === 0), blocks.find(b => b.i === 1 && b.j === 2)]
    .map(b => ({ x0: b.x - BLOCK / 2, x1: b.x + BLOCK / 2, z0: b.z - ESK / 2, z1: b.z + ESK / 2 }));
  const inEsk = (x, z, pad = 0) => eskinita.some(e => x > e.x0 - 1 && x < e.x1 + 1 && z > e.z0 + pad && z < e.z1 - pad);

  // the block (solid ground) at (x, z), grown by pad; eskinita strips are not solid
  const inBlock = (x, z, pad = 0) => {
    const h = BLOCK / 2 + pad;
    for (const b of blocks) if (Math.abs(x - b.x) < h && Math.abs(z - b.z) < h) return inEsk(x, z, pad) ? null : b;
    return null;
  };
  // inside the rideable barangay; Purok 2 counts only once it is bought (api.p2open)
  const inside = (x, z, r = 0) => Math.abs(x) < HALF - r && z > -HALF + r && z < (api.p2open ? ZMAX : HALF) - r;
  const onRoad = (x, z) => inside(x, z) && !inBlock(x, z);

  // ---------- houses: 3 per north/south face of each house block, gates 7 m apart on the block edge ----------
  const LOTS = [-7, 0, 7];
  const houses = [];
  for (const b of blocks) {
    if (b.kind === 'court') continue;
    for (const s of [-1, 1]) {   // s = -1: faces the road to the north (−z); +1: south (+z)
      if (b.kind === 'panaderya' && s === 1) continue;   // the panaderya fills the south face
      for (const dx of LOTS) {
        const x = b.x + dx, edge = b.z + s * BLOCK / 2;
        houses.push({ id: houses.length, x, z: edge - s * 4.6, face: s === 1 ? 0 : Math.PI, s, gate: { x, z: edge }, p2: !!b.p2 });
      }
    }
  }
  const pb = blocks.find(b => b.kind === 'panaderya');
  const panaderya = { x: pb.x, z: pb.z + BLOCK / 2 - 4, door: { x: pb.x, z: pb.z + BLOCK / 2 } };
  // spawn: on the road in front of the panaderya, facing east. HOME: the return ring, on the panaderya's side of the road
  const START = { x: pb.x, z: pb.z + BLOCK / 2 + 1.5, h: Math.PI / 2 };
  const HOME = { x: pb.x, z: pb.z + BLOCK / 2 + 1 }, HOME_R = 3;
  const STORE = 10;   // this house is the sari-sari store (npc.js opens its window at 5:30); it never orders

  // ---------- looks (copied from Jeepney City): soft contact shadows, canvas textures, static merge ----------
  let shadowMat = null;
  function softShadow(w, l, round = false) {
    if (!shadowMat) {
      const mk = r => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
        if (r) { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
        else for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i * 3, i * 3, 128 - i * 6, 128 - i * 6); }
        return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };
      shadowMat = { box: mk(false), round: mk(true) };
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), round ? shadowMat.round : shadowMat.box); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; return m;
  }
  const surfTex = (base, draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256); draw(g);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t; };
  const speckle = (g, n, cols, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * 256, Math.random() * 256, size, size); } };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

  function mergeStatic(root, scene) {   // one mesh per material: thousands of draw calls -> a few dozen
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

  // materials whose glow follows the dawn (set by setDark)
  const GLOW = { win: null, lamp: null, pool: null, shop: null };

  function build(realScene) {
    const scene = new THREE.Group();
    const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const part = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = ry; scene.add(o); return o; };
    const asphalt = surfTex('#4b4b50', g => speckle(g, 4000, ['#4f4f54', '#47474c', '#535358', '#444449'], 2), SIZE / 12);
    const concrete = surfTex('#cbc4b4', g => { speckle(g, 2500, ['#d6cfbf', '#bdb6a6', '#c4bdad'], 2); g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }, 1);
    const grassT = rep => surfTex('#79b158', g => speckle(g, 6000, ['#6aa24b', '#88c066', '#5f9443', '#93c972'], 3), rep);
    const M = { road: mat(0xffffff, { map: asphalt }), walk: mat(0xffffff, { map: concrete }), grass: mat(0xffffff, { map: grassT(4) }),
      trunk: mat(0x7a5230), leaf: mat(0x4f9a45), palm: mat(0x5fae4a), cem: mat(0xd9d4ca), wood: mat(0x8a5a35), pot: mat(0xa1572f), white: mat(0xffffff), court: mat(0xb8603a) };

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 4, SIZE * 4), mat(0xffffff, { map: grassT(SIZE * 4 / 10) }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE + CELL), M.road); road.rotation.x = -Math.PI / 2; road.position.z = CELL / 2; scene.add(road);

    // block slabs (a raised curb), split around an eskinita
    for (const b of blocks) {
      const e = eskinita.find(q => Math.abs(q.z0 + ESK / 2 - b.z) < 1 && q.x0 < b.x && q.x1 > b.x);
      const pieces = e ? [[b.z - BLOCK / 4 - ESK / 4, BLOCK / 2 - ESK / 2], [b.z + BLOCK / 4 + ESK / 4, BLOCK / 2 - ESK / 2]] : [[b.z, BLOCK]];
      for (const [z, d] of pieces) {
        part(unit, M.walk, b.x, 0.08, z, BLOCK, 0.16, d);
        part(unit, b.kind === 'court' ? M.court : M.grass, b.x, 0.09, z, BLOCK - 2.4, 0.17, d - 2.4);
      }
      if (e) {   // eskinita: concrete path with low walls along it
        part(unit, M.walk, b.x, 0.01, b.z, BLOCK, 0.02, ESK);
        for (const s of [-1, 1]) part(unit, M.cem, b.x, 0.7, b.z + s * (ESK / 2 + 0.1), BLOCK - 2, 1.4, 0.2);
      }
    }

    // ---------- houses: low concrete and wood, painted gate, grilled or capiz window, potted plant, sampayan ----------
    const PAINT = ['#f4d9a6', '#e8b4b8', '#b8d8e8', '#c8e6c9', '#fff1b8', '#e0c8f0', '#f5c28a', '#d7ccc8', '#f7f3ea', '#9fd3c7'];
    const GATEC = ['#2e7d32', '#1565c0', '#c62828', '#37474f', '#6d4c41', '#00838f'];
    const grill = (g, x, y, w, h) => {
      g.strokeStyle = '#f4f4f4'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
      for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + k * w / 6, y); g.lineTo(x + k * w / 6, y + h); g.stroke(); }
      g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
      g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 5, 0, 7); g.stroke();
    };
    const FRONTS = PAINT.map((paint, k) => {
      const wood = k % 3 === 2;
      return { paint, wood, tex: canvasTex(256, 128, g => {
        g.fillStyle = paint; g.fillRect(0, 0, 256, 128);
        if (wood) { g.fillStyle = '#8a5a35'; g.fillRect(0, 0, 256, 50); g.strokeStyle = '#0002'; for (let y = 4; y < 50; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }   // wooden upper half
        else { g.strokeStyle = '#0001'; for (let y = 0; y < 128; y += 10) for (let x = (y / 10) % 2 * 12; x < 256; x += 24) g.strokeRect(x, y, 24, 10); }   // hollow blocks
        g.fillStyle = '#6b4a2b'; g.fillRect(28, 44, 44, 84); g.fillStyle = '#d7b98e'; g.fillRect(64, 86, 4, 4);   // door
      }) };
    });
    // the window is its own plane so it can glow while the barangay sleeps
    const winTex = capiz => canvasTex(128, 64, g => {
      g.fillStyle = '#fff0c0'; g.fillRect(0, 0, 128, 64);
      if (capiz) { g.fillStyle = '#6b4a2b'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#f3ead2'; for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) g.fillRect(4 + c * 17.5, 4 + r * 20, 15, 17); }
      else grill(g, 2, 2, 124, 60);
    });
    GLOW.win = [winTex(false), winTex(true)].map(t => mat(0x8a8070, { map: t, emissive: 0xffc070, emissiveMap: t, emissiveIntensity: 1 }));
    GLOW.dark = [winTex(false), winTex(true)].map(t => mat(0x6a6a70, { map: t }));
    const gateTex = GATEC.map(col => canvasTex(128, 64, g => {
      g.fillStyle = col; g.fillRect(0, 0, 128, 8); g.fillRect(0, 56, 128, 8); g.fillRect(0, 0, 6, 64); g.fillRect(122, 0, 6, 64); g.fillRect(61, 0, 6, 64);
      for (let x = 14; x < 122; x += 9) g.fillRect(x, 0, 3, 64);
      g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.arc(96, 32, 7, 0, 7); g.fill();
    }));
    const gateMat = gateTex.map(t => new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    const yero = ['#9aa3a8', '#a0522d', '#8b6b52', '#2e7d32', '#c62828', '#1565c0'].map(col => {
      const t = canvasTex(64, 64, g => { g.fillStyle = col; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#ffffff22'; g.fillRect(x, 0, 3, 64); g.fillStyle = '#00000026'; g.fillRect(x + 5, 0, 2, 64); } });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return mat(0xffffff, { map: t });
    });
    const sideMat = {}, side = p => sideMat[p] || (sideMat[p] = mat(new THREE.Color(p).getHex()));
    const faceMat = new Map(), front = f => faceMat.get(f) || faceMat.set(f, mat(0xffffff, { map: f.tex })).get(f);
    const CLOTH = [0xe53935, 0xfdd835, 0x1e88e5, 0xffffff, 0x43a047, 0xf06292].map(c => mat(c));
    const leafG = new THREE.IcosahedronGeometry(0.4, 0);

    const makeHouse = (x, z, face) => {
      const g = new THREE.Group(), f = pick(FRONTS), w = 5.4, d = 5, h = rnd(2.8, 3.4);
      const body = new THREE.Mesh(unit, [side(f.paint), side(f.paint), side(f.paint), side(f.paint), front(f), side(f.paint)]);
      body.scale.set(w, h, d); body.position.y = h / 2 + 0.16; g.add(body);
      const lit = rnd() < 0.6, capiz = rnd() < 0.35;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.05), (lit ? GLOW.win : GLOW.dark)[capiz ? 1 : 0]); win.position.set(0.9, 1.75, d / 2 + 0.02); g.add(win);
      const roof = new THREE.Mesh(unit, pick(yero)); roof.scale.set(w + 0.6, 0.1, d + 1.2); roof.position.set(0, h + 0.35, 0.2); roof.rotation.x = 0.16; g.add(roof);
      // front wall with the gate in the middle (local z: the street side is +z; the gate line is 2.1 m in front of the house)
      const fz = d / 2 + 2.1 - 0.15, gc = pick(gateMat);
      for (const s of [-1, 1]) { const wl = new THREE.Mesh(unit, M.cem); wl.scale.set(1.75, 1.2, 0.2); wl.position.set(s * 1.85, 0.76, fz); g.add(wl);
        const post = new THREE.Mesh(unit, M.cem); post.scale.set(0.32, 1.6, 0.32); post.position.set(s * 0.98, 0.96, fz); g.add(post); }
      const gate = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), gc); gate.position.set(0, 0.86, fz); g.add(gate);
      if (rnd() < 0.7) { const p = new THREE.Mesh(unit, M.pot); p.scale.set(0.4, 0.35, 0.4); p.position.set(-1.9, 1.5, fz); g.add(p); const l = new THREE.Mesh(leafG, M.leaf); l.position.set(-1.9, 1.85, fz); g.add(l); }
      if (rnd() < 0.4) {   // sampayan: a clothesline in the yard
        for (const s of [-1, 1]) { const p = new THREE.Mesh(unit, M.wood); p.scale.set(0.08, 1.9, 0.08); p.position.set(s * 2.3, 1.1, d / 2 + 1); g.add(p); }
        for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(unit, pick(CLOTH)); c.scale.set(0.5, 0.6, 0.03); c.position.set(-1.6 + k * 1.05, 1.65, d / 2 + 1); g.add(c); }
      }
      const sh = softShadow(w + 1.5, d + 1.5); sh.position.y = 0.2; g.add(sh);
      g.position.set(x, 0, z); g.rotation.y = face; scene.add(g);
    };
    for (const hs of houses) makeHouse(hs.x, hs.z, hs.face);
    // the next street over: a row of houses (no orders) on the far side of each edge road, so no road faces open grass
    // (the south row sits beyond Purok 2; the west and east rows run its full length)
    for (const [ax, sg, face] of [['z', -1, 0], ['z', 1, Math.PI], ['x', -1, Math.PI / 2], ['x', 1, -Math.PI / 2]]) {
      const edge = ax === 'z' && sg > 0 ? ZMAX : HALF, c = sg * (edge + 4.6), zm = (ZMAX - HALF) / 2, len = ax === 'x' ? ZMAX + HALF : SIZE;
      part(unit, M.walk, ax === 'x' ? sg * (HALF + 6) : 0, 0.08, ax === 'z' ? sg * (edge + 6) : zm, ax === 'x' ? 12 : len + 24, 0.16, ax === 'z' ? 12 : len + 24);
      for (let t = -len / 2 + 8; t <= len / 2 - 8; t += 7) makeHouse(ax === 'x' ? c : t, ax === 'z' ? c : t + (ax === 'x' ? zm : 0), face);
    }

    // ---------- the panaderya: lit front, sign, a steaming tray of pandesal ----------
    {
      const p = panaderya, g = new THREE.Group();
      const shopT = canvasTex(512, 256, (c) => {
        c.fillStyle = '#f5c28a'; c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#fff3d6'; c.fillRect(30, 90, 452, 166);   // bright open shopfront
        for (let r = 0; r < 3; r++) { c.fillStyle = '#b08a5a'; c.fillRect(60, 120 + r * 40, 392, 6); for (let k = 0; k < 18; k++) { c.fillStyle = k % 2 ? '#d08a3a' : '#c27a2e'; c.beginPath(); c.ellipse(76 + k * 21, 112 + r * 40, 9, 7, 0, 0, 7); c.fill(); } }
        c.fillStyle = '#c62828'; c.fillRect(20, 14, 472, 64); c.fillStyle = '#fff'; c.font = '900 50px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PANADERYA', 256, 48);
      });
      GLOW.shop = new THREE.MeshLambertMaterial({ map: shopT, emissive: 0xffffff, emissiveMap: shopT, emissiveIntensity: 0.8 });
      const body = new THREE.Mesh(unit, [side('#f5c28a'), side('#f5c28a'), side('#f5c28a'), side('#f5c28a'), GLOW.shop, side('#f5c28a')]);
      body.scale.set(10, 4, 6); body.position.y = 2.16; g.add(body);
      const roof = new THREE.Mesh(unit, yero[1]); roof.scale.set(11, 0.12, 7.5); roof.position.set(0, 4.4, 0.4); roof.rotation.x = 0.12; g.add(roof);
      const aw = new THREE.Mesh(unit, yero[4]); aw.scale.set(9, 0.08, 1.6); aw.position.set(0, 3.2, 3.6); aw.rotation.x = 0.3; g.add(aw);
      const table = new THREE.Mesh(unit, M.wood); table.scale.set(3, 0.9, 1); table.position.set(0, 0.6, 3.6); g.add(table);
      const tray = new THREE.Mesh(unit, mat(0x9aa3a8)); tray.scale.set(2.6, 0.08, 0.8); tray.position.set(0, 1.1, 3.6); g.add(tray);
      const bun = new THREE.SphereGeometry(0.12, 8, 6), bunM = mat(0xd08a3a);
      for (let k = 0; k < 20; k++) { const b = new THREE.Mesh(bun, bunM); b.scale.y = 0.7; b.position.set(-1.1 + (k % 10) * 0.25, 1.2, 3.4 + Math.floor(k / 10) * 0.35); g.add(b); }
      const sh = softShadow(12, 8); sh.position.y = 0.2; g.add(sh);
      g.position.set(p.x, 0, p.z); scene.add(g);
      // north face of the panaderya block: a sari-sari store row is just more houses (above)
    }

    // ---------- the court ----------
    {
      const b = blocks.find(q => q.kind === 'court');
      for (const s of [-1, 1]) {
        part(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 6), M.white, b.x + s * 11, 1.8, b.z);
        part(unit, M.white, b.x + s * 10.8, 3.4, b.z, 0.12, 1, 1.6);
        part(new THREE.TorusGeometry(0.3, 0.04, 6, 12), mat(0xe65100), b.x + s * 10.4, 3.05, b.z).rotation.x = Math.PI / 2;
      }
      const line = mat(0xf2f2f2); part(unit, line, b.x, 0.19, b.z, 0.12, 0.01, BLOCK - 6);
    }

    // ---------- power poles, sagging wires, streetlamps ----------
    {
      const poles = [];
      for (let i = 0; i <= N; i++) for (const axis of ['x', 'z']) {
        const c = roadC(i) + ROAD / 2 + 0.5, line = [];
        for (let t = -HALF + 12; t < (axis === 'z' ? ZMAX : HALF) - 6; t += 18) {
          const x = axis === 'z' ? c : t, z = axis === 'z' ? t : c;
          if (Math.abs(x) > HALF - 1 || z < -HALF + 1 || z > ZMAX - 1) continue;
          if (!inBlock(x, z)) continue;   // only on the sidewalk, never in the road or an eskinita mouth
          if (houses.some(hs => Math.hypot(hs.gate.x - x, hs.gate.z - z) < 1.6)) continue;   // keep gates clear
          line.push({ x, z, axis });
        }
        line.forEach((p, k) => { p.next = line[k + 1]; }); poles.push(...line);
      }
      const o3 = new THREE.Object3D(), poleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.17, 7, 6), mat(0x8d8a80), poles.length);
      GLOW.lamp = new THREE.MeshBasicMaterial({ color: 0xfff1b0 });
      const bulbI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), GLOW.lamp, poles.length);
      const poolC = document.createElement('canvas'); poolC.width = poolC.height = 64; { const q = poolC.getContext('2d'), gr = q.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,214,140,0.9)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); }
      GLOW.pool = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(poolC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
      const poolI = new THREE.InstancedMesh(new THREE.PlaneGeometry(7, 7), GLOW.pool, poles.length);
      poles.forEach((p, k) => {
        const ox = p.axis === 'z' ? -1 : 0, oz = p.axis === 'x' ? -1 : 0;   // the lamp arm reaches over the road
        o3.position.set(p.x, 3.5, p.z); o3.rotation.set(0, 0, 0); o3.updateMatrix(); poleI.setMatrixAt(k, o3.matrix);
        o3.position.set(p.x + ox, 5.6, p.z + oz); o3.updateMatrix(); bulbI.setMatrixAt(k, o3.matrix);
        o3.position.set(p.x + ox * 2, 0.03, p.z + oz * 2); o3.rotation.set(-Math.PI / 2, 0, 0); o3.updateMatrix(); poolI.setMatrixAt(k, o3.matrix);
      });
      scene.add(poleI, bulbI, poolI);
      const pts = [];
      for (const p of poles) if (p.next) for (let wI = 0; wI < 2; wI++) {
        const off = (wI - 0.5) * 0.7, ox = p.axis === 'z' ? off : 0, oz = p.axis === 'x' ? off : 0;
        for (let s = 0; s < 6; s++) { const a = s / 6, b2 = (s + 1) / 6, y = u => 6.6 - wI * 0.4 - 0.7 * 4 * u * (1 - u);
          pts.push(p.x + ox + (p.next.x - p.x) * a, y(a), p.z + oz + (p.next.z - p.z) * a, p.x + ox + (p.next.x - p.x) * b2, y(b2), p.z + oz + (p.next.z - p.z) * b2); }
      }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x222222 })));
      api.poles = poles;
    }

    // ---------- trees: inside blocks (behind the houses) and a ring of countryside ----------
    const tree = (x, z, palm) => {
      const s = rnd(0.8, 1.2);
      part(new THREE.CylinderGeometry(0.2, 0.3, palm ? 5 : 2.6, 6), M.trunk, x, (palm ? 2.5 : 1.3) + 0.16, z, s, s, s);
      part(palm ? new THREE.ConeGeometry(2, 1.2, 7) : new THREE.IcosahedronGeometry(1.7, 0), palm ? M.palm : M.leaf, x, (palm ? 5.4 : 3.6) * s, z, s, s, s);
      const sh = softShadow(3, 3, true); sh.position.set(x + 0.4, 0.2, z + 0.3); scene.add(sh);
    };
    for (const b of blocks) if (b.kind === 'houses') for (const dx of [-10, 10]) if (!inEsk(b.x + dx, b.z, -2)) tree(b.x + dx, b.z, rnd() < 0.5);
    for (let k = 0; k < 60; k++) { const a = rnd(0, Math.PI * 2), r = HALF + rnd(15, 45), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < HALF + 12 && z > -HALF - 12 && z < ZMAX + 12) continue; tree(x, z, rnd() < 0.5); }
    mergeStatic(scene, realScene);

    // ---------- the Purok 2 barricade: sawhorses across each road into the new row, until it is bought ----------
    const bar = new THREE.Group(), stripe = canvasTex(128, 32, g => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff' : '#d23f2a'; g.beginPath(); g.moveTo(k * 16, 0); g.lineTo(k * 16 + 16, 0); g.lineTo(k * 16, 32); g.lineTo(k * 16 - 16, 32); g.fill(); } });
    const signT = canvasTex(256, 96, g => { g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(4, 4, 248, 88, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = '#34306e'; g.stroke();
      g.fillStyle = '#34306e'; g.font = '900 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔒 PUROK 2', 128, 50); });
    const stripeM = new THREE.MeshLambertMaterial({ map: stripe }), signM = new THREE.MeshLambertMaterial({ map: signT, emissive: 0x332a20, side: THREE.DoubleSide });
    for (let i = 0; i <= N; i++) {
      const x = roadC(i), z = HALF + 0.4;
      const plank = new THREE.Mesh(unit, stripeM); plank.scale.set(ROAD - 0.6, 0.35, 0.12); plank.position.set(x, 0.9, z); bar.add(plank);
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(unit, M.wood); leg.scale.set(0.12, 1.1, 0.5); leg.position.set(x + s * (ROAD / 2 - 0.6), 0.55, z); bar.add(leg); }
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.72), signM); sign.position.set(x, 1.65, z - 0.05); sign.rotation.y = Math.PI; bar.add(sign);
    }
    realScene.add(bar); api.barrier = bar; setPurok2(api.p2open);
  }
  function setPurok2(on) { api.p2open = !!on; if (api.barrier) api.barrier.visible = !on; }

  // 0 = full daylight, 1 = dark: windows, lamps and the panaderya glow while it is dark
  function setDark(k) {
    if (!GLOW.lamp) return;
    for (const m of GLOW.win) m.emissiveIntensity = 1.1 * k;
    GLOW.lamp.color.setHex(k > 0.05 ? 0xfff1b0 : 0x9a9a90);
    GLOW.pool.opacity = 0.6 * k;
    GLOW.shop.emissiveIntensity = 0.25 + 0.6 * k;
  }

  const api = { N, BLOCK, ROAD, CELL, SIZE, HALF, ZMAX, ESK, roadC, blockC, blocks, eskinita, inEsk, inBlock, inside, onRoad, houses, setPurok2, p2open: false, panaderya, START, HOME, HOME_R, STORE,
    build, mergeStatic, softShadow, setDark, GLOW };
  return api;
})();

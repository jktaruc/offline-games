// Skyfold test island: one heightfield (main island + islet) plus tower/rock/tree colliders.
// Physics, camera and rendering all read the same data: hAt (terrain), query (sphere contact), groundAt (support below).
window.WORLD = (() => {
  const CELL = 1, X0 = -72, Z0 = -72, NX = 233, NZ = 145, NONE = -1000;
  const WALK = Math.cos(55 * Math.PI / 180);   // steeper than 55° = wall (climbable)
  const CLOUD_Y = -22, FALL_Y = -26;
  const ISLANDS = [
    { cx: 0, cz: 0, r: 58, wob: [[3, 3.5, 0.3], [5, 2.2, 1.7], [8, 1.2, 0.4], [13, 0.6, 2.0]], depth: 46 },
    { cx: 125, cz: 0, r: 23, wob: [[2, 1.6, 1.1], [5, 1.1, 2.3], [9, 0.5, 0.2]], depth: 26 },
  ];
  const TOWER = { x: 35, z: 0, r1: 5, h1: 12, r2: 4, h2: 22 };
  const MESA = { x: -22, z: -20, r: 11, h: 13, w: 4.2 };
  const SPIRE = { x: -30, z: 27, r1: 9, r2: 4.5, h: 11, w: 2.3 };
  const HILL = { x: 14, z: 34, h: 6, r: 10.4 };
  const SPAWN = { x: 14, z: 8, yaw: Math.PI / 2 };

  const sstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const face = (r, rIn, w) => { const t = (rIn + w - r) / w; return t <= 0 ? 0 : t >= 1 ? 1 : 0.55 * t + 0.45 * sstep(t); };
  const bump = (dx, dz, r) => sstep(1 - Math.hypot(dx, dz) / r);
  const islR = (I, a) => I.r + I.wob.reduce((s, [k, amp, ph]) => s + amp * Math.sin(k * a + ph), 0);
  function islandF(x, z) {   // f < 1 inside an island (f = distance / rim radius)
    let best = { f: 9, I: null };
    for (const I of ISLANDS) { const dx = x - I.cx, dz = z - I.cz, f = Math.hypot(dx, dz) / islR(I, Math.atan2(dz, dx)); if (f < best.f) best = { f, I }; }
    return best;
  }
  const mesaR = a => MESA.r + 1.8 * Math.sin(3 * a + 0.5) + 0.9 * Math.sin(5 * a + 2);
  function H(x, z) {   // designed height (before the grid)
    const { f, I } = islandF(x, z);
    let h;
    if (I === ISLANDS[0]) {
      const flat = 1 - Math.max(bump(x - TOWER.x, z - TOWER.z, 14), bump(x - SPAWN.x, z - SPAWN.z, 10));
      h = 1.2 + flat * (0.7 * Math.sin(x * 0.08 + 0.5) * Math.cos(z * 0.07) + 0.4 * Math.sin(x * 0.15 - z * 0.12));
      let dx = x - MESA.x, dz = z - MESA.z;
      h += MESA.h * face(Math.hypot(dx, dz), mesaR(Math.atan2(dz, dx)), MESA.w);
      dx = x - SPIRE.x; dz = z - SPIRE.z; const rs = Math.hypot(dx, dz), wa = 0.6 * Math.sin(4 * Math.atan2(dz, dx));
      h += SPIRE.h * (face(rs, SPIRE.r1 + wa, SPIRE.w) + face(rs, SPIRE.r2 + wa * 0.5, SPIRE.w));
      const rh = Math.hypot(x - HILL.x, z - HILL.z), g = HILL.h / HILL.r;
      h += rh >= HILL.r ? 0 : rh < 2 ? HILL.h - g * (1 + rh * rh / 4) : HILL.h - g * rh;
    } else {
      h = 4 + 1.6 * bump(x - I.cx - 4, z - I.cz, 13) + 0.3 * Math.sin(x * 0.3) * Math.cos(z * 0.25);
    }
    if (f > 0.9) h -= 2.5 * ((f - 0.9) / 0.1) ** 2;   // rounded rim
    return h;
  }

  // ---------- grid ----------
  const hs = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * CELL, z = Z0 + j * CELL;
    hs[j * NX + i] = islandF(x, z).f < 1 ? H(x, z) : NONE;
  }
  const gv = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ) ? NONE : hs[j * NX + i];
  // triangle interpolation (same split as the render mesh: diagonal from (i,j) to (i+1,j+1))
  const tri = { h: NONE, nx: 0, ny: 1, nz: 0 };
  function sample(x, z, wantN) {
    const fx0 = (x - X0) / CELL, fz0 = (z - Z0) / CELL, i = Math.floor(fx0), j = Math.floor(fz0), fx = fx0 - i, fz = fz0 - j;
    const a = gv(i, j), b = gv(i + 1, j), c = gv(i, j + 1), d = gv(i + 1, j + 1);
    if (a <= NONE || b <= NONE || c <= NONE || d <= NONE) { tri.h = NONE; return tri; }
    let gx, gz;
    if (fx > fz) { gx = b - a; gz = d - b; } else { gx = d - c; gz = c - a; }
    tri.h = a + gx * fx + gz * fz;
    if (wantN) { const l = Math.hypot(gx, CELL, gz); tri.nx = -gx / l; tri.ny = CELL / l; tri.nz = -gz / l; }
    return tri;
  }
  const hAt = (x, z) => sample(x, z, false).h;

  // ---------- colliders ----------
  const cols = [];
  const TB = H(TOWER.x, TOWER.z);
  TOWER.y = TB; TOWER.top = TB + TOWER.h2; TOWER.mid = TB + TOWER.h1;
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: TOWER.r1, y0: TB - 4, y1: TB + TOWER.h1, kind: 'stone' });
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: TOWER.r2, y0: TB + TOWER.h1 - 1, y1: TB + TOWER.h2, kind: 'stone' });
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: 0.12, y0: TB + TOWER.h2 - 0.1, y1: TB + TOWER.h2 + 4.2, kind: 'wood', pole: true });
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const clearOf = (x, z, pad) => {
    const near = (px, pz, r) => Math.hypot(x - px, z - pz) < r + pad;
    if (near(TOWER.x, TOWER.z, 7) || near(MESA.x, MESA.z, 18) || near(SPIRE.x, SPIRE.z, 13) || near(HILL.x, HILL.z, 12) || near(SPAWN.x, SPAWN.z, 6)) return false;
    if (Math.abs(z) < 4 && x > 8 && x < 120) return false;   // the walk/glide line from spawn to the islet stays open
    if (islandF(x, z).f > 0.82) return false;
    const s = sample(x, z, true); return s.h > NONE && s.ny > 0.93;
  };
  const trees = [], rocks = [];
  for (let k = 0; trees.length < 14 && k < 400; k++) {
    const x = -50 + rnd() * 100, z = -50 + rnd() * 100;
    if (clearOf(x, z, 2) && trees.every(t => Math.hypot(t.x - x, t.z - z) > 7)) trees.push({ x, z, y: hAt(x, z), s: 0.8 + rnd() * 0.5 });
  }
  for (const [x, z] of [[118, 9], [131, -7], [136, 6]]) trees.push({ x, z, y: hAt(x, z), s: 0.9 });
  trees.push({ x: SPIRE.x, z: SPIRE.z, y: hAt(SPIRE.x, SPIRE.z), s: 0.7 });
  for (const t of trees) cols.push({ t: 'cyl', x: t.x, z: t.z, r: 0.4 * t.s, y0: t.y - 1, y1: t.y + 3.2 * t.s, kind: 'wood', tree: true });
  for (let k = 0; rocks.length < 9 && k < 400; k++) {
    const x = -50 + rnd() * 100, z = -50 + rnd() * 100;
    if (clearOf(x, z, 1.5) && trees.concat(rocks).every(t => Math.hypot(t.x - x, t.z - z) > 5)) {
      const s = 0.7 + rnd() * 1.1; rocks.push({ x, z, y: hAt(x, z) - 0.2, sx: s * (1 + rnd() * 0.6), sy: s * 0.8, sz: s, rot: rnd() * 3 });
    }
  }
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3, x = 125 + Math.cos(a) * 9, z = Math.sin(a) * 9; rocks.push({ x, z, y: hAt(x, z) - 0.3, sx: 0.55, sy: 1.5, sz: 0.55, rot: a, standing: true }); }
  for (const r of rocks) cols.push({ t: 'ell', x: r.x, y: r.y, z: r.z, sx: r.sx * 0.92, sy: r.sy * 0.92, sz: r.sz * 0.92, kind: 'stone' });

  function sdf(c, x, y, z) {
    if (c.t === 'cyl') {
      const dx = Math.hypot(x - c.x, z - c.z) - c.r, dy = Math.max(c.y0 - y, y - c.y1);
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    }
    const px = (x - c.x) / c.sx, py = (y - c.y) / c.sy, pz = (z - c.z) / c.sz;
    const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / c.sx, py / c.sy, pz / c.sz);
    return k1 < 1e-6 ? -Math.min(c.sx, c.sy, c.sz) : k0 * (k0 - 1) / k1;
  }
  const colReach = c => c.t === 'cyl' ? c.r : Math.max(c.sx, c.sz);

  // ---------- sphere contact ----------
  // out: d/n of the deepest contact, gd = closest walkable surface, wd/wn* = closest wall (steeper than 55°)
  const PAT = [[0, 0]];
  for (const rr of [0.25, 0.5, 0.75]) for (let k = 0; k < 8; k++) PAT.push([Math.cos(k * Math.PI / 4 + rr) * rr, Math.sin(k * Math.PI / 4 + rr) * rr]);
  const Q = { d: 1e9, nx: 0, ny: 1, nz: 0, kind: 'grass', gd: 1e9, gkind: 'grass', wd: 1e9, wnx: 0, wny: 0, wnz: 0, wkind: 'grass', col: null };
  function consider(d, nx, ny, nz, kind, col) {
    if (d < Q.d) { Q.d = d; Q.nx = nx; Q.ny = ny; Q.nz = nz; Q.kind = kind; Q.col = col; }
    if (ny >= WALK) { if (d < Q.gd) { Q.gd = d; Q.gkind = kind; } }
    else if (ny > -0.4 && d < Q.wd) { Q.wd = d; Q.wnx = nx; Q.wny = ny; Q.wnz = nz; Q.wkind = kind; }
  }
  function query(x, y, z, r = 0.35) {
    Q.d = Q.gd = Q.wd = 1e9; Q.col = null;
    const hc = sample(x, z, true);
    if (hc.h > NONE && y < hc.h) consider((y - hc.h) * hc.ny, hc.nx, hc.ny, hc.nz, hc.ny < 0.8 ? 'stone' : 'grass', null);
    else {
      const sc = (r + 0.4) / 0.75;
      for (const [ox, oz] of PAT) {
        const sx = x + ox * sc, sz = z + oz * sc, s = sample(sx, sz, true);
        if (s.h <= NONE) continue;
        const d = (x - sx) * s.nx + (y - s.h) * s.ny + (z - sz) * s.nz;
        if (d > r + 0.5) continue;
        // the closest point on this plane must lie near the sample, or the plane does not describe the surface here
        const px = x - s.nx * d - sx, py = y - s.ny * d - s.h, pz = z - s.nz * d - sz;
        if (px * px + py * py + pz * pz > 0.8 * 0.8) continue;
        consider(d, s.nx, s.ny, s.nz, s.ny < 0.8 ? 'stone' : 'grass', null);
      }
    }
    for (const c of cols) {
      const reach = colReach(c) + r + 1;
      if (Math.abs(x - c.x) > reach || Math.abs(z - c.z) > reach) continue;
      const d = sdf(c, x, y, z); if (d > r + 0.5) continue;
      const e = 0.01, gx = sdf(c, x + e, y, z) - sdf(c, x - e, y, z), gy = sdf(c, x, y + e, z) - sdf(c, x, y - e, z), gz = sdf(c, x, y, z + e) - sdf(c, x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      consider(d, gx / l, gy / l, gz / l, c.kind, c);
    }
    return Q;
  }
  const dist = (x, y, z, r) => query(x, y, z, r).d;

  // highest support at or below yMax under (x, z): { y, ny, kind } (y = NONE: nothing)
  const G = { y: NONE, ny: 1, kind: 'grass' };
  function groundAt(x, z, yMax = 1e9) {
    G.y = NONE; G.ny = 1; G.kind = 'grass';
    const s = sample(x, z, true);
    if (s.h > NONE && s.h <= yMax + 0.05) { G.y = s.h; G.ny = s.ny; G.kind = s.ny < 0.8 ? 'stone' : 'grass'; }
    for (const c of cols) {
      let top, ny = 1;
      if (c.t === 'cyl') { if (Math.hypot(x - c.x, z - c.z) > c.r) continue; top = c.y1; }
      else { const u = 1 - ((x - c.x) / c.sx) ** 2 - ((z - c.z) / c.sz) ** 2; if (u <= 0) continue; top = c.y + c.sy * Math.sqrt(u); ny = Math.sqrt(u); }
      if (top <= yMax + 0.05 && top > G.y) { G.y = top; G.kind = c.kind; G.ny = ny; }
    }
    return G;
  }

  // ---------- rendering ----------
  let toonGrad;
  function toon(color, extra = {}) {
    if (!toonGrad) {
      const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
      toonGrad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
    }
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGrad }, extra));
  }
  const col3 = (h) => new THREE.Color(h);
  const GRASS = [col3(0x86c95a), col3(0x9fd667), col3(0x74bb54)], ROCK = col3(0xc2a88c), ROCK2 = col3(0x9e8571), EARTH = col3(0x8b6a55);
  const vis = { flag: null, clouds: [], sea: null, t: 0 };

  function terrainMesh() {
    const pos = [], colr = [], tmp = new THREE.Color();
    const vtx = (i, j) => {   // render position: vertices outside the rim are pulled onto it and tucked down
      const x = X0 + i * CELL, z = Z0 + j * CELL, h = gv(i, j);
      if (h > NONE) return [x, h, z, true];
      const { I } = islandF(x, z), a = Math.atan2(z - I.cz, x - I.cx), R = islR(I, a) - 0.05;
      const bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R;
      return [bx, H(bx, bz) - 1.2, bz, false];
    };
    const push = (A, B, C) => {
      const ins = A[3] + B[3] + C[3]; if (!ins) return;
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; ny /= l;
      if (ny < 0) return;   // degenerate rim triangles folded over
      const cy = (A[1] + B[1] + C[1]) / 3, cx = (A[0] + B[0] + C[0]) / 3, cz = (A[2] + B[2] + C[2]) / 3;
      if (ins < 3) tmp.copy(EARTH).lerp(GRASS[2], 0.25);
      else if (ny > 0.82) { const n = Math.sin(cx * 0.21) * Math.cos(cz * 0.17) + Math.sin(cx * 0.05 + cz * 0.09); tmp.copy(GRASS[n > 0.6 ? 1 : n < -0.6 ? 2 : 0]); }
      else { const band = 0.5 + 0.5 * Math.sin(cy * 1.4 + Math.sin(cx * 0.3) * 0.8); tmp.copy(ROCK).lerp(ROCK2, band * 0.7); if (ny > 0.7) tmp.lerp(GRASS[2], (ny - 0.7) / 0.12 * 0.8); }
      for (const P of [A, B, C]) { pos.push(P[0], P[1], P[2]); colr.push(tmp.r, tmp.g, tmp.b); }
    };
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = vtx(i, j), b = vtx(i + 1, j), c = vtx(i, j + 1), d = vtx(i + 1, j + 1);
      push(a, d, b); push(a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true })); m.receiveShadow = true; m.name = 'terrain';
    return m;
  }

  function undersideMesh(I) {
    const SEG = 64, RINGS = 7, pos = [], colr = [], top = col3(0x8b6a55), bot = col3(0x5b4a6e), tmp = new THREE.Color();
    const ring = [];
    for (let k = 0; k <= RINGS; k++) {
      const t = k / RINGS, row = [];
      for (let s = 0; s < SEG; s++) {
        const a = s / SEG * Math.PI * 2, R = islR(I, a) - 0.05, wob = 1 + 0.08 * Math.sin(a * 7 + k * 1.3) * t;
        const rr = R * (1 - Math.pow(t, 1.35) * 0.97) * wob, bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R;
        const y0 = H(bx, bz) - 1.2;
        row.push([I.cx + Math.cos(a) * rr, y0 - I.depth * Math.pow(t, 0.9) - (k ? 1.5 * Math.sin(a * 5 + k) : 0), I.cz + Math.sin(a) * rr]);
      }
      ring.push(row);
    }
    for (let k = 0; k < RINGS; k++) for (let s = 0; s < SEG; s++) {
      const a = ring[k][s], b = ring[k][(s + 1) % SEG], c = ring[k + 1][s], d = ring[k + 1][(s + 1) % SEG];
      tmp.copy(top).lerp(bot, (k + 0.5) / RINGS).multiplyScalar(0.92 + 0.16 * ((s * 7 + k * 3) % 5) / 4);
      for (const P of [a, c, b, b, c, d]) { pos.push(...P); colr.push(tmp.r, tmp.g, tmp.b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  }

  function brickTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#ddd3c2'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) {
      const off = (r % 2) * 13, w = 26;
      x.fillStyle = ['#e6ddcc', '#d4c8b4', '#dcd0bd', '#cfc2ad'][(r * 3 + k * 5) % 4];
      x.fillRect(k * w + off - w + 2, r * 16 + 2, w - 3, 13); x.fillRect(k * w + off + 2 + 104, r * 16 + 2, w - 3, 13);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function softTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }

  function cloudTex() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.fillStyle = '#eef0fb'; x.fillRect(0, 0, S, S);
    let sd = 11; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let k = 0; k < 220; k++) {
      const px = r() * S, py = r() * S, rad = 8 + r() * 34, a = 0.05 + r() * 0.12;
      for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
        const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
        const shade = r() < 0.5 ? '255,255,255' : '201,196,236';
        g.addColorStop(0, `rgba(${shade},${a})`); g.addColorStop(1, `rgba(${shade},0)`);
        x.fillStyle = g; x.fillRect(px + ox - rad, py + oy - rad, rad * 2, rad * 2);
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function outline(mesh, s = 1.05) {   // unused on scenery (outlines are for characters); kept tiny
    const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide })); o.scale.setScalar(s); mesh.add(o); return o;
  }

  function build(scene, lite) {
    scene.add(terrainMesh());
    for (const I of ISLANDS) scene.add(undersideMesh(I));
    // hanging rock spikes under the islands
    const spike = new THREE.ConeGeometry(1, 1, 5); spike.rotateX(Math.PI); spike.translate(0, -0.5, 0);
    const spMat = toon(0x5e4c6c);
    for (const I of ISLANDS) for (let k = 0; k < (I.r > 30 ? 9 : 4); k++) {
      const a = rnd() * Math.PI * 2, rr = I.r * (0.15 + rnd() * 0.4), m = new THREE.Mesh(spike, spMat);
      const s = 2 + rnd() * 4; m.scale.set(s, s * 3, s); m.position.set(I.cx + Math.cos(a) * rr, H(I.cx, I.cz) - I.depth * (0.55 + rnd() * 0.3), I.cz + Math.sin(a) * rr); scene.add(m);
    }
    // tower: two stacked drums, a walkable rest ledge at 12 m, a flag on top
    const bt = brickTex(), stone = (ry) => { const t = bt.clone(); t.needsUpdate = true; t.repeat.set(6, ry); return toon(0xffffff, { map: t }); };
    const T = TOWER, low = new THREE.Mesh(new THREE.CylinderGeometry(T.r1, T.r1 + 0.3, T.h1 + 4, 18, 1), stone(4));
    low.position.set(T.x, T.y - 4 + (T.h1 + 4) / 2, T.z);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(T.r2, T.r2, T.h2 - T.h1, 16, 1), stone(3)); up.position.set(T.x, T.y + (T.h1 + T.h2) / 2, T.z);
    const trimMat = toon(0xb9a98f), cap = toon(0x8a7fa8);
    const lip1 = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 0.15, T.r1 + 0.15, 0.35, 18), trimMat); lip1.position.set(T.x, T.mid - 0.17, T.z);
    const lip2 = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 + 0.18, T.r2 + 0.12, 0.4, 16), trimMat); lip2.position.set(T.x, T.top - 0.2, T.z);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 - 0.05, T.r2 - 0.05, 0.05, 16), cap); floor.position.set(T.x, T.top + 0.01, T.z);
    for (const m of [low, up, lip1, lip2, floor]) { m.castShadow = !lite; m.receiveShadow = true; scene.add(m); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 6), toon(0x6b4a3a)); pole.position.set(T.x, T.top + 2.1, T.z); scene.add(pole);
    const fg = new THREE.PlaneGeometry(2.2, 1.2, 10, 3); fg.translate(1.1, 0, 0);
    const flag = new THREE.Mesh(fg, toon(0xf08a3c, { side: THREE.DoubleSide })); flag.position.set(T.x + 0.1, T.top + 3.55, T.z); scene.add(flag);
    vis.flag = flag; vis.flagBase = Float32Array.from(fg.attributes.position.array);
    // trees
    const trunkG = new THREE.CylinderGeometry(0.28, 0.4, 3.4, 6); trunkG.translate(0, 1.7, 0);
    const leafG = new THREE.IcosahedronGeometry(1, 0), trunkM = toon(0x8a5a3c), leafM = [toon(0x5fb35a), toon(0x79c95f), toon(0x4f9f58)];
    for (const t of trees) {
      const g = new THREE.Group(); g.position.set(t.x, t.y - 0.2, t.z); g.scale.setScalar(t.s); g.rotation.y = t.x * 1.7;
      const tr = new THREE.Mesh(trunkG, trunkM); tr.castShadow = !lite; g.add(tr);
      for (const [px, py, pz, s] of [[0, 3.8, 0, 1.9], [0.8, 3.3, 0.4, 1.3], [-0.7, 3.4, -0.5, 1.35], [0.1, 4.9, -0.1, 1.2]]) {
        const l = new THREE.Mesh(leafG, leafM[(Math.abs(px * 10) | 0) % 3]); l.position.set(px, py, pz); l.scale.setScalar(s); l.castShadow = !lite; g.add(l);
      }
      scene.add(g);
    }
    // rocks
    const rockG = new THREE.DodecahedronGeometry(1, 0), rockM = [toon(0xb8a48f), toon(0xa7927e), toon(0xc9b8a2)];
    rocks.forEach((r, k) => {
      const m = new THREE.Mesh(rockG, rockM[k % 3]); m.position.set(r.x, r.y, r.z); m.scale.set(r.sx * 1.12, r.sy * 1.12, r.sz * 1.12); m.rotation.y = r.rot;
      m.castShadow = !lite; m.receiveShadow = true; scene.add(m);
    });
    // grass tufts and flowers on walkable ground
    const tuftG = new THREE.ConeGeometry(0.1, 0.38, 3); tuftG.translate(0, 0.16, 0);
    const N = lite ? 500 : 2600, tufts = new THREE.InstancedMesh(tuftG, toon(0x6fbf4f), N), flow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), toon(0xffffff), lite ? 80 : 360);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0, fN = 0; const FC = [0xffffff, 0xffd84d, 0xff9fc8, 0xb9a8ff].map(c => new THREE.Color(c));
    for (let k = 0; k < 40000 && (n < N || fN < flow.count); k++) {
      const x = -62 + rnd() * 210, z = -62 + rnd() * 124, s = sample(x, z, true);
      if (s.h <= NONE || s.ny < 0.9 || islandF(x, z).f > 0.88) continue;
      const clump = Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.05 - z * 0.07);
      if (n < N && clump > -0.3) {
        e.set((rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4); q.setFromEuler(e); const k2 = 0.7 + rnd() * 0.8; sc.set(k2, k2 * (0.8 + rnd() * 0.6), k2);
        tufts.setMatrixAt(n++, mtx.compose(p.set(x, s.h - 0.05, z), q, sc));
      } else if (fN < flow.count && clump > 0.4) {
        flow.setMatrixAt(fN, mtx.compose(p.set(x, s.h + 0.12, z), q.identity(), sc.set(1, 0.7, 1))); flow.setColorAt(fN++, FC[fN % 4]);
      }
    }
    tufts.count = n; flow.count = fN; scene.add(tufts, flow);
    // cloud sea and floating cloud puffs
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: cloudTex(), fog: true }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = CLOUD_Y; scene.add(sea); vis.sea = sea;
    const puffG = new THREE.IcosahedronGeometry(1, 1), puffM = toon(0xffffff, { emissive: 0x8f88b8, emissiveIntensity: 0.25 });
    for (let k = 0; k < (lite ? 8 : 22); k++) {
      const g = new THREE.Group(), a = rnd() * Math.PI * 2, rr = 170 + rnd() * 200;
      g.position.set(40 + Math.cos(a) * rr, CLOUD_Y + 4 + rnd() * 30 * (rnd() < 0.3 ? 2 : 0.4), Math.sin(a) * rr);
      for (let b = 0; b < 5; b++) { const m = new THREE.Mesh(puffG, puffM), s = 4 + rnd() * 7; m.scale.set(s * 1.4, s * 0.8, s); m.position.set((b - 2) * 6 + rnd() * 3, rnd() * 2, rnd() * 5); g.add(m); }
      scene.add(g); vis.clouds.push({ g, v: 0.6 + rnd() * 1.2 });
    }
    return vis;
  }

  function tick(dt) {
    vis.t += dt;
    if (vis.sea) { vis.sea.material.map.offset.x += dt * 0.0012; vis.sea.material.map.offset.y += dt * 0.0006; }
    for (const c of vis.clouds) { c.g.position.x += c.v * dt; if (c.g.position.x > 400) c.g.position.x -= 720; }
    if (vis.flag) {
      const a = vis.flag.geometry.attributes.position, b = vis.flagBase;
      for (let k = 0; k < a.count; k++) { const x = b[k * 3]; a.array[k * 3 + 2] = Math.sin(x * 2.2 - vis.t * 7) * 0.18 * x / 2.2 + Math.sin(x * 4 - vis.t * 11) * 0.04 * x; }
      a.needsUpdate = true; vis.flag.geometry.computeVertexNormals();
    }
  }

  // places the player can reach for a reward sting the first time
  const SUMMITS = [
    { name: 'Old Tower', sub: '22 m up', x: TOWER.x, z: TOWER.z, r: TOWER.r2, y: TOWER.top - 0.3 },
    { name: 'Tablerock', sub: 'the high mesa', x: MESA.x, z: MESA.z, r: MESA.r - 1, y: H(MESA.x, MESA.z) - 1.5 },
    { name: 'Needle Spire', sub: 'the tallest stone', x: SPIRE.x, z: SPIRE.z, r: SPIRE.r2 - 1, y: H(SPIRE.x, SPIRE.z) - 1.5 },
    { name: 'Lower Islet', sub: 'a long glide', x: 125, z: 0, r: 22, y: 1 },
  ];
  const mesaEdge = (() => {   // QA: a spot facing the east face of the mesa (about 70°)
    const r = mesaR(0) + MESA.w + 2.5; return { x: MESA.x + r, z: MESA.z, dx: -1, dz: 0 };
  })();

  return { CELL, NONE, WALK, CLOUD_Y, FALL_Y, ISLANDS, TOWER, MESA, SPIRE, HILL, SPAWN, SUMMITS, mesaEdge, cols, trees, rocks,
    hAt, sample, query, dist, groundAt, islandF, H, build, tick, toon, softTex, outline };
})();

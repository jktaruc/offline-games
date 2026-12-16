// Skyfold test island: one heightfield (main island + islet) plus tower/rock/tree colliders.
// Physics, camera and rendering all read the same data: hAt (terrain), query (sphere contact), groundAt (support below).
window.WORLD = (() => {
  const { WINDT, PUSH, toon, paint, sway, botw, bake, mat4, grad, brickTex, softTex, cloudTex, outline, push } = STYLE;   // ../shared/stylekit.js
  const DT = (m, k, o) => window.DETAIL ? DETAIL.apply(m, k, o) : m;   // surface normal maps (shared/detail.js)
  const CELL = 1, X0 = -100, Z0 = -80, NX = 261, NZ = 153, NONE = -1000;
  const WALK = Math.cos(56 * Math.PI / 180);   // steeper than 56° = wall (climbable); 56 not 55 so the 55° bevels on Needle Spire are walkable, not a no-mans-land
  const CLOUD_Y = -22, FALL_Y = -26;
  const ISLANDS = [
    { cx: 0, cz: 0, r: 58, wob: [[3, 3.5, 0.3], [5, 2.2, 1.7], [8, 1.2, 0.4], [13, 0.6, 2.0]], depth: 46 },
    { cx: 125, cz: 0, r: 23, wob: [[2, 1.6, 1.1], [5, 1.1, 2.3], [9, 0.5, 0.2]], depth: 26 },
    { cx: -74, cz: -52, r: 18, wob: [[3, 1.0, 0.7], [5, 0.6, 2.1], [8, 0.3, 1.2]], depth: 30, town: true },   // Hearthrock, the town (town.js), joined to the main island by a rope bridge
  ];
  const TOWN = ISLANDS[2];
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
    } else if (I.town) {   // a flat plaza in the middle, a gentle rise toward the back
      const d = Math.hypot(x - I.cx, z - I.cz);
      h = 1.6 + 0.9 * sstep((d - 11) / 6) * (0.6 + 0.4 * Math.sin(Math.atan2(z - I.cz, x - I.cx) * 2 + 1));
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
  // dirt paths between the main places (reddit feedback 2026-12-11: everything reachable without climbing); the map draws them too
  const PATHS = [
    [[-37.8, -26.6], [-40, -8], [-20, 0], [0, -2], [26.5, -3]],   // bridge -> Old Tower shrine (north of Tablerock)
    [[-37.8, -26.6], [-30, -42], [-5, -40], [10, -45], [20, -20], [26.5, -3]],   // bridge -> quarry -> tower
    [[-40, -8], [-47, -3]], [[-40, -8], [-42, 12], [-40, 16]],   // Grumblethorn's hollow, Needle Spire's foot
    [[-20, 0], [-5, 25], [-2, 40]], [[26.5, -3], [35, 18], [38, 25]], [[0, -2], [14, 8]],   // the south meadow, Cragback's rise, the old start
  ];
  function pathD(x, z) {
    let d = 1e9;
    for (const P of PATHS) for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
      d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
    }
    return d;
  }
  const clearOf = (x, z, pad) => {
    if (pathD(x, z) < 2.4 + pad * 0.5) return false;   // nothing grows or sits on a path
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
    else if (ny > -0.4 && d < Q.wd) { Q.wd = d; Q.wnx = nx; Q.wny = ny; Q.wnz = nz; Q.wkind = col && col.noClimb ? 'noclimb' : kind; }   // town buildings, props and people can't be climbed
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
        if (px * px + py * py + pz * pz > 0.6 * 0.6) continue;
        consider(d, s.nx, s.ny, s.nz, s.ny < 0.8 ? 'stone' : 'grass', null);
      }
    }
    for (const c of cols) {
      const reach = colReach(c) + r + 1;
      if (Math.abs(x - c.x) > reach || Math.abs(z - c.z) > reach) continue;
      const d = sdf(c, x, y, z); if (d > r + 0.5) continue;
      const e = 0.01, gx = sdf(c, x + e, y, z) - sdf(c, x - e, y, z), gy = sdf(c, x, y + e, z) - sdf(c, x, y - e, z), gz = sdf(c, x, y, z + e) - sdf(c, x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      // people and thin props: their tops are not ground, you slide off sideways
      if (c.noStand && gy / l >= WALK) { const hx = x - c.x, hz = z - c.z, hl = Math.hypot(hx, hz) || 1; consider(d, hx / hl, 0, hz / hl, c.kind, c); continue; }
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
  const col3 = (h) => new THREE.Color(h);
  const GRASS = [col3(0x6cb64e), col3(0xa8cf5c), col3(0x4c9450)], DRY = col3(0xc9c46e), PATHC = col3(0xc8a47a), SHADE = col3(0x3f7f4f), ROCK = col3(0xc9ae92), ROCK2 = col3(0x9a7f74), EARTH = col3(0x8b6a55), MOSS = col3(0x7fb85c), MOSS2 = col3(0x5d9a48), LUSH = col3(0x3f8d47), SOIL = col3(0x6e5a3e);
  const vis = { decor: [], wisps: [], wispM: null, grass: [], cam: new THREE.Vector3(0, 0, 0), flag: null, clouds: [], layers: [], roots: [], sea: null, t: 0 };


  const dHdx = (x, z) => { const e = 0.6; return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)]; };
  const tc = new THREE.Color(), tc2 = new THREE.Color();
  function terrainColor(x, y, z, ny, f) {
    const n = Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.05 + z * 0.09);
    tc.copy(GRASS[0]).lerp(GRASS[1], sstep((n - 0.1) / 1.1)).lerp(GRASS[2], sstep((-n - 0.1) / 1.1));
    const n2 = Math.sin(x * 0.083 + 1.7) * Math.sin(z * 0.071 - 0.4) + 0.35 * Math.sin(x * 0.31 - z * 0.27);   // big sunny dry patches and cooler hollows
    tc.lerp(DRY, sstep((n2 - 0.45) / 0.6) * 0.45).lerp(SHADE, sstep((-n2 - 0.55) / 0.5) * 0.35);
    const n3 = Math.sin(x * 0.57 + Math.sin(z * 0.43) * 1.4) * Math.sin(z * 0.61 - x * 0.23);   // small light/dark grass patches (a few metres)
    tc.multiplyScalar(1 + n3 * 0.07).lerp(DRY, sstep((y - 5) / 8) * 0.12).lerp(LUSH, sstep((0.5 - y) / 3) * 0.3);   // sunny, drier rises; deep green hollows
    for (const t of trees) { const d = Math.hypot(x - t.x, z - t.z) / t.s; if (d < 4.2) tc.lerp(SHADE, (1 - sstep((d - 1.6) / 2.6)) * 0.25).lerp(SOIL, (1 - sstep((d - 0.6) / 1.1)) * 0.35); }   // canopy shade and bare soil at the roots
    for (const r of rocks) { const d = Math.hypot(x - r.x, z - r.z) - Math.max(r.sx, r.sz); if (d < 1.6) tc.lerp(MOSS2, (1 - sstep(d / 1.6)) * 0.4); }   // a mossy damp ring around boulders
    if (ny < 0.95) tc.lerp(EARTH, sstep((0.95 - ny) / 0.09) * 0.35);   // grass thins to earth before the slope turns to rock
    const band = 0.5 + 0.5 * Math.sin(y * 1.4 + Math.sin(x * 0.3) * 0.8);
    tc2.copy(ROCK).lerp(ROCK2, band * 0.7);
    tc.lerp(tc2, 1 - sstep((ny - 0.72) / 0.14));
    if (f > 0.86) tc.lerp(MOSS, sstep((f - 0.86) / 0.06) * 0.35).lerp(EARTH, sstep((f - 0.91) / 0.09) * 0.85);   // a soft mossy lip, then earth at the edge
    const pd = pathD(x, z) + 0.35 * Math.sin(x * 1.7 + z * 1.1) * Math.sin(z * 1.9 - x * 0.7);   // ragged edges
    if (pd < 2.6 && ny > 0.8) {   // a worn dirt path: trampled darker earth at the edge, lighter packed dirt in the middle
      tc.lerp(EARTH, (1 - sstep((pd - 1.3) / 1.3)) * 0.18);
      tc2.copy(PATHC).multiplyScalar(0.94 + 0.1 * Math.sin(x * 2.3 + Math.sin(z * 1.9) * 2) * Math.sin(z * 2.1 - x * 0.4)); tc.lerp(tc2, (1 - sstep((pd - 0.7) / 1.0)) * 0.78);
    }
    const td = Math.hypot(x - TOWN.cx, z - TOWN.cz);   // Hearthrock's cobbled plaza: warm stone with a darker joint pattern
    if (td < 11) { const j = Math.abs(Math.sin(x * 2.1 + Math.sin(z * 1.7))) * Math.abs(Math.sin(z * 2.3 + Math.sin(x * 1.3))); tc2.setRGB(0.84, 0.76, 0.64).lerp(col3(0xa89580), j < 0.12 ? 0.8 : 0.1 + 0.1 * Math.sin(x * 0.7 + z)); tc.lerp(tc2, 1 - sstep((td - 9.5) / 1.5)); }
    return tc;
  }

  // ground detail: layered rock strata where the slope turns to cliff (fades in with the vertex colour's rock band), soft earth bumps
  // on gentler slopes, and round cobbles on Hearthrock's plaza
  const groundDetail = m => DT(DT(m, 'rock', { scale: 0.14, str: 1.25, ao: 0.42, mask: 'dM = 1.0 - smoothstep(0.7, 0.9, dN.y) * 0.85;' }),
    'cobble', { scale: 0.42, str: 1.0, ao: 0.5, mask: `dM = (1.0 - smoothstep(${(TOWN.r * 0.5).toFixed(1)}, ${(TOWN.r * 0.6).toFixed(1)}, length(dP.xz - vec2(${TOWN.cx.toFixed(1)}, ${TOWN.cz.toFixed(1)})))) * smoothstep(0.8, 0.9, dN.y);` });
  function terrainMesh() {
    // indexed, smooth analytic normals; cells touching the rim are left out and replaced by a polar band (smooth rim, no zigzag)
    const FC = 0.9, pos = new Float32Array(NX * NZ * 3), nor = new Float32Array(NX * NZ * 3), colr = new Float32Array(NX * NZ * 3), fok = new Uint8Array(NX * NZ), idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = hs[k]; if (h <= NONE) continue;
      const { f, I } = islandF(x, z); if (f > FC) continue; fok[k] = 1;
      const [gx, gz] = dHdx(x, z), l = Math.hypot(gx, 1, gz), ny = 1 / l, c = terrainColor(x, h, z, ny, f);
      pos.set([x, h, z], k * 3); nor.set([-gx / l, ny, -gz / l], k * 3); colr.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      if (fok[a] && fok[b] && fok[c] && fok[d]) idx.push(a, d, b, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, groundDetail(paint(toon(0xffffff, { vertexColors: true }), 0.3, 0.26))); m.receiveShadow = true; m.name = 'terrain';
    return m;
  }

  function rimBand(I) {   // polar strip from the grid's edge out to the exact rim, tucked down onto the underside
    const SEG = 200, K = 10, fs = Math.max(0.74, 0.9 - 2.4 / I.r), pos = [], nor = [], colr = [], idx = [];
    for (let k = 0; k <= K; k++) for (let s = 0; s < SEG; s++) {
      const a = s / SEG * Math.PI * 2, R = islR(I, a), t = k / K, last = k === K;
      const fr = last ? 1 - 0.05 / R : fs + (1 - fs) * t, r = R * fr, x = I.cx + Math.cos(a) * r, z = I.cz + Math.sin(a) * r;
      const tuck = last ? 1.2 : 1.2 * sstep((fr - 0.95) / 0.05), h = H(x, z) - tuck;
      const [gx, gz] = dHdx(x, z), l = Math.hypot(gx, 1, gz), c = terrainColor(x, h, z, 1 / l, fr);
      pos.push(x, h, z); nor.push(-gx / l, 1 / l, -gz / l); colr.push(c.r, c.g, c.b);
    }
    for (let k = 0; k < K; k++) for (let s = 0; s < SEG; s++) {
      const a = k * SEG + s, b = k * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx);
    const p = g.attributes.position, ia = idx[0] * 3, ib = idx[1] * 3, ic = idx[2] * 3;   // face up? else flip
    const ux = p.array[ib] - p.array[ia], uz = p.array[ib + 2] - p.array[ia + 2], vx = p.array[ic] - p.array[ia], vz = p.array[ic + 2] - p.array[ia + 2];
    if (uz * vx - ux * vz < 0) { for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; } g.setIndex(idx); }
    const mt = groundDetail(paint(toon(0xffffff, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.3, 0.26));
    const m = new THREE.Mesh(g, mt); m.receiveShadow = true; m.name = 'rim'; return m;
  }

  function undersideMesh(I) {
    const SEG = 72, RINGS = 8, pos = [], colr = [], idx = [], tc3 = new THREE.Color(), top = col3(0x8b6a55), mid = col3(0x6d5678), bot = col3(0x4d4670), band = col3(0xa88268);
    for (let k = 0; k <= RINGS; k++) {
      const t = k / RINGS;
      for (let s = 0; s < SEG; s++) {
        const a = s / SEG * Math.PI * 2, R = islR(I, a) - 0.05, wob = 1 + (0.1 * Math.sin(a * 7 + k * 1.3) + 0.06 * Math.sin(a * 13 + k * 2.1)) * t;
        const rr = R * (1 - Math.pow(t, 1.35) * 0.97) * wob, bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R, y0 = H(bx, bz) - 1.2;
        const y = y0 - I.depth * Math.pow(t, 0.9) - (k ? 1.8 * Math.sin(a * 5 + k) + 1.0 * Math.sin(a * 11 + k * 3) : 0);
        pos.push(I.cx + Math.cos(a) * rr, y, I.cz + Math.sin(a) * rr);
        tc3.copy(top).lerp(mid, Math.min(1, t * 1.6)).lerp(bot, Math.max(0, t - 0.4) / 0.6);
        const st = 0.5 + 0.5 * Math.sin(y * 0.8 + Math.sin(a * 3) * 1.4 + Math.sin(a * 9) * 0.5);   // strata
        tc3.lerp(band, st * 0.28 * (1 - t * 0.6)).multiplyScalar(0.9 + 0.2 * (((s * 7 + k * 3) % 5) / 4));
        colr.push(tc3.r, tc3.g, tc3.b);
      }
    }
    for (let k = 0; k < RINGS; k++) for (let s = 0; s < SEG; s++) {
      const a = k * SEG + s, b = k * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, DT(paint(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 0.22, 0.2), 'rock', { scale: 0.09, str: 1.3, ao: 0.4 }));
  }


  function build(scene, lite, dens) {
    scene.add(terrainMesh());
    for (const I of ISLANDS) { scene.add(undersideMesh(I), rimBand(I)); }
    // hanging rocks and swaying roots under the islands
    const spike = bake([[new THREE.ConeGeometry(1, 1, 6, 1), mat4(0, -0.5, 0, Math.PI, 0, 0), (x, y) => tc.copy(col3(0x8a6f6c)).lerp(col3(0x4f4470), Math.max(0, Math.min(1, -y)))]]);
    const spMat = DT(paint(toon(0xffffff, { vertexColors: true }), 0.4, 0.2), 'rock', { scale: 0.18, str: 1.2, ao: 0.4 });
    for (const I of ISLANDS) for (let k = 0; k < (I.r > 30 ? (lite ? 6 : 14) : 5); k++) {
      const a = rnd() * Math.PI * 2, rr = I.r * (0.15 + rnd() * 0.5), m = new THREE.Mesh(spike, spMat);
      const s = 1.6 + rnd() * 3.6; m.scale.set(s, s * (2.4 + rnd() * 1.6), s); m.rotation.set((rnd() - 0.5) * 0.25, rnd() * 3, (rnd() - 0.5) * 0.25);
      m.position.set(I.cx + Math.cos(a) * rr, H(I.cx, I.cz) - I.depth * (0.5 + rnd() * 0.32), I.cz + Math.sin(a) * rr); scene.add(m);
    }
    const rootCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, -1.3, 0), new THREE.Vector3(-0.2, -2.7, 0.1), new THREE.Vector3(0.15, -4, 0)]);
    const rootG = new THREE.TubeGeometry(rootCurve, 8, 0.1, 5, false), rootM = DT(paint(toon(0x7b5a48), 0.5, 0.2), 'bark', { mode: 'obj', scale: 1.6, str: 1, ao: 0.3 });
    for (const I of ISLANDS) for (let k = 0; k < (lite ? 6 : I.r > 30 ? 26 : 8); k++) {
      const a = rnd() * Math.PI * 2, R = islR(I, a) - 0.4, bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R, g = new THREE.Group(), m = new THREE.Mesh(rootG, rootM);
      const L = 0.7 + rnd() * 1.3; m.scale.set(L * 0.8, L, L * 0.8); g.add(m); g.position.set(bx, H(bx, bz) - 1.6 - rnd() * 1.5, bz); g.rotation.y = a;
      scene.add(g); vis.roots.push({ g, ph: rnd() * 6.28, amp: 0.05 + rnd() * 0.06 });
    }
    // tower: two stacked drums, a walkable rest ledge at 12 m, windows, a flag on top
    const bt = brickTex(), stone = (ry) => { const t = bt.clone(); t.needsUpdate = true; t.repeat.set(6, ry); return DT(paint(toon(0xffffff, { map: t }), 0.5, 0.14), 'brick', { mode: 'uv', rep: [6, ry], str: 1.1, ao: 0.3 }); };
    const T = TOWER, low = new THREE.Mesh(new THREE.CylinderGeometry(T.r1, T.r1 + 0.3, T.h1 + 4, 24, 1), stone(4));
    low.position.set(T.x, T.y - 4 + (T.h1 + 4) / 2, T.z);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(T.r2, T.r2, T.h2 - T.h1, 20, 1), stone(3)); up.position.set(T.x, T.y + (T.h1 + T.h2) / 2, T.z);
    const trimMat = DT(paint(toon(0xb9a98f), 0.6, 0.12), 'rock', { scale: 0.5, str: 0.8, ao: 0.3 }), cap = toon(0x8a7fa8);
    const lip1 = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 0.15, T.r1 + 0.15, 0.35, 24), trimMat); lip1.position.set(T.x, T.mid - 0.17, T.z);
    const lip2 = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 + 0.18, T.r2 + 0.12, 0.4, 20), trimMat); lip2.position.set(T.x, T.top - 0.2, T.z);
    const lip3 = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 0.1, T.r1 + 0.28, 0.5, 24), trimMat); lip3.position.set(T.x, T.y + 0.1, T.z);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 - 0.05, T.r2 - 0.05, 0.05, 20), cap); floor.position.set(T.x, T.top + 0.01, T.z);
    for (const m of [low, up, lip1, lip2, lip3, floor]) { m.castShadow = !lite; m.receiveShadow = true; scene.add(m); }
    const winM = new THREE.MeshBasicMaterial({ color: 0x3b2f4e }), glowM = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (const [wy, wr, wa] of [[5.5, T.r1, 0.6], [5.5, T.r1, 2.7], [8.6, T.r1, 4.4], [17, T.r2, 1.2], [17, T.r2, 3.6], [17, T.r2, 5.4]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.5), winM), gl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.34), glowM);
      for (const m of [w, gl]) { m.position.set(T.x + Math.cos(wa) * (wr + (m === w ? 0.02 : 0.05)), T.y + wy, T.z + Math.sin(wa) * (wr + (m === w ? 0.02 : 0.05))); m.rotation.y = -wa; scene.add(m); }
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 6), toon(0x6b4a3a)); pole.position.set(T.x, T.top + 2.1, T.z); scene.add(pole);
    const fg = new THREE.PlaneGeometry(2.2, 1.2, 10, 3); fg.translate(1.1, 0, 0);
    const flag = new THREE.Mesh(fg, toon(0xf08a3c, { side: THREE.DoubleSide })); flag.position.set(T.x + 0.1, T.top + 3.55, T.z); scene.add(flag);
    vis.flag = flag; vis.flagBase = Float32Array.from(fg.attributes.position.array);
    // trees: soft, domed canopies lit from above, with painterly noise
    const trunkG = new THREE.LatheGeometry([[0.66, 0], [0.5, 0.3], [0.36, 0.9], [0.31, 1.9], [0.27, 2.9], [0.22, 3.9]].map(([x, y]) => new THREE.Vector2(x, y)), 9);   // flared roots, tapering trunk
    const branchG = new THREE.CylinderGeometry(0.07, 0.15, 1, 6); branchG.translate(0, 0.5, 0);
    // canopy blob: a dark inner core plus a shell of small pointed leaf cards. Card normals follow the sphere (soft painted shading),
    // colour is darker inside / low, lighter and yellower at the top, with random variation per card.
    const leafG = (() => {
      const P = [], Nn = [], C = [], rr = (() => { let z = 7; return () => { z = (z * 16807) % 2147483647; return (z - 1) / 2147483646; }; })(), core = new THREE.IcosahedronGeometry(0.7, 1).toNonIndexed(), cp = core.attributes.position, cn = core.attributes.normal;
      for (let i = 0; i < cp.count; i++) { P.push(cp.getX(i), cp.getY(i), cp.getZ(i)); Nn.push(cn.getX(i), cn.getY(i), cn.getZ(i)); C.push(0.3, 0.42, 0.5); }
      const cards = lite ? 80 : 170, v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), qz = new THREE.Quaternion(), tmp = new THREE.Vector3();
      for (let i = 0; i < cards; i++) {
        const u = rr() * 2 - 1, a = rr() * Math.PI * 2, rad = Math.sqrt(1 - u * u); v.set(rad * Math.cos(a), u, rad * Math.sin(a));
        const R = 0.74 + rr() * 0.3, len = 0.2 + rr() * 0.12, w = 0.085 + rr() * 0.04;
        qq.setFromUnitVectors(up, tmp.copy(v).add(new THREE.Vector3((rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9)).normalize()); qz.setFromAxisAngle(v, rr() * 6.28); qq.premultiply(qz);
        // a pointed leaf: stem, two widest points, a curled tip; six triangles-worth of outline in 4 triangles
        const lp = [[0, 0, 0], [-w, len * 0.38, 0.05], [w, len * 0.38, 0.05], [-w * 0.55, len * 0.75, 0.16], [w * 0.55, len * 0.75, 0.16], [0, len, 0.3]].map(q => new THREE.Vector3(...q).applyQuaternion(qq).addScaledVector(v, R));
        const top = Math.max(0, v.y), pick = rr(), lum = 0.62 + 0.38 * (v.y * 0.5 + 0.5) + (rr() - 0.5) * 0.4;
        const hue = pick < 0.2 ? [1.0, 0.95, 0.45] : pick < 0.45 ? [0.7, 1.0, 0.6] : [0.55, 0.9, 0.55];   // some yellow-green, some bright, some deep leaves
        const lv = [0.7, 0.95, 0.95, 1.15, 1.15, 1.3];
        for (const k of [0, 1, 2, 1, 4, 2, 1, 3, 4, 3, 5, 4]) {
          P.push(lp[k].x, lp[k].y, lp[k].z); Nn.push(v.x * 0.5, v.y * 0.5 + 0.5, v.z * 0.5);
          C.push(Math.min(1.2, hue[0] * lum * lv[k]), Math.min(1.2, hue[1] * lum * lv[k] * (0.9 + 0.2 * top)), hue[2] * lum * lv[k] * 0.8);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    })();
    const flutter = (m, aL) => {   // each leaf card trembles in the wind; the farther from the trunk (or the higher aL), the more
      const prev = m.onBeforeCompile; m.onBeforeCompile = sh => {
        prev(sh); sh.uniforms.uT = WINDT; sh.uniforms.uG = STYLE.WINDG;
        sh.vertexShader = 'uniform float uT; uniform float uG;\n' + (aL ? 'attribute float aL;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float lr = ${aL ? 'aL' : 'clamp(length(position) - 0.5, 0.0, 1.0)'};
          float ph = dot(position, vec3(9.1, 13.7, 7.3));
          transformed += (0.25 + 0.75 * clamp(uG, 0.0, 1.5)) * lr * 0.09 * vec3(sin(uT * 3.3 + ph), sin(uT * 2.7 + ph * 1.3) * 0.6, cos(uT * 3.9 + ph * 0.7)) + lr * 0.05 * vec3(sin(uT * 1.2 + position.y * 2.0), 0.0, cos(uT * 1.0 + position.x * 2.0));`);
      };
      const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + 'flut' + (aL ? 'L' : ''); return m;
    };
    const trunkM = DT(paint(toon(0x8a5a3c), 0.7, 0.2), 'bark', { mode: 'obj', scale: 0.55, str: 1.3, ao: 0.45 }), leafM = [0x5fb35a, 0x79c95f, 0x4f9f58].map(c => flutter(paint(toon(c, { vertexColors: true, side: THREE.DoubleSide }), 0.45, 0.2)));
    // Blender trees (art.js): once the GLB loads each tree is one trunk (root flare, branches) and one canopy mesh instead of 12 parts.
    // The canopy is the GLB's lumpy multi-clump cores plus leaf cards scattered here over their surface (aL = how much each vertex flutters).
    const canopyM = flutter(paint(toon(0x67b85c, { vertexColors: true, side: THREE.DoubleSide }), 0.45, 0.2), true), canopyArt = {};
    const canopyGeo = (v, core0) => canopyArt[v] || (canopyArt[v] = (() => {
      let sd = v === 'a' ? 11 : 23; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const core = core0.index ? core0.toNonIndexed() : core0, cp = core.attributes.position, cn = core.attributes.normal, P = [], Nn = [], C = [], L = [];
      let y0 = 1e9, y1 = -1e9; for (let i = 0; i < cp.count; i++) { y0 = Math.min(y0, cp.getY(i)); y1 = Math.max(y1, cp.getY(i)); }
      for (let i = 0; i < cp.count; i++) { const h = (cp.getY(i) - y0) / (y1 - y0); P.push(cp.getX(i), cp.getY(i), cp.getZ(i)); Nn.push(cn.getX(i), cn.getY(i), cn.getZ(i)); C.push(0.26 + 0.12 * h, 0.38 + 0.14 * h, 0.42); L.push(0); }
      const tri = cp.count / 3, area = new Float32Array(tri), A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
      let tot = 0; for (let t = 0; t < tri; t++) { A.fromBufferAttribute(cp, t * 3); B.fromBufferAttribute(cp, t * 3 + 1); Cc.fromBufferAttribute(cp, t * 3 + 2); tot += B.sub(A).cross(Cc.sub(A)).length() / 2; area[t] = tot; }
      const cards = lite ? 260 : 900, up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), qz = new THREE.Quaternion(), pt = new THREE.Vector3(), nv = new THREE.Vector3(), tmp = new THREE.Vector3(), lv = [0.7, 0.95, 0.95, 1.15, 1.15, 1.3];
      for (let i = 0; i < cards; i++) {
        let lo = 0, hi = tri - 1; const r0 = rr() * tot; while (lo < hi) { const mid = (lo + hi) >> 1; if (area[mid] < r0) lo = mid + 1; else hi = mid; }
        let u = rr(), w = rr(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
        pt.set(0, 0, 0); nv.set(0, 0, 0);
        for (const [k, f] of [[0, 1 - u - w], [1, u], [2, w]]) { pt.addScaledVector(A.fromBufferAttribute(cp, lo * 3 + k), f); nv.addScaledVector(B.fromBufferAttribute(cn, lo * 3 + k), f); }
        nv.normalize();
        const fringe = nv.y < -0.15 && rr() < 0.6, len = (fringe ? 0.36 : 0.24) + rr() * 0.14, wd = 0.1 + rr() * 0.05;   // lower cards hang longer: a leafy fringe
        const dir = tmp.copy(nv).add(new THREE.Vector3((rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9 - (fringe ? 0.9 : 0), (rr() - 0.5) * 0.9)).normalize();
        qq.setFromUnitVectors(up, dir); qz.setFromAxisAngle(dir, rr() * 6.28); qq.premultiply(qz);
        const base = pt.clone().addScaledVector(nv, 0.02 + rr() * 0.22);
        const lp = [[0, 0, 0], [-wd, len * 0.38, 0.05], [wd, len * 0.38, 0.05], [-wd * 0.55, len * 0.75, 0.16], [wd * 0.55, len * 0.75, 0.16], [0, len, 0.3]].map(q => new THREE.Vector3(...q).applyQuaternion(qq).add(base));
        const h = (base.y - y0) / (y1 - y0), pick = rr(), lum = 0.6 + 0.3 * h + 0.12 * Math.max(0, nv.y) + (rr() - 0.5) * 0.36;
        const hue = pick < 0.22 ? [1.0, 0.95, 0.45] : pick < 0.5 ? [0.7, 1.0, 0.6] : [0.55, 0.9, 0.55];   // yellow-green, bright and deep leaves
        for (const k of [0, 1, 2, 1, 4, 2, 1, 3, 4, 3, 5, 4]) {
          P.push(lp[k].x, lp[k].y, lp[k].z); Nn.push(nv.x * 0.5, nv.y * 0.5 + 0.5, nv.z * 0.5); L.push(0.5 + 0.5 * (k === 5 ? 1 : k > 2 ? 0.6 : 0));
          C.push(Math.min(1.2, hue[0] * lum * lv[k]), Math.min(1.2, hue[1] * lum * lv[k] * (0.92 + 0.16 * h)), hue[2] * lum * lv[k] * 0.8);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1));
      g.computeBoundingSphere(); return g;
    })());
    for (const [ti, t] of trees.entries()) {
      const g = new THREE.Group(), tv = 'ab'[ti % 2], parts = []; let crown; g.position.set(t.x, t.y - 0.2, t.z); g.scale.setScalar(t.s); g.rotation.y = t.x * 1.7; g.userData.ph = t.x * 0.7 + t.z;
      const tr = new THREE.Mesh(trunkG, trunkM); tr.castShadow = !lite; g.add(tr);
      // a real tree: trunk, 5 branches reaching out to separate leaf clumps, and a crown clump on top
      const nc = 5, off = (t.x * 3.1 + t.z) % 6.28, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), cq2 = new THREE.Quaternion();
      const clumps = [[0, 5.5, 0, 1.25]];
      for (let i = 0; i < nc; i++) { const a = off + i / nc * Math.PI * 2, r = 1.55 + ((i * 7 + 3) % 5) * 0.12; clumps.push([Math.cos(a) * r, 4.2 + ((i * 5) % 4) * 0.28, Math.sin(a) * r, 1.0 + ((i * 3) % 4) * 0.08]); }
      clumps.forEach(([px, py, pz, s2], i) => {
        const l = new THREE.Mesh(leafG, leafM[i % 3]); l.position.set(px, py, pz); l.scale.set(s2 * 1.15, s2 * 0.85, s2 * 1.15); l.rotation.y = i * 1.3; l.castShadow = !lite; g.add(l);
        if (i === 0) crown = [l, px, py, pz, s2];
        if (i > 0) { const sy = 3.0 + (i % 3) * 0.3; dir.set(px * 0.85, py - 0.6 - sy, pz * 0.85); const len = dir.length(); cq2.setFromUnitVectors(up, dir.normalize());
          const br = new THREE.Mesh(branchG, trunkM); br.position.set(0, sy, 0); br.quaternion.copy(cq2); br.scale.set(1, len, 1); br.castShadow = !lite; g.add(br); parts.push(br); }
      });
      const [l, px, py, pz, s2] = crown;
      ART.use(tr, `tree_${tv}_trunk`, null, on => { for (const p of parts) p.visible = !on; });   // the GLB trunk has the branches built in
      ART.use(l, `tree_${tv}_canopy`, c => canopyGeo(tv, c), on => {   // the crown clump becomes the whole canopy, in the tree's own frame
        l.position.set(on ? 0 : px, on ? 0 : py, on ? 0 : pz); l.scale.set(on ? 1 : s2 * 1.15, on ? 1 : s2 * 0.85, on ? 1 : s2 * 1.15); l.material = on ? canopyM : leafM[0];
        for (const c of g.children) if (c !== l && c !== tr && !parts.includes(c)) c.visible = !on;
      });
      scene.add(g); vis.trees = (vis.trees || []).concat(g);
    }
    // rocks: faceted, mossy on top, lighter on the sun side
    const rockCol = (x, y, z, nx, ny) => {   // warm stone, darker toward the ground, a moss cap with a ragged edge on the flat top
      const n = Math.sin(x * 7.1 + z * 3.3) * Math.sin(z * 6.3 - y * 4.1) * 0.5 + 0.5;
      tc.copy(ROCK).lerp(ROCK2, Math.min(1, Math.max(0, 0.65 - 0.5 * ny + (n - 0.5) * 0.4))).multiplyScalar(0.78 + 0.22 * sstep((y + 0.55) / 0.7));
      return tc.lerp(tc2.copy(MOSS).lerp(MOSS2, n), sstep((ny - 0.58 + (n - 0.5) * 0.3) / 0.16) * 0.85);
    }, rockG = bake([[new THREE.DodecahedronGeometry(1, 0), new THREE.Matrix4(), rockCol]]), rockArt = {};
    const rockM = [1, 0.93, 1.06].map(k => DT(paint(toon(new THREE.Color(k, k * 0.98, k * 0.96), { vertexColors: true }), 0.5, 0.22), 'rock', { scale: 0.35, str: 1.2, ao: 0.4 }));
    rocks.forEach((r, k) => {
      const m = new THREE.Mesh(rockG, rockM[k % 3]); m.position.set(r.x, r.y, r.z); m.scale.set(r.sx * 1.12, r.sy * 1.12, r.sz * 1.12); m.rotation.y = r.rot;
      m.castShadow = !lite; m.receiveShadow = true; scene.add(m);
      const an = 'rock_' + 'abc'[k % 3]; ART.use(m, an, g => rockArt[an] || (rockArt[an] = bake([[g, new THREE.Matrix4(), rockCol]])));   // Blender boulder (art.js)
    });
    // rubble at the cliff feet: small loose stones where the slope meets the grass, so cliffs don't end in a clean seam.
    // Instanced (one draw), no colliders (like the pebbles). None on Low.
    if (!lite) {
      const foot = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), mm = new THREE.Matrix4(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
        const x = X0 + i * CELL + (rnd() - 0.5), z = Z0 + j * CELL + (rnd() - 0.5), h = hAt(x, z); if (h <= NONE || islandF(x, z).f > 0.86 || pathD(x, z) < 2.5) continue;
        const [gx, gz] = dHdx(x, z); if (1 / Math.hypot(gx, 1, gz) < 0.85 || rnd() > 0.45 || !clearOf(x, z, 0.6)) continue;
        if ([[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([ox, oz]) => hAt(x + ox, z + oz) > h + 1.0)) foot.push([x, h, z]);
      }
      const rub = new THREE.InstancedMesh(rockG, DT(paint(toon(0xffffff, { vertexColors: true }), 0.5, 0.22), 'rock', { scale: 0.6, str: 1.2, ao: 0.4 }), foot.length);
      foot.forEach(([x, h, z], k) => { const s = 0.16 + Math.pow(rnd(), 1.5) * 0.36; q.setFromAxisAngle(up, rnd() * 6.3); ps.set(x, h - s * 0.2, z); sc.set(s * (1 + rnd() * 0.5), s * 0.7, s); rub.setMatrixAt(k, mm.compose(ps, q, sc)); });
      rub.castShadow = false; rub.receiveShadow = true; scene.add(rub);
      ART.use(rub, 'rock_b', g => rockArt.rock_b || (rockArt.rock_b = bake([[g, new THREE.Matrix4(), rockCol]])));
      vis.rubble = foot.length;
    }
    // meadow decorations around the spawn: mushroom clusters at tree roots, ferns in the shade, pebbles by the paths, one fallen log.
    // Instanced (one draw each), no collision; Blender meshes from art.js with simple primitives as the fallback. Low keeps about a quarter.
    {
      let sd = 4242; const dr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   // own seed: grass and flowers keep their layout
      const S = SPAWN, R = 48, K = lite ? 0.25 : 1, I4 = new THREE.Matrix4();
      const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
      const free = (x, z, pad) => {
        if (Math.hypot(x - S.x, z - S.z) > R + 8 || Math.hypot(x - S.x, z - S.z) < 3.5 || pathD(x, z) < 1.8 || islandF(x, z).f > 0.84 || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r1 + 1) return false;
        if (trees.some(t => Math.hypot(x - t.x, z - t.z) < 0.75 * t.s + pad) || rocks.some(r => Math.hypot(x - r.x, z - r.z) < Math.max(r.sx, r.sz) * 1.1 + pad)) return false;
        const s = sample(x, z, true); return s.h > NONE && s.ny > 0.9;
      };
      const mat = () => botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), true);   // sways and bends away from the player like the flowers
      const place = (im, spots) => { spots.forEach(([x, z, k], i) => { e.set((dr() - 0.5) * 0.12, dr() * 6.28, (dr() - 0.5) * 0.12); q.setFromEuler(e); im.setMatrixAt(i, mtx.compose(p.set(x, hAt(x, z) - 0.02, z), q, sc.set(k, k, k))); }); im.count = spots.length; im.receiveShadow = true; scene.add(im); vis.decor.push(im); };
      const near = (n, cx, cz, r0, r1, pad, k0, k1, out) => { for (let k = 0; k < n * 6 && n > 0; k++) { const a = dr() * 6.28, r = r0 + dr() * (r1 - r0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (free(x, z, pad)) { out.push([x, z, k0 + dr() * (k1 - k0)]); n--; } } return out; };
      const around = trees.filter(t => Math.hypot(t.x - S.x, t.z - S.z) < R);
      const mush = [], fern = [], peb = [];
      for (const t of around) { near(Math.round((1 + dr() * 2) * K), t.x, t.z, 0.9 * t.s, 2.2 * t.s, 0.1, 1.1, 1.8, mush); near(Math.round(2 * K + dr()), t.x, t.z, 1.4 * t.s, 3.2 * t.s, 0.2, 0.8, 1.3, fern); }
      for (const r of rocks.filter(r => Math.hypot(r.x - S.x, r.z - S.z) < R)) { near(Math.round(2 * K), r.x, r.z, Math.max(r.sx, r.sz) * 1.15, Math.max(r.sx, r.sz) + 1.6, 0.1, 0.8, 1.2, fern); near(Math.round(3 * K), r.x, r.z, Math.max(r.sx, r.sz) * 1.1, Math.max(r.sx, r.sz) + 1.2, 0, 0.8, 1.6, peb); }
      near(Math.round(14 * K), S.x, S.z, 4, R, 0.2, 1.0, 1.7, mush); near(Math.round(22 * K), S.x, S.z, 4, R, 0.3, 0.7, 1.2, fern); near(Math.round(40 * K), S.x, S.z, 4, R, 0, 0.7, 1.5, peb);
      const capCol = (x, y, z, nx, ny) => ny < -0.1 ? tc.set(0xead9b8) : tc.set(0xf3e2c4).lerp(col3(0xa8653c), sstep((ny - 0.25) / 0.6)).lerp(col3(0x8a4f30), Math.max(0, ny - 0.92) * 6);
      const stemCol = (x, y) => tc.set(0xf4e8d2).lerp(col3(0xb7a487), 1 - sstep(y / 0.08));
      const fernCol = (x, y, z) => { const r = Math.hypot(x, z), f = Math.sin(Math.atan2(z, x) * 7) * 0.5 + 0.5; return tc.set(0x4a8a44).lerp(col3(0xa6dc68), sstep(r / 0.6) * (0.7 + 0.3 * f)).lerp(col3(0xc9d86a), sstep((r - 0.45) / 0.2) * 0.25); };
      const pebCol = (x, y, z, nx, ny) => tc.set(0xb3a798).lerp(col3(0x8e8a94), (Math.sin(x * 37 + z * 23) * 0.5 + 0.5) * 0.6).multiplyScalar(0.85 + 0.25 * Math.max(0, ny));
      const upN = g => {   // soft lighting on flat fronds (like the grass), and every triangle wound to face up so the double-sided shader never flips it dark
        const n = g.attributes.normal, ps = g.attributes.position, cs = g.attributes.color, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
        for (let i = 0; i < ps.count; i += 3) {
          a.fromBufferAttribute(ps, i); b.fromBufferAttribute(ps, i + 1).sub(a); c.fromBufferAttribute(ps, i + 2).sub(a);
          if (b.cross(c).y < 0) for (const at of [ps, n, cs]) for (let k = 0; k < at.itemSize; k++) { const t = at.array[(i + 1) * at.itemSize + k]; at.array[(i + 1) * at.itemSize + k] = at.array[(i + 2) * at.itemSize + k]; at.array[(i + 2) * at.itemSize + k] = t; }
        }
        for (let i = 0; i < n.count; i++) { const nx = n.getX(i) * 0.35, nz = n.getZ(i) * 0.35, l = Math.hypot(nx, 0.9, nz); n.setXYZ(i, nx / l, 0.9 / l, nz / l); }
        return g;
      };
      const mushIm = new THREE.InstancedMesh(bake([[new THREE.CylinderGeometry(0.022, 0.03, 0.2, 6), mat4(0, 0.1, 0), stemCol], [new THREE.SphereGeometry(0.09, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat4(0, 0.19, 0, 0, 0, 0, 1, 0.7, 1), capCol]]), mat(), Math.max(1, mush.length));
      ART.use(mushIm, 'mush_cap', g => bake([[g, I4, capCol], [ART.geos.mush_stem, I4, stemCol]]));
      const fernIm = new THREE.InstancedMesh(upN(bake([0, 1, 2, 3, 4].map(k => [new THREE.ConeGeometry(0.06, 0.55, 3), mat4(Math.cos(k * 1.26) * 0.18, 0.22, Math.sin(k * 1.26) * 0.18, Math.sin(k * 1.26) * 0.6, 0, -Math.cos(k * 1.26) * 0.6, 1, 1, 0.3), fernCol]))), mat(), Math.max(1, fern.length));
      ART.use(fernIm, 'fern', g => upN(bake([[g, I4, fernCol]])));
      const pebIm = new THREE.InstancedMesh(bake([[new THREE.DodecahedronGeometry(0.12, 0), mat4(0, 0.03, 0, 0, 0, 0, 1, 0.5, 1), pebCol]]), paint(toon(0xffffff, { vertexColors: true }), 1.5, 0.15), Math.max(1, peb.length));
      ART.use(pebIm, 'pebbles', g => bake([[g, I4, pebCol]]));
      place(mushIm, mush); place(fernIm, fern); place(pebIm, peb);
      // the fallen log: the first flat, clear spot a little way from the spawn, laid along the slope
      for (let k = 0; k < 200; k++) {
        const a = 2.4 + k * 0.37, r = 9 + (k % 7), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r, ry = dr() * 3, dx = Math.cos(ry) * 1.4, dz = -Math.sin(ry) * 1.4;
        if (!free(x, z, 2) || !free(x + dx, z + dz, 0.6) || !free(x - dx, z - dz, 0.6) || pathD(x, z) < 3.5) continue;
        const bark = (x, y, z, nx, ny) => tc.set(0x7a5638).multiplyScalar(0.8 + 0.3 * (Math.sin(z * 30 + Math.sin(x * 4) * 3) * 0.5 + 0.5)).lerp(tc2.copy(MOSS).lerp(MOSS2, Math.sin(x * 5) * 0.5 + 0.5), sstep((ny - 0.45 + 0.25 * Math.sin(x * 3.1 + z * 7)) / 0.2) * 0.85);
        const wood = (x, y, z) => tc.set(0xe0b77e).lerp(col3(0xa8774a), Math.pow(Math.sin(Math.hypot(y - 0.26, z) * 55) * 0.5 + 0.5, 3) * 0.6);
        const log = new THREE.Mesh(bake([[new THREE.CylinderGeometry(0.3, 0.3, 2.8, 10), mat4(0, 0.26, 0, 0, 0, Math.PI / 2), bark]]), paint(toon(0xffffff, { vertexColors: true }), 0.8, 0.2));
        ART.use(log, 'log_bark', g => bake([[g, I4, bark], [ART.geos.log_end, I4, wood]]));
        log.position.set(x, Math.min(hAt(x + dx, z + dz), hAt(x - dx, z - dz)) - 0.1, z); log.rotation.set(0, ry, Math.atan2(hAt(x + dx, z + dz) - hAt(x - dx, z - dz), 2.8));
        log.castShadow = !lite; log.receiveShadow = true; scene.add(log); vis.decor.push(log); break;
      }
    }
    // wind-swaying grass tufts (three blades each) and flowers with stems
    // one tuft = 5 curved tapered blades (3 height segments; 2 in lite), colour darker/earthier at the root, bright at the tip
    const cB = col3(0x356f45), cT = col3(0xbadb6c), SEGS = lite ? 2 : 3, NB = lite ? 3 : 4;
    const bp = [], bn = [], bc = [];
    const SHAPES = [[0.052, 0.27, 0.07], [0.021, 0.5, 0.2], [0.034, 0.38, 0.12], [0.024, 0.44, 0.17]];   // blade [width, height, lean]: broad, slender curl, medium, thin
    for (let b = 0; b < NB; b++) {
      const ang = b / NB * Math.PI * 2 + 0.6, ca = Math.cos(ang), sa = Math.sin(ang), r0 = 0.05 + (b % 2) * 0.04, [wid, hgt, lean] = SHAPES[b];
      const rowv = [];
      for (let k = 0; k <= SEGS; k++) {
        const t = k / SEGS, w = wid * (1 - t * t * 0.97) * (k === SEGS ? 0.02 : 1), d = r0 + lean * t * t * hgt * 3, y = hgt * t;
        const cx = ca * d, cz = sa * d, px = -sa * w, pz = ca * w, c = new THREE.Color().copy(cB).lerp(cT, Math.pow(t, 0.8));
        rowv.push([[cx - px, y, cz - pz], [cx + px, y, cz + pz], c]);
      }
      const nx = sa, nz = -ca;
      for (let k = 0; k < SEGS; k++) {
        const [l0, r0v, c0] = rowv[k], [l1, r1, c1] = rowv[k + 1];
        for (const [v, c] of [[l0, c0], [r0v, c0], [l1, c1], [r0v, c0], [r1, c1], [l1, c1]]) { bp.push(...v); bn.push(nx * 0.5, 0.85, nz * 0.5); bc.push(c.r, c.g, c.b); }
      }
    }
    const tuftG = new THREE.BufferGeometry();
    tuftG.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); tuftG.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); tuftG.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    // dense continuous meadow: ~4x more tufts, split into 6 map chunks so off-screen ground is frustum-culled
    const N = lite ? 2400 : Math.round(110000 * (dens || 1)), CS = 24, grassMat = (botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide })));
    const CX = 9, CZ = 6, chunks = Array.from({ length: CX * CZ }, () => ({ m: [], c: [], r: [] }));
    const FCOL = [0xffffff, 0xffd84d, 0xff9fc8, 0xb9a8ff, 0xff8a4d, 0x7fc4ff], FPER = lite ? 40 : Math.round(750 * (dens || 1)), flows = FCOL.map((c, fi) => {
      // one shape per colour (each colour is already its own instanced mesh): daisy, buttercups, clover, lavender spike, poppy, forget-me-nots
      const C = () => col3(c), G = () => col3(0x4f9c4a), Y = () => col3(0xffe58a), stem = (x, h, z = 0, lean = 0) => [new THREE.CylinderGeometry(0.009, 0.013, h, 4), mat4(x + Math.sin(lean) * h / 2, h / 2, z, 0, 0, -lean), G];
      const leaf = (a, y) => [new THREE.CircleGeometry(0.035, 5), mat4(Math.cos(a) * 0.04, y, Math.sin(a) * 0.04, -Math.PI / 2 + 0.4, a, 0, 1.6, 0.8, 1), G];
      const parts = [
        [stem(0, 0.26), [new THREE.CylinderGeometry(0.085, 0.07, 0.012, 10), mat4(0, 0.265, 0, 0.25, 0, 0), C], [new THREE.IcosahedronGeometry(0.032, 0), mat4(0, 0.278, 0.006, 0, 0, 0, 1, 0.6, 1), Y], leaf(0.5, 0.06)],
        [stem(0, 0.3, 0, 0.12), stem(0, 0.22, 0, -0.35), [new THREE.ConeGeometry(0.05, 0.05, 6, 1, true), mat4(0.035, 0.32, 0, Math.PI, 0, 0), C], [new THREE.ConeGeometry(0.04, 0.04, 6, 1, true), mat4(-0.075, 0.23, 0, Math.PI, 0, 0), C], leaf(2, 0.08)],
        [stem(0, 0.16), [new THREE.IcosahedronGeometry(0.055, 0), mat4(0, 0.18, 0, 0, 0, 0, 1, 0.9, 1), C], leaf(0, 0.03), leaf(2.1, 0.03), leaf(4.2, 0.03)],
        [stem(0, 0.36), ...[0, 1, 2, 3, 4].map(k => [new THREE.IcosahedronGeometry(0.03 - k * 0.003, 0), mat4(0, 0.25 + k * 0.035, 0, 0, 0, 0, 1, 1.3, 1), C])],
        [stem(0, 0.32, 0, 0.1), [new THREE.ConeGeometry(0.1, 0.07, 7, 1, true), mat4(0.016, 0.35, 0, Math.PI, 0, 0), C], [new THREE.IcosahedronGeometry(0.028, 0), mat4(0.016, 0.335, 0), () => col3(0x3b2a35)]],
        [stem(0, 0.2, 0, 0.15), stem(0, 0.16, 0, -0.3), ...[[0.015, 0.21, 0], [-0.05, 0.16, 0.01], [0.04, 0.18, 0.04]].map(([x, y, z]) => [new THREE.CircleGeometry(0.03, 5), mat4(x, y, z, -Math.PI / 2 + 0.3, 0, 0), C]), [new THREE.IcosahedronGeometry(0.012, 0), mat4(0.015, 0.215, 0), Y]],
      ][fi];
      return new THREE.InstancedMesh(bake(parts), botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), true), FPER);
    });
    // tall seed stalks: one instanced mesh (like a flower colour) with its own seed, so the grass and flower layout stays the same; none on Low
    const SPER = lite ? 0 : Math.round(6000 * (dens || 1)), stalks = (() => {
      const P = [], C = [], col = (h) => col3(h), sc0 = col(0x5d8f45), sc1 = col(0xb9b071), hd = col(0xf0dca0), hd2 = col(0xc9a866);
      for (const [lx, top, lz] of [[0.07, 0.66, 0], [-0.05, 0.52, 0.04]]) {   // two stalks: a bent tapered quad and two crossed seed-head diamonds each
        P.push([-0.008, 0, 0, sc0], [0.008, 0, 0, sc0], [lx + 0.003, top, lz, sc1], [0.008, 0, 0, sc0], [lx + 0.003, top, lz, sc1], [lx - 0.003, top, lz, sc1]);
        for (const [ax, az] of [[1, 0], [0, 1]]) P.push([lx, top - 0.02, lz, hd2], [lx + ax * 0.024, top + 0.06, lz + az * 0.024, hd], [lx + 0.012, top + 0.16, lz, hd], [lx, top - 0.02, lz, hd2], [lx + 0.012, top + 0.16, lz, hd], [lx - ax * 0.024, top + 0.06, lz - az * 0.024, hd]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(v => v.slice(0, 3)), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => [0.3, 0.9, 0.3]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.flatMap(v => [v[3].r, v[3].g, v[3].b]), 3));
      return new THREE.InstancedMesh(g, botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), true), Math.max(1, SPER));
    })();
    let ssd = 777, sn = 0; const srnd = () => (ssd = (ssd * 16807) % 2147483647) / 2147483647;
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), fn = [0, 0, 0, 0, 0, 0];
    let n = 0; const tcol = new THREE.Color();
    for (let k = 0; k < 1200000 && (n < N || fn.some(c => c < FPER)); k++) {
      const x = -62 + rnd() * 210, z = -62 + rnd() * 124, s = sample(x, z, true);
      if (s.h <= NONE || s.ny < 0.9 || islandF(x, z).f > 0.88) continue;
      if (pathD(x, z) < 1.1) continue;   // paths stay bare
      const clump = Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.05 - z * 0.07);
      if (n < N && (clump > -1.5 || rnd() < 0.6)) {
        e.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3); q.setFromEuler(e); const k2 = 0.7 + rnd() * 0.8; sc.set(k2, k2 * (0.8 + rnd() * 0.7), k2);
        const ch = chunks[Math.min(CX - 1, Math.floor((x + 62) / CS)) * CZ + Math.min(CZ - 1, Math.floor((z + 62) / CS))]; ch.m.push(mtx.compose(p.set(x, s.h - 0.03, z), q, sc).clone()); n++;
        if (sn < SPER && srnd() < SPER / N * 1.3) { const k4 = 0.8 + srnd() * 0.5; stalks.setMatrixAt(sn++, mtx.compose(p.set(x + 0.05, s.h - 0.03, z), q, sc.set(k4, k4 * (0.85 + srnd() * 0.4), k4))); } ch.r.push(rnd()); ch.c.push(tcol.setHSL(0.25 + rnd() * 0.08 - Math.max(0, clump) * 0.025, 0.32 + rnd() * 0.22, 0.74 + rnd() * 0.2).clone());
      }
      if (rnd() < 0.05 && fn.some(c => c < FPER)) {   // flower clusters of 2-6 spread through the meadow
        const cnt = 2 + Math.floor(rnd() * 5), fc = Math.floor(rnd() * 6);
        for (let j = 0; j < cnt; j++) {
          const fi = rnd() < 0.7 ? fc : Math.floor(rnd() * 6); if (fn[fi] >= FPER) continue;
          const fx = x + (rnd() - 0.5) * 1.4, fz = z + (rnd() - 0.5) * 1.4, fs = sample(fx, fz, true); if (fs.h <= NONE || fs.ny < 0.9) continue;
          e.set(0, rnd() * 3, 0); q.setFromEuler(e); const k3 = 0.8 + rnd() * 0.8;
          flows[fi].setMatrixAt(fn[fi]++, mtx.compose(p.set(fx, fs.h - 0.02, fz), q, sc.set(k3, k3 * (0.9 + rnd() * 0.5), k3)));
        }
      }
    }
    // chunks: each tuft gets a random rank r; chunks are sorted by r so the nearest chunks show everything and far chunks only a prefix
    for (let ci = 0; ci < chunks.length; ci++) {
      const ch = chunks[ci]; if (!ch.m.length) continue;
      const ord = ch.m.map((_, i) => i).sort((i, j) => ch.r[i] - ch.r[j]), g = tuftG.clone();
      g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(ord.map(i => ch.r[i])), 1));
      const im = new THREE.InstancedMesh(g, grassMat, ord.length); ord.forEach((src, i) => { im.setMatrixAt(i, ch.m[src]); im.setColorAt(i, ch.c[src]); });
      im.computeBoundingSphere(); im.boundingSphere.radius += 3; im.frustumCulled = true;
      im.userData = { cx: -62 + (Math.floor(ci / CZ) + 0.5) * CS, cz: -62 + ((ci % CZ) + 0.5) * CS, rs: Float32Array.from(ord.map(i => ch.r[i])) };
      scene.add(im); vis.grass.push(im);
    }
    flows.forEach((f, i) => { f.count = fn[i]; scene.add(f); });
    stalks.count = sn; stalks.name = 'stalks'; scene.add(stalks);
    // cloud sea: a deep violet base, two soft translucent sheets above it, then floating cloud banks
    const baseT = cloudTex(false); baseT.repeat.set(10, 10);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: baseT, color: 0xa9aedc, fog: true }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = CLOUD_Y - 16; scene.add(sea); vis.sea = sea;
    const sheetT = cloudTex(true, 23);
    for (const [dy, rep, op, vx, vy] of [[-9, 8, 0.95, 0.03, 0.017], [0, 12, 0.88, 0.05, 0.028]].slice(0, lite ? 1 : 2)) {
      const t = sheetT.clone(); t.needsUpdate = true; t.repeat.set(rep, rep); t.offset.set(rep * 0.37 * (dy + 12), rep * 0.2);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, fog: true }));
      m.rotation.x = -Math.PI / 2; m.position.y = CLOUD_Y + dy; m.renderOrder = -1; scene.add(m); vis.layers.push({ m, vx, vy });
    }
    // clouds: billowy puff clusters with flat bottoms (white tops, grey-lilac undersides), plus thin high wisps; they drift, breathe and shrink away at the edges
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    { const pp = puffGeo.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < -0.25) pp.setY(i, -0.25 + (y + 0.25) * 0.3); } }
    const puffG = bake([[puffGeo, new THREE.Matrix4(), (x, y, z, nx, ny) => { const k = Math.max(0, Math.min(1, (y + 0.3) / 1.3)); return tc.setRGB(0.66 + 0.34 * k, 0.67 + 0.33 * k, 0.8 + 0.2 * k); }]]);
    const BANKS = lite ? 8 : 22, PER = lite ? 7 : 11, puffs = new THREE.InstancedMesh(puffG, toon(0xffffff, { vertexColors: true, emissive: 0x9a96c0, emissiveIntensity: 0.25 }), BANKS * PER);
    for (let k = 0; k < BANKS; k++) {
      let a, rr, px, pz; for (let tries = 0; tries < 40; tries++) { a = rnd() * Math.PI * 2; rr = 80 + rnd() * 330; px = 40 + Math.cos(a) * rr; pz = Math.sin(a) * rr; if (keepOut(px, pz) > 0.85) break; }
      const big = 0.7 + rnd() * 1.1, bank = { x: px, y: CLOUD_Y + 3 + rnd() * 26, z: pz, v: 0, lf: 0.03 + rnd() * 0.04, ph: rnd() * 6.28, b: [] };
      bank.v = 4 + (bank.y - CLOUD_Y) / 29 * 6;   // higher clouds ride faster wind
      const nb = Math.ceil(PER * 0.45);
      for (let b = 0; b < PER; b++) {
        const base = b < nb, sz = (base ? 3.6 + rnd() * 2.6 : 2.8 + rnd() * 3.4) * big, f = base ? (b / (nb - 1) - 0.5) : rnd() - 0.5;
        const taper = base ? 1 : 1 - Math.abs(f) * 0.9;
        bank.b.push([f * 15 * big + (rnd() - 0.5) * 2, base ? rnd() * 0.8 : (2.2 + rnd() * 3.4) * big * taper, (rnd() - 0.5) * 5 * big, sz * 1.35, sz * (base ? 0.6 : 0.85), sz, rnd() * 6.28]);
      }
      vis.clouds.push(bank);
    }
    vis.puffs = puffs; scene.add(puffs); puffs.frustumCulled = false;
    const WISPS = lite ? 6 : 16, wispM = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'), color: 0xf4f2ff, transparent: true, opacity: 0.5, depthWrite: false, fog: true, side: THREE.DoubleSide }), WISPS);   // soft flat streaks (faceted puffs showed as ghost blobs from below)
    for (let k = 0; k < WISPS; k++) vis.wisps.push({ x: -300 + rnd() * 700, y: CLOUD_Y + 70 + rnd() * 70, z: -520 + rnd() * 1040, v: 14 + rnd() * 6, s: 40 + rnd() * 60, ph: rnd() * 6.28 });
    vis.wispM = wispM; wispM.frustumCulled = false; wispM.renderOrder = -1; scene.add(wispM); updateClouds(0);
    return vis;
  }
  const cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cp = new THREE.Vector3(), cs = new THREE.Vector3();
  const keepOut = (x, z) => { let d = 1e9; for (const I of ISLANDS) d = Math.min(d, Math.hypot(x - I.cx, z - I.cz) - I.r); const t = Math.min(1, Math.max(0, (d - 8) / 50)); return t * t * (3 - 2 * t); };   // clouds dissolve before they reach an island
  const WDIR = [0.86, 0.51], fadeZ = z => { const t = Math.min(1, Math.max(0, (z + 520) / 100)) * Math.min(1, Math.max(0, (520 - z) / 100)); return t * t * (3 - 2 * t); };
  const fadeEdge = x => { const t = Math.min(1, Math.max(0, (x + 320) / 90)) * Math.min(1, Math.max(0, (400 - x) / 90)); return t * t * (3 - 2 * t); };
  function updateClouds(dt) {
    let i = 0; const t = vis.t, gust = 0.8 + 0.5 * STYLE.WINDG.value;   // slow, occasional gusts speed every cloud up together
    for (const c of vis.clouds) {
      const sp = c.v * gust; c.x += WDIR[0] * sp * dt; c.z += WDIR[1] * sp * dt; if (c.x > 400) c.x -= 720; if (c.z > 520) c.z -= 1040;
      const fd = fadeEdge(c.x) * fadeZ(c.z) * keepOut(c.x, c.z), life = 0.62 + 0.38 * Math.sin(t * c.lf + c.ph);   // clouds slowly form and thin out
      for (const b of c.b) {
        const br = 1 + 0.1 * Math.sin(t * 0.22 + b[6]) + 0.12 * Math.sin(t * 0.07 + b[6] * 1.7), k = fd * br * (b[1] > 1.5 ? life : 0.5 + 0.5 * life);
        vis.puffs.setMatrixAt(i++, cm.compose(cp.set(c.x + b[0] + Math.sin(t * 0.09 + b[6]) * 0.9, c.y + b[1] + Math.sin(t * 0.17 + b[6]) * 0.25, c.z + b[2]), cq, cs.set(b[3] * k, b[4] * k, b[5] * k)));
      }
    }
    vis.puffs.instanceMatrix.needsUpdate = true;
    if (vis.wispM) {
      let j = 0;
      for (const w of vis.wisps) { w.x += WDIR[0] * w.v * gust * dt; w.z += WDIR[1] * w.v * gust * dt; if (w.x > 400) w.x -= 720; if (w.z > 520) w.z -= 1040; const k = fadeEdge(w.x) * fadeZ(w.z) * (1 + 0.1 * Math.sin(t * 0.12 + w.ph)); vis.wispM.setMatrixAt(j++, cm.compose(cp.set(w.x, w.y, w.z), cq, cs.set(w.s * 1.6 * k, w.s * 0.07 * k, w.s * 0.35 * k))); }
      vis.wispM.instanceMatrix.needsUpdate = true;
    }
  }

  function lodGrass(cx, cy, cz) {   // show each chunk only as many tufts as its nearest point needs (matches the shader's keep fraction)
    for (const im of vis.grass) {
      const u = im.userData, h = 12, dx = Math.max(0, Math.abs(cx - u.cx) - h), dz = Math.max(0, Math.abs(cz - u.cz) - h);
      const t = Math.min(1, Math.max(0, (Math.hypot(dx, dz) - 24) / 48)), f = 1 - 0.8 * t * t * (3 - 2 * t) + 0.02;
      let lo = 0, hi = u.rs.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (u.rs[mid] < f) lo = mid + 1; else hi = mid; }
      im.count = lo; im.visible = Math.hypot(dx, dz) < 105;
    }
  }
  function tick(dt) {
    vis.t += dt; STYLE.tick(dt);
    if (vis.sea) { vis.sea.material.map.offset.x += dt * 0.012; vis.sea.material.map.offset.y += dt * 0.007; }
    for (const l of vis.layers) { l.m.material.map.offset.x += dt * l.vx; l.m.material.map.offset.y += dt * l.vy; }
    if (vis.puffs) updateClouds(dt);
    if (vis.trees) for (const g of vis.trees) { const w = Math.sin(vis.t * 0.9 + g.userData.ph) + 0.5 * Math.sin(vis.t * 2.3 + g.userData.ph * 2), gu = Math.sin(vis.t * 0.35 + g.position.x * 0.05) * 0.5 + 0.5; const wk = 0.3 + 0.7 * Math.min(1.4, STYLE.WINDG.value); g.rotation.z = (w * 0.018 + gu * 0.03) * wk; g.rotation.x = Math.sin(vis.t * 0.7 + g.userData.ph) * 0.012 * wk; }
    for (const r of vis.roots) r.g.rotation.z = Math.sin(vis.t * 0.8 + r.ph) * r.amp;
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

  return { PATHS, pathD, CELL, NONE, WALK, CLOUD_Y, FALL_Y, ISLANDS, TOWN, TOWER, MESA, SPIRE, HILL, SPAWN, SUMMITS, mesaEdge, cols, trees, rocks,
    hAt, sample, query, dist, groundAt, islandF, H, build, tick, push, lodGrass, toon, paint, softTex, outline, WINDT, vis };
})();

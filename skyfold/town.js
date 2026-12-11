// Skyfold town: Hearthrock, a small floating island joined to the main island by a rope bridge.
// Builds the bridge, plaza, cottages, stalls, windmill, Waystone and townsfolk; runs talking, the shops (Tilly's potions,
// Bram's smithy with buying and refining, Pip the trader who buys), the safe zone, waking in town and warping home.
window.TOWN = (() => {
  const W = WORLD, CB = COMBAT, S = CB.S, PL = PLAYER, P = PL.P, LT = LOOT, I0 = W.TOWN;
  const C = { x: I0.cx, z: I0.cz };
  const V3 = THREE.Vector3, col = c => new THREE.Color(c);
  const WARP_COST = 20;
  // ---------- prices (Glints) ----------
  const POTIONS = [['red', 15], ['blue', 30]];
  const score = st => (st.atk || 0) * 3 + (st.def || 0) * 4 + (st.hp || 0) * 0.6 + (st.luck || 0) * 6 + (st.regen || 0) * 20 + (st.spRegen || 0) * 25 + ((st.spPct || 0) + (st.crit || 0) + Math.max(0, st.aspd || 0)) * 300;
  const r5 = v => Math.max(5, Math.round(v / 5) * 5);
  function price(id) {   // Common 80-160, Fine 400-720, Rare ~1500+ (Rare is never sold, only bought back by Pip)
    const d = GEAR.info(id); if (!d) return 0; const t = d.tier || 0, sc = score(d.st || {});
    if (t === 0) return r5(Math.min(160, Math.max(80, 70 + sc * 3)));
    if (t === 1) return r5(Math.min(720, Math.max(400, 380 + sc * 8)));
    return r5(1500 + sc * 15);
  }
  const sellGear = g => r5(price(g.id) * 0.25 * (1 + 0.15 * (g.r || 0)));
  // refining at Bram's: Glints (gear.js) plus a material by tier
  const RMAT = ['moss', 'stone', 'cragshell'];
  const refineMat = (id, to) => { const t = (GEAR.info(id) || {}).tier || 0; return { id: RMAT[t], n: t ? Math.ceil(to / 2) : to }; };
  const STOCK = Object.values(GEAR.DEF).filter(d => d.tier < 2 && d.id !== 'sword' && !/^wren/.test(d.id)).map(d => d.id);

  // ---------- state ----------
  const T = { open: null, tab: 'buy', sel: null, near: null, msg: '', safe: false, built: false, hooks: null, npcs: [], folk: [], tags: [] };
  let scene, stat, lite, bridge = null;   // stat: every building and prop that never moves (merged per material after build)

  // ---------- small helpers for building ----------
  const OL = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
  const TM = {}, toon = c => TM[c] || (TM[c] = W.toon(c));   // one material per colour, so the static merge can batch them
  // surface detail (shared/detail.js): plaster walls, tiled roofs, plank wood, stone footings
  const DT = (m, k, o) => window.DETAIL ? DETAIL.apply(m, k, o) : m, DM = {};
  const dmat = (key, make) => DM[key] || (DM[key] = make());
  const plankM = (c, rep = [1, 1]) => dmat('pk' + c + rep, () => DT(W.toon(c), 'plank', { mode: 'uv', rep, str: 1.1, ao: 0.35 }));
  const stoneM = c => dmat('st' + c, () => DT(W.paint ? W.paint(W.toon(c), 0.8, 0.14) : W.toon(c), 'cobble', { scale: 1.3, str: 1.1, ao: 0.5 }));
  const rockM = c => dmat('rk' + c, () => DT(W.toon(c), 'rock', { scale: 0.7, str: 1.1, ao: 0.4 }));
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0, ol = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !lite; m.receiveShadow = true; parent.add(m);
    if (ol) { const o = new THREE.Mesh(geo, OL); o.scale.setScalar(ol); m.add(o); }
    return m;
  }
  const gy = (x, z) => { const g = W.groundAt(x, z, 50); return g.y > W.NONE ? g.y : 1.6; };
  const at = (a, r) => [C.x + Math.cos(a) * r, C.z + Math.sin(a) * r];
  const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
  const stripes = (a, b) => canvasTex(64, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 8, 0, 8, h); } x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, h - 3, w, 3); });
  const sign = (text, icon, bg) => canvasTex(256, 96, (x, w, h) => {
    x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 18); x.fill(); x.lineWidth = 6; x.strokeStyle = '#5a3a28'; x.stroke();
    x.fillStyle = '#fff8ea'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((icon ? icon + ' ' : '') + text, w / 2, h / 2 + 2);
  });

  // ---------- the rope bridge: walkable discs (colliders) under plank meshes, posts and sagging ropes ----------
  function buildBridge() {
    const dx = 0 - C.x, dz = 0 - C.z, L0 = Math.hypot(dx, dz), ux = dx / L0, uz = dz / L0;
    let A = null, B = null;
    for (let t = 0; t < L0; t += 0.25) {
      const x = C.x + ux * t, z = C.z + uz * t, f = W.islandF(x, z);
      if (!B && f.I === I0 && f.f > 0.8) B = { x, z, t };
      if (!A && f.I === W.ISLANDS[0] && f.f < 0.82) A = { x, z, t };
    }
    const len = A.t - B.t, yB = gy(B.x, B.z) + 0.1, yA = gy(A.x, A.z) + 0.1, n = Math.ceil(len / 0.8);
    const g = new THREE.Group(); stat.add(g);
    const wood = plankM(0xa0714f, [1, 0.5]), wood2 = plankM(0x8a5a3c, [1, 0.5]), rope = toon(0xe6d3a3);
    const pts = [], yaw = Math.atan2(ux, uz);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = B.x + ux * len * u, z = B.z + uz * len * u, y = yB + (yA - yB) * u - Math.sin(u * Math.PI) * 0.45;
      pts.push({ x, y, z });
      W.cols.push({ t: 'cyl', x, z, r: 1.2, y0: y - 0.35, y1: y, kind: 'wood', noClimb: true, bridge: true });
      const p = mesh(new THREE.BoxGeometry(2.3, 0.12, 0.62), i % 3 ? wood : wood2, g, x, y - 0.06, z); p.rotation.set(0, yaw, (Math.random() - 0.5) * 0.04);
    }
    // ramps at both ends: a few planks stepping down to the ground, each lip small enough to walk over (no jump, no hop)
    for (const [E, ox, oz, yE] of [[pts[0], -ux, -uz, pts[0].y], [pts[n], ux, uz, pts[n].y]]) {
      for (let k = 1; k <= 3; k++) {
        const x = E.x + ox * 0.55 * k, z = E.z + oz * 0.55 * k, gh = gy(x, z);
        const top = Math.max(gh + 0.02, yE + (gh + 0.02 - yE) * k / 3); if (top <= gh + 0.03) break;
        W.cols.push({ t: 'cyl', x, z, r: 0.9, y0: gh - 0.5, y1: top, kind: 'wood', noClimb: true, bridge: true });
        const p = mesh(new THREE.BoxGeometry(2.1, 0.1, 0.5), k % 2 ? wood2 : wood, g, x, top - 0.05, z); p.rotation.set(0, yaw, 0);
      }
    }
    // posts every few planks on both sides, ropes through their tops (hand rail) and along the deck edge
    const side = [-uz, ux], rails = [[], []], lows = [[], []];
    for (let i = 0; i <= n; i += 4) {
      const q = pts[i];
      [-1, 1].forEach((s, k) => {
        const x = q.x + side[0] * 1.15 * s, z = q.z + side[1] * 1.15 * s;
        mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.25, 6), wood2, g, x, q.y + 0.5, z);
        rails[k].push(new V3(x, q.y + 1.05, z)); lows[k].push(new V3(x, q.y + 0.1, z));
      });
    }
    // the rails are solid (John: you could walk through the ropes): thin posts every 0.4 m along both sides, deck to rail height
    for (let i = 0; i < pts.length - 1; i++) for (const f of [0, 0.5]) {
      const a = pts[i], b = pts[i + 1], x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f;
      for (const s of [-1, 1]) W.cols.push({ t: 'cyl', x: x + side[0] * 1.15 * s, z: z + side[1] * 1.15 * s, r: 0.1, y0: y - 0.3, y1: y + 1.05, kind: 'wood', noClimb: true, noStand: true, rail: true });
    }
    for (const set of [...rails, ...lows]) {
      const curve = new THREE.CatmullRomCurve3(set.flatMap((p, i) => i ? [new V3((set[i - 1].x + p.x) / 2, (set[i - 1].y + p.y) / 2 - 0.12, (set[i - 1].z + p.z) / 2), p] : [p]));
      mesh(new THREE.TubeGeometry(curve, set.length * 6, 0.035, 5), rope, g);
    }
    // a signpost at the main island end
    const sx = A.x + ux * 2.2 + side[0] * 2.2, sz = A.z + uz * 2.2 + side[1] * 2.2, sgy = gy(sx, sz);
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), wood2, g, sx, sgy + 1.1, sz);
    const bd = mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: sign('Hearthrock', '⌂', '#c98d4f'), side: THREE.DoubleSide }), g, sx, sgy + 1.9, sz);
    bd.rotation.y = yaw + Math.PI / 2;
    bridge = { A, B, ux, uz, len, yaw, pts };
  }

  // ---------- buildings ----------
  const ROOFS = [0xd9604a, 0x4f8fd0, 0x5fae5a, 0xe09a3c, 0x9a6fc9, 0xd0607f];
  function cottage(a, r, k) {
    const [x, z] = at(a, r), y = gy(x, z) - 0.2, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = facing(x, z, C.x, C.z); stat.add(g);
    const wall = dmat('wall', () => DT(W.paint ? W.paint(W.toon(0xf6e7c8), 0.6, 0.12) : W.toon(0xf6e7c8), 'plaster', { mode: 'uv', rep: [6, 2], str: 1.2, ao: 0.3 }));
    const beam = plankM(0x8a5a3c, [0.25, 1]), roof = dmat('roof' + k, () => DT(W.toon(ROOFS[k % ROOFS.length]), 'shingle', { mode: 'uv', rep: [14, 2.4], str: 1.3, ao: 0.45 }));
    const stone = stoneM(0xb5a996), dark = toon(0x6e4630);
    mesh(new THREE.CylinderGeometry(2.3, 2.42, 2.8, 24), wall, g, 0, 1.4, 0);
    mesh(new THREE.CylinderGeometry(2.48, 2.6, 0.55, 24), stone, g, 0, 0.12, 0);   // stone footing
    // half-timbering: posts round the wall (gaps for the door and windows), a sill and a top plate, diagonal braces between some posts
    const skip = t => Math.abs(t) < 0.42 || Math.abs(Math.abs(t) - 0.75) < 0.3;
    const posts = [];
    for (let i = 0; i < 14; i++) { const t = ((i / 14) * Math.PI * 2 + 0.22) % (Math.PI * 2) - Math.PI; if (skip(t)) continue; posts.push(t);
      const p = mesh(new THREE.BoxGeometry(0.17, 2.3, 0.1), beam, g, Math.sin(t) * 2.36, 1.55, Math.cos(t) * 2.36); p.rotation.y = t; }
    for (let i = 0; i < posts.length - 1; i++) {
      const t0 = posts[i], t1 = posts[i + 1]; if (t1 - t0 > 0.6 || i % 2) continue;
      const tm = (t0 + t1) / 2, L = Math.hypot((t1 - t0) * 2.36, 1.9), br = mesh(new THREE.BoxGeometry(0.12, L, 0.07), beam, g, Math.sin(tm) * 2.35, 1.55, Math.cos(tm) * 2.35);
      br.rotation.set(0, tm, (i % 4 ? 1 : -1) * Math.atan2((t1 - t0) * 2.36, 1.9));
    }
    mesh(new THREE.TorusGeometry(2.34, 0.09, 6, 28), beam, g, 0, 2.72, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(2.4, 0.08, 6, 28), beam, g, 0, 0.45, 0).rotation.x = Math.PI / 2;
    // tiered roof: three overlapping cones (each tier's edge overhangs the one below), a thick eave and a finial
    const RB = 2.8;
    mesh(new THREE.ConeGeometry(3.05, 2.45, 24, 1, true), roof, g, 0, RB + 1.225, 0);
    mesh(new THREE.ConeGeometry(2.2, 1.8, 22, 1, true), roof, g, 0, RB + 0.8 + 0.9, 0);
    mesh(new THREE.ConeGeometry(1.25, 1.05, 18), roof, g, 0, RB + 1.7 + 0.525, 0);
    mesh(new THREE.TorusGeometry(3.0, 0.13, 6, 30), roof, g, 0, RB + 0.02, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(3.0, 2.25, 0.08, 24, 1, true), dark, g, 0, RB - 0.02, 0);   // shadowed soffit under the eave
    mesh(new THREE.SphereGeometry(0.12, 8, 6), dark, g, 0, RB + 2.8, 0); mesh(new THREE.ConeGeometry(0.05, 0.45, 6), dark, g, 0, RB + 3.05, 0);
    // brick chimney with a cap
    const chim = dmat('chim', () => DT(W.toon(0xc08a6a), 'brick', { mode: 'uv', rep: [1.5, 1.2], str: 1.2, ao: 0.4 }));
    mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), chim, g, 1.05, RB + 1.5, -0.85); mesh(new THREE.BoxGeometry(0.7, 0.12, 0.7), stone, g, 1.05, RB + 2.3, -0.85);
    // plank door in a timber frame, with a stone step
    const doorM = plankM(0x7a4f3a, [0.6, 1.2]);
    const door = mesh(new THREE.BoxGeometry(0.95, 1.6, 0.2), doorM, g, 0, 0.85, 2.36); mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.2, 12, 1, false, 0, Math.PI), doorM, door, 0, 0.8, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
    mesh(new THREE.SphereGeometry(0.05, 6, 4), toon(0xf2c14e), door, 0.3, -0.05, 0.12);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.14, 2.15, 0.16), beam, g, s * 0.56, 1.08, 2.4);
    mesh(new THREE.BoxGeometry(1.3, 0.16, 0.18), beam, g, 0, 2.18, 2.4);
    mesh(new THREE.BoxGeometry(1.25, 0.16, 0.5), stone, g, 0, 0.12, 2.65);
    const glow = new THREE.MeshBasicMaterial({ color: 0xffd98a }), shut = plankM(ROOFS[(k + 2) % ROOFS.length], [0.4, 0.8]);
    for (const s of [-1, 1]) {
      const wx = Math.sin(s * 0.75) * 2.33, wz = Math.cos(s * 0.75) * 2.33, w = mesh(new THREE.BoxGeometry(0.6, 0.7, 0.1), glow, g, wx, 1.75, wz); w.rotation.y = s * 0.75; w.castShadow = false;
      const fr = mesh(new THREE.BoxGeometry(0.75, 0.1, 0.12), beam, w, 0, 0, 0.02); fr.castShadow = false; mesh(new THREE.BoxGeometry(0.1, 0.8, 0.12), beam, w, 0, 0, 0.02).castShadow = false;
      mesh(new THREE.BoxGeometry(0.8, 0.09, 0.16), beam, w, 0, 0.4, 0.03); mesh(new THREE.BoxGeometry(0.8, 0.09, 0.16), beam, w, 0, -0.4, 0.03);
      for (const q of [-1, 1]) { const sh = mesh(new THREE.BoxGeometry(0.32, 0.78, 0.05), shut, w, q * 0.52, 0, 0.06); sh.rotation.y = q * 0.35; }   // open shutters
      const box = mesh(new THREE.BoxGeometry(0.85, 0.22, 0.3), beam, w, 0, -0.5, 0.15);
      for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.09, 6, 4), toon([0xff7aa8, 0xffd84d, 0xffffff, 0xb9a8ff][(i + k) % 4]), box, -0.3 + i * 0.2, 0.15, 0);
    }
    W.cols.push({ t: 'cyl', x, z, r: 2.45, y0: y - 1, y1: y + 2.9, kind: 'wood', noClimb: true }, { t: 'cyl', x, z, r: 1.6, y0: y + 2.8, y1: y + 4.1, kind: 'wood', noClimb: true }, { t: 'cyl', x, z, r: 0.7, y0: y + 4, y1: y + 5, kind: 'wood', noClimb: true });
  }
  function stall(a, r, o) {
    const [x, z] = at(a, r), y = gy(x, z), yaw = facing(x, z, C.x, C.z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; stat.add(g);
    const wood = plankM(0xa0714f, [1.5, 1]), dark = plankM(0x7a4f3a, [1.5, 0.3]);
    mesh(new THREE.BoxGeometry(2.6, 0.95, 0.9), wood, g, 0, 0.48, 0.35);
    mesh(new THREE.BoxGeometry(2.8, 0.1, 1.05), dark, g, 0, 0.98, 0.35);
    for (const [px, pz] of [[-1.3, 0.8], [1.3, 0.8], [-1.3, -0.9], [1.3, -0.9]]) mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6), dark, g, px, 1.25, pz);
    const aw = mesh(new THREE.BoxGeometry(3.0, 0.06, 2.2), new THREE.MeshToonMaterial({ map: stripes(o.c1, o.c2) }), g, 0, 2.55, 0); aw.rotation.x = -0.22;
    const valance = mesh(new THREE.BoxGeometry(3.0, 0.3, 0.04), new THREE.MeshToonMaterial({ map: stripes(o.c1, o.c2) }), g, 0, 2.2, 1.13); valance.rotation.x = 0;
    const sg = mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: sign(o.sign, o.icon, o.bg), side: THREE.DoubleSide }), g, 0, 2.85, 1.16); sg.castShadow = false;
    o.goods(g);
    const sx = Math.sin(yaw), sz = Math.cos(yaw), cx = Math.cos(yaw), cz = -Math.sin(yaw);
    for (const s of [-0.7, 0.7]) W.cols.push({ t: 'cyl', x: x + sx * 0.35 + cx * s, z: z + sz * 0.35 + cz * s, r: 0.62, y0: y - 1, y1: y + 1.0, kind: 'wood', noClimb: true });
    return { x: x - sx * 0.55, z: z - sz * 0.55, yaw, front: { x: x + sx * 1.6, z: z + sz * 1.6 } };
  }
  function windmill(a, r) {
    const [x, z] = at(a, r), y = gy(x, z) - 0.3, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = facing(x, z, C.x, C.z); stat.add(g);
    mesh(new THREE.CylinderGeometry(1.25, 1.75, 6, 20), stoneM(0xe8dcc4), g, 0, 3, 0);
    mesh(new THREE.CylinderGeometry(1.85, 1.95, 0.5, 20), stoneM(0xb5a996), g, 0, 0.1, 0);
    mesh(new THREE.TorusGeometry(1.3, 0.1, 6, 22), plankM(0x8a5a3c, [0.25, 1]), g, 0, 5.95, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.ConeGeometry(1.7, 1.8, 20, 1, true), dmat('roof0', () => DT(W.toon(ROOFS[0]), 'shingle', { mode: 'uv', rep: [14, 2.4], str: 1.3, ao: 0.45 })), g, 0, 6.9, 0);
    mesh(new THREE.SphereGeometry(0.12, 8, 6), toon(0x6e4630), g, 0, 7.85, 0);
    mesh(new THREE.BoxGeometry(0.8, 1.4, 0.2), plankM(0x7a4f3a, [0.6, 1.2]), g, 0, 0.7, 1.68);
    const hub = new THREE.Group(); hub.position.set(0, 5.4, 1.45); g.add(hub); hub.userData.keep = true; mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 10), toon(0x7a4f3a), hub).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2; hub.add(b); mesh(new THREE.BoxGeometry(0.12, 3.2, 0.08), toon(0x8a5a3c), b, 0, 1.7, 0); mesh(new THREE.BoxGeometry(0.75, 2.6, 0.04), toon(0xfff6e4), b, 0.42, 1.9, 0.03); for (let j = 0; j < 4; j++) mesh(new THREE.BoxGeometry(0.8, 0.05, 0.07), toon(0x8a5a3c), b, 0.42, 0.8 + j * 0.72, 0.05); }
    W.cols.push({ t: 'cyl', x, z, r: 1.75, y0: y - 1, y1: y + 6, kind: 'stone', noClimb: true });
    T.mill = hub;
  }
  function waystone() {
    const y = gy(C.x, C.z), g = new THREE.Group(); g.position.set(C.x, y, C.z); stat.add(g);
    const stone = rockM(0xb9b1c9), rune = new THREE.MeshBasicMaterial({ color: 0x8fe6ff });
    mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.45, 8), stone, g, 0, 0.22, 0);
    mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.35, 8), stone, g, 0, 0.6, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = mesh(new THREE.BoxGeometry(0.28, 0.75, 0.2), stone, g, Math.cos(a) * 2.6, 0.35, Math.sin(a) * 2.6); s.rotation.y = -a; mesh(new THREE.BoxGeometry(0.1, 0.3, 0.02), rune, s, 0, 0.1, 0.11); }
    const cr = new THREE.Group(); cr.position.y = 2.1; g.add(cr); cr.userData.keep = true;
    mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshToonMaterial({ color: 0x8fe6ff, emissive: 0x2a8ab0 }), cr, 0, 0, 0, 1.06).scale.set(0.8, 1.5, 0.8);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.16, depthWrite: false })); cr.add(halo);
    T.crystal = cr; T.halo = halo;
    W.cols.push({ t: 'cyl', x: C.x, z: C.z, r: 1.4, y0: y - 1, y1: y + 0.78, kind: 'stone', noClimb: true });
  }
  function lantern(x, z) {
    const y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); stat.add(g);
    mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), toon(0x4a3a4a), g, 0, 1.2, 0);
    mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), toon(0x4a3a4a), g, 0, 2.5, 0);
    mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), g, 0, 2.5, 0).castShadow = false;
    W.cols.push({ t: 'cyl', x, z, r: 0.12, y0: y - 1, y1: y + 2.6, kind: 'wood', noClimb: true, noStand: true });
  }
  function bush(x, z, s) { const y = gy(x, z); const b = mesh(new THREE.IcosahedronGeometry(0.7 * s, 1), dmat('bush', () => DT(W.toon(0x5aaa55), 'bumpy', { scale: 2.2, str: 1, ao: 0.3 })), stat, x, y + 0.35 * s, z); b.scale.y = 0.75; mesh(new THREE.IcosahedronGeometry(0.45 * s, 1), toon(0x7cc757), stat, x + 0.3 * s, y + 0.6 * s, z - 0.2 * s); }

  // ---------- people: a small chibi rig per NPC (idle bob, head follows you, walkers swing their legs) ----------
  function person(o) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
    const skin = toon(o.skin || 0xffd9b8), cloth = toon(o.cloth), dark = toon(0x2c2340);
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(0.1 * s, 0.38, 0); body.add(l); mesh(new THREE.CapsuleGeometry(0.075, 0.2, 4, 8), toon(o.pants || 0x5a4a6a), l, 0, -0.17, 0, 1.08); mesh(new THREE.SphereGeometry(0.1, 8, 6), toon(0x7a4f3a), l, 0, -0.33, 0.04, 1.08).scale.set(1, 0.65, 1.3); return l; });
    const torso = mesh(new THREE.CapsuleGeometry(0.22, 0.28, 4, 12), cloth, body, 0, 0.66, 0, 1.06); torso.scale.set(1, 1, 0.85);
    if (o.apron) mesh(new THREE.BoxGeometry(0.32, 0.38, 0.04), toon(o.apron), body, 0, 0.6, 0.19);
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(0.27 * s, 0.86, 0); body.add(a); mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), cloth, a, 0, -0.16, 0, 1.08); mesh(new THREE.SphereGeometry(0.07, 8, 6), skin, a, 0, -0.32, 0); a.rotation.z = 0.15 * s; return a; });
    const head = new THREE.Group(); head.position.y = 1.18; body.add(head);
    // the player's chibi head (skull, anime face, hair pieces) in this NPC's own colours; the old sphere head is the fallback
    const kitHead = PLAYER.rig && PLAYER.rig.npcHead;
    if (kitHead) { head.add(kitHead({ skin: o.skin || 0xffd9b8, hair: o.hair, fem: o.fem, style: o.style })); head.position.y = 1.2; }
    else {
      mesh(new THREE.SphereGeometry(0.3, 16, 12), skin, head, 0, 0, 0, 1.05);
      const hair = mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), toon(o.hair), head, 0, 0.03, -0.02); hair.rotation.x = -0.25;
      for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.04, 8, 6), dark, head, 0.1 * s, 0.02, 0.27); e.scale.set(0.8, 1.2, 0.5); }
    }
    if (o.beard) mesh(new THREE.SphereGeometry(0.2, 10, 8), toon(o.hair), head, 0, -0.2, 0.17).scale.set(1, 0.8, 0.6);
    if (o.hat === 'pot') { mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.2, 12), toon(o.hatC), head, 0, 0.3, 0, 1.06); mesh(new THREE.SphereGeometry(0.08, 8, 6), toon(0xffffff), head, 0, 0.44, 0); }
    if (o.hat === 'band') mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 16), toon(o.hatC), head, 0, 0.12, 0).rotation.x = Math.PI / 2 - 0.25;
    if (o.hat === 'wide') { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16), toon(o.hatC), head, 0, 0.24, 0, 1.06); mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.22, 12), toon(o.hatC), head, 0, 0.35, 0, 1.06); }
    if (o.hat === 'hood') { const h = mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), toon(o.hatC), head, 0, 0.02, -0.04, 1.05); h.rotation.x = -0.4; }
    if (o.staff) { mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), toon(0x8a5a3c), arms[0], 0, -0.25, 0.1).rotation.x = -0.1; }
    const sc = o.scale || 1; g.scale.setScalar(sc);
    const p = Object.assign({ g, body, head, legs, arms, ph: Math.random() * 6, yaw: 0, hy: 0, walk: 0 }, o);
    return p;
  }
  function placeNPC(p, x, z, yaw) { p.x = x; p.z = z; p.y = gy(x, z); p.yaw = yaw; p.g.position.set(x, p.y, z); p.g.rotation.y = yaw; T.npcs.push(p); W.cols.push({ t: 'cyl', x, z, r: 0.32 * (p.scale || 1), y0: p.y - 0.5, y1: p.y + 1.4 * (p.scale || 1), kind: 'wood', noClimb: true, noStand: true }); return p; }

  // ---------- lines ----------
  const LINES = {
    tilly: ['Fresh potions, brewed this morning!', 'Red mends you, blue clears your head.', 'Sitting down helps too, you know. X, or the Sit button.'],
    bram: ['Steel, wood and shell. What do you need?', 'Bring me moss for Common pieces, Mossy Stone for Fine, Crag Shell for Rare.', 'Past +4 the metal fights back. It slips a level, but I never break a piece.'],
    pip: ['Got moss? Fangs? Feathers? I buy it all.', 'Old gear is worth a quarter of its price. More if it is refined.', 'Cards? Keep those, friend. Priceless.'],
    wren: ['I walked the Trial of the Sky once. The shrine by the Old Tower still hums.', 'Reach base level 10 and job level 10, then step on the shrine.', 'Bladeguard, Sparkweaver, Windrunner. Every path is a good one.'],
    waystone: ['The Waystone glows warmly. Your HP and SP are restored.', 'If you faint, you will wake here.', 'From anywhere, the Bag can warp you home for ' + WARP_COST + ' Glints.'],
    folk1: ['The bridge sways, but it has never dropped anyone. Yet.', 'Have you seen the big thorny thing to the west? Keep away from it!'],
    folk2: ['Grandpa says the islands used to be one big sky.', 'I want to be a Windrunner when I grow up!'],
    folk3: ['Lovely weather for gliding.', 'The windmill grinds flour for the whole town.'],
  };
  const line = id => { const L = LINES[id]; const k = (T.lineK[id] = ((T.lineK[id] ?? -1) + 1) % L.length); return L[k]; };
  T.lineK = {};

  function build() {
    stat = new THREE.Group(); stat.name = 'town-static'; scene.add(stat);
    buildBridge();
    waystone();
    const sh = [];
    sh.push(['tilly', stall(-2.2, 6.8, { sign: 'Potions', icon: '⚗', bg: '#d9604a', c1: '#ff8a7a', c2: '#fff6e4', goods: g => { for (let i = 0; i < 5; i++) { const c = [0xff5a4f, 0x3d86d6][i % 2], b = mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(c), g, -0.9 + i * 0.45, 1.13, 0.4, 1.08); mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 6), toon(0xf6efe0), b, 0, 0.14, 0); } } })]);
    sh.push(['bram', stall(Math.PI, 7, { sign: 'Smithy', icon: '⚒', bg: '#6a6f80', c1: '#8a90a5', c2: '#f2c14e', goods: g => { const anvil = mesh(new THREE.BoxGeometry(0.6, 0.25, 0.3), toon(0x5a5f70), g, -0.6, 1.17, 0.4, 1.06); mesh(new THREE.ConeGeometry(0.15, 0.3, 6), toon(0x5a5f70), anvil, 0.42, 0.04, 0).rotation.z = -Math.PI / 2; const sw = mesh(new THREE.BoxGeometry(0.08, 0.9, 0.03), toon(0xdfe8f2), g, 0.6, 1.5, 0.4, 1.1); sw.rotation.z = 0.25; mesh(new THREE.BoxGeometry(0.3, 0.05, 0.06), toon(0xf2c14e), sw, 0, -0.32, 0); } })]);
    sh.push(['pip', stall(2.2, 6.8, { sign: 'Trader', icon: '✦', bg: '#c98d4f', c1: '#6cc15a', c2: '#fff6e4', goods: g => { for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), toon(0xb07a5a), g, -0.8 + i * 0.8, 1.2, 0.35, 1.06).rotation.y = i; mesh(new THREE.SphereGeometry(0.26, 10, 8), toon(0xe6d3a3), g, 0.4, 1.25, 0.6, 1.06).scale.y = 0.8; } })]);
    const NPCDEF = {
      tilly: { name: 'Tilly', role: 'Potions', cloth: 0xd9604a, hair: 0xff9a5a, fem: true, style: 'bun', apron: 0xfff6e4, hat: 'band', hatC: 0x7fd05f },
      bram: { name: 'Bram', role: 'Smithy', cloth: 0x5a5f70, hair: 0x5a3a28, style: 'short', apron: 0x7a4f3a, beard: true, scale: 1.12 },
      pip: { name: 'Pip', role: 'Trader', cloth: 0x4fae6a, hair: 0x2c2340, style: 'tufted', hat: 'wide', hatC: 0xc98d4f, scale: 0.95 },
    };
    for (const [id, s] of sh) placeNPC(person(Object.assign({ id, shop: id }, NPCDEF[id])), s.x, s.z, s.yaw);
    // the Waystone talks too (a "person" with no body), Wren waits at the bridge's main-island end
    T.npcs.push({ id: 'waystone', name: 'Waystone', role: 'Rest · respawn', x: C.x, z: C.z, y: gy(C.x, C.z), noBody: true, reach: 2.9 });
    const A = bridge.A, wx = A.x + bridge.ux * 3 - bridge.uz * 2.6, wz = A.z + bridge.uz * 3 + bridge.ux * 2.6;
    placeNPC(person({ id: 'wren', name: 'Old Wren', role: 'Former knight', cloth: 0x8f89a3, hair: 0xe9e4ef, style: 'short', beard: true, hat: 'hood', hatC: 0x6a6f80, staff: true }), wx, wz, bridge.yaw + Math.PI);
    // cottages on the ring (the bridge side stays open), the windmill on the rise, lanterns, bushes
    const bridgeA = Math.atan2(bridge.uz, bridge.ux);
    [1.15, 1.95, 2.75, 3.55, 4.35, 5.15].forEach((d, k) => cottage(bridgeA + d, 12.6 + (k % 2) * 0.8, k));
    windmill(bridgeA + Math.PI + 0.05, 14.4);
    for (let k = 0; k < 6; k++) { const a = bridgeA + 0.5 + k * 1.05, [x, z] = at(a, 9.6); lantern(x, z); }
    for (let k = 0; k < 10; k++) { const a = bridgeA + 0.85 + k * 0.48, [x, z] = at(a, 16 + (k % 3) * 0.7); bush(x, z, 0.8 + (k % 3) * 0.25); }
    // townsfolk walk a loop around the plaza
    const FOLK = [
      { id: 'folk1', name: 'Hazel', role: 'Townsfolk', cloth: 0x6fb8f0, hair: 0x6b4a3a, fem: true, style: 'bob', hat: 'pot', hatC: 0xffd84d, scale: 0.98 },
      { id: 'folk2', name: 'Kip', role: 'Townsfolk', cloth: 0xffb02e, hair: 0x2c2340, style: 'tufted', scale: 0.72 },
      { id: 'folk3', name: 'Maple', role: 'Townsfolk', cloth: 0x9a6fc9, hair: 0xd9b27a, fem: true, style: 'long', hat: 'band', hatC: 0xff7aa8 },
    ];
    FOLK.forEach((o, i) => { const p = placeNPC(person(o), ...at(bridgeA + 1 + i * 2, 4.4), 0); p.walker = { a: bridgeA + 1 + i * 2, r: 4.3 + i * 0.25, dir: i % 2 ? -1 : 1, speed: 0.6 + i * 0.12, wait: 0 }; T.npcs.pop(); W.cols.pop(); T.folk.push(p); T.npcs.push(p); });
    // where you wake after fainting: beside the Waystone, facing the bridge
    const [wkx, wkz] = at(bridgeA, 3.2); W.WAKE = { x: wkx, z: wkz, yaw: Math.atan2(bridge.ux, bridge.uz) };
    // name tags
    const tags = document.getElementById('npctags');
    for (const p of T.npcs) { const d = document.createElement('div'); d.innerHTML = `${p.name}<small>${p.role || ''}</small>`; tags.appendChild(d); p.tag = d; }
    if (window.DETAIL && DETAIL.cfg.on) T.merged = DETAIL.merge(stat);   // ~400 static meshes become one draw per material
  }

  // ---------- per step: safe zone, who you can talk to, talking ----------
  function pre(inp) {
    T.safe = Math.hypot(P.pos.x - C.x, P.pos.z - C.z) < I0.r + 1 && P.pos.y > -5;
    T.near = null;
    if (document.body.classList.contains('insafe') !== T.safe) document.body.classList.toggle('insafe', T.safe);
    if (P.dead || P.state !== 'ground' && P.state !== 'act') { HUD.H.talk = ''; return; }
    let best = null, bd = 1e9;
    for (const p of T.npcs) { const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); if (d < (p.reach || 2.3) && Math.abs(P.pos.y - p.y) < 2 && d < bd) { bd = d; best = p; } }
    // near monsters, Attack stays Attack
    if (best && !best.travel && !T.safe && CB.mobs.some(m => m.alive && Math.hypot(m.x - P.pos.x, m.z - P.pos.z) < 7)) best = null;
    T.near = best; HUD.H.talk = best ? `Talk to ${best.name}` : '';
    const ta = document.getElementById('tatk'); if (ta) { const want = best ? 'Talk' : 'Attack'; if (ta.dataset.lbl !== want) { ta.dataset.lbl = want; ta.textContent = want; } }
    if (best && (inp.attack || inp.talk) && P.state === 'ground') { inp.attack = inp.talk = false; S.buf = null; talk(best); }
  }
  function talk(p) {
    AUDIO.play('talk');
    if (p.travel && window.MAP) { MAP.open(p.travel); return; }   // a Windstone (map.js)
    if (p.id === 'waystone') { S.hp = S.maxHp; S.sp = S.maxSp; CB.emit('potion', { id: 'red', n: 0, hp: true, x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z }); }
    if (p.g) p.hop = 0.3;
    if (window.QUESTS && QUESTS.talk(p, () => openShop(p))) return;   // quest talk first (a talk box), then the shop
    openShop(p);
  }

  // ---------- shop screen ----------
  const el = () => document.getElementById('shop');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = id => { const t = LT.iconTex(id); return t.image._url || (t.image._url = t.image.toDataURL()); };
  const TABS = { tilly: ['buy'], bram: ['buy', 'refine'], pip: ['sell'] };
  const TABNAME = { buy: 'Buy', refine: 'Refine', sell: 'Sell' };
  function openShop(p) {
    T.open = p; T.tab = (TABS[p.shop] || [''])[0]; T.sel = null; T.msg = (window.QUESTS && QUESTS.chat(p.id)) || line(p.id);
    el().hidden = false; draw(); T.hooks.open();
  }
  function closeShop() { if (T.pickP) return closePick(); if (!T.open) return; T.open = null; el().hidden = true; T.hooks.close(); }
  // Quest / Shop / Leave for a shopkeeper who also has a quest for you (quests.js asks)
  function pick(p, title, onQuest) {
    let d = document.getElementById('tpick');
    if (!d) { d = document.createElement('div'); d.id = 'tpick'; d.className = 'screen'; d.hidden = true; d.innerHTML = '<div class="panel"></div>'; document.body.appendChild(d); }
    T.pickP = p;
    const role = p.role ? `<small>${p.role}</small>` : '';
    d.firstChild.innerHTML = `<h2>${p.name}${role}</h2><p class="tag">What do you want?</p>
      <button class="primary" data-k="q">Quest<small>${title}</small></button><button data-k="s">Shop</button><button class="ghostbtn" data-k="x" data-do="close">Leave</button>`;
    d.firstChild.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; closePick(); AUDIO.play('click');
      if (k === 'q') onQuest(); else if (k === 's') openShop(p);
    };
    d.hidden = false; T.hooks.open();
  }
  function closePick() { const d = document.getElementById('tpick'); if (d) d.hidden = true; if (T.pickP) { T.pickP = null; T.hooks.close(); } }
  function removeGear(gi) {
    LT.L.gear.splice(gi, 1);
    for (const sl in LT.L.eq) { const v = LT.L.eq[sl]; if (v === gi) LT.L.eq[sl] = null; else if (v !== null && v !== undefined && v > gi) LT.L.eq[sl] = v - 1; }
  }
  function draw() {
    const p = T.open; if (!p) return; const L = LT.L, tabs = TABS[p.shop] || [];
    let h = `<div class="bhead"><b>${esc(p.name)} <small class="srole">${esc(p.role || '')}</small></b><span class="sgl"><i class="ic glint"></i> ${L.glints}</span><button class="bx" data-do="close" aria-label="Close">✕</button></div>
      <p class="ssay">“${esc(T.msg)}”</p>`;
    if (tabs.length > 1) h += `<div class="btabs">${tabs.map(t => `<button data-tab="${t}" class="${T.tab === t ? 'on' : ''}">${TABNAME[t]}</button>`).join('')}</div>`;
    h += '<div class="bbody">';
    if (p.shop === 'tilly') {
      h += `<div class="blist">${POTIONS.map(([id, c]) => { const it = LT.ITEMS[id]; return `<div class="srow"><img src="${icon(id)}" alt=""><span><b>${esc(it.name)}</b><small>${esc(it.desc)} You have ${LT.count(id)}.</small></span><button class="bact ${L.glints < c ? 'no' : ''}" data-buy="${id}" data-n="1">${c} <i class="ic glint"></i></button><button class="bact ${L.glints < c * 5 ? 'no' : ''}" data-buy="${id}" data-n="5">×5 · ${c * 5}</button></div>`; }).join('')}</div>`;
    } else if (p.shop === 'bram' && T.tab === 'buy') {
      const rows = STOCK.slice().sort((a, b) => GEAR.info(a).tier - GEAR.info(b).tier || GEAR.SLOTS.indexOf(GEAR.info(a).slot) - GEAR.SLOTS.indexOf(GEAR.info(b).slot));
      h += `<p class="bnote">Common and Fine pieces. Rare ones only come from monsters.</p><div class="blist">${rows.map(id => { const d = GEAR.info(id), c = price(id), it = LT.ITEMS[id], ok = GEAR.canUse(it);
        return `<div class="srow t${d.tier} ${ok ? (GEAR.mine(id) ? 'mine' : '') : 'no'}"><img src="${icon(id)}" alt=""><span><b>${esc(d.name)}${GEAR.mine(id) ? ' <i class="son">Your job</i>' : ''}</b><small>${GEAR.TIERS[d.tier].name} ${GEAR.KINDNAME[d.slot === 'acc1' || d.slot === 'acc2' ? 'acc' : d.slot] || ''} · ${esc(GEAR.statText(id, 0))}${ok ? '' : ` · <em>${GEAR.jobOnly(id)}</em>`}</small></span><button class="bact ${L.glints < c ? 'no' : ''}" data-buy="${id}" data-n="1">${c} <i class="ic glint"></i></button></div>`; }).join('')}</div>`;
    } else if (p.shop === 'bram') {
      h += `<p class="bnote">+1 to +4 always work. Past +4 a piece can slip back a level, but it never breaks.</p><div class="blist">${L.gear.map((g, gi) => { const d = GEAR.info(g.id); if (!d) return ''; const inf = GEAR.refineInfo(g.id, g.r || 0), on = LT.eqKey(gi);
        if (!inf) return `<div class="srow t${d.tier}"><img src="${icon(g.id)}" alt=""><span><b>${esc(d.name)} +${g.r}</b><small>Fully refined.</small></span></div>`;
        const m = refineMat(g.id, inf.to), have = LT.count(m.id), ok = L.glints >= inf.cost && have >= m.n;
        return `<div class="srow t${d.tier}"><img src="${icon(g.id)}" alt=""><span><b>${esc(d.name)}${g.r ? ' +' + g.r : ''}${on ? ' <i class="son">On</i>' : ''}</b><small>To +${inf.to}: ${inf.cost} <i class="ic glint"></i> + ${m.n} ${esc(LT.ITEMS[m.id].name)} (you have ${have})${inf.chance < 1 ? ` · ${Math.round(inf.chance * 100)} %` : ''}</small></span><button class="bact ${ok ? '' : 'no'}" data-refine="${gi}">Refine</button></div>`; }).join('')}</div>`;
    } else if (p.shop === 'pip') {
      const mats = Object.keys(L.inv).filter(id => LT.ITEMS[id] && LT.ITEMS[id].kind === 'mat');
      const gear = L.gear.map((g, gi) => [g, gi]).filter(([, gi]) => !LT.eqKey(gi));
      h += mats.length || gear.length ? '' : '<p class="bnone">Nothing to sell yet. Materials and spare gear show up here.</p>';
      if (mats.length) h += `<p class="bnote">Materials</p><div class="blist">${mats.map(id => { const it = LT.ITEMS[id], n = L.inv[id]; return `<div class="srow"><img src="${icon(id)}" alt=""><span><b>${esc(it.name)} ×${n}</b><small>${it.value} <i class="ic glint"></i> each</small></span><button class="bact" data-sell="${id}" data-n="1">Sell 1</button>${n > 1 ? `<button class="bact" data-sell="${id}" data-n="${n}">All · ${it.value * n}</button>` : ''}</div>`; }).join('')}</div>`;
      if (gear.length) h += `<p class="bnote">Spare gear (what you wear is not listed)</p><div class="blist">${gear.map(([g, gi]) => { const d = GEAR.info(g.id); if (!d) return ''; return `<div class="srow t${d.tier}"><img src="${icon(g.id)}" alt=""><span><b>${esc(d.name)}${g.r ? ' +' + g.r : ''}</b><small>${GEAR.TIERS[d.tier].name}${g.cards && g.cards.length ? ' · the card inside is lost' : ''}</small></span><button class="bact" data-sellg="${gi}">${sellGear(g)} <i class="ic glint"></i></button></div>`; }).join('')}</div>`;
    } else {
      h += `<p class="bnote">${p.id === 'waystone' ? 'Hearthrock’s Waystone. You will wake here if you faint.' : ''}</p><button class="bact" data-do="close">Bye</button>`;
    }
    el().querySelector('.panel').innerHTML = h + '</div>';
  }
  function act(t) {
    const d = t.dataset, L = LT.L; let snd = 'click', changed = false;
    if (d.do === 'close') { closeShop(); return; }
    if (d.tab) { T.tab = d.tab; }
    if (d.buy) {
      const n = +d.n || 1, c = (POTIONS.find(q => q[0] === d.buy) || [0, price(d.buy)])[1] * n;
      if (L.glints < c) { snd = 'deny'; T.msg = 'You need ' + (c - L.glints) + ' more Glints.'; }
      else { L.glints -= c; LT.add(d.buy, n); snd = 'buy'; changed = true; T.msg = n > 1 ? `${n} of them. Thank you!` : 'Thank you! Come back soon.'; BLOG.add('glints', `Bought ${n > 1 ? n + ' ' : ''}${LT.ITEMS[d.buy].name} for ${c} Glints`); }
    }
    if (d.sell) {
      const it = LT.ITEMS[d.sell], n = Math.min(+d.n || 1, LT.count(d.sell));
      for (let i = 0; i < n; i++) LT.take(d.sell); L.glints += it.value * n; snd = 'buy'; changed = true; T.msg = 'Pleasure doing business!'; BLOG.add('glints', `Sold ${n} ${it.name} for ${it.value * n} Glints`);
    }
    if (d.sellg !== undefined) {
      const gi = +d.sellg, g = L.gear[gi]; if (g && !LT.eqKey(gi)) { const v = sellGear(g); removeGear(gi); L.glints += v; snd = 'buy'; changed = true; T.msg = 'I will find it a good home.'; BLOG.add('glints', `Sold ${LT.ITEMS[g.id].name} for ${v} Glints`); }
    }
    if (d.refine !== undefined) {
      const gi = +d.refine, g = L.gear[gi], inf = g && GEAR.refineInfo(g.id, g.r || 0);
      if (inf) {
        const m = refineMat(g.id, inf.to), nm = LT.ITEMS[g.id].name;
        if (LT.count(m.id) < m.n) { snd = 'deny'; T.msg = `I need ${m.n} ${LT.ITEMS[m.id].name} for that.`; }
        else { const r = LT.refine(gi); if (!r || r.err) { snd = 'deny'; T.msg = r ? r.err + '.' : 'Hm.'; } else { for (let i = 0; i < m.n; i++) LT.take(m.id); changed = true; snd = r.ok ? 'rare' : 'deny'; T.msg = r.ok ? `There! ${nm} +${r.r}.` : `It slipped... back to +${r.r}. Not broken, though.`; BLOG.add(r.ok ? 'rare' : 'hurt', r.ok ? `${nm} is now +${r.r}!` : `Refine failed: ${nm} dropped to +${r.r}`); } }
      }
    }
    if (changed) { CB.derive(false); T.hooks.save(); }
    AUDIO.play(snd); draw();
  }

  // ---------- warp home (from the bag) ----------
  function warpHome() {
    if (P.dead) return 'Not while fainted';
    if (JOBS.TR && JOBS.TR.st !== 'off') return 'Not during the trial';
    if (S.calm < 3 || CB.mobs.some(m => m.alive && m.aggro)) return 'Not in the middle of a fight';
    if (T.safe) return 'You are already in Hearthrock';
    if (LT.L.glints < WARP_COST) return `Warping home costs ${WARP_COST} Glints`;
    LT.L.glints -= WARP_COST; S.sit = false; P.sit = false; S.lock = null; S.auto = false;
    PL.place(W.WAKE.x, W.WAKE.z, W.WAKE.yaw); P.respawn = -0.5; P.fade = 1; CAMERA.set(W.WAKE.yaw, 0.25);
    for (const m of CB.mobs) if (m.alive) { m.st = 'return'; m.aggro = false; }
    AUDIO.play('warp'); BLOG.add('rare', `Warped home to Hearthrock (${WARP_COST} Glints)`); T.hooks.save();
    return null;
  }

  // ---------- render: idle motion, walkers, name tags, windmill, Waystone ----------
  const v = new V3();
  let sheath = 1;
  function animate(dt, t, camera) {
    // weapons are put away in town: the sword/staff (right wrist) and a bow (left arm) shrink away, and grow back outside
    const rg = PL.rig, want = T.safe && !P.dead ? 0 : 1;
    if (rg && rg.wrist && sheath !== want) {
      sheath = want ? Math.min(1, sheath + dt * 4) : Math.max(0, sheath - dt * 4);
      const k = Math.max(0.001, sheath * sheath * (3 - 2 * sheath));
      rg.wrist.scale.setScalar(k);
      for (const c of rg.armL.children) if (c.userData.weapon) c.scale.setScalar(k);
    }
    if (!T.built) return;
    if (T.mill) T.mill.rotation.z += dt * 0.7;
    if (T.crystal) { T.crystal.rotation.y += dt * 0.9; T.crystal.position.y = 2.1 + Math.sin(t * 1.6) * 0.12; T.halo.material.opacity = 0.13 + 0.06 * Math.sin(t * 2.3);
      T.crystal.visible = T.crystal.getWorldPosition(T.cwp || (T.cwp = new THREE.Vector3())).distanceTo(CAMERA.pos) > 1.4; }   // no collider, so the camera can sit inside it: hide it then
    const paused = !!T.open;
    for (const p of T.npcs) {
      if (p.noBody) continue;
      if (p.walker && !paused && !(T.open === p)) {   // a slow loop around the plaza; stops to chat when you are close
        const w = p.walker, close = Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 2.6;
        if (close || w.wait > 0) { w.wait = close ? 1.5 : w.wait - dt; p.walk += (0 - p.walk) * Math.min(1, dt * 6); }
        else { w.a += w.dir * w.speed * dt / w.r; const [nx, nz] = at(w.a, w.r); p.yaw = Math.atan2(nx - p.x, nz - p.z); p.x = nx; p.z = nz; p.y = gy(nx, nz); p.walk += (1 - p.walk) * Math.min(1, dt * 4); if (Math.random() < dt * 0.05) w.wait = 2 + Math.random() * 2; }
        p.g.position.set(p.x, p.y, p.z);
      }
      p.ph += dt * (p.walk > 0.3 ? 9 : 2.2);
      const sw = Math.sin(p.ph) * 0.6 * (p.walk || 0);
      p.legs[0].rotation.x = sw; p.legs[1].rotation.x = -sw; p.arms[0].rotation.x = -sw * 0.8; p.arms[1].rotation.x = sw * 0.8;
      p.body.position.y = (p.walk > 0.3 ? Math.abs(Math.cos(p.ph)) * 0.05 : Math.sin(p.ph) * 0.015) + (p.hop > 0 ? Math.sin((0.3 - p.hop) / 0.3 * Math.PI) * 0.15 : 0); if (p.hop > 0) p.hop -= dt;
      // face the player when near (the body turns slowly, the head first)
      const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      const near = d < 5 && !p.walker || d < 2.6;
      let ry = p.g.rotation.y; const turn = ((near ? want : p.yaw) - ry + Math.PI * 3) % (Math.PI * 2) - Math.PI; ry += turn * Math.min(1, dt * (near ? 3 : 6)); p.g.rotation.y = ry;
      if (p.arms && T.open === p) p.arms[1].rotation.z = -0.4 - Math.abs(Math.sin(t * 6)) * 0.6; else p.arms[1].rotation.z = -0.15;
    }
    // name tags over people within 14 m
    for (const p of T.npcs) {
      const d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z), show = d < 16 && !paused;
      if (show) { v.set(p.x, p.y + (p.noBody ? 3.4 : 1.75 * (p.scale || 1)), p.z).project(camera); }
      const vis = show && v.z < 1;
      p.tag.style.display = vis ? '' : 'none';
      if (vis) { p.tag.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`; p.tag.classList.toggle('near', p === T.near); }
    }
  }

  function init(sc, isLite, hooks) {
    scene = sc; lite = isLite; T.hooks = hooks;
    // the safe zone: monsters ignore you in town (combat and monsters read S.off as "monsters stand down")
    let off = !!S.off; Object.defineProperty(S, 'off', { get: () => off || T.safe, set: v2 => { off = v2; }, enumerable: true, configurable: true });
    el().addEventListener('click', e => { const t = e.target.closest('button'); if (t && T.open) act(t); });
    if (AUDIO.add) {
      const { tone, nz, chime } = AUDIO.fx;
      AUDIO.add('buy', () => { chime([1319, 1760], { gap: 0.06, dur: 0.3, gain: 0.05 }); nz({ type: 'highpass', f: 5000, q: 0.5, gain: 0.04, dur: 0.12 }); });
      AUDIO.add('talk', () => { tone({ type: 'triangle', f: 660, f2: 880, dur: 0.06, gain: 0.04, bus: 'ui' }); tone({ type: 'triangle', t: 0.07, f: 990, dur: 0.05, gain: 0.03, bus: 'ui' }); });
      AUDIO.add('dropRare', () => { chime([1047, 1319, 1568], { gap: 0.05, dur: 0.5, gain: 0.045 }); });
      AUDIO.add('warp', () => { nz({ f: 300, f2: 3000, q: 2, gain: 0.12, a: 0.1, dur: 0.7 }); chime([523, 784, 1047, 1568], { gap: 0.08, dur: 0.8, gain: 0.06 }); });
    }
    build(); T.built = true;
  }
  return { T, C, WARP_COST, init, pre, animate, warpHome, openShop, closeShop, pick, isOpen: () => !!T.open || !!T.pickP, price, sellGear, refineMat, removeGear, act, draw, get bridge() { return bridge; }, safe: () => T.safe };
})();

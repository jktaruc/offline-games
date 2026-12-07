// Jeepney City: town traffic (cars, tricycles, other jeepneys) and pedestrians.
// Vehicles keep right on the road grid, follow one-way streets, stop at red lights, queue behind whatever is ahead
// (you included) and wait for a clear box at intersections without lights. Pedestrians walk the sidewalks and cross
// at the zebra crossings of lit intersections while cross traffic has the red.
window.NPC = api => {
  const { scene, W, P, makeJeep, person, rules, pax, toast, sfx } = api;
  let appeal = () => 0;   // career sets this: how attractive your jeepney is (0..5)
  const { N, ROAD, LANE, BLOCK } = W;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
  const BOX = ROAD / 2;                       // half-size of an intersection box
  const STOP_AT = ROAD / 2 + 4;               // where a car's centre stops before a red light (behind line + crossing)
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const lightAt = (m, k, axis) => W.lights.find(L => (axis === 'x' ? near(L.x, W.roadC(m)) && near(L.z, W.roadC(k)) : near(L.z, W.roadC(m)) && near(L.x, W.roadC(k))));
  const laneOff = (axis, dir) => (axis === 'x' ? dir * LANE : -dir * LANE);   // keep right: offset of the lane from the road centre
  const oneWayOK = (axis, k, dir) => !W.ONE_WAY.some(o => o.axis === axis && o.index === k && o.dir !== dir);

  // ---------- vehicles ----------
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const box = (g, w, h, l, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); b.position.set(x, y, z); g.add(b); return b; };
  const tyre = mat(0x1b1b1b), glass = mat(0x2c3e50);
  // Poly Pizza CC0 models (game.js fills window.PROPS); box versions until then
  const propCar = () => { const P = window.PROPS; if (!P) return null; const g = pick([P.hatch, P.wagon, P.taxi, P.hatch]).clone(); g.userData.prop = true; return g; };
  function carMesh() {
    const pc = propCar(); if (pc) return pc;
    const g = new THREE.Group(), body = mat(pick([0xe0e0e0, 0x263238, 0xc62828, 0x1565c0, 0x9e9e9e, 0xfafafa, 0x2e7d32]));
    box(g, 1.8, 0.8, 4.3, body, 0, 0.75, 0); box(g, 1.6, 0.65, 2.2, glass, 0, 1.45, -0.2); box(g, 1.62, 0.08, 2.0, body, 0, 1.8, -0.2);
    for (const [x, z] of [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]]) box(g, 0.3, 0.6, 0.6, tyre, x, 0.3, z);
    return g;
  }
  function trikeMesh() {   // motorcycle with a covered sidecar on its left (keep right: the sidecar faces the curb in PH? it's on the right)
    const g = new THREE.Group(), body = mat(pick([0x1565c0, 0xc62828, 0xffb300, 0x2e7d32, 0x6a1b9a]));
    box(g, 0.35, 0.7, 1.9, mat(0x37474f), -0.45, 0.6, 0); box(g, 0.3, 0.6, 0.6, tyre, -0.45, 0.3, 0.75);
    box(g, 1.2, 1.4, 1.9, body, 0.45, 1.0, 0); box(g, 1.3, 0.1, 2.3, body, 0.3, 1.95, -0.1); box(g, 1.0, 0.6, 0.05, glass, 0.45, 1.4, 0.96);
    box(g, 0.3, 0.6, 0.6, tyre, 0.9, 0.3, -0.4);
    const rider = person(pick([0xffffff, 0xffd400, 0x4caf50]), 0x8d5a3b); rider.scale.setScalar(0.8); rider.position.set(-0.45, 0.25, -0.3); rider.userData.ring.visible = false; g.add(rider);
    return g;
  }
  const TYPES = [
    { kind: 'car', len: 4.4, wid: 1.9, cruise: [9, 12], make: carMesh, weight: 10 },
    { kind: 'trike', len: 2.4, wid: 2.0, cruise: [6, 8], make: trikeMesh, weight: 8 },
    { kind: 'jeep', len: 7.6, wid: 2.3, cruise: [8, 10], make: makeJeep, weight: 4 },
  ];
  const cars = [], peds = [], rivals = [];   // rivals: other jeepneys on YOUR route, racing you for passengers
  const LISTS = [cars, rivals];

  function placeCar(c, axis, k, dir, t) {
    Object.assign(c, { axis, k, dir, t, plan: null, shift: 0, over: null, waitT: 0 });
    const p = pos(c); c.mesh.position.set(p.x, 0, p.z); c.mesh.rotation.y = heading(c);
  }
  // shift 0 = own (right) lane, 1 = fully in the oncoming lane while overtaking
  const pos = c => { const off = laneOff(c.axis, c.dir) * (1 - 2 * (c.shift || 0)); return c.axis === 'x' ? { x: c.t, z: W.roadC(c.k) + off } : { x: W.roadC(c.k) + off, z: c.t }; };
  // is the oncoming lane clear for `len` metres ahead of car c (and a little behind)?
  function oncomingClear(c, len) {
    for (const L of LISTS) for (const o of L) if (o !== c && o.axis === c.axis && o.k === c.k && (o.dir !== c.dir || o.shift > 0)) { const f = (o.t - c.t) * c.dir; if (f > -10 && f < len) return false; }
    const d = dirVec(c), rx = P.x - c.mesh.position.x, rz = P.z - c.mesh.position.z, f = rx * d.x + rz * d.z, lat = rx * -d.z + rz * d.x;
    return !(f > -10 && f < len && lat < -2);   // the player's jeep in the oncoming lane
  }
  const dirVec = c => (c.axis === 'x' ? { x: c.dir, z: 0 } : { x: 0, z: c.dir });
  const heading = c => Math.atan2(dirVec(c).x, dirVec(c).z);
  function spawnCar(type) {
    for (let tries = 0; tries < 50; tries++) {
      const axis = pick(['x', 'z']), k = (Math.random() * (N + 1)) | 0, dir = pick([1, -1]);
      if (!oneWayOK(axis, k, dir)) continue;
      const seg = (Math.random() * N) | 0, t = W.roadC(seg) + rnd(BOX + 8, W.CELL - BOX - 8);
      const c = { type, len: type.len, wid: type.wid, v: 0, cruise: rnd(...type.cruise), mesh: type.make() };
      c.mesh.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
      if (type.kind !== 'jeep') { const sh = W.softShadow(type.wid + 1, type.len + 1); c.mesh.add(sh); }   // jeepneys bring their own
      placeCar(c, axis, k, dir, t);
      const p = pos(c);
      if (Math.hypot(p.x - P.x, p.z - P.z) < 40 || cars.some(o => Math.hypot(o.mesh.position.x - p.x, o.mesh.position.z - p.z) < 14)) { continue; }
      scene.add(c.mesh); cars.push(c); return c;
    }
  }
  const total = TYPES.reduce((a, t) => a + t.weight, 0);
  const spawnAny = () => { let r = Math.random() * total; return spawnCar(TYPES.find(t => (r -= t.weight) < 0)); };
  for (let n = 0; n < 22; n++) n < 14 ? spawnCar(n < 3 ? TYPES[2] : n < 9 ? TYPES[1] : TYPES[0]) : spawnAny();   // a guaranteed mix, then random
  // rush hour: add vehicles out of sight, or quietly retire ones far from the player
  function setCount(n) {
    if (cars.length < n) spawnAny();
    else if (cars.length > n) { const k = cars.findIndex(c => Math.hypot(c.mesh.position.x - P.x, c.mesh.position.z - P.z) > 90); if (k >= 0) { scene.remove(cars[k].mesh); cars.splice(k, 1); } }
  }

  // the next intersection ahead of a car (index m along its axis) and what it will do there
  function planNext(c) {
    const ahead = []; for (let m = 0; m <= N; m++) { const d = (W.roadC(m) - c.t) * c.dir; if (d > LANE + 0.5) ahead.push({ m, d }); }   // strictly ahead (a car that just turned sits ±LANE from the last one)
    ahead.sort((a, b) => a.d - b.d);
    const { m } = ahead[0];
    const other = c.axis === 'x' ? 'z' : 'x', opts = [];
    if (m + c.dir >= 0 && m + c.dir <= N) opts.push({ turn: false, w: 3 });   // straight on, if the road continues
    for (const nd of [1, -1]) if (c.k + nd >= 0 && c.k + nd <= N && oneWayOK(other, m, nd)) opts.push({ turn: true, nd, w: 1 });
    if (!opts.length) opts.push({ turn: false, w: 1 });
    if (c.rival) {   // rivals follow the route: turn only at its corners
      const sg = W.segs[c.seg], corner = c.axis === 'x' ? sg.b.x : sg.b.z;
      if (Math.abs(W.roadC(m) - corner) < 1) {
        const nk = (c.seg + 1) % W.segs.length, nx = W.segs[nk], nd = Math.sign(c.axis === 'x' ? nx.dz : nx.dx);
        c.plan = { m, turn: true, nd, seg: nk, center: W.roadC(m), tp: W.roadC(m) + laneOff(other, nd), light: lightAt(m, c.k, c.axis) };
      } else c.plan = { m, turn: false, center: W.roadC(m), tp: null, light: lightAt(m, c.k, c.axis) };
      return;
    }
    const o = (() => { let r = Math.random() * opts.reduce((a, q) => a + q.w, 0); return opts.find(q => (r -= q.w) < 0); })();
    c.plan = { m, turn: o.turn, nd: o.nd, center: W.roadC(m), tp: o.turn ? W.roadC(m) + laneOff(other, o.nd) : null, light: lightAt(m, c.k, c.axis) };
  }
  const inBox = (x, z, cx, cz) => Math.abs(x - cx) < BOX && Math.abs(z - cz) < BOX;

  function updateCar(c, dt, t) {
    if (!c.plan) planNext(c);
    const pl = c.plan, d = dirVec(c), p = pos(c), r = { x: -d.z, z: d.x };
    let target = c.cruise;
    // stop line: red/yellow light, or (no light) someone else is inside the intersection box
    const toCenter = (pl.center - c.t) * c.dir, toStop = toCenter - STOP_AT;
    const cx = c.axis === 'x' ? pl.center : W.roadC(c.k), cz = c.axis === 'x' ? W.roadC(c.k) : pl.center;
    let mustStop = false;
    const st = pl.light && W.lightState(pl.light, t, c.axis);
    if (st && st !== 'off') mustStop = st !== 'green';
    else mustStop = LISTS.some(L => L.some(o => o !== c && inBox(o.mesh.position.x, o.mesh.position.z, cx, cz))) || inBox(P.x, P.z, cx, cz);
    if (mustStop && toStop > -0.5 && toStop < 30) target = Math.min(target, Math.max(0, toStop) * 0.9);
    // keep a gap behind anything in the lane ahead: cars, the player's jeepney, people crossing
    let blocker = null;
    const ahead = (ox, oz, olen, ov, kind) => {
      const rx = ox - p.x, rz = oz - p.z, f = rx * d.x + rz * d.z, lat = Math.abs(rx * r.x + rz * r.z);
      if (f > 0 && f < 30 && lat < 2.4) { const v = Math.max(0, (f - c.len / 2 - olen / 2 - 1.5) * 1.2); if (v < target) { target = v; blocker = { f, len: olen, v: ov, kind }; } }
    };
    for (const L of LISTS) for (const o of L) if (o !== c) ahead(o.mesh.position.x, o.mesh.position.z, o.len, o.v, 'car');
    if (c.rival) target = Math.min(target, rivalStop(c, p, dt));
    ahead(P.x, P.z, 7.6, Math.abs(P.v), 'jeep');
    for (const q of peds) if (q.mode === 'cross') ahead(q.x, q.z, 0.6, 0, 'ped');
    // overtaking: stuck behind something parked (a jeepney at a stop, a stalled car) with the oncoming lane clear
    if (!c.over && blocker && blocker.kind !== 'ped' && blocker.v < 0.5 && c.v < 1) c.waitT += dt; else if (!c.over) c.waitT = 0;
    // stuck behind your jeepney for a while: they lean on the horn (but not too often)
    c.honkCd = Math.max(0, (c.honkCd || 0) - dt);
    if (blocker && blocker.kind === 'jeep' && c.waitT > 1.2 && !c.honkCd && Math.hypot(p.x - P.x, p.z - P.z) < 40) { c.honkCd = 8; sfx.beep(c.type.kind === 'trike' ? 1.5 : 1); }
    if (!c.over && c.waitT > 1.5 && blocker && blocker.f < 18) {
      const pass = blocker.f + blocker.len / 2 + c.len / 2 + 5;
      if (toCenter - pass > 14 && oncomingClear(c, pass + 25)) { c.over = { until: c.t + c.dir * pass }; c.waitT = 0; }
    }
    if (c.over) {
      c.shift = Math.min(1, c.shift + dt * 0.9);
      if (c.shift < 0.8) target = Math.min(target, 3);   // pull out slowly
      else target = Math.max(target, c.cruise * 0.7);       // the parked thing is now in the other lane
      if ((c.t - c.over.until) * c.dir > 0) c.over = null;
    } else if (c.shift > 0) c.shift = Math.max(0, c.shift - dt * 0.9);
    c.v += Math.max(-12 * dt, Math.min(4 * dt, target - c.v));
    c.v = Math.max(0, c.v);
    c.t += c.v * dt * c.dir;
    // turn: once the lane lines meet, switch to the cross street
    if (pl.turn && (c.t - pl.tp) * c.dir >= 0) {
      const oldCross = W.roadC(c.k) + laneOff(c.axis, c.dir), nseg = pl.seg;
      placeCar(c, c.axis === 'x' ? 'z' : 'x', pl.m, pl.nd, oldCross);
      if (nseg !== undefined) c.seg = nseg;
    } else if (!pl.turn && toCenter < -BOX) c.plan = null;
    const q = pos(c); c.mesh.position.set(q.x, 0, q.z);
    let dh = heading(c) - c.mesh.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    c.mesh.rotation.y += dh * Math.min(1, dt * 8);
  }

  // ---------- pedestrians ----------
  const E = BLOCK / 2 - 1.5;   // walking line: 1.5 m in from the curb
  const blockAt = (i, j) => (i >= 0 && j >= 0 && i < N && j < N ? W.blocks.find(b => b.i === i && b.j === j) : null);
  const corner = (b, sx, sz) => ({ x: b.x + sx * E, z: b.z + sz * E });
  const SHIRTS = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff, 0xff7043, 0x8e24aa, 0x00acc1, 0xf06292];
  const SKINS = [0x8d5a3b, 0xa8704a, 0xc68642, 0x7a4a2a];
  // where a crossing from this corner (moving along `axis`) lands, and which light controls it
  function crossing(q, axis) {
    const b = q.b, si = axis === 'x' ? q.sx : 0, sj = axis === 'z' ? q.sz : 0, nb = blockAt(b.i + si, b.j + sj);
    if (!nb) return null;
    const ri = b.i + (q.sx > 0 ? 1 : 0), rj = b.j + (q.sz > 0 ? 1 : 0);
    const L = W.lights.find(l => near(l.x, W.roadC(ri)) && near(l.z, W.roadC(rj)));
    if (!L) return null;   // only at the zebra crossings of lit intersections
    return { nb, nsx: axis === 'x' ? -q.sx : q.sx, nsz: axis === 'z' ? -q.sz : q.sz, L, carAxis: axis === 'x' ? 'z' : 'x' };
  }
  function spawnPed() {
    const b = pick(W.blocks), sx = pick([1, -1]), sz = pick([1, -1]);
    const m = person(pick(SHIRTS), pick(SKINS)); m.userData.ring.visible = false; m.scale.setScalar(rnd(0.8, 0.95)); scene.add(m);
    const q = { b, sx, sz, mesh: m, mode: 'walk', speed: rnd(1.1, 1.6), phase: Math.random() * 6 };
    const c = corner(b, sx, sz); q.x = c.x; q.z = c.z; chooseNext(q, 0);
    if (q.mode === 'walk') { const u = Math.random(); q.x += (q.to.x - q.x) * u; q.z += (q.to.z - q.z) * u; }   // start somewhere along the sidewalk
    peds.push(q);
  }
  function chooseNext(q, t) {
    const opts = [];
    for (const axis of ['x', 'z']) { const cr = crossing(q, axis); if (cr && Math.random() < 0.6) opts.push({ cross: cr }); }
    if (opts.length && Math.random() < 0.5) {
      const cr = opts[0].cross; q.mode = 'wait'; q.cr = cr;
      q.to = corner(cr.nb, cr.nsx, cr.nsz);
      return;
    }
    // walk along the block to the next corner
    if (Math.random() < 0.5) q.sx = -q.sx; else q.sz = -q.sz;
    q.mode = 'walk'; q.to = corner(q.b, q.sx, q.sz);
  }
  for (let n = 0; n < 40; n++) spawnPed();

  function updatePed(q, dt, t) {
    if (q.mode === 'wait') {   // at the kerb: go when cross traffic has a red long enough to make it across
      const ok = W.lightState(q.cr.L, t, q.cr.carAxis) === 'red' && W.lightState(q.cr.L, t + 7, q.cr.carAxis) === 'red';
      if (ok) q.mode = 'cross';
    }
    if (q.mode !== 'wait') {
      const dx = q.to.x - q.x, dz = q.to.z - q.z, dist = Math.hypot(dx, dz);
      let step = q.speed * dt * (q.mode === 'cross' ? 1.3 : 1);
      if (q.mode === 'cross' && Math.hypot(P.x - (q.x + dx / dist * 2), P.z - (q.z + dz / dist * 2)) < 3.2) step = 0;   // the jeepney is in the way: wait
      if (dist <= step) {
        q.x = q.to.x; q.z = q.to.z;
        if (q.mode === 'cross') { q.b = q.cr.nb; q.sx = q.cr.nsx; q.sz = q.cr.nsz; }
        chooseNext(q, t);
      } else { q.x += dx / dist * step; q.z += dz / dist * step; q.mesh.rotation.y = Math.atan2(dx, dz); }
      q.phase += dt * 7 * (step > 0 ? 1 : 0);
    }
    q.mesh.position.set(q.x, (q.mode === 'cross' ? 0.02 : 0.3) + Math.abs(Math.sin(q.phase)) * 0.06, q.z);
    const ud = q.mesh.userData, sw = q.mode === 'wait' ? 0 : Math.sin(q.phase);
    ud.arm.rotation.x = sw * 0.5; ud.arm2.rotation.x = -sw * 0.5; ud.legs[0].rotation.x = -sw * 0.45; ud.legs[1].rotation.x = sw * 0.45;
  }

  // ---------- zebra crossings at every lit intersection ----------
  {
    const stripes = [];
    for (const L of W.lights) for (const s of [-1, 1]) for (let k = -5; k <= 5; k++) {
      stripes.push([L.x + k * 1.2, L.z + s * (BLOCK / 2 + ROAD / 2 - E), 0]);   // across the z-running road: people walk along x
      stripes.push([L.x + s * (BLOCK / 2 + ROAD / 2 - E), L.z + k * 1.2, Math.PI / 2]);
    }
    const g = new THREE.BoxGeometry(0.6, 0.02, 2.6), im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }), stripes.length), o = new THREE.Object3D();
    stripes.forEach(([x, z, r], k) => { o.position.set(x, 0.025, z); o.rotation.set(0, r, 0); o.updateMatrix(); im.setMatrixAt(k, o.matrix); });
    scene.add(im);
  }

  // ---------- for the player's jeepney ----------
  // what (if anything) overlaps a rectangle centred at (x, z), heading h, half-width hw, half-length hl: 'car' / 'ped' / null
  function hitRect(x, z, h, hw, hl) {
    const f = { x: Math.sin(h), z: Math.cos(h) }, r = { x: -f.z, z: f.x };
    for (const L of LISTS) for (const c of L) {   // separating-axis test between two rectangles
      const d = dirVec(c), cr = { x: -d.z, z: d.x }, dx = c.mesh.position.x - x, dz = c.mesh.position.z - z;
      const sep = [[f, hl, hw], [r, hw, hl]].some(([a, mine]) => Math.abs(dx * a.x + dz * a.z) > mine + Math.abs(d.x * a.x + d.z * a.z) * c.len / 2 + Math.abs(cr.x * a.x + cr.z * a.z) * c.wid / 2)
        || [[d, c.len / 2], [cr, c.wid / 2]].some(([a, theirs]) => Math.abs(dx * a.x + dz * a.z) > theirs + Math.abs(f.x * a.x + f.z * a.z) * hl + Math.abs(r.x * a.x + r.z * a.z) * hw);
      if (!sep) return 'car';
    }
    for (const q of peds) {
      if (q.mode !== 'cross') continue;
      const dx = q.x - x, dz = q.z - z;
      if (Math.abs(dx * f.x + dz * f.z) < hl + 0.35 && Math.abs(dx * r.x + dz * r.z) < hw + 0.35) return 'ped';
    }
    return null;
  }
  // when you honk, someone nearby may honk back
  function honkedAt() {
    for (const c of [...cars, ...rivals]) if (Math.random() < 0.35 && Math.hypot(c.mesh.position.x - P.x, c.mesh.position.z - P.z) < 25) { setTimeout(() => sfx.beep(c.type.kind === 'trike' ? 1.5 : 1), 400 + Math.random() * 500); break; }
  }
  // ---------- a living town: kids at the basketbolan, vendors and shoppers at the palengke ----------
  const life = [];
  {
    const court = W.blocks.find(b => b.kind === 'court'), mkt = W.blocks.find(b => b.kind === 'palengke');
    const SHIRTS = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff, 0x8e24aa], SKINS = [0x8d5a3b, 0xc68642, 0xa0522d, 0xe0ac69];
    const kid = (x, z, k) => { const m = person(SHIRTS[k % 6], SKINS[k % 4]); m.scale.setScalar(0.7); m.position.set(x, 0.33, z); scene.add(m); return m; };
    if (court) {
      const kids = [[-6, -3], [-2, 4], [3, -4], [7, 2]].map(([x, z], k) => kid(court.x + x, court.z + z, k));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe65100 })); scene.add(ball);
      life.push({ kind: 'court', kids, ball, from: 0, to: 1, u: 0, t: 0 });
    }
    if (mkt) {
      for (let k = 0; k < 8; k++) {   // vendors behind the stalls, rocking on their feet
        const sx = (k % 4) - 1.5, sz = k < 4 ? -1 : 1;
        const m = person(SHIRTS[(k + 2) % 6], SKINS[k % 4]); m.position.set(mkt.x + Math.round(sx) * 8, 0.33, mkt.z + sz * 8 - 2.3); scene.add(m);
        life.push({ kind: 'vendor', m, ph: Math.random() * 6 });
      }
      for (let k = 0; k < 6; k++) {   // shoppers wandering between the stalls
        const m = person(SHIRTS[k % 6], SKINS[(k + 1) % 4]); m.position.set(mkt.x + (Math.random() - 0.5) * 30, 0.33, mkt.z + (Math.random() - 0.5) * 30); scene.add(m);
        life.push({ kind: 'shopper', m, home: mkt, goal: null, wait: Math.random() * 3 });
      }
      // a fishball cart at the corner
      const cart = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.9), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); box.position.y = 0.95; cart.add(box);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 8), new THREE.MeshLambertMaterial({ color: 0xff7043 })); um.position.y = 2.7; cart.add(um);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2), new THREE.MeshLambertMaterial({ color: 0x555555 })); pole.position.y = 1.5; cart.add(pole);
      const v = person(0xfdd835, 0x8d5a3b); v.position.set(0, 0, -0.9); cart.add(v);
      cart.position.set(mkt.x + W.BLOCK / 2 - 4, 0.3, mkt.z + W.BLOCK / 2 - 6); scene.add(cart);
      life.push({ kind: 'vendor', m: v, ph: 0 });
    }
  }
  function lifeUpdate(dt, t) {
    for (const L of life) {
      if (L.kind === 'vendor') { L.m.rotation.y = Math.sin(t * 0.8 + L.ph) * 0.4; L.m.position.y = 0.33 + Math.abs(Math.sin(t * 1.6 + L.ph)) * 0.04; }
      else if (L.kind === 'shopper') {
        if (!L.goal) { if ((L.wait -= dt) > 0) continue; L.goal = { x: L.home.x + (Math.random() - 0.5) * 34, z: L.home.z + (Math.random() - 0.5) * 34 }; }
        const dx = L.goal.x - L.m.position.x, dz = L.goal.z - L.m.position.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { L.goal = null; L.wait = 1 + Math.random() * 4; continue; }
        L.m.position.x += dx / d * 1.1 * dt; L.m.position.z += dz / d * 1.1 * dt; L.m.rotation.y = Math.atan2(dx, dz);
      } else if (L.kind === 'court') {   // pass the ball around, bouncing it on the way
        L.u += dt / 0.9;
        if (L.u >= 1) { L.u = 0; L.from = L.to; L.to = (L.to + 1 + Math.floor(Math.random() * 3)) % L.kids.length; }
        const a = L.kids[L.from].position, b = L.kids[L.to].position;
        L.ball.position.set(a.x + (b.x - a.x) * L.u, 0.5 + Math.abs(Math.sin(L.u * Math.PI * 2)) * 1.3, a.z + (b.z - a.z) * L.u);
        L.kids.forEach((k, i) => { k.position.y = 0.23 + (i === L.to ? Math.max(0, Math.sin(L.u * Math.PI)) * 0.3 : 0); k.lookAt(L.ball.position.x, k.position.y, L.ball.position.z); });
      }
    }
  }
  function update(dt) {
    const t = rules.R.t;
    for (const c of cars) updateCar(c, dt, t);
    for (const c of rivals) updateCar(c, dt, t);
    for (const q of peds) updatePed(q, dt, t);
    lifeUpdate(dt, t);
  }
  function drawMap(g, s, c) {
    g.fillStyle = '#ddd'; for (const v of cars) { g.fillRect(c + v.mesh.position.x * s - 1.5, c + v.mesh.position.z * s - 1.5, 3, 3); }
    g.fillStyle = '#ff6d00'; g.strokeStyle = '#000'; for (const v of rivals) { g.beginPath(); g.arc(c + v.mesh.position.x * s, c + v.mesh.position.z * s, 3.5, 0, 7); g.fill(); g.stroke(); }
  }
  // ---------- rival jeepneys ----------
  const stolen = { n: 0 };
  // a rival slows for the next loading zone with people waiting, stops there and takes them (unless they'd rather wait for you)
  function rivalStop(c, p, dt) {
    const s = W.routeNear(p.x, p.z).s;
    let zone = null, best = 35;
    for (const z of W.zones) { const a = W.ahead(s, z.s); if (a < best && z !== c.lastZone && pax.S.waiting.some(w => w.zone === z)) { best = a; zone = z; } }
    if (!zone) { c.dwell = 0; return Infinity; }
    if (best < 2 && c.v < 0.5) {
      c.dwell = (c.dwell || 0) + dt;
      if (c.dwell > 1.2) { steal(zone); c.lastZone = zone; c.dwell = 0; }
      return 0;
    }
    return Math.max(0, best - 0.5) * 0.9;
  }
  function steal(zone) {
    const near = Math.hypot(P.x - zone.lane.x, P.z - zone.lane.z);
    let took = 0, loyal = 0;
    for (const w of pax.S.waiting.filter(q => q.zone === zone)) {
      if (near < 70 && Math.random() < appeal() * 0.12) { loyal++; continue; }   // "I'll wait for the nicer jeep"
      scene.remove(w.mesh); pax.S.waiting.splice(pax.S.waiting.indexOf(w), 1); took++;
    }
    stolen.n += took;
    if (took && near < 160) toast(`😤 <b>Naunahan ka!</b> A rival jeepney took ${took} passenger${took > 1 ? 's' : ''}${zone.landmark ? ` at the ${zone.landmark}` : ''}. Race them to the next stop!`, 'bad');
    if (loyal) toast(`✨ ${loyal} ${loyal > 1 ? 'people' : 'person'} let the rival go: they're waiting for <b>your</b> jeepney!`, 'good');
    return took;
  }
  const RIVAL_PAINT = [0x43a047, 0x1e88e5, 0x8e24aa];
  function resetRivals(n = W.ROUTE && W.ROUTE.noRivals ? 0 : 2) {   // no rivals out in the province (their driving follows the town grid)
    for (const c of rivals) scene.remove(c.mesh);
    rivals.length = 0;
    for (let i = 0; i < n; i++) {
      const k = (1 + i * 2) % W.segs.length, sg = W.segs[k], mid = { x: sg.a.x + sg.dx * sg.len / 2, z: sg.a.z + sg.dz * sg.len / 2 };
      const axis = sg.dx ? 'x' : 'z', dir = Math.sign(sg.dx || sg.dz), road = Math.round(((axis === 'x' ? mid.z : mid.x) + W.HALF - ROAD / 2) / W.CELL);
      const mesh = makeJeep(); mesh.userData.body.color.setHex(RIVAL_PAINT[i % RIVAL_PAINT.length]); mesh.userData.setSign(W.ROUTE.sign);
      const c = { type: TYPES[2], len: 7.6, wid: 2.3, v: 0, cruise: 9 + i, mesh, rival: true, seg: k, lastZone: null, dwell: 0 };
      placeCar(c, axis, road, dir, axis === 'x' ? mid.x : mid.z); scene.add(mesh); rivals.push(c);
    }
  }
  resetRivals();
  // swap box cars for models once they load: keeps each car's place on the road
  function useProps() {
    for (const c of cars) if (c.type.kind === 'car' && !c.mesh.userData.prop) {
      const m = propCar(), old = c.mesh; m.position.copy(old.position); m.rotation.copy(old.rotation);
      for (const ch of [...old.children]) if (ch.userData.soft) m.add(ch);
      m.traverse(o => { if (o.isMesh) o.castShadow = true; });
      old.parent.add(m); old.parent.remove(old); c.mesh = m;
    }
  }
  return { useProps, life, honkedAt, cars, peds, rivals, resetRivals, steal, stolen, setAppeal: f => { appeal = f; }, update, hitRect, drawMap, setCount, planNext, placeCar, pos, STOP_AT };
};

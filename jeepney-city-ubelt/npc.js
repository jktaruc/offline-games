// Jeepney City: town traffic (cars, tricycles, other jeepneys) and pedestrians.
// Vehicles keep right on the road grid, follow one-way streets, stop at red lights, queue behind whatever is ahead
// (you included) and wait for a clear box at intersections without lights. Pedestrians walk the sidewalks and cross
// at the zebra crossings of lit intersections while cross traffic has the red.
window.NPC = api => {
  const { scene, W, P, makeJeep, person, rules, pax, toast, sfx, stopReach, glowTex } = api;
  let appeal = () => 0;   // career sets this: how attractive your jeepney is (0..5)
  const { N, ROAD, LANE, BLOCK } = W;
  const rnd = (a, b) => a + cityRandom() * (b - a), pick = a => a[(cityRandom() * a.length) | 0];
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
  // tricycle: motorcycle with a covered sidecar on its right (the curb side), rounded cab, one roof over both
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 0.9, roughness: 0.25 }), dark = mat(0x263238), seatM = mat(0x111111), lampM = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const TG = { wheel: new THREE.CylinderGeometry(0.3, 0.3, 0.13, 16).rotateZ(Math.PI / 2), hub: new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10).rotateZ(Math.PI / 2),
    tank: new THREE.SphereGeometry(0.22, 12, 8).scale(0.8, 0.7, 1.3), lamp: new THREE.SphereGeometry(0.11, 10, 8), bar: new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6).rotateZ(Math.PI / 2),
    fork: new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6).rotateX(-0.35), pillar: new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6),
    nose: new THREE.SphereGeometry(0.6, 16, 10).scale(0.95, 0.5, 0.55), lip: new THREE.CylinderGeometry(0.07, 0.07, 1.75, 8).rotateZ(Math.PI / 2) };
  function trikeMesh() {
    const body = mat(pick([0x1565c0, 0xc62828, 0xffb300, 0x2e7d32, 0x6a1b9a, 0x00838f])), trim = mat(pick([0xffffff, 0xfdd835, 0x212121]));
    const raw = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); raw.add(o); return o; };
    const bx = 0.45, sx = -0.5;   // motorcycle on the left, sidecar on the right (-x)
    for (const [x, z] of [[bx, 0.8], [bx, -0.7], [sx - 0.45, -0.35]]) { add(TG.wheel, tyre, x, 0.3, z); add(TG.hub, chrome, x, 0.3, z); }
    add(new THREE.BoxGeometry(0.22, 0.3, 1.2), dark, bx, 0.55, 0.05);            // frame and engine
    add(TG.tank, body, bx, 0.86, 0.32); add(new THREE.BoxGeometry(0.28, 0.1, 0.75), seatM, bx, 0.9, -0.3);
    add(TG.fork, chrome, bx, 0.72, 0.72); add(TG.bar, chrome, bx, 1.12, 0.6); add(TG.lamp, lampM, bx, 0.98, 0.9);
    add(new THREE.BoxGeometry(0.2, 0.06, 0.55), body, bx, 0.62, -0.75);           // rear fender
    // sidecar cab: low body, rounded front hood, side panels, windshield, curved roof on chrome pillars
    add(new THREE.BoxGeometry(1.15, 0.55, 1.75), body, sx, 0.62, -0.2);
    add(TG.nose, body, sx, 0.66, 0.66);   // rounded nose of the sidecar
    add(new THREE.BoxGeometry(1.17, 0.1, 1.77), trim, sx, 0.94, -0.2);              // accent stripe
    add(new THREE.BoxGeometry(1.0, 0.55, 0.04), glass, sx, 1.35, 0.55).rotation.x = -0.25;
    add(new THREE.BoxGeometry(0.06, 0.5, 1.1), body, sx - 0.56, 1.2, -0.45); add(new THREE.BoxGeometry(1.15, 0.55, 0.06), body, sx, 1.2, -1.05);
    for (const [x, z] of [[sx - 0.55, 0.5], [sx + 0.55, 0.5], [sx - 0.55, -1.05], [sx + 0.55, -1.05], [bx + 0.15, -0.9]]) add(TG.pillar, chrome, x, 1.45, z);
    add(new THREE.BoxGeometry(1.75, 0.08, 2.3), body, -0.05, 2.0, -0.2);   // one roof over bike and cab, with rounded front and back lips
    add(TG.lip, trim, -0.05, 2.0, 0.95); add(TG.lip, trim, -0.05, 2.0, -1.35);
    const g = new THREE.Group(); W.mergeStatic(raw, g);
    const shells = g.children.slice();
    g.userData.retire = () => {
      for (const mesh of shells) mesh.geometry.dispose();
      body.dispose(); trim.dispose();
      rider.removeFromParent();   // release its share of the pedestrian geometry
    };
    const rider = person(pick([0xffffff, 0xffd400, 0x4caf50]), 0x8d5a3b); rider.scale.setScalar(0.8); rider.position.set(bx, 0.15, -0.3); rider.userData.ring.visible = false; g.add(rider);
    return g;
  }
  const TYPES = [
    { kind: 'car', len: 4.4, wid: 1.9, cruise: [9, 12], make: carMesh, weight: 10 },
    { kind: 'trike', len: 2.4, wid: 2.0, cruise: [6, 8], make: trikeMesh, weight: 8 },
    { kind: 'jeep', len: 7.6, wid: 2.3, cruise: [8, 10], make: makeJeep, weight: 4 },
  ];
  const cars = [], peds = [], rivals = [], hw = [];   // rivals: other jeepneys on YOUR route, racing you for passengers; hw: Probinsya highway traffic
  const LISTS = [cars, rivals, hw];

  function placeCar(c, axis, k, dir, t) {
    Object.assign(c, { axis, k, dir, t, plan: null, shift: 0, over: null, waitT: 0, jamT: 0, queued: false });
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
  // would car c, in its own lane, sit in front of the player closer than they can stop (or beside them)? Then it must not merge or stop there.
  const CUT_MARGIN = 3;
  function cutsIn(c) {
    const d = dirVec(c), sh = c.shift; c.shift = 0; const p = pos(c); c.shift = sh;
    const rx = P.x - p.x, rz = P.z - p.z, f = rx * d.x + rz * d.z, lat = rx * -d.z + rz * d.x;
    return Math.abs(lat) < 3.5 && f > -(c.len / 2 + stopReach() + CUT_MARGIN) && f < c.len / 2 + 6;
  }
  const heading = c => Math.atan2(dirVec(c).x, dirVec(c).z);
  function retire(c) {
    const mesh = c.mesh;
    mesh.removeFromParent();
    mesh.userData.retire?.();
    if (c.type.kind !== 'jeep') {
      for (const part of mesh.children) if (part.userData.soft) part.geometry.dispose();
    }
  }
  function spawnClear(p, clearance) {
    return Math.hypot(p.x - P.x, p.z - P.z) >= clearance
      && !LISTS.some(list => list.some(o => Math.hypot(o.mesh.position.x - p.x, o.mesh.position.z - p.z) < 14))
      && !peds.some(q => q.mode === 'cross' && Math.hypot(q.x - p.x, q.z - p.z) < 10);
  }
  function spawnCar(type, clearance = 40) {
    for (let tries = 0; tries < 50; tries++) {
      const axis = pick(['x', 'z']), k = (cityRandom() * (N + 1)) | 0, dir = pick([1, -1]);
      if (!oneWayOK(axis, k, dir)) continue;
      const seg = (cityRandom() * N) | 0, t = W.roadC(seg) + rnd(BOX + 8, W.CELL - BOX - 8);
      const c = { type, len: type.len, wid: type.wid, v: 0, cruise: rnd(...type.cruise), mesh: type.make() };
      c.mesh.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
      if (type.kind !== 'jeep') { const sh = W.softShadow(type.wid + 1, type.len + 1); c.mesh.add(sh); }   // jeepneys bring their own
      placeCar(c, axis, k, dir, t);
      const p = pos(c);
      if (!spawnClear(p, clearance)) { retire(c); continue; }
      scene.add(c.mesh); cars.push(c); return c;
    }
  }
  const total = TYPES.reduce((a, t) => a + t.weight, 0);
  const spawnAny = clearance => { let r = cityRandom() * total; return spawnCar(TYPES.find(t => (r -= t.weight) < 0), clearance); };
  for (let n = 0; n < 22; n++) n < 14 ? spawnCar(n < 3 ? TYPES[2] : n < 9 ? TYPES[1] : TYPES[0]) : spawnAny();   // a guaranteed mix, then random
  // rush hour: add vehicles out of sight, or quietly retire ones far from the player
  function setCount(n) {
    if (cars.length < n) spawnAny(100);
    else if (cars.length > n) { const k = cars.findIndex(c => Math.hypot(c.mesh.position.x - P.x, c.mesh.position.z - P.z) > 90); if (k >= 0) { retire(cars[k]); cars.splice(k, 1); } }
  }

  // The player returns to the terminal between shifts. An old town car may
  // be sitting across the spawn or the first stop. Replace only that traffic
  // before the garage closes, through the same safe spawn and disposal path.
  function prepareDeparture() {
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    for (const car of [...cars]) {
      const dx = car.mesh.position.x - P.x, dz = car.mesh.position.z - P.z;
      const forward = dx * fx + dz * fz;
      if (forward < -10 || forward > 32 || Math.abs(dx * fz - dz * fx) > 4) continue;
      if (spawnCar(car.type, 100)) {
        cars.splice(cars.indexOf(car), 1);
        retire(car);
      }
    }
  }

  // the next intersection ahead of a car (index m along its axis) and what it will do there
  function planNext(c) {
    const ahead = []; for (let m = 0; m <= N; m++) { const d = (W.roadC(m) - c.t) * c.dir; if (d > LANE + 0.5) ahead.push({ m, d }); }   // strictly ahead (a car that just turned sits ±LANE from the last one)
    ahead.sort((a, b) => a.d - b.d);
    const { m } = ahead[0];
    const other = c.axis === 'x' ? 'z' : 'x', opts = exits(c, m);
    if (c.rival) {   // rivals follow the route: turn only at its corners
      const sg = W.segs[c.seg], corner = c.axis === 'x' ? sg.b.x : sg.b.z;
      if (Math.abs(W.roadC(m) - corner) < 1) {
        const nk = (c.seg + 1) % W.segs.length, nx = W.segs[nk], nd = Math.sign(c.axis === 'x' ? nx.dz : nx.dx);
        c.plan = { m, turn: true, nd, seg: nk, center: W.roadC(m), tp: W.roadC(m) + laneOff(other, nd), light: lightAt(m, c.k, c.axis) };
      } else c.plan = { m, turn: false, center: W.roadC(m), tp: null, light: lightAt(m, c.k, c.axis) };
      return;
    }
    const o = (() => { let r = cityRandom() * opts.reduce((a, q) => a + q.w, 0); return opts.find(q => (r -= q.w) < 0); })();
    c.plan = { m, turn: o.turn, nd: o.nd, center: W.roadC(m), tp: o.turn ? W.roadC(m) + laneOff(other, o.nd) : null, light: lightAt(m, c.k, c.axis) };
  }
  const inBox = (x, z, cx, cz) => Math.abs(x - cx) < BOX && Math.abs(z - cz) < BOX;

  function exits(c, m) {
    const other = c.axis === 'x' ? 'z' : 'x', opts = [];
    if (m + c.dir >= 0 && m + c.dir <= N) opts.push({ turn: false, w: 3 });
    for (const nd of [1, -1]) if (c.k + nd >= 0 && c.k + nd <= N && oneWayOK(other, m, nd)) opts.push({ turn: true, nd, w: 1 });
    return opts;
  }
  // Reserve space beyond the crossing for the whole vehicle before entering.
  function exitBlocked(c, cx, cz, plan) {
    const axis = plan.turn ? (c.axis === 'x' ? 'z' : 'x') : c.axis;
    const dir = plan.turn ? plan.nd : c.dir, lane = laneOff(axis, dir);
    const blocks = (p, length) => {
      const along = (axis === 'x' ? p.x - cx : p.z - cz) * dir;
      const across = (axis === 'x' ? p.z - cz : p.x - cx) - lane;
      return along > BOX && along < BOX + c.len + length / 2 + 2 && Math.abs(across) < 2.6;
    };
    return blocks(P, 7.6) || LISTS.some(list => list.some(o => o !== c && blocks(o.mesh.position, o.len)));
  }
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
    const approaching = toStop > -0.5 && toStop < 30;
    if (approaching && !mustStop) {
      // At an uncontrolled crossing, also yield to a vehicle already past its line.
      const occupied = inBox(P.x, P.z, cx, cz) || LISTS.some(list => list.some(o => {
        if (o === c || (o.axis === c.axis && o.dir === c.dir && o.k === c.k && (o.t - c.t) * c.dir < 0)) return false;
        const p = o.mesh.position;
        if (inBox(p.x, p.z, cx, cz)) return o.axis !== c.axis || !st || st === 'off';
        return (!st || st === 'off') && o.axis !== c.axis && o.plan &&
          (o.plan.center - o.t) * o.dir < STOP_AT - 0.5 && Math.max(Math.abs(p.x - cx), Math.abs(p.z - cz)) < STOP_AT;
      }));
      const crossing = peds.some(q => q.mode === 'cross' && q.cr.L.x === cx && q.cr.L.z === cz &&
        (q.cr.carAxis === c.axis || pl.turn));
      const blocked = exitBlocked(c, cx, cz, pl);
      mustStop = occupied || crossing || blocked;
      // After seven stopped seconds, try one open, legal alternative. Rivals stay on route.
      c.jamT = blocked && c.v < 0.5 && !c.rival ? c.jamT + dt : 0;
      if (c.jamT >= 7) {
        const alt = exits(c, pl.m).find(o => !exitBlocked(c, cx, cz, o));
        if (alt) Object.assign(pl, alt, { tp: alt.turn ? pl.center + laneOff(c.axis === 'x' ? 'z' : 'x', alt.nd) : null });
        c.jamT = 0;
      }
    }
    c.queued = approaching && mustStop;
    if (c.queued) target = Math.min(target, Math.max(0, toStop) * 0.9);
    // keep a gap behind anything in the lane ahead: cars, the player's jeepney, people crossing
    let blocker = null;
    const ahead = (ox, oz, olen, ov, kind) => {
      const rx = ox - p.x, rz = oz - p.z, f = rx * d.x + rz * d.z, lat = Math.abs(rx * r.x + rz * r.z);
      if (f > 0 && f < 30 && lat < 2.4) { const v = Math.max(0, (f - c.len / 2 - olen / 2 - (kind === 'jeep' ? 6 : 1.5)) * 1.2); if (v < target) { target = v; blocker = { f, len: olen, v: ov, kind }; }
        if (kind === 'car' && lat < 1.2 && f < (c.len + olen) / 2) c.t -= c.dir * Math.min(dt * 2, (c.len + olen) / 2 - f); }   // overlapping the car ahead (after a spawn or a merge): ease back until clear
    };
    for (const L of LISTS) for (const o of L) if (o !== c) ahead(o.mesh.position.x, o.mesh.position.z, o.len, o.v, o.queued ? 'queue' : 'car');
    if (c.rival) target = Math.min(target, rivalStop(c, p, dt));
    ahead(P.x, P.z, 7.6, Math.abs(P.v), 'jeep');
    for (const q of peds) if (q.mode === 'cross') ahead(q.x, q.z, 0.6, 0, 'ped');
    if (blocker?.kind === 'queue') c.queued = true;
    // overtaking: stuck behind something parked (a jeepney at a stop, a stalled car) with the oncoming lane clear
    if (!c.over && !c.queued && blocker && blocker.kind !== 'ped' && blocker.v < 0.5 && c.v < 1) c.waitT += dt; else if (!c.over) c.waitT = 0;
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
      // Keep the speed cap for a pedestrian or a new obstacle in the passing lane.
      // the player close behind (or beside) the gap: stay out, and if they are moving let them by, then merge behind
      // (a stopped player can't run into us, so then just pull ahead: waiting beside them could gridlock the junction)
      const close = cutsIn(c);
      if (close && Math.abs(P.v) > 1) target = Math.min(target, Math.max(0, Math.abs(P.v) - 3));
      if ((c.t - c.over.until) * c.dir > 0) { if (close) c.over.until = c.t + c.dir; else c.over = null; }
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
    if (c.brakeL) c.brakeL(c.v < 0.3 || target < c.v - 0.2);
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
    const q = { b, sx, sz, mesh: m, mode: 'walk', speed: rnd(1.1, 1.6), phase: cityRandom() * 6 };
    const c = corner(b, sx, sz); q.x = c.x; q.z = c.z; chooseNext(q, 0);
    if (q.mode === 'walk') { const u = cityRandom(); q.x += (q.to.x - q.x) * u; q.z += (q.to.z - q.z) * u; }   // start somewhere along the sidewalk
    peds.push(q);
  }
  function chooseNext(q, t) {
    const opts = [];
    for (const axis of ['x', 'z']) { const cr = crossing(q, axis); if (cr && cityRandom() < 0.6) opts.push({ cross: cr }); }
    if (opts.length && cityRandom() < 0.5) {
      const cr = opts[0].cross; q.mode = 'wait'; q.cr = cr;
      q.to = corner(cr.nb, cr.nsx, cr.nsz);
      return;
    }
    // walk along the block to the next corner
    if (cityRandom() < 0.5) q.sx = -q.sx; else q.sz = -q.sz;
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
      if (q.mode === 'cross' && Math.abs(P.v) > 0.5 && Math.hypot(P.x - (q.x + dx / dist * 2), P.z - (q.z + dz / dist * 2)) < 3.2) step = 0;   // a moving jeepney is in the way: wait (a stopped one: keep walking, or both wait forever)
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
    for (const c of [...cars, ...rivals]) if (cityRandom() < 0.35 && Math.hypot(c.mesh.position.x - P.x, c.mesh.position.z - P.z) < 25) { setTimeout(() => sfx.beep(c.type.kind === 'trike' ? 1.5 : 1), 400 + cityRandom() * 500); break; }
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
        life.push({ kind: 'vendor', m, ph: cityRandom() * 6 });
      }
      for (let k = 0; k < 6; k++) {   // shoppers wandering between the stalls
        const m = person(SHIRTS[k % 6], SKINS[(k + 1) % 4]); m.position.set(mkt.x + (cityRandom() - 0.5) * 30, 0.33, mkt.z + (cityRandom() - 0.5) * 30); scene.add(m);
        life.push({ kind: 'shopper', m, home: mkt, goal: null, wait: cityRandom() * 3 });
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
        if (!L.goal) { if ((L.wait -= dt) > 0) continue; L.goal = { x: L.home.x + (cityRandom() - 0.5) * 34, z: L.home.z + (cityRandom() - 0.5) * 34 }; }
        const dx = L.goal.x - L.m.position.x, dz = L.goal.z - L.m.position.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { L.goal = null; L.wait = 1 + cityRandom() * 4; continue; }
        L.m.position.x += dx / d * 1.1 * dt; L.m.position.z += dz / d * 1.1 * dt; L.m.rotation.y = Math.atan2(dx, dz);
      } else if (L.kind === 'court') {   // pass the ball around, bouncing it on the way
        L.u += dt / 0.9;
        if (L.u >= 1) { L.u = 0; L.from = L.to; L.to = (L.to + 1 + Math.floor(cityRandom() * 3)) % L.kids.length; }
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
    for (const c of hw) updateHW(c, dt);
    for (const q of peds) updatePed(q, dt, t);
    lifeUpdate(dt, t);
  }
  function drawMap(g, s, c) {
    g.fillStyle = '#ddd'; for (const v of [...cars, ...hw]) { g.fillRect(c + v.mesh.position.x * s - 1.5, c + v.mesh.position.z * s - 1.5, 3, 3); }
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
    if (c.zoneGo !== zone) { if (cutsIn(c)) { c.lastZone = zone; return Infinity; } c.zoneGo = zone; }   // the player is right behind: stopping now would brake-check them, so skip this stop
    if (best < 2 && c.v < 0.5) {
      c.dwell = (c.dwell || 0) + dt;
      if (c.dwell > 1.2) { steal(zone); c.lastZone = zone; c.dwell = 0; }
      return 0;
    }
    return Math.sqrt(2 * 3 * Math.max(0, best - 0.5));   // a gentle 3 m/s² stop, brake lights on early
  }
  function steal(zone) {
    const near = Math.hypot(P.x - zone.lane.x, P.z - zone.lane.z);
    let took = 0, loyal = 0;
    if (pax.S.noSteal) return 0;
    for (const w of pax.S.waiting.filter(q => q.zone === zone)) {
      // Suki give a trusted driver a little more time, only when nearby.
      const loyalty = w.regular ? pax.S.score * .002 : 0;
      if (near < 70 && cityRandom() < Math.min(.95, appeal() * .12 + loyalty)) { loyal++; continue; }   // "I'll wait for the nicer jeep"
      scene.remove(w.mesh); pax.S.waiting.splice(pax.S.waiting.indexOf(w), 1); took++;
    }
    stolen.n += took;
    if (took && near < 160) toast(T(`😤 <b>Beaten to it!</b> A rival jeepney took ${took} passenger${took > 1 ? 's' : ''}${zone.landmark ? ` at the ${LM(zone.landmark)}` : ''}. Race them to the next stop!`, `😤 <b>Naunahan ka!</b> Kinuha ng kalabang jeep ang ${took} pasahero${zone.landmark ? ` sa ${zone.landmark}` : ''}. Unahan mo sila sa susunod na hintuan!`), 'bad');
    if (loyal) toast(T(`✨ ${loyal} ${loyal > 1 ? 'people' : 'person'} let the rival go: they're waiting for <b>your</b> jeepney!`, `✨ ${loyal} ang hindi sumakay sa kalaban: <b>ikaw</b> ang hinihintay nila!`), 'good');
    return took;
  }
  // brake lights for a rival: lamp quads over the taillights plus an additive glow (the same look as the player's jeep)
  const lampOff = new THREE.MeshBasicMaterial({ color: 0x5a0d08 }), lampOn = new THREE.MeshBasicMaterial({ color: 0xff3020 });
  const lampGlow = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  function brakeLamps(mesh) {
    const lamps = [], glows = []; let lit = false;
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), lampOff); l.position.set(s * 0.98, 1.0, -3.5); l.rotation.y = Math.PI; lamps.push(l);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), lampGlow); q.position.set(s * 0.98, 1.0, -3.53); q.rotation.y = Math.PI; q.visible = false; glows.push(q);
    }
    mesh.add(...lamps, ...glows);
    return v => { if (v !== undefined && v !== lit) { lit = v; for (const l of lamps) l.material = v ? lampOn : lampOff; for (const q of glows) q.visible = v; } return lit; };
  }
  const RIVAL_PAINT = [0x43a047, 0x1e88e5, 0x8e24aa];
  const RIVAL_SAYINGS = ['BASTA DRIVER SWEET LOVER', 'KATAS NG SAUDI', 'BAYAD MUNA BAGO BABA'];   // their own sayings, so the player's back sign stays theirs
  function resetRivals(n = W.ROUTE && W.ROUTE.noRivals ? 0 : 2) {   // no rivals out in the province (their driving follows the town grid)
    for (const c of rivals) retire(c);
    rivals.length = 0;
    for (let i = 0; i < n; i++) {
      const k = (1 + i * 2) % W.segs.length, sg = W.segs[k], mid = { x: sg.a.x + sg.dx * sg.len / 2, z: sg.a.z + sg.dz * sg.len / 2 };
      const axis = sg.dx ? 'x' : 'z', dir = Math.sign(sg.dx || sg.dz), road = Math.round(((axis === 'x' ? mid.z : mid.x) + W.HALF - ROAD / 2) / W.CELL);
      const mesh = makeJeep(); mesh.userData.body.color.setHex(RIVAL_PAINT[i % RIVAL_PAINT.length]); mesh.userData.setSign(W.ROUTE.sign);
      mesh.userData.setLetters?.(mesh.userData.letters.side, RIVAL_SAYINGS[i % RIVAL_SAYINGS.length]);
      const c = { type: TYPES[2], len: 7.6, wid: 2.3, v: 0, cruise: 9 + i, mesh, rival: true, seg: k, lastZone: null, dwell: 0 };
      c.brakeL = brakeLamps(mesh);
      const center = axis === 'x' ? mid.x : mid.z;
      const found = [0, 16, -16, 27, -27, 45, -45].some(delta => {
        if (Math.abs(delta) + BOX >= sg.len / 2) return false;
        placeCar(c, axis, road, dir, center + delta);
        return spawnClear(pos(c), 40);
      });
      if (found) { scene.add(mesh); rivals.push(c); } else retire(c);
    }
  }
  resetRivals();

  // ---------- Probinsya highway traffic: back and forth on the two province roads, faster than town traffic ----------
  const HX0 = W.HALF + 10, HX1 = W.PROV.xe - ROAD / 2 - 6, HWT = [TYPES[0], TYPES[0], TYPES[0], TYPES[2], TYPES[1]];
  const hwPos = c => ({ x: c.t, z: c.zr + laneOff('x', c.dir) * (1 - 2 * c.shift) });
  for (let n = 0; n < 12; n++) {
    const type = HWT[n % HWT.length], c = { type, len: type.len, wid: type.wid, v: 0, axis: 'x', k: -1, zr: n % 2 ? W.PROV.za : W.PROV.zb, dir: n % 4 < 2 ? 1 : -1,
      t: HX0 + (n + 0.5) / 12 * (HX1 - HX0), shift: 0, cruise: type.kind === 'car' ? rnd(14, 19) : type.kind === 'jeep' ? rnd(11, 14) : rnd(8, 10), mesh: type.make() };
    if (type.kind === 'jeep') c.mesh.userData.setSign && c.mesh.userData.setSign('PROBINSYA'); else c.mesh.add(W.softShadow(type.wid + 1, type.len + 1));
    const q = hwPos(c); c.mesh.position.set(q.x, 0, q.z); c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(c.mesh); hw.push(c);
  }
  function updateHW(c, dt) {
    const d = { x: c.dir, z: 0 }, p = c.mesh.position;
    let target = c.cruise, blocker = null;
    const ahead = (ox, oz, olen, ov, kind) => {   // something in my lane (or the lane I'm overtaking in) ahead of me
      const f = (ox - p.x) * c.dir, lat = Math.abs(oz - p.z);
      if (f > 0 && f < 45 && lat < 2.4) { const v = Math.max(0, (f - c.len / 2 - olen / 2 - (kind === 'jeep' ? 6 : 2)) * 1.1); if (v < target) { target = v; blocker = { f, len: olen, v: ov, kind }; } }
    };
    for (const o of hw) if (o !== c) ahead(o.mesh.position.x, o.mesh.position.z, o.len, o.v, 'car');
    ahead(P.x, P.z, 7.6, Math.abs(P.v), 'jeep');
    // overtake anything slow or stopped when the oncoming lane is clear
    if (!c.over && blocker && blocker.f < 22 && blocker.v < c.cruise * 0.6) {
      const clear = !hw.some(o => o !== c && o.zr === c.zr && o.dir !== c.dir && (o.t - c.t) * c.dir > -10 && (o.t - c.t) * c.dir < 110)
        && !(Math.abs(P.z - (c.zr - laneOff('x', c.dir))) < 2.5 && (P.x - c.t) * c.dir > -10 && (P.x - c.t) * c.dir < 110);
      if (clear) c.over = { until: c.t + c.dir * (blocker.f + blocker.len + c.len + 8) };
      else if (blocker.kind === 'jeep' && blocker.v < 0.5 && !(c.honkCd > 0) && Math.hypot(p.x - P.x, p.z - P.z) < 40) { c.honkCd = 8; sfx.beep(1); }
    }
    c.honkCd = Math.max(0, (c.honkCd || 0) - dt);
    if (c.over) { c.shift = Math.min(1, c.shift + dt * 0.8); if (c.shift < 0.8) target = Math.min(target, 6); if ((c.t - c.over.until) * c.dir > 0) c.over = null; }
    else if (c.shift > 0) c.shift = Math.max(0, c.shift - dt * 0.8);
    c.v += Math.max(-12 * dt, Math.min(3 * dt, target - c.v)); c.v = Math.max(0, c.v);
    c.t += c.v * dt * c.dir;
    // Only recycle out of view at BOTH ends. Turn around locally via the other lane.
    if ((c.dir > 0 && c.t > HX1) || (c.dir < 0 && c.t < HX0)) {
      const end = c.dir > 0 ? HX0 : HX1;
      const dest = { x: end, z: c.zr + laneOff('x', c.dir) };
      if (Math.hypot(p.x - P.x, p.z - P.z) > 100 && spawnClear(dest, 100)) {
        c.t = end; c.shift = 0;
      } else {
        c.t = c.dir > 0 ? HX1 : HX0;
        c.dir = -c.dir; c.shift = 1 - c.shift; c.v = 0;
      }
      c.over = null;
    }
    const q = hwPos(c); c.mesh.position.set(q.x, 0, q.z);
    let dh = (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) - c.mesh.rotation.y;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.mesh.rotation.y += dh * Math.min(1, dt * 6);
  }
  // swap box cars for models once they load: keeps each car's place on the road
  function useProps() {
    for (const c of [...cars, ...hw]) if (c.type.kind === 'car' && !c.mesh.userData.prop) {
      const m = propCar(), old = c.mesh; m.position.copy(old.position); m.rotation.copy(old.rotation);
      for (const ch of [...old.children]) if (ch.userData.soft) m.add(ch);
      m.traverse(o => { if (o.isMesh) o.castShadow = true; });
      old.parent.add(m); old.parent.remove(old); c.mesh = m;
    }
  }
  return { prepareDeparture, cutsIn, useProps, life, honkedAt, cars, hw, peds, rivals, resetRivals, steal, stolen, setAppeal: f => { appeal = f; }, update, hitRect, drawMap, setCount, planNext, placeCar, pos, STOP_AT };
};

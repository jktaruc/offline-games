// Sunny Isle: rides. A bike in the village, a sailing boat by the pier and a little train that loops
// around the village. Exposes window.RIDES; game.js moves the player, this file owns the vehicles.
(() => {
  'use strict';
  const W = window.WORLD, $ = s => document.querySelector(s);
  const BOARD_R = 3.4, TRAIN_SPEED = 6, STATION_WAIT = 3.5, N = 360;
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  const cyl = (r1, r2, h, c, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c));
  const wheel = (r, c = 0x333333) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 6, 16), mat(c)); m.rotation.y = Math.PI / 2; return m; };
  let A = null;

  // ---------- models (built from simple shapes, pointing along +z) ----------
  function makeBike() {
    const g = new THREE.Group();
    const w1 = wheel(0.45), w2 = wheel(0.45); w1.position.set(0, 0.45, 0.75); w2.position.set(0, 0.45, -0.75);
    const frame = box(0.12, 0.12, 1.5, 0xe2574c); frame.position.set(0, 0.85, 0);
    const down = box(0.12, 0.7, 0.12, 0xe2574c); down.position.set(0, 0.6, 0.65); down.rotation.x = -0.35;
    const post = box(0.12, 0.5, 0.12, 0xe2574c); post.position.set(0, 1.05, -0.45);
    const seat = box(0.3, 0.1, 0.45, 0x333333); seat.position.set(0, 1.32, -0.45);
    const bar = box(0.8, 0.08, 0.08, 0xc0c0c0); bar.position.set(0, 1.35, 0.75);
    const stem = box(0.08, 0.5, 0.08, 0xc0c0c0); stem.position.set(0, 1.1, 0.75);
    const basket = box(0.5, 0.35, 0.4, 0xd9b26a); basket.position.set(0, 1.15, 1.05);
    g.add(w1, w2, frame, down, post, seat, bar, stem, basket);
    g.userData.wheels = [w1, w2]; g.userData.seatY = 0.75;
    return g;
  }
  function makeBoat() {
    const g = new THREE.Group();
    const hull = box(1.7, 0.7, 3.2, 0xffffff); hull.position.y = 0.1;
    const stripe = box(1.74, 0.18, 3.24, 0x3f7fd0); stripe.position.y = 0.3;
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.7, 3, 1, false, 0, Math.PI), mat(0xffffff));
    bow.scale.set(1, 1, 1.1); bow.position.set(0, 0.1, 1.6); bow.rotation.y = -Math.PI / 2;
    const floor = box(1.4, 0.1, 2.9, 0xb07a48); floor.position.y = 0.4;
    const mast = cyl(0.07, 0.07, 3, 0x8a5a35, 6); mast.position.set(0, 1.9, 0.5);
    const sailG = new THREE.BufferGeometry(); sailG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, 0, 3.2, 0, 0, 0.6, -1.9], 3)); sailG.computeVertexNormals();
    const sail = new THREE.Mesh(sailG, mat(0xffe08a, { side: THREE.DoubleSide })); sail.position.set(0.05, 0.3, 0.45);
    const flag = box(0.02, 0.25, 0.4, 0xe2574c); flag.position.set(0, 3.5, 0.3);
    g.add(hull, stripe, bow, floor, mast, sail, flag);
    g.userData.seatY = 0.45;
    return g;
  }
  function makeEngine() {
    const g = new THREE.Group();
    const base = box(1.5, 0.35, 3, 0x333333); base.position.y = 0.55;
    const boiler = cyl(0.6, 0.6, 1.8, 0x3fa060); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 1.3, 0.5);
    const front = cyl(0.62, 0.62, 0.12, 0xe2574c); front.rotation.x = Math.PI / 2; front.position.set(0, 1.3, 1.45);
    const chim = cyl(0.22, 0.3, 0.8, 0x333333, 8); chim.position.set(0, 2.15, 1.05);
    const cab = box(1.4, 1.5, 1.1, 0xe2574c); cab.position.set(0, 1.45, -0.85);
    const roof = box(1.6, 0.12, 1.3, 0x333333); roof.position.set(0, 2.26, -0.85);
    const lamp = cyl(0.14, 0.14, 0.15, 0xfff3a0, 8); lamp.material.emissive = new THREE.Color(0xffd84a); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.85, 1.5);
    g.add(base, boiler, front, chim, cab, roof, lamp);
    for (const z of [-0.9, 0, 0.9]) for (const x of [-0.72, 0.72]) { const w = wheel(0.33, 0xe2574c); w.position.set(x, 0.38, z); g.add(w); }
    g.userData.chim = chim;
    return g;
  }
  function makeCar(color) {
    const g = new THREE.Group();
    const base = box(1.5, 0.3, 2.4, 0x333333); base.position.y = 0.55;
    const tub = box(1.4, 0.6, 2.2, color); tub.position.y = 1;
    const seat = box(1.2, 0.2, 1.9, 0xfff7c8); seat.position.y = 1.05;
    g.add(base, tub, seat);
    for (const z of [-0.7, 0.7]) for (const x of [-0.72, 0.72]) { const w = wheel(0.3); w.position.set(x, 0.36, z); g.add(w); }
    g.userData.seatY = 1.15;
    return g;
  }

  // ---------- the train track: points, smoothed heights, rails ----------
  const track = [];
  function buildTrack(scene) {
    for (let i = 0; i < N; i++) { const p = W.trackAt(i / N * Math.PI * 2); track.push({ x: p.x, z: p.z, h: W.height(p.x, p.z) }); }
    const raw = track.map(p => p.h);
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -6; k <= 6; k++) s += raw[(i + k + N) % N]; track[i].y = Math.max(s / 13, raw[i]) + 0.12; }
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.12, 0.35), mat(0x8a5a35), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const p = track[i], n = track[(i + 1) % N];
      q.setFromAxisAngle(up, Math.atan2(n.x - p.x, n.z - p.z));
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1)); sleepers.setMatrixAt(i, m);
    }
    sleepers.receiveShadow = true; scene.add(sleepers);
    for (const side of [-0.6, 0.6]) {
      const pts = track.map((p, i) => { const n = track[(i + 1) % N], a = Math.atan2(n.x - p.x, n.z - p.z); return new THREE.Vector3(p.x + Math.cos(a) * side, p.y + 0.12, p.z - Math.sin(a) * side); });
      const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), N, 0.07, 4, true), mat(0x9a9a9a));
      scene.add(rail);
    }
  }
  // position on the loop for u in [0, 1)
  function along(u) {
    u = ((u % 1) + 1) % 1;
    const f = u * N, i = Math.floor(f) % N, k = f - Math.floor(f), a = track[i], b = track[(i + 1) % N];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, ry: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  let trackLen = 0;

  // ---------- state ----------
  const V = {};          // id -> vehicle
  const train = { u: 0, wait: 0, cars: [], engine: null, puff: 0 };
  const STATION_U = 0.235;   // just before the crossing with the beach path
  let ride = null, nearV = null;

  function landSpotNear(x, z) {   // closest dry spot (for getting out of the boat)
    for (const r of [2.2, 3, 4]) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (A.floorAt(px, pz) > 0.2 && W.colliders.every(c => Math.hypot(c.x - px, c.z - pz) > c.r + 0.7)) return { x: px, z: pz };
    }
    return null;
  }
  const boatOk = (x, z) => W.height(x, z) < -0.6 && !(Math.abs(x - W.spots.pier.x) < W.spots.pier.w + 1 && z > W.spots.pier.z0 - 1 && z < W.spots.pier.z1 + 1.5);
  const bikeOk = (x, z) => A.floorAt(x, z) > -0.25;

  function init(api) {
    A = api;
    buildTrack(A.scene);
    for (let i = 0; i < N; i++) { const a = track[i], b = track[(i + 1) % N]; trackLen += Math.hypot(b.x - a.x, b.z - a.z); }
    // the station: a little roof on the inside of the loop, by the beach path
    const st = along(STATION_U), inX = Math.cos(st.ry), inZ = -Math.sin(st.ry);
    const station = new THREE.Group();
    const plat = box(2.2, 0.3, 5, 0xc9c1b0); plat.position.y = 0.15;
    const roof = box(2.8, 0.2, 5.4, 0xe2574c); roof.position.y = 2.8;
    for (const z of [-2.2, 2.2]) { const p = cyl(0.1, 0.1, 2.6, 0xffffff, 6); p.position.set(-0.8, 1.45, z); station.add(p); }
    const sign = box(0.1, 0.6, 1.6, 0xfff7c8); sign.position.set(-0.85, 2.3, 0);
    station.add(plat, roof, sign); station.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
    const sx = st.x - inX * 2.2, sz = st.z - inZ * 2.2;   // inX/inZ point right of travel = outside; go the other way
    station.position.set(sx, A.floorAt(sx, sz) - 0.05, sz); station.rotation.y = st.ry; A.scene.add(station);
    RIDES.station = { x: sx, z: sz };

    // bike: on the plaza, between two friends' party spots
    const pl = W.PLAZA, ba = 0.4 + Math.PI / 6;
    V.bike = { id: 'bike', name: 'bike', emoji: '🚲', g: makeBike(), speed: 15, jump: 0.8, ok: bikeOk,
      home: { x: pl.x + Math.cos(ba) * 8.5, z: pl.z + Math.sin(ba) * 8.5, ry: 0.6 } };
    // boat: in the deep water beside the pier
    const pr = W.spots.pier;
    V.boat = { id: 'boat', name: 'boat', emoji: '⛵', g: makeBoat(), speed: 11, jump: 0, ok: boatOk,
      home: { x: pr.x + 4.5, z: pr.z0 + 8, ry: Math.PI } };
    for (const v of Object.values(V)) { Object.assign(v, { x: v.home.x, z: v.home.z, ry: v.home.ry }); v.g.traverse(o => { o.castShadow = true; }); A.scene.add(v.g); }
    // train: engine + two carriages
    train.engine = makeEngine(); train.cars = [makeCar(0x3f7fd0), makeCar(0xffc93c)];
    for (const g of [train.engine, ...train.cars]) { g.traverse(o => { o.castShadow = true; }); A.scene.add(g); }
    train.u = STATION_U + 0.01; train.wait = STATION_WAIT;
    V.train = { id: 'train', name: 'train', emoji: '🚂', g: train.cars[0], speed: TRAIN_SPEED, jump: 0, train: true };

    $('#ride').addEventListener('click', () => { A.audio(); toggle(); });
    addEventListener('keydown', e => {
      if (!A.started() || A.busy() || (window.BUILD && BUILD.on)) return;
      const talkKey = (e.code === 'KeyE' || e.code === 'Enter') && !(window.QUESTS && QUESTS.near);   // E talks first, F always rides
      if ((e.code === 'KeyF' || talkKey) && (ride || nearV)) { e.preventDefault(); toggle(); }
    });
    placeAll(0);
  }

  function toggle() {
    const P = A.player();
    if (ride) { getOff(); return; }
    if (!nearV) return;
    ride = nearV; P.ride = ride; P.vx = P.vz = P.vy = 0;
    if (!ride.train) { P.x = ride.x; P.z = ride.z; P.ry = ride.ry; }
    A.sfx[ride.id === 'boat' ? 'splash' : 'jump']();
    A.toast({ bike: '🚲 Off we go! Bikes can\'t go in the sea.', boat: '⛵ Sail around the island!', train: '🚂 Choo choo! All aboard!' }[ride.id]);
    refresh();
  }
  function getOff() {
    const P = A.player(), v = ride;
    ride = null; P.ride = null; P.vy = 0;
    if (v.train) {   // hop off on the inside of the loop
      const p = along(train.u - 0.012), ix = -Math.cos(p.ry), iz = Math.sin(p.ry);
      P.x = p.x + ix * 2.6; P.z = p.z + iz * 2.6;
    } else if (v.id === 'boat') {
      const s = landSpotNear(P.x, P.z); if (s) { P.x = s.x; P.z = s.z; } else P.x += Math.cos(P.ry) * 1.6;
    } else { P.x += Math.cos(P.ry) * 1.3; P.z -= Math.sin(P.ry) * 1.3; }
    P.y = Math.max(A.floorAt(P.x, P.z), -0.55) + 0.3;
    nearV = v; refresh();
  }
  function placeAll(dt) {
    // train runs all the time and waits at the station
    if (train.wait > 0) train.wait -= dt;
    else {
      const before = train.u; train.u = (train.u + TRAIN_SPEED * dt / trackLen) % 1;
      const crossed = before < STATION_U && train.u >= STATION_U || (before > train.u && STATION_U < train.u);
      if (crossed) { train.wait = STATION_WAIT; if (ride === V.train || nearTrain()) A.sfx.toot && A.sfx.toot(); }
    }
    const gap = 3.2 / trackLen;
    [train.engine, ...train.cars].forEach((g, i) => { const p = along(train.u - gap * i); g.position.set(p.x, p.y, p.z); g.rotation.y = p.ry; });
    for (const v of [V.bike, V.boat]) { v.g.position.set(v.x, v.id === 'boat' ? 0 : A.floorAt(v.x, v.z), v.z); v.g.rotation.y = v.ry; }
  }
  const nearTrain = () => { const P = A.player(); return [train.engine, ...train.cars].some(g => Math.hypot(g.position.x - P.x, g.position.z - P.z) < BOARD_R + 0.8); };

  // called by game.js every frame, after the player moved
  function update(t, dt) {
    const P = A.player();
    if (ride && !ride.train) { ride.x = P.x; ride.z = P.z; ride.ry = P.ry; }
    placeAll(dt);
    if (ride === V.bike) for (const w of V.bike.g.userData.wheels) w.rotation.x += Math.hypot(P.vx, P.vz) * dt / 0.45;
    if (ride === V.boat || !ride) V.boat.g.position.y = Math.sin(t * 1.6) * 0.08, V.boat.g.rotation.z = Math.sin(t * 1.1) * 0.04;
    if (ride && ride.train) {   // sit in the first carriage
      const c = train.cars[0];
      P.x = c.position.x; P.z = c.position.z; P.y = c.position.y + c.userData.seatY - 0.55; P.ry = c.rotation.y;
    }
    // chimney puffs while moving
    if (train.wait <= 0 && (train.puff -= dt) < 0) {
      train.puff = 0.45; const ch = train.engine.userData.chim, w = new THREE.Vector3(); ch.getWorldPosition(w);
      A.burst(w.x, w.y + 0.5, w.z, 0xffffff);
    }
    // what can we hop on?
    nearV = null;
    if (!ride && A.started() && !A.busy()) {
      let best = BOARD_R;
      for (const v of [V.bike, V.boat]) { const d = Math.hypot(v.x - P.x, v.z - P.z); if (d < best && Math.abs(P.y - (v.id === 'boat' ? 0 : A.floorAt(v.x, v.z))) < 2) { best = d; nearV = v; } }
      if (!nearV && nearTrain()) nearV = V.train;
    }
    refresh();
  }
  function refresh() {
    const b = $('#ride'), show = A.started() && !A.busy() && !(window.QUESTS && QUESTS.dlgOpen) && (ride || nearV);
    b.hidden = !show;
    if (!show) return;
    b.innerHTML = ride ? `⬇️ Get off<kbd>F</kbd>` : `${nearV.emoji} ${nearV.train ? 'Hop on the train' : nearV.id === 'boat' ? 'Get in the boat' : 'Ride the bike'}<kbd>F</kbd>`;
  }
  // after a reload everything is back home; also used by tests
  function reset() { if (ride) getOff(); for (const v of [V.bike, V.boat]) Object.assign(v, { x: v.home.x, z: v.home.z, ry: v.home.ry }); placeAll(0); }

  window.RIDES = { init, update, toggle, reset, along, V, train, track, get ride() { return ride; }, get near() { return nearV; }, STATION_U, boatOk, bikeOk };
})();

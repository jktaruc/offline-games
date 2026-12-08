// Pandesal sa Umaga: early-morning life. Two tricycles and a jogger doing laps (keep right, they wait for the bike),
// a sweeper in front of the panaderya, roosters that crow, and the sari-sari store that opens its window at 5:30.
// People are simplified from Jeepney City's passengers.js person(). They block the bike (no fines).
window.NPC = (() => {
  const W = window.WORLD;
  const mats = {}, mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  const GEO = { leg: new THREE.CapsuleGeometry(0.11, 0.62, 3, 8), body: new THREE.CapsuleGeometry(0.25, 0.36, 4, 10), head: new THREE.SphereGeometry(0.21, 12, 8),
    arm: new THREE.CapsuleGeometry(0.07, 0.46, 3, 8), box: new THREE.BoxGeometry(1, 1, 1), wheel: new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12) };
  GEO.leg.translate(0, -0.42, 0); GEO.arm.translate(0, -0.3, 0);   // pivots at the hip / shoulder
  const SKIN = [0x8d5a3b, 0xa8704a, 0xc08a5e, 0x7a4a2e];
  let skinK = 0;

  // a person, front is +z. userData: legs, arms ([left, right]; rotation.z lifts an arm sideways)
  function person(shirt, pants = 0x34495e) {
    const g = new THREE.Group(), skin = mat(SKIN[skinK++ % SKIN.length]);
    const body = new THREE.Mesh(GEO.body, mat(shirt)); body.position.y = 1.42; body.scale.z = 0.7; g.add(body);
    const head = new THREE.Mesh(GEO.head, skin); head.position.y = 2.04; g.add(head);
    const hair = new THREE.Mesh(GEO.box, mat(0x1b1209)); hair.scale.set(0.4, 0.14, 0.4); hair.position.set(0, 2.2, -0.03); g.add(hair);
    const legs = [-1, 1].map(s => { const l = new THREE.Mesh(GEO.leg, mat(pants)); l.position.set(s * 0.13, 1.02, 0); g.add(l); return l; });
    const arms = [-1, 1].map(s => { const a = new THREE.Mesh(GEO.arm, skin); a.position.set(s * 0.33, 1.74, 0); a.rotation.z = s * 0.08; g.add(a); return a; });
    const sh = W.softShadow(0.9, 0.9, true); sh.position.y = 0.02; g.add(sh);
    g.userData = { legs, arms };
    return g;
  }
  const part = (g, c, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(GEO.box, mat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
  function tricycle(color) {   // a motorbike with a roofed sidecar, front is +z
    const g = new THREE.Group();
    part(g, color, 1.1, 1.0, 1.7, -0.45, 0.95, 0);       // sidecar body
    part(g, 0x222222, 1.2, 0.08, 1.9, -0.45, 1.9, 0);     // roof
    part(g, 0xdddddd, 0.08, 0.9, 0.08, 0.05, 1.45, 0.8); // roof post
    part(g, color, 0.3, 0.45, 1.5, 0.45, 0.75, 0.05);    // motorbike
    part(g, 0x333333, 0.35, 0.12, 0.5, 0.45, 1.05, -0.2);  // seat
    part(g, 0xfff3b0, 0.18, 0.12, 0.06, 0.45, 1.05, 0.82); // headlight
    for (const [x, z] of [[0.45, 0.75], [0.45, -0.65], [-0.75, -0.2]]) { const w = new THREE.Mesh(GEO.wheel, mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.28, z); g.add(w); }
    const rider = person(0x1f5fa8, 0x3e2723); rider.position.set(0.45, 0.05, -0.15); rider.userData.legs.forEach(l => { l.rotation.x = -1.2; }); g.add(rider);
    const sh = W.softShadow(1.8, 2.4); sh.position.y = 0.02; g.add(sh);
    return g;
  }
  function rooster() {
    const g = new THREE.Group();
    part(g, 0x8b3a1a, 0.3, 0.3, 0.45, 0, 0.35, 0);
    part(g, 0x1b5e20, 0.12, 0.35, 0.25, 0, 0.55, -0.25);  // tail
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.2); g.add(head);
    part(head, 0x8b3a1a, 0.16, 0.18, 0.16, 0, 0, 0); part(head, 0xd32f2f, 0.05, 0.1, 0.14, 0, 0.13, 0); part(head, 0xf2b632, 0.06, 0.05, 0.1, 0, -0.02, 0.12);
    for (const s of [-1, 1]) part(g, 0xf2b632, 0.04, 0.22, 0.04, s * 0.08, 0.1, 0);
    g.userData.head = head;
    return g;
  }

  // ---------- laps: a closed corner list, shifted to the right of travel (keep right) ----------
  const right = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: -(b.z - a.z) / l, z: (b.x - a.x) / l }; };
  function lane(pts, off) {
    const n = pts.length;
    return pts.map((p, k) => {
      const r1 = right(pts[(k - 1 + n) % n], p), r2 = right(p, pts[(k + 1) % n]);
      const same = Math.abs(r1.x - r2.x) < 1e-6 && Math.abs(r1.z - r2.z) < 1e-6;
      return { x: p.x + (same ? r1.x : r1.x + r2.x) * off, z: p.z + (same ? r1.z : r1.z + r2.z) * off };
    });
  }
  const R0 = W.roadC(0), R1 = W.roadC(1), R2 = W.roadC(2), R3 = W.roadC(3), sq = (a, b, c, d) => [{ x: a, z: b }, { x: c, z: b }, { x: c, z: d }, { x: a, z: d }];
  const ccw = p => [p[0], p[3], p[2], p[1]];
  const movers = [];
  // kind, path, speed m/s, radius, how far ahead it looks for the bike, start fraction of the lap
  const SPEC = [
    { kind: 'trike', color: 0xd23f2a, path: lane(ccw(sq(R0, R0, R3, R3)), 1.4), v: 5, r: 1.1, look: 5, u0: 0.35 },   // outer roads, outer lane
    { kind: 'trike', color: 0x1f8f5f, path: lane(sq(R2, R2, R3, R3), 1.4), v: 4.5, r: 1.1, look: 5, u0: 0.1 },        // round the court, court side
    { kind: 'jogger', color: 0xf08a3c, path: lane(ccw(sq(R1, R1, R2, R2)), 2.4), v: 2.6, r: 0.4, look: 2.2, u0: 0.6 },  // inner roads
    { kind: 'sweeper', color: 0x7a5cc7, path: [{ x: W.HOME.x - 14, z: W.HOME.z - 0.4 }, { x: W.HOME.x - 7, z: W.HOME.z - 0.4 }], v: 0.5, r: 0.4, look: 1.5, u0: 0 },
  ];
  const lapLen = p => p.reduce((a, q, k) => a + Math.hypot(p[(k + 1) % p.length].x - q.x, p[(k + 1) % p.length].z - q.z), 0);
  function at(m, u) {   // position and direction at distance u along the lap
    const p = m.path; u = ((u % m.len) + m.len) % m.len;
    for (let k = 0; k < p.length; k++) {
      const a = p[k], b = p[(k + 1) % p.length], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (u <= l) return { x: a.x + (b.x - a.x) * u / l, z: a.z + (b.z - a.z) * u / l, fx: (b.x - a.x) / l, fz: (b.z - a.z) / l };
      u -= l;
    }
    return { x: p[0].x, z: p[0].z, fx: 1, fz: 0 };
  }

  const roosters = [], store = {};
  function init(scene) {
    for (const s of SPEC) {
      const g = s.kind === 'trike' ? tricycle(s.color) : person(s.color, s.kind === 'jogger' ? 0x222222 : 0x5d4037);
      if (s.kind === 'sweeper') { part(g, 0xc8a050, 0.05, 1.4, 0.05, 0.35, 0.9, 0.45).rotation.x = 0.5; part(g, 0x8a6a30, 0.4, 0.25, 0.1, 0.35, 0.25, 0.75); }   // walis tingting
      scene.add(g);
      movers.push({ ...s, g, len: lapLen(s.path), u: 0, x: 0, z: 0, waiting: false });
    }
    // roosters in three front yards
    for (const id of [5, 22, 40]) {
      const h = W.houses[id], g = rooster();
      g.position.set(h.x + 1.6, 0.16, h.z + h.s * 3.4); g.rotation.y = h.face + 0.8; scene.add(g);
      roosters.push({ g, x: g.position.x, z: g.position.z, next: 0, crowT: -9, id });
    }
    // the sari-sari store: a sign and a shutter over the house window that rolls up at 5:30
    const h = W.houses[W.STORE], g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = h.face; scene.add(g);
    const c = document.createElement('canvas'); c.width = 256; c.height = 48; const q = c.getContext('2d');
    q.fillStyle = '#1565c0'; q.fillRect(0, 0, 256, 48); q.fillStyle = '#fff'; q.font = '900 30px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('SARI-SARI STORE', 128, 25);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), emissive: 0x334455 })); sign.position.set(0.9, 2.6, 2.56); g.add(sign);
    store.shutter = part(g, 0x9aa3a8, 2.3, 1.2, 0.08, 0.9, 1.75, 2.62);
    store.ledge = part(g, 0x8a5a35, 2.3, 0.08, 0.4, 0.9, 1.2, 2.75);
    store.open = false;
  }
  function reset() {
    for (const m of movers) { m.u = m.u0 * m.len; place(m); }
    for (const r of roosters) { r.next = 4 + roosters.indexOf(r) * 7; r.crowT = -9; }
    setStore(false);
  }
  function setStore(open) {
    store.open = open; store.shutter.position.y = open ? 2.3 : 1.75; store.shutter.scale.y = open ? 0.12 : 1.2; store.ledge.visible = open;
  }
  function place(m) {
    const p = at(m, m.u); m.x = p.x; m.z = p.z; m.fx = p.fx; m.fz = p.fz;
    m.g.position.set(p.x, 0, p.z); m.g.rotation.y = Math.atan2(p.fx, p.fz);
  }

  // one step: P is the bike; t the day clock; dayS the day length. onCrow(rooster, distance) for sound
  function update(dt, t, P, dayS, onCrow) {
    for (const m of movers) {
      const dx = P.x - m.x, dz = P.z - m.z, ahead = dx * m.fx + dz * m.fz, side = Math.abs(-dx * m.fz + dz * m.fx);
      m.waiting = ahead > 0 && ahead < m.look + m.r && side < m.r + 1.2;   // the bike is in the way: wait for it
      if (!m.waiting) { m.u += m.v * dt; place(m); }
      const legs = m.g.userData.legs, sw = m.waiting ? 0 : Math.sin(m.u * (m.kind === 'jogger' ? 2.2 : 3)) * (m.kind === 'jogger' ? 0.8 : 0.3);
      if (legs && m.kind !== 'trike') { legs[0].rotation.x = sw; legs[1].rotation.x = -sw; const a = m.g.userData.arms; a[0].rotation.x = -sw; a[1].rotation.x = m.kind === 'sweeper' ? -0.6 + sw : sw; }
    }
    for (const r of roosters) {
      const k = t - r.crowT;
      r.g.userData.head.rotation.x = k < 1.2 ? -0.7 : Math.max(0, Math.sin(t * 2.5 + r.id)) * 0.9;   // head up to crow, else pecking
      if (t >= r.next) { r.crowT = t; r.next = t + 14 + (r.id % 5) * 3; if (onCrow) onCrow(r, Math.hypot(P.x - r.x, P.z - r.z)); }
    }
    if (!store.open && t >= dayS / 2) { setStore(true); return 'store'; }
    return null;
  }
  // does anyone block a bike of radius r at (x, z)?
  const hit = (x, z, r) => movers.some(m => Math.hypot(x - m.x, z - m.z) < m.r + r);

  return { person, init, reset, update, hit, movers, roosters, store };
})();

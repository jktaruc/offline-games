// Pandesal sa Umaga: the route. Which houses order today, the order signs and rings on their gates,
// and hanging the bags: ride within HANG_R of an ordering gate below HANG_V and that whole order hangs.
window.ROUTE = (() => {
  const W = window.WORLD;
  const HANG_R = 3, HANG_V = 2.5;
  // day 1 is hand-picked (spread over the barangay, 12 bags); later days are seeded by the day number
  const DAY1 = [[4, 2], [10, 3], [25, 1], [28, 2], [37, 1], [40, 3]];
  function ordersFor(day) {
    if (day === 1) return DAY1.map(([house, bags]) => ({ house, bags }));
    let s = day * 7919 + 13;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (;;) {
      const ids = new Set(); while (ids.size < 6) ids.add(Math.floor(r() * W.houses.length));
      const list = [...ids].map(house => ({ house, bags: 1 + Math.floor(r() * 3) }));
      const n = list.reduce((a, o) => a + o.bags, 0);
      if (n >= 10 && n <= 14) return list;
    }
  }

  // ---------- gate props: order sign, ring on the road, the hung bags ----------
  const signMat = {};
  function signFor(n) {
    if (signMat[n]) return signMat[n];
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(6, 6, 116, 116, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = '#d23f2a'; g.stroke();
    g.fillStyle = '#c9a36a'; g.fillRect(22, 40, 40, 52); g.fillStyle = '#a07d48'; g.fillRect(22, 40, 40, 8);   // a paper bag
    g.fillStyle = '#2b2118'; g.font = '900 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 90, 68);
    return (signMat[n] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true }));
  }
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const ringGeo = new THREE.RingGeometry(HANG_R - 0.25, HANG_R, 40);
  const bagMat = new THREE.MeshLambertMaterial({ color: 0xc9a36a }), bagGeo = new THREE.BoxGeometry(0.26, 0.36, 0.18);
  let scene = null; const props = {};
  function propsFor(h) {
    if (props[h.id]) return props[h.id];
    const g = new THREE.Group(); g.position.set(h.gate.x, 0, h.gate.z);
    const sign = new THREE.Sprite(signFor(1)); sign.scale.set(1.2, 1.2, 1); sign.position.y = 2.7; g.add(sign);
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    const bags = [0, 1, 2].map(k => { const b = new THREE.Mesh(bagGeo, bagMat); b.position.set(-0.3 + k * 0.3, 1.15, h.s * 0.12); g.add(b); return b; });
    scene.add(g);
    return (props[h.id] = { g, sign, ring, bags });
  }

  let orders = [];
  function start(day) {
    for (const p of Object.values(props)) p.g.visible = false;
    orders = ordersFor(day).map(o => ({ ...o, h: W.houses[o.house], hung: false, at: null, pay: 0 }));
    for (const o of orders) {
      const p = propsFor(o.h); p.g.visible = true; p.sign.material = signFor(o.bags);
      p.sign.visible = p.ring.visible = true; p.bags.forEach(b => { b.visible = false; });
    }
    return orders;
  }
  // the gate the bike would hang at right now (nearest ordering gate in range), or null
  function gateNear(P) {
    let best = null, bd = HANG_R;
    for (const o of orders) { if (o.hung) continue; const d = Math.hypot(P.x - o.h.gate.x, P.z - o.h.gate.z); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  // called every step; onHang(order) is told about a new hang (it sets the pay)
  function update(P, t, onHang) {
    for (const o of orders) if (!o.hung) { const p = props[o.h.id]; p.sign.position.y = 2.7 + Math.sin(t * 3 + o.house) * 0.12; }
    if (P.v >= HANG_V) return null;
    const o = gateNear(P);
    if (!o || P.bags < o.bags) return null;
    o.hung = true; o.at = t; P.bags -= o.bags;
    const p = props[o.h.id]; p.sign.visible = p.ring.visible = false; p.bags.forEach((b, k) => { b.visible = k < o.bags; });
    onHang(o);
    return o;
  }

  return { HANG_R, HANG_V, DAY1, ordersFor, start, update, gateNear, init: s => { scene = s; }, orders: () => orders };
})();

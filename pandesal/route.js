// Pandesal sa Umaga: the route. Which houses order today, the order signs and rings on their gates,
// and hanging the bags: ride within HANG_R of an ordering gate below HANG_V and that whole order hangs.
// Wavers (slice 2): people who come to their gates and wave; call "Pandesaaal!" within CALL_R and each buys one bag.
window.ROUTE = (() => {
  const W = window.WORLD;
  const HANG_R = 3.3, HANG_V = 2.5, CALL_R = 12;   // HANG_R > 3: the middle of the road (3.0 m from a gate) still hangs
  // a house may order or wave only if its gate's ring stays clear of the home ring (else hanging it would end the day)
  // and it is not the sari-sari store
  const canUse = h => h.id !== W.STORE && Math.hypot(h.gate.x - W.HOME.x, h.gate.z - W.HOME.z) > HANG_R + W.HOME_R + 0.5;
  const usable = () => W.houses.filter(canUse).map(h => h.id);
  // day 1 is hand-picked: round the outer roads (10 bags) and one waver near the start; later days are seeded by the day number
  const DAY1 = [[1, 2], [19, 2], [34, 1], [43, 2], [31, 2], [16, 1]];
  const DAY1_WAVERS = [[11, 0]];   // [house, when they come out (fraction of the day)]
  const seeded = day => { let s = day * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  function ordersFor(day) {
    if (day === 1) return DAY1.map(([house, bags]) => ({ house, bags }));
    const r = seeded(day), ok = usable();
    for (;;) {
      const ids = new Set(); while (ids.size < 6) ids.add(ok[Math.floor(r() * ok.length)]);
      const list = [...ids].map(house => ({ house, bags: 1 + Math.floor(r() * 3) }));
      const n = list.reduce((a, o) => a + o.bags, 0);
      if (n >= 10 && n <= 14) return list;
    }
  }
  // 2-4 wavers a day (1 on day 1) at houses that do not order today
  function waversFor(day) {
    if (day === 1) return DAY1_WAVERS.map(([house, at]) => ({ house, at }));
    const r = seeded(day * 31 + 7), taken = new Set(ordersFor(day).map(o => o.house)), ok = usable().filter(id => !taken.has(id));
    const n = 2 + Math.floor(r() * 3), ids = new Set();
    while (ids.size < n) ids.add(ok[Math.floor(r() * ok.length)]);
    return [...ids].map(house => ({ house, at: Math.round(r() * 50) / 100 }));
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

  // ---------- wavers: a person at the gate, arm waving, a speech bubble ----------
  const bubbleMat = (() => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(4, 4, 152, 66, 20); g.fill(); g.beginPath(); g.moveTo(70, 68); g.lineTo(80, 92); g.lineTo(92, 68); g.fill();
    g.fillStyle = '#d23f2a'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🥖 ?', 80, 38);
    return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) });
  })();
  const waverG = {};
  function waverGroup(h, k) {
    if (waverG[h.id]) return waverG[h.id];
    const g = window.NPC.person([0xe07aa0, 0x3f8f4f, 0xf2b632, 0x7a5cc7][k % 4]);
    g.position.set(h.gate.x, 0.16, h.gate.z - h.s * 0.5); g.rotation.y = h.s > 0 ? 0 : Math.PI;   // on the sidewalk, facing the road
    const bubble = new THREE.Sprite(bubbleMat); bubble.scale.set(1.5, 0.9, 1); bubble.position.y = 2.9; g.add(bubble);
    const bag = new THREE.Mesh(bagGeo, bagMat); bag.position.set(-0.35, 0.95, 0.15); g.add(bag);
    scene.add(g);
    return (waverG[h.id] = { g, bubble, bag });
  }

  let orders = [], wavers = [];
  function start(day) {
    for (const p of Object.values(props)) p.g.visible = false;
    orders = ordersFor(day).map(o => ({ ...o, h: W.houses[o.house], hung: false, at: null, pay: 0 }));
    for (const o of orders) {
      const p = propsFor(o.h); p.g.visible = true; p.sign.material = signFor(o.bags);
      p.sign.visible = p.ring.visible = true; p.bags.forEach(b => { b.visible = false; });
    }
    for (const w of Object.values(waverG)) w.g.visible = false;
    wavers = waversFor(day).map((w, k) => ({ ...w, h: W.houses[w.house], m: waverGroup(W.houses[w.house], k), out: false, sold: false, soldAt: 0, pay: 0 }));
    return orders;
  }
  const waiting = () => wavers.filter(w => w.out && !w.sold);
  // a call: every waiting waver within CALL_R buys one bag while there are bags. onSell(waver) sets the pay.
  function call(P, t, onSell, radius = CALL_R) {
    const sold = [];
    for (const w of waiting()) {
      if (P.bags < 1) break;
      if (Math.hypot(P.x - w.h.gate.x, P.z - w.h.gate.z) > radius) continue;
      w.sold = true; w.soldAt = t; P.bags--; sold.push(w); onSell(w);
    }
    return sold;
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
    const dayS = window.CAREER.ECON.DAY_S;
    for (const w of wavers) {
      if (!w.out && t >= w.at * dayS) w.out = true;
      const m = w.m, arm = m.g.userData.arms[1];
      m.g.visible = w.out && !(w.sold && t - w.soldAt > 3);   // after buying they wave thanks, then go back inside
      m.bubble.visible = !w.sold; m.bag.visible = w.sold;
      arm.rotation.z = w.sold ? (t - w.soldAt < 1.5 ? 2.6 : 0.1) : 2.5 + Math.sin(t * 9 + w.house) * 0.45;
    }
    if (P.v >= HANG_V) return null;
    const o = gateNear(P);
    if (!o || P.bags < o.bags) return null;
    o.hung = true; o.at = t; P.bags -= o.bags;
    const p = props[o.h.id]; p.sign.visible = p.ring.visible = false; p.bags.forEach((b, k) => { b.visible = k < o.bags; });
    onHang(o);
    return o;
  }

  return { HANG_R, HANG_V, CALL_R, DAY1, ordersFor, waversFor, canUse, start, update, gateNear, call, waiting, init: s => { scene = s; }, orders: () => orders, wavers: () => wavers };
})();

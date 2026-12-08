// Pandesal sa Umaga: the bike. Sunny Isle's bike model with a big rear basket and a rider (cap + towel),
// heading/turn-rate physics (it rides like a bike: no strafing, no reverse) and the left-thumb joystick.
window.BIKE = (() => {
  const W = window.WORLD;
  const K = { MAX_V: 7, ACC: 4.5, BRAKE: 7, LETGO: 4, COAST: 2, LEAN_MAX: 0.35, TURN_MIN: 1.0, TURN_MAX: 2.4, R: 0.4 };
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  const wheel = r => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 6, 16), mat(0x333333)); m.rotation.y = Math.PI / 2; return m; };

  // ---------- model (from Sunny Isle makeBike, front is +z) ----------
  function make() {
    const g = new THREE.Group();
    const w1 = wheel(0.45), w2 = wheel(0.45); w1.position.set(0, 0.45, 0.75); w2.position.set(0, 0.45, -0.75);
    const frame = box(0.12, 0.12, 1.5, 0xe2574c); frame.position.set(0, 0.85, 0);
    const down = box(0.12, 0.7, 0.12, 0xe2574c); down.position.set(0, 0.6, 0.65); down.rotation.x = -0.35;
    const post = box(0.12, 0.5, 0.12, 0xe2574c); post.position.set(0, 1.05, -0.45);
    const seat = box(0.3, 0.1, 0.45, 0x333333); seat.position.set(0, 1.32, -0.45);
    const bar = box(0.8, 0.08, 0.08, 0xc0c0c0); bar.position.set(0, 1.35, 0.75);
    const stem = box(0.08, 0.5, 0.08, 0xc0c0c0); stem.position.set(0, 1.1, 0.75);
    const basket = box(0.8, 0.55, 0.7, 0xd9b26a); basket.position.set(0, 1.25, -1.05);   // big rear basket for the bags
    const rack = box(0.6, 0.06, 0.7, 0x777777); rack.position.set(0, 0.95, -0.95);
    g.add(w1, w2, frame, down, post, seat, bar, stem, basket, rack);
    // bags peeking out of the basket (one shown per 2 bags)
    const bagM = mat(0xc9a36a), bags = [];
    for (let k = 0; k < 6; k++) { const b = box(0.22, 0.3, 0.16, 0); b.material = bagM; b.position.set(-0.24 + (k % 3) * 0.24, 1.55, -1.2 + Math.floor(k / 3) * 0.28); g.add(b); bags.push(b); }
    // rider: cap, towel round the neck, legs that pedal
    const shirt = mat(0x3f7fd0), skin = mat(0xc68a5a);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.3), shirt); torso.position.set(0, 1.78, -0.25); torso.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin); head.position.set(0, 2.28, -0.05);
    const cap = box(0.36, 0.1, 0.36, 0xd23f2a); cap.position.set(0, 2.42, -0.05);
    const brim = box(0.3, 0.03, 0.2, 0xd23f2a); brim.position.set(0, 2.38, 0.17);
    const towel = box(0.5, 0.1, 0.36, 0xffffff); towel.position.set(0, 2.08, -0.13); towel.rotation.x = 0.35;
    const arms = [-1, 1].map(s => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.75), skin); a.position.set(s * 0.3, 1.72, 0.3); a.rotation.x = 0.5; return a; });
    const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.14, 1.42, -0.4); const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), mat(0x37474f)); l.position.set(0, -0.36, 0.12); p.add(l); return p; });
    g.add(torso, head, cap, brim, towel, ...arms, ...legs);
    const sh = W.softShadow(0.9, 2.2); g.add(sh);
    g.userData = { wheels: [w1, w2], legs, bags, crank: 0 };
    return g;
  }
  function animate(g, P, dt) {
    const u = g.userData; u.crank += P.v * dt / 0.45;
    for (const w of u.wheels) w.rotation.x = u.crank;
    u.legs.forEach((l, k) => { l.rotation.x = Math.sin(u.crank * 0.5 + k * Math.PI) * 0.6; });
    u.bags.forEach((b, k) => { b.visible = P.bags > k * 2; });
    g.position.set(P.x, W.inEsk(P.x, P.z) ? 0.01 : 0, P.z); g.rotation.y = P.h;
    g.rotation.z = -(P.lean || 0);
  }

  // ---------- physics ----------
  const turnRate = v => Math.min(K.TURN_MAX, K.TURN_MIN + v * 0.25);   // slow: walk it round; fast: wide-ish turns
  // api.npcHit (set by npc.js): people and tricycles block the bike too
  const blocked = (x, z) => !W.inside(x, z, K.R) || !!W.inBlock(x, z, K.R) || !!(api.npcHit && api.npcHit(x, z, K.R));
  // inp: { pedal 0..1, brake (true, or 'soft' when the stick is let go), steer -1..1 (+ is left) }; the same for keys and the joystick, never camera-relative
  function step(P, inp, dt) {
    const pedal = inp.pedal, dh = inp.steer * turnRate(P.v) * dt;
    const lean = Math.max(-K.LEAN_MAX, Math.min(K.LEAN_MAX, (dh / dt) * P.v * 0.05));
    P.h += dh; P.lean = (P.lean || 0) + (lean - (P.lean || 0)) * Math.min(1, dt * 6);
    if (inp.brake) P.v = Math.max(0, P.v - (inp.brake === 'soft' ? K.LETGO : K.BRAKE) * dt);
    else if (pedal > 0 && P.v < K.MAX_V * pedal) P.v = Math.min(K.MAX_V * pedal, P.v + K.ACC * dt);
    else P.v = Math.max(0, P.v - K.COAST * dt);
    const nx = P.x + Math.sin(P.h) * P.v * dt, nz = P.z + Math.cos(P.h) * P.v * dt;
    if (!blocked(nx, nz)) { P.x = nx; P.z = nz; }
    else {   // slide along the wall, losing speed
      P.bumps++;
      if (!blocked(nx, P.z)) P.x = nx; else if (!blocked(P.x, nz)) P.z = nz; else P.v = 0;
      P.v *= 0.9;
    }
    P.odo += P.v * dt;
  }

  // ---------- joystick (from Sunny Isle): left 45% of the screen on touch ----------
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, used: false };
  function joyShow(on) {
    const j = document.querySelector('#joy'); j.hidden = !on; if (!on) return;
    j.style.left = joy.ox + 'px'; j.style.top = joy.oy + 'px';
    j.firstElementChild.style.transform = `translate(${joy.x * 40}px, ${joy.y * 40}px)`;
  }
  function bindJoystick(el, active) {
    el.addEventListener('pointerdown', e => {
      if (!active() || e.pointerType !== 'touch' || e.clientX > innerWidth * 0.45 || joy.id !== null) return;
      joy.id = e.pointerId; joy.used = true; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joyShow(true);
    });
    addEventListener('pointermove', e => {
      if (e.pointerId !== joy.id) return;
      const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), m = 55, k = d > m ? m / d : 1;
      joy.x = dx * k / m; joy.y = dy * k / m; joyShow(true);
    });
    const end = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyShow(false); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    addEventListener('blur', () => { joy.id = null; joy.x = joy.y = 0; joyShow(false); });
  }
  // joystick -> bike input, like handlebars: x steers, up pedals, pulling back brakes (7 m/s²). Letting go brakes gently (4 m/s²).
  function joyInput() {
    if (joy.id === null) return joy.used ? { pedal: 0, brake: 'soft', steer: 0 } : null;
    const x = Math.abs(joy.x) < 0.15 ? 0 : joy.x;
    return { pedal: joy.y < -0.15 ? Math.min(1, -joy.y) : 0, brake: joy.y > 0.3, steer: -x };
  }

  const api = { K, make, animate, step, blocked, turnRate, joy, bindJoystick, joyInput, npcHit: null };
  return api;
})();

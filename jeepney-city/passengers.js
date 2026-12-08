// Jeepney City: passengers. People wait at the curb and wave; stop beside them (curb side) to pick them up.
// Riders pay ("Bayad po!"), you hand back the sukli, and they call "Para po!" near their stop.
// Rules follow Jeepney Route Rush: correct change can earn a tip and a combo bonus; a timeout costs a complaint fee.
window.PAX = api => {
  const { scene, W, P, earn, toast, sfx } = api;
  const $ = s => document.querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const seats = () => (api.seats ? api.seats() : 10), say = t => api.say && api.say(t);
  const WAITING = 12, CHANGE_SECONDS = 20, PICKUP = 14;   // stop within PICKUP metres of someone to take them
  // y = young (Student discount), a = adult (no discount), s = senior (Senior discount); up to ~29 people are around at once, so 48 names
  const AGES = {
    y: ['Junjun', 'Nene', 'Bunso', 'Totoy', 'Inday', 'Popoy', 'Jopet', 'Bea', 'Migo', 'Kaye', 'Ella', 'Paolo', 'Andeng', 'Jomar', 'Dindin'],
    a: ['Ate Joy', 'Kuya Jun', 'Ate Weng', 'Kuya Boy', 'Tita Baby', 'Ate Lorna', 'Kuya Dodong', 'Tito Rey', 'Tita Marites', 'Ate Cha', 'Kuya Bong', 'Tito Nonoy', 'Ate Len', 'Kuya Jojo', 'Tita Liza', 'Mang Arnel', 'Rowena', 'Edgar'],
    s: ['Mang Tonyo', 'Aling Bebang', 'Lola Cora', 'Mang Berto', 'Tatay Ramon', 'Lolo Pepe', 'Lola Nita', 'Aling Puring', 'Mang Isko', 'Lola Charing', 'Lolo Ben', 'Nanay Fe', 'Aling Tessie', 'Lolo Andoy', 'Lola Pacing'],
  };
  const NAMES = [...AGES.y, ...AGES.a, ...AGES.s];
  const ageOf = n => (AGES.y.includes(n) ? 'y' : AGES.s.includes(n) || /^(Lola|Lolo|Aling|Nanay|Tatay)\b/.test(n) ? 's' : 'a');
  // the same 25% of riders get a discount overall, all of it on young and senior names (adults pay full)
  const DISC_P = Math.min(1, 0.25 * NAMES.length / (AGES.y.length + AGES.s.length));
  const SHIRTS = [0xd23f2a, 0x1f5fa8, 0xf2b632, 0x3f8f4f, 0xe07aa0, 0x7a5cc7, 0xffffff, 0xf08a3c];
  const SKIN = [0x8d5a3b, 0xa8704a, 0xc08a5e, 0x7a4a2e, 0xb57c52];
  const BILLS = [20, 20, 50, 50, 100];
  const timeoutPenalty = owed => Math.round(5 + owed * 0.1);   // same as Route Rush: ignoring change never pays
  const fareFor = d => Math.round(Math.min(25, 13 + Math.floor(Math.max(0, d - 200) / 150)) * (api.fareK ? api.fareK() : 1));   // ₱13 minimum, +₱1 per 150 m; express route and night shift pay more

  // people wait only at the loading/unloading zones on the route: three places along each zone's curb
  const spots = [];
  const buildSpots = () => { spots.length = 0; for (const z of W.zones) for (const t of [-4, 0, 4]) spots.push({ x: z.curb.x + z.dx * t, z: z.curb.z + z.dz * t, face: z.face, zone: z }); };
  buildSpots();

  // ---------- people (low-poly) ----------
  const mats = {};
  const mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  // rounded low-poly people: limbs pivot at the hip and shoulder so they can swing
  const G = { leg: new THREE.CapsuleGeometry(0.11, 0.62, 3, 8), body: new THREE.CapsuleGeometry(0.25, 0.36, 4, 10), head: new THREE.SphereGeometry(0.21, 14, 10),
    hair: new THREE.SphereGeometry(0.225, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), arm: new THREE.CapsuleGeometry(0.07, 0.46, 3, 8),
    sleeve: new THREE.CapsuleGeometry(0.095, 0.14, 3, 8), shoe: new THREE.BoxGeometry(0.17, 0.1, 0.3), neck: new THREE.CylinderGeometry(0.08, 0.09, 0.14, 8),
    cap: new THREE.SphereGeometry(0.235, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), brim: new THREE.BoxGeometry(0.3, 0.03, 0.2) };
  G.leg.translate(0, -0.42, 0); G.arm.translate(0, -0.3, 0); G.sleeve.translate(0, -0.08, 0);   // pivots at the hip / shoulder
  G.body.scale(1, 1, 0.7);
  const PMAT = new THREE.MeshLambertMaterial({ vertexColors: true }), PGEO = {}, col = new THREE.Color(), m4 = new THREE.Matrix4(), e3 = new THREE.Euler();
  function bake(parts) {   // [geometry, colour, x, y, z, rotX, scaleY] parts -> one geometry with vertex colours
    const p = [], n = [], c = [], v = new THREE.Vector3();
    for (const [geo, hex, x, y, z, rx = 0, sy = 1] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo; m4.compose(v.set(x, y, z), new THREE.Quaternion().setFromEuler(e3.set(rx, 0, 0)), new THREE.Vector3(1, sy, 1));
      const gg = g.clone().applyMatrix4(m4); col.setHex(hex);   // setHex already converts sRGB to the linear working space
      p.push(...gg.attributes.position.array); n.push(...gg.attributes.normal.array); for (let i = 0; i < gg.attributes.position.count; i++) c.push(col.r, col.g, col.b);
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return out;
  }
  const PANTS = [0x34495e, 0x2c3e50, 0x5d4037, 0x1e3a5f, 0x6d6d6d, 0x3e2723, 0x8d6e63], HAIR = [0x1b1209, 0x2a1a0e, 0x3b2716, 0x111111, 0x5a3a22, 0xbdbdbd];
  const RING = new THREE.RingGeometry(1.1, 1.5, 24), RING_MAT = new THREE.MeshBasicMaterial({ color: 0x3fd16a, transparent: true, opacity: 0.8 });
  function person(shirt, skin) {
    // each person is 5 meshes (torso+head, 2 legs, 2 arms) with colours baked into the vertices, so a crowd stays cheap to draw
    const g = new THREE.Group(), pants = pick(PANTS), hat = Math.random() < 0.18, hairC = hat ? pick([0xc62828, 0x1565c0, 0xfafafa, 0x2e7d32]) : pick(HAIR);
    const key = [shirt, skin, pants, hairC, hat].join('|');
    const geo = PGEO[key] || (PGEO[key] = {
      top: bake([[G.body, shirt, 0, 1.42, 0], [G.neck, skin, 0, 1.86, 0], [G.head, skin, 0, 2.06, 0, 0, 1.1], [hat ? G.cap : G.hair, hairC, 0, 2.08, -0.01, -0.15]].concat(hat ? [[G.brim, hairC, 0, 2.14, 0.2]] : [])),
      leg: bake([[G.leg, pants, 0, 0, 0], [G.shoe, 0x222222, 0, -0.86, 0.05]]),
      arm: bake([[G.arm, skin, 0, 0, 0], [G.sleeve, shirt, 0, 0, 0]]) });
    const torso = new THREE.Mesh(geo.top, PMAT); torso.castShadow = true; g.add(torso);
    const legs = [-1, 1].map(s => { const l = new THREE.Mesh(geo.leg, PMAT); l.position.set(s * 0.13, 1.02, 0); l.castShadow = true; g.add(l); return l; });
    const limb = s => { const a = new THREE.Mesh(geo.arm, PMAT); a.position.set(s * 0.33, 1.74, 0); a.rotation.z = s * 0.08; g.add(a); return a; };
    const arm = limb(1), arm2 = limb(-1);
    g.userData.legs = legs; g.userData.arm2 = arm2;
    // green ring on the curb: "stop here" (shown while they wave at you)
    const ring = new THREE.Mesh(RING, RING_MAT); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring);
    const sh = W.softShadow(1.1, 1.1, true); sh.position.y = 0.02; g.add(sh);
    g.userData.arm = arm; g.userData.ring = ring;
    return g;
  }

  // destination pin, shown above the stop a rider wants once they call "Para po!"
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 14, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf2b632, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  pin.visible = false; scene.add(pin);

  // students, seniors and PWDs pay 20% less (Philippine law); the fare is rounded to the peso
  const DISC = [{ icon: '🎓', get label() { return T('Student', 'Estudyante'); } }, { icon: '👵', label: 'Senior' }, { icon: '♿', label: 'PWD' }];
  const S = { gave: 0, forceBill: false, t: 0, waiting: [], riders: [], walkers: [], queue: [], cur: null, combo: 0, served: 0, missed: 0, easy: true };
  const right = () => ({ x: -Math.cos(P.h), z: Math.sin(P.h) });   // the curb side when you keep right
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function spawnWaiting(near = false) {
    for (let tries = 0; tries < 40; tries++) {
      const s = pick(spots), d = dist(s, P);
      if (near ? d > 160 || d < 20 : d < 40) continue;
      if (S.waiting.some(w => dist(w, s) < 6)) continue;
      const shirt = pick(SHIRTS), skin = pick(SKIN), mesh = person(shirt, skin);
      mesh.position.set(s.x, 0.3, s.z); mesh.rotation.y = s.face; scene.add(mesh);
      S.waiting.push({ x: s.x, z: s.z, face: s.face, zone: s.zone, name: pick(NAMES.filter(n => !S.riders.some(r => r.name === n) && !S.waiting.some(w => w.name === n))) || pick(NAMES), shirt, skin, mesh, phase: Math.random() * 6 });
      return true;
    }
    return false;
  }

  function board(w) {
    S.waiting.splice(S.waiting.indexOf(w), 1);
    // they walk to the jeep's rear door, then disappear inside
    S.walkers.push({ mesh: w.mesh, from: { x: w.x, z: w.z }, to: { x: P.x - Math.sin(P.h) * 3.6, z: P.z - Math.cos(P.h) * 3.6 }, t: 0, dur: 1.0, remove: true });
    sfx.board(false);
    // they get off at another zone further along the route
    const from = w.zone ? w.zone.s : W.routeNear(w.x, w.z).s;
    const options = W.zones.filter(z => { const a = W.ahead(from, z.s); return a > 150 && a < W.ROUTE_LEN * 0.8; });
    const zone = pick(options.length ? options : W.zones), ride = W.ahead(from, zone.s);
    const dest = { x: zone.lane.x, z: zone.lane.z, zone };
    const age = ageOf(w.name), full = fareFor(ride), disc = age !== 'a' && Math.random() < DISC_P ? (Math.random() < 0.15 ? DISC[2] : DISC[age === 'y' ? 0 : 1]) : null;   // a few are PWD
    const r = { name: w.name, shirt: w.shirt, skin: w.skin, dest, full, disc, fare: disc ? Math.round(full * 0.8) : full, payAt: S.t + rnd(2, 4), paid: false, called: false, from: { x: w.x, z: w.z } };
    S.riders.push(r);
    const who = `${r.disc ? r.disc.icon + ' ' : ''}${r.name}${r.disc ? ` (${r.disc.label}, −20%)` : ''}`, m = Math.round(ride);
    sfx.chime(); toast(T(`${who} is on board, going ${zone.landmark ? `to the <b>${LM(zone.landmark)}</b>` : 'to a stop'} ${m} m ahead.`, `Sumakay si ${who}, papunta ${zone.landmark ? `sa <b>${zone.landmark}</b>` : 'sa isang hintuan'}, ${m} m pa.`) + ` 🧍 ${S.riders.length}/${seats()}`);
  }

  function pay(r) {
    r.paid = true;
    say('Bayad po!');
    let paid = r.fare;
    if (Math.random() >= 0.35 || S.forceBill) { paid = pick(BILLS); while (paid <= r.fare) paid = paid === 20 ? 50 : 100; S.forceBill = false; }
    if (paid === r.fare) { earn(r.fare); sfx.coinExact(); toast(T(`“Here's my fare!” ${r.name} paid exact: ₱${r.fare}`, `“Bayad po!” Eksakto ang bayad ni ${r.name}: ₱${r.fare}`), 'minor'); return; }
    S.queue.push({ name: r.name, fare: r.fare, full: r.full, disc: r.disc, paid, given: 0, t: 0 });
  }

  function alight(r, onTime) {
    S.riders.splice(S.riders.indexOf(r), 1);
    const mesh = person(r.shirt, r.skin);
    const side = right(), door = { x: P.x - Math.sin(P.h) * 3.6, z: P.z - Math.cos(P.h) * 3.6 };
    mesh.position.set(door.x, 0.3, door.z); scene.add(mesh);
    S.walkers.push({ mesh, from: door, to: { x: door.x + side.x * 6, z: door.z + side.z * 6 }, t: 0, dur: 1.6, remove: true, fade: true });
    sfx.board(true);
    if (onTime) {
      S.served++; sfx.chime();
      if (Math.random() < 0.25 + (api.tipBonus ? api.tipBonus() * 0.15 : 0)) { const tip = 1 + ((Math.random() * 4) | 0); earn(tip); sfx.tip(); toast(T(`“Thank you!” ${r.name} tipped ₱${tip}`, `“Salamat po!” Nag-tip si ${r.name} ng ₱${tip}`), 'good minor'); }
      else toast(T(`“Thank you!” ${r.name} got off.`, `“Salamat po!” Bumaba na si ${r.name}.`), 'good minor');
    } else {
      S.missed++; sfx.bad(); toast(T(`“You passed my stop!” You missed ${r.name}'s stop.`, `“Lampas na po!” Nalampasan mo ang babaan ni ${r.name}.`), 'bad');
    }
  }

  // ---------- the sukli panel ----------
  const panel = $('#change');
  function showChange() {
    const c = S.cur;
    $('#ch-name').textContent = c.name; $('#ch-fare').innerHTML = c.disc ? `<s>₱${c.full}</s> ₱${c.fare} <span class="disc">${c.disc.icon} ${c.disc.label} −20%</span>` : '₱' + c.fare; $('#ch-paid').textContent = '₱' + c.paid;
    $('#ch-given').textContent = '₱0'; $('#ch-need').hidden = !S.easy; $('#ch-need').textContent = T('Change needed: ₱', 'Kailangang sukli: ₱') + (c.paid - c.fare);
    panel.hidden = false; sfx.coin();
  }
  function addCoin(v) { if (!S.cur) return; S.cur.given += v; $('#ch-given').textContent = '₱' + S.cur.given; sfx.coin(); }
  function resetChange() { if (!S.cur) return; S.cur.given = 0; $('#ch-given').textContent = '₱0'; }
  function give() {
    const c = S.cur; if (!c) return;
    const need = c.paid - c.fare;
    if (c.given === need) {
      earn(c.fare); S.combo++; S.gave++; S.bestCombo = Math.max(S.bestCombo || 0, S.combo); sfx.kaching(S.combo);
      const bonus = Math.min(Math.floor(S.combo / 3), 3);   // 3 right in a row: +₱1, 6: +₱2, 9+: +₱3
      if (bonus) earn(bonus);
      const comboTxt = bonus ? ` 🔥 Combo ×${S.combo}: +₱${bonus}` : '';
      if (Math.random() < 0.15) { const tip = 1 + ((Math.random() * 5) | 0); earn(tip); sfx.tip(); toast((c.byK ? T('👤 Conductor: ', '👤 Konduktor: ') : '') + T('Correct change! ', 'Tamang sukli! ') + T(`${c.name} tipped ₱${tip}`, `Nag-tip si ${c.name} ng ₱${tip}`) + comboTxt, 'good minor'); }
      else toast((c.byK ? T('👤 Conductor: ', '👤 Konduktor: ') : '') + T('Correct change! ✓', 'Tamang sukli! ✓') + comboTxt, 'good minor');
    } else if (c.given > need) {
      S.combo = 0; earn(c.fare - (c.given - need)); sfx.bad();
      toast(T(`Too much change: you gave ₱${c.given - need} extra.`, `Sobra ang sukli: ₱${c.given - need} ang labis.`), 'bad');
    } else {
      S.combo = 0; earn(c.paid - c.given); sfx.bad();
      toast(T(`“My change is short!” ${c.name} is upset.`, `“Kulang po ang sukli!” Nainis si ${c.name}.`), 'bad');
    }
    S.cur = null; panel.hidden = true;
  }
  for (const b of document.querySelectorAll('#change [data-c]')) b.addEventListener('pointerdown', e => { e.preventDefault(); addCoin(+b.dataset.c); });
  $('#ch-reset').addEventListener('pointerdown', e => { e.preventDefault(); resetChange(); });
  $('#ch-give').addEventListener('pointerdown', e => { e.preventDefault(); give(); });
  addEventListener('keydown', e => {
    const k = { Digit1: 1, Digit2: 5, Digit3: 10, Digit4: 20, Digit5: 50 }[e.code];
    if (k) addCoin(k);
    if (e.code === 'Enter' && S.cur) give();
    if (e.code === 'Backspace' && S.cur) { e.preventDefault(); resetChange(); }
  });

  // ---------- each frame ----------
  function update(dt) {
    S.t += dt;
    // keep people waiting around town; if nobody is close, the next one spawns close so there's always someone to find
    while (S.waiting.length < Math.round(WAITING * (api.busy ? api.busy() : 1)) && spawnWaiting(!S.waiting.some(w => dist(w, P) < 160))) {}
    for (const w of [...S.waiting]) {
      const d = dist(w, P);
      const waving = d < 45 && S.riders.length < seats();
      w.mesh.userData.arm.rotation.z = waving ? Math.PI * 0.85 + Math.sin(S.t * 8 + w.phase) * 0.35 : 0;
      if (waving) w.mesh.rotation.y = Math.atan2(P.x - w.x, P.z - w.z);
      if (w.mesh.userData.ring) w.mesh.userData.ring.visible = waving;
      // board: jeep stopped, close, and they're on the curb side
      const r = right(), side = (w.x - P.x) * r.x + (w.z - P.z) * r.z;
      if (Math.abs(P.v) < 0.6 && d < PICKUP && side > 0 && S.riders.length < seats()) board(w);
    }
    // riders: pay a moment after boarding, call their stop, get off when you stop near it
    let calling = null;
    for (const r of [...S.riders]) {
      if (!r.paid && S.t >= r.payAt) pay(r);
      const d = dist(r.dest, P);
      if (!r.called && d < 60) { r.called = true; r.closest = d; sfx.para(); const lm = r.dest.zone && r.dest.zone.landmark; say(lm ? `Para po! Sa ${lm} lang po.` : 'Para po!');
        toast(T(`🔔 “Stop here, please!${lm ? ` At the ${LM(lm)}.` : ''}” ${r.name}'s stop is coming up.`, `🔔 “Para po!${lm ? ` Sa ${lm} lang po.` : ''}” Malapit na ang babaan ni ${r.name}.`), 'para'); }
      if (r.called) {
        r.closest = Math.min(r.closest, d);
        if (Math.abs(P.v) < 0.6 && d < 14) alight(r, true);   // inside the zone box (18 m long)
        else if (d > r.closest + 40) alight(r, false);   // drove right past it
        else if (!calling) calling = r;
      }
    }
    pin.visible = !!calling;
    if (calling) pin.position.set(calling.dest.x, 7, calling.dest.z);
    // change: one payer at a time
    if (!S.cur && S.queue.length) { S.cur = S.queue.shift(); showChange(); }
    if (S.cur && api.konduktor() && S.cur.t > 1.2) { S.cur.given = S.cur.paid - S.cur.fare; S.cur.byK = true; give(); }   // the konduktor hands over exact change
    if (S.cur) {
      S.cur.t += dt;
      $('#ch-timer').style.width = Math.max(0, 100 - S.cur.t / CHANGE_SECONDS * 100) + '%';
      if (S.cur.t >= CHANGE_SECONDS) {
        const owed = S.cur.paid - S.cur.fare, fee = timeoutPenalty(owed);
        earn(S.cur.fare - fee); S.combo = 0; sfx.bad();
        toast(T(`“My change, please!” ${S.cur.name} took their ₱${owed} change back. Complaint: −₱${fee}`, `“Sukli ko po!” Kinuha ni ${S.cur.name} ang ₱${owed} na sukli niya. Reklamo: −₱${fee}`), 'bad');
        S.cur = null; panel.hidden = true;
      }
    }
    // walkers (boarding / getting off)
    for (const k of [...S.walkers]) {
      k.t += dt; const f = Math.min(1, k.t / k.dur);
      // boarding: a step up onto the rear step at the end; getting off: a hop down from it at the start
      let y = 0.3 + Math.abs(Math.sin(k.t * 10)) * 0.08;
      if (!k.fade && f > 0.65) { const u = (f - 0.65) / 0.35; y = 0.3 + u * 0.45 + Math.sin(u * Math.PI) * 0.3; }
      if (k.fade && f < 0.2) { const u = f / 0.2; y = 0.75 - u * 0.45 + Math.sin(u * Math.PI) * 0.2; }
      k.mesh.position.set(k.from.x + (k.to.x - k.from.x) * f, y, k.from.z + (k.to.z - k.from.z) * f);
      const sw = Math.sin(k.t * 10) * 0.5, L = k.mesh.userData.legs; if (L) { L[0].rotation.x = sw; L[1].rotation.x = -sw; }
      k.mesh.rotation.y = Math.atan2(k.to.x - k.from.x, k.to.z - k.from.z);
      if (f >= 1) { scene.remove(k.mesh); S.walkers.splice(S.walkers.indexOf(k), 1); }
    }
    $('#seats').textContent = `${S.riders.length}/${seats()}`;
  }

  // mini-map: waiting people (small white dots) and where your riders are going (yellow; red when they've called it)
  function drawMap(g, s, c) {
    g.fillStyle = '#fff';
    for (const w of S.waiting) { g.beginPath(); g.arc(c + w.x * s, c + w.z * s, 1.8, 0, 7); g.fill(); }
    for (const r of S.riders) {
      g.fillStyle = r.called ? '#d23f2a' : '#f2b632'; g.strokeStyle = '#000'; g.lineWidth = 1;
      g.beginPath(); g.arc(c + r.dest.x * s, c + r.dest.z * s, 3.5, 0, 7); g.fill(); g.stroke();
    }
  }

  // switching routes: everyone waiting at the old route's stops goes home
  function setRoute() { for (const w of S.waiting) scene.remove(w.mesh); S.waiting.length = 0; buildSpots(); }
  return { NAMES, AGES, ageOf, spawnWaiting, S, update, drawMap, spots, give, addCoin, board, pay, person, seats, setRoute, fareFor, timeoutPenalty, CHANGE_SECONDS };
};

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
  const NAMES = ['Ate Joy', 'Kuya Jun', 'Mang Tonyo', 'Aling Bebang', 'Lola Cora', 'Junjun', 'Ate Weng', 'Kuya Boy', 'Tita Baby', 'Mang Berto', 'Ate Lorna', 'Kuya Dodong', 'Nene', 'Tatay Ramon'];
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
  const G = { legs: new THREE.BoxGeometry(0.5, 0.8, 0.3), body: new THREE.BoxGeometry(0.6, 0.75, 0.35), head: new THREE.SphereGeometry(0.24, 10, 8),
    arm: new THREE.BoxGeometry(0.16, 0.6, 0.16) };
  G.arm.translate(0, -0.27, 0);   // pivot at the shoulder
  const RING = new THREE.RingGeometry(1.1, 1.5, 24), RING_MAT = new THREE.MeshBasicMaterial({ color: 0x3fd16a, transparent: true, opacity: 0.8 });
  function person(shirt, skin) {
    const g = new THREE.Group();
    const legs = new THREE.Mesh(G.legs, mat(0x34495e)); legs.position.y = 0.7; g.add(legs);
    const body = new THREE.Mesh(G.body, mat(shirt)); body.position.y = 1.47; g.add(body);
    const head = new THREE.Mesh(G.head, mat(skin)); head.position.y = 2.1; g.add(head);
    legs.castShadow = body.castShadow = head.castShadow = true;
    const arm = new THREE.Mesh(G.arm, mat(skin)); arm.position.set(0.4, 1.8, 0); g.add(arm);
    const arm2 = new THREE.Mesh(G.arm, mat(skin)); arm2.position.set(-0.4, 1.8, 0); g.add(arm2);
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
  const DISC = [{ icon: '🎓', label: 'Student' }, { icon: '👵', label: 'Senior' }, { icon: '♿', label: 'PWD' }];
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
      S.waiting.push({ x: s.x, z: s.z, face: s.face, zone: s.zone, name: pick(NAMES), shirt, skin, mesh, phase: Math.random() * 6 });
      return true;
    }
    return false;
  }

  function board(w) {
    S.waiting.splice(S.waiting.indexOf(w), 1);
    // they walk to the jeep's rear door, then disappear inside
    S.walkers.push({ mesh: w.mesh, from: { x: w.x, z: w.z }, to: { x: P.x - Math.sin(P.h) * 3.6, z: P.z - Math.cos(P.h) * 3.6 }, t: 0, dur: 0.8, remove: true });
    // they get off at another zone further along the route
    const from = w.zone ? w.zone.s : W.routeNear(w.x, w.z).s;
    const options = W.zones.filter(z => { const a = W.ahead(from, z.s); return a > 150 && a < W.ROUTE_LEN * 0.8; });
    const zone = pick(options.length ? options : W.zones), ride = W.ahead(from, zone.s);
    const dest = { x: zone.lane.x, z: zone.lane.z, zone };
    const full = fareFor(ride), disc = Math.random() < 0.25 ? pick(DISC) : null;
    const r = { name: w.name, shirt: w.shirt, skin: w.skin, dest, full, disc, fare: disc ? Math.round(full * 0.8) : full, payAt: S.t + rnd(2, 4), paid: false, called: false, from: { x: w.x, z: w.z } };
    S.riders.push(r);
    sfx.chime(); toast(`${r.disc ? r.disc.icon + ' ' : ''}${r.name}${r.disc ? ` (${r.disc.label}, −20%)` : ''} is on board, going ${zone.landmark ? `to the <b>${zone.landmark}</b>` : 'to a stop'} ${Math.round(ride)} m ahead. 🧍 ${S.riders.length}/${seats()}`);
  }

  function pay(r) {
    r.paid = true;
    say('Bayad po!');
    let paid = r.fare;
    if (Math.random() >= 0.35 || S.forceBill) { paid = pick(BILLS); while (paid <= r.fare) paid = paid === 20 ? 50 : 100; S.forceBill = false; }
    if (paid === r.fare) { earn(r.fare); sfx.coin(); toast(`“Bayad po!” ${r.name} paid exact: ${'₱' + r.fare}`, 'minor'); return; }
    S.queue.push({ name: r.name, fare: r.fare, full: r.full, disc: r.disc, paid, given: 0, t: 0 });
  }

  function alight(r, onTime) {
    S.riders.splice(S.riders.indexOf(r), 1);
    const mesh = person(r.shirt, r.skin);
    const side = right(), door = { x: P.x - Math.sin(P.h) * 3.6, z: P.z - Math.cos(P.h) * 3.6 };
    mesh.position.set(door.x, 0.3, door.z); scene.add(mesh);
    S.walkers.push({ mesh, from: door, to: { x: door.x + side.x * 6, z: door.z + side.z * 6 }, t: 0, dur: 1.6, remove: true, fade: true });
    if (onTime) {
      S.served++; sfx.chime();
      if (Math.random() < 0.25 + (api.tipBonus ? api.tipBonus() * 0.15 : 0)) { const tip = 1 + ((Math.random() * 4) | 0); earn(tip); toast(`“Salamat po!” ${r.name} tipped ${'₱' + tip}`, 'good minor'); }
      else toast(`“Salamat po!” ${r.name} got off.`, 'good minor');
    } else {
      S.missed++; sfx.bad(); toast(`“Lampas na po!” You missed ${r.name}'s stop.`, 'bad');
    }
  }

  // ---------- the sukli panel ----------
  const panel = $('#change');
  function showChange() {
    const c = S.cur;
    $('#ch-name').textContent = c.name; $('#ch-fare').innerHTML = c.disc ? `<s>₱${c.full}</s> ₱${c.fare} <span class="disc">${c.disc.icon} ${c.disc.label} −20%</span>` : '₱' + c.fare; $('#ch-paid').textContent = '₱' + c.paid;
    $('#ch-given').textContent = '₱0'; $('#ch-need').hidden = !S.easy; $('#ch-need').textContent = `Sukli needed: ₱${c.paid - c.fare}`;
    panel.hidden = false; sfx.coin();
  }
  function addCoin(v) { if (!S.cur) return; S.cur.given += v; $('#ch-given').textContent = '₱' + S.cur.given; sfx.coin(); }
  function resetChange() { if (!S.cur) return; S.cur.given = 0; $('#ch-given').textContent = '₱0'; }
  function give() {
    const c = S.cur; if (!c) return;
    const need = c.paid - c.fare;
    if (c.given === need) {
      earn(c.fare); S.combo++; S.gave++; S.bestCombo = Math.max(S.bestCombo || 0, S.combo); sfx.kaching();
      const bonus = Math.min(Math.floor(S.combo / 3), 3);   // 3 right in a row: +₱1, 6: +₱2, 9+: +₱3
      if (bonus) earn(bonus);
      const comboTxt = bonus ? ` 🔥 Combo ×${S.combo}: +₱${bonus}` : '';
      if (Math.random() < 0.15) { const tip = 1 + ((Math.random() * 5) | 0); earn(tip); toast(`${c.byK ? '👤 Konduktor: t' : 'T'}amang sukli! ${c.name} tipped ₱${tip}${comboTxt}`, 'good minor'); }
      else toast(`${c.byK ? '👤 Konduktor: t' : 'T'}amang sukli! ✓${comboTxt}`, 'good minor');
    } else if (c.given > need) {
      S.combo = 0; earn(c.fare - (c.given - need)); sfx.bad();
      toast(`Sobra ang sukli: you gave ₱${c.given - need} too much.`, 'bad');
    } else {
      S.combo = 0; earn(c.paid - c.given); sfx.bad();
      toast(`“Kulang po ang sukli!” ${c.name} is upset.`, 'bad');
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
        toast(`🔔 “Para po!${lm ? ` Sa ${lm} lang po.` : ''}” ${r.name}'s stop is coming up.`, 'para'); }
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
        toast(`“Sukli ko po!” ${S.cur.name} took their ₱${owed} change back. Reklamo: −₱${fee}`, 'bad');
        S.cur = null; panel.hidden = true;
      }
    }
    // walkers (boarding / getting off)
    for (const k of [...S.walkers]) {
      k.t += dt; const f = Math.min(1, k.t / k.dur);
      k.mesh.position.set(k.from.x + (k.to.x - k.from.x) * f, 0.3 + Math.abs(Math.sin(k.t * 10)) * 0.08, k.from.z + (k.to.z - k.from.z) * f);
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
  return { S, update, drawMap, spots, give, addCoin, board, pay, person, seats, setRoute, fareFor, timeoutPenalty, CHANGE_SECONDS };
};

// Jeepney City: passengers. People wait at the curb and wave; stop beside them (curb side) to pick them up.
// Riders pay ("Bayad po!"), you hand back the sukli, and they call "Para po!" near their stop.
// Rules follow Jeepney Route Rush: correct change can earn a tip and a combo bonus; a timeout costs a complaint fee.
window.PAX = api => {
  const { scene, W, P, earn, toast, sfx } = api, atStop=window.UBeltCore.atStop;
  const $ = s => document.querySelector(s);
  const rnd = (a, b) => a + cityRandom() * (b - a);
  const pick = a => a[Math.floor(cityRandom() * a.length)];

  const seats = () => (api.seats ? api.seats() : 10), say = t => api.say && api.say(t);
  const WAITING = 12, CHANGE_SECONDS = 20, PICKUP = 14;   // stop within PICKUP metres of someone to take them
  // y = young (Student discount), a = adult (no discount), s = senior (Senior discount); up to ~29 people are around at once, so 48 names
  const AGES = {
    y: ['Junjun', 'Nene', 'Bunso', 'Totoy', 'Inday', 'Popoy', 'Jopet', 'Bea', 'Migo', 'Kaye', 'Ella', 'Paolo', 'Andeng', 'Jomar', 'Dindin'],
    a: ['Ate Joy', 'Kuya Jun', 'Ate Weng', 'Kuya Boy', 'Tita Baby', 'Ate Lorna', 'Kuya Dodong', 'Tito Rey', 'Tita Marites', 'Ate Cha', 'Kuya Bong', 'Tito Nonoy', 'Ate Len', 'Kuya Jojo', 'Tita Liza', 'Mang Arnel', 'Rowena', 'Edgar'],
    s: ['Mang Tonyo', 'Aling Bebang', 'Lola Cora', 'Mang Berto', 'Tatay Ramon', 'Lolo Pepe', 'Lola Nita', 'Aling Puring', 'Mang Isko', 'Lola Charing', 'Lolo Ben', 'Nanay Fe', 'Aling Tessie', 'Lolo Andoy', 'Lola Pacing'],
  };
  // The order of these 48 identities also defines stable save IDs for regulars.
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
    const g = new THREE.Group(), pants = pick(PANTS), hat = cityRandom() < 0.18, hairC = hat ? pick([0xc62828, 0x1565c0, 0xfafafa, 0x2e7d32]) : pick(HAIR);
    const key = [shirt, skin, pants, hairC, hat].join('|');
    const geo = PGEO[key] || (PGEO[key] = {
      users: 0,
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
    // Share identical outfits between live people. Waiting riders become
    // walkers in place and leave the scene only once their walk is complete.
    geo.users++;
    g.addEventListener('removed', () => {
      sh.geometry.dispose();
      if (--geo.users === 0) {
        geo.top.dispose(); geo.leg.dispose(); geo.arm.dispose();
        delete PGEO[key];
      }
    });
    g.userData.arm = arm; g.userData.ring = ring;
    return g;
  }

  // The rider's destination is a steady labeled marker, not another direction arrow.
  function dropLabel(text){
    const c=document.createElement('canvas');c.width=256;c.height=80;
    const g=c.getContext('2d');g.fillStyle='#492d18';g.fillRect(4,4,248,72);
    g.strokeStyle='#ffcf62';g.lineWidth=5;g.strokeRect(5,5,246,70);
    g.fillStyle='#fff1b8';g.textAlign='center';g.textBaseline='middle';g.font='900 39px sans-serif';g.fillText(text,128,42,224);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  const dropEN=dropLabel('DROP-OFF'),dropFIL=dropLabel('BABAAN');
  const pin=new THREE.Sprite(new THREE.SpriteMaterial({map:dropEN,depthTest:true,depthWrite:false,toneMapped:false}));
  pin.scale.set(4.3,1.34,1);
  pin.visible=false;scene.add(pin);

  // students, seniors and PWDs pay 20% less (Philippine law); the fare is rounded to the peso
  const DISC = [{ icon: '🎓', get label() { return T('Student', 'Estudyante'); } }, { icon: '👵', label: 'Senior' }, { icon: '♿', label: 'PWD' }];
  const S = { gave: 0, forceBill: false, t: 0, waiting: [], riders: [], walkers: [], queue: [], cur: null, combo: 0, served: 0, missed: 0, easy: true };
  const right = () => ({ x: -Math.cos(P.h), z: Math.sin(P.h) });   // the curb side when you keep right
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // Keep trip purpose independent of fares and discounts. Regulars are drawn
  // from the same cast, with a stable outfit when they return next shift.
  const MAX_WAITING = 24;
  function start(record, stops = {}) {
    S.stops = stops; S.score = record?.score ?? 50;
    S.regulars = [...(record?.regulars || [])]; S.returning = [...S.regulars];
    S.serviceChanged = false; S.lastBoard = -Infinity; S.lastCall = -Infinity;
  }
  start();
  const serviceRecord = () => ({ score: S.score, regulars: [...S.regulars] });
  // A bill can still be in the change queue when its owner gets off.
  // Settle the service result exactly once, in either order.
  function review(r) {
    if (!r || r.reviewed || (r.onTime === undefined && r.correct !== false)) return;
    if (r.onTime && r.correct === undefined) return;
    const id = NAMES.indexOf(r.name);
    if (id < 0) return;
    r.reviewed = S.serviceChanged = true;
    const good = r.onTime && r.correct;
    S.score = Math.min(100, Math.max(0, S.score + (good ? 1 : r.onTime === false ? -2 : -1)));
    S.regulars = S.regulars.filter(k => k !== id);
    if (good) S.regulars.unshift(id);
    if (S.regulars.length > 6) S.regulars.pop();
  }
  function chooseName(spot, guided) {
    const free = NAMES.filter(name => !S.waiting.some(w => w.name === name) &&
      !S.riders.some(r => r.name === name) && !S.queue.some(c => c.name === name) && S.cur?.name !== name);
    const h = api.hour(), special = S.hot.includes(spot.zone);
    const school = (S.phase === 'dismissal' && special) || (S.stops.school && h >= 6 && h < 8);
    const young = school && !guided ? free.filter(n => ageOf(n) === 'y') : [];
    const pool = young.length ? young : free;
    const id = S.returning.find(k => pool.includes(NAMES[k]));
    if (id !== undefined && !guided && S.waiting.length % 3 === 0) {
      S.returning.splice(S.returning.indexOf(id), 1);
      return NAMES[id];
    }
    return pick(pool);
  }
  function tripFor(name, stop) {
    const h = api.hour(), i = NAMES.indexOf(name), { school, market, plaza } = S.stops;
    if (ageOf(name) === 'y' && school && (h >= 6 && h < 9 || S.phase === 'dismissal' && stop === school)) return 'student';
    if (S.phase === 'market' && stop === market) return i % 2 ? 'vendor' : 'shopper';
    if (S.phase === 'fiesta' && S.hot.includes(stop)) return 'family';
    if (S.phase === 'payday' && S.hot.includes(stop)) return i % 2 ? 'worker' : 'shopper';
    if (market && h < 10 && i % 3 !== 0) return h < 6 && i % 2 ? 'vendor' : 'shopper';
    if (h < 9 || h >= 17) return 'worker';
    return plaza && i % 3 === 0 ? 'family' : 'errand';
  }
  function destination(w, choices) {
    const { school, market, plaza, hubs } = S.stops;
    const goal = { student: school, shopper: market, vendor: market, family: plaza, worker: hubs?.[0] }[w.trip];
    const fallback = pick(choices);
    // Never invent a stop or a short hop. Outbound trips disperse along the loop.
    return goal && choices.includes(goal) && S.phase !== 'dismissal' ? goal : fallback;
  }
  function greeting(r) {
    if (r.regular) return ['Suki, ako ulit!', 'Back again!'];
    if (r.trip === 'student') return S.phase === 'dismissal' ? ['Uwian na po!', 'School’s out!'] : ['Pasok na po!', 'Off to class!'];
    if (r.trip === 'family') return ['Dadalaw kami sa pamilya.', 'We’re visiting family.'];
    if (r.trip === 'vendor') return ['Dala ko na ang paninda.', 'I’ve got my goods.'];
    if (r.trip === 'shopper') return ['May bibilhin lang po.', 'I have some shopping to do.'];
    if (r.trip === 'worker') return api.hour() < 9 ? ['Papasok na po ako.', 'Off to work.'] : ['Tapos na ang trabaho!', 'Shift’s over!'];
    return ['Makikisakay po!', 'Room for me?'];
  }
  // Shared low-poly bags, attached to the torso rather than the moving arms.
  const bagShape = new THREE.BoxGeometry(1, 1, 1);
  function dress(mesh, trip) {
    const pack = trip === 'student', basket = trip === 'vendor' || trip === 'shopper';
    if (!pack && !basket) return;
    const bag = new THREE.Mesh(bagShape, mat(pack ? 0x24529e : trip === 'vendor' ? 0xdf8b23 : 0x22956f));
    if (pack) { bag.scale.set(.5, .59, .23); bag.position.set(0, 1.43, -.27); }
    else { bag.scale.set(.28, .43, .43); bag.position.set(-.43, .79, .09); }
    mesh.add(bag);
  }
  const canBoard = () => S.riders.length < seats() &&
    (S.queue.length < 9 || S.queue.length + Number(!!S.cur) + S.riders.filter(r => !r.paid).length < 24);
  const targetCount = () => Math.min(MAX_WAITING, Math.round(WAITING * (api.busy ? api.busy() : 1)));
  function demand(phase, hot) {
    S.phase = phase; S.hot = hot;
    S.nextArrival = S.t + 15;
    // Refresh only distant queues when the bell rings or a market opens.
    for (let i = S.waiting.length - 1; i >= 0; i--) {
      const w = S.waiting[i];
      if (hot.includes(w.zone) && !w.guided && dist(w, P) > 110) {
        scene.remove(w.mesh); S.waiting.splice(i, 1);
      }
    }
    S.pending = hot.flatMap(zone => spots.filter(s => s.zone === zone));
  }
  demand('', []);
  function spawnWaiting(near = false, guided = false, preferred = null) {
    if (S.waiting.length >= MAX_WAITING) return false;
    for (let tries = 0; tries < (preferred ? 1 : 40); tries++) {
      // Middle of the first loading zone. Still counts towards the normal crowd.
      const s = guided ? spots[1] : preferred || pick(spots), d = dist(s, P);
      if (!guided && (near ? d > 160 || d < 20 : d < 40)) continue;
      if (S.waiting.some(w => dist(w, s) < (preferred ? 3.5 : 6))) continue;
      const name = chooseName(s, guided);
      if (!name) return false;
      const id = NAMES.indexOf(name), trip = tripFor(name, s.zone);
      const shirt = SHIRTS[id % SHIRTS.length], skin = SKIN[Math.floor(id / 3) % SKIN.length];
      const mesh = person(shirt, skin); dress(mesh, trip);
      mesh.position.set(s.x, 0.3, s.z); mesh.rotation.y = s.face; scene.add(mesh);
      S.waiting.push({ guided, name, trip, regular: S.regulars.includes(id), x: s.x, z: s.z,
        face: s.face, zone: s.zone, shirt, skin, mesh, phase: cityRandom() * 6 });
      return true;
    }
    return false;
  }

  function board(w) {
    const index = S.waiting.indexOf(w);
    if (index < 0 || !canBoard()) return;
    S.waiting.splice(index, 1);
    const delay = Math.min(1.5, S.walkers.filter(k => !k.fade).length * .44);
    if (w.mesh.userData.ring) w.mesh.userData.ring.visible = false;
    if (w.mesh.userData.arm) w.mesh.userData.arm.rotation.z = 0;
    const door = rearDoor();
    S.walkers.push({ mesh: w.mesh, from: { x: w.x, z: w.z }, to: door, t: -delay,
      dur: Math.max(1.15, Math.min(2.25, dist(door, w) / 4.5)) });
    if (!delay) sfx.board(false);
    // they get off at another zone further along the route
    const from = w.zone ? w.zone.s : W.routeNear(w.x, w.z).s;
    const options = W.zones.filter(z => { const a = W.ahead(from, z.s); return a > 150 && a < W.ROUTE_LEN * 0.8; });
    const zone = w.guided && options.length
      ? options.reduce((a, b) => W.ahead(from, a.s) < W.ahead(from, b.s) ? a : b)
      : destination(w, options.length ? options : W.zones);
    const ride = W.ahead(from, zone.s);
    const dest = { x: zone.lane.x, z: zone.lane.z, zone };
    const age = ageOf(w.name), full = fareFor(ride), disc = age !== 'a' && cityRandom() < DISC_P ? (cityRandom() < 0.15 ? DISC[2] : DISC[age === 'y' ? 0 : 1]) : null;   // a few are PWD
    const r = { trip: w.trip, regular: w.regular, guided: w.guided, name: w.name, shirt: w.shirt, skin: w.skin, dest, full, disc, fare: disc ? Math.round(full * 0.8) : full, payAt: S.t + rnd(2, 4), paid: false, called: false, from: { x: w.x, z: w.z } };
    S.walkers[S.walkers.length - 1].boarding = r;
    S.riders.push(r); S.seatsDirty = true;
    const who = `${r.disc ? r.disc.icon + ' ' : ''}${r.name}${r.disc ? ` (${r.disc.label}, −20%)` : ''}`, m = Math.round(ride);
    if (S.t - S.lastBoard < 3) return;
    S.lastBoard = S.t; sfx.chime();
    if (w.guided) return;
    const [line, translation] = greeting(r);
    say(line);
    const place = zone.landmark ? LM(zone.landmark) + ' · ' : '';
    toast(`${who} · ${place}${m} m<br>“${line}” ${T(translation, '')}`);
  }
  function rearDoor() {
    const back = 4 * (seats() > 10 ? 1.2 : 1);
    return { x: P.x - Math.sin(P.h) * back, z: P.z - Math.cos(P.h) * back };
  }

  function pay(r) {
    if (r.paid) return;
    r.paid = true;
    say('Bayad po!');
    let paid = r.fare;
    if (cityRandom() >= 0.35 || S.forceBill) { paid = pick(BILLS); while (paid <= r.fare) paid = paid === 20 ? 50 : 100; S.forceBill = false; }
    if (paid === r.fare) { r.correct = true; review(r); earn(r.fare); sfx.coinExact(); toast(T(`“Here's my fare!” ${r.name} paid exact: ₱${r.fare}`, `“Bayad po!” Eksakto ang bayad ni ${r.name}: ₱${r.fare}`), 'minor'); return; }
    S.queue.push({ rider: r, name: r.name, fare: r.fare, full: r.full, disc: r.disc, paid, given: 0, t: 0 });
  }

  function alight(r, onTime) {
    S.riders.splice(S.riders.indexOf(r), 1);
    S.seatsDirty = true; r.onTime = onTime; review(r);
    const arriving = S.walkers.find(k => k.boarding === r);
    if (arriving) { scene.remove(arriving.mesh); S.walkers.splice(S.walkers.indexOf(arriving), 1); }
    const mesh = person(r.shirt, r.skin); dress(mesh, r.trip);
    const side = right(), door = rearDoor(), curb = onTime && r.dest.zone?.curb;
    const delay = S.walkers.filter(k => k.fade).length * .32;
    mesh.position.set(door.x, 0.3, door.z); scene.add(mesh);
    S.walkers.push({ mesh, from: door, to: curb || { x: door.x + side.x * 6, z: door.z + side.z * 6 }, t: -delay, dur: 2.1, fade: true });
    sfx.board(true);
    if (onTime) {
      S.served++; sfx.chime(); say('Salamat po!');
      if (cityRandom() < 0.25 + (api.tipBonus ? api.tipBonus() * 0.15 : 0)) { const tip = 1 + ((cityRandom() * 4) | 0); earn(tip, false, 'tips'); sfx.tip(); toast(T(`“Thank you!” ${r.name} tipped ₱${tip}`, `“Salamat po!” Nag-tip si ${r.name} ng ₱${tip}`), 'good minor'); }
      else toast(T(`“Thank you!” ${r.name} got off.`, `“Salamat po!” Bumaba na si ${r.name}.`), 'good minor');
    } else {
      S.missed++; sfx.bad(); toast(T(`“You passed my stop!” You missed ${r.name}'s stop.`, `“Lampas na po!” Nalampasan mo ang babaan ni ${r.name}.`), 'bad');
    }
  }

  // ---------- the sukli panel ----------
  const panel = $('#change');
  function showChange() {
    const c = S.cur;
    $('#ch-name').textContent = (c.rider?.regular ? '★ ' : '') + c.name; $('#ch-fare').innerHTML = c.disc ? `<s>₱${c.full}</s> ₱${c.fare} <span class="disc">${c.disc.icon} ${c.disc.label} −20%</span>` : '₱' + c.fare; $('#ch-paid').textContent = '₱' + c.paid;
    $('#ch-need').hidden = !S.easy;
    changeHint();
    panel.hidden = false; sfx.coin();
  }
  function changeHint() {
    const c = S.cur, left = c.paid - c.fare - c.given;
    $('#ch-given').textContent = '₱' + c.given;
    if (!S.easy) return;
    const need = $('#ch-need');
    need.classList.toggle('over', left < 0);
    need.textContent = left > 0 ? T('Still owed ₱', 'Kulang pa ng ₱') + left
      : left < 0 ? T('Over by ₱', 'Sobra ng ₱') + (-left) + T(' · Reset', ' · Ulitin')
      : T('Exact change ✓', 'Tamang sukli ✓');
  }
  function addCoin(v) { if (!S.cur) return; S.cur.given += v; changeHint(); sfx.coin(); }
  function resetChange() { if (!S.cur) return; S.cur.given = 0; changeHint(); }
  const comboBonus = streak => Math.min(Math.floor(streak / 3), 3);
  function give() {
    const c = S.cur; if (!c) return;
    const need = c.paid - c.fare;
    if (c.rider) { c.rider.correct = c.given === need; review(c.rider); }
    if (c.given === need) {
      earn(c.fare); S.combo++; S.gave++; S.bestCombo = Math.max(S.bestCombo || 0, S.combo); sfx.kaching(S.combo);
      const bonus = comboBonus(S.combo);   // 3 right in a row: +₱1, 6: +₱2, 9+: +₱3
      if (bonus) earn(bonus, false, 'combo');
      const comboTxt = bonus ? ` 🔥 Combo ×${S.combo}: +₱${bonus}` : '';
      if (cityRandom() < 0.15) { const tip = 1 + ((cityRandom() * 5) | 0); earn(tip, false, 'tips'); sfx.tip(); toast((c.byK ? T('👤 Conductor: ', '👤 Konduktor: ') : '') + T('Correct change! ', 'Tamang sukli! ') + T(`${c.name} tipped ₱${tip}`, `Nag-tip si ${c.name} ng ₱${tip}`) + comboTxt, 'good minor'); }
      else toast((c.byK ? T('👤 Conductor: ', '👤 Konduktor: ') : '') + T('Correct change! ✓', 'Tamang sukli! ✓') + comboTxt, 'good minor');
    } else if (c.given > need) {
      S.combo = 0; earn(c.fare - (c.given - need), false, 'change', need - c.given); sfx.bad();
      toast(T(`Too much change: you gave ₱${c.given - need} extra.`, `Sobra ang sukli: ₱${c.given - need} ang labis.`), 'bad');
    } else {
      const penalty=5;
      S.combo = 0; earn(c.fare - penalty, false, 'change', -penalty); sfx.bad();
      toast(T(`“My change is short!” ${c.name} got the rest back. −₱${penalty} complaint.`,
        `“Kulang po ang sukli!” Ibinalik ang kulang. −₱${penalty} reklamo.`), 'bad');
    }
    S.cur = null; panel.hidden = true;
  }
  for (const b of document.querySelectorAll('#change [data-c]')) b.addEventListener('pointerdown', e => { e.preventDefault(); addCoin(+b.dataset.c); });
  $('#ch-reset').addEventListener('pointerdown', e => { e.preventDefault(); resetChange(); });
  $('#ch-give').addEventListener('pointerdown', e => { e.preventDefault(); give(); });
  addEventListener('keydown', e => {
    if (!CityBoot.ready || !$('#pausemenu').hidden) return;
    const k = { Digit1: 1, Digit2: 5, Digit3: 10, Digit4: 20, Digit5: 50 }[e.code];
    if (k) addCoin(k);
    if (e.code === 'Enter' && S.cur) give();
    if (e.code === 'Backspace' && S.cur) { e.preventDefault(); resetChange(); }
  });

  // ---------- each frame ----------
  function update(dt) {
    S.t += dt;
    // keep people waiting around town; if nobody is close, the next one spawns close so there's always someone to find
    const count = targetCount();
    // Swaps and departures only happen out of sight. Never take a nearby fare away.
    const retire = () => {
      const i = S.waiting.findIndex(w => !w.guided && !S.hot.includes(w.zone) && dist(w, P) > 110);
      if (i < 0) return false;
      scene.remove(S.waiting.splice(i, 1)[0].mesh);
      return true;
    };
    if (S.hot.length && S.t >= S.nextArrival) {
      S.nextArrival = S.t + 15;
      S.pending = spots.filter(spot => S.hot.includes(spot.zone));
    }
    if (S.pending.length) {
      const spot = S.pending.shift();
      if (dist(spot, P) >= 40 && !S.waiting.some(w => dist(w, spot) < 3.5)
        && (S.waiting.length < count || retire())) spawnWaiting(false, false, spot);
    }
    if (S.waiting.length > count) retire();
    while (S.waiting.length < count && spawnWaiting(!S.waiting.some(w => dist(w, P) < 160))) {}
    for (const w of [...S.waiting]) {
      const d = dist(w, P);
      // board: jeep stopped, close, and they're on the curb side
      const r = right(), side = (w.x - P.x) * r.x + (w.z - P.z) * r.z;
      if (Math.abs(P.v) < 0.6 && d < PICKUP && side > 0 && atStop(P,w.zone) && canBoard()) board(w);
    }
    // riders: pay a moment after boarding, call their stop, get off when you stop near it
    let calling = null;
    const nav=S.riders.length?W.navNear(P.x,P.z,P.h,null):null;
    for (const r of [...S.riders]) {
      if (!r.paid && S.t >= r.payAt) pay(r);
      const d = dist(r.dest, P);
      const ahead=W.ahead(nav?.s??0,r.dest.zone.s), past=W.ahead(r.dest.zone.s,nav?.s??0);
      const rightLane=nav?.d<7&&nav.align>.30;
      if (!r.called && d < 60 && rightLane && (ahead<69||past<6)) {
        r.called = true; r.closest = d;
        if (S.t - S.lastCall >= 2) {
          S.lastCall = S.t; sfx.para();
          const lm = r.dest.zone?.landmark;
          const line = lm ? `Para po! Sa ${lm} lang po.` : 'Para po!';
          say(line);
          toast(`🔔 <b>${r.name}</b> · “${line}” ${T(lm ? 'Stop at the ' + LM(lm) + '.' : 'Stop here, please!', '')}`, 'para');
        }
      }
      if (r.called) {
        r.closest = Math.min(r.closest, d);
        if (Math.abs(P.v) < 0.6 && atStop(P,r.dest.zone)) alight(r, true);
        else if (rightLane && past>30 && past<105 && d>r.closest+23) alight(r, false);
        else if (!calling && rightLane && (ahead<75||past<21)) calling = r;
      }
    }
    pin.visible = !!calling;
    if (calling) {
      pin.position.set(calling.dest.x, 2.65, calling.dest.z);
      pin.material.map=T(dropEN,dropFIL);
    }
    // change: one payer at a time
    if (!S.cur && S.queue.length) { S.cur = S.queue.shift(); showChange(); }
    if (S.cur && api.konduktor() && S.cur.t > 1.2) { S.cur.given = S.cur.paid - S.cur.fare; S.cur.byK = true; give(); }   // the konduktor hands over exact change
    if (S.cur) {
      S.cur.t += dt;
      $('#ch-timer').style.width = Math.max(0, 100 - S.cur.t / CHANGE_SECONDS * 100) + '%';
      if (S.cur.t >= CHANGE_SECONDS) {
        if (S.cur.rider) { S.cur.rider.correct = false; review(S.cur.rider); }
        const owed = S.cur.paid - S.cur.fare, fee = timeoutPenalty(owed);
        earn(S.cur.fare - fee, false, 'complaints', -fee); S.combo = 0; sfx.bad();
        toast(T(`“My change, please!” ${S.cur.name} took their ₱${owed} change back. Complaint: −₱${fee}`, `“Sukli ko po!” Kinuha ni ${S.cur.name} ang ₱${owed} na sukli niya. Reklamo: −₱${fee}`), 'bad');
        S.cur = null; panel.hidden = true;
      }
    }
    // Lifetime advances with simulation time, even without a rendered frame.
    for (let i = S.walkers.length - 1; i >= 0; i--) {
      const k = S.walkers[i];
      k.t += dt;
      if (k.t >= k.dur) { scene.remove(k.mesh); S.walkers.splice(i, 1); S.seatsDirty = true; }
    }
    $('#seats').textContent = `${S.riders.length}/${seats()}`;
  }

  function render() {
    if (S.seatsDirty) {
      api.occupants(S.riders.filter(r => !S.walkers.some(k => k.boarding === r)));
      S.seatsDirty = false;
    }
    for (const w of S.waiting) {
      const waving = dist(w, P) < 45 && canBoard(), ud = w.mesh.userData;
      ud.arm.rotation.z = waving ? Math.PI * .85 + Math.sin(S.t * 8 + w.phase) * .35 : 0;
      w.mesh.rotation.y = waving ? Math.atan2(P.x - w.x, P.z - w.z) : w.face;
      if (ud.ring) ud.ring.visible = waving;
    }
    for (const k of S.walkers) {
      const f = Math.max(0, Math.min(1, k.t / k.dur));
      // boarding: a step up onto the rear step at the end; getting off: a hop down from it at the start
      let y = 0.3 + Math.abs(Math.sin(k.t * 10)) * 0.08;
      if (!k.fade && f > 0.65) { const u = (f - 0.65) / 0.35; y = 0.3 + u * 0.45 + Math.sin(u * Math.PI) * 0.3; }
      if (k.fade && f < 0.2) { const u = f / 0.2; y = 0.75 - u * 0.45 + Math.sin(u * Math.PI) * 0.2; }
      // Walk down the curb side first, then turn towards the rear step.
      const end = k.fade ? k.to : rearDoor();
      const corner = k.fade ? k.from : { x: end.x - Math.cos(P.h) * 2, z: end.z + Math.sin(P.h) * 2 };
      const from = f < .68 || k.fade ? k.from : corner, to = f < .68 && !k.fade ? corner : end;
      const u = k.fade ? f : f < .68 ? f / .68 : (f - .68) / .32;
      k.mesh.position.set(from.x + (to.x - from.x) * u, y, from.z + (to.z - from.z) * u);
      const sw = Math.sin(k.t * 10) * 0.5, L = k.mesh.userData.legs; if (L) { L[0].rotation.x = sw; L[1].rotation.x = -sw; }
      k.mesh.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    }
  }

  // mini-map: waiting people (small white dots) and where your riders are going (yellow; red when they've called it)
  function drawMap(g, s, c) {
    g.strokeStyle = '#ffca35'; g.lineWidth = 2;
    for (const z of S.hot) {
      g.beginPath(); g.arc(c + z.curb.x * s, c + z.curb.z * s, 5, 0, 7); g.stroke();
    }
    for (const w of S.waiting) { g.fillStyle = w.regular ? '#76ffac' : '#fff'; g.beginPath(); g.arc(c + w.x * s, c + w.z * s, 1.8, 0, 7); g.fill(); }
    for (const r of S.riders) {
      g.fillStyle = r.called ? '#d23f2a' : '#f2b632'; g.strokeStyle = '#000'; g.lineWidth = 1;
      g.beginPath(); g.arc(c + r.dest.x * s, c + r.dest.z * s, 3.5, 0, 7); g.fill(); g.stroke();
    }
  }

  function finish() {
    for (const w of [...S.waiting, ...S.walkers]) scene.remove(w.mesh);
    S.waiting.length = S.walkers.length = S.riders.length = S.queue.length = 0;
    S.cur = null; S.forceBill = S.noSteal = false; S.seatsDirty = true;
    demand('', []);
    panel.hidden = true; pin.visible = false;
    $('#seats').textContent = '0/' + seats();
  }
  function setRoute() { finish(); buildSpots(); }
  return { start, serviceRecord, render, canBoard, demand, finish, NAMES, AGES, ageOf, spawnWaiting, S, update, drawMap, spots, give, addCoin, board, pay, person, seats, setRoute, fareFor, timeoutPenalty, comboBonus, CHANGE_SECONDS };
};

// Jeepney City: what makes each day different. The first-day tutorial, daily events (rain, fiesta, brownout,
// LTO checkpoint), three daily goals with stars, and achievements that last across days.
window.DAYS = api => {
  const { W, P, scene, hemi, career, pax, npc, rules, toast, sfx, earn } = api;
  const C = career.C, CS = career.S;
  const $ = s => document.querySelector(s);
  const D = { event: null, goals: [], base: {}, fines: 0, noEvents: false, tutStep: -1, tutT: 0, cp: null };

  // ---------- tutorial (first shift only) ----------
  const TUT = [
    { get text() { return document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches
        ? T('Hold <b>GAS</b> to drive. Steer with ◀ ▶, or slide a finger left/right on the road. Follow the yellow line on the map.', 'Pindutin nang matagal ang <b>GAS</b> para umandar. Iliko gamit ang ◀ ▶, o i-slide ang daliri pakaliwa/pakanan sa daan. Sundan ang dilaw na linya sa mapa.')
        : T('Hold <b>GAS</b> (W or ↑) to drive. Steer with A/D or ←/→. <b>C</b> switches to the driver\'s seat. Follow the yellow line on the map.', 'Pindutin nang matagal ang <b>GAS</b> (W o ↑) para umandar. Iliko gamit ang A/D o ←/→. <b>C</b> para sa upuan ng drayber. Sundan ang dilaw na linya sa mapa.'); }, done: () => D.tutDist > 40 },
    { get text() { return T('People wait at the blue <b>LOADING</b> zones. Stop next to them and they get on.', 'Naghihintay ang mga tao sa asul na <b>LOADING</b> zone. Huminto sa tabi nila para sumakay sila.'); }, done: () => pax.S.riders.length > 0, enter: () => { pax.S.forceBill = true; } },
    { get text() { return T('They pay with a bill: tap coins to make the <b>change</b>, then GIVE.', 'Papel ang ibabayad nila: pindutin ang barya para sa <b>sukli</b>, tapos IBIGAY.'); }, done: () => !pax.S.cur && !pax.S.queue.length && pax.S.riders.some(r => r.paid) },
    { get text() { return T('When you hear <b>“Para po!”</b> (stop here, please), stop at the next zone so they can get off.', 'Kapag narinig mo ang <b>“Para po!”</b>, huminto sa susunod na zone para makababa sila.'); }, done: () => pax.S.served > 0 || pax.S.missed > 0 || D.tutT > 45 },
    { get text() { return T('⛽ Diesel runs down as you drive: fill up under the red <b>gas station</b> (GASOLINAHAN). Pay the boundary at 9 PM. Drive safe!', '⛽ Nauubos ang krudo habang nagmamaneho: magpakarga sa pulang <b>GASOLINAHAN</b>. Bayaran ang boundary sa 9 PM. Ingat!'); }, done: () => D.tutT > 8 },
  ];
  function tutUpdate(dt) {
    if (D.tutStep < 0) return;
    D.tutT += dt; D.tutDist += Math.abs(P.v) * dt;
    const s = TUT[D.tutStep];
    if (!s.done()) return;
    D.tutStep++; D.tutT = 0; sfx.chime();
    if (D.tutStep >= TUT.length) { endTut(); return; }
    showTut();
  }
  function showTut() { const s = TUT[D.tutStep]; s.enter && s.enter(); $('#tut-text').innerHTML = `<b>${D.tutStep + 1}/${TUT.length}</b> ${s.text}`; $('#tut').hidden = false; }
  function endTut() { D.tutStep = -1; C.tut = true; career.save(); $('#tut').hidden = true; }
  $('#tut-skip').addEventListener('click', endTut);

  // ---------- daily events ----------
  const EVENTS = {
    rain: { icon: '🌧️', get name() { return T('Rain', 'Ulan'); }, get text() { return T('Rain today: slippery roads (brake early), and everyone wants a ride.', 'Maulan ngayon: madulas ang daan (maagang magpreno), at lahat gustong sumakay.'); }, busy: 1.4 },
    fiesta: { icon: '🎉', name: 'Fiesta', get text() { return T('Fiesta in town! Banderitas up, lots of riders, and people tip more.', 'Fiesta sa bayan! May banderitas, maraming sakay, at mas galante sa tip.'); }, busy: 1.5 },
    brownout: { icon: '🔌', name: 'Brownout', get text() { const n = C.mode === 'night'; return T(`Brownout from ${n ? '11 PM to 3 AM' : '10 AM to 2 PM'}: the traffic lights are off. Take turns at the crossings.`, `Brownout mula ${n ? '11 PM hanggang 3 AM' : '10 AM hanggang 2 PM'}: patay ang traffic lights. Magbigayan sa interseksyon.`); }, busy: 1 },
    checkpoint: { icon: '🚧', name: 'Checkpoint', get text() { return T('LTO checkpoint on your route: slow down to under 10 km/h when you pass it, or pay ₱60.', 'May LTO checkpoint sa ruta mo: bumagal sa ilalim ng 10 km/h pagdaan, o magbayad ng ₱60.'); }, busy: 1 },
  };
  const ORDER = [null, 'rain', 'fiesta', null, 'brownout', 'checkpoint', 'rain', null, 'checkpoint', 'fiesta', 'brownout'];
  const eventFor = day => (day < 2 ? null : ORDER[(day * 7) % ORDER.length]);

  // rain: streaks that follow the camera
  const RAIN_N = 700, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaabbcc, transparent: true, opacity: 0.5 }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  for (let i = 0; i < RAIN_N; i++) { rainPos[i * 6] = (Math.random() - 0.5) * 60; rainPos[i * 6 + 1] = Math.random() * 25; rainPos[i * 6 + 2] = (Math.random() - 0.5) * 60; }
  function rainUpdate(dt) {
    rain.position.set(P.x, 0, P.z);
    for (let i = 0; i < RAIN_N; i++) {
      let y = rainPos[i * 6 + 1] - 28 * dt; if (y < 0) y += 25;
      rainPos[i * 6 + 1] = y; rainPos[i * 6 + 3] = rainPos[i * 6] - 0.1; rainPos[i * 6 + 4] = y + 0.9; rainPos[i * 6 + 5] = rainPos[i * 6 + 2];
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  // fiesta: strings of banderitas across the first streets of the route
  const fiesta = new THREE.Group(); fiesta.visible = false; scene.add(fiesta);
  const flagG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.35, 0, 0), new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(0, -0.6, 0)]);
  const FLAG_COLS = [0xe53935, 0xffd600, 0x1e88e5, 0x43a047, 0xffffff, 0x8e24aa].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  function buildFiesta() {
    fiesta.clear();
    for (const sg of W.segs) for (let s = 20; s < sg.len - 20; s += 18) {
      const x = sg.a.x + sg.dx * s, z = sg.a.z + sg.dz * s, across = { x: -sg.dz, z: sg.dx };   // the string spans the street
      for (let k = -9; k <= 9; k++) {
        const f = new THREE.Mesh(flagG, FLAG_COLS[(k + 9 + s) % FLAG_COLS.length]);
        f.position.set(x + across.x * k * 0.8, 6.2 - (1 - (k / 9) ** 2) * 0.8, z + across.z * k * 0.8);
        f.rotation.y = Math.atan2(sg.dx, sg.dz); fiesta.add(f);
      }
    }
  }
  // checkpoint: cones, a sign and an enforcer at the curb, partway along the route
  const cp = new THREE.Group(); cp.visible = false; scene.add(cp);
  {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), new THREE.MeshLambertMaterial({ color: 0xff6d00 }));
    for (let k = 0; k < 5; k++) { const c = cone.clone(); c.position.set(0, 0.4, -6 + k * 3); cp.add(c); }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
    g.fillStyle = '#ffd600'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CHECKPOINT', 128, 48); g.font = 'bold 22px sans-serif'; g.fillText('SLOW DOWN', 128, 82);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    sign.position.set(-1.5, 2.2, 0); sign.rotation.y = Math.PI / 2; cp.add(sign);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.1), new THREE.MeshLambertMaterial({ color: 0x666666 })); post.position.set(-1.5, 0.9, 0); cp.add(post);
    const cop = pax.person(0x1a237e, 0x8d5a3b); cop.position.set(-1.2, 0.3, 3); cp.add(cop);
  }
  function placeCheckpoint() {
    const z = W.zones[Math.floor(W.zones.length / 2)], s = (z.s + 60) % W.ROUTE_LEN, p = W.routePoint(s);
    const sg = W.segs.find(q => s >= q.s0 && s < q.s0 + q.len) || W.segs[0], u = s - sg.s0;
    cp.position.set(sg.a.x + sg.dx * u - sg.dz * (W.ROAD / 2 - 0.8), 0, sg.a.z + sg.dz * u + sg.dx * (W.ROAD / 2 - 0.8));   // on the right-hand curb (rightOf = (-dz, dx))
    cp.rotation.y = Math.atan2(sg.dx, sg.dz);
    D.cp = { x: p.x, z: p.z, passed: false, slow: false };
  }
  function checkpointUpdate() {
    const c = D.cp; if (!c) return;
    const d = Math.hypot(P.x - c.x, P.z - c.z);
    if (d < 18) { if (Math.abs(P.v) < 2.8) c.slow = true; if (d < 4 && !c.passed) { c.passed = true; if (!c.slow) api.fine(60, T('🚧 <b>Checkpoint!</b> “Why didn\'t you slow down?” −₱60', '🚧 <b>Checkpoint!</b> “Bakit hindi ka bumagal?” −₱60')); else toast(T('🚧 “Okay, drive safe!” The checkpoint waves you through.', '🚧 “Sige, ingat!” Pinadaan ka ng checkpoint.'), 'good'); } }
    else if (d > 40) { c.passed = false; c.slow = false; }
  }

  // ---------- goals and achievements ----------
  const GOALS = [
    { id: 'serve', text: n => T(`Serve ${n} passengers`, `Magsakay ng ${n} pasahero`), n: d => 7 + Math.min(d, 10), val: () => pax.S.served - D.base.served },
    { id: 'fares', text: n => T(`Earn ₱${n} in fares`, `Kumita ng ₱${n} sa pamasahe`), n: d => 270 + Math.min(d, 5) * 30, val: () => CS.income },
    { id: 'sukli', text: n => T(`Give ${n} perfect change`, `Magbigay ng ${n} tamang sukli`), n: () => 5, val: () => pax.S.gave - D.base.gave },
    { id: 'combo', text: n => T(`Reach a change combo of ${n}`, `Umabot sa sukli combo na ${n}`), n: d => 3 + Math.min(d, 5), val: () => pax.S.bestCombo || 0 },
    { id: 'nofine', text: () => T('No fines or crashes', 'Walang multa o bangga'), n: () => 0, val: () => D.fines, atEnd: true, ok: (v, n) => v <= n },
    { id: 'rivals', text: n => T(`Lose at most ${n} passengers to rivals`, `Hindi hihigit sa ${n} pasahero ang maagaw ng kalaban`), n: () => 3, val: () => npc.stolen.n - D.base.stolen, atEnd: true, ok: (v, n) => v <= n },
  ];
  const goalOk = (g, final) => { const v = g.def.val(); return g.def.ok ? (!g.def.atEnd || final) && g.def.ok(v, g.n) : v >= g.n; };
  const ACH = [
    { id: 'first', icon: '🚐', get name() { return T('First trip', 'Unang biyahe'); }, get desc() { return T('Finish your first shift', 'Tapusin ang unang biyahe'); }, test: () => C.day > 1 || !!D.ending },
    { id: 'pax100', icon: '🧍', get name() { return T('Popular driver', 'Sikat na driver'); }, get desc() { return T('Serve 100 passengers in total', 'Magsakay ng 100 pasahero lahat-lahat'); }, test: () => (C.served || 0) >= 100 },
    { id: 'combo10', icon: '🔥', get name() { return T('Quick hands', 'Bilis ng kamay'); }, get desc() { return T('A change combo of 10', 'Sukli combo na 10'); }, test: () => (pax.S.bestCombo || 0) >= 10 },
    { id: 'stars3', icon: '⭐', name: 'Perfect day', get desc() { return T('Complete all three daily goals', 'Tapusin ang tatlong goal sa isang araw'); }, test: () => D.lastStars === 3 },
    { id: 'week', icon: '📅', get name() { return T('One week', 'Isang linggo'); }, get desc() { return T('Drive for 7 days', 'Magpasada nang 7 araw'); }, test: () => C.day > 7 },
    { id: 'routes', icon: '🗺️', get name() { return T('Two routes', 'Dalawang ruta'); }, get desc() { return T('Unlock a second route', 'Magbukas ng pangalawang ruta'); }, test: () => (C.routes || []).filter(Boolean).length > 1 },
    { id: 'rich', icon: '💰', get name() { return T('Saver', 'May ipon'); }, get desc() { return T('Save ₱10,000', 'Makaipon ng ₱10,000'); }, test: () => api.money() >= 10000 },
    { id: 'fleet', icon: '👨‍✈️', name: 'Operator', get desc() { return T('Own a second jeepney', 'Magkaroon ng pangalawang jeep'); }, test: () => !!C.owned.second },
    { id: 'owner', icon: '🔑', get name() { return T('Own jeep', 'Sariling jeep'); }, get desc() { return T('Buy your jeepney', 'Bilhin ang jeep mo'); }, test: () => !!C.owned.own },
  ];
  function checkAch() {
    C.ach = C.ach || {};
    for (const a of ACH) if (!C.ach[a.id] && a.test()) { C.ach[a.id] = true; career.save(); if (CS.on || D.ending) { (D.newAch = D.newAch || []).push(a); continue; } sfx.kaching(); toast(`🏆 <b>${T('Achievement', 'Tagumpay')}:</b> ${a.icon} ${a.name}: ${a.desc}`, 'good'); }
  }
  // goals fold into one line while you drive (less clutter); tap to open, and they open by themselves for 8 s at the start and when one is done
  $('#goals').addEventListener('pointerdown', e => { e.stopPropagation(); D.goalsOpen = !D.goalsOpen; renderGoals(); });
  function renderGoals() {
    const done = D.goals.filter(g => g.done).length, open = D.goalsOpen || performance.now() < D.goalsUntil || D.goals.some(g => g.flash > 0);
    $('#goals').classList.toggle('mini', !open);
    $('#goals').innerHTML = `<li class="head">🎯 ${T('Goals', 'Mga goal')} ${done}/${D.goals.length} ${open ? '▴' : '▾'}</li>` + D.goals.map(g => `<li class="${g.done ? 'done' : ''}${g.flash > 0 && g.flash-- ? ' flash' : ''}">${g.done ? '✓' : '○'} ${g.def.text(g.n)}${!g.def.atEnd && !g.done ? ` <small>${Math.min(g.def.val(), g.n)}/${g.n}</small>` : ''}</li>`).join('');
  }

  // ---------- hooks from career ----------
  function start() {
    D.event = D.noEvents ? null : eventFor(C.day);
    const ev = EVENTS[D.event];
    CS.busyK = ev ? ev.busy : 1;
    rain.visible = D.event === 'rain'; scene.fog.far = D.event === 'rain' ? 220 : 460;
    fiesta.visible = D.event === 'fiesta'; if (fiesta.visible) buildFiesta();
    cp.visible = D.event === 'checkpoint'; D.cp = null; if (cp.visible) placeCheckpoint();
    W.lightsOut = false;
    D.fines = 0; pax.S.bestCombo = 0;
    rules.R.grace = C.day <= 3 ? {} : null;   // gentle start: warnings before fines
    pax.S.noSteal = C.day === 1;   // no rivals taking passengers on the tutorial day
    pax.S.easy = C.day <= 3;   // the 'change needed' hint only while learning
    D.base = { served: pax.S.served, gave: pax.S.gave, stolen: npc.stolen.n };
    // three goals, a different set each day
    const pool = [...GOALS], picks = [];
    for (let k = 0; k < 3; k++) picks.push(pool.splice((C.day * 5 + k * 3) % pool.length, 1)[0]);
    D.goals = picks.map(def => ({ def, n: def.n(C.day), done: false }));
    D.goalsUntil = performance.now() + 8000; renderGoals(); $('#goals').hidden = false;
    if (C.day === 1 && !C.tut) { D.tutStep = 0; D.tutT = 0; D.tutDist = 0; showTut(); } else $('#tut').hidden = true;
    D.newAch = [];
    return ev;
  }
  let goalT = 0;
  function update(dt) {
    tutUpdate(dt);
    if (D.event === 'rain') { rainUpdate(dt); hemi.intensity *= 0.7; }
    if (D.event === 'brownout') { const h = career.hour(), h0 = C.mode === 'night' ? 23 : 10; W.lightsOut = h >= h0 && h < h0 + 4; }   // night hours run past 24
    if (D.event === 'checkpoint') checkpointUpdate();
    if ((goalT += dt) > 0.5) {
      goalT = 0;
      for (const g of D.goals) if (!g.done && !g.def.atEnd && goalOk(g)) { g.done = true; g.flash = 6; sfx.fanfare(); }
      renderGoals(); checkAch();
    }
  }
  // returns the summary rows for the day; pays ₱50 per goal done
  function end() {
    W.lightsOut = false; rain.visible = false; $('#tut').hidden = true; $('#goals').hidden = true;
    for (const g of D.goals) if (!g.done && goalOk(g, true)) g.done = true;
    if (CS.t < career.ECON.SHIFT * 0.8 || pax.S.served - D.base.served < 5) for (const g of D.goals) g.done = false;   // a short or idle shift earns no goals (else quitting or parking farms the bonus)
    const short = CS.t < career.ECON.SHIFT * 0.8 || pax.S.served - D.base.served < 5;
    const stars = D.goals.filter(g => g.done).length; D.lastStars = stars;
    C.served = (C.served || 0) + pax.S.served - D.base.served;
    const bonus = stars * 50; if (bonus) earn(bonus);
    D.ending = true; checkAch(); D.ending = false;   // achievements show on the summary, not mid-drive
    const ach = (D.newAch || []).map(a => `<div class="ach-new">🏆 ${a.icon} <b>${a.name}</b>: ${a.desc}</div>`).join(''); D.newAch = [];
    const html = ach + `<div class="goals-sum">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}<ul>${D.goals.map(g => short ? `<li class="skip">– ${g.def.text(g.n)}</li>` : `<li>${g.done ? '✓' : '✗'} ${g.def.text(g.n)}</li>`).join('')}</ul></div>`
      + (short ? `<p class="muted">${T('Short shift (under 80% of the day, or fewer than 5 passengers): no goal bonus.', 'Maikling biyahe (kulang sa 80% ng araw, o wala pang 5 pasahero): walang bonus sa goal.')}</p>` : '')
      + (bonus ? `<div><span>${T('Goal bonus', 'Bonus sa goal')}</span><b>${'₱' + bonus}</b></div>` : '');
    return { html, bonus };
  }
  const noteFine = () => { D.fines++; };
  const brakeK = () => (D.event === 'rain' ? 0.65 : 1);
  const tipK = () => (D.event === 'fiesta' ? 1 : 0);
  function renderAch() {
    C.ach = C.ach || {};
    return ACH.map(a => `<span class="ach ${C.ach[a.id] ? 'got' : ''}" title="${a.desc}">${a.icon} ${a.name}</span>`).join('');
  }
  return { D, EVENTS, eventFor, GOALS, ACH, start, update, end, noteFine, brakeK, tipK, renderAch, checkAch, endTut, cpGroup: cp };
};

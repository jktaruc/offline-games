// Jeepney City: what makes each day different. The first-day tutorial, daily events (rain, fiesta, brownout,
// LTO checkpoint), three daily goals with stars, and achievements that last across days.
window.DAYS = api => {
  const { W, P, scene, hemi, career, pax, npc, rules, toast, sfx, earn } = api;
  const C = career.C, CS = career.S;
  const $ = s => document.querySelector(s);
  const D = { event: null, goals: [], base: {}, fines: 0, noEvents: false, tutStep: -1, tutT: 0, cp: null };

  // ---------- tutorial (first shift only) ----------
  const TUT = [
    { get text() { return document.body.classList.contains('touch')
        ? T('Hold <b>GAS</b>. Steer with ◀ ▶ or slide on the road.', 'Diinan ang <b>GAS</b>. Lumiko gamit ang ◀ ▶ o i-slide sa daan.')
        : T('Hold <b>W</b> or ↑ to drive. Steer with A/D or ← →.', 'Diinan ang <b>W</b> o ↑. Lumiko gamit ang A/D o ← →.'); },
      done: () => D.tutDist >= 2 || pax.S.riders.length > 0 },
    { get text() { return document.body.classList.contains('touch')
        ? T('At the blue sign, release GAS and <b>brake</b> to board.', 'Sa asul na karatula, bitawan ang GAS at <b>pumreno</b>.')
        : T('At the blue sign, release gas and <b>brake (S or ↓)</b> to board.', 'Sa asul na karatula, bitawan ang gas at <b>pumreno (S o ↓)</b>.'); },
      done: () => pax.S.riders.length > 0 },
    { get text() { return !pax.S.cur
        ? T('Passenger aboard! Wait for <b>“Bayad po!”</b>', 'May sakay na! Hintayin ang <b>“Bayad po!”</b>')
        : T('Tap coins for the <b>change</b>, then GIVE.', 'Piliin ang <b>sukli</b>, saka pindutin ang IBIGAY.'); },
      done: () => !pax.S.cur && !pax.S.queue.length && pax.S.riders.some(r => r.paid) },
    { get text() { return !pax.S.riders.length
        ? T('Pick up another rider at a <b>blue sign</b>.', 'Magsakay ulit sa <b>asul na karatula</b>.')
        : T('Drive on. At <b>“Para po!”</b> stop in the gold marker.', 'Tuloy na. Sa <b>“Para po!”</b> huminto sa gintong marka.'); },
      done: () => pax.S.served > D.base.served },
    { get text() { const due = career.boundary(); return T('Drop-off complete! ', 'Nakababa na! ') +
        (due ? T(`Earn ₱${due} for the boundary by 9 PM.`, `Kumita ng ₱${due} para sa boundary bago mag-9 PM.`)
          : T('Check your goals for today.', 'Tingnan ang mga layunin mo ngayon.')); }, done: () => D.tutT > 8 },
  ];
  function tutUpdate(dt) {
    if (D.tutStep < 0) return;
    D.tutT += dt; D.tutDist += Math.abs(P.v) * dt;
    const s = TUT[D.tutStep];
    if (D.tutStep === 2 && pax.S.served > D.base.served && !pax.S.cur) { D.tutStep = 4; D.tutT = 0; showTut(); return; }
    if (D.tutStep === 2 && !pax.S.riders.length && !pax.S.cur) { D.tutStep = 1; showTut(); return; }
    if (!s.done()) {
      if (D.tutHasBill !== !!pax.S.cur || D.tutHasRider !== !!pax.S.riders.length) showTut();
      return;
    }
    D.tutStep++; D.tutT = 0; sfx.chime();
    if (D.tutStep >= TUT.length) { endTut(); return; }
    showTut();
  }
  function showTut() {
    D.tutHasBill = !!pax.S.cur; D.tutHasRider = !!pax.S.riders.length;
    $('#tut-text').innerHTML = `<b>${D.tutStep + 1}/${TUT.length}</b> ${TUT[D.tutStep].text}`;
    $('#tut').hidden = false;
  }
  function hideTut() {
    D.tutStep = -1; pax.S.forceBill = false; $('#tut').hidden = true;
    for (const w of [...pax.S.waiting, ...pax.S.riders]) w.guided = false;
  }
  function endTut() { hideTut(); C.tut = true; career.save(); }
  $('#tut-skip').addEventListener('click', endTut);

  // ---------- daily events ----------
  const EVENTS = {
    rain: { icon: '🌧️', get name() { return T('Rain', 'Ulan'); }, get text() { return T('Rain today: slippery roads (brake early), and everyone wants a ride.', 'Maulan ngayon: madulas ang daan (maagang magpreno), at lahat gustong sumakay.'); }, busy: 1.4 },
    fiesta: { icon: '🎉', name: 'Fiesta', get text() { return T('Fiesta in town! Banderitas up, lots of riders, and people tip more.', 'Fiesta sa bayan! May banderitas, maraming sakay, at mas galante sa tip.'); }, busy: 1.5 },
    brownout: { icon: '🔌', name: 'Brownout', get text() { const n = C.mode === 'night'; return T(`Brownout from ${n ? '11 PM to 3 AM' : '10 AM to 2 PM'}: the traffic lights are off. Take turns at the crossings.`, `Brownout mula ${n ? '11 PM hanggang 3 AM' : '10 AM hanggang 2 PM'}: patay ang traffic lights. Magbigayan sa interseksyon.`); }, busy: 1 },
    payday: { icon: '₱', get name() { return T('Payday', 'Araw ng suweldo'); },
      get text() {
        const time = C.mode === 'night' ? '9–11 PM' : '5–7 PM';
        return T(`More riders at ${time}. Try the gold stops or stay on your usual loop.`,
          `Maraming pasahero sa ${time}. Subukan ang mga gintong hintuan o sundan ang dati mong ruta.`);
      }, busy: 1 },
    checkpoint: { icon: '🚧', name: 'Checkpoint', get text() { return T('LTO checkpoint on your route: slow down to under 10 km/h when you pass it, or pay ₱60.', 'May LTO checkpoint sa ruta mo: bumagal sa ilalim ng 10 km/h pagdaan, o magbayad ng ₱60.'); }, busy: 1 },
  };
  const ORDER = [null, 'rain', 'fiesta', null, 'brownout', 'checkpoint', 'rain', null, 'checkpoint', 'fiesta', 'brownout'];
  // The day number seeds a single event. The garage and a restarted shift agree.
  const eventFor = day => day < 2 ? null : day % 7 === 0 ? 'payday' : ORDER[(day * 7) % ORDER.length];
  // Use actual stops on this route. A nearby stop can serve a market on foot.
  function nearest(kind, range) {
    const b = W.blocks.find(q => q.kind === kind);
    const distance = z => Math.hypot(z.curb.x - b.x, z.curb.z - b.z);
    const z = W.zones.reduce((a, q) => distance(a) < distance(q) ? a : q);
    return distance(z) <= range ? z : null;
  }
  function rhythm() {
    const h = career.hour(), night = C.mode === 'night', { school, market, plaza, hubs } = D.stops;
    const payday = D.event === 'payday' && (night ? h >= 21 && h < 23 : h >= 17 && h < 19);
    const outage = D.event === 'brownout' && (night ? h >= 23 && h < 27 : h >= 10 && h < 14);
    W.lightsOut = outage;
    // Give the current event priority over the everyday peaks. One notice at a time.
    const phase = payday ? 'payday' : outage ? 'outage'
      : D.event === 'fiesta' && (night ? h < 23 : h >= 10 && h < 14) ? 'fiesta'
      : school && h >= 14 && h < 17 ? 'dismissal'
      : market && h >= 5 && h < 9 && C.day > 1 ? 'market'
      : D.event === 'rain' ? 'rain' : '';
    if (phase === D.phase) return;
    D.phase = phase;
    const flows = {
      payday: [hubs, T('₱ Payday', '₱ Suweldo')],
      outage: [[], T('Lights out · Yield', 'Brownout · Bigayan')],
      fiesta: [plaza ? [plaza] : hubs, T('Fiesta · Extra tips', 'Fiesta · Dagdag tip')],
      dismissal: [[school], T('School dismissal', 'Uwian sa paaralan')],
      market: [[market], T('Market morning', 'Umaga sa palengke')],
      rain: [hubs, T('Rain · Brake early', 'Ulan · Preno agad')],
    };
    const [hot, label] = flows[phase] || [[], ''];
    const volume = payday ? (night ? 2 : 1.25) : EVENTS[D.event]?.busy || 1;
    CS.busyK = (night ? career.ECON.NIGHT.busy : 1) * volume;
    D.notice = label;
    pax.demand(phase, hot);
  }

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
  // Checkpoint cones divide the roadway; the sign and enforcer stay at the sidewalk.
  const cp = new THREE.Group(), cpCurb = new THREE.Group(); cp.add(cpCurb); cp.visible = false; scene.add(cp);
  {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), new THREE.MeshLambertMaterial({ color: 0xff6d00 }));
    for (let k = 0; k < 5; k++) { const c = cone.clone(); c.position.set(0, 0.4, -6 + k * 3); cp.add(c); }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
    g.fillStyle = '#ffd600'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CHECKPOINT', 128, 48); g.font = 'bold 22px sans-serif'; g.fillText('SLOW DOWN', 128, 82);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    sign.position.set(-1.5, 2.2, 0); sign.rotation.y = Math.PI / 2; cpCurb.add(sign);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.1), new THREE.MeshLambertMaterial({ color: 0x666666 })); post.position.set(-1.5, 0.9, 0); cpCurb.add(post);
    const cop = pax.person(0x1a237e, 0x8d5a3b); cop.position.set(-1.2, 0.3, 3); cpCurb.add(cop);
  }
  function placeCheckpoint() {
    const z = W.zones[Math.floor(W.zones.length / 2)], s = (z.s + 60) % W.ROUTE_LEN, p = W.routePoint(s);
    const sg = W.segs.find(q => s >= q.s0 && s < q.s0 + q.len) || W.segs[0], u = s - sg.s0;
    const x = sg.a.x + sg.dx * u, zc = sg.a.z + sg.dz * u;
    cp.position.set(x, 0, zc);
    cpCurb.position.x = -(W.ROAD / 2 - 0.8);
    cp.rotation.y = Math.atan2(sg.dx, sg.dz);
    D.cp = { x: p.x, z: p.z, centreX: x, centreZ: zc, dx: sg.dx, dz: sg.dz, passed: false, slow: false };
  }
  function checkpointUpdate() {
    const c = D.cp; if (!c) return;
    const d = Math.hypot(P.x - c.x, P.z - c.z);
    D.checkpointHint = !c.passed && d < 65
      ? (c.slow ? T('Checkpoint ✓', 'Checkpoint ✓') : T('Slow below 10 km/h', 'Baba sa 10 km/h')) : '';
    if (d < 18) { if (Math.abs(P.v) < 2.8) c.slow = true; if (d < 4 && !c.passed) { c.passed = true; if (!c.slow) api.fine(60, T('🚧 <b>Checkpoint!</b> “Why didn\'t you slow down?” −₱60', '🚧 <b>Checkpoint!</b> “Bakit hindi ka bumagal?” −₱60')); else toast(T('🚧 “Okay, drive safe!” The checkpoint waves you through.', '🚧 “Sige, ingat!” Pinadaan ka ng checkpoint.'), 'good'); } }
    else if (d > 40) { c.passed = false; c.slow = false; }
  }

  // ---------- goals and achievements ----------
  const GOALS = [
    { id: 'serve', text: n => T(`Serve ${n} passengers`, `Magsakay ng ${n} pasahero`), n: d => 7 + Math.min(d, 10), val: () => pax.S.served - D.base.served },
    { id: 'fares', text: n => T(`Earn ₱${n} before costs`, `Kumita ng ₱${n} bago gumastos`), n: d => 270 + Math.min(d, 5) * 30, val: () => CS.income },
    { id: 'sukli', text: n => T(`Give ${n} perfect change`, `Magbigay ng ${n} tamang sukli`), n: () => 5, val: () => pax.S.gave - D.base.gave },
    { id: 'combo', text: n => T(`Reach a change combo of ${n}`, `Umabot sa sukli combo na ${n}`), n: d => 3 + Math.min(d, 5), val: () => pax.S.bestCombo || 0 },
    { id: 'nofine', text: () => T('No fines or crashes', 'Walang multa o bangga'), n: () => 0, val: () => D.fines, atEnd: true, ok: (v, n) => v <= n },
    { id: 'rivals', text: n => T(`Lose at most ${n} passengers to rivals`, `Hindi hihigit sa ${n} pasahero ang maagaw ng kalaban`), n: () => 3, val: () => npc.stolen.n - D.base.stolen, atEnd: true, ok: (v, n) => v <= n },
  ];
  const goalPay = 50;
  const qualifies = (seconds, drops) => seconds >= career.ECON.SHIFT * .8 && drops >= 5;
  function goalsFor(day) {
    const pool = [...GOALS], picks = [];
    for (let k = 0; k < 3; k++) picks.push(pool.splice((day * 5 + k * 3) % pool.length, 1)[0]);
    return picks.map(def => ({ def, n: def.n(day), done: false }));
  }
  function forecast() {
    const goals = goalsFor(C.day).map(g => g.def.text(g.n)).join(' · ');
    const time = Math.round(career.ECON.SHIFT * .8);
    const limit = Math.floor(time / 60) + 'm ' + time % 60 + 's';
    return `<b>${T('Today’s goals', 'Mga layunin')} · ₱${goalPay} ${T('each', 'bawat isa')}</b><br>${goals}<br><small>${T(`Drive at least ${limit} and drop off 5 riders to qualify.`, `Pumasada nang ${limit} o higit pa at magbaba ng 5 pasahero.`)}</small>`;
  }
  const goalOk = (g, final) => { const v = g.def.val(); return g.def.ok ? (!g.def.atEnd || final) && g.def.ok(v, g.n) : v >= g.n; };
  const ACH = [
    { id: 'first', icon: '🚐', get name() { return T('First trip', 'Unang biyahe'); }, get desc() { return T('Finish your first shift', 'Tapusin ang unang biyahe'); }, test: () => C.day > 1 || !!D.ending },
    { id: 'pax100', icon: '🧍', get name() { return T('Popular driver', 'Sikat na driver'); }, get desc() { return T('Serve 100 passengers in total', 'Magsakay ng 100 pasahero lahat-lahat'); }, test: () => (C.served || 0) >= 100 },
    { id: 'combo10', icon: '🔥', get name() { return T('Quick hands', 'Bilis ng kamay'); }, get desc() { return T('A change combo of 10', 'Sukli combo na 10'); }, test: () => (pax.S.bestCombo || 0) >= 10 },
    { id: 'stars3', icon: '⭐', get name() { return T('Perfect day', 'Perpektong araw'); }, get desc() { return T('Complete all three daily goals', 'Tapusin ang tatlong goal sa isang araw'); }, test: () => D.lastStars === 3 },
    { id: 'week', icon: '📅', get name() { return T('One week', 'Isang linggo'); }, get desc() { return T('Drive for 7 days', 'Magpasada nang 7 araw'); }, test: () => C.day > 7 || (D.ending && C.day === 7) },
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
    const cue = D.checkpointHint || D.notice;
    const notice = cue && D.tutStep < 0 ? `<span class="demand">${cue}</span>` : '';
    $('#goals').innerHTML = `<li class="head">${notice}🎯 ${T('Goals', 'Mga goal')} ${done}/${D.goals.length} ${open ? '▴' : '▾'}</li>` + D.goals.map(g => `<li class="${g.done ? 'done' : ''}${g.flash > 0 && g.flash-- ? ' flash' : ''}">${g.done ? '✓' : '○'} ${g.def.text(g.n)}${!g.def.atEnd && !g.done ? ` <small>${Math.min(g.def.val(), g.n)}/${g.n}</small>` : ''}</li>`).join('');
  }

  // ---------- hooks from career ----------
  function start() {
    D.event = D.noEvents ? null : eventFor(C.day);
    const ev = EVENTS[D.event];
    const i = (Math.imul(C.day, 2654435761) >>> 0) % W.zones.length;
    D.stops = { school: W.geo ? window.UBeltLife.schoolStop(W.zones) : nearest('school', 40), market: nearest('palengke', 82), plaza: nearest('plaza', 82),
      hubs: [W.zones[i], W.zones[(i + Math.floor(W.zones.length / 2)) % W.zones.length]] };
    pax.start(C.service, D.stops);
    D.phase = null; rhythm();
    rain.visible = D.event === 'rain'; scene.fog.far = D.event === 'rain' ? 220 : 460;
    fiesta.visible = D.event === 'fiesta'; if (fiesta.visible) buildFiesta();
    cp.visible = D.event === 'checkpoint'; D.cp = null; if (cp.visible) placeCheckpoint();
    W.lightsOut = false;
    D.fines = 0; pax.S.bestCombo = 0;
    rules.R.grace = C.day <= 3 ? {} : null;   // gentle start: warnings before fines
    pax.S.noSteal = C.day === 1;   // no rivals taking passengers on the tutorial day
    pax.S.easy = C.day <= 3;   // the 'change needed' hint only while learning
    D.base = { served: pax.S.served, missed: pax.S.missed, gave: pax.S.gave, stolen: npc.stolen.n };
    D.goals = goalsFor(C.day);
    D.scoreAtStart = pax.S.score;
    D.goalsOpen = false; D.goalsUntil = C.tut ? performance.now() + 8000 : 0; renderGoals(); $('#goals').hidden = false;
    hideTut();
    if (!C.tut) {
      if (C.day === 1 && C.route === 0) pax.spawnWaiting(true, true);
      pax.S.forceBill = true;
      D.tutStep = 0; D.tutT = 0; D.tutDist = 0; showTut();
    }
    D.newAch = [];
    return ev;
  }
  let goalT = 0;
  function update(dt) {
    tutUpdate(dt); rhythm();
    if (D.event === 'rain') { rainUpdate(dt); hemi.intensity *= 0.7; }
    if (D.event === 'checkpoint') checkpointUpdate();
    if ((goalT += dt) > 0.5) {
      goalT = 0;
      for (const g of D.goals) if (!g.done && !g.def.atEnd && goalOk(g)) { g.done = true; g.flash = 6; sfx.fanfare(); }
      renderGoals(); checkAch();
    }
  }
  // returns the summary rows for the day; pays ₱50 per goal done
  function end() {
    const event = EVENTS[D.event]?.name || T('Normal day', 'Karaniwang araw');
    const drops = pax.S.served - D.base.served;
    const score = pax.S.score, delta = score - D.scoreAtStart;
    const recap = `<p class="service-line"><strong>${event} · ${drops} ${T('dropped off', 'naibaba')} · ${pax.S.missed - D.base.missed} ${T('missed', 'nalampasan')}</strong><br>${T('Service', 'Serbisyo')} ${score}/100 (${delta > 0 ? '+' : ''}${delta}) · ${pax.S.regulars.length} ${T('regulars', 'suki')}</p>`;
    W.lightsOut = false; rain.visible = fiesta.visible = cp.visible = false; scene.fog.far = 460;
    D.cp = D.event = D.stops = null; D.phase = D.notice = D.checkpointHint = ''; CS.busyK = 1;
    if (pax.S.serviceChanged) C.service = pax.serviceRecord();
    hideTut(); $('#goals').hidden = true;
    for (const g of D.goals) if (!g.done && goalOk(g, true)) g.done = true;
    const short = !qualifies(CS.t, drops);
    if (short) for (const g of D.goals) g.done = false;
    const stars = D.goals.filter(g => g.done).length; D.lastStars = stars;
    C.served = (C.served || 0) + pax.S.served - D.base.served;
    const bonus = stars * goalPay; if (bonus) earn(bonus);
    D.ending = true; checkAch(); D.ending = false;   // achievements show on the summary, not mid-drive
    const ach = (D.newAch || []).map(a => `<div class="ach-new">🏆 ${a.icon} <b>${a.name}</b>: ${a.desc}</div>`).join(''); D.newAch = [];
    const html = recap + ach + `<div class="goals-sum">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}<ul>${D.goals.map(g => short ? `<li class="skip">– ${g.def.text(g.n)}</li>` : `<li>${g.done ? '✓' : '✗'} ${g.def.text(g.n)} <b>${g.def.atEnd ? g.def.val() : Math.min(g.n, Math.floor(g.def.val())) + '/' + g.n}</b></li>`).join('')}</ul></div>`
      + (short ? `<p class="muted">${T('Short shift (under 80% of the day, or fewer than 5 passengers): no goal bonus.', 'Maikling biyahe (kulang sa 80% ng araw, o wala pang 5 pasahero): walang bonus sa goal.')}</p>` : '');
    return { html, bonus };
  }
  const noteFine = () => { D.fines++; };
  const brakeK = () => (D.event === 'rain' ? 0.65 : 1);
  const tipK = () => (D.event === 'fiesta' ? 1 : 0);
  function renderAch() {
    C.ach = C.ach || {};
    return ACH.map(a => {
      const progress = {pax100: `${C.served || 0}/100`, week: `${C.day - 1}/7`, rich: `₱${Math.max(0,Math.floor(api.money()))}/10,000`};
      const got = C.ach[a.id];
      return `<span class="ach ${got ? 'got' : ''}">${a.icon} ${a.name}<small>${got ? T('✓ Earned', '✓ Nakamit') : a.desc + (progress[a.id] ? ' · ' + progress[a.id] : '')}</small></span>`;
    }).join('');
  }
  return { D, EVENTS, eventFor, GOALS, goalsFor, forecast, qualifies, goalPay, ACH, start, update, end, noteFine, brakeK, tipK, renderAch, checkAch, endTut, cpGroup: cp };
};

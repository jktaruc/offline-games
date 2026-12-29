// Jeepney City: the driver's life. Shifts with a clock (5 AM to 9 PM), the daily boundary to the jeep's owner,
// day and night, rush hours, diesel and the gasolinahan, the garage (routes + upgrades), the radio and voices.
window.CAREER = api => {
  const { W, P, scene, hemi, sun, jeep, toast, sfx, pax, npc, rules } = api;
  const $ = s => document.querySelector(s);
  const peso = v => (v < 0 ? '−₱' : '₱') + Math.abs(Math.round(v)).toLocaleString();
  let days = null;   // days.js (tutorial, events, goals) plugs in after both exist

  // ---------- economy (one table, so balancing is one place) ----------
  const ECON = {
    SHIFT: 360,              // real seconds from 5:00 AM to 9:00 PM (6 minutes; 10 felt too long)
    START_H: 5, END_H: 21,
    BOUNDARY: 150,           // paid to the jeep's owner after every shift (scaled with the 6-minute shift)
    LONG_BOUNDARY: 40,       // extra boundary for the long jeep
    DIESEL: 60,              // ₱ per litre (PH pump price, roughly)
    L_PER_KM: 1.0,           // game-scale consumption: ~1.1-1.5 L (₱66-90) per shift on Bayan for a careful driver (measured with a bot, 2026-12-08)
    TANK: 10, BIG_TANK: 16,
    RESCUE_L: 3, RESCUE_FEE: 100,
    SECOND_JEEP_NET: 90,    // what your second jeepney's driver hands you after a shift
    NIGHT: { START_H: 21, END_H: 29, busy: 0.6, fareK: 1.3 },   // full edition: 9 PM to 5 AM, fewer riders, higher fares
    FLEET_MAX: 5, FLEET_COST: 2500,                             // full edition: each extra jeep costs FLEET_COST × how many you own + 1
  };
  let FULL = !!window.FULL;   // let: QA renders the free garage with setFull
  // shift modes: day (5 AM–9 PM), night (full: 9 PM–5 AM) and sandbox (full: no boundary, no diesel, no clock, nothing saved)
  const MODES = [
    { id: 'day', icon: '☀️', get name() { return T('Day shift', 'Pang-araw'); }, get desc() { return T('5 AM to 9 PM', '5 AM hanggang 9 PM'); } },
    { id: 'night', icon: '🌙', get name() { return T('Night shift', 'Panggabi'); }, get desc() { return T('9 PM to 5 AM: fewer riders, fares ×1.3', '9 PM hanggang 5 AM: konti ang sakay, pamasahe ×1.3'); }, full: true },
    { id: 'sandbox', icon: '🏖️', name: 'Sandbox', get desc() { return T('Free driving: no boundary, no diesel, no clock. Nothing is saved.', 'Libreng maneho: walang boundary, krudo, o oras. Walang nase-save.'); }, full: true },
  ];
  // full edition jeep designs: a body colour (and chrome finish) plus painted side art
  const DESIGNS = [
    { id: 'plain', get name() { return T('Plain', 'Simple'); }, body: null },
    { id: 'chrome', get name() { return T('Pure chrome', 'Purong chrome'); }, body: 0xd7dde2, metal: 0.9 },
    { id: 'rainbow', get name() { return T('Rainbow', 'Bahaghari'); }, body: 0xffffff, art: 'rainbow' },
    { id: 'flames', get name() { return T('Flames', 'Apoy'); }, body: 0x212121, art: 'flames' },
    { id: 'pasko', get name() { return T('Filipino Christmas', 'Paskong Pinoy'); }, body: 0x1b5e20, art: 'pasko' },
    { id: 'ave', name: 'Ave Maria', body: 0x1e3f8a, art: 'ave' },
    { id: 'beach', get name() { return T('Beach trip', 'Outing sa dagat'); }, body: 0x4fc3f7, art: 'beach' },
  ];
  const UPGRADES = [
    { id: 'long', get name() { return T('Long jeepney', 'Mahabang jeep'); }, icon: '🚌', cost: 900, get desc() { return T('14 seats instead of 10. Boundary +₱', '14 upuan imbes na 10. Boundary +₱') + ECON.LONG_BOUNDARY + '.'; } },
    { id: 'tank', get name() { return T('Big diesel tank', 'Malaking tangke'); }, icon: '⛽', cost: 400, get desc() { return `${ECON.BIG_TANK} L ${T('instead of', 'imbes na')} ${ECON.TANK} L.`; } },
    { id: 'horn', get name() { return T('Musical horn', 'Musikal na busina'); }, icon: '🎺', cost: 200, get desc() { return T('A four-note horn everyone in town will know.', 'Apat na notang busina na kilala ng buong bayan.'); } },
    { id: 'leds', name: 'Disco lights', icon: '🌈', cost: 250, get desc() { return T('Coloured lights on the roof. Passengers tip more often after 6 PM.', 'Makukulay na ilaw sa bubong. Mas madalas mag-tip ang pasahero pagkalipas ng 6 PM.'); } },
    { id: 'paint', get name() { return T('New paint', 'Bagong pintura'); }, icon: '🎨', cost: 150, get desc() { return T('Repaint the body. Buy again for another colour.', 'Pinturahan ulit ang jeep. Bilhin ulit para sa ibang kulay.'); }, repeat: true },
    { id: 'second', get name() { return T('Second jeepney + driver', 'Pangalawang jeep + drayber'); }, icon: '👨‍✈️', cost: 2500, get desc() { return T(`Up to ₱${ECON.SECOND_JEEP_NET} per shift.`, `Hanggang ₱${ECON.SECOND_JEEP_NET} bawat pasada.`); } },
    { id: 'own', get name() { return T('Buy your jeepney', 'Bilhin ang jeep mo'); }, icon: '🔑', cost: 4000, get desc() { return T('It\'s yours: no more boundary to Boss Ramon.', 'Iyo na ito: wala nang boundary kay Boss Ramon.'); } },
  ];
  const PAINTS = [0xd84a3a, 0xffd54f, 0x4fc3f7, 0xef5350, 0x81c784, 0xba68c8, 0xff8a65];

  // ---------- saved career ----------
  const store = window.CityStore;
  const C = store.open(FULL);
  let sandbox = null;
  // Extra route selection is temporary; its career gains still save in the existing format.
  let careerRoute = C.route;
  const snapshot = () => store.snapshot(W.ROUTES[C.route]?.practice ? {...C,route:careerRoute} : C, {money: api.money(), konduktor: api.hiredNow()}, FULL);
  // Save a single career + wallet transaction after each garage decision and shift.
  const save = () => sandbox ? true : store.commit(snapshot());
  const tank = () => (C.owned.tank ? ECON.BIG_TANK : ECON.TANK);
  const boundary = () => (C.owned.own || C.mode === 'sandbox' ? 0 : ECON.BOUNDARY + (C.owned.long ? ECON.LONG_BOUNDARY : 0));
  const fleetNet = () => (C.mode === 'sandbox' ? 0 : C.fleet * ECON.SECOND_JEEP_NET);
  const fareK = () => (W.ROUTES[C.route].fareK || 1) * (C.mode === 'night' ? ECON.NIGHT.fareK : 1);

  // ---------- shift state ----------
  const S = { on: false, t: 0, freeze: false, income: 0, spent: 0, ledger: { fares: 0 }, lastTrip: false, rush: false, empty: 0, fillMsg: 0, barked: null };
  const H0 = () => (C.mode === 'night' ? ECON.NIGHT.START_H : ECON.START_H), H1 = () => (C.mode === 'night' ? ECON.NIGHT.END_H : ECON.END_H);
  const hour = () => (C.mode === 'sandbox' ? 10 : H0() + (H1() - H0()) * Math.min(1, S.t / ECON.SHIFT));   // night hours run past 24
  const clockText = h => { h %= 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10, ap = hh >= 12 ? 'PM' : 'AM'; return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${ap}`; };
  const isRush = h => C.mode === 'day' && ((h >= 6 && h < 9) || (h >= 17 && h < 19));
  // Keep one wallet transaction per payment. The receipt separates the fare
  // from a penalty or change mismatch without paying the passenger twice.
  function onEarn(x, category = 'fares', adjustment) {
    if (!S.on) return;
    if (x > 0) S.income += x; else S.spent -= x;
    if (adjustment !== undefined) S.ledger.fares += x - adjustment;
    S.ledger[category] = (S.ledger[category] || 0) + (adjustment ?? x);
  }
  const fleetPay = (seconds, drops) => Math.round(fleetNet() * Math.min(1, seconds / ECON.SHIFT, drops / 10));
  function receipt(extra, b, bonus) {
    const L = S.ledger;
    const lines = [
      [T('Fares', 'Pamasahe'), L.fares], [T('Tips', 'Tip'), L.tips], [T('Change combos', 'Sunod-sunod na sukli'), L.combo],
      [T('Change difference', 'Diperensiya sa sukli'), L.change], [T('Late change fees', 'Multa sa sukli'), L.complaints],
      [T('Diesel', 'Krudo'), L.diesel], [T('Emergency fuel + fee', 'Saklolong krudo at bayad'), L.rescue],
      [T('Fines', 'Multa'), L.fines], [T('Conductor hire', 'Pagkuha ng konduktor'), L.hire],
      [T('Wages', 'Sahod'), L.wages], [T('Street break', 'Pahinga'), L.streetBreak], [T('Goal bonus', 'Bonus sa goal'), bonus],
      [T('Fleet income', 'Kita ng mga jeep'), extra], [b ? 'Boundary' : T('Boundary · owner', 'Boundary · may-ari'), -b]
    ];
    return lines.filter(([,v],i) => v || i === 0 || i === lines.length-1).map(([label,v]) =>
      `<div><span>${label}</span><b class="${v < 0 ? 'neg' : ''}">${peso(v)}</b></div>`).join('');
  }

  // ---------- gas stations: one per route, at the first curb without a loading zone ----------
  const stations = [];
  {
    const tmp = new THREE.Group();
    const m = c => new THREE.MeshLambertMaterial({ color: c });
    const red = m(0xd23f2a), white = m(0xf7f3ea), grey = m(0x7b848a), yellow = m(0xf2c230);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; const g = sc.getContext('2d');
    g.fillStyle = '#d23f2a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GASOLINAHAN', 128, 34);
    const signM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), side: THREE.DoubleSide });
    const paint = new THREE.MeshBasicMaterial({ color: 0xd23f2a, transparent: true, opacity: 0.35, depthWrite: false });
    for (const R of W.ROUTES) {
      let spot = null;
      for (const sg of R.segs) {
        for (let c = 0; c < Math.round(sg.len / W.CELL) && !spot; c++) {
          const t = (c + 0.5) * W.CELL, x = sg.a.x + sg.dx * t, z = sg.a.z + sg.dz * t;
          if (W.ROUTES.some(Q => Q.zones.some(q => Math.hypot(q.lane.x - x, q.lane.z - z) < 30)) || stations.some(q => Math.hypot(q.x - x, q.z - z) < 40)) continue;
          if (W.inSchoolZone(x, z)) continue;
          const r = W.rightOf(sg.dx, sg.dz);
          spot = { x: x + r.x * W.LANE, z: z + r.z * W.LANE, cx: x + r.x * (W.ROAD / 2 + 3), cz: z + r.z * (W.ROAD / 2 + 3), dx: sg.dx, dz: sg.dz, rx: r.x, rz: r.z };
        }
        if (spot) break;
      }
      if (!spot) continue;
      stations.push(spot);
      const rot = Math.atan2(spot.dx, spot.dz);
      const add = (geo, mat, x, y, z, ry = rot) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; tmp.add(o); };
      // a drive-through canopy over the curb lane, held up from the sidewalk; pumps on the curb
      const kx = spot.x + spot.rx * 1.8, kz = spot.z + spot.rz * 1.8, px = spot.x + spot.rx * (W.LANE + 1.2), pz2 = spot.z + spot.rz * (W.LANE + 1.2);
      const ry = Math.atan2(spot.rx, spot.rz);
      add(new THREE.BoxGeometry(7.5, 0.5, 14), white, kx, 5.4, kz, ry + Math.PI / 2);
      add(new THREE.BoxGeometry(7.6, 0.3, 14.1), red, kx, 5.05, kz, ry + Math.PI / 2);
      for (const s of [-5, 5]) add(new THREE.CylinderGeometry(0.25, 0.25, 5.2, 8), grey, px + spot.dx * s, 2.6, pz2 + spot.dz * s);
      for (const s of [-2.5, 2.5]) { add(new THREE.BoxGeometry(0.8, 1.6, 0.6), red, px + spot.dx * s, 1.1, pz2 + spot.dz * s); add(new THREE.BoxGeometry(0.6, 0.3, 0.62), yellow, px + spot.dx * s, 1.6, pz2 + spot.dz * s); }
      for (const s of [-1, 1]) { const sg2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.3), signM); sg2.position.set(kx + spot.dx * s * 7.1, 6.3, kz + spot.dz * s * 7.1); sg2.rotation.y = rot + (s > 0 ? 0 : Math.PI); tmp.add(sg2); }
      const pz = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 12), paint); pz.rotation.set(-Math.PI / 2, 0, rot); pz.position.set(spot.x, 0.035, spot.z); tmp.add(pz);
    }
    W.mergeStatic(tmp, scene);
  }
  const atStation = () => stations.find(s => Math.hypot(s.x - P.x, s.z - P.z) < 9);

  // ---------- jeep looks: paint, long body, disco lights, headlights ----------
  const leds = new THREE.Group(); jeep.add(leds);
  const ledMats = [0xff1744, 0x00e5ff, 0xffea00, 0x76ff03, 0xd500f9].map(c => new THREE.MeshBasicMaterial({ color: c }));
  for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.4), ledMats[k % ledMats.length]); b.position.set(s * 1.27, 2.47, 2.0 - k * 0.48); leds.add(b); }
  const head = new THREE.SpotLight(0xfff1c8, 0, 60, 0.5, 0.6, 1); head.position.set(0, 1.6, 3.9); head.target.position.set(0, 0, 18); jeep.add(head, head.target);
  // painted side art for the full-edition designs (original drawings, canvas)
  const artCache = {};
  function artTex(kind) {
    if (artCache[kind]) return artCache[kind];
    const c = document.createElement('canvas'); c.width = 1024; c.height = 150; const g = c.getContext('2d'), W2 = c.width, H = c.height;
    if (kind === 'rainbow') ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * H / 6, W2, H / 6 + 1); });
    if (kind === 'flames') for (let x = -40; x < W2; x += 70) for (const [col, k] of [['#e53935', 1], ['#fb8c00', 0.75], ['#fdd835', 0.45]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 20, H - 70 * k, x + 90 * k + 40, H * (1 - 0.85 * k)); g.quadraticCurveTo(x + 40, H - 30 * k, x + 70, H); g.fill(); }
    if (kind === 'pasko') { g.strokeStyle = '#333'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W2; x += 8) g.lineTo(x, 30 + Math.sin(x / 40) * 14); g.stroke();
      ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fff'].forEach((col, i) => { for (let x = i * 22; x < W2; x += 110) { g.fillStyle = col; g.beginPath(); g.arc(x, 38 + Math.sin(x / 40) * 14, 7, 0, 7); g.fill(); } });
      g.fillStyle = '#fff'; g.font = 'italic 900 62px Georgia, serif'; g.textAlign = 'center'; g.fillText('Maligayang Pasko!', W2 / 2, 125); }
    if (kind === 'ave') { g.fillStyle = '#fff'; g.font = 'italic 900 78px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦ Ave Maria ✦', W2 / 2, H / 2);
      g.fillStyle = '#ffd54f'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(20 + i * 43, i % 2 ? 12 : H - 12, 4, 0, 7); g.fill(); } }
    if (kind === 'beach') { g.fillStyle = '#fdd835'; g.beginPath(); g.arc(W2 - 120, 50, 36, 0, 7); g.fill();
      for (const [y, col] of [[95, '#0277bd'], [118, '#01579b']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W2; x += 10) g.lineTo(x, y + Math.sin(x / 30) * 8); g.lineTo(W2, H); g.fill(); }
      g.strokeStyle = '#4e342e'; g.lineWidth = 8; g.beginPath(); g.moveTo(120, 110); g.quadraticCurveTo(140, 60, 170, 25); g.stroke();
      g.fillStyle = '#2e7d32'; for (let a = 0; a < 6; a++) { g.beginPath(); g.ellipse(170 + Math.cos(a) * 30, 25 + Math.sin(a) * 12, 34, 7, a, 0, 7); g.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (artCache[kind] = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -1 }));
  }
  const art = [-1, 1].map(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.46), artTex('rainbow')); p.position.set(s * 1.21, 1.37, -0.75); p.rotation.y = s * Math.PI / 2; p.visible = false; jeep.add(p); return p; });
  function applyLooks() {
    const d = FULL && DESIGNS[C.design || 0].body !== null ? DESIGNS[C.design] : null;
    jeep.userData.body.color.setHex(d ? d.body : PAINTS[C.paint % PAINTS.length]);
    if (jeep.userData.body.metalness !== undefined) jeep.userData.body.metalness = d && d.metal ? d.metal : 0.35;
    for (const p of art) { p.visible = !!(d && d.art); if (p.visible) p.material = artTex(d.art); }
    jeep.scale.z = C.owned.long ? 1.2 : 1;
    api.setLength(jeep.scale.z);
    leds.visible = !!C.owned.leds;
    jeep.userData.setSign(W.ROUTES[C.route].sign);
    const sg = C.signs || {};
    jeep.userData.letters = { side: sg.side || 'BAYAN · PALENGKE', back: sg.back || 'GOD KNOWS HUDAS NOT PAY' };   // used if the model loads later
    if (jeep.userData.setLetters) jeep.userData.setLetters(jeep.userData.letters.side, jeep.userData.letters.back);
  }

  // ---------- day and night ----------
  const SKY = [[5, 0x1b2a4a, 0.5], [6, 0xf4a261, 1.2], [7.5, 0x9fd4f5, 2.2], [16, 0x9fd4f5, 2.2], [17.5, 0xf08a4b, 1.4], [19, 0x3a3f6b, 0.7], [21, 0x0e1530, 0.45]];
  const ca = new THREE.Color(), cb = new THREE.Color();
  function light(h) {
    h %= 24; if (h < ECON.START_H) h = ECON.END_H;   // after midnight: as dark as 9 PM
    let k = 0; while (k < SKY.length - 2 && h > SKY[k + 1][0]) k++;
    const [h0, c0, i0] = SKY[k], [h1, c1, i1] = SKY[k + 1], u = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
    ca.setHex(c0).lerp(cb.setHex(c1), u);
    scene.background.copy(ca); scene.fog.color.copy(ca);
    const i = i0 + (i1 - i0) * u;
    hemi.intensity = i; sun.intensity = i * 0.8;
    sun.color.setHex(0xffe2b8).lerp(ca, i < 1.9 ? 0.55 : 0);   // golden light at dawn and dusk
    const night = i < 1;
    head.intensity = night ? 40 : 0;
    if (leds.visible) ledMats.forEach((m, k) => { m.color.setHSL(((S.t * 0.3 + k / 5) % 1), 1, night ? 0.55 : 0.4); });
    return night;
  }

  // ---------- sound: radio + voices ----------
  const radio = (() => {
    // an original, easy-going loop: I-V-vi-IV in G, soft pads, bass and a shaker; scheduled a bar ahead
    let on = false, next = 0, bar = 0, timer = null, out = null;
    const CHORDS = [[196, 247, 294], [147, 185, 220], [165, 196, 247], [131, 165, 196]];
    const MEL = [[587, 0], [494, 1], [440, 2], [494, 2.5], [392, 3], [440, 0], [370, 1.5], [440, 2], [494, 3], [523, 0], [494, 1], [440, 2], [392, 3], [440, 0], [494, 1], [392, 2]];
    function note(ac, f, t, d, type, vol) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
    }
    function schedule() {
      const ac = sfx.ctx(); if (!ac) return;
      const beat = 60 / 104;
      while (next < ac.currentTime + 1.5) {
        const ch = CHORDS[bar % 4];
        ch.forEach(f => note(ac, f, next, beat * 3.8, 'triangle', 0.035));
        note(ac, ch[0] / 2, next, beat * 0.9, 'sine', 0.09); note(ac, ch[0] / 2, next + beat * 2, beat * 0.9, 'sine', 0.07);
        for (let b = 0; b < 8; b++) note(ac, 6000 + (b % 2) * 1500, next + b * beat / 2, 0.04, 'square', b % 2 ? 0.006 : 0.01);
        for (const [f, at] of MEL.slice((bar % 4) * 4, (bar % 4) * 4 + 4)) note(ac, f, next + at * beat, beat * 0.8, 'triangle', 0.045);
        next += beat * 4; bar++;
      }
    }
    return {
      toggle() {
        const ac = sfx.ctx(); if (!ac) return false;
        on = !on;
        if (on) { out = ac.createGain(); out.gain.value = sfx.muted() ? 0 : 1; out.connect(sfx.bus('radio') || ac.destination); next = ac.currentTime + 0.1; bar = 0; schedule(); timer = setInterval(schedule, 400); }
        else { clearInterval(timer); if (out) out.gain.value = 0; }
        return on;
      },
      mute(m) { if (out) out.gain.value = m || !on ? 0 : 1; },
      get on() { return on; },
    };
  })();
  let voiceAt = -Infinity, voiceShift = 0;
  function speak(text, options) {
    if (!S.on || sfx.muted() || pax.S.t - voiceAt < 2.5) return;
    voiceAt = pax.S.t;
    playLine(text, options);
  }
  const playLine = (text,{distance=1,localTagalog=false}={}) => {
    const volume=(api.voiceLevel?.()??.8)*distance;
    if (sfx.muted() || navigator.webdriver || document.hidden || volume<=0) return;
    // Never send dialogue to a network-backed speech service.
    try {
      if (!window.speechSynthesis || speechSynthesis.speaking) return;
      const local = speechSynthesis.getVoices().filter(v => v.localService === true);
      const voice = local.find(v => /^(fil|tl)(-|$)/i.test(v.lang)) || (!localTagalog&&local.find(v => /^en-PH/i.test(v.lang)));
      if (!voice) return;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.volume = Math.min(1,volume);
      speechSynthesis.speak(u);
    } catch { /* Captions remain usable without speech. */ }
  };

  // ---------- the shift ----------
  function startShift() {
    if (!CityBoot.ready || window.CityUpdates?.busy) return;
    const current = W.ROUTES[C.route];
    if (!current || (!FULL && (current.full || C.mode !== 'day'))) return;
    if ((!current.practice && !C.routes[C.route]) || (C.mode !== 'day' && !C.tut)) return;
    trial.clear();
    voiceShift++; voiceAt = -Infinity;
    if (C.mode === 'sandbox') sandbox = snapshot();
    $('#p-slots').hidden = !FULL || !!sandbox;
    W.setRoute(C.route); rules.showRoute(C.route); pax.setRoute(); api.resetToStart(); npc.prepareDeparture(); npc.resetRivals();
    C.dayStart = { money: api.money(), fuel: C.fuel, hired: api.hiredNow() };   // a refresh mid-shift goes back to this
    Object.assign(S, { on: true, t: 0, served0: pax.S.served, income: 0, spent: 0, ledger: { fares: 0 }, lastTrip: false, rush: false, empty: 0, barked: null });
    applyLooks(); save();
    $('#garage').hidden = true; $('#summary').hidden = true;
    api.begin();
    if (C.mode === 'sandbox') { pax.start(); S.busyK = 1; toast(`🏖️ <b>Sandbox:</b> ${W.ROUTES[C.route].name}. ` + T('Drive as long as you like. ⏸ then <b>Go home</b> to finish.', 'Magmaneho hangga\'t gusto mo. ⏸ tapos <b>Uwi na</b> para tapusin.')); return; }
    const ev = days ? days.start() : null;   // the day's event goes in the same message
    if (!C.tut && !ev) return;
    toast(`${C.mode === 'night' ? '🌙 ' + T('Night', 'Gabi') : '☀️ ' + T('Day', 'Araw')} ${C.day}: ${W.ROUTES[C.route].name}. Boundary <b>${peso(boundary())}</b>. ${T('Drive until', 'Pasada hanggang')} ${C.mode === 'night' ? '5 AM' : '9 PM'} (${Math.round(ECON.SHIFT / 60)} min).${ev ? `<br>${ev.icon} <b>${ev.name}:</b> ${ev.text}` : ''}`);
  }
  function endShift() {
    S.on = false; api.end(); api.clearToasts();
    pax.finish();
    if (C.mode === 'sandbox') {   // just for fun: money and diesel go back to how they were
      const fun = S.income - S.spent;
      api.setMoney(sandbox.play.money); api.hiredNow(sandbox.play.konduktor);
      C.fuel = sandbox.career.fuel; delete C.dayStart; sandbox = null;
      $('#p-slots').hidden = !FULL;
      $('#summary .sum-body').innerHTML = `<div><span>${T('Fares and tips (for fun)', 'Pamasahe at tip (laro lang)')}</span><b>${peso(fun)}</b></div><p class="muted">🏖️ ${T('Sandbox: your savings and diesel are unchanged.', 'Sandbox: hindi nagbago ang ipon at krudo mo.')}</p>`;
      $('#summary h2').textContent = T('Sandbox done!', 'Tapos na ang sandbox!'); $('#summary').hidden = false; return;
    }
    const extra = fleetPay(S.t, pax.S.served - (S.served0 || 0)), b = boundary();   // the fleet pays in step with your own day: parked or quit early, it pays less
    api.earn(extra - b);
    const goals = days ? days.end() : { html: '', bonus: 0 };
    const net = S.income - S.spent + extra - b + goals.bonus;
    const body = $('#summary .sum-body');
    body.innerHTML = `<div class="total"><span>${T('Take-home today', 'Iuuwi ngayon')}</span><b class="${net < 0 ? 'neg' : ''}">${peso(net)}</b></div>
      <div class="savings"><span>${T('Savings', 'Ipon')}</span><b>${peso(api.money())}${api.money() < 0 ? T(' (debt)', ' (utang)') : ''}</b></div>`
      + goals.html + receipt(extra, b, goals.bonus);
    body.scrollTop = 0;
    $('#summary h2').textContent = T(`${C.mode === 'night' ? 'Night' : 'Day'} ${C.day} done!`, `Tapos na ang ${C.mode === 'night' ? 'Gabi' : 'Araw'} ${C.day}!`);
    C.day++; delete C.dayStart; save();
    $('#summary').hidden = false;
  }
  function update(dt) {
    if (!S.on) return;
    if (!S.freeze && C.mode !== 'sandbox') S.t += dt;
    const h = hour();
    $('#clock').textContent = clockText(h);
    const night = light(h);
    document.body.classList.toggle('night', night);
    // rush hours: more people waiting, more traffic
    const rush = isRush(h);
    if (rush !== S.rush) S.rush = rush;   // the clock shows 🔥: no message while you drive
    $('#clock').classList.toggle('rush', rush);
    npc.setCount(Math.round((rush ? 34 : 22) * api.trafficK()));
    if (h >= H1() - 0.5 && !S.lastTrip && C.mode !== 'sandbox') { S.lastTrip = true; toast(T(`🌙 <b>Last trip!</b> The shift ends at ${C.mode === 'night' ? '5 AM' : '9 PM'}.`, `🌙 <b>Huling biyahe!</b> Tapos ang pasada sa ${C.mode === 'night' ? '5 AM' : '9 PM'}.`)); }
    if (h >= H1() && !S.freeze) { endShift(); return; }
    // diesel: used per metre driven; empty tank means no power (sandbox: free diesel)
    if (C.mode !== 'sandbox') C.fuel = Math.max(0, C.fuel - Math.abs(P.v) * dt / 1000 * ECON.L_PER_KM);
    if (C.fuel <= 0) {
      S.empty += dt;
      if (S.empty > 4) {   // a tricycle brings a gallon
        C.fuel = ECON.RESCUE_L; S.empty = 0;
        api.earn(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE), false, 'rescue');
        toast(T(`⛽ <b>Out of diesel!</b> A tricycle brought ${ECON.RESCUE_L} L of diesel: ${peso(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE))}. Find a gas station.`, `⛽ <b>Naubusan ng krudo!</b> May tricycle na nagdala ng ${ECON.RESCUE_L} L na krudo: ${peso(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE))}. Hanapin ang GASOLINAHAN.`), 'bad');
      }
    }
    // refuelling: stop at a station; 2 L a second until full
    const st = atStation();
    if (st && Math.abs(P.v) < 0.6 && C.fuel < tank() - 0.01) {
      const l = Math.min(tank() - C.fuel, 2 * dt);
      C.fuel += l; api.earn(-l * ECON.DIESEL, true, 'diesel'); S.fillMsg += l;
      if (C.fuel >= tank() - 0.01) { toast(`⛽ ${T('Full tank!', 'Puno na ang tangke!')} ${S.fillMsg.toFixed(1)} L × ₱${ECON.DIESEL} = ${peso(-S.fillMsg * ECON.DIESEL)}`, 'minor'); S.fillMsg = 0; save(); }
    } else if (S.fillMsg && !st) S.fillMsg = 0;
    // a barker calls the route when you stop at a loading zone
    const z = W.zones.find(q => Math.hypot(q.lane.x - P.x, q.lane.z - P.z) < 10);
    if (z && Math.abs(P.v) < 0.6 && S.barked !== z) { S.barked = z; if (cityRandom() < 0.5) { const sg = W.ROUTES[C.route].sign; speak(`${sg}! ${sg}! Sakay na!`); toast(T(`🗣️ Barker: “${sg}! ${sg}! Hop on!”`, `🗣️ Barker: “${sg}! ${sg}! Sakay na!”`), 'minor'); } }
    if (!z) S.barked = null;
    if (C.fuel < tank() * 0.25 && !S.lowWarned) { S.lowWarned = true; toast(T('⛽ Diesel is low! Stop under the red <b>gas station</b> (GASOLINAHAN) on your route to fill up.', '⛽ Paubos na ang krudo! Huminto sa ilalim ng pulang <b>GASOLINAHAN</b> sa ruta mo para magpakarga.'), 'bad'); }
    if (C.fuel > tank() * 0.5) S.lowWarned = false;
    $('#fuel i').style.width = (C.fuel / tank() * 100) + '%';
    $('#fuel').classList.toggle('low', C.fuel < tank() * 0.2);
    if (days && C.mode !== 'sandbox') days.update(dt);
  }
  const noFuel = () => S.on && C.fuel <= 0;
  // how attractive your jeepney is to passengers (0..5 stars): more people wait for you, and some let a rival pass
  const appeal = () => Math.min(5, (C.paint > 0 ? 1 : 0) + (C.owned.leds ? 1 : 0) + (C.owned.long ? 1 : 0) + (radio.on ? 1 : 0) + (api.konduktor.hired() ? 0.5 : 0) + (C.owned.horn ? 0.5 : 0));
  const stars = a => '★'.repeat(Math.floor(a)) + (a % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(a));
  npc.setAppeal(appeal);

  // A side and rear elevation, drawn only in the garage. The design swatches
  // reuse the same paint and canvas artwork as the vehicle in the street.
  const trial = new Set();
  const cleanSign = v => v.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 28);
  const upgrade = id => UPGRADES.find(u => u.id === id);
  function drawPreview() {
    const canvas = $('#g-preview'), g = canvas.getContext('2d');
    if (!g) return;
    const d = FULL && !trial.has('paint') && C.design ? DESIGNS[C.design] : null;
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    const paint = hex(d ? d.body : PAINTS[(C.paint + Number(trial.has('paint'))) % PAINTS.length]);
    const long = C.owned.long || trial.has('long'), lit = C.owned.leds || trial.has('leds');
    const side = cleanSign($('#g-sign-side').value) || 'BAYAN · PALENGKE';
    const back = cleanSign($('#g-sign-back').value) || 'GOD KNOWS HUDAS NOT PAY';
    const route = W.ROUTES[C.route].sign;
    canvas.setAttribute('aria-label', [route,side,back,long ? 14 : 10,T('seats','upuan'),lit ? upgrade('leds').name : ''].join(' '));
    const navy = '#102b43', ink = '#101f2d', gold = '#ffce4a', white = '#fff9df', steel = '#b3cbd5';
    const rect = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    const disk = (x,y,r,c) => { g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill(); };
    function poly(c,...pts) {
      g.fillStyle=c; g.beginPath();
      for (let i=0;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]);
      g.closePath(); g.fill();
    }
    function text(s,x,y,w,size,c) {
      g.font = '900 ' + size + 'px system-ui,sans-serif'; g.textAlign = 'center';
      g.fillStyle = c; g.fillText(s,x,y,w);
    }
    function gradient(y,h,...colors) {
      const fill=g.createLinearGradient(0,y,0,y+h);
      colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
      return fill;
    }
    g.setTransform(2,0,0,2,0,0);
    rect(0,0,550,188,gradient(0,145,'#3386a8','#93dcd2','#ffe49a'));
    disk(91,57,40,'#fff1b6');
    poly('#64aaa8',0,81,60,55,122,83,260,19,356,64,480,26,550,48,550,155,0,155);
    for (let i=0;i<22;i++) {
      const y=77+(i*37%33);
      rect(i*26,y,25,76,'#31747e');
      rect(i*26+3,y+4,12,4,'#72b4ae');
    }
    for (const [x,y,s] of [[21,47,1],[384,65,.75],[528,33,.8]]) {
      g.save(); g.translate(x,y); g.scale(s,s);
      poly('#205562',-3,105,-2,20,0,0,4,57,5,105);
      for (const a of [-.98,-.2,.5,1.2,2.6,3.22,3.94]) {
        g.save(); g.rotate(a); poly('#205562',0,0,13,-7,26,-5,39,6,21,0,20,4,13,0,8,4); g.restore();
      }
      g.restore();
    }
    rect(0,140,550,48,'#274859'); rect(0,143,550,2,'#97bbc1');
    for (let i=0;i<6;i++) rect(i*100-22,177,63,3,'#eece73');
    const chrome=gradient(91,52,white,steel,'#5c8296',white,'#688c9e');
    const tyre = (x,y) => {
      for (const [r,c] of [[23,ink],[17,navy],[14,white],[12,steel],[9,'#4e6d7d'],[6,white],[3,navy]]) disk(x,y,r,c);
      for (let i=0;i<6;i++) disk(x+7*Math.cos(i*1.047),y+7*Math.sin(i*1.047),1,navy);
    };
    function lamps(x,y,n) {
      if (!lit) return;
      for (let i=0;i<n;i++) {
        const c=hex(ledMats[i%ledMats.length].color.getHex());
        g.shadowColor=c; g.shadowBlur=10; disk(x+i*14,y,4,c); g.shadowBlur=0; disk(x+i*14,y,1.6,white);
      }
    }
    // Side view, with a longer passenger cabin for the 14-seat upgrade.
    const end=long?372:337, rear=end-62;
    g.save(); g.translate(long?0:15,0);
    rect(20,157,end-10,8,'#152c39');
    poly(ink,18,142,18,98,30,91,79,88,97,49,end,49,end,140);
    poly(paint,22,138,22,100,33,95,83,92,100,52,end-3,52,end-3,138);
    rect(93,42,end-85,14,navy); rect(95,43,end-90,6,paint); rect(90,50,end-79,3,white);
    rect(113,23,126,20,navy); rect(116,25,120,16,gold); text(route,176,38,111,14,ink);
    lamps(103,51,long?19:17);
    poly(navy,88,93,103,58,147,58,147,93);
    poly('#83babd',95,89,106,62,124,62,115,89);
    rect(129,62,15,27,'#407781');
    const windows=long?7:6;
    for (let i=0;i<windows;i++) {
      const x=155+i*30;
      rect(x,59,27,32,navy);rect(x+2,61,23,13,'#41697a');
      poly('#789eaa',x+3,61,x+14,61,x+4,75);
      rect(x+1,81,25,2,steel);rect(x-3,56,2,73,steel);
    }
    rect(24,102,52,4,white);rect(31,113,end-37,4,gold);rect(28,127,end-32,13,chrome);
    rect(151,94,end-156,19,white);text(side,(end+146)/2,109,end-166,15,navy);
    if (d?.art) g.drawImage(artTex(d.art).map.image,151,114,end-156,14);
    rect(91,96,56,29,navy);rect(94,98,51,25,paint);rect(127,103,12,3,white);
    rect(15,100,8,30,chrome);rect(17,101,8,10,gold);rect(12,132,40,10,chrome);
    rect(end-9,103,7,17,'#ef472b');rect(end-4,138,14,5,steel);
    for (const x of [70,rear]) { disk(x,142,27,steel); tyre(x,144); }
    g.restore();
    // Rear view and signboard.
    rect(405,157,125,8,'#152c39');
    for (const x of [414,500]) rect(x,137,19,25,ink);
    rect(403,45,128,103,navy);rect(406,48,122,95,paint);
    rect(400,46,134,5,white);rect(400,53,134,3,navy);lamps(411,49,9);
    rect(409,59,116,28,white);
    const words=back.split(' ');
    let mid=1;
    for (let k=2;k<words.length;k++) if (Math.abs(words.slice(0,k).join(' ').length-back.length/2)<Math.abs(words.slice(0,mid).join(' ').length-back.length/2)) mid=k;
    if (back.length>13 && words.length>1) {
      text(words.slice(0,mid).join(' '),467,71,111,12,navy);
      text(words.slice(mid).join(' '),467,83,111,12,navy);
    } else text(back,467,78,110,14,navy);
    rect(428,90,78,53,chrome);rect(432,91,70,49,navy);
    for (const x of [435,484]) { rect(x,114,15,7,'#e69550');rect(x,94,15,12,'#54959a'); }
    for (const x of [413,514]) { rect(x-2,100,13,27,ink);disk(x+4,107,5,'#fa4637');disk(x+4,120,5,gold); }
    rect(398,139,138,8,chrome);rect(445,145,45,10,gold);text('JC • 2026',467,153,42,8,ink);
  }
  function previewOptions() {
    for (const id of ['paint','leds','long']) {
      const u=upgrade(id), button=$('#try-'+id), own=C.owned[id] && !u.repeat;
      if (own) trial.delete(id);
      button.disabled=!!own;
      button.setAttribute('aria-pressed',String(!!own || trial.has(id)));
      const name=id==='paint'?T('Next paint','Pintura'):id==='long'?T('14 seats','14 upuan'):T('Lights','Ilaw');
      button.textContent=name+' '+(own?'✓':peso(u.cost));
    }
    $('#g-trial').textContent = trial.size
      ? T('Preview only. Buy upgrades in the garage below.', 'Silip lang. Bilhin sa garahe sa ibaba.')
      : T('Tap to preview for free. Signwriting is free.', 'Pindutin para makita. Libre ang karatula.');
    drawPreview();
  }
  for (const id of ['paint','leds','long']) $('#try-'+id).addEventListener('click',()=>{
    if (!trial.delete(id)) trial.add(id);
    previewOptions();
  });
  for (const id of ['#g-sign-side','#g-sign-back']) $(id).addEventListener('input',drawPreview);

  function showProgress(m) {
    const owner = C.owned.own, count = FULL ? C.fleet : Number(!!C.owned.second);
    const role = !owner ? T('Boundary driver','Drayber sa boundary')
      : !count ? T('Jeepney owner','May-ari ng jeep') : T('Independent operator','Sariling operator');
    const next = !owner ? upgrade('own') : !count ? upgrade('second') : null;
    const cost = next ? next.cost : FULL && count < ECON.FLEET_MAX ? fleetCost() : 0;
    const label = next ? next.name : cost ? T('Grow the fleet','Dagdagan ang mga jeep') : T('Fleet complete','Kumpleto na');
    const need = Math.max(0,Math.ceil(cost-m)), pct = cost ? Math.min(100,Math.max(0,100*m/cost)) : 100;
    const benefit = !owner
      ? T(`Keep the ${peso(boundary())} boundary each shift once you own the jeep.`,`Kapag sa iyo na ang jeep, sa iyo na ang ${peso(boundary())} na boundary.`)
      : count ? T(`No boundary · ${count} extra jeep(s) · up to ${peso(fleetNet())}/shift`,`Walang boundary · ${count} dagdag na jeep · hanggang ${peso(fleetNet())} bawat pasada`)
      : T(`No boundary. A second jeep earns up to ${peso(ECON.SECOND_JEEP_NET)}/shift.`,`Walang boundary. Hanggang ${peso(ECON.SECOND_JEEP_NET)} ang kita ng isa pang jeep bawat pasada.`);
    const status = !cost ? '✓' : need ? T(`${peso(need)} to go`,`Kulang ng ${peso(need)}`) : T('Ready to buy','Puwede nang bilhin');
    $('#g-career').innerHTML = C.mode === 'sandbox'
      ? `<strong>Sandbox</strong> · ${T('Practice freely. No boundary or career changes.','Magsanay nang libre. Walang boundary o pagbabago sa ipon.')}`
      : `<div><strong>${role}</strong><b>${status}</b></div><div class="track"><i style="width:${pct}%"></i></div>
         <strong>${label}${cost ? ' · '+peso(cost) : ''}</strong><small>${benefit}</small>`;
  }

  function routeNote(R,k) {
    if (R.practice) return '<small>' + (R.LEN/1000).toFixed(2) + ' km · ' + T('4 tight turns · Cayco, Loyola and Tolentino','4 masisikip na liko · Cayco, Loyola at Tolentino') + '</small>';
    const notes = [
      T('España · UST and Morayta','España · UST at Morayta'),
      T('Longer loop · LRT-2 viaduct','Mas mahabang ikot · LRT-2'),
      T('Fewer stops per km · longer rides','Mas malayo ang pagitan ng hintuan'),
      T('No rivals · longest run, more fuel','Walang karibal · pinakamalayo, mas maraming krudo')
    ];
    return `<small>${(R.LEN/1000).toFixed(2)} km · ${R.zones.length} ${T('stops','hintuan')}<br>${notes[k]}</small>`;
  }


  // ---------- garage ----------
  function renderGarage() {
    const sg = C.signs || {}, si = $('#g-sign-side'), bi = $('#g-sign-back');
    if (document.activeElement !== si) si.value = sg.side || ''; if (document.activeElement !== bi) bi.value = sg.back || '';
    const m = api.money();
    const first = !C.tut && C.day === 1, intro = $('#first-run');
    intro.hidden = !first;
    $('#garage .tag').hidden = !first;
    showProgress(m);
    previewOptions();
    $('#g-goals').hidden = $('#g-event').hidden = C.mode === 'sandbox';
    if (first) {
      intro.firstElementChild.textContent = W.ROUTES[C.route].name;
      intro.lastElementChild.textContent = T('Stop at the blue sign for your first passenger.', 'Huminto sa asul na karatula para sa unang pasahero.');
    }
    // Keep the same button and keyboard shortcut for both garage layouts.
    const anchor = first ? $('#g-boundary') : $('#g-reset');
    if ($('#start').nextElementSibling !== anchor) anchor.before($('#start'));
    $('#g-day').textContent = `${T('Day', 'Araw')} ${C.day}`; $('#g-lang').textContent = T('🌐 Filipino', '🌐 English');
    $('#g-money').textContent = peso(m) + (m < 0 ? T(' (debt)', ' (utang)') : '');
    $('#g-money').classList.toggle('neg', m < 0);
    $('#g-appeal').textContent = `${stars(appeal())}  ` + T('Passengers pick nicer jeepneys: paint, lights, a long body, the radio and a conductor all help.', 'Mas pinipili ng pasahero ang magandang jeep: pintura, ilaw, mahabang katawan, radyo at konduktor.');
    if (days) {
      const ev = days.EVENTS[days.eventFor(C.day)];
      $('#g-event').innerHTML = ev ? `${T('Today', 'Ngayon')}: ${ev.icon} <b>${ev.name}</b>: ${ev.text}` : T('Today: a normal day.', 'Ngayon: karaniwang araw.');
      if (C.service) {
        const { score, regulars } = C.service;
        $('#g-event').innerHTML += `<br><b>${T('Service', 'Serbisyo')} ${score}/100</b> · ${T('Regulars', 'Mga suki')} ${regulars.length}`;
      }
      $('#g-ach').innerHTML = days.renderAch();
      $('#g-goals').innerHTML = days.forecast();
    }
    const mins = ECON.SHIFT / 60, night = C.mode === 'night';
    const hrs = night ? '9 PM – 5 AM' : '5 AM – 9 PM';
    const boundaryLabel = boundary() ? ' · Boundary ' + peso(boundary()) : T(' · No boundary',' · Walang boundary');
    $('#g-boundary').textContent = W.ROUTES[C.route].name +
      (C.mode === 'sandbox' ? ' · Sandbox' : ` · ${hrs} · ${mins} min${boundaryLabel}`);
    $('#g-fuel').textContent = `${C.fuel.toFixed(1)} / ${tank()} L`;
    const need = tank() - C.fuel, cost = Math.ceil(need * ECON.DIESEL);
    const part = Math.floor(Math.max(0, m) / ECON.DIESEL * 10) / 10;   // not enough money for a full tank: buy what you can
    $('#g-fill').disabled = need < 0.05 || (m < cost && part < 0.1); $('#g-fill').textContent = need < 0.05 ? T('Full', 'Puno') : m >= cost ? `${T('Fill up', 'Magpakarga')} ${peso(cost)}` : part < 0.1 ? T('Not enough money', 'Kulang ang pera') : `${T('Buy', 'Bumili ng')} ${part.toFixed(1)} L ${peso(Math.ceil(part * ECON.DIESEL))}`;
    $('#g-routes').innerHTML = W.ROUTES.map((R, k) => R.full && !FULL ? `<button disabled class="locked">${R.name}<small>${T('🔒 Full version', '🔒 Buong bersyon')}</small></button>`
      : `<button data-route="${k}" class="${C.route === k ? 'sel' : ''}">${R.name}<small>${(R.practice || C.routes[k]) ? (C.route === k ? T('✓ driving this', '✓ ito ang pasada mo') : R.practice ? T('Free · Challenge','Libre · Hamon') : T('tap to drive', 'pindutin para ipasada')) : `${T('franchise', 'prangkisa')} ${peso(R.cost)}`}${R.fareK > 1 ? T(' · fares ×', ' · pamasahe ×') + R.fareK : ''}</small>${routeNote(R,k)}</button>`).join('');
    $('#g-modes').innerHTML = MODES.map(m => m.full && !FULL ? `<button disabled class="locked">${m.icon} ${m.name}<small>${T('🔒 Full version', '🔒 Buong bersyon')}</small></button>`
      : `<button data-mode="${m.id}" class="${C.mode === m.id ? 'sel' : ''}" ${m.id !== 'day' && !C.tut ? 'disabled' : ''}>${m.icon} ${m.name}<small>${m.desc}</small></button>`).join('');
    $('#g-designs-wrap').hidden = !FULL;
    if (FULL) $('#g-designs').innerHTML = DESIGNS.map((d, k) => `<button data-design="${k}" class="${(C.design || 0) === k ? 'sel' : ''}">${d.name}<small>${k ? T('free · tap to use', 'libre · pindutin para gamitin') : T('your paint colour', 'kulay ng pintura mo')}</small></button>`).join('');
    $('#g-full').hidden = FULL; $('#g-thanks').hidden = !FULL; $('#g-backup').hidden = !FULL;
    const k = api.konduktor;
    $('#g-upgrades').innerHTML = [
      `<button data-kond class="${k.hired() ? 'own' : ''}"><span>👤</span><b>${T('Conductor', 'Konduktor')}</b><small>${k.hired() ? T(`Hired · ₱${k.KOND.wage}/min · tap to let go`, `Nakaupa · ₱${k.KOND.wage}/min · pindutin para paalisin`) : T(`Gives the change for you. ${peso(k.KOND.cost)}, then ₱${k.KOND.wage}/min`, `Siya ang magsusukli para sa iyo. ${peso(k.KOND.cost)}, tapos ₱${k.KOND.wage}/min`)}</small></button>`,
      ...(FULL ? [`<button data-up="fleet" ${C.fleet >= ECON.FLEET_MAX || m < fleetCost() ? 'disabled' : ''}><span>🚐</span><b>Fleet: ${C.fleet}/${ECON.FLEET_MAX} jeep</b><small>${C.fleet >= ECON.FLEET_MAX ? T('✓ Full fleet', '✓ Puno na ang fleet') : T(`Add a jeepney + driver: up to ₱${ECON.SECOND_JEEP_NET} per shift. `, `Magdagdag ng jeep + drayber: hanggang ₱${ECON.SECOND_JEEP_NET} bawat pasada. `) + peso(fleetCost())}</small></button>`] : []),
      ...UPGRADES.filter(u => !(FULL && u.id === 'second')).map(u => {
        const own = C.owned[u.id] && !u.repeat;
        const note = own ? T('✓ Owned','✓ Nabili na') : peso(u.cost) +
          (m < u.cost ? T(` · Need ${peso(Math.ceil(u.cost-m))} more`,` · Kulang ng ${peso(Math.ceil(u.cost-m))}`) : '');
        return `<button data-up="${u.id}" class="${own ? 'own' : ''}" ${own || m < u.cost ? 'disabled' : ''}><span>${u.icon}</span><b>${u.name}</b><small>${u.desc}<br><strong>${note}</strong></small></button>`;
      }),
    ].join('');
    $('#g-fleet-rule').textContent = T('For full fleet pay, finish the shift and drop off 10 riders. Shorter trips pay less.',
      'Tapusin ang pasada at magbaba ng 10 pasahero para sa buong kita ng mga jeep. Mas kaunti ang kita sa maikling biyahe.');
  }
  const fleetCost = () => ECON.FLEET_COST * (C.fleet + 1);
  function buy(id) {
    if (id === 'fleet') {
      if (!FULL || C.fleet >= ECON.FLEET_MAX || api.money() < fleetCost()) return;
      api.earn(-fleetCost()); C.fleet++; C.owned.second = true; sfx.kaching(); days?.checkAch(); save(); renderGarage(); return;
    }
    const u = UPGRADES.find(q => q.id === id); if (!u || api.money() < u.cost || (C.owned[id] && !u.repeat)) return;
    api.earn(-u.cost); C.owned[id] = true; if (id === 'paint') { C.paint++; C.design = 0; } if (id === 'second') C.fleet = Math.max(1, C.fleet);
    trial.delete(id); sfx.kaching(); applyLooks(); days?.checkAch(); save(); renderGarage();
  }
  function openGarage() { trial.clear(); $('#summary').hidden = true; renderGarage(); applyLooks(); $('#garage').hidden = false; $('#garage .panel').scrollTop = 0; dispatchEvent(new Event('citygarage')); }
  $('#g-upgrades').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.up) buy(b.dataset.up);   // includes 'fleet'
    if ('kond' in b.dataset) { api.konduktor.hireOrFire(); renderGarage(); }
  });
  $('#g-routes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.route, R = W.ROUTES[k];
    if (!R || (R.full && !FULL)) return;
    if (!R.practice && !C.routes[k]) { if (api.money() < R.cost) { toast(T(`Not enough money: the ${R.name} franchise costs ${peso(R.cost)}.`, `Kulang ang pera: ${peso(R.cost)} ang prangkisa ng ${R.name}.`), 'bad'); return; } api.earn(-R.cost); C.routes[k] = true; sfx.kaching(); }
    C.route = k; if (!R.practice) careerRoute = k; days?.checkAch(); save(); applyLooks(); renderGarage();
  });
  $('#g-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !MODES.some(m => m.id === b.dataset.mode && (!m.full || (FULL && C.tut)))) return; C.mode = b.dataset.mode; save(); renderGarage(); });
  $('#g-designs').addEventListener('click', e => { const b = e.target.closest('button'); if (!FULL || !b || !b.dataset.design || !DESIGNS[+b.dataset.design]) return; trial.delete('paint'); C.design = +b.dataset.design; save(); applyLooks(); renderGarage(); });
  // full edition: back up the save to a file, and load it again (the game also saves by itself in this browser)
  $('#g-export').addEventListener('click', () => {
    if (!FULL || sandbox) return;
    store.download(store.backup(snapshot()), 'jeepney-city-day' + C.day + '.json');
  });
  const NSLOTS = 3;
  const readSlots = () => store.data.slots;
  function renderSlots() {
    const sl = readSlots();
    $('#slot-list').innerHTML = Array.from({ length: NSLOTS }, (_, i) => {
      const s = sl[i + 1], c = s && JSON.parse(s.career);
      return `<div class="slot"><b>Slot ${i + 1}</b><span>${s ? `${T('Day', 'Araw')} ${c.day} · ${peso(JSON.parse(s.play || '{}').money || 0)} · ${new Date(s.at).toLocaleString()}` : T('empty', 'walang laman')}</span>
        <button data-save="${i + 1}" class="small">${T('Save here', 'I-save dito')}</button><button data-load="${i + 1}" class="small go" ${s ? '' : 'disabled'}>${T('Load', 'I-load')}</button></div>`;
    }).join('');
  }
  function saveSlot(n) {
    if (!FULL || sandbox || ![1,2,3].includes(n)) return;
    const next = snapshot();
    const slot = { career: JSON.stringify(next.career), play: JSON.stringify(next.play), at: Date.now() };
    if (!store.commit({...next, slots: {...next.slots, [n]: slot}})) return;
    sfx.coin(); toast(T(`💾 Saved to slot ${n}.`, `💾 Na-save sa slot ${n}.`), 'good'); renderSlots();
  }
  function loadSlot(n) {
    if (!FULL || sandbox || ![1,2,3].includes(n)) return;
    const slot = readSlots()[n];
    if (slot && store.commit({...store.data, career: JSON.parse(slot.career), play: JSON.parse(slot.play)})) location.reload();
  }
  const openSlots = () => { if (!FULL || sandbox) return; renderSlots(); $('#slots').hidden = false; };
  $('#slot-list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.save) saveSlot(+b.dataset.save); if (b.dataset.load) loadSlot(+b.dataset.load); });
  $('#g-slots').addEventListener('click', openSlots);
  $('#p-slots').addEventListener('click', openSlots);
  $('#slots-close').addEventListener('click', () => { $('#slots').hidden = true; });
  $('#p-slots').hidden = !FULL;
  $('#g-import').addEventListener('change', e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!FULL || sandbox || !f) return;
    if (f.size > 262144) return store.warn('import');
    f.text().then(text => {
      if (!sandbox && (!S.on || !$('#pausemenu').hidden) && store.importFile(text)) location.reload();
    }).catch(() => store.warn('import'));
  });
  // language switch: English <-> Filipino, remembered in this browser
  $('#g-lang').addEventListener('click', () => {
    window.LANG = window.LANG === 'fil' ? 'en' : 'fil'; store.preference({lang: window.LANG});
    window.applyLang(); dispatchEvent(new Event('langchange')); renderGarage(); sfx.coin();
  });
  // signwriting: free text, painted onto canvases (never put into the page as HTML)
  $('#g-sign-save').addEventListener('click', () => {
    C.signs = { side: cleanSign($('#g-sign-side').value), back: cleanSign($('#g-sign-back').value) }; save(); applyLooks(); sfx.coin(); renderGarage();
  });
  for (const id of ['#g-sign-side', '#g-sign-back']) $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('#g-sign-save').click(); });   // typing must not drive the jeep
  $('#g-fill').addEventListener('click', () => {
    const need = tank() - C.fuel, L = Math.min(need, Math.floor(Math.max(0, api.money()) / ECON.DIESEL * 10) / 10), cost = Math.ceil(L * ECON.DIESEL);
    if (L < 0.1) return; api.earn(-cost); C.fuel = L >= need ? tank() : C.fuel + L; save(); sfx.coin(); renderGarage();
  });
  $('#start').addEventListener('click', () => { if (!S.on && CityBoot.ready) startShift(); });
  $('#sum-next').addEventListener('click', openGarage);
  $('#radio').addEventListener('click', () => { sfx.init(); $('#radio').classList.toggle('on', radio.toggle()); });

  // refreshed (or closed the tab) in the middle of a shift: that day starts over from the morning's savings
  if (C.dayStart) {
    api.setMoney(C.dayStart.money); C.fuel = C.dayStart.fuel; api.hiredNow(C.dayStart.hired); delete C.dayStart; save();
    setTimeout(() => toast(T(`↩️ Day ${C.day} starts over: the shift wasn't finished.`, `↩️ Uulitin ang Araw ${C.day}: hindi natapos ang biyahe.`)), 300);
  }
  // New game: two taps (no browser dialog), then everything is erased
  let resetArm = 0;
  $('#g-reset').addEventListener('click', () => {
    if (Date.now() - resetArm > 4000) { resetArm = Date.now(); $('#g-reset').textContent = T('Sure? Tap again to erase all progress', 'Sigurado? Pindutin ulit para burahin lahat'); setTimeout(() => { $('#g-reset').textContent = T('🔄 New game', '🔄 Bagong laro'); }, 4000); return; }
    if (!S.on && store.reset()) location.reload();
  });
  W.setRoute(C.route); rules.showRoute(C.route); pax.setRoute(); applyLooks(); renderGarage(); light(9);
  return { saveSlot, loadSlot, readSlots, openSlots, FULL, MODES, DESIGNS, fareK, fleetNet, fleetPay, fleetCost, appeal, S, C, ECON, KOND: api.konduktor.KOND, UPGRADES, update, onEarn, noFuel, startShift, endShift, openGarage, renderGarage, buy, stations, hour, tank, boundary, radio, speak, applyLooks,
    musicalHorn: () => !!C.owned.horn, tipBonus: () => (C.owned.leds && hour() >= 18 ? 1 : 0) + (days ? days.tipK() : 0), save, setDays: d => { days = d; renderGarage(); } };
};

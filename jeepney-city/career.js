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
    { id: 'second', get name() { return T('Second jeepney + driver', 'Pangalawang jeep + drayber'); }, icon: '👨‍✈️', cost: 2500, get desc() { return T(`Your driver hands you ₱${ECON.SECOND_JEEP_NET} after every shift.`, `Iaabot sa iyo ng drayber mo ang ₱${ECON.SECOND_JEEP_NET} pagkatapos ng bawat biyahe.`); } },
    { id: 'own', get name() { return T('Buy your jeepney', 'Bilhin ang jeep mo'); }, icon: '🔑', cost: 4000, get desc() { return T('It\'s yours: no more boundary to Boss Ramon.', 'Iyo na ito: wala nang boundary kay Boss Ramon.'); } },
  ];
  const PAINTS = [0xd84a3a, 0xffd54f, 0x4fc3f7, 0xef5350, 0x81c784, 0xba68c8, 0xff8a65];

  // ---------- saved career ----------
  const KEY = 'jeepcity-career-v1';
  const C = Object.assign({ day: 1, fuel: 6, owned: {}, paint: 0, routes: [true, false, false], route: 0, mode: 'day', design: 0, fleet: 0 },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  if (C.owned.second && !C.fleet) C.fleet = 1;   // older saves: the second jeepney is the first fleet jeep
  if (!FULL) { if (MODES.find(m => m.id === C.mode).full) C.mode = 'day'; if (W.ROUTES[C.route].full) C.route = 0; }   // a full-edition save opened in the free build
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { /* private mode */ } };
  const tank = () => (C.owned.tank ? ECON.BIG_TANK : ECON.TANK);
  const boundary = () => (C.owned.own || C.mode === 'sandbox' ? 0 : ECON.BOUNDARY + (C.owned.long ? ECON.LONG_BOUNDARY : 0));
  const fleetNet = () => (C.mode === 'sandbox' ? 0 : C.fleet * ECON.SECOND_JEEP_NET);
  const fareK = () => (W.ROUTES[C.route].fareK || 1) * (C.mode === 'night' ? ECON.NIGHT.fareK : 1);

  // ---------- shift state ----------
  const S = { on: false, t: 0, freeze: false, income: 0, spent: 0, lastTrip: false, rush: false, empty: 0, fillMsg: 0, barked: null };
  const H0 = () => (C.mode === 'night' ? ECON.NIGHT.START_H : ECON.START_H), H1 = () => (C.mode === 'night' ? ECON.NIGHT.END_H : ECON.END_H);
  const hour = () => (C.mode === 'sandbox' ? 10 : H0() + (H1() - H0()) * Math.min(1, S.t / ECON.SHIFT));   // night hours run past 24
  const clockText = h => { h %= 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10, ap = hh >= 12 ? 'PM' : 'AM'; return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${ap}`; };
  const isRush = h => C.mode === 'day' && ((h >= 6 && h < 9) || (h >= 17 && h < 19));
  function onEarn(x) { if (!S.on) return; if (x > 0) S.income += x; else S.spent -= x; }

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
  // pre-recorded lines (assets/voice.js) play through Web Audio; anything else falls back to the device's own voice
  const clips = {}; let talking = 0;
  const speak = text => {
    if (sfx.muted() || navigator.webdriver) return;
    const ac = sfx.ctx(), url = window.VOICE && window.VOICE[text];
    if (ac && url) {
      if (ac.currentTime < talking) return;   // one voice at a time
      const play = buf => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = 0.95 + Math.random() * 0.2; g.gain.value = 0.9; sfx.duck(0.5, buf.duration + 0.3);
        s.connect(g); g.connect(sfx.bus('sfx') || ac.destination); s.start(); talking = ac.currentTime + buf.duration / s.playbackRate.value; };
      if (clips[text]) play(clips[text]);
      else { const bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);   // no fetch: works from file:// too
        ac.decodeAudioData(u8.buffer).then(buf => { clips[text] = buf; play(buf); }).catch(() => {}); }
      return;
    }
    if (!window.speechSynthesis) return;
    if (speechSynthesis.speaking) return;   // never queue up a backlog of voices
    const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => /fil|tl/i.test(v.lang)) || vs.find(v => /en-PH/i.test(v.lang)) || null;
    u.rate = 1.05; u.pitch = 1 + Math.random() * 0.3; u.volume = 0.8;
    speechSynthesis.speak(u);
  };

  // ---------- the shift ----------
  function startShift() {
    C.route = Math.min(C.route, W.ROUTES.length - 1); W.setRoute(C.route); rules.showRoute(C.route); pax.setRoute(); api.resetToStart(); npc.resetRivals();
    C.dayStart = { money: api.money(), fuel: C.fuel, hired: api.hiredNow() };   // a refresh mid-shift goes back to this
    Object.assign(S, { on: true, t: 0, served0: pax.S.served, income: 0, spent: 0, lastTrip: false, rush: false, empty: 0, barked: null });
    applyLooks(); save();
    $('#garage').hidden = true; $('#summary').hidden = true;
    api.begin();
    if (C.mode === 'sandbox') { S.busyK = 1; toast(`🏖️ <b>Sandbox:</b> ${W.ROUTES[C.route].name}. ` + T('Drive as long as you like. ⏸ then <b>Go home</b> to finish.', 'Magmaneho hangga\'t gusto mo. ⏸ tapos <b>Uwi na</b> para tapusin.')); return; }
    const ev = days ? days.start() : null;   // the day's event goes in the same message
    if (C.mode === 'night') S.busyK = (S.busyK || 1) * ECON.NIGHT.busy;
    toast(`${C.mode === 'night' ? '🌙 ' + T('Night', 'Gabi') : '☀️ ' + T('Day', 'Araw')} ${C.day}: ${W.ROUTES[C.route].name}. Boundary <b>${peso(boundary())}</b>. ${T('Drive until', 'Pasada hanggang')} ${C.mode === 'night' ? '5 AM' : '9 PM'} (${Math.round(ECON.SHIFT / 60)} min).${ev ? `<br>${ev.icon} <b>${ev.name}:</b> ${ev.text}` : ''}`);
  }
  function endShift() {
    S.on = false; api.end(); api.clearToasts();
    // passengers still on board get off at the terminal (no fare lost: they paid when they boarded)
    for (const r of [...pax.S.riders]) pax.S.riders.splice(pax.S.riders.indexOf(r), 1);
    pax.S.queue.length = 0; pax.S.cur = null; $('#change').hidden = true;
    if (C.mode === 'sandbox') {   // just for fun: money and diesel go back to how they were
      const fun = S.income - S.spent; api.setMoney(C.dayStart.money); C.fuel = C.dayStart.fuel; delete C.dayStart; save();
      $('#summary .sum-body').innerHTML = `<div><span>${T('Fares and tips (for fun)', 'Pamasahe at tip (laro lang)')}</span><b>${peso(fun)}</b></div><p class="muted">🏖️ ${T('Sandbox: your savings and diesel are unchanged.', 'Sandbox: hindi nagbago ang ipon at krudo mo.')}</p>`;
      $('#summary h2').textContent = T('Sandbox done!', 'Tapos na ang sandbox!'); $('#summary').hidden = false; return;
    }
    const extra = Math.round(fleetNet() * Math.min(1, S.t / ECON.SHIFT, (pax.S.served - (S.served0 || 0)) / 10)), b = boundary();   // the fleet pays in step with your own day: parked or quit early, it pays less
    api.earn(extra - b);
    const goals = days ? days.end() : { html: '', bonus: 0 };
    const net = S.income - S.spent + extra - b + goals.bonus;
    $('#summary .sum-body').innerHTML = goals.html + `
      <div><span>${T('Fares and tips', 'Pamasahe at tip')}</span><b>${peso(S.income)}</b></div>
      <div><span>${T('Diesel, fines, wages, fees', 'Krudo, multa, sweldo, bayarin')}</span><b class="neg">${peso(-S.spent)}</b></div>
      ${extra ? `<div><span>${T('From your fleet', 'Mula sa fleet mo')} (${C.fleet} jeep${C.fleet > 1 ? T('s', '') : ''})</span><b>${peso(extra)}</b></div>` : ''}
      <div><span>${b ? T('Boundary to Boss Ramon', 'Boundary kay Boss Ramon') : T('Boundary (you own the jeep!)', 'Boundary (iyo na ang jeep!)')}</span><b class="neg">${peso(-b)}</b></div>
      <div class="total"><span>${T('Take-home today', 'Iuuwi ngayon')}</span><b class="${net < 0 ? 'neg' : ''}">${peso(net)}</b></div>
      <div class="savings"><span>${T('Savings', 'Ipon')}</span><b class="${api.money() < 0 ? 'neg' : ''}">${peso(api.money())}${api.money() < 0 ? T(' (debt)', ' (utang)') : ''}</b></div>`;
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
        api.earn(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE));
        toast(T(`⛽ <b>Out of diesel!</b> A tricycle brought ${ECON.RESCUE_L} L of diesel: ${peso(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE))}. Find a gas station.`, `⛽ <b>Naubusan ng krudo!</b> May tricycle na nagdala ng ${ECON.RESCUE_L} L na krudo: ${peso(-(ECON.RESCUE_L * ECON.DIESEL + ECON.RESCUE_FEE))}. Hanapin ang GASOLINAHAN.`), 'bad');
      }
    }
    // refuelling: stop at a station; 2 L a second until full
    const st = atStation();
    if (st && Math.abs(P.v) < 0.6 && C.fuel < tank() - 0.01) {
      const l = Math.min(tank() - C.fuel, 2 * dt);
      C.fuel += l; api.earn(-l * ECON.DIESEL, true); S.fillMsg += l;
      if (C.fuel >= tank() - 0.01) { toast(`⛽ ${T('Full tank!', 'Puno na ang tangke!')} ${S.fillMsg.toFixed(1)} L × ₱${ECON.DIESEL} = ${peso(-S.fillMsg * ECON.DIESEL)}`, 'minor'); S.fillMsg = 0; save(); }
    } else if (S.fillMsg && !st) S.fillMsg = 0;
    // a barker calls the route when you stop at a loading zone
    const z = W.zones.find(q => Math.hypot(q.lane.x - P.x, q.lane.z - P.z) < 10);
    if (z && Math.abs(P.v) < 0.6 && S.barked !== z) { S.barked = z; if (Math.random() < 0.5) { const sg = W.ROUTES[C.route].sign; speak(`${sg}! ${sg}! Sakay na!`); toast(T(`🗣️ Barker: “${sg}! ${sg}! Hop on!”`, `🗣️ Barker: “${sg}! ${sg}! Sakay na!”`), 'minor'); } }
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

  // ---------- garage ----------
  function renderGarage() {
    const sg = C.signs || {}, si = $('#g-sign-side'), bi = $('#g-sign-back');
    if (document.activeElement !== si) si.value = sg.side || ''; if (document.activeElement !== bi) bi.value = sg.back || '';
    const m = api.money();
    $('#g-day').textContent = `${T('Day', 'Araw')} ${C.day}`; $('#g-lang').textContent = T('🌐 Filipino', '🌐 English');
    $('#g-money').textContent = peso(m) + (m < 0 ? T(' (debt)', ' (utang)') : '');
    $('#g-money').classList.toggle('neg', m < 0);
    $('#g-appeal').textContent = `${stars(appeal())}  ` + T('Passengers pick nicer jeepneys: paint, lights, a long body, the radio and a conductor all help.', 'Mas pinipili ng pasahero ang magandang jeep: pintura, ilaw, mahabang katawan, radyo at konduktor.');
    if (days) {
      const ev = days.EVENTS[days.eventFor(C.day)];
      $('#g-event').innerHTML = ev ? `${T('Today', 'Ngayon')}: ${ev.icon} <b>${ev.name}</b>: ${ev.text}` : T('Today: a normal day.', 'Ngayon: karaniwang araw.');
      $('#g-ach').innerHTML = days.renderAch();
    }
    const mins = Math.round(ECON.SHIFT / 60), perH = Math.round(ECON.SHIFT / (ECON.END_H - ECON.START_H));
    const hrs = C.mode === 'night' ? T('9 PM to 5 AM', '9 PM hanggang 5 AM') : T('5 AM to 9 PM', '5 AM hanggang 9 PM');
    $('#g-boundary').textContent = T(`A shift: ${hrs} = ${mins} real minutes (1 game hour ≈ ${perH} s). `, `Isang biyahe: ${hrs} = ${mins} totoong minuto (1 oras sa laro ≈ ${perH} s). `) + (boundary() ? T('Boundary after the shift: ', 'Boundary pagkatapos ng biyahe: ') + peso(boundary()) : T('You own your jeepney: no boundary!', 'Iyo na ang jeep: walang boundary!'));
    $('#g-fuel').textContent = `${C.fuel.toFixed(1)} / ${tank()} L`;
    const need = tank() - C.fuel, cost = Math.ceil(need * ECON.DIESEL);
    const part = Math.floor(Math.max(0, m) / ECON.DIESEL * 10) / 10;   // not enough money for a full tank: buy what you can
    $('#g-fill').disabled = need < 0.05 || (m < cost && part < 0.1); $('#g-fill').textContent = need < 0.05 ? T('Full', 'Puno') : m >= cost ? `${T('Fill up', 'Magpakarga')} ${peso(cost)}` : part < 0.1 ? T('Not enough money', 'Kulang ang pera') : `${T('Buy', 'Bumili ng')} ${part.toFixed(1)} L ${peso(Math.ceil(part * ECON.DIESEL))}`;
    $('#g-routes').innerHTML = W.ROUTES.map((R, k) => R.full && !FULL ? `<button disabled class="locked">${R.name}<small>${T('🔒 Full version', '🔒 Buong bersyon')}</small></button>`
      : `<button data-route="${k}" class="${C.route === k ? 'sel' : ''}">${R.name}<small>${C.routes[k] ? (C.route === k ? T('✓ driving this', '✓ ito ang pasada mo') : T('tap to drive', 'pindutin para ipasada')) : `${T('franchise', 'prangkisa')} ${peso(R.cost)}`}${R.fareK > 1 ? T(' · fares ×', ' · pamasahe ×') + R.fareK : ''}</small></button>`).join('');
    $('#g-modes').innerHTML = MODES.map(m => m.full && !FULL ? `<button disabled class="locked">${m.icon} ${m.name}<small>${T('🔒 Full version', '🔒 Buong bersyon')}</small></button>`
      : `<button data-mode="${m.id}" class="${C.mode === m.id ? 'sel' : ''}" ${m.id !== 'day' && !C.tut ? 'disabled' : ''}>${m.icon} ${m.name}<small>${m.desc}</small></button>`).join('');
    $('#g-designs-wrap').hidden = !FULL;
    if (FULL) $('#g-designs').innerHTML = DESIGNS.map((d, k) => `<button data-design="${k}" class="${(C.design || 0) === k ? 'sel' : ''}">${d.name}<small>${k ? T('free · tap to use', 'libre · pindutin para gamitin') : T('your paint colour', 'kulay ng pintura mo')}</small></button>`).join('');
    $('#g-full').hidden = FULL; $('#g-thanks').hidden = !FULL; $('#g-backup').hidden = !FULL;
    const k = api.konduktor;
    $('#g-upgrades').innerHTML = [
      `<button data-kond class="${k.hired() ? 'own' : ''}"><span>👤</span><b>${T('Conductor', 'Konduktor')}</b><small>${k.hired() ? T(`Hired · ₱${k.KOND.wage}/min · tap to let go`, `Nakaupa · ₱${k.KOND.wage}/min · pindutin para paalisin`) : T(`Gives the change for you. ${peso(k.KOND.cost)}, then ₱${k.KOND.wage}/min`, `Siya ang magsusukli para sa iyo. ${peso(k.KOND.cost)}, tapos ₱${k.KOND.wage}/min`)}</small></button>`,
      ...(FULL ? [`<button data-up="fleet" ${C.fleet >= ECON.FLEET_MAX || m < fleetCost() ? 'disabled' : ''}><span>🚐</span><b>Fleet: ${C.fleet}/${ECON.FLEET_MAX} jeep</b><small>${C.fleet >= ECON.FLEET_MAX ? T('✓ Full fleet', '✓ Puno na ang fleet') : T(`Add a jeepney + driver: ₱${ECON.SECOND_JEEP_NET} more after every shift. `, `Magdagdag ng jeep + drayber: dagdag ₱${ECON.SECOND_JEEP_NET} bawat biyahe. `) + peso(fleetCost())}</small></button>`] : []),
      ...UPGRADES.filter(u => !(FULL && u.id === 'second')).map(u => {
        const own = C.owned[u.id] && !u.repeat;
        return `<button data-up="${u.id}" class="${own ? 'own' : ''}" ${own || m < u.cost ? 'disabled' : ''}><span>${u.icon}</span><b>${u.name}</b><small>${own ? T('✓ Owned', '✓ Nabili na') : `${u.desc} ${peso(u.cost)}`}</small></button>`;
      }),
    ].join('');
  }
  const fleetCost = () => ECON.FLEET_COST * (C.fleet + 1);
  function buy(id) {
    if (id === 'fleet') {
      if (!FULL || C.fleet >= ECON.FLEET_MAX || api.money() < fleetCost()) return;
      api.earn(-fleetCost()); C.fleet++; C.owned.second = true; sfx.kaching(); save(); renderGarage(); return;
    }
    const u = UPGRADES.find(q => q.id === id); if (!u || api.money() < u.cost || (C.owned[id] && !u.repeat)) return;
    api.earn(-u.cost); C.owned[id] = true; if (id === 'paint') { C.paint++; C.design = 0; } if (id === 'second') C.fleet = Math.max(1, C.fleet);
    sfx.kaching(); applyLooks(); save(); renderGarage();
  }
  function openGarage() { $('#summary').hidden = true; renderGarage(); applyLooks(); $('#garage').hidden = false; }
  $('#g-upgrades').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.up) buy(b.dataset.up);   // includes 'fleet'
    if ('kond' in b.dataset) { api.konduktor.hireOrFire(); renderGarage(); }
  });
  $('#g-routes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.route, R = W.ROUTES[k];
    if (!C.routes[k]) { if (api.money() < R.cost) { toast(T(`Not enough money: the ${R.name} franchise costs ${peso(R.cost)}.`, `Kulang ang pera: ${peso(R.cost)} ang prangkisa ng ${R.name}.`), 'bad'); return; } api.earn(-R.cost); C.routes[k] = true; sfx.kaching(); }
    C.route = k; save(); applyLooks(); renderGarage();
  });
  $('#g-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.mode) return; C.mode = b.dataset.mode; save(); renderGarage(); });
  $('#g-designs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.design) return; C.design = +b.dataset.design; save(); applyLooks(); renderGarage(); });
  // full edition: back up the save to a file, and load it again (the game also saves by itself in this browser)
  $('#g-export').addEventListener('click', () => {
    save(); const data = JSON.stringify({ game: 'jeepney-city', career: C, play: localStorage.getItem(api.saveKey) });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = `jeepney-city-day${C.day}.json`; a.click();
  });
  // save slots (full edition): copies of the live save (career + money/konduktor), kept in this browser
  const SLOTS_KEY = 'jeepcity-slots-v1', NSLOTS = 3;
  const readSlots = () => { try { return JSON.parse(localStorage.getItem(SLOTS_KEY)) || {}; } catch (e) { return {}; } };
  function renderSlots() {
    const sl = readSlots();
    $('#slot-list').innerHTML = Array.from({ length: NSLOTS }, (_, i) => {
      const s = sl[i + 1], c = s && JSON.parse(s.career);
      return `<div class="slot"><b>Slot ${i + 1}</b><span>${s ? `${T('Day', 'Araw')} ${c.day} · ${peso(JSON.parse(s.play || '{}').money || 0)} · ${new Date(s.at).toLocaleString()}` : T('empty', 'walang laman')}</span>
        <button data-save="${i + 1}" class="small">${T('Save here', 'I-save dito')}</button><button data-load="${i + 1}" class="small go" ${s ? '' : 'disabled'}>${T('Load', 'I-load')}</button></div>`;
    }).join('');
  }
  function saveSlot(n) {
    save(); const sl = readSlots();
    sl[n] = { career: localStorage.getItem(KEY), play: localStorage.getItem(api.saveKey), at: Date.now() };
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(sl)); } catch (e) { toast(T('Could not save: browser storage is full or blocked.', 'Hindi ma-save: puno o naka-block ang storage ng browser.'), 'bad'); return; }
    sfx.coin(); toast(T(`💾 Saved to slot ${n}.`, `💾 Na-save sa slot ${n}.`), 'good'); renderSlots();
  }
  function loadSlot(n) {
    const s = readSlots()[n]; if (!s) return;
    localStorage.setItem(KEY, s.career); if (s.play) localStorage.setItem(api.saveKey, s.play); else localStorage.removeItem(api.saveKey);
    location.reload();
  }
  const openSlots = () => { if (!FULL) return; renderSlots(); $('#slots').hidden = false; };
  $('#slot-list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.save) saveSlot(+b.dataset.save); if (b.dataset.load) loadSlot(+b.dataset.load); });
  $('#g-slots').addEventListener('click', openSlots);
  $('#p-slots').addEventListener('click', openSlots);
  $('#slots-close').addEventListener('click', () => { $('#slots').hidden = true; });
  $('#p-slots').hidden = !FULL;
  $('#g-import').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const d = JSON.parse(t); if (d.game !== 'jeepney-city' || !d.career) throw new Error('not a Jeepney City save');
      localStorage.setItem(KEY, JSON.stringify(d.career)); if (d.play) localStorage.setItem(api.saveKey, d.play); location.reload(); })
      .catch(() => toast(T('That file is not a Jeepney City save.', 'Hindi save ng Jeepney City ang file na iyan.'), 'bad'));
  });
  // language switch: English <-> Filipino, remembered in this browser
  $('#g-lang').addEventListener('click', () => {
    window.LANG = window.LANG === 'fil' ? 'en' : 'fil'; try { localStorage.setItem('jeepcity-lang', window.LANG); } catch (e) {}
    window.applyLang(); dispatchEvent(new Event('langchange')); renderGarage(); sfx.coin();
  });
  // signwriting: free text, painted onto canvases (never put into the page as HTML)
  $('#g-sign-save').addEventListener('click', () => {
    const clean = v => v.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 28);
    C.signs = { side: clean($('#g-sign-side').value), back: clean($('#g-sign-back').value) }; save(); applyLooks(); sfx.coin(); renderGarage();
  });
  for (const id of ['#g-sign-side', '#g-sign-back']) $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('#g-sign-save').click(); });   // typing must not drive the jeep
  $('#g-fill').addEventListener('click', () => {
    const need = tank() - C.fuel, L = Math.min(need, Math.floor(Math.max(0, api.money()) / ECON.DIESEL * 10) / 10), cost = Math.ceil(L * ECON.DIESEL);
    if (L < 0.1) return; api.earn(-cost); C.fuel = L >= need ? tank() : C.fuel + L; save(); sfx.coin(); renderGarage();
  });
  $('#start').addEventListener('click', () => { sfx.init(); startShift(); });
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
    try { localStorage.removeItem(KEY); localStorage.removeItem(api.saveKey); } catch (e) { /* private mode */ }
    location.reload();
  });
  W.setRoute(C.route); rules.showRoute(C.route); pax.setRoute(); applyLooks(); renderGarage(); light(9);
  return { setFull: v => { FULL = v; }, saveSlot, loadSlot, readSlots, openSlots, FULL, MODES, DESIGNS, fareK, fleetNet, appeal, S, C, ECON, UPGRADES, update, onEarn, noFuel, startShift, endShift, openGarage, renderGarage, buy, stations, hour, tank, boundary, radio, speak, applyLooks,
    musicalHorn: () => !!C.owned.horn, tipBonus: () => (C.owned.leds && hour() >= 18 ? 1 : 0) + (days ? days.tipK() : 0), save, setDays: d => { days = d; renderGarage(); } };
};

'use strict';
// Safari before iPadOS 16 has no canvas roundRect: without this, drawing stopped partway through every frame (no jeep on older iPads).
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.max(0, Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
(() => {
  // ================= tuning =================
  const SAVE_KEY = 'jeepney-route-rush-save';
  const SHIFT_SECONDS = 150;
  const BASE_SPEED = 250;        // world units / second
  const BASE_ACCEL = 150;
  const BRAKE = 330;
  const STOP_V = 10;             // slower than this counts as stopped
  const PARA_AHEAD = 430;        // a passenger calls "Para po!" this far before their stop
  const DROP_ZONE = 95;          // stop within this distance of their stop
  const BOARD_RANGE = 150;       // waiting passengers within this distance of the jeep's middle will board
  const CHANGE_SECONDS = 12;     // time to hand over change
  const timeoutPenalty = owed => Math.round(5 + owed * 0.1);   // "reklamo" when you never hand over the change
  const RED_LIGHT_FINE = 50;
  const CAPACITY = [10, 13, 16, 20];
  // routes: unlocked by paying a prangkisa (franchise); each has its own riders, fares, lights and boundary
  const ROUTES = {
    barrio:    { name: 'Barrio Loop', icon: '🌾', desc: 'Quiet roads and fewer riders, but a cheap boundary.', base: 180, perDay: 10, fee: 0,   density: 0.9,  fares: [13, 15], lights: [3200, 4300], theme: 'barrio', bill: 0, ride: 1 },
    poblacion: { name: 'Poblacion',   icon: '🏘️', desc: 'Busy town center with a market. More riders.',        base: 225, perDay: 10, fee: 300, density: 1.4,  fares: [14, 19], lights: [1900, 2600], theme: 'town',   bill: 1, ride: 1.1 },
    lungsod:   { name: 'Lungsod',     icon: '🏙️', desc: 'City traffic: lots of lights, long rides, big bills.', base: 280, perDay: 10, fee: 800, density: 1.8,  fares: [16, 24], lights: [1300, 1900], theme: 'city',   bill: 2, ride: 1.3 },
  };
  // road segments you can turn into at a junction
  const SEGMENTS = {
    main:     { name: 'Main road', density: 1, speed: 1, lights: 1 },
    palengke: { name: 'Palengke', side: 'Kaliwa', arrow: '⬅', desc: 'Crowded: lots of riders, slow traffic', density: 1.5, speed: 0.62, lights: 0.5 },
    shortcut: { name: 'Shortcut', side: 'Kanan',  arrow: '➡', desc: 'Fast: few riders, no stoplights',     density: 0.45, speed: 1.3, lights: 0 },
  };
  const FORK_PROMPT = 1600, FORK_DEADLINE = 380;   // junction choice appears / must be made this far ahead
  const HORN_COOLDOWN = 12;
  // the boundary rises a little during your first week, then stays the same (like a real owner's daily rate)
  const boundaryFor = (day, route = S.route) => ROUTES[route].base + ROUTES[route].perDay * (Math.min(day, 6) - 1);
  // bills get bigger as you gain experience: ₱20 only at first, ₱50s from Day 3, ₱100s from Day 5 (or on harder routes)
  const BILLS = [[20], [20, 20, 50], [20, 50, 100]];
  const billTier = () => Math.max(ROUTES[S.route].bill, S.day >= 5 ? 2 : S.day >= 3 ? 1 : 0);
  const UPGRADES = {
    engine: { name: 'Makina', icon: '🔧', costs: [150, 320, 600], desc: l => `Faster top speed and pickup (+${12 * (l + 1)}%)` },
    seats:  { name: 'Upuan',  icon: '🪑', costs: [70, 240, 500], desc: l => `More seats: ${CAPACITY[l]} → ${CAPACITY[l + 1]}` },
    sound:  { name: 'Sound System', icon: '🔊', costs: [180, 360, 700], desc: () => 'More people wave you down, and they tip more' },
  };
  const TAU = Math.PI * 2;
  // ---- daily goals: 3 a day (one count, one skill, one careful), each worth a star; stars only raise your rank, never your money ----
  const r10 = n => Math.round(n / 10) * 10;
  const GOALS = {
    pax:      { kind: 'count',   txt: n => `Carry ${n} passengers`,          n: d => 14 + 2 * Math.min(d - 1, 5), live: n => R.pax >= n },
    earn:     { kind: 'count',   txt: n => `Earn ${P(n)} in one shift`,       n: d => r10(boundaryFor(d) * 1.6), live: n => R.earned >= n },
    tips:     { kind: 'count',   txt: n => `Get ${P(n)} in tips`,             n: d => 10 + 5 * Math.min(d - 1, 4), live: n => R.tips >= n },
    combo:    { kind: 'skill',   txt: () => 'Reach a sukli combo of 5',       live: () => R.combo >= 5 },
    perfect:  { kind: 'skill',   txt: () => 'Give 4+ sukli with no mistakes', end: () => R.wrong === 0 && R.correct >= 4 },
    overtake: { kind: 'skill',   txt: () => `Overtake ${RIVAL.name}`,          day: 2, live: () => R.overtakes >= 1 },
    turn:     { kind: 'skill',   txt: () => 'Turn into the Palengke or the Shortcut', day: 3, live: () => R.segs.length > 0 },
    noFine:   { kind: 'careful', txt: () => 'No red-light fines',             end: () => R.fines === 0 },
    noMiss:   { kind: 'careful', txt: () => 'Miss no stops (5+ passengers)',  end: () => R.missed === 0 && R.pax >= 5 },
    noCrash:  { kind: 'careful', txt: () => 'No bangga',                       day: 2, end: () => R.crashes === 0 },
  };
  const RANKS = [[0, 'Baguhan'], [10, 'Tsuper'], [30, 'Beteranong Tsuper'], [60, 'Alamat ng Kalsada'], [100, 'Hari ng Kalsada']];
  const rankOf = n => RANKS.filter(r => n >= r[0]).pop()[1];
  function todaysGoals() {                 // picked once per day and saved, so reloading never rerolls them
    if (!S.goals || S.goals.day !== S.day) {
      S.goals = { day: S.day, ids: ['count', 'skill', 'careful'].map(k => pick(Object.keys(GOALS).filter(id => GOALS[id].kind === k && (GOALS[id].day || 1) <= S.day))) };
      save();
    }
    return S.goals.ids.map(id => { const g = GOALS[id], n = g.n ? g.n(S.day) : 0; return { id, g, n, txt: g.txt(n) }; });
  }
  function checkGoals(final) {
    for (const q of R.goals) {
      if (R.goalsDone.includes(q.id)) continue;
      if ((q.g.live && q.g.live(q.n)) || (final && q.g.end && q.g.end())) {
        R.goalsDone.push(q.id);
        if (!final) { toast(`⭐ Goal done: ${q.txt}!`, 'good'); sfx.kaching(); }
      }
    }
  }
  // new players meet one system at a time: lanes + traffic from Day 2, junctions from Day 3 (the rival already waits for Day 2)
  const LANES_DAY = 2, JUNCTIONS_DAY = 3, DALAWA_DAY = 4;

  // ---- lanes, traffic, the rival ----
  const LANE_SWITCH = 0.32;                 // seconds to move between lanes
  const JEEP_REAR = -110;                    // the jeep spans R.x-110 … R.x+115
  const CRASH_COST = 20, CRASH_COOLDOWN = 1.6;
  const VEHICLES = {
    trike: { len: 95,  speed: [95, 135],  lanes: [0],    stops: 0.22 },
    car:   { len: 125, speed: [150, 200], lanes: [0, 1], stops: 0 },
    bus:   { len: 235, speed: [125, 150], lanes: [0],    stops: 0.5 },
    moto:  { len: 70,  speed: [160, 210], lanes: [0, 1], stops: 0 },
    jeep:  { len: 225, speed: [140, 180], lanes: [],     stops: 0 },     // other drivers' jeepneys (oncoming only)
  };
  // cars and motorbikes that come up from behind and zoom past in the outer lane (check before moving out!)
  const PASSERS = { every: [7, 15], kinds: ['car', 'car', 'moto'], faster: [70, 130], warn: 2000 };
  // purely visual traffic in the oncoming lane (the far side of the centre line, bottom of the screen)
  const ONCOMING = { gap: [300, 750], kinds: ['car', 'jeep', 'jeep', 'trike', 'moto', 'bus'], signs: ['CUBAO', 'QUIAPO', 'BACLARAN', 'DIVISORIA', 'MONUMENTO', 'BAYAN', 'PALENGKE', 'CROSSING'] };
  const TRAFFIC = { barrio: 0.55, town: 1, city: 1.3 };   // how busy each kind of road is
  const RIVAL = { name: 'Mang Kanor', seats: 8, speed: 200, color: '#f08a3c', sign: 'KANOR' };
  // ---- the long-term goal: own the jeep, then a fleet ----
  const JEEP_PRICE = 3000, FLEET_PRICE = 2900, FLEET_INCOME = 150, FLEET_GOAL = 4, FUEL = 70;
  const fuelFor = route => Math.round(FUEL * (route === 'lungsod' ? 1.4 : route === 'poblacion' ? 1.2 : 1));
  // ---- regular passengers (suki) ----
  const REGULARS = [
    { id: 'cora',  name: 'Lola Cora',  shirt: '#7a5cc7', skin: '#c08a5e', line: 'Dahan-dahan lang, iho!',  trait: 'exact',   intro: 'always pays exact, but takes her time getting on' },
    { id: 'jun',   name: 'Kuya Jun',   shirt: '#1f5fa8', skin: '#a8704a', line: 'Estudyante po!',           trait: 'student', intro: 'is a student: ₱2 discount, always pays with ₱20' },
    { id: 'weng',  name: 'Ate Weng',   shirt: '#e07aa0', skin: '#b57c52', line: 'Pakigising na lang ako…',  trait: 'sleepy',  intro: 'falls asleep: honk the BUSINA before her stop to wake her' },
    { id: 'tonyo', name: 'Mang Tonyo', shirt: '#3f8f4f', skin: '#8d5a3b', line: 'Ingat sa pagmamaneho!',    trait: 'tipper',  intro: 'tips generously' },
  ];
  // ---- jeep customisation ----
  const PAINTS = [['Silver', '#d9dde0'], ['Pula', '#e2574c'], ['Asul', '#4a86c8'], ['Dilaw', '#f2c94c'], ['Berde', '#5aa868'], ['Rosas', '#ec8fb5']];
  const PAINT_COST = 40;
  const DECOR = { horses: { name: 'Chrome horses', cost: 60 }, lights: { name: 'LED lights', cost: 90 }, stickers: { name: 'Stickers', cost: 40 } };
  const cleanSign = t => String(t).toUpperCase().replace(/[^A-Z0-9Ñ .!&'-]/g, '').slice(0, 12).trim();
  const RAIN_CHANCE = 0.22, RAIN_BRAKE = 0.65;
  const JEEP_FRONT = 115, DOOR_OFFSET = -88, JEEP_MID = -20;   // world units, matching the drawn jeep (scale 1.25)

  // ================= helpers =================
  const $ = s => document.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const P = n => (n < 0 ? '−₱' : '₱') + Math.round(Math.abs(n)).toLocaleString();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ================= save =================
  function freshSave() {
    return { v: 1, day: 1, savings: 0, best: 0, totalPax: 0, totalEarned: 0, shifts: 0, up: { engine: 0, seats: 0, sound: 0 }, settings: { muted: false, easy: true, music: true }, tutorial: true, paraTip: true, hornTip: true, route: 'barrio', routes: { barrio: true },
      owned: false, fleet: 0, ended: false, met: {}, laneTip: true, rivalTip: true,
      jeep: { paint: 0, sign: 'BAYAN', decor: { horses: true, lights: false, stickers: false } }, stars: 0, goals: null };
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!raw || typeof raw !== 'object') return freshSave();
      const s = freshSave();
      for (const k of ['day', 'savings', 'best', 'totalPax', 'totalEarned', 'shifts']) if (isFinite(raw[k])) s[k] = Number(raw[k]);
      s.day = Math.max(1, Math.floor(s.day));
      if (raw.up) for (const k of Object.keys(s.up)) s.up[k] = clamp(Math.floor(Number(raw.up[k]) || 0), 0, 3);
      if (raw.settings) { s.settings.muted = raw.settings.muted === true; s.settings.easy = raw.settings.easy !== false; }
      if (raw.routes) for (const k of Object.keys(ROUTES)) if (raw.routes[k] === true) s.routes[k] = true;
      if (typeof raw.route === 'string' && ROUTES[raw.route] && s.routes[raw.route]) s.route = raw.route;
      s.hornTip = raw.hornTip !== false;
      if (raw.settings) s.settings.music = raw.settings.music !== false;
      s.owned = raw.owned === true; s.ended = raw.ended === true; s.laneTip = raw.laneTip !== false; s.rivalTip = raw.rivalTip !== false;
      s.fleet = clamp(Math.floor(Number(raw.fleet) || 0), 0, 99);
      if (raw.met && typeof raw.met === 'object') for (const r of REGULARS) if (raw.met[r.id]) s.met[r.id] = Math.max(0, Math.floor(Number(raw.met[r.id])) || 0);
      if (raw.jeep && typeof raw.jeep === 'object') {
        s.jeep.paint = clamp(Math.floor(Number(raw.jeep.paint) || 0), 0, PAINTS.length - 1);
        if (typeof raw.jeep.sign === 'string') s.jeep.sign = cleanSign(raw.jeep.sign) || 'BAYAN';
        if (raw.jeep.decor) for (const k of Object.keys(DECOR)) s.jeep.decor[k] = raw.jeep.decor[k] === true;
      }
      s.tutorial = raw.tutorial !== false;
      s.stars = Math.max(0, Math.floor(Number(raw.stars)) || 0);
      if (raw.goals && raw.goals.day === s.day && Array.isArray(raw.goals.ids) && raw.goals.ids.length === 3 && raw.goals.ids.every(id => GOALS[id])) s.goals = { day: s.day, ids: raw.goals.ids.slice() };
      s.paraTip = raw.paraTip !== false;
      return s;
    } catch (e) { return freshSave(); }
  }
  let S = load();
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } };

  // ================= sound (synthesized) =================
  const AU = { ctx: null, master: null, noise: null, engine: null, engineGain: null, last: {} };
  function audioInit() {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = AU.ctx = new AC();
    AU.master = a.createGain(); AU.master.gain.value = S.settings.muted ? 0 : 0.6; AU.master.connect(a.destination);
    const len = a.sampleRate, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    // engine: sawtooth through a lowpass, pitch follows speed
    const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 45;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = a.createGain(); g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(AU.master); o.start();
    AU.engine = o; AU.engineGain = g;
    const rs = a.createBufferSource(); rs.buffer = buf; rs.loop = true;
    const rf = a.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1200;
    AU.rain = a.createGain(); AU.rain.gain.value = 0; rs.connect(rf); rf.connect(AU.rain); AU.rain.connect(AU.master); rs.start();
  }
  // a small upbeat music loop (I–V–vi–IV with a pentatonic tune), scheduled ahead of time
  const MUSIC = { on: false, next: 0, step: 0 };
  const CHORDS = [261.63, 196.0, 220.0, 174.61];
  const MELODY = [784, 0, 659, 0, 587, 659, 0, 523, 659, 0, 587, 0, 523, 0, 440, 0, 587, 0, 659, 784, 0, 880, 784, 0, 659, 0, 587, 0, 523, 587, 659, 0];
  function music(on) { MUSIC.on = on; if (on && AU.ctx) { MUSIC.next = AU.ctx.currentTime + 0.1; MUSIC.step = 0; } }
  function noteAt(freq, dur, t, type, vol, lp) {
    const a = AU.ctx, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src = o; if (lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); src = f; }
    src.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
  }
  setInterval(() => {
    if (!AU.ctx || !MUSIC.on || S.settings.muted || !S.settings.music) return;
    const a = AU.ctx, eighth = 60 / 112 / 2;
    if (MUSIC.next < a.currentTime) MUSIC.next = a.currentTime + 0.05;
    while (MUSIC.next < a.currentTime + 0.3) {
      const i = MUSIC.step % 32, t = MUSIC.next, root = CHORDS[Math.floor(i / 8) % 4];
      if (i % 4 === 0) noteAt(root / 2, 0.25, t, 'triangle', 0.06);
      if (i % 4 === 2) noteAt(root * 0.75, 0.15, t, 'triangle', 0.035);
      if (MELODY[i]) noteAt(MELODY[i], 0.17, t, 'square', 0.016, 1800);
      MUSIC.next += eighth; MUSIC.step++;
    }
  }, 100);
  const ok = (k, gap) => { if (!AU.ctx || S.settings.muted) return false; const n = performance.now(); if (AU.last[k] && n - AU.last[k] < gap) return false; AU.last[k] = n; return true; };
  function tone(freq, dur, o = {}) {
    const a = AU.ctx, t = a.currentTime + (o.delay || 0), osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src = osc; if (o.lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); src = f; }
    src.connect(g); g.connect(AU.master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, o = {}) {
    const a = AU.ctx, t = a.currentTime + (o.delay || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = AU.noise; f.type = o.filter || 'bandpass'; f.frequency.value = o.freq || 1000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + 0.05);
  }
  const sfx = {
    coin() { if (!ok('coin', 50)) return; tone(1568, 0.07, { type: 'triangle', vol: 0.08 }); tone(2093, 0.12, { type: 'triangle', vol: 0.06, delay: 0.05 }); },
    kaching() { if (!ok('kaching', 100)) return; noise(0.05, { freq: 2500, vol: 0.1 }); tone(2637, 0.35, { vol: 0.06, delay: 0.03 }); },
    horn() { if (!ok('horn', 300)) return; for (const f of [392, 494]) tone(f, 0.28, { type: 'sawtooth', vol: 0.05, lp: 1500 }); },
    para() { if (!ok('para', 300)) return; tone(1175, 0.18, { vol: 0.1 }); tone(880, 0.3, { vol: 0.1, delay: 0.16 }); },
    board() { if (!ok('board', 120)) return; tone(520, 0.08, { type: 'triangle', vol: 0.05 }); tone(780, 0.1, { type: 'triangle', vol: 0.05, delay: 0.06 }); },
    bad() { if (!ok('bad', 300)) return; tone(220, 0.3, { type: 'square', vol: 0.05, lp: 900 }); },
    whistle() { if (!ok('whistle', 500)) return; tone(2400, 0.15, { vol: 0.08 }); tone(2400, 0.35, { vol: 0.08, delay: 0.2 }); },
    whoosh() { if (!ok('whoosh', 150)) return; noise(0.25, { filter: 'bandpass', freq: 900, vol: 0.06 }); },
    crash() { if (!ok('crash', 300)) return; noise(0.35, { filter: 'lowpass', freq: 600, vol: 0.3 }); tone(90, 0.3, { type: 'square', vol: 0.06, lp: 400 }); for (let i = 0; i < 4; i++) noise(0.05, { freq: 3500, vol: 0.06, delay: 0.05 + i * 0.05 }); },
    rivalHorn() { if (!ok('rhorn', 600)) return; for (const d of [0, 0.18, 0.36]) tone(330, 0.14, { type: 'sawtooth', vol: 0.045, lp: 1300, delay: d }); },
    beep() { if (!ok('beep', 900)) return; tone(660, 0.09, { type: 'square', vol: 0.03, lp: 2000 }); tone(660, 0.12, { type: 'square', vol: 0.03, lp: 2000, delay: 0.13 }); },
    fanfare() { if (!ok('fan', 400)) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.08, delay: i * 0.1 })); },
  };
  function updateEngine() {
    if (!AU.ctx) return;
    const moving = R && !R.over ? R.v : 0, t = AU.ctx.currentTime;
    AU.engine.frequency.setTargetAtTime(42 + moving * 0.22, t, 0.1);
    AU.engineGain.gain.setTargetAtTime(R && !R.over && !S.settings.muted ? 0.035 + moving / 9000 : 0, t, 0.15);
    AU.rain.gain.setTargetAtTime(R && !R.over && R.rain && !S.settings.muted ? 0.12 : 0, t, 0.4);
  }
  for (const ev of ['pointerdown', 'keydown', 'touchend', 'click']) document.addEventListener(ev, audioInit, { capture: true });

  // ================= input =================
  // The jeep drives by itself; the player holds the brake (PRENO) to slow down and stop.
  // A shift waits for a first tap / key press before the jeep pulls away (R.go).
  let braking = false, brakePointer = null;
  const gasBtn = $('#gas');   // the big round button, now the PRENO (brake)
  const press = (on, pointerId = null) => {
    if (on && R && !R.over && !R.go) { startDriving(); return; }   // the first press only starts the shift
    braking = on; brakePointer = on ? pointerId : null; gasBtn.classList.toggle('on', on);
  };
  function startDriving() { R.go = true; $('#go-hint').hidden = true; sfx.board(); }
  gasBtn.addEventListener('pointerdown', e => { e.preventDefault(); press(true, e.pointerId); });
  const cv = $('#cv');
  cv.addEventListener('pointerdown', e => { if (R && !R.over) { e.preventDefault(); press(true, e.pointerId); } });
  // swipe up/down on the road to change lanes
  let swipe = null;
  cv.addEventListener('pointerdown', e => { swipe = { id: e.pointerId, y: e.clientY }; });
  window.addEventListener('pointerup', e => { if (swipe && e.pointerId === swipe.id) { const dy = e.clientY - swipe.y; if (Math.abs(dy) > 45) changeLane(dy < 0 ? 0 : 1); swipe = null; } });
  // only lifting the finger that is on the brake releases it (so you can tap coins with the other thumb)
  const release = e => { if (braking && brakePointer !== null && e.pointerId === brakePointer) press(false); };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  const BRAKE_KEYS = ['Space', 'ArrowRight', 'KeyD'];   // → / D = "backwards" (the jeep faces left)
  document.addEventListener('keydown', e => {
    if (!R || R.over) return;
    if (brakePointer === 'blur') press(false);          // back from another window: let go of the safety brake
    if (!R.go && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); if (!e.repeat) startDriving(); return; }   // any key starts the shift
    if (BRAKE_KEYS.includes(e.code)) { e.preventDefault(); if (!e.repeat) press(true); }
    if (e.code === 'KeyH' || e.code === 'KeyF') honk();   // F = left-hand busina
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); changeLane(0); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); changeLane(1); }
    if (R.forkShown && e.code === 'KeyQ') chooseFork(R.forkShown, 'palengke');
    if (R.forkShown && e.code === 'KeyE') chooseFork(R.forkShown, 'shortcut');
    const coin = { Digit1: 1, Digit2: 5, Digit3: 10, Digit4: 20, Digit5: 50 }[e.code];
    if (coin && R.cur) addCoin(coin);
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && R.cur) give();
    if (e.code === 'Backspace' && R.cur) { e.preventDefault(); resetChange(); }
  });
  document.addEventListener('keyup', e => { if (BRAKE_KEYS.includes(e.code) && brakePointer !== 'blur') press(false); });
  window.addEventListener('blur', () => { if (R && R.go && !R.over) press(true, 'blur'); });   // switching windows brakes, so the jeep doesn't drive off unattended
  $('#horn').addEventListener('click', () => honk());
  $('#lane-up').addEventListener('pointerdown', e => { e.preventDefault(); changeLane(0); });
  $('#lane-down').addEventListener('pointerdown', e => { e.preventDefault(); changeLane(1); });
  $('#mute').addEventListener('click', () => { S.settings.muted = !S.settings.muted; if (AU.master) AU.master.gain.value = S.settings.muted ? 0 : 0.6; $('#mute').textContent = S.settings.muted ? '🔇' : '🔊'; save(); });

  // ================= toasts =================
  function toast(html, kind = '') {
    const wrap = $('#toasts');
    while (wrap.childElementCount >= 3) wrap.firstChild.remove();
    const t = el('div', 'toast ' + kind, html); wrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
  }

  // ================= a shift =================
  const NAMES = ['Ate Joy', 'Kuya Jun', 'Mang Tonyo', 'Aling Bebang', 'Lola Cora', 'Junjun', 'Ate Weng', 'Kuya Boy', 'Tita Baby', 'Mang Berto', 'Ate Lorna', 'Kuya Dodong'];
  const SHIRTS = ['#d23f2a', '#1f5fa8', '#f2b632', '#3f8f4f', '#e07aa0', '#7a5cc7', '#ffffff', '#f08a3c'];
  const SKIN = ['#8d5a3b', '#a8704a', '#c08a5e', '#7a4a2e', '#b57c52'];
  const SIGNS = ['SARI-SARI', 'BAKERY', 'VULCANIZING', 'CARINDERIA', 'PANCITERIA', 'SALON', 'HARDWARE', 'LUGAWAN', 'COMPUTER SHOP', 'LOAD', 'BARBERSHOP', 'TAILORING'];
  const BUILD_COLS = ['#f0c987', '#cfe5b8', '#e3b48e', '#b9cde0', '#f2d3d3', '#e8e0c8', '#d6c4ef', '#f7e2a8'];
  let R = null;
  let tutorialStep = 0;

  const capacity = () => CAPACITY[S.up.seats];
  const segAt = x => { const g = R && R.segs.find(s => x >= s.from && x < s.to); return g ? g.type : 'main'; };
  const maxSpeed = () => BASE_SPEED * (1 + 0.12 * S.up.engine) * (R ? SEGMENTS[segAt(R.x)].speed : 1);
  const accel = () => BASE_ACCEL * (1 + 0.12 * S.up.engine);

  function startShift() {
    R = { t: 0, x: 0, v: 0, earned: 0, fares: 0, tips: 0, fines: 0, pax: 0, correct: 0, wrong: 0, missed: 0, timeouts: 0,
          rating: 4, onboard: [], waiting: [], walkers: [], lights: [], signs: [], blds: [], queue: [], cur: null, over: false,
          nextSpawn: 420, nextLight: 1500, nextBld: -600, bubbles: [],
          route: S.route, segs: [], forks: [], nextFork: S.day >= JUNCTIONS_DAY ? 2800 : Infinity, forkShown: null, honkCd: 0, honked: false, turnFx: 0,
          go: false, fx: [], accS: 0, smokeT: 0, lane: 0, laneT: 0, cars: [], nextCar: S.day >= LANES_DAY ? 900 : Infinity, passCd: S.day >= LANES_DAY ? rnd(5, 10) : Infinity, oncoming: [], nextOnc: 300, crashCd: 0, crashes: 0, repairs: 0, rival: null, rivalCd: S.day > 1 ? 18 : Infinity,   // no rival on your first day
          stolen: 0, overtakes: 0, combo: 0, goals: todaysGoals(), goalsDone: [],
          rain: S.day > 1 && Math.random() < RAIN_CHANCE, stillT: 0, regularsActive: {} };
    tutorialStep = S.tutorial ? 1 : 0;
    $('#garage').hidden = true; $('#summary').hidden = true;
    for (const id of ['#hud', '#gas', '#horn', '#lanes', '#go-hint']) $(id).hidden = false;
    $('#lanes').hidden = S.day < LANES_DAY;
    braking = false; brakePointer = null; gasBtn.classList.remove('on');
    if (!S.tutorial && S.day === LANES_DAY) toast('🚗 Bago! Today there is <b>traffic</b>, and you can change lanes with <b>▲ ▼</b> to overtake.');
    if (!S.tutorial && S.day === JUNCTIONS_DAY) toast('🔀 Bago! <b>Junctions</b> today: turn into the busy Palengke or take the fast Shortcut.');
    if (R.rain) toast('🌧️ Umuulan! Slippery brakes today, but more people need a ride.');
    music(true);
    hideChange();
    if (tutorialStep) toast('Your jeep drives by itself. Hold <b>PRENO</b> (or <b>Space</b>) to stop.');
  }

  const TOWN_SIGNS = ['SARI-SARI', 'BAKERY', 'VULCANIZING', 'CARINDERIA', 'PANCITERIA', 'SALON', 'HARDWARE', 'LUGAWAN', 'COMPUTER SHOP', 'LOAD', 'BARBERSHOP', 'TAILORING'];
  const BARRIO_SIGNS = ['SARI-SARI', 'BIGASAN', 'LUGAWAN', 'VULCANIZING', 'WATER REFILL', 'KAKANIN'];
  const CITY_SIGNS = ['PHARMACY', 'BANK', 'HOTEL', 'COFFEE', 'GADGETS', 'PAWNSHOP', 'REMITTANCE', 'DENTAL', 'LAUNDRY', 'BAKESHOP'];
  const MARKET_SIGNS = ['ISDA', 'GULAY', 'KARNE', 'PRUTAS', 'KAKANIN', 'BIGAS', 'TUYO'];
  const TARPS = ['#d23f2a', '#1f5fa8', '#f2b632', '#3f8f4f', '#e07aa0', '#f08a3c'];
  function makeBuilding(x, theme, seg) {
    const shop = (signs, h0, h1) => ({ kind: 'shop', x, w: rnd(170, 290), h: rnd(h0, h1), col: pick(BUILD_COLS), sign: pick(signs), awn: Math.random() < 0.5 ? pick(['#d23f2a', '#3f8f4f', '#1f5fa8']) : null });
    if (seg === 'palengke') return { kind: 'stall', x, w: rnd(110, 150), col: pick(TARPS), sign: pick(MARKET_SIGNS) };
    if (seg === 'shortcut') return Math.random() < 0.7 ? { kind: 'tree', x, w: rnd(80, 130) } : { kind: 'fence', x, w: rnd(120, 200) };
    if (theme === 'barrio') { const r = Math.random(); return r < 0.35 ? { kind: 'hut', x, w: rnd(110, 140) } : r < 0.6 ? { kind: 'tree', x, w: rnd(80, 120) } : shop(BARRIO_SIGNS, 90, 140); }
    if (theme === 'city') return Math.random() < 0.12 ? { kind: 'tree', x, w: rnd(70, 100) } : shop(CITY_SIGNS, 200, 320);
    return shop(TOWN_SIGNS, 110, 210);
  }
  function spawnWorld() {
    const route = ROUTES[R.route];
    while (R.nextBld < R.x + 3000) {
      const b = makeBuilding(R.nextBld, route.theme, segAt(R.nextBld));
      R.blds.push(b); R.nextBld += b.w + rnd(8, 40);
    }
    while (R.nextSpawn < R.x + 2600) {
      const x = R.nextSpawn, dens = route.density * SEGMENTS[segAt(x)].density;
      const stopChance = 0.42, hailChance = (0.32 + 0.08 * S.up.sound) * (0.6 + R.rating * 0.1);
      if (Math.random() < stopChance) {
        R.signs.push({ x });
        const n = 1 + ((Math.random() * (2 + S.up.sound)) | 0);
        for (let i = 0; i < n; i++) addWaiting(x + rnd(-40, 40));
      } else if (Math.random() < hailChance) addWaiting(x);
      R.nextSpawn += rnd(380, 760) / (dens * (R.rain ? 1.3 : 1));
    }
    while (R.nextLight < R.x + 2600) {
      const seg = SEGMENTS[segAt(R.nextLight)];
      if (Math.random() < seg.lights) R.lights.push({ x: R.nextLight, off: rnd(0, 11.5), fined: false });
      R.nextLight += rnd(route.lights[0], route.lights[1]);
    }
    while (R.nextFork < R.x + 2600) { R.forks.push({ x: R.nextFork, chosen: null, crossed: false }); R.nextFork = Infinity; }   // one junction at a time
  }

  // ---- junctions ("sangandaan") ----
  function showFork(f) {
    if (R.forkShown === f) return;
    R.forkShown = f;
    $('#fork-l').innerHTML = `⬅ <b>Kaliwa: Palengke</b><small>${SEGMENTS.palengke.desc}</small>`;
    $('#fork-r').innerHTML = `<b>Kanan: Shortcut</b> ➡<small>${SEGMENTS.shortcut.desc}</small>`;
    $('#fork').hidden = false; sfx.para();
  }
  function chooseFork(f, type) {
    if (!f || f.chosen) return;
    f.chosen = type; $('#fork').hidden = true; R.forkShown = null;
    if (type === 'main') { R.nextFork = f.x + rnd(2600, 3600); toast('Diretso lang! (straight on)'); return; }
    const seg = { from: f.x, to: f.x + rnd(2600, 3400), type };
    R.segs.push(seg);
    // the road beyond the junction changes: regenerate what's past it (it's still off screen)
    R.blds = R.blds.filter(b => b.x < f.x);
    R.waiting = R.waiting.filter(w => w.x < f.x || w.state !== 'wait');
    R.signs = R.signs.filter(g => g.x < f.x);
    R.lights = R.lights.filter(L => L.x < f.x);
    const lb = R.blds[R.blds.length - 1];
    R.nextBld = lb ? Math.max(f.x, lb.x + lb.w + 10) : f.x;
    R.nextSpawn = f.x + 150; R.nextLight = f.x + 400;
    R.nextFork = seg.to + rnd(2500, 3500);
    toast(type === 'palengke' ? '⬅ Kaliwa sa <b>Palengke</b>! Lots of riders, take it slow.' : 'Kanan sa <b>Shortcut</b>! ➡ Fast road, few riders.');
  }
  $('#fork-l').addEventListener('click', () => chooseFork(R && R.forkShown, 'palengke'));
  $('#fork-r').addEventListener('click', () => chooseFork(R && R.forkShown, 'shortcut'));
  function addWaiting(x) {
    const w = { x, state: 'wait', shirt: pick(SHIRTS), skin: pick(SKIN), kid: Math.random() < 0.2, wave: Math.random() * TAU, walkX: x };
    if (Math.random() < 0.07) {   // sometimes it's one of your suki
      const reg = pick(REGULARS.filter(r => !R.regularsActive[r.id]));
      if (reg) { R.regularsActive[reg.id] = true; Object.assign(w, { reg, shirt: reg.shirt, skin: reg.skin, kid: false }); }
    }
    R.waiting.push(w); return w;
  }

  function lightState(L) {
    const c = (R.t + L.off) % 11.5;
    return c < 6 ? 'green' : c < 7.5 ? 'yellow' : 'red';
  }

  function changeLane(to) {
    if (!R || R.over) return;
    to = clamp(to, 0, 1); if (R.lane === to || (to === 1 && S.day < LANES_DAY)) return;
    R.lane = to; sfx.whoosh();
  }
  function honk() {
    sfx.horn();
    if (R && !R.over) for (const p of R.onboard) if (p.sleepy && p.dest - R.x < 900 && R.x - p.dest < DROP_ZONE) { p.sleepy = false; bubble(`${p.name}: “Ay! Para po!”`, 0); }
    if (!R || R.over || R.honkCd > 0) return;          // the horn always sounds, but only calls riders every few seconds
    R.honkCd = HORN_COOLDOWN; R.honked = true;
    for (const w of R.waiting) if (w.state === 'wait' && w.x > R.x && w.x - R.x < 1000) w.noticed = true;
    // people come out of the shops ahead: "Sakay!"
    const n = 1 + (S.up.sound >= 1 && Math.random() < 0.5 ? 1 : 0) + (S.up.sound >= 3 ? 1 : 0);   // more with a better sound system
    for (let i = 0; i < n; i++) { const w = addWaiting(R.x + rnd(380, 820)); w.noticed = true; if (i === 0) { w.say = 'Sakay!'; w.sayT = 0; } }
    $('#horn').classList.add('cool');
  }

  function board(w) {
    const route = ROUTES[R.route], dist = rnd(700, 3300) * route.ride;
    const fare = Math.min(route.fares[1], route.fares[0] + Math.floor(Math.max(0, dist - 1000) / 1100) * 2);
    const p = { name: pick(NAMES), dest: R.x + dist, fare, called: false, payAt: R.t + rnd(1.2, 3.5), paid: false, shirt: w.shirt, skin: w.skin };
    if (w.reg) {
      p.reg = w.reg; p.name = w.reg.name;
      if (w.reg.trait === 'student') { p.fare = Math.max(11, fare - 2); p.discount = true; }
      if (w.reg.trait === 'sleepy') p.sleepy = true;
      const first = !S.met[w.reg.id]; S.met[w.reg.id] = (S.met[w.reg.id] || 0) + 1;
      if (first) toast(`Bagong suki: <b>${w.reg.name}</b>! She ${w.reg.intro}.`.replace('She is a student', 'He is a student').replace('She tips', 'He tips'), 'good');
    }
    R.onboard.push(p); R.pax++; sfx.board();
    bubble(p.reg ? `${p.name}: “${p.reg.line}”` : 'Sakay!', -40);
    if (tutorialStep === 2) { tutorialStep = 3; toast('Nice! Passengers pay after they sit down. Watch for <b>“Para po!”</b>'); }
  }

  function payFor(p) {
    p.paid = true;
    let paid = p.fare;
    if (Math.random() >= 0.38) { paid = pick(BILLS[billTier()]); while (paid <= p.fare) paid = paid === 20 ? 50 : 100; }
    if (p.reg && p.reg.trait === 'exact') paid = p.fare;
    if (p.reg && p.reg.trait === 'student') paid = 20;
    const friend = !p.reg && S.day >= DALAWA_DAY && Math.random() < 0.25 && R.onboard.find(q => q !== p && !q.paid && !q.reg);
    if (friend) {                           // always a bill, for both fares
      friend.paid = true;
      const fare = p.fare + friend.fare;
      paid = pick(BILLS[billTier()]); while (paid <= fare) paid = paid === 20 ? 50 : 100;
      R.queue.push({ name: p.name, fare, paid, t: 0, two: true });
      bubble('Bayad po, dalawa!', 0);
      return;
    }
    if (paid === p.fare) {
      earn(p.fare); R.fares += p.fare; sfx.coin();
      if (p.reg && p.reg.trait === 'tipper') { const tip = 5 + ((Math.random() * 6) | 0); earn(tip); R.tips += tip; }
      bubble(`Bayad po! ₱${p.fare}`, 0);
    } else {
      R.queue.push({ name: p.name, fare: p.fare, paid, t: 0, tipper: !!(p.reg && p.reg.trait === 'tipper') });
      bubble('Bayad po!', 0);
    }
  }

  function earn(n) {
    R.earned += n; if (!n) return;
    R.fx.push({ kind: 'money', text: (n > 0 ? '+' : '−') + P(Math.abs(n)).replace('-', ''), x: R.x - 20, lt: R.laneT, y: -150, vx: 0, vy: -45, t: 0, life: 1.3, col: n > 0 ? '#2e9e4f' : '#d23f2a' });
    const e = $('#h-earn'); e.classList.remove('pop', 'drop'); void e.offsetWidth; e.classList.add(n > 0 ? 'pop' : 'drop');   // HUD bump
  }
  function rate(d) { R.rating = clamp(R.rating + d, 0, 5); }
  function bubble(text, dx) { R.bubbles.push({ text, dx: dx || 0, t: 0 }); if (R.bubbles.length > 4) R.bubbles.shift(); }

  // ---- change-making ----
  function showChange() {
    const c = R.cur;
    $('#ch-name').textContent = c.name;
    $('#ch-fare').textContent = c.two ? `${P(c.fare)} (dalawa)` : P(c.fare);
    $('#ch-paid').textContent = P(c.paid);
    c.given = 0; $('#ch-given').textContent = P(0);
    $('#ch-need').hidden = !S.settings.easy; $('#ch-need').textContent = `Sukli needed: ${P(c.paid - c.fare)}`;
    $('#change').hidden = false;
    if (tutorialStep === 3 || tutorialStep === 4) { toast(`They paid ${P(c.paid)} for a ${P(c.fare)} fare. Tap coins to give the right <b>sukli</b>, then <b>Ibigay</b>.`); tutorialStep = 5; }
  }
  function hideChange() { $('#change').hidden = true; }
  function addCoin(v) { if (!R || !R.cur) return; R.cur.given += v; $('#ch-given').textContent = P(R.cur.given); sfx.coin(); }
  function resetChange() { if (!R || !R.cur) return; R.cur.given = 0; $('#ch-given').textContent = P(0); }
  function give() {
    const c = R && R.cur; if (!c) return;
    const need = c.paid - c.fare;
    if (c.given === need) {
      earn(c.fare); R.fares += c.fare; R.correct++; rate(0.15); sfx.kaching();
      const tipChance = c.tipper ? 1 : 0.12 + 0.06 * S.up.sound + R.rating * 0.03;
      R.combo++;
      const bonus = Math.min(Math.floor(R.combo / 3), 3);   // 3 right in a row: +₱1, 6: +₱2, 9+: +₱3
      if (bonus) { earn(bonus); R.tips += bonus; }
      const comboTxt = bonus ? ` 🔥 Combo ×${R.combo}: +${P(bonus)}` : '';
      if (Math.random() < tipChance) { let tip = 1 + ((Math.random() * 5) | 0); if (!S.settings.easy) tip = Math.ceil(tip * 1.5); earn(tip); R.tips += tip; toast(`Tamang sukli! ${c.name} tipped you ${P(tip)}${comboTxt}`, 'good'); }
      else toast(`Tamang sukli! ✓${comboTxt}`, 'good');
      if (tutorialStep === 5) { tutorialStep = 6; S.tutorial = false; save(); }
    } else if (c.given > need) {
      R.combo = 0;
      earn(c.fare - (c.given - need)); R.fares += c.fare - (c.given - need); R.wrong++; sfx.bad();
      toast(`Sobra ang sukli: you gave ${P(c.given - need)} too much.`, 'bad');
    } else {
      R.combo = 0;
      earn(c.paid - c.given); R.fares += c.paid - c.given; R.wrong++; rate(-0.7); sfx.bad();
      toast(`“Kulang po ang sukli!” ${c.name} is upset.`, 'bad');
    }
    R.cur = null; hideChange();
  }
  document.querySelectorAll('.ch-coins button').forEach(b => b.addEventListener('click', () => addCoin(Number(b.dataset.c))));
  $('#ch-reset').addEventListener('click', resetChange);
  $('#ch-give').addEventListener('click', give);

  // ---- traffic and the rival jeepney ----
  function laneClear(lane, x0, x1, ignore) {        // is [x0, x1] free in this lane? (ignore = a vehicle, or 'player')
    for (const c of R.cars) if (c !== ignore && Math.abs(c.laneT - lane) < 0.5 && c.x + c.len / 2 > x0 && c.x - c.len / 2 < x1) return false;
    if (ignore !== 'player' && Math.abs(R.laneT - lane) < 0.5 && R.x + JEEP_FRONT > x0 && R.x + JEEP_REAR < x1) return false;
    return true;
  }
  function vehicleAhead(fromX, laneT, self) {       // nearest thing ahead in a lane (vehicles, plus the player unless self is the player)
    let best = null;
    for (const c of R.cars) {
      if (c === self || Math.abs(c.laneT - laneT) >= 0.5) continue;
      const gap = (c.x - c.len / 2) - fromX;
      if (gap > -10 && (!best || gap < best.gap)) best = { gap, v: c.v, c };
    }
    if (self !== 'player' && Math.abs(R.laneT - laneT) < 0.5) { const gap = (R.x + JEEP_REAR) - fromX; if (gap > -10 && (!best || gap < best.gap)) best = { gap, v: R.v, c: 'player' }; }
    return best;
  }
  function spawnTraffic() {
    const route = ROUTES[R.route], dens = TRAFFIC[route.theme] * (R.rain ? 1.15 : 1);
    while (R.nextCar < R.x + 2600) {
      const seg = segAt(R.nextCar);
      const kinds = seg === 'palengke' ? ['trike', 'trike', 'car'] : seg === 'shortcut' ? ['car'] : route.theme === 'barrio' ? ['trike', 'trike', 'car'] : route.theme === 'city' ? ['car', 'car', 'bus', 'trike'] : ['trike', 'car', 'bus'];
      const kind = pick(kinds), VH = VEHICLES[kind], lane = pick(VH.lanes);
      if (laneClear(lane, R.nextCar - 220, R.nextCar + 220, 'player')) {
        const v = rnd(VH.speed[0], VH.speed[1]) * (seg === 'palengke' ? 0.7 : 1);
        R.cars.push({ kind, x: R.nextCar, lane, laneT: lane, len: VH.len, v, base: v, stopT: 0, nextStop: rnd(3, 9), color: pick(SHIRTS.slice(0, 6)) });
      }
      R.nextCar += rnd(500, 1100) / (dens * (seg === 'shortcut' ? 0.4 : 1));
    }
  }
  function spawnPasser() {
    const kind = pick(PASSERS.kinds), VH = VEHICLES[kind];
    const behind = Math.max(1100, (V.jx || 0) / (V.k || 1) + 250), x = R.x - behind;   // just off-screen behind us
    if (!laneClear(1, x - 300, x + 300, 'player')) return false;
    const v = Math.max(VH.speed[1], maxSpeed()) + rnd(PASSERS.faster[0], PASSERS.faster[1]);
    R.cars.push({ kind, x, lane: 1, laneT: 1, len: VH.len, v, base: v, stopT: 0, nextStop: 99, color: pick(SHIRTS.slice(0, 6)), passer: true, beeped: false });
    return true;
  }
  function stepOncoming(dt) {
    const dens = Math.max(0.85, TRAFFIC[ROUTES[R.route].theme]);
    const ahead = Math.max(1600, ((V.w || 0) - (V.jx || 0)) / (V.k || 1) + 400);
    if (R.nextOnc < R.x + ahead) R.nextOnc = R.x + ahead;
    while (R.nextOnc < R.x + ahead + 1200) {
      const kind = pick(ONCOMING.kinds), VH = VEHICLES[kind];
      R.oncoming.push({ kind, x: R.nextOnc, len: VH.len, v: rnd(VH.speed[0], VH.speed[1]) * 1.1, color: pick(SHIRTS.slice(0, 6)),
        look: kind === 'jeep' ? { paint: Math.floor(Math.random() * PAINTS.length), sign: pick(ONCOMING.signs), decor: { horses: Math.random() < 0.7, stickers: Math.random() < 0.5, lights: false } } : null });
      R.nextOnc += rnd(ONCOMING.gap[0], ONCOMING.gap[1]) / dens;
    }
    for (const c of R.oncoming) c.x -= c.v * dt;
    R.oncoming = R.oncoming.filter(c => c.x > R.x - 2600);
  }
  function stepTraffic(dt) {
    spawnTraffic();
    stepOncoming(dt);
    R.passCd -= dt;
    if (R.passCd <= 0) R.passCd = spawnPasser() ? rnd(PASSERS.every[0], PASSERS.every[1]) / Math.sqrt(TRAFFIC[ROUTES[R.route].theme]) : 1.5;
    for (const c of R.cars) {
      if (c.kind === 'rival') continue;
      const VH = VEHICLES[c.kind];
      if (c.stopT > 0) { c.stopT -= dt; c.v = Math.max(0, c.v - 420 * dt); c.x += c.v * dt; continue; }
      c.nextStop -= dt;
      if (VH.stops && c.nextStop <= 0) { c.nextStop = rnd(4, 10); if (Math.random() < VH.stops * 2) { c.stopT = c.kind === 'bus' ? 2.6 : 1.4; continue; } }   // tricycles drop off, buses pull over
      let target = c.base;
      const ahead = vehicleAhead(c.x + c.len / 2, c.laneT, c);
      if (ahead && ahead.gap < 140) target = Math.min(target, Math.max(0, ahead.v - 10));
      if (c.passer && !c.beeped && ahead && ahead.c === 'player' && ahead.gap < 320) { c.beeped = true; sfx.beep(); }   // "beep beep!" stuck behind you
      c.v += clamp(target - c.v, -420 * dt, 200 * dt);
      c.x += c.v * dt;
    }
    stepRival(dt);
    R.cars = R.cars.filter(c => c === R.rival || (c.x > R.x - 1600 && c.x < R.x + 4000));
    // bumping into traffic
    R.crashCd = Math.max(0, R.crashCd - dt);
    for (const c of R.cars) {
      if (Math.abs(c.laneT - R.laneT) >= 0.5) continue;
      const rear = c.x - c.len / 2, frontC = c.x + c.len / 2;
      if (!(R.x + JEEP_FRONT > rear && R.x + JEEP_REAR < frontC)) continue;
      let hard;
      if (R.x < c.x) { hard = R.v - c.v > 40; R.x = rear - JEEP_FRONT - 2; R.v = hard ? Math.min(R.v, c.v * 0.5) : Math.min(R.v, c.v); }   // we ran into it (gentle = just following)
      else { hard = true; c.x = R.x + JEEP_REAR - c.len / 2 - 2; c.v = Math.min(c.v, R.v); }                                              // we cut in front of it
      if (hard && R.crashCd === 0) {
        V.shake = 14; const hx = R.x < c.x ? R.x + JEEP_FRONT : R.x + JEEP_REAR;
        for (let i = 0; i < 12; i++) R.fx.push({ kind: 'spark', x: hx, lt: R.laneT, y: -20 - Math.random() * 40, vx: rnd(-160, 160), vy: rnd(-260, -60), t: 0, life: rnd(0.4, 0.8), col: pick(['#ffd166', '#fff', '#c9ced2', '#ff8a3c']) });
        R.crashCd = CRASH_COOLDOWN; R.crashes++; R.repairs += CRASH_COST; earn(-CRASH_COST); rate(-0.4); sfx.crash();
        toast(R.crashes === 1 && !R.crashTip ? `Bangga! Repairs ${P(-CRASH_COST)}. Hold <b>PRENO</b> behind slow traffic, or overtake (▼).` : `Bangga! Repairs ${P(-CRASH_COST)}`, 'bad'); R.crashTip = true;
        if (c.kind === 'rival') rivalSay('Hoy! Ingat ka naman!');
      }
    }
  }
  function rivalSay(t) { if (R.rival) { R.rival.say = t; R.rival.sayT = 0; } }
  function spawnRival() {
    const behind = Math.random() < 0.5, lane = behind ? 1 : 0, x = behind ? R.x - 900 : R.x + 1500;
    if (!laneClear(lane, x - 260, x + 260, 'player')) return;
    R.rival = { kind: 'rival', x, lane, laneT: lane, len: 225, v: behind ? RIVAL.speed : 150, state: 'drive', loadT: 0, say: null, sayT: 0, passed: behind, load: 0 };
    R.cars.push(R.rival);
    if (S.rivalTip) { S.rivalTip = false; save(); toast(`Watch out for <b>${RIVAL.name}</b>! His jeep races you to waiting passengers. Overtake him (▲) to get there first.`); }
  }
  function stepRival(dt) {
    R.rivalCd -= dt;
    if (!R.rival && R.rivalCd <= 0) { spawnRival(); R.rivalCd = rnd(35, 55); }
    const r = R.rival; if (!r) return;
    if (r.say) { r.sayT += dt; if (r.sayT > 1.8) r.say = null; }
    r.laneT += clamp(r.lane - r.laneT, -dt / LANE_SWITCH, dt / LANE_SWITCH);
    const maxV = RIVAL.speed * (segAt(r.x) === 'palengke' ? 0.62 : 1);
    if (r.state === 'load') { r.v = 0; r.loadT -= dt; if (r.loadT <= 0) r.state = 'drive'; }
    else {
      const target = r.load < RIVAL.seats ? R.waiting.filter(w => w.state === 'wait' && w.x > r.x - 40 && w.x - r.x < 900).sort((a, b) => a.x - b.x)[0] : null;   // once full, he just drives off
      const ahead = vehicleAhead(r.x + r.len / 2, r.laneT, r);
      if (r.lane === 0 && ahead && ahead.gap < 260 && ahead.v < maxV - 30 && laneClear(1, r.x - r.len, r.x + r.len, r)) r.lane = 1;          // overtake
      else if (r.lane === 1 && (!ahead || ahead.gap > 200) && laneClear(0, r.x - r.len / 2 - 120, r.x + r.len / 2 + 160, r) && (!target || target.x - r.x < 700)) r.lane = 0;   // back to the curb
      let want = maxV;
      if (target && r.lane === 0 && r.laneT < 0.2) {
        const d = target.x - r.x;
        if (d <= r.v * r.v / 600 + 10) want = 0;
        if (Math.abs(d) < 110 && r.v < 12) {          // grabs everyone waiting there
          let n = 0;
          for (const w of R.waiting) if (w.state === 'wait' && Math.abs(w.x - r.x) < 150 && r.load < RIVAL.seats) { w.state = 'gone'; if (w.reg) R.regularsActive[w.reg.id] = false; n++; r.load++; }
          if (n) {
            R.stolen += n; r.state = 'load'; r.loadT = 0.6 + n * 0.4; sfx.rivalHorn();
            rivalSay(pick(['Ha! Naunahan kita!', "Akin 'yan!", 'Sakay na, sakay na!']));
            if (!R.stolenTip) { R.stolenTip = true; toast(`Naunahan ka! ${RIVAL.name} took ${n} passenger${n > 1 ? 's' : ''} before you got there.`, 'bad'); }
            if (r.load >= RIVAL.seats) rivalSay('Puno na! Bye!');
          }
        }
      }
      if (ahead && ahead.gap < 150) want = Math.min(want, Math.max(0, ahead.v - 10));
      r.v += clamp(want - r.v, -380 * dt, 160 * dt);
    }
    r.x += r.v * dt;
    if (!r.passed && R.x + JEEP_REAR > r.x + r.len / 2) { r.passed = true; R.overtakes++; toast(`Nilampasan mo si ${RIVAL.name}! 💨`, 'good'); rivalSay('Hmp!'); }
    if (r.passed && R.x + JEEP_FRONT < r.x - r.len / 2) r.passed = false;
    if (r.x < R.x - 1500 || r.x > R.x + 3500) { R.cars = R.cars.filter(c => c !== r); R.rival = null; }
  }

  // ---- game feel: the jeep's weight, smoke, dust and sparks (visual only) ----
  function stepFeel(dt, acc, gas, cap) {
    R.accS += (acc - R.accS) * Math.min(1, dt * 7);                      // smoothed acceleration → body pitch + heads lurching
    V.shake = Math.max(0, (V.shake || 0) - dt * 45);
    R.smokeT -= dt;
    if (R.go && R.smokeT <= 0) {                                       // diesel puffs from the tailpipe, thicker when pulling away
      const pulling = gas && R.v < cap * 0.85;
      R.smokeT = pulling ? 0.07 : 0.3;
      R.fx.push({ kind: 'smoke', x: R.x + JEEP_REAR - 4, lt: R.laneT, y: -16, vx: -25, vy: rnd(-28, -14), t: 0, life: pulling ? 1.1 : 0.8, r: pulling ? 7 : 5, dark: pulling });
    }
    if (R.accS < -160 && R.v > 40 && Math.random() < dt * 30)            // brake dust from the tyres
      for (const wx of [-55, 52]) R.fx.push({ kind: 'dust', x: R.x + wx * 1.25 + rnd(-6, 6), lt: R.laneT, y: -2, vx: rnd(-40, 10), vy: rnd(-30, -8), t: 0, life: 0.5, r: rnd(4, 7) });
    for (const p of R.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'spark') p.vy += 700 * dt; }
    R.fx = R.fx.filter(p => p.t < p.life);
    if (R.fx.length > 160) R.fx.splice(0, R.fx.length - 160);
  }

  // ---- per-frame simulation ----
  function step(dt) {
    if (!R || R.over) return;
    R.t += dt;
    // driving
    const cap = maxSpeed();
    // the jeep drives unless you brake; it also waits on its own while riders are climbing in
    const v0 = R.v;
    const boarding = R.walkers.length > 0 && R.v < STOP_V;
    const gas = R.go && !braking && !boarding;
    if (gas) R.v = R.v <= cap ? Math.min(cap, R.v + accel() * dt) : Math.max(cap, R.v - BRAKE * 0.6 * dt);
    else R.v = Math.max(0, R.v - BRAKE * (R.rain ? RAIN_BRAKE : 1) * dt);
    R.laneT += clamp(R.lane - R.laneT, -dt / LANE_SWITCH, dt / LANE_SWITCH);
    const inCurb = R.laneT < 0.15;
    stepFeel(dt, (R.v - v0) / Math.max(dt, 1e-3), gas, cap);
    const prevFront = R.x + JEEP_FRONT;
    R.x += R.v * dt;
    const front = R.x + JEEP_FRONT;
    const stopped = R.v < STOP_V;
    spawnWorld();
    stepTraffic(dt);
    if (S.laneTip && R.t > 9 && !S.tutorial && S.day >= LANES_DAY) { S.laneTip = false; save(); toast('Tip: <b>▲ ▼</b> (or ↑ ↓, or swipe) to change lanes. Pick up passengers only from the <b>curb lane</b> next to the sidewalk (▲).'); }

    // junctions
    for (const f of R.forks) {
      const d = f.x - R.x;
      if (!f.chosen) { if (d <= FORK_DEADLINE) chooseFork(f, 'main'); else if (d < FORK_PROMPT) showFork(f); }
      else if (!f.crossed && R.x + JEEP_FRONT >= f.x) { f.crossed = true; if (f.chosen !== 'main') R.turnFx = 0.7; }
    }
    R.forks = R.forks.filter(f => f.x > R.x - 1500);
    R.turnFx = Math.max(0, R.turnFx - dt);

    // horn cooldown + one-time tip
    if (R.honkCd > 0) { R.honkCd = Math.max(0, R.honkCd - dt); if (!R.honkCd) $('#horn').classList.remove('cool'); }
    if (S.hornTip && !R.honked && R.t > 18 && !S.tutorial) { S.hornTip = false; save(); toast('Tip: press <b>BUSINA</b> (or <b>H</b>) to call riders out of the shops.'); }

    // red lights
    for (const L of R.lights) {
      if (!L.fined && prevFront < L.x && front >= L.x && lightState(L) === 'red') {
        L.fined = true;
        // Day 1: the first red light of a shift is only a warning, so a new driver's first number isn't −₱50
        if (S.day === 1 && !R.warned) { R.warned = true; sfx.whistle(); toast(`🚦 Red light! Hold <b>PRENO</b> to stop. Warning lang muna: next time ${P(-RED_LIGHT_FINE)}.`, 'bad'); continue; }
        R.fines += RED_LIGHT_FINE; earn(-RED_LIGHT_FINE); rate(-0.5); sfx.whistle();
        toast(`“Huli ka!” Beating the red light: ${P(-RED_LIGHT_FINE)}`, 'bad');
      }
    }

    // waiting passengers
    for (const w of R.waiting) {
      w.wave += dt * 8;
      if (w.say) { w.sayT += dt; if (w.sayT > 1.6) w.say = null; }
      if (w.state === 'wait') {
        if (tutorialStep === 1 && w.x - R.x < 600 && w.x > R.x) { tutorialStep = 2; toast('Someone is waving! <b>Stop near them</b> to pick them up.'); }
        if (stopped && Math.abs(w.x - (R.x + JEEP_MID)) < BOARD_RANGE && R.onboard.length + R.walkers.length < capacity()) {
          if (!inCurb) { if (!R.curbTip) { R.curbTip = true; toast('Lumipat sa gilid! Move to the <b>curb lane (▲)</b> to pick them up.'); } continue; }
          w.state = 'walk'; R.walkers.push(w);
        } else if (R.x + DOOR_OFFSET - w.x > 220) w.state = 'left';
      } else if (w.state === 'walk') {
        if (!stopped || !inCurb) { w.state = 'wait'; R.walkers = R.walkers.filter(x => x !== w); continue; }
        const door = R.x + DOOR_OFFSET;
        w.x += Math.sign(door - w.x) * Math.min(Math.abs(door - w.x), (w.reg && w.reg.trait === 'exact' ? 60 : 120) * dt);
        if (Math.abs(door - w.x) < 4) { w.state = 'gone'; R.walkers = R.walkers.filter(x => x !== w); board(w); }
      } else if (w.state === 'left' && w.reg) { R.regularsActive[w.reg.id] = false; w.reg = null;
      }
    }
    R.waiting = R.waiting.filter(w => w.state !== 'gone' && w.x > R.x - 900);
    if (R.onboard.length >= capacity() && !R.fullSaid) { R.fullSaid = true; bubble('Puno na!', 30); }
    if (R.onboard.length < capacity()) R.fullSaid = false;

    // passengers on board: paying, calling "para", getting off
    for (const p of R.onboard) {
      if (!p.paid && R.t >= p.payAt) payFor(p);
      if (p.sleepy && p.dest - R.x < PARA_AHEAD) {        // asleep: won't call "para" unless you honk
        if (!p.zzz) { p.zzz = true; bubble(`${p.name}: Zzz…`, 0); if (!R.sleepTip) { R.sleepTip = true; toast(`${p.name} fell asleep! Honk the <b>BUSINA</b> before her stop to wake her.`); } }
        if (R.x - p.dest > DROP_ZONE) { p.sleepy = false; p.called = true; bubble(`${p.name}: “Lampas na! Bakit di mo ako ginising?!”`, 0); }
        continue;
      }
      if (!p.called && p.dest - R.x < PARA_AHEAD) {
        p.called = true; sfx.para(); bubble('Para po!', 10);
        if (S.paraTip) { S.paraTip = false; save(); toast('<b>“Para po!”</b> Stop at the red marker on the road.'); }   // first time only
      }
    }
    // impatient passengers if you sit still for no reason (red lights are fine)
    const redNear = R.lights.some(L => L.x > R.x && L.x - R.x < 350 && lightState(L) !== 'green');
    if (stopped && R.onboard.length && !R.walkers.length && !redNear) { R.stillT += dt; if (R.stillT > 5) { R.stillT = 0; bubble('Bilisan mo naman!', 0); rate(-0.15); } }
    else R.stillT = 0;
    if (stopped) {             // passengers can get off from either lane (they cross to the sidewalk)
      const off = [];
      for (const p of R.onboard) {
        if (!p.called) continue;
        const d = R.x - p.dest;
        if (Math.abs(d) <= DROP_ZONE) { off.push(p); rate(0.1); bubble('Salamat po!', -20); if (p.reg) R.regularsActive[p.reg.id] = false; }
        else if (d > DROP_ZONE) { off.push(p); R.missed++; rate(-0.5); bubble('Lampas na po!', -20); sfx.bad(); if (p.reg) R.regularsActive[p.reg.id] = false; }
      }
      if (off.length) {
        R.onboard = R.onboard.filter(p => !off.includes(p));
        for (const p of off) R.waiting.push({ x: R.x + DOOR_OFFSET, state: 'alight', shirt: p.shirt, skin: p.skin, wave: 0, t: 0 });
      }
    }
    for (const w of R.waiting) if (w.state === 'alight') { w.t += dt; if (w.t > 1.4) w.state = 'gone'; }

    // change queue
    if (!R.cur && R.queue.length) { R.cur = R.queue.shift(); showChange(); }
    if (R.cur) {
      R.cur.t += dt;
      $('#ch-timer').style.width = Math.max(0, 100 - R.cur.t / CHANGE_SECONDS * 100) + '%';
      if (R.cur.t >= CHANGE_SECONDS) {
        // they take their change themselves: you keep only the fare, minus a complaint penalty that grows with the change owed
        // (so letting a ₱100 bill time out never pays better than doing the maths)
        const owed = R.cur.paid - R.cur.fare, fee = timeoutPenalty(owed);
        earn(R.cur.fare); earn(-fee); R.fares += R.cur.fare; R.timeouts++; R.combo = 0; R.wrong++; rate(-0.8); sfx.bad();
        bubble('Akin na sukli ko!', 0);
        toast(`“Sukli ko po!” ${R.cur.name} took their ${P(owed)} change back. Reklamo: ${P(-fee)}`, 'bad');
        R.cur = null; hideChange();
      }
    }
    for (const b of R.bubbles) b.t += dt;
    R.bubbles = R.bubbles.filter(b => b.t < 1.6);

    checkGoals(false);
    if (R.t >= SHIFT_SECONDS) endShift();
  }

  function endShift() {
    R.over = true; press(false);
    if (R.rival) R.rival = null;
    if (R.cur) { earn(R.cur.paid); R.cur = null; }
    hideChange();
    for (const id of ['#hud', '#gas', '#horn', '#para', '#fork', '#lanes', '#go-hint']) $(id).hidden = true;
    music(false);
    const boundary = S.owned ? 0 : boundaryFor(S.day), fuel = S.owned ? fuelFor(R.route) : 0, fleetIncome = S.fleet * FLEET_INCOME;
    const profit = Math.round(R.earned - boundary - fuel + fleetIncome);
    S.savings += profit; S.totalPax += R.pax; S.totalEarned += Math.max(0, R.earned); S.shifts++;
    const best = R.earned > S.best; if (best) S.best = Math.round(R.earned);
    checkGoals(true);
    const got = R.goalsDone.length; S.stars += got;
    const dayDone = S.day; S.day++;
    save();
    const changes = R.correct + R.wrong;
    const rows = [
      ['Passengers', R.pax], ['Fares collected', P(R.fares)], ['Tips', P(R.tips)],
      ['Correct change', changes ? `${R.correct} of ${changes}` : '—'], ['Missed stops', R.missed],
      ['Red-light fines', R.fines ? P(-R.fines) : '—'], ['Bangga (repairs)', R.repairs ? P(-R.repairs) : '—'],
      [`Stolen by ${RIVAL.name}`, R.stolen || '—'], ['Overtakes', R.overtakes || '—'], ['Rating', stars(R.rating)],
      ...R.goals.map(q => [`${R.goalsDone.includes(q.id) ? '⭐' : '☆'} ${q.txt}`, R.goalsDone.includes(q.id) ? 'Done!' : '—']),
      ['<b>Earned</b>', `<b class="big">${P(R.earned)}</b>`],
      S.owned ? ['Gasolina', P(-fuel)] : ['Boundary to the owner', P(-boundary)],
      ...(fleetIncome ? [[`Boundary from your ${S.fleet} driver${S.fleet > 1 ? 's' : ''}`, P(fleetIncome)]] : []),
      ['<b>Your take-home</b>', `<b class="big" style="color:${profit >= 0 ? 'var(--green)' : 'var(--red)'}">${P(profit)}</b>`],
    ];
    $('#s-title').textContent = `Day ${dayDone} · ${ROUTES[R.route].name}: tapos na ang biyahe!`;
    $('#s-rows').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#s-msg').innerHTML = profit >= 0
      ? (best ? '🎉 Your best shift yet! ' : '') + (S.owned ? `Sariling jeep, walang boundary! ${P(profit)} goes to your savings.` : `Boundary paid. ${P(profit)} goes to your savings.`)
      : `Kulang ang boundary mo. The owner takes ${P(-profit)} from your savings. Bawi bukas!`;
    $('#s-msg').innerHTML += `<br>${got === 3 ? '🌟 Perfect day! ' : ''}+${got} ⭐ today · ${S.stars} ⭐ total · <b>${rankOf(S.stars)}</b>`;
    if (profit >= 0) sfx.fanfare(); else sfx.bad();
    $('#summary').hidden = false;
  }
  $('#s-back').addEventListener('click', () => { R = null; showGarage(); });   // showGarage also closes the summary

  const stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

  // ================= garage =================
  function showGarage() {
    $('#summary').hidden = true;      // never leave the shift summary covering the garage
    for (const id of ['#hud', '#gas', '#horn', '#para', '#fork', '#change', '#lanes', '#go-hint']) $(id).hidden = true;
    $('#garage').hidden = false;
    $('#garage').classList.toggle('first', S.shifts === 0);   // first visit: just the title and the start button
    $('#g-day').textContent = `Day ${S.day}`;
    $('#g-savings').textContent = P(S.savings);
    $('#g-savings').style.color = S.savings < 0 ? 'var(--red)' : '';
    $('#g-best').textContent = P(S.best);
    $('#g-goals').innerHTML = `<div class="gl-t">Mga layunin · Day ${S.day} <span class="rank">⭐ ${S.stars} · ${rankOf(S.stars)}</span></div>` +
      todaysGoals().map(q => `<div class="gl-i">☆ ${q.txt}</div>`).join('');
    const rw = $('#routes'); rw.innerHTML = '';
    for (const [id, r] of Object.entries(ROUTES)) {
      const owned = S.routes[id], sel = S.route === id;
      const card = el('div', 'route' + (sel ? ' sel' : '') + (owned ? '' : ' locked'), `<div class="ic">${r.icon}</div>
        <div><div class="nm">${r.name}</div><div class="ds">${r.desc}</div><div class="meta">Boundary ${P(boundaryFor(S.day, id))} · fares ${P(r.fares[0])}–${P(r.fares[1])}</div></div>`);
      const b = el('button', '', sel ? '✓ Today' : owned ? 'Drive here' : `Prangkisa ${P(r.fee)}`);
      b.disabled = sel || (!owned && S.savings < r.fee);
      b.addEventListener('click', () => {
        if (!S.routes[id]) { if (S.savings < r.fee) return; S.savings -= r.fee; S.routes[id] = true; sfx.kaching(); toast(`Prangkisa approved: <b>${r.name}</b>!`, 'good'); }
        S.route = id; save(); showGarage();
      });
      card.appendChild(b); rw.appendChild(card);
    }
    $('#opt-easy').checked = S.settings.easy;
    $('#opt-music').checked = S.settings.music;
    renderGoal(); renderCustom();
    const wrap = $('#upgrades'); wrap.innerHTML = '';
    for (const [id, u] of Object.entries(UPGRADES)) {
      const lvl = S.up[id], maxed = lvl >= u.costs.length, cost = u.costs[lvl];
      const row = el('div', 'upg', `<div class="ic">${u.icon}</div>
        <div><div class="nm">${u.name} <span class="pips">${'●'.repeat(lvl)}${'○'.repeat(u.costs.length - lvl)}</span></div><div class="ds">${maxed ? 'Fully upgraded' : u.desc(lvl)}</div></div>`);
      const b = el('button', '', maxed ? 'Max' : P(cost));
      b.disabled = maxed || S.savings < cost;
      b.addEventListener('click', () => { if (S.savings >= cost && !maxed) { S.savings -= cost; S.up[id]++; save(); sfx.kaching(); showGarage(); } });
      row.appendChild(b); wrap.appendChild(row);
    }
    $('#start').textContent = `Simulan ang biyahe · ${ROUTES[S.route].name} · Day ${S.day} (${S.owned ? 'gas ' + P(fuelFor(S.route)) : 'boundary ' + P(boundaryFor(S.day))})`;
    $('#mute').textContent = S.settings.muted ? '🔇' : '🔊';
  }
  $('#start').addEventListener('click', startShift);
  $('#opt-music').addEventListener('change', e => { S.settings.music = e.target.checked; save(); });

  function renderGoal() {
    const box = $('#goal');
    if (!S.owned) {
      const pct = clamp(S.savings / JEEP_PRICE * 100, 0, 100);
      box.innerHTML = `<div class="gl-t">🎯 Goal: buy this jeepney from its owner</div>
        <div class="gl-d">No more boundary, just gas. ${P(Math.max(0, S.savings))} of ${P(JEEP_PRICE)}</div>
        <div class="bar gold"><i style="width:${pct}%"></i></div>
        <button id="buy-jeep" ${S.savings >= JEEP_PRICE ? '' : 'disabled'}>Bilhin ang jeep · ${P(JEEP_PRICE)}</button>`;
      $('#buy-jeep').onclick = () => { if (S.savings < JEEP_PRICE) return; S.savings -= JEEP_PRICE; S.owned = true; save(); sfx.fanfare(); toast('🎉 <b>Sariling jeep na!</b> Wala nang boundary, gas lang.', 'good'); showGarage(); };
    } else if (S.fleet < FLEET_GOAL) {
      box.innerHTML = `<div class="gl-t">🚐 Your fleet: ${1 + S.fleet} of ${1 + FLEET_GOAL} jeeps</div>
        <div class="gl-d">Each extra jeep's driver pays <b>you</b> ${P(FLEET_INCOME)} boundary every day. Own ${1 + FLEET_GOAL} to own the whole line.</div>
        <div class="bar gold"><i style="width:${S.fleet / FLEET_GOAL * 100}%"></i></div>
        <button id="buy-fleet" ${S.savings >= FLEET_PRICE ? '' : 'disabled'}>Bumili ng isa pang jeep · ${P(FLEET_PRICE)}</button>`;
      $('#buy-fleet').onclick = () => {
        if (S.savings < FLEET_PRICE) return; S.savings -= FLEET_PRICE; S.fleet++; sfx.kaching();
        if (S.fleet >= FLEET_GOAL && !S.ended) { S.ended = true; save(); showGarage(); showEnding(); return; }
        save(); toast(`New jeep on the line! Another driver will pay you ${P(FLEET_INCOME)} a day.`, 'good'); showGarage();
      };
    } else {
      box.innerHTML = `<div class="gl-t">👑 May-ari ka na ng linya!</div><div class="gl-d">${1 + S.fleet} jeeps, ${S.fleet} drivers paying you boundary. Keep driving as long as you like.</div><button id="replay-end">See the ending again</button>`;
      $('#replay-end').onclick = showEnding;
    }
  }
  function showEnding() {
    $('#e-stats').innerHTML = [['Days on the road', S.day - 1], ['Passengers carried', S.totalPax.toLocaleString()], ['Total fares earned', P(S.totalEarned)],
      ['Suki you got to know', Object.keys(S.met).length + ' of ' + REGULARS.length], ['Jeeps on your line', 1 + S.fleet]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#ending').hidden = false; sfx.fanfare();
  }
  $('#e-close').addEventListener('click', () => { $('#ending').hidden = true; });

  function renderCustom() {
    const sw = $('#paints'); sw.innerHTML = '';
    PAINTS.forEach(([name, col], i) => {
      const b = el('button', 'paint' + (S.jeep.paint === i ? ' on' : ''), ''); b.style.background = col; b.title = `${name} · ${P(PAINT_COST)}`;
      b.setAttribute('aria-label', `Paint ${name}`);
      b.disabled = S.jeep.paint !== i && S.savings < PAINT_COST;
      b.onclick = () => { if (S.jeep.paint === i || S.savings < PAINT_COST) return; S.savings -= PAINT_COST; S.jeep.paint = i; save(); sfx.kaching(); showGarage(); };
      sw.appendChild(b);
    });
    $('#sign-in').value = S.jeep.sign;
    const dw = $('#decor'); dw.innerHTML = '';
    for (const [id, d] of Object.entries(DECOR)) {
      const has = S.jeep.decor[id];
      const b = el('button', 'deco' + (has ? ' on' : ''), has ? `✓ ${d.name}` : `${d.name} · ${P(d.cost)}`);
      b.disabled = has || S.savings < d.cost;
      b.onclick = () => { if (has || S.savings < d.cost) return; S.savings -= d.cost; S.jeep.decor[id] = true; save(); sfx.kaching(); showGarage(); };
      dw.appendChild(b);
    }
    drawPreview();
  }
  $('#sign-in').addEventListener('input', e => { const v = cleanSign(e.target.value); S.jeep.sign = v || 'BAYAN'; save(); drawPreview(); });
  function drawPreview() {
    const pc = $('#preview'), pctx = pc.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    pc.width = pc.clientWidth * dpr; pc.height = pc.clientHeight * dpr; pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pctx.clearRect(0, 0, pc.clientWidth, pc.clientHeight);
    const saved = ctx; ctx = pctx; drawJeep(pc.clientWidth / 2 - 6, pc.clientHeight - 6, Math.min(1, pc.clientHeight / 100), S.jeep); ctx = saved;
  }
  $('#opt-easy').addEventListener('change', e => { S.settings.easy = e.target.checked; save(); });

  // ================= HUD =================
  let hudT = 0;
  function updateHud(dt) {
    if (!R || R.over) return;
    hudT += dt; if (hudT < 0.1) return; hudT = 0;
    const b = S.owned ? fuelFor(R.route) : boundaryFor(S.day);
    $('#h-day').textContent = `${ROUTES[R.route].icon} Day ${S.day} · ${Math.max(0, Math.ceil(SHIFT_SECONDS - R.t))}s left`;
    $('#h-time').style.width = (100 - R.t / SHIFT_SECONDS * 100) + '%';
    $('#h-earn').textContent = P(R.earned);
    $('#h-earn').classList.toggle('short', R.earned < b);
    $('#h-bound').textContent = P(b); $('#h-blabel').textContent = S.owned ? 'gasolina' : 'boundary';
    $('#h-bprog').style.width = clamp(R.earned / b * 100, 0, 100) + '%';
    $('#h-pax').textContent = `🧍 ${R.onboard.length}/${capacity()}`;
    $('#h-rate').textContent = stars(R.rating);
    const called = R.onboard.filter(p => p.called).sort((a, c) => a.dest - c.dest)[0];
    $('#para').hidden = !called;
    if (called) {
      const d = called.dest - R.x;
      $('#para-d').textContent = d > DROP_ZONE ? `${Math.round(d / 10)} m` : d >= -DROP_ZONE ? '· STOP NOW' : '· lampas na!';
    }
  }

  // ================= drawing =================
  let ctx = cv.getContext('2d');
  // The street is drawn mirrored: the jeep drives right→left so the curb lane (top, by the sidewalk) is on its RIGHT,
  // like real keep-right Philippine traffic. All the drawing code below works in un-mirrored coordinates.
  const V = { w: 0, h: 0, k: 1, gy: 0, mirrored: false };
  const screenX = (x, camX) => V.w - (x - camX) * V.k;   // world x → real screen x
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    V.w = Math.max(1, cv.clientWidth); V.h = Math.max(1, cv.clientHeight);
    cv.width = V.w * dpr; cv.height = V.h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    V.k = clamp(Math.min(V.h / 620, V.w / (V.w < 760 ? 860 : 700)), 0.45, 1.4);   // zoom out on narrow (phone) screens
    // V.jx = distance from the jeep to the screen's RIGHT edge (the street is mirrored); on desktop the jeep sits just left of the change panel (top-right)
    V.jx = V.w < 760 ? V.w * 0.2 : Math.max(V.w * 0.32, Math.min(384 + 142 * V.k, V.w - 610 * V.k));   // ...but always show 600+ units of road ahead
    V.gy = V.h * (V.h > V.w ? 0.6 : 0.55);   // leave room under the lanes for the on-screen buttons
  }
  window.addEventListener('resize', resize);
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  function text(s, x, y, size, col, weight = 800) {
    ctx.fillStyle = col; ctx.font = `${weight} ${size}px "Avenir Next", "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ctx.getTransform().a < 0) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.fillText(s, 0, 0); ctx.restore(); } else ctx.fillText(s, x, y);
  }
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

  function drawPerson(x, y, p, waving, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -32); ctx.lineTo(-4, -2); ctx.moveTo(4, -32); ctx.lineTo(4, -2); ctx.stroke();
    ctx.fillStyle = p.shirt; ctx.beginPath(); ctx.roundRect(-11, -66, 22, 38, 7); ctx.fill();
    if (waving) {
      ctx.strokeStyle = p.shirt; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(8, -60); ctx.lineTo(18 + Math.sin(p.wave) * 4, -86); ctx.stroke();
      ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(18 + Math.sin(p.wave) * 4, -89, 4, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -77, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1e1612'; ctx.beginPath(); ctx.arc(0, -80, 10, Math.PI, 0); ctx.fill();
    ctx.restore();
  }

  function drawHut(cx, gy, k) {
    for (const sx of [-18, 0, 18]) rect(cx + sx * k - 1.5 * k, gy - 18 * k, 3 * k, 18 * k, '#8a6440');
    rect(cx - 26 * k, gy - 21 * k, 52 * k, 4 * k, '#8a6440');
    rect(cx - 22 * k, gy - 46 * k, 44 * k, 25 * k, '#d8b878');
    rect(cx - 6 * k, gy - 40 * k, 12 * k, 11 * k, '#4a3a28');
    ctx.fillStyle = '#b08d4f'; ctx.beginPath(); ctx.moveTo(cx - 34 * k, gy - 44 * k); ctx.lineTo(cx + 34 * k, gy - 44 * k); ctx.lineTo(cx, gy - 76 * k); ctx.closePath(); ctx.fill();
  }
  function drawTree(cx, gy, k) {
    rect(cx - 4 * k, gy - 50 * k, 8 * k, 50 * k, '#7a5a3a');
    ctx.fillStyle = '#4f9a55'; for (const [dx, dy, r] of [[0, -70, 26], [-18, -58, 18], [18, -58, 18]]) { ctx.beginPath(); ctx.arc(cx + dx * k, gy + dy * k, r * k, 0, TAU); ctx.fill(); }
  }
  function drawStall(x0, bw, b, k) {
    rect(x0 + 6 * k, gy0() - 30 * k, bw - 12 * k, 30 * k, '#a8743f');                       // table
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#e8c040', '#5a8a3a', '#c04a2a', '#d98b3a', '#8a5a9a'][(i + b.x | 0) % 5]; ctx.beginPath(); ctx.arc(x0 + 18 * k + i * (bw - 36 * k) / 4, gy0() - 34 * k, 6 * k, 0, TAU); ctx.fill(); }
    rect(x0 + 4 * k, gy0() - 92 * k, 3 * k, 62 * k, '#555'); rect(x0 + bw - 7 * k, gy0() - 92 * k, 3 * k, 62 * k, '#555');
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(x0 - 4 * k, gy0() - 78 * k); ctx.lineTo(x0 + bw + 4 * k, gy0() - 78 * k); ctx.lineTo(x0 + bw - 8 * k, gy0() - 98 * k); ctx.lineTo(x0 + 8 * k, gy0() - 98 * k); ctx.closePath(); ctx.fill();
    rect(x0 + bw * 0.15, gy0() - 74 * k, bw * 0.7, 15 * k, '#fff'); text(b.sign, x0 + bw / 2, gy0() - 66.5 * k, 10 * k, '#d23f2a');
  }
  const gy0 = () => V.gy;
  function drawJeep(x, y, s, look = S.jeep, rival = false) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const body = rival ? RIVAL.color : PAINTS[look.paint][1];
    rect(-88, -66, 154, 8, rival ? '#3a3a3a' : '#d23f2a');
    rect(-85, -58, 150, 44, body);
    rect(65, -40, 26, 26, '#c9ced2'); rect(88, -36, 4, 18, '#a0a6aa');
    // windows with passengers' heads
    const mine = !rival && look === S.jeep, cap = capacity(), n = rival ? 3 : mine && R ? R.onboard.length : 0, slots = 6;
    for (let i = 0; i < slots; i++) {
      rect(-78 + i * 23, -53, 18, 14, '#33363a');
      if (rival && i % 2 === 0) { ctx.fillStyle = '#a8704a'; ctx.beginPath(); ctx.arc(-69 + i * 23, -45, 5, 0, TAU); ctx.fill(); continue; }
      if (mine && R && R.onboard.length && i < Math.round(n / cap * slots)) {
        const p = R.onboard[i % R.onboard.length];
        const hb = Math.sin(R.x / 15 + i * 1.9) * Math.min(1, R.v / BASE_SPEED) * 1.6, hl = clamp(-R.accS * 0.006, -4, 4);   // bounce on bumps, lurch when braking
        const hx = -69 + i * 23 + hl, hy = -45 + hb;
        ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1e1612'; ctx.beginPath(); ctx.arc(hx, hy - 2, 5, Math.PI, 0); ctx.fill();
      }
    }
    rect(-85, -32, 150, 4, '#d23f2a'); rect(-85, -27, 150, 3, '#f2b632'); rect(-85, -23, 150, 2, '#1f5fa8');
    const sign = rival ? RIVAL.sign : look.sign || 'BAYAN';
    const sw = Math.max(60, sign.length * 7 + 14);
    rect(-sw / 2, -78, sw, 12, '#fff'); text(sign, 0, -72, 9, '#d23f2a');
    if (!rival && look.decor.stickers) { text('GOD BLESS', -20, -18, 7, '#1f5fa8'); ctx.fillStyle = '#f2b632'; for (const sx2 of [-74, 50]) { ctx.beginPath(); ctx.arc(sx2, -20, 3, 0, TAU); ctx.fill(); } }
    if (!rival && look.decor.lights) { const tt = performance.now() / 200; for (let i = 0; i < 12; i++) { ctx.fillStyle = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0'][(i + Math.floor(tt)) % 4]; ctx.beginPath(); ctx.arc(-84 + i * 13, -60, 2, 0, TAU); ctx.fill(); } }
    if (rival || look.decor.horses) {   // chrome horses on the hood
      ctx.fillStyle = '#e8eaec';
      for (const hx of rival ? [0] : [0, -9]) { ctx.beginPath(); ctx.moveTo(72 + hx, -40); ctx.lineTo(80 + hx, -52); ctx.lineTo(86 + hx, -50); ctx.lineTo(82 + hx, -40); ctx.fill(); }
    }
    rect(89, -26, 4, 5, '#ffe9a0');
    for (const wx of [-55, 52]) {
      ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(wx, -12, 11, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(wx, -12); ctx.rotate(R ? R.x / 11 : 0);
      ctx.fillStyle = '#9aa'; ctx.fillRect(-4, -1.2, 8, 2.4); ctx.fillRect(-1.2, -4, 2.4, 8); ctx.restore();
    }
    ctx.restore();
  }

  function drawVehicle(c, x, y, k) {
    const s = 1.25 * k;
    if (c.kind === 'rival') {
      drawJeep(x, y, s, null, true);
      if (c.say) { ctx.font = `800 ${13 * k}px "Avenir Next", "Trebuchet MS", sans-serif`; const tw = ctx.measureText(c.say).width + 16 * k, by = y - 112 * k - c.sayT * 12 * k;
        ctx.fillStyle = '#fff3e0'; ctx.beginPath(); ctx.roundRect(x - tw / 2, by - 12 * k, tw, 24 * k, 8 * k); ctx.fill(); text(c.say, x, by, 13 * k, '#b4501a'); }
      return;
    }
    if (c.kind === 'jeep') { drawJeep(x, y, s, c.look); return; }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const wheel = wx => { ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(wx, -9, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#999'; ctx.beginPath(); ctx.arc(wx, -9, 3, 0, TAU); ctx.fill(); };
    if (c.kind === 'trike') {
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.roundRect(-38, -54, 50, 40, 6); ctx.fill();
      rect(-40, -60, 56, 6, '#2a2a2a'); rect(-30, -48, 30, 14, '#33363a');
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(12, -16); ctx.lineTo(30, -26); ctx.lineTo(34, -38); ctx.stroke();
      ctx.fillStyle = '#2f6fb0'; ctx.beginPath(); ctx.roundRect(4, -52, 12, 22, 5); ctx.fill();
      ctx.fillStyle = '#9a6a45'; ctx.beginPath(); ctx.arc(10, -58, 5.5, 0, TAU); ctx.fill();
      wheel(-22); wheel(30);
    } else if (c.kind === 'moto') {
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, -12); ctx.lineTo(-4, -26); ctx.lineTo(18, -26); ctx.lineTo(26, -12); ctx.moveTo(18, -26); ctx.lineTo(14, -40); ctx.stroke();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.roundRect(-14, -34, 26, 10, 4); ctx.fill();
      ctx.fillStyle = '#2f3a4a'; ctx.beginPath(); ctx.roundRect(-8, -60, 14, 26, 5); ctx.fill();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(-1, -66, 8, 0, TAU); ctx.fill(); rect(1, -68, 8, 5, '#33363a');   // helmet + visor
      wheel(-24); wheel(26);
    } else if (c.kind === 'car') {
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.roundRect(-50, -34, 100, 22, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-30, -34); ctx.lineTo(-18, -52); ctx.lineTo(22, -52); ctx.lineTo(36, -34); ctx.fill();
      rect(-14, -48, 16, 13, '#bfe3f2'); rect(6, -48, 16, 13, '#bfe3f2'); rect(47, -28, 4, 5, '#ffe9a0');
      wheel(-30); wheel(30);
    } else {
      rect(-94, -78, 188, 64, '#2e7d4f'); rect(-94, -30, 188, 6, '#f2b632');
      for (let i = 0; i < 7; i++) rect(-86 + i * 25, -70, 19, 18, '#bfe3f2');
      rect(-60, -78, 120, 9, '#fff'); text('BUS', 0, -73.5, 8, '#2e7d4f');
      wheel(-62); wheel(62);
    }
    if (c.stopT > 0 && Math.floor(performance.now() / 250) % 2) { ctx.fillStyle = '#ffa500'; ctx.beginPath(); ctx.arc(c.kind === 'bus' ? -92 : -48, -24, 4, 0, TAU); ctx.fill(); }   // hazard lights
    ctx.restore();
  }

  const DEMO = { blds: [] };
  for (let x = -900, i = 0; i < 14; i++) { const bw = 170 + (i * 53) % 120; DEMO.blds.push({ x, w: bw, h: 110 + (i * 37) % 100, col: BUILD_COLS[i % BUILD_COLS.length], sign: SIGNS[i % SIGNS.length], awn: i % 2 ? '#d23f2a' : null }); x += bw + 20; }
  function render() {
    const sh = V.shake || 0, shx = sh ? rnd(-sh, sh) : 0, shy = sh ? rnd(-sh, sh) * 0.6 : 0;
    ctx.save(); ctx.translate(V.w + shx, shy); ctx.scale(-1, 1); V.mirrored = true;
    try { drawWorld(); } finally { ctx.restore(); V.mirrored = false; }
    const { k } = V, jx = V.w - V.jx;   // real screen box of the jeep (front now points left)
    V.jeepBox = { left: jx - 116 * 1.25 * k, right: jx + 110 * 1.25 * k, top: V.jeepBox.top, bottom: V.jeepBox.bottom };
  }
  function drawWorld() {
    const { w, h, k, gy } = V;
    const world = R || DEMO;
    const camX = (R ? R.x : 0) - V.jx / k;
    const sx = x => (x - camX) * k;
    const prog = R ? R.t / SHIFT_SECONDS : 0;
    const dusk = clamp((prog - 0.65) / 0.35, 0, 1);
    // sky (morning → late afternoon over the shift)
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, mix('#5bb8e8', '#e98a5f', dusk)); g.addColorStop(1, mix('#bfe8f5', '#f9d48b', dusk));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (!(R && R.rain)) { ctx.fillStyle = 'rgba(255,236,150,0.9)'; ctx.beginPath(); ctx.arc(w * 0.82, h * (0.16 + dusk * 0.18), 26 * k, 0, TAU); ctx.fill(); }
    const theme = R ? ROUTES[R.route].theme : ROUTES[S.route].theme;
    if (theme === 'barrio') {   // rolling hills
      for (const [col, amp, base, par] of [['#a6d48f', 28, 0.2, 0.1], ['#7cbf6b', 18, 0.1, 0.25]]) {
        ctx.fillStyle = mix(col, '#b08860', dusk * 0.4); ctx.beginPath(); ctx.moveTo(0, gy);
        for (let x = 0; x <= w; x += 20) { const wx = x + camX * par * k; ctx.lineTo(x, gy - h * base - Math.sin(wx / 160) * amp * k - Math.sin(wx / 63) * amp * 0.4 * k); }
        ctx.lineTo(w, gy); ctx.fill();
      }
    } else {                    // skyline (taller and denser in the city)
      const tall = theme === 'city', step = tall ? 90 : 120;
      ctx.fillStyle = mix(tall ? '#93a7bb' : '#a9bfd0', '#c09090', dusk * 0.6);
      const off = (camX * 0.15 * k) % step;
      for (let i = -1; i < w / step + 2; i++) {
        const bx = i * step - off, seed = Math.floor((camX * 0.15 * k) / step) + i;
        const bh = (tall ? 140 : 60) + ((seed * 9301 + 49297) % 233280) / 233280 * (tall ? 220 : 120);
        ctx.fillRect(bx, gy - bh * k - 40 * k, step - 18, bh * k + 40 * k);
      }
    }
    // buildings along the street
    for (const b of world.blds) {
      const x0 = sx(b.x), bw = b.w * k, bh = (b.h || 0) * k;
      if (x0 > w || x0 + bw < 0) continue;
      if (b.kind === 'hut') { drawHut(x0 + bw / 2, gy, k); continue; }
      if (b.kind === 'tree') { drawTree(x0 + bw / 2, gy, k * (0.8 + (b.x % 7) / 20)); continue; }
      if (b.kind === 'stall') { drawStall(x0, bw, b, k); continue; }
      if (b.kind === 'fence') { ctx.fillStyle = '#9a7a55'; for (let fx = 0; fx < bw; fx += 12 * k) ctx.fillRect(x0 + fx, gy - 34 * k, 4 * k, 34 * k); ctx.fillRect(x0, gy - 28 * k, bw, 3 * k); ctx.fillRect(x0, gy - 14 * k, bw, 3 * k); continue; }
      rect(x0, gy - bh, bw, bh, b.col);
      rect(x0 - 3, gy - bh - 5 * k, bw + 6, 6 * k, '#7a5a40');
      rect(x0 + bw * 0.1, gy - bh + 8 * k, bw * 0.8, 20 * k, '#fff');
      text(b.sign, x0 + bw / 2, gy - bh + 18 * k, Math.min(13 * k, bw / b.sign.length * 1.5), '#d23f2a');
      for (let i = 0; i < Math.floor(bw / (34 * k)); i++) rect(x0 + 10 * k + i * 34 * k, gy - bh + 40 * k, 20 * k, 22 * k, '#cfe8f3');
      if (b.awn) { for (let i = 0; i < Math.floor(bw / (16 * k)); i++) rect(x0 + i * 16 * k, gy - 62 * k, 16 * k, 14 * k, i % 2 ? '#fff' : b.awn); }
      rect(x0 + bw / 2 - 14 * k, gy - 46 * k, 28 * k, 46 * k, '#6b4a30');
    }
    // sidewalk + road
    const sw = 26 * k;
    rect(0, gy, w, sw, theme === 'barrio' ? '#c9b48a' : theme === 'city' ? '#bdbdbd' : '#cbbda4');
    rect(0, gy + sw, w, h - gy - sw, theme === 'barrio' ? '#6b655c' : theme === 'city' ? '#4a4846' : '#5c5853');
    const roadTop = gy + sw, roadH = h - roadTop;
    // both lanes sit above the button area at the bottom of the screen
    // the curb (boarding) lane is the upper one, right next to the sidewalk; the outer (overtaking) lane is below it
    const outerY = Math.max(roadTop + 110 * k, h - 150), curbY = roadTop + (outerY - roadTop) * 0.42;
    V.curbY = curbY; V.outerY = outerY;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';                  // lane divider
    const ry = (curbY + outerY) / 2 - 22 * k, dash = 60 * k, start = -((camX * k) % dash);
    for (let x = start - dash; x < w; x += dash) ctx.fillRect(x, ry, dash / 2, 3);
    const laneYOf = t => curbY + (outerY - curbY) * t;
    const laneY = laneYOf(R ? R.laneT : 0);
    const oncY = Math.min(laneYOf(2), h - 6 * k);   // oncoming lane, below the centre line
    V.oncY = oncY;
    const cy = (outerY + oncY) / 2 - 22 * k;            // double yellow centre line
    rect(0, cy - 3 * k, w, 2.5 * k, '#f2c94c'); rect(0, cy + 2 * k, w, 2.5 * k, '#f2c94c');
    if (R) {
      // junction sign before a fork, and a name sign where a turned-into road begins
      for (const f of R.forks) {
        const x = sx(f.x); if (x < -120 || x > w + 120) continue;
        rect(x - 3, gy - 120 * k, 6, 120 * k, '#555');
        rect(x - 78 * k, gy - 150 * k, 156 * k, 30 * k, '#2e7d4f');
        text('⬅ PALENGKE   SHORTCUT ➡', x, gy - 135 * k, 10 * k, '#fff');
      }
      for (const g of R.segs) {
        const x = sx(g.from + 60); if (x < -120 || x > w + 120) continue;
        rect(x - 3, gy - 110 * k, 6, 110 * k, '#555');
        rect(x - 60 * k, gy - 138 * k, 120 * k, 28 * k, g.type === 'palengke' ? '#d23f2a' : '#1f5fa8');
        text(SEGMENTS[g.type].name.toUpperCase(), x, gy - 124 * k, 13 * k, '#fff');
      }
      // stop signs ("sakayan")
      for (const s of R.signs) {
        const x = sx(s.x); if (x < -60 || x > w + 60) continue;
        rect(x - 2, gy - 70 * k, 4, 70 * k, '#555');
        rect(x - 26 * k, gy - 92 * k, 52 * k, 22 * k, '#1f5fa8'); text('SAKAYAN', x, gy - 81 * k, 9 * k, '#fff');
      }
      // stoplights + stop lines
      for (const L of R.lights) {
        const x = sx(L.x); if (x < -60 || x > w + 60) continue;
        rect(x - 2, gy + sw, 5, h - gy - sw, '#f4f4f4');
        rect(x + 8 * k, gy - 120 * k, 5 * k, 120 * k, '#444');
        rect(x + 2 * k, gy - 150 * k, 17 * k, 44 * k, '#222');
        const st = lightState(L);
        [['red', '#ff3b30'], ['yellow', '#ffcc00'], ['green', '#34c759']].forEach(([n, c], i) => {
          ctx.fillStyle = st === n ? c : '#3a3a3a'; ctx.beginPath(); ctx.arc(x + 10.5 * k, gy - 142 * k + i * 14 * k, 5 * k, 0, TAU); ctx.fill();
        });
      }
      // "para" stop markers on the road
      for (const p of R.onboard) {
        if (!p.called) continue;
        const x = sx(p.dest);
        ctx.fillStyle = 'rgba(210,63,42,0.28)'; ctx.fillRect(x - DROP_ZONE * k, gy + sw, DROP_ZONE * 2 * k, h - gy - sw);
        ctx.strokeStyle = '#d23f2a'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(x, gy + sw); ctx.lineTo(x, h); ctx.stroke(); ctx.setLineDash([]);
        text('PARA', x, gy + sw + 14 * k, 13 * k, '#fff');
      }
      // people
      for (const p of R.waiting) {
        const x = sx(p.x); if (x < -40 || x > w + 40) continue;
        if (p.state === 'alight') { ctx.globalAlpha = Math.max(0, 1 - p.t / 1.4); drawPerson(x - p.t * 30 * k, gy + 14 * k, p, false, k * 0.95); ctx.globalAlpha = 1; continue; }
        if (p.state === 'left') { ctx.globalAlpha = 0.5; }
        drawPerson(x, gy + 14 * k, p, p.state === 'wait' && (p.x - R.x < 900 || p.noticed), k * (p.kid ? 0.75 : 0.95));
        if (p.say) {
          ctx.font = `800 ${12 * k}px "Avenir Next", "Trebuchet MS", sans-serif`;
          const tw = ctx.measureText(p.say).width + 14 * k, by = gy - 96 * k - p.sayT * 10 * k;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - tw / 2, by - 11 * k, tw, 22 * k, 8 * k); ctx.fill();
          text(p.say, x, by, 12 * k, '#3a2817');
        }
        ctx.globalAlpha = 1;
      }
    }
    // vehicles and the jeepney, far (upper, curb) lane first
    const jx = V.jx, jy = laneY;
    const speedF = R ? Math.min(1, R.v / BASE_SPEED) : 0;
    const bob = R ? Math.sin(R.x / 19) * speedF * 1.6 * k + Math.sin(R.x / 7.3) * speedF * 0.6 * k : 0;   // road bumps
    const pitch = R ? clamp(R.accS * 0.00011, -0.035, 0.035) : 0;                                       // nose dips when braking, lifts when pulling away
    const things = [{ t: R ? R.laneT : 0, draw: () => { ctx.save(); ctx.translate(jx, jy); ctx.rotate(-pitch); drawJeep(0, bob, 1.25 * k); ctx.restore(); } }];
    if (R) for (const c of R.cars) {
      const x = sx(c.x); if (x < -300 || x > w + 300) continue;
      things.push({ t: c.laneT, draw: () => drawVehicle(c, x, laneYOf(c.laneT), k) });
    }
    if (R) for (const c of R.oncoming) {   // facing the other way
      const x = sx(c.x); if (x < -300 || x > w + 300) continue;
      things.push({ t: 2, draw: () => { ctx.save(); ctx.translate(x, oncY); ctx.scale(-1, 1); drawVehicle(c, 0, 0, k); ctx.restore(); } });
    }
    things.sort((a, b) => a.t - b.t).forEach(o => o.draw());
    // "mirror" warning: something fast coming up behind in the outer lane (behind = off the right edge of the real screen)
    if (R) {
      const p = R.cars.find(c => c.passer && c.x < R.x && R.x - c.x < PASSERS.warn && sx(c.x + c.len / 2) < 0);
      if (p) {
        const bx = 8 * k, by = outerY - 58 * k, blink = Math.floor(performance.now() / 220) % 2;
        ctx.fillStyle = blink ? '#d23f2a' : '#f08a3c'; ctx.beginPath(); ctx.roundRect(bx, by, 74 * k, 30 * k, 9 * k); ctx.fill();
        text('◀ ' + (p.kind === 'moto' ? '🏍' : '🚗'), bx + 37 * k, by + 15 * k, 15 * k, '#fff');
        V.passWarn = true;
      } else V.passWarn = false;
    }
    if (R) for (const p of R.fx) {
      const x = sx(p.x), y = laneYOf(p.lt) + p.y * k, a = 1 - p.t / p.life;
      if (x < -60 || x > w + 60) continue;
      if (p.kind === 'smoke' || p.kind === 'dust') {
        ctx.fillStyle = p.kind === 'dust' ? `rgba(150,130,105,${0.45 * a})` : p.dark ? `rgba(70,70,75,${0.4 * a})` : `rgba(150,150,155,${0.3 * a})`;
        ctx.beginPath(); ctx.arc(x, y, (p.r + p.t * 14) * k, 0, TAU); ctx.fill();
      } else if (p.kind === 'spark') { ctx.fillStyle = p.col; ctx.globalAlpha = a; ctx.fillRect(x - 3 * k, y - 3 * k, 6 * k, 6 * k); ctx.globalAlpha = 1; }
      else if (p.kind === 'money') {
        ctx.globalAlpha = Math.min(1, a * 1.6); ctx.font = `900 ${20 * k}px "Avenir Next", "Trebuchet MS", sans-serif`;
        ctx.lineWidth = 4 * k; ctx.strokeStyle = '#fff'; ctx.save(); ctx.translate(x, y); if (ctx.getTransform().a < 0) ctx.scale(-1, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(p.text, 0, 0); ctx.fillStyle = p.col; ctx.fillText(p.text, 0, 0); ctx.restore(); ctx.globalAlpha = 1;
      }
    }
    V.jeepBox = { left: jx - 110 * 1.25 * k, right: jx + 116 * 1.25 * k, top: jy - 98 * 1.25 * k, bottom: jy };
    // speech bubbles from the jeep
    if (R) R.bubbles.forEach((b, i) => {
      const y = jy - 120 * k - b.t * 22 * k - (R.bubbles.length - 1 - i) * 30 * k, x = jx + b.dx * k;
      ctx.globalAlpha = Math.max(0, 1 - b.t / 1.6);
      ctx.font = `800 ${14 * k}px "Avenir Next", "Trebuchet MS", sans-serif`;
      const tw = ctx.measureText(b.text).width + 18 * k;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 14 * k, tw, 26 * k, 9 * k); ctx.fill();
      text(b.text, x, y - 1 * k, 14 * k, '#3a2817');
      ctx.globalAlpha = 1;
    });
    if (dusk > 0) { ctx.fillStyle = `rgba(80,30,10,${dusk * 0.12})`; ctx.fillRect(0, 0, w, h); }
    if (R && R.rain) {
      ctx.fillStyle = 'rgba(60,70,90,0.18)'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(210,225,245,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i < 140; i++) { const rx = (i * 97 + R.t * 160) % (w + 40) - 20, ry2 = (i * 211 + R.t * 820) % h; ctx.moveTo(rx, ry2); ctx.lineTo(rx - 5, ry2 + 15); }
      ctx.stroke();
    }
    if (R && R.turnFx > 0) {   // a quick "turning" whoosh
      const a = R.turnFx / 0.7;
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineWidth = 3;
      for (let i = 0; i < 14; i++) { const y = (i * 53 + R.t * 900) % h, x = (i * 97) % w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 160 * a, y + 30 * a); ctx.stroke(); }
    }
  }

  // ================= loop =================
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    step(dt); render(); updateHud(dt); updateEngine();
    requestAnimationFrame(frame);
  }

  // ================= boot =================
  resize();
  showGarage();
  if (location.hash === '#debug') window.__jeep = { get R() { return R; }, get S() { return S; }, consts: { JEEP_MID, JEEP_FRONT, BOARD_RANGE, DROP_ZONE, BRAKE, STOP_V }, lightState: L => lightState(L) };  // read-only, for playtesting
  window.addEventListener('pagehide', save);
  requestAnimationFrame(frame);
})();

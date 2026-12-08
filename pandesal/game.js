// Pandesal sa Umaga: renderer, loop, input, camera, HUD, mini-map, title/summary/pause screens, test hooks.
(() => {
  const W = window.WORLD, B = window.BIKE, R = window.ROUTE, CA = window.CAREER, E = CA.ECON, N = window.NPC;
  const $ = s => document.querySelector(s);
  const peso = n => (n < 0 ? '−₱' : '₱') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch) document.body.classList.add('touch');
  window.applyLang();

  // ---------- renderer, scene (from Jeepney City; real shadow maps stay off) ----------
  const canvas = $('#c');
  const BaseCanvasTexture = THREE.CanvasTexture;   // canvas textures hold sRGB colours
  THREE.CanvasTexture = class extends BaseCanvasTexture { constructor(...a) { super(...a); this.colorSpace = THREE.SRGBColorSpace; } };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.setPixelRatio(Math.min(touch ? 1.5 : 2, devicePixelRatio || 1));   // phones and iPads: fewer pixels
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14203f);
  scene.fog = new THREE.Fog(0x14203f, 25, 120);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a9a70, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b8, 1); sun.position.set(80, 40, 60); scene.add(sun);
  W.build(scene); R.init(scene); N.init(scene); B.npcHit = N.hit;
  const bike = B.make(); scene.add(bike);
  // the panaderya's return ring: shown once you have ridden away
  const HOME_R = W.HOME_R, LEAVE_R = 12;
  const home = new THREE.Mesh(new THREE.RingGeometry(HOME_R - 0.4, HOME_R, 40), new THREE.MeshBasicMaterial({ color: 0x66e07a, transparent: true, opacity: 0.55, depthWrite: false }));
  home.rotation.x = -Math.PI / 2; home.position.set(W.HOME.x, 0.06, W.HOME.z); home.visible = false; scene.add(home);
  // gentle mode: an arrow over the bike points to the next gate (or home)
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd54f }));
  arrow.geometry.rotateX(Math.PI / 2); arrow.visible = false; scene.add(arrow);

  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------- state ----------
  const P = { x: W.START.x, z: W.START.z, h: W.START.h, v: 0, bags: 0, bumps: 0, odo: 0, lean: 0, left: false };
  let playing = false, paused = false, camYaw = P.h, last = null;
  const D = CA.D;

  // ---------- input ----------
  const keys = { up: false, down: false, left: false, right: false };
  const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  addEventListener('keydown', e => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; B.joy.used = false; e.preventDefault(); }
    if (e.code === 'Space' && playing && !paused) { call(); e.preventDefault(); }
    if ((e.code === 'KeyP' || e.code === 'Escape') && playing) setPause(!paused);
  });
  addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('contextmenu', e => e.preventDefault());   // no long-press menus
  B.bindJoystick(canvas, () => playing && !paused);

  // ---------- toasts ----------
  let toastT = null;
  function toast(html, kind = '') {
    $('#toasts').innerHTML = `<span class="toast ${kind}">${html}</span>`;
    clearTimeout(toastT); toastT = setTimeout(() => { $('#toasts').textContent = ''; }, 3200);
  }

  // ---------- sound: WebAudio bell and rooster, speechSynthesis for the call (falls back to just the bell) ----------
  let ac = null;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
  function tone(type, f0, f1, t0, len, vol) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
  }
  const bell = () => { tone('sine', 2100, 2000, 0, 0.5, 0.25); tone('sine', 2100, 2000, 0.16, 0.6, 0.2); };
  const crow = vol => { if (vol < 0.02) return; [[500, 700, 0, 0.12], [520, 720, 0.16, 0.12], [600, 900, 0.34, 0.2], [900, 520, 0.56, 0.55]].forEach(([a, b, t, l]) => tone('sawtooth', a, b, t, l, 0.08 * vol)); };
  function speak(text) {
    if (!window.speechSynthesis || speechSynthesis.speaking) return;   // never queue up a backlog of voices
    const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => /fil|tl/i.test(v.lang)) || vs.find(v => /en-PH/i.test(v.lang)) || null;
    u.rate = 0.9; u.pitch = 1.2; u.volume = 0.9; speechSynthesis.speak(u);
  }

  // ---------- calling "Pandesaaal!" ----------
  let lastCall = -9;
  function call() {
    if (!playing || paused || D.t - lastCall < 0.8) return [];
    lastCall = D.t; bell(); speak('Pandesaaal!');
    const sold = R.call(P, D.t, w => CA.sold(w));
    if (sold.length) { const pay = sold.reduce((a, w) => a + w.pay, 0); toast(T(`🙋 ${sold.length > 1 ? sold.length + ' buyers' : 'A buyer'}! <b>+${peso(pay)}</b>`, `🙋 May bumili! <b>+${peso(pay)}</b>`), 'good'); }
    else if (P.bags < 1) toast(T('🧺 No bags left to sell.', '🧺 Ubos na ang supot.'));
    else toast(T('📣 Pandesaaal! (people waving within 12 m buy a bag)', '📣 Pandesaaal! (bibili ang kumakaway na malapit)'));
    $('#call').classList.remove('ring'); void $('#call').offsetWidth; $('#call').classList.add('ring');
    return sold;
  }

  // ---------- the day ----------
  function startDay() {
    const C = CA.C();
    const orders = R.start(C.day);
    Object.assign(P, { x: W.START.x, z: W.START.z, h: W.START.h, v: 0, bumps: 0, odo: 0, lean: 0, left: false });
    P.bags = CA.startDay(orders, R.wavers());
    N.reset(); B.joy.used = false; lastCall = -9; audio();
    camYaw = P.h; home.visible = false; arrow.visible = !!D.gentle;
    playing = true; paused = false;
    $('#title').hidden = $('#summary').hidden = $('#pausemenu').hidden = true; $('#hud').hidden = false;
    toast(T(`🥖 Loaded ${P.bags} bags (${peso(-D.cost)}). Hang them on the gates with a sign before sunrise!`,
      `🥖 ${P.bags} supot ang karga (${peso(-D.cost)}). Isabit sa mga gate na may karatula bago sumikat ang araw!`));
    hud();
  }
  function onHang(o) {
    const p = CA.hung(o);
    toast(p.warm ? T(`✅ ${o.bags} warm ${o.bags > 1 ? 'bags' : 'bag'}: <b>+${peso(p.pay)}</b>${p.tip ? ' (with a ₱' + p.tip + ' tip)' : ''}`, `✅ ${o.bags} mainit na supot: <b>+${peso(p.pay)}</b>${p.tip ? ' (may tip na ₱' + p.tip + ')' : ''}`)
      : T(`🥶 Cold bread: <b>+${peso(p.pay)}</b>`, `🥶 Malamig na: <b>+${peso(p.pay)}</b>`), p.warm ? 'good' : 'bad');
    if (R.orders().every(q => q.hung)) setTimeout(() => playing && toast(T('🏠 All delivered! Ride back to the panaderya.', '🏠 Naihatid lahat! Bumalik sa panaderya.'), 'good'), 1500);
  }
  function endDay() {
    playing = false; joyReset();
    const S = CA.endDay(P.bags);
    G.lastSummary = S;
    const row = (label, val, cls = '') => `<tr class="${cls}"><td>${label}</td><td data-v="${val}" class="${val < 0 ? 'neg' : val > 0 ? 'pos' : ''}">${peso(val)}</td></tr>`;
    $('#sum-title').textContent = T(`Day ${S.day} done!`, `Tapos na ang Araw ${S.day}!`);
    $('#sum-body').innerHTML =
      row(T(`Bread bought: ${S.loaded} bags × ₱${E.BAG_COST}`, `Binili: ${S.loaded} supot × ₱${E.BAG_COST}`), -S.cost) +
      row(T(`Warm: ${S.warmBags} bags × ₱${E.WARM}`, `Mainit: ${S.warmBags} supot × ₱${E.WARM}`), S.warmPay) +
      row(T('Tips (hung before 5:50)', 'Tip (bago mag-5:50)'), S.tips) +
      row(T(`Cold: ${S.coldBags} bags × ₱${E.COLD}`, `Malamig: ${S.coldBags} supot × ₱${E.COLD}`), S.coldPay) +
      row(T(`Buyers who waved: ${S.waverBags}`, `Kumaway na bumili: ${S.waverBags}`), S.waverPay) +
      row(S.gentle ? T(`Left over: ${S.leftBags} bags (taken back)`, `Natira: ${S.leftBags} supot (ibinalik)`) : T(`Left over: ${S.leftBags} bags`, `Natira: ${S.leftBags} supot`), S.refund) +
      row(T('<b>Take-home</b>', '<b>Iuuwi</b>'), S.net, 'total') +
      row(T('Savings', 'Ipon'), S.savings, 'total');
    $('#hud').hidden = true; $('#summary').hidden = false;
  }
  function showTitle() {
    const C = CA.C();
    D.t = 0; playing = false; arrow.visible = false;   // the title shows the 5 AM navy sky
    $('#t-day').textContent = T(`Day ${C.day}`, `Araw ${C.day}`); $('#t-money').textContent = peso(C.money);
    $('#gentle').setAttribute('aria-pressed', C.gentle); $('#gentle').classList.toggle('on', C.gentle);
    $('#summary').hidden = true; $('#title').hidden = false; $('#hud').hidden = true;
  }
  function setPause(v) { paused = v; $('#pausemenu').hidden = !v; if (v) joyReset(); }
  function joyReset() { B.joy.id = null; B.joy.x = B.joy.y = 0; $('#joy').hidden = true; }
  $('#start').onclick = startDay;
  $('#gentle').onclick = () => { const C = CA.C(); C.gentle = !C.gentle; CA.save(); showTitle(); };
  $('#call').onclick = () => call();
  $('#sum-next').onclick = showTitle;
  $('#pause').onclick = () => setPause(true);
  $('#p-resume').onclick = () => setPause(false);

  // ---------- one fixed step of the game ----------
  function step(dt) {
    if (!playing || paused) return;
    const anyKey = keys.up || keys.down || keys.left || keys.right, j = anyKey ? null : B.joyInput();   // keys win over the stick
    const inp = j || { pedal: keys.up ? 1 : 0, brake: keys.down, steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0) };
    if (N.update(dt, D.t, P, E.DAY_S, (r, d) => crow(Math.max(0, 1 - d / 45))) === 'store') toast(T('🏪 5:30: the sari-sari store is open.', '🏪 5:30: bukas na ang sari-sari store.'));
    B.step(P, inp, dt);
    R.update(P, D.t, onHang);
    D.t = D.gentle ? Math.max(D.t, Math.min(E.GENTLE_STOP_S, D.t + dt)) : D.t + dt;   // gentle: the clock stops at 5:45
    const dHome = Math.hypot(P.x - home.position.x, P.z - home.position.z);
    if (!P.left && dHome > LEAVE_R) { P.left = true; home.visible = true; }
    if (D.t >= E.DAY_S && !D.sunrise) { D.sunrise = true; toast(T('☀️ Sunrise! The bread is cold now: ₱15 a bag. Ride home!', '☀️ Sumikat na ang araw! Malamig na ang tinapay: ₱15 bawat supot. Uwi na!'), 'bad'); }
    if (D.t >= E.DAY_S + E.LATE_S / 2 && !D.warned) { D.warned = true; toast(T('⏰ 6:05! The day ends at 6:10. Ride home!', '⏰ 6:05 na! Tapos ang araw sa 6:10. Uwi na!'), 'bad'); }
    // never end the day while an order gate is in reach (hanging it comes first); with orders left, riding through
    // the home ring does not end the day, only stopping in it does
    const home_ = P.left && dHome < HOME_R && !R.gateNear(P) && (P.v < 1 || R.orders().every(o => o.hung));
    if (home_ || D.t >= E.DAY_S + E.LATE_S) endDay();
    if (arrow.visible) {   // gentle: point at the nearest unhung gate, or home
      const os = R.orders().filter(o => !o.hung), tgt = os.length ? os.sort((a, b) => Math.hypot(a.h.gate.x - P.x, a.h.gate.z - P.z) - Math.hypot(b.h.gate.x - P.x, b.h.gate.z - P.z))[0].h.gate : home.position;
      arrow.position.set(P.x, 3.3, P.z); arrow.rotation.y = Math.atan2(tgt.x - P.x, tgt.z - P.z); G.arrowTo = tgt;
    }
  }

  // ---------- camera: chase cam that swings behind the bike ----------
  function placeCamera(dt) {
    const d = Math.atan2(Math.sin(P.h - camYaw), Math.cos(P.h - camYaw));
    camYaw += d * Math.min(1, dt * 3);
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    camera.position.set(P.x - fx * 6, 3.8, P.z - fz * 6);
    camera.lookAt(P.x + fx * 5, 0.9, P.z + fz * 5);
  }
  function showcase(t) {   // title screen: a slow orbit over the sleeping barangay
    camera.position.set(Math.cos(t * 0.05) * 70, 32, Math.sin(t * 0.05) * 70); camera.lookAt(0, 0, 0);
  }

  // ---------- sky ----------
  function light() {
    const s = CA.sky(D.t);
    scene.background.copy(s.col); scene.fog.color.copy(s.col);
    hemi.intensity = s.i; sun.intensity = s.i * 0.6;
    sun.color.setHex(0xffe2b8).lerp(s.col, 0.4);
    W.setDark(s.dark);
  }

  // ---------- HUD + mini-map ----------
  const mapCtx = $('#map').getContext('2d');
  function hud() {
    $('#clock').textContent = CA.clockText(Math.min(D.t, E.DAY_S + E.LATE_S));
    $('#clock').classList.toggle('cold', D.t >= E.DAY_S);
    $('#money').textContent = peso(CA.C().money);
    $('#call').classList.toggle('hot', R.waiting().some(w => Math.hypot(P.x - w.h.gate.x, P.z - w.h.gate.z) <= R.CALL_R));
    $('#bags').textContent = P.bags;
    const os = R.orders(); $('#done').textContent = `${os.filter(o => o.hung).length}/${os.length}`;
    // mini-map, north up
    const g = mapCtx, S = 160, k = S / (W.SIZE + 10), X = x => S / 2 + x * k;
    g.fillStyle = '#5f8f4a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#55555c'; g.fillRect(X(-W.HALF), X(-W.HALF), W.SIZE * k, W.SIZE * k);
    for (const b of W.blocks) { g.fillStyle = b.kind === 'court' ? '#b8603a' : '#d8cdb5'; g.fillRect(X(b.x - W.BLOCK / 2), X(b.z - W.BLOCK / 2), W.BLOCK * k, W.BLOCK * k); }
    g.fillStyle = '#9a958a'; for (const e of W.eskinita) g.fillRect(X(e.x0), X(e.z0), (e.x1 - e.x0) * k, (e.z1 - e.z0) * k);
    g.fillStyle = '#e07a2e'; g.fillRect(X(W.panaderya.x) - 6, X(W.panaderya.z) - 4, 12, 8);
    g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const o of os) if (!o.hung) { g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(X(o.h.gate.x), X(o.h.gate.z), 6, 0, 7); g.fill(); g.fillStyle = '#2b2118'; g.fillText(o.bags, X(o.h.gate.x), X(o.h.gate.z) + 0.5); }
    g.fillStyle = '#4fc3f7'; for (const w of R.waiting()) { g.beginPath(); g.arc(X(w.h.gate.x), X(w.h.gate.z), 4, 0, 7); g.fill(); }
    g.save(); g.translate(X(P.x), X(P.z)); g.rotate(-P.h); g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, 7); g.lineTo(-5, -5); g.lineTo(5, -5); g.closePath(); g.fill(); g.stroke(); g.restore();
  }

  // ---------- loop ----------
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, last === null ? 0 : (now - last) / 1000); last = now;
    if (!G.freeCam) {
      if (playing) {
        // fixed 50 Hz steps so riding feels the same at any frame rate
        G.acc = (G.acc || 0) + dt; while (G.acc >= 0.02) { step(0.02); G.acc -= 0.02; }
        placeCamera(dt);
      } else showcase(now / 1000);
    }
    B.animate(bike, P, paused ? 0 : dt);
    light();
    if (playing) hud();
    renderer.render(scene, camera);
  }

  // ---------- test hooks (tools/qa.py loads qa.js with #qa; #shot=name sets up a screenshot) ----------
  const G = window.G = { P, keys, step, startDay, endDay, showTitle, setPause, paused: () => paused, playing: () => playing, toast, camera, renderer, scene,
    camYaw: () => camYaw, setCamYaw: v => { camYaw = v; }, home, HOME_R, hud, call, arrow, freeCam: false };
  showTitle();
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot === 'ride') { startDay(); D.t = 40; Object.assign(P, { x: W.roadC(1) + 1, z: W.blockC(0) + 15 + 1.5, h: Math.PI / 2, v: 3 }); camYaw = P.h; }
  if (shot === 'sunrise') { startDay(); D.t = E.DAY_S - 4; }
  if (shot === 'life') { startDay(); D.t = 50; Object.assign(P, { x: W.roadC(1) + 1.5, z: W.HOME.z + 1, h: -Math.PI / 2, v: 0 }); camYaw = P.h; }
  requestAnimationFrame(frame);
  if (location.hash === '#qa') { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();

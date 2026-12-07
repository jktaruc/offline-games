// Pandesal sa Umaga: renderer, loop, input, camera, HUD, mini-map, title/summary/pause screens, test hooks.
(() => {
  const W = window.WORLD, B = window.BIKE, R = window.ROUTE, CA = window.CAREER, E = CA.ECON;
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
  W.build(scene); R.init(scene);
  const bike = B.make(); scene.add(bike);
  // the panaderya's return ring: shown once you have ridden away
  const home = new THREE.Mesh(new THREE.RingGeometry(2.6, 3, 40), new THREE.MeshBasicMaterial({ color: 0x66e07a, transparent: true, opacity: 0.55, depthWrite: false }));
  home.rotation.x = -Math.PI / 2; home.position.set(W.panaderya.door.x, 0.06, W.panaderya.door.z + 1); home.visible = false; scene.add(home);
  const HOME_R = 3.5, LEAVE_R = 12;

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
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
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

  // ---------- the day ----------
  function startDay() {
    const C = CA.C();
    const orders = R.start(C.day);
    Object.assign(P, { x: W.START.x, z: W.START.z, h: W.START.h, v: 0, bumps: 0, odo: 0, lean: 0, left: false });
    P.bags = CA.startDay(orders);
    camYaw = P.h; home.visible = false;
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
      row(T(`Left over: ${S.leftBags} bags`, `Natira: ${S.leftBags} supot`), 0) +
      row(T('<b>Take-home</b>', '<b>Iuuwi</b>'), S.net, 'total') +
      row(T('Savings', 'Ipon'), S.savings, 'total');
    $('#hud').hidden = true; $('#summary').hidden = false;
  }
  function showTitle() {
    const C = CA.C();
    $('#t-day').textContent = T(`Day ${C.day}`, `Araw ${C.day}`); $('#t-money').textContent = peso(C.money);
    $('#summary').hidden = true; $('#title').hidden = false; $('#hud').hidden = true;
  }
  function setPause(v) { paused = v; $('#pausemenu').hidden = !v; if (v) joyReset(); }
  function joyReset() { B.joy.id = null; B.joy.x = B.joy.y = 0; $('#joy').hidden = true; }
  $('#start').onclick = startDay;
  $('#sum-next').onclick = showTitle;
  $('#pause').onclick = () => setPause(true);
  $('#p-resume').onclick = () => setPause(false);

  // ---------- one fixed step of the game ----------
  function step(dt) {
    if (!playing || paused) return;
    const j = B.joyInput(camYaw);
    const inp = j ? { pedal: j.pedal, brake: keys.down, steer: 0, want: j.want }
      : { pedal: keys.up ? 1 : 0, brake: keys.down, steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0), want: null };
    B.step(P, inp, dt);
    R.update(P, D.t, onHang);
    D.t += dt;
    const dHome = Math.hypot(P.x - home.position.x, P.z - home.position.z);
    if (!P.left && dHome > LEAVE_R) { P.left = true; home.visible = true; }
    if (D.t >= E.DAY_S && !D.sunrise) { D.sunrise = true; toast(T('☀️ Sunrise! The bread is cold now: ₱15 a bag. Ride home!', '☀️ Sumikat na ang araw! Malamig na ang tinapay: ₱15 bawat supot. Uwi na!'), 'bad'); }
    if ((P.left && dHome < HOME_R) || D.t >= E.DAY_S + E.LATE_S) endDay();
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
    camYaw: () => camYaw, setCamYaw: v => { camYaw = v; }, home, HOME_R, hud, freeCam: false };
  showTitle();
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot === 'ride') { startDay(); D.t = 40; Object.assign(P, { x: W.roadC(1) + 1, z: W.blockC(0) + 15 + 1.5, h: Math.PI / 2, v: 3 }); camYaw = P.h; }
  if (shot === 'sunrise') { startDay(); D.t = 176; }
  requestAnimationFrame(frame);
  if (location.hash === '#qa') { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();

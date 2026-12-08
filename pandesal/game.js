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
  // gentle mode: a flat 1.5 m chevron on the road 3.5 m ahead of the bike, pointing at the next gate (or home)
  const chev = new THREE.Shape([[0, 0.7], [0.75, -0.2], [0.75, -0.6], [0, 0.25], [-0.75, -0.6], [-0.75, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(chev), new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }));
  arrow.renderOrder = 5;   // drawn over the rider: the road just ahead sits right behind them in the chase view
  arrow.geometry.rotateX(Math.PI / 2); arrow.visible = false; scene.add(arrow);   // lies flat, tip along local +z
  const LITE = /lite/.test(location.search);   // low-power: no floating numbers or gate bursts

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
  // a queue, so a new toast never cuts one off; timed by tickToasts(dt) so it pauses with the game.
  // Long toasts stay longer; when others wait, the one showing gets a shorter turn.
  const tq = []; let tCur = null;
  function toast(html, kind = '', opt = {}) { tq.push({ html, kind, tut: !!opt.tut, dur: opt.dur || Math.min(7, 2.4 + html.replace(/<[^>]+>/g, '').length * 0.035) }); if (!tCur) nextToast(); }
  function nextToast() {
    tCur = tq.shift() || null;
    $('#toasts').innerHTML = tCur ? `<span class="toast ${tCur.kind}">${tCur.html}${tCur.tut ? `<button class="skip">${T('Skip', 'Laktawan')}</button>` : ''}</span>` : '';
    if (tCur) { tCur.t = 0; const b = $('#toasts .skip'); if (b) b.onclick = skipTutorial; }
  }
  function tickToasts(dt) { if (!tCur) return; tCur.t += dt; if (tCur.t >= (tq.length >= 2 && !tCur.tut ? Math.min(tCur.dur, 2.2) : tCur.dur)) nextToast(); }
  function skipTutorial() { for (let k = tq.length - 1; k >= 0; k--) if (tq[k].tut) tq.splice(k, 1); if (tCur && tCur.tut) nextToast(); sfx.click(); }
  function clearToasts() { tq.length = 0; nextToast(); }

  // ---------- sound: all WebAudio. master (mute) <- sfx bus + ambience bus; stings duck the ambience ----------
  let ac = null, bus = null, muted = (() => { try { return localStorage.getItem('pandesal-mute') === '1'; } catch (e) { return false; } })();
  function audio() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      if (!bus) {
        const g = () => ac.createGain(), master = g(), sfxB = g(), amb = g(), comp = ac.createDynamicsCompressor();
        sfxB.connect(master); amb.connect(master); master.connect(comp).connect(ac.destination);
        master.gain.value = muted ? 0 : 0.9; amb.gain.value = 0.5;
        // the night bed: soft filtered noise (distant breeze/traffic), faded by the dawn in light()
        const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); let lp = 0;
        for (let i = 0; i < d.length; i++) { lp = lp * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = lp * 6; }
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), bedG = g(); src.buffer = buf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 500; bedG.gain.value = 0.12;
        src.connect(f).connect(bedG).connect(amb); src.start();
        bus = { master, sfx: sfxB, amb, bed: bedG, noise: buf };
      }
    } catch (e) { ac = null; }
    return ac;
  }
  function setMute(v) {
    muted = v; try { localStorage.setItem('pandesal-mute', v ? '1' : '0'); } catch (e) { /* private mode */ }
    if (bus) bus.master.gain.setTargetAtTime(v ? 0 : 0.9, ac.currentTime, 0.05);
    if (v && window.speechSynthesis) speechSynthesis.cancel();
    document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', v); b.firstChild.textContent = v ? '🔇 ' : '🔊 '; b.querySelector('.mute-l').textContent = v ? T('Sound off', 'Walang tunog') : T('Sound on', 'May tunog'); });
  }
  function duck(len = 0.8) { if (!bus) return; const t = ac.currentTime, a = bus.amb.gain; a.cancelScheduledValues(t); a.setTargetAtTime(0.15, t, 0.03); a.setTargetAtTime(0.5, t + len, 0.3); }
  function tone(type, f0, f1, t0, len, vol, to) {
    if (!ac || !bus) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(to || bus.sfx); o.start(t); o.stop(t + len + 0.05);
  }
  function noise(t0, len, vol, freq, q = 1, to) {   // a filtered noise burst: paper rustle, thud, swish
    if (!ac || !bus) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + t0;
    s.buffer = bus.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(to || bus.sfx); s.start(t, Math.random()); s.stop(t + len + 0.05);
  }
  const sfx = {
    bell: () => { tone('sine', 2100, 2000, 0, 0.5, 0.22); tone('sine', 2100, 2000, 0.16, 0.6, 0.18); tone('sine', 4230, 4200, 0, 0.3, 0.05); },
    coin: (d = 0) => { tone('triangle', 1320, 1320, d, 0.09, 0.14); tone('triangle', 1760, 1760, d + 0.07, 0.25, 0.14); tone('sine', 3520, 3500, d + 0.07, 0.2, 0.03); },
    hang: warm => { noise(0, 0.12, 0.5, 2400, 0.8); noise(0.07, 0.1, 0.35, 3200, 0.8); if (warm) { sfx.coin(0.12); duck(0.6); } else tone('triangle', 520, 400, 0.12, 0.25, 0.1); },
    sale: n => { for (let k = 0; k < n; k++) sfx.coin(k * 0.14); tone('sine', 660, 990, 0, 0.18, 0.06); duck(0.8); },
    click: (up = true) => { tone('square', up ? 900 : 700, up ? 1100 : 560, 0, 0.05, 0.05); noise(0, 0.03, 0.2, 4000, 2); },
    buy: () => { [523, 659, 784, 1047].forEach((f, k) => { tone('triangle', f, f, k * 0.08, 0.35, 0.13); tone('sine', f * 2, f * 2, k * 0.08, 0.2, 0.03); }); noise(0, 0.25, 0.2, 6000, 0.7); duck(1.4); },
    no: () => { tone('square', 220, 180, 0, 0.12, 0.06); tone('square', 196, 150, 0.13, 0.18, 0.06); },
    bump: () => { noise(0, 0.15, 0.6, 180, 0.9); tone('sine', 110, 60, 0, 0.15, 0.12); },
    sunrise: () => { [392, 494, 587, 784, 988].forEach((f, k) => tone('sine', f, f, k * 0.18, 1.6, 0.08)); duck(3); },
    tick: () => tone('square', 2600, 2400, 0, 0.012, 0.012),
    cricket: vol => { if (!bus) return; for (let k = 0; k < 3; k++) tone('sine', 4400, 4300, k * 0.06, 0.04, 0.02 * vol, bus.amb); },
  };
  const crow = vol => { if (vol < 0.02) return; [[500, 700, 0, 0.12], [520, 720, 0.16, 0.12], [600, 900, 0.34, 0.2], [900, 520, 0.56, 0.55]].forEach(([a, b, t, l]) => tone('sawtooth', a, b, t, l, 0.08 * vol, bus && bus.amb)); };
  function speak(text) {
    if (muted || !window.speechSynthesis || speechSynthesis.speaking) return;   // never queue up a backlog of voices
    const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => /fil|tl/i.test(v.lang)) || vs.find(v => /en-PH/i.test(v.lang)) || null;
    u.rate = 0.9; u.pitch = 1.2; u.volume = 0.9; speechSynthesis.speak(u);
  }

  // ---------- small helpers: plurals, floating numbers, camera kick ----------
  const bagsT = n => T(`${n} ${n === 1 ? 'bag' : 'bags'}`, `${n} supot`);   // Filipino "supot" is the same for one or many
  const opts = () => { const o = CA.C().owned; return { p2: !!o.purok2, bell: !!o.bell }; };
  const callR = () => (CA.C().owned.bell ? E.BELL_R : E.CALL_R);
  const v3 = new THREE.Vector3();
  function floatAt(x, y, z, text, cls = '') {   // a "+₱35" that pops up over a gate and drifts away
    if (LITE) return;
    v3.set(x, y, z).project(camera); if (v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1) return;
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
    el.style.left = (v3.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - v3.y) / 2 * innerHeight + 'px';
    $('#floats').appendChild(el); setTimeout(() => el.remove(), 1300);
  }
  let shake = 0, lastBumps = 0;
  const kick = k => { shake = Math.max(shake, k); };

  // ---------- calling "Pandesaaal!" ----------
  let lastCall = -9;
  function call() {
    if (!playing || paused || D.t - lastCall < 0.8) return [];
    lastCall = D.t; sfx.bell(); speak('Pandesaaal!');
    const r = callR(), sold = R.call(P, D.t, w => CA.sold(w), r);
    if (sold.length) {
      const pay = sold.reduce((a, w) => a + w.pay, 0); sfx.sale(sold.length); kick(0.08);
      for (const w of sold) floatAt(w.h.gate.x, 2.6, w.h.gate.z - w.h.s * 0.5, '+' + peso(w.pay), w.pay < E.WAVER ? 'cold' : '');
      toast(T(`🙋 ${sold.length > 1 ? sold.length + ' buyers' : 'A buyer'}! <b>+${peso(pay)}</b>`, `🙋 May bumili! <b>+${peso(pay)}</b>`), 'good');
    }
    else if (P.bags < 1) toast(T('🧺 No bags left to sell.', '🧺 Ubos na ang supot.'));
    else toast(T(`📣 Pandesaaal! (people waving within ${r} m buy a bag)`, `📣 Pandesaaal! (bibili ang kumakaway na nasa ${r} m)`));
    const b = $('#call'); b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring');
    return sold;
  }
  $('#call').addEventListener('animationend', e => { if (e.animationName === 'ring') $('#call').classList.remove('ring'); });   // fix: ring no longer hides the hot glow

  // ---------- loading at the panaderya: the player picks how many bags (−/+) ----------
  let loadN = 0;
  function showLoad() {
    const C = CA.C(), o = opts(), os = R.ordersFor(C.day, o), n = os.reduce((a, q) => a + q.bags, 0), nw = R.waversFor(C.day, o).length;
    loadN = Math.min(CA.cap(), n);   // start at the day's order total; spares for buyers who wave are the player's call
    $('#load-info').innerHTML = T(`Day ${C.day}: <b>${os.length} gates</b> ordered <b>${bagsT(n)}</b>. About <b>${nw}</b> ${nw === 1 ? 'person' : 'people'} will wave for one more each.`,
      `Araw ${C.day}: <b>${os.length} gate</b> ang umorder ng <b>${bagsT(n)}</b>. Mga <b>${nw}</b> ang kakaway para bumili ng tig-isa.`);
    $('#load-hint').innerHTML = T(`Each bag costs ₱${E.BAG_COST} and sells warm for ₱${E.WARM} (₱${E.WAVER} to a waver). Leftovers are wasted. Your basket holds ${CA.cap()}.`,
      `₱${E.BAG_COST} bawat supot; ₱${E.WARM} kapag mainit (₱${E.WAVER} sa kumaway). Sayang ang matitira. Kasya ang ${CA.cap()} sa basket.`);
    $('#title').hidden = true; $('#load').hidden = false; setLoad(loadN, true);
  }
  function setLoad(n, quiet) {
    const prev = loadN; loadN = Math.max(0, Math.min(CA.cap(), n));
    $('#load-n').textContent = loadN; $('#load-bags-l').textContent = loadN === 1 ? T('bag', 'supot') : T('bags', 'supot');
    $('#load-minus').disabled = loadN <= 0; $('#load-plus').disabled = loadN >= CA.cap();
    const cost = loadN * E.BAG_COST, after = CA.C().money - cost;
    $('#load-cost').innerHTML = T(`Cost <b>${peso(cost)}</b> · Savings after <b class="${after < 0 ? 'neg' : ''}">${peso(after)}</b>`, `Gastos <b>${peso(cost)}</b> · Ipon pagkatapos <b class="${after < 0 ? 'neg' : ''}">${peso(after)}</b>`);
    if (!quiet) { if (loadN !== prev) { sfx.click(loadN > prev); const b = $('#load-n'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); setTimeout(() => b.classList.remove('bump'), 120); } else sfx.no(); }
  }
  $('#load-minus').onclick = () => { audio(); setLoad(loadN - 1); };
  $('#load-plus').onclick = () => { audio(); setLoad(loadN + 1); };
  $('#load-go').onclick = () => startDay(loadN);

  // ---------- the day ----------
  function startDay(load) {
    const C = CA.C(), o = opts();
    W.setPurok2(o.p2);
    const orders = R.start(C.day, o);
    if (load === undefined) load = orders.reduce((a, q) => a + q.bags, 0);   // (test hooks and screenshots: the order total)
    Object.assign(P, { x: W.START.x, z: W.START.z, h: W.START.h, v: 0, bumps: 0, odo: 0, lean: 0, left: false });
    P.bags = CA.startDay(orders, load);
    N.reset(); B.joy.used = false; lastCall = -9; lastBumps = 0; shake = 0; audio(); clearToasts();
    camYaw = P.h; home.visible = false; arrow.visible = !!D.gentle; moneyShown = C.money;
    playing = true; paused = false;
    $('#title').hidden = $('#load').hidden = $('#summary').hidden = $('#pausemenu').hidden = true; $('#hud').hidden = false;
    toast(T(`🥖 Loaded ${bagsT(P.bags)} (${peso(-D.cost)}). Hang them on the gates with a sign before sunrise!`,
      `🥖 ${P.bags} supot ang karga (${peso(-D.cost)}). Isabit sa mga gate na may karatula bago sumikat ang araw!`));
    if (C.day === 1) {   // first-day tutorial: three toasts, each with Skip
      toast(touch ? T('🚲 Left thumb: push up to pedal, sideways to steer. Let go to slow down.', '🚲 Kaliwang hinlalaki: itulak pataas para pumadyak, patagilid para lumiko. Bitawan para bumagal.')
        : T('🚲 <kbd>W</kbd>/<kbd>↑</kbd> pedals, <kbd>A</kbd><kbd>D</kbd> steer, <kbd>S</kbd> brakes.', '🚲 <kbd>W</kbd>/<kbd>↑</kbd> padyak, <kbd>A</kbd><kbd>D</kbd> liko, <kbd>S</kbd> preno.'), '', { tut: true, dur: 6 });
      toast(T('🟡 Roll slowly into a yellow ring at a gate: the bags hang by themselves.', '🟡 Dahan-dahan sa dilaw na bilog sa gate: kusang maisasabit ang supot.'), '', { tut: true, dur: 6 });
      toast(T('🔔 Someone waving 🥖? Ring the bell nearby and they buy a bag.', '🔔 May kumakaway? Patunugin ang kampana malapit sa kanila at bibili sila.'), '', { tut: true, dur: 6 });
    }
    hud();
  }
  function onHang(o) {
    const p = CA.hung(o);
    sfx.hang(p.warm); kick(0.06);
    floatAt(o.h.gate.x, 2.4, o.h.gate.z, '+' + peso(p.pay), p.warm ? '' : 'cold');
    toast(p.warm ? T(`✅ ${o.bags} warm ${o.bags > 1 ? 'bags' : 'bag'}: <b>+${peso(p.pay)}</b>${p.tip ? ' (with a ₱' + p.tip + ' tip)' : ''}`, `✅ ${o.bags} mainit na supot: <b>+${peso(p.pay)}</b>${p.tip ? ' (may tip na ₱' + p.tip + ')' : ''}`)
      : T(`🥶 Cold bread: <b>+${peso(p.pay)}</b>`, `🥶 Malamig na: <b>+${peso(p.pay)}</b>`), p.warm ? 'good' : 'bad');
    if (R.orders().every(q => q.hung)) toast(T('🏠 All delivered! Ride back to the panaderya.', '🏠 Naihatid lahat! Bumalik sa panaderya.'), 'good');
  }
  function endDay() {
    playing = false; joyReset(); clearToasts();
    const S = CA.endDay(P.bags);
    G.lastSummary = S;
    const row = (label, val, cls = '') => `<tr class="${cls}"><td>${label}</td><td data-v="${val}" class="${val < 0 ? 'neg' : val > 0 ? 'pos' : ''}">${peso(val)}</td></tr>`;
    $('#sum-title').textContent = T(`Day ${S.day} done!`, `Tapos na ang Araw ${S.day}!`);
    $('#sum-body').innerHTML =
      row(T(`Bread bought: ${bagsT(S.loaded)} × ₱${E.BAG_COST}`, `Binili: ${S.loaded} supot × ₱${E.BAG_COST}`), -S.cost) +
      row(T(`Warm: ${bagsT(S.warmBags)} × ₱${E.WARM}`, `Mainit: ${S.warmBags} supot × ₱${E.WARM}`), S.warmPay) +
      row(T('Tips (hung before 5:50)', 'Tip (bago mag-5:50)'), S.tips) +
      row(T(`Cold: ${bagsT(S.coldBags)} × ₱${E.COLD}`, `Malamig: ${S.coldBags} supot × ₱${E.COLD}`), S.coldPay) +
      row(T(`Buyers who waved: ${S.waverBags}`, `Kumaway na bumili: ${S.waverBags}`), S.waverPay) +
      row(S.gentle ? T(`Left over: ${bagsT(S.leftBags)} (taken back)`, `Natira: ${S.leftBags} supot (ibinalik)`) : T(`Left over: ${bagsT(S.leftBags)}`, `Natira: ${S.leftBags} supot`), S.refund) +
      row(T('<b>Take-home</b>', '<b>Iuuwi</b>'), S.net, 'total') +
      row(T('Savings', 'Ipon'), S.savings, 'total');
    // the rows pop in one by one and their numbers roll up
    [...document.querySelectorAll('#sum-body tr')].forEach((tr, k) => { const td = tr.lastChild; td.style.animationDelay = k * 0.08 + 's'; roll(td, +td.dataset.v, 0.5 + k * 0.08); });
    $('#sum-body').classList.add('summary-in');
    if (S.net > 0) setTimeout(() => sfx.coin(), 300);
    shop();
    $('#hud').hidden = true; $('#summary').hidden = false;
  }
  function roll(el, to, sec) {   // count a ₱ number up to its value
    if (LITE) return; const t0 = performance.now();
    const f = now => { const u = Math.min(1, (now - t0) / 1000 / sec); el.textContent = peso(to * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  // ---------- the shop (on the summary) ----------
  const ITEMS = {
    bell: { ic: '🔔', name: () => T('Bell', 'Kampana'), what: () => T(`Call reaches ${E.BELL_R} m, +2 buyers a day`, `Abot ${E.BELL_R} m ang tawag, +2 bibili araw-araw`) },
    basket: { ic: '🧺', name: () => T('Big basket', 'Malaking basket'), what: () => T(`Carry ${E.BIG_BASKET} bags`, `Kasya ang ${E.BIG_BASKET} supot`) },
    purok2: { ic: '🏘️', name: () => T('Purok 2', 'Purok 2'), what: () => T('A new street row: 12 orders a day', 'Bagong hanay ng bahay: 12 order araw-araw') },
  };
  function shop() {
    const C = CA.C();
    $('#shop-sav').innerHTML = T(`Savings: <b>${peso(C.money)}</b>`, `Ipon: <b>${peso(C.money)}</b>`);
    $('#shop-items').innerHTML = Object.entries(ITEMS).map(([k, it]) => {
      const own = C.owned[k], poor = !own && C.money < E.SHOP[k];
      return `<button class="item ${own ? 'owned' : ''} ${poor ? 'poor' : ''}" data-k="${k}"><span class="ic">${it.ic}</span><b>${it.name()}</b><span>${it.what()}</span><b>${own ? T('✓ Yours', '✓ Sa iyo na') : peso(E.SHOP[k])}</b></button>`;
    }).join('');
    for (const b of document.querySelectorAll('#shop-items .item')) b.onclick = () => buy(b.dataset.k);
  }
  function buy(k) {
    audio(); const r = CA.buy(k);
    if (r === 'ok') { sfx.buy(); shop(); const b = $(`#shop-items [data-k="${k}"]`); b.classList.add('bought'); toast(T(`🎉 ${ITEMS[k].name()} bought!`, `🎉 Nabili ang ${ITEMS[k].name()}!`), 'good'); }
    else if (r === 'poor') { sfx.no(); const b = $(`#shop-items [data-k="${k}"]`); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      toast(T(`Not enough savings yet: ${peso(E.SHOP[k] - CA.C().money)} more.`, `Kulang pa ang ipon: ${peso(E.SHOP[k] - CA.C().money)} pa.`), 'bad'); }
    return r;
  }

  function showTitle() {
    const C = CA.C();
    D.t = 0; playing = false; arrow.visible = false;   // the title shows the 5 AM navy sky
    W.setPurok2(!!C.owned.purok2);
    $('#t-day').textContent = T(`Day ${C.day}`, `Araw ${C.day}`); $('#t-money').textContent = peso(C.money);
    $('#gentle').setAttribute('aria-pressed', C.gentle); $('#gentle').classList.toggle('on', C.gentle);
    $('#summary').hidden = $('#load').hidden = $('#pausemenu').hidden = true; $('#title').hidden = false; $('#hud').hidden = true;
  }
  function setPause(v) { paused = v; $('#pausemenu').hidden = !v; if (v) joyReset(); }
  function quitDay() { CA.abortDay(); paused = false; joyReset(); clearToasts(); showTitle(); }   // back to the title: the day starts over
  function joyReset() { B.joy.id = null; B.joy.x = B.joy.y = 0; $('#joy').hidden = true; }
  $('#start').onclick = () => { audio(); sfx.click(); showLoad(); };
  $('#gentle').onclick = () => { const C = CA.C(); C.gentle = !C.gentle; CA.save(); audio(); sfx.click(C.gentle); showTitle(); };
  $('#call').onclick = () => call();
  $('#sum-next').onclick = () => { sfx.click(); clearToasts(); showTitle(); };
  $('#pause').onclick = () => setPause(true);
  $('#p-resume').onclick = () => setPause(false);
  $('#p-quit').onclick = quitDay;
  document.querySelectorAll('.mute').forEach(b => { b.onclick = () => { audio(); setMute(!muted); }; });
  addEventListener('keydown', e => { if (e.code === 'KeyM') { audio(); setMute(!muted); } });
  setMute(muted);

  // ---------- one fixed step of the game ----------
  let tickOdo = 0, cricketT = 2;
  function step(dt) {
    if (!playing || paused) return;
    tickToasts(dt);
    const anyKey = keys.up || keys.down || keys.left || keys.right, j = anyKey ? null : B.joyInput();   // keys win over the stick
    const inp = j || { pedal: keys.up ? 1 : 0, brake: keys.down, steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0) };
    if (N.update(dt, D.t, P, E.DAY_S, (r, d) => crow(Math.max(0, 1 - d / 45))) === 'store') toast(T('🏪 5:30: the sari-sari store is open.', '🏪 5:30: bukas na ang sari-sari store.'));
    B.step(P, inp, dt);
    if (P.bumps > lastBumps) { if (P.v > 1.5 || shake < 0.02) { sfx.bump(); kick(Math.min(0.25, 0.05 + P.v * 0.03)); } lastBumps = P.bumps; }
    if (inp.pedal > 0 && (tickOdo += P.v * dt) > 1.4) { tickOdo = 0; sfx.tick(); }   // freewheel ticks while pedalling
    if ((cricketT -= dt) < 0) { cricketT = 0.8 + Math.random() * 2.5; const k = CA.sky(D.t).dark; if (k > 0.1) sfx.cricket(k); }
    R.update(P, D.t, onHang);
    D.t = D.gentle ? Math.max(D.t, Math.min(E.GENTLE_STOP_S, D.t + dt)) : D.t + dt;   // gentle: the clock stops at 5:45
    const dHome = Math.hypot(P.x - home.position.x, P.z - home.position.z);
    if (!P.left && dHome > LEAVE_R) { P.left = true; home.visible = true; }
    if (D.t >= E.DAY_S && !D.sunrise) { D.sunrise = true; sfx.sunrise(); toast(T('☀️ Sunrise! The bread is cold now: ₱15 a bag. Ride home!', '☀️ Sumikat na ang araw! Malamig na ang tinapay: ₱15 bawat supot. Uwi na!'), 'bad'); }
    if (D.t >= E.DAY_S + E.LATE_S / 2 && !D.warned) { D.warned = true; sfx.no(); toast(T('⏰ 6:05! The day ends at 6:10. Ride home!', '⏰ 6:05 na! Tapos ang araw sa 6:10. Uwi na!'), 'bad'); }
    // never end the day while an order gate is in reach (hanging it comes first); with orders left, riding through
    // the home ring does not end the day, only stopping in it does
    const home_ = P.left && dHome < HOME_R && !R.gateNear(P) && (P.v < 1 || R.orders().every(o => o.hung));
    if (home_ || D.t >= E.DAY_S + E.LATE_S) endDay();
    if (arrow.visible) {   // gentle: a chevron on the road 3.5 m ahead of the bike, pointing at the nearest unhung gate, or home
      const os = R.orders().filter(o => !o.hung), tgt = os.length ? os.sort((a, b) => Math.hypot(a.h.gate.x - P.x, a.h.gate.z - P.z) - Math.hypot(b.h.gate.x - P.x, b.h.gate.z - P.z))[0].h.gate : home.position;
      const ax = P.x + Math.sin(P.h) * 3.5, az = P.z + Math.cos(P.h) * 3.5;
      arrow.position.set(ax, 0.12, az); arrow.rotation.y = Math.atan2(tgt.x - ax, tgt.z - az); G.arrowTo = tgt;
      arrow.material.opacity = 0.65 + 0.25 * Math.sin(D.t * 5); arrow.scale.setScalar(1 + 0.08 * Math.sin(D.t * 5));
    }
  }

  // ---------- camera: chase cam that swings behind the bike, with a small kick on bumps and sales ----------
  function placeCamera(dt) {
    const d = Math.atan2(Math.sin(P.h - camYaw), Math.cos(P.h - camYaw));
    camYaw += d * Math.min(1, dt * 3);
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    shake = Math.max(0, shake - dt * 0.9); const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    camera.position.set(P.x - fx * 6 + sx, 3.8 + sy, P.z - fz * 6);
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
    if (bus) bus.bed.gain.setTargetAtTime(0.04 + 0.1 * s.dark, ac.currentTime, 0.5);   // the night hush thins out at dawn
  }

  // ---------- HUD + mini-map ----------
  const mapCtx = $('#map').getContext('2d');
  let moneyShown = 0;
  function hud(dt = 0) {
    $('#clock').textContent = CA.clockText(Math.min(D.t, E.DAY_S + E.LATE_S));
    $('#clock').classList.toggle('cold', D.t >= E.DAY_S);
    const m = CA.C().money; moneyShown = dt ? moneyShown + (m - moneyShown) * Math.min(1, dt * 6) : m; if (Math.abs(m - moneyShown) < 0.5) moneyShown = m;   // the savings counter rolls
    $('#money').textContent = peso(moneyShown); $('#money').dataset.v = m; $('#money').classList.toggle('roll', moneyShown !== m);
    $('#call').classList.toggle('hot', R.waiting().some(w => Math.hypot(P.x - w.h.gate.x, P.z - w.h.gate.z) <= callR()));
    $('#bags').textContent = P.bags;
    const os = R.orders(); $('#done').textContent = `${os.filter(o => o.hung).length}/${os.length}`;
    // mini-map, north up; it zooms out to show Purok 2 once bought (locked, it shows as a dim row at the bottom edge)
    const g = mapCtx, S = 160, p2 = W.p2open, span = p2 ? W.ZMAX + W.HALF + 8 : W.SIZE + 10, cz = p2 ? (W.ZMAX - W.HALF) / 2 : 0, k = S / span, X = x => S / 2 + x * k, Z = z => S / 2 + (z - cz) * k;
    g.fillStyle = '#5f8f4a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#55555c'; g.fillRect(X(-W.HALF), Z(-W.HALF), W.SIZE * k, ((p2 ? W.ZMAX : W.HALF) + W.HALF) * k);
    for (const b of W.blocks) { if (b.p2 && !p2) continue; g.fillStyle = b.kind === 'court' ? '#b8603a' : '#d8cdb5'; g.fillRect(X(b.x - W.BLOCK / 2), Z(b.z - W.BLOCK / 2), W.BLOCK * k, W.BLOCK * k); }
    g.fillStyle = '#9a958a'; for (const e of W.eskinita) g.fillRect(X(e.x0), Z(e.z0), (e.x1 - e.x0) * k, (e.z1 - e.z0) * k);
    g.fillStyle = '#e07a2e'; g.fillRect(X(W.panaderya.x) - 6, Z(W.panaderya.z) - 4, 12, 8);
    g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const o of os) if (!o.hung) { g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(X(o.h.gate.x), Z(o.h.gate.z), 6, 0, 7); g.fill(); g.fillStyle = '#2b2118'; g.fillText(o.bags, X(o.h.gate.x), Z(o.h.gate.z) + 0.5); }
    const pulse = 6 + Math.sin(D.t * 6) * 1.2;   // wavers: bigger, pulsing dots with a white edge
    g.fillStyle = '#4fc3f7'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (const w of R.waiting()) { g.beginPath(); g.arc(X(w.h.gate.x), Z(w.h.gate.z), pulse, 0, 7); g.fill(); g.stroke(); }
    g.save(); g.translate(X(P.x), Z(P.z)); g.rotate(-P.h); g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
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
    if (!playing) tickToasts(dt);   // shop and summary toasts still time out
    B.animate(bike, P, paused ? 0 : dt);
    light();
    if (playing) hud(dt);
    renderer.render(scene, camera);
  }

  // ---------- test hooks (tools/qa.py loads qa.js with #qa; #shot=name sets up a screenshot) ----------
  const G = window.G = { P, keys, step, startDay, endDay, showTitle, showLoad, setLoad, loadN: () => loadN, setPause, quitDay, buy, paused: () => paused, playing: () => playing, toast, tickToasts, toastQueue: () => tq.length,
    camera, renderer, scene, camYaw: () => camYaw, setCamYaw: v => { camYaw = v; }, home, HOME_R, hud, call, arrow, sfx, setMute, muted: () => muted, freeCam: false };
  showTitle();
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot === 'ride') { startDay(); D.t = 40; Object.assign(P, { x: W.roadC(1) + 1, z: W.blockC(0) + 15 + 1.5, h: Math.PI / 2, v: 3 }); camYaw = P.h; }
  if (shot === 'sunrise') { startDay(); D.t = E.DAY_S - 4; }
  if (shot === 'life') { startDay(); D.t = 50; Object.assign(P, { x: W.roadC(1) + 1.5, z: W.HOME.z + 1, h: -Math.PI / 2, v: 0 }); camYaw = P.h; }
  if (shot === 'load') showLoad();
  if (shot === 'shop') { startDay(11); D.t = 90; for (const o of R.orders()) { Object.assign(P, { x: o.h.gate.x, z: o.h.gate.z + o.h.s * 1.2, v: 0 }); step(0.02); } Object.assign(P, { x: W.HOME.x, z: W.HOME.z, v: 0 }); P.left = true; step(0.02); }
  if (shot === 'gentle') { CA.C().gentle = true; startDay(); D.t = 30; Object.assign(P, { x: W.roadC(1) + 1.5, z: W.blockC(1), h: 0, v: 0 }); P.left = true; camYaw = P.h; step(0.02); }
  requestAnimationFrame(frame);
  if (location.hash === '#qa') { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();

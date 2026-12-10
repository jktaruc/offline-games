// Skyfold main: renderer, scene, fixed 60 Hz step, pause/options, effects (dust, speed lines, blob shadow) and test hooks.
(() => {
  const $ = s => document.querySelector(s);
  const W = WORLD, PL = PLAYER, P = PL.P, F = PL.FEEL, CAM = CAMERA, IN = INPUT, AU = AUDIO, STEP = 1 / 60;

  // ---------- options (saved in skyfold-v1; bad values are cleaned on load) ----------
  const KEY = 'skyfold-v1';
  const DEF = { sens: 1, stick: 1, camDist: 5, invertY: false, lite: false, mute: false };
  const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v)) ? Math.max(lo, Math.min(hi, v)) : d;
  function clean(o) {
    o = (o && typeof o === 'object') ? o : {};
    return { sens: num(o.sens, 0.2, 3, DEF.sens), stick: num(o.stick, 0.2, 3, DEF.stick), camDist: num(o.camDist, 3, 8, DEF.camDist),
      invertY: typeof o.invertY === 'boolean' ? o.invertY : DEF.invertY, lite: typeof o.lite === 'boolean' ? o.lite : DEF.lite, mute: typeof o.mute === 'boolean' ? o.mute : DEF.mute };
  }
  function loadOpts() {
    let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    const o = clean(raw && raw.opt);
    saveOpts(o); return o;
  }
  function saveOpts(o) { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, opt: o })); } catch (e) { /* private mode */ } }
  let opts = loadOpts();
  // no GPU (software WebGL) means low power too; #qa keeps full quality so every effect is tested
  const softGL = (() => { try { const gl = document.createElement('canvas').getContext('webgl2'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return !!x && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); } catch (e) { return false; } })();
  const lite = opts.lite || /[?&]lite\b/.test(location.search) || (softGL && location.hash !== '#qa');

  // ---------- renderer and scene ----------
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  // resolution governor: slow frames lower the render scale (down to half), fast ones raise it again
  const RES = { base: lite ? 1 : Math.min(devicePixelRatio, 1.75), scale: 1, slow: 0, fast: 0, last: 0 };
  renderer.setPixelRatio(RES.base);
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  function govern(fake) {
    const now = performance.now(), ms = fake || now - RES.last; RES.last = now;
    if (ms <= 0 || ms > 400) return;
    if (ms > 24) { RES.slow += ms; RES.fast = 0; } else if (ms < 13) { RES.fast += ms; RES.slow = 0; } else { RES.slow = RES.fast = 0; }
    let s = RES.scale;
    if (RES.slow > 300 && s > 0.5) s = Math.max(0.5, s * 0.85);
    if (RES.fast > 3000 && s < 1) s = Math.min(1, s / 0.9);
    if (s !== RES.scale) { RES.scale = s; RES.slow = RES.fast = 0; renderer.setPixelRatio(RES.base * s); resize(); }
  }
  const scene = new THREE.Scene();
  const FOG = 0xdfe3f4; scene.fog = new THREE.Fog(FOG, 90, 420); scene.background = new THREE.Color(FOG);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1500); CAM.cam = camera;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: new THREE.Vector3(0.45, 0.5, -0.74).normalize() } },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 sun; varying vec3 vd;
      void main(){ float h = vd.y; vec3 top = vec3(0.30,0.55,0.88), mid = vec3(0.62,0.78,0.95), hor = vec3(0.99,0.90,0.86), low = vec3(0.87,0.89,0.96);
        vec3 c = h > 0.0 ? mix(mix(hor, mid, smoothstep(0.0,0.18,h)), top, smoothstep(0.18,0.75,h)) : mix(hor, low, smoothstep(0.0,-0.2,h));
        float s = max(dot(vd, sun), 0.0); c += vec3(1.0,0.85,0.6) * (pow(s, 600.0) * 1.2 + pow(s, 12.0) * 0.22);
        gl_FragColor = vec4(c, 1.0); }` }));
  sky.renderOrder = 999; scene.add(sky);   // drawn last: only the uncovered pixels pay for it
  const hemi = new THREE.HemisphereLight(0xdcecff, 0xa58f7e, 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4); scene.add(sun, sun.target);
  const SUN_OFF = new THREE.Vector3(18, 26, -26);
  if (!lite) {
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera;
    sc.left = sc.bottom = -14; sc.right = sc.top = 14; sc.near = 1; sc.far = 90; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  }
  W.build(scene, lite);
  const novice = PL.build(lite); scene.add(novice);

  // blob shadow (always: it shows where you will land)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ map: W.softTex('rgba(44,35,64,0.55)', 'rgba(44,35,64,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  blob.rotation.x = -Math.PI / 2; scene.add(blob);

  // ---------- particles: dust puffs, sparkles ----------
  const puffTex = W.softTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
  const PUFFS = [];
  for (let i = 0; i < (lite ? 18 : 64); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; scene.add(s); PUFFS.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1, grow: 1 });
  }
  let puffI = 0;
  const DUST = { grass: new THREE.Color(0xe9e2c6), stone: new THREE.Color(0xd8d0c6), wood: new THREE.Color(0xd9c2a2), spark: new THREE.Color(0xffe38a) };
  function puff(x, y, z, o = {}) {
    const p = PUFFS[puffI++ % PUFFS.length], a = o.a !== undefined ? o.a : Math.random() * Math.PI * 2, sp = o.sp || 1.2;
    p.s.position.set(x, y, z); p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = o.vy !== undefined ? o.vy : 0.6 + Math.random() * 0.5;
    p.life = p.max = o.life || 0.55; p.grav = o.grav || 0; p.size = o.size || 0.45; p.grow = o.grow || 1.8; p.s.visible = true;
    p.s.material.color.copy(o.color || DUST.grass); p.s.material.opacity = 0;
  }
  function dustRing(n, size, sp, kind) {
    n = lite ? Math.ceil(n / 2) : n;
    for (let i = 0; i < n; i++) puff(P.pos.x, P.pos.y + 0.1, P.pos.z, { a: i / n * Math.PI * 2 + Math.random() * 0.3, sp: sp * (0.7 + Math.random() * 0.6), vy: 0.3 + Math.random() * 0.5, size, color: DUST[kind] || DUST.grass, life: 0.5 + Math.random() * 0.3 });
  }
  function tickPuffs(dt) {
    for (const p of PUFFS) {
      if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) { p.s.visible = false; continue; }
      const t = 1 - p.life / p.max, drag = Math.exp(-dt * 4);
      p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - p.grav * dt;
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(p.size * (1 + t * p.grow));
      p.s.material.opacity = Math.min(1, t * 8) * (1 - t) * 0.85;
    }
  }

  // speed lines while gliding or falling fast
  const NL = lite ? 0 : 36, lineGeo = new THREE.BufferGeometry(), linePos = new Float32Array(NL * 6), lines = [];
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const speedLines = new THREE.LineSegments(lineGeo, lineMat); speedLines.frustumCulled = false; scene.add(speedLines);
  for (let i = 0; i < NL; i++) lines.push({ x: 0, y: 0, z: 0, life: 0 });
  function tickLines(dt) {
    if (!NL) return;
    const sp = P.vel.length(), k = P.state === 'glide' ? 0.5 + Math.min(0.5, sp / 20) : Math.max(0, Math.min(1, (sp - 14) / 14));
    lineMat.opacity += (k * 0.5 - lineMat.opacity) * (1 - Math.exp(-dt * 6));
    const vx = P.vel.x / (sp || 1), vy = P.vel.y / (sp || 1), vz = P.vel.z / (sp || 1);
    for (let i = 0; i < NL; i++) {
      const l = lines[i]; l.life -= dt;
      if (l.life <= 0) {
        const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 3.5;
        l.x = P.pos.x + vx * 8 + Math.cos(a) * r; l.y = P.pos.y + 0.9 + Math.sin(a) * r * 0.7; l.z = P.pos.z + vz * 8 + Math.sin(a + 1) * r; l.life = 0.5 + Math.random() * 0.4;
      }
      const len = 0.6 + sp * 0.12;
      linePos.set([l.x, l.y, l.z, l.x - vx * len, l.y - vy * len, l.z - vz * len], i * 6);
    }
    lineGeo.attributes.position.needsUpdate = true;
  }

  // ---------- game state ----------
  let paused = true, started = false, acc = 0, last = performance.now(), pulseT = 0, pantT = 0, dragging = false, pausedAt = 0;
  const seen = new Set(), evCount = {}, lastEv = {};
  const renderPos = new THREE.Vector3();
  function reset() { const S = W.SPAWN; PL.place(S.x, S.z, S.yaw); CAM.set(S.yaw, 14 * Math.PI / 180); CAM.want = opts.camDist; P.stam = F.stam; P.exhausted = false; }
  reset();

  function handle(e) {
    evCount[e.type] = (evCount[e.type] || 0) + 1; lastEv[e.type] = e;
    PL.onEventForRig(e);
    AU.play(e.type, e);
    const x = P.pos.x, y = P.pos.y, z = P.pos.z;
    switch (e.type) {
      case 'land':
        if (e.heavy) { dustRing(16, 0.6, 3.2, e.kind); CAM.kick(0.12, 3.2); }
        else if (e.speed > 3 || e.from === 'glide') { dustRing(7, 0.4, 1.8, e.kind); CAM.kick(Math.min(0.05, e.speed * 0.004), e.speed * 0.05); }
        break;
      case 'jump': dustRing(4, 0.3, 1.2, e.kind); break;
      case 'step': if (e.sprint || Math.random() < 0.25) puff(x, y + 0.08, z, { sp: 0.5, vy: 0.4, size: 0.25, color: DUST[e.kind], life: 0.45 }); break;
      case 'grip': if (Math.random() < 0.6) puff(x - P.wall.x * 0.3, y + 1.6, z - P.wall.z * 0.3, { sp: 0.3, vy: -0.6, size: 0.15, color: DUST.stone, life: 0.4 }); break;
      case 'climbJump': for (let i = 0; i < 3; i++) puff(x, y + 0.3, z, { sp: 0.8, vy: -0.5, size: 0.25, color: DUST.stone }); break;
      case 'mantle': for (let i = 0; i < 3; i++) puff(x, y + 0.2, z, { sp: 0.8, vy: 0.2, size: 0.3, color: DUST.stone }); break;
      case 'glideOpen': CAM.kick(0.03); for (let i = 0; i < 6; i++) puff(x, y + 1, z, { sp: 2.5, vy: 0, size: 0.25, color: DUST.grass, life: 0.35 }); break;
      case 'exhausted': CAM.kick(0.03); break;
    }
  }
  function checkSummits() {
    if (P.state !== 'ground') return;
    for (const s of W.SUMMITS) {
      if (seen.has(s.name) || P.pos.y < s.y || Math.hypot(P.pos.x - s.x, P.pos.z - s.z) > s.r) continue;
      seen.add(s.name); HUD.popup(s.name, s.sub); AU.play('summit'); evCount.summit = (evCount.summit || 0) + 1;
      for (let i = 0; i < (lite ? 8 : 20); i++) puff(P.pos.x, P.pos.y + 1, P.pos.z, { sp: 1 + Math.random() * 2.5, vy: 2 + Math.random() * 2, size: 0.18, grow: 0.2, color: DUST.spark, life: 0.9, grav: 4 });
    }
  }

  function step(dt = STEP) {
    const inp = IN.read(); IN.consume();
    const inv = opts.invertY ? -1 : 1;
    if (inp.lookX || inp.lookY) CAM.look(-inp.lookX * 2.8 * opts.stick * dt, inp.lookY * 2.0 * opts.stick * dt * inv);
    PL.step(dt, inp, CAM.yaw);
    for (const e of P.events) handle(e);
    P.events.length = 0;
    checkSummits();
    pulseT -= dt;
    if (P.stam <= F.stLow && (P.drainT < 0.3 || P.exhausted) && pulseT <= 0) { pulseT = 0.6; AU.play('pulse'); }
    pantT -= dt; if (P.exhausted && P.state === 'ground' && pantT <= 0) { pantT = 0.75; AU.play('pant'); }
  }

  function render(dt, alpha = 1, snap = false) {
    renderPos.copy(P.prev).lerp(P.pos, alpha);
    PL.animate(dt, renderPos);
    CAM.update(dt, P, renderPos, snap);
    const g = W.groundAt(renderPos.x, renderPos.z, renderPos.y + 0.2), hh = renderPos.y - g.y;
    blob.visible = g.y > W.NONE && hh < 30;
    if (blob.visible) { blob.position.set(renderPos.x, g.y + 0.04, renderPos.z); const k = Math.max(0.35, 1 - hh / 25); blob.scale.setScalar(k + 0.2); blob.material.opacity = k; }
    sun.position.copy(renderPos).add(SUN_OFF); sun.target.position.copy(renderPos);
    W.tick(dt); tickPuffs(dt); tickLines(dt);
    HUD.update(dt, P, F, camera, renderPos, IN.last());
    AU.update(dt, { speed: P.vel.length(), glide: P.state === 'glide', height: P.hag > 1e6 ? 40 : P.hag, playing: started && !paused });
    renderer.render(scene, camera);
    govern();
  }

  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- title, pause, options ----------
  const ui = { title: $('#title'), pause: $('#pause'), hud: $('#hud') };
  function play() {
    AU.init(); AU.setMuted(opts.mute); AU.play('click');
    ui.title.hidden = true; ui.pause.hidden = true; ui.hud.hidden = false;
    if (!started) { started = true; CAM.set(P.yaw, 14 * Math.PI / 180); }
    paused = false; last = performance.now(); acc = 0;
    IN.lock(canvas);
  }
  function pause() {
    if (!started || paused) return;
    paused = true; pausedAt = performance.now(); ui.pause.hidden = false; IN.clear(); IN.unlock(); AU.play('click'); syncOpts();
  }
  $('#play').onclick = play; $('#resume').onclick = play;
  canvas.addEventListener('mousedown', e => { if (started && !paused && !IN.locked) { IN.lock(canvas); dragging = true; } });
  addEventListener('mouseup', () => { dragging = false; });
  addEventListener('mousemove', e => { if (dragging && !IN.locked && started && !paused) CAM.look(-e.movementX * 0.0035 * opts.sens, e.movementY * 0.0035 * opts.sens * (opts.invertY ? -1 : 1)); });
  IN.onPause = () => pause();
  IN.onAny = code => { if (code === 'KeyM') setMute(!opts.mute); };
  function setMute(m) { opts.mute = m; saveOpts(opts); AU.setMuted(m); $('#mute').innerHTML = m ? '&#128263;' : '&#128266;'; $('#o-mute').checked = m; }
  $('#mute').onclick = () => { AU.init(); setMute(!opts.mute); };
  function syncOpts() {
    $('#o-sens').value = opts.sens; $('#o-stick').value = opts.stick; $('#o-dist').value = opts.camDist;
    $('#o-inv').checked = opts.invertY; $('#o-lite').checked = opts.lite; $('#o-mute').checked = opts.mute;
    $('#p-keys').innerHTML = IN.last() === 'pad'
      ? 'Left stick move &middot; right stick camera &middot; A jump / glide &middot; B drop &middot; L3 or RT sprint &middot; Start pause'
      : '<kbd>WASD</kbd> move &middot; <kbd>Shift</kbd> sprint &middot; <kbd>Space</kbd> jump / glide &middot; <kbd>C</kbd> drop &middot; <kbd>M</kbd> mute';
  }
  for (const [id, k] of [['#o-sens', 'sens'], ['#o-stick', 'stick'], ['#o-dist', 'camDist']]) $(id).oninput = e => { opts = clean({ ...opts, [k]: +e.target.value }); if (k === 'camDist') CAM.want = opts.camDist; saveOpts(opts); };
  $('#o-inv').onchange = e => { opts.invertY = e.target.checked; saveOpts(opts); AU.play('click'); };
  $('#o-lite').onchange = e => { opts.lite = e.target.checked; saveOpts(opts); AU.play('click'); };   // applies on the next load
  $('#o-mute').onchange = e => setMute(e.target.checked);
  setMute(opts.mute); syncOpts(); CAM.want = CAM.dist = opts.camDist;

  // ---------- loop ----------
  let titleT = 0;
  function frame(now) {
    if (G.noLoop) return;   // QA drives steps and renders itself
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (started && paused) { IN.read(); IN.consume(); }   // poll the pad so Start can resume
    if (IN.takePause()) { if (!paused) pause(); else if (started && now - pausedAt > 300) play(); }
    if (started && !paused) {
      const [mx, my, wh] = IN.mouse();
      if (mx || my) CAM.look(-mx * 0.0025 * opts.sens, my * 0.0025 * opts.sens * (opts.invertY ? -1 : 1));
      if (wh) CAM.zoom(wh);
      acc += dt; let n = 0;
      while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; }
      if (n >= 8) acc = 0;
    } else if (!started) { titleT += dt; CAM.yaw = W.SPAWN.yaw + Math.PI * 0.85 + Math.sin(titleT * 0.15) * 0.4; CAM.pitch = 0.12; }
    render(dt, started && !paused ? acc / STEP : 1);
    requestAnimationFrame(frame);
  }
  render(0, 1, true);
  requestAnimationFrame(frame);

  // ---------- test hooks (tools/qa.py loads qa.js with #qa; #shot=name poses a screenshot) ----------
  window.G = { W, PL, P, F, CAM, IN, AU, HUD, step, render, reset, handle, evCount, lastEv, seen, opts: () => opts, loadOpts, saveOpts, clean, KEY, renderer, scene, camera,
    lite, softGL, RES, govern, PUFFS, lines: () => lineMat.opacity, start: () => { started = true; paused = false; ui.title.hidden = true; ui.hud.hidden = false; }, paused: () => paused, pause, blob };
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot && shot !== 'title') {
    G.start(); IN.locked = false;
    const T = W.TOWER;
    if (shot === 'run') { CAM.set(Math.PI * 0.62, 0.2); IN.keys.KeyW = IN.keys.ShiftLeft = true; for (let i = 0; i < 40; i++) step(); IN.clear(); }
    if (shot === 'climb') { PL.place(T.x - T.r1 - 0.36, T.z, Math.PI / 2); IN.keys.KeyD = true; IN.keys.KeyW = true; for (let i = 0; i < 20; i++) step(); IN.keys.KeyD = false; CAM.set(Math.PI / 2 + 0.7, 0.05, 4.5); for (let i = 0; i < 60; i++) step(); IN.clear(); }
    if (shot === 'glide') { PL.place(T.x + T.r2 - 0.5, T.z, Math.PI / 2, T.top); CAM.set(Math.PI / 2 - 0.5, 0.15, 5); IN.keys.KeyW = true; for (let i = 0; i < 30; i++) step(); IN.press('jump'); for (let i = 0; i < 60; i++) step(); IN.clear(); }
    for (let i = 0; i < 30; i++) render(STEP, 1, i === 0);
  }
  if (/^#(qa|perf)$/.test(location.hash)) document.write('<script src="qa.js"><\/script>');   // parser-inserted, so it runs before the page counts as loaded
})();

// Sunny Isle: an open island for kids 5–9. Walk, jump, swim and collect. Slice 1: world + player + collectibles.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE_KEY = 'sunnyisle-v1';
  const WALK = 8, SWIM = 4.5, JUMP = 10.5, GRAVITY = 28, SWIM_Y = -0.55, PLAYER_R = 0.6, PICK_R = 1.7;
  const W = window.WORLD;

  // ================= save =================
  const GFX = {   // graphics levels: Simple / Smooth / Extra smooth
    low:  { name: 'Simple', smooth: false, round: false, shadows: 0, maxDpr: 1, tone: false },
    med:  { name: 'Smooth', smooth: true, round: false, shadows: 1024, maxDpr: 1.5, tone: false },
    high: { name: 'Extra smooth', smooth: true, round: true, shadows: 2048, maxDpr: 2, tone: true },
  };
  const defaultGfx = () => ({ q: matchMedia('(pointer: coarse)').matches ? 'med' : 'high', res: 1, auto: true });
  function freshSave() { return { v: 1, got: {}, x: 0, z: 14, ry: Math.PI, muted: false, q: {}, qgot: {}, carry: null, active: null, gfx: defaultGfx(), deco: [], dayNight: true, tod: 0.2 }; }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY)), s = freshSave();
      if (!raw || typeof raw !== 'object') return s;
      if (raw.got && typeof raw.got === 'object') for (const k of Object.keys(raw.got)) if (/^(shell|star)\d+$/.test(k) && raw.got[k] === true) s.got[k] = true;
      if (isFinite(raw.x) && isFinite(raw.z) && Math.hypot(raw.x, raw.z) < 120) { s.x = Number(raw.x); s.z = Number(raw.z); }
      if (isFinite(raw.ry)) s.ry = Number(raw.ry);
      s.muted = raw.muted === true;
      s.deco = raw.deco;   // BUILD.init cleans it
      s.dayNight = raw.dayNight !== false;
      if (isFinite(raw.tod)) s.tod = ((Number(raw.tod) % 1) + 1) % 1;
      if (raw.gfx && typeof raw.gfx === 'object') {
        if (GFX[raw.gfx.q]) s.gfx.q = raw.gfx.q;
        if (isFinite(raw.gfx.res)) s.gfx.res = Math.max(0.5, Math.min(1, Math.round(Number(raw.gfx.res) * 10) / 10));
        s.gfx.auto = raw.gfx.auto !== false;
      }
      s.q = raw.q; s.qgot = raw.qgot; s.carry = raw.carry === 'card' ? 'card' : null; s.active = typeof raw.active === 'string' ? raw.active : null;   // checked by QUESTS.init
      return s;
    } catch (e) { return freshSave(); }
  }
  let S = load();
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } };

  // ================= scene =================
  const renderer = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: true });
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe9ff); scene.fog = new THREE.Fog(0xbfe9ff, 90, 260);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x6a8a4a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d6, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 140 });
  sun.shadow.bias = -0.0006; scene.add(sun, sun.target);
  const world = W.build(scene);

  // ================= day and night =================
  // One day lasts DAY_LEN seconds. Nights are gentle (still easy to see), with stars, fireflies and glowing windows.
  const DAY_LEN = 480;
  const DN = { night: 0, dusk: 0, wasNight: false };
  const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const C3 = h => new THREE.Color(h);
  const SKY = { day: C3(0xbfe9ff), dusk: C3(0xffb08a), night: C3(0x23356b) };
  const winMats = []; scene.traverse(o => { if (o.material && o.material.emissive && o.material.emissive.getHex() === 0x332a00) winMats.push(o.material); });
  const stars = (() => {
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.3, r = 420; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    m.renderOrder = -1; scene.add(m); return m;
  })();
  const flies = (() => {   // fireflies in the meadow, forest and around the pond
    const n = 90, pos = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) {
      const area = [[55, 12, 22], [-50, -30, 26], [W.POND.x, W.POND.z, 16]][i % 3], a = Math.random() * Math.PI * 2, r = Math.random() * area[2];
      const x = area[0] + Math.cos(a) * r, z = area[1] + Math.sin(a) * r; base.push([x, Math.max(0, W.height(x, z)) + 0.6 + Math.random() * 1.6, z, Math.random() * 6]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff27a, size: 0.32, transparent: true, opacity: 0, depthWrite: false }));
    m.userData.base = base; scene.add(m); return m;
  })();
  function dayNight(t, dt) {
    if (S.dayNight && started && !paused) S.tod = (S.tod + dt / DAY_LEN) % 1;
    const d = S.dayNight ? S.tod : 0.25;
    // day 0–0.62 · dusk · night 0.72–0.9 · dawn · day
    const n = smoothstep(0.62, 0.72, d) * (1 - smoothstep(0.9, 0.98, d));
    const dusk = Math.max(0, 1 - Math.abs(d - 0.66) / 0.06, 1 - Math.abs(d - 0.94) / 0.05) * 0.8;
    DN.night = n; DN.dusk = dusk;
    const sky = SKY.day.clone().lerp(SKY.night, n).lerp(SKY.dusk, dusk * (1 - n * 0.5));
    scene.background.copy(sky); scene.fog.color.copy(sky);
    hemi.intensity = 1.1 - n * 0.5; hemi.color.setHex(0xdff4ff).lerp(C3(0x9fb4ff), n);
    sun.intensity = 1.6 - n * 1.15; sun.color.setHex(0xfff2d6).lerp(C3(0xb8c8ff), n).lerp(C3(0xffb070), dusk * 0.6);
    for (const m of winMats) m.emissive.setHex(0x332a00).lerp(C3(0xffc24a), n);
    stars.material.opacity = n; stars.position.copy(camera.position); stars.visible = n > 0.01;
    flies.visible = n > 0.05; flies.material.opacity = n;
    if (flies.visible) {
      const p = flies.geometry.attributes.position;
      flies.userData.base.forEach(([x, y, z, ph], i) => p.setXYZ(i, x + Math.sin(t * 0.7 + ph) * 0.8, y + Math.sin(t * 1.3 + ph * 2) * 0.3, z + Math.cos(t * 0.6 + ph) * 0.8));
      p.needsUpdate = true;
    }
    const isNight = n > 0.6;
    if (isNight && !DN.wasNight && started) toast('🌙 Night time! Look for fireflies ✨');
    if (!isNight && DN.wasNight && started) toast('🌅 Good morning!');
    DN.wasNight = isNight;
  }

  // ================= graphics settings =================
  function applyGfx() {
    const g = GFX[S.gfx.q];
    renderer.setPixelRatio(Math.min(devicePixelRatio, g.maxDpr) * S.gfx.res);
    renderer.shadowMap.enabled = !!g.shadows; sun.castShadow = !!g.shadows;
    if (g.shadows && sun.shadow.mapSize.x !== g.shadows) { sun.shadow.mapSize.set(g.shadows, g.shadows); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    renderer.toneMapping = g.tone ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; renderer.toneMappingExposure = 1.3;
    world.setDetail(g);
    scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    if (typeof resize === 'function') resize();
  }
  // auto-adjust: if the game keeps running below ~35 fps, step the graphics down (never up)
  const perf = { t: 0, n: 0 };
  function autoCheck(dt) {
    if (!S.gfx.auto || !started || paused) { perf.t = perf.n = 0; return; }
    perf.t += dt; perf.n++;
    if (perf.t < 3) return;
    const fps = perf.n / perf.t; perf.t = perf.n = 0;
    if (fps >= 35) return;
    if (S.gfx.q === 'high') S.gfx.q = 'med'; else if (S.gfx.q === 'med') S.gfx.q = 'low'; else if (S.gfx.res > 0.5) S.gfx.res = Math.max(0.5, Math.round((S.gfx.res - 0.2) * 10) / 10); else return;
    save(); applyGfx(); settingsUI();
    toast(`🐢 Graphics set to ${GFX[S.gfx.q].name}${S.gfx.res < 1 ? ' at ' + Math.round(S.gfx.res * 100) + '%' : ''} so the game runs smoothly`);
  }

  // ================= the player (a little explorer) =================
  const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  function makeKid() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const skin = mat(0xf2c39a), shirt = mat(0x3fa9f5), shorts = mat(0x34495e), shoe = mat(0xffffff), hair = mat(0x5a3a22), pack = mat(0xffc93c);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.8, 12), shirt); torso.position.y = 0.95;
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.48, 0.25, 12), shorts); hips.position.y = 0.5;
    const head = new THREE.Group(); head.position.y = 1.72;
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), skin);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairCap.rotation.x = -0.25;
    const eyeG = new THREE.SphereGeometry(0.07, 8, 6), eyeM = mat(0x222222);
    const e1 = new THREE.Mesh(eyeG, eyeM); e1.position.set(-0.19, 0.02, 0.5); const e2 = e1.clone(); e2.position.x = 0.19;
    const cheekM = mat(0xff9a9a), c1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), cheekM); c1.position.set(-0.32, -0.12, 0.42); c1.scale.z = 0.4;
    const c2 = c1.clone(); c2.position.x = 0.32;
    const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16, 1, false, -Math.PI / 2, Math.PI), mat(0xe2574c)); capBrim.position.set(0, 0.32, 0.38); capBrim.rotation.x = 0.15;
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(0xe2574c)); capTop.position.y = 0.04;
    head.add(face, hairCap, capTop, capBrim, e1, e2, c1, c2);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.32), pack); bag.position.set(0, 1.0, -0.5);
    const limb = (m, len, r) => { const piv = new THREE.Group(), l = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, len, 8), m); l.position.y = -len / 2; piv.add(l); return piv; };
    const legL = limb(shorts, 0.5, 0.15), legR = limb(shorts, 0.5, 0.15); legL.position.set(-0.2, 0.45, 0); legR.position.set(0.2, 0.45, 0);
    for (const L of [legL, legR]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.38), shoe); f.position.set(0, -0.52, 0.06); L.add(f); }
    const armL = limb(shirt, 0.62, 0.12), armR = limb(shirt, 0.62, 0.12); armL.position.set(-0.55, 1.3, 0); armR.position.set(0.55, 1.3, 0);
    for (const A of [armL, armR]) { const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), skin); hnd.position.y = -0.66; A.add(hnd); }
    body.add(torso, hips, head, bag, legL, legR, armL, armR);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData = { body, head, legL, legR, armL, armR };
    return g;
  }
  const kid = makeKid(); scene.add(kid);
  const P = { x: S.x, z: S.z, y: 3, vx: 0, vz: 0, vy: 0, ry: S.ry, grounded: false, swimming: false, walkT: 0, farTip: -99 };
  P.y = floorAt(P.x, P.z);

  // ================= collectibles =================
  const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.28 : 0.62, a = Math.PI / 2 + i * Math.PI / 5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; })();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); starGeo.center();
  const starMat = mat(0xffd23f, { emissive: 0x8a6400, emissiveIntensity: 0.6 });
  const shellGeo = new THREE.ConeGeometry(0.42, 0.5, 9, 1, true); shellGeo.rotateX(Math.PI / 2);
  const shellMat = new THREE.MeshLambertMaterial({ color: 0xffa3c4, side: THREE.DoubleSide, emissive: 0x401020 });
  const items = [];
  W.spots.shells.forEach((s, i) => items.push({ id: 'shell' + i, kind: 'shell', ...s }));
  W.spots.stars.forEach((s, i) => items.push({ id: 'star' + i, kind: 'star', ...s }));
  const STAR_HINTS = ['by the lighthouse door', 'at the end of the pier', 'in the middle of the pond', 'deep in the forest', 'in the flower meadow',
    'behind a house in the village', 'on the west beach', 'on the north shore', 'on the side of the big hill', 'in the grass near the beach path'];
  for (const it of items) {
    const m = new THREE.Mesh(it.kind === 'star' ? starGeo : shellGeo, it.kind === 'star' ? starMat : shellMat);
    m.castShadow = true; m.position.set(it.x, it.y + (it.kind === 'star' ? 1.3 : 0.35), it.z); m.visible = !S.got[it.id];
    scene.add(m); it.mesh = m;
  }
  const count = kind => items.filter(i => i.kind === kind && S.got[i.id]).length;
  const total = kind => items.filter(i => i.kind === kind).length;

  // sparkles when something is picked up
  const sparkG = new THREE.OctahedronGeometry(0.12, 0), sparks = [];
  function burst(x, y, z, color) {
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(sparkG, new THREE.MeshBasicMaterial({ color, transparent: true }));
      m.position.set(x, y, z); scene.add(m);
      const a = Math.random() * Math.PI * 2, u = Math.random();
      sparks.push({ m, vx: Math.cos(a) * (2 + u * 3), vy: 3 + Math.random() * 4, vz: Math.sin(a) * (2 + u * 3), t: 0 });
    }
  }
  function collect(it) {
    S.got[it.id] = true; it.mesh.visible = false; save();
    burst(it.mesh.position.x, it.mesh.position.y, it.mesh.position.z, it.kind === 'star' ? 0xffd23f : 0xff8ab5);
    const n = count(it.kind), T = total(it.kind);
    if (it.kind === 'star') { sfx.star(); toast(n === T ? `🌟 You found ALL ${T} stars! Amazing!` : `⭐ Star ${n} of ${T}!`); }
    else { sfx.shell(); toast(n === T ? `🐚 All ${T} shells! What a collection!` : `🐚 Shell ${n} of ${T}`); }
    hud();
  }

  // ================= input =================
  const keys = {};
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const camCtl = { yaw: S.ry + Math.PI, pitch: 0.38, dist: 13, drag: null, lastDrag: -99 };
  let jumpQueued = false, started = false, paused = false;
  addEventListener('keydown', e => {
    if (!started) return;
    keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); jumpQueued = true; }
    if (e.code === 'KeyB') toggleBook();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy.id = null; joyShow(false); });
  const cv = $('#cv');
  cv.addEventListener('pointerdown', e => {
    if (!started) return;
    audio();
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && joy.id === null) {
      joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joyShow(true);
    } else if (!camCtl.drag) camCtl.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) {
      const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), m = 55, k = d > m ? m / d : 1;
      joy.x = dx * k / m; joy.y = dy * k / m; joyShow(true);
    } else if (camCtl.drag && e.pointerId === camCtl.drag.id) {
      camCtl.yaw -= (e.clientX - camCtl.drag.x) * 0.006;
      camCtl.pitch = Math.max(0.12, Math.min(1.1, camCtl.pitch + (e.clientY - camCtl.drag.y) * 0.004));
      camCtl.drag.x = e.clientX; camCtl.drag.y = e.clientY; camCtl.lastDrag = clock.elapsedTime;
    }
  });
  const endPtr = e => {
    if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyShow(false); }
    if (camCtl.drag && e.pointerId === camCtl.drag.id) camCtl.drag = null;
  };
  addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
  cv.addEventListener('wheel', e => { e.preventDefault(); camCtl.dist = Math.max(7, Math.min(24, camCtl.dist + e.deltaY * 0.01)); }, { passive: false });
  $('#jump').addEventListener('pointerdown', e => { e.preventDefault(); audio(); jumpQueued = true; });
  function joyShow(on) {
    const j = $('#joy'); j.hidden = !on; if (!on) return;
    j.style.left = joy.ox + 'px'; j.style.top = joy.oy + 'px';
    $('#joy i').style.transform = `translate(${joy.x * 40}px, ${joy.y * 40}px)`;
  }

  // ================= movement =================
  function floorAt(x, z) {
    let f = W.height(x, z);
    const pl = W.PLAZA; if (Math.hypot(x - pl.x, z - pl.z) < pl.r * 0.62) f = Math.max(f, 2.65);
    const pr = W.spots.pier; if (Math.abs(x - pr.x) < pr.w && z > pr.z0 && z < pr.z1) f = Math.max(f, pr.y);
    return f;
  }
  function swingCam(dt, spd) {   // camera gently swings behind the player while moving (unless it was just dragged)
    if (spd > 1 && clock.elapsedTime - camCtl.lastDrag > 2.5) { let d = (P.ry + Math.PI) - camCtl.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camCtl.yaw += d * Math.min(1, dt * 0.9); }
  }
  function step(dt) {
    if (paused) { P.vx = P.vz = 0; return 0; }
    const V = P.ride;
    if (V && V.train) { jumpQueued = false; P.grounded = true; P.swimming = false; swingCam(dt, RIDES.train.wait > 0 ? 0 : 5); S.x = P.x; S.z = P.z; S.ry = P.ry; return 0; }   // RIDES moves us
    // camera-relative input
    let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
    let iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const fx = -Math.sin(camCtl.yaw), fz = -Math.cos(camCtl.yaw);         // camera forward on the ground
    const wx = fx * -iz + -fz * ix, wz = fz * -iz + fx * ix;
    const ground = floorAt(P.x, P.z);
    P.swimming = !V && ground < SWIM_Y && P.y <= SWIM_Y + 0.6;
    const sp = V ? V.speed : P.swimming ? SWIM : WALK, k = Math.min(1, dt * (V ? 4 : 10));
    P.vx += (wx * sp - P.vx) * k; P.vz += (wz * sp - P.vz) * k;
    const ox = P.x, oz = P.z;
    P.x += P.vx * dt; P.z += P.vz * dt;
    // bump into trees, rocks and houses
    for (const c of W.colliders.concat(QUESTS.colliders(), BUILD.colliders())) {
      const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = c.r + PLAYER_R;
      if (d < m && d > 1e-4) { P.x = c.x + dx / d * m; P.z = c.z + dz / d * m; }
    }
    // don't swim off to the edge of the world
    const r = Math.hypot(P.x, P.z), maxR = W.coastR(Math.atan2(P.z, P.x)) + 20;
    if (r > maxR) { P.x *= maxR / r; P.z *= maxR / r; if (clock.elapsedTime - P.farTip > 6) { P.farTip = clock.elapsedTime; toast('🌊 That\'s far enough! Let\'s swim back to the island.'); } }
    // bikes stay on land, boats stay in deep water
    if (V && !V.ok(P.x, P.z)) { P.x = ox; P.z = oz; P.vx *= -0.2; P.vz *= -0.2; }
    // jumping, gravity, swimming
    const floor = V && V.id === 'boat' ? 0 : Math.max(floorAt(P.x, P.z), SWIM_Y);
    const jumpV = V ? JUMP * V.jump : P.swimming ? JUMP * 0.7 : JUMP;
    if (jumpQueued && jumpV && (P.grounded || P.swimming)) { P.vy = jumpV; P.grounded = false; P.swimming ? sfx.splash() : sfx.jump(); }
    jumpQueued = false;
    P.vy -= GRAVITY * dt; P.y += P.vy * dt;
    if (P.y <= floor) { if (!P.grounded && P.vy < -12) sfx.land(); P.y = floor; P.vy = 0; P.grounded = true; } else P.grounded = false;
    // pick things up
    for (const it of items) if (!S.got[it.id] && Math.hypot(it.x - P.x, it.z - P.z) < PICK_R && Math.abs(it.mesh.position.y - (P.y + 1)) < 2.6) collect(it);
    // face where we're going, animate the legs
    const spd = Math.hypot(P.vx, P.vz);
    if (spd > 0.5) { const want = Math.atan2(P.vx, P.vz); let d = want - P.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); P.ry += d * Math.min(1, dt * 12); }
    P.walkT += dt * spd * 1.25;
    S.x = P.x; S.z = P.z; S.ry = P.ry;
    swingCam(dt, spd);
    return spd;
  }

  function animateKid(t, spd) {
    const u = kid.userData, sw = Math.sin(P.walkT * 2.2) * Math.min(1, spd / WALK);
    kid.position.set(P.x, P.y, P.z); kid.rotation.y = P.ry;
    if (P.ride) {   // sitting on a ride: legs forward, hands out (pedalling on the bike)
      const V = P.ride, ped = V.id === 'bike' ? Math.sin(P.walkT * 3) * 0.5 : 0;
      kid.position.y = (V.train ? P.y : P.y + (V.id === 'boat' ? V.g.position.y : 0)) + V.g.userData.seatY - 0.45 + (V.id === 'bike' ? 0.15 : 0);
      u.legL.rotation.x = -1.4 + ped; u.legR.rotation.x = -1.4 - ped;
      u.armL.rotation.x = u.armR.rotation.x = V.train ? -0.4 + Math.sin(t * 3) * 0.1 : -1.2;
      u.body.position.y = 0; u.body.rotation.x = V.id === 'bike' ? 0.2 : 0;
    } else if (P.swimming) {
      u.legL.rotation.x = Math.sin(t * 8) * 0.6; u.legR.rotation.x = -Math.sin(t * 8) * 0.6;
      u.armL.rotation.x = -2.6 + Math.sin(t * 5) * 0.8; u.armR.rotation.x = -2.6 - Math.sin(t * 5) * 0.8;
      u.body.position.y = Math.sin(t * 3) * 0.06; u.body.rotation.x = 0.5;
    } else if (!P.grounded) {
      u.legL.rotation.x = -0.5; u.legR.rotation.x = 0.4; u.armL.rotation.x = u.armR.rotation.x = -2.4;
      u.body.position.y = 0; u.body.rotation.x = 0;
    } else {
      u.legL.rotation.x = sw * 0.9; u.legR.rotation.x = -sw * 0.9; u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = sw * 0.8;
      u.body.position.y = Math.abs(Math.sin(P.walkT * 2.2)) * 0.1 * Math.min(1, spd / WALK) + Math.sin(t * 2) * 0.015;
      u.body.rotation.x = 0;
    }
    u.head.rotation.z = Math.sin(t * 1.3) * 0.04;
  }

  function updateCamera(dt) {
    let tx = P.x, ty = P.y + 1.6, tz = P.z, d = camCtl.dist, yaw = camCtl.yaw, pitch = camCtl.pitch;
    const fo = window.QUESTS && QUESTS.focus();
    if (fo) {   // talking: look from the side so the kid and the friend are both in view
      tx = (P.x + fo.x) / 2; tz = (P.z + fo.z) / 2; ty = P.y + 1.3; d = 8; pitch = 0.22;
      const side = Math.atan2(fo.x - P.x, fo.z - P.z) + Math.PI / 2, other = side + Math.PI;
      yaw = Math.cos(side - camCtl.yaw) > Math.cos(other - camCtl.yaw) ? side : other;
    }
    const cx = tx + Math.sin(yaw) * Math.cos(pitch) * d, cz = tz + Math.cos(yaw) * Math.cos(pitch) * d;
    let cy = ty + Math.sin(pitch) * d;
    cy = Math.max(cy, W.height(cx, cz) + 1.2, 0.8);
    const k = Math.min(1, dt * 8);
    camera.position.x += (cx - camera.position.x) * k; camera.position.y += (cy - camera.position.y) * k; camera.position.z += (cz - camera.position.z) * k;
    camera.lookAt(tx, ty, tz);
    sun.position.set(P.x + 30, P.y + 50, P.z + 20); sun.target.position.set(P.x, P.y, P.z);
  }

  // ================= sound (synthesized, no files) =================
  let AC = null;
  function audio() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  function tone(f, d, { type = 'sine', vol = 0.12, delay = 0, slide = 0 } = {}) {
    if (!AC || S.muted) return;
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const sfx = {
    star() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', delay: i * 0.08 })); },
    shell() { [659, 880].forEach((f, i) => tone(f, 0.22, { type: 'sine', delay: i * 0.07 })); },
    jump() { tone(330, 0.18, { type: 'square', vol: 0.04, slide: 2 }); },
    toot() { tone(440, 0.35, { type: 'square', vol: 0.05 }); tone(554, 0.35, { type: 'square', vol: 0.04, delay: 0.4 }); },
    land() { tone(140, 0.1, { type: 'triangle', vol: 0.08 }); },
    splash() { tone(500, 0.25, { type: 'sawtooth', vol: 0.03, slide: 0.3 }); },
  };

  // ================= HUD, book, map, toasts =================
  function hud() {
    $('#c-star').textContent = `${count('star')}/${total('star')}`;
    $('#c-shell').textContent = `${count('shell')}/${total('shell')}`;
    $('#mute').textContent = S.muted ? '🔇' : '🔊';
    $('#c-friend').textContent = `${QUESTS.doneCount()}/${QUESTS.DEFS.length}`;
  }
  let toastT = null;
  let toast = function (html) {
    const t = $('#toast'); t.innerHTML = html; t.hidden = false; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  };
  function toggleBook(force) {
    const b = $('#book'), open = force !== undefined ? force : b.hidden;
    b.hidden = !open; if (!open) return;
    const stars = items.filter(i => i.kind === 'star'), shells = items.filter(i => i.kind === 'shell');
    $('#b-stars').innerHTML = stars.map((it, i) => `<div class="slot ${S.got[it.id] ? 'got' : ''}">${S.got[it.id] ? '⭐' : '?'}<small>${S.got[it.id] ? 'Found!' : 'Look ' + STAR_HINTS[i]}</small></div>`).join('');
    $('#b-shells').innerHTML = shells.map(it => `<div class="slot small ${S.got[it.id] ? 'got' : ''}">${S.got[it.id] ? '🐚' : '·'}</div>`).join('');
    $('#b-friends').innerHTML = QUESTS.bookHTML();
    $('#b-count').textContent = `${QUESTS.doneCount()} of ${QUESTS.DEFS.length} friends helped · ${count('star')} of ${total('star')} stars · ${count('shell')} of ${total('shell')} shells`;
  }
  $('#book-btn').addEventListener('click', () => { audio(); toggleBook(); });
  function settingsUI() {
    document.querySelectorAll('#set-q button').forEach(b => b.classList.toggle('on', b.dataset.q === S.gfx.q));
    $('#set-res').value = Math.round(S.gfx.res * 100); $('#set-res-v').textContent = Math.round(S.gfx.res * 100) + '%';
    $('#set-auto').checked = S.gfx.auto; $('#set-sound').checked = !S.muted; $('#set-daynight').checked = S.dayNight;
  }
  const openSettings = on => { $('#settings').hidden = !on; if (on) settingsUI(); };
  $('#set-btn').addEventListener('click', () => { audio(); openSettings(true); });
  $('#title-set').addEventListener('click', () => { audio(); openSettings(true); });
  $('#set-close').addEventListener('click', () => openSettings(false));
  document.querySelectorAll('#set-q button').forEach(b => b.addEventListener('click', () => { S.gfx.q = b.dataset.q; save(); applyGfx(); settingsUI(); }));
  $('#set-res').addEventListener('input', e => { S.gfx.res = Number(e.target.value) / 100; save(); applyGfx(); settingsUI(); });
  $('#set-auto').addEventListener('change', e => { S.gfx.auto = e.target.checked; save(); });
  $('#set-sound').addEventListener('change', e => { S.muted = !e.target.checked; save(); hud(); });
  $('#set-daynight').addEventListener('change', e => { S.dayNight = e.target.checked; save(); });
  $('#book-close').addEventListener('click', () => toggleBook(false));
  $('#mute').addEventListener('click', () => { S.muted = !S.muted; save(); hud(); audio(); });

  // mini-map: the island is drawn once, the player arrow every frame
  const mapC = $('#map'), mctx = mapC.getContext('2d'), MAP = 120, MAP_SPAN = 230;
  const mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = MAP;
  const toMap = (x, z) => [(x / MAP_SPAN + 0.5) * MAP, (z / MAP_SPAN + 0.5) * MAP];
  (() => {
    const c = mapBg.getContext('2d'), img = c.createImageData(MAP, MAP);
    for (let py = 0; py < MAP; py++) for (let px = 0; px < MAP; px++) {
      const x = (px / MAP - 0.5) * MAP_SPAN, z = (py / MAP - 0.5) * MAP_SPAN, h = W.height(x, z), i = (py * MAP + px) * 4;
      const col = h < 0 ? [90, 190, 235] : h < 0.8 ? [243, 220, 160] : h > 9 ? [150, 170, 120] : [120, 200, 95];
      img.data.set([...col, 255], i);
    }
    c.putImageData(img, 0, 0);
    c.font = '10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const [lx, lz] = toMap(W.spots.lighthouse.x, W.spots.lighthouse.z); c.fillText('🗼', lx, lz);
    const [vx, vz] = toMap(W.PLAZA.x, W.PLAZA.z); c.fillText('🏠', vx, vz);
    const [px2, pz2] = toMap(W.spots.pier.x, W.spots.pier.z1); c.fillText('⚓', px2, pz2);
  })();
  function drawMap() {
    mctx.clearRect(0, 0, MAP, MAP); mctx.drawImage(mapBg, 0, 0);
    QUESTS.drawMap(mctx, toMap);
    const mx = (P.x / MAP_SPAN + 0.5) * MAP, mz = (P.z / MAP_SPAN + 0.5) * MAP;
    mctx.save(); mctx.translate(mx, mz); mctx.rotate(-P.ry + Math.PI);
    mctx.fillStyle = '#e2574c'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.moveTo(0, -6); mctx.lineTo(4.5, 5); mctx.lineTo(-4.5, 5); mctx.closePath(); mctx.fill(); mctx.stroke();
    mctx.restore();
  }

  // ================= loop =================
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); applyGfx();
  const clock = new THREE.Clock();
  let saveT = 0;
  function frame() {
    const raw = clock.getDelta(), dt = Math.min(0.05, raw), t = clock.elapsedTime;
    autoCheck(raw);
    const spd = started ? step(dt) : 0;
    if (started) QUESTS.update(t, dt, P);
    RIDES.update(t, dt); BUILD.update(t);
    animateKid(t, spd);
    for (const it of items) if (it.mesh.visible) { it.mesh.rotation.y = t * 2 + it.x; it.mesh.position.y = it.y + (it.kind === 'star' ? 1.3 : 0.35) + Math.sin(t * 2.5 + it.z) * 0.15; }
    for (const s of sparks) { s.t += dt; s.vy -= 12 * dt; s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt; s.m.material.opacity = 1 - s.t / 0.9; }
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].t > 0.9) { scene.remove(sparks[i].m); sparks[i].m.material.dispose(); sparks.splice(i, 1); }
    world.update(t, dt);
    dayNight(t, dt);
    if (!started) camCtl.yaw += dt * 0.08;   // slow orbit behind the title
    updateCamera(started ? dt : 1);
    drawMap();
    if (started && (saveT += dt) > 5) { saveT = 0; save(); }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  $('#play').addEventListener('click', () => {
    audio(); started = true; $('#title').hidden = true;
    for (const id of ['#hud', '#jump', '#map']) $(id).hidden = false;
    toast(count('star') + count('shell') ? 'Welcome back! 🌞' : 'Explore the island! Find ⭐ stars and 🐚 shells.');
  });
  QUESTS.init({ S: () => S, save, scene, floorAt, toast: h => toast(h), sfx, burst, hud, audio, player: () => P,
    setPaused: v => { paused = v; if (v) { jumpQueued = false; joy.x = joy.y = 0; } }, time: () => clock.elapsedTime, started: () => started });
  const busy = () => paused || !$('#book').hidden || !$('#settings').hidden;
  const rideApi = { S: () => S, save, scene, floorAt, toast: h => toast(h), sfx, burst, audio, player: () => P, started: () => started, busy,
    found: () => count('star') + count('shell') + QUESTS.doneCount(), night: () => DN.night };
  RIDES.init(rideApi); BUILD.init(rideApi);
  hud();
  updateCamera(1);
  requestAnimationFrame(frame);

  // test hooks (tools/qa.py loads qa.js with #qa)
  window.G = { DN, dayNight, DAY_LEN, busy, GFX, applyGfx, autoCheck, settingsUI, perf, P, S: () => S, setS: s => { S = s; }, freshSave, load, save, step, items, collect, keys, joy, camCtl, floorAt, toggleBook, hud,
    start: () => $('#play').click(), scene, camera, renderer, sfx, get started() { return started; } };
  // screenshot scenes for tools/qa.py --shots (#shot=name)
  const shot = (location.hash.match(/^#shot=(\w[\w-]*)/) || [])[1];
  if (shot && shot !== 'title') {
    localStorage.removeItem(SAVE_KEY); S = freshSave(); $('#play').click(); $('#toast').hidden = true; toast = () => {};
    const put = (x, z, ry, yaw, pitch, dist) => { P.x = x; P.z = z; P.y = floorAt(x, z); P.grounded = true; P.ry = ry; camCtl.yaw = yaw; camCtl.pitch = pitch; camCtl.dist = dist; camCtl.lastDrag = 1e9; updateCamera(1); };
    if (shot === 'hill') put(W.spots.lighthouse.x - 6, W.spots.lighthouse.z + 12, 0.4, 0.9, 0.3, 14);
    else put(4, 22, Math.PI, 0.25, 0.32, 12);
    const F = QUESTS.F, near = (f, d, yaw) => { put(f.x + Math.sin(yaw) * d, f.z + Math.cos(yaw) * d, yaw + Math.PI, yaw, 0.28, 7.5); QUESTS.update(0, 0.016, P); };
    if (shot === 'pingo') near(F.Pingo, 3.2, -0.5);
    if (shot === 'meadow') near(F.Prickles, 3.4, 0.4);
    if (shot === 'talk' || shot === 'talk-phone') { near(F.Hoot, 2.6, 0.2); QUESTS.talk(); }
    if (shot === 'party') {
      for (const d of QUESTS.DEFS) S.q[d.id] = 'done';
      QUESTS.init.replace();
      put(W.PLAZA.x + 2, W.PLAZA.z + 13, Math.PI, 0.15, 0.42, 9);
    }
    const gl = shot.match(/^gfx-(low|med|high)$/);
    if (gl) { S.gfx = { q: gl[1], res: 1, auto: false }; applyGfx(); put(W.HILL.x - 30, W.HILL.z + 34, 2.4, -2.45, 0.3, 13); }
    if (shot === 'settings' || shot === 'settings-phone') openSettings(true);
    const RV = RIDES.V;
    if (shot === 'bike') { RIDES.reset(); put(RV.bike.x - 2.5, RV.bike.z - 1, 1.2, -1.9, 0.3, 8); RIDES.update(0, 0.016); RIDES.toggle(); P.x += 2; step(0.016); RIDES.update(0, 0.016); }
    if (shot === 'boat') { RIDES.reset(); put(RV.boat.x - 1.5, RV.boat.z + 1.5, 0, 0, 0, 1); P.y = SWIM_Y; RIDES.update(0, 0.016); RIDES.toggle(); P.x += 4; P.z += 3; P.ry = 0.6; RIDES.update(0, 0.016); camCtl.yaw = 2.2; camCtl.pitch = 0.3; camCtl.dist = 10; updateCamera(1); }
    if (shot === 'train' || shot === 'cover') { RIDES.train.u = 0.08; RIDES.train.wait = 99; RIDES.update(0, 0.016); const c = RIDES.train.cars[0].position; put(c.x - 2, c.z - 1.5, 0, 0, 0, 1); RIDES.update(0, 0.016); RIDES.toggle(); RIDES.update(0, 0.016); camCtl.yaw = P.ry + 2.3; camCtl.pitch = 0.3; camCtl.dist = 12; updateCamera(1); }
    if (shot === 'build' || shot === 'build-phone') {
      S.got = Object.fromEntries(items.map(i => [i.id, true])); hud();
      const sp = [[0, 9, 46, 0], [0, 10.5, 46, 0], [1, 7, 47.6, 0], [1, 12.6, 47.6, 0], [3, 6, 51, 0], [5, 13, 51, 0], [6, 9.6, 52, 0.6], [4, 7, 48.6, 0], [7, 13.6, 54.5, 0], [2, 10, 49, Math.PI]];
      for (const d of sp) S.deco.push(d); BUILD.reload();
      BUILD.toggle(true); BUILD.pick(4); for (let i = 0; i < 40; i++) { put(9.5 + (i % 8) * 0.5, 41 - Math.floor(i / 8) * 0.6, 0.1, Math.PI + 0.25, 0.42, 11); if (BUILD.spot().ok) break; } BUILD.update(0); $('#toast').hidden = true;
    }
    if (shot === 'newdeco') { S.got = Object.fromEntries(items.map(i => [i.id, true])); S.q = { Pingo: 'done', Dot: 'done', Hoot: 'done', Ribbit: 'done', Shelly: 'done', Prickles: 'done' }; hud(); for (const d of [[8, 4, 40, 0.4], [9, 8, 43, 0], [10, 12, 41.5, -0.5], [11, 6.5, 46.5, 0]]) S.deco.push(d); BUILD.reload(); put(8, 34, 0, Math.PI + 0.05, 0.3, 12); }
    if (shot === 'night') { S.tod = 0.8; S.dayNight = true; dayNight(0, 0); S.got = Object.fromEntries(items.map(i => [i.id, true])); hud(); for (const d of [[4, 9, 46, 0], [4, 12, 47, 0], [8, 7, 49, 0.5], [9, 12.5, 50, 0], [10, 10, 52.5, 0.3], [11, 14.5, 53, 0]]) S.deco.push(d); BUILD.reload(); put(9.5, 41.5, 0.1, Math.PI + 0.25, 0.36, 12); }
    if (shot === 'cover') { camCtl.yaw = P.ry + 2.0; camCtl.dist = 11; updateCamera(1); const st = document.createElement('style'); st.textContent = '#hud,#map,#jump,#ride,#quest{display:none!important}'; document.head.appendChild(st); }
    if (shot === 'book') { ['star0', 'star3', 'star6', 'shell1', 'shell2', 'shell5'].forEach(k => { S.got[k] = true; }); hud(); toggleBook(true); }
  }
  if (location.hash === '#qa') { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();

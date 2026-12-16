// Skyfold combat effects: GPU particles (motion computed in the vertex shader), sword slash ribbons, ground shockwaves and telegraph rings.
window.FX = (() => {
  const F = { t: 0, k: 1, mot: 1 };   // k: particle scale from the Graphics setting; mot: 1, or 0.3 with prefers-reduced-motion
  let scene, lite, sys = [], ribbons = [], waves = [], scale = 1;

  // ---- GPU particles: one ring buffer per blend mode; spawning writes attributes, the shader does the motion ----
  function makeSys(n, additive) {
    const g = new THREE.BufferGeometry(), A = {};
    for (const [k, w] of [['p0', 3], ['v', 3], ['tl', 4], ['c', 3]]) { A[k] = new Float32Array(n * w); g.setAttribute(k, new THREE.BufferAttribute(A[k], w)); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const u = { uT: { value: 0 }, uS: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 p0, v, c; attribute vec4 tl; uniform float uT, uS; varying vec3 vc; varying float va;
        void main(){ float age = uT - tl.x, life = tl.y, k = 1.0 - age / life;
          if (age < 0.0 || k <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
          float drag = 3.0, dd = (1.0 - exp(-drag * age)) / drag;
          vec3 p = p0 + v * dd + vec3(0.0, -tl.w * 0.5 * age * age, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          float s = tl.z * (tl.z > 0.5 ? (0.6 + 0.8 * (1.0 - k)) : (0.4 + 0.6 * k));
          gl_PointSize = s * uS / -mv.z; vc = c; va = min(1.0, (1.0 - k) * 12.0) * k; }`,
      fragmentShader: `varying vec3 vc; varying float va; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard;
        float a = (1.0 - d * d) * va; gl_FragColor = vec4(vc * (1.0 + (1.0 - d) * 0.6), a); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    return { n, i: 0, A, g, u, dirty: false };
  }
  // o: { x,y,z, vx,vy,vz, life, size (world-ish, >0.5 grows), grav, col: THREE.Color }
  function emit(S, o) {
    const i = S.i++ % S.n, A = S.A;
    A.p0.set([o.x, o.y, o.z], i * 3); A.v.set([o.vx || 0, o.vy || 0, o.vz || 0], i * 3);
    A.tl.set([F.t, o.life || 0.5, o.size || 0.3, o.grav || 0], i * 4); A.c.set([o.col.r, o.col.g, o.col.b], i * 3); S.dirty = true;
  }
  const C = h => new THREE.Color(h);
  const COL = { spark: C(0xfff1b8), gold: C(0xffc94d), white: C(0xffffff), leaf: C(0x7fd05f), moss: C(0x5fae4a), gale: C(0x9fe6ff), red: C(0xff6a4f), dust: C(0xe9e2c6), pink: C(0xffb8d4), heal: C(0x8be36e) };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // a burst: n particles from a point, spread in all directions (or a cone toward dir)
  function burst(x, y, z, n, o = {}) {
    const S = sys[o.add === false ? 1 : 0]; n = Math.max(1, Math.round(n * F.k));
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, e = (Math.random() * 2 - 1) * (o.flat ? 0.3 : 1), sp = rnd(o.sp0 || 2, o.sp || 6), ce = Math.sqrt(1 - e * e);
      let vx = Math.cos(a) * ce * sp, vy = e * sp + (o.up || 0), vz = Math.sin(a) * ce * sp;
      if (o.dir) { vx = vx * 0.45 + o.dir.x * sp; vz = vz * 0.45 + o.dir.z * sp; vy = vy * 0.5 + (o.dir.y || 0) * sp; }
      emit(S, { x, y, z, vx, vy, vz, life: rnd(0.6, 1) * (o.life || 0.45), size: o.size || 0.2, grav: o.grav || 0, col: o.col || COL.spark });
    }
  }
  const flash = (x, y, z, size = 1.6, col = COL.white) => emit(sys[0], { x, y, z, life: 0.12, size, col });

  // ---- sword ribbon: last N (base, tip) pairs, fading with age ----
  function makeRibbon(N) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), al = new Float32Array(N * 2), sd = new Float32Array(N * 2).map((_, i) => i % 2), idx = [];
    for (let k = 0; k < N - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
    const u = { col: { value: C(0xffffff) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float al, sd; varying float va; varying float vs; void main(){ va = al; vs = sd; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 col; varying float va; varying float vs; void main(){ float e = smoothstep(0.0, 1.0, vs); gl_FragColor = vec4(mix(col, vec3(1.0), e * e * 0.7), va * (0.15 + 0.85 * e * e)); }' });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    return { N, pos, al, g, u, hist: [], mesh };
  }
  function ribbonPush(R, b, t, on) {
    if (on) { R.hist.unshift({ b: b.clone(), t: t.clone(), age: 0 }); if (R.hist.length > R.N) R.hist.length = R.N; }
  }
  function ribbonTick(R, dt) {
    for (const h of R.hist) h.age += dt;
    while (R.hist.length && R.hist[R.hist.length - 1].age > 0.24) R.hist.pop();
    const n = R.hist.length;
    for (let k = 0; k < R.N; k++) {
      const h = R.hist[Math.min(k, n - 1)], f = k < n && n > 1 ? Math.max(0, 1 - h.age / 0.24) * (1 - k / R.N) : 0;
      if (h) { R.pos.set([h.b.x, h.b.y, h.b.z, h.t.x, h.t.y, h.t.z], k * 6); }
      R.al[k * 2] = R.al[k * 2 + 1] = f;
    }
    R.mesh.visible = n > 1;
    R.g.attributes.position.needsUpdate = R.g.attributes.al.needsUpdate = true;
  }

  // ---- ground rings: shockwaves (expand and fade) and telegraphs (fill up, then flash) ----
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 30, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.35)'); g.addColorStop(0.92, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  function ringMesh(color, opacity) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ringTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 4; scene.add(m); return m;
  }
  function wave(x, y, z, r, col = 0xfff1c8, life = 0.45) {
    const w = waves.find(v => v.life <= 0) || waves[0];
    w.m.material.color.set(col); w.m.position.set(x, y + 0.06, z); w.r = r; w.life = w.max = life; w.m.visible = true;
  }
  function tickWaves(dt) {
    for (const w of waves) {
      if (w.life <= 0) continue; w.life -= dt; if (w.life <= 0) { w.m.visible = false; continue; }
      const k = 1 - w.life / w.max, s = w.r * (0.25 + 0.75 * (1 - (1 - k) ** 3));
      w.m.scale.set(s, s, 1); w.m.material.opacity = (1 - k) * 0.9;
    }
  }

  // ======== flashy skill effects: palettes, layered bursts, rune rings, trails, screen flashes ========
  // Every skill has a main and an accent colour (per job and element). Counts scale with F.k (Low .4, Medium .7, High 1);
  // F.mot (0.3 with reduced motion) scales shake, hit-stop and screen flashes.
  const colMemo = {}, col = h => colMemo[h] || (colMemo[h] = new THREE.Color(h));
  const PAL = {
    slash1: [0xffffff, 0xbfe3ff], slash2: [0xffffff, 0xffe9a8], slash3: [0xfff1b8, 0xff9a3c], gale: [0x9fe6ff, 0xe8fff8], whirl: [0xc8ffb0, 0x7fe3ff], skyfall: [0xffc94d, 0xff6a2f],
    bash: [0xcfe0ff, 0xffffff], taunt: [0xff8a5a, 0xff3b2f], stance: [0xcfe0ff, 0x6fa8ff], cleave: [0xff7a3c, 0xffe27a],
    spark1: [0x9fd8ff, 0xc8b0ff], spark2: [0x9fd8ff, 0xc8b0ff], spark3: [0xc8b0ff, 0x7fd0ff], ember: [0xff8a3c, 0xffe27a], frost: [0x9fe6ff, 0xffffff], mend: [0xfff1a0, 0x8be36e], galewall: [0xc8f4ff, 0xffffff],
    shot1: [0xb8ffe0, 0xffffff], shot2: [0xb8ffe0, 0xffffff], shot3: [0xfff1b8, 0xb8ffe0], qshot: [0xb8ffe0, 0xffffff], rain: [0xb8ffe0, 0x7fe3ff], tumble: [0xfff1b8, 0xb8ffe0], hawk: [0xffd36e, 0xfff1c8],
  };
  const pal = sk => { const p = PAL[sk && sk.id] || [sk ? sk.col : 0xffffff, 0xffffff]; return [col(p[0]), col(p[1]), p[0], p[1]]; };
  const big = sk => !!(sk && sk.sp > 0);
  const nq = n => Math.max(1, Math.round(n * F.k));
  const glow = (x, y, z, size, c, life = 0.3) => emit(sys[0], { x, y, z, life, size: Math.max(size, 0.6), col: c });   // size over 0.5 grows as it fades: a soft bloom
  // rings of light: two or three at once, each a different size and speed
  function rings(x, y, z, r, c, c2, life = 0.5) { wave(x, y, z, r, c, life); wave(x, y, z, r * 0.62, c2, life * 0.7); if (F.k > 0.5) wave(x, y, z, r * 1.25, c, life * 1.2); }
  // streaks: fast thin sparks flung outward (or along a direction)
  function streaks(x, y, z, n, c, sp, o = {}) { burst(x, y, z, n, Object.assign({ col: c, sp, sp0: sp * 0.5, size: 0.09, life: 0.3 }, o)); }
  // a column of light rising from the ground
  function pillar(x, y, z, c, h = 3, life = 0.55) { const n = nq(7); for (let i = 0; i < n; i++) glow(x, y + (i + 0.5) * h / n, z, 1.0 + (i % 2) * 0.4, c, life * (0.7 + 0.3 * i / n)); }
  // sparks circling up around a point (cast charge, heals, buffs)
  function spiral(x, y, z, n, c, r = 1.1, rise = 5, life = 0.7) {
    n = nq(n); const a0 = Math.random() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28, s = 4.5; emit(sys[0], { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, vx: -Math.sin(a) * s, vy: rise * (0.6 + Math.random() * 0.8), vz: Math.cos(a) * s, life, size: 0.16, col: c }); }
  }
  // debris: solid chunks that fall back down
  function chunks(x, y, z, n, c, sp = 6) { burst(x, y, z, nq(n), { add: false, col: c, sp, sp0: sp * 0.4, size: 0.2, life: 0.9, grav: 14, up: 5 }); }

  // screen-space flash (a CSS overlay that fades fast); skipped nearly entirely with reduced motion
  let scr = null, scrA = 0, scrD = 0.2;
  function mkScreen() {
    scr = document.createElement('div'); scr.id = 'fxflash';
    scr.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;mix-blend-mode:screen';
    document.body.appendChild(scr);
  }
  F.screen = (hex, a = 0.3, dur = 0.22) => {
    a *= F.mot * (F.k < 0.5 ? 0.7 : 1); if (a < 0.02 || !scr) return;
    const c = '#' + (hex | 0).toString(16).padStart(6, '0');
    scr.style.background = `radial-gradient(ellipse at 50% 55%, ${c}66 0%, ${c}cc 100%)`; scrA = Math.max(scrA * 0.5, a); scrD = dur; scr.style.opacity = scrA;
  };
  F.kick = (a, b = 0) => { if (F.cam) F.cam.kick(a * F.mot, b * F.mot); };
  F.setQuality = name => { F.k = name === 'low' ? 0.4 : name === 'med' ? 0.7 : 1; };
  try { const mq = matchMedia('(prefers-reduced-motion: reduce)'); const f = () => { F.mot = mq.matches ? 0.3 : 1; }; f(); mq.addEventListener && mq.addEventListener('change', f); } catch (e) {}
  F.isBig = big;
  F.extraStop = sk => big(sk) ? 0.045 * F.mot : 0;   // game.js adds this hit-stop on top of a skill's own

  // sparks along the blade tip while a swing is drawn
  F.tip = (tip, sk) => { const [m, a] = pal(sk); burst(tip.x, tip.y, tip.z, big(sk) ? 3 : 1, { col: Math.random() < 0.5 ? m : a, sp: 1.5, sp0: 0.3, size: 0.1, life: 0.3, grav: 2 }); if (big(sk)) glow(tip.x, tip.y, tip.z, 0.7, m, 0.18); };

  // the cast pose: charge up at the feet or the hand
  F.cast = (sk, p, hand) => {
    const [m, a] = pal(sk), b = big(sk), mag = sk.type === 'magic' || sk.fire === 'heal';
    if (mag || sk.fire === 'area' || sk.fire === 'mark' || sk.fire === 'wall') { rings(p.x, p.y, p.z, b ? 2.6 : 1.6, m, a, 0.45); spiral(p.x, p.y + 0.1, p.z, b ? 18 : 8, a, 1.0, 4, 0.6); if (hand) glow(hand.x, hand.y, hand.z, b ? 2.2 : 1.4, m, 0.3); }
    else if (b) { rings(p.x, p.y, p.z, 2.0, m, a, 0.35); glow(p.x, p.y + 1, p.z, 2.0, m, 0.25); spiral(p.x, p.y + 0.1, p.z, 10, m, 0.9, 3, 0.5); }
    if (b) F.screen(m.getHex(), 0.1, 0.18);
  };

  // every landed hit: skill colours, a bloom, streaks, a ring; bigger for skills and crits
  F.hit = (sk, e, dir) => {
    const [m, a] = pal(sk), b = big(sk), c = e.crit || e.kill;
    glow(e.x, e.y, e.z, b ? 3.2 : c ? 2.4 : 1.7, m, b ? 0.3 : 0.2);
    streaks(e.x, e.y, e.z, b ? 18 : 9, m, b ? 13 : 10, { dir, flat: false });
    burst(e.x, e.y, e.z, b ? 12 : 5, { col: a, sp: 7, sp0: 2, size: 0.15, life: 0.4, grav: 6, up: 2 });
    if (b || c) { rings(e.x, e.y, e.z, b ? 2.3 : 1.3, m, a, 0.35); }
    if (b) { F.screen(m.getHex(), 0.18, 0.16); chunks(e.x, e.y, e.z, 5, a, 4); }
  };

  // one-off skill moments (called from game.js 'strike' and jobs.js)
  F.strike = (sk, p, e) => {
    const [m, a] = pal(sk), x = p.x, y = p.y, z = p.z, id = sk.id;
    if (id === 'skyfall' || id === 'cleave') {
      rings(x, y, z, sk.range * 1.5, m, a, 0.6); pillar(x, y, z, m, 4, 0.6); chunks(x, y + 0.3, z, 16, id === 'cleave' ? col(0xff7a3c) : col(0xb89a6a), 8);
      burst(x, y + 0.2, z, nq(40), { col: a, sp: 11, sp0: 4, size: 0.12, life: 0.5, flat: true }); glow(x, y + 0.5, z, 5, m, 0.35);
      F.screen(m.getHex(), 0.4, 0.3); F.kick(0.3, 2);
    } else if (id === 'whirl') {
      const n = nq(26); for (let i = 0; i < n; i++) { const t = i / n * 6.28; emit(sys[0], { x: x + Math.cos(t) * 0.8, y: y + 0.9, z: z + Math.sin(t) * 0.8, vx: Math.cos(t) * 9, vy: 0.5, vz: Math.sin(t) * 9, life: 0.4, size: 0.14, col: i % 2 ? m : a }); }
      rings(x, y + 0.2, z, sk.range * 1.1, m, a, 0.4); glow(x, y + 0.9, z, 3, m, 0.25);
    } else if (id === 'gale') {
      streaks(x, y + 0.9, z, 22, m, 14, { dir: { x: Math.sin(p.yaw || 0), y: 0, z: Math.cos(p.yaw || 0) } }); glow(x, y + 0.9, z, 2.6, a, 0.2);
    } else if (id === 'bash') {
      rings(x, y + 0.5, z, 2.4, m, a, 0.4); burst(x, y + 0.8, z, nq(22), { col: a, sp: 8, sp0: 3, size: 0.14, life: 0.35 }); glow(x, y + 0.8, z, 3, col(0xffffff), 0.22); F.screen(0xcfe0ff, 0.2, 0.15); F.kick(0.14, 1);
    }
  };
  F.projTrail = (kind, p, big2) => {
    const k = F.k;
    if (kind === 'ember') {
      glow(p.x, p.y, p.z, 0.9 + Math.random() * 0.4, col(0xff8a3c), 0.3); if (k > 0.5) glow(p.x, p.y, p.z, 0.65, col(0xffe27a), 0.18);
      burst(p.x, p.y, p.z, 2, { col: col(0xff5a2a), sp: 1.5, sp0: 0.3, size: 0.2, life: 0.4, up: 1.2 });
      if (Math.random() < k * 0.6) burst(p.x, p.y, p.z, 1, { add: false, col: col(0x6a5048), sp: 0.5, sp0: 0.1, size: 0.3, life: 0.7, grav: -1.5 });
    } else if (kind === 'spark') {
      const bg = big2 ? 1.5 : 1;
      glow(p.x, p.y, p.z, 0.8 * bg, col(0x9fd8ff), 0.22); burst(p.x, p.y, p.z, 1 + (big2 ? 1 : 0), { col: Math.random() < 0.5 ? col(0xc8b0ff) : col(0xe8f6ff), sp: 1.2, sp0: 0.2, size: 0.12 * bg, life: 0.4 });
      if (big2 && Math.random() < k) { const t = F.t * 25; emit(sys[0], { x: p.x + Math.cos(t) * 0.35, y: p.y + Math.sin(t) * 0.35, z: p.z, vx: 0, vy: 0, vz: 0, life: 0.3, size: 0.14, col: col(0xffffff) }); }
    } else if (kind === 'arrow') {
      const c = big2 ? col(0xfff1b8) : col(0xb8ffe0);
      burst(p.x, p.y, p.z, 1, { col: c, sp: 0.4, sp0: 0.05, size: big2 ? 0.16 : 0.1, life: big2 ? 0.45 : 0.3 }); if (big2) glow(p.x, p.y, p.z, 0.8, c, 0.2);
      if (Math.random() < k * 0.4) burst(p.x, p.y, p.z, 1, { col: col(0xffffff), sp: 1, sp0: 0.3, size: 0.07, life: 0.35, grav: 2 });
    } else if (kind === 'hawk') {
      glow(p.x, p.y, p.z, 1.1, col(0xffd36e), 0.3); burst(p.x, p.y, p.z, 2, { add: false, col: col(0xd9b27c), sp: 0.8, sp0: 0.2, size: 0.14, life: 0.8, grav: 2 }); burst(p.x, p.y, p.z, 1, { col: col(0xfff1c8), sp: 1, sp0: 0.2, size: 0.1, life: 0.4 });
    }
  };
  F.projHit = (kind, p, m, big2) => {
    if (kind === 'launch') { glow(p.x, p.y, p.z, 1.6, col(0xffffff), 0.14); return; }
    if (kind === 'ember') {
      glow(p.x, p.y, p.z, 4.2, col(0xffa040), 0.35); glow(p.x, p.y, p.z, 2.2, col(0xffffff), 0.18);
      burst(p.x, p.y, p.z, 34, { col: col(0xff7a2a), sp: 9, sp0: 3, size: 0.2, life: 0.55, grav: 4, up: 2 }); burst(p.x, p.y, p.z, 14, { col: col(0xffe27a), sp: 12, sp0: 6, size: 0.1, life: 0.35 });
      burst(p.x, p.y, p.z, 10, { add: false, col: col(0x4a3a34), sp: 3, sp0: 1, size: 0.4, life: 0.9, grav: -1.5, up: 1 });
      rings(m.x, m.y, m.z, 2.4, 0xff8a3c, 0xffe27a, 0.45); F.screen(0xff8a3c, 0.16, 0.2); F.kick(0.1, 1);
    } else if (kind === 'spark') {
      glow(p.x, p.y, p.z, big2 ? 3.4 : 2, col(0x9fd8ff), 0.25); burst(p.x, p.y, p.z, big2 ? 28 : 14, { col: col(0xc8b0ff), sp: 8, sp0: 2, size: 0.13, life: 0.4 }); streaks(p.x, p.y, p.z, big2 ? 14 : 6, col(0xe8f6ff), 12);
      rings(m.x, m.y, m.z, big2 ? 2.2 : 1.3, 0x9fd8ff, 0xc8b0ff, 0.35); if (big2) { F.screen(0xc8b0ff, 0.2, 0.18); F.kick(0.1, 1); }
    } else if (kind === 'arrow') {
      const c = big2 ? col(0xfff1b8) : col(0xb8ffe0);
      glow(p.x, p.y, p.z, big2 ? 2.8 : 1.5, c, 0.2); streaks(p.x, p.y, p.z, big2 ? 16 : 7, c, 9); if (big2) { rings(m.x, m.y, m.z, 1.8, 0xfff1b8, 0xb8ffe0, 0.35); F.screen(0xfff1b8, 0.14, 0.15); }
    } else if (kind === 'hawk') {
      glow(p.x, p.y, p.z, 3.5, col(0xffd36e), 0.35); burst(p.x, p.y, p.z, 24, { add: false, col: col(0xe9d2a0), sp: 6, sp0: 2, size: 0.22, life: 1, grav: 3, up: 3 }); streaks(p.x, p.y, p.z, 14, col(0xfff1c8), 11);
      rings(m.x, m.y, m.z, 2.4, 0xffd36e, 0xffffff, 0.5); pillar(m.x, m.y, m.z, col(0xffd36e), 3, 0.5); F.screen(0xffd36e, 0.16, 0.2);
    }
  };
  // area ticks: Frost Ring and Arrow Rain
  F.area = (kind, a, A) => {
    if (kind === 'frost') {
      rings(a.x, a.y, a.z, A.r * 1.25, 0x9fe6ff, 0xffffff, 0.7); pillar(a.x, a.y, a.z, col(0xbfeeff), 3.2, 0.7); glow(a.x, a.y + 0.4, a.z, 5, col(0x9fe6ff), 0.4);
      burst(a.x, a.y + 0.2, a.z, nq(30), { add: false, col: col(0xe6f8ff), sp: 8, sp0: 3, size: 0.24, life: 0.9, grav: 12, up: 5, flat: true });   // ice shards
      burst(a.x, a.y + 0.5, a.z, nq(28), { col: col(0xffffff), sp: 6, sp0: 1, size: 0.1, life: 0.9, grav: -1, up: 1 });   // glitter
      F.screen(0x9fe6ff, 0.22, 0.28); F.kick(0.14, 1.5);
    } else {   // rain: each tick lands a volley
      rings(a.x, a.y, a.z, A.r * 0.9, 0xb8ffe0, 0xffffff, 0.35); glow(a.x, a.y + 0.2, a.z, 3, col(0xb8ffe0), 0.25);
      const n = nq(8); for (let i = 0; i < n; i++) { const t = Math.random() * 6.28, r = Math.sqrt(Math.random()) * A.r; streaks(a.x + Math.cos(t) * r, a.y + 0.2, a.z + Math.sin(t) * r, 4, col(0xb8ffe0), 6, { up: 3, flat: true }); }
      F.kick(0.04);
    }
  };
  F.heal = p => {
    spiral(p.x, p.y + 0.1, p.z, 22, col(0xfff1a0), 1.0, 5.5, 0.9); spiral(p.x, p.y + 0.1, p.z, 14, col(0x8be36e), 1.5, 4, 0.8);
    rings(p.x, p.y, p.z, 3, 0xfff1a0, 0x8be36e, 0.8); pillar(p.x, p.y, p.z, col(0xfff1a0), 3.6, 0.8); glow(p.x, p.y + 1, p.z, 3.5, col(0xfff1c0), 0.5); F.screen(0xfff1a0, 0.14, 0.4);
  };
  F.buff = (sk, p) => {
    const [m, a] = pal(sk); rings(p.x, p.y, p.z, 2.6, m, a, 0.7); pillar(p.x, p.y, p.z, m, 3.2, 0.6); spiral(p.x, p.y + 0.1, p.z, 16, a, 1.1, 4, 0.7);
    const n = nq(6); for (let i = 0; i < n; i++) { const t = i / n * 6.28; glow(p.x + Math.cos(t) * 1.2, p.y + 1.0, p.z + Math.sin(t) * 1.2, 1.1, m, 0.5); }   // a hexagon of light
    F.screen(m.getHex(), 0.2, 0.3);
  };
  F.roar = (sk, p) => {
    const n = nq(36); for (let i = 0; i < n; i++) { const t = i / n * 6.28; emit(sys[0], { x: p.x, y: p.y + 0.8, z: p.z, vx: Math.cos(t) * 14, vy: 0.4, vz: Math.sin(t) * 14, life: 0.55, size: 0.16, col: i % 2 ? col(0xff8a5a) : col(0xffd0a0) }); }
    rings(p.x, p.y, p.z, sk.range * 1.1, 0xff8a5a, 0xffffff, 0.7); glow(p.x, p.y + 1, p.z, 4, col(0xff6a3a), 0.35); F.screen(0xff5a2a, 0.3, 0.35); F.kick(0.22, 2);
  };
  F.wall = (x, y, z) => { pillar(x, y, z, col(0xc8f4ff), 3, 0.7); rings(x, y, z, 3, 0xc8f4ff, 0xffffff, 0.5); streaks(x, y + 1, z, 20, col(0xffffff), 10, { flat: true }); };

  F.init = (sc, isLite) => {
    scene = sc; lite = isLite;
    sys = [makeSys(lite ? 768 : 3072, true), makeSys(lite ? 256 : 1024, false)];
    mkScreen(); F.cam = null;
    ribbons = [makeRibbon(lite ? 10 : 18)];
    for (let i = 0; i < 14; i++) waves.push({ m: ringMesh(0xffffff, 0), life: 0, max: 1, r: 1 });
  };
  F.setScale = px => { scale = px; };   // point size: drawing-buffer height (perspective size in px per world unit at 1 m)
  F.tick = (dt, cam) => {
    F.t += dt;
    const ps = cam ? (cam.isPerspectiveCamera ? scale / (2 * Math.tan(cam.fov * Math.PI / 360)) : scale) : scale;
    for (const S of sys) { S.u.uT.value = F.t; S.u.uS.value = ps; if (S.dirty) { for (const k of ['p0', 'v', 'tl', 'c']) S.g.attributes[k].needsUpdate = true; S.dirty = false; } }
    for (const R of ribbons) ribbonTick(R, dt);
    tickWaves(dt);
    if (scrA > 0) { scrA = Math.max(0, scrA - dt / scrD * 0.4); scr.style.opacity = scrA; }
  };
  F.trail = (base, tip, on, col) => { const R = ribbons[0]; if (col !== undefined) R.u.col.value.set(col); ribbonPush(R, base, tip, on); };
  F.ringMesh = ringMesh;
  F.live = () => sys.reduce((n, S) => { let k = 0; for (let i = 0; i < S.n; i++) { const t = S.A.tl[i * 4]; if (F.t - t < S.A.tl[i * 4 + 1] && F.t >= t) k++; } return n + k; }, 0);
  F.ribbonLen = () => ribbons[0].hist.length;
  Object.assign(F, { emit, burst, flash, wave, COL, sys: () => sys });
  return F;
})();

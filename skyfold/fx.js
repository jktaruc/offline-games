// Skyfold combat effects: GPU particles (motion computed in the vertex shader), sword slash ribbons, ground shockwaves and telegraph rings.
window.FX = (() => {
  const F = { t: 0 };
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
    const S = sys[o.add === false ? 1 : 0]; n = Math.max(1, Math.round(n * (lite ? 0.4 : 1)));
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
    while (R.hist.length && R.hist[R.hist.length - 1].age > 0.16) R.hist.pop();
    const n = R.hist.length;
    for (let k = 0; k < R.N; k++) {
      const h = R.hist[Math.min(k, n - 1)], f = k < n && n > 1 ? Math.max(0, 1 - h.age / 0.16) * (1 - k / R.N) : 0;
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

  F.init = (sc, isLite) => {
    scene = sc; lite = isLite;
    sys = [makeSys(lite ? 512 : 2048, true), makeSys(lite ? 256 : 1024, false)];
    ribbons = [makeRibbon(lite ? 10 : 18)];
    for (let i = 0; i < 6; i++) waves.push({ m: ringMesh(0xffffff, 0), life: 0, max: 1, r: 1 });
  };
  F.setScale = px => { scale = px; };   // point size: drawing-buffer height (perspective size in px per world unit at 1 m)
  F.tick = (dt, cam) => {
    F.t += dt;
    const ps = cam ? (cam.isPerspectiveCamera ? scale / (2 * Math.tan(cam.fov * Math.PI / 360)) : scale) : scale;
    for (const S of sys) { S.u.uT.value = F.t; S.u.uS.value = ps; if (S.dirty) { for (const k of ['p0', 'v', 'tl', 'c']) S.g.attributes[k].needsUpdate = true; S.dirty = false; } }
    for (const R of ribbons) ribbonTick(R, dt);
    tickWaves(dt);
  };
  F.trail = (base, tip, on, col) => { const R = ribbons[0]; if (col !== undefined) R.u.col.value.set(col); ribbonPush(R, base, tip, on); };
  F.ringMesh = ringMesh;
  F.live = () => sys.reduce((n, S) => { let k = 0; for (let i = 0; i < S.n; i++) { const t = S.A.tl[i * 4]; if (F.t - t < S.A.tl[i * 4 + 1] && F.t >= t) k++; } return n + k; }, 0);
  F.ribbonLen = () => ribbons[0].hist.length;
  Object.assign(F, { emit, burst, flash, wave, COL, sys: () => sys });
  return F;
})();

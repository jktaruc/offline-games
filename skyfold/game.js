// Skyfold main: renderer, scene, fixed 60 Hz step, pause/options, effects (dust, speed lines, blob shadow) and test hooks.
(() => {
  const $ = s => document.querySelector(s);
  const W = WORLD, PL = PLAYER, P = PL.P, F = PL.FEEL, CAM = CAMERA, IN = INPUT, AU = AUDIO, CB = COMBAT, STEP = 1 / 60;

  // ---------- options (saved in skyfold-v1; bad values are cleaned on load) ----------
  const KEY = 'skyfold-v1';
  const DEF = { sens: 1, stick: 1, camDist: 5, invertY: false, lite: false, mute: false, q: 'auto', music: 0.6, sfx: 1 };
  const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v)) ? Math.max(lo, Math.min(hi, v)) : d;
  function clean(o) {
    o = (o && typeof o === 'object') ? o : {};
    return { sens: num(o.sens, 0.2, 3, DEF.sens), stick: num(o.stick, 0.2, 3, DEF.stick), camDist: num(o.camDist, 3, 8, DEF.camDist),
      invertY: typeof o.invertY === 'boolean' ? o.invertY : DEF.invertY, lite: typeof o.lite === 'boolean' ? o.lite : DEF.lite, mute: typeof o.mute === 'boolean' ? o.mute : DEF.mute,
      music: num(o.music, 0, 1, DEF.music), sfx: num(o.sfx, 0, 1, DEF.sfx),
      q: LOOK.NAMES[o.q] ? o.q : o.lite === true ? 'low' : DEF.q };   // graphics quality (look.js); old low-power saves become Low
  }
  var booted = false;
  function loadOpts() {
    let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    const o = clean(raw && raw.opt);
    if (!booted) { booted = true; CHARS.init(raw && raw.prog); const ch = CHARS.active(); CB.restore(ch ? ch.prog : null); }   // characters: each slot keeps its own progress
    else CB.restore(raw && raw.prog);
    saveOpts(o); return o;
  }
  function saveOpts(o) { const prog = CB.progress(); try { localStorage.setItem(KEY, JSON.stringify({ v: 1, opt: o || opts, prog })); } catch (e) { /* private mode */ } if (booted && window.CHARS) CHARS.saveProg(prog); }
  let opts = loadOpts();
  // no GPU (software WebGL) means low power too; #qa keeps full quality so every effect is tested
  const softGL = (() => { try { const gl = document.createElement('canvas').getContext('webgl2'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return !!x && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); } catch (e) { return false; } })();
  const QL = LOOK.quality(opts.q, IN.isTouch, softGL || window.mini4Graphics), lite = QL.lite;   // Auto picks Low on software GL, Medium on touch, High on desktop

  // ---------- renderer and scene ----------
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  // resolution governor: slow frames lower the render scale (down to half), fast ones raise it again
  const touchDev = IN.isTouch, qaMode = location.hash === '#qa';
  const RES = { base: lite ? 1 : qaMode ? 0.4 : Math.min(devicePixelRatio, QL.ratio), level: 0, scale: 1, slow: 0, fast: 0, last: 0 };
  renderer.setPixelRatio(RES.base);
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  function govern(fake) {
    const now = performance.now(), ms = fake || now - RES.last; RES.last = now;
    if (ms <= 0 || ms > 400) return;
    if (ms > 24) { RES.slow += ms; RES.fast = 0; } else if (ms < 13) { RES.fast += ms; RES.slow = 0; } else { RES.slow = RES.fast = 0; }
    let s = RES.scale;
    if (RES.slow > 300 && s > 0.5) s = Math.max(0.5, s * 0.85);
    else if (RES.slow > 600 && s <= 0.62 && RES.level < 2) { degrade(++RES.level); RES.slow = 0; }   // still slow at low resolution: drop the post pass, then shadows
    if (RES.fast > 3000 && s < 1) s = Math.min(1, s / 0.9);
    if (s !== RES.scale) { RES.scale = s; RES.slow = RES.fast = 0; renderer.setPixelRatio(RES.base * s); resize(); }
  }
  function degrade(level) {
    if (level === 1 && postOn) { postOn = false; skyU.lin.value = 1; resize(); }
    if (level >= 2 && sun.castShadow) { sun.castShadow = false; renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
  }
  const scene = new THREE.Scene();
  const FOG = 0xd4def6; scene.fog = new THREE.Fog(FOG, 42, 470); scene.background = new THREE.Color(FOG);   // bluish aerial haze that starts closer, so distance reads
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1500); CAM.cam = camera;
  // post pass (bloom-like glow, sun shafts, grading, vignette): full quality only, and only if float render targets exist
  const post = QL.post && ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(x => renderer.extensions.has(x));
  let postOn = post;
  const SUN_DIR = new THREE.Vector3(0.42, 0.62, -0.66).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: SUN_DIR }, lin: { value: post ? 2.2 : 1 }, t: W.WINDT },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 sun; uniform float lin, t; varying vec3 vd;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      void main(){ float h = vd.y; vec3 top = vec3(0.22,0.46,0.84), mid = vec3(0.50,0.72,0.95), hor = vec3(0.99,0.88,0.84), low = vec3(0.86,0.88,0.97);
        vec3 c = h > 0.0 ? mix(mix(hor, mid, smoothstep(0.0,0.2,h)), top, smoothstep(0.2,0.8,h)) : mix(hor, low, smoothstep(0.0,-0.2,h));
        float s = max(dot(vd, sun), 0.0);
        c += vec3(1.0,0.78,0.5) * (pow(s, 8.0) * 0.18 + pow(s, 60.0) * 0.28) + vec3(1.0,0.95,0.8) * smoothstep(0.9993, 0.9997, s) * 1.6;   // halo, glow, disc
        // painted cirrus streaks and a puffy cloud deck near the horizon
        vec2 q = vd.xz / (abs(vd.y) + 0.35) * 1.4 + vec2(t * 0.004, 0.0);
        float cl = nz(q * vec2(2.0, 5.0) + 3.0) * 0.6 + nz(q * vec2(5.0, 11.0)) * 0.4;
        float m = smoothstep(0.52, 0.8, cl) * smoothstep(-0.02, 0.18, h) * (1.0 - smoothstep(0.5, 0.9, h)) * 0.55;
        c = mix(c, mix(vec3(1.0,0.97,0.95), vec3(0.82,0.82,0.95), smoothstep(0.6, 0.45, cl)), m);
        c += vec3(1.0,0.8,0.6) * 0.1 * exp(-abs(h) * 14.0) * (0.4 + 0.6 * s);   // horizon haze glow toward the sun
        gl_FragColor = vec4(pow(c, vec3(lin)), 1.0); }` }));
  const skyU = sky.material.uniforms; sky.renderOrder = 999; scene.add(sky);   // drawn last: only the uncovered pixels pay for it
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0xb39272, 1.6); scene.add(hemi);   // sky above, warm grass bounce below; a little stronger so shadows read softer
  const sun = new THREE.DirectionalLight(0xffd59c, 2.65); scene.add(sun, sun.target);   // warm key
  const fill = new THREE.DirectionalLight(0x8fa9ff, 0.45); scene.add(fill, fill.target);   // cool fill from the shadow side
  const SUN_OFF = SUN_DIR.clone().multiplyScalar(40);
  if (!lite) {
    sun.castShadow = true; sun.shadow.mapSize.set(QL.shadow, QL.shadow); const sc = sun.shadow.camera; sun.shadow.radius = 3;
    sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 100; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  }
  DETAIL.cfg.on = DETAIL.cfg.on && !lite; DETAIL.cfg.res = IN.isTouch ? 128 : 256;   // surface normal maps (shared/detail.js): off on Low, small on phones
  W.build(scene, lite, QL.dens); LOOK.init(scene, lite);
  const novice = PL.build(lite); scene.add(novice);
  FX.init(scene, lite); FX.setQuality(QL.name); FX.cam = CAM; CB.init(scene, lite); JOBS.init(scene, lite, { open: () => openJobs(), close: () => closeJobs(), save: () => saveOpts() }); LOOT.init(scene); TOWN.init(scene, lite, { open: () => openJobs(), close: () => closeJobs(), save: () => saveOpts() }); MAP.init(scene, { open: () => openJobs(), close: () => closeJobs(), save: () => saveOpts() });
  QUESTS.init(scene, lite, { save: () => saveOpts(), resume: () => { last = performance.now(); acc = 0; if (!touchOn()) IN.lock(canvas); syncTouch(); } }); CB.derive(false); HUD.initCombat(CB);
  let rt = null, postScene = null, postCam = null, postU = null;
  if (post) {
    rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, depthBuffer: true });
    postU = { tex: { value: rt.texture }, px: { value: new THREE.Vector2(1, 1) }, sunUV: { value: new THREE.Vector2(2, 2) }, sunK: { value: 0 }, asp: { value: 1 }, kick: { value: 0 } };
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); postScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: postU, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tex; uniform vec2 px, sunUV; uniform float sunK, asp, kick; varying vec2 vUv;
        float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
        void main(){
          vec3 c = texture2D(tex, vUv).rgb, b = vec3(0.0);
          for (int i = 0; i < 8; i++){ float a = float(i) * 0.785398; vec2 o = vec2(cos(a), sin(a));
            b += max(texture2D(tex, vUv + o * px * 3.0).rgb - 0.7, 0.0) + max(texture2D(tex, vUv + o * px * 9.0).rgb - 0.7, 0.0) * 0.8; }
          c += b * 0.035;
          if (sunK > 0.0){ vec2 d = (sunUV - vUv) * 0.11, p = vUv; float acc = 0.0;
            for (int i = 0; i < 8; i++){ p += d; acc += lum(max(texture2D(tex, p).rgb - 0.8, 0.0)); }
            c += vec3(1.0, 0.82, 0.55) * acc * 0.045 * sunK * (1.0 + kick); }
          float l = lum(c); c = mix(vec3(l), c, 1.08);                                                   // a little more colour
          c *= mix(vec3(0.95, 0.97, 1.07), vec3(1.05, 1.0, 0.93), smoothstep(0.04, 0.55, l));        // cool shadows, warm lights
          c = c / (1.0 + c * 0.05) * 1.05;                                                            // soft shoulder
          vec2 q = (vUv - 0.5) * vec2(asp, 1.0); c *= mix(1.0, 0.74, smoothstep(0.45, 1.05, length(q)));   // vignette
          c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
          c += (fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(c, 1.0); }` }));
    quad.frustumCulled = false; postScene.add(quad);
  }

  // blob shadow (always: it shows where you will land)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), new THREE.MeshBasicMaterial({ map: W.softTex('rgba(44,35,64,0.62)', 'rgba(44,35,64,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ map: W.softTex('rgba(30,22,48,0.7)', 'rgba(30,22,48,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  core.position.z = 0.004; blob.add(core);   // a darker contact core under the feet
  scene.add(blob);

  // ---------- particles: dust puffs, sparkles ----------
  const puffTex = W.softTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
  const PUFFS = [];
  for (let i = 0; i < (lite ? 18 : 64); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; scene.add(s); PUFFS.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1, grow: 1 });
  }
  let puffI = 0;
  const DUST = { grass: new THREE.Color(0xe9e2c6), stone: new THREE.Color(0xd8d0c6), wood: new THREE.Color(0xd9c2a2), spark: new THREE.Color(0xffe38a), blade: new THREE.Color(0x8fd45f) };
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
  // grass flattens round the locked or nearest fighting monster too, so small ones (Mossbun) stay visible; borrows footprint slot 3
  function flattenAtFoe() {
    let f = CB.S.lock && CB.S.lock.alive ? CB.S.lock : null, best = 12;
    if (!f) for (const m of CB.mobs) { if (!m.alive || !m.aggro) continue; const d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z); if (d < best) { best = d; f = m; } }
    if (f) STYLE.PUSH.value[3].set(f.x, f.y, f.z, 1);
  }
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

  // leaves and petals drifting in the wind, wrapped around the player
  const NLV = lite ? 12 : 56, lvPos = new Float32Array(NLV * 3), lvCol = new Float32Array(NLV * 3), lvV = [];
  const lvTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff';
    x.beginPath(); x.moveTo(16, 3); x.quadraticCurveTo(29, 12, 16, 29); x.quadraticCurveTo(3, 12, 16, 3); x.fill(); return new THREE.CanvasTexture(c); })();
  const lvGeo = new THREE.BufferGeometry(); lvGeo.setAttribute('position', new THREE.BufferAttribute(lvPos, 3)); lvGeo.setAttribute('color', new THREE.BufferAttribute(lvCol, 3));
  const leaves = new THREE.Points(lvGeo, new THREE.PointsMaterial({ size: 0.2, map: lvTex, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true }));
  leaves.frustumCulled = false; scene.add(leaves);
  const LVC = [0x8fd45f, 0xc5e36a, 0xffb8d4, 0xffe38a, 0xf2a15a].map(c => new THREE.Color(c));
  for (let i = 0; i < NLV; i++) { lvV.push({ ph: Math.random() * 6.28, k: 0.6 + Math.random() * 0.8 }); const c = LVC[i % 5]; lvCol.set([c.r, c.g, c.b], i * 3); lvPos.set([(Math.random() - 0.5) * 50, Math.random() * 12, (Math.random() - 0.5) * 50], i * 3); }
  let windT = 0;
  function tickLeaves(dt, c) {
    windT += dt; const gust = 1.4 + 1.2 * Math.sin(windT * 0.35) + 0.5 * Math.sin(windT * 1.1);
    for (let i = 0; i < NLV; i++) {
      const v = lvV[i], o = i * 3;
      lvPos[o] += (gust * 1.3 * v.k + Math.sin(windT * 1.7 + v.ph) * 0.6) * dt; lvPos[o + 2] += (gust * 0.4 + Math.cos(windT * 1.3 + v.ph) * 0.6) * dt; lvPos[o + 1] += (Math.sin(windT * 2.1 + v.ph * 2) * 0.5 - 0.18 * v.k) * dt;
      for (const [a, r] of [[0, 25], [2, 25]]) { const d = lvPos[o + a] - (a ? c.z : c.x); if (d > r) lvPos[o + a] -= 2 * r; else if (d < -r) lvPos[o + a] += 2 * r; }
      const dy = lvPos[o + 1] - c.y; if (dy < -2) lvPos[o + 1] += 14; else if (dy > 12) lvPos[o + 1] -= 14;
    }
    lvGeo.attributes.position.needsUpdate = true;
  }

  // glider wing-tip ribbons (fade as they age)
  const TRL = lite ? 0 : 16, trPos = new Float32Array(TRL * 4 * 3), trCol = new Float32Array(TRL * 4 * 3), trHist = [[], []], trV = new THREE.Vector3();
  const trGeo = new THREE.BufferGeometry(); trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3)); trGeo.setAttribute('color', new THREE.BufferAttribute(trCol, 3));
  const trails = new THREE.LineSegments(trGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  trails.frustumCulled = false; scene.add(trails);
  function tickTrails() {
    if (!TRL) return;
    const on = P.state === 'glide' && PL.rig.w.glide > 0.6; PL.rig.tips.forEach((t, w) => {
      const h = trHist[w]; if (on) { t.getWorldPosition(trV); h.unshift(trV.x, trV.y, trV.z); if (h.length > TRL * 3) h.length = TRL * 3; } else if (h.length) h.length = Math.max(0, h.length - 6);
      for (let k = 0; k < TRL - 1; k++) {
        const o = (w * (TRL * 2) + k * 2) * 3, a = k * 3, b = (k + 1) * 3, f = k < h.length / 3 - 1 ? 1 - k / TRL : 0, g = f * 0.55;
        trPos.set(f ? [h[a], h[a + 1], h[a + 2], h[b], h[b + 1], h[b + 2]] : [0, 0, 0, 0, 0, 0], o); trCol.set([g, g * 0.95, g, g * 0.8, g * 0.76, g * 0.8], o);
      }
    });
    trGeo.attributes.position.needsUpdate = trGeo.attributes.color.needsUpdate = true;
  }

  // ---------- game state ----------
  const bn = new THREE.Vector3(), bz = new THREE.Vector3(0, 0, 1), sv = new THREE.Vector3(), fw = new THREE.Vector3();
  let paused = true, started = false, acc = 0, last = performance.now(), pulseT = 0, pantT = 0, dragging = false, pausedAt = 0;
  const seen = new Set(), evCount = {}, lastEv = {};
  const renderPos = new THREE.Vector3(); let renderT = 0;
  function reset() { const S = W.SPAWN; PL.place(S.x, S.z, S.yaw); CAM.set(S.yaw, 14 * Math.PI / 180); CAM.want = opts.camDist; P.stam = F.stam; P.exhausted = false; }
  reset();

  function handle(e) {
    evCount[e.type] = (evCount[e.type] || 0) + 1; lastEv[e.type] = e;
    PL.onEventForRig(e);
    AU.play(e.type, e);
    if (e.type === 'land') CB.onLand(e);
    if (e.type === 'dodge') { dustRing(6, 0.35, 2, P.groundKind); }
    const x = P.pos.x, y = P.pos.y, z = P.pos.z;
    switch (e.type) {
      case 'land':
        if (e.heavy) { dustRing(16, 0.6, 3.2, e.kind); CAM.kick(0.12, 3.2); }
        else if (e.speed > 3 || e.from === 'glide') { dustRing(7, 0.4, 1.8, e.kind); CAM.kick(Math.min(0.05, e.speed * 0.004), e.speed * 0.05); }
        break;
      case 'jump': dustRing(4, 0.3, 1.2, e.kind); break;
      case 'step':
        if (e.sprint || Math.random() < 0.3) puff(x - Math.sin(P.yaw) * 0.15, y + 0.08, z - Math.cos(P.yaw) * 0.15, { sp: 0.5, vy: 0.4, size: e.sprint ? 0.3 : 0.22, color: DUST[e.kind], life: 0.45 });
        if (e.kind === 'grass' && (e.sprint || Math.random() < 0.4)) for (let i = 0; i < (lite ? 1 : 3); i++) puff(x, y + 0.1, z, { sp: 1.1, vy: 1.4 + Math.random(), size: 0.09, grow: 0.1, color: DUST.blade, life: 0.55, grav: 7 });
        break;
      case 'grip': if (Math.random() < 0.6) puff(x - P.wall.x * 0.3, y + 1.6, z - P.wall.z * 0.3, { sp: 0.3, vy: -0.6, size: 0.15, color: DUST.stone, life: 0.4 }); break;
      case 'climbJump': for (let i = 0; i < 3; i++) puff(x, y + 0.3, z, { sp: 0.8, vy: -0.5, size: 0.25, color: DUST.stone }); break;
      case 'mantle': for (let i = 0; i < 3; i++) puff(x, y + 0.2, z, { sp: 0.8, vy: 0.2, size: 0.3, color: DUST.stone }); break;
      case 'glideOpen': CAM.kick(0.03); CAM.pulse(3); for (let i = 0; i < 6; i++) puff(x, y + 1, z, { sp: 2.5, vy: 0, size: 0.25, color: DUST.grass, life: 0.35 }); break;
      case 'exhausted': CAM.kick(0.03); break;
    }
  }
  // ---------- combat juice: hit-stop, shake, particles, numbers, sound ----------
  let hitStop = 0, popAt = -1e9;
  const fxv = new THREE.Vector3(), fxb = new THREE.Vector3(), ORANGE = new THREE.Color(0xffa23a), STEEL = new THREE.Color(0x9aa8c0);
  function cev(e) {
    evCount[e.type] = (evCount[e.type] || 0) + 1; lastEv[e.type] = e; BLOG.ev(e);
    const X = FX.COL, sk = e.sk;
    switch (e.type) {
      case 'swing': if (!sk.snd) AU.play('swing', { heavy: sk.id === 'slash3' }); break;
      case 'page': HUD.say(e.page ? 'Novice skills' : `${JOBS.job().name} skills`); AU.play('page'); break;
      case 'stun': HUD.num(e.m.x, e.m.y + 1.6, e.m.z, 'Stunned!', 'crit'); AU.play('stun'); break;
      case 'mark': HUD.num(e.m.x, e.m.y + 1.6, e.m.z, 'Marked!', 'rare'); break;
      case 'cast': if (!(sk.fire === 'proj' && sk.proj.kind !== 'ember')) AU.play(sk.snd || 'cast', { id: sk.id }); FX.burst(P.pos.x, P.pos.y + 0.9, P.pos.z, 16, { col: new THREE.Color(sk.col), sp: 3, size: 0.18, life: 0.5, up: 1 }); CAM.pulse(2); FX.cast(sk, P.pos); break;
      case 'strike':
        if (sk.fx === 'slam') { FX.wave(P.pos.x, P.pos.y, P.pos.z, sk.range * 1.3, 0xffd98a, 0.5); FX.wave(P.pos.x, P.pos.y, P.pos.z, sk.range * 0.8, 0xffffff, 0.3); dustRing(22, 0.7, 5, P.groundKind); CAM.kick(sk.shake, 2.5); AU.play('slam'); hitStop = Math.max(hitStop, 0.05); }
        else if (sk.fx === 'spin') FX.wave(P.pos.x, P.pos.y, P.pos.z, sk.range, 0xc8ffb0, 0.3);
        FX.strike(sk, { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw }, e);
        break;
      case 'hit': {
        const k = e.kill ? 1.8 : 1;
        hitStop = Math.max(hitStop, sk.stop * k * (e.crit ? 1.3 : 1) + FX.extraStop(sk)); FX.kick(sk.shake * (e.crit ? 1.5 : 1) * (e.kill ? 1.3 : 1) * (FX.isBig(sk) ? 1.4 : 1));
        const dx = e.x - P.pos.x, dz = e.z - P.pos.z, l = Math.hypot(dx, dz) || 1; fxv.set(dx / l, 0.3, dz / l);
        FX.flash(e.x, e.y, e.z, e.crit || e.mod === 'weak' ? 2.6 : 1.8, e.mod === 'weak' ? ORANGE : e.mod === 'resist' ? STEEL : e.crit ? X.gold : X.white);
        FX.burst(e.x, e.y, e.z, e.mod === 'resist' ? 6 : e.crit || e.mod === 'weak' ? 22 : 14, { dir: fxv, sp: 9, sp0: 3, size: 0.13, life: 0.3, col: e.mod === 'weak' ? ORANGE : e.mod === 'resist' ? STEEL : e.crit ? X.gold : X.spark });
        FX.burst(e.x, e.y, e.z, 8, { add: false, sp: 3, size: 0.16, life: 0.7, grav: 9, up: 2, col: X.moss });
        FX.hit(sk, e, fxv);
        LOOK.hit(e.x - dx / l * 0.35, e.y + 0.1, e.z - dz / l * 0.35, e.mod === 'weak' ? 0xffa24a : e.mod === 'resist' ? 0xb8c4d8 : e.crit ? 0xffd84a : 0xfff4d8, e.crit || e.kill);   // impact star on the near side
        if (e.crit) { FX.burst(e.x, e.y + 0.3, e.z, 18, { sp: 7, size: 0.18, life: 0.4, col: new THREE.Color(0xffe23a) }); FX.wave(e.x, e.y, e.z, 1.4, 0xffe23a, 0.25); }
        HUD.num(e.x, e.y + 0.9, e.z, e.crit && !e.mod ? `${e.dmg}!` : e.mod === 'weak' ? `${e.dmg} Weak!` : e.mod === 'resist' ? `${e.dmg} Resist` : String(e.dmg), e.mod || (e.crit ? 'crit' : ''));
        AU.play('hit', { crit: e.crit }); break;
      }
      case 'kill':
        FX.burst(e.x, e.y, e.z, 26, { add: false, sp: 5, size: 0.2, life: 1.1, grav: 7, up: 3, col: X.leaf }); FX.burst(e.x, e.y, e.z, 14, { add: false, sp: 4, size: 0.14, life: 1.2, grav: 5, up: 3, col: X.pink });
        FX.burst(e.x, e.y + 0.3, e.z, 24, { sp: 4, size: 0.16, life: 0.8, up: 2, col: X.gold }); FX.wave(e.x, e.y, e.z, 2.2, 0xfff1c8, 0.4);
        HUD.num(e.x, e.y + 1.4, e.z, `+${e.exp} EXP`, 'exp'); HUD.num(e.x, e.y + 1.1, e.z, `+${e.jexp} Job`, 'jexp'); AU.play('mobDie'); saveOpts(); break;
      case 'levelUp':
        HUD.popup('Level up!', `Base level ${e.lv} \u00b7 HP and SP restored`); popAt = performance.now(); AU.play('levelUp'); CAM.pulse(4); saveOpts();
        for (let i = 0; i < 3; i++) FX.burst(P.pos.x, P.pos.y + 0.3 + i * 0.6, P.pos.z, 18, { flat: true, sp: 2.5, up: 3, size: 0.2, life: 1.2, col: X.gold });
        FX.wave(P.pos.x, P.pos.y, P.pos.z, 3, 0xffe38a, 0.8); break;
      case 'jobUp': setTimeout(() => HUD.popup(`Job level ${e.jlv}`, e.skills.length ? `New skill: ${e.skills.join(', ')}` : 'A little stronger'), performance.now() - popAt < 100 ? 1900 : 0); AU.play('jobUp'); saveOpts(); break;
      case 'hurt': case 'fallHurt':
        HUD.num(e.x, e.y + 0.6, e.z, `-${e.dmg}`, 'ouch'); HUD.hurt(e.type === 'fallHurt' ? 0.7 : 1); if (e.fx !== undefined) HUD.hurtDir(e.fx - P.pos.x, e.fz - P.pos.z, CAM.yaw); AU.play('hurt'); CAM.kick(e.type === 'hurt' ? 0.16 : 0.1, 1.5);
        if (e.type === 'hurt') { hitStop = Math.max(hitStop, 0.07); FX.burst(e.x, e.y, e.z, 12, { sp: 5, size: 0.14, life: 0.3, col: X.red }); }
        break;
      case 'miss': HUD.num(e.x, e.y + 0.9, e.z, 'Miss', 'missd'); AU.play('miss'); FX.burst(e.x, e.y + 0.2, e.z, 10, { add: false, sp: 2, size: 0.2, life: 0.5, up: 1, grav: 1, col: new THREE.Color(0xb8b4c4) }); break;
      case 'mobMiss': HUD.num(P.pos.x, P.pos.y + 1.8, P.pos.z, 'Miss', 'miss'); AU.play('miss'); break;
      // Phase 1 feel: Perfect dodge, counter, charged attacks, guard breaks
      case 'perfect': HUD.num(P.pos.x, P.pos.y + 2, P.pos.z, 'Perfect!', 'perfect'); AU.play('perfect'); CAM.pulse(5); CAM.kick(0.06, 2);
        FX.wave(P.pos.x, P.pos.y, P.pos.z, 3.2, 0x8fe3ff, 0.45); FX.burst(e.x, e.y, e.z, 26, { sp: 5, size: 0.16, life: 0.6, up: 1, col: new THREE.Color(0x8fe3ff) });
        document.body.classList.remove('slowmo'); void document.body.offsetWidth; document.body.classList.add('slowmo'); clearTimeout(cev.sm); cev.sm = setTimeout(() => document.body.classList.remove('slowmo'), CB.PERFECT.slowT * 1000); break;
      case 'counter': AU.play('counter'); FX.burst(P.pos.x, P.pos.y + 1, P.pos.z, 14, { sp: 3, size: 0.14, life: 0.35, col: new THREE.Color(0x8fe3ff) }); break;
      case 'chargeFull': AU.play('chargeFull'); FX.wave(P.pos.x, P.pos.y, P.pos.z, 1.4, 0xffe9a8, 0.25); FX.flash(P.pos.x, P.pos.y + 1.4, P.pos.z, 1.6, X.gold); break;
      case 'charged': AU.play('charged', { full: e.full }); CAM.pulse(e.full ? 4 : 2); break;
      case 'break': HUD.num(e.x, e.y + 0.8, e.z, 'Break!', 'crit'); AU.play('break'); FX.wave(e.x, e.y - 1.3, e.z, 2, 0xffe9a8, 0.3); hitStop = Math.max(hitStop, 0.12); break;
      case 'dodged': HUD.num(P.pos.x, P.pos.y + 1.8, P.pos.z, 'Miss', 'miss'); AU.play('miss'); break;
      case 'faint': HUD.say('You fainted...'); AU.play('faint'); break;
      case 'wake': { const l = e.lost || { exp: 0, glints: 0 }; HUD.popup('Back on your feet', `Lost ${l.exp} EXP and ${l.glints} Glints · Weakened for a moment`); AU.play('wake'); saveOpts(); break; }
      case 'rareDrop': HUD.say('Something rare dropped!'); AU.play('rare'); FX.burst(e.x, e.y, e.z, 24, { col: new THREE.Color(0xffe38a), sp: 3, size: 0.2, life: 0.9, up: 2 }); break;
      case 'potion': HUD.num(e.x, e.y + 0.4, e.z, `+${e.n} ${e.hp ? 'HP' : 'SP'}`, e.hp ? 'heal' : 'spg'); AU.play('potion'); FX.burst(e.x, e.y - 0.4, e.z, 14, { col: new THREE.Color(e.hp ? 0x7dff8a : 0x8fd8ff), sp: 1.5, size: 0.16, life: 0.7, up: 2.5 }); saveOpts(); break;
      case 'sit': HUD.say('Resting: HP and SP come back faster'); AU.play('sit'); break;
      case 'mobBurst': AU.play('burst'); FX.wave(e.m.x, e.m.y, e.m.z, e.r, 0xffb070, 0.5); FX.burst(e.m.x, e.m.y + 0.6, e.m.z, 26, { add: false, sp: e.r * 1.6, size: 0.24, life: 0.7, up: 1, grav: 2, col: new THREE.Color(0xf2c08a) }); CAM.kick(0.05); break;
      case 'mobNotice': HUD.num(e.m.x, e.m.y + 1.6, e.m.z, '!', 'crit'); AU.play('notice'); break;
      case 'mobSlam': FX.wave(e.m.x, e.m.y, e.m.z, e.r * 1.4, 0xffd98a, 0.5); FX.burst(e.m.x, e.m.y + 0.2, e.m.z, 20, { add: false, flat: true, sp: 5, size: 0.35, life: 0.6, col: X.dust }); AU.play('slam'); CAM.kick(e.r > 3 ? 0.3 : 0.1, 2); break;
      case 'mobWind': AU.play('tele'); break;
      case 'mobLunge': AU.play('lunge'); break;
      case 'mobLand': AU.play('mobLand'); FX.burst(e.m.x, e.m.y + 0.1, e.m.z, 6, { add: false, flat: true, sp: 2, size: 0.3, life: 0.5, col: X.dust }); break;
      case 'mobSpawn': FX.burst(e.m.x, e.m.y + 0.4, e.m.z, 18, { add: false, sp: 3, size: 0.2, life: 0.8, up: 2, grav: 4, col: X.leaf }); break;
      case 'deny': HUD.say(e.why); AU.play('deny'); break;
      case 'lock': AU.play('lock'); break;
      case 'auto': HUD.say(e.on ? 'Auto attack on' : 'Auto attack off'); AU.play(e.on ? 'lock' : 'unlock'); break;
      case 'unlock': AU.play('unlock'); break;
      case 'safeZone': HUD.say('Safe zone: no fighting in town'); AU.play('deny'); break;
      case 'noLock': HUD.say('No monster nearby'); AU.play('deny'); break;
    }
  }
  function checkSummits() {
    if (P.state !== 'ground') return;
    for (const s of W.SUMMITS) {
      if (seen.has(s.name) || P.pos.y < s.y || Math.hypot(P.pos.x - s.x, P.pos.z - s.z) > s.r) continue;
      seen.add(s.name); HUD.popup(s.name, s.sub); AU.play('summit'); evCount.summit = (evCount.summit || 0) + 1; PL.onEventForRig({ type: 'summit' });
      for (let i = 0; i < (lite ? 8 : 20); i++) puff(P.pos.x, P.pos.y + 1, P.pos.z, { sp: 1 + Math.random() * 2.5, vy: 2 + Math.random() * 2, size: 0.18, grow: 0.2, color: DUST.spark, life: 0.9, grav: 4 });
    }
  }

  let fxT = 0; const X0 = FX.COL;
  function step(dt = STEP) {
    const inp = IN.read(); IN.consume();
    const inv = opts.invertY ? -1 : 1;
    if (inp.lookX || inp.lookY) CAM.look(-inp.lookX * 2.8 * opts.stick * dt, inp.lookY * 2.0 * opts.stick * dt * inv);
    TOWN.pre(inp);
    CB.pre(dt, inp);
    PL.step(dt, inp, CAM.yaw);
    for (const e of P.events) handle(e);
    P.events.length = 0;
    CB.step(dt);
    for (const e of CB.events) { cev(e); QUESTS.ev(e); }
    CB.events.length = 0;
    QUESTS.tick(dt);
    fxT += dt;
    if (fxT > 0.07) {   // charging motes rise around the player; Elite monsters shed gold sparks
      fxT = 0;
      if (P.chg > 0) FX.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, P.chg >= 1 ? 4 : 2, { sp: 1.4, size: 0.13 + P.chg * 0.08, life: 0.5, up: 2.5, col: P.chg >= 1 ? X0.gold : X0.white });
      for (const m of CB.mobs) if (m.elite && m.alive && Math.random() < 0.5 && Math.hypot(m.x - P.pos.x, m.z - P.pos.z) < 40) FX.burst(m.x + (Math.random() - 0.5) * m.T.r * 2, m.y + 0.2, m.z + (Math.random() - 0.5) * m.T.r * 2, 1, { sp: 0.4, size: 0.12, life: 0.9, up: 1.8, col: X0.gold });
    }
    // pickups fly to you; Glints go to the purse, items to the bag
    let got = false;
    for (const p of LOOT.stepPicks(dt, P.pos.x, P.pos.y, P.pos.z, !P.dead)) {
      const it = LOOT.ITEMS[p.id]; got = true;
      if (p.id === 'glints') { LOOT.L.glints += p.n; BLOG.add('glints', `+${p.n} Glints`); HUD.num(P.pos.x, P.pos.y + 1.7, P.pos.z, `+${p.n} Glints`, 'gold'); AU.play('pickup', { coin: true }); }
      else { LOOT.add(p.id, p.n); BLOG.add(it.kind === 'card' || it.kind === 'gear' ? 'rare' : 'item', `Picked up ${it.name}${p.n > 1 ? ' x' + p.n : ''}`); HUD.num(P.pos.x, P.pos.y + 1.9, P.pos.z, `+ ${it.name}`, it.kind === 'card' || it.kind === 'gear' ? 'rare' : 'item'); AU.play('pickup'); }
    }
    if (got) saveOpts();
    checkSummits();
    pulseT -= dt;
    if (P.stam <= F.stLow && (P.drainT < 0.3 || P.exhausted) && pulseT <= 0) { pulseT = 0.6; AU.play('pulse'); }
    pantT -= dt; if (P.exhausted && P.state === 'ground' && pantT <= 0) { pantT = 0.75; AU.play('pant'); }
  }

  function render(dt, alpha = 1, snap = false) {
    renderPos.copy(P.prev).lerp(P.pos, alpha);
    PL.animate(dt, renderPos);
    if (!QUESTS.cam(dt, camera)) CAM.update(dt, P, renderPos, snap);   // cut-scenes drive the camera themselves
    const g = W.groundAt(renderPos.x, renderPos.z, renderPos.y + 0.2), hh = renderPos.y - g.y;
    blob.visible = g.y > W.NONE && hh < 30;
    if (blob.visible) {   // the contact shadow lies on the slope and softens with height
      const sm = g.ny < 1 ? W.sample(renderPos.x, renderPos.z, true) : null;
      if (sm && sm.h > W.NONE && Math.abs(sm.h - g.y) < 0.05) bn.set(sm.nx, sm.ny, sm.nz); else bn.set(0, 1, 0);
      blob.quaternion.setFromUnitVectors(bz, bn);
      blob.position.set(renderPos.x, g.y + 0.04, renderPos.z).addScaledVector(bn, 0.01);
      const k = Math.max(0.35, 1 - hh / 25); blob.scale.setScalar(k + 0.2); blob.material.opacity = k; core.material.opacity = Math.max(0, 1 - hh / 3);
    }
    sun.position.copy(renderPos).add(SUN_OFF); sun.target.position.copy(renderPos);
    fill.position.copy(renderPos).addScaledVector(SUN_OFF, -0.6); fill.target.position.copy(renderPos);
    W.tick(dt); W.push(P.pos.x, P.pos.y, P.pos.z, dt); flattenAtFoe(); W.lodGrass(camera.position.x, camera.position.y, camera.position.z); tickPuffs(dt); tickLines(dt); tickLeaves(dt, renderPos); tickTrails();
    CB.animate(dt, renderT += dt, alpha); JOBS.animate(dt, renderT); TOWN.animate(dt, renderT, camera); MAP.animate(dt, renderT); QUESTS.animate(dt, renderT); LOOT.renderPicks(renderT);
    const A = P.act, ska = A && A.sk, lastH = ska ? ska.hits.reduce((a, h) => Math.max(a, h === 'land' ? (A.landed >= 0 ? A.landed : 9) : h), 0) : 0;
    PL.rig.sBase.getWorldPosition(fxb); PL.rig.sTip.getWorldPosition(fxv);
    FX.trail(fxb, fxv, P.state === 'act' && !ska.noTrail && A.t >= ska.wind - 0.03 && A.t <= lastH + 0.07, ska ? ska.col : undefined);
    if (P.state === 'act' && ska.fx === 'gale' && A.t > ska.lunge[0] && A.t < ska.lunge[1]) FX.burst(renderPos.x, renderPos.y + 0.8, renderPos.z, 2, { sp: 1.5, size: 0.25, life: 0.35, col: FX.COL.gale });
    if (P.state === 'act' && !ska.noTrail && A.t >= ska.wind - 0.03 && A.t <= lastH + 0.07) FX.tip(fxv, ska);
    FX.tick(dt, camera); LOOK.tick(dt);
    HUD.update(dt, P, F, camera, renderPos, IN.last());
    HUD.combat(dt, CB, camera, IN.last());
    if (!tl.hidden) { const g = $('#tgrab'), c = P.state === 'climb'; g.classList.toggle('act', c); const t = c ? 'Let go' : 'Dodge'; if (g.textContent !== t) g.textContent = t; }
    BLOG.tick(dt, paused);
    AU.update(dt, { speed: P.vel.length(), glide: P.state === 'glide', height: P.hag > 1e6 ? 40 : P.hag, playing: started && !paused });
    MUSIC.update(dt, musicState());
    if (postOn) {
      camera.updateMatrixWorld();
      sv.copy(SUN_DIR).multiplyScalar(500).add(camera.position).project(camera);
      camera.getWorldDirection(fw); const fr = fw.dot(SUN_DIR);
      postU.sunUV.value.set(sv.x * 0.5 + 0.5, sv.y * 0.5 + 0.5); postU.sunK.value = fr > 0.2 ? Math.min(1, (fr - 0.2) * 2) : 0;
      postU.kick.value += ((P.state === 'glide' ? 0.5 : 0) - postU.kick.value) * Math.min(1, dt * 3);
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    } else renderer.render(scene, camera);
    govern();
  }

  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    FX.setScale(renderer.getDrawingBufferSize(new THREE.Vector2()).y);
    if (post && postOn) { const d = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(d.x, d.y); postU.px.value.set(1 / d.x, 1 / d.y); postU.asp.value = w / h; }
  }
  addEventListener('resize', resize); resize();

  // ---------- title, pause, options ----------
  const ui = { title: $('#title'), pause: $('#pause'), hud: $('#hud') };
  function play() {
    audioOn(); AU.play('click');
    ui.title.hidden = true; ui.pause.hidden = true; ui.hud.hidden = false;
    if (!started) { started = true; CAM.set(P.yaw, 14 * Math.PI / 180); QUESTS.begin(); }
    paused = false; last = performance.now(); acc = 0;
    if (!touchOn()) IN.lock(canvas); else goFull();
    syncTouch();
  }
  // bag, gear and stats: pauses the game like the pause menu
  let bagOpen = false;
  addEventListener('blur', CB.cancelCharge);
  function openBag() {
    if (!started || paused) return;
    bagOpen = true; paused = true; pausedAt = performance.now(); CB.cancelCharge(); IN.clear(); IN.unlock(); AU.play('click'); syncTouch();
    HUD.bag(true, CB, (snd, ch) => { if (snd === 'close') closeBag(); else { AU.play(snd); if (ch) saveOpts(); } });
  }
  function closeBag() {
    if (!bagOpen) return;
    bagOpen = false; HUD.bag(false); paused = false; last = performance.now(); acc = 0; AU.play('click'); saveOpts();
    if (!touchOn()) IN.lock(canvas); syncTouch();
  }
  // the job screen (jobs.js) pauses the game like the bag; the world keeps rendering behind it
  function openJobs() { paused = true; pausedAt = performance.now(); CB.cancelCharge(); IN.clear(); IN.unlock(); syncTouch(); }
  function closeJobs() { paused = false; last = performance.now(); acc = 0; saveOpts(); if (!touchOn()) IN.lock(canvas); syncTouch(); }
  function pause() {
    if (!started || paused) return;
    paused = true; pausedAt = performance.now(); ui.pause.hidden = false; CB.cancelCharge(); IN.clear(); IN.unlock(); AU.play('click'); syncOpts(); syncTouch();
  }
  // ---------- touch controls, device switching, fullscreen ----------
  const tl = $('#touch'), tst = $('#tstick');
  const touchOn = () => IN.last() === 'touch';
  // portrait on a phone: a short "turn sideways" card; "Play in portrait" hides it for good (saved)
  let rotOK = false; try { rotOK = localStorage.getItem('skyfold-portrait') === '1'; } catch (e) { /* private mode */ }
  const rot = $('#rotate');
  function syncRotate() { rot.hidden = !(touchOn() && started && !paused && !rotOK && innerHeight > innerWidth * 1.1); }
  $('#rot-ok').onclick = e => { e.stopPropagation(); rotOK = true; try { localStorage.setItem('skyfold-portrait', '1'); } catch (er) { /* ignore */ } syncRotate(); AU.play('click'); };
  rot.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => syncRotate()); addEventListener('orientationchange', () => setTimeout(syncRotate, 200));
  // iPhone/iPad browsers can't go fullscreen: one-time hint to add Skyfold to the Home Screen
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone || (matchMedia && matchMedia('(display-mode: standalone)').matches);
  let a2Seen = false; try { a2Seen = localStorage.getItem('skyfold-a2hs') === '1'; } catch (e) { /* private mode */ }
  const a2 = $('#a2hs');
  function syncA2() { a2.hidden = !(iOS && !standalone && !a2Seen && touchOn() && started && !paused); }
  $('#a2hs-ok').onclick = e => { e.stopPropagation(); a2Seen = true; try { localStorage.setItem('skyfold-a2hs', '1'); } catch (er) { /* ignore */ } syncA2(); AU.play('click'); };
  a2.addEventListener('pointerdown', e => e.stopPropagation());
  function syncTouch() {
    syncRotate(); syncA2();
    const on = touchOn(); document.body.classList.toggle('touch', on);
    tl.hidden = !(on && started && !paused);
    $('#play').textContent = on ? 'Tap to play' : 'Click to play';
    $('#t-keys').innerHTML = on ? 'Left thumb: move &middot; right side: drag to look &middot; buttons: attack, skills, jump (and glide in the air), dodge, lock on, auto attack, sprint, sit, potions &middot; Bag: items, gear and stats' : $('#t-keys').dataset.kb;
    if (ui.pause && !ui.pause.hidden) syncOpts();
  }
  $('#t-keys').dataset.kb = $('#t-keys').innerHTML;
  IN.bindTouch(tl, [...document.querySelectorAll('.tb')]);
  IN.onDevice = () => syncTouch();
  IN.onStick = (ox, oy, dx, dy, on) => {
    tst.classList.toggle('on', on);
    if (on) { tst.style.left = (ox - tst.offsetWidth / 2) + 'px'; tst.style.bottom = (innerHeight - oy - tst.offsetHeight / 2) + 'px'; tst.style.setProperty('--kx', dx + 'px'); tst.style.setProperty('--ky', dy + 'px'); }
    else { tst.style.left = tst.style.bottom = ''; tst.style.setProperty('--kx', '0px'); tst.style.setProperty('--ky', '0px'); }
  };
  const fsEl = document.documentElement, fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  // fullscreen, then a landscape lock where the browser allows it (Android Chrome; iPhone Safari has neither)
  const lockLand = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* not allowed */ } };
  function goFull() { if (!fsOK || isFull()) return; try { const p = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); if (p && p.then) p.then(lockLand, () => {}); else lockLand(); } catch (e) { /* refused */ } }
  function toggleFull() { if (isFull()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ } } else goFull(); }
  for (const id of ['#fs', '#fs2', '#fs3']) { $(id).hidden = !fsOK; $(id).onclick = toggleFull; }
  syncTouch();
  $('#play').onclick = play; $('#resume').onclick = play;
  // characters: the title lists the save slots; the creation screen turns the Novice to face the camera
  let camKeep = null;
  CHARS.bind({ play, preview(on) {
    if (on) { camKeep = CAM.want; reset(); CAM.want = 3.8; const tall = innerHeight > innerWidth;
      if (tall) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.3, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.2, 0, innerWidth, innerHeight); }
    else { camera.clearViewOffset(); CAM.want = camKeep || opts.camDist; reset(); }
  } });
  $('#p-chars').onclick = () => { saveOpts(); location.reload(); };
  // save backup (saves.js): export saves first; importing over the character in play reloads
  SAVES.bind({ before: () => { if (started) saveOpts(); }, playing: () => started });
  $('#t-saves').onclick = () => SAVES.open(); $('#p-saves').onclick = () => SAVES.open();
  canvas.addEventListener('mousedown', e => { if (started && !paused && !IN.locked) { IN.lock(canvas); dragging = true; } });
  addEventListener('mouseup', () => { dragging = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (dragging && !IN.locked && started && !paused) CAM.look(-e.movementX * 0.0035 * opts.sens, e.movementY * 0.0035 * opts.sens * (opts.invertY ? -1 : 1)); });
  IN.onPause = () => pause();
  // O toggles fullscreen; F talks now (John: a key near WASD)
  IN.onAny = code => { if (code === 'KeyN') setMute(!opts.mute); if (code === 'KeyM' && started) { if (MAP.isOpen()) MAP.close(); else if (!paused && !QUESTS.busy()) MAP.open(); } if (code === 'KeyO' && !paused && started) toggleFull(); };
  // audio starts on the first real input (browser autoplay rule); music follows the Music slider, effects the SFX slider
  function audioOn() { AU.init(); AU.setMuted(opts.mute); AU.setSfxVol(opts.sfx); MUSIC.setVol(opts.music); MUSIC.begin(); }
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, function once() { audioOn(); for (const e2 of ['pointerdown', 'keydown', 'touchend']) removeEventListener(e2, once, true); }, true);
  MUSIC.setLite(lite);
  function musicState() {
    let boss = false, fight = false;
    for (const m of CB.mobs) { if (!m.alive || !m.aggro) continue; const d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z); if (d < 26) fight = true; if (d < 45 && (m.T.boss || m.T.rank === 'boss')) boss = true; }
    return { started, paused, town: CB.S.off, boss, fight, glide: P.state === 'glide' };
  }
  function setMute(m) { opts.mute = m; saveOpts(opts); AU.setMuted(m); $('#mute').innerHTML = m ? '<i class="ic snd0"></i>' : '<i class="ic snd"></i>'; $('#o-mute').checked = m; }
  $('#mute').onclick = () => { AU.init(); setMute(!opts.mute); };
  function syncOpts() {
    $('#o-sens').value = opts.sens; $('#o-stick').value = opts.stick; $('#o-dist').value = opts.camDist;
    $('#o-inv').checked = opts.invertY; $('#o-q').value = opts.q; $('#o-qnow').textContent = `Now: ${LOOK.NAMES[QL.name]}`; $('#o-mute').checked = opts.mute; $('#o-mus').value = opts.music; $('#o-sfx').value = opts.sfx;
    $('#p-keys').innerHTML = IN.last() === 'touch' ? 'Left thumb move &middot; drag the right side to look &middot; Attack, skill, Jump (glides in the air), Dodge (lets go on a wall), Lock, Auto (walks in and keeps attacking) and Sprint buttons' : IN.last() === 'pad'
      ? 'Left stick move &middot; right stick camera &middot; A jump / glide &middot; X attack / talk &middot; Y / RB / LB / LT skills &middot; L3 swap skill set &middot; B dodge or drop &middot; R3 lock on &middot; Back auto attack &middot; RT sprint &middot; Start pause'
      : '<kbd>WASD</kbd> move &middot; <kbd>Shift</kbd> sprint &middot; <kbd>Space</kbd> jump / glide &middot; left click or <kbd>J</kbd> attack &middot; <kbd>1</kbd>-<kbd>4</kbd> skills &middot; <kbd>E</kbd> swap skill set &middot; <kbd>5</kbd> <kbd>6</kbd> potions &middot; right click or <kbd>C</kbd> dodge / drop &middot; <kbd>Tab</kbd> lock on &middot; <kbd>R</kbd> auto attack &middot; <kbd>F</kbd> talk &middot; <kbd>O</kbd> fullscreen &middot; <kbd>M</kbd> map &middot; <kbd>N</kbd> mute';
  }
  for (const [id, k] of [['#o-sens', 'sens'], ['#o-stick', 'stick'], ['#o-dist', 'camDist']]) $(id).oninput = e => { opts = clean({ ...opts, [k]: +e.target.value }); if (k === 'camDist') CAM.want = opts.camDist; saveOpts(opts); };
  $('#o-inv').onchange = e => { opts.invertY = e.target.checked; saveOpts(opts); AU.play('click'); };
  $('#o-q').onchange = e => { opts.q = e.target.value; opts.lite = opts.q === 'low'; saveOpts(opts); AU.play('click'); $('#o-qgo').hidden = LOOK.quality(opts.q, IN.isTouch, softGL).name === QL.name; };
  $('#o-qgo').onclick = () => { saveOpts(opts); location.reload(); };   // a new quality needs a fresh renderer: save, then reload
  $('#o-mute').onchange = e => setMute(e.target.checked);
  $('#o-mus').oninput = e => { opts.music = +e.target.value; MUSIC.setVol(opts.music); saveOpts(opts); };
  $('#o-sfx').oninput = e => { opts.sfx = +e.target.value; AU.setSfxVol(opts.sfx); saveOpts(opts); };
  $('#o-sfx').onchange = () => AU.play('hit');
  if (AU.add) {   // Phase 1 feel sounds (synth, same helpers as the rest)
    const { tone, nz, chime } = AU.fx;
    AU.add('perfect', () => { tone({ type: 'sine', f: 1400, f2: 500, dur: 0.5, gain: 0.07 }); chime([1568, 2093], { gap: 0.05, dur: 0.3, gain: 0.04 }); nz({ type: 'highpass', f: 4000, f2: 1200, q: 0.7, gain: 0.05, dur: 0.4 }); });
    AU.add('counter', () => { chime([1175, 1760], { gap: 0.03, dur: 0.16, gain: 0.035 }); });
    AU.add('chargeFull', () => { chime([1047, 1568], { gap: 0.04, dur: 0.22, gain: 0.05 }); });
    AU.add('charged', e => { nz({ f: 1400, f2: 300, q: 1.2, gain: 0.16 * (e.full ? 1.3 : 1), dur: 0.22 }); tone({ type: 'sawtooth', f: 160, f2: 60, dur: 0.22, gain: 0.07, lp: 900 }); });
    AU.add('break', () => { tone({ type: 'square', f: 300, f2: 90, dur: 0.18, gain: 0.06, lp: 1600 }); nz({ type: 'bandpass', f: 2400, q: 3, gain: 0.12, dur: 0.12 }); chime([880], { dur: 0.25, gain: 0.04 }); });
  }
  setMute(opts.mute); syncOpts(); CAM.want = CAM.dist = opts.camDist;

  // ---------- loop ----------
  let titleT = 0;
  function frame(now) {
    if (G.noLoop) return;   // QA drives steps and renders itself
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (started && paused) { IN.read(); IN.consume(); }   // poll the pad so Start can resume
    const cine = started && !paused && QUESTS.busy();   // a cut-scene or talk box: the world holds, Attack / Jump / click advance, Esc skips
    if (cine) { const sk = IN.takePause(); IN.takeBag(); QUESTS.input(dt, IN.read(), sk); IN.consume(); }
    if (TOWN.isOpen()) { if (IN.takeBag() | IN.takePause()) TOWN.closeShop(); }   // a shop closes on Esc / bag
    if (JOBS.isOpen()) { IN.takeBag(); IN.takePause(); }   // the job screen handles its own keys
    if (MAP.isOpen()) { IN.takeBag(); if (IN.takePause()) MAP.close(); }   // the full map: Esc closes it
    if (SAVES.isOpen()) { IN.takeBag(); if (IN.takePause()) SAVES.close(); }   // the save backup screen: Esc closes it
    if (IN.takeBag() && started) { if (bagOpen) closeBag(); else if (!paused) openBag(); }
    if (IN.takePause()) { if (bagOpen) closeBag(); else if (!paused) pause(); else if (started && now - pausedAt > 300) play(); }
    if (started && !paused && !cine) {
      const [mx, my, wh] = IN.mouse();
      if (mx || my) CAM.look(-mx * 0.0025 * opts.sens, my * 0.0025 * opts.sens * (opts.invertY ? -1 : 1));
      if (wh) CAM.zoom(wh);
      if (hitStop > 0) hitStop -= dt;   // hit-stop: the world holds for a few frames (render, shake and particles go on)
      else acc += dt;
      let n = 0;
      while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; }
      if (n >= 8) acc = 0;
    } else if (!started && CHARS.creating()) { W.tick(dt); titleT += dt; CAM.yaw = P.yaw + Math.PI + 0.3 + Math.sin(titleT * 0.4) * 0.12; CAM.pitch = 0.1; }
    else if (!started) { W.tick(dt); titleT += dt; CAM.yaw = W.SPAWN.yaw + Math.PI * 0.85 + Math.sin(titleT * 0.15) * 0.4; CAM.pitch = 0.12; }
    if (started && paused) W.tick(dt);   // the world keeps breathing under the pause menu
    render(dt, started && !paused ? acc / STEP : 1);
    requestAnimationFrame(frame);
  }
  render(0, 1, true);
  requestAnimationFrame(frame);

  // ---------- test hooks (tools/qa.py loads qa.js with #qa; #shot=name poses a screenshot) ----------
  window.G = { JOBS, TOWN, QUESTS, W, PL, P, F, CAM, IN, AU, HUD, CB, FX, LOOT, openBag, closeBag, bagOpen: () => bagOpen, hitStop: () => hitStop, setHitStop: v => { hitStop = v; }, cev, step, render, reset, handle, evCount, lastEv, seen, opts: () => opts, loadOpts, saveOpts, clean, KEY, renderer, scene, camera,
    lite, softGL, post, RES, quality: QL, degrade, postOn: () => postOn, shadowsOn: () => sun.castShadow, syncTouch, touchDev, govern, PUFFS, leaves, trails, lines: () => lineMat.opacity, start: () => { started = true; paused = false; ui.title.hidden = true; ui.hud.hidden = false; ui.pause.hidden = true; syncTouch(); }, paused: () => paused, pause, blob };
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot && shot !== 'title') {
    G.start(); IN.locked = false;
    const T = W.TOWER;
    if (shot === 'run') { CAM.set(Math.PI * 0.62, 0.2); IN.keys.KeyW = IN.keys.ShiftLeft = true; for (let i = 0; i < 40; i++) step(); IN.clear(); }
    if (shot === 'climb') { PL.place(T.x - T.r1 - 0.36, T.z, Math.PI / 2); IN.keys.KeyD = true; IN.keys.KeyW = true; for (let i = 0; i < 20; i++) step(); IN.keys.KeyD = false; CAM.set(Math.PI / 2 + 0.7, 0.05, 4.5); for (let i = 0; i < 60; i++) step(); IN.clear(); }
    if (shot === 'fight') {   // a Mossbun winding up while the Novice swings
      const m = CB.mobs[0]; PL.place(m.x - 2.2, m.z, Math.PI / 2); CAM.set(Math.PI / 2 + 1.1, 0.2, 4.8); m.st = 'wind'; m.t = 0.3; m.aggro = true; m.yaw = -Math.PI / 2; CB.S.lock = m;
      IN.press('attack'); for (let i = 0; i < 11; i++) step(); CB.S.lock = m; G.noLoop = true; for (let i = 0; i < 4; i++) { PL.rig.w.act = 1; render(STEP, 1, i === 0); } }
    if (shot === 'glide') { PL.place(T.x + T.r2 - 0.5, T.z, Math.PI / 2, T.top); CAM.set(Math.PI / 2 - 0.5, 0.15, 5); IN.keys.KeyW = true; for (let i = 0; i < 30; i++) step(); IN.press('jump'); for (let i = 0; i < 60; i++) step(); IN.clear(); }
    for (let i = 0; i < (lite ? 30 : 3); i++) render(lite ? STEP : 0.3, 1, i === 0);
    const cs = shot.startsWith('char-') && shot.slice(5);   // close-ups of the Novice for art checks: char-front|side|back|run|attack|glide|shield
    if (cs) {
      const S0 = W.SPAWN; G.noLoop = true;
      if (cs === 'glide') { PL.place(S0.x, S0.z, S0.yaw, W.groundAt(S0.x, S0.z, 999).y + 14); for (let i = 0; i < 12; i++) step(); IN.press('jump'); for (let i = 0; i < 50; i++) step(); }
      else { PL.place(S0.x, S0.z, S0.yaw); for (let i = 0; i < 30; i++) step(); }
      if (cs === 'run') { IN.keys.KeyW = IN.keys.ShiftLeft = true; for (let i = 0; i < 40; i++) step(); IN.clear(); }
      if (cs === 'attack') { IN.press('attack'); for (let i = 0; i < 11; i++) step(); }
      for (let i = 0; i < 40; i++) { if (cs === 'attack') PL.rig.w.act = 1; PL.animate(cs === 'run' ? 0 : STEP, P.pos); }
      if (cs === 'shield') PL.rig.shield.visible = true;
      const st = (location.search.match(/[?&]style=(\w+)/) || [])[1];   // e.g. ?style=f-long: body and hair style from chars.js
      const pj = (location.search.match(/[?&]pjob=(\w+)/) || [])[1], gr = (location.search.match(/[?&]gear=([\w,]+)/) || [])[1];   // job outfit preview; gear ids to wear
      if (pj) JOBS.previewJob(pj);
      if (gr) { const ids = {}; for (const id of gr.split(',')) if (GEAR.DEF[id]) ids[GEAR.DEF[id].slot === 'acc' ? (ids.acc1 ? 'acc2' : 'acc1') : GEAR.DEF[id].slot] = id; GEAR.show(PL.rig, ids); PL.animate(STEP, P.pos); }
      if (st && window.CHARS) { CHARS.applyLook({ body: st[0], style: st.slice(2), hair: 0x6b4a3a, skin: 0xffd9b8, outfit: st[0] === 'f' ? 0xe07aa8 : 0x4aa3c9 }); PL.animate(STEP, P.pos); }
      const r = PL.rig.root, f = { side: Math.PI / 2, back: Math.PI, front: 0, shield: 1.2, glide: 2.4, attack: -0.5, face: 0 }[cs], y = r.rotation.y + (f === undefined ? 0.7 : f), d = cs === 'glide' ? 3.2 : cs === 'face' ? 1.0 : 2.1;
      camera.position.set(r.position.x + Math.sin(y) * d, r.position.y + (cs === 'glide' ? 1.6 : cs === 'face' ? 1.22 : 1.15), r.position.z + Math.cos(y) * d); camera.lookAt(r.position.x, r.position.y + (cs === 'glide' ? 0.9 : cs === 'face' ? 1.12 : 0.75), r.position.z); renderer.render(scene, camera);
    }
    if (/[?&]full\b/.test(location.search)) { const d = document.createElement('pre'); d.id = 'shotdata'; d.textContent = canvas.toDataURL('image/jpeg', 0.85); document.body.appendChild(d); }   // tools: full-quality screenshots
  }
  if (location.hash === '#bot') document.write('<script src="bot.js"><\/script>');   // dev: tools/bot.py
  if (/^#(qa|perf)$/.test(location.hash)) document.write('<script src="qa.js"><\/script>');   // parser-inserted, so it runs before the page counts as loaded
})();

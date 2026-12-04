// Little Doctor Clinic, stage 2: the 3D Body Explorer. A see-through body (Three.js) with tappable organs,
// a fact for each and one mini-game per organ. game.js calls BODY3D.init(api) and BODY3D.open(organ).
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const QA = location.hash === '#qa';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const ORG = {
    brain: { name: 'Brain', emoji: '🧠', word: 'Neurons', text: 'Your brain is the boss of your body. Tiny cells called neurons send messages along your nerves to tell your muscles what to do.', game: 'Brain messages', how: 'Watch the message travel, then tap the body part that lights up!' },
    heart: { name: 'Heart', emoji: '❤️', word: 'Muscle', text: 'Your heart is a strong muscle about the size of your fist. Every beat pushes blood all around your body.', game: 'Pump the heart', how: 'Tap Pump! when the ring touches the heart.' },
    lungs: { name: 'Lungs', emoji: '🫁', word: 'Trachea', text: 'Air goes down your windpipe, the trachea, into two spongy lungs. They fill up like balloons when you breathe in.', game: 'Big breaths', how: 'Hold the button to breathe in until the bar reaches the line, then let go to breathe out.' },
    stomach: { name: 'Tummy', emoji: '🍎', word: 'Esophagus', text: 'Food slides down the esophagus into your stomach, which squishes it into mush. Then your long, twisty intestines take the good stuff into your blood.', game: 'Feed the tummy', how: 'Tap a food and watch it travel down to the stomach.' },
    bones: { name: 'Bones', emoji: '🦴', word: 'Skeleton', text: 'Your 206 bones make your skeleton. It holds you up, protects your brain and heart, and helps you move.', game: 'Find the bone', how: 'Tap the bone the doctor asks for.' },
    blood: { name: 'Blood', emoji: '🩸', word: 'Platelets', text: 'Blood travels through tubes called blood vessels. Red cells carry air, and tiny platelets stick together to plug a cut.', game: 'Heal the cut', how: 'Tap the yellow platelets to send them to the cut.' },
    skin: { name: 'Skin', emoji: '🖐️', word: 'Epidermis', text: 'Skin is your biggest organ! Its top layer, the epidermis, works like a raincoat that keeps water and germs out.', game: 'Germ shield', how: 'Tap the germs to pop them. Skin bounces them away too!' },
  };
  const ORDER = Object.keys(ORG);
  const BONES = { skull: 'skull, which keeps your brain safe', ribs: 'ribs, a cage around your heart and lungs', spine: 'spine, the bumpy bones down your back', pelvis: 'pelvis, the bowl-shaped hip bone', femur: 'femur, the biggest bone, in your leg', radius: 'radius, in your forearm' };

  let A = null;            // api from game.js: { S, save, sfx, show, waiting }
  let renderer, scene, camera, root;
  const byOrgan = {}, parts = {}, mats = {};
  const cam = { yaw: 0.35, pitch: 0.1, dist: 21, target: V(0, 4.3, 0), want: V(0, 4.3, 0), wantDist: 21 };
  const X = { sel: null, game: null, gameId: null, t: 0, open: false };
  let heartMesh, lungMeshes = [], stomachMesh, esophagus, armArtery, cutMark, scab;
  const at = (m, v) => { m.position.copy(v); return m; };   // mesh.position is read-only, so copy into it
  const tag = (m, organ, extra = {}) => { m.userData.organ = organ; Object.assign(m.userData, extra); (byOrgan[organ] = byOrgan[organ] || []).push(m); root.add(m); return m; };
  const mat = (organ, color, o = {}) => (mats[organ] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.5 }, o)));
  function between(geoFn, a, b, material, organ, extra) {   // a mesh stretched from point a to point b
    const d = b.clone().sub(a), m = new THREE.Mesh(geoFn(d.length()), material);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return tag(m, organ, extra);
  }
  const tube = (pts, r, material, organ) => { const c = new THREE.CatmullRomCurve3(pts); tag(new THREE.Mesh(new THREE.TubeGeometry(c, 64, r, 10), material), organ); return c; };

  // ================= the body =================
  // y runs from the feet (about -1.4) to the top of the head (about 10). The body faces +z.
  const J = {};
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    Object.assign(J, { ['sh' + k]: V(1.75 * s, 7, 0), ['el' + k]: V(2.1 * s, 5.1, 0), ['wr' + k]: V(2.3 * s, 3.3, 0), ['hip' + k]: V(0.7 * s, 3.4, 0), ['kn' + k]: V(0.72 * s, 1.3, 0), ['an' + k]: V(0.74 * s, -0.9, 0) });
  }
  function build() {
    root = new THREE.Group(); scene.add(root);
    // skin: see-through, one material per part so the brain game can light one up
    const skinMat = () => new THREE.MeshStandardMaterial({ color: '#f2c9a0', transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.4 });
    const part = (m, p) => { (parts[p] = parts[p] || []).push(m); m.userData.part = p; return m; };
    const sm = {}; for (const p of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) sm[p] = skinMat();
    mats.skin = sm.torso;
    part(tag(at(new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 24), sm.head), V(0, 8.9, 0)), 'skin'), 'head');
    part(tag(at(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.9, 20), sm.torso), V(0, 7.7, 0)), 'skin'), 'torso');
    const torso = part(tag(at(new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 2.6, 8, 24), sm.torso), V(0, 5.4, 0)), 'skin'), 'torso'); torso.scale.set(1, 1, 0.72);
    for (const k of ['L', 'R']) {
      const a = sm['arm' + k], l = sm['leg' + k];
      part(between(len => new THREE.CapsuleGeometry(0.42, len, 6, 16), J['sh' + k], J['el' + k], a, 'skin'), 'arm' + k);
      part(between(len => new THREE.CapsuleGeometry(0.36, len, 6, 16), J['el' + k], J['wr' + k], a, 'skin'), 'arm' + k);
      part(tag(at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), a), J['wr' + k].clone().add(V(0, -0.35, 0))), 'skin'), 'arm' + k);
      part(between(len => new THREE.CapsuleGeometry(0.58, len, 6, 16), J['hip' + k], J['kn' + k], l, 'skin'), 'leg' + k);
      part(between(len => new THREE.CapsuleGeometry(0.48, len, 6, 16), J['kn' + k], J['an' + k], l, 'skin'), 'leg' + k);
      part(tag(at(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 1.3), l), J['an' + k].clone().add(V(0, -0.45, 0.3))), 'skin'), 'leg' + k);
    }
    // bones
    const bm = mat('bones', '#f4ecd8', { roughness: 0.7 });
    const bone = (m, b, p) => { m.userData.bone = b; if (p) m.userData.part = p; return m; };
    const skullMat = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.7, transparent: true, opacity: 0.35, depthWrite: false });   // see the brain through it
    const skull = bone(tag(at(new THREE.Mesh(new THREE.SphereGeometry(0.98, 24, 18), skullMat), V(0, 9, -0.05)), 'bones'), 'skull', 'head'); skull.scale.set(1, 1.05, 1);
    for (let i = 0; i < 13; i++) bone(tag(at(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 10), bm), V(0, 7.45 - i * 0.29, -0.62)), 'bones'), 'spine');
    const ARC = Math.PI * 1.55;
    for (let i = 0; i < 6; i++) {
      const r = bone(tag(new THREE.Mesh(new THREE.TorusGeometry(1.28 - Math.abs(i - 2) * 0.06, 0.07, 6, 30, ARC), bm), 'bones'), 'ribs');
      r.position.set(0, 6.85 - i * 0.3, -0.05); r.rotation.set(Math.PI / 2, 0, Math.PI / 2 - (ARC + Math.PI * 2) / 2); r.scale.set(1, 0.72, 1);
    }
    const pelvis = bone(tag(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.22, 10, 28, Math.PI), bm), 'bones'), 'pelvis'); pelvis.position.set(0, 3.7, -0.05); pelvis.rotation.set(Math.PI * 0.62, 0, Math.PI);
    for (const k of ['L', 'R']) {
      const off = V(0.09, 0, 0);
      bone(between(len => new THREE.CylinderGeometry(0.13, 0.13, len, 10), J['sh' + k], J['el' + k], bm, 'bones'), 'humerus', 'arm' + k);
      bone(between(len => new THREE.CylinderGeometry(0.08, 0.08, len, 8), J['el' + k].clone().add(off), J['wr' + k].clone().add(off), bm, 'bones'), 'radius', 'arm' + k);
      bone(between(len => new THREE.CylinderGeometry(0.08, 0.08, len, 8), J['el' + k].clone().sub(off), J['wr' + k].clone().sub(off), bm, 'bones'), 'radius', 'arm' + k);
      bone(between(len => new THREE.CylinderGeometry(0.17, 0.15, len, 10), J['hip' + k], J['kn' + k], bm, 'bones'), 'femur', 'leg' + k);
      bone(between(len => new THREE.CylinderGeometry(0.12, 0.1, len, 10), J['kn' + k], J['an' + k], bm, 'bones'), 'tibia', 'leg' + k);
    }
    // brain: a bumpy pink ball
    const bg = new THREE.SphereGeometry(0.82, 40, 30), p = bg.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 14) * Math.sin(v.y * 12) * Math.sin(v.z * 13)); p.setXYZ(i, v.x, v.y, v.z); }
    bg.computeVertexNormals();
    const brain = tag(new THREE.Mesh(bg, mat('brain', '#f6a5c0')), 'brain'); brain.position.set(0, 9.2, 0); brain.scale.set(1, 0.78, 1.08);
    // lungs + windpipe
    const lm = mat('lungs', '#ff9bb0');
    for (const s of [-1, 1]) { const l = tag(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), lm), 'lungs'); l.position.set(0.74 * s, 6.15, -0.05); l.scale.set(0.6, 1.1, 0.52); l.userData.base = l.scale.clone(); lungMeshes.push(l); }
    between(len => new THREE.CylinderGeometry(0.11, 0.11, len, 10), V(0, 8.1, 0.1), V(0, 6.9, 0), lm, 'lungs');
    // heart
    const hm = mat('heart', '#e2363f'); heartMesh = new THREE.Group();
    for (const s of [-1, 1]) heartMesh.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), hm), V(0.19 * s, 0.13, 0)));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.62, 16), hm); tip.rotation.z = Math.PI; tip.position.y = -0.3; heartMesh.add(tip);
    heartMesh.position.set(0.3, 5.95, 0.42); heartMesh.rotation.z = -0.35; heartMesh.userData.organ = 'heart'; root.add(heartMesh);
    heartMesh.children.forEach(m => { m.userData.organ = 'heart'; (byOrgan.heart = byOrgan.heart || []).push(m); });
    // tummy: esophagus, stomach, intestines
    const tm = mat('stomach', '#f49aa0');
    esophagus = tube([V(0, 8.2, 0.35), V(0, 7.4, 0.15), V(-0.1, 6.4, 0.05), V(0.1, 5.4, 0.2), V(0.3, 5.1, 0.32)], 0.09, tm, 'stomach');
    tube([V(0.25, 5.15, 0.32), V(0.85, 5.0, 0.38), V(1.0, 4.55, 0.38), V(0.6, 4.25, 0.38), V(0.15, 4.35, 0.32)], 0.32, tm, 'stomach');
    stomachMesh = byOrgan.stomach[byOrgan.stomach.length - 1];
    const ip = []; for (let i = 0; i <= 60; i++) { const t = i / 60; ip.push(V(0.8 * Math.sin(t * Math.PI * 7) * (1 - 0.25 * t), 3.95 - t * 0.85, 0.4 + 0.12 * Math.cos(t * Math.PI * 7))); }
    tag(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ip), 200, 0.13, 8), mat('intestines', '#f7b27a')), 'stomach');
    // blood vessels: arteries (red) and veins (blue)
    const am = mat('blood', '#d8323c'), vm = new THREE.MeshStandardMaterial({ color: '#4a6fd8', roughness: 0.5 }); mats.veins = vm;
    const H = V(0.3, 6, 0.3);
    const routes = [[H, V(0.1, 7.6, 0.25), V(0.2, 8.6, 0.6)]];
    for (const k of ['L', 'R']) { const s = k === 'L' ? -1 : 1; routes.push([H, V(0.9 * s, 6.8, 0.2), J['sh' + k].clone().add(V(0, 0, 0.25)), J['el' + k].clone().add(V(0, 0, 0.3)), J['wr' + k].clone().add(V(0, 0, 0.3))]); routes.push([H, V(0.3 * s, 4.6, 0.2), J['hip' + k].clone().add(V(0, 0, 0.35)), J['kn' + k].clone().add(V(0, 0, 0.4)), J['an' + k].clone().add(V(0, 0, 0.3))]); }
    const curves = routes.map(r => tube(r, 0.055, am, 'blood'));
    routes.forEach(r => tube(r.map(q => q.clone().add(V(0.12, 0, -0.08))), 0.045, vm, 'blood'));
    armArtery = curves[1];
    // red blood cells travelling along the arteries
    X.cells = [];
    const cg = new THREE.SphereGeometry(0.07, 8, 6), cm = new THREE.MeshStandardMaterial({ color: '#ff5560' });
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(cg, cm); m.userData.curve = curves[i % curves.length]; m.userData.u = Math.random(); root.add(m); X.cells.push(m); }
  }

  // ================= setup + loop =================
  function setup() {
    const cv = $('#ex-cv');
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: QA || /#shot=/.test(location.hash) });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    scene = new THREE.Scene(); scene.background = new THREE.Color('#dff3ee');
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight('#ffffff', '#b9d8cf', 1.4));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(4, 10, 8); scene.add(sun);
    build();
    // floor shadow
    const sh = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.08 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.55; scene.add(sh);
    controls(cv);
    let last = 0;
    (function frame(t) { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (X.open) { update(dt); renderer.render(scene, camera); } requestAnimationFrame(frame); })(0);
  }
  function resize() {
    const w = $('#ex-wrap'), W = w.clientWidth || 1, Ht = w.clientHeight || 1;
    renderer.setSize(W, Ht, false); camera.aspect = W / Ht;
    cam.fit = W / Ht < 0.8 ? 1.35 : 1; camera.updateProjectionMatrix();
  }
  function placeCamera() {
    const d = cam.dist * (cam.fit || 1);
    camera.position.set(cam.target.x + d * Math.sin(cam.yaw) * Math.cos(cam.pitch), cam.target.y + d * Math.sin(cam.pitch), cam.target.z + d * Math.cos(cam.yaw) * Math.cos(cam.pitch));
    camera.lookAt(cam.target); camera.updateMatrixWorld();
  }
  function update(dt) {
    X.t += dt; const t = X.t;
    cam.target.lerp(cam.want, Math.min(1, dt * 4)); cam.dist += (cam.wantDist - cam.dist) * Math.min(1, dt * 4);
    placeCamera();
    // heartbeat (faster while pumping), breathing, cells
    X.beat = Math.max(0, (X.beat || 0) - dt * 3);
    const hb = 1 + 0.06 * Math.max(0, Math.sin(t * 7)) + X.beat * 0.25;
    heartMesh.scale.setScalar(hb);
    if (X.gameId !== 'lungs') { const b = 1 + 0.05 * Math.sin(t * 1.6); lungMeshes.forEach(l => l.scale.copy(l.userData.base).multiplyScalar(b)); }
    const speed = 0.12 + X.beat * 0.4;
    for (const c of X.cells) { c.userData.u = (c.userData.u + dt * speed) % 1; c.position.copy(c.userData.curve.getPointAt(c.userData.u)); }
    if (X.sel) { const k = 0.25 + 0.2 * Math.sin(t * 5); for (const m of byOrgan[X.sel]) m.material.emissive && m.material.emissive.setRGB(k * 0.7, k * 0.7, k * 0.5); }
    if (X.game && X.game.update) X.game.update(dt, t);
  }

  // drag to turn, pinch / wheel to zoom, tap to pick
  function controls(cv) {
    const ptrs = new Map(); let moved = 0, pinch = 0;
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
    cv.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return; }
      moved += Math.abs(dx) + Math.abs(dy);
      cam.yaw -= dx * 0.008; cam.pitch = Math.max(-0.6, Math.min(0.9, cam.pitch + dy * 0.006));
    });
    const end = e => { const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (was && moved < 8 && e.type === 'pointerup') tapAt(e.clientX, e.clientY); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
  }
  const zoom = f => { cam.wantDist = Math.max(5, Math.min(26, cam.wantDist * f)); };

  const ray = new THREE.Raycaster();
  function hitsAt(cx, cy) {
    const r = $('#ex-cv').getBoundingClientRect();
    placeCamera(); root.updateMatrixWorld(true);
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    return ray.intersectObjects(root.children, true).map(h => h.object).filter(o => o.visible);
  }
  function tapAt(cx, cy) {
    const hits = hitsAt(cx, cy);
    if (X.game && X.game.fuzzy) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; hits.push(...hitsAt(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16)); }   // thin bones: a finger-sized circle counts
    if (X.game) return X.game.tap && X.game.tap(hits);
    // organs first (the skull would hide the brain), then bones, then skin
    const o = hits.find(h => h.userData.organ && h.userData.organ !== 'skin' && h.userData.organ !== 'bones') || hits.find(h => h.userData.organ === 'bones') || hits.find(h => h.userData.organ);
    if (o) select(o.userData.organ);
  }
  // where a 3D point lands on screen (for tests and to aim things)
  function screenOf(v) { placeCamera(); const p = v.clone().project(camera), r = $('#ex-cv').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }
  function centerOf(organ) { const b = new THREE.Box3(); root.updateMatrixWorld(true); byOrgan[organ].forEach(m => b.expandByObject(m)); return b.getCenter(V(0, 0, 0)); }

  // ================= explorer UI =================
  function select(organ) {
    clearGlow(); X.sel = organ; A.sfx.pop();
    cam.want.copy(centerOf(organ)); cam.wantDist = organ === 'skin' || organ === 'bones' || organ === 'blood' ? 15 : 8.5;
    const o = ORG[organ], done = A.S().organs[organ];
    $('#ex-info').innerHTML = `<button class="x" id="ex-close" aria-label="Close">✕</button><h3>${o.emoji} ${o.name}${done ? ' ⭐' : ''}</h3><p>${o.text}</p><span class="word">Big word: ${o.word}</span>
      <button class="big" id="ex-play">▶ ${o.game}</button>`;
    $('#ex-info').hidden = false; $('#ex-hint').hidden = true; chips();
  }
  function deselect() { clearGlow(); X.sel = null; $('#ex-info').hidden = true; cam.want.set(0, 4.3, 0); cam.wantDist = 21; chips(); }
  function clearGlow() { for (const k of Object.keys(byOrgan)) for (const m of byOrgan[k]) m.material.emissive && m.material.emissive.setRGB(0, 0, 0); }
  function chips() {
    const S = A.S();
    $('#ex-chips').innerHTML = ORDER.map(k => `<button class="chip${X.sel === k ? ' on' : ''}" data-organ="${k}">${ORG[k].emoji}<span>${ORG[k].name}</span>${S.organs[k] ? '<i>⭐</i>' : ''}</button>`).join('');
    $('#ex-stars').textContent = `⭐ ${ORDER.filter(k => S.organs[k]).length}/${ORDER.length}`;
  }
  function open(organ) {
    if (!renderer) setup();
    A.show('explore'); X.open = true; resize();
    endGame(true); deselect(); $('#ex-hint').hidden = false;
    if (organ && ORG[organ]) select(organ);
    cam.target.copy(cam.want); cam.dist = cam.wantDist; placeCamera();
    if (QA) renderer.render(scene, camera);
  }
  function close() { endGame(true); X.open = false; A.waiting(); }

  // ================= mini-games =================
  const msg = t => ($('#mg-msg').textContent = t);
  const prog = (n, total) => ($('#mg-dots').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''));
  const ctrl = h => ($('#mg-ctrl').innerHTML = h);
  function startGame(id) {
    X.gameId = id; X.game = GAMES[id](); X.sel = null; clearGlow();
    $('#ex-info').hidden = true; $('#ex-chips').hidden = true; $('#mg').hidden = false;
    $('#mg-title').textContent = `${ORG[id].emoji} ${ORG[id].game}`; msg(ORG[id].how);
    X.game.start();
  }
  function win(extra = '') {
    const id = X.gameId, S = A.S();
    S.organs[id] = true; A.save(); A.sfx.cheer();
    msg(`⭐ You did it! ${extra}`); ctrl(`<button class="big" id="mg-done">Back to the body</button>`);
    X.game.over = true;
  }
  function endGame(quiet) {
    if (X.game && X.game.cleanup) X.game.cleanup();
    X.game = null; X.gameId = null;
    if (!$('#mg')) return;
    $('#mg').hidden = true; $('#ex-chips').hidden = false;
    lungMeshes.forEach(l => l.scale.copy(l.userData.base));
    for (const k of Object.keys(parts)) parts[k].forEach(m => m.material.emissive.setRGB(0, 0, 0));
    if (!quiet) { const id = X.lastGame; X.lastGame = null; if (id) select(id); }
  }
  const glowPart = (p, on) => parts[p].forEach(m => { m.material.emissive.setRGB(on ? 0.9 : 0, on ? 0.75 : 0, on ? 0.1 : 0); m.material.opacity = on ? 0.45 : 0.2; });
  const ball = (r, color) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3 }));

  const GAMES = {
    heart: () => ({
      n: 0, ph: 0, total: 8,
      start() { ctrl(`<div id="beat"><i id="beat-ring"></i><b>♥</b></div><button class="big" id="pump">Pump!</button>`); prog(0, this.total); },
      ring() { return 1.7 - 1.1 * ((this.ph % 1.2) / 1.2); },
      update(dt) { if (this.over) return; this.ph += dt; const r = $('#beat-ring'); if (r) r.style.transform = `scale(${this.ring().toFixed(3)})`; },
      press() {
        if (this.over) return;
        const r = this.ring();
        if (Math.abs(r - 1) < 0.2) { this.n++; X.beat = 1; A.sfx.heart1(); prog(this.n, this.total); this.ph = 0; if (this.n >= this.total) win('The blood is zooming around the body!'); else msg('Ba-dum! Great pump!'); }
        else msg(r > 1 ? 'Wait for the ring to reach the heart…' : 'A little earlier next time!');
      },
    }),
    lungs: () => ({
      n: 0, s: 1, held: false, full: false, total: 5,
      start() { ctrl(`<div id="air"><i id="air-fill"></i><b></b></div><button class="big" id="breathe">Hold to breathe in</button>`); prog(0, this.total); },
      update(dt) {
        if (this.over) return;
        this.s = Math.max(1, Math.min(1.4, this.s + (this.held ? 0.45 : -0.6) * dt));
        lungMeshes.forEach(l => l.scale.copy(l.userData.base).multiplyScalar(this.s));
        const f = $('#air-fill'); if (f) f.style.width = ((this.s - 1) / 0.4 * 100).toFixed(1) + '%';
        if (!this.full && this.s >= 1.32) { this.full = true; msg('Full of air! Now let go and breathe out…'); }
        if (this.full && this.s <= 1.04) { this.full = false; this.n++; prog(this.n, this.total); A.sfx.breath(); if (this.n >= this.total) win('Your lungs gave your blood lots of fresh air.'); else msg('Ahhh. Again!'); }
      },
    }),
    stomach: () => ({
      n: 0, total: 5, food: [],
      start() { ctrl(['🍎', '🥕', '🍞', '🍌', '🧀'].map(f => `<button class="food" data-food="${f}">${f}</button>`).join('')); prog(0, this.total); },
      feed(btn) {
        if (this.over || btn.disabled) return;
        btn.disabled = true; A.sfx.pop();
        const m = ball(0.16, '#ffb84d'); root.add(m); this.food.push({ m, u: 0 });
      },
      update(dt, t) {
        for (const f of this.food) {
          if (f.u >= 1) continue;
          f.u = Math.min(1, f.u + dt / (QA ? 0.05 : 1.4)); f.m.position.copy(esophagus.getPointAt(f.u));
          if (f.u >= 1) { f.m.visible = false; this.n++; X.squish = 1; A.sfx.gulp(); prog(this.n, this.total); if (this.n >= this.total) win('Next, the intestines take the good stuff into your blood.'); else msg('Gulp! Down the esophagus into the stomach.'); }
        }
        X.squish = Math.max(0, (X.squish || 0) - dt * 2);
        stomachMesh.scale.setScalar(1 + 0.12 * X.squish * Math.sin(t * 25));
      },
      cleanup() { this.food.forEach(f => root.remove(f.m)); stomachMesh.scale.setScalar(1); },
    }),
    brain: () => ({
      n: 0, total: 5, target: null, sig: null,
      start() { ctrl(''); prog(0, this.total); this.next(); },
      next() {
        const opts = ['armL', 'armR', 'legL', 'legR'].filter(p => p !== this.target);
        this.target = opts[Math.floor(Math.random() * opts.length)];
        const end = this.target[0] === 'a' ? J['wr' + this.target[3]] : J['an' + this.target[3]];
        this.path = new THREE.CatmullRomCurve3([V(0, 9.2, 0), V(0, 7.6, -0.4), this.target[0] === 'a' ? J['sh' + this.target[3]] : J['hip' + this.target[3]], end]);
        if (!this.sig) { this.sig = ball(0.18, '#ffe14d'); root.add(this.sig); }
        this.u = 0; this.sig.visible = true; this.ready = false; msg('The brain is sending a message…');
      },
      update(dt) {
        if (this.over || this.ready) return;
        this.u = Math.min(1, this.u + dt / (QA ? 0.05 : 1.1)); this.sig.position.copy(this.path.getPointAt(this.u));
        if (this.u >= 1) { this.sig.visible = false; this.ready = true; glowPart(this.target, true); msg('Tap the body part that lit up!'); }
      },
      tap(hits) {
        if (this.over || !this.ready) return;
        // forgiving: counts if the glowing part is anywhere under the finger, even behind something
        if (hits.some(h => h.userData.part === this.target)) {
          glowPart(this.target, false); this.n++; prog(this.n, this.total); A.sfx.pop();
          if (this.n >= this.total) win('Your nerves carry messages super fast!'); else this.next();
        } else msg('Try the glowing one!');
      },
      cleanup() { if (this.sig) root.remove(this.sig); },
    }),
    bones: () => ({
      n: 0, total: 5, fuzzy: true, list: Object.keys(BONES).sort(() => Math.random() - 0.5),
      start() { ctrl(''); prog(0, this.total); this.ask(); },
      ask() { this.want = this.list[this.n]; msg(`Find the ${BONES[this.want]}!`); },
      tap(hits) {
        if (this.over) return;
        const b = (hits.find(h => h.userData.bone) || {}).userData;
        if (hits.some(h => h.userData.bone === this.want)) { this.n++; prog(this.n, this.total); A.sfx.pop(); if (this.n >= this.total) win('You know your skeleton!'); else this.ask(); }
        else if (!b) msg(`Tap a bone! Find the ${this.want}.`);
        else msg(`That's the ${b.bone}! Now find the ${this.want}.`);
      },
    }),
    blood: () => ({
      n: 0, total: 6, pl: [],
      start() {
        ctrl(''); prog(0, this.total);
        const at = J.elL.clone().lerp(J.wrL, 0.55).add(V(0, 0, 0.36));
        cutMark = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.04), new THREE.MeshBasicMaterial({ color: '#c0202a' })); cutMark.position.copy(at); cutMark.rotation.z = 0.5; root.add(cutMark);
        scab = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: '#8a4a24', transparent: true, opacity: 0 })); scab.position.copy(at); scab.scale.set(1.4, 0.7, 0.5); root.add(scab);
        this.at = at;
        for (let i = 0; i < 9; i++) { const m = ball(0.15, '#ffd23c'); m.userData.tapId = i; m.userData.u = i / 9; root.add(m); this.pl.push(m); }
      },
      update(dt) {
        for (const m of this.pl) {
          if (m.userData.stuck) { m.position.lerp(this.at, Math.min(1, dt * 6)); continue; }
          m.userData.u = (m.userData.u + dt * 0.12) % 1; m.position.copy(armArtery.getPointAt(m.userData.u));
        }
      },
      tap(hits) {
        if (this.over) return;
        const m = hits.find(h => h.userData.tapId !== undefined && !h.userData.stuck);
        if (!m) return msg('Tap a yellow platelet!');
        m.userData.stuck = true; if (QA) m.position.copy(this.at);
        this.n++; prog(this.n, this.total); A.sfx.pop(); scab.material.opacity = this.n / this.total;
        if (this.n >= this.total) { cutMark.visible = false; win('The platelets made a scab, a natural bandage!'); } else msg('Stuck! More platelets, please.');
      },
      cleanup() { this.pl.forEach(m => root.remove(m)); root.remove(cutMark); root.remove(scab); },
    }),
    skin: () => ({
      n: 0, total: 6, g: [],
      start() {
        ctrl(''); prog(0, this.total);
        const geo = new THREE.IcosahedronGeometry(0.32, 0), m = new THREE.MeshStandardMaterial({ color: '#58c95a', flatShading: true, emissive: '#2a7a2a', emissiveIntensity: 0.3 });
        for (let i = 0; i < this.total; i++) { const s = new THREE.Mesh(geo, m); s.userData.tapId = i; s.userData.a = i / this.total * Math.PI * 2; s.userData.y = 1 + (i % 3) * 3; s.userData.ph = i; root.add(s); this.g.push(s); }
      },
      update(dt, t) {
        for (const s of this.g) {
          if (s.userData.popped) { s.scale.multiplyScalar(0.85); continue; }
          const r = 3.2 + 1.2 * Math.sin(t * 1.3 + s.userData.ph); s.userData.a += dt * 0.4;
          s.position.set(Math.sin(s.userData.a) * r, s.userData.y + Math.sin(t + s.userData.ph) * 0.5, Math.cos(s.userData.a) * r); s.rotation.y += dt * 2;
          if (r < 2.1 && !this.over && !s.userData.bounced) { s.userData.bounced = true; msg('Boing! Skin keeps germs out.'); } else if (r > 3) s.userData.bounced = false;
        }
      },
      tap(hits) {
        if (this.over) return;
        const s = hits.find(h => h.userData.tapId !== undefined && !h.userData.popped);
        if (!s) return msg('Tap a green germ!');
        s.userData.popped = true; if (QA) s.visible = false; this.n++; prog(this.n, this.total); A.sfx.pop();
        if (this.n >= this.total) win('Skin and you kept every germ out!'); else msg('Pop!');
      },
      cleanup() { this.g.forEach(s => root.remove(s)); },
    }),
  };

  // ================= wiring =================
  function init(api) {
    A = api;
    $('#ex-back').addEventListener('click', close);
    $('#ex-chips').addEventListener('click', e => { const b = e.target.closest('[data-organ]'); if (b) select(b.dataset.organ); });
    $('#ex-info').addEventListener('click', e => { if (e.target.id === 'ex-close') deselect(); if (e.target.id === 'ex-play') startGame(X.sel); });
    $('#mg').addEventListener('click', e => {
      if (e.target.id === 'pump') X.game.press();
      if (e.target.closest('.food')) X.game.feed(e.target.closest('.food'));
      if (e.target.id === 'mg-done' || e.target.id === 'mg-quit') { X.lastGame = X.gameId; endGame(false); }
    });
    const hold = on => e => { if (e.target.id === 'breathe' && X.game) { X.game.held = on; e.preventDefault(); } };
    $('#mg').addEventListener('pointerdown', hold(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('#mg').addEventListener(ev, hold(false), true);
    addEventListener('resize', () => { if (X.open) resize(); });
  }

  window.BODY3D = { ORDER, ORG, BONES, init, open, close, select, startGame, hitsAt, tapAt, screenOf, centerOf, update, J,
    X: () => X, byOrgan: () => byOrgan, parts: () => parts, cam: () => cam, lungs: () => lungMeshes, renderer: () => renderer };
})();

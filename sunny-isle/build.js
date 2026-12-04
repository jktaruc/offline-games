// Sunny Isle: build and decorate. Pick a decoration, see a preview in front of you, place it anywhere on
// the island. New decorations unlock as you find stars, shells and friends. Exposes window.BUILD.
(() => {
  'use strict';
  const W = window.WORLD, $ = s => document.querySelector(s);
  const MAX = 80, AHEAD = 3.2;
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const box = (w, h, d, c, y = h / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.y = y; return m; };
  const cyl = (r1, r2, h, c, y = h / 2, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c)); m.position.y = y; return m; };
  const ball = (r, c, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(c)); m.position.y = y; return m; };
  const grp = (...ms) => { const g = new THREE.Group(); g.add(...ms); return g; };

  // need = how many things (stars + shells + friends) you must have found; r = how solid it is (0 = walk through)
  const KINDS = [
    { name: 'Flowers', emoji: '🌷', need: 0, r: 0, make: () => grp(box(1.2, 0.35, 0.6, 0xb07a48), ...[-0.35, 0, 0.35].map((x, i) => { const f = ball(0.16, [0xff7aa8, 0xffd23f, 0xb08cff][i], 0.62); f.position.x = x; const s = cyl(0.03, 0.03, 0.3, 0x3f8f3f, 0.45); s.position.x = x; return grp(s, f); })) },
    { name: 'Fence', emoji: '🪵', need: 0, r: 0, make: () => grp(box(2.4, 0.14, 0.1, 0xfff7e8, 0.75), box(2.4, 0.14, 0.1, 0xfff7e8, 0.4), ...[-1.1, 0, 1.1].map(x => { const p = box(0.16, 1.1, 0.16, 0xfff7e8); p.position.x = x; return p; })) },
    { name: 'Bench', emoji: '🪑', need: 3, r: 0, make: () => grp(box(2, 0.12, 0.6, 0xb07a48, 0.55), box(2, 0.5, 0.1, 0xb07a48, 0.9), ...[-0.85, 0.85].map(x => { const l = box(0.12, 0.5, 0.5, 0x555555, 0.25); l.position.x = x; return l; })) },
    { name: 'Tree', emoji: '🌳', need: 6, r: 0.5, make: () => grp(cyl(0.2, 0.3, 1.6, 0x8a5a35), ball(1.1, 0x4caf50, 2.2), ball(0.8, 0x5cbf4a, 2.9)) },
    { name: 'Lamp', emoji: '💡', need: 10, r: 0, make: () => grp(cyl(0.08, 0.1, 2.4, 0x444444), cyl(0.3, 0.2, 0.4, 0xfff3a0, 2.55), cyl(0.38, 0.38, 0.08, 0x444444, 2.8)), glow: true },
    { name: 'Balloons', emoji: '🎈', need: 14, r: 0, make: () => grp(...[[0xff5a5a, -0.4, 2.6], [0x5ab0ff, 0.35, 2.9], [0xffd23f, 0, 3.3]].map(([c, x, y]) => { const b = ball(0.38, c, y); b.position.x = x; b.scale.y = 1.2; const s = box(0.02, y - 0.4, 0.02, 0xffffff, (y - 0.4) / 2); s.position.x = x / 2; return grp(s, b); }), box(0.4, 0.3, 0.4, 0xb07a48)), bob: true },
    { name: 'Tent', emoji: '⛺', need: 19, r: 1.2, make: () => { const t = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.2, 4), mat(0xff8a4c)); t.position.y = 1.1; t.rotation.y = Math.PI / 4; const d = box(0.7, 1, 0.05, 0x7a3a1a, 0.5); d.position.z = 1.05; return grp(t, d); } },
    // added later: keep new kinds at the END so saved [kind, x, z, turn] entries keep their meaning
    { name: 'Sandcastle', emoji: '🏰', need: 24, r: 1.1, make: () => grp(box(2, 0.9, 2, 0xf0d890), ...[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, z]) => { const t = cyl(0.32, 0.36, 1.5, 0xe8cc80); t.position.set(x, 0.75, z); return t; }), cyl(0.5, 0.6, 1.6, 0xf0d890, 1.3), box(0.04, 0.4, 0.3, 0xe2574c, 2.4)) },
    { name: 'Swing', emoji: '🎠', need: 2, r: 0, make: () => { const legs = [-1.1, 1.1].flatMap(x => [-0.5, 0.5].map(z => { const l = cyl(0.07, 0.07, 2.4, 0xe2574c); l.position.set(x, 1.15, z * 0.9); l.rotation.x = z * 0.4; return l; }));
      const top = cyl(0.08, 0.08, 2.4, 0xe2574c, 2.3); top.rotation.z = Math.PI / 2; const seat = box(0.6, 0.08, 0.3, 0x3f7fd0, -1.7);
      const ropes = [-0.25, 0.25].map(x => { const r = box(0.03, 1.7, 0.03, 0xdddddd, -0.85); r.position.x = x; return r; }); const sw = grp(seat, ...ropes); sw.position.y = 2.3;   // pivots at the top bar
      const g = grp(...legs, top, sw); g.userData.seat = sw; return g; }, swing: true },
    { name: 'Doghouse', emoji: '🐶', need: 8, r: 0.8, make: () => { const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.8, 4), mat(0xe2574c)); roof.position.y = 1.5; roof.rotation.y = Math.PI / 4;
      const door = box(0.45, 0.6, 0.05, 0x3a2a1a, 0.3); door.position.z = 0.61; const bowl = cyl(0.2, 0.15, 0.1, 0x3f7fd0, 0.05); bowl.position.set(0.7, 0, 0.9); return grp(box(1.2, 1.1, 1.2, 0xd9b26a), roof, door, bowl); } },
    { name: 'Slide', emoji: '🛝', need: 12, r: 0.9, make: () => { const tower = box(0.9, 0.12, 0.9, 0xffc93c, 1.8); const posts = [-0.4, 0.4].flatMap(x => [-0.4, 0.4].map(z => { const p = box(0.1, 1.8, 0.1, 0x3f7fd0, 0.9); p.position.set(x, 0.9, z); return p; }));
      const slide = box(0.7, 0.08, 2.6, 0xe2574c); slide.position.set(0, 1, 1.45); slide.rotation.x = 0.68; const ladder = box(0.6, 1.9, 0.08, 0x3f7fd0, 0.95); ladder.position.z = -0.6; ladder.rotation.x = -0.2; return grp(tower, ...posts, slide, ladder); } },
    { name: 'Windmill', emoji: '🌬️', need: 28, r: 0.7, make: () => { const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, 3.2, 8), mat(0xfff7e8)); tower.position.y = 1.6;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.7, 8), mat(0xe2574c)); cap.position.y = 3.55;
      const blades = grp(...[0, 1, 2, 3].map(i => { const b = box(0.25, 1.4, 0.04, 0xfff7e8, 0.7); const g = grp(b); g.rotation.z = i * Math.PI / 2; return g; })); blades.position.set(0, 3, 0.5);
      const g = grp(tower, cap, blades); g.userData.blades = blades; return g; }, spin: true },
  ];

  let A = null, on = false, sel = 0, turn = 0, ghost = null, ghostOk = false;
  const placed = [];   // { k, x, z, r, g }

  const S = () => A.S();
  const found = () => A.found();
  const unlocked = k => found() >= KINDS[k].need;

  function sanitize(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(d => Array.isArray(d) && d.length === 4 && d.every(n => typeof n === 'number' && isFinite(n)) && KINDS[d[0]] && Number.isInteger(d[0]) &&
      Math.abs(d[1]) < 130 && Math.abs(d[2]) < 130).slice(0, MAX).map(d => [d[0], Math.round(d[1] * 100) / 100, Math.round(d[2] * 100) / 100, Math.round(d[3] * 100) / 100]);
  }
  function makeMesh(k) {
    const g = KINDS[k].make();
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (KINDS[k].glow && o.material.color.getHex() === 0xfff3a0) o.material.emissive = new THREE.Color(0xffc93c); } });
    return g;
  }
  function addPlaced(k, x, z, r) {
    const g = makeMesh(k); g.position.set(x, A.floorAt(x, z), z); g.rotation.y = r; A.scene.add(g);
    placed.push({ k, x, z, r, g, ph: Math.random() * 6 });
  }
  function saveDeco() { S().deco = placed.map(p => [p.k, Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, Math.round(p.r * 100) / 100]); A.save(); }

  function init(api) {
    A = api;
    S().deco = sanitize(S().deco);
    for (const [k, x, z, r] of S().deco) addPlaced(k, x, z, r);
    const bar = $('#build-items');
    bar.innerHTML = KINDS.map((d, i) => [d, i]).sort((a, b) => a[0].need - b[0].need).map(([d, i]) => `<button data-k="${i}" aria-label="${d.name}"><span>${d.emoji}</span><small>${d.name}</small></button>`).join('');
    bar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { A.audio(); pick(+b.dataset.k); }));
    $('#build-btn').addEventListener('click', () => { A.audio(); toggle(); });
    $('#b-place').addEventListener('click', () => { A.audio(); place(); });
    $('#b-turn').addEventListener('click', () => { A.audio(); turn += Math.PI / 4; });
    $('#b-remove').addEventListener('click', () => { A.audio(); remove(); });
    $('#b-done').addEventListener('click', () => toggle(false));
    addEventListener('keydown', e => {
      if (!on) return;
      if (e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); place(); }
      if (e.code === 'KeyR') turn += Math.PI / 4;
      if (e.code === 'Backspace' || e.code === 'Delete' || e.code === 'KeyX') { e.preventDefault(); remove(); }
      if (e.code === 'Escape') toggle(false);
    }, true);
  }

  function toggle(force) {
    const want = force !== undefined ? force : !on;
    if (want === on) return;
    on = want;
    if (on && window.RIDES && RIDES.ride) RIDES.toggle();   // build on foot
    document.body.classList.toggle('building', on);
    $('#buildbar').hidden = !on;
    if (on) { if (!unlocked(sel)) sel = 0; pick(sel); A.toast('🔨 Pick a decoration, walk to a spot and tap ✓ Place!'); }
    else if (ghost) { A.scene.remove(ghost); ghost = null; }
    refreshBar();
  }
  function pick(k) {
    if (!unlocked(k)) { A.toast(`🔒 Find ${KINDS[k].need - found()} more ⭐ 🐚 or friends to unlock the ${KINDS[k].name}!`); return; }
    sel = k; ghostOk = null;
    if (ghost) A.scene.remove(ghost);
    ghost = makeMesh(k);
    ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.7; o.castShadow = false; } });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.25, 28), new THREE.MeshBasicMaterial({ color: 0x4caf50, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ghost.add(ring); ghost.userData.ring = ring;
    A.scene.add(ghost);
    refreshBar();
  }
  function refreshBar() {
    document.querySelectorAll('#build-items button').forEach(b => {
      const k = +b.dataset.k, u = unlocked(k);
      b.classList.toggle('on', k === sel); b.classList.toggle('locked', !u);
      b.querySelector('span').textContent = u ? KINDS[k].emoji : '🔒';
      b.querySelector('small').textContent = u ? KINDS[k].name : `${KINDS[k].need} ✨`;
    });
    $('#b-count').textContent = `${placed.length}/${MAX}`;
  }
  // where the preview stands and whether it fits there
  function spot() {
    const P = A.player(), x = P.x + Math.sin(P.ry) * AHEAD, z = P.z + Math.cos(P.ry) * AHEAD, h = A.floorAt(x, z);
    const ok = h > 0.15 && placed.length < MAX &&
      W.colliders.every(c => Math.hypot(c.x - x, c.z - z) > c.r + 0.6) &&
      placed.every(p => Math.hypot(p.x - x, p.z - z) > 1.1) &&
      W.trackDist(x, z) > 1.8 &&
      Math.hypot(x - W.PLAZA.x, z - W.PLAZA.z) > 3.2;
    return { x, z, h, ok, r: P.ry + turn };
  }
  function place() {
    if (!on || !ghost) return false;
    const s = spot();
    if (!s.ok) { A.toast(placed.length >= MAX ? `That's lots of decorations! Remove one first (🗑).` : '🙈 It doesn\'t fit there. Try another spot!'); return false; }
    addPlaced(sel, s.x, s.z, s.r); saveDeco();
    A.burst(s.x, s.h + 1, s.z, 0xffd23f); A.sfx.shell(); refreshBar();
    return true;
  }
  function remove() {
    const s = spot(), P = A.player();
    let best = null, bd = 3.5;
    for (const p of placed) { const d = Math.min(Math.hypot(p.x - s.x, p.z - s.z), Math.hypot(p.x - P.x, p.z - P.z)); if (d < bd) { bd = d; best = p; } }
    if (!best) { A.toast('Stand next to a decoration to take it away.'); return false; }
    A.scene.remove(best.g); placed.splice(placed.indexOf(best), 1); saveDeco();
    A.burst(best.x, A.floorAt(best.x, best.z) + 0.6, best.z, 0xffffff); A.sfx.land(); refreshBar();
    return true;
  }

  let lastFound = -1;
  function update(t) {
    for (const p of placed) {
      const K = KINDS[p.k];
      if (K.bob) p.g.position.y = A.floorAt(p.x, p.z) + Math.sin(t * 1.5 + p.ph) * 0.12;
      if (K.spin) p.g.userData.blades.rotation.z = t * 1.2 + p.ph;
      if (K.swing) p.g.userData.seat.rotation.x = Math.sin(t * 2 + p.ph) * 0.35;
      if (K.glow) p.g.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0xffc93c) o.material.emissiveIntensity = 0.5 + A.night() * 1.5; });
    }
    // tell the player when a new decoration unlocks
    const f = found();
    if (lastFound >= 0 && f > lastFound) { const k = KINDS.findIndex(d => d.need > lastFound && d.need <= f); if (k > 0) setTimeout(() => A.toast(`🔨 New decoration unlocked: ${KINDS[k].emoji} ${KINDS[k].name}!`), 2700); if (on) refreshBar(); }
    lastFound = f;
    if (!on || !ghost) return;
    const s = spot();
    ghost.position.set(s.x, s.h, s.z); ghost.rotation.y = s.r;
    if (s.ok !== ghostOk) { ghostOk = s.ok; ghost.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive = new THREE.Color(s.ok ? 0x000000 : 0xaa0000); }); ghost.userData.ring.material.color.set(s.ok ? 0x4caf50 : 0xe2574c); }
    $('#b-place').disabled = !s.ok;
  }
  function reload() { for (const p of placed) A.scene.remove(p.g); placed.length = 0; S().deco = sanitize(S().deco); for (const [k, x, z, r] of S().deco) addPlaced(k, x, z, r); refreshBar(); }
  const colliders = () => placed.filter(p => KINDS[p.k].r).map(p => ({ x: p.x, z: p.z, r: KINDS[p.k].r }));

  window.BUILD = { init, reload, update, toggle, pick, place, remove, spot, sanitize, colliders, KINDS, placed, get on() { return on; }, get sel() { return sel; }, MAX };
})();

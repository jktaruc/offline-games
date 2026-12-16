// Skyfold map: a minimap in the top-right corner (turns with the camera), a full map (M, or tap the minimap) and the
// Windstones: talk to one to travel free to another stone or to Hearthrock. One stands on the Lower Islet, so a player
// who glided out there always has a way back (John, 2026-12-10), and one by the Old Tower.
window.MAP = (() => {
  const W = WORLD, P = PLAYER.P, CAM = CAMERA;
  const M = { open: false, travelFrom: null, base: null, hooks: null, stones: [], t: 0, mini: null, ctx: null };
  const X0 = -100, Z0 = -80, SX = 260, SZ = 150, RES = 4, SEA = '#1b4a54';   // base image: world x right, z down, RES px per metre
  const MINI_R = 55;   // metres from the centre to the minimap's edge
  const PLACES = () => [
    { name: 'Hearthrock', x: W.TOWN.cx, z: W.TOWN.cz + 21 },
    { name: 'Old Tower', x: W.TOWER.x, z: W.TOWER.z - 9 },
    { name: 'Tablerock', x: W.MESA.x, z: W.MESA.z - 14 },
    { name: 'Needle Spire', x: W.SPIRE.x, z: W.SPIRE.z + 13 },
    { name: 'Lower Islet', x: W.ISLANDS[1].cx, z: W.ISLANDS[1].cz + 27 },
    { name: 'Quarry', x: 10, z: -52 },
  ];

  // ---------- the base image, drawn once from the terrain ----------
  function buildBase() {
    const t0 = performance.now(), c = document.createElement('canvas'); c.width = SX * RES; c.height = SZ * RES;
    const x = c.getContext('2d'), img = x.createImageData(c.width, c.height), d = img.data, NONE = W.NONE + 1;
    const T = W.TOWN, plazaR = 10, sst = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const wx = X0 + (i + 0.5) / RES, wz = Z0 + (j + 0.5) / RES, k = (j * c.width + i) * 4;
      const F = W.islandF(wx, wz), inM = (1 - F.f) * F.I.r;   // metres inside the rim: a smooth, anti-aliased coastline
      if (inM <= -0.5 / RES) { d[k + 3] = 0; continue; }
      let h = W.hAt(wx, wz); if (h <= NONE) h = 0;
      let h2 = W.hAt(wx + 0.8, wz + 0.8); if (h2 <= NONE) h2 = h;
      const sl = h - h2, steep = sst((Math.abs(sl) - 0.5) / 0.8);
      // soft mint grass, coral-tan cliffs, warm sand in the plaza; lit from the top-left, higher ground a touch lighter
      let r = 132 + (226 - 132) * steep, g = 200 + (178 - 200) * steep, b = 152 + (150 - 152) * steep;
      const pz = sst((plazaR - Math.hypot(wx - T.cx, wz - T.cz)) / 1.5); r += (244 - r) * pz; g += (228 - g) * pz; b += (192 - b) * pz;
      const lit = Math.max(-26, Math.min(26, sl * 16)) + Math.min(22, Math.max(0, h) * 0.9);
      const rim = 1 - 0.22 * (1 - sst(inM / 1.6));   // a darker lip along the coast
      d[k] = Math.min(255, (r + lit) * rim); d[k + 1] = Math.min(255, (g + lit) * rim); d[k + 2] = Math.min(255, (b + lit * 0.8) * rim);
      d[k + 3] = Math.round(255 * Math.min(1, inM * RES + 0.5));
    }
    x.putImageData(img, 0, 0);
    // faint dashed paths between the main places
    x.save(); x.strokeStyle = '#a5714f99'; x.lineWidth = 1.1 * RES; x.lineCap = 'round'; x.setLineDash([2.2 * RES, 1.8 * RES]);
    for (const P of W.PATHS || []) { x.beginPath(); P.forEach(([px, pz], i) => i ? x.lineTo((px - X0) * RES, (pz - Z0) * RES) : x.moveTo((px - X0) * RES, (pz - Z0) * RES)); x.stroke(); }
    x.restore();
    // the tower, the bridge to Hearthrock
    x.fillStyle = '#7c8296'; x.strokeStyle = '#0b1f2455'; x.lineWidth = RES * 0.5; x.beginPath(); x.arc((W.TOWER.x - X0) * RES, (W.TOWER.z - Z0) * RES, W.TOWER.r1 * RES, 0, 7); x.fill(); x.stroke();
    const br = TOWN.bridge; if (br) { x.lineCap = 'round'; x.strokeStyle = '#a5714f'; x.lineWidth = 1.6 * RES; x.beginPath(); x.moveTo((br.A.x - X0) * RES, (br.A.z - Z0) * RES); x.lineTo((br.B.x - X0) * RES, (br.B.z - Z0) * RES); x.stroke(); }
    M.buildMs = Math.round(performance.now() - t0);
    return c;
  }

  // ---------- markers ----------
  function marks() {
    const out = [];
    for (const p of TOWN.T.npcs) {
      if (p.id === 'waystone') out.push({ x: p.x, z: p.z, k: 'way' });
      else if (p.travel) out.push({ x: p.x, z: p.z, k: 'wind' });
      else if (p.shop) out.push({ x: p.x, z: p.z, k: 'shop' });
    }
    if (window.QUESTS && QUESTS.targets) for (const q of QUESTS.targets()) out.push({ x: q.x, z: q.z, k: 'quest', ch: q.ch, main: q.main });
    return out;
  }
  function icon(x, m, px, py, s) {
    x.save(); x.translate(px, py); x.lineWidth = 2; x.strokeStyle = '#0b1f24';
    if (m.k === 'way') { x.fillStyle = '#8fe6ff'; x.beginPath(); x.moveTo(0, -7 * s); x.lineTo(5 * s, 0); x.lineTo(0, 7 * s); x.lineTo(-5 * s, 0); x.closePath(); x.fill(); x.stroke(); }
    else if (m.k === 'wind') { x.fillStyle = '#2ec4b6'; x.beginPath(); x.arc(0, 0, 5.5 * s, 0, 7); x.fill(); x.stroke(); x.strokeStyle = '#effafa'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 2.6 * s, 0.3, 4.6); x.stroke(); }
    else if (m.k === 'shop') { x.fillStyle = '#ffd166'; x.beginPath(); x.arc(0, 0, 4 * s, 0, 7); x.fill(); x.stroke(); }
    else if (m.k === 'quest') { x.fillStyle = m.main ? '#ffc94d' : '#ff6b6b'; x.beginPath(); x.arc(0, 0, 7 * s, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#0b1f24'; x.font = `900 ${11 * s}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.ch, 0, 0.5); }
    x.restore();
  }
  function arrow(x, px, py, ang, s) {
    x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = '#fff'; x.strokeStyle = '#0b1f24'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, -8 * s); x.lineTo(6 * s, 6 * s); x.lineTo(0, 3 * s); x.lineTo(-6 * s, 6 * s); x.closePath(); x.fill(); x.stroke(); x.restore();
  }

  // ---------- the minimap: centred on you, the camera's forward is up ----------
  function drawMini() {
    const cv = M.mini, x = M.ctx, w = cv.width, R = w / 2, sc = R / MINI_R, c = CAM.yaw;
    x.clearRect(0, 0, w, w); x.save(); x.beginPath(); x.arc(R, R, R - 1, 0, 7); x.clip();
    x.fillStyle = SEA; x.fillRect(0, 0, w, w);   // the cloud sea
    x.translate(R, R); x.rotate(c + Math.PI); x.scale(sc / RES, sc / RES);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(M.base, -(P.pos.x - X0) * RES, -(P.pos.z - Z0) * RES);
    x.restore();
    // world (dx, dz) to minimap pixels
    const fx = Math.sin(c), fz = Math.cos(c), to = (wx, wz) => { const dx = wx - P.pos.x, dz = wz - P.pos.z; return [R + (-fz * dx + fx * dz) * sc, R - (fx * dx + fz * dz) * sc]; };
    const s = w / 150;
    for (const m of marks()) {
      let [px, py] = to(m.x, m.z); const ox = px - R, oy = py - R, d = Math.hypot(ox, oy), lim = R - 9 * s;
      if (d > lim) { if (m.k !== 'quest') continue; px = R + ox / d * lim; py = R + oy / d * lim; }   // a far quest sits on the rim, pointing the way
      icon(x, m, px, py, s * 0.9);
    }
    arrow(x, R, R, c - P.yaw, s);
    x.strokeStyle = '#2ec4b6'; x.lineWidth = 3; x.beginPath(); x.arc(R, R, R - 1.5, 0, 7); x.stroke();
  }

  // ---------- the full map (north up) ----------
  function fullHTML() {
    const tr = M.travelFrom;
    let h = `<button class="bx" data-do="close" aria-label="Close"><i class="ic close"></i></button><h2>${tr ? 'Windstone: where to?' : 'Map'}</h2><div class="mwrap"><canvas id="mapbig"></canvas></div>`;
    if (tr) h += `<div class="mtravel">${M.stones.filter(s => s.id !== tr).map(s => `<button class="${s.id === 'home' ? 'primary' : ''}" data-go="${s.id}">${s.name}</button>`).join('')}</div>`;
    h += `<p class="mkey"><i class="k-me"></i>You <i class="k-way"></i>Waystone <i class="k-wind"></i>Windstone <i class="k-shop"></i>Shop <i class="k-q"></i>Quest</p>`;
    return h;
  }
  function drawFull() {
    const cv = document.getElementById('mapbig'); if (!cv) return;
    const box = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const sc = Math.min(box.width / SX, box.height / SZ), w = SX * sc, h = SZ * sc;
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr;
    const x = cv.getContext('2d'); x.scale(dpr, dpr); x.fillStyle = SEA; x.fillRect(0, 0, w, h);
    { x.save(); x.strokeStyle = '#c9a35a22'; x.lineWidth = 1; const g = w / 13; for (let i = 1; i < 13; i++) { x.beginPath(); x.moveTo(i * g, 0); x.lineTo(i * g, h); x.stroke(); } for (let j = 1; j * g < h; j++) { x.beginPath(); x.moveTo(0, j * g); x.lineTo(w, j * g); x.stroke(); }
      const vg = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#0a1d2299'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
      const cx = w - 44, cy = h - 44; x.translate(cx, cy); x.strokeStyle = '#c9a35a'; x.fillStyle = '#c9a35a'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(0, -30); x.lineTo(5, 0); x.lineTo(0, 30); x.lineTo(-5, 0); x.closePath(); x.fill(); x.fillStyle = '#ff6b6b'; x.beginPath(); x.moveTo(0, -30); x.lineTo(5, -6); x.lineTo(-5, -6); x.closePath(); x.fill();
      x.fillStyle = '#c9a35a'; x.font = '700 12px Cinzel, serif'; x.textAlign = 'center'; x.fillText('N', 0, -35); x.restore(); }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.save(); x.shadowColor = '#0a1d22aa'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.drawImage(M.base, 0, 0, w, h); x.restore();   // islands float over the sea
    const to = (wx, wz) => [(wx - X0) * sc, (wz - Z0) * sc], s = Math.max(0.8, Math.min(1.6, w / 700));
    x.font = `700 ${Math.round(13 * s)}px Cinzel, Georgia, serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#0a1d22f0'; x.fillStyle = '#f6e7b8';
    for (const p of PLACES()) { let [px, py] = to(p.x, p.z); const hw = x.measureText(p.name).width / 2 + 4; px = Math.max(hw, Math.min(w - hw, px)); py = Math.max(16 * s, Math.min(h - 6, py)); x.strokeText(p.name, px, py); x.fillText(p.name, px, py); }
    for (const m of marks()) { const [px, py] = to(m.x, m.z); icon(x, m, px, py, s); }
    const [px, py] = to(P.pos.x, P.pos.z); arrow(x, px, py, Math.PI - P.yaw, s * 1.2);
  }
  function el() { return document.getElementById('fullmap'); }
  function openMap(from) {
    if (M.open || P.dead) return;
    M.travelFrom = from || null; M.open = true;
    const d = el(); d.firstChild.innerHTML = fullHTML(); d.hidden = false; M.hooks.open();
    requestAnimationFrame(drawFull);
  }
  function closeMap() { if (!M.open) return; M.open = false; el().hidden = true; M.hooks.close(); }
  function travel(id) {
    const s = M.stones.find(q => q.id === id); if (!s) return;
    const S = COMBAT.S;
    if (COMBAT.mobs.some(m => m.alive && m.aggro)) { HUD.popup('Not now', 'Finish the fight first'); AUDIO.play('deny'); return; }
    closeMap();
    S.sit = false; P.sit = false; S.lock = null; S.auto = false;
    PLAYER.place(s.x, s.z, s.yaw); P.respawn = -0.5; P.fade = 1; CAM.set(s.yaw, 0.25);
    AUDIO.play('warp'); BLOG.add('rare', `Rode the wind to ${s.name}`); M.hooks.save();
  }

  // ---------- Windstones ----------
  function flatNear(x, z) {   // a flat, open spot close to (x, z)
    for (let r = 0; r < 14; r += 1) for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = W.hAt(px, pz); if (h <= W.NONE + 1) continue;
      let ok = true; for (const [ex, ez] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (Math.abs(W.hAt(px + ex, pz + ez) - h) > 0.35) ok = false;
      if (ok && W.query(px, h + 1, pz, 0.8).d > 0.8) return { x: px, z: pz, y: h };
    }
    return { x, z, y: W.hAt(x, z) };
  }
  function stoneModel(scene, s) {
    const g = new THREE.Group(); g.position.set(s.x, s.y, s.z);
    const stone = W.toon(0xcfc6b8), glow = new THREE.MeshBasicMaterial({ color: 0x7ff0e0 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.22, 16), stone); base.position.y = 0.1; g.add(base);
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.7, 6), stone); pil.position.y = 1.0; g.add(pil);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), glow); gem.position.y = 2.15; gem.scale.set(0.8, 1.3, 0.8); g.add(gem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 24), glow); ring.position.y = 2.15; ring.rotation.x = Math.PI / 2; g.add(ring);
    scene.add(g); s.gem = gem; s.ring = ring;
    W.cols.push({ t: 'cyl', x: s.x, z: s.z, r: 0.34, y0: s.y - 1, y1: s.y + 1.9, kind: 'stone', noClimb: true, noStand: true });
  }
  function init(scene, hooks) {
    M.hooks = hooks;
    const twr = W.TOWER, isl = W.ISLANDS[1];
    const a = flatNear(twr.x - 6, twr.z + 9), b = flatNear(isl.cx - 12, isl.cz + 2);
    M.stones = [
      { id: 'home', name: 'Hearthrock', x: W.WAKE.x, z: W.WAKE.z, yaw: W.WAKE.yaw },
      { id: 'tower', name: 'Old Tower Windstone', x: a.x, z: a.z, y: a.y, yaw: Math.atan2(twr.x - a.x, twr.z - a.z), model: true },
      { id: 'islet', name: 'Lower Islet Windstone', x: b.x, z: b.z, y: b.y, yaw: Math.atan2(-1, 0), model: true },
    ];
    const tags = document.getElementById('npctags');
    for (const s of M.stones) if (s.model) {
      stoneModel(scene, s);
      const p = { id: 'wind_' + s.id, name: 'Windstone', role: 'Travel', x: s.x, z: s.z, y: s.y, noBody: true, reach: 2.4, travel: s.id };
      const d = document.createElement('div'); d.innerHTML = `${p.name}<small>${p.role}</small>`; tags.appendChild(d); p.tag = d;
      TOWN.T.npcs.push(p);
    }
    // the minimap and full map elements
    const mini = M.mini = document.createElement('canvas'); mini.id = 'minimap'; mini.title = 'Map (M)';
    document.getElementById('hud').appendChild(mini); M.ctx = mini.getContext('2d');
    mini.addEventListener('click', () => openMap());
    mini.addEventListener('touchend', e => { e.preventDefault(); openMap(); });
    const d = document.createElement('div'); d.id = 'fullmap'; d.className = 'screen'; d.hidden = true; d.innerHTML = '<div class="panel"></div>'; document.body.appendChild(d);
    d.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; AUDIO.play('click'); if (t.dataset.go) travel(t.dataset.go); else if (t.dataset.do === 'close') closeMap(); });
    addEventListener('resize', () => { if (M.open) drawFull(); });
    M.base = buildBase();
  }
  function animate(dt, t) {
    for (const s of M.stones) if (s.gem) { s.gem.rotation.y = t * 1.4; s.gem.position.y = 2.15 + Math.sin(t * 2) * 0.08; s.ring.rotation.z = t * 0.8; }
    if (!M.mini || M.open) return;
    if ((M.t -= dt) > 0) return; M.t = 1 / 20;
    // redraw only when you moved, the camera turned, or once a second (monsters and quests move)
    const key = `${(P.pos.x * 4) | 0},${(P.pos.z * 4) | 0},${(CAM.yaw * 60) | 0},${(P.yaw * 30) | 0}`; M.slow = (M.slow || 0) + 1 / 20;
    if (key === M.key && M.slow < 1) return; M.key = key; M.slow = 0;
    if (document.getElementById('hud').hidden) return;
    const px = Math.round(M.mini.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!px) return;
    if (M.mini.width !== px) M.mini.width = M.mini.height = px;
    drawMini();
  }
  return { M, init, animate, open: openMap, close: closeMap, travel, isOpen: () => M.open, stones: () => M.stones };
})();

// Skyfold monsters, species 2-6: Spitbud (ranged), Scampit (fast pack), Cragback (tanky slam), Gustwing (flying diver),
// Grumblethorn (area mini-boss). Each species is data (stats, drops, zones) plus its own build / step / anim functions.
// combat.js hooks in with `m.T`: a type with step/anim (these five) runs its own AI and animation; Mossbun, Puffcap and Pebblit keep combat.js's.
// Same type table as combat.js MOBS (m.T): glints [min,max], drops [[item, chance]], def (damage cut 50/(50+def)). Items and cards are added to LOOT.ITEMS below.
window.MONSTERS = (() => {
  const W = WORLD, PL = PLAYER, P = PL.P;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrap = a => { a %= Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return a; };
  const D = {};

  // ---------- loot for these species (added to the loot.js table; ids saved in the bag, so they must stay stable) ----------
  const NI = {
    sap: { name: 'Sticky Sap', kind: 'mat', col: '#d6b8ff', glyph: 's', value: 5, desc: 'Gooey sap from a Spitbud.' },
    seedpod: { name: 'Seed Pod', kind: 'mat', col: '#8f6bd8', glyph: 'o', value: 8, desc: 'A purple pod that still rattles.' },
    fur: { name: 'Scamp Fur', kind: 'mat', col: '#4fc3b5', glyph: 'f', value: 4, desc: 'Soft teal fur from a Scampit.' },
    fang: { name: 'Sharp Fang', kind: 'mat', col: '#fff0c8', glyph: 'v', value: 7, desc: 'A tiny, very sharp fang.' },
    stone: { name: 'Mossy Stone', kind: 'mat', col: '#9a93a8', glyph: 'o', value: 10, desc: 'A heavy stone with moss on it.' },
    cragshell: { name: 'Crag Shell', kind: 'mat', col: '#7b7490', glyph: 'O', value: 25, desc: 'A plate off a Cragback shell.' },
    feather: { name: 'Soft Feather', kind: 'mat', col: '#f6efe0', glyph: 'f', value: 6, desc: 'A feather from a Gustwing.' },
    winddown: { name: 'Wind Down', kind: 'mat', col: '#6fb8f0', glyph: 'w', value: 12, desc: 'Light blue down that floats a little.' },
    thornheart: { name: 'Thorn Heart', kind: 'mat', col: '#c9a56a', glyph: 'h', value: 80, desc: 'The warm core of a Grumblethorn.' },
    bark: { name: 'Ancient Bark', kind: 'mat', col: '#8d6b4a', glyph: 'b', value: 30, desc: 'Very old bark with thorns in it.' },
    c_spitbud: { name: 'Spitbud Card', kind: 'card', col: '#8f6bd8', glyph: 'C', regen: 1, spRegen: 1, desc: 'Slot into gear: HP regen +1/s, SP regen +1/s.' },
    c_scampit: { name: 'Scampit Card', kind: 'card', col: '#4fc3b5', glyph: 'C', spRegen: 2, aspd: 0.03, dodge: 0.04, desc: 'SP regen +2/s, attack speed +3 %, dodge +4 %.' },
    c_cragback: { name: 'Cragback Card', kind: 'card', col: '#7b7490', glyph: 'C', def: 14, desc: 'Slot into gear: Defense +14.' },
    c_gustwing: { name: 'Gustwing Card', kind: 'card', col: '#6fb8f0', glyph: 'C', spPct: 0.2, hit: 0.06, desc: 'Slot into gear: Max SP +20 %, hit +6 %.' },
    c_grumblethorn: { name: 'Grumblethorn Card', kind: 'card', col: '#c9a56a', glyph: 'C', atk: 14, crit: 0.05, critDmg: 0.2, desc: 'Attack +14, critical +5 %, crit damage +20 %.' },
  };
  for (const k in NI) { NI[k].id = k; LOOT.ITEMS[k] = NI[k]; }
  let C, scene, lite;
  const projs = [], lobs = [], lines = [], rings = [], packs = {};
  let clock = 0;

  // ---------- small kit ----------
  const T = c => LOOK.rim(W.toon(c), 0.26);   // rim light (look.js) so monsters read against the grass
  const TD = (c, k, sc = 2.5, str = 1) => window.DETAIL ? DETAIL.apply(T(c), k, { mode: 'obj', scale: sc, str, ao: 0.32 }) : T(c);   // surface detail that sticks to the body (shared/detail.js)
  let OL; const ol = () => OL || (OL = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide }));
  function add(g, m, p, x = 0, y = 0, z = 0, o = 0) {
    const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = !lite; p.add(k);
    if (o) { const h = new THREE.Mesh(g, ol()); h.scale.setScalar(o); k.add(h); } return k;
  }
  const ink = () => new THREE.MeshBasicMaterial({ color: 0x2c2340 });
  function face(parent, x, y, z, gap, size = 0.07) {   // two eyes with glints + angry brows (shown when aggro); returns {eyes, brows}
    const eyeM = ink(), gl = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyes = [-1, 1].map(s => { const e = add(new THREE.SphereGeometry(size, 10, 8), eyeM, parent, gap * s, y, z); e.scale.set(0.8, 1.15, 0.5); add(new THREE.SphereGeometry(size * 0.3, 6, 4), gl, e, 0.02 * s, 0.03, 0.05); return e; });
    const brows = [-1, 1].map(s => { const k = add(new THREE.BoxGeometry(size * 2, 0.03, 0.02), eyeM, parent, gap * s, y + size * 1.6, z + 0.01); k.rotation.z = 0.45 * s; k.visible = false; return k; });
    return { eyes, brows };
  }
  const shadowTex = () => W.softTex('rgba(44,35,64,0.5)', 'rgba(44,35,64,0)');
  function shadowBlob(root, r) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    s.rotation.x = -Math.PI / 2; s.position.y = 0.03; root.add(s); return s;
  }
  // world-space telegraphs: a ring (centre + radius) and a line (start, yaw, length, width)
  function mkRing(col) { const r = FX.ringMesh(col, 0); r.userData.hold = true; rings.push(r); return r; }
  function mkLine(col) {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 0.5);
    const mt = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 });
    const mesh = new THREE.Mesh(geo, mt); mesh.renderOrder = 4; g.add(mesh); g.visible = false; scene.add(g); g.userData.mt = mt; lines.push(g); return g;
  }
  const ringAt = (r, x, y, z, rad, op) => { r.visible = op > 0; if (op > 0) { r.position.set(x, y + 0.08, z); r.scale.set(rad, rad, 1); r.material.opacity = op; } };
  const lineAt = (l, x, y, z, yaw, len, wid, op) => { l.visible = op > 0; if (op > 0) { l.position.set(x, y + 0.1, z); l.rotation.y = yaw; l.scale.set(wid, 1, len); l.userData.mt.opacity = op; } };

  // ---------- shared behaviour ----------
  function base(m, dt) {
    const d = m.T;
    m.px = m.x; m.py = m.y; m.pz = m.z;
    m.poise = Math.max(0, (m.poise || 0) - 12 * dt); m.t -= dt; m.cd -= dt; m.flash = Math.max(0, m.flash - dt * 5); m.dmgT -= dt;
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, dist = Math.hypot(dx, dz), dy = P.pos.y - m.y, homeD = Math.hypot(m.x - m.home.x, m.z - m.home.z);
    const see = !P.dead && !C.S.off && C.wantsFight(m) && dist < d.sight && Math.abs(dy) < (d.fly ? 14 : 4) && (d.fly || P.state !== 'glide');
    return { dx, dz, dist, dy, homeD, see };
  }
  const faceTo = (m, x, z, rate, dt) => C.faceTo(m, x, z, rate, dt);
  function walk(m, yaw, speed, dt) {   // a hop-walk step along a heading
    m.hop += dt * Math.abs(speed) * 2.4; m.moving = true;
    return (C.steer || ((mm, y, sp) => C.moveMob(mm, Math.sin(y) * sp * dt, Math.cos(y) * sp * dt)))(m, yaw, speed, dt);   // goes around obstacles (combat.js steer)
  }
  function notice(m, t = 0.55) { m.aggro = true; m.st = 'notice'; m.t = t; m.vy = 3; m.air = !m.T.fly; C.emit('mobNotice', { m }); }
  // idle / wander / return / stagger are the same for most species; returns true when it handled the state
  function calm(m, b, dt, back = 'fight') {
    const d = m.T;
    switch (m.st) {
      case 'idle': if (m.t <= 0) { const a = Math.random() * 6.28, r = rnd(1.5, 5); m.wx = m.home.x + Math.cos(a) * r; m.wz = m.home.z + Math.sin(a) * r; m.st = 'wander'; m.t = 4; } return true;
      case 'wander': faceTo(m, m.wx, m.wz, 4, dt); walk(m, m.yaw, d.wander, dt); if (Math.hypot(m.wx - m.x, m.wz - m.z) < 0.5 || m.t <= 0) { m.st = 'idle'; m.t = rnd(1, 3); } return true;
      case 'return': faceTo(m, m.home.x, m.home.z, 6, dt); walk(m, m.yaw, 3.6, dt); m.hp = Math.min(m.maxHp, m.hp + d.hp * 0.1 * dt); m.armor = false; if (b.homeD < 1) { m.st = 'idle'; m.t = 1; m.hp = m.maxHp; } return true;
      case 'stagger': if (m.t <= 0) m.st = back; return true;
      case 'notice': faceTo(m, P.pos.x, P.pos.z, 8, dt); if (m.t <= 0) { m.st = back; m.cd = 0.5; } return true;
    }
    return false;
  }
  function leash(m, b, far) { if (P.dead || C.S.off || b.dist > far || b.homeD > m.T.leash) { m.st = 'return'; m.aggro = false; m.armor = false; return true; } return false; }
  // knockback, keep apart from other monsters and the player, ground follow
  function settle(m, dt) {
    const d = m.T;
    if (Math.abs(m.kx) + Math.abs(m.kz) > 0.05) { if (d.fly) { m.x += m.kx * dt; m.z += m.kz * dt; } else C.moveMob(m, m.kx * dt, m.kz * dt); const k = Math.exp(-dt * 7); m.kx *= k; m.kz *= k; }
    if (!d.fly) for (const o of C.mobs) if (o !== m && o.alive && !o.T.fly) { const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez), s = (d.r + o.T.r) * 1.05; if (e < s && e > 1e-3) C.moveMob(m, ex / e * (s - e) * 0.5, ez / e * (s - e) * 0.5); }
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, dist = Math.hypot(dx, dz), dy = P.pos.y - m.y;
    if (!d.fly && dist < d.r + 0.4 && dist > 1e-3 && Math.abs(dy) < 1.5 && m.st !== 'lunge') C.moveMob(m, -dx / dist * (d.r + 0.4 - dist), -dz / dist * (d.r + 0.4 - dist));
    if (d.fly) return;
    const gy = W.groundAt(m.x, m.z, m.y + 0.9).y;
    if (m.air) { m.vy -= 22 * dt; m.y += m.vy * dt; if (m.y <= gy && m.vy < 0) { m.y = gy; m.air = false; m.vy = 0; } }
    else if (gy > W.NONE) m.y += (gy - m.y) * Math.min(1, dt * 20);
  }
  const groundY = (x, z, y) => { const g = W.groundAt(x, z, y + 1.2).y; return g > W.NONE ? g : y; };

  // ---------- projectiles (seeds and thorns) ----------
  function shoot(m, x, y, z, vx, vy, vz, mul, kind) {
    let p = projs.find(q => !q.on);
    if (!p) return;
    const col = kind === 'thorn' ? 0x7a5a3a : 0xc86bff;
    if (p.kind !== kind) { p.kind = kind; p.mesh.material.color.set(col); p.glow.material.color.set(kind === 'thorn' ? 0xffd08a : 0xff8be0); }
    Object.assign(p, { on: true, x, y, z, vx, vy, vz, mul, life: 2.6, owner: m, g: kind === 'thorn' ? 2 : 5 });
    p.mesh.visible = true; p.mesh.scale.setScalar(kind === 'thorn' ? 1 : 1); p.mesh.position.set(x, y, z);
  }
  function tickProjs(dt) {
    for (const p of projs) {
      if (!p.on) continue;
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y += dt * 9; p.mesh.rotation.x += dt * 6;
      const ground = W.groundAt(p.x, p.z, p.y + 0.6).y, wall = W.query(p.x, p.y, p.z, 0.2).col;
      if (!P.dead && !C.S.off) {
        const dx = P.pos.x - p.x, dz = P.pos.z - p.z, dy = P.pos.y + 0.9 - p.y;
        if (Math.hypot(dx, dz) < 0.75 && Math.abs(dy) < 1.1) {
          p.on = false; p.mesh.visible = false; C.hitPlayer({ x: p.x - p.vx * 0.1, z: p.z - p.vz * 0.1, y: p.y, T: p.owner.T }, p.mul, 5);
          C.emit('mobLand', { m: { x: p.x, y: p.y - 0.4, z: p.z } }); continue;
        }
      }
      if (p.life <= 0 || p.y < ground + 0.1 || wall) { p.on = false; p.mesh.visible = false; if (p.life > 0) C.emit('mobLand', { m: { x: p.x, y: Math.max(ground, p.y), z: p.z } }); }
    }
  }
  // lobbed shots: a purple ring marks where it lands; it hits an area there after a fixed flight time
  function lob(m, tx, tz, ty, T) {
    const p = lobs.find(q => !q.on); if (!p) return;
    Object.assign(p, { on: true, t: 0, T, x0: m.x + Math.sin(m.yaw) * 0.6, y0: m.y + 1.1, z0: m.z + Math.cos(m.yaw) * 0.6, tx, ty, tz, owner: m, H: 2.2 + Math.hypot(tx - m.x, tz - m.z) * 0.14 });
    p.mesh.visible = true;
  }
  function tickLobs(dt) {
    for (const p of lobs) {
      if (!p.on) continue;
      p.t += dt; const k = Math.min(1, p.t / p.T);
      p.mesh.position.set(p.x0 + (p.tx - p.x0) * k, p.y0 + (p.ty - p.y0) * k + 4 * p.H * k * (1 - k), p.z0 + (p.tz - p.z0) * k); p.mesh.rotation.y += dt * 8;
      ringAt(p.ring, p.tx, p.ty, p.tz, 1.8, 0.12 + 0.55 * k);
      if (k >= 1) {
        p.on = false; p.mesh.visible = false; p.ring.visible = false;
        if (!P.dead && !C.S.off && Math.hypot(P.pos.x - p.tx, P.pos.z - p.tz) < 1.9 && P.pos.y - p.ty < 1.3) C.hitPlayer({ x: p.tx, z: p.tz, y: p.ty, T: p.owner.T }, 1, 6);
        C.emit('mobSlam', { m: { x: p.tx, y: p.ty, z: p.tz }, r: 1.6 });
      }
    }
  }
  function initProjs() {
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xc86bff })); mesh.visible = false; scene.add(mesh);
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8be0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })));
      lobs.push({ mesh, ring: mkRing(0xc86bff), on: false });
    }
    const geo = new THREE.IcosahedronGeometry(0.2, 0);
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xc86bff })); mesh.visible = false; scene.add(mesh);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8be0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
      mesh.add(glow); projs.push({ mesh, glow, on: false, kind: 'seed' });
    }
  }

  // render helpers
  const tmpC = new THREE.Color(), RED = new THREE.Color(0xff5a4f), WHITE = new THREE.Color(0xffffff);
  function paint(m, red) {
    for (const mt of m.mats) { mt.emissive = mt.emissive || new THREE.Color(); tmpC.setRGB(0, 0, 0).lerp(RED, red).lerp(WHITE, m.flash * 0.9); mt.emissive.copy(tmpC); }
  }
  function place(m, dt, alpha) {
    const a = m.px === undefined || Math.hypot(m.x - m.px, m.z - m.pz) > 3 ? 1 : alpha;
    m.root.position.set(m.px + (m.x - m.px) * a, m.py + (m.y - m.py) * a, m.pz + (m.z - m.pz) * a);
    m.ry = m.ry === undefined ? m.yaw : m.ry + wrap(m.yaw - m.ry) * (1 - Math.exp(-dt * 18)); m.root.rotation.y = m.ry;
  }
  const spring = (m, target, dt) => { m.sqv += ((target - m.squash) * 240 - m.sqv * 14) * dt; m.squash += m.sqv * dt; return Math.max(0.5, Math.min(1.5, m.squash)); };
  const ease = (cur, tgt, dt, k) => (cur || 0) + (tgt - (cur || 0)) * (1 - Math.exp(-dt * k));
  const blink = (t, m) => (t * 0.7 + m.id * 0.37) % 3 < 0.07;
  const hideTele = m => { m.tl && m.tl.forEach(o => { o.visible = false; }); };

  // =====================================================================================================
  // Spitbud: a purple pod on root legs. Keeps its distance and spits slow seeds (a purple line shows the aim).
  // =====================================================================================================
  D.spitbud = {
    res: { slash: 1.15, wind: 1, impact: 1 }, flat: 0, id: 'spitbud', name: 'Spitbud', lv: 5, hp: 160, atk: 16, r: 0.6, sight: 14, wander: 1, exp: 30, jexp: 22, respawn: 30, leash: 28, poise: 50,
    def: 3, glints: [6, 14], drops: [['sap', 0.5], ['seedpod', 0.2], ['red', 0.12], ['blue', 0.12], ['twigstaff', 0.012], ['weaverrobe', 0.012], ['dewdrop', 0.01], ['charm', 0.01], ['c_spitbud', 0.0035]],
    zones: [{ cx: -2, cz: 40, R: 16, n: 3 }],
    build(m) {
      const root = m.root, sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
      const skin = TD(0x8f6bd8, 'bumpy', 1.6, 0.9), pale = TD(0xd6b8ff, 'plaster', 2.5, 0.8), dark = TD(0x5d3fa8, 'bumpy', 3), pink = T(0xff8bc8), leaf = T(0x7fd05a), mouthM = new THREE.MeshBasicMaterial({ color: 0x3a1450 });
      const b = add(new THREE.SphereGeometry(0.55, 20, 14), skin, body, 0, 0.62, 0, 1.06); b.scale.set(1, 0.95, 1);
      add(new THREE.SphereGeometry(0.34, 14, 10), pale, body, 0, 0.5, 0.3).scale.set(1, 0.9, 0.6);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; const f = add(new THREE.SphereGeometry(0.15, 8, 6), dark, sq, Math.cos(a) * 0.38, 0.1, Math.sin(a) * 0.38, 1.1); f.scale.set(1, 0.7, 1.4); }
      const mouth = new THREE.Group(); mouth.position.set(0, 0.7, 0.5); body.add(mouth);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), mouthM); hole.position.z = 0.04; mouth.add(hole);
      const petals = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, p = add(new THREE.SphereGeometry(0.1, 8, 6), pink, mouth, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.02); p.scale.set(1.2, 0.7, 0.6); p.rotation.z = a; petals.push(p); }
      const lg = new THREE.ConeGeometry(0.1, 0.5, 6); const crest = [-1, 0, 1].map(s => { const k = add(lg, leaf, body, s * 0.2, 1.12, -0.05, 1.08); k.rotation.z = -s * 0.5; return k; });
      const fc = face(body, 0, 0.98, 0.42, 0.16, 0.06);
      m.mouth = mouth; m.crest = crest; m.eyes = fc.eyes; m.brows = fc.brows; m.sq = sq; m.body = body; m.mats = [skin, pale, dark, pink];
      m.shadow = shadowBlob(root, 0.7); m.tl = [];
    },
    reset(m) { m.sd = Math.random() < 0.5 ? 1 : -1; m.aim = 0; m.dash = 0; m.dcd = 0; },
    takeMul: null,
    step(m, dt) {
      const d = m.T, b = base(m, dt); m.moving = false; m.dcd = (m.dcd || 0) - dt;
      if (!m.aggro && b.see && (m.st === 'idle' || m.st === 'wander')) notice(m);
      if (!calm(m, b, dt)) switch (m.st) {
        case 'fight': {
          if (leash(m, b, 22)) break;
          faceTo(m, P.pos.x, P.pos.z, 6, dt);
          const toP = Math.atan2(b.dx, b.dz);
          if (m.dash > 0) { m.dash -= dt; walk(m, m.dashYaw, 8, dt); }                                   // quick hop away when you get close
          else if (b.dist < 4.5 && m.dcd <= 0) { m.dash = 0.4; m.dcd = 2.6; m.dashYaw = toP + Math.PI + m.sd * 0.9; m.sd = -m.sd; m.vy = 3.5; m.air = true; C.emit('mobLand', { m }); }
          else if (b.dist < 7) walk(m, toP + Math.PI, 2.6, dt);
          else if (b.dist > 12.5) walk(m, toP, 2.3, dt);
          else walk(m, toP + m.sd * Math.PI / 2, 1, dt);
          if (Math.random() < dt * 0.25) m.sd = -m.sd;
          if (m.cd <= 0 && m.dash <= 0 && b.dist < 15 && b.dist > 3.5 && Math.abs(b.dy) < 5) { m.st = 'wind'; m.t = 0.85; m.locked = false; C.emit('mobWind', { m }); }
          break;
        }
        case 'wind':
          if (m.t > 0.3) { faceTo(m, P.pos.x, P.pos.z, 3, dt); m.tx = P.pos.x; m.tz = P.pos.z; m.ty = groundY(P.pos.x, P.pos.z, P.pos.y); }
          if (m.t <= 0) {
            const n = m.hp < m.maxHp * 0.5 ? 3 : 1, px = Math.cos(m.yaw), pz = -Math.sin(m.yaw);
            for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 2.6; lob(m, m.tx + px * o, m.tz + pz * o, m.ty, 1.1 + Math.abs(i - 1) * 0.12); }
            C.emit('mobLunge', { m }); m.st = 'recoil'; m.t = 0.7; m.cd = rnd(1.8, 2.6);
          }
          break;
        case 'recoil': if (m.t <= 0) m.st = 'fight'; break;
      }
      settle(m, dt);
    },
    anim(m, dt, t, alpha) {
      place(m, dt, alpha); hideTele(m);
      const wind = m.st === 'wind' ? 1 - m.t / 0.85 : 0;
      let target = 1 + Math.sin(t * 2.2 + m.id) * 0.03 + (m.moving ? Math.abs(Math.sin(m.hop)) * 0.07 : 0);
      if (wind) target = 0.8 + wind * 0.22; if (m.st === 'recoil') target = 0.78;
      const s = spring(m, target, dt); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      m.mouth.scale.setScalar(ease(m.mouth.scale.x, wind ? 1.5 : m.st === 'recoil' ? 0.7 : 1, dt, 20));
      m.crest.forEach((c, i) => { c.rotation.x = Math.sin(t * 3 + i + m.hop) * 0.15 + (wind ? -0.4 : 0); });
      m.brows.forEach(k => { k.visible = m.aggro; }); const bl = blink(t, m); m.eyes.forEach(e => { e.scale.y = bl ? 0.2 : 1.15; });
      m.body.rotation.x = ease(m.body.rotation.x, m.st === 'recoil' ? -0.35 : wind ? 0.2 : 0, dt, 14);
      paint(m, wind ? 0.15 + 0.35 * Math.abs(Math.sin(t * (8 + wind * 20))) * wind : 0);
    },
  };

  // =====================================================================================================
  // Scampit: a small, fast teal scamp that hunts in packs. Circles you, then two at a time pounce.
  // =====================================================================================================
  D.scampit = {
    res: { slash: 1.25, wind: 1, impact: 1.3 }, eva: 0.2, flat: 0, id: 'scampit', name: 'Scampit', lv: 4, hp: 80, atk: 10, r: 0.42, sight: 11, wander: 1.6, chase: 5.2, exp: 14, jexp: 11, respawn: 22, leash: 26, poise: 30,
    def: 0, glints: [3, 8], drops: [['fur', 0.55], ['fang', 0.15], ['red', 0.1], ['reedbow', 0.015], ['leafquiver', 0.012], ['c_scampit', 0.003]],
    zones: [{ cx: 10, cz: -45, R: 11, n: 4, pack: true }], packAggro: true,   // hit one and the whole pack comes
    build(m) {
      const root = m.root, sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
      const skin = TD(0x4fc3b5, 'weave', 1.5, 1.1), belly = TD(0xfff0c8, 'plaster', 2.5, 0.8), dark = TD(0x2f8f86, 'weave', 1.5), tip = T(0xffb347);
      const b = add(new THREE.SphereGeometry(0.34, 16, 12), skin, body, 0, 0.4, 0, 1.08); b.scale.set(0.9, 0.85, 1.3);
      add(new THREE.SphereGeometry(0.22, 12, 8), belly, body, 0, 0.3, 0.12).scale.set(1, 0.8, 1.2);
      const head = new THREE.Group(); head.position.set(0, 0.55, 0.38); body.add(head);
      add(new THREE.SphereGeometry(0.24, 14, 10), skin, head, 0, 0, 0, 1.08);
      add(new THREE.SphereGeometry(0.1, 10, 8), belly, head, 0, -0.06, 0.2).scale.set(1.2, 0.8, 1);
      add(new THREE.SphereGeometry(0.05, 8, 6), ink(), head, 0, -0.03, 0.29);
      const eg = new THREE.ConeGeometry(0.12, 0.38, 5);
      const ears = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.14 * s, 0.17, -0.02); head.add(g); const e = add(eg, skin, g, 0, 0.16, 0, 1.1); g.rotation.z = -0.3 * s; add(new THREE.ConeGeometry(0.06, 0.2, 4), tip, g, 0, 0.12, 0.04); return g; });
      const fc = face(head, 0, 0.04, 0.2, 0.11, 0.05);
      const tail = new THREE.Group(); tail.position.set(0, 0.45, -0.4); body.add(tail);
      const segs = []; let par = tail; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.z = -0.14; par.add(g); add(new THREE.SphereGeometry(0.1 - i * 0.015, 8, 6), i === 3 ? tip : skin, g, 0, 0, -0.04, 1.1); segs.push(g); par = g; }
      const legs = [[-1, 0.18], [1, 0.18], [-1, -0.2], [1, -0.2]].map(([s, z]) => add(new THREE.SphereGeometry(0.1, 8, 6), dark, sq, 0.18 * s, 0.1, z, 1.1));
      m.head = head; m.ears = ears; m.tail = segs; m.legs = legs; m.eyes = fc.eyes; m.brows = fc.brows; m.sq = sq; m.body = body; m.mats = [skin, belly, dark, tip];
      m.ring = mkRing(0xff9f3a); m.tl = [m.ring]; m.shadow = shadowBlob(root, 0.45);
    },
    reset(m) { m.sd = Math.random() < 0.5 ? 1 : -1; m.cd = rnd(0.6, 2); },
    step(m, dt) {
      const d = m.T, b = base(m, dt); m.moving = false;
      if (!m.aggro && b.see && (m.st === 'idle' || m.st === 'wander')) {
        notice(m, 0.4);
        for (const o of C.mobs) if (o !== m && o.alive && o.T.id === d.id && o.pack === m.pack && !o.aggro && Math.hypot(o.x - m.x, o.z - m.z) < 16) notice(o, 0.4 + Math.random() * 0.25);
      }
      if (!calm(m, b, dt, 'circle')) switch (m.st) {
        case 'circle': {   // each member takes its own spot around you; one pounces at a time, from wherever it is
          if (leash(m, b, 20)) break;
          faceTo(m, P.pos.x, P.pos.z, 9, dt);
          const pk = C.mobs.filter(o => o.alive && o.T.id === d.id && o.pack === m.pack && o.aggro), i = Math.max(0, pk.indexOf(m)), n = Math.max(1, pk.length);
          const ang = clock * 0.55 + i * Math.PI * 2 / n, tx = P.pos.x + Math.sin(ang) * 3.8, tz = P.pos.z + Math.cos(ang) * 3.8, ex = tx - m.x, ez = tz - m.z, el = Math.hypot(ex, ez);
          if (el > 0.5) walk(m, Math.atan2(ex, ez), Math.min(d.chase * 1.25, 2 + el * 2.2), dt);
          const pack = packs[m.pack] || (packs[m.pack] = { next: 0 });
          if (m.cd <= 0 && clock >= pack.next && b.dist < 5.8 && Math.abs(b.dy) < 1.8) { m.st = 'wind'; m.t = 0.36; pack.next = clock + rnd(0.8, 1.5); C.emit('mobWind', { m }); }
          break;
        }
        case 'wind': faceTo(m, P.pos.x, P.pos.z, 10, dt); if (m.t <= 0) { m.st = 'lunge'; m.t = 0.3; m.hitDone = false; m.vy = 3.2; m.air = true; C.emit('mobLunge', { m }); } break;
        case 'lunge': {
          const sp = 17 * (0.5 + 0.5 * m.t / 0.3); if (!C.moveMob(m, Math.sin(m.yaw) * sp * dt, Math.cos(m.yaw) * sp * dt)) m.t = Math.min(m.t, 0.05);
          if (!m.hitDone && b.dist < d.r + 0.6 && b.dy > -1 && b.dy < 1.4) { m.hitDone = true; C.hitPlayer(m); }
          if (m.t <= 0) { m.st = 'recover'; m.t = 0.7; m.cd = rnd(2.2, 3.4); C.emit('mobLand', { m }); }
          break;
        }
        case 'recover': walk(m, Math.atan2(b.dx, b.dz) + Math.PI + m.id, 4.2, dt); faceTo(m, P.pos.x, P.pos.z, 6, dt); if (m.t <= 0) m.st = 'circle'; break;
      }
      settle(m, dt);
    },
    anim(m, dt, t, alpha) {
      place(m, dt, alpha); hideTele(m);
      const wind = m.st === 'wind' ? 1 - m.t / 0.38 : 0, run = m.moving ? 1 : 0, ph = m.hop * 1.6;
      let target = 1 + Math.sin(t * 5 + m.id) * 0.02; if (wind) target = 0.7; if (m.st === 'lunge') target = 1.25;
      const s = spring(m, target, dt); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      m.legs.forEach((l, i) => { l.position.y = 0.1 + Math.max(0, Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.6 : 0))) * 0.12 * run; });
      m.body.position.y = ease(m.body.position.y, Math.abs(Math.sin(ph)) * 0.08 * run, dt, 25);
      m.body.rotation.x = ease(m.body.rotation.x, m.st === 'lunge' ? 0.45 : wind ? -0.3 : 0, dt, 18);
      m.tail.forEach((g, i) => { g.rotation.y = Math.sin(t * 8 - i * 0.7 + m.id) * 0.35 * (1 + run); g.rotation.x = 0.25; });
      m.ears.forEach((e, i) => { e.rotation.x = m.st === 'lunge' ? -0.9 : m.aggro ? -0.35 : Math.sin(t * 3 + i) * 0.08; });
      m.brows.forEach(k => { k.visible = m.aggro; }); const bl = blink(t, m); m.eyes.forEach(e => { e.scale.y = bl ? 0.2 : 1.15; });
      paint(m, wind ? 0.25 + 0.4 * Math.abs(Math.sin(t * 30)) : 0);
      if (wind) ringAt(m.ring, m.x + Math.sin(m.yaw) * 1.3, m.y, m.z + Math.cos(m.yaw) * 1.3, 0.5 + wind * 0.4, 0.2 + wind * 0.5);
    },
  };

  // =====================================================================================================
  // Cragback: a slow stone-shelled beetle. Armored, slams the ground in a ring (jump or dodge it), then is dazed.
  // =====================================================================================================
  D.cragback = {
    res: { slash: 0.5, wind: 0.7, impact: 1.8 }, eva: 0, flat: 4, id: 'cragback', name: 'Cragback', lv: 8, hp: 720, atk: 30, r: 1.05, sight: 7, wander: 0.6, chase: 1.0, exp: 95, jexp: 65, respawn: 60, leash: 24, poise: 1e9, rank: 'mini', aggro: 'territory', terr: 10,
    def: 18, glints: [30, 60], drops: [['stone', 0.6], ['cragshell', 0.2], ['red', 0.25], ['blue', 0.15], ['shellvest', 0.03], ['sapstaff', 0.015], ['cragplate', 0.012], ['cragshield', 0.008], ['cloudboots', 0.006], ['sunorb', 0.005], ['c_cragback', 0.0025]],
    zones: [{ cx: 38, cz: 25, R: 6, n: 1 }],   // a mini-boss: one, far from Grumblethorn (80 m+), the start and town
    build(m) {
      const root = m.root, sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
      const rock = TD(0x9a93a8, 'rock', 0.9, 1.4), rock2 = TD(0x7b7490, 'rock', 1.2, 1.3), skin = TD(0xd9b98a, 'scale', 3, 0.8), moss = TD(0x6cc15a, 'bumpy', 2.5, 1.2), gem = T(0x8fe8ff);
      const shell = add(new THREE.IcosahedronGeometry(1, 1), rock, body, 0, 1.05, -0.1, 1.05); shell.scale.set(1.05, 0.8, 1.2);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 0.55 + (i % 3) * 0.15; const k = add(new THREE.IcosahedronGeometry(0.28 + (i % 2) * 0.1, 0), i % 2 ? rock2 : rock, body, Math.cos(a) * r, 1.55 - (i % 3) * 0.15, Math.sin(a) * r - 0.1, 1.06); k.rotation.set(i, i * 2, 0); }
      for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.1, 0.5, 5), gem, body, -0.35 + i * 0.35, 1.7, -0.5 + (i % 2) * 0.2).rotation.z = (i - 1) * 0.35;
      const tuft = new THREE.Group(); tuft.position.set(0.1, 1.72, 0.2); body.add(tuft);
      for (let i = 0; i < 5; i++) { const a = i * 1.26; const l = add(new THREE.ConeGeometry(0.06, 0.4, 5), moss, tuft, Math.cos(a) * 0.12, 0.15, Math.sin(a) * 0.12); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
      const head = new THREE.Group(); head.position.set(0, 0.7, 1.05); body.add(head);
      add(new THREE.SphereGeometry(0.38, 14, 10), skin, head, 0, 0, 0, 1.07).scale.set(1, 0.9, 1.1);
      add(new THREE.SphereGeometry(0.3, 12, 8), rock2, head, 0, 0.2, -0.15).scale.set(1, 0.5, 1);
      const fc = face(head, 0, 0.05, 0.34, 0.17, 0.065);
      const feet = [[-1, 0.55], [1, 0.55], [-1, -0.7], [1, -0.7]].map(([s, z]) => { const f = add(new THREE.SphereGeometry(0.3, 10, 8), skin, sq, 0.85 * s, 0.2, z, 1.08); f.scale.set(1, 0.7, 1.3); return f; });
      m.head = head; m.feet = feet; m.tuft = tuft; m.eyes = fc.eyes; m.brows = fc.brows; m.sq = sq; m.body = body; m.mats = [rock, rock2, skin];
      m.ring = mkRing(0xff3b2f); m.ring2 = mkRing(0xffb347); m.tl = [m.ring, m.ring2]; m.shadow = shadowBlob(root, 1.4);
    },
    reset(m) { m.armor = true; },
    // only soft from behind, or anywhere right after its slam; the front shell shrugs hits off
    takeMul(m, nx, nz) {
      if (m.st === 'daze') return 1.7;
      if (nx * Math.sin(m.yaw) + nz * Math.cos(m.yaw) > 0.3) return 1.3;
      if (m.tink === undefined || m.tink <= 0) { m.tink = 4; C.emit('deny', { why: 'Its shell blocks that. Hit it from behind, or right after a slam.' }); }
      return 0.1;
    },
    step(m, dt) {
      const d = m.T, b = base(m, dt); m.moving = false; m.tink = (m.tink || 0) - dt;
      if (!m.aggro && b.see && (m.st === 'idle' || m.st === 'wander')) { notice(m, 0.8); m.armor = true; }
      if (!calm(m, b, dt)) switch (m.st) {
        case 'fight':
          if (leash(m, b, 16)) break;
          m.armor = true; faceTo(m, P.pos.x, P.pos.z, 1.0, dt);   // turns slowly: walk around behind it
          if (b.dist > 3) walk(m, m.yaw, d.chase, dt);
          if (b.dist < 4.4 && m.cd <= 0 && Math.abs(b.dy) < 2.5) { m.st = 'wind'; m.t = 1.6; C.emit('mobWind', { m }); }
          break;
        case 'wind': faceTo(m, P.pos.x, P.pos.z, 0.35, dt); if (m.t <= 0) { m.st = 'slam'; m.t = 0.12; } break;
        case 'slam': {
          m.st = 'daze'; m.t = 2.1; m.cd = rnd(1.0, 1.8); m.armor = false;
          const gp = groundY(P.pos.x, P.pos.z, P.pos.y);
          if (b.dist < 4.6 && P.pos.y - gp < 0.6 && P.pos.y - m.y < 0.9) C.hitPlayer(m, 1, 9); else if (b.dist < 4.6 && !P.dead && !C.S.off && P.inv) C.emit('dodged', { m });
          C.emit('mobSlam', { m, r: 4.6 }); C.emit('mobLand', { m });
          break;
        }
        case 'daze': if (m.t <= 0) { m.st = 'fight'; m.armor = true; } break;
      }
      settle(m, dt);
    },
    anim(m, dt, t, alpha) {
      place(m, dt, alpha); hideTele(m);
      const wind = m.st === 'wind' ? 1 - m.t / 1.6 : 0, daze = m.st === 'daze';
      let target = 1 + Math.sin(t * 1.6 + m.id) * 0.015; if (wind) target = 1 + 0.18 * Math.min(1, wind * 1.6); if (m.st === 'slam' || (daze && m.t > 1.9)) target = 0.8; if (daze) target = ease(target, 0.93, dt, 8);
      const s = spring(m, target, dt); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      m.body.rotation.x = ease(m.body.rotation.x, wind ? -0.28 * wind : daze ? 0.22 : 0, dt, 10);
      m.head.rotation.x = ease(m.head.rotation.x, daze ? 0.5 : wind ? -0.35 : 0, dt, 10); m.head.position.y = 0.7 + (m.moving ? Math.abs(Math.sin(m.hop)) * 0.06 : 0);
      m.feet.forEach((f, i) => { f.position.y = 0.2 + (m.moving ? Math.max(0, Math.sin(m.hop * 1.2 + (i % 2) * Math.PI)) * 0.15 : 0) + (wind ? 0.12 * wind : 0); });
      m.tuft.rotation.z = Math.sin(t * 2 + m.id) * 0.1; m.body.rotation.z = daze ? Math.sin(t * 10) * 0.04 : 0;
      m.brows.forEach(k => { k.visible = m.aggro; }); const bl = blink(t, m); m.eyes.forEach(e => { e.scale.y = bl || daze ? 0.2 : 1.15; });
      paint(m, wind ? 0.15 + 0.3 * wind * Math.abs(Math.sin(t * (6 + wind * 14))) : 0);
      if (wind) { ringAt(m.ring, m.x, m.y, m.z, 4.6, 0.12 + wind * 0.2); ringAt(m.ring2, m.x, m.y, m.z, 4.6 * wind, 0.15 + wind * 0.55); }
    },
  };

  // =====================================================================================================
  // Gustwing: a puffy bird that circles overhead, then dives along a red line. After the dive it is stunned on the ground.
  // =====================================================================================================
  D.gustwing = {
    res: { slash: 1, wind: 1.5, impact: 1.2 }, eva: 0.15, flat: 0, id: 'gustwing', name: 'Gustwing', lv: 6, hp: 120, atk: 13, r: 0.55, sight: 16, wander: 1.4, fly: true, exp: 42, jexp: 30, respawn: 35, leash: 30, poise: 45,
    def: 2, glints: [10, 22], drops: [['feather', 0.55], ['winddown', 0.15], ['red', 0.12], ['blue', 0.15], ['featherbow', 0.02], ['scoutvest', 0.015], ['windhood', 0.025], ['galecape', 0.02], ['dashboots', 0.02], ['galequiver', 0.005], ['c_gustwing', 0.003]],
    zones: [{ cx: -38, cz: 5, R: 12, n: 2 }, { cx: 125, cz: 0, R: 10, n: 1 }],
    build(m) {
      const root = m.root, sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
      const skin = TD(0xf6efe0, 'shingle', 1.6, 0.9), wing = TD(0x6fb8f0, 'shingle', 1.2, 1.2), wing2 = TD(0x4a8fd8, 'shingle', 1.4, 1.2), beak = T(0xffa530), tuft = T(0xffd36b);
      const b = add(new THREE.SphereGeometry(0.5, 18, 14), skin, body, 0, 0.55, 0, 1.06); b.scale.set(1, 0.95, 1.1);
      add(new THREE.SphereGeometry(0.3, 12, 8), tuft, body, 0, 0.35, 0.28).scale.set(1, 0.8, 0.7);
      const wg = new THREE.SphereGeometry(0.4, 12, 8);
      const wings = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.42 * s, 0.62, 0); body.add(g); const w = add(wg, wing, g, 0.4 * s, 0, 0, 1.06); w.scale.set(1.15, 0.18, 0.7); const t2 = add(wg, wing2, g, 0.82 * s, 0, -0.05, 1.08); t2.scale.set(0.55, 0.14, 0.5); return g; });
      const bk = add(new THREE.ConeGeometry(0.1, 0.32, 6), beak, body, 0, 0.58, 0.55, 1.1); bk.rotation.x = Math.PI / 2;
      const tail = [-1, 0, 1].map(s => { const f = add(new THREE.ConeGeometry(0.08, 0.5, 5), wing2, body, s * 0.14, 0.48, -0.6, 1.08); f.rotation.set(-Math.PI / 2 - 0.3, 0, s * 0.35); return f; });
      const crest = add(new THREE.ConeGeometry(0.08, 0.3, 5), tuft, body, 0, 1.08, 0.1); crest.rotation.x = -0.4;
      const fc = face(body, 0, 0.72, 0.44, 0.19, 0.06);
      m.wings = wings; m.tail = tail; m.eyes = fc.eyes; m.brows = fc.brows; m.sq = sq; m.body = body; m.mats = [skin, wing, wing2, beak];
      m.line = mkLine(0x7fd0ff); m.ring = mkRing(0x7fd0ff); m.tl = [m.line, m.ring]; m.shadow = shadowBlob(root, 0.6);
    },
    reset(m) { m.alt = 0.4; m.ang = Math.random() * 6.28; m.sd = Math.random() < 0.5 ? 1 : -1; m.y = groundY(m.x, m.z, m.y) + 0.4; },
    hittable: m => m.y - groundY(m.x, m.z, m.y) < 1.7,   // out of reach while it circles or aims overhead
    step(m, dt) {
      const d = m.T, b = base(m, dt); m.moving = false; m.armor = false;
      const gy = groundY(m.x, m.z, m.y), hover = (alt, k = 3) => { const ty = gy + alt; m.y += (ty - m.y) * Math.min(1, dt * k); };
      if (!m.aggro && b.see && (m.st === 'idle' || m.st === 'wander')) notice(m, 0.45);
      switch (m.st) {
        case 'idle': case 'wander': hover(0.5 + Math.sin(performance.now() / 600 + m.id) * 0.15, 4); if (m.st === 'idle') { if (m.t <= 0) { const a = Math.random() * 6.28, r = rnd(2, 6); m.wx = m.home.x + Math.cos(a) * r; m.wz = m.home.z + Math.sin(a) * r; m.st = 'wander'; m.t = 4; } } else { faceTo(m, m.wx, m.wz, 3, dt); m.x += Math.sin(m.yaw) * d.wander * dt; m.z += Math.cos(m.yaw) * d.wander * dt; m.moving = true; if (Math.hypot(m.wx - m.x, m.wz - m.z) < 0.6 || m.t <= 0) { m.st = 'idle'; m.t = rnd(1, 3); } } break;
        case 'notice': faceTo(m, P.pos.x, P.pos.z, 8, dt); hover(2, 4); if (m.t <= 0) { m.st = 'circle'; m.t = rnd(2, 3.2); } break;
        case 'circle': {
          if (leash(m, b, 24)) break;
          const R = 7.5, want = Math.atan2(-b.dx, -b.dz);
          m.ang = (m.ang === undefined ? want : m.ang) + m.sd * 1.1 * dt;
          const tx = P.pos.x + Math.sin(m.ang) * R, tz = P.pos.z + Math.cos(m.ang) * R;
          m.x += (tx - m.x) * Math.min(1, dt * 2.5); m.z += (tz - m.z) * Math.min(1, dt * 2.5);
          m.yaw += wrap(Math.atan2(P.pos.x - m.x, P.pos.z - m.z) - m.yaw) * Math.min(1, dt * 5); m.moving = true;
          m.y += (Math.max(gy, P.pos.y) + 6 + Math.sin(performance.now() / 450 + m.id) * 0.4 - m.y) * Math.min(1, dt * 2.2);
          if (m.t <= 0) { m.st = 'aim'; m.t = 0.85; C.emit('mobWind', { m }); }
          break;
        }
        case 'aim':
          if (m.t > 0.3) { m.tx = P.pos.x; m.tz = P.pos.z; faceTo(m, P.pos.x, P.pos.z, 6, dt); }
          m.y += (Math.max(gy, P.pos.y) + 6.2 - m.y) * Math.min(1, dt * 3);
          if (m.t <= 0) { m.st = 'dive'; m.sx = m.x; m.sy = m.y; m.sz = m.z; m.ty = groundY(m.tx, m.tz, P.pos.y) + 0.45; m.dT = Math.max(0.3, Math.hypot(m.tx - m.x, m.tz - m.z, m.sy - m.ty) / 20); m.t = m.dT; m.hitDone = false; C.emit('mobLunge', { m }); }
          break;
        case 'dive': {
          const k = 1 - Math.max(0, m.t) / m.dT, e = k * k;
          m.x = m.sx + (m.tx - m.sx) * k; m.z = m.sz + (m.tz - m.sz) * k; m.y = m.sy + (m.ty - m.sy) * e; m.yaw = Math.atan2(m.tx - m.sx, m.tz - m.sz);
          if (!m.hitDone && !P.dead && Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < d.r + 0.6 && Math.abs(P.pos.y + 0.8 - m.y) < 1.5) { m.hitDone = true; C.hitPlayer(m); }
          if (m.t <= 0) { m.st = 'stun'; m.t = 0.9; m.y = m.ty; C.emit('mobLand', { m }); }   // a short moment on the ground: hit it now
          break;
        }
        case 'stun': m.y += (groundY(m.x, m.z, m.y) + 0.4 - m.y) * Math.min(1, dt * 12); if (m.t <= 0) { m.st = 'flee'; m.t = 0.9; m.fy = Math.atan2(-b.dx, -b.dz); m.sd = -m.sd; } break;
        case 'flee':   // and up and away, untouchable again
          m.yaw += wrap(m.fy - m.yaw) * Math.min(1, dt * 8); m.x += Math.sin(m.fy) * 8 * dt; m.z += Math.cos(m.fy) * 8 * dt; m.moving = true; hover(6.5, 4);
          if (m.t <= 0) { m.st = 'circle'; m.t = rnd(1.4, 2.6); m.ang = undefined; }
          break;
        case 'stagger': m.y += (gy + 1.2 - m.y) * Math.min(1, dt * 4); if (m.t <= 0) { m.st = 'flee'; m.t = 0.7; m.fy = Math.atan2(-b.dx, -b.dz); } break;
        case 'return': faceTo(m, m.home.x, m.home.z, 6, dt); m.x += Math.sin(m.yaw) * 4.5 * dt; m.z += Math.cos(m.yaw) * 4.5 * dt; hover(1.5); m.moving = true; m.hp = Math.min(m.maxHp, m.hp + d.hp * 0.1 * dt); if (b.homeD < 1.2) { m.st = 'idle'; m.t = 1; m.hp = m.maxHp; } break;
      }
      settle(m, dt);
    },
    anim(m, dt, t, alpha) {
      place(m, dt, alpha); hideTele(m);
      const aim = m.st === 'aim' ? 1 - m.t / 0.85 : 0, diving = m.st === 'dive', stun = m.st === 'stun', flap = stun ? 0.4 : diving ? 0 : m.st === 'aim' ? 14 : 9;
      const w = stun ? 0.5 : diving ? -0.9 : Math.sin(t * flap + m.id) * 0.7; m.wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * w; });
      m.body.rotation.x = ease(m.body.rotation.x, diving ? 1.1 : stun ? 0.15 : aim ? -0.5 : 0, dt, 14);
      m.body.rotation.z = stun ? Math.sin(t * 9) * 0.25 : ease(m.body.rotation.z, 0, dt, 5);
      const s = spring(m, stun ? 0.88 : 1, dt); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      m.tail.forEach((f, i) => { f.rotation.x = -Math.PI / 2 - 0.3 + Math.sin(t * 5 + i) * 0.1 + (diving ? 0.5 : 0); });
      m.brows.forEach(k => { k.visible = m.aggro; }); const bl = blink(t, m); m.eyes.forEach(e => { e.scale.y = bl || stun ? 0.2 : 1.15; });
      m.shadow.position.y = 0.03 - (m.y - groundY(m.x, m.z, m.y)) + 0; m.shadow.scale.setScalar(Math.max(0.4, 1 - (m.y - groundY(m.x, m.z, m.y)) * 0.08));
      paint(m, aim ? 0.15 + 0.45 * Math.abs(Math.sin(t * (10 + aim * 20))) * aim : 0);
      if (aim) {
        const gx = m.t > 0.35 ? P.pos.x : m.tx, gz = m.t > 0.35 ? P.pos.z : m.tz, gy = groundY(gx, gz, P.pos.y), yw = Math.atan2(gx - m.x, gz - m.z);
        lineAt(m.line, m.x, gy, m.z, yw, Math.hypot(gx - m.x, gz - m.z), 0.4, 0.12 + aim * 0.4); ringAt(m.ring, gx, gy, gz, 1.1, 0.2 + aim * 0.6);
      }
    },
  };

  // =====================================================================================================
  // Grumblethorn: a big mossy golem, the island's mini-boss. Ground pound with a thorn shockwave, thorn volleys,
  // and a spin when angry (below half health). Daze after a pound is the window to hit it.
  // =====================================================================================================
  D.grumblethorn = {
    res: { slash: 0.8, wind: 0.9, impact: 1.25 }, flat: 3, id: 'grumblethorn', name: 'Grumblethorn', lv: 12, hp: 2600, atk: 32, r: 1.7, sight: 15, wander: 0.8, chase: 2.4, exp: 520, jexp: 340, respawn: 180, leash: 42, poise: 420, boss: true, rank: 'mini', aggro: 'territory', terr: 12,
    def: 20, glints: [200, 320], drops: [['thornheart', 1], ['bark', 0.6], ['red', 0.8], ['blue', 0.6], ['thornblade', 0.12], ['gustrod', 0.1], ['galebow', 0.1], ['thorncrown', 0.12], ['starcape', 0.08], ['starrobe', 0.06], ['galeleathers', 0.06], ['thornpendant', 0.1], ['c_grumblethorn', 0.06]],
    zones: [{ cx: -47, cz: -3, R: 7, n: 1 }],
    build(m) {
      const root = m.root, sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
      const rock = TD(0x8d8a7e, 'rock', 0.5, 1.4), rock2 = TD(0x6e6a62, 'rock', 0.7, 1.3), moss = TD(0x5fae4f, 'bumpy', 1.5, 1.2), thorn = TD(0xc9a56a, 'bark', 1.2, 1), eyeM = new THREE.MeshBasicMaterial({ color: 0xd8ff5a }), flw = T(0xff8bc8);
      const torso = add(new THREE.IcosahedronGeometry(1.5, 1), rock, body, 0, 2.2, 0, 1.04); torso.scale.set(1, 1.05, 0.9);
      const topMoss = add(new THREE.SphereGeometry(1.15, 14, 10), moss, body, 0, 3.0, -0.1); topMoss.scale.set(1.1, 0.4, 1);
      for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.33, k = add(new THREE.ConeGeometry(0.2, 0.9 + (i % 3) * 0.25, 6), thorn, body, Math.sin(a) * 1.2, 2.5 + Math.cos(i * 1.7) * 0.5, -0.95, 1.06); k.rotation.set(-Math.PI / 2 - 0.5, 0, -Math.sin(a) * 0.8); }
      const head = new THREE.Group(); head.position.set(0, 3.15, 0.75); body.add(head);
      add(new THREE.SphereGeometry(0.62, 14, 10), rock2, head, 0, 0, 0, 1.06).scale.set(1.15, 0.85, 1);
      const eyes = [-1, 1].map(s => { const e = add(new THREE.BoxGeometry(0.3, 0.1, 0.06), eyeM, head, 0.27 * s, 0.05, 0.58); e.rotation.z = -0.3 * s; return e; });
      const fl = new THREE.Group(); fl.position.set(0.1, 0.65, 0); head.add(fl);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(new THREE.SphereGeometry(0.13, 8, 6), flw, fl, Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18).scale.set(1, 0.5, 1); }
      add(new THREE.SphereGeometry(0.1, 8, 6), T(0xffe38a), fl, 0, 0.03, 0);
      const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(1.55 * s, 2.7, 0.1); body.add(g); add(new THREE.SphereGeometry(0.5, 12, 8), rock, g, 0, 0, 0, 1.05); const fist = new THREE.Group(); fist.position.y = -1.3; g.add(fist); add(new THREE.CylinderGeometry(0.36, 0.42, 1.2, 10), rock2, g, 0, -0.65, 0, 1.05); add(new THREE.SphereGeometry(0.72, 12, 8), rock, fist, 0, 0, 0.1, 1.05); add(new THREE.SphereGeometry(0.3, 8, 6), moss, fist, 0, 0.5, 0).scale.set(1.3, 0.5, 1.3); return g; });
      const feet = [-1, 1].map(s => { const f = add(new THREE.SphereGeometry(0.62, 12, 8), rock2, sq, 0.8 * s, 0.45, 0.1, 1.06); f.scale.set(1, 0.7, 1.3); return f; });
      m.head = head; m.arms = arms; m.feet = feet; m.torso = torso; m.sq = sq; m.body = body; m.eyeMat = eyeM; m.mats = [rock, rock2, moss, thorn];
      m.eyes = []; m.brows = [];
      m.ring = mkRing(0xff3b2f); m.ring2 = mkRing(0xffb347); m.wring = mkRing(0xffd36b); m.wring2 = mkRing(0xffb347); m.line = mkLine(0xff9f3a); m.tl = [m.ring, m.ring2, m.wring, m.wring2, m.line]; m.shadow = shadowBlob(root, 2.2);
    },
    reset(m) { m.cd = 1.5; m.waves = [{ r: -1 }, { r: -1 }]; m.atk2 = ''; m.ph = 1; },
    takeMul: m => m.st === 'daze' ? 1.5 : m.armor ? 0.8 : 1,   // weak point: right after a pound, charge or spin
    step(m, dt) {
      const d = m.T, b = base(m, dt), ph = m.hp > m.maxHp * 0.66 ? 1 : m.hp > m.maxHp * 0.33 ? 2 : 3, sp = ph === 3 ? 1.3 : ph === 2 ? 1.1 : 1; m.moving = false;
      if (!m.aggro && b.see && (m.st === 'idle' || m.st === 'wander')) { notice(m, 0.9); C.emit('mobWind', { m }); }
      if (m.aggro && ph > m.ph && m.st !== 'return' && m.st !== 'notice') { m.ph = ph; m.st = 'roar'; m.t = 1.1; m.armor = true; m.wr = -1; C.emit('mobSlam', { m, r: 7 }); C.emit('mobNotice', { m }); }
      for (const w of m.waves) if (w.r >= 0) {   // thorn shockwaves keep travelling whatever the monster is doing
        const r0 = w.r; w.r += 13 * dt;
        if (!w.hit && !P.dead && !C.S.off) {
          const dd = Math.hypot(P.pos.x - w.x, P.pos.z - w.z), gp = groundY(P.pos.x, P.pos.z, P.pos.y);
          if (dd > r0 - 0.6 && dd < w.r + 0.6 && P.pos.y - gp < 0.5) { w.hit = true; C.hitPlayer({ x: w.x, z: w.z, y: m.y, T: d }, 0.7, 6); }
        }
        if (w.r > 11) w.r = -1;
      }
      if (!calm(m, b, dt)) switch (m.st) {
        case 'roar': m.armor = true; faceTo(m, P.pos.x, P.pos.z, 2, dt); if (m.t <= 0) { m.st = 'fight'; m.armor = false; m.cd = 0.6; } break;
        case 'fight':
          if (leash(m, b, 28)) break;
          m.armor = false; faceTo(m, P.pos.x, P.pos.z, 2.6 * sp, dt);
          if (b.dist > 3.6) walk(m, m.yaw, d.chase * sp, dt);
          if (m.cd <= 0 && Math.abs(b.dy) < 4) {
            let pick = null;
            if (b.dist < 4.8) pick = ph >= 2 && Math.random() < 0.4 ? 'spin' : 'pound'; else if (b.dist < 14) pick = ph === 3 && b.dist > 6 && Math.random() < 0.5 ? 'charge' : 'volley';
            if (pick) { m.atk2 = pick; m.st = 'wind'; m.armor = pick !== 'volley'; m.t = m.t0 = (pick === 'pound' ? 1.1 : pick === 'volley' ? 1.0 : pick === 'charge' ? 0.9 : 0.8) / (ph === 3 ? 1.25 : 1); m.aim = Math.atan2(b.dx, b.dz); m.aimD = b.dist; m.aimY = P.pos.y + 0.9; C.emit('mobWind', { m }); }
          }
          break;
        case 'wind':
          if (m.atk2 === 'volley' && m.t > 0.3) { faceTo(m, P.pos.x, P.pos.z, 3, dt); m.aim = Math.atan2(b.dx, b.dz); m.aimD = b.dist; m.aimY = P.pos.y + 0.9; }
          else if (m.atk2 === 'charge' && m.t > 0.25) { faceTo(m, P.pos.x, P.pos.z, 3, dt); m.aim = m.yaw; }
          else faceTo(m, P.pos.x, P.pos.z, m.atk2 === 'volley' || m.atk2 === 'charge' ? 0 : 1.2, dt);
          if (m.t <= 0) {
            if (m.atk2 === 'pound') {
              m.st = 'daze'; m.t = 1.5 / sp; m.armor = false; m.cd = rnd(0.8, 1.4) / sp;
              const gp = groundY(P.pos.x, P.pos.z, P.pos.y);
              if (b.dist < 4.8 && P.pos.y - gp < 0.6 && !P.dead) C.hitPlayer(m, 1, 9);
              const wx = m.x + Math.sin(m.yaw) * 1.5, wz = m.z + Math.cos(m.yaw) * 1.5;
              m.waves[0].r = 4.8; m.waves[0].x = wx; m.waves[0].z = wz; m.waves[0].hit = false;
              if (ph >= 2) { m.waves[1].r = 2.2; m.waves[1].x = wx; m.waves[1].z = wz; m.waves[1].hit = false; }   // a second ring right behind the first
              C.emit('mobSlam', { m, r: 5 }); C.emit('mobLand', { m });
            } else if (m.atk2 === 'volley') {
              const n = ph === 3 ? 9 : ph === 2 ? 7 : 5, spd = 14;
              for (let i = 0; i < n; i++) { const yw = m.aim + (i - (n - 1) / 2) * 0.2, x0 = m.x + Math.sin(yw) * 1.6, z0 = m.z + Math.cos(yw) * 1.6, y0 = m.y + 2.2, tt = Math.max(0.2, (m.aimD - 1.6) / spd); shoot(m, x0, y0, z0, Math.sin(yw) * spd, (m.aimY - y0 + tt * tt) / tt, Math.cos(yw) * spd, 0.55, 'thorn'); }
              m.st = 'recoil'; m.t = 0.8; m.armor = false; m.cd = rnd(1.2, 2) / sp; C.emit('mobLunge', { m });
            } else if (m.atk2 === 'charge') { m.st = 'charge'; m.t = 1.0; m.hitDone = false; m.yaw = m.aim; m.armor = true; C.emit('mobLunge', { m }); }
            else { m.st = 'spin'; m.t = 1.5; m.spun = 0; m.hitDone = false; C.emit('mobLunge', { m }); }
          }
          break;
        case 'charge': {   // a straight rush; ends dazed
          const ok = walk(m, m.aim, 12, dt);
          if (!m.hitDone && b.dist < d.r + 0.9 && Math.abs(b.dy) < 2) { m.hitDone = true; C.hitPlayer(m, 1.3, 11); }
          if (!ok || m.t <= 0) { m.st = 'daze'; m.t = 1.4; m.armor = false; m.cd = rnd(1, 1.6); C.emit('mobSlam', { m, r: 3 }); }
          break;
        }
        case 'spin': {
          m.armor = true; faceTo(m, P.pos.x, P.pos.z, 0.8, dt); walk(m, Math.atan2(b.dx, b.dz), 2.2, dt);
          m.spun += dt; if (m.spun >= 0.5 && b.dist < 4.2 && Math.abs(b.dy) < 2) { m.spun = 0; C.hitPlayer(m, 0.8, 8); }
          if (m.t <= 0) { m.st = 'daze'; m.t = 1.6; m.armor = false; m.cd = rnd(1, 1.6); }
          break;
        }
        case 'recoil': if (m.t <= 0) m.st = 'fight'; break;
        case 'daze': if (m.t <= 0) m.st = 'fight'; break;
      }
      settle(m, dt);
    },
    anim(m, dt, t, alpha) {
      place(m, dt, alpha); hideTele(m);
      const wind = m.st === 'wind' ? 1 - m.t / m.t0 : 0, pound = m.atk2 === 'pound', spin = m.st === 'spin', daze = m.st === 'daze', rc = m.st === 'recoil';
      let target = 1 + Math.sin(t * 1.3) * 0.012 + (m.moving ? Math.abs(Math.sin(m.hop)) * 0.03 : 0); if (wind && pound) target = 1.1; if (daze && m.t > 1.2) target = 0.82; else if (daze) target = 0.94;
      const s = spring(m, target, dt); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      const armUp = wind && pound ? -3.1 * Math.min(1, wind * 1.5) : spin ? Math.sin(t * 14) * 0.2 : daze ? 0.3 : rc ? -1.4 : wind ? -0.9 : Math.sin(m.hop) * 0.25 * (m.moving ? 1 : 0);
      m.arms.forEach((a, i) => { a.rotation.x = ease(a.rotation.x, armUp * (spin ? 0 : 1) + (i ? 0.1 : -0.1) * (m.moving ? Math.sin(m.hop) : 0), dt, 16); a.rotation.z = ease(a.rotation.z, spin ? (i ? -1.45 : 1.45) : (i ? -0.15 : 0.15), dt, 10); });
      if (spin) m.body.rotation.y += dt * 14; else m.body.rotation.y = ease(m.body.rotation.y % (Math.PI * 2) > Math.PI ? m.body.rotation.y - Math.PI * 2 : m.body.rotation.y, 0, dt, 12);
      m.body.rotation.x = ease(m.body.rotation.x, wind && pound ? -0.3 * wind : daze ? 0.3 : 0, dt, 10);
      m.head.rotation.x = ease(m.head.rotation.x, daze ? 0.5 : 0, dt, 8);
      m.feet.forEach((f, i) => { f.position.y = 0.45 + (m.moving ? Math.max(0, Math.sin(m.hop * 1.1 + i * Math.PI)) * 0.2 : 0); });
      m.eyeMat.color.set(m.aggro ? (m.hp < m.maxHp * 0.5 ? 0xff5a4f : 0xff9f3a) : 0xd8ff5a);
      paint(m, wind ? 0.15 + 0.3 * wind * Math.abs(Math.sin(t * (6 + wind * 16))) : 0);
      if (wind && pound) { ringAt(m.ring, m.x, m.y, m.z, 4.8, 0.12 + wind * 0.2); ringAt(m.ring2, m.x, m.y, m.z, 4.8 * wind, 0.15 + wind * 0.55); }
      if (wind && m.atk2 === 'volley') lineAt(m.line, m.x, m.y, m.z, m.aim, 14, 3.2, 0.1 + wind * 0.3);
      m.ring.material.color.set(m.atk2 === 'spin' && (m.st === 'wind' || m.st === 'spin') ? 0x9fe86a : 0xff3b2f);
      if (wind && m.atk2 === 'spin') ringAt(m.ring, m.x, m.y, m.z, 4.2, 0.2 + wind * 0.4);
      if (spin) ringAt(m.ring, m.x, m.y, m.z, 4.2, 0.18);
      [m.wring, m.wring2].forEach((rg, i) => { const w = m.waves[i]; if (w.r >= 0) ringAt(rg, w.x, groundY(w.x, w.z, m.y), w.z, w.r, 0.7 * (1 - Math.min(1, Math.max(0, w.r - 4.8) / 6.5)) + 0.1); });
      if (m.st === 'wind' && m.atk2 === 'charge') lineAt(m.line, m.x, m.y, m.z, m.aim, 12, 2.6, 0.15 + wind * 0.45);
      if (m.st === 'charge') m.body.rotation.x = ease(m.body.rotation.x, 0.4, dt, 10);
      if (m.st === 'roar') { m.arms.forEach(a => { a.rotation.x = -2.6 + Math.sin(t * 30) * 0.15; }); ringAt(m.ring, m.x, m.y, m.z, 7 * (1 - m.t / 1.1), 0.5); }
    },
  };

  // ---------- placement ----------
  function spawnPoints(z, taken, seed) {
    let s = seed; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const pts = []; let R = z.R;
    for (let widen = 0; widen < 3 && pts.length < z.n; widen++, R *= 1.5) {
      for (let k = 0; k < 2500 && pts.length < z.n; k++) {
        const a = r() * Math.PI * 2, dd = Math.sqrt(r()) * R, x = z.cx + Math.cos(a) * dd, zz = z.cz + Math.sin(a) * dd, sm = W.sample(x, zz, true);
        if (sm.h <= W.NONE || sm.ny < 0.94 || sm.h > 8) continue;
        if (Math.hypot(x - W.SPAWN.x, zz - W.SPAWN.z) < 20 || [...taken, ...pts].some(p => Math.hypot(p.x - x, p.z - zz) < (z.pack ? 3.2 : 9))) continue;
        let ok = true; for (let j = 0; j < 10 && ok; j++) { const bb = j / 10 * Math.PI * 2, g = W.groundAt(x + Math.cos(bb) * 3, zz + Math.sin(bb) * 3, sm.h + 1.5); ok = g.y > W.NONE && Math.abs(g.y - sm.h) < 1.2 && g.ny > 0.8; }
        if (!ok || W.query(x, sm.h + 0.7, zz, 0.7).d < 0.7) continue;
        pts.push({ x, z: zz });
      }
    }
    return pts;
  }

  // ---------- small behaviour changes for the three older types (their code lives in combat.js; hooks: reset / extra / takeMul / hittable / fx) ----------
  function patchOld() {
    const { mossbun, puffcap, pebblit } = C.MOBS;
    // stats and weaknesses, so no two types feel the same
    Object.assign(mossbun, { chase: 3.6, sight: 9, cd: [0.6, 1.0], res: { slash: 1, wind: 1.3, impact: 0.9 }, flat: 0 });            // quick and light: weak to wind
    Object.assign(puffcap, { chase: 1.9, sight: 6, cd: [1.8, 2.6], res: { slash: 1.3, wind: 0.7, impact: 1 }, flat: 0 });            // slow, shy, soft cap: weak to slashes, spores shrug off wind
    Object.assign(pebblit, { chase: 3.0, sight: 11, cd: [2.0, 3.0], res: { slash: 0.6, wind: 0.8, impact: 1.5 }, flat: 2 });         // rock: slashes glance off, Skyfall cracks it
    mossbun.reset = m => { const r = Math.random(); m.var = r < 0.3 ? 'feint' : r < 0.55 ? 'twin' : ''; };           // feint: hops back, then lunges; twin: two lunges in a row
    puffcap.reset = m => { const r = Math.random(); m.var = r < 0.35 ? 'pulse' : r < 0.6 ? 'wide' : ''; m.bm = m.var === 'wide' ? 1.4 : 1; m.root.scale.setScalar(m.var === 'wide' ? 1.15 : 1); };   // pulse: two bursts; wide: a bigger ring
    // Pebblit: when you swing at it, it curls into a ball and rolls aside (untouchable), then is dizzy and takes extra damage
    pebblit.reset = m => { m.ghost = false; m.rcd = rnd(0, 2); m.spin = 0; };
    pebblit.hittable = m => !m.ghost;
    pebblit.takeMul = m => (m.st === 'recover' || m.st === 'daze') ? 1.8 : 1;
    pebblit.extra = (m, dt, b) => {
      m.rcd -= dt;
      if (m.st === 'chase' && m.rcd <= 0 && b.dist < 3.8 && !P.dead && !C.S.off && P.state === 'act') {
        m.st = 'curl'; m.t = 0.16; m.ghost = true; m.armor = true; m.ryaw = Math.atan2(b.dx, b.dz) + (Math.random() < 0.5 ? 1 : -1) * 1.4; C.emit('mobLunge', { m }); return true;
      }
      switch (m.st) {
        case 'curl': if (m.t <= 0) { m.st = 'roll'; m.t = 0.55; m.hitDone = false; } return true;
        case 'roll':
          m.yaw = m.ryaw; if (!C.moveMob(m, Math.sin(m.ryaw) * 10 * dt, Math.cos(m.ryaw) * 10 * dt)) m.t = Math.min(m.t, 0.05);
          if (!m.hitDone && b.dist < m.T.r + 0.6 && Math.abs(b.dy) < 1.4) { m.hitDone = true; C.hitPlayer(m, 0.5, 6); }
          if (m.t <= 0) { m.st = 'recover'; m.t = 1.5; m.ghost = false; m.armor = false; m.rcd = 5; C.emit('mobLand', { m }); }
          return true;
        case 'recover': if (m.t <= 0) { m.st = 'chase'; m.cd = 0.3; } return true;
      }
      return false;
    };
    pebblit.fx = (m, dt) => {
      const ball = m.st === 'curl' || m.st === 'roll' || m.st === 'lunge';
      if (ball) { m.spin += dt * (m.st === 'lunge' ? 16 : 24); m.body.rotation.x = m.spin; m.sq.scale.setScalar(0.85); }
      else if (m.st === 'recover') { m.body.rotation.z = Math.sin(performance.now() / 90) * 0.2; m.sq.scale.set(1.08, 0.9, 1.08); }
      else m.spin = 0;
    };
  }

  function init(ctx) {
    C = ctx; scene = ctx.scene; lite = ctx.lite;
    initProjs(); patchOld();
    let seed = 4242;
    for (const id in D) {
      const d = D[id], taken = C.mobs.map(m => m.home);
      d.zones.forEach((z, zi) => {
        spawnPoints(z, taken, seed += 17).forEach(p => {
          const m = { id: C.mobs.length, T: d, root: new THREE.Group(), pack: id + zi, home: p };
          scene.add(m.root); d.build(m); C.mobs.push(m); taken.push(p);
          C.reset(m, p.x, p.z);
        });
      });
    }
  }
  const tick = dt => { clock += dt; tickProjs(dt); tickLobs(dt); };
  const hide = m => hideTele(m);
  const clear = () => { projs.forEach(p => { p.on = false; p.mesh.visible = false; }); lobs.forEach(p => { p.on = false; p.mesh.visible = false; p.ring.visible = false; }); };
  return { D, init, tick, clear, hide };
})();

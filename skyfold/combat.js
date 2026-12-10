// Skyfold combat: the SKILLS table (timing, range, effect, cost), player stats with base and job EXP, Mossbun monsters with
// telegraphed attacks, lock-on, input buffering and hit checks. Juice (sound, particles, hit-stop, shake) is done by game.js from emitted events.
window.COMBAT = (() => {
  const W = WORLD, PL = PLAYER, P = PL.P, FE = PL.FEEL, V3 = THREE.Vector3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrap = a => { a %= Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return a; };

  // ---------- skills: every attack is data. t in seconds from the press. ----------
  // wind: wind-up; hits: hit-check times ('land' = when a leap lands); dur: total; cancel: when the next action may start;
  // lunge: [from, to, m/s]; rise / slam: [t, vertical speed]; inv: untouchable window; range (m) and arc (deg) of the hit;
  // dmg: x attack; kb: knockback m/s; stop: hit-stop s; shake: camera shake; sp / cd / unlock (job level): skill costs.
  const G0 = { ay: 0, ap: -0.5, az: -0.2, wr: -1.0, tw: 0, ln: 0.1, cr: 0.3, la: -0.45, spin: 0 };
  const SKILLS = {
    slash1: { name: 'Slash', wind: 0.1, hits: [0.15], dur: 0.42, cancel: 0.24, lunge: [0.06, 0.2, 5], range: 2.2, arc: 130, dmg: 1, kb: 2.5, stop: 0.05, shake: 0.05, fx: 'slash', col: 0xffffff,
      keys: [[0, { ...G0, ay: -0.3, ap: -0.7 }], [0.1, { ay: -1.5, ap: -1.3, wr: -0.2, tw: -0.55, ln: 0, cr: 0.35 }], [0.19, { ay: 1.3, ap: -1.45, wr: -0.1, tw: 0.6, ln: 0.25, cr: 0.45 }], [0.42, { ay: 0.7, ap: -0.9, wr: -0.6, tw: 0.25, ln: 0.12, cr: 0.3 }]] },
    slash2: { name: 'Slash', wind: 0.08, hits: [0.15], dur: 0.42, cancel: 0.24, lunge: [0.05, 0.2, 5], range: 2.2, arc: 130, dmg: 1.1, kb: 2.5, stop: 0.05, shake: 0.05, fx: 'slash', col: 0xffffff,
      keys: [[0, { ...G0, ay: 0.9, ap: -1.0, tw: 0.3 }], [0.09, { ay: 1.6, ap: -1.25, wr: -0.15, tw: 0.6, ln: 0, cr: 0.35 }], [0.19, { ay: -1.4, ap: -1.5, wr: -0.1, tw: -0.65, ln: 0.25, cr: 0.45 }], [0.42, { ay: -0.6, ap: -0.9, wr: -0.6, tw: -0.25, ln: 0.12, cr: 0.3 }]] },
    slash3: { name: 'Finisher', wind: 0.2, hits: [0.26], dur: 0.64, cancel: 0.46, lunge: [0.14, 0.3, 7], range: 2.5, arc: 150, dmg: 1.7, kb: 7, stop: 0.09, shake: 0.14, fx: 'heavy', col: 0xfff1b8,
      keys: [[0, { ...G0, ay: -0.4 }], [0.18, { ay: 0, ap: -3.0, az: 0, wr: 0.4, tw: -0.2, ln: -0.2, cr: 0.1, la: -2.6 }], [0.28, { ap: -0.9, wr: -0.25, tw: 0.1, ln: 0.5, cr: 0.75, la: -0.8 }], [0.64, { ap: -0.7, wr: -0.6, ln: 0.2, cr: 0.35, la: -0.5 }]] },
    gale: { name: 'Gale Cut', sp: 8, cd: 3, unlock: 1, wind: 0.18, hits: [0.2, 0.26, 0.32, 0.38], once: true, dur: 0.64, cancel: 0.48, lunge: [0.16, 0.42, 26], inv: [0.14, 0.44],
      range: 1.7, arc: 220, dmg: 1.9, kb: 6, stop: 0.07, shake: 0.1, fx: 'gale', col: 0x9fe6ff, desc: 'Dash through enemies',
      keys: [[0, { ...G0 }], [0.16, { ay: -0.2, ap: 0.4, az: -0.3, wr: -1.3, tw: -0.5, ln: 0.15, cr: 0.7, la: -0.2 }], [0.22, { ay: 0, ap: -1.6, az: 0, wr: 0, tw: 0.15, ln: 0.45, cr: 0.6, la: 0.4 }], [0.44, { ap: -1.5, wr: 0, ln: 0.35, cr: 0.5 }], [0.64, { ap: -0.7, wr: -0.6, tw: 0, ln: 0.1, cr: 0.3, la: -0.45 }]] },
    whirl: { name: 'Whirlwind', sp: 12, cd: 5, unlock: 3, wind: 0.2, hits: [0.28, 0.44, 0.6], dur: 0.86, cancel: 0.7, range: 2.7, arc: 360, dmg: 0.9, kb: 4, stop: 0.04, shake: 0.07, fx: 'spin', col: 0xc8ffb0, desc: 'Spin and hit all around',
      keys: [[0, { ...G0 }], [0.2, { ay: -1.6, ap: -1.5, az: 0, wr: 0, tw: -0.3, ln: 0.15, cr: 0.55, la: -0.9, spin: -0.5 }], [0.7, { tw: 0, spin: 12.566 }], [0.86, { ay: -0.5, ap: -0.7, wr: -0.8, ln: 0.1, cr: 0.3, la: -0.45, spin: 12.566 }]] },
    skyfall: { name: 'Skyfall', sp: 15, cd: 7, unlock: 5, wind: 0.08, hits: ['land'], dur: 0.95, cancel: 0.82, rise: [0.08, 8.5], slam: [0.48, -22], inv: [0.05, 0.6],
      range: 3.6, arc: 360, dmg: 2.6, kb: 9, stop: 0.14, shake: 0.35, fx: 'slam', col: 0xffc94d, desc: 'Leap and smash the ground',
      keys: [[0, { ...G0, cr: 0.6 }], [0.14, { ap: -3.0, az: 0, wr: 0.4, ln: -0.25, cr: 0.05, la: -2.4 }], [0.46, { ap: -3.1, wr: 0.5, ln: -0.35 }], [0.56, { ap: -0.9, wr: -0.3, ln: 0.6, cr: 0.85, la: -0.6 }], [0.95, { ap: -0.7, wr: -0.6, ln: 0.2, cr: 0.35, la: -0.45 }]] },
  };
  const COMBO = ['slash1', 'slash2', 'slash3'], BAR = ['gale', 'whirl', 'skyfall'];
  for (const k in SKILLS) SKILLS[k].id = k;

  // ---------- stats, EXP and levels ----------
  const MAXJ = 10;
  const needB = L => Math.round(20 + 8 * L ** 1.5), needJ = J => Math.round(15 + 6 * J ** 1.5);
  const S = { lv: 1, exp: 0, jlv: 1, jexp: 0, hp: 100, sp: 30, maxHp: 100, maxSp: 30, atk: 10, cd: {}, auto: false, combo: 0, chainT: 0, buf: null, lock: null, calm: 99, deadT: -1, kills: 0, faints: 0, off: false };
  function derive(full) {
    S.maxHp = 100 + 12 * (S.lv - 1); S.maxSp = 30 + 4 * (S.lv - 1); S.atk = 10 + 2 * (S.lv - 1) + (S.jlv - 1);
    if (full) { S.hp = S.maxHp; S.sp = S.maxSp; } else { S.hp = Math.min(S.hp, S.maxHp); S.sp = Math.min(S.sp, S.maxSp); }
  }
  function gain(b, j) {
    S.exp += b; S.jexp += j; let up = 0, jup = 0;
    while (S.exp >= needB(S.lv) && S.lv < 99) { S.exp -= needB(S.lv); S.lv++; up++; }
    while (S.jlv < MAXJ && S.jexp >= needJ(S.jlv)) { S.jexp -= needJ(S.jlv); S.jlv++; jup++; }
    if (S.jlv >= MAXJ) S.jexp = 0;
    derive(false);
    if (up) { derive(true); emit('levelUp', { lv: S.lv }); }
    if (jup) emit('jobUp', { jlv: S.jlv, skills: BAR.map(k => SKILLS[k]).filter(k => k.unlock > S.jlv - jup && k.unlock <= S.jlv).map(k => k.name) });
  }
  const progress = () => ({ lv: S.lv, exp: S.exp, jlv: S.jlv, jexp: S.jexp });
  const int = (v, lo, hi, d) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;
  function restore(o) {
    o = o && typeof o === 'object' ? o : {};
    S.lv = int(o.lv, 1, 99, 1); S.jlv = int(o.jlv, 1, MAXJ, 1);
    S.exp = typeof o.exp === 'number' && isFinite(o.exp) ? Math.max(0, Math.min(needB(S.lv) - 1, Math.floor(o.exp))) : 0;
    S.jexp = typeof o.jexp === 'number' && isFinite(o.jexp) ? Math.max(0, Math.min(needJ(S.jlv) - 1, Math.floor(o.jexp))) : 0;
    derive(true); return progress();
  }

  // ---------- events for game.js ----------
  const events = [];
  const emit = (type, o = {}) => events.push(Object.assign({ type }, o));

  // ---------- Mossbun: a round moss bunny with leaf ears and a flower; hops, notices you, winds up, then body-slams ----------
  const MOB = { name: 'Mossbun', lv: 3, hp: 180, atk: 15, r: 0.55, sight: 9, chase: 3.3, wander: 1.3, wind: 0.7, lunge: 8.5, lungeT: 0.32, daze: 0.8, cd: [0.7, 1.2], exp: 14, jexp: 10, respawn: 25, leash: 20, poise: 40 };
  const mobs = [];
  let scene, lite;
  function buildMob(id) {
    const T = c => W.toon(c), ol = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
    const root = new THREE.Group(), sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
    const skin = T(0x6cc15a), belly = T(0xf4f0c8), dark = T(0x4f9a45), ear = T(0x8fd45f);
    const add = (g, m, p, x = 0, y = 0, z = 0, o = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = !lite; p.add(k); if (o) { const h = new THREE.Mesh(g, ol); h.scale.setScalar(o); k.add(h); } return k; };
    const b = add(new THREE.SphereGeometry(0.55, 20, 14), skin, body, 0, 0.5, 0, 1.06); b.scale.set(1, 0.86, 1);
    const bl = add(new THREE.SphereGeometry(0.4, 16, 10), belly, body, 0, 0.42, 0.24); bl.scale.set(1, 0.85, 0.6);
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; add(new THREE.SphereGeometry(0.1, 8, 6), dark, body, Math.cos(a) * 0.42, 0.72 + (i % 2) * 0.08, Math.sin(a) * 0.3 - 0.2).scale.set(1, 0.5, 1); }
    const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.2, 0.18, 0, 0.55); leaf.quadraticCurveTo(-0.2, 0.18, 0, 0);
    const lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.04, bevelEnabled: false }); lg.translate(0, 0, -0.02);
    const ears = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.22 * s, 0.85, -0.02); body.add(g); add(lg, ear, g, 0, 0, 0, 1.05).rotation.y = 0.3 * s; g.rotation.z = -0.35 * s; return g; });
    const flower = new THREE.Group(); flower.position.set(0.05, 0.98, 0.08); body.add(flower);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.SphereGeometry(0.06, 8, 6), T(0xffb8d4), flower, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07).scale.set(1, 0.5, 1); }
    add(new THREE.SphereGeometry(0.045, 8, 6), T(0xffe38a), flower, 0, 0.02, 0);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x2c2340 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), cheek = new THREE.MeshBasicMaterial({ color: 0xff9f9a, transparent: true, opacity: 0.75 });
    const eyes = [-1, 1].map(s => { const e = add(new THREE.SphereGeometry(0.07, 10, 8), eyeM, body, 0.17 * s, 0.6, 0.45); e.scale.set(0.8, 1.15, 0.5); add(new THREE.SphereGeometry(0.022, 6, 4), glint, e, 0.02 * s, 0.03, 0.05); return e; });
    for (const s of [-1, 1]) { const c = add(new THREE.CircleGeometry(0.06, 10), cheek, body, 0.3 * s, 0.48, 0.42); c.rotation.y = 0.55 * s; }
    const brows = [-1, 1].map(s => { const k = add(new THREE.BoxGeometry(0.14, 0.03, 0.02), eyeM, body, 0.17 * s, 0.74, 0.46); k.rotation.z = 0.45 * s; k.visible = false; return k; });
    const feet = [-1, 1].map(s => add(new THREE.SphereGeometry(0.13, 10, 8), dark, sq, 0.24 * s, 0.08, 0.12, 1.08));
    feet.forEach(f => f.scale.set(1, 0.6, 1.3));
    // telegraph: a ground ring that fills during the wind-up; a shadow blob
    const tele = FX.ringMesh(0xff3b2f, 0); root.add(tele); tele.position.y = 0.06;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 18), new THREE.MeshBasicMaterial({ map: W.softTex('rgba(44,35,64,0.5)', 'rgba(44,35,64,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; root.add(shadow);
    scene.add(root);
    return { id, root, sq, body, ears, flower, eyes, brows, feet, tele, mats: [skin, belly, dark, ear] };
  }
  // flat, open, grassy spots away from the start, the tower and other monsters
  function spawnPoints() {
    let seed = 99; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const pts = [], want = [[0, 0, 52, 6], [125, 0, 18, 2]];
    for (const [cx, cz, R, n] of want) {
      let got = 0;
      for (let k = 0; k < 3000 && got < n; k++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = W.sample(x, z, true);
        if (s.h <= W.NONE || s.ny < 0.94 || s.h > 8) continue;
        if (Math.hypot(x - W.SPAWN.x, z - W.SPAWN.z) < 14 || pts.some(p => Math.hypot(p.x - x, p.z - z) < 11)) continue;
        let ok = true; for (let j = 0; j < 12 && ok; j++) { const b = j / 12 * Math.PI * 2, g = W.groundAt(x + Math.cos(b) * 5, z + Math.sin(b) * 5, s.h + 1.5); ok = g.y > W.NONE && Math.abs(g.y - s.h) < 1.2 && g.ny > 0.8; }
        if (!ok || W.query(x, s.h + 0.7, z, 0.7).d < 0.7) continue;
        pts.push({ x, z }); got++;
      }
    }
    return pts;
  }
  function resetMob(m, x, z) {
    const g = W.groundAt(x, z);
    Object.assign(m, { x, z, y: g.y, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: Math.random() * 6.28, st: 'idle', t: rnd(0.5, 2), hp: MOB.hp, maxHp: MOB.hp, alive: true, flash: 0, cd: 0,
      hitDone: false, aggro: false, hop: Math.random() * 6, wx: x, wz: z, squash: 1, sqv: 0, shown: 0, dmgT: 0, armor: false, air: false });
    m.root.visible = true; m.root.scale.setScalar(1);
  }
  function init(sc, isLite) {
    scene = sc; lite = isLite;
    spawnPoints().forEach((p, i) => { const m = buildMob(i); m.home = p; resetMob(m, p.x, p.z); mobs.push(m); });
  }

  // ---------- monster movement and AI ----------
  // a step that refuses cliffs, walls and water: the new spot needs gentle ground within 0.8 m of the current height
  function moveMob(m, dx, dz) {
    const nx = m.x + dx, nz = m.z + dz, g = W.groundAt(nx, nz, m.y + 0.9);
    if (g.y <= W.NONE || g.ny < 0.7 || Math.abs(g.y - m.y) > 0.8) return false;
    const q = W.query(nx, g.y + 0.6, nz, MOB.r);
    if (q.col && q.d < MOB.r) { m.x = nx + q.nx * (MOB.r - q.d); m.z = nz + q.nz * (MOB.r - q.d); }
    else { m.x = nx; m.z = nz; }
    const g2 = W.groundAt(m.x, m.z, m.y + 0.9); if (g2.y > W.NONE) m.gy = g2.y;
    return true;
  }
  const faceTo = (m, x, z, rate, dt) => { const d = wrap(Math.atan2(x - m.x, z - m.z) - m.yaw); m.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d); };
  function mobStep(m, dt) {
    m.px = m.x; m.py = m.y; m.pz = m.z;   // previous step, for smooth rendering between steps
    if (!m.alive) { m.t -= dt; if (m.t <= 0) { resetMob(m, m.home.x, m.home.z); emit('mobSpawn', { m }); } return; }
    m.poise = Math.max(0, (m.poise || 0) - 12 * dt); m.t -= dt; m.cd -= dt; m.flash = Math.max(0, m.flash - dt * 5); m.dmgT -= dt;
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, dist = Math.hypot(dx, dz), dy = P.pos.y - m.y, homeD = Math.hypot(m.x - m.home.x, m.z - m.home.z);
    const canSee = !P.dead && !S.off && dist < MOB.sight && Math.abs(dy) < 4 && P.state !== 'glide';
    let speed = 0;
    switch (m.st) {
      case 'idle': if (m.t <= 0) { const a = Math.random() * 6.28, d = rnd(1.5, 5); m.wx = m.home.x + Math.cos(a) * d; m.wz = m.home.z + Math.sin(a) * d; m.st = 'wander'; m.t = 4; } break;
      case 'wander': { faceTo(m, m.wx, m.wz, 4, dt); speed = MOB.wander; if (Math.hypot(m.wx - m.x, m.wz - m.z) < 0.5 || m.t <= 0) { m.st = 'idle'; m.t = rnd(1, 3); } break; }
      case 'notice': faceTo(m, P.pos.x, P.pos.z, 8, dt); if (m.t <= 0) { m.st = 'chase'; m.cd = 0.4; } break;
      case 'chase': {
        if (P.dead || S.off || dist > 16 || homeD > MOB.leash) { m.st = 'return'; m.aggro = false; break; }
        faceTo(m, P.pos.x, P.pos.z, 6, dt); speed = dist > 2 ? MOB.chase : 0;
        if (dist < 2.5 && m.cd <= 0 && Math.abs(dy) < 1.6) { m.st = 'wind'; m.t = MOB.wind; m.armor = true; emit('mobWind', { m }); }
        break;
      }
      case 'wind': faceTo(m, P.pos.x, P.pos.z, 3.5, dt); if (m.t <= 0) { m.st = 'lunge'; m.t = MOB.lungeT; m.hitDone = false; m.vy = 4.2; m.air = true; emit('mobLunge', { m }); } break;
      case 'lunge': {
        const sp = MOB.lunge * (0.4 + 0.6 * m.t / MOB.lungeT); if (!moveMob(m, Math.sin(m.yaw) * sp * dt, Math.cos(m.yaw) * sp * dt)) m.t = Math.min(m.t, 0.05);
        if (!m.hitDone && dist < MOB.r + 0.55 && dy > -1 && dy < 1.4) { m.hitDone = true; hitPlayer(m); }
        if (m.t <= 0) { m.st = 'daze'; m.t = MOB.daze; m.armor = false; m.cd = rnd(...MOB.cd); emit('mobLand', { m }); }
        break;
      }
      case 'daze': if (m.t <= 0) m.st = 'chase'; break;
      case 'stagger': if (m.t <= 0) m.st = 'chase'; break;
      case 'return': { faceTo(m, m.home.x, m.home.z, 6, dt); speed = 3.5; m.hp = Math.min(m.maxHp, m.hp + 20 * dt); if (homeD < 1) { m.st = 'idle'; m.t = 1; m.hp = m.maxHp; } break; }
    }
    if (!m.aggro && canSee && (m.st === 'idle' || m.st === 'wander')) { m.aggro = true; m.st = 'notice'; m.t = 0.55; m.vy = 3; m.air = true; emit('mobNotice', { m }); }
    // hop locomotion: a bounce per stride; knockback decays; the body never leaves gentle ground
    if (speed > 0) { m.hop += dt * speed * 2.4; moveMob(m, Math.sin(m.yaw) * speed * dt, Math.cos(m.yaw) * speed * dt); }
    if (Math.abs(m.kx) + Math.abs(m.kz) > 0.05) { moveMob(m, m.kx * dt, m.kz * dt); const k = Math.exp(-dt * 7); m.kx *= k; m.kz *= k; }
    // keep apart from each other and from the player
    for (const o of mobs) if (o !== m && o.alive) { const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez); if (e < 1.15 && e > 1e-3) moveMob(m, ex / e * (1.15 - e) * 0.5, ez / e * (1.15 - e) * 0.5); }
    if (dist < 0.95 && dist > 1e-3 && Math.abs(dy) < 1.5 && m.st !== 'lunge') moveMob(m, -dx / dist * (0.95 - dist), -dz / dist * (0.95 - dist));
    const gy = W.groundAt(m.x, m.z, m.y + 0.9).y;
    if (m.air) { m.vy -= 22 * dt; m.y += m.vy * dt; if (m.y <= gy && m.vy < 0) { m.y = gy; m.air = false; m.vy = 0; } }
    else if (gy > W.NONE) m.y += (gy - m.y) * Math.min(1, dt * 20);
  }
  function hitPlayer(m) {
    if (P.dead || S.off) return;
    if (P.inv) { emit('dodged', { m }); return; }
    const dmg = Math.max(1, Math.round(MOB.atk * rnd(0.9, 1.1)));
    S.hp = Math.max(0, S.hp - dmg); S.calm = 0;
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, l = Math.hypot(dx, dz) || 1;
    emit('hurt', { m, dmg, x: P.pos.x, y: P.pos.y + 1, z: P.pos.z });
    if (S.hp <= 0) faint(); else PL.hurt(dx / l, dz / l, 6);
  }
  function faint() { P.dead = true; PL.knockDown(99); S.deadT = 0; S.faints++; S.lock = null; S.buf = null; emit('faint'); }

  // ---------- player actions ----------
  const canAct = () => !P.dead && (P.state === 'ground' || (P.state === 'act' && P.act.t >= P.act.sk.cancel && !P.act.air) || (P.state === 'dodge' && P.dodge.t > FE.dodgeT - 0.1));
  function aimYaw(ix, iz) {   // lock target; else the nearest monster in front (soft lock); else the stick direction
    if (S.lock && S.lock.alive) return Math.atan2(S.lock.x - P.pos.x, S.lock.z - P.pos.z);
    const want = Math.hypot(ix, iz) > 0.1 ? Math.atan2(ix, iz) : P.yaw; let best = null, bs = 1e9;
    for (const m of mobs) {
      if (!m.alive) continue; const d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z); if (d > 4.5 || Math.abs(m.y - P.pos.y) > 2) continue;
      const a = Math.abs(wrap(Math.atan2(m.x - P.pos.x, m.z - P.pos.z) - want)); if (a > 1.3) continue;
      const s = d + a * 2.5; if (s < bs) { bs = s; best = m; }
    }
    return best ? Math.atan2(best.x - P.pos.x, best.z - P.pos.z) : (Math.hypot(ix, iz) > 0.1 ? want : null);
  }
  function tryAction(b, ix, iz) {
    if (b.kind === 'dodge') {
      if (!(P.state === 'ground' || (P.state === 'act' && P.act.t >= Math.min(P.act.sk.cancel, lastHit(P.act.sk) + 0.06) && !P.act.air)) || P.exhausted || P.dead) return false;
      PL.startDodge(ix, iz); S.combo = 0; return true;
    }
    if (!canAct()) return false;
    if (b.kind === 'attack') {
      const chain = P.state === 'act' && COMBO.includes(P.act.sk.id) || S.chainT > 0;
      S.combo = chain ? (S.combo + 1) % COMBO.length : 0;
      const sk = SKILLS[COMBO[S.combo]];
      PL.startAct(sk, aimYaw(ix, iz)); S.chainT = 0; emit('swing', { sk }); return true;
    }
    const sk = SKILLS[BAR[b.i]];
    if (S.jlv < sk.unlock) { emit('deny', { why: `${sk.name} unlocks at job level ${sk.unlock}` }); return true; }
    if ((S.cd[sk.id] || 0) > 0) { emit('deny', { why: `${sk.name} is recharging` }); return true; }
    if (S.sp < sk.sp) { emit('deny', { why: 'Not enough SP' }); return true; }
    S.sp -= sk.sp; S.cd[sk.id] = sk.cd; S.combo = 0;
    PL.startAct(sk, aimYaw(ix, iz)); emit('cast', { sk }); return true;
  }
  const lastHit = sk => sk.hits.reduce((a, h) => h === 'land' ? Math.max(a, 0.6) : Math.max(a, h), 0);

  // hit checks for the current action at its hit times
  function actHits(dt) {
    const A = P.act; if (!A || P.state !== 'act') return;
    const sk = A.sk;
    sk.hits.forEach((h, hi) => {
      const due = h === 'land' ? A.landed >= 0 : A.t >= h;
      if (!due || A.done['h' + hi]) return; A.done['h' + hi] = true;
      let n = 0; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
      for (const m of mobs) {
        if (!m.alive || (sk.once && A.done[m.id])) continue;
        const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz), dy = m.y - P.pos.y;
        if (d - MOB.r > sk.range || dy > 1.8 || dy < -2.2) continue;
        if (sk.arc < 360 && d > 0.9 && Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) > sk.arc * Math.PI / 360) continue;
        A.done[m.id] = true; n++;
        damageMob(m, sk, d > 1e-3 ? dx / d : fx, d > 1e-3 ? dz / d : fz);
      }
      emit('strike', { sk, n, hi, x: P.pos.x + fx * 1.2, y: P.pos.y + 0.9, z: P.pos.z + fz * 1.2 });
    });
  }
  function damageMob(m, sk, nx, nz) {
    const crit = Math.random() < 0.1, dmg = Math.max(1, Math.round(S.atk * sk.dmg * rnd(0.9, 1.1) * (crit ? 1.5 : 1)));
    m.hp -= dmg; m.flash = 1; m.dmgT = 4; m.squash = 0.7; m.sqv = 0;
    const kb = sk.kb * (m.armor ? 0.25 : 1); m.kx = nx * kb; m.kz = nz * kb;
    if (!m.aggro) { m.aggro = true; }
    m.poise += dmg + sk.kb * 3;   // light hits chip; a heavy hit or a run of hits staggers (wind-ups have armor)
    if (!m.armor && m.hp > 0 && m.poise >= MOB.poise) { m.st = 'stagger'; m.t = 0.35; m.poise = 0; }
    const kill = m.hp <= 0;
    emit('hit', { m, sk, dmg, crit, kill, x: m.x, y: m.y + 0.6, z: m.z });
    if (kill) {
      m.alive = false; m.t = MOB.respawn; m.hp = 0; S.kills++;
      if (S.lock === m) { S.lock = null; const nx2 = pickLock(10, true); if (nx2) S.lock = nx2; else emit('unlock'); }
      emit('kill', { m, exp: MOB.exp, jexp: MOB.jexp, x: m.x, y: m.y + 0.5, z: m.z });
      gain(MOB.exp, MOB.jexp);
    }
  }
  // lock-on: the monster nearest the centre of the view (within 18 m)
  function pickLock(maxD = 18, near) {
    let best = null, bs = 1e9; const cy = CAMERA.yaw;
    for (const m of mobs) {
      if (!m.alive || m === S.lock) continue; const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > maxD || Math.abs(m.y - P.pos.y) > 8) continue;
      const a = Math.abs(wrap(Math.atan2(dx, dz) - cy)); if (!near && a > 1.4) continue;
      const s = d * (near ? 1 : 0.4) + a * 6; if (s < bs) { bs = s; best = m; }
    }
    return best;
  }

  // ---------- per step ----------
  const lockV = new V3();
  // before the player moves: buffer presses, start actions, face the target
  function pre(dt, inp) {
    const fx = Math.sin(CAMERA.yaw), fz = Math.cos(CAMERA.yaw), ix = fx * inp.ay - fz * inp.ax, iz = fz * inp.ay + fx * inp.ax;
    if (inp.lock) {
      if (S.lock) { const n = pickLock(18); S.lock = null; if (n && inp.cycle) S.lock = n; emit(S.lock ? 'lock' : 'unlock'); }
      else { S.lock = pickLock(18) || pickLock(12, true); emit(S.lock ? 'lock' : 'noLock'); }
    }
    if (inp.auto) {   // auto attack: needs a target, so it locks the nearest one if nothing is locked
      S.auto = !S.auto;
      if (S.auto && !S.lock) S.lock = pickLock(18) || pickLock(12, true);
      if (S.auto && !S.lock) { S.auto = false; emit('noLock'); } else emit('auto', { on: S.auto });
    }
    if (S.lock && (!S.lock.alive || Math.hypot(S.lock.x - P.pos.x, S.lock.z - P.pos.z) > 24 || P.dead)) { S.lock = null; emit('unlock'); }
    if (S.auto && (P.dead || (!S.lock && !(S.lock = pickLock(10, true))))) { if (P.dead) { S.auto = false; emit('auto', { on: false }); } }
    // auto: with no stick input, walk to the target and keep swinging; steering, jumping or a dodge always wins
    if (S.auto && S.lock && !P.dead && Math.hypot(inp.ax, inp.ay) < 0.1 && (P.state === 'ground' || P.state === 'act')) {
      const dx = S.lock.x - P.pos.x, dz = S.lock.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > 2.1 && P.state === 'ground') { const ux = dx / d, uz = dz / d; inp.ay = ux * fx + uz * fz; inp.ax = -ux * fz + uz * fx; inp.sprint = inp.sprint || d > 7; }
      if (d < 2.6 && Math.abs(S.lock.y - P.pos.y) < 1.8 && !S.buf && !inp.drop) S.buf = { kind: 'attack', t: 0.2 };
    }
    if (inp.lock && !S.lock && S.auto) { S.auto = false; emit('auto', { on: false }); }
    if (inp.attack) S.buf = { kind: 'attack', t: 0.35 };
    else if (inp.skill) S.buf = { kind: 'skill', i: inp.skill - 1, t: 0.35 };
    else if (inp.drop && P.state !== 'climb') S.buf = { kind: 'dodge', t: 0.25 };
    if (S.buf) { if (tryAction(S.buf, ix, iz)) S.buf = null; else if ((S.buf.t -= dt) <= 0) S.buf = null; }
    P.faceYaw = S.lock && (P.state === 'ground') ? Math.atan2(S.lock.x - P.pos.x, S.lock.z - P.pos.z) : null;
  }
  // after the player moves: hits, monsters, regen, death
  function step(dt) {
    actHits(dt);
    if (P.state !== 'act') { S.chainT = Math.max(0, S.chainT - dt); } else S.chainT = 0.3;
    for (const k in S.cd) S.cd[k] = Math.max(0, S.cd[k] - dt);
    for (const m of mobs) mobStep(m, dt);
    S.calm += dt;
    if (!P.dead) { S.sp = Math.min(S.maxSp, S.sp + (1 + S.lv * 0.1) * dt); if (S.calm > 6) S.hp = Math.min(S.maxHp, S.hp + S.maxHp * 0.03 * dt); }
    if (P.dead) {
      S.deadT += dt; P.fade = Math.min(1, Math.max(0, (S.deadT - 1.4) / 0.5));
      if (S.deadT >= 2) {   // wake up at the start; a little EXP is lost
        S.exp = Math.max(0, S.exp - Math.round(needB(S.lv) * 0.05)); P.dead = false; S.deadT = -1; derive(true); S.calm = 99;
        PL.place(W.SPAWN.x, W.SPAWN.z, W.SPAWN.yaw); P.respawn = -0.5; P.fade = 1;
        for (const m of mobs) if (m.alive) { m.st = 'return'; m.aggro = false; }
        emit('wake');
      }
    }
    if (S.lock) lockV.set(S.lock.x, S.lock.y + 0.6, S.lock.z);
    CAMERA.lockOn = S.lock ? lockV : null;
  }
  // landing from a big fall hurts; a very big one knocks you down (never kills)
  function onLand(e) {
    if (S.off || !(e.fall > FE.fallHurt)) return;
    const dmg = Math.min(S.hp - 1, Math.round(S.maxHp * Math.min(0.8, (e.fall - FE.fallHurt) / 25 + 0.1)));
    if (dmg > 0) { S.hp -= dmg; S.calm = 0; emit('fallHurt', { dmg, ko: e.fall > FE.fallKO, x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }); }
    if (e.fall > FE.fallKO) PL.knockDown(1.3);
  }

  // ---------- render: monster animation (squash, hop, ears, flash, telegraph) ----------
  const tmpC = new THREE.Color(), RED = new THREE.Color(0xff5a4f), WHITE = new THREE.Color(0xffffff);
  function animate(dt, t, alpha = 1) {
    for (const m of mobs) {
      if (!m.alive) {
        if (m.root.visible) { const k = m.root.scale.x - dt * 7; if (k <= 0.05) m.root.visible = false; else { m.root.scale.setScalar(k); m.root.position.y += dt * 1.5; } }
        continue;
      }
      const a = m.px === undefined || Math.hypot(m.x - m.px, m.z - m.pz) > 3 ? 1 : alpha;
      m.root.position.set(m.px + (m.x - m.px) * a, m.py + (m.y - m.py) * a, m.pz + (m.z - m.pz) * a);
      m.ry = m.ry === undefined ? m.yaw : m.ry + wrap(m.yaw - m.ry) * (1 - Math.exp(-dt * 18)); m.root.rotation.y = m.ry;   // eased render yaw
      if (m === S.lock) lockV.set(m.root.position.x, m.root.position.y + 0.6, m.root.position.z);
      const moving = m.st === 'wander' || m.st === 'chase' || m.st === 'return', hop = moving ? Math.abs(Math.sin(m.hop)) : 0;
      let target = 1 + (moving ? (hop > 0.85 ? 0.08 : -0.06 * (1 - hop)) : Math.sin(t * 2.5 + m.id) * 0.03);
      if (m.st === 'wind') target = 0.72 + Math.sin(t * 40) * 0.03;
      if (m.st === 'lunge') target = 1.18; if (m.st === 'daze') target = 0.92;
      m.sqv += ((target - m.squash) * 240 - m.sqv * 14) * dt; m.squash += m.sqv * dt;
      const s = Math.max(0.55, Math.min(1.4, m.squash)); m.sq.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      m.hb = (m.hb || 0) + ((moving ? hop * 0.28 : 0) - (m.hb || 0)) * (1 - Math.exp(-dt * 25)); m.body.position.y = m.hb;
      m.bx = (m.bx || 0) + ((m.st === 'lunge' ? 0.5 : m.st === 'wind' ? -0.25 : m.st === 'stagger' ? -0.4 : 0) - (m.bx || 0)) * (1 - Math.exp(-dt * 16)); m.body.rotation.x = m.bx;   // leans ease in and out
      m.body.rotation.z = m.st === 'daze' ? Math.sin(t * 9) * 0.15 : m.st === 'wind' ? Math.sin(t * 50) * 0.05 : 0;
      m.ears.forEach((e, i) => { e.rotation.z = (i ? 0.35 : -0.35) * (m.st === 'wind' ? 0.3 : 1) + Math.sin(t * 6 + i + m.hop) * 0.12 * (moving ? 2 : 0.6); e.rotation.x = m.st === 'lunge' ? -0.8 : moving ? -0.3 * hop : 0; });
      m.flower.rotation.y += dt * (m.st === 'daze' ? 9 : 0.6);
      m.brows.forEach(b => { b.visible = m.aggro; });
      const blink = (t * 0.7 + m.id * 0.37) % 3 < 0.07; m.eyes.forEach(e => { e.scale.y = blink || m.st === 'daze' ? 0.2 : 1.15; });
      // white flash when hit, pulsing red while winding up
      const wind = m.st === 'wind' ? 1 - m.t / MOB.wind : 0, red = wind > 0 ? 0.25 + 0.35 * Math.abs(Math.sin(t * (8 + wind * 18))) : 0;
      for (const mt of m.mats) { mt.emissive = mt.emissive || new THREE.Color(); tmpC.setRGB(0, 0, 0).lerp(RED, red).lerp(WHITE, m.flash * 0.9); mt.emissive.copy(tmpC); }
      m.tele.visible = wind > 0; if (wind > 0) { const r = 0.5 + wind * 0.75; m.tele.scale.set(r, r * 1.6, 1); m.tele.material.opacity = 0.2 + wind * 0.5; m.tele.position.set(0, 0.06, 1.3); }
    }
  }

  return { SKILLS, COMBO, BAR, MOB, S, mobs, events, init, pre, step, animate, onLand, gain, progress, restore, needB, needJ, derive, pickLock, faint, damageMob, emit };
})();

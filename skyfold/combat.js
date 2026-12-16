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
  // basic attack pace (John: one attack per 2 s to start, faster with Swift, job and gear, never quicker than 0.6 s); hits land harder to match
  const ATK_BASE = 1.2, ATK_MIN = 0.55, BASIC_DMG = 0.8,   // John 2026-12-12: snappier Lv 1 recharge (was 2 s); basic hits x0.8 so mashing DPS rises ~1.3x, not 1.7x
    MOB_ATK = 0.7, MOB_HP = 1.0, POTION_DROP = 1.0;   // John 2026-12-12 "too easy" (Phase 1 balance): was 0.6 / 0.88 / 1.3 (v1.1.0), v1.0 was 0.7 / 1 / 1
      // John 2026-12-11 "difficulty a bit lower": monsters hit ~14 % softer, have 12 % less HP, drop potions 30 % more often
  // Phase 1 feel (2026-12-12): hold Attack to charge a heavy version of the weapon's finisher; a dodge just before a hit is a Perfect dodge
  // (monsters slow down, the next attack is a sure crit); rare Elite monsters (gold aura, tougher, better rewards)
  const CHG = { min: 0.35, full: 0.85, walk: 0.4, mul: [0.85, 1.2] };   // seconds held after the swing ends; damage x the finisher's (partial ~1.4x, full ~2x a basic hit); the release restarts the attack recharge
  const PERFECT = { win: 0.2, slow: 0.35, slowT: 0.9, counterT: 2.2, sp: 4, cd: 0.6 };   // dodge age when the hit lands; monster time scale; counter window
  const ELITE = { chance: 0.07, hp: 3, atk: 1.5, poise: 2, exp: 3, big: 1.18 };
  // level gap (John 2026-12-12 "levels should matter"): gap = monster level - your base level
  // within +-3 levels nothing changes (the start zone is Lv 3-6 while you start at 1); past that each level counts
  const GAP = { free: 3, hurtUp: 0.08, hurtDown: 0.05, dealDown: 0.06, dealUp: 0.03, hit: 0.03, expFree: 5, expDrop: 0.15 };
  const gapRaw = m => ((m && m.T && m.T.lv) || S.lv) - S.lv;
  const gapOf = m => { const g = gapRaw(m); return Math.sign(g) * Math.max(0, Math.abs(g) - GAP.free); };
  const gapHurt = m => { const g = gapOf(m); return g > 0 ? 1 + GAP.hurtUp * g : Math.max(0.5, 1 + GAP.hurtDown * g); };   // +8 % per level past the free band above you, -5 % below (min half)
  const gapDeal = m => { const g = gapOf(m); return g > 0 ? Math.max(0.35, 1 - GAP.dealDown * g) : Math.min(1.25, 1 - GAP.dealUp * g); };   // -6 % per level above (min 35 %), +3 % per level below (max +25 %)
  const gapExp = m => { const g = gapRaw(m) + GAP.expFree; return g >= 0 ? 1 : Math.max(0.1, 1 + GAP.expDrop * g); };   // more than 5 levels below you: -15 % EXP per level (min 10 %)
  const LV_ATK = 1.5;   // attack per base level (was 2): stat points (Might) and weapons matter more
  const atkInterval = speed => Math.max(ATK_MIN, ATK_BASE / Math.max(0.1, speed));
  for (const k in SKILLS) SKILLS[k].id = k;
  SKILLS.slash1.type = SKILLS.slash2.type = SKILLS.slash3.type = 'slash'; SKILLS.gale.type = SKILLS.whirl.type = 'wind'; SKILLS.skyfall.type = 'impact';   // damage types: monsters resist or are weak to them (T.res)

  // ---------- stats, EXP and levels ----------
  const maxJ = () => JOBS.maxJ();   // 10 for the Novice, 40 after the job change (jobs.js)
  // ---------- levelling pace: tune here (John, 2026-12-10: slower; quick early levels, a long grind after the job change) ----------
  // EXP needed for the next level = (20 + 8 * L^1.5) * mult, times (1 + late * (L - 9)) from level 10 on. Kills give their EXP times killExp / killJexp.
  // Target: base 10 in ~90-120 min, job 10 a bit longer than base 10, later levels much slower.
  const PACE = { mult: 3, late: 0.15, jobMult: 3, jobLate: 0.25, killExp: 0.85, killJexp: 0.85 };
  const curve = (L, m, late) => Math.round((20 + 8 * L ** 1.5) * m * (L >= 10 ? 1 + late * (L - 9) : 1));
  const needB = L => curve(L, PACE.mult, PACE.late), needJ = J => curve(J, PACE.jobMult, PACE.jobLate);
  const killExp = T => Math.max(1, Math.round(T.exp * PACE.killExp)), killJexp = T => Math.max(1, Math.round(T.jexp * PACE.killJexp));
  const S = { atkCd: 0, atkInt: ATK_BASE, lv: 1, exp: 0, jlv: 1, jexp: 0, hp: 100, sp: 30, maxHp: 100, maxSp: 30, atk: 10, def: 0, b: null, weak: 0, sit: false, cd: {}, auto: false, combo: 0, chainT: 0, buf: null, lock: null, chg: 0, chgFull: false, slow: 0, counter: 0, ctrAct: null, pdCd: 0, calm: 99, deadT: -1, kills: 0, faints: 0, off: false };
  function derive(full) {
    // job gear: pieces the job can't use come off (older saves, job changes); a wrong weapon swaps for one it can use
    const L = LOOT.L; for (const sl in L.eq) { const g = L.eq[sl] === null || L.eq[sl] === undefined ? null : L.gear[L.eq[sl]]; if (!g || GEAR.canUse(LOOT.ITEMS[g.id])) continue;
      if (sl !== 'weapon') { L.eq[sl] = null; continue; }
      let gi = L.gear.findIndex(q => LOOT.ITEMS[q.id] && GEAR.info(q.id) && GEAR.info(q.id).slot === 'weapon' && GEAR.canUse(LOOT.ITEMS[q.id]));
      if (gi < 0) { LOOT.add('sword', 1); gi = L.gear.length - 1; } if (GEAR.canUse(LOOT.ITEMS[L.gear[gi].id])) L.eq.weapon = gi; }
    const b = S.b = LOOT.bonus();   // gear, cards and stat points
    const jb = JOBS.bonus();   // job: attack from job level, HP/SP multipliers, defense, attack speed
    S.maxHp = Math.round((100 + 12 * (S.lv - 1) + b.hpFlat) * b.hpMul * jb.hp); S.maxSp = Math.round((30 + 4 * (S.lv - 1)) * b.spMul * jb.sp);
    S.atk = 10 + LV_ATK * (S.lv - 1) + jb.atk + b.atk; S.def = b.def + jb.def; P.aspd = S.aspd = b.aspd * jb.aspd; S.atkInt = atkInterval(S.aspd / JOBS.BASE_ASPD);
    PL.setGear(); JOBS.afterGear();
    if (full) { S.hp = S.maxHp; S.sp = S.maxSp; } else { S.hp = Math.min(S.hp, S.maxHp); S.sp = Math.min(S.sp, S.maxSp); }
  }
  function gain(b, j) {
    S.exp += b; S.jexp += j; let up = 0, jup = 0;
    while (S.exp >= needB(S.lv) && S.lv < 99) { S.exp -= needB(S.lv); S.lv++; up++; }
    while (S.jlv < maxJ() && S.jexp >= needJ(S.jlv)) { S.jexp -= needJ(S.jlv); S.jlv++; jup++; }
    if (S.jlv >= maxJ()) S.jexp = 0;
    derive(false);
    if (up) { derive(true); emit('levelUp', { lv: S.lv }); }
    if (jup) emit('jobUp', { jlv: S.jlv, skills: JOBS.newSkills(S.jlv - jup, S.jlv) });
  }
  const progress = () => ({ lv: S.lv, exp: S.exp, jlv: S.jlv, jexp: S.jexp, job: S.job, trialWon: S.trialWon, loot: LOOT.save(), quests: window.QUESTS ? QUESTS.save() : undefined });
  const int = (v, lo, hi, d) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;
  function restore(o) {
    o = o && typeof o === 'object' ? o : {};
    cancelCharge();
    S.counter = S.slow = S.pdCd = 0;
    S.ctrAct = S.buf = null;
    S.auto = false; S.lock = null;
    S.atkCd = 0; S.chainT = 0; S.combo = 0;
    JOBS.restore(o); S.lv = int(o.lv, 1, 99, 1); S.jlv = int(o.jlv, 1, maxJ(), 1);
    S.exp = typeof o.exp === 'number' && isFinite(o.exp) ? Math.max(0, Math.min(needB(S.lv) - 1, Math.floor(o.exp))) : 0;
    S.jexp = typeof o.jexp === 'number' && isFinite(o.jexp) ? Math.max(0, Math.min(needJ(S.jlv) - 1, Math.floor(o.jexp))) : 0;
    LOOT.load(o.loot, S.lv); if (window.QUESTS) QUESTS.load(o.quests); derive(true); return progress();
  }

  // ---------- events for game.js ----------
  const events = [];
  const emit = (type, o = {}) => events.push(Object.assign({ type }, o));

  // ---------- monsters: data per type. atkType 'lunge' = wind up then charge/slam; 'burst' = wind up then a spore ring around itself ----------
  // drops: [item, chance] (Luck raises the chance); glints: [min, max]; def cuts damage taken by 50 / (50 + def)
  const MOBS = {
    mossbun: { name: 'Mossbun', lv: 3, hp: 180, atk: 15, def: 0, r: 0.55, sight: 9, chase: 3.3, wander: 1.3, wind: 0.7, atkType: 'lunge', reach: 2.5, lunge: 8.5, lungeT: 0.32, hopV: 4.2,
      daze: 0.8, cd: [0.7, 1.2], exp: 14, jexp: 10, respawn: 25, leash: 20, poise: 40, glints: [3, 8],
      drops: [['moss', 0.55], ['petal', 0.3], ['red', 0.12], ['mossblade', 0.015], ['charm', 0.012], ['leafcap', 0.012], ['mosscape', 0.01], ['c_mossbun', 0.004]] },
    puffcap: { name: 'Puffcap', lv: 5, hp: 260, atk: 20, def: 4, r: 0.6, sight: 8, chase: 2.6, wander: 1.0, wind: 0.95, atkType: 'burst', reach: 2.2, burstR: 2.7,
      daze: 1.0, cd: [1.2, 1.8], exp: 24, jexp: 16, respawn: 30, leash: 18, poise: 60, glints: [6, 14],
      drops: [['spore', 0.5], ['blue', 0.15], ['red', 0.1], ['tunic', 0.02], ['leafboots', 0.015], ['twigstaff', 0.015], ['dewdrop', 0.012], ['c_puffcap', 0.0035]] },
    pebblit: { name: 'Pebblit', lv: 8, hp: 480, atk: 28, def: 12, r: 0.7, sight: 10, chase: 2.4, wander: 0.9, wind: 0.85, atkType: 'lunge', reach: 4.2, lunge: 11, lungeT: 0.5, hopV: 0,
      daze: 1.2, cd: [1.4, 2.2], exp: 45, jexp: 30, respawn: 40, leash: 18, poise: 110, glints: [15, 30],
      drops: [['shell', 0.5], ['red', 0.15], ['blue', 0.1], ['guard', 0.02], ['cleaver', 0.015], ['fangring', 0.015], ['sapstaff', 0.012], ['shellvest', 0.015], ['c_pebblit', 0.003]] },
  };
  for (const k in MOBS) MOBS[k].id = k;
  const MOB = MOBS.mossbun;
  const mobs = [];
  let scene, lite;
  function buildMob(id, T0) {
    const T = c => LOOK.rim(W.toon(c), 0.26), ol = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
    const TD = (c, k, sc = 2.5, str = 1) => window.DETAIL ? DETAIL.apply(T(c), k, { mode: 'obj', scale: sc, str, ao: 0.32 }) : T(c);   // surface detail that sticks to the body (shared/detail.js)
    const root = new THREE.Group(), sq = new THREE.Group(), body = new THREE.Group(); root.add(sq); sq.add(body);
    const add = (g, m, p, x = 0, y = 0, z = 0, o = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = !lite; p.add(k); if (o) { const h = new THREE.Mesh(g, ol); h.scale.setScalar(o); k.add(h); } return k; };
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x2c2340 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), cheek = new THREE.MeshBasicMaterial({ color: 0xff9f9a, transparent: true, opacity: 0.75 });
    const face = (p, y, z, sp = 0.17, sc = 1) => {
      const eyes = [-1, 1].map(s => { const e = add(new THREE.SphereGeometry(0.07 * sc, 10, 8), eyeM, p, sp * s, y, z); e.scale.set(0.8, 1.15, 0.5); add(new THREE.SphereGeometry(0.022 * sc, 6, 4), glint, e, 0.02 * s, 0.03, 0.05); return e; });
      for (const s of [-1, 1]) { const c = add(new THREE.CircleGeometry(0.06 * sc, 10), cheek, p, (sp + 0.13) * s, y - 0.12 * sc, z - 0.03); c.rotation.y = 0.55 * s; }
      const brows = [-1, 1].map(s => { const k = add(new THREE.BoxGeometry(0.14 * sc, 0.03, 0.02), eyeM, p, sp * s, y + 0.14 * sc, z + 0.01); k.rotation.z = 0.45 * s; k.visible = false; return k; });
      return { eyes, brows };
    };
    let o = { ears: [], flower: null };
    if (T0.id === 'mossbun') {   // a round moss bunny with leaf ears and a flower; hops, then body-slams
      const skin = TD(0x6cc15a, 'bumpy', 1.5, 0.8), belly = TD(0xf4f0c8, 'plaster', 2.5, 0.8), dark = TD(0x4f9a45, 'bumpy', 3), ear = TD(0x8fd45f, 'bark', 2.5, 0.6);
      const b = ART.use(add(new THREE.SphereGeometry(0.55, 20, 14), skin, body, 0, 0.5, 0, 1.06), 'mossbun_body'); b.scale.set(1, 0.86, 1);
      const bl = add(new THREE.SphereGeometry(0.4, 16, 10), belly, body, 0, 0.42, 0.24); bl.scale.set(1, 0.85, 0.6);
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; add(new THREE.SphereGeometry(0.1, 8, 6), dark, body, Math.cos(a) * 0.42, 0.72 + (i % 2) * 0.08, Math.sin(a) * 0.3 - 0.2).scale.set(1, 0.5, 1); }
      const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.2, 0.18, 0, 0.55); leaf.quadraticCurveTo(-0.2, 0.18, 0, 0);
      const lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.04, bevelEnabled: false }); lg.translate(0, 0, -0.02);
      o.ears = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0.22 * s, 0.85, -0.02); body.add(g); ART.use(add(lg, ear, g, 0, 0, 0, 1.05), 'mossbun_ear').rotation.y = 0.3 * s; g.rotation.z = -0.35 * s; return g; });
      const flower = o.flower = new THREE.Group(); flower.position.set(0.05, 0.98, 0.08); body.add(flower);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.SphereGeometry(0.06, 8, 6), T(0xffb8d4), flower, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07).scale.set(1, 0.5, 1); }
      add(new THREE.SphereGeometry(0.045, 8, 6), T(0xffe38a), flower, 0, 0.02, 0);
      Object.assign(o, face(body, 0.6, 0.52));   // 0.45 sat inside the body: the face never showed
      o.feet = [-1, 1].map(s => add(new THREE.SphereGeometry(0.13, 10, 8), dark, sq, 0.24 * s, 0.08, 0.12, 1.08)); o.feet.forEach(f => f.scale.set(1, 0.6, 1.3));
      o.mats = [skin, belly, dark, ear];
    } else if (T0.id === 'puffcap') {   // a chubby mushroom with a spotted cap; puffs a spore ring around itself
      const stem = TD(0xf6e7c8, 'bark', 1.6, 0.5), cap = TD(0xe8794a, 'plaster', 1.6, 1.3), spot = T(0xfff6e4), dark = TD(0xc9b48f, 'bumpy', 3);
      const st = ART.use(add(new THREE.CylinderGeometry(0.34, 0.42, 0.62, 16), stem, body, 0, 0.36, 0, 1.06), 'puffcap_stem'); st.scale.set(1, 1, 0.9);
      const capG = new THREE.SphereGeometry(0.66, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); const c = ART.use(add(capG, cap, body, 0, 0.74, 0, 1.05), 'puffcap_cap'); c.scale.set(1, 0.72, 1);
      o.flower = c;   // the cap wobbles like the Mossbun's flower spins
      for (let i = 0; i < 7; i++) { const a = i * 2.1 + 0.3, r = i ? 0.42 : 0; add(new THREE.SphereGeometry(i ? 0.09 : 0.11, 8, 6), spot, c, Math.cos(a) * r, Math.sqrt(0.4356 - r * r) - 0.02, Math.sin(a) * r).scale.set(1, 0.45, 1); }
      Object.assign(o, face(body, 0.42, 0.34, 0.14));
      o.feet = [-1, 1].map(s => add(new THREE.SphereGeometry(0.14, 10, 8), dark, sq, 0.2 * s, 0.07, 0.08, 1.08)); o.feet.forEach(f => f.scale.set(1, 0.55, 1.3));
      o.mats = [stem, cap, spot, dark];
    } else {   // Pebblit: a sturdy rock turtle with a pebbly shell; charges in a straight line
      const shell = TD(0x9a8a7a, 'scale', 1.4, 1.3), rock = TD(0x7d6f63, 'rock', 2, 1.2), skin = TD(0xc9d3a0, 'scale', 4, 0.7), dark = TD(0x6c7a4a, 'bumpy', 3);
      const sh = add(new THREE.SphereGeometry(0.72, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), shell, body, 0, 0.3, -0.05, 1.05); sh.scale.set(1, 0.75, 1.05);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2, r = i % 2 ? 0.45 : 0.25; add(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.03), rock, sh, Math.cos(a) * r, Math.sqrt(0.72 * 0.72 - r * r) - 0.03, Math.sin(a) * r).rotation.set(i, i * 2, 0); }
      const rim = add(new THREE.CylinderGeometry(0.74, 0.7, 0.12, 20), rock, body, 0, 0.3, -0.05); rim.scale.z = 1.05;
      const head = new THREE.Group(); head.position.set(0, 0.42, 0.68); body.add(head);
      add(new THREE.SphereGeometry(0.3, 16, 12), skin, head, 0, 0, 0, 1.07).scale.set(1, 0.9, 1);
      Object.assign(o, face(head, 0.04, 0.26, 0.12, 0.9));
      o.ears = [head];   // the head bobs like ears do
      o.feet = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => add(new THREE.SphereGeometry(0.16, 10, 8), dark, sq, 0.48 * sx, 0.1, 0.42 * sz, 1.08)); o.feet.forEach(f => f.scale.set(1, 0.7, 1.2));
      o.mats = [shell, rock, skin, dark];
    }
    // telegraph: a ground ring that fills during the wind-up; a shadow blob
    const tele = FX.ringMesh(0xff3b2f, 0); root.add(tele); tele.position.y = 0.06;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(T0.r + 0.1, 18), new THREE.MeshBasicMaterial({ map: W.softTex('rgba(44,35,64,0.5)', 'rgba(44,35,64,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; root.add(shadow);
    scene.add(root);
    return Object.assign(o, { id, T: T0, root, sq, body, tele });
  }
  // flat, open, grassy spots away from the start, the tower and other monsters
  function spawnPoints() {
    let seed = 99; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const pts = [], want = [[0, 0, 52, 8], [125, 0, 18, 2], [-12, -10, 22, 3]];   // the last: a few more easy Mossbuns on the town side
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
    Object.assign(m, { x, z, y: g.y, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: Math.random() * 6.28, st: 'idle', t: rnd(0.5, 2), hp: Math.round(m.T.hp * (m.T.base || m.T.rank ? 1 : MOB_HP)), alive: true, flash: 0, cd: 0,
      hitDone: false, aggro: false, hop: Math.random() * 6, wx: x, wz: z, squash: 1, sqv: 0, shown: 0, dmgT: 0, armor: false, air: false, bm: 1, var: '', fed: false, twin: false, pulsed: false, rcd: 0 });
    m.maxHp = m.hp;
    m.elite = !m.trial && !m.T.rank && m.id !== 0 && !S.noElite && (S.forceElite || Math.random() < ELITE.chance);
    if (m.elite) { m.hp = m.maxHp = Math.round(m.hp * ELITE.hp); }
    m.root.visible = true; m.root.scale.setScalar((m.T.big || 1) * (m.elite ? ELITE.big : 1));
    if (m.T.reset) m.T.reset(m);
  }
  function init(sc, isLite) {
    scene = sc; lite = isLite;
    const TYPES = ['mossbun', 'mossbun', 'puffcap', 'mossbun', 'puffcap', 'mossbun', 'mossbun', 'puffcap', 'pebblit', 'pebblit', 'mossbun', 'mossbun', 'mossbun'];   // mobs[0] is always a Mossbun
    spawnPoints().forEach((p, i) => { const m = buildMob(i, MOBS[TYPES[i] || 'mossbun']); m.home = p; resetMob(m, p.x, p.z); mobs.push(m); });
    MONSTERS.init({ scene, lite, mobs, MOBS, S, emit, faceTo, moveMob, steer, wantsFight: m => wantsFight(m), hitPlayer, reset: resetMob });   // species 2-6 (monsters.js)
    for (const m of mobs) { const L = zoneLevel(m); if (L > m.T.lv) { m.T = levelled(m.T, L); resetMob(m, m.home.x, m.home.z); } }
  }

  // ---------- monster level by distance from Hearthrock (John, 2026-12-10): near town 3-8, far zones up to 25 ----------
  // level = 3 + (distance from town - start) * perM, never below the species' own level; bosses and mini-bosses keep theirs
  const ZONE = { start: 70, perM: 0.15, max: 25 };
  const GROW = { hp: 1.1, atk: 1.08, def: 1, exp: 1.12, glints: 1.1, gearDrop: 0.06 };   // per level above the species' base
  const LVNAME = [[14, 'Ancient '], [9, 'Elder '], [4, 'Wild ']];
  const LVT = {};
  function zoneLevel(m) {
    if (!m.home || m.T.rank || !W.TOWN) return m.T.lv;
    const d = Math.hypot(m.home.x - W.TOWN.cx, m.home.z - W.TOWN.cz);
    return Math.min(ZONE.max, Math.max(m.T.lv, Math.round(3 + Math.max(0, d - ZONE.start) * ZONE.perM)));
  }
  function levelled(T, L) {
    const key = T.id + '@' + L; if (LVT[key]) return LVT[key];
    const d = L - T.lv, g = (k, v) => v * GROW[k] ** d, T2 = Object.create(T), pre = (LVNAME.find(([n]) => d >= n) || [0, ''])[1];
    const drops = (T.drops || []).map(([id, c]) => [id, LOOT.ITEMS[id] && LOOT.ITEMS[id].kind === 'gear' ? c * (1 + GROW.gearDrop * d) : id === 'red' || id === 'blue' ? Math.min(1, c * POTION_DROP) : c]);
    // better gear by zone: a Fine piece from level 10, a Rare one from level 18 (picked per species, so each zone has its own)
    const pick = tier => { const ids = Object.keys(LOOT.ITEMS).filter(i => LOOT.ITEMS[i].kind === 'gear' && (LOOT.ITEMS[i].tier || 0) === tier && !LOOT.ITEMS[i].quest).sort(); let h = 0; for (const ch of T.id) h = (h * 31 + ch.charCodeAt(0)) | 0; return ids.length ? ids[Math.abs(h + L) % ids.length] : null; };
    if (L >= 10) { const f = pick(1); if (f) drops.push([f, 0.012]); }
    if (L >= 18) { const r = pick(2); if (r) drops.push([r, 0.005]); }
    Object.assign(T2, { lv: L, base: T, name: pre + T.name, hp: Math.round(g('hp', T.hp) * MOB_HP), atk: Math.round(g('atk', T.atk)), def: Math.round((T.def || 0) + GROW.def * d),
      exp: Math.round(g('exp', T.exp)), jexp: Math.round(g('exp', T.jexp)), glints: T.glints.map(v => Math.round(g('glints', v))), drops, big: 1 + Math.min(0.35, d * 0.025) });
    return (LVT[key] = T2);
  }

  // an extra monster (the job trial's waves): reuses a dead one of the same type from pool, never respawns on its own
  function spawnMob(type, x, z, pool, L) {
    let m = pool.find(q => !q.alive && q.T.id === type);
    if (!m) {
      if (MOBS[type]) m = buildMob(mobs.length, MOBS[type]);
      else if (MONSTERS.D[type]) { m = { id: mobs.length, T: MONSTERS.D[type], root: new THREE.Group(), pack: 'trial' }; scene.add(m.root); m.T.build(m); }
      else return null;
      m.trial = true; mobs.push(m); pool.push(m);
    }
    // L: the trial waves raise their monsters to a set level (John: the waves were too weak for a level-10 Novice)
    const base = m.T.base || m.T; m.T = L && L > base.lv ? levelled(base, L) : base;
    m.home = { x, z }; resetMob(m, x, z); m.px = m.x; m.py = m.y; m.pz = m.z;
    return m;
  }

  // ---------- monster movement and AI ----------
  // a step that refuses cliffs, walls and water: the new spot needs gentle ground within 0.8 m of the current height
  function moveMob(m, dx, dz) {
    const nx = m.x + dx, nz = m.z + dz, g = W.groundAt(nx, nz, m.y + 0.9);
    if (g.y <= W.NONE || g.ny < 0.7 || Math.abs(g.y - m.y) > 0.8) return false;
    const r = m.T.r, q = W.query(nx, g.y + 0.6, nz, r);
    if (q.col && q.d < r) { m.x = nx + q.nx * (r - q.d); m.z = nz + q.nz * (r - q.d); }
    else { m.x = nx; m.z = nz; }
    const g2 = W.groundAt(m.x, m.z, m.y + 0.9); if (g2.y > W.NONE) m.gy = g2.y;
    return true;
  }
  // ---------- walking around things: probe ahead, slide along what blocks (trees, rocks, buildings, cliffs, other monsters),
  // keep to one side for a moment, and if there is no progress for a second, detour sideways; after 3 tries give up and go home ----------
  function blockAt(m, x, z) {
    const r = m.T.r, g = W.groundAt(x, z, m.y + 0.9);
    if (g.y <= W.NONE || g.ny < 0.7 || Math.abs(g.y - m.y) > 0.8) { const ex = m.x - x, ez = m.z - z, l = Math.hypot(ex, ez) || 1; return { nx: ex / l, nz: ez / l }; }   // a drop or a cliff
    const q = W.query(x, g.y + 0.6, z, r);
    if (q.col && q.d < r * 0.9) { const l = Math.hypot(q.nx, q.nz); if (l > 0.2) return { nx: q.nx / l, nz: q.nz / l }; }
    for (const o of mobs) {   // a pack mate in the way (stops Scampits stacking up in a line)
      if (o === m || !o.alive || o.T.fly) continue; const ex = x - o.x, ez = z - o.z, e = Math.hypot(ex, ez);
      if (e < r + o.T.r + 0.1 && e > 1e-3 && Math.hypot(m.x - o.x, m.z - o.z) > e) return { nx: ex / e, nz: ez / e };
    }
    return null;
  }
  // ---------- aggro (John): most monsters are passive and only fight back once hit (a hit pack wakes its pack mates).
  // Per species: rank '' | 'mini' | 'boss'; aggro 'passive' (default) | 'territory' (a mini-boss: only within terr m of its home) | 'sight' (a boss in its arena).
  const aggroOf = T => T.aggro || (T.rank === 'boss' ? 'sight' : T.rank === 'mini' ? 'territory' : 'passive');
  function wantsFight(m) {
    if (m.aggro || m.trial) return true;
    const a = aggroOf(m.T);
    return a === 'sight' || (a === 'territory' && Math.hypot(P.pos.x - m.home.x, P.pos.z - m.home.z) < (m.T.terr || 12));
  }
  function provoke(m) {
    const wake = o => { if (o.aggro || !o.alive) return; o.aggro = true; if (o.st === 'idle' || o.st === 'wander' || o.st === 'return') { o.st = 'notice'; o.t = 0.35 + Math.random() * 0.2; emit('mobNotice', { m: o }); } };
    wake(m);
    if (m.pack && m.T.packAggro) for (const o of mobs) if (o !== m && o.pack === m.pack && o.T.id === m.T.id && Math.hypot(o.x - m.x, o.z - m.z) < 18) wake(o);
  }
  function steer(m, yaw, speed, dt) {
    if (m.T.fly || speed <= 0) return moveMob(m, Math.sin(yaw) * speed * dt, Math.cos(yaw) * speed * dt);
    let dx = Math.sin(yaw), dz = Math.cos(yaw); const la = m.T.r + 0.8;
    m.sideT = (m.sideT || 0) - dt;
    if (m.det > 0) { m.det -= dt; dx = Math.sin(m.detYaw); dz = Math.cos(m.detYaw); }
    else {
      const b = blockAt(m, m.x + dx * la, m.z + dz * la);
      if (b) {
        const along = -b.nz * dx + b.nx * dz;   // which way along the obstacle the heading already leans
        let side = m.sideT > 0 && m.side ? m.side : Math.abs(along) > 0.15 ? Math.sign(along) : (m.side || (m.id % 2 ? 1 : -1));
        let tx = -b.nz * side, tz = b.nx * side;
        if (blockAt(m, m.x + tx * la, m.z + tz * la)) { side = -side; tx = -tx; tz = -tz; }
        m.side = side; m.sideT = 0.8;
        dx = tx * 0.85 + b.nx * 0.15; dz = tz * 0.85 + b.nz * 0.15; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        m.yaw += wrap(Math.atan2(dx, dz) - m.yaw) * Math.min(1, dt * 6);   // look where it walks while going around
      }
    }
    const ok = moveMob(m, dx * speed * dt, dz * speed * dt);
    // progress check: one sample a second
    m.prT = (m.prT || 0) + dt;
    if (m.prT >= 1) {
      const moved = Math.hypot(m.x - (m.prX ?? m.x), m.z - (m.prZ ?? m.z)); m.prT = 0; m.prX = m.x; m.prZ = m.z;
      if (moved < Math.min(0.35, speed * 0.25) && m.det <= 0) {
        m.stuck = (m.stuck || 0) + 1;
        if (m.st === 'wander') { m.st = 'idle'; m.t = 0.5; m.stuck = 0; }
        else if (m.stuck >= 3) {
          if (m.st !== 'return') { m.st = 'return'; m.aggro = false; m.armor = false; if (S.lock === m) { S.lock = null; emit('unlock'); } }
          else if (m.stuck >= 5) { resetMob(m, m.home.x, m.home.z); m.stuck = 0; emit('mobSpawn', { m }); }
        } else { m.det = 0.9; m.detYaw = yaw + (m.side || 1) * Math.PI / 2 * (m.stuck % 2 ? 1 : -1); }
      } else if (moved > 0.6) m.stuck = 0;
    }
    return ok;
  }
  const faceTo = (m, x, z, rate, dt) => { const d = wrap(Math.atan2(x - m.x, z - m.z) - m.yaw); m.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d); };
  // Both AI paths finish moving before contact. Only correct the player.
  // A dodge can still slip through a pack without displacing its members.
  function resolveContact(m) {
    if (!m.alive || m.T.fly || m.st === 'lunge' || Math.abs(P.pos.y - m.y) >= 1.5 || (P.inv && P.state === 'act')) return;   // dash skills (Gale Cut) pass through while untouchable
    const radius = m.T.r + 0.4;
    let dx = P.pos.x - m.x, dz = P.pos.z - m.z;
    if (dx * dx + dz * dz >= radius * radius) return;
    if (Math.abs(dx) + Math.abs(dz) < 1e-6) {
      dx = P.prev.x - m.x; dz = P.prev.z - m.z;
      if (!dx && !dz) { dx = -Math.sin(P.yaw); dz = -Math.cos(P.yaw); }
    }
    const scale = radius / Math.hypot(dx, dz);
    const x = m.x + dx * scale, z = m.z + dz * scale;
    if (PHYS.free(x, P.pos.y, z)) { P.pos.x = x; P.pos.z = z; }
  }
  function mobStep(m, dt) {
    const T = m.T;
    m.px = m.x; m.py = m.y; m.pz = m.z;   // previous step, for smooth rendering between steps
    if (!m.alive) { if (m.trial) return; m.t -= dt; if (m.t <= 0) { resetMob(m, m.home.x, m.home.z); emit('mobSpawn', { m }); } return; }
    if (m.T.step) return m.T.step(m, dt);   // species in monsters.js
    m.poise = Math.max(0, (m.poise || 0) - 12 * dt); m.t -= dt; m.cd -= dt; m.flash = Math.max(0, m.flash - dt * 5); m.dmgT -= dt;
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, dist = Math.hypot(dx, dz), dy = P.pos.y - m.y, homeD = Math.hypot(m.x - m.home.x, m.z - m.home.z);
    const canSee = !P.dead && !S.off && wantsFight(m) && dist < T.sight && Math.abs(dy) < 4 && P.state !== 'glide';
    let speed = 0;
    if (!(T.extra && T.extra(m, dt, { dx, dz, dist, dy, homeD }))) switch (m.st) {
      case 'idle': if (m.t <= 0) { const a = Math.random() * 6.28, d = rnd(1.5, 5); m.wx = m.home.x + Math.cos(a) * d; m.wz = m.home.z + Math.sin(a) * d; m.st = 'wander'; m.t = 4; } break;
      case 'wander': { faceTo(m, m.wx, m.wz, 4, dt); speed = T.wander; if (Math.hypot(m.wx - m.x, m.wz - m.z) < 0.5 || m.t <= 0) { m.st = 'idle'; m.t = rnd(1, 3); } break; }
      case 'notice': faceTo(m, P.pos.x, P.pos.z, 8, dt); if (m.t <= 0) { m.st = 'chase'; m.cd = 0.4; } break;
      case 'chase': {
        if (P.dead || S.off || dist > 16 || homeD > T.leash) { m.st = 'return'; m.aggro = false; break; }
        faceTo(m, P.pos.x, P.pos.z, 6, dt); speed = dist > Math.min(2, T.reach - 0.3) ? T.chase : 0;
        if (dist < T.reach && m.cd <= 0 && Math.abs(dy) < 1.6) { m.fed = false; m.twin = false; m.pulsed = false; m.st = 'wind'; m.t = T.wind; m.armor = true; emit('mobWind', { m }); }
        break;
      }
      case 'wind': faceTo(m, P.pos.x, P.pos.z, T.atkType === 'burst' ? 0 : 3.5, dt); if (m.t <= 0 && m.var === 'feint' && !m.fed) { m.fed = true; m.t = 0.55; m.kx = -Math.sin(m.yaw) * 6; m.kz = -Math.cos(m.yaw) * 6; emit('mobNotice', { m }); break; }   // Mossbun feint: hops back, then really lunges
      if (m.t <= 0) {
        if (T.atkType === 'burst') {   // a spore ring: everything inside the telegraph circle is hit at once
          if (dist < T.burstR * m.bm + 0.3 && dy > -1.2 && dy < 1.8) hitPlayer(m);
          if (m.var === 'pulse' && !m.pulsed) { m.pulsed = true; m.st = 'wind'; m.t = 0.6; m.squash = 1.35; emit('mobBurst', { m, r: T.burstR * m.bm }); break; }   // Puffcap double pulse
          m.st = 'daze'; m.t = T.daze; m.armor = false; m.cd = rnd(...T.cd); m.squash = 1.35; emit('mobBurst', { m, r: T.burstR * m.bm });
        } else { m.st = 'lunge'; m.t = T.lungeT; m.hitDone = false; m.vy = T.hopV; m.air = T.hopV > 0; emit('mobLunge', { m }); }
      } break;
      case 'lunge': {
        const sp = T.lunge * (0.4 + 0.6 * m.t / T.lungeT); if (!moveMob(m, Math.sin(m.yaw) * sp * dt, Math.cos(m.yaw) * sp * dt)) m.t = Math.min(m.t, 0.05);
        if (!m.hitDone && dist < T.r + 0.55 && dy > -1 && dy < 1.4) { m.hitDone = true; hitPlayer(m); }
        if (m.t <= 0) {
          if (m.var === 'twin' && !m.twin) { m.twin = true; m.st = 'wind'; m.t = 0.3; emit('mobLand', { m }); break; }   // Mossbun twin lunge: a quick second one
          m.st = 'daze'; m.t = T.daze; m.armor = false; m.cd = rnd(...T.cd); emit('mobLand', { m });
        }
        break;
      }
      case 'daze': if (m.t <= 0) m.st = 'chase'; break;
      case 'stagger': if (m.t <= 0) m.st = 'chase'; break;
      case 'return': { faceTo(m, m.home.x, m.home.z, 6, dt); speed = 3.5; m.hp = Math.min(m.maxHp, m.hp + 20 * dt); if (homeD < 1) { m.st = 'idle'; m.t = 1; m.hp = m.maxHp; } break; }
    }
    if (!m.aggro && canSee && (m.st === 'idle' || m.st === 'wander')) { m.aggro = true; m.st = 'notice'; m.t = 0.55; m.vy = 3; m.air = true; emit('mobNotice', { m }); }
    // hop locomotion: a bounce per stride; knockback decays; the body never leaves gentle ground
    if (speed > 0) { m.hop += dt * speed * 2.4; steer(m, m.yaw, speed, dt); }
    if (Math.abs(m.kx) + Math.abs(m.kz) > 0.05) { moveMob(m, m.kx * dt, m.kz * dt); const k = Math.exp(-dt * 7); m.kx *= k; m.kz *= k; }
    // keep apart from each other and from the player
    for (const o of mobs) if (o !== m && o.alive) { const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez), md = T.r + o.T.r + 0.05; if (e < md && e > 1e-3) moveMob(m, ex / e * (md - e) * 0.5, ez / e * (md - e) * 0.5); }
    const gy = W.groundAt(m.x, m.z, m.y + 0.9).y;
    if (m.air) { m.vy -= 22 * dt; m.y += m.vy * dt; if (m.y <= gy && m.vy < 0) { m.y = gy; m.air = false; m.vy = 0; } }
    else if (gy > W.NONE) m.y += (gy - m.y) * Math.min(1, dt * 20);
  }
  function hitPlayer(m, mul = 1, kb = 6) {
    if (P.dead || S.off) return;
    if (P.inv) {   // a dodge roll avoids everything; one that started just before the hit is a Perfect dodge
      if (P.state === 'dodge' && P.dodge && P.dodge.t <= PERFECT.win && S.pdCd <= 0) {
        S.slow = PERFECT.slowT; S.counter = PERFECT.counterT; S.pdCd = PERFECT.cd; S.sp = Math.min(S.maxSp, S.sp + PERFECT.sp); S.perfects = (S.perfects || 0) + 1;
        emit('perfect', { m, x: P.pos.x, y: P.pos.y + 1, z: P.pos.z });
      } else emit('dodged', { m });
      return;
    }
    if (!S.sureHit && Math.random() < (S.b || LOOT.bonus()).dodge) { emit('mobMiss', { m }); return; }   // Swift and gear: monsters sometimes miss
    const dmg = Math.max(1, Math.round(m.T.atk * (m.elite ? ELITE.atk : 1) * MOB_ATK * gapHurt(m) * mul * rnd(0.9, 1.1) * 50 / (50 + S.def) * JOBS.hurtMul(m)));   // Iron Stance, taunted monsters
    S.hp = Math.max(0, S.hp - dmg); S.calm = 0; standUp(); cancelCharge();
    const dx = P.pos.x - m.x, dz = P.pos.z - m.z, l = Math.hypot(dx, dz) || 1;
    emit('hurt', { m, dmg, x: P.pos.x, y: P.pos.y + 1, z: P.pos.z, fx: m.x, fz: m.z });
    if (S.hp <= 0) faint(); else if (!JOBS.noFlinch()) PL.hurt(dx / l, dz / l, kb);
  }
  const WEAK_T = 3, REGEN = { sit: 0.02, stand: 0.01 };   // share of max HP/SP per minute
  function faint() { standUp(); P.dead = true; PL.knockDown(99); S.deadT = 0; S.faints++; S.lock = null; S.buf = null; emit('faint'); }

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
      PL.startDodge(ix, iz); S.combo = 0; S.chainT = 0; return true;
    }
    if (!canAct()) return false;
    if (b.kind === 'attack') {
      if (S.atkCd > 0) return false;   // the basic attack is still recharging (a buffered press waits for it)
      const CO = JOBS.combo(), chain = S.chainT > 0;   // the combo follows the weapon type; the next hit chains if it comes soon after the attack is ready
      S.combo = chain ? (S.combo + 1) % CO.length : 0;
      // Carry attack origin through projectiles even if auto is toggled before impact.
      const base = SKILLS[CO[S.combo]];
      const sk = S.auto ? { ...base, autoStrike: true } : base;
      PL.startAct(sk, sk.ranged ? JOBS.aimYaw(ix, iz) : aimYaw(ix, iz)); S.atkCd = S.atkInt; S.chainT = S.atkInt + 0.9; takeCounter(); emit('swing', { sk }); return true;
    }
    const id = JOBS.bar()[b.i]; if (!id) return true;
    const sk = SKILLS[id], need = JOBS.canUse(sk);
    if (JOBS.locked(sk)) { emit('deny', { why: `${sk.name} unlocks at job level ${sk.unlock}` }); return true; }
    if (need) { emit('deny', { why: need }); return true; }
    if ((S.cd[sk.id] || 0) > 0) { emit('deny', { why: `${sk.name} is recharging` }); return true; }
    if (S.sp < sk.sp) { emit('deny', { why: 'Not enough SP' }); return true; }
    S.sp -= sk.sp; S.cd[sk.id] = sk.cd; S.combo = 0; S.chainT = 0;
    PL.startAct(sk, sk.ranged ? JOBS.aimYaw(ix, iz) : aimYaw(ix, iz)); takeCounter(); emit('cast', { sk }); return true;
  }
  // a Perfect dodge's counter: the next action's hits are sure crits
  function takeCounter() { if (S.counter > 0) { S.ctrAct = P.act; S.counter = 0; emit('counter'); } }
  // the charged attack: the weapon's finisher, harder, with a guard break (built once per finisher)
  const CHGSK = new Map();
  function chargedFor() {
    const CO = JOBS.combo(), base = SKILLS[CO[CO.length - 1]]; let sk = CHGSK.get(base);
    if (!sk) { sk = { ...base, id: base.id + '_chg', name: 'Charged ' + base.name, brk: true, spd: 1.5, kb: base.kb * 1.4 + 2, stop: base.stop + 0.05, shake: base.shake + 0.1, range: base.range * (base.ranged ? 1 : 1.12), arc: Math.min(360, base.arc + 20), fx: base.fx === 'slash' ? 'heavy' : base.fx }; CHGSK.set(base, sk); }
    return sk;
  }
  function cancelCharge() {
    S.chg = P.chg = 0;
    S.chgFull = false;
  }
  function releaseCharge(ix, iz) {
    const full = S.chg >= CHG.full, sk = chargedFor(); S.chgMul = CHG.mul[full ? 1 : 0]; S.chg = 0; S.chgFull = false;
    PL.startAct(sk, sk.ranged ? JOBS.aimYaw(ix, iz) : aimYaw(ix, iz)); S.atkCd = S.atkInt; S.combo = 0; S.chainT = 0; takeCounter();
    emit('charged', { sk, full }); emit('swing', { sk });
  }
  const lastHit = sk => sk.hits.reduce((a, h) => h === 'land' ? Math.max(a, 0.6) : Math.max(a, h), 0);

  // a basic attack: the weapon's combo swing, not a skill (skills cost SP)
  const isBasic = sk => sk.sp === undefined && !sk.fire;
  // hit checks for the current action at its hit times
  function actHits(dt) {
    const A = P.act; if (!A || P.state !== 'act') return;
    const sk = A.sk;
    sk.hits.forEach((h, hi) => {
      const due = h === 'land' ? A.landed >= 0 : A.t >= h;
      if (!due || A.done['h' + hi]) return; A.done['h' + hi] = true;
      if (sk.fire) { JOBS.fire(sk, hi); return; }   // projectiles, areas, heals, buffs (jobs.js)
      let n = 0; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), got = [];
      for (const m of mobs) {
        if (!m.alive || (sk.once && A.done[m.id]) || (m.T.hittable && !m.T.hittable(m))) continue;
        const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz), dy = m.y - P.pos.y;
        if (d - m.T.r > sk.range || dy > 1.8 || dy < -2.2) continue;
        if (sk.arc < 360 && d > 0.9 && Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) > sk.arc * Math.PI / 360) continue;
        got.push({ m, dx, dz, d });
      }
      // basic attacks hit one monster only (John, 2026-12-10): the locked one if it is in reach, else the nearest; skills still hit an area
      if (isBasic(sk) && got.length > 1) { const lk = got.find(g => g.m === S.lock); got.sort((a, b) => a.d - b.d); got.splice(0, got.length, lk || got[0]); }
      for (const { m, dx, dz, d } of got) {
        A.done[m.id] = true; n++;
        damageMob(m, sk, d > 1e-3 ? dx / d : fx, d > 1e-3 ? dz / d : fz);
      }
      emit('strike', { sk, n, hi, x: P.pos.x + fx * 1.2, y: P.pos.y + 0.9, z: P.pos.z + fz * 1.2 });
    });
  }
  // hit chance: your Hit against the monster's evasion; spells, areas, walls and landing smashes always hit
  const EVA = 0.05, sure = sk => !!sk.sure || sk.type === 'magic' || sk.fire === 'area' || sk.fire === 'wall' || (sk.hits || []).includes('land');
  const hitChance = (m, b = S.b || LOOT.bonus()) => Math.max(0.4, Math.min(1, b.hit - ((m && m.T.eva !== undefined) ? m.T.eva : EVA) - GAP.hit * Math.max(0, gapOf(m))));   // -3 % hit per level the monster is above you
  function damageMob(m, sk, nx, nz) {
    const b = S.b || LOOT.bonus();
    if (!S.sureHit && !sure(sk) && Math.random() >= hitChance(m, b)) {   // a miss: no damage, but it still wakes the monster
      if (!m.aggro) provoke(m); emit('miss', { m, sk, x: m.x, y: m.y + 0.6, z: m.z }); return;
    }
    const crit = (P.act && S.ctrAct === P.act) || Math.random() < b.crit, basicHit = JOBS.combo().includes(sk.id.replace('_chg', ''));
    const magic = sk.type === 'magic', mul = b.dmgMul * (sk.sp || magic ? b.skillMul : 1) * (S.weak > 0 ? 0.75 : 1) * 50 / (50 + m.T.def * (magic ? 0.5 : 1)) * JOBS.takeMul(m) * (sk.brk ? S.chgMul || 1 : 1) * (basicHit ? BASIC_DMG : 1) * gapDeal(m);   // magic halves defense and skips flat armor; Hawk Mark   // stats, gear and the Weakened debuff; monster defense
    const f = ((m.T.res && m.T.res[sk.type]) || 1) * (m.T.takeMul ? m.T.takeMul(m, nx, nz) : 1), mod = f >= 1.25 ? 'weak' : f <= 0.7 ? 'resist' : '';   // damage type resistance / weak spots
    const dmg = Math.max(1, Math.round(S.atk * sk.dmg * mul * f * rnd(0.9, 1.1) * (crit ? b.critDmg : 1)) - (magic ? 0 : m.T.flat || 0));   // flat armor comes off last
    m.hp -= dmg; m.flash = 1; m.dmgT = 4; m.squash = 0.7; m.sqv = 0;
    m.kx = m.kz = 0;   // John 2026-12-12: hits never push monsters away (auto attack kept chasing them); the flinch, flash and hit-stop carry the impact (sk.kb still scales poise)
    if (!m.aggro) provoke(m);
    m.poise += (dmg + sk.kb * 3) * (sk.brk ? 2 : 1);   // light hits chip; a heavy hit or a run of hits staggers (wind-ups have armor)
    const brk = sk.brk && m.st === 'wind' && !m.T.rank && m.T.id !== 'cragback' && m.hp > 0;   // a charged hit into a wind-up breaks it (bosses and Cragback shrug it off)
    if (brk) { m.st = 'stagger'; m.t = 0.7; m.poise = 0; m.armor = false; emit('break', { m, x: m.x, y: m.y + 1.4, z: m.z }); }
    else if (!m.armor && m.hp > 0 && m.poise >= m.T.poise * (m.elite ? ELITE.poise : 1)) { m.st = 'stagger'; m.t = sk.brk ? 0.55 : 0.35; m.poise = 0; }
    if (m.hp > 0) JOBS.onHit(m, sk);   // stun and other on-hit effects
    const kill = m.hp <= 0;
    emit('hit', { m, sk, dmg, crit, mod, kill, x: m.x, y: m.y + 0.6, z: m.z });
    if (kill) {
      m.alive = false; m.t = m.T.respawn; m.hp = 0; S.kills++;
      if (S.lock === m) { S.lock = null; const nx2 = pickLock(10, true); if (nx2) S.lock = nx2; else emit('unlock'); }
      const ge = gapExp(m), ke = Math.max(1, Math.round(killExp(m.T) * (m.elite ? ELITE.exp : 1) * ge)), kj = Math.max(1, Math.round(killJexp(m.T) * (m.elite ? ELITE.exp : 1) * ge));
      emit('kill', { m, exp: ke, jexp: kj, x: m.x, y: m.y + 0.5, z: m.z });
      dropLoot(m); if (m.elite) dropLoot(m); gain(ke, kj);
    }
  }
  // loot on a kill: Glints always, items by chance (Luck raises it); they pop out and fly to you
  function dropLoot(m) {
    const T = m.T, b = S.b || LOOT.bonus(), got = [];
    LOOT.drop('glints', Math.round(rnd(T.glints[0], T.glints[1] + 0.99) - 0.49), m.x, m.y, m.z);
    // gear leans toward your job (x1.25 usable, x0.75 not)
    for (const [id, ch] of T.drops) if (Math.random() < ch * b.drop * (LOOT.ITEMS[id] && LOOT.ITEMS[id].kind === 'gear' ? (GEAR.canUse(LOOT.ITEMS[id]) ? 1.25 : 0.75) : 1)) { LOOT.drop(id, 1, m.x, m.y, m.z); got.push(id); }
    if (got.some(id => LOOT.ITEMS[id].kind === 'card' || LOOT.ITEMS[id].kind === 'gear')) emit('rareDrop', { ids: got, x: m.x, y: m.y + 0.8, z: m.z });
  }
  // potions: red heals HP, blue restores SP; a short shared cooldown
  function usePotion(id) {
    const it = LOOT.ITEMS[id], L = LOOT.L;
    if (P.dead) return false;
    if (L.potCd > 0) { emit('deny', { why: 'Potion cooling down' }); return false; }
    if (!LOOT.count(id)) { emit('deny', { why: `No ${it.name}s left` }); return false; }
    if (it.heal ? S.hp >= S.maxHp : S.sp >= S.maxSp) { emit('deny', { why: it.heal ? 'HP is full' : 'SP is full' }); return false; }
    LOOT.take(id); L.potCd = 1;
    if (it.heal) S.hp = Math.min(S.maxHp, S.hp + it.heal); else S.sp = Math.min(S.maxSp, S.sp + it.sp);
    emit('potion', { id, n: it.heal || it.sp, hp: !!it.heal, x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z }); return true;
  }
  // sitting: rest to regain HP and SP faster; any move, jump, attack or hit stands you up
  function standUp() { if (S.sit) { S.sit = false; P.sit = false; emit('stand'); } }
  function trySit() {
    if (S.sit) { standUp(); return; }
    if (P.dead || P.state !== 'ground' || Math.hypot(P.vel.x, P.vel.z) > 1.5) { emit('deny', { why: 'Stop on flat ground to sit' }); return; }
    S.sit = true; P.sit = true; S.auto = false; P.vel.x = P.vel.z = 0; emit('sit');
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
    if (inp.pot) usePotion(inp.pot === 1 ? 'red' : 'blue');
    if (inp.swap) JOBS.swap();
    // the safe zone (town.js): no attacks, skills or auto attack; potions, bag, sit and dodge still work
    const safe = window.TOWN && TOWN.safe();
    if (safe) {
      if (inp.attack || inp.skill || inp.auto) { S.safeT = S.safeT || 0; if (performance.now() - S.safeT > 1500) { S.safeT = performance.now(); emit('safeZone'); } }
      inp.attack = false; inp.skill = 0; inp.auto = false; inp.lock = false;
      if (S.auto) { S.auto = false; emit('auto', { on: false }); }
      if (S.lock) { S.lock = null; emit('unlock'); }
      if (S.buf && S.buf.kind !== 'dodge') S.buf = null;
    }
    if (inp.sit) trySit();
    else if (S.sit && (Math.hypot(inp.ax, inp.ay) > 0.1 || inp.jump || inp.attack || inp.skill || inp.drop || inp.auto || P.state !== 'ground')) standUp();
    if (S.sit) { inp.ax = inp.ay = 0; inp.sprint = false; }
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
      const rch = JOBS.reach();   // a bow or staff keeps its distance
      if (d > rch && P.state === 'ground') { const ux = dx / d, uz = dz / d; inp.ay = ux * fx + uz * fz; inp.ax = -ux * fz + uz * fx; inp.sprint = inp.sprint || d > 7; }
      if (d < rch + 0.5 && Math.abs(S.lock.y - P.pos.y) < (rch > 3 ? 6 : 1.8) && !S.buf && !inp.drop) S.buf = { kind: 'attack', t: 0.2 };
    }
    if (inp.lock && !S.lock && S.auto) { S.auto = false; emit('auto', { on: false }); }
    if (inp.attack) S.buf = { kind: 'attack', t: 0.35 };
    else if (inp.skill) S.buf = { kind: 'skill', i: inp.skill - 1, t: 0.35 };
    else if (inp.drop && P.state !== 'climb') S.buf = { kind: 'dodge', t: 0.25 };
    if (S.buf) { if (tryAction(S.buf, ix, iz)) S.buf = null; else if ((S.buf.t -= dt) <= 0) S.buf = null; }
    // charge: hold Attack once the swing is done (or while it recharges); release to strike. Moving slows; a jump, dodge or hit drops it
    // Only a physical release can spend a charge. Interrupted holds never fire.
    if (safe || P.dead || S.sit || inp.jump || inp.drop || inp.swap || P.state !== 'ground') {
      cancelCharge();
    } else if (!inp.atkHeld) {
      if (S.chg >= CHG.min) releaseCharge(ix, iz);
      else cancelCharge();
    } else if (!S.buf) {
      S.chg = Math.min(CHG.full, S.chg + dt);
      if (S.chg >= CHG.full && !S.chgFull) { S.chgFull = true; emit('chargeFull'); }
      if (S.chg > 0.12) { inp.ax *= CHG.walk; inp.ay *= CHG.walk; inp.sprint = false; }
    }
    P.chg = S.chg > 0.12 ? Math.min(1, (S.chg - 0.12) / (CHG.full - 0.12)) : 0;
    if (P.chg > 0) { const CO = JOBS.combo(), f = SKILLS[CO[CO.length - 1]]; P.chgKeys = f.keys; P.chgT = Math.max(0, (typeof f.hits[0] === 'number' ? f.hits[0] : 0.2) - 0.05); }
    P.faceYaw = S.lock && (P.state === 'ground') ? Math.atan2(S.lock.x - P.pos.x, S.lock.z - P.pos.z) : null;
  }
  // after the player moves: hits, monsters, regen, death
  function step(dt) {
    actHits(dt);
    S.chainT = Math.max(0, S.chainT - dt); S.atkCd = Math.max(0, S.atkCd - dt);
    for (const k in S.cd) S.cd[k] = Math.max(0, S.cd[k] - dt);
    JOBS.tick(dt);   // projectiles, areas, buffs, monster status, the trial
    S.slow = Math.max(0, S.slow - dt); S.counter = Math.max(0, S.counter - dt); S.pdCd = Math.max(0, S.pdCd - dt);
    const sk2 = S.slow > 0 ? PERFECT.slow : 1;   // after a Perfect dodge the monsters (and their shots) slow down; you don't
    for (const m of mobs) mobStep(m, dt * (m.ts || 1) * sk2);   // stunned and slowed monsters run slower
    if (!P.dead && P.state !== 'climb' && P.state !== 'mantle' && P.state !== 'dodge') {
      for (const m of mobs) resolveContact(m);
    }
    MONSTERS.tick(dt * sk2);
    S.calm += dt; S.weak = Math.max(0, S.weak - dt); LOOT.L.potCd = Math.max(0, LOOT.L.potCd - dt);
    if (!P.dead) {   // slow passive regen that grows with stats and gear; sitting multiplies it; Weakened halves it
      // John: slow on purpose. Base rate per minute: sitting 2 % of max HP and SP, standing (out of combat) 1 %. Gear, card and stat regen add on top (per second).
      const b = S.b || LOOT.bonus(), wk = S.weak > 0 ? 0.5 : 1, pct = (S.sit ? REGEN.sit : REGEN.stand) / 60;
      S.sp = Math.min(S.maxSp, S.sp + (S.maxSp * pct + b.spRegen) * wk * dt);   // SP trickles even in a fight
      if (S.calm > 4 || S.sit) S.hp = Math.min(S.maxHp, S.hp + (S.maxHp * pct + b.hpRegen) * wk * dt);
    }
    if (P.dead) {
      S.deadT += dt; P.fade = Math.min(1, Math.max(0, (S.deadT - 1.4) / 0.5));
      if (S.deadT >= 2) {   // wake at the start: lose 10 % of this level's EXP (never a level) and half the carried Glints; wake at half HP and SP, Weakened for a bit
        const lostE = Math.min(S.exp, Math.round(needB(S.lv) * 0.1)), lostG = Math.floor(LOOT.L.glints / 2);
        S.exp -= lostE; LOOT.L.glints -= lostG; P.dead = false; S.deadT = -1; derive(false); S.hp = Math.ceil(S.maxHp * 0.5); S.sp = Math.ceil(S.maxSp * 0.5); S.calm = 99; S.weak = WEAK_T;
        S.lost = { exp: lostE, glints: lostG };
        const wk = W.WAKE || W.SPAWN; PL.place(wk.x, wk.z, wk.yaw); P.respawn = -0.5; P.fade = 1;   // wake in Hearthrock (town.js sets W.WAKE)
        for (const m of mobs) if (m.alive) { m.st = 'return'; m.aggro = false; }
        emit('wake', { lost: S.lost });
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
  let auraGeo = null, auraMat = null;
  function aura(m, t) {   // Elite: a turning gold ring at the feet and a soft glow column
    if (!m.aura) {
      if (!m.elite) return;
      auraGeo = auraGeo || new THREE.RingGeometry(0.78, 1, 40, 1); auraMat = auraMat || new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      m.aura = new THREE.Mesh(auraGeo, auraMat); m.aura.rotation.x = -Math.PI / 2; m.aura.renderOrder = 2; scene.add(m.aura);
    }
    const on = m.elite && m.alive && m.root.visible; m.aura.visible = on; if (!on) return;
    const r = (m.T.r || 0.6) * 1.9 * (1 + Math.sin(t * 4 + m.id) * 0.06);
    m.aura.position.set(m.root.position.x, m.root.position.y + 0.05, m.root.position.z); m.aura.scale.set(r, r, 1); m.aura.rotation.z = t * 1.5;
  }
  function animate(dt, t, alpha = 1) {
    for (const m of mobs) aura(m, t);
    for (const m of mobs) {
      if (!m.alive) {
        if (m.T.anim) MONSTERS.hide(m);
        if (m.root.visible) { const k = m.root.scale.x - dt * 7; if (k <= 0.05) m.root.visible = false; else { m.root.scale.setScalar(k); m.root.position.y += dt * 1.5; } }
        continue;
      }
      if (m.T.anim) { m.T.anim(m, dt, t, alpha); if (m === S.lock) lockV.set(m.root.position.x, m.root.position.y + 0.6, m.root.position.z); continue; }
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
      if (m.flower) { if (m.T.id === 'puffcap') m.flower.rotation.z = Math.sin(t * 3 + m.id) * 0.05 + (m.st === 'daze' ? Math.sin(t * 14) * 0.12 : 0); else m.flower.rotation.y += dt * (m.st === 'daze' ? 9 : 0.6); }
      m.brows.forEach(b => { b.visible = m.aggro; });
      const blink = (t * 0.7 + m.id * 0.37) % 3 < 0.07; m.eyes.forEach(e => { e.scale.y = blink || m.st === 'daze' ? 0.2 : 1.15; });
      // white flash when hit, pulsing red while winding up
      const wind = m.st === 'wind' ? 1 - m.t / m.T.wind : 0, red = wind > 0 ? 0.25 + 0.35 * Math.abs(Math.sin(t * (8 + wind * 18))) : 0;
      for (const mt of m.mats) { mt.emissive = mt.emissive || new THREE.Color(); tmpC.setRGB(0, 0, 0).lerp(RED, red).lerp(WHITE, m.flash * 0.9); mt.emissive.copy(tmpC); }
      m.tele.visible = wind > 0; if (wind > 0) { if (m.T.atkType === 'burst') { const r = m.T.burstR * m.bm * (0.35 + 0.65 * wind); m.tele.scale.set(r, r, 1); m.tele.position.set(0, 0.06, 0); } else { const r = 0.5 + wind * 0.75, l = m.T.reach / 2.5; m.tele.scale.set(r * (m.T.r / 0.55), r * 1.6 * l, 1); m.tele.position.set(0, 0.06, 1.3 * l); } m.tele.material.opacity = 0.2 + wind * 0.5; }
      if (m.T.fx) m.T.fx(m, dt, t);
    }
  }

  return { cancelCharge, GAP, gapOf, gapRaw, gapHurt, gapDeal, gapExp, CHG, PERFECT, ELITE, chargedFor, isBasic, ATK_BASE, ATK_MIN, atkInterval, hitPlayer, SKILLS, COMBO, BAR, MOB, MOBS, spawnMob, PACE, killExp, killJexp, zoneLevel, levelled, ZONE, GROW, hitChance, EVA, faceTo, moveMob, steer, wantsFight, provoke, aggroOf, WEAK_T, REGEN, usePotion, trySit, standUp, dropLoot, S, mobs, events, init, pre, step, animate, onLand, gain, progress, restore, needB, needJ, derive, pickLock, faint, damageMob, emit };
})();

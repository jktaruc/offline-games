// Skyfold jobs: the Trial of the Sky (a shrine at the Old Tower), the job screen, and the three first jobs as data:
// Bladeguard (sword and shield), Sparkweaver (staff, spells), Windrunner (bow). Skills join COMBAT.SKILLS and use a few
// extra fields: fire ('proj' | 'area' | 'heal' | 'buff' | 'taunt' | 'wall' | 'mark'), proj, area, stun, slow, weapon, job.
// Weapon models, outfits, projectiles, area spells, status effects (stun, slow, mark, taunt) and the trial all live here.
window.JOBS = (() => {
  const CB = COMBAT, SK = CB.SKILLS, S = CB.S, PL = PLAYER, P = PL.P, W = WORLD, LT = LOOT, V3 = THREE.Vector3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const G0 = { ay: 0, ap: -0.5, az: -0.2, wr: -1.0, tw: 0, ln: 0.1, cr: 0.3, la: -0.45, spin: 0 };

  // ---------- job starter gear (weaponType: sword | staff | bow; missing means sword) ----------
  Object.assign(LT.ITEMS, {
    guardblade: { name: 'Bladeguard Sword', kind: 'gear', slot: 'weapon', weaponType: 'sword', col: '#9fc4ff', glyph: '/', atk: 12, slots: 1, blade: 0xcfe0ff, desc: 'Attack +12. A Bladeguard’s first blade.' },
    buckler: { name: 'Bladeguard Buckler', kind: 'gear', slot: 'shield', offType: 'shield', col: '#c8463c', glyph: 'O', def: 6, hp: 30, slots: 1, desc: 'Defense +6, Max HP +30. Shows on your arm.' },
    sparkstaff: { name: 'Apprentice Staff', kind: 'gear', slot: 'weapon', weaponType: 'staff', jobModel: 'staff', col: '#b9a0ff', glyph: '|', atk: 10, slots: 1, desc: 'Attack +10. Casts sparks; Sparkweaver spells need a staff.' },
    windbow: { name: 'Ashwood Bow', kind: 'gear', slot: 'weapon', weaponType: 'bow', jobModel: 'bow', col: '#9fe0c0', glyph: ')', atk: 11, slots: 1, desc: 'Attack +11. Shoots arrows; Windrunner skills need a bow.' },
  });
  for (const k of ['guardblade', 'buckler', 'sparkstaff', 'windbow']) LT.ITEMS[k].id = k;

  // ---------- skills ----------
  // basic combos per weapon type (the sword keeps slash1-3)
  const NEW = {
    spark1: { name: 'Spark', wind: 0.12, hits: [0.18], dur: 0.5, cancel: 0.3, range: 14, arc: 0, dmg: 0.85, kb: 1.5, stop: 0.03, shake: 0.03, col: 0x9fd8ff, type: 'magic', fire: 'proj', proj: { kind: 'spark', speed: 22, r: 0.3 }, ranged: true, snd: 'spark', noTrail: true,
      keys: [[0, { ...G0, ap: -0.9, wr: 0 }], [0.12, { ap: -2.2, wr: 1.0, tw: 0.25, la: -0.3 }], [0.2, { ap: -1.5, wr: 1.3, tw: -0.2, ln: 0.25 }], [0.5, { ap: -0.7, wr: 0, tw: 0, ln: 0.1 }]] },
    spark2: { name: 'Spark', wind: 0.1, hits: [0.16], dur: 0.48, cancel: 0.3, range: 14, arc: 0, dmg: 0.85, kb: 1.5, stop: 0.03, shake: 0.03, col: 0x9fd8ff, type: 'magic', fire: 'proj', proj: { kind: 'spark', speed: 22, r: 0.3 }, ranged: true, snd: 'spark', noTrail: true,
      keys: [[0, { ...G0, ap: -1.2, wr: 0.5 }], [0.1, { ap: -1.9, ay: 0.6, tw: -0.3, wr: 1.0 }], [0.18, { ap: -1.4, ay: -0.3, tw: 0.3, ln: 0.2, wr: 1.4 }], [0.48, { ap: -0.7, ay: 0, tw: 0, wr: 0 }]] },
    spark3: { name: 'Spark Burst', wind: 0.24, hits: [0.3], dur: 0.72, cancel: 0.5, range: 14, arc: 0, dmg: 1.5, kb: 5, stop: 0.06, shake: 0.08, col: 0xc8b0ff, type: 'magic', fire: 'proj', proj: { kind: 'spark', speed: 18, r: 0.45, big: true }, ranged: true, snd: 'spark', noTrail: true,
      keys: [[0, { ...G0, wr: 0 }], [0.22, { ap: -2.9, wr: 1.9, la: -2.2, cr: 0.15, ln: -0.15 }], [0.3, { ap: -1.4, wr: 1.6, la: -1.0, ln: 0.35, cr: 0.4 }], [0.72, { ap: -0.7, wr: 0, la: -0.45, ln: 0.1, cr: 0.3 }]] },
    shot1: { name: 'Shot', wind: 0.1, hits: [0.14], dur: 0.45, cancel: 0.28, range: 18, arc: 0, dmg: 0.9, kb: 2, stop: 0.03, shake: 0.03, col: 0xffffff, type: 'slash', fire: 'proj', proj: { kind: 'arrow', speed: 36, r: 0.25 }, ranged: true, snd: 'bow', noTrail: true,
      keys: [[0, { ...G0, tw: -0.4, la: -1.2, ap: -1.2, ay: 0.6, az: 0 }], [0.1, { tw: -0.75, la: -1.55, ap: -1.5, ay: 1.0 }], [0.16, { ay: 0.4, ap: -1.65 }], [0.45, { tw: -0.3, la: -1.0, ap: -0.8, ay: 0.2 }]] },
    shot2: { name: 'Shot', wind: 0.1, hits: [0.14], dur: 0.45, cancel: 0.28, range: 18, arc: 0, dmg: 0.9, kb: 2, stop: 0.03, shake: 0.03, col: 0xffffff, type: 'slash', fire: 'proj', proj: { kind: 'arrow', speed: 36, r: 0.25 }, ranged: true, snd: 'bow', noTrail: true,
      keys: [[0, { ...G0, tw: -0.5, la: -1.3, ap: -1.3, ay: 0.7, az: 0 }], [0.1, { tw: -0.8, la: -1.6, ap: -1.5, ay: 1.05 }], [0.16, { ay: 0.4, ap: -1.65 }], [0.45, { tw: -0.3, la: -1.0, ap: -0.8, ay: 0.2 }]] },
    shot3: { name: 'Power Shot', wind: 0.28, hits: [0.32], dur: 0.7, cancel: 0.5, range: 20, arc: 0, dmg: 1.4, kb: 6, stop: 0.06, shake: 0.08, col: 0xfff1b8, type: 'slash', fire: 'proj', proj: { kind: 'arrow', speed: 44, r: 0.3, big: true }, ranged: true, snd: 'bow', noTrail: true,
      keys: [[0, { ...G0, tw: -0.4, la: -1.2, ap: -1.2, ay: 0.6, az: 0 }], [0.26, { tw: -0.9, la: -1.6, ap: -1.45, ay: 1.25, cr: 0.45, ln: 0 }], [0.33, { ay: 0.3, ap: -1.7, cr: 0.4 }], [0.7, { tw: -0.3, la: -1.0, ap: -0.8, ay: 0.2, cr: 0.3, ln: 0.1 }]] },

    // Bladeguard: tough up close
    bash: { name: 'Shield Bash', job: 'bladeguard', weapon: 'sword', sp: 8, cd: 4, unlock: 1, wind: 0.12, hits: [0.2], dur: 0.55, cancel: 0.4, lunge: [0.08, 0.24, 10], range: 2.1, arc: 120, dmg: 1.6, kb: 7, stop: 0.1, shake: 0.16,
      fx: 'bash', col: 0xffe2a0, type: 'impact', stun: 1.6, snd: 'bash', noTrail: true, desc: 'Ram with your shield and stun (Impact)',
      keys: [[0, { ...G0, la: -0.4, tw: 0.3 }], [0.12, { la: -0.3, tw: 0.5, cr: 0.45, ap: -0.4 }], [0.2, { la: -1.65, tw: -0.55, ln: 0.45, cr: 0.5 }], [0.55, { la: -0.5, tw: 0, ln: 0.1, cr: 0.3 }]] },
    taunt: { name: 'Taunt Roar', job: 'bladeguard', weapon: 'sword', sp: 10, cd: 10, unlock: 5, wind: 0.25, hits: [0.3], dur: 0.8, cancel: 0.6, range: 9, arc: 360, dmg: 0.4, kb: 1, stop: 0.03, shake: 0.22,
      fx: 'roar', col: 0xff8a5a, type: 'impact', fire: 'taunt', snd: 'roar', noTrail: true, desc: 'Pull every monster near you; they hit 30 % softer for 6 s',
      keys: [[0, { ...G0 }], [0.25, { ap: -1.0, ay: -1.0, az: -0.6, la: -1.2, ln: -0.25, cr: 0.45, tw: 0 }], [0.6, { ap: -1.05, ay: -1.05, la: -1.25 }], [0.8, { ...G0 }]] },
    stance: { name: 'Iron Stance', job: 'bladeguard', weapon: 'sword', sp: 14, cd: 20, unlock: 12, wind: 0.15, hits: [0.3], dur: 0.6, cancel: 0.45, range: 0, arc: 0, dmg: 0, kb: 0, stop: 0, shake: 0.08,
      fx: 'stance', col: 0xcfe0ff, type: 'impact', fire: 'buff', buff: ['iron', 8], snd: 'stance', noTrail: true, desc: 'Take half damage and never flinch for 8 s',
      keys: [[0, { ...G0 }], [0.15, { ap: -2.2, wr: -0.2, la: -1.3, cr: 0.7, ln: 0.15 }], [0.45, { ap: -2.0, la: -1.25, cr: 0.6 }], [0.6, { ...G0 }]] },
    cleave: { name: 'Sky Cleave', job: 'bladeguard', weapon: 'sword', sp: 22, cd: 9, unlock: 20, wind: 0.1, hits: ['land'], dur: 1.0, cancel: 0.85, rise: [0.1, 7.5], slam: [0.42, -20], lunge: [0.1, 0.42, 8], inv: [0.08, 0.55],
      range: 4.2, arc: 160, dmg: 3.4, kb: 10, stop: 0.14, shake: 0.35, fx: 'slam', col: 0x9fd0ff, type: 'slash', snd: 'cleave', desc: 'Leap forward and split the ground (Slash)',
      keys: [[0, { ...G0, cr: 0.6 }], [0.16, { ap: -3.1, az: 0, wr: 0.4, ln: -0.3, cr: 0.05, la: -2.4 }], [0.44, { ap: -3.2, wr: 0.5, ln: -0.4 }], [0.54, { ap: -0.8, wr: -0.3, ln: 0.65, cr: 0.9, la: -0.6 }], [1.0, { ap: -0.7, wr: -0.6, ln: 0.2, cr: 0.35, la: -0.45 }]] },

    // Sparkweaver: SP-based spells
    ember: { name: 'Ember Bolt', job: 'sparkweaver', weapon: 'staff', sp: 7, cd: 1.4, unlock: 1, wind: 0.22, hits: [0.26], dur: 0.6, cancel: 0.42, range: 16, arc: 0, dmg: 2.3, kb: 4, stop: 0.07, shake: 0.08,
      col: 0xff8a3c, type: 'magic', fire: 'proj', proj: { kind: 'ember', speed: 19, r: 0.45 }, ranged: true, snd: 'ember', noTrail: true, desc: 'A fireball that seeks your target (Magic)',
      keys: [[0, { ...G0, wr: 0 }], [0.2, { ap: -2.6, wr: 1.6, la: -1.6, ln: -0.1, tw: 0.3 }], [0.27, { ap: -1.4, wr: 1.4, la: -0.9, ln: 0.35, tw: -0.25 }], [0.6, { ap: -0.7, wr: 0, la: -0.45, ln: 0.1, tw: 0 }]] },
    frost: { name: 'Frost Ring', job: 'sparkweaver', weapon: 'staff', sp: 14, cd: 7, unlock: 5, wind: 0.3, hits: [0.35], dur: 0.8, cancel: 0.6, range: 16, arc: 0, dmg: 1.8, kb: 3, stop: 0.06, shake: 0.12,
      col: 0x9fe6ff, type: 'magic', fire: 'area', area: { r: 3.3, delay: 0.45, ticks: 1, every: 0, kind: 'frost' }, slow: 4, ranged: true, snd: 'frost', noTrail: true, desc: 'Freeze a circle around your target: slowed for 4 s (Magic)',
      keys: [[0, { ...G0, wr: 0 }], [0.25, { ap: -2.9, wr: 1.9, la: -2.6, cr: 0.1 }], [0.36, { ap: -1.0, wr: 2.1, la: -0.6, cr: 0.65, ln: 0.4 }], [0.8, { ap: -0.7, wr: 0, la: -0.45, cr: 0.3, ln: 0.1 }]] },
    mend: { name: 'Mending Light', job: 'sparkweaver', weapon: 'staff', sp: 18, cd: 10, unlock: 12, wind: 0.3, hits: [0.4], dur: 0.9, cancel: 0.7, range: 0, arc: 0, dmg: 0, kb: 0, stop: 0, shake: 0.04,
      col: 0xfff1a0, type: 'magic', fire: 'heal', snd: 'mend', noTrail: true, desc: 'Heal a quarter of your HP and more',
      keys: [[0, { ...G0, wr: 0 }], [0.3, { ap: -2.9, wr: 1.9, la: -2.8, ln: -0.2, cr: 0.1 }], [0.7, { ap: -2.95, la: -2.85 }], [0.9, { ap: -0.7, wr: 0, la: -0.45, ln: 0.1, cr: 0.3 }]] },
    galewall: { name: 'Gale Wall', job: 'sparkweaver', weapon: 'staff', sp: 16, cd: 12, unlock: 20, wind: 0.2, hits: [0.3], dur: 0.7, cancel: 0.5, range: 0, arc: 0, dmg: 1.3, kb: 12, stop: 0.05, shake: 0.12,
      col: 0xc8f4ff, type: 'wind', fire: 'wall', snd: 'wall', noTrail: true, desc: 'Raise a wall of wind that throws monsters back for 5 s (Wind)',
      keys: [[0, { ...G0, ay: -1.2, ap: -1.2, tw: -0.4, wr: 1.0 }], [0.2, { ay: -1.4, ap: -1.4, tw: -0.6 }], [0.32, { ay: 1.2, ap: -1.4, tw: 0.6, ln: 0.2, wr: 1.4 }], [0.7, { ...G0, wr: 0 }]] },

    // Windrunner: fast and ranged
    qshot: { name: 'Quick Shot', job: 'windrunner', weapon: 'bow', sp: 5, cd: 1.5, unlock: 1, wind: 0.08, hits: [0.12, 0.3], dur: 0.55, cancel: 0.4, range: 18, arc: 0, dmg: 1.15, kb: 2, stop: 0.03, shake: 0.03,
      col: 0xb8ffe0, type: 'slash', fire: 'proj', proj: { kind: 'arrow', speed: 40, r: 0.25 }, ranged: true, snd: 'bow', noTrail: true, desc: 'Two fast arrows (Slash)',
      keys: [[0, { ...G0, tw: -0.6, la: -1.5, ap: -1.4, ay: 0.9, az: 0 }], [0.1, { tw: -0.8, ay: 1.1 }], [0.14, { ay: 0.4 }], [0.26, { ay: 1.1 }], [0.32, { ay: 0.4 }], [0.55, { tw: -0.3, la: -1.0, ap: -0.8, ay: 0.2 }]] },
    rain: { name: 'Arrow Rain', job: 'windrunner', weapon: 'bow', sp: 14, cd: 8, unlock: 5, wind: 0.3, hits: [0.35], dur: 0.75, cancel: 0.55, range: 18, arc: 0, dmg: 0.75, kb: 1.5, stop: 0.02, shake: 0.04,
      col: 0xb8ffe0, type: 'wind', fire: 'area', area: { r: 3.2, delay: 0.5, ticks: 6, every: 0.18, kind: 'rain' }, ranged: true, snd: 'rain', noTrail: true, desc: 'Arrows fall on a circle around your target (Wind)',
      keys: [[0, { ...G0, tw: -0.4, la: -1.2, ap: -1.2, ay: 0.6, az: 0 }], [0.3, { tw: -0.6, la: -2.5, ap: -2.4, ay: 0.8, ln: -0.3 }], [0.37, { ay: 0.3, ap: -2.6 }], [0.75, { tw: -0.2, la: -0.8, ap: -0.7, ay: 0.1, ln: 0.1 }]] },
    tumble: { name: 'Tumble Shot', job: 'windrunner', weapon: 'bow', sp: 9, cd: 5, unlock: 12, wind: 0.02, hits: [0.34], dur: 0.62, cancel: 0.46, lunge: [0.02, 0.32, -12], inv: [0.02, 0.34], range: 18, arc: 0, dmg: 2.0, kb: 5, stop: 0.05, shake: 0.06,
      col: 0xfff1b8, type: 'slash', fire: 'proj', proj: { kind: 'arrow', speed: 44, r: 0.3, big: true }, ranged: true, snd: 'bow', noTrail: true, desc: 'Leap back out of reach and fire (Slash)',
      keys: [[0, { ...G0, cr: 0.7, ln: -0.35, tw: -0.5, la: -1.3, ap: -1.3, ay: 0.8, az: 0 }], [0.3, { cr: 0.55, ln: -0.2, tw: -0.8, la: -1.6, ay: 1.15 }], [0.36, { ay: 0.3 }], [0.62, { cr: 0.3, ln: 0.1, tw: -0.3, la: -1.0, ap: -0.8, ay: 0.2 }]] },
    hawk: { name: 'Hawk Mark', job: 'windrunner', weapon: 'bow', sp: 12, cd: 14, unlock: 20, wind: 0.2, hits: [0.3], dur: 0.8, cancel: 0.6, range: 22, arc: 0, dmg: 1.8, kb: 4, stop: 0.06, shake: 0.08,
      col: 0xffd36e, type: 'wind', fire: 'mark', proj: { kind: 'hawk', speed: 20, r: 0.5 }, ranged: true, snd: 'hawk', noTrail: true, desc: 'A hawk strikes and marks your target: it takes 30 % more damage for 10 s',
      keys: [[0, { ...G0 }], [0.2, { ap: -3.0, az: -0.3, la: -0.8, ln: -0.1, wr: -0.2 }], [0.6, { ap: -3.05 }], [0.8, { ...G0 }]] },
  };
  for (const k in NEW) { NEW[k].id = k; SK[k] = NEW[k]; }
  // staff pacing (John: the staff attacked too fast): sparks charge up longer and recover longer (about half the rate), spells cast a little longer
  function slow(sk, pre, post) {
    const h = sk.hits[0], f = t => t <= h ? t * pre : h * pre + (t - h) * post;
    sk.wind = f(sk.wind); sk.cancel = f(sk.cancel); sk.dur = f(sk.dur); sk.hits = sk.hits.map(f); sk.keys = sk.keys.map(([t, k]) => [f(t), k]);
  }
  slow(SK.spark1, 2.2, 2); slow(SK.spark2, 2.2, 2); slow(SK.spark3, 1.8, 1.7);
  for (const k of ['spark1', 'spark2', 'spark3']) SK[k].charge = true;
  for (const k of ['ember', 'frost', 'mend', 'galewall']) { slow(SK[k], 1.25, 1); SK[k].charge = true; }
  // basic attacks now come every 2 s at the start (COMBAT.atkInterval), so each hit lands harder to keep fights about as long
  // skills (John, 2026-12-10): every cooldown is longer than the basic attack (2 s) and each use hits harder than a basic attack. [cooldown s, damage per hit]
  const TUNE = { gale: [6, 2.2], whirl: [10, 2.4], skyfall: [14, 7.5], bash: [8, 6], taunt: [15, 2], stance: [30, 0], cleave: [20, 9],
    ember: [6, 7], frost: [10, 6.5], mend: [18, 0], galewall: [20, 6], qshot: [6, 2.2], rain: [14, 0.8], tumble: [12, 4.5], hawk: [25, 3] };
  for (const k in TUNE) if (SK[k]) { SK[k].cd = TUNE[k][0]; SK[k].dmg = TUNE[k][1]; }
  for (const [ks, f] of [[['slash1', 'slash2', 'slash3'], 3.2], [['shot1', 'shot2', 'shot3'], 2.3], [['spark1', 'spark2', 'spark3'], 2.4]]) for (const k of ks) SK[k].dmg = +(SK[k].dmg * f).toFixed(2);
  // one-word labels for the touch buttons
  const SHORT = { gale: 'Gale', whirl: 'Whirl', skyfall: 'Skyfall', bash: 'Bash', taunt: 'Taunt', stance: 'Stance', cleave: 'Cleave', ember: 'Ember', frost: 'Frost', mend: 'Mend', galewall: 'Wall', qshot: 'Quick', rain: 'Rain', tumble: 'Tumble', hawk: 'Hawk' };
  for (const k in SHORT) if (SK[k]) SK[k].short = SHORT[k];

  const JOBS = {
    novice: { name: 'Novice', weapon: 'sword', maxJ: 10, skills: ['gale', 'whirl', 'skyfall'], hp: 1, sp: 1, def: 0, aspd: 1 },
    bladeguard: { name: 'Bladeguard', weapon: 'sword', gear: ['guardblade', 'buckler'], maxJ: 40, skills: ['bash', 'taunt', 'stance', 'cleave'], hp: 1.25, sp: 0.9, def: 6, aspd: 1,
      role: 'Sword and shield. Tough up close: stuns, pulls monsters off you and shrugs off hits.', look: { tunic: 0x3f6fb0, trim: 0xe8e2d0, cape: 0xc8463c, capeIn: 0xf0a08a, belt: 0x5a3d2e, boot: 0x5a3d2e } },
    sparkweaver: { name: 'Sparkweaver', weapon: 'staff', gear: ['sparkstaff'], maxJ: 40, skills: ['ember', 'frost', 'mend', 'galewall'], hp: 1, sp: 1.6, def: 0, aspd: 1,
      role: 'Staff and spells. Magic cuts through armor; spells cost SP. Heals and walls keep you safe.', look: { tunic: 0x7a4fb8, trim: 0xf6e6ff, cape: 0x3a2e6e, capeIn: 0xb9a0ff, belt: 0x4a3566, boot: 0x4a3566 } },
    windrunner: { name: 'Windrunner', weapon: 'bow', gear: ['windbow'], maxJ: 40, skills: ['qshot', 'rain', 'tumble', 'hawk'], hp: 1, sp: 1.1, def: 0, aspd: 1.15,
      role: 'Bow. Fast and ranged: shoots from afar, rains arrows and leaps out of reach.', look: { tunic: 0x4f8f4a, trim: 0xe9dcc0, cape: 0x2f6b5a, capeIn: 0x9fe0c0, belt: 0x6b4a32, boot: 0x6b4a32 } },
  };
  const FIRST = ['bladeguard', 'sparkweaver', 'windrunner'];
  const WNAME = { sword: 'a sword', staff: 'a staff', bow: 'a bow' };
  const COMBOS = { sword: ['slash1', 'slash2', 'slash3'], staff: ['spark1', 'spark2', 'spark3'], bow: ['shot1', 'shot2', 'shot3'] };
  S.job = 'novice'; S.page = 0; S.buffs = {}; S.trialWon = false;

  const job = () => JOBS[S.job] || JOBS.novice;
  const wtype = () => { const g = LT.eqItem('weapon'); return (g && LT.ITEMS[g.id].weaponType) || 'sword'; };
  const maxJ = () => job().maxJ;
  const hasJob = () => S.job !== 'novice';
  // the skill bar: page 0 = job skills, page 1 = Novice skills (a Novice only has page 1)
  const bar = () => hasJob() && S.page === 0 ? job().skills : JOBS.novice.skills;
  const barKey = () => S.job + (hasJob() ? S.page : 1);
  const locked = sk => sk.job ? (S.job !== sk.job || S.jlv < sk.unlock) : (!hasJob() && S.jlv < (sk.unlock || 0));
  const combo = () => COMBOS[wtype()] || COMBOS.sword;
  const reach = () => wtype() === 'sword' ? 2.1 : wtype() === 'staff' ? 9 : 12;
  function swap() { if (!hasJob()) { CB.emit('deny', { why: 'Your Novice skills are all on the bar' }); return; } S.page = 1 - S.page; CB.emit('page', { page: S.page }); }
  // job bonuses for derive(): attack from job level (a job keeps the Novice's +9), HP/SP multipliers, defense, attack speed
  // attack speed: every attack and skill plays at BASE_ASPD (John: 70 %) times the job's and the weapon's speed (an item's aspd, else by type)
  const BASE_ASPD = 0.7, WASPD = { sword: 1, staff: 0.95, bow: 1.1 };
  const weaponAspd = () => { const g = LT.eqItem('weapon'), it = g && LT.ITEMS[g.id]; return (it && it.aspd) || WASPD[wtype()] || 1; };
  const bonus = () => { const j = job(); return { atk: hasJob() ? 9 + (S.jlv - 1) : S.jlv - 1, hp: j.hp, sp: j.sp, def: j.def, aspd: BASE_ASPD * j.aspd * weaponAspd() }; };
  const newSkills = (from, to) => (hasJob() ? job().skills : JOBS.novice.skills).map(k => SK[k]).filter(k => k.unlock > from && k.unlock <= to).map(k => k.name);
  function canUse(sk) {   // job skills need the job's weapon
    if (sk.weapon && wtype() !== sk.weapon) return `${sk.name} needs ${WNAME[sk.weapon]}`;
    return null;
  }
  // damage taken by a monster (Hawk Mark) and by the player (Iron Stance, a taunted monster)
  const takeMul = m => (m.mark > 0 ? 1.3 : 1);
  const hurtMul = m => (S.buffs.iron > 0 ? 0.5 : 1) * (m && m.taunt > 0 ? 0.7 : 1);
  const noFlinch = () => S.buffs.iron > 0;
  const buffText = () => [S.buffs.iron > 0 ? 'Iron Stance' : ''].filter(Boolean).join(' · ');

  // ---------- targets and aim ----------
  const wrap = a => { a %= Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return a; };
  const hittable = m => m.alive && !(m.T.hittable && !m.T.hittable(m));
  function target(want, maxD = 18) {
    if (S.lock && S.lock.alive) return S.lock;
    let best = null, bs = 1e9;
    for (const m of CB.mobs) {
      if (!hittable(m)) continue; const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > maxD || Math.abs(m.y - P.pos.y) > 7) continue;
      const a = Math.abs(wrap(Math.atan2(dx, dz) - want)); if (a > 0.75) continue;
      const s = d * 0.25 + a * 6; if (s < bs) { bs = s; best = m; }
    }
    return best;
  }
  // yaw for a ranged action: the target nearest the view (or stick) direction, else that direction
  function aimYaw(ix, iz) {
    const want = Math.hypot(ix, iz) > 0.1 ? Math.atan2(ix, iz) : CAMERA.yaw, t = target(want);
    return t ? Math.atan2(t.x - P.pos.x, t.z - P.pos.z) : want;
  }

  // ---------- look: outfits, accessories, weapon models ----------
  let rig = null, lite = false, scene = null;
  const R = { acc: {}, base: {}, staff: null, bow: null, staffTip: null, bowGrip: null, lookJob: null, lookW: null, preview: null };
  const olM = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
  function add(geo, mat, parent, x = 0, y = 0, z = 0, ol = 1.08) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !lite; parent.add(m);
    if (ol) { const o = new THREE.Mesh(geo, olM); o.scale.setScalar(ol); m.add(o); }
    return m;
  }
  function buildLook() {
    const T = c => W.toon(c), steel = T(0xc9d4e2), gold = T(0xf2c14e), wood = T(0x7a5236);
    for (const k in rig.mats) if (rig.mats[k].color) R.base[k] = rig.mats[k].color.getHex();
    // Bladeguard: steel pauldrons on both shoulders and a steel circlet
    const bg = R.acc.bladeguard = [];
    for (const a of [rig.armL, rig.armR]) { const p = add(new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), steel, a, 0, 0.0, 0, 1.08); p.scale.set(1.1, 0.8, 1.1); bg.push(p); bg.push(add(new THREE.TorusGeometry(0.105, 0.016, 6, 14).rotateX(Math.PI / 2), gold, a, 0, -0.005, 0, 0)); }
    const circ = add(new THREE.TorusGeometry(0.315, 0.03, 6, 28), steel, rig.head, 0, 0.13, -0.01, 0); circ.rotation.x = Math.PI / 2 - 0.25; bg.push(circ);
    bg.push(add(new THREE.OctahedronGeometry(0.045), T(0x7fc8ff), rig.head, 0, 0.19, 0.31, 1.12));
    // Sparkweaver: a wide pointed hat with a star
    const sw = R.acc.sparkweaver = [], hat = new THREE.Group(); hat.position.set(0, 0.2, -0.02); hat.rotation.x = -0.18; rig.head.add(hat); sw.push(hat);
    const hm = T(0x5a3fa0);
    add(new THREE.CylinderGeometry(0.42, 0.44, 0.035, 26), hm, hat, 0, 0, 0, 1.06);
    const cone = add(new THREE.ConeGeometry(0.25, 0.42, 20), hm, hat, 0, 0.22, 0, 1.05);
    const tip = add(new THREE.ConeGeometry(0.11, 0.2, 12), hm, cone, 0, 0.26, -0.04, 1.06); tip.rotation.x = -0.7;
    add(new THREE.TorusGeometry(0.235, 0.03, 6, 22).rotateX(Math.PI / 2), T(0xffd36e), hat, 0, 0.05, 0, 0);
    add(new THREE.OctahedronGeometry(0.05), T(0xffe38a), tip, 0, 0.1, 0, 1.12);
    // Windrunner: a feather in the hair, a scarf and a quiver on the back
    const wr = R.acc.windrunner = [];
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(0.09, 0.16, 0.02, 0.42); fs.quadraticCurveTo(-0.08, 0.18, 0, 0);
    const fe = add(new THREE.ExtrudeGeometry(fs, { depth: 0.02, bevelEnabled: false }), T(0xf4f8ff), rig.head, 0.2, 0.12, -0.08, 1.1); fe.rotation.set(-0.6, 0.4, -0.5); wr.push(fe);
    wr.push(add(new THREE.TorusGeometry(0.15, 0.055, 8, 18).rotateX(Math.PI / 2), T(0x9fe0c0), rig.body, 0, 0.42, 0, 1.06));
    const q = new THREE.Group(); q.position.set(0.1, 0.24, -0.2); q.rotation.set(0.15, 0, -0.45); rig.body.add(q); wr.push(q);
    add(new THREE.CylinderGeometry(0.075, 0.06, 0.42, 10), T(0x8a5a3c), q, 0, 0, 0, 1.08);
    for (let i = 0; i < 3; i++) { const f = add(new THREE.BoxGeometry(0.03, 0.09, 0.05), T(i === 1 ? 0xffffff : 0xe8604c), q, (i - 1) * 0.035, 0.26, 0, 0); f.rotation.z = (i - 1) * 0.2; add(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), wood, q, (i - 1) * 0.035, 0.19, 0, 0); }
    for (const k in R.acc) R.acc[k].forEach(m => { m.visible = false; });
    // staff: right hand, crystal on top (the group's tilt keeps it upright in the idle pose)
    const st = R.staff = new THREE.Group(); st.rotation.x = 0.9; rig.wrist.add(st); st.visible = false;
    add(new THREE.CylinderGeometry(0.025, 0.03, 1.25, 8), wood, st, 0, 0.12, 0, 1.12);
    add(new THREE.TorusGeometry(0.075, 0.018, 6, 14), gold, st, 0, 0.78, 0, 0);
    const crys = R.crys = add(new THREE.OctahedronGeometry(0.085), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), st, 0, 0.86, 0, 1.12); crys.scale.set(0.8, 1.3, 0.8);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.softTex('rgba(170,220,255,0.9)', 'rgba(170,220,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(0.45); glow.position.y = 0.86; st.add(glow); R.glow = glow;
    R.staffTip = new THREE.Object3D(); R.staffTip.position.y = 0.9; st.add(R.staffTip);
    // bow: left hand; limbs along the arm's z so it stands upright when the arm points forward; the string faces the archer
    const bw = R.bow = new THREE.Group(); bw.position.set(0, -0.3, 0); rig.armL.add(bw); bw.visible = false; bw.userData.weapon = true;
    const pts = []; for (let i = 0; i <= 16; i++) { const a = -1.1 + 2.2 * i / 16; pts.push(new V3(0, 0.42 * (1 - Math.cos(a)) * 0.9, 0.42 * Math.sin(a))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.022, 6, false), T(0x8a5a3c), bw, 0, 0, 0, 0);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(6, 11)), 6, 0.032, 6, false), T(0x2f6b5a), bw, 0, 0, 0, 0);
    const tipY = 0.42 * (1 - Math.cos(1.1)) * 0.9, tipZ = 0.42 * Math.sin(1.1);
    add(new THREE.CylinderGeometry(0.005, 0.005, tipZ * 2, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4f0e0 }), bw, 0, tipY, 0, 0);
    R.bowGrip = new THREE.Object3D(); bw.add(R.bowGrip);
    R.sword = rig.swordParts || rig.wrist.children.filter(c => c.isMesh);
  }
  // colours and accessories for a job; the weapon model follows the equipped weapon (or the previewed job)
  function applyLook(jid) {
    if (!rig) return; const j = JOBS[jid] || JOBS.novice, lk = j.look || {}, col = {};
    for (const k in R.base) col[k] = lk[k] !== undefined ? lk[k] : R.base[k];
    R.lookJob = jid;
    if (window.GEAR && GEAR.setBase) { GEAR.setBase(col); PL.setGear(); }   // gear colours (armor, cape, boots) still win over the outfit
    else for (const k in col) rig.mats[k].color.setHex(col[k]);
    afterGear();
  }
  // after the gear models are shown: job accessories; a helmet hides the hat, circlet and feather (and the leaf tuft stays under the hat)
  // characters: hair, skin and Novice outfit colour from the character's look (jobs still wear their own outfit)
  function setOutfit(o) {
    if (!rig) return; Object.assign(R.base, o);
    for (const k of ['hair', 'skin']) if (o[k] !== undefined && rig.mats[k]) rig.mats[k].color.setHex(o[k]);
    applyLook(R.preview || S.job);
  }
  // the character screen previews a job outfit and weapon (null: back to the real job)
  function previewJob(k) { if (!rig) return; R.preview = k && JOBS[k] ? k : null; applyLook(R.preview || S.job); applyWeapon(R.preview ? JOBS[R.preview].weapon : wtype()); }
  function afterGear() {
    if (!rig || !R.acc.bladeguard) return; const jid = R.preview || R.lookJob || S.job, g = LT.eqItem && LT.eqItem('head'), helm = !R.preview && g && window.GEAR && GEAR.DEF[g.id];
    for (const k in R.acc) R.acc[k].forEach(m => { m.visible = k === jid && !helm; });
    if (jid === 'sparkweaver' && !helm) rig.tuft.visible = rig.tuft2.visible = false;
  }
  function applyWeapon(w) {
    const g = LT.eqItem('weapon'), model = R.preview ? JOBS[R.preview].weapon : g && LT.ITEMS[g.id].jobModel ? w : (w === 'sword' ? 'sword' : null);
    if (R.preview || !window.GEAR) R.sword.forEach(m => { m.visible = model === 'sword'; });   // otherwise gear.js shows or hides the sword
    R.staff.visible = model === 'staff' && !!(R.preview || (g && LT.ITEMS[g.id].jobModel)); R.bow.visible = model === 'bow' && !!(R.preview || (g && LT.ITEMS[g.id].jobModel));
    if (R.preview) { rig.shield.visible = R.preview === 'bladeguard'; if (window.GEAR) for (const c of rig.wrist.children) if (c.isMesh && !R.sword.includes(c) && c !== R.staff) c.visible = false; }
    R.lookW = (R.preview || '') + w;
  }

  // ---------- projectiles ----------
  const projs = [];
  const softT = () => W.softTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
  let soft = null;
  function projMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'arrow') {
      const wood = W.toon(0xd9b27c), tipM = W.toon(0xdfe8f2), fl = W.toon(0xffffff);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4).rotateX(Math.PI / 2), wood, g, 0, 0, 0, 0);
      add(new THREE.ConeGeometry(0.03, 0.09, 4).rotateX(Math.PI / 2), tipM, g, 0, 0, 0.39, 0);
      for (let i = 0; i < 2; i++) { const f = add(new THREE.PlaneGeometry(0.06, 0.12), fl, g, 0, 0, -0.3, 0); f.rotation.set(Math.PI / 2, 0, i * Math.PI / 2); f.material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xb8ffe0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); s.scale.setScalar(0.35); g.add(s); g.userData.glow = s;
    } else if (kind === 'hawk') {
      const bm = W.toon(0x8a5a3c), wm = W.toon(0xd9b27c);
      const b = add(new THREE.SphereGeometry(0.12, 10, 8), bm, g, 0, 0, 0, 1.1); b.scale.set(0.8, 0.7, 1.6);
      add(new THREE.ConeGeometry(0.035, 0.08, 6).rotateX(Math.PI / 2), W.toon(0xffd36e), g, 0, 0, 0.22, 0);
      g.userData.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(0.06 * s, 0.03, 0); g.add(w); const m = add(new THREE.BoxGeometry(0.42, 0.02, 0.16), wm, w, 0.21 * s, 0, 0, 1.1); m.rotation.y = 0.2 * s; return w; });
    } else {
      const big = kind === 'ember' ? 0xffa04a : 0xa8dcff;
      const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); core.scale.setScalar(0.3); g.add(core);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: big, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(kind === 'ember' ? 1.1 : 0.7); g.add(halo);
      g.userData.halo = halo;
    }
    g.visible = false; scene.add(g); return g;
  }
  const tmp = new V3(), tmp2 = new V3();
  function spawnProj(sk, kind, from, dir, tgt, o = {}) {
    let p = projs.find(q => !q.on && q.kind === kind);
    if (!p) { p = { kind, mesh: projMesh(kind) }; projs.push(p); }
    Object.assign(p, { on: true, sk, x: from.x, y: from.y, z: from.z, dx: dir.x, dy: dir.y, dz: dir.z, sp: o.speed || sk.proj.speed, r: (sk.proj && sk.proj.r) || 0.3, tgt, life: o.life || 1.4, t: 0, fake: !!o.fake, big: !!(sk.proj && sk.proj.big), hit: new Set(), home: o.home !== undefined ? o.home : 5 });
    p.mesh.visible = true; p.mesh.scale.setScalar(p.big ? 1.35 : 1); p.mesh.position.set(p.x, p.y, p.z);
    return p;
  }
  function origin(out) {
    const w = wtype();
    if (w === 'staff' && R.staff.visible) R.staffTip.getWorldPosition(out);
    else if (w === 'bow' && R.bow.visible) { R.bowGrip.getWorldPosition(out); out.y += 0.05; }
    else out.set(P.pos.x + Math.sin(P.yaw) * 0.5, P.pos.y + 1.0, P.pos.z + Math.cos(P.yaw) * 0.5);
    if (!isFinite(out.x) || out.distanceTo(P.pos) > 3) out.set(P.pos.x + Math.sin(P.yaw) * 0.5, P.pos.y + 1.0, P.pos.z + Math.cos(P.yaw) * 0.5);
    return out;
  }
  function aimDir(from, tgt, out) {
    if (tgt) { out.set(tgt.x - from.x, tgt.y + 0.6 + (tgt.T.fly ? 0.2 : 0) - from.y, tgt.z - from.z); if (out.lengthSq() < 1e-4) out.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); }
    else out.set(Math.sin(P.yaw), -0.02, Math.cos(P.yaw));
    return out.normalize();
  }
  function stepProjs(dt) {
    for (const p of projs) {
      if (!p.on) continue; p.t += dt;
      if (p.tgt && p.home > 0 && p.tgt.alive) {   // gentle homing so shots at a moving target still land
        aimDir(tmp.set(p.x, p.y, p.z), p.tgt, tmp2); const k = Math.min(1, dt * p.home);
        p.dx += (tmp2.x - p.dx) * k; p.dy += (tmp2.y - p.dy) * k; p.dz += (tmp2.z - p.dz) * k; const l = Math.hypot(p.dx, p.dy, p.dz) || 1; p.dx /= l; p.dy /= l; p.dz /= l;
      }
      const n = Math.max(1, Math.ceil(p.sp * dt / 0.35));   // sub-steps so fast arrows never skip a monster
      for (let s = 0; s < n && p.on; s++) {
        p.x += p.dx * p.sp * dt / n; p.y += p.dy * p.sp * dt / n; p.z += p.dz * p.sp * dt / n;
        if (p.fake) { const g = W.groundAt(p.x, p.z, p.y + 1); if (g.y > W.NONE && p.y <= g.y + 0.05) { p.on = false; FX.burst(p.x, g.y + 0.1, p.z, 3, { col: FX.COL.dust, sp: 1.5, size: 0.12, life: 0.3, up: 1 }); } continue; }
        for (const m of CB.mobs) {
          if (!hittable(m) || p.hit.has(m)) continue;
          const ex = m.x - p.x, ez = m.z - p.z, hd = Math.hypot(ex, ez), dy = p.y - m.y;
          if (hd < m.T.r + p.r && dy > -0.4 && dy < m.T.r * 2 + 0.7) {
            p.hit.add(m); const l = Math.hypot(p.dx, p.dz) || 1;
            if (p.sk.fire === 'mark') { m.mark = 10; CB.emit('mark', { m }); }
            CB.damageMob(m, p.sk, p.dx / l, p.dz / l);
            const col = new THREE.Color(p.sk.col);
            FX.burst(p.x, p.y, p.z, p.kind === 'ember' ? 26 : 12, { col, sp: p.kind === 'ember' ? 5 : 4, size: p.kind === 'ember' ? 0.22 : 0.14, life: 0.4, up: 1 });
            if (p.kind === 'ember') { FX.wave(m.x, m.y, m.z, 1.6, 0xffa04a, 0.35); FX.flash(p.x, p.y, p.z, 2.4, new THREE.Color(0xffc070)); }
            FX.projHit(p.kind, p, m, p.big);
            p.on = false; break;
          }
        }
        if (!p.on) break;
        const g = W.groundAt(p.x, p.z, p.y + 0.5), q = W.query(p.x, p.y, p.z, 0.12);
        if ((g.y > W.NONE && p.y < g.y) || (q.col && q.d < 0.08)) { p.on = false; FX.burst(p.x, p.y, p.z, 6, { col: FX.COL.dust, sp: 2, size: 0.12, life: 0.3, up: 1 }); }
      }
      if (p.t > p.life || p.y < W.CLOUD_Y) p.on = false;
      if (!p.on) p.mesh.visible = false;
    }
  }
  function drawProjs(dt, t) {
    for (const p of projs) {
      if (!p.on) continue; const m = p.mesh;
      m.position.set(p.x, p.y, p.z); tmp.set(p.x + p.dx, p.y + p.dy, p.z + p.dz); m.lookAt(tmp);
      FX.projTrail(p.kind, p, p.big);
      if (p.kind === 'spark' || p.kind === 'ember') {
        m.userData.halo.scale.setScalar((p.kind === 'ember' ? 1.0 : 0.6) * (1 + Math.sin(t * 40) * 0.15) * (p.big ? 1.3 : 1));
      } else if (p.kind === 'hawk') { const f = Math.sin(t * 30) * 0.7; m.userData.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * f; }); }
    }
  }

  // ---------- areas (Frost Ring, Arrow Rain), the wind wall, buffs ----------
  const areas = [];
  let wall = null;
  function areaPoint(sk, out) {
    const t = target(P.yaw, sk.range || 16);
    if (t) return out.set(t.x, t.y, t.z);
    const x = P.pos.x + Math.sin(P.yaw) * 6, z = P.pos.z + Math.cos(P.yaw) * 6, g = W.groundAt(x, z, P.pos.y + 3);
    return out.set(x, g.y > W.NONE ? g.y : P.pos.y, z);
  }
  function fire(sk, hi) {
    const from = origin(new V3());
    switch (sk.fire) {
      case 'proj': {
        const t = target(P.yaw, sk.range || 18), d = aimDir(from, t, new V3());
        spawnProj(sk, sk.proj.kind, from, d, t);
        if (sk.proj.kind === 'arrow') AUDIO.play('bow', { big: sk.proj.big }); else if (sk.id !== 'ember') AUDIO.play('spark');
        FX.burst(from.x, from.y, from.z, 6, { col: new THREE.Color(sk.col), sp: 2, size: 0.12, life: 0.25 });
        FX.projHit('launch', from, from, false);
        break;
      }
      case 'mark': {   // a hawk dives from above you onto the target
        const t = target(P.yaw, sk.range || 22); if (!t) { CB.emit('deny', { why: 'No target for the hawk' }); break; }
        const st = new V3(P.pos.x - Math.sin(P.yaw) * 1.5, P.pos.y + 6, P.pos.z - Math.cos(P.yaw) * 1.5);
        spawnProj(sk, 'hawk', st, aimDir(st, t, new V3()), t, { life: 3, home: 9 });
        break;
      }
      case 'area': {
        const c = areaPoint(sk, new V3()), A = sk.area;
        let a = areas.find(q => !q.on); if (!a) { a = { ring: FX.ringMesh(0xffffff, 0), ring2: FX.ringMesh(0xffffff, 0) }; areas.push(a); }
        Object.assign(a, { on: true, sk, x: c.x, y: c.y, z: c.z, t: -A.delay, n: 0, nextT: 0 });
        a.ring.material.color.set(sk.col); a.ring2.material.color.set(0xffffff); a.ring.visible = a.ring2.visible = true;
        break;
      }
      case 'heal': {
        const n = Math.round(25 + S.maxHp * 0.25 + S.jlv * 3), got = Math.min(n, S.maxHp - Math.ceil(S.hp));
        S.hp = Math.min(S.maxHp, S.hp + n);
        HUD.num(P.pos.x, P.pos.y + 1.6, P.pos.z, `+${Math.max(0, got)} HP`, 'heal'); BLOG.add('skill', `Mending Light heals ${Math.max(0, got)} HP`);
        FX.burst(P.pos.x, P.pos.y + 0.3, P.pos.z, 34, { col: new THREE.Color(0xfff1a0), sp: 1.5, size: 0.2, life: 1.0, up: 3 });
        FX.burst(P.pos.x, P.pos.y + 0.8, P.pos.z, 18, { col: FX.COL.heal, sp: 2.5, size: 0.16, life: 0.8, up: 1.5 });
        FX.wave(P.pos.x, P.pos.y, P.pos.z, 2.4, 0xfff1a0, 0.7); FX.heal(P.pos);
        break;
      }
      case 'buff': {
        const [id, t] = sk.buff; S.buffs[id] = t; BLOG.add('skill', `${sk.name}: ${t} s`);
        FX.wave(P.pos.x, P.pos.y, P.pos.z, 2.2, sk.col, 0.5); FX.burst(P.pos.x, P.pos.y + 1, P.pos.z, 22, { col: new THREE.Color(sk.col), sp: 3, size: 0.16, life: 0.6, up: 1 });
        CAMERA.kick(0.08, 1); FX.buff(sk, P.pos);
        break;
      }
      case 'taunt': {
        let n = 0;
        for (const m of CB.mobs) {
          if (!hittable(m)) continue; const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz);
          if (d > sk.range || Math.abs(m.y - P.pos.y) > 4) continue;
          n++; m.taunt = 6; m.aggro = true;
          if (/idle|wander|return/.test(m.st)) { m.st = 'notice'; m.t = 0.25; }
          CB.damageMob(m, sk, dx / (d || 1), dz / (d || 1));
          HUD.num(m.x, m.y + 1.4, m.z, '!', 'crit');
        }
        FX.wave(P.pos.x, P.pos.y, P.pos.z, sk.range, 0xff8a5a, 0.6); FX.wave(P.pos.x, P.pos.y, P.pos.z, sk.range * 0.6, 0xffffff, 0.4);
        FX.roar(sk, P.pos); CAMERA.kick(0.18, 2); BLOG.add('skill', n ? `Taunt Roar pulls ${n} monster${n > 1 ? 's' : ''}` : 'Taunt Roar echoes');
        break;
      }
      case 'wall': {
        const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
        if (!wall) {
          const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
          for (let i = 0; i < 14; i++) { x.strokeStyle = `rgba(220,248,255,${0.25 + Math.random() * 0.5})`; x.lineWidth = 2 + Math.random() * 3; x.beginPath(); const y0 = Math.random() * 128; x.moveTo(0, y0); x.bezierCurveTo(20, y0 - 20, 44, y0 + 20, 64, y0 - 4); x.stroke(); }
          const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 1);
          const g = new THREE.Group();
          for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0 })); m.position.set(0, 1.3, i * 0.25 - 0.12); g.add(m); }
          scene.add(g); wall = { g, tex, on: false };
        }
        const x = P.pos.x + fx * 2.6, z = P.pos.z + fz * 2.6, gy = W.groundAt(x, z, P.pos.y + 2).y;
        Object.assign(wall, { on: true, sk, x, z, y: gy > W.NONE ? gy : P.pos.y, nx: fx, nz: fz, t: 5, hit: new Set() });   // it drifts forward about 3 m, then holds
        wall.g.position.set(wall.x, wall.y, wall.z); wall.g.rotation.y = P.yaw; wall.g.visible = true;
        FX.burst(wall.x, wall.y + 0.5, wall.z, 30, { col: FX.COL.gale, sp: 4, size: 0.2, life: 0.6, up: 2 }); FX.wall(wall.x, wall.y, wall.z);
        break;
      }
    }
  }
  function stepAreas(dt) {
    for (const a of areas) {
      if (!a.on) continue; a.t += dt; const A = a.sk.area;
      if (a.t >= 0 && a.t >= a.nextT && a.n < A.ticks) {
        a.n++; a.nextT += A.every || 1;
        if (A.kind === 'rain') for (let i = 0; i < 4; i++) { const ang = Math.random() * 6.28, r = Math.sqrt(Math.random()) * A.r, from = new V3(a.x + Math.cos(ang) * r + 1, a.y + 9, a.z + Math.sin(ang) * r + 0.6); spawnProj(a.sk, 'arrow', from, new V3(-0.11, -1, -0.066).normalize(), null, { fake: true, speed: 30, life: 1, home: 0 }); }
        for (const m of CB.mobs) {
          if (!hittable(m)) continue; const dx = m.x - a.x, dz = m.z - a.z, d = Math.hypot(dx, dz);
          if (d > A.r + m.T.r || m.y - a.y > 3.5 || a.y - m.y > 2.5) continue;
          CB.damageMob(m, a.sk, d > 0.01 ? dx / d : 1, d > 0.01 ? dz / d : 0);
          if (a.sk.slow) { m.slow = a.sk.slow; }
        }
        FX.area(A.kind, a, A);
        if (A.kind === 'frost') {
          FX.wave(a.x, a.y, a.z, A.r * 1.2, 0x9fe6ff, 0.6); FX.wave(a.x, a.y, a.z, A.r * 0.7, 0xffffff, 0.4);
          FX.burst(a.x, a.y + 0.3, a.z, 40, { col: new THREE.Color(0xd8f4ff), sp: 5, size: 0.18, life: 0.7, up: 2, flat: true });
          CAMERA.kick(0.1, 1); AUDIO.play('frostHit');
        } else AUDIO.play('rainHit');
      }
      // the telegraph ring fills during the delay, then fades
      const r = A.r, k = a.t < 0 ? 1 + a.t / A.delay : 1, fade = a.n >= A.ticks ? Math.max(0, 1 - (a.t - a.nextT + (A.every || 1)) * 3) : 1;
      a.ring.position.set(a.x, a.y + 0.07, a.z); a.ring.scale.set(r, r, 1); a.ring.material.opacity = 0.55 * fade;
      a.ring2.position.set(a.x, a.y + 0.08, a.z); a.ring2.scale.set(r * k, r * k, 1); a.ring2.material.opacity = (a.t < 0 ? 0.6 : 0.3) * fade;
      if (a.n >= A.ticks && fade <= 0) { a.on = false; a.ring.visible = a.ring2.visible = false; }
    }
    if (wall && wall.on) {
      wall.t -= dt; const px = -wall.nz, pz = wall.nx, v = 4.5 * Math.max(0, (wall.t - 4.3) / 0.7);
      if (v > 0) { const nx = wall.x + wall.nx * v * dt, nz = wall.z + wall.nz * v * dt, g = W.groundAt(nx, nz, wall.y + 1.5); if (g.y > W.NONE && Math.abs(g.y - wall.y) < 1.5) { wall.x = nx; wall.z = nz; wall.y = g.y; wall.g.position.set(nx, g.y, nz); } }
      for (const m of CB.mobs) {
        if (!hittable(m)) continue; const ex = m.x - wall.x, ez = m.z - wall.z, along = ex * wall.nx + ez * wall.nz, side = ex * px + ez * pz;
        if (Math.abs(side) > 2.6 + m.T.r || along < -0.7 - m.T.r || along > 1.0 + m.T.r) continue;
        m.kx = wall.nx * 11; m.kz = wall.nz * 11;   // thrown back while touching the wall
        if (!wall.hit.has(m)) { wall.hit.add(m); CB.damageMob(m, wall.sk, wall.nx, wall.nz); }
      }
      if (wall.t <= 0) { wall.on = false; wall.g.visible = false; }
    }
    for (const k in S.buffs) { S.buffs[k] -= dt; if (S.buffs[k] <= 0) { delete S.buffs[k]; if (k === 'iron') BLOG.add('status', 'Iron Stance fades'); } }
  }
  // status on monsters: stun (nearly frozen), slow (half speed), mark, taunt; timers run on real time
  function stepStatus(dt) {
    for (const m of CB.mobs) {
      if (!m.alive) { m.stun = m.slow = m.mark = m.taunt = 0; m.ts = 1; continue; }
      if (m.stun > 0) m.stun -= dt; if (m.slow > 0) m.slow -= dt; if (m.mark > 0) m.mark -= dt; if (m.taunt > 0) m.taunt -= dt;
      m.ts = m.stun > 0 ? 0.04 : m.slow > 0 ? 0.5 : 1;
    }
  }
  const onHit = (m, sk) => { if (sk.stun) { m.stun = m.T.boss ? sk.stun * 0.35 : sk.stun; m.armor = false; CB.emit('stun', { m }); } };

  // ---------- status visuals ----------
  const marks = [];
  let fxT = 0;
  function drawStatus(dt, t) {
    fxT += dt; const puff = fxT > 0.12; if (puff) fxT = 0; let mi = 0;
    for (const m of CB.mobs) {
      if (!m.alive || !m.root.visible) continue; const top = m.root.position.y + m.T.r * 2 + 0.4;
      if (puff && m.stun > 0) { const a = t * 8; FX.burst(m.root.position.x + Math.cos(a) * 0.35, top, m.root.position.z + Math.sin(a) * 0.35, 2, { col: FX.COL.gold, sp: 0.5, sp0: 0.1, size: 0.16, life: 0.35 }); }
      if (puff && m.slow > 0) FX.burst(m.root.position.x, m.root.position.y + 0.4, m.root.position.z, 2, { col: new THREE.Color(0xc8f0ff), sp: 1, size: 0.12, life: 0.5, up: 0.6 });
      if (m.mark > 0) {
        let r = marks[mi]; if (!r) { r = marks[mi] = FX.ringMesh(0xffd36e, 0.8); }
        r.visible = true; r.position.set(m.root.position.x, m.root.position.y + 0.08, m.root.position.z); const s = m.T.r + 0.5 + Math.sin(t * 6) * 0.08; r.scale.set(s, s, 1); r.material.opacity = 0.5 + 0.3 * Math.sin(t * 6); mi++;
      }
    }
    for (; mi < marks.length; mi++) marks[mi].visible = false;
    if (wall && wall.on) { wall.tex.offset.x -= dt * 1.6; const k = Math.min(1, wall.t * 2, (5 - wall.t) * 4); wall.g.children.forEach((c, i) => { c.material.opacity = k * (0.55 + 0.25 * Math.sin(t * 9 + i)); }); if (Math.random() < 0.5) FX.burst(wall.x + (Math.random() - 0.5) * 4 * -wall.nz, wall.y + Math.random() * 2, wall.z + (Math.random() - 0.5) * 4 * wall.nx, 1, { col: FX.COL.gale, sp: 2, size: 0.14, life: 0.4, up: 2 }); }
    if (S.buffs.iron > 0 && puff) FX.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, 2, { col: new THREE.Color(0xcfe0ff), sp: 1.2, size: 0.12, life: 0.5, up: 1.5 });
  }

  // ---------- the Trial of the Sky ----------
  const TW = W.TOWER, SHR = { x: TW.x - 8.5, z: TW.z - 3, y: 0 }, BELL = { x: TW.x - (TW.r2 + 0.5), z: TW.z, y: 0 };
  const TR = { st: 'off', wave: 0, t: 0, out: 0, mobs: [], onShrine: false, banner: null, sub: '' };
  // each wave: monster level and list (John 2026-12-10: the old base-level waves were too weak; now a real fight for a level-10 Novice)
  // John 2026-12-11 "difficulty a bit lower": each wave one level lower, the last wave one monster smaller
  const WAVES = [{ lv: 4, list: ['mossbun', 'mossbun', 'mossbun', 'scampit'] },
    { lv: 5, list: ['puffcap', 'puffcap', 'spitbud', 'scampit', 'mossbun'] },
    { lv: 6, list: ['pebblit', 'gustwing', 'mossbun', 'puffcap'] }];
  const eligible = () => !hasJob() && S.lv >= 10 && S.jlv >= 10;
  const sh = {};
  function buildShrine() {
    const T = c => W.toon(c), stone = T(0xcfc6b8), dark = T(0x9a8f80), gold = T(0xf2c14e);
    SHR.y = W.groundAt(SHR.x, SHR.z).y; BELL.y = TW.mid;
    const g = sh.g = new THREE.Group(); g.position.set(SHR.x, SHR.y, SHR.z); scene.add(g);
    add(new THREE.CylinderGeometry(1.5, 1.7, 0.18, 24), stone, g, 0, 0.06, 0, 1.03);
    add(new THREE.CylinderGeometry(1.1, 1.1, 0.06, 24), T(0xe8dfcf), g, 0, 0.17, 0, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, p = add(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 8), dark, g, Math.cos(a) * 1.35, 0.6, Math.sin(a) * 1.35, 1.08); add(new THREE.SphereGeometry(0.11, 10, 8), gold, p, 0, 0.6, 0, 1.08); }
    sh.crys = add(new THREE.OctahedronGeometry(0.32), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), g, 0, 2.1, 0, 1.08); sh.crys.scale.set(0.8, 1.35, 0.8);
    sh.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0x9fd8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); sh.glow.scale.setScalar(1.6); sh.glow.position.y = 2.1; g.add(sh.glow);
    sh.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    sh.beam.position.y = 15; g.add(sh.beam);
    sh.ring = FX.ringMesh(0x9fd8ff, 0); sh.ring.visible = true;
    // the Sky Bell on the tower's rest ledge
    const b = sh.bell = new THREE.Group(); b.position.set(BELL.x, BELL.y, BELL.z); scene.add(b);
    add(new THREE.BoxGeometry(0.08, 1.6, 0.08), T(0x6b4a3a), b, -0.05, 0.8, -0.45, 1.1); add(new THREE.BoxGeometry(0.08, 1.6, 0.08), T(0x6b4a3a), b, -0.05, 0.8, 0.45, 1.1);
    add(new THREE.BoxGeometry(0.1, 0.08, 1.0), T(0x6b4a3a), b, -0.05, 1.6, 0, 1.1);
    sh.bellBody = new THREE.Group(); sh.bellBody.position.set(-0.05, 1.55, 0); b.add(sh.bellBody);
    const bl = add(new THREE.LatheGeometry([[0.0, 0], [0.12, -0.02], [0.16, -0.15], [0.2, -0.38], [0.26, -0.45], [0.0, -0.45]].map(([x, y]) => new THREE.Vector2(x, y)), 16), gold, sh.bellBody, 0, 0, 0, 1.06);
    bl.material = gold;
    sh.bellGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffe38a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); sh.bellGlow.scale.setScalar(1.4); sh.bellGlow.position.y = -0.25; sh.bellBody.add(sh.bellGlow);
    sh.arena = FX.ringMesh(0xffa04a, 0); sh.arena.visible = false;
    // objective banner
    const d = TR.banner = document.createElement('div'); d.id = 'trial'; d.hidden = true; document.body.appendChild(d);
  }
  function say(title, sub) { TR.banner.innerHTML = `<b>${title}</b>${sub ? `<small>${sub}</small>` : ''}`; TR.banner.hidden = false; }
  function clearTrialMobs() { for (const m of TR.mobs) { m.alive = false; m.hp = 0; m.t = 1e9; m.root.visible = false; } }
  function startTrial() {
    TR.st = 'climb'; TR.out = 0; AUDIO.play('trialStart'); HUD.popup('Trial of the Sky', 'Climb the Old Tower and ring the Sky Bell on its ledge');
    say('Trial of the Sky', 'Climb the tower and ring the Sky Bell on the ledge'); BLOG.add('level', 'The Trial of the Sky begins');
  }
  function spawnWave(i) {
    const { lv, list } = WAVES[i], base = Math.random() * 6.28;
    list.forEach((type, k) => {
      const a = base + k * (Math.PI * 2 / list.length) + rnd(-0.3, 0.3), r = rnd(8.5, 11), x = TW.x + Math.cos(a) * r, z = TW.z + Math.sin(a) * r;
      const m = CB.spawnMob(type, x, z, TR.mobs, lv); if (!m) return;
      m.aggro = true; m.st = 'notice'; m.t = 0.6 + k * 0.15;
      FX.burst(m.x, m.y + 0.5, m.z, 24, { col: new THREE.Color(0xffa04a), sp: 3, size: 0.2, life: 0.6, up: 2 }); FX.wave(m.x, m.y, m.z, 2, 0xffa04a, 0.5);
    });
    AUDIO.play('trialWave'); HUD.popup(`Wave ${i + 1} of 3`, i === 2 ? 'The last wave!' : 'Monsters gather at the tower’s foot');
  }
  function failTrial(why) { TR.st = 'off'; clearTrialMobs(); sh.arena.visible = false; say('Trial failed', why + ' Step on the shrine to try again.'); TR.hideT = 5; AUDIO.play('deny'); BLOG.add('hurt', 'The trial failed'); }
  function stepTrial(dt) {
    const dS = Math.hypot(P.pos.x - SHR.x, P.pos.z - SHR.z), on = dS < 1.5 && Math.abs(P.pos.y - SHR.y) < 1.3 && !P.dead;
    if (on && !TR.onShrine) {   // stepping onto the shrine
      if (hasJob()) CB.emit('deny', { why: `The shrine hums. You walk the ${job().name}’s path.` });
      else if (S.trialWon) openScreen();
      else if (!eligible()) { say('Trial of the Sky', `Come back at base level 10 and job level 10 (now ${S.lv} and ${S.jlv})`); TR.hideT = 4; AUDIO.play('deny'); }
      else if (TR.st === 'off') startTrial();
    }
    TR.onShrine = on;
    if (TR.hideT > 0 && (TR.hideT -= dt) <= 0 && TR.st === 'off') TR.banner.hidden = true;
    if (TR.st === 'climb') {
      if (P.dead) return failTrial('You fainted.');
      if (Math.hypot(P.pos.x - TW.x, P.pos.z - TW.z) > 45) return failTrial('You left the tower.');
      if (Math.hypot(P.pos.x - BELL.x, P.pos.z - BELL.z) < 1.4 && Math.abs(P.pos.y - BELL.y) < 1.2) {
        TR.st = 'wave'; TR.wave = -1; TR.t = 2.2; TR.ring = 1; AUDIO.play('bell'); CAMERA.kick(0.06, 1);
        FX.burst(BELL.x, BELL.y + 1.4, BELL.z, 40, { col: FX.COL.gold, sp: 4, size: 0.2, life: 0.9, up: 1 }); FX.wave(BELL.x, BELL.y, BELL.z, 4, 0xffe38a, 0.8);
        say('The bell rings out', 'Glide down: monsters gather at the tower’s foot'); BLOG.add('level', 'You rang the Sky Bell');
        sh.arena.visible = true;
      }
    } else if (TR.st === 'wave') {
      if (P.dead) return failTrial('You fainted.');
      const dT = Math.hypot(P.pos.x - TW.x, P.pos.z - TW.z);
      TR.out = dT > 26 ? TR.out + dt : 0; if (TR.out > 6) return failTrial('You fled the tower.');
      // a wave monster stuck on a ledge above or below you (out of reach) hops down beside you after a moment
      for (const m of TR.mobs) {
        if (!m.alive) continue;
        const off = Math.abs(m.y - P.pos.y) > 2 && Math.hypot(m.x - P.pos.x, m.z - P.pos.z) < 6 && P.state === 'ground';
        m.stuckT = off ? (m.stuckT || 0) + dt : 0;
        if (m.stuckT > 2.5) {
          const a = Math.random() * 6.28, x = P.pos.x + Math.cos(a) * 2.5, z = P.pos.z + Math.sin(a) * 2.5, g = W.groundAt(x, z, P.pos.y + 1);
          if (g.y > W.NONE && Math.abs(g.y - P.pos.y) < 1.2) { m.x = m.px = x; m.z = m.pz = z; m.y = m.py = g.y; m.vy = 0; m.stuckT = 0; FX.burst(x, g.y + 0.5, z, 16, { col: new THREE.Color(0xffa04a), sp: 3, size: 0.18, life: 0.5, up: 2 }); }
        }
      }
      const left = TR.mobs.filter(m => m.alive).length;
      if (TR.wave >= 0 && left === 0 && TR.t <= 0) { TR.t = TR.wave === 2 ? 0.01 : 2.2; if (TR.wave < 2) say(`Wave ${TR.wave + 1} cleared`, 'Catch your breath…'); }
      if (TR.t > 0 && (TR.t -= dt) <= 0) {
        if (TR.wave === 2) { TR.st = 'won'; TR.t = 1.2; S.trialWon = true; sh.arena.visible = false; AUDIO.play('trialWin'); HUD.popup('Trial cleared!', 'Choose your path'); say('Trial cleared!', 'Choose your path'); BLOG.add('level', 'Trial of the Sky cleared'); api.save(); }
        else { TR.wave++; spawnWave(TR.wave); }
      }
      if (TR.wave >= 0 && TR.st === 'wave' && left > 0) { const sub = `${left} monster${left > 1 ? 's' : ''} left` + (TR.out > 0 ? ' · come back to the tower!' : ''); if (sub !== TR.sub) { TR.sub = sub; say(`Wave ${TR.wave + 1} of 3`, sub); } }
    } else if (TR.st === 'won') {
      if ((TR.t -= dt) <= 0 && P.state === 'ground' && !P.dead) { TR.st = 'off'; TR.banner.hidden = true; openScreen(); }
    }
  }
  function drawShrine(dt, t) {
    if (!sh.g) return; const el = eligible() || (S.trialWon && !hasJob()), act = TR.st !== 'off';
    sh.crys.rotation.y += dt * (el ? 1.6 : 0.5); sh.cy = (sh.cy || 2.1) + ((J.open ? 3.4 : 2.1) - (sh.cy || 2.1)) * Math.min(1, dt * 3); sh.crys.position.y = sh.cy + Math.sin(t * 1.6) * 0.12; sh.glow.position.y = sh.crys.position.y;
    sh.glow.material.opacity = (el ? 0.85 : 0.35) + Math.sin(t * 3) * 0.1;
    sh.crys.material.color.setHex(hasJob() ? 0xd8d0c6 : el ? 0xbfe6ff : 0x9fb4c8);
    sh.beam.material.opacity += (((el && !act && !J.open) ? 0.18 + Math.sin(t * 2) * 0.05 : act ? 0.08 : 0) - sh.beam.material.opacity) * Math.min(1, dt * 3);
    sh.beam.visible = sh.beam.material.opacity > 0.005;
    sh.ring.position.set(SHR.x, SHR.y + 0.22, SHR.z); const rs = 1.15 + Math.sin(t * 2.5) * 0.05; sh.ring.scale.set(rs, rs, 1); sh.ring.material.opacity = el ? 0.55 : 0.12;
    const climb = TR.st === 'climb';
    sh.bellGlow.material.opacity = climb ? 0.6 + Math.sin(t * 5) * 0.3 : 0;
    TR.ring = Math.max(0, (TR.ring || 0) - dt * 0.5); sh.bellBody.rotation.x = Math.sin(t * 14) * 0.5 * TR.ring + (climb ? Math.sin(t * 2) * 0.05 : 0);
    if (climb && Math.random() < dt * 8) FX.burst(BELL.x, BELL.y + 1.3, BELL.z, 1, { col: FX.COL.gold, sp: 0.8, size: 0.14, life: 0.8, up: 1 });
    if (sh.arena.visible) { const r = 12; sh.arena.position.set(TW.x, TW.y + 0.1, TW.z); sh.arena.scale.set(r, r, 1); sh.arena.material.opacity = 0.35 + Math.sin(t * 3) * 0.12; }
  }

  // ---------- the job screen: the Novice turns to the camera in each outfit; pick one ----------
  const J = { open: false, sel: 0, cam: null, t: 0, confirm: 0, pad: [], el: null };
  const SHOW = {
    bladeguard: { hits: [], wind: 0, dur: 1, noTrail: true, keys: [[0, { ...G0 }], [0.5, { ap: -2.3, wr: -0.3, la: -1.35, cr: 0.5, ln: 0.1, tw: -0.2 }]] },
    sparkweaver: { hits: [], wind: 0, dur: 1, noTrail: true, keys: [[0, { ...G0, wr: 0 }], [0.5, { ap: -2.7, wr: 1.7, la: -1.6, cr: 0.15, ln: -0.1, tw: 0.25 }]] },
    windrunner: { hits: [], wind: 0, dur: 1, noTrail: true, keys: [[0, { ...G0, az: 0 }], [0.5, { tw: -0.75, la: -1.55, ap: -1.5, ay: 1.05, cr: 0.35 }]] },
  };
  const TYPE = { slash: 'Slash', wind: 'Wind', impact: 'Impact', magic: 'Magic' };
  function buildScreen() {
    const d = J.el = document.createElement('div'); d.id = 'jobs'; d.hidden = true;
    d.innerHTML = `<div class="jpanel"><h2>Choose your path</h2><p class="jsub">You keep your Novice skills (E swaps the skill bar). Job level starts again at 1 and goes to 40.</p>
      <div class="jcards">${FIRST.map((k, i) => `<button class="jcard" data-i="${i}"><b>${JOBS[k].name}</b><small>${{ sword: 'Sword + shield', staff: 'Staff', bow: 'Bow' }[JOBS[k].weapon]}</small></button>`).join('')}</div>
      <div class="jdetail"></div><div class="jbtns"><button class="primary" id="jgo"></button><button class="ghostbtn" id="jlater">Decide later</button></div></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => {
      const c = e.target.closest('.jcard'); if (c) { select(+c.dataset.i); return; }
      if (e.target.id === 'jgo') choose(); else if (e.target.id === 'jlater') closeScreen();
    });
    d.addEventListener('pointerdown', e => e.stopPropagation());
    addEventListener('keydown', e => {
      if (!J.open) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') select((J.sel + 2) % 3); else if (e.code === 'ArrowRight' || e.code === 'KeyD') select((J.sel + 1) % 3);
      else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); choose(); } else if (e.code === 'Escape') closeScreen();
    });
  }
  function select(i) {
    J.sel = i; J.t = 0; J.confirm = 0; const k = FIRST[i], j = JOBS[k];
    J.el.querySelectorAll('.jcard').forEach((c, n) => c.classList.toggle('on', n === i));
    J.el.querySelector('.jdetail').innerHTML = `<p class="jrole">${j.role}</p>` + j.skills.map(s => { const sk = SK[s]; return `<div class="jsk"><b>${sk.name}</b><em>Job ${sk.unlock}</em><small>${sk.desc} · ${sk.sp} SP${sk.type && sk.dmg ? ' · ' + TYPE[sk.type] : ''}</small></div>`; }).join('');
    J.el.querySelector('#jgo').textContent = `Become a ${j.name}`;
    R.preview = k; applyLook(k); applyWeapon(j.weapon); AUDIO.play('click');
  }
  function openScreen() {
    if (J.open || hasJob()) return;
    J.open = true; J.el.hidden = false; document.body.classList.add('jobsopen'); api.open();
    J.cam = { yaw: CAMERA.yaw, pitch: CAMERA.pitch, want: CAMERA.want };
    S.lock = null; S.auto = false; P.vel.set(0, 0, 0);
    const yaw = Math.atan2(SHR.x - TW.x, SHR.z - TW.z);   // the ceremony is on the shrine, facing away from the tower
    PL.place(SHR.x, SHR.z, yaw, SHR.y + 0.2); P.fade = 0;
    const tall = innerHeight > innerWidth, cam = window.G && G.camera;   // portrait: shift the view so the Novice sits above the panel
    if (tall && cam) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.24, innerWidth, innerHeight);
    CAMERA.set(yaw + Math.PI + 0.32, 0.02, tall ? 3.6 : 3.0); CAMERA.lockOn = null;
    select(J.sel); requestAnimationFrame(screenLoop);
  }
  function closeScreen() {
    if (!J.open) return;
    J.open = false; J.el.hidden = true; document.body.classList.remove('jobsopen'); R.preview = null; CB.derive(false); applyLook(S.job); applyWeapon(wtype());
    P.state = 'ground'; P.act = null; if (window.G && G.camera) G.camera.clearViewOffset(); CAMERA.set(J.cam.yaw, J.cam.pitch); CAMERA.want = J.cam.want;
    if (!hasJob()) say('The shrine waits', 'Step on it again when you are ready to choose'), TR.hideT = 4;
    INPUT.takePause(); INPUT.takeBag(); api.close();
  }
  function screenLoop() {
    if (!J.open) return;
    J.t += 1 / 60; J.confirm = Math.max(0, J.confirm - 1 / 60);
    P.state = 'act'; P.act = { sk: SHOW[FIRST[J.sel]], t: Math.min(0.5, J.t * 1.6), face: null, air: false, landed: -1, done: {} };
    CAMERA.yaw += Math.sin(J.t * 0.5) * 0.0008;
    // a gamepad works here too: D-pad / stick left and right, A to choose, B for later
    const ps = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (const q of ps) if (q && q.connected) { p = q; break; }
    if (p) {
      const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)), ax = (p.axes && p.axes[0]) || 0;
      const now = [b(14) || ax < -0.6, b(15) || ax > 0.6, b(0), b(1)];
      if (now[0] && !J.pad[0]) select((J.sel + 2) % 3); if (now[1] && !J.pad[1]) select((J.sel + 1) % 3);
      if (now[2] && !J.pad[2]) choose(); if (now[3] && !J.pad[3]) closeScreen();
      J.pad = now;
    }
    requestAnimationFrame(screenLoop);
  }
  function choose() {
    const k = FIRST[J.sel];
    if (J.confirm <= 0) { J.confirm = 3; J.el.querySelector('#jgo').textContent = `Sure? ${JOBS[k].name} is for good`; AUDIO.play('click'); return; }
    setJob(k); closeScreen();
    const j = JOBS[k];
    HUD.popup(`You are a ${j.name}!`, `New skill: ${SK[j.skills[0]].name} · press E to swap to your Novice skills`);
    AUDIO.play('jobChange'); CAMERA.pulse(5); CAMERA.kick(0.1, 2);
    for (let i = 0; i < 3; i++) FX.wave(P.pos.x, P.pos.y, P.pos.z, 2 + i * 1.5, i ? 0xffffff : 0xffe38a, 0.6 + i * 0.2);
    FX.burst(P.pos.x, P.pos.y + 1, P.pos.z, 60, { col: FX.COL.gold, sp: 5, size: 0.2, life: 1.1, up: 3 });
    BLOG.add('level', `You became a ${j.name}`);
  }
  function setJob(k) {
    const j = JOBS[k]; if (!j || k === 'novice') return;
    S.job = k; S.jlv = 1; S.jexp = 0; S.page = 0; S.cd = {};
    for (const id of j.gear || []) { LT.add(id, 1); const gi = LT.L.gear.length - 1; const it = LT.ITEMS[id]; if (LT.L.eq[it.slot] !== gi) LT.equip(gi); }
    for (const sl in LT.L.eq) { const gi = LT.L.eq[sl], g = gi === null || gi === undefined ? null : LT.L.gear[gi]; if (g && sl !== 'weapon' && !GEAR.canUse(LT.ITEMS[g.id])) LT.L.eq[sl] = null; }   // pieces the new job can't use come off
    CB.derive(true); applyLook(k); applyWeapon(wtype()); api.save();
  }

  // ---------- sounds (the shared engine plays them) ----------
  function sounds() {
    if (!AUDIO.add) return; const { tone, nz, chime, thud, grunt, flap } = AUDIO.fx;
    AUDIO.add('bow', e => { nz({ f: 2600, f2: 900, q: 2.5, gain: 0.12 * (e.big ? 1.3 : 1), dur: 0.12 }); tone({ type: 'triangle', f: 230, f2: 140, dur: 0.14, gain: 0.08 }); nz({ type: 'highpass', f: 3500, q: 0.5, gain: 0.04, t: 0.03, dur: 0.15 }); });
    AUDIO.add('spark', () => { chime([1320, 1760], { gap: 0.02, dur: 0.15, gain: 0.035 }); nz({ f: 3000, f2: 6000, q: 1, gain: 0.05, dur: 0.12 }); });
    AUDIO.add('ember', () => { grunt(0.9); nz({ type: 'lowpass', f: 700, f2: 2400, q: 0.8, gain: 0.22, a: 0.03, dur: 0.4 }); tone({ f: 180, f2: 420, dur: 0.3, gain: 0.06 }); });
    AUDIO.add('frost', () => { grunt(0.9); chime([1568, 2093], { gap: 0.04, dur: 0.3, gain: 0.04 }); });
    AUDIO.add('frostHit', () => { chime([1568, 2093, 2637, 3136], { gap: 0.03, dur: 0.6, gain: 0.05 }); nz({ type: 'highpass', f: 4000, q: 0.5, gain: 0.1, dur: 0.5 }); thud(0.3); });
    AUDIO.add('rain', () => { flap(6, 0.6); nz({ f: 2400, f2: 900, q: 1.5, gain: 0.1, dur: 0.3 }); });
    AUDIO.add('rainHit', () => { for (let i = 0; i < 3; i++) nz({ t: i * 0.04, type: 'highpass', f: 2500, q: 0.6, gain: 0.07, dur: 0.05 }); thud(0.08); });
    AUDIO.add('mend', () => { chime([523, 659, 784, 1047, 1319], { gap: 0.07, dur: 0.9, gain: 0.06 }); nz({ f: 3000, f2: 6000, q: 0.8, gain: 0.04, a: 0.1, dur: 0.7 }); });
    AUDIO.add('wall', () => { grunt(1); nz({ f: 400, f2: 1600, q: 0.6, gain: 0.22, a: 0.08, dur: 0.9 }); flap(5, 1); });
    AUDIO.add('bash', () => { grunt(1.1); thud(0.7); tone({ type: 'square', f: 170, f2: 60, dur: 0.14, gain: 0.1, lp: 900 }); tone({ type: 'triangle', t: 0.02, f: 900, f2: 700, dur: 0.12, gain: 0.05 }); });
    AUDIO.add('roar', () => { grunt(1.5); nz({ type: 'lowpass', f: 520, f2: 220, q: 2, gain: 0.32, a: 0.05, dur: 0.7 }); tone({ type: 'sawtooth', f: 115, f2: 80, dur: 0.55, gain: 0.08, lp: 600 }); });
    AUDIO.add('stance', () => { tone({ type: 'square', f: 300, f2: 620, dur: 0.16, gain: 0.05, lp: 1500 }); chime([392, 523, 659], { gap: 0.06, dur: 0.5, gain: 0.05 }); thud(0.3); });
    AUDIO.add('cleave', () => { grunt(1.3); nz({ f: 500, f2: 2600, q: 1.2, gain: 0.16, a: 0.05, dur: 0.35 }); });
    AUDIO.add('hawk', () => { tone({ type: 'triangle', f: 2300, f2: 3300, dur: 0.16, gain: 0.05 }); tone({ type: 'triangle', t: 0.2, f: 2600, f2: 3500, dur: 0.2, gain: 0.045 }); flap(5, 1); });
    AUDIO.add('stun', () => { chime([1760, 2349, 1760], { gap: 0.06, dur: 0.15, gain: 0.03 }); });
    AUDIO.add('trialStart', () => { chime([392, 494, 587, 784], { gap: 0.13, dur: 1.1, gain: 0.07 }); tone({ type: 'sine', f: 196, dur: 1.4, gain: 0.05 }); });
    AUDIO.add('bell', () => { for (const [f, g, d] of [[880, 0.09, 2.4], [880 * 2.76, 0.03, 1.4], [880 * 5.4, 0.015, 0.8], [440, 0.04, 2.6]]) tone({ type: 'sine', f, dur: d, gain: g }); });
    AUDIO.add('trialWave', () => { tone({ type: 'sawtooth', f: 150, f2: 230, dur: 0.5, gain: 0.07, lp: 900 }); thud(0.6); tone({ type: 'sawtooth', t: 0.25, f: 180, f2: 260, dur: 0.4, gain: 0.06, lp: 900 }); });
    AUDIO.add('trialWin', () => { chime([523, 659, 784, 1047, 1319], { gap: 0.09, dur: 1.2, gain: 0.08 }); chime([262, 392, 523], { gap: 0.3, dur: 1.6, gain: 0.05, type: 'sine' }); });
    AUDIO.add('jobChange', () => { chime([523, 659, 784, 1047, 1319, 1568], { gap: 0.09, dur: 1.3, gain: 0.08 }); chime([262, 392, 523, 784], { gap: 0.28, dur: 1.8, gain: 0.05, type: 'sine' }); });
    AUDIO.add('page', () => { tone({ type: 'triangle', f: 700, f2: 1050, dur: 0.07, gain: 0.05, bus: 'ui' }); tone({ type: 'triangle', t: 0.06, f: 1050, f2: 1400, dur: 0.06, gain: 0.04, bus: 'ui' }); });
  }

  // ---------- styles ----------
  const css = `#trial{position:fixed;left:50%;top:calc(64px + var(--st,0px));transform:translateX(-50%);z-index:5;background:#2c2340c8;color:#fff;border:2px solid #ffe38a99;border-radius:14px;padding:8px 18px;text-align:center;font-weight:800;pointer-events:none;max-width:92vw;box-shadow:0 4px 14px #2c234055}
#trial b{display:block;font-size:17px;color:#ffe38a;letter-spacing:.02em}#trial small{display:block;font-size:13px;font-weight:700;opacity:.92;margin-top:2px}
#jobs{position:fixed;inset:0;z-index:20;pointer-events:none}body.jobsopen #skillbar,body.jobsopen #expbar,body.jobsopen #blog,body.jobsopen #tlog,body.jobsopen #toast,body.jobsopen #mobbars,body.jobsopen #nums{display:none}
#jobs .jpanel{pointer-events:auto;position:absolute;right:max(2vw,calc(12px + var(--sr,0px)));top:50%;transform:translateY(-50%);width:min(440px,94vw);max-height:92dvh;overflow:auto;background:#2c2340e8;color:#fff;border-radius:20px;padding:16px 18px;box-shadow:0 10px 40px #2c234088;border:2px solid #fff3}
#jobs h2{margin:0 0 2px;font-size:24px;color:#ffe38a}#jobs .jsub{margin:0 0 10px;font-size:13px;opacity:.85}
#jobs .jcards{display:flex;gap:8px;margin-bottom:10px}#jobs .jcard{flex:1;min-height:58px;border-radius:14px;border:2px solid #fff5;background:#ffffff14;color:#fff;font:inherit;cursor:pointer;padding:6px 4px}
#jobs .jcard b{display:block;font-size:15px}#jobs .jcard small{font-size:11px;opacity:.8}#jobs .jcard.on{background:#ffe38a;color:#2c2340;border-color:#fff;transform:translateY(-2px);box-shadow:0 4px 0 #c99a2e}
#jobs .jrole{margin:0 0 8px;font-size:14px;line-height:1.35}#jobs .jsk{background:#ffffff12;border-radius:12px;padding:6px 10px;margin-bottom:6px}
#jobs .jsk b{font-size:14px}#jobs .jsk em{float:right;font-style:normal;font-size:11px;color:#ffe38a;margin-top:2px}#jobs .jsk small{display:block;font-size:12px;opacity:.85;margin-top:2px}
#jobs .jbtns{display:flex;gap:8px;margin-top:10px}#jobs .jbtns button{flex:1;font-size:17px;padding:10px 8px}
@media (max-aspect-ratio:1/1){#jobs .jpanel{top:auto;bottom:calc(10px + var(--sb,0px));right:50%;transform:translateX(50%);max-height:50dvh;padding:12px 14px}#jobs .jsub{display:none}#jobs h2{font-size:20px}}`;

  // ---------- wiring ----------
  let api = { open() {}, close() {}, save() {} };
  function init(sc, isLite, a) {
    scene = sc; lite = isLite; rig = PL.rig; api = Object.assign(api, a || {}); soft = softT();
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    // Magic damage per monster (rock is weak to it, spores shrug a little); everyone else takes it straight
    const MAG = { pebblit: 1.25, cragback: 1.35, puffcap: 0.85, grumblethorn: 1.1, gustwing: 0.9 };
    const types = new Set(CB.mobs.map(m => m.T)); for (const k in CB.MOBS) types.add(CB.MOBS[k]); if (window.MONSTERS) for (const k in MONSTERS.D) types.add(MONSTERS.D[k]);
    for (const T of types) { T.res = T.res || {}; if (T.res.magic === undefined) T.res.magic = MAG[T.id] || 1; }
    buildLook(); buildShrine(); buildScreen(); sounds();
    applyLook(S.job); applyWeapon(wtype());
  }
  // after a load: outfit and weapon from the save
  function restore(o) { S.job = o && JOBS[o.job] ? o.job : 'novice'; S.trialWon = !!(o && o.trialWon); S.page = 0; if (rig) { applyLook(S.job); applyWeapon(wtype()); } }
  // charge-up: motes gather at the staff tip before each spark or spell
  const chg = new THREE.Vector3(); let chgT = 0;
  function stepCharge(dt) {
    const a = P.state === 'act' && P.act, sk = a && a.sk; if (!sk || !sk.charge || !R.staff || !R.staff.visible || a.t >= sk.hits[0]) return;
    if ((chgT -= dt) > 0) return; chgT = 0.045; R.staffTip.getWorldPosition(chg);
    FX.burst(chg.x, chg.y, chg.z, 2, { col: sk.col, sp: 0.6 + a.t / sk.hits[0], size: 0.06 + 0.1 * a.t / sk.hits[0], life: 0.25, up: 0.3 });
  }
  function tick(dt) { stepStatus(dt); stepProjs(dt); stepAreas(dt); stepTrial(dt); stepCharge(dt); }
  function animate(dt, t) {
    if (!rig) return;
    if (!R.preview && (R.lookJob !== S.job)) applyLook(S.job);
    const w = wtype(); if (R.lookW !== (R.preview || '') + w) applyWeapon(w);
    if (R.glow) R.glow.material.opacity = 0.7 + Math.sin(t * 4) * 0.25;
    drawProjs(dt, t); drawStatus(dt, t); drawShrine(dt, t);
  }
  function reset() { for (const p of projs) { p.on = false; p.mesh.visible = false; } for (const a of areas) { a.on = false; a.ring.visible = a.ring2.visible = false; } if (wall) { wall.on = false; wall.g.visible = false; } S.buffs = {}; }

  return { BASE_ASPD, WAVES, JOBS, FIRST, COMBOS, SHR, BELL, TR, J, job, wtype, maxJ, hasJob, bar, barKey, locked, combo, reach, swap, bonus, newSkills, canUse, takeMul, hurtMul, noFlinch, buffText, aimYaw, target, fire, onHit,
    init, restore, tick, animate, reset, afterGear, setJob, openScreen, closeScreen, startTrial, spawnWave, failTrial, isOpen: () => J.open, projs, areas, applyLook, setOutfit, previewJob };
})();

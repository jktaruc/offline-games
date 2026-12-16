// Skyfold gear: data for every wearable piece (8 slots, 3 tiers), refining, card fits, and the models that show on the Novice.
// loot.js merges GEAR.items() into its item table and does the bag math; player.js calls GEAR.init(rig, helpers) once and combat.js calls GEAR.show via PL.setGear.
// weaponType (weapon slot): sword | staff | bow. Off-hand type (off slot): shield | quiver | orb. The jobs work can set GEAR.canUse(item) to limit pieces by job.
window.GEAR = (() => {
  const TIERS = [{ name: 'Common', col: '#c9d2dc' }, { name: 'Fine', col: '#4fb3ff' }, { name: 'Rare', col: '#ffb02e' }];
  const SLOTS = ['weapon', 'off', 'head', 'armor', 'cape', 'boots', 'acc1', 'acc2'];
  const SLOTNAME = { weapon: 'Weapon', off: 'Off-hand', head: 'Head', armor: 'Armor', cape: 'Cape', boots: 'Boots', acc1: 'Charm 1', acc2: 'Charm 2' };
  const KINDNAME = { weapon: 'Weapon', off: 'Off-hand', head: 'Head', armor: 'Armor', cape: 'Cape', boots: 'Boots', acc: 'Accessory' };
  const GLYPH = { sword: '/', staff: '!', bow: ')', shield: 'O', quiver: 'Q', orb: 'o', head: '^', armor: 'T', cape: 'V', boots: 'b', acc: '*' };
  // stat keys: atk def hp luck (flat) | regen spRegen (per s) | spPct crit aspd (fractions)
  const STATNAME = { atk: 'Attack', def: 'Defense', hp: 'Max HP', luck: 'Luck', regen: 'HP regen/s', spRegen: 'SP regen/s', spPct: 'Max SP', crit: 'Critical', aspd: 'Attack speed', hit: 'Hit', critDmg: 'Crit damage', dodge: 'Dodge' };
  const PCT = { spPct: 1, crit: 1, aspd: 1, hit: 1, critDmg: 1, dodge: 1 };
  const KEYS = Object.keys(STATNAME);

  // id, name, slot, type (weaponType / off type / ''), tier, stats, card slots, model look {c: main colour, c2: trim colour, ...}, one line of flavour
  const D = [
    ['sword', 'Training Sword', 'weapon', 'sword', 0, { atk: 0 }, 1, { c: 0xdfe8f2, c2: 0xf2c14e, len: 1, wid: 1 }, 'A Novice’s first blade.'],
    ['mossblade', 'Mossy Blade', 'weapon', 'sword', 0, { atk: 8 }, 1, { c: 0xa6e07a, c2: 0x6aa84f, len: 1.05, wid: 1 }, 'Green and a little fuzzy.'],
    ['cleaver', 'Pebble Cleaver', 'weapon', 'sword', 1, { atk: 16, aspd: -0.04 }, 2, { c: 0xcdb9a2, c2: 0x7a6a5a, len: 0.95, wid: 1.9 }, 'Wide and heavy.'],
    ['thornblade', 'Thorn Blade', 'weapon', 'sword', 2, { atk: 26, crit: 0.03, critDmg: 0.2 }, 2, { c: 0xd9b27a, c2: 0x8d6b4a, len: 1.25, wid: 1.2, glow: 0xffd07a }, 'Grown, not forged.'],
    ['twigstaff', 'Twig Staff', 'weapon', 'staff', 0, { atk: 5, spPct: 0.1 }, 1, { c: 0x8a5a3c, c2: 0x7fd05f }, 'A knotted branch with a bud.'],
    ['sapstaff', 'Sap Staff', 'weapon', 'staff', 1, { atk: 11, spPct: 0.2, spRegen: 1 }, 2, { c: 0x6f4b6a, c2: 0xd6b8ff }, 'A bead of sap glows in the top.'],
    ['gustrod', 'Gust Rod', 'weapon', 'staff', 2, { atk: 18, spPct: 0.35, spRegen: 2 }, 2, { c: 0xe9f1f7, c2: 0x6fd2ff, glow: 0x9fe6ff }, 'The air curls around it.'],
    ['reedbow', 'Reed Bow', 'weapon', 'bow', 0, { atk: 7, crit: 0.02 }, 1, { c: 0xb9a15c, c2: 0xf6efe0 }, 'Bendy and quick to make.'],
    ['featherbow', 'Feather Bow', 'weapon', 'bow', 1, { atk: 14, crit: 0.05, hit: 0.05 }, 2, { c: 0xf6efe0, c2: 0x6fb8f0 }, 'Light as a Gustwing.'],
    ['galebow', 'Gale Bow', 'weapon', 'bow', 2, { atk: 22, crit: 0.09, aspd: 0.05, hit: 0.08 }, 2, { c: 0x7ad0e8, c2: 0xffffff, glow: 0x9fe6ff }, 'Arrows ride the wind.'],
    ['guard', 'Shell Guard', 'off', 'shield', 0, { def: 8 }, 1, { c: 0x9a8a7a, c2: 0xf2c14e, size: 1 }, 'Defense +8. Shows on your arm.'],
    ['wrenshield', 'Wren’s Old Shield', 'off', 'shield', 1, { def: 14, hp: 25 }, 1, { c: 0xb9b1c9, c2: 0xf2c14e, size: 1.1 }, 'Dented, sturdy, with a small wren painted on it. A quest reward.'],
    ['wrenorb', 'Wren’s Old Orb', 'off', 'orb', 1, { spPct: 0.18, spRegen: 1 }, 1, { c: 0xbfe6ff, c2: 0xf2c14e }, 'A glass float from Wren’s travels, still faintly warm. A quest reward.'],
    ['wrenquiver', 'Wren’s Old Quiver', 'off', 'quiver', 1, { atk: 4, crit: 0.04 }, 1, { c: 0x8a5a3c, c2: 0xf2c14e }, 'Worn leather with a small wren stitched on. A quest reward.'],
    ['cragshield', 'Crag Shield', 'off', 'shield', 2, { def: 18, hp: 30 }, 2, { c: 0x8f89a3, c2: 0xd9d4ea, size: 1.25 }, 'A slab off a Cragback.'],
    ['leafquiver', 'Leaf Quiver', 'off', 'quiver', 0, { atk: 2, crit: 0.02, hit: 0.03 }, 1, { c: 0x4fae6a, c2: 0xf6efe0 }, 'Stitched from big leaves.'],
    ['galequiver', 'Gale Quiver', 'off', 'quiver', 2, { crit: 0.06, aspd: 0.06 }, 2, { c: 0x5ab6e8, c2: 0xffffff }, 'Arrows slip out on their own.'],
    ['dewdrop', 'Dewdrop Orb', 'off', 'orb', 0, { spPct: 0.1, spRegen: 0.5 }, 1, { c: 0x8fd8ff }, 'A bead of morning dew.'],
    ['sunorb', 'Sun Orb', 'off', 'orb', 2, { atk: 4, spPct: 0.3, spRegen: 2 }, 2, { c: 0xffd45a, c2: 0xff8a3c }, 'Warm to hold.'],
    ['leafcap', 'Leaf Cap', 'head', '', 0, { def: 2, hp: 15 }, 1, { c: 0x4fae6a }, 'A cap of stitched leaves.'],
    ['windhood', 'Wind Hood', 'head', '', 1, { def: 4, spPct: 0.05, luck: 2 }, 1, { c: 0x6fb8f0, c2: 0xffffff }, 'A hood with a long feather.'],
    ['thorncrown', 'Thorn Crown', 'head', '', 2, { def: 7, hp: 40, luck: 3 }, 2, { c: 0xe8b84a, c2: 0xff5a6a }, 'Gold thorns around a ruby bud.'],
    ['tunic', 'Leaf Tunic', 'armor', '', 0, { def: 5 }, 1, { c: 0x4fae6a, c2: 0x7a4f3a }, 'Soft, green and breathable.'],
    ['shellvest', 'Shellback Vest', 'armor', '', 1, { def: 10, hp: 40 }, 1, { c: 0x2fb3a4, c2: 0xf6e7c1 }, 'Plates sewn on a teal vest.'],
    ['cragplate', 'Crag Plate', 'armor', '', 2, { def: 18, hp: 60 }, 2, { c: 0x8f89a3, c2: 0xd9d4ea }, 'Heavy, but it holds.'],
    ['weaverrobe', 'Weaver Robe', 'armor', '', 1, { def: 5, spPct: 0.15, spRegen: 1 }, 1, { c: 0x7a4fb8, c2: 0xf6e6ff }, 'Soft violet cloth that hums.'],
    ['starrobe', 'Starweave Robe', 'armor', '', 2, { def: 9, hp: 20, spPct: 0.3, spRegen: 2 }, 2, { c: 0x3a2e6e, c2: 0xffd45a }, 'Stitched with tiny stars.'],
    ['scoutvest', 'Scout Leathers', 'armor', '', 1, { def: 6, aspd: 0.04, hit: 0.04 }, 1, { c: 0x8a6a3c, c2: 0x9fe0c0 }, 'Light and quiet.'],
    ['galeleathers', 'Gale Leathers', 'armor', '', 2, { def: 11, aspd: 0.07, hit: 0.06, crit: 0.03 }, 2, { c: 0x5ab6e8, c2: 0xf6efe0 }, 'Wind slips right past.'],
    ['mosscape', 'Moss Cape', 'cape', '', 0, { def: 1, regen: 0.5 }, 1, { c: 0x6cc15a, c2: 0xc8eb9a }, 'Soft moss grows on the hem.'],
    ['galecape', 'Gale Cape', 'cape', '', 1, { def: 2, aspd: 0.04 }, 1, { c: 0x6fb8f0, c2: 0xe3f4ff }, 'Rustles even on still days.'],
    ['starcape', 'Starfold Cape', 'cape', '', 2, { def: 3, hp: 25, aspd: 0.06, luck: 4 }, 2, { c: 0x4a3f8f, c2: 0xffd45a }, 'Gold flecks drift in the folds.'],
    ['leafboots', 'Leaf Boots', 'boots', '', 0, { def: 2 }, 1, { c: 0x4fae6a }, 'Light, quiet soles.'],
    ['dashboots', 'Dash Boots', 'boots', '', 1, { def: 3, aspd: 0.03 }, 1, { c: 0x2fb3a4, c2: 0xf6e7c1 }, 'Fast on the feet.'],
    ['cloudboots', 'Cloud Boots', 'boots', '', 2, { def: 4, aspd: 0.05, spRegen: 1 }, 2, { c: 0xf4f7fb, c2: 0x9fe0ff }, 'Tiny wings at the heel.'],
    ['charm', 'Petal Charm', 'acc', '', 0, { hp: 20, luck: 2 }, 1, { c: 0xff9ac4 }, 'A flower for your hair.'],
    ['fangring', 'Fang Pendant', 'acc', '', 1, { atk: 4, crit: 0.04, critDmg: 0.15 }, 1, { c: 0xfff0c8 }, 'A Scampit fang on a cord.'],
    ['thornpendant', 'Thorn Pendant', 'acc', '', 2, { atk: 8, hp: 40, crit: 0.03 }, 2, { c: 0xe8b84a, c2: 0xc9a56a }, 'A warm heart of thorns.'],
  ];
  const DEF = {};
  for (const [id, name, slot, type, tier, st, slots, vis, desc] of D) DEF[id] = { id, name, slot, type, tier, st, slots, vis, flavour: desc };

  // which piece types each card fits (monster cards; unlisted cards fit everything)
  const CARDFIT = { c_mossbun: ['armor', 'cape', 'head'], c_puffcap: ['head', 'acc', 'off'], c_pebblit: ['armor', 'off', 'boots'], c_spitbud: ['acc'],
    c_scampit: ['boots'], c_cragback: ['armor'], c_gustwing: ['cape'], c_grumblethorn: ['weapon'] };
  // pieces added by other code (the jobs starter weapons and buckler) use plain fields: slot, weaponType, atk/def/hp...; treat them like data here
  const ext = {};
  const info = id => {
    if (DEF[id]) return DEF[id]; if (ext[id]) return ext[id];
    const it = window.LOOT && LOOT.ITEMS[id]; if (!it || it.kind !== 'gear') return null;
    const st = {}; for (const k of KEYS) if (it[k]) st[k] = it[k];
    return (ext[id] = { id, name: it.name, slot: it.slot === 'shield' ? 'off' : it.slot, type: it.weaponType || it.wt || (it.slot === 'shield' ? 'shield' : ''), tier: it.tier || 0, st, slots: it.slots || 0, vis: {}, flavour: it.desc || '', ext: true });
  };
  const fits = (cardId, slot) => !CARDFIT[cardId] || CARDFIT[cardId].includes(slot);
  const fitNames = cardId => CARDFIT[cardId] ? CARDFIT[cardId].map(s => KINDNAME[s]).join(', ') : 'any piece';

  // ---------- numbers ----------
  const MAXR = 7, SAFE = 4, CHANCE = { 5: 0.6, 6: 0.45, 7: 0.3 }, COST = [25, 60, 140];
  const step = (it, k) => { const v = it.st[k] || 0; if (k === 'atk' && it.slot === 'weapon') return Math.max(2, Math.ceil(v * 0.14)); if (k === 'def' && v) return Math.max(1, Math.ceil(v * 0.14)); if (k === 'hp') return Math.max(3, Math.ceil(v * 0.14)); return v * 0.07; };
  // the stats a piece gives at refine level r (every stat grows; weapons always gain attack, others defense when they have it)
  function stats(id, r = 0) {
    const it = info(id), o = {}; if (!it) return o;
    const keys = Object.keys(it.st); if (it.slot === 'weapon' && !keys.includes('atk')) keys.push('atk');
    for (const k of keys) o[k] = (it.st[k] || 0) + step(it, k) * r;
    return o;
  }
  const fmt = (k, v) => `${STATNAME[k]} ${v >= 0 ? '+' : ''}${PCT[k] ? Math.round(v * 100) + ' %' : (Math.round(v * 10) / 10)}`;
  const statText = (id, r = 0) => { const s = stats(id, r); return Object.keys(s).filter(k => s[k]).map(k => fmt(k, s[k])).join(', ') || 'No stats yet'; };
  const refineInfo = (id, r) => r >= MAXR ? null : { to: r + 1, cost: COST[info(id).tier] * (r + 1), chance: r + 1 <= SAFE ? 1 : CHANCE[r + 1] };
  // item table entries for loot.js
  function items() {
    const o = {};
    for (const id in DEF) { const d = DEF[id]; o[id] = { id, name: d.name, kind: 'gear', slot: d.slot, wt: d.type, weaponType: d.slot === 'weapon' ? d.type : undefined, offType: d.slot === 'off' ? d.type : undefined, tier: d.tier, col: d.vis.c !== undefined ? '#' + d.vis.c.toString(16).padStart(6, '0') : '#cccccc', glyph: GLYPH[d.type || d.slot], slots: d.slots, desc: d.flavour, st: d.st }; }
    return o;
  }
  // ---------- job-only gear (John, 2026-12-10) ----------
  // Weapons by type; shields Bladeguard, orbs Sparkweaver, quivers Windrunner; plate Bladeguard, robes Sparkweaver, light armor Windrunner.
  // Head, cape, boots, accessories and the Leaf Tunic stay open. An item can also carry its own `job` field (id or list), e.g. quest rewards.
  const WEAPON_JOB = { sword: ['novice', 'bladeguard'], staff: ['sparkweaver'], bow: ['windrunner'] };
  const OFF_JOB = { shield: 'bladeguard', orb: 'sparkweaver', quiver: 'windrunner' };
  const ARMOR_JOB = { shellvest: 'bladeguard', cragplate: 'bladeguard', weaverrobe: 'sparkweaver', starrobe: 'sparkweaver', scoutvest: 'windrunner', galeleathers: 'windrunner' };
  function jobsFor(id) {
    const it = window.LOOT && LOOT.ITEMS[id], d = info(id); if (!d) return null;
    if (it && it.job) return [].concat(it.job);
    if (ARMOR_JOB[id]) return [ARMOR_JOB[id]];
    if (d.slot === 'weapon') return WEAPON_JOB[d.type || 'sword'] || null;
    if (d.slot === 'off' && OFF_JOB[d.type]) return [OFF_JOB[d.type]];
    return null;
  }
  const curJob = () => (window.COMBAT && COMBAT.S.job) || 'novice';
  const canUse = it => { const js = it && jobsFor(it.id); return !js || js.includes(curJob()); };
  const mine = id => { const js = jobsFor(id); return !!js && js.includes(curJob()) && curJob() !== 'novice'; };   // a piece made for your job (shops highlight it)
  const jobOnly = id => { const js = jobsFor(id); return js ? js.filter(k => k !== 'novice').map(k => (window.JOBS && JOBS.JOBS[k] ? JOBS.JOBS[k].name : k)).join(' / ') + (js.includes('novice') ? ' / Novice' : '') + ' only' : ''; };

  // ---------- models on the Novice (built the first time each piece is shown) ----------
  let rig, H, B = null; const cache = {}, groups = [];
  const hex = (m, c) => { m.color.setHex(c); };
  function init(r, h) {
    rig = r; H = h;
    const m = r.mats; B = { tunic: m.tunic.color.getHex(), trim: m.trim.color.getHex(), belt: m.belt.color.getHex(), boot: m.boot.color.getHex(), cape: m.cape.color.getHex(), capeIn: m.capeIn.color.getHex() };
  }
  const THREE_ = () => H.THREE;
  const part = (list, parent, geo, mat, x, y, z, ol) => { const m = H.mesh(geo, mat, parent, x, y, z, ol === undefined ? 1.08 : ol); list.push(m); return m; };
  const basic = c => new (THREE_().MeshBasicMaterial)({ color: c });
  function make(id) {
    const d = DEF[id], v = d.vis, TH = THREE_(), list = [], mk = c => H.T(c);
    const grp = (parent, x, y, z) => { const g = new TH.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); list.push(g); return g; };
    const t = d.type || d.slot;
    if (t === 'staff') {
      const g = grp(rig.wrist, 0, 0, 0), wood = mk(v.c), cap = mk(v.c2);
      part(list, g, new TH.CylinderGeometry(0.026, 0.03, 1.0, 8), wood, 0, -0.3, 0, 1.15);
      part(list, g, new TH.TorusGeometry(0.07, 0.016, 6, 14, Math.PI * 1.6), wood, 0, -0.84, 0, 1.1).rotation.set(0, Math.PI / 2, 0.6);
      const orb = part(list, g, new TH.SphereGeometry(0.06, 12, 10), v.glow ? basic(v.glow) : cap, 0, -0.84, 0, 1.12);
      if (v.glow) { const halo = new TH.Mesh(new TH.SphereGeometry(0.095, 10, 8), new TH.MeshBasicMaterial({ color: v.glow, transparent: true, opacity: 0.25, depthWrite: false })); orb.add(halo); }
    } else if (t === 'bow') {
      const g = grp(rig.wrist, 0, -0.18, 0), wood = mk(v.c), R = 0.4;
      const arc = new TH.TorusGeometry(R, 0.02, 6, 22, Math.PI); arc.rotateZ(-Math.PI / 2); arc.rotateY(-Math.PI / 2); arc.scale(1, 1, 0.55);
      part(list, g, arc, wood, 0, 0, 0, 1.12);
      part(list, g, new TH.CylinderGeometry(0.006, 0.006, R * 2, 4), basic(v.c2), 0, 0, 0, 0);
      for (const s of [-1, 1]) part(list, g, new TH.SphereGeometry(0.03, 8, 6), mk(v.c2), 0, s * R, 0, 0);
      part(list, g, new TH.CylinderGeometry(0.032, 0.032, 0.12, 8), mk(v.c2), 0, 0, R * 0.55, 0);
      if (v.glow) { const gl = new TH.Mesh(new TH.SphereGeometry(0.05, 8, 6), new TH.MeshBasicMaterial({ color: v.glow, transparent: true, opacity: 0.5 })); gl.position.set(0, 0, R * 0.55); g.add(gl); list.push(gl); }
    } else if (t === 'quiver') {
      const g = grp(rig.body, 0.1, 0.3, -0.21); g.rotation.set(0.1, 0, 0.45);
      part(list, g, new TH.CylinderGeometry(0.07, 0.06, 0.42, 10), mk(v.c), 0, 0, 0, 1.1);
      part(list, g, new TH.TorusGeometry(0.068, 0.012, 5, 12), mk(v.c2), 0, 0.2, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) { const a = part(list, g, new TH.CylinderGeometry(0.008, 0.008, 0.22, 4), mk(0x8a5a3c), (i - 1) * 0.03, 0.3, (i % 2) * 0.02, 0); a.rotation.z = (i - 1) * 0.12; part(list, a, new TH.BoxGeometry(0.05, 0.07, 0.006), mk(v.c2), 0, 0.1, 0, 0); }
    } else if (t === 'orb') {
      const g = grp(rig.armL, 0, -0.4, 0.1);
      part(list, g, new TH.SphereGeometry(0.09, 14, 10), basic(v.c), 0, 0, 0, 1.12);
      const halo = new TH.Mesh(new TH.SphereGeometry(0.15, 12, 8), new TH.MeshBasicMaterial({ color: v.c, transparent: true, opacity: 0.22, depthWrite: false })); g.add(halo); list.push(halo);
      if (v.c2) { const rg = part(list, g, new TH.TorusGeometry(0.14, 0.012, 5, 18), basic(v.c2), 0, 0, 0, 0); rg.rotation.x = 1.2; }
    } else if (t === 'shield') {
      list.push(0);   // the shield group already exists in the rig; show() recolours it
    } else if (d.slot === 'head') {
      const hh = rig.head, cm = mk(v.c);
      const dome = (r, to) => { const m = part(list, hh, new TH.SphereGeometry(r * 1.13, 16, 12, 0, Math.PI * 2, 0, to), cm, 0, 0.03, -0.025, 0); m.rotation.x = -0.3; return m; };
      if (id === 'leafcap') { dome(0.31, Math.PI * 0.52); part(list, hh, new TH.ConeGeometry(0.07, 0.24, 4), mk(0x7fd05f), 0.03, 0.34, 0.0).rotation.set(-0.5, 0.3, 0.2); part(list, hh, new TH.TorusGeometry(0.28, 0.025, 5, 20, Math.PI), cm, 0, 0.1, 0.06, 0).rotation.set(Math.PI / 2 - 0.2, 0, Math.PI); }
      if (id === 'windhood') { dome(0.3, Math.PI * 0.56); const tail = part(list, hh, new TH.ConeGeometry(0.15, 0.4, 8), cm, 0, -0.02, -0.34); tail.rotation.x = -1.9; tail.scale.set(1, 1, 0.7); const f = part(list, hh, new TH.ConeGeometry(0.035, 0.34, 4), mk(v.c2), 0.12, 0.3, -0.08, 1.1); f.rotation.set(-0.5, 0, -0.5); }
      if (id === 'thorncrown') { const ring = part(list, hh, new TH.TorusGeometry(0.255, 0.028, 6, 20), cm, 0, 0.17, -0.02, 1.1); ring.rotation.x = Math.PI / 2 - 0.3; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, c = part(list, hh, new TH.ConeGeometry(0.035, 0.15, 4), cm, Math.sin(a) * 0.255, 0.17 + 0.08 + Math.cos(a) * -0.04, Math.cos(a) * 0.255 - 0.02, 1.1); c.rotation.x = -0.3; }
        part(list, hh, new TH.SphereGeometry(0.045, 8, 6), mk(v.c2), 0, 0.27, 0.21, 1.15); }
    } else if (d.slot === 'armor') {
      const bd = rig.body;
      if (id === 'tunic') part(list, bd, new TH.TorusGeometry(0.2, 0.025, 5, 18), mk(0x6fd08a), 0, 0.36, 0, 0).rotation.x = Math.PI / 2;
      if (id === 'shellvest') { part(list, bd, new TH.TorusGeometry(0.215, 0.05, 6, 20), mk(v.c2), 0, 0.37, 0, 0).rotation.x = Math.PI / 2; for (let i = -1; i <= 1; i++) { const p = part(list, bd, new TH.SphereGeometry(0.07, 8, 6), mk(0xf0d9a0), i * 0.1, 0.17, 0.165, 1.1); p.scale.set(1, 1.2, 0.35); } }
      if (id === 'cragplate') { const pm = mk(v.c2); const bp = part(list, bd, new TH.CapsuleGeometry(0.215, 0.12, 6, 14), pm, 0, 0.23, 0.015, 1.06); bp.scale.set(1, 1, 0.9);
        for (const a of [rig.armL, rig.armR]) { const p = part(list, a, new TH.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), pm, 0, 0.04, 0, 1.08); p.scale.set(1, 0.8, 1); } }
    } else if (d.slot === 'boots') {
      for (const lg of [rig.legL, rig.legR]) {
        if (id === 'dashboots' || id === 'leafboots') part(list, lg, new TH.CylinderGeometry(0.095, 0.085, 0.07, 10), mk(id === 'leafboots' ? 0x7fd05f : v.c2), 0, -0.36, 0, 1.08);
        if (id === 'cloudboots') for (const s of [-1, 1]) { const w = part(list, lg, new TH.ConeGeometry(0.05, 0.22, 4), mk(v.c2), s * 0.11, -0.4, -0.06, 1.1); w.rotation.set(0.9, 0, s * 0.5); }
      }
    } else if (d.slot === 'acc') {
      if (id === 'charm') { const g = grp(rig.head, -0.2, 0.14, 0.12); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; part(list, g, new TH.SphereGeometry(0.04, 6, 5), mk(0xff9ac4), Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0, 0).scale.set(1, 1, 0.6); } part(list, g, new TH.SphereGeometry(0.03, 6, 5), mk(0xffe38a), 0, 0, 0.012, 0); }
      if (id === 'fangring') { const g = grp(rig.body, 0, 0.3, 0.19); part(list, g, new TH.ConeGeometry(0.03, 0.12, 4), mk(v.c), 0, -0.03, 0, 1.1).rotation.x = Math.PI; }
      if (id === 'thornpendant') { const g = grp(rig.body, 0, 0.28, 0.19); part(list, g, new TH.SphereGeometry(0.05, 10, 8), mk(v.c), 0, 0, 0, 1.1); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; part(list, g, new TH.ConeGeometry(0.014, 0.05, 4), mk(v.c2), Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0, 0).rotation.z = a - Math.PI / 2; } }
    }
    return list.filter(Boolean);
  }
  const objs = id => { if (!cache[id]) { cache[id] = make(id); groups.push(...cache[id]); } return cache[id]; };

  // ids: { weapon, off, head, armor, cape, boots, acc1, acc2 } item ids or null
  function show(r, ids) {
    if (!rig || r !== rig) return;
    for (const o of groups) o.visible = false;
    const vis = id => DEF[id] ? DEF[id].vis : null, wi = info(ids.weapon), wt = (wi && wi.type) || 'sword', off = info(ids.off), R = rig;
    const wv = vis(ids.weapon) || { c: 0xdfe8f2, c2: 0xf2c14e, len: 1, wid: 1 };
    // sword (always built into the rig): colour, length, width, glow
    for (const o of R.swordParts) o.visible = wt === 'sword';
    if (wt === 'sword') {
      hex(R.steel, wv.c); hex(R.brass, wv.c2 || 0xf2c14e);
      R.bladeM.scale.set(wv.wid || 1, wv.len || 1, wv.wid || 1);
      const e = 0.25 * (wv.len || 1); R.tipM.position.y = -0.35 - e - 0.04; R.tipM.scale.set(wv.wid || 1, 1, wv.wid || 1); R.sTip.position.y = -0.35 - e - 0.08;
    } else { R.sTip.position.y = wt === 'staff' ? -0.9 : -0.55; if (DEF[ids.weapon]) for (const o of objs(ids.weapon)) o.visible = true; }
    // off-hand
    const ot = off ? off.type : null;
    R.shield.visible = ot === 'shield';
    if (ot === 'shield') { if (off.vis.c !== undefined) { hex(R.shM, off.vis.c); hex(R.shRim, off.vis.c2); } R.shield.scale.setScalar(off.vis.size || 1); }
    else if (off && !off.ext) for (const o of objs(ids.off)) o.visible = true;
    // look: head, armor, cape, boots, accessories
    R.tuft.visible = R.tuft2.visible = !DEF[ids.head];
    if (DEF[ids.head]) for (const o of objs(ids.head)) o.visible = true;
    const ar = DEF[ids.armor];
    hex(R.mats.tunic, ar ? ar.vis.c : B.tunic); hex(R.mats.belt, ar && ar.vis.c2 && ar.id !== 'cragplate' ? ar.vis.c2 : B.belt); hex(R.mats.trim, ar && ar.id === 'cragplate' ? 0xb7b1c9 : B.trim);
    if (ar) for (const o of objs(ids.armor)) o.visible = true;
    const cp = DEF[ids.cape]; hex(R.mats.cape, cp ? cp.vis.c : B.cape); hex(R.mats.capeIn, cp ? cp.vis.c2 : B.capeIn);
    const bt = DEF[ids.boots]; hex(R.mats.boot, bt ? bt.vis.c : B.boot);
    if (bt) for (const o of objs(ids.boots)) o.visible = true;
    for (const a of [ids.acc1, ids.acc2]) if (DEF[a]) for (const o of objs(a)) o.visible = true;
  }

  const setBase = o => { if (B) Object.assign(B, o); };   // jobs.js: the job outfit's colours under the gear
  return { setBase, TIERS, SLOTS, SLOTNAME, KINDNAME, STATNAME, DEF, CARDFIT, MAXR, SAFE, items, stats, statText, fmt, refineInfo, fits, fitNames, canUse, jobsFor, jobOnly, mine, WEAPON_JOB, OFF_JOB, ARMOR_JOB, init, show, info };
})();

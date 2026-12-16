// Skyfold loot: item data (potions, materials, gear, cards), the bag, equipment, stat points, drop tables and pickups that fly to you.
// combat.js asks LOOT.bonus() for the numbers gear, cards and stats add.
window.LOOT = (() => {
  // ---------- items ----------
  // kind: use (potions) | mat (sells later) | gear (slot: weapon/armor/shield/acc) | card (slots into gear with a free slot)
  const ITEMS = {
    red: { name: 'Red Potion', kind: 'use', col: '#ff5a4f', glyph: 'R', heal: 45, desc: 'Restores 45 HP.' },
    blue: { name: 'Blue Potion', kind: 'use', col: '#3d86d6', glyph: 'B', sp: 20, desc: 'Restores 20 SP.' },
    moss: { name: 'Moss Tuft', kind: 'mat', col: '#6cc15a', glyph: 'm', value: 2, desc: 'Soft moss from a Mossbun. Shops will buy it.' },
    petal: { name: 'Pink Petal', kind: 'mat', col: '#ffb8d4', glyph: 'p', value: 3, desc: 'A petal from a Mossbun’s flower.' },
    spore: { name: 'Spore Cap', kind: 'mat', col: '#e8794a', glyph: 's', value: 6, desc: 'A springy cap from a Puffcap.' },
    shell: { name: 'Pebble Shell', kind: 'mat', col: '#a99a8a', glyph: 'o', value: 12, desc: 'A hard shell plate from a Pebblit.' },
    c_mossbun: { name: 'Mossbun Card', kind: 'card', col: '#6cc15a', glyph: 'C', regen: 2, desc: 'Slot into gear: HP regen +2/s.' },
    c_puffcap: { name: 'Puffcap Card', kind: 'card', col: '#e8794a', glyph: 'C', spPct: 0.15, spRegen: 1, desc: 'Slot into gear: Max SP +15 %, SP regen +1/s.' },
    c_pebblit: { name: 'Pebblit Card', kind: 'card', col: '#a99a8a', glyph: 'C', def: 8, desc: 'Slot into gear: Defense +8.' },
  };
  Object.assign(ITEMS, GEAR.items());   // gear.js: 31 pieces in 8 slots and 3 tiers
  for (const k in ITEMS) ITEMS[k].id = k;
  const SLOTS = GEAR.SLOTS, SLOTNAME = GEAR.SLOTNAME;
  // stats: original names; each point is a visible change
  const STATS = [
    ['might', 'Might', '+3 % damage'], ['swift', 'Swift', '+4 % attack speed, +1 % dodge'], ['grit', 'Grit', '+2 % max HP, +0.3 HP/s, +0.5 defense'],
    ['wit', 'Wit', '+3 % skill damage, +3 % max SP, +0.1 SP/s'], ['aim', 'Aim', '+2 % hit chance, +1.5 % damage, +0.3 % critical'], ['luck', 'Luck', '+1 % critical, +3 % drop chance'],
  ];
  const PTS_PER_LV = 3;

  // ---------- state (saved) ----------
  const L = { glints: 0, inv: {}, gear: [], eq: {}, st: {}, potCd: 0 };
  function fresh() {
    L.glints = 0; L.inv = { red: 3 }; L.gear = [{ id: 'sword', cards: [], r: 0 }]; L.eq = {}; for (const sl of SLOTS) L.eq[sl] = null; L.eq.weapon = 0;
    L.st = {}; for (const [k] of STATS) L.st[k] = 1;
  }
  fresh();
  const spent = () => STATS.reduce((a, [k]) => a + L.st[k] - 1, 0);
  const points = lv => PTS_PER_LV * (lv - 1) - spent();
  const eqItem = slot => L.eq[slot] === null || L.eq[slot] === undefined ? null : L.gear[L.eq[slot]];
  const eqIds = () => { const o = {}; for (const sl of SLOTS) { const g = eqItem(sl); o[sl] = g ? g.id : null; } return o; };

  // everything gear, cards and stats add (combat.js turns it into HP, attack and so on)
  function bonus() {
    const s = L.st, b = { atk: 0, def: 0, hp: 0, luck: 0, regen: 0, spPct: 0, spRegen: 0, crit: 0, aspd: 0, hit: 0, critDmg: 0, dodge: 0 };
    for (const sl of SLOTS) {
      const g = eqItem(sl); if (!g) continue;
      const st = GEAR.stats(g.id, g.r || 0); for (const k in st) if (k in b) b[k] += st[k];
      for (const c of g.cards) { const ci = ITEMS[c]; if (ci) for (const k in b) b[k] += ci[k] || 0; }
    }
    const luck = s.luck - 1 + b.luck;
    return {
      atk: b.atk, def: b.def + (s.grit - 1) * 0.5, hpFlat: b.hp, hpMul: 1 + 0.02 * (s.grit - 1), spMul: 1 + 0.03 * (s.wit - 1) + b.spPct,
      dmgMul: (1 + 0.03 * (s.might - 1)) * (1 + 0.015 * (s.aim - 1)), skillMul: 1 + 0.03 * (s.wit - 1), aspd: 1 + 0.04 * (s.swift - 1) + b.aspd,
      crit: 0.05 + 0.003 * (s.aim - 1) + 0.01 * luck + b.crit, critDmg: 1.5 + b.critDmg,
      hit: 0.92 + 0.02 * (s.aim - 1) + b.hit, dodge: Math.min(0.4, 0.03 + 0.01 * (s.swift - 1) + b.dodge),   // hit vs monster evasion; monsters miss you by dodge
      drop: 1 + 0.03 * luck, hpRegen: 0.3 * (s.grit - 1) + b.regen, spRegen: 0.1 * (s.wit - 1) + b.spRegen,
    };
  }

  // ---------- bag actions ----------
  const add = (id, n = 1) => { const it = ITEMS[id]; if (!it) return; if (it.kind === 'gear') for (let i = 0; i < n; i++) L.gear.push({ id, cards: [], r: 0 }); else L.inv[id] = (L.inv[id] || 0) + n; };
  const count = id => L.inv[id] || 0;
  const eqKey = gi => { for (const sl of SLOTS) if (L.eq[sl] === gi) return sl; return null; };
  // put a piece on or take it off (the weapon slot is never empty; accessories use the first free of two)
  function equip(gi) {
    const g = L.gear[gi]; if (!g) return false; const it = ITEMS[g.id], on = eqKey(gi);
    if (on) { if (on !== 'weapon') L.eq[on] = null; return true; }
    if (!GEAR.canUse(it)) return false;
    const sl = GEAR.info(g.id).slot === 'acc' ? (L.eq.acc1 === null ? 'acc1' : L.eq.acc2 === null ? 'acc2' : 'acc1') : GEAR.info(g.id).slot;
    L.eq[sl] = gi; return true;
  }
  function slotCard(cardId, gi) {
    const g = L.gear[gi]; if (!g || !count(cardId)) return false; const it = ITEMS[g.id];
    if (g.cards.length >= (it.slots || 0) || !GEAR.fits(cardId, GEAR.info(g.id).slot)) return false;
    g.cards.push(cardId); L.inv[cardId]--; if (!L.inv[cardId]) delete L.inv[cardId]; return true;   // slotted cards stay for good
  }
  // refine: +1..+4 always work; +5..+7 can fail, and a failure drops the piece one level (it never breaks). Costs Glints either way.
  function refine(gi) {
    const g = L.gear[gi]; if (!g) return null; const inf = GEAR.refineInfo(g.id, g.r || 0);
    if (!inf) return { err: 'Already +' + GEAR.MAXR };
    if (L.glints < inf.cost) return { err: `Needs ${inf.cost} Glints` };
    L.glints -= inf.cost; const ok = Math.random() < inf.chance; g.r = ok ? inf.to : Math.max(0, (g.r || 0) - 1);
    return { ok, r: g.r, cost: inf.cost };
  }
  function raise(k, lv) { if (points(lv) <= 0 || !(k in L.st)) return false; L.st[k]++; return true; }
  function take(id) { if (!count(id)) return false; L.inv[id]--; if (!L.inv[id]) delete L.inv[id]; return true; }

  // ---------- save ----------
  const save = () => ({ glints: L.glints, inv: { ...L.inv }, gear: L.gear.map(g => ({ id: g.id, cards: [...g.cards], r: g.r || 0 })), eq: { ...L.eq }, st: { ...L.st } });
  function load(o, lv) {
    fresh(); if (!o || typeof o !== 'object') return;
    const n = (v, lo, hi) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : null;
    L.glints = n(o.glints, 0, 1e7) || 0;
    if (o.inv && typeof o.inv === 'object') { L.inv = {}; for (const k in o.inv) { const c = n(o.inv[k], 0, 999); if (ITEMS[k] && ITEMS[k].kind !== 'gear' && c) L.inv[k] = c; } }
    if (Array.isArray(o.gear)) {
      const g = o.gear.filter(x => x && ITEMS[x.id] && ITEMS[x.id].kind === 'gear').slice(0, 200).map(x => {
        const it = ITEMS[x.id], cs = (Array.isArray(x.cards) ? x.cards : x.card ? [x.card] : []).filter(c => ITEMS[c] && ITEMS[c].kind === 'card').slice(0, it.slots || 0);
        return { id: x.id, cards: cs, r: n(x.r, 0, GEAR.MAXR) || 0 };
      });
      if (g.length) L.gear = g;
    }
    if (o.eq && typeof o.eq === 'object') {
      const e = { ...o.eq }; if (e.shield !== undefined && e.off === undefined) e.off = e.shield; if (e.acc !== undefined && e.acc1 === undefined) e.acc1 = e.acc;   // older saves
      for (const sl of SLOTS) { const i = n(e[sl], 0, L.gear.length - 1), want = sl.replace(/\d$/, ''); L.eq[sl] = i !== null && GEAR.info(L.gear[i].id).slot === want ? i : null; }
      if (L.eq.acc1 !== null && L.eq.acc1 === L.eq.acc2) L.eq.acc2 = null;
    }
    if (L.eq.weapon === null) { let i = L.gear.findIndex(g => GEAR.info(g.id).slot === 'weapon'); if (i < 0) { L.gear.push({ id: 'sword', cards: [], r: 0 }); i = L.gear.length - 1; } L.eq.weapon = i; }
    if (o.st && typeof o.st === 'object') for (const [k] of STATS) L.st[k] = n(o.st[k], 1, 99) || 1;
    while (points(lv) < 0) { const k = STATS.map(s => s[0]).sort((a, b) => L.st[b] - L.st[a])[0]; L.st[k]--; }   // never more spent than earned
  }

  // ---------- pickups: drops pop out, bounce, then fly to the player ----------
  const W = WORLD, picks = [];
  let scene, texCache = {};
  // ---------- icons: little drawings from simple shapes (no image files). Bag, gear, slots, potion buttons and pickups use them ----------
  const MATSHAPE = { moss: 'leaf', petal: 'petal', spore: 'cap', seedpod: 'seed', shell: 'shell', cragshell: 'shell', stone: 'rock', fang: 'fang', feather: 'feather', winddown: 'feather', fur: 'fur', sap: 'drop', thornheart: 'heart', bark: 'bark' };
  const OL = '#2c2340';
  const shade = (hex, k) => { const n = parseInt(String(hex).replace('#', ''), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const hx = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c;
  function drawIcon(x, id) {
    const it = ITEMS[id] || {}, P = new Path2D();
    const ink = (path, fill, lw = 3.5) => { x.lineJoin = x.lineCap = 'round'; x.fillStyle = fill; x.fill(path); x.strokeStyle = OL; x.lineWidth = lw; x.stroke(path); };
    const shine = (cx, cy, rx, ry, a = 0.55) => { x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); x.ellipse(cx, cy, rx, ry, -0.5, 0, 7); x.fill(); };
    const path = f => { const q = new Path2D(); f(q); return q; };
    if (id === 'glints') { const q = path(p => p.arc(32, 32, 20, 0, 7)); ink(q, '#ffc94d'); x.fillStyle = '#f29a2e'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✦', 32, 33); shine(24, 24, 5, 3); return; }
    if (it.kind === 'use') {   // a round flask with a cork
      const q = path(p => { p.moveTo(26, 12); p.lineTo(38, 12); p.lineTo(38, 24); p.arc(32, 40, 17, -1.2, Math.PI + 1.2); p.closePath(); });
      ink(q, '#e8f4ff'); x.save(); x.clip(q); x.fillStyle = it.col; x.fillRect(0, 34, 64, 30); x.fillStyle = shade(it.col, 0.8); x.fillRect(0, 50, 64, 14); x.restore(); x.strokeStyle = OL; x.lineWidth = 3.5; x.stroke(q);
      ink(path(p => p.rect(25, 6, 14, 8)), '#c98d4f', 3); shine(25, 36, 4, 6, 0.7); return;
    }
    if (it.kind === 'card') {   // a small card with a framed picture
      ink(path(p => { p.roundRect ? p.roundRect(15, 7, 34, 50, 5) : p.rect(15, 7, 34, 50); }), '#fff6e0');
      ink(path(p => p.rect(20, 13, 24, 22)), it.col, 2.5); x.fillStyle = shade(it.col, 0.75); x.beginPath(); x.arc(32, 27, 7, 0, 7); x.fill();
      x.fillStyle = OL; for (let k = 0; k < 3; k++) x.fillRect(20, 40 + k * 5, 24 - k * 6, 2.5); return;
    }
    if (it.kind === 'mat') {
      const c = it.col || '#aaa', d = shade(c, 0.75), sh = MATSHAPE[id] || 'gem';
      if (sh === 'leaf') { ink(path(p => { p.moveTo(14, 50); p.quadraticCurveTo(12, 14, 50, 12); p.quadraticCurveTo(52, 46, 14, 50); }), c); x.strokeStyle = d; x.lineWidth = 2.5; x.beginPath(); x.moveTo(16, 48); x.quadraticCurveTo(30, 32, 46, 16); x.stroke(); }
      else if (sh === 'petal') { ink(path(p => { p.moveTo(32, 54); p.bezierCurveTo(8, 40, 14, 10, 32, 10); p.bezierCurveTo(50, 10, 56, 40, 32, 54); }), c); shine(26, 24, 5, 8); }
      else if (sh === 'cap') { ink(path(p => { p.moveTo(10, 38); p.quadraticCurveTo(12, 10, 32, 10); p.quadraticCurveTo(52, 10, 54, 38); p.closePath(); }), c); ink(path(p => p.rect(26, 38, 12, 14)), '#f6e7c8', 3); x.fillStyle = '#fff6e4'; for (const [a, b] of [[22, 24], [36, 18], [42, 30]]) { x.beginPath(); x.arc(a, b, 3.5, 0, 7); x.fill(); } }
      else if (sh === 'seed') { ink(path(p => p.ellipse(32, 34, 13, 19, 0.4, 0, 7)), c); x.strokeStyle = d; x.lineWidth = 2; x.beginPath(); x.moveTo(26, 22); x.lineTo(38, 46); x.stroke(); ink(path(p => { p.moveTo(40, 16); p.quadraticCurveTo(48, 8, 52, 12); }), 'transparent', 3); }
      else if (sh === 'shell') { ink(path(p => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5; p[k ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * 22, 33 + Math.sin(a) * 20); } p.closePath(); }), c); ink(path(p => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5; p[k ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * 10, 33 + Math.sin(a) * 9); } p.closePath(); }), d, 2.5); }
      else if (sh === 'rock') { ink(path(p => { p.moveTo(12, 46); p.lineTo(18, 22); p.lineTo(34, 12); p.lineTo(50, 22); p.lineTo(54, 44); p.lineTo(36, 54); p.closePath(); }), c); x.fillStyle = '#7fd05f'; x.beginPath(); x.ellipse(30, 18, 12, 5, 0.3, 0, 7); x.fill(); shine(24, 32, 4, 6, 0.35); }
      else if (sh === 'fang') { ink(path(p => { p.moveTo(18, 12); p.quadraticCurveTo(46, 12, 46, 16); p.quadraticCurveTo(40, 40, 24, 56); p.quadraticCurveTo(26, 34, 18, 12); }), '#fffaf0'); }
      else if (sh === 'feather') { ink(path(p => { p.moveTo(16, 54); p.quadraticCurveTo(14, 20, 46, 8); p.quadraticCurveTo(52, 34, 16, 54); }), c); x.strokeStyle = OL; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 58); x.quadraticCurveTo(28, 34, 44, 12); x.stroke(); }
      else if (sh === 'fur') { ink(path(p => { p.moveTo(12, 44); for (let k = 0; k <= 6; k++) { const a = Math.PI + k / 6 * Math.PI; p.quadraticCurveTo(32 + Math.cos(a - 0.26) * 26, 40 + Math.sin(a - 0.26) * 30, 32 + Math.cos(a) * 20, 42 + Math.sin(a) * 22); } p.closePath(); }), c); }
      else if (sh === 'drop') { ink(path(p => { p.moveTo(32, 8); p.bezierCurveTo(46, 28, 50, 36, 46, 44); p.arc(32, 42, 14, 0.15, Math.PI - 0.15); p.bezierCurveTo(14, 36, 18, 28, 32, 8); }), c); shine(27, 38, 4, 6); }
      else if (sh === 'heart') { ink(path(p => { p.moveTo(32, 54); p.bezierCurveTo(6, 36, 10, 10, 32, 22); p.bezierCurveTo(54, 10, 58, 36, 32, 54); }), c); x.fillStyle = OL; for (const [a, b] of [[16, 20], [48, 20], [32, 50]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + (a < 32 ? -6 : a > 32 ? 6 : 0), b - (b > 40 ? -6 : 6)); x.lineTo(a + 3, b); x.fill(); } shine(24, 26, 4, 5); }
      else if (sh === 'bark') { ink(path(p => { p.moveTo(14, 16); p.lineTo(50, 12); p.lineTo(52, 50); p.lineTo(12, 52); p.closePath(); }), c); x.strokeStyle = d; x.lineWidth = 2.5; for (const k of [22, 32, 42]) { x.beginPath(); x.moveTo(k, 16); x.quadraticCurveTo(k + 4, 32, k - 2, 50); x.stroke(); } }
      else { ink(path(p => { p.moveTo(32, 10); p.lineTo(50, 28); p.lineTo(32, 54); p.lineTo(14, 28); p.closePath(); }), c); shine(26, 24, 4, 6); }
      return;
    }
    // gear: a tier-coloured disc behind a picture of the piece (by slot and type), tinted with its own colours
    const gi = window.GEAR && GEAR.info ? GEAR.info(id) : null, def = window.GEAR && GEAR.DEF ? GEAR.DEF[id] : null, vis = (def && def.vis) || {};
    const tier = (gi && gi.tier) || it.tier || 0, tcol = window.GEAR ? GEAR.TIERS[tier].col : '#c9d2dc';
    const c = hx(vis.c !== undefined ? vis.c : (it.blade !== undefined ? it.blade : it.col || '#dfe8f2')), c2 = hx(vis.c2 !== undefined ? vis.c2 : '#f2c14e');
    x.fillStyle = shade(tcol, 0.45); x.globalAlpha = 0.35; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.globalAlpha = 1; x.strokeStyle = tcol; x.lineWidth = 3; x.stroke();
    const slot = gi ? gi.slot : it.slot === 'shield' ? 'off' : it.slot, type = (gi && gi.type) || it.weaponType || (it.slot === 'shield' ? 'shield' : '');
    if (slot === 'weapon' && type === 'staff') { ink(path(p => { p.moveTo(18, 54); p.lineTo(42, 18); p.lineTo(46, 21); p.lineTo(22, 56); p.closePath(); }), '#8a5a3c', 3); ink(path(p => { p.moveTo(46, 6); p.lineTo(54, 16); p.lineTo(46, 26); p.lineTo(38, 16); p.closePath(); }), c); }
    else if (slot === 'weapon' && type === 'bow') { ink(path(p => { p.moveTo(20, 8); p.quadraticCurveTo(58, 32, 20, 56); p.lineTo(23, 52); p.quadraticCurveTo(51, 32, 23, 12); p.closePath(); }), c === '#dfe8f2' ? '#8a5a3c' : c, 3); x.strokeStyle = '#f4f0e0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(21, 10); x.lineTo(21, 54); x.stroke(); }
    else if (slot === 'weapon') { ink(path(p => { p.moveTo(46, 10); p.lineTo(52, 12); p.lineTo(50, 18); p.lineTo(24, 44); p.lineTo(20, 40); p.closePath(); }), c); ink(path(p => { p.moveTo(14, 38); p.lineTo(26, 50); p.lineTo(23, 53); p.lineTo(11, 41); p.closePath(); }), c2, 3); ink(path(p => { p.moveTo(17, 47); p.lineTo(12, 52); p.lineTo(15, 55); p.lineTo(20, 50); }), '#8a5a3c', 3); }
    else if (slot === 'off' && type === 'quiver') { ink(path(p => p.rect(22, 18, 18, 36)), c, 3); for (const k of [24, 31, 38]) ink(path(p => { p.moveTo(k, 18); p.lineTo(k + 2, 8); p.lineTo(k + 4, 18); }), '#ffffff', 2); }
    else if (slot === 'off' && type === 'orb') { ink(path(p => p.arc(32, 30, 16, 0, 7)), c); shine(26, 24, 5, 4, 0.8); ink(path(p => p.rect(24, 44, 16, 8)), c2, 3); }
    else if (slot === 'off') { ink(path(p => { p.moveTo(32, 8); p.quadraticCurveTo(50, 12, 52, 14); p.quadraticCurveTo(52, 44, 32, 56); p.quadraticCurveTo(12, 44, 12, 14); p.quadraticCurveTo(14, 12, 32, 8); }), c); ink(path(p => p.arc(32, 30, 6, 0, 7)), c2, 2.5); }
    else if (slot === 'head') { ink(path(p => { p.moveTo(12, 42); p.quadraticCurveTo(12, 14, 32, 14); p.quadraticCurveTo(52, 14, 52, 42); p.closePath(); }), c); ink(path(p => p.rect(8, 40, 48, 7)), c2, 3); }
    else if (slot === 'armor') { ink(path(p => { p.moveTo(22, 10); p.lineTo(12, 18); p.lineTo(16, 30); p.lineTo(20, 28); p.lineTo(20, 54); p.lineTo(44, 54); p.lineTo(44, 28); p.lineTo(48, 30); p.lineTo(52, 18); p.lineTo(42, 10); p.quadraticCurveTo(32, 18, 22, 10); }), c); ink(path(p => p.rect(20, 38, 24, 5)), c2, 2.5); }
    else if (slot === 'cape') { ink(path(p => { p.moveTo(20, 10); p.lineTo(44, 10); p.quadraticCurveTo(52, 34, 52, 54); p.lineTo(40, 50); p.lineTo(32, 56); p.lineTo(24, 50); p.lineTo(12, 54); p.quadraticCurveTo(12, 34, 20, 10); }), c); ink(path(p => p.rect(18, 8, 28, 6)), c2, 2.5); }
    else if (slot === 'boots') { ink(path(p => { p.moveTo(22, 10); p.lineTo(36, 10); p.lineTo(36, 36); p.quadraticCurveTo(54, 38, 54, 50); p.lineTo(18, 50); p.closePath(); }), c); ink(path(p => p.rect(16, 48, 40, 6)), shade(c, 0.6), 3); }
    else { ink(path(p => p.arc(32, 36, 14, 0, 7)), 'transparent', 7); x.strokeStyle = c2; x.lineWidth = 4; x.beginPath(); x.arc(32, 36, 14, 0, 7); x.stroke(); ink(path(p => { p.moveTo(32, 10); p.lineTo(40, 20); p.lineTo(32, 28); p.lineTo(24, 20); p.closePath(); }), c); }
  }
  function iconTex(id) {
    if (texCache[id]) return texCache[id];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.shadowColor = 'rgba(44,35,64,0.35)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5;
    try { drawIcon(x, id); } catch (e) { x.fillStyle = (ITEMS[id] && ITEMS[id].col) || '#ccc'; x.beginPath(); x.arc(32, 32, 20, 0, 7); x.fill(); }
    return (texCache[id] = new THREE.CanvasTexture(c));
  }
  function init(sc) { scene = sc; }
  function drop(id, n, x, y, z) {
    let p = picks.find(q => !q.on);
    if (!p) { if (picks.length >= 40) p = picks[0]; else { p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })) }; scene.add(p.s); picks.push(p); } }
    const a = Math.random() * 6.28, sp = 1.5 + Math.random() * 1.5;
    Object.assign(p, { on: true, id, n, x, y: y + 0.4, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 5 + Math.random() * 2, t: 0, fly: false });
    p.s.material.map = iconTex(id); p.s.material.needsUpdate = true; p.s.visible = true;
    // easy to spot (John, 2026-12-10): a glow by rarity behind every drop, a light beam over gear and cards, a pop of sparkles
    const it = ITEMS[id] || {}, k = it.kind, gi = k === 'gear' && window.GEAR && GEAR.DEF ? GEAR.DEF[id] : null, tier = (gi && gi.tier) || it.tier || 0;
    const col = id === 'glints' ? '#ffd166' : k === 'card' ? '#c38bff' : k === 'gear' ? (window.GEAR ? GEAR.TIERS[tier].col : '#c9d2dc') : '#ffffff';
    p.big = k === 'gear' || k === 'card'; p.col = col; p.landed = false;
    p.s.scale.setScalar(id === 'glints' ? 0.42 : p.big ? 0.66 : 0.56);
    if (!p.glow) {
      if (!soft) soft = W.softTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
      p.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(p.glow);
      p.beam = new THREE.Mesh(BEAM_G, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); scene.add(p.beam);
      p.s.renderOrder = 2;
    }
    p.glow.material.color.set(col); p.glow.material.opacity = id === 'glints' ? 0.55 : p.big ? 0.95 : 0.7; p.glow.visible = true;
    p.beam.material.color.set(col); p.beam.visible = p.big; p.beam.scale.set(1, 1, 1);
    if (window.FX) FX.burst(x, y + 0.6, z, p.big ? 18 : 6, { col: new THREE.Color(col), sp: 3, size: 0.14, life: 0.5, up: 2 });
  }
  let soft = null;
  const BEAM_G = (() => { const g = new THREE.CylinderGeometry(0.09, 0.16, 5, 8, 1, true); g.translate(0, 2.5, 0); return g; })();
  const hide = p => { p.on = false; p.s.visible = false; if (p.glow) { p.glow.visible = false; p.beam.visible = false; } };
  // returns the pickups collected this step
  function stepPicks(dt, px, py, pz, alive) {
    const got = [];
    for (const p of picks) {
      if (!p.on) continue; p.t += dt;
      const dx = px - p.x, dy = py + 0.8 - p.y, dz = pz - p.z, d = Math.hypot(dx, dy, dz);
      if (alive && p.t > 0.5 && d < 3.5) p.fly = true;
      if (p.fly) { const k = Math.min(1, dt * (8 + p.t * 6)); p.x += dx * k; p.y += dy * k; p.z += dz * k; if (d < 0.35) { hide(p); got.push(p); } }
      else {
        p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const g = W.groundAt(p.x, p.z, p.y + 0.5); const gy = g.y > W.NONE ? g.y + 0.25 : -1e9;
        if (p.y < gy) {
          p.y = gy; p.vy = Math.abs(p.vy) > 2 ? -p.vy * 0.4 : 0; p.vx *= 0.5; p.vz *= 0.5;
          // first touch of the ground: a ring, and a chime for gear and cards
          if (!p.landed) { p.landed = true; if (window.FX) FX.wave(p.x, gy - 0.2, p.z, p.big ? 1.4 : 0.8, new THREE.Color(p.col).getHex(), 0.4); if (p.big && window.AUDIO) AUDIO.play('dropRare'); }
        }
        if (p.y < W.CLOUD_Y || p.t > 90) hide(p);
      }
    }
    return got;
  }
  function renderPicks(t) {
    for (const p of picks) {
      if (!p.on) continue;
      const bob = p.fly || p.vy ? 0 : Math.sin(t * 3 + p.x) * 0.12 + 0.12;
      p.s.position.set(p.x, p.y + bob, p.z); p.s.material.rotation = Math.sin(t * 2.2 + p.z) * 0.35;   // a gentle sway
      if (p.glow) {
        const pulse = 1 + Math.sin(t * 4 + p.x) * 0.12;
        p.glow.position.set(p.x, p.y + bob, p.z); p.glow.scale.setScalar((p.big ? 1.7 : p.id === 'glints' ? 0.9 : 1.2) * pulse);
        if (p.big) { p.beam.position.set(p.x, p.y - 0.2, p.z); p.beam.material.opacity = 0.32 + Math.sin(t * 3 + p.z) * 0.1; p.beam.rotation.y = t; }
      }
    }
  }

  return { ITEMS, SLOTS, SLOTNAME, STATS, PTS_PER_LV, L, fresh, bonus, add, count, take, equip, slotCard, refine, eqKey, eqIds, raise, points, spent, eqItem, save, load, init, drop, stepPicks, renderPicks, picks, iconTex };
})();

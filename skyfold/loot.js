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
    sword: { name: 'Training Sword', kind: 'gear', slot: 'weapon', col: '#dfe8f2', glyph: '/', atk: 0, slots: 1, blade: 0xdfe8f2, desc: 'A Novice’s first blade.' },
    mossblade: { name: 'Mossy Blade', kind: 'gear', slot: 'weapon', col: '#8fd45f', glyph: '/', atk: 8, slots: 1, blade: 0xa6e07a, desc: 'Attack +8.' },
    cleaver: { name: 'Pebble Cleaver', kind: 'gear', slot: 'weapon', col: '#c9ae92', glyph: '/', atk: 16, slots: 1, blade: 0xcdb9a2, desc: 'Attack +16.' },
    tunic: { name: 'Leaf Tunic', kind: 'gear', slot: 'armor', col: '#4fae6a', glyph: 'T', def: 5, slots: 1, desc: 'Defense +5.' },
    guard: { name: 'Shell Guard', kind: 'gear', slot: 'shield', col: '#9a8a7a', glyph: 'O', def: 8, slots: 1, desc: 'Defense +8. Shows on your arm.' },
    charm: { name: 'Petal Charm', kind: 'gear', slot: 'acc', col: '#ff9ac4', glyph: '*', hp: 20, luck: 2, slots: 1, desc: 'Max HP +20, Luck +2.' },
    c_mossbun: { name: 'Mossbun Card', kind: 'card', col: '#6cc15a', glyph: 'C', regen: 2, desc: 'Slot into gear: HP regen +2/s.' },
    c_puffcap: { name: 'Puffcap Card', kind: 'card', col: '#e8794a', glyph: 'C', spPct: 0.15, spRegen: 1, desc: 'Slot into gear: Max SP +15 %, SP regen +1/s.' },
    c_pebblit: { name: 'Pebblit Card', kind: 'card', col: '#a99a8a', glyph: 'C', def: 8, desc: 'Slot into gear: Defense +8.' },
  };
  for (const k in ITEMS) ITEMS[k].id = k;
  const SLOTS = ['weapon', 'armor', 'shield', 'acc'], SLOTNAME = { weapon: 'Weapon', armor: 'Armor', shield: 'Shield', acc: 'Accessory' };
  // stats: original names; each point is a visible change
  const STATS = [
    ['might', 'Might', '+3 % damage'], ['swift', 'Swift', '+2 % attack speed'], ['grit', 'Grit', '+2 % max HP, +0.3 HP/s, +0.5 defense'],
    ['wit', 'Wit', '+3 % skill damage, +3 % max SP, +0.1 SP/s'], ['aim', 'Aim', '+1.5 % damage, +0.5 % critical'], ['luck', 'Luck', '+1 % critical, +3 % drop chance'],
  ];
  const PTS_PER_LV = 3;

  // ---------- state (saved) ----------
  const L = { glints: 0, inv: {}, gear: [], eq: { weapon: null, armor: null, shield: null, acc: null }, st: {}, potCd: 0 };
  function fresh() {
    L.glints = 0; L.inv = { red: 3 }; L.gear = [{ id: 'sword', card: null }]; L.eq = { weapon: 0, armor: null, shield: null, acc: null };
    L.st = {}; for (const [k] of STATS) L.st[k] = 1;
  }
  fresh();
  const spent = () => STATS.reduce((a, [k]) => a + L.st[k] - 1, 0);
  const points = lv => PTS_PER_LV * (lv - 1) - spent();
  const eqItem = slot => L.eq[slot] === null ? null : L.gear[L.eq[slot]];

  // everything gear, cards and stats add (combat.js turns it into HP, attack and so on)
  function bonus() {
    const s = L.st, b = { atk: 0, def: 0, hp: 0, luck: 0, regen: 0, spPct: 0, spRegen: 0 };
    for (const sl of SLOTS) {
      const g = eqItem(sl); if (!g) continue; const it = ITEMS[g.id];
      for (const k of ['atk', 'def', 'hp', 'luck']) b[k] += it[k] || 0;
      if (g.card) { const c = ITEMS[g.card]; for (const k of ['def', 'regen', 'spPct', 'spRegen']) b[k] += c[k] || 0; }
    }
    const luck = s.luck - 1 + b.luck;
    return {
      atk: b.atk, def: b.def + (s.grit - 1) * 0.5, hpFlat: b.hp, hpMul: 1 + 0.02 * (s.grit - 1), spMul: 1 + 0.03 * (s.wit - 1) + b.spPct,
      dmgMul: (1 + 0.03 * (s.might - 1)) * (1 + 0.015 * (s.aim - 1)), skillMul: 1 + 0.03 * (s.wit - 1), aspd: 1 + 0.02 * (s.swift - 1),
      crit: 0.1 + 0.005 * (s.aim - 1) + 0.01 * luck, drop: 1 + 0.03 * luck, hpRegen: 0.3 * (s.grit - 1) + b.regen, spRegen: 0.1 * (s.wit - 1) + b.spRegen,
    };
  }

  // ---------- bag actions ----------
  const add = (id, n = 1) => { const it = ITEMS[id]; if (!it) return; if (it.kind === 'gear') for (let i = 0; i < n; i++) L.gear.push({ id, card: null }); else L.inv[id] = (L.inv[id] || 0) + n; };
  const count = id => L.inv[id] || 0;
  function equip(gi) {
    const g = L.gear[gi]; if (!g) return false; const sl = ITEMS[g.id].slot;
    L.eq[sl] = L.eq[sl] === gi ? (sl === 'weapon' ? gi : null) : gi; return true;   // the weapon slot is never empty
  }
  function slotCard(cardId, gi) {
    const g = L.gear[gi]; if (!g || g.card || !count(cardId) || !ITEMS[g.id].slots) return false;
    g.card = cardId; L.inv[cardId]--; if (!L.inv[cardId]) delete L.inv[cardId]; return true;   // slotted cards stay for good
  }
  function raise(k, lv) { if (points(lv) <= 0 || !(k in L.st)) return false; L.st[k]++; return true; }
  function take(id) { if (!count(id)) return false; L.inv[id]--; if (!L.inv[id]) delete L.inv[id]; return true; }

  // ---------- save ----------
  const save = () => ({ glints: L.glints, inv: { ...L.inv }, gear: L.gear.map(g => ({ id: g.id, card: g.card })), eq: { ...L.eq }, st: { ...L.st } });
  function load(o, lv) {
    fresh(); if (!o || typeof o !== 'object') return;
    const n = (v, lo, hi) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : null;
    L.glints = n(o.glints, 0, 1e7) || 0;
    if (o.inv && typeof o.inv === 'object') { L.inv = {}; for (const k in o.inv) { const c = n(o.inv[k], 0, 999); if (ITEMS[k] && ITEMS[k].kind !== 'gear' && c) L.inv[k] = c; } }
    if (Array.isArray(o.gear)) {
      const g = o.gear.filter(x => x && ITEMS[x.id] && ITEMS[x.id].kind === 'gear').slice(0, 200).map(x => ({ id: x.id, card: ITEMS[x.card] && ITEMS[x.card].kind === 'card' ? x.card : null }));
      if (g.length) L.gear = g;
    }
    if (o.eq && typeof o.eq === 'object') for (const sl of SLOTS) { const i = n(o.eq[sl], 0, L.gear.length - 1); L.eq[sl] = i !== null && ITEMS[L.gear[i].id].slot === sl ? i : null; }
    if (L.eq.weapon === null) { let i = L.gear.findIndex(g => ITEMS[g.id].slot === 'weapon'); if (i < 0) { L.gear.push({ id: 'sword', card: null }); i = L.gear.length - 1; } L.eq.weapon = i; }
    if (o.st && typeof o.st === 'object') for (const [k] of STATS) L.st[k] = n(o.st[k], 1, 99) || 1;
    while (points(lv) < 0) { const k = STATS.map(s => s[0]).sort((a, b) => L.st[b] - L.st[a])[0]; L.st[k]--; }   // never more spent than earned
  }

  // ---------- pickups: drops pop out, bounce, then fly to the player ----------
  const W = WORLD, picks = [];
  let scene, texCache = {};
  function iconTex(id) {
    if (texCache[id]) return texCache[id];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), it = ITEMS[id];
    x.shadowColor = 'rgba(44,35,64,0.6)'; x.shadowBlur = 6;
    if (id === 'glints') { x.fillStyle = '#ffc94d'; x.beginPath(); x.arc(32, 32, 22, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#f29a2e'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✦', 32, 33); }
    else {
      x.fillStyle = it.col; if (it.kind === 'card') { x.fillRect(16, 8, 32, 48); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(16, 8, 32, 48); }
      else if (it.kind === 'use') { x.beginPath(); x.arc(32, 38, 18, 0, 7); x.fill(); x.fillRect(26, 10, 12, 14); x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(26, 33, 5, 0, 7); x.fill(); }
      else { x.beginPath(); x.arc(32, 32, 22, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#fff'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.glyph, 32, 34); }
    }
    return (texCache[id] = new THREE.CanvasTexture(c));
  }
  function init(sc) { scene = sc; }
  function drop(id, n, x, y, z) {
    let p = picks.find(q => !q.on);
    if (!p) { if (picks.length >= 40) p = picks[0]; else { p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })) }; scene.add(p.s); picks.push(p); } }
    const a = Math.random() * 6.28, sp = 1.5 + Math.random() * 1.5;
    Object.assign(p, { on: true, id, n, x, y: y + 0.4, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 5 + Math.random() * 2, t: 0, fly: false });
    p.s.material.map = iconTex(id); p.s.material.needsUpdate = true; p.s.visible = true; p.s.scale.setScalar(id === 'glints' ? 0.38 : 0.5);
  }
  // returns the pickups collected this step
  function stepPicks(dt, px, py, pz, alive) {
    const got = [];
    for (const p of picks) {
      if (!p.on) continue; p.t += dt;
      const dx = px - p.x, dy = py + 0.8 - p.y, dz = pz - p.z, d = Math.hypot(dx, dy, dz);
      if (alive && p.t > 0.5 && d < 3.5) p.fly = true;
      if (p.fly) { const k = Math.min(1, dt * (8 + p.t * 6)); p.x += dx * k; p.y += dy * k; p.z += dz * k; if (d < 0.35) { p.on = false; p.s.visible = false; got.push(p); } }
      else {
        p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const g = W.groundAt(p.x, p.z, p.y + 0.5); const gy = g.y > W.NONE ? g.y + 0.25 : -1e9;
        if (p.y < gy) { p.y = gy; p.vy = Math.abs(p.vy) > 2 ? -p.vy * 0.4 : 0; p.vx *= 0.5; p.vz *= 0.5; }
        if (p.y < W.CLOUD_Y || p.t > 90) { p.on = false; p.s.visible = false; }
      }
    }
    return got;
  }
  function renderPicks(t) { for (const p of picks) if (p.on) p.s.position.set(p.x, p.y + (p.fly || p.vy ? 0 : Math.sin(t * 3 + p.x) * 0.08), p.z); }

  return { ITEMS, SLOTS, SLOTNAME, STATS, PTS_PER_LV, L, fresh, bonus, add, count, take, equip, slotCard, raise, points, spent, eqItem, save, load, init, drop, stepPicks, renderPicks, picks, iconTex };
})();

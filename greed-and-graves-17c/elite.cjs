// Phase 17C. Use the same fixed-step engine and serialized layouts as the editor.
const assert = require("node:assert/strict");
const { boot, build, run, single } = require("./simulate.cjs");
const a = boot(),
  cfg = a.Court.eliteRules;
function layout(entities, orders = {}) {
  const d = a.dungeonArt.eliteEncounters();
  if (entities) Object.assign(d, { entities, orders });
  return a.Ne(JSON.stringify(d));
}
function encounter(entities, orders = {}) {
  const d = layout(entities, orders),
    s = a.qt(d);
  assert(!s.problem, s.problem);
  return new a.Ct(d, s.route, false, 1, true);
}
function hit(b, h, v) {
  const hp = v.hp;
  h.cooldown = 0;
  b.strike(h, v);
  return hp - v.hp;
}
function testPlacement() {
  const d = layout({});
  assert.match(a.Ie(d, 72, "dragon"), /2×2/);
  assert.match(a.Ie(d, 69, "dragon"), /route/);
  assert.equal(a.Ie(d, 87, "dragon"), "");
  assert.match(a.Ie(d, 57, "dragon"), /one Dragon/);
  for (const tile of [88, 119, 120]) {
    assert.match(a.Ie(d, tile, "goblin"), /reserved/);
    assert.match(a.Ie(d, tile, "wall"), /Dragon/);
  }
  assert.match(a.Ie(d, 55, "wall"), /route/);
  assert.equal(a.qt(d).usedCapacity, 6);
  assert.equal(a.qt(d).remaining, d.base - 125);
  for (const key of [
    "patrol",
    "pursue",
    "reinforce",
    "protect",
    "retreat",
    "ambush",
    "guard",
  ])
    assert.equal(a.Ie(d, 87, key), "");
  assert(!a.Ie(d, 87, "patrol"));
  assert(!a.Ie(d, 88, "move", 87));
  assert.equal(d.orders[88], "patrol");
  assert(a.Ie(d, 69, "move", 88));
  assert.equal(a.Ne(JSON.stringify(d)).orders[88], "patrol");
  assert(!a.Ie(d, 88, "remove"));
  assert.equal(a.qt(d).usedCapacity, 0);
  const patrol = encounter({ 87: "dragon" }, { 87: "patrol" });
  let seen = new Set();
  while (!patrol.done && patrol.elapsed < 9000) {
    patrol.tick(50);
    const t = [...patrol.guards.keys()][0];
    seen.add(t);
    const room = patrol.dungeon;
    assert(a.Court.footprint(room, t).every((cell) => room.tiles[cell]));
    assert(!a.qt(room).problem);
  }
  assert(seen.size > 1);
  for (const [kind, wave, price, cap] of [
    ["mimic", 5, 30, 2],
    ["necromancer", 9, 48, 3],
    ["gargoyle", 10, 75, 4],
    ["lich", 12, 85, 4],
    ["dragon", 14, 125, 6],
  ]) {
    const api = boot(),
      e = single(api, wave - 1, 9);
    e.reign.cleared.fill(3);
    api.Court.prepare(e, false);
    assert.match(api.Court.locked(e.dungeon, kind), new RegExp("Wave " + wave));
    const intended = single(api, wave, 9);
    build(api, intended, "");
    const d = intended.dungeon;
    assert.equal(api.Court.locked(d, kind), "");
    assert.equal(api.Be[kind], cap);
    if (kind === "dragon")
      for (const tile of [102, 103, 122, 123])
        assert(!api.Ie(d, tile, "floor"));
    const tile = kind === "dragon" ? 102 : 101;
    d.capacity = cap - 1;
    assert.match(api.Ie(d, tile, kind), /capacity/);
    d.capacity = cap;
    d.base = price - 1;
    assert.match(api.Ie(d, tile, kind), /credits/);
    d.base = price;
    assert.equal(api.Ie(d, tile, kind), "");
    assert.equal(api.qt(d).remaining, 0);
    assert(!api.Ie(d, tile, "protect"));
    api.Rs(intended, d);
    const loaded = boot(api.storage),
      r = loaded.Sn("campaign");
    loaded.Court.prepare(r, false);
    assert.equal(r.dungeon.entities[tile], kind);
    assert.equal(r.dungeon.orders[tile], "protect");
    intended.reign.training[kind] = 2;
    api.Court.bind(intended, d);
    const upgraded = api.Court.trained(d, d.monsters[tile]);
    assert.equal(upgraded.level, 5);
    assert(upgraded.rank);
  }
  console.log(
    "Five unlock milestones and prices, capacity, orders, training, save/load, unique Dragon, 2×2 footprint, patrol and bypass passed",
  );
}
function summoning() {
  const b = encounter({ 69: "skeleton", 70: "necromancer", 71: "necromancer" });
  b.tick(1600);
  const u = b.guards.get(70),
    v = b.guards.get(71);
  for (let t = 36; t <= 39; t++) b.dungeon.tiles[t] = true;
  const raise = (unit, tile) => {
    for (let i = 0; i < 12; i++) {
      b.elapsed += 50;
      b.raiseDead(tile, unit, 68);
    }
  };
  const minions = () => [...b.guards.values()].filter((x) => x.summoned);
  raise(u, 70);
  b.elapsed += 2400;
  raise(u, 70);
  assert.equal(minions().length, 2);
  assert(minions().every((x) => x.kind === "skeleton" && x.summoned === u));
  b.elapsed += 2400;
  raise(u, 70);
  assert.equal(b.skills.summons, 2);
  u.hp = 0;
  b.fadeSummons();
  assert.equal(minions().length, 0);
  raise(v, 71);
  b.elapsed += 2400;
  raise(v, 71);
  assert.equal(b.skills.summons, 4);
  b.elapsed += 8000;
  b.fadeSummons();
  assert.equal(minions().length, 0);
  raise(v, 71);
  assert.equal(b.skills.summons, 4);
  assert.equal(b.homes.size, 3);
  assert.equal(Object.keys(b.dungeon.entities).length, 3);
  const live = encounter();
  live.tick(4500);
  assert(live.skills.summons > 0);
  assert(![...live.guards.values()].some((x) => x.summoned));
  const b2 = encounter(
    { 69: "skeleton", 101: "necromancer" },
    { 101: "ambush" },
  );
  b2.tick(1600);
  const rogue = b2.party[1];
  b2.roster[1].veteran = true;
  assert.equal(b2.counterTarget(rogue, b2.focus).unit.kind, "skeleton");
  b2.vision.revealed.add(101);
  assert.equal(b2.counterTarget(rogue, b2.focus).unit.kind, "necromancer");
  console.log(
    "Two summons per caster, four per invasion, expiry, death cleanup, temporary records and visible Rogue flank passed",
  );
}
function control() {
  const g = encounter({ 69: "gargoyle", 70: "gargoyle" }),
    [k, r, p, m] = g.party,
    unit = g.guards.get(69);
  assert.equal(
    hit(g, k, unit),
    k.damage - Math.floor(k.damage * cfg.gargoyle.stone),
  );
  assert.equal(hit(g, m, unit), m.damage + cfg.gargoyle.magicBonus);
  g.tick(1700);
  assert.equal(g.skills.awakened, 2);
  for (const v of g.guards.values()) {
    hit(g, v, k);
    hit(g, v, k);
  }
  assert.equal(g.skills.openings, 2);
  assert.equal(g.skills.stuns, 1);
  assert.equal(g.tactics.trappedUntil, g.elapsed + cfg.gargoyle.stun);
  const b = encounter({ 69: "troll", 70: "lich", 71: "lich" });
  b.tick(2350);
  assert.equal(b.skills.curses, 1);
  assert.equal(b.lead.cursedUntil, 2350 + cfg.lich.duration);
  const lich = b.guards.get(70);
  const weak = hit(b, b.lead, lich);
  b.elapsed = b.lead.cursedUntil;
  assert.equal(hit(b, b.lead, lich) - weak, cfg.lich.penalty);
  assert.equal(hit(b, b.party[2], lich), b.party[2].damage + cfg.holy);
  const full = encounter({ 69: "troll", 70: "lich", 71: "lich" });
  full.tick(90000);
  const times = full.events
    .filter((e) => e.text.startsWith("Winter curse"))
    .map((e) => e.time);
  assert(times.length >= 2);
  for (let i = 1; i < times.length; i++)
    assert(times[i] - times[i - 1] >= cfg.lich.duration + cfg.lich.ward);
  const blocked = encounter({ 69: "troll", 70: "door", 71: "lich" });
  blocked.tick(3700);
  assert(!blocked.skills.curses);
  assert(!blocked.guards.get(71).attacks);
  console.log(
    "Stone resistance, magic vulnerability, one opening per statue, stun immunity, line of sight, curse radius, expiry and shared cooldown passed",
  );
}
function breath() {
  const b = encounter({ 87: "dragon" }),
    u = b.guards.get(87);
  const cone = b.cone(87, 85);
  assert(cone.includes(83) && !cone.includes(89) && !cone.includes(55));
  b.dungeon.entities[86] = "door";
  assert(!b.cone(87, 85).includes(83));
  delete b.dungeon.entities[86];
  const m = b.party[3];
  assert.equal(
    hit(b, m, u),
    m.damage - Math.floor(m.damage * cfg.dragon.resist),
  );
  assert.equal(hit(b, b.lead, u), b.lead.damage + cfg.dragon.combo);
  b.tick(7250);
  assert(u.windup);
  assert(!b.skills.breaths);
  b.tick(cfg.dragon.windup - 50);
  assert(!b.skills.breaths);
  b.tick(50);
  assert.equal(b.skills.breaths, 1);
  assert.equal(u.nextBreath, b.elapsed + cfg.dragon.recharge);
  b.tick(cfg.dragon.recharge - 50);
  assert(!u.windup);
  const dodge = encounter({ 87: "dragon" });
  dodge.tick(7250);
  const drag = dodge.guards.get(87);
  assert(drag.windup.seen);
  dodge.roster[0].personality.discipline = 100;
  dodge.roster[0].specialist = true;
  dodge.roster[0].personality.loyalty = 100;
  dodge.tick(cfg.dragon.windup - 50);
  const exit = dodge.route[dodge.index] - 32;
  dodge.dungeon.tiles[exit] = true;
  dodge.vision.visible.add(exit);
  dodge.dungeon.tiles[exit + 1] = false;
  dodge.fireBreath(drag, 87);
  assert(dodge.skills.evades > 0);
  assert(dodge.skills.screens > 0);
  console.log(
    "Directional cone, blocked sight, wind-up, fire resistance, coordinated damage, evasion, Knight cover and recharge passed",
  );
}
function mimic() {
  const b = encounter({ 69: "mimic" });
  assert.equal(a.qt(b.dungeon).bonus, 0);
  b.tick(1600);
  assert.equal(b.target, undefined);
  assert(!b.guards.get(69).attacks);
  b.tick(50);
  assert.equal(b.skills.bites, 1);
  assert.equal(b.guards.get(69).dealt, 11 + cfg.mimic.bonus);
  b.tick(900);
  assert.equal(b.guards.get(69).dealt, 11 + cfg.mimic.bonus + 11);
  assert.equal(b.tactics.gold, 0);
  const d = a.Ne(JSON.stringify(a.dungeonArt.gildedBait())),
    c = new a.Ct(d, a.qt(d).route);
  c.tick(120000);
  assert(c.tactics.gold > 0);
  assert(c.skills.bites > 0);
  const counts = { Greedy: 0, Cautious: 0, detected: 0 };
  for (let n = 0; n < 100; n++)
    for (const trait of ["Greedy", "Cautious", "detected"]) {
      const test = encounter({ 69: "mimic" });
      test.dungeon.seed = n;
      for (const [i, person] of test.roster.entries()) {
        person.trait = trait === "Cautious" ? trait : "Greedy";
        person.personality.greed = trait === "Cautious" ? 32 : 94;
        person.specialist = trait === "detected";
        person.veteran = person.specialist;
      }
      test.tick(1650);
      if (trait === "detected") {
        counts.detected += test.skills.detectedMimics;
        if (test.skills.detectedMimics) assert.equal(test.skills.bites, 0);
      } else counts[trait] += test.skills.bites;
    }
  assert(counts.Greedy > counts.Cautious);
  assert(counts.detected > 0 && counts.detected < 100);
  const all = a.Ne(JSON.stringify(a.dungeonArt.eliteEncounters(true)));
  assert(!a.qt(all).problem);
  assert.deepEqual(
    new Set(Object.values(all.entities)),
    new Set(a.Court.guards),
  );
  console.log(
    "Chest disguise, opening damage, melee, genuine gold, zero Mimic income and 13-species preset passed",
  );
  console.log(
    "100 paired seeds, openings without a specialist and detections with a veteran",
    counts,
  );
}
testPlacement();
summoning();
control();
breath();
mimic();

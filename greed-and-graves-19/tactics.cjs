// Test the actual editor, fixed-step encounters, saves and campaign ledger.
const assert = require("node:assert/strict");
const {
  boot,
  engine,
  start,
  build,
  plans,
  single,
  run,
} = require("./simulate.cjs");
const a = boot();
const encounter = (entities, orders = {}) => {
  const fixture = a.dungeonArt.hollowGuard();
  if (entities) Object.assign(fixture, { entities, orders });
  const d = a.Ne(JSON.stringify(fixture)),
    s = a.qt(d);
  assert.equal(s.problem, "");
  return new a.Ct(d, s.route, false, 1, false);
};
const member = (b, kind) => b.party.find((h) => h.kind === kind);
const profile = (b, kind) => b.roster[b.party.indexOf(member(b, kind))];
function strike(b, attacker, victim) {
  const old = victim.hp;
  attacker.cooldown = 0;
  b.strike(attacker, victim);
  return old - victim.hp;
}
function line() {
  const b = encounter(),
    d = b.dungeon,
    open = new Set();
  const ray = (from, to) => a.Court.shootable(d, from, to, open);
  assert(ray(55, 51));
  assert(ray(55, 52));
  assert(!ray(55, 50));
  d.entities[54] = "door";
  assert(!ray(55, 52));
  assert(!ray(55, 54));
  open.add(54);
  assert(ray(55, 52));
  d.tiles[54] = false;
  assert(!ray(55, 52));
  // A diagonal may not cut either solid side of a corner.
  d.tiles[30] = true;
  d.tiles[31] = true;
  assert(!ray(55, 30));
  d.tiles[54] = true;
  assert(ray(55, 30));
  d.tiles[31] = false;
  assert(!ray(55, 30));
  const corridor = encounter({
    53: "archer",
    54: "archer",
    55: "archer",
    56: "archer",
  });
  for (const u of corridor.guards.values()) u.cooldown = 0;
  corridor.tick(1150);
  assert.equal(corridor.skills.arrows, 0);
  corridor.tick(950);
  assert.equal(corridor.skills.arrows, 2);
  corridor.tick(5000);
  const shots = corridor.events.filter((x) =>
    x.text.startsWith("Goblin Archer →"),
  );
  assert(shots.length > 3);
  for (let i = 2; i < shots.length; i++)
    assert(shots[i].time - shots[i - 2].time >= 1000);
  const melee = encounter({ 53: "archer" });
  melee.tick(2250);
  const archer = melee.guards.get(53);
  assert(archer.melee);
  assert.equal(archer.dealt, 3);
  const loyal = encounter();
  loyal.tick(1800);
  assert(!loyal.vision.entity(55, false));
  loyal.tick(150);
  assert(loyal.vision.entity(55, false));
  assert.equal(loyal.skills.intercepts, 1);
  assert.equal(loyal.guards.get(55).dealt, 8);
  const exposed = encounter();
  profile(exposed, "knight").trained = false;
  exposed.tick(1950);
  assert.equal(exposed.skills.intercepts, 0);
  assert.equal(exposed.lastVictim.get(exposed.guards.get(55)).kind, "mage");
  const blocked = encounter({ 53: "goblin", 54: "door", 55: "archer" });
  blocked.tick(2700);
  assert.equal(blocked.skills.arrows, 0);
  console.log(
    "Sight, corner, closed/open door, ally, sanctuary, volley cap, melee penalty, ambush and Knight cover passed",
  );
}
function counters() {
  for (const [job, kind] of [
    ["priest", "wraith"],
    ["mage", "troll"],
  ]) {
    const b = encounter({ 53: "goblin", 55: kind }, { 55: "ambush" });
    b.tick(1800);
    const h = member(b, job),
      p = profile(b, job);
    const pick = () => b.counterTarget(h, b.focus).unit.kind;
    p.specialist = true;
    assert.equal(pick(), "goblin");
    b.vision.revealed.add(55);
    assert.equal(pick(), kind);
    p.trained = false;
    assert.equal(pick(), "goblin");
    p.trained = true;
    p.specialist = false;
    p.personality.discipline = 30;
    assert.equal(pick(), "goblin");
    p.personality.discipline = 80;
    assert.equal(pick(), kind);
    b.vision.visible.delete(55);
    assert.equal(pick(), "goblin");
  }
  const b = encounter(),
    k = member(b, "knight"),
    p = member(b, "priest"),
    m = member(b, "mage");
  const v = b.guards.get(59),
    t = b.guards.get(64);
  assert.equal(strike(b, k, v), k.damage - Math.floor(k.damage * 0.4));
  assert.equal(strike(b, m, v), m.damage);
  assert.equal(strike(b, p, v), p.damage + 8);
  b.skills.hits = 2;
  assert.equal(strike(b, v, k), v.damage);
  assert.equal(b.skills.blocks, 0);
  assert.equal(strike(b, t, k), t.damage - 3);
  t.hp = 40;
  const heal = (ms) => {
    for (let i = 0; i < ms; i += 50) {
      b.regenerate(t);
      b.elapsed += 50;
    }
  };
  heal(950);
  assert.equal(t.hp, 40);
  heal(50);
  assert.equal(t.hp, 45);
  strike(b, m, t);
  const hp = t.hp;
  heal(3000);
  assert.equal(t.hp, hp);
  heal(1000);
  assert.equal(t.hp, hp + 5);
  heal(60000);
  assert.equal(t.healed, 35);
  assert.equal(t.hp, hp + 30);
  t.hp = 0;
  heal(5000);
  assert.equal(t.hp, 0);
  const live = encounter();
  live.tick(90000);
  assert(live.done && !live.invalid);
  for (const key of [
    "arrows",
    "intercepts",
    "holy",
    "resisted",
    "suppressed",
    "regenerated",
  ])
    assert(live.skills[key] > 0);
  console.log(
    "Knowledge, personality, rank, physical resistance, armour bypass, holy weakness, regeneration cap and fire suppression passed",
  );
}
function editor() {
  const price = { archer: 22, wraith: 32, troll: 43 },
    capacity = { archer: 1, wraith: 2, troll: 3 };
  for (const [kind, wave] of [
    ["archer", 3],
    ["wraith", 5],
    ["troll", 8],
  ]) {
    const api = boot(),
      early = single(api, wave - 1, 42);
    build(api, early, "");
    assert.match(api.Ie(early.dungeon, 101, kind), /renown/i);
    const e = single(api, wave, 42);
    build(api, e, "");
    const d = e.dungeon;
    assert(api.Ie(d, 100, kind));
    assert(api.Ie(d, d.entry, kind));
    assert(api.Ie(d, 41, kind));
    assert.equal(api.Ie(d, 101, kind), "");
    assert(api.Ie(d, 101, kind));
    assert.equal(api.qt(d).remaining, d.base - price[kind]);
    assert.equal(api.qt(d).usedCapacity, capacity[kind]);
    assert.equal(api.Ie(d, 101, "patrol"), "");
    const record = { ...d.monsters[101] };
    assert.equal(api.Ie(d, 121, "move", 101), "");
    assert.deepEqual(d.monsters[121], record);
    assert.equal(d.orders[121], "patrol");
    assert(!d.entities[101]);
    api.Rs(e, d);
    const next = boot(api.storage),
      resumed = next.Sn("campaign");
    next.Court.prepare(resumed, false);
    assert.deepEqual(resumed.dungeon.monsters, d.monsters);
    assert.deepEqual(resumed.dungeon.orders, d.orders);
    assert.equal(api.Ie(d, 121, "remove"), "");
    assert(!d.monsters[121]);
    assert(!d.orders[121]);
    assert.equal(api.qt(d).remaining, d.base);
    d.capacity = capacity[kind];
    api.Ie(d, 101, kind);
    assert.match(api.Ie(d, 121, kind), /capacity/);
    d.capacity = 20;
    d.base = 500;
    for (let i = 1; i <= 4; i++)
      assert.equal(api.Ie(d, 101 + 20 * i, kind), "");
    assert.equal(api.qt(d).remaining, 500 - 5 * price[kind] - 15);
    assert.equal(api.Court.extra(kind, 3), 5);
    assert.equal(api.Court.extra(kind, 4), 10);
    e.reign.training[kind] = 2;
    api.Court.bind(e, d);
    const trained = api.Court.trained(d, record);
    assert.equal(trained.level, 5);
    assert.notEqual(trained.rank, record.rank);
  }
  const guard = encounter(
    { 54: "troll", 56: "wraith", 58: "archer" },
    { 54: "patrol", 56: "patrol", 58: "patrol" },
  );
  guard.tick(1500);
  const moves = (name) =>
    guard.events.filter((e) => e.text === name + " · patrol").length;
  assert(moves("Troll") < moves("Wraith") && moves("Troll") >= 1);
  for (const e of guard.events.filter((e) => e.text.endsWith(" · patrol")))
    assert(guard.dungeon.tiles[e.tile]);
  console.log(
    "Renown gates, costs, repeat fees, capacity, placement, movement, orders, reload, removal and promotions passed",
  );
}
function upgrade(version) {
  const old = engine(__dirname + "/../greed-and-graves-" + version + "/index.html")(),
    e = start(old, 42);
  for (let n = 1; n <= 15; n++) {
    build(old, e, plans.pockets);
    assert(run(old, e, true).core.hp);
    const copy = { ...old.storage },
      fresh = boot(copy),
      m = fresh.Sn("campaign");
    fresh.Court.prepare(m, false);
    for (const k of ["wave", "finished", "wins", "reign", "merits"])
      assert.deepEqual(m[k], e[k]);
    for (const k of ["entities", "tiles", "orders", "monsters", "seed"])
      assert.deepEqual(m.dungeon[k], e.dungeon[k]);
    assert(
      m.dungeon.base >= e.dungeon.base &&
        m.dungeon.capacity >= e.dungeon.capacity,
    );
    assert.equal(fresh.Court.master().xp, old.Court.master().xp);
    fresh.Rs(m, m.dungeon);
    const next = boot(fresh.storage),
      r = next.Sn("campaign");
    next.Court.prepare(r, false);
    assert.deepEqual(structuredClone(r), structuredClone(m));
    for (const k in copy) assert.equal(next.storage[k], copy[k]);
  }
  console.log(
    "Phase " + version + " checkpoints 1–15 migrated, reloaded and kept source keys unchanged",
  );
}
line();
counters();
editor();
upgrade("17c");
upgrade("18");
function artCheck() {
  const images = (file) =>
    new Set(
      [
        ...require("node:fs")
          .readFileSync(__dirname + "/" + file, "utf8")
          .matchAll(/data:image\/[^;,]+;base64,([a-zA-Z0-9+/=]+)/g),
      ].map((m) =>
        require("node:crypto").createHash("sha256").update(m[1]).digest("hex"),
      ),
    );
  const legacy = images("../greed-and-graves-17c/index.html"),
    current = images("index.html");
  assert(legacy.size > 0);
  for (const hash of legacy) assert(current.has(hash));
  assert.equal(current.size, legacy.size);
  console.log(
    legacy.size,
    "original inline images unchanged",
  );
}
artCheck();

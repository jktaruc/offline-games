// Exercise the shipped game directly. Skip Phaser and DOM components, preserve
// Phase 16 fog exploration, fixed-step clock, validation, scoring and settlement.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
function engine(file) {
  const html = fs.readFileSync(file, "utf8");
  const [court, art, game] = [
    ...html.matchAll(/<script>([\s\S]*?)<\/script>/g),
  ].map((m) => m[1]);
  function part(start, end) {
    if (file.includes("graves-16/")) {
      start = start.replace(/ = /g, "=");
      end = end.replace(/ = /g, "=");
    }
    const i = game.indexOf(start),
      j = game.indexOf(end, i);
    assert(i >= 0 && j > i, start);
    return game.slice(i, j);
  }
  return function boot(data = {}) {
    const storage = { ...data };
    Object.defineProperties(storage, {
      getItem: { value: (k) => storage[k] ?? null },
      setItem: { value: (k, v) => (storage[k] = String(v)) },
      removeItem: { value: (k) => delete storage[k] },
    });
    return new Function(
      "localStorage",
      [
        court,
        art.slice(0, art.lastIndexOf(";Court.migrate()")),
        part("var vt = {", "var be = Ys("),
        part("var Jt = [", "var Pn = "),
        part("function Xi(", "function wn("),
        part("function Er(", "var Wi = Ys("),
        "Court.migrate();return {Ne,dungeonArt,Court,Ct,Me,Rs,Sn,Yt,ei,zi,xn,qt,Ce,Ie,Xi,at,Be,storage:localStorage};",
      ].join("\n"),
    )(storage);
  };
}
const boot = engine(__dirname + "/index.html");
function start(api, seed) {
  const e = api.Me("campaign", "2026-01-01", seed);
  api.Court.prepare(e, true, api.Yt);
  return e;
}
function run(api, e, commit = false) {
  const d = e.dungeon,
    state = api.qt(d);
  assert(!state.problem, state.problem);
  const battle = new api.Ct(
    d,
    state.route,
    false,
    api.ei(e),
    true,
    0,
    api.zi(e),
  );
  battle.tick(300000);
  assert(battle.done && !battle.invalid);
  if (commit) {
    e.dungeon = api.Ce(d);
    api.Court.settle(
      e,
      !!battle.core.hp,
      api.Xi(battle, d).score,
      battle,
      state,
      api.xn,
      api.Yt,
    );
    api.Rs(e, e.dungeon);
  }
  return battle;
}
module.exports = { boot, start, run, engine };
const plans = {
  pockets: "s s d wggk f d wpko f d wogp f s d f k",
  phalanx: "sggk d spko d sgpo d wkkg f f f s d",
  foundry: "s s d w f w f w f d d f gkg d f kpo s d",
  bastion: "s s s wggp f wkkg f wppk f d d d d f o",
  reserve: "d d d s s s f f f f w f w f o kgp k g",
  pincer: "sgk d d wpk o sgk d wog k d wpo o s f f f d",
  huntsmen: "d s wgk f d s wgp f d s wko f d kpo f o",
  bulwark: "gkg kpk opo gmg ooo ggg kkk s s s d d d",
  crucible: "w f w f w f w f w f s s s d d d d s d f",
  miasma: "s s d d d d s s s d d d f f f f w f w f",
  gauntlet: "s d s d d w f w f w f s d f s d f d s f",
  line: "k g k g p o k g p o m p o g k g k",
  ambush: "s d gkg d w f gpk s d kok w f opo s d f",
  venom: "s s d pgk d pgk d pok d opo f f f s d",
  siege: "d s d s s w f okg d w f mok d w f ppo s d f k g",
  furnace: "s s d w f w f w f d d s kgg kpg f d kpo",
  sentries: "s s d wggk f a d wpko f a s d wogp f d s d g",
  veil: "s d s wvgk f d wpgk f d wovg f d s f d",
  keep: "s s d wtgk f d wpkg f d wogk f d s f d",
  legion: "s s d wggk f a d wvgp f d wtkg f d s d f",
  bows: "a a a a a a a a a a",
  spirits: "v v v v v v v v v",
  trolls: "t t t t t t t",
  volley: "s gk a d wog a f kpg a s d f ppk d a f d",
  hex: "s s d wvg a f d wvp f d s vog a d w f d",
  anvil: "s gk a wtk f d w f d wtg a f s d s vgk",
  hollow: "gk a d v w t f p a d wvg f d s s d s",
  honour: "gka v t kpa v ogg t m s s d f d",
  bait: "s s d wggk b f d wpko f d wogp f s d f k",
  vault: "s s d wbgk f d wggk i f d wqgp f s d f k",
  crypt: "s s d wggk n f d wpko f d wogp f s d f k",
  stone: "s s d wqgk f d wpko f d wogp f s d f k",
  winter: "s s d wggk i f d wpko f d wogp f s d f k",
  lair: "s s d wggk f d z wpko f d wogp f s d f k",
  council: "s s d wqgk n f i d wggk f d wpko s f d",
  coven: "s s d wggk i f n d wpgk f d wogp f s d f k",
  statues: "q q q q q",
  summoners: "n n n n n n",
  phylactery: "i i i i i",
  solitary: "z",
  crown: "s d wqgk f d z i s wgp f d",
  tomb: "s s d wggk f n d z wggk f s d",
};
const tokens = {
  b: "mimic",
  n: "necromancer",
  q: "gargoyle",
  i: "lich",
  z: "dragon",
  a: "archer",
  v: "wraith",
  t: "troll",
  s: "spikes",
  d: "darts",
  w: "web",
  f: "fire",
  g: "goblin",
  k: "skeleton",
  o: "orc",
  p: "spider",
  m: "minotaur",
};
// A post is centre, left, right, then forward. Editor rejects locked or unaffordable pieces.
function build(api, e, plan) {
  const d = e.dungeon;
  for (const i of Object.keys(d.entities)) api.Ie(d, +i, "remove");
  for (let i = 1; i <= 18; i++) {
    d.tiles[20 * i + 1] = true;
    d.tiles[360 + i] = true;
  }
  let pos = 4;
  for (const group of plan.split(" ")) {
    if (pos > 32) break;
    if (pos === 17 && group.length > 1) pos++;
    const at = pos < 17 ? 21 + pos * 20 : 361 + pos - 17,
      delta = pos < 17 ? 1 : 20;
    if (group === "z") {
      // A parallel side lane keeps the entrance connected even with four reserved tiles.
      for (let y = -1; y <= 2; y++)
        for (let x = 0; x <= 2; x++) api.Ie(d, at + 20 * y + x, "floor");
      api.Ie(d, at + 1, "dragon");
      pos += 3;
      continue;
    }
    for (const [j, key] of [...group].entries()) {
      const tile = at + [0, -delta, delta, pos < 17 ? 20 : 1][j];
      if (!d.tiles[tile]) api.Ie(d, tile, "floor");
      api.Ie(d, tile, tokens[key]);
    }
    pos += group.length > 1 ? 3 : 1;
  }
}
function single(api, n, seed) {
  const e = start(api, seed);
  e.wave = n;
  e.reign.cleared = Array(n - 1).fill(2);
  api.Court.prepare(e, false);
  return e;
}
Object.assign(module.exports, { plans, build, single });

function reload(api, e) {
  api.Rs(e, e.dungeon);
  const next = boot(api.storage),
    restored = next.Sn("campaign");
  next.Court.prepare(restored, false);
  assert.deepEqual(
    JSON.parse(JSON.stringify(restored)),
    JSON.parse(JSON.stringify(e)),
  );
  return [next, restored];
}
function migration() {
  const old = engine(__dirname + "/../greed-and-graves-16/index.html")();
  let e = start(old, 42);
  for (let n = 1; n <= 6; n++) {
    old.Court.bind(e, e.dungeon);
    build(old, e, plans.pockets);
    assert(run(old, e, true).core.hp);
    const copy = { ...old.storage },
      a = boot(copy),
      m = a.Sn("campaign");
    a.Court.prepare(m, false);
    assert.equal(m.wave, n + 1);
    assert.equal(m.finished, false);
    assert.deepEqual(m.reign.training, e.reign.training);
    assert.deepEqual(m.dungeon.entities, e.dungeon.entities);
    assert.deepEqual(m.reign.cleared, e.reign.cleared);
    assert.equal(a.Court.master().xp, old.Court.master().xp);
    assert.equal(a.Court.master().best.length, a.Court.waves.length);
    for (const id of Object.keys(old.Court.locks)) {
      if (old.Court.locks[id] <= old.Court.master().xp)
        assert(!a.Court.locked(m.dungeon, id));
    }
    const [next, resumed] = reload(a, m);
    for (const [key, value] of Object.entries(copy))
      assert.equal(next.storage[key], value);
    if (n === 6) {
      assert(e.finished);
      build(next, resumed, plans.pockets);
      assert(run(next, resumed, true).core.hp);
      assert.equal(resumed.wave, 8);
    }
  }
  console.log(
    "Phase 16 migration passed for all six clear states, including completed to wave 7",
  );
}
function retry() {
  let a = boot(),
    e = start(a, 91);
  a.Court.starter(e.dungeon, a.Ie);
  assert(run(a, e, true).core.hp);
  assert.equal(e.reign.bonus, 5);
  const xp = a.Court.master().xp,
    base = e.dungeon.base,
    training = { ...e.reign.training };
  build(a, e, "");
  const original = run(a, e, true);
  assert(!original.core.hp);
  [a, e] = reload(a, e);
  const second = run(a, e, true);
  assert.deepEqual(original.events, second.events);
  assert.deepEqual(original.roster, second.roster);
  assert.equal(e.losses, 2);
  assert.equal(e.wave, 2);
  assert.equal(e.dungeon.base, base);
  assert.equal(a.Court.master().xp, xp);
  assert.deepEqual(e.reign.training, training);
  build(a, e, plans.pockets);
  const won = run(a, e, true);
  assert(won.core.hp);
  const before = JSON.stringify(e);
  a.Court.settle(e, true, 99999, won, a.qt(won.dungeon), a.xn, a.Yt);
  assert.equal(before, JSON.stringify(e));
  const past = a.Court.master().xp;
  e = start(a, 91);
  a.Court.starter(e.dungeon, a.Ie);
  run(a, e, true);
  assert.equal(a.Court.master().xp, past);
  assert.equal(e.dungeon.base, base);
  assert.equal(a.Court.results.get(won).bonus, 5);
  console.log(
    "Retry, replay determinism, duplicate settlement, new campaign and credit cap passed",
  );
}
function complete(name) {
  let a = boot(),
    e = start(a, 42),
    rallies = 0;
  const count = a.Court.waves.length;
  for (let n = 1; n <= count; n++) {
    assert.equal(e.wave, n);
    assert(!e.finished);
    const w = a.Court.waves[n - 1];
    assert.equal(e.dungeon.base, w.credits + e.reign.bonus);
    assert.equal(e.dungeon.capacity, w.capacity);
    let plan = name;
    if (name === "perfect")
      plan = { 4: "foundry", 6: "phalanx", 15: "phalanx" }[n] || "pockets";
    build(a, e, plans[plan]);
    if (name === "perfect" && n === 3)
      for (const id of Object.keys(e.dungeon.entities).reverse()) {
        if (a.qt(e.dungeon).remaining >= 10) break;
        a.Ie(e.dungeon, +id, "remove");
      }
    if (name === "perfect" && n === 5) assert(!a.Ie(e.dungeon, 41, "common"));
    const layout = a.Ce(e.dungeon);
    const scout = a.Yt(layout, 0, a.ei(e), a.zi(e)),
      b = run(a, e, true);
    assert.deepEqual(scout.roster, b.roster);
    if (name === "pockets" && [12, 15].includes(n))
      assert.equal(
        b.events.filter((event) => event.text.includes("Unbinding ring"))
          .length,
        1,
      );
    assert(b.core.hp, name + " failed wave " + n);
    assert.equal(e.reign.cleared.length, n);
    if (name === "perfect")
      assert.equal(e.reign.cleared.at(-1), 3, "Objective " + n);
    assert.deepEqual(e.dungeon.tiles, layout.tiles);
    assert.deepEqual(e.dungeon.entities, layout.entities);
    assert.deepEqual(e.dungeon.orders, layout.orders);
    if (b.rallied) rallies++;
    [a, e] = reload(a, e);
  }
  assert(e.finished);
  assert.equal(e.wins, count);
  assert.equal(e.reign.bonus, 0);
  assert.equal(rallies, 1);
  assert.equal(
    a.Court.master().xp,
    e.reign.cleared.reduce((x, y) => x + y, 0),
  );
  console.log(
    name,
    "cleared",
    e.wins,
    "waves with",
    a.Court.master().xp,
    "renown and reload after every wave",
  );
}
function matrix() {
  const keys = Object.keys(plans),
    seeds = 20;
  const a = boot(),
    rows = [];
  // Swap only balance values in the isolated copy. Nothing is written to a live save.
  const preliminary = process.argv.includes("--preliminary");
  const file = __dirname + (preliminary ? "/preliminary.csv" : "/results.csv");
  if (preliminary) {
    const old = engine(__dirname + "/../greed-and-graves-17b/index.html")();
    for (const [i, w] of a.Court.waves.entries()) {
      const { credits, capacity } = old.Court.waves[i];
      Object.assign(w, { credits, capacity });
    }
    for (const [id, cost] of Object.entries({
      necromancer: 55,
      gargoyle: 75,
      lich: 90,
      dragon: 140,
    })) {
      a.Court.recruits[id].cost = cost;
      a.at[id].credits = -cost;
    }
    Object.assign(a.Court.recruits.dragon.combat, { health: 248, damage: 24 });
    Object.assign(a.Court.recruits.necromancer.combat, {
      health: 52,
      damage: 9,
    });
    Object.assign(a.Court.eliteRules.dragon, { fire: 26, spread: 0.72 });
    a.Court.eliteRules.necromancer.spent = false;
    console.log("Using preliminary prices and Phase 17B budgets");
  }
  for (let n = 1; n <= a.Court.waves.length; n++) {
    const held = keys.map(() => 0);
    let minimum = Infinity;
    for (let i = 0; i < seeds; i++) {
      const seed = Math.imul(i + 1, 2654435761) >>> 0,
        e = single(a, n, seed);
      let viable = new Set();
      for (const [index, key] of keys.entries()) {
        const x = structuredClone(e);
        a.Court.bind(x, x.dungeon);
        build(a, x, plans[key]);
        const battle = run(a, x);
        if (battle.core.hp) {
          held[index]++;
          viable.add(JSON.stringify(x.dungeon.entities));
        }
      }
      minimum = Math.min(minimum, viable.size);
    }
    assert(minimum >= 2, "Not enough distinct winning layouts on " + n);
    const rate = held.reduce((x, y) => x + y, 0) / (keys.length * seeds);
    console.log(
      n,
      Math.round(rate * 100) + "%",
      minimum,
      "distinct winning layouts or more",
    );
    rows.push([n, ...held, minimum]);
  }
  const data =
    [["wave", ...keys, "minimumDistinct"], ...rows]
      .map((x) => x.join(","))
      .join("\n") + "\n";
  if (process.argv.includes("--record")) fs.writeFileSync(file, data);
  else assert.equal(data, fs.readFileSync(file, "utf8"));
  console.log(
    keys.length * seeds * rows.length,
    "isolated deterministic battles passed",
  );
}
if (require.main === module) {
  const a = boot();
  assert.equal(a.Court.waves.length, 15);
  assert.equal(a.Court.chapters.length, 5);
  assert.equal(a.Court.roster.length, 13);
  assert.equal(a.Court.guards.length, 13);
  for (const m of a.Court.roster) assert.equal(!!a.at[m.id]?.combat, m.enabled);
  for (const mode of ["classic", "sandbox", "endless", "rogue", "daily"]) {
    const e = a.Me(mode, "2026-01-01", 42);
    a.Court.prepare(e, true);
    assert(!e.reign);
    assert(!a.Court.rules(e.dungeon));
  }
  migration();
  retry();
  for (const name of [
    "pockets",
    "phalanx",
    "bastion",
    "huntsmen",
    "perfect",
    "sentries",
    "keep",
    "veil",
    "legion",
    "hex",
    "bait",
    "crypt",
    "stone",
    "winter",
    "lair",
    "council",
    "crown",
    "tomb",
    "coven",
  ])
    complete(name);
  matrix();
}

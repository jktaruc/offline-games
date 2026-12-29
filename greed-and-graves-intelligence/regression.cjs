// End-to-end mechanics in the shipped fixed-step engine. Assertions use
// actual damage, counters and triggered tiles rather than sprite visibility.
const assert = require("node:assert/strict");
const { boot, engine, build, run, single, plans } = require("./simulate.cjs");
const a = boot();
function showcase() {
  const ids = new Set(),
    effects = new Set();
  for (const { id, title, dungeon: d } of a.showcaseCases()) {
    const q = a.qt(d);
    assert(!q.problem, q.problem);
    const b = new a.Ct(d, q.route),
      impacts = new Set();
    while (!b.done && b.elapsed < 60000) {
      b.tick(50);
      for (const u of [...b.party, ...b.homes.keys()])
        for (const impact of u.impacts) impacts.add(impact.kind);
    }
    assert(b.done && !b.invalid);
    const u = [...b.homes.keys()].find((guard) => guard.kind === id);
    if (u) {
      assert(u.attacks >= 2 && u.dealt > 0, title);
      ids.add(id);
    }
    for (const tile of b.tactics.triggers.keys()) effects.add(d.entities[tile]);
    const test = {
      goblin: b.bracedHits > 0 && impacts.has("Pack strike"),
      skeleton: impacts.has("Armour"),
      spider: b.tactics.damage.spider > 0,
      archer:
        b.skills.arrows >= 2 &&
        b.events.some((e) => /Ambush shot|pack volley/.test(e.text)),
      orc: impacts.has("Rage"),
      minotaur: impacts.has("Crush"),
      wraith: b.skills.resisted && impacts.has("Spectral touch"),
      mimic: b.skills.bites === 1 && b.tactics.gold === 0,
      troll: d.seed === 1 ? b.skills.regenerated > 0 : b.skills.suppressed > 0,
      necromancer:
        b.skills.summons && [...b.guards.values()].every((x) => !x.summoned),
      gargoyle: b.skills.stuns === 1 && b.skills.awakened === 1,
      lich: b.skills.curses > 0 && b.skills.weakened > 0,
      dragon: b.skills.burn > 0 && b.skills.breaths === b.skills.warnings,
      traps:
        b.tactics.ignited &&
        b.tactics.damage.fire &&
        b.tactics.damage.spikes &&
        b.tactics.damage.darts,
      treasure: b.tactics.gold === 35 && b.tactics.healing > 0,
      gear: b.tactics.bonus === 19,
    };
    assert(test[id], title);
    console.log(
      title,
      "passed",
      u
        ? u.attacks + " attacks"
        : "triggered " +
            [...b.tactics.triggers.keys()].map((k) => d.entities[k]).join(", "),
    );
  }
  assert.deepEqual(ids, new Set(a.Court.guards));
  assert.deepEqual(
    effects,
    new Set(Object.keys(a.at).filter((id) => !a.at[id].combat)),
  );
  assert.equal(a.Court.master().xp, 0);
  const prior = engine(__dirname + "/../greed-and-graves-17c/index.html")();
  for (const [key, arg] of [
    ["eliteEncounters", true],
    ["eliteEncounters", false],
    ["gildedBait", false],
  ]) {
    const d = a.dungeonArt[key](arg);
    assert.deepEqual(d, prior.dungeonArt[key](arg));
    const layout = a.Ne(JSON.stringify(d)),
      q = a.qt(layout);
    assert(!q.problem);
    const b = new a.Ct(layout, q.route);
    b.tick(120000);
    assert(b.done && !b.invalid);
  }
  console.log(
    "All Encounters, Elite Encounters and Gilded Bait match Phase 17C layouts and resolve in combat",
  );
}
function modes() {
  for (const kind of ["classic", "sandbox", "daily", "endless", "rogue"]) {
    const api = boot();
    let state = api.Me(kind, undefined, 42);
    let initial = state.dungeon.seed;
    if (kind === "daily")
      assert.equal(api.Me(kind, undefined, 83).dungeon.seed, initial);
    if (kind === "sandbox") assert.equal(state.dungeon.base, 99999);
    for (
      let i = 1;
      i <= (kind === "rogue" ? 5 : kind === "endless" ? 4 : 2);
      i++
    ) {
      build(api, state, plans.pockets);
      const d = state.dungeon,
        q = api.qt(d);
      assert(!q.problem, q.problem);
      const b = new api.Ct(
        d,
        q.route,
        false,
        api.ei(state),
        api.ne(state),
        0,
        api.zi(state),
      );
      b.tick(180000);
      assert(b.done && !b.invalid);
      const base = d.base;
      if (api.ne(state)) {
        api.xn(state, !!b.core.hp, api.Xi(b, d).score, b);
        api.Rs(state, d);
        state = boot(api.storage).Sn(kind);
        assert.equal(state.wins + state.losses, i);
        if (kind === "daily") {
          assert.equal(state.wave, 1);
          assert.equal(state.dungeon.seed, initial);
        } else if (!b.core.hp || (kind === "rogue" && i === 5)) {
          assert(state.finished);
          break;
        } else if (kind === "rogue") {
          assert(state.boon);
          api.yn(state, "base");
          assert.equal(state.dungeon.base, base + 20);
          api.yn(state, "base");
          assert.equal(state.dungeon.base, base + 20);
        } else assert.equal(state.dungeon.base, base + 5);
      } else assert.equal(state.best, 0);
    }
    assert.equal(api.Court.master().xp, 0);
    console.log(
      kind,
      "passed",
      state.wins,
      "scored wins",
      state.losses,
      "losses",
    );
  }
}
function rules() {
  const e = single(a, 15, 42),
    d = e.dungeon;
  build(a, e, "");
  assert.match(a.Ie(d, 141, "wall"), /route/);
  for (const i of [122, 142, 162]) assert.equal(a.Ie(d, i, "floor"), "");
  assert.equal(a.Ie(d, 141, "wall"), "");
  assert(!a.qt(d).problem);
  d.allowance = a.qt(d).used;
  assert.match(a.Ie(d, 144, "floor"), /limit/);
  assert.equal(a.Ie(d, 341, "dragon").length > 0, true);
  const test = single(a, 15, 42);
  build(a, test, "");
  const t = test.dungeon;
  for (const [tile, id] of [
    [41, "legend"],
    [61, "rare"],
    [81, "common"],
    [101, "common"],
    [121, "lich"],
    [141, "troll"],
    [161, "minotaur"],
    [181, "gargoyle"],
    [201, "orc"],
    [221, "wraith"],
  ]) {
    assert.equal(a.Ie(t, tile, id), "");
  }
  const q = a.qt(t);
  assert.equal(q.bonus, Math.floor(t.base * 0.35));
  assert.match(a.Ie(t, 241, "legend"), /limit/);
  for (let n = 0; n < 20; n++) {
    assert.equal(a.Ie(t, 41, "remove"), "");
    assert.equal(a.Ie(t, 41, "legend"), "");
    assert.equal(a.qt(t).remaining, q.remaining);
  }
  assert.equal(a.Ie(t, 41, "secret"), "");
  assert(a.qt(t).bonus < q.bonus);
  for (const n of [2, 7, 15]) {
    const fresh = boot(),
      runState = single(fresh, n, 1);
    build(fresh, runState, "s s s s");
    const b = run(fresh, runState);
    assert.equal(
      b.tactics.adapted,
      n === 2 ? 0 : Math.max(0, b.tactics.triggers.size - 2),
    );
    if (n === 7) assert(b.tactics.adapted > 0);
  }
  console.log(
    "Only-route wall, legal bypass, floor cap, reward limits, repeated refunds, secret funding and veteran trap recognition passed",
  );
}
showcase();
modes();
rules();
// Reproduce the Wave 15 side-step regression. A party member may only
// dodge into a visible, vacant cell and may never share another dodge.
for (const plan of ["solitary", "lair", "tomb", "crown"]) {
  const api = boot(),
    e = single(api, 15, 2654435761);
  build(api, e, plans[plan]);
  const d = e.dungeon,
    b = new api.Ct(d, api.qt(d).route, false, api.ei(e), true);
  let casts = 0;
  while (!b.done && b.elapsed < 120000) {
    const prior = b.skills.breaths;
    const occupied = new Set(b.formation().map((p) => p.cell));
    b.tick(50);
    if (prior === b.skills.breaths) continue;
    casts++;
    for (const hero of b.party)
      if (hero.dodgeAt === b.elapsed) {
        assert(!occupied.has(hero.dodgeTile));
        occupied.add(hero.dodgeTile);
      }
  }
  assert(casts > 0 && b.done && !b.invalid);
  if (plan === "lair") assert(b.skills.burn > 0 && b.skills.screens > 0);
  if (plan === "solitary") assert(b.skills.evades > 0 && !b.core.hp);
}
console.log(
  "Dragon evasion uses distinct, vacant landing tiles. Knight cover and the lone Dragon counter passed.",
);

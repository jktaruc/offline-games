const { test } = require("node:test");
const assert = require("node:assert/strict");
const { LivingWorld, forageSites, foodTypes } = require("../simulation.js");
const { cockatoo, fox } = require("../species.js");
function start(species) {
  const w = new LivingWorld();
  w.visit(w.select(species));
  return w;
}
function tick(w, n, rest = false, powered = false) {
  for (let i = 0; i < n; i++) w.step(rest, powered);
}
test("contact, diet, portions and renewal", () => {
  const w = start(cockatoo);
  assert.equal(w.time, "07:00");
  assert.equal(w.feed(3), null);
  assert.match(w.feed(0), /Seed/);
  assert.equal(w.feed(0), null);
  w.visit(1);
  assert.equal(w.feed(1), null);
  w.visit(0);
  tick(w, foodTypes.seed.renewal - 1, true);
  assert.equal(w.feed(0), null);
  w.step(true, false);
  assert.match(w.feed(0), /Seed/);
  assert.equal(w.animal.meals, 2);
  assert.equal(w.animal.food, 100);
  assert.equal(new Set(forageSites.map((s) => s.id)).size, forageSites.length);
});
test("needs depend on flight and activity, recovery stays available at zero", () => {
  for (const profile of [cockatoo, fox]) {
    const a = start(profile),
      b = start(profile);
    tick(a, 100, false, true);
    tick(b, 100);
    for (const need of ["food", "water", "energy"]) assert.ok(a.animal[need] < b.animal[need]);
    tick(a, 1300, false, true);
    for (const key of ["food", "water", "energy"]) assert.equal(a.animal[key], 0);
    a.drink();
    assert.equal(a.animal.water, 100);
    a.step(true, false);
    assert.ok(a.animal.energy > 0);
    a.sleep();
    assert.equal(a.animal.energy, 100);
  }
});
test("sleep skips inactive hours, diet changes with the shared light", () => {
  const w = start(fox);
  assert.equal(w.light, "dusk");
  const nectar = forageSites.find((s) => s.kind === "nectar");
  assert.ok(w.available(nectar));
  tick(w, 120, true);
  assert.equal(w.light, "night");
  tick(w, 600, true);
  assert.equal(w.active, false);
  assert.equal(w.available(nectar), false);
  w.sleep();
  assert.equal(w.time, "18:00");
  assert.ok(w.available(nectar));
  w.select(cockatoo);
  w.sleep();
  assert.equal(w.time, "07:30");
  tick(w, 630, true);
  assert.equal(w.active, false);
  w.sleep();
  assert.equal(w.time, "06:00");
});
test("save keeps the shared clock, cooldowns and independent branches, pollen and meals", () => {
  const a = start(fox);
  a.feed(1);
  tick(a, 180, true);
  a.feed(1);
  assert.equal(a.animal.pollinated, 0);
  const b = new LivingWorld(JSON.parse(JSON.stringify(a.snapshot())));
  assert.equal(b.select(fox), 1);
  assert.equal(b.feed(1), null);
  b.visit(7);
  b.feed(7);
  assert.equal(b.animal.pollinated, 1);
  const frozen = JSON.stringify(b.animal);
  b.select(cockatoo);
  b.visit(3);
  b.feed(3);
  tick(b, 23);
  assert.equal(b.animal.meals, 1);
  const now = b.time;
  assert.equal(b.select(fox), 7);
  assert.equal(b.time, now);
  assert.equal(JSON.stringify(b.animal), frozen);
  assert.equal(b.select(cockatoo), 3);
});
test("invalid stored needs and branch numbers fall back safely", () => {
  const w = new LivingWorld({
    minutes: -99,
    slots: { fox: { energy: -1, water: 900, branch: 24, pollen: 2, seen: [null, 2, -3, 2, 30] } },
  });
  assert.equal(w.select(fox), 1);
  assert.equal(w.animal.water, 72);
  assert.equal(w.animal.energy, 87);
  assert.equal(w.animal.pollen, null);
  assert.deepEqual(w.animal.seen, [2]);
});

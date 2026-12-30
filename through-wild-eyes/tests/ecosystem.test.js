const test = require("node:test");
const assert = require("node:assert/strict");
const { dailyActivity, visitorLoop } = require("../ecosystem.js");
const { LivingWorld, forageSites, foodTypes } = require("../simulation.js");
const profiles = require("../species.js");
const { roads } = require("../../parramatta-park-v2/park.json");
// Isolate the two path-side feeders from the rest of the flock's range.
const trees = Array.from({ length: 24 }, () => ({ pos: { x: 0, z: 0 } }));
trees[0].pos = { x: 250, z: 234 };
trees[2].pos = { x: 464, z: 295 };
const activity = dailyActivity(roads, trees, forageSites, profiles);
function start(id) {
  const w = new LivingWorld();
  w.visit(w.select(profiles[id]));
  return w;
}
const first = (w) => activity.sample(w).groups[0].target;
test("constant path speed through a bend, including negative offsets", () => {
  const sample = visitorLoop(
    [
      [0, 0],
      [3, 0],
      [3, 4],
      [0, 0],
    ],
    2,
    -1,
  );
  assert.equal(sample(1).x, 0);
  assert.equal(sample(3).x, 2);
  assert.equal(sample(6).z, 2);
  assert.equal(sample(0).z, sample(12).z);
});
test("a walker displaces the flock, but ordinary seeds remain accessible", () => {
  const w = start("cockatoo");
  assert.equal(activity.visitors(w.minutes).length, 2);
  const initial = first(w);
  assert.equal(initial.id, 0);
  w.minutes = 444;
  const group = activity.sample(w).groups[0];
  assert.equal(group.disturbed, initial);
  assert.equal(group.target.id, 3);
  assert.ok(w.available(initial));
  w.minutes = 468;
  assert.equal(first(w), initial);
  w.minutes = 510;
  assert.equal(activity.sample(w).seed, 1);
  assert.equal(first(w).id, 21);
  const restored = new LivingWorld(JSON.parse(JSON.stringify(w.snapshot())));
  restored.select(profiles.cockatoo);
  assert.deepEqual(activity.sample(restored), activity.sample(w));
});
test("rich meals improve yield, renew early and redirect foragers without erasing pollen", () => {
  for (const id of ["cockatoo", "fox"]) {
    const w = start(id),
      original = first(w);
    w.animal.food = 0;
    assert.ok(w.feed(original.id, true));
    assert.equal(w.animal.food, foodTypes[original.kind].food + 14);
    assert.equal(w.ready[original.id] - w.minutes, foodTypes[original.kind].renewal / 2);
    if (id === "fox") assert.equal(w.animal.pollen, 1);
    assert.notEqual(first(w), original);
    for (const f of forageSites) w.ready[f.id] = w.minutes + 10;
    assert.ok(activity.sample(w).groups.every((g) => g.target === null));
    w.minutes += 10;
    assert.ok(first(w));
  }
});
test("daytime heat favours berries, headwinds favour fruit and paths empty at night", () => {
  const w = start("cockatoo");
  w.minutes = 600;
  assert.equal(first(w).kind, "berries");
  w.minutes = 1200;
  assert.equal(activity.visitors(w.minutes).length, 0);
  assert.ok(activity.sample(w).groups.every((g) => g.target.kind === "fruit"));
  assert.equal(w.available(first(w)), false);
});

test("Low reuses a single companion, sleeps distant actors and hides both groups on exit", () => {
  const THREE = require("../../parramatta-park-v2/three.min.js");
  const fs = require("node:fs"),
    vm = require("node:vm"),
    path = require("node:path");
  const context = vm.createContext({ THREE, forageSites, wildlife: profiles });
  for (const name of ["coat.js", "cockatoo.js", "flying-fox.js", "flock.js", "ecosystem.js"])
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", name), "utf8"), context);
  const park = {
    quality: 0,
    roads,
    scene: new THREE.Scene(),
    H: () => 0,
    obstacle: () => -Infinity,
    perches: trees.map(({ pos: p }) => ({ pos: new THREE.Vector3(p.x, 5, p.z) })),
  };
  park.perches[1].pos.set(216, 5, 125);
  const activity = context.createEcosystem(park);
  const world = start("cockatoo");
  const active = () => park.scene.children.filter((o) => o.visible).map((o) => o.name);
  function visit(id) {
    activity.update(world);
    activity.draw(park.perches[id].pos, 1 / 30, 0);
  }
  // A first frame without people must leave room for the later daytime draw.
  activity.hide();
  visit(0);
  assert.deepEqual(active(), ["Path visitors", "Foraging cockatoo"]);
  const bird = park.scene.getObjectByName("Foraging cockatoo");
  const visitors = park.scene.getObjectByName("Path visitors");
  assert.ok(visitors.count > 0 && visitors.count <= visitors.instanceMatrix.count);
  assert.equal(visitors.instanceColor.count, visitors.instanceMatrix.count);
  activity.draw(new THREE.Vector3(600, 5, 230), 1 / 30, 0);
  assert.deepEqual(active(), []);
  for (let i = 0; i < 4; i++) {
    world.minutes = 1080;
    visit(1);
    assert.deepEqual(active(), ["Foraging flying fox"]);
    world.minutes = 420;
    visit(0);
    assert.equal(park.scene.getObjectByName("Foraging cockatoo"), bird);
    assert.equal(park.scene.children.length, 3);
  }
  activity.hide();
  assert.deepEqual(active(), []);
  activity.roam(park.perches[0].pos, 1 / 30, 0, "night");
  assert.deepEqual(active(), ["Foraging flying fox"]);
  activity.roam(park.perches[0].pos, 1 / 30, 7200, "day");
  assert.ok(active().includes("Foraging cockatoo"));
  assert.equal(park.scene.children.length, 3);
});

test("gusts shift shelter and food opportunities on a repeatable daily clock", () => {
  const { windWindow } = require("../ecosystem.js");
  const w = start("cockatoo");
  w.minutes = 474;
  const calm = first(w);
  w.minutes++;
  assert.ok(windWindow(w.minutes));
  assert.notEqual(first(w), calm);
  assert.ok(w.available(calm));
  assert.equal(windWindow(w.minutes + 1440), false);
  assert.equal(windWindow(488), false);
  w.minutes = 1079;
  assert.equal(w.available(forageSites.find(s => s.id === 1), profiles.fox), false);
  w.minutes++;
  assert.ok(w.available(forageSites.find(s => s.id === 1), profiles.fox));
});

test("Free Roam keeps people near the river starts on Low and respects the chosen lighting", () => {
  for (const light of ["day", "dusk"]) {
    const walkers = activity.visitors(420, true, light);
    const bridge = walkers.find(v => v.bridge);
    assert.ok(Math.hypot(bridge.x - 216, bridge.z - 125) < 42);
    assert.ok(Math.hypot(bridge.x - 192, bridge.z - 96) < 42);
    assert.equal(activity.visitors(1350, true, light).length, 3);
  }
  assert.deepEqual(activity.visitors(420, true, "night"), []);
});

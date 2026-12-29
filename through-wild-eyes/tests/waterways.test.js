const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const c = vm.createContext({});
for (const name of ["species", "simulation", "progression", "ecosystem", "survival", "waterways"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", name + ".js"), "utf8"), c);
}
const { duck, LivingWorld, RiverJourney, RiverSurvival, difficulties } = vm.runInContext(
  "({duck:wildlife.duck,LivingWorld,RiverJourney,RiverSurvival,difficulties})",
  c,
);
const copy = (o) => JSON.parse(JSON.stringify(o));

test("Each duck story starts in water, needs flight before parenthood and restores the pair", () => {
  let save;
  for (let generation = 0; generation < 4; generation++) {
    let run = new RiverJourney(duck, LivingWorld, save, true);
    assert.equal(run.stage, "Duckling");
    assert.equal(run.world.animal.branch, generation % 2 ? 3 : 0);
    while (run.goal) {
      const { event, site } = run.goal;
      assert.ok(!run.advance(event, (site + 1) % 5));
      if (event === "fly") assert.equal(run.stage, "Fledgling");
      if (event === "guide") assert.ok(run.family);
      assert.ok(run.advance(event, site));
      if (!run.goal) break;
      run = new RiverJourney(duck, LivingWorld, copy(run.snapshot()), true);
    }
    save = run.snapshot();
    assert.equal(save.round, generation + 1);
  }
});
test("River adventures rotate and use swimming, feeding, shelter and flight", () => {
  const titles = new Set();
  for (let round = 0; round < 4; round++) {
    const run = new RiverJourney(duck, LivingWorld, { round }, false);
    titles.add(run.route.title);
    while (run.goal) assert.ok(run.advance(run.goal.event, run.goal.site));
    assert.equal(run.snapshot().round, round + 1);
  }
  assert.equal(titles.size, 4);
});
test("Bank visitors and activity affect all four independent duck runs. Relaxed cannot force a rescue", () => {
  for (const key of Object.keys(difficulties)) {
    const run = new RiverSurvival(duck, LivingWorld, null, key);
    run.minute(false, false, null, true, 1);
    assert.ok(run.security < 100);
    assert.ok(!run.advance("rest", run.shelter));
    for (const action of ["meal", "drink", "rest"]) assert.ok(run.advance(action, run.goal.site));
    assert.equal(run.days, 1);
    const s = new RiverSurvival(duck, LivingWorld, copy(run.snapshot()), key);
    s.advance("meal", s.goal.site);
    assert.ok(s.family);
    s.world.animal.food = 0;
    let rescued = false;
    for (let i = 0; i < 240; i++)
      if (s.minute(false, true, null, true, 1)) {
        rescued = true;
        break;
      }
    assert.equal(rescued, key !== "relaxed");
    s.recover();
    assert.equal(s.best, 1);
    assert.equal(s.days, 0);
    assert.equal(s.family, false);
  }
});

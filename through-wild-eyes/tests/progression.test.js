const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the same plain scripts as the browser, keeping their shared lexical scope.
const context = vm.createContext({});
for (const file of ["species", "progression", "simulation", "adventures", "survival"])
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", file + ".js"), "utf8"), context);
const {
  wildlife,
  LivingWorld,
  LifeStory,
  Survival,
  FieldJournal,
  readBackup,
  difficulties,
  forageSites,
} = vm.runInContext(
  "({wildlife, LivingWorld, LifeStory, Survival, FieldJournal, readBackup, difficulties, forageSites})",
  context,
);
const park = {
  perches: Array.from({ length: 24 }, (_, id) => ({
    pos: { id, distanceToSquared: (b) => (id - b.id) ** 2 },
  })),
};
const run = (id, difficulty = "normal", save) =>
  new Survival(wildlife[id], LivingWorld, save, difficulty, park);
const copy = (s) => JSON.parse(JSON.stringify(s));

for (const id of vm.runInContext("storySpecies", context)) {
  test(id + " can complete two generations with appropriate food and separate homes", () => {
    let save, lastHome;
    for (let generation = 0; generation < 2; generation++) {
      const story = new LifeStory(wildlife[id], LivingWorld, save);
      assert.equal(story.round, generation);
      assert.notEqual(story.familySite, lastHome);
      lastHome = story.familySite;
      assert.equal(story.stage, "Juvenile");
      assert.equal(story.advance("care", lastHome), false);
      for (const { event, site } of story.steps) {
        if (event === "meal") {
          assert.ok(wildlife[id].diet.includes(forageSites.find((s) => s.id === site).kind));
          story.world.visit(site);
          assert.ok(story.world.feed(site));
        }
        if (event === "care") {
          assert.equal(story.stage, "Parent");
          assert.ok(story.child && !story.flyingYoung);
          assert.equal(story.advance("care", (site + 1) % 24), false);
        }
        if (event === "glide") {
          assert.ok(story.flyingYoung);
          assert.equal(story.tick(12, false, true, false, 8), false);
          assert.equal(story.tick(12, false, false, true, 8), false);
          assert.equal(story.tick(8, false, false, false, 8), true);
        } else assert.ok(story.advance(event, site));
      }
      assert.equal(story.goal, undefined);
      save = copy(story.snapshot());
      assert.deepEqual(save, { round: generation + 1 });
    }
  });

  test(id + " must feed, drink and settle at the current shelter to count a day", () => {
    const s = run(id);
    const home = s.shelter;
    assert.equal(s.advance("home", home), false);
    const meal = s.goal.site;
    s.world.ready[meal] = s.world.minutes + 90;
    assert.equal(s.minute(true, false, meal, 1), "redirect");
    assert.notEqual(s.goal.site, meal);
    s.world.visit(s.goal.site);
    assert.ok(s.world.feed(s.goal.site));
    s.advance("meal", s.goal.site);
    s.advance("home", home);
    assert.equal(s.days, 0);
    assert.equal(s.goal.event, "drink");
    s.world.drink();
    s.advance("drink");
    s.advance("home", (home + 1) % 24);
    assert.equal(s.days, 0);
    s.world.animal.food = 10;
    assert.equal(s.minute(false, false, null, 1), "redirect");
    assert.equal(s.goal.event, "meal");
    s.world.visit(s.goal.site);
    assert.ok(s.world.feed(s.goal.site));
    s.advance("meal", s.goal.site);
    assert.equal(s.goal.site, home);
    s.world.visit(home);
    s.advance("home", home);
    const resumed = run(id, "normal", copy(s.snapshot()));
    assert.ok(resumed.world.active);
    assert.equal(resumed.camp, home);
    assert.notEqual(resumed.shelter, home);
    assert.equal(resumed.days, 1);
    assert.equal(resumed.best, 1);
    resumed.health = 1;
    resumed.world.animal.water = 0;
    assert.equal(resumed.minute(false, true, null, 1), "rescue");
    resumed.recover();
    assert.equal(resumed.days, 0);
    assert.equal(resumed.best, 1);
    assert.equal(resumed.health, 100);
    assert.equal(resumed.world.animal.branch, wildlife[id].start);
  });

  test(id + " difficulty, schedule and exposure affect survival", () => {
    let previous = 100;
    for (const key of Object.keys(difficulties)) {
      const s = run(id, key);
      s.minute(false, true, null, 1);
      assert.ok(s.world.animal.energy < previous);
      previous = s.world.animal.energy;
      if (key === "relaxed") {
        s.world.animal.water = 0;
        for (let i = 0; i < 120; i++) s.minute(false, true, null, 1);
        assert.equal(s.health, 100);
      }
    }
    const clear = run(id),
      exposed = run(id),
      safe = run(id);
    exposed.world.minutes = safe.world.minutes = (id === "fox" ? 21 : 12) * 60;
    clear.minute(false, true, null, 1);
    exposed.minute(false, true, null, 1);
    safe.minute(true, false, safe.camp, 1);
    const need = id === "fox" ? "energy" : "water";
    assert.ok(exposed.world.animal[need] < clear.world.animal[need]);
    assert.ok(exposed.security < safe.security);
    assert.equal(safe.security, 100);
    exposed.world.minutes = (id === "fox" ? 12 : 21) * 60;
    assert.equal(exposed.weather, "Resting hours");
  });
}

test("Journal migrates older world and adventure records once, keeping mastery separate", () => {
  const world = { slots: { fox: { seen: [1, 1, 3, 24], meals: 2, pollinated: 1 } } };
  const journal = new FieldJournal(undefined, world, { fox: { round: 2 } });
  assert.equal(journal.fox.adventures, 2);
  assert.equal(journal.fox.meals, 2);
  assert.equal(journal.fox.pollen, 1);
  assert.equal(journal.areas("fox").length, 2);
  for (let n = 0; n < 24; n++) journal.visit("fox", n, n > 0);
  Object.assign(journal.fox, { glide: 1200, meals: 8, pollen: 4 });
  const restored = new FieldJournal(copy(journal), world);
  assert.equal(restored.areas("fox").length, 6);
  assert.equal(restored.fox.flights, 23);
  assert.ok(restored.achievements("fox").find(([k]) => k === "Species mastery")[1]);
  assert.equal(restored.efficiency("fox"), 0.94);
  assert.equal(restored.efficiency("cockatoo"), 1);
  assert.equal(restored.cockatoo.meals, 0);
});
test("Import rejects oversized, incomplete and future saves and damaged worlds", () => {
  const data = {
    game: "through-wild-eyes",
    version: 2,
    adventures: { version: 1 },
    progression: new FieldJournal(),
    prefs: {
      animal: "cockatoo",
      extraMode: "life",
      quality: 1,
      sensitivity: 1,
      difficulty: "normal",
      left: false,
      sound: true,
      living: true,
      reduced: false,
      adventure: false,
    },
  };
  data.progression.fox.survival.normal = run("fox").snapshot();
  data.progression.fox.life = new LifeStory(wildlife.fox, LivingWorld).snapshot();
  const text = JSON.stringify(data);
  assert.equal(readBackup(text).version, 2);
  assert.throws(() => readBackup(text + " ".repeat(131073)));
  for (const mutate of [
    (d) => d.version++,
    (d) => d.progression.version++,
    (d) => delete d.progression.cockatoo,
    (d) => (d.progression.fox.life.index = 99),
    (d) => (d.progression.fox.survival.normal.world.slots.fox.branch = -1),
    (d) => (d.prefs.difficulty = "constructor"),
    (d) => (d.prefs.lessons = 32),
    (d) => (d.progression.duck.family = "yes"),
    (d) => (d.progression.fox.life.variant = 8),
    (d) => (d.adventures.duck = {round:0,index:5}),
  ]) {
    const clone = copy(data);
    mutate(clone);
    assert.throws(() => readBackup(JSON.stringify(clone)));
  }
});

test("Legacy third-generation checkpoints keep their old nest. New stories visit different trees", () => {
  for (const id of ["cockatoo","fox"]) {
    const start = data => new LifeStory(wildlife[id],LivingWorld,data);
    const old = start();
    old.advance("land",old.goal.site);
    const legacy = {...old.snapshot(),round:2};
    delete legacy.variant;
    assert.deepEqual(start(legacy).steps, old.steps);
    const third = start({round:2});
    assert.notEqual(third.familySite, old.familySite);
    assert.deepEqual(start(copy(third.snapshot())).steps,third.steps);
    for(const {event,site} of third.steps) {
      if(event==="meal") {
        third.world.visit(site);
        assert.ok(third.world.feed(site));
      }
      if(event==="glide") assert.ok(third.tick(8,false,false,false,8));
      else assert.ok(third.advance(event,site));
    }
    assert.equal(third.snapshot().round,3);
    const season=run(id);
    season.days=1;
    season.assign();
    assert.equal(season.goal.event,"drink");
    season.days=2;
    season.assign();
    assert.equal(forageSites.find(f=>f.id===season.goal.site).kind,id==="fox"?"nectar":"berries");
  }
});

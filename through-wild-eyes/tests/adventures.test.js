const test = require("node:test");
const assert = require("node:assert/strict");
const { Adventure } = require("../adventures.js");
const { LivingWorld, forageSites } = require("../simulation.js");
const { cockatoo, fox } = require("../species.js");

test("A passing bird or an out-of-order event cannot satisfy the call", () => {
  const trip = new Adventure(cockatoo, LivingWorld);
  assert.equal(trip.advance("call", 14), false);
  assert.equal(trip.advance("land", 3), false);
  assert.equal(trip.advance("meal", 8), false);
  assert.equal(trip.index, 0);
  assert.ok(trip.advance("meal", 3));
  assert.equal(trip.advance("meal", 3), false);
  assert.ok(trip.advance("meal", 2));
  assert.equal(trip.flock, false);
  assert.equal(trip.advance("call", 21), false);
  assert.ok(trip.advance("call", 14));
  assert.ok(trip.flock);
});
test("Only unpowered flight outside approaches counts for the flock. Resume keeps partial glides.", () => {
  const trip = new Adventure(cockatoo, LivingWorld);
  trip.advance("meal", 3);
  trip.advance("meal", 2);
  trip.advance("call", 14);
  trip.tick(20, true, false, false, 0);
  trip.tick(15, false, true, false, 12);
  trip.tick(4, false, false, true, 8);
  assert.equal(trip.gliding, 0);
  trip.tick(3, false, false, false, 8);
  assert.equal(trip.advance("glide", 8), false);
  const loaded = new Adventure(cockatoo, LivingWorld, JSON.parse(JSON.stringify(trip.snapshot())));
  assert.ok(loaded.flock);
  assert.equal(loaded.gliding, 3);
  assert.equal(loaded.seconds, 42);
  assert.equal(loaded.distance, 236);
  assert.equal(loaded.tick(5, false, false, false, 8), true);
  assert.equal(loaded.goal.event, "land");
});
test("Both route variants use compatible food, require the final home contact and rotate on replay", () => {
  for (const species of [cockatoo, fox]) {
    let prev;
    for (let round = 0; round < 2; round++) {
      const trip = new Adventure(species, LivingWorld, prev);
      assert.equal(trip.steps.length, 7);
      assert.equal(trip.round, round);
      for (const { site, event } of trip.steps) {
        if (event === "meal") {
          const food = forageSites.find((f) => f.id === site);
          assert.ok(trip.world.available(food));
          trip.world.visit(site);
          assert.ok(trip.world.feed(site));
        }
        if (event === "glide") assert.ok(trip.tick(8, false, false, false, 8));
        else {
          if (event === "home") assert.equal(trip.advance("home", 23), false);
          assert.ok(trip.advance(event, site));
        }
      }
      if (species === fox) assert.equal(trip.world.animal.pollinated, 2);
      assert.equal(trip.flock, false);
      assert.equal(trip.goal, undefined);
      assert.equal(trip.advance("home", 1), false);
      prev = trip.snapshot();
      assert.deepEqual(prev, { round: round + 1 });
      const replay = new Adventure(species, LivingWorld, prev);
      assert.notDeepEqual(replay.steps, trip.steps);
      assert.equal(replay.world.animal.meals, 0);
    }
  }
});
test("Adventure worlds and malformed checkpoints stay isolated", () => {
  const foxTrip = new Adventure(fox, LivingWorld);
  foxTrip.world.visit(11);
  foxTrip.world.feed(11);
  foxTrip.advance("meal", 11);
  const save = foxTrip.snapshot();
  const birdTrip = new Adventure(cockatoo, LivingWorld, save);
  assert.equal(birdTrip.index, 0);
  assert.equal(birdTrip.world.animal.meals, 0);
  const bad = new Adventure(fox, LivingWorld, { ...save, index: 8 });
  assert.equal(bad.index, 0);
  assert.equal(bad.world.time, "18:00");
  const loaded = new Adventure(fox, LivingWorld, save);
  assert.equal(loaded.world.animal.pollen, 11);
  assert.equal(loaded.index, 1);
});

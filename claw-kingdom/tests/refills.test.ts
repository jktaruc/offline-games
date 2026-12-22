import R from "@dimforge/rapier3d-compat";
import { beforeAll, it, expect } from "vitest";
import { Machine, dt } from "../src/machine";
import { loadPile, pileRandom, refills } from "../src/bed";
import piles from "../src/piles.json";
import { prizes } from "../src/prizes";

beforeAll(async () => {
  await R.init();
});

it("deals every packed layout before repeating and leaves the chute and pads clear", () => {
  const m = new Machine();
  const refill = refills(m, pileRandom(520));
  const seen = new Set<string>();
  let previous = "";
  for (let i = 0; i <= piles.length; i++) {
    expect(refill(i === 0)).toBe(true);
    if (i === 0) expect(m.toys[0].spec.id).toBe("bear");
    const ids = m.toys.map((t) => t.spec.id);
    const order = ids.join();
    expect(order).not.toBe(previous);
    previous = order;
    if (i < piles.length) expect(seen.has(order)).toBe(false);
    seen.add(order);
    expect(new Set(ids).size).toBe(prizes.length);
    expect(ids).toHaveLength(17);
    expect(m.world.bodies.len()).toBe(27);
    expect(m.world.colliders.len()).toBe(
      21 + m.toys.reduce((sum, t) => sum + t.spec.balls.length, 0),
    );
    for (let n = 0; n < 240; n++) m.step();
    expect(m.toys).toHaveLength(17);
    expect(m.awards).toEqual([]);
    expect(m.recovered).toBe(0);
    expect(
      m.toys.filter((t) => t.body.worldCom().y > 0.6).length,
    ).toBeGreaterThanOrEqual(3);
    for (const t of m.toys) {
      const b = t.body,
        p = b.worldCom();
      expect(p.x < -0.57 && p.z > 0.16).toBe(false);
      for (let k = 0; k < b.numColliders(); k++) {
        const c = b.collider(k);
        expect(c.translation().y + c.radius()).toBeLessThan(
          m.links[2].b.y - 0.029,
        );
      }
    }
  }
  expect(seen.size).toBe(piles.length);
  m.world.free();
}, 60000);

it("refuses a mid-turn or mid-drop deal without consuming randomness, awards or toys", () => {
  const m = new Machine();
  let calls = 0;
  const refill = refills(m, () => {
    calls++;
    return 0.44;
  });
  expect(refill()).toBe(true);
  const first = m.toys[0],
    start = calls;
  expect(m.turn()).toBe(true);
  expect(refill()).toBe(false);
  while (m.turning) m.step();
  expect(m.drop()).toBe(true);
  expect(refill()).toBe(false);
  expect(m.toys[0]).toBe(first);
  expect(calls).toBe(start);
  for (let n = 0; n < 1150 && !m.ready; n++) m.step();
  expect(refill()).toBe(true);
  expect(m.awards).toEqual([]);
  expect(first.body.isValid()).toBe(false);
  expect(m.toys.length).toBe(17);
  m.world.free();
});

it("can ease the cable up, clear a covering rabbit and retrieve the same buried dog", () => {
  const m = new Machine();
  loadPile(m, 9, pileRandom(133));
  for (let n = 0; n < 170; n++) m.step();
  const dog = m.toys[3],
    rabbit = m.toys[13];
  expect(dog.spec.id).toBe("dog");
  expect(rabbit.spec.id).toBe("rabbit");
  const head = dog.body.collider(2).translation();
  expect(
    [0, 2].some((i) => {
      const col = rabbit.body.collider(i),
        p = col.translation();
      return (
        p.y > head.y + 0.13 &&
        Math.hypot(p.x - head.x, p.z - head.z) < col.radius() + 0.029
      );
    }),
  ).toBe(true);
  for (const toy of [rabbit, dog]) {
    const p = toy.body.worldCom();
    expect(m.turn()).toBe(true);
    while (m.turning) m.step();
    const from = m.claw.clone(),
      z = p.z - (toy === rabbit ? 0.115 : 0);
    const ticks = Math.ceil(Math.hypot(p.x - from.x, z - from.z) / (0.78 * dt));
    for (let n = 1; n <= ticks; n++) {
      m.aim(
        from.x + ((p.x - from.x) * n) / ticks,
        from.z + ((z - from.z) * n) / ticks,
      );
      m.step();
    }
    expect(m.drop()).toBe(true);
    let relief = 0;
    for (let n = 0; n < 1100 && !m.ready; n++) {
      const y = m.claw.y,
        closing = m.state === "CONTACT" || m.state === "CLOSING";
      m.step(0, toy === rabbit && n > 8 ? 1 : 0);
      if (closing) relief += m.claw.y - y;
    }
    if (toy === rabbit) {
      expect(m.toys.includes(dog)).toBe(true);
      expect(relief).toBeGreaterThan(0);
      expect(relief).toBeLessThanOrEqual(0.05501);
      expect(m.nudgeTravel).toBeLessThanOrEqual(0.15001);
    } else expect(relief).toBe(0);
    expect(m.ready).toBe(true);
    expect(m.recovered).toBe(0);
    expect(m.toys.includes(toy)).toBe(false);
    expect(m.awards).toEqual([toy.spec.id]);
  }
  m.world.free();
}, 15000);

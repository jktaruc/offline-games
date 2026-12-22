import { writeFileSync, mkdirSync } from "node:fs";
import { it, expect, beforeAll } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { fill } from "../src/bed";
import { Machine, dt, home } from "../src/machine";
import { sample, stock, layout, prizes } from "../src/prizes";
import { migrate, settle, restore } from "../src/save";
beforeAll(async () => {
  await R.init();
});
// The previous single-layer layout has a 36 cm rear step. Preserve its
// geometry for the reference suite. Current pile tests use the default bed.
function attempt(m: Machine, x: number, z: number) {
  m.aim(x, z);
  expect(m.drop()).toBe(true);
  expect(m.drop()).toBe(false);
  let high = 0,
    grip = 0,
    ticks = 0;
  const history = new Set<string>();
  for (; ticks < 1200 && !m.ready; ticks++) {
    history.add(m.state);
    m.step();
    for (const t of m.toys) {
      const p = t.body.translation();
      if (
        !Number.isFinite(p.y + p.x + p.z) ||
        Math.abs(p.x) > 1.51 ||
        Math.abs(p.z) > 1.12
      )
        throw Error("Escaped bed");
      high = Math.max(high, p.y);
    }
    grip = Math.max(grip, m.grips[0]?.fingers || 0);
  }
  expect(m.ready).toBe(true);
  expect(m.recovered).toBe(0);
  expect(m.claw.distanceTo(home)).toBeLessThan(0.001);
  expect([...history]).toEqual([
    "DESCENDING",
    "CONTACT",
    "CLOSING",
    "GRIPPING",
    "LIFTING",
    ...(history.has("TRANSPORTING") ? ["TRANSPORTING", "RELEASING"] : []),
    "RETURNING",
    "COMPLETE",
  ]);
  expect(m.grips.length).toBe(0);
  expect(m.close).toEqual([0, 0, 0]);
  return {
    grip,
    high,
    wins: m.awards,
    duration: ticks * dt,
    viaChute: history.has("TRANSPORTING"),
  };
}
it("compares aimed and offset attempts on stocked tiers", () => {
  const rows: (ReturnType<typeof attempt> & {
    band: string;
    target: string;
    dx: number;
    dz: number;
  })[] = [];
  for (const band of ["aimed", "near", "offset"]) {
    for (let i = 0; i < 10; i++) {
      const [x, z] = layout[i];
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const m = new Machine(0.36);
        stock(m);
        // Sample useful misses between the nominal aim and a neighbouring toy.
        const sx = x > 0 ? -1 : 1,
          sz = z > 0 ? -1 : 1;
        const nearX = a ? (a === sx ? 0.19 : 0.13) : b ? 0 : 0.12;
        const nearZ = b ? (b === sz ? 0.19 : 0.13) : a ? 0 : 0.12;
        const dx =
          band === "near"
            ? (a || sx) * nearX
            : band === "offset"
              ? sx * (0.32 + 0.08 * a)
              : a * 0.045;
        const dz =
          band === "near"
            ? (b || sz) * nearZ
            : band === "offset"
              ? sz * (0.23 + b * 0.18)
              : b * 0.045;
        // Start from a reachable centre so clamping at a rail never erases the near error.
        m.aim(x, z);
        const tx =
          band === "near"
            ? m.claw.x + (Math.abs(m.claw.x + dx) > 1.035 ? -dx : dx)
            : x + dx;
        const tz =
          band === "near"
            ? m.claw.z + (Math.abs(m.claw.z + dz) > 0.64 ? -dz : dz)
            : z + dz;
        const result = attempt(m, tx, tz);
        rows.push({
          band,
          target: prizes[i].id,
          dx: +(tx - x).toFixed(3),
          dz: +(tz - z).toFixed(3),
          ...result,
        });
        m.world.free();
      }
    }
  }
  const rates = ["aimed", "near", "offset"].map((band) => {
    const group = rows.filter((r) => r.band === band);
    return {
      band,
      n: group.length,
      target: group.filter((r) => r.wins.includes(r.target)).length,
      any: group.filter((r) => r.wins.length).length,
    };
  });
  mkdirSync("captures", { recursive: true });
  writeFileSync(
    "captures/physics.json",
    JSON.stringify({ rates, rows }, null, 2),
  );
  expect(rates[0].target).toBeGreaterThan(rates[2].target + 15);
  expect(rates[0].any).toBeGreaterThan(rates[1].any);
  expect(rates[1].any).toBeGreaterThan(rates[2].any);
  for (const { id } of prizes) {
    expect(
      rows.some(
        (r) => r.band === "aimed" && r.target === id && r.wins.includes(id),
      ),
      id,
    ).toBe(true);
  }
}, 90000);
it("reuses one world with no lingering grips, escaped toys or accumulated bodies", () => {
  const m = new Machine(0.36);
  stock(m);
  for (let i = 0; i < 24; i++) {
    if (!m.toys.length) stock(m);
    const p = m.toys[i % m.toys.length].body.translation();
    const count = m.toys.length;
    const { wins } = attempt(m, p.x + (i % 3 === 0 ? 0.24 : 0), p.z);
    expect(m.toys.length + wins.length).toBe(count);
    expect(m.world.bodies.len()).toBe(m.toys.length + 10);
  }
  m.world.free();
}, 30000);
it("limits travel, distinguishes light and overloaded low-friction grips and empty drops", () => {
  const m = new Machine(0.36);
  m.aim(17, -32);
  expect(m.claw.x).toBeCloseTo(1.035);
  expect(m.claw.z).toBeCloseTo(-0.64);
  expect(attempt(m, 0, 0).grip).toBe(0);
  for (const mass of [0.14, 1.6]) {
    m.add({ ...sample, mass, friction: mass > 1 ? 0.1 : 0.88 }, 0, 0);
    const result = attempt(m, 0, 0);
    expect(result.grip).toBe(3);
    if (mass < 1) {
      expect(result.high).toBeGreaterThan(1);
      expect(result.wins).toEqual(["test"]);
    } else expect(result.wins).toEqual([]);
  }
  m.world.free();
});
it("only awards a toy after it falls into the well, once", () => {
  const m = new Machine(0.36);
  m.add(sample, -1, 0.66, 0.42);
  m.step();
  expect(m.awards).toEqual([]);
  for (let i = 0; i < 160; i++) m.step();
  expect(m.awards).toEqual(["test"]);
  m.world.free();
});
it("recovers out of bounds transforms without rewarding", () => {
  const m = new Machine(0.36),
    t = m.add(sample, 0, 0);
  t.body.setTranslation({ x: 5, y: 0, z: 0 }, true);
  for (let i = 0; i < 250; i++) m.step();
  expect(m.ready).toBe(true);
  expect(m.recovered).toBe(1);
  expect(m.awards).toEqual([]);
  m.world.free();
});
it("keeps old rewards, counts duplicates, validates data and enables free play at zero", () => {
  const s = migrate({ version: 1, tokens: 1, won: ["bear", "fox", "unknown"] });
  settle(s, ["bear", "panda"], true);
  settle(s, [], true);
  expect(s.counts).toEqual({ bear: 2, fox: 1, panda: 1 });
  expect(s.tokens).toBe(0);
  expect(s.practice).toBe(true);
  expect(migrate(s)).toEqual(s);
  expect(
    migrate({ version: 2, counts: { bear: -1 }, tokens: NaN }).tokens,
  ).toBe(12);
  expect(() => migrate({ version: 12 })).toThrow();
  expect(new Set(prizes.map((p) => p.id)).size).toBe(10);
});
it("restores the mirror before invalid fields can overwrite it", () => {
  const backup = {
    version: 2,
    attempts: 5,
    tokens: 7,
    practice: false,
    counts: { fox: 2, panda: 1 },
  };
  for (const bad of [
    null,
    { ...backup, counts: { fox: -2 } },
    { ...backup, tokens: "invalid" },
    { version: 2 },
  ])
    expect(restore(bad, backup)).toEqual(backup);
  expect(restore({ ...backup, tokens: 4 }, backup).tokens).toBe(4);
  expect(() => restore({ ...backup, version: 3 }, backup)).toThrow();
  expect(
    restore({ version: 1, won: ["panda", "panda"], tokens: 3 }, null).counts,
  ).toEqual({ panda: 2 });
});
it("brakes against a single obstructed pad before it sinks into the panda", () => {
  const m = new Machine(0.36);
  stock(m);
  m.aim(0.79, 0.48);
  m.drop();
  let depth = 0;
  for (
    let n = 0;
    n < 500 && ["DESCENDING", "CONTACT", "CLOSING"].includes(m.state);
    n++
  ) {
    m.step();
    const t = m.toys[1].body;
    for (let j = 0; j < t.numColliders(); j++)
      for (const { col } of m.links) {
        const hit = col.contactCollider(t.collider(j), 0);
        if (hit) depth = Math.max(depth, -hit.distance);
      }
  }
  expect(m.touched).toBe(true);
  expect(depth).toBeLessThan(0.07);
  m.world.free();
});

it("takes the short path only with an empty claw, leaving it open for the next drop", () => {
  const m = new Machine(0.36);
  const empty = attempt(m, 0, 0.57);
  expect(empty.viaChute).toBe(false);
  expect(empty.duration).toBeLessThan(6);
  m.add(prizes[0], 0, 0.57, 0.028);
  for (let n = 0; n < 100; n++) m.step();
  const loaded = attempt(m, 0, 0.57);
  expect(loaded.viaChute).toBe(true);
  expect(loaded.wins).toEqual(["bear"]);
  expect(loaded.duration - empty.duration).toBeGreaterThan(2);
  m.world.free();
});
it("turns real pads through a crowded gap with the same aim, load and settling time", () => {
  for (const rotate of [false, true]) {
    const m = new Machine(0.36);
    m.add(prizes[0], 0, 0.57, 0.028, 0.12);
    m.add(prizes[2], -0.61, 0.57, 0.03);
    m.add(prizes[4], 0.61, 0.57, 0.03);
    if (rotate) {
      expect(m.turn()).toBe(true);
      expect(m.turn()).toBe(false);
    }
    for (let s = 0; s < 100; s++) m.step();
    const result = attempt(m, -0.045, 0.57);
    expect(result.wins).toEqual(rotate ? ["bear"] : []);
    m.world.free();
  }
});
it("finishes the turn before descending and locks the wrist during a drop", () => {
  const m = new Machine(0.36);
  expect(m.turn()).toBe(true);
  expect(m.drop()).toBe(true);
  for (let n = 0; n < 12; n++) m.step();
  expect(m.claw.y).toBeCloseTo(home.y);
  for (let n = 0; n < 15; n++) m.step();
  expect(m.turning).toBe(false);
  expect(m.links[2].b.x - m.claw.x).toBeCloseTo(0.332 * Math.cos(Math.PI / 3));
  expect(m.claw.y).toBeLessThan(home.y);
  expect(m.turn()).toBe(false);
  m.world.free();
});

it("fills the bed with 17 settled instances and leaves the chute and idle pads clear", () => {
  const m = new Machine();
  fill(m);
  for (let n = 0; n < 140; n++) m.step();
  expect(m.toys).toHaveLength(17);
  expect(new Set(m.toys.map((t) => t.spec.id)).size).toBe(10);
  expect(
    m.toys.filter(
      (t) =>
        Math.abs(t.body.rotation().x ** 2 + t.body.rotation().z ** 2) > 0.25,
    ).length,
  ).toBeGreaterThanOrEqual(3);
  for (const t of m.toys) {
    expect(t.body.isSleeping()).toBe(true);
    const p = t.body.worldCom();
    expect(p.x < -0.57 && p.z > 0.16).toBe(false);
    for (let i = 0; i < t.body.numColliders(); i++) {
      const c = t.body.collider(i);
      expect(c.translation().y + c.radius()).toBeLessThan(
        m.links[2].b.y - 0.029,
      );
    }
  }
  expect(m.awards).toEqual([]);
  expect(m.recovered).toBe(0);
  m.world.free();
});

it("threads the tips around the fallen panda at 60 degrees on the same packed bed", () => {
  for (const turns of [0, 2]) {
    const m = new Machine();
    fill(m);
    for (let n = 0; n < 100; n++) {
      if (n % 20 === 0 && n < turns * 20) expect(m.turn()).toBe(true);
      m.step();
    }
    const p = m.toys[1].body.worldCom(),
      start = m.claw.clone();
    const ticks = Math.ceil(
      Math.hypot(p.x - start.x, p.z - start.z) / (0.78 * dt),
    );
    for (let n = 1; n <= ticks; n++) {
      m.aim(
        start.x + ((p.x - start.x) * n) / ticks,
        start.z + ((p.z - start.z) * n) / ticks,
      );
      m.step();
    }
    const result = attempt(m, m.claw.x, m.claw.z);
    expect(result.wins.includes("panda")).toBe(turns === 2);
    m.world.free();
  }
});

it("allows a bounded nudge after release but never carries held aim into closing", () => {
  for (const deliberate of [false, true]) {
    const m = new Machine();
    fill(m);
    for (let n = 0; n < 100; n++) {
      if (n === 0 || n === 20) m.turn();
      m.step();
    }
    m.aim(0, 0.12);
    m.step();
    expect(m.drop()).toBe(true);
    let ticks = 0;
    while (!m.ready && ticks++ < 1100) {
      const phase = m.state,
        before = m.nudgeTravel;
      m.step(deliberate && ticks < 10 ? 0 : 1, 0);
      if (
        phase !== "CLOSING" &&
        phase !== "CONTACT" &&
        m.nudgeTravel !== before
      )
        throw new Error("Carriage input leaked into " + phase);
    }
    expect(m.ready).toBe(true);
    expect(m.nudgeTravel).toBeLessThanOrEqual(0.15001);
    if (deliberate) {
      expect(m.nudgeTravel).toBeGreaterThan(0.1);
      expect(m.moved).toBe(true);
    } else expect(m.nudgeTravel).toBe(0);
    expect(m.awards).toEqual([]);
    expect(m.recovered).toBe(0);
    m.world.free();
  }
});

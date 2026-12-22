import { writeFileSync, mkdirSync } from "node:fs";
import { Machine, dt } from "../src/machine.ts";
import { prizes, layout, stock } from "../src/prizes.ts";
import { Quaternion, Vector3 } from "three";
import R from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";
await R.init();
mkdirSync("captures", { recursive: true });
const rows = [],
  round = (n) => +n.toFixed(4);
function run(m, caseName, i, x, z) {
  const t = m.toys.find((t) => t.spec.id === prizes[i]?.id);
  const p = t?.body.translation(),
    q = t?.body.rotation();
  const start = new Map(m.toys.map((t) => [t, t.body.translation()]));
  m.aim(x, z);
  const error = t ? round(Math.hypot(p.x - m.claw.x, p.z - m.claw.z)) : null;
  const initial = t ? [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map(round) : null;
  const aim = [m.claw.x, m.claw.z].map(round);
  const bodies = m.world.bodies.len();
  const touches = {},
    peak = {},
    grips = {},
    carry = [],
    released = [],
    slips = {},
    states = {};
  let lateGap = 0,
    rimIn = false,
    rimOut = false,
    steps = 0,
    cost = 0,
    simultaneous = 0,
    active = 0,
    escape = false,
    bounce = false,
    maxSpeed = 0,
    minGap = 0;
  assert(m.drop());
  for (; !m.ready && steps < 1200; steps++) {
    const phase = m.state;
    const startTime = performance.now();
    m.step();
    cost += performance.now() - startTime;
    states[phase] ??= steps;
    let touching = 0;
    for (const g of m.grips) grips[g.toy.spec.id] = g.fingers;
    if (steps % 30 === 0)
      active = Math.max(
        active,
        m.toys.filter((o) => !o.body.isSleeping()).length,
      );
    for (const o of m.toys) {
      const b = o.body,
        v = b.translation(),
        id = o.spec.id,
        rise = v.y - start.get(o).y;
      if (
        !Number.isFinite(v.x + v.y + v.z) ||
        Math.abs(v.x) > 1.51 ||
        Math.abs(v.z) > 1.12
      )
        escape = true;
      if (caseName === "rim" && id === "frog" && v.y < 0.24) {
        if (o.body.linvel().x < -0.1) rimIn = true;
        if (rimIn && o.body.linvel().x > 0.05) rimOut = true;
      }
      if (b.isSleeping()) continue;
      const vel = b.linvel();
      maxSpeed = Math.max(maxSpeed, Math.hypot(vel.x, vel.y, vel.z));
      if (rise > (peak[id] || 0.01)) peak[id] = round(rise);
      if (m.state === "TRANSPORTING" && rise > 0.18 && !carry.includes(id))
        carry.push(id);
      if (m.state === "RELEASING" && rise > 0.18 && !released.includes(id))
        released.push(id);
      if (
        ["TRANSPORTING", "LIFTING"].includes(m.state) &&
        peak[id] > 0.18 &&
        rise < peak[id] - 0.08
      )
        slips[id] ??= [m.state, steps];
      if (
        m.state === "RELEASING" &&
        released.includes(id) &&
        v.y < 0.32 &&
        vel.y > 0.3
      )
        bounce = true;
      if (
        steps % 4 === 0 &&
        Math.abs(v.x - m.claw.x) < 1.5 &&
        Math.abs(v.z - m.claw.z) < 1.5 &&
        m.claw.y - v.y < 1.8
      ) {
        const hits = m.contacts(o);
        if (hits.size) {
          touching++;
          touches[id] = Math.max(touches[id] || 0, hits.size);
          for (let j = 0; j < b.numColliders(); j++)
            for (const link of m.links) {
              const contact = link.col.contactCollider(b.collider(j), 0);
              if (contact) {
                if (["DESCENDING", "CLOSING", "GRIPPING"].includes(phase))
                  minGap = Math.min(minGap, contact.distance);
                else lateGap = Math.min(lateGap, contact.distance);
              }
            }
        }
      }
    }
    simultaneous = Math.max(touching, simultaneous);
  }
  const anomaly =
    escape ||
    !m.ready ||
    m.recovered > 0 ||
    !!m.grips.length ||
    m.world.bodies.len() + m.awards.length !== bodies ||
    new Set(m.awards).size !== m.awards.length;
  const result = m.awards.length
    ? "chute"
    : Object.keys(slips).length
      ? "slipped"
      : released.length
        ? "missed chute"
        : Object.keys(grips).length
          ? "lost support"
          : Object.keys(touches).length
            ? "no hold"
            : "empty";
  rows.push({
    caseName,
    target: t?.spec.id || "empty",
    mass: t?.spec.mass,
    radius: t?.spec.balls[2][3],
    initial,
    aim,
    error,
    touches,
    simultaneous,
    grips,
    peak,
    carry,
    released,
    slips,
    bounce,
    rimOut,
    lateGap: round(-lateGap),
    awards: [...m.awards],
    result,
    anomaly,
    bodies,
    active,
    maxSpeed: round(maxSpeed),
    penetration: round(-minGap),
    steps,
    seconds: round(steps * dt),
    costMs: round(cost),
    states,
  });
}
for (const band of ["aimed", "near", "far"])
  for (let i = 0; i < 10; i++) {
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const m = new Machine(0.36);
      stock(m);
      const [x, z] = layout[i],
        sx = x > 0 ? -1 : 1,
        sz = z > 0 ? -1 : 1;
      const dx =
        band === "near"
          ? (a || sx) * (a ? (a === sx ? 0.19 : 0.13) : b ? 0 : 0.12)
          : band === "far"
            ? sx * (0.32 + 0.08 * a)
            : a * 0.045;
      const dz =
        band === "near"
          ? (b || sz) * (b ? (b === sz ? 0.19 : 0.13) : a ? 0 : 0.12)
          : band === "far"
            ? sz * (0.23 + 0.18 * b)
            : b * 0.045;
      run(m, band, i, x + dx, z + dz);
      m.world.free();
    }
  }
const fixtures = [
  "side",
  "buried",
  "neighbours",
  "glass",
  "lip",
  "single",
  "empty",
  "slick",
  "rim",
];
// Turn during the same 100 settling ticks for every orientation. Preserve
// the unturned series and the original targeting offsets for paired runs.
for (const [name, turns] of [
  ...fixtures.map((name) => [name, 0]),
  ...[1, 2, 3].flatMap((n) =>
    ["side", "buried", "neighbours"].map((name) => [name, n]),
  ),
]) {
  for (let j = 0; j < 5; j++) {
    const m = new Machine(0.36),
      i = name === "empty" ? -1 : name === "single" ? j * 2 : 0;
    const x =
      name === "glass"
        ? 1.155
        : name === "lip"
          ? -0.2
          : name === "rim"
            ? 0.88
            : 0;
    const z = 0.57;
    if (i !== -1) {
      const t = m.add(
        name === "slick"
          ? { ...prizes[i], friction: 0.18, mass: 0.35 + j * 0.1 }
          : prizes[i],
        x,
        z,
        name === "side" ? 0.365 : 0.028,
        0.12 * j,
      );
      if (name === "side")
        t.body.setRotation(
          new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2),
          true,
        );
      if (name === "buried") m.add(prizes[4], x + 0.035 * j, z, 0.8);
      if (name === "neighbours")
        for (const s of [-1, 1])
          m.add(prizes[s === 1 ? 4 : 2], x + s * 0.61, z, 0.03);
    }
    for (let s = 0; s < 100; s++) {
      if (s % 20 === 0 && s < 20 * turns) assert(m.turn());
      m.step();
    }
    if (name === "rim") {
      // A separate plush on the approach to the well checks for false awards on a rim bounce.
      const o = m.add(prizes[4], -0.51 + j * 0.04, 0.57, 0.61);
      o.body.setLinvel({ x: -0.25, y: -0.6, z: 0.1 }, true);
    }
    run(
      m,
      turns ? name + "-" + 30 * turns : name,
      i,
      x + (name === "side" ? -0.38 : 0) + (j - 2) * 0.045,
      z,
    );
    m.world.free();
  }
}
// A direct aim can collide with an unusually tall pile before descent.
// Cross-check those piles and the stocked bed at normal joystick speed.
for (const turns of [0, 1, 2, 3]) {
  for (let j = 0; j < 15; j++) {
    const m = new Machine(0.36);
    const buried = j >= 10;
    if (buried) {
      m.add(prizes[0], 0, 0.57, 0.028, 0.12 * (j - 10));
      m.add(prizes[4], 0.035 * (j - 10), 0.57, 0.8);
      for (let n = 0; n < 100; n++) m.step();
    } else stock(m);
    for (let n = 0; n < 60; n++) {
      if (n % 20 === 0 && n < 20 * turns) assert(m.turn());
      m.step();
    }
    const [x, z] = buried ? [(j - 12) * 0.045, 0.57] : layout[j];
    const from = m.claw.clone();
    const ticks = Math.ceil(Math.hypot(x - from.x, z - from.z) / (0.78 * dt));
    for (let n = 1; n <= ticks; n++) {
      m.aim(
        from.x + ((x - from.x) * n) / ticks,
        from.z + ((z - from.z) * n) / ticks,
      );
      m.step();
    }
    run(
      m,
      (buried ? "approach-buried-" : "approach-stock-") + turns * 30,
      buried ? 0 : j,
      x,
      z,
    );
    m.world.free();
  }
}
const m = new Machine(0.36);
stock(m);
for (let i = 0; i < 24; i++) {
  if (!m.toys.length) stock(m);
  const t = m.toys[i % m.toys.length],
    p = t.body.translation();
  run(m, "repeat", prizes.indexOf(t.spec), p.x + (i % 3 === 0 ? 0.24 : 0), p.z);
}
m.world.free();
writeFileSync("captures/trials.json", JSON.stringify(rows));
for (const name of new Set(rows.map((r) => r.caseName))) {
  const g = rows.filter((r) => r.caseName === name);
  console.log(
    name,
    g.length,
    ...[
      (r) => r.awards.includes(r.target),
      (r) => r.awards.length,
      (r) => r.anomaly,
      (r) => r.simultaneous >= 2,
      (r) => Object.keys(r.slips).length,
      (r) => r.rimOut,
    ].map((f) => g.filter(f).length),
  );
}
assert(!rows.some((r) => r.anomaly));
// A fully open pad used to compress this stacked frog by over 12 cm.
// Test both placing the carriage directly and driving it across the bed.
for (const name of ["buried-90", "approach-buried-90"]) {
  const pinch = rows.find((r) => r.caseName === name && r.aim[0] === -0.045);
  assert(pinch && pinch.lateGap < 0.08, name + " pinned the frog during lift");
}

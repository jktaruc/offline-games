import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 } from "three";
import { Machine, dt } from "../src/machine.ts";
import { prizes } from "../src/prizes.ts";
import { fill } from "../tests/classic.ts";
await R.init();
const rows = [];
const round = (x) => +x.toFixed(4);
function turn(m, turns, ticks = 100) {
  for (let n = 0; n < ticks; n++) {
    if (n % 20 === 0 && n < 20 * turns) assert(m.turn());
    m.step();
  }
}
function run(m, layout, target, turns, x, z, push = 0) {
  const toys = m.toys.slice();
  const centres = toys.map((t) => t.body.worldCom());
  const t = toys[target];
  const origin = centres[target];
  const q = t.body.rotation();
  const start = [origin.x, origin.y, origin.z, q.x, q.y, q.z, q.w].map(round);
  const error = round(Math.hypot(m.claw.x - origin.x, m.claw.z - origin.z));
  const bodies = m.world.bodies.len();
  assert(m.drop());
  let n = 0,
    startTouch = -1,
    peak = 0,
    pads = 0,
    carried = false,
    maxPush = 0;
  for (; !m.ready && n < 1100; n++) {
    if (startTouch < 0 && m.state === "CONTACT") startTouch = n;
    m.step(startTouch < 0 ? 0 : push, 0);
    if (m.toys.includes(t)) {
      const p = t.body.worldCom();
      peak = Math.max(peak, p.y - origin.y);
      if (m.state === "TRANSPORTING" && p.y - origin.y > 0.18) carried = true;
      if (m.state === "GRIPPING" && m.clock < 2 * dt)
        pads = Math.max(pads, m.contacts(t).size);
    }
  }
  const removed = toys.filter((t) => !m.toys.includes(t));
  // Use instance identity. The full bed has multiple physical copies of some designs.
  const award = removed.includes(t);
  const shifts = toys.map((o, i) => {
    if (removed.includes(o)) return null;
    const p = o.body.worldCom(),
      c = centres[i];
    return round(Math.hypot(p.x - c.x, p.z - c.z));
  });
  maxPush = Math.max(...shifts.map((s) => s ?? 0));
  const anomaly =
    !m.ready ||
    m.recovered > 0 ||
    m.grips.length > 0 ||
    m.world.bodies.len() + removed.length !== bodies ||
    removed
      .map((o) => o.spec.id)
      .sort()
      .join() !== m.awards.slice().sort().join() ||
    m.nudgeTravel > 0.15001 ||
    m.toys.some((t) => {
      const p = t.body.worldCom();
      return (
        !Number.isFinite(p.x + p.y + p.z) ||
        Math.abs(p.x) > 1.51 ||
        Math.abs(p.z) > 1.12
      );
    });
  rows.push({
    layout,
    id: t.spec.id,
    target,
    start,
    angle: 30 * turns,
    aim: [x, z].map(round),
    error,
    push,
    travel: round(m.nudgeTravel),
    pads,
    peak: round(peak),
    carried,
    award,
    delivered: m.awards.slice(),
    shift: shifts[target],
    maxPush,
    seconds: round(n * dt),
    anomaly,
  });
  m.world.free();
}
function stats() {
  mkdirSync("captures", { recursive: true });
  writeFileSync("captures/angles.json", JSON.stringify(rows));
  for (const group of new Set(rows.map((r) => r.layout))) {
    const g = rows.filter((r) => r.layout === group);
    console.log(
      group,
      g.length,
      "target, any, shift>=8.5cm without award, anomalies",
      ...[
        (r) => r.award,
        (r) => r.delivered.length,
        (r) => !r.delivered.length && r.maxPush >= 0.085,
        (r) => r.anomaly,
      ].map((f) => g.filter(f).length),
      "targets by wrist angle",
      [0, 30, 60, 90].map(
        (a) => g.filter((r) => r.angle === a && r.award).length,
      ),
    );
  }
}
for (let k = 0; k < 4; k++) {
  for (const spec of prizes)
    for (let j = 0; j < 5; j++) {
      // Keep this lying toy clear of the chute wall. Centre on the actual
      // settled mass with up to 9 cm of lateral offset. The rail may
      // still limit depth, so log the actual position after clamping.
      const m = new Machine();
      const toy = m.add(spec, 0.5, 0.57, 0.365);
      toy.body.setRotation(
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2),
        true,
      );
      turn(m, k);
      const c = toy.body.worldCom(),
        x = c.x + (j - 2) * 0.045,
        z = c.z;
      m.aim(x, z);
      run(m, "side", 0, k, m.claw.x, m.claw.z);
    }
}
for (let k = 0; k < 4; k++) {
  for (let i = 0; i < 17; i++)
    for (const push of [0, i % 2 ? -1 : 1]) {
      const m = new Machine();
      fill(m);
      turn(m, k);
      assert.equal(m.toys.length, 17);
      assert(!m.awards.length);
      const p = m.toys[i].body.worldCom();
      const from = m.claw.clone(),
        ticks = Math.ceil(Math.hypot(p.x - from.x, p.z - from.z) / (0.78 * dt));
      for (let j = 1; j <= ticks; j++) {
        m.aim(
          from.x + ((p.x - from.x) * j) / ticks,
          from.z + ((p.z - from.z) * j) / ticks,
        );
        m.step();
      }
      assert(!m.awards.length);
      run(m, push ? "nudge" : "packed", i, k, m.claw.x, m.claw.z, push);
    }
}
// Change the pile with a real opening drop, then compare the exposed
// panda and the four toys on top at every angle in fresh worlds.
for (let k = 0; k < 4; k++)
  for (const i of [1, 13, 14, 15, 16]) {
    const m = new Machine();
    fill(m);
    const next = m.toys[i];
    for (let n = 0; n < 70; n++) {
      m.aim(0, 0.12 + n * 0.78 * dt);
      m.step();
    }
    assert(m.drop());
    for (let n = 0; n < 1100 && !m.ready; n++) m.step();
    assert.deepEqual(m.awards, ["bear"]);
    assert(m.ready && m.toys.includes(next));
    turn(m, k);
    const p = next.body.worldCom(),
      from = m.claw.clone(),
      ticks = Math.ceil(Math.hypot(p.x - from.x, p.z - from.z) / (0.78 * dt));
    for (let j = 1; j <= ticks; j++) {
      m.aim(
        from.x + ((p.x - from.x) * j) / ticks,
        from.z + ((p.z - from.z) * j) / ticks,
      );
      m.step();
    }
    run(m, "after-bear", m.toys.indexOf(next), k, m.claw.x, m.claw.z);
  }
stats();
assert(!rows.some((r) => r.anomaly));

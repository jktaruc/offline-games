import { Machine, dt } from "../src/machine.ts";
import { loadPile, pileRandom } from "../src/bed.ts";
import R from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";
import fs from "node:fs";
await R.init();
fs.mkdirSync("captures", { recursive: true });
const rows = [];
for (let i = 0; i < 40; i++)
  for (const offset of [0, 0.3]) {
    const m = new Machine();
    loadPile(m, i, pileRandom(i + 124));
    for (let n = 0; n < 170; n++) m.step();
    const t = m.toys[0],
      p = t.body.worldCom(),
      q = t.body.rotation();
    const x = p.x + offset,
      from = m.claw.clone(),
      ticks = Math.ceil(Math.hypot(x - from.x, p.z - from.z) / (0.78 * dt));
    for (let n = 1; n <= ticks; n++) {
      m.aim(
        from.x + ((x - from.x) * n) / ticks,
        from.z + ((p.z - from.z) * n) / ticks,
      );
      m.step();
    }
    const aim = m.claw.clone();
    assert(m.drop());
    let k = 0,
      peak = 0;
    while (!m.ready && k++ < 1100) {
      m.step();
      if (m.toys.includes(t)) peak = Math.max(peak, t.body.worldCom().y - p.y);
    }
    assert(
      m.ready &&
        !m.grips.length &&
        !m.recovered &&
        m.toys.length === 17 - m.awards.length,
    );
    rows.push({
      pile: i,
      target: t.spec.id,
      offset,
      start: [p.x, p.y, p.z],
      orientation: [q.x, q.y, q.z, q.w],
      aim: [aim.x, aim.z],
      error: Math.hypot(aim.x - p.x, aim.z - p.z),
      peak,
      seconds: k * dt,
      won: !m.toys.includes(t),
      awards: m.awards,
    });
    m.world.free();
  }
fs.writeFileSync("captures/openers.json", JSON.stringify(rows));
for (const v of [0, 0.3]) {
  const group = rows.filter((r) => r.offset === v);
  console.log(
    v,
    group.filter((r) => r.won).length,
    group.filter((r) => r.awards.length).length,
    group.flatMap((r) => r.awards).length,
  );
}

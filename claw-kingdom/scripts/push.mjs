import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Machine, dt } from "../src/machine.ts";
import { Quaternion, Vector3 } from "three";
import { prizes } from "../src/prizes.ts";
await R.init();
// Intentionally straddle a flank of a lying toy. Compare steering and
// releasing the stick from the same pose, including both approaches.
const results = [];
for (const spec of prizes)
  for (const side of [-1, 1])
    for (const input of [0, 1, -1]) {
      const m = new Machine();
      const toy = m.add(
        spec,
        0.56,
        0.57,
        0.365,
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2),
      );
      for (let i = 0; i < 100; i++) m.step();
      const p = toy.body.worldCom();
      m.aim(p.x + side * 0.24, p.z);
      m.step();
      const initial = [p.x, p.y, p.z],
        q = toy.body.rotation(),
        aim = [m.claw.x, m.claw.z];
      assert(m.drop());
      let n = 0,
        peak = 0,
        contacts = 0;
      while (!m.ready && n++ < 1100) {
        m.step(n < 10 ? 0 : input * side, 0);
        if (m.toys.length) {
          peak = Math.max(peak, toy.body.worldCom().y - p.y);
          if (m.state === "GRIPPING")
            contacts = Math.max(contacts, m.contacts(toy).size);
        }
      }
      const end = m.toys.length ? toy.body.worldCom() : null;
      assert(m.ready && !m.recovered && m.nudgeTravel <= 0.15001);
      results.push({
        id: spec.id,
        side,
        input,
        initial,
        orientation: [q.x, q.y, q.z, q.w],
        aim,
        travel: m.nudgeTravel,
        dx: end ? end.x - p.x : null,
        dz: end ? end.z - p.z : null,
        contacts,
        peak,
        seconds: n * dt,
        awards: m.awards,
      });
      m.world.free();
    }
mkdirSync("captures", { recursive: true });
writeFileSync("captures/push.json", JSON.stringify(results));
for (const input of [0, 1, -1]) {
  const batch = results.filter((r) => r.input === input);
  console.log(
    input,
    batch.length,
    batch.filter((r) => r.travel > 0.01).length,
    batch.filter((r) => r.awards.length).length,
    batch.filter((r) => r.dx !== null && Math.hypot(r.dx, r.dz) > 0.085).length,
  );
}

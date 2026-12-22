// Offline authoring. Settle the stack here so phones need only a few warm-up ticks.
// Run with Node 24 from claw-kingdom. No attempts or deliveries inform selection.
import { writeFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { Machine } from "../src/machine.ts";
import { prizes } from "../src/prizes.ts";
import { Euler, Quaternion, Vector3, MathUtils } from "three";
await R.init();
let seed = 1468;
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
const between = (lo, hi) => lo + (hi - lo) * random();
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[j], a[i]] = [a[i], a[j]];
  }
  return a;
}
function pack(m, lesson) {
  // Park away from the loading area, above the empty well.
  m.aim(-1.035, 0.635);
  m.step();
  const ids = prizes.map((p, i) => i);
  const extra = shuffle(ids.slice()).slice(0, 7);
  const pieces = shuffle([...ids, ...extra]);
  if (lesson) pieces.unshift(...pieces.splice(pieces.indexOf(0), 1));
  const rad = MathUtils.degToRad;
  function put(x, z, floor, roll, yaw, pitch) {
    const spec = prizes[pieces.shift()];
    const q = new Quaternion().setFromEuler(
      new Euler(rad(pitch), rad(yaw), rad(roll), "YXZ"),
    );
    const low = Math.min(
      ...spec.balls.map(
        ([x, y, z, r]) => new Vector3(x, y, z).applyQuaternion(q).y - r,
      ),
    );
    const p = new Vector3(0, spec.com, 0).applyQuaternion(q);
    m.add(spec, x - p.x, z - p.z, floor + 0.01 - low, q);
  }
  for (let i = 0; i < 3; i++) {
    if (i === 0 && lesson)
      put(
        between(-0.04, 0.04),
        between(0.598, 0.675),
        0,
        0,
        between(-22, 22),
        0,
      );
    else
      put(
        -0.089 + i * 0.607 + between(-0.053, 0.053),
        between(0.57, 0.75),
        0,
        between(-56, 56),
        between(-52, 37),
        between(-20, 4),
      );
  }
  for (let j = 0; j < 2; j++)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.592 + between(-0.043, 0.043);
      put(
        x,
        (j ? -0.75 : -0.128) + between(-0.047, 0.047),
        j ? 0.2 : 0.118,
        between(-21, 21),
        between(-39, 39) - x * 9,
        between(-21, 6),
      );
    }
  for (let i = 0; i < 130; i++) m.step();
  for (let i = 0; i < 4; i++) {
    const x = -1.0 + 0.67 * i + between(-0.064, 0.064);
    put(
      x,
      between(-0.55, -0.23),
      between(1.13, 1.26),
      between(61, 108) * (random() < 0.5 ? 1 : -1),
      between(-41, 41) - x * 12,
      between(-38, -5),
    );
  }
  for (let i = 0; i < 410; i++) m.step();
  if (m.toys.length !== 17 || m.recovered) return "lost";
  let tilted = 0,
    upper = 0,
    high = 0;
  const result = [];
  for (const { spec, body: b } of m.toys) {
    if (!b.isSleeping()) return "awake";
    const p = b.translation(),
      q = b.rotation(),
      c = b.worldCom();
    if (c.x < -0.5 && c.z > 0.07) return "lip";
    for (let i = 0; i < b.numColliders(); i++) {
      const col = b.collider(i);
      high = Math.max(high, col.translation().y + col.radius());
    }
    if (c.y > 0.6) upper++;
    if (Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) < 0.68) tilted++;
    result.push([
      spec.id,
      ...[p.x, p.y, p.z, q.x, q.y, q.z, q.w].map((n) => +n.toFixed(5)),
    ]);
  }
  if (high > 1.278) return "clearance";
  if (tilted < 3 || upper < 3) return "flat";
  if (lesson) {
    const [first, ...others] = m.toys.map((t) => t.body.worldCom());
    if (
      Math.abs(first.x) > 0.052 ||
      Math.abs(first.z - 0.64) > 0.058 ||
      first.y > 0.254 ||
      others.some((p) => Math.hypot(p.x, p.z - 0.64) < 0.567)
    )
      return "opening";
  }
  return result;
}
const beds = [],
  reasons = {};
for (let i = 0; i < 600 && beds.length < 40; i++) {
  const m = new Machine();
  const pile = pack(m, beds.length < 8);
  m.world.free();
  if (Array.isArray(pile)) beds.push(pile);
  else reasons[pile] = (reasons[pile] || 0) + 1;
  if (i % 25 === 24) console.log(i + 1, beds.length, reasons);
}
if (beds.length !== 40) throw Error("Insufficient settled piles");
writeFileSync(
  "src/piles.json",
  "[\n" + beds.map((p) => JSON.stringify(p)).join(",\n") + "\n]\n",
);
console.log(beds.length, reasons);

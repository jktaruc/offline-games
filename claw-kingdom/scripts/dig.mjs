// Compare the same covered prize in the same settled pile with and without
// a steering input. Body identity matters because some toys are duplicates.
import R from "@dimforge/rapier3d-compat";
import { loadPile, pileRandom } from "../src/bed.ts";
import { Machine, dt } from "../src/machine.ts";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
await R.init();
const rows = [];
function centre(t) {
  return t.body.worldCom();
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const round = (x) => +x.toFixed(4);
const vec = (p) => [p.x, p.y, p.z].map(round);
function obstruction(under, top) {
  const at = under.body.collider(2).translation();
  if (centre(top).y - centre(under).y < 0.28) return -1;
  // A positive value means a higher head or torso covers the vertical
  // line through the target's head, expanded by one pad radius.
  return Math.max(
    ...[0, 2].map((i) => {
      const c = top.body.collider(i);
      return c.translation().y > at.y + 0.13
        ? c.radius() + 0.029 - distance(c.translation(), at)
        : -1;
    }),
  );
}
function covered(m) {
  return m.toys
    .flatMap((t) =>
      m.toys
        .filter((b) => b !== t && obstruction(t, b) > 0)
        .map((b) => ({ t, b, over: obstruction(t, b) })),
    )
    .sort((a, b) => b.over - a.over);
}
function drop(m, angle, toy, dx, dz, steer, layout, stage, t, b) {
  const list = m.toys.slice(),
    before = centre(toy),
    target = centre(t);
  const cover = () =>
    m.toys.includes(t) && m.toys.some((o) => o !== t && obstruction(t, o) > 0);
  const initialCover = cover(),
    q = t.body.rotation(),
    block = m.toys.includes(b) ? centre(b) : null;
  for (let i = 0; i < angle; i++) {
    assert(m.turn());
    while (m.turning) m.step();
  }
  const from = m.claw.clone(),
    x = before.x + dx,
    z = before.z + dz;
  const ticks = Math.ceil(Math.hypot(x - from.x, z - from.z) / (0.78 * dt));
  for (let i = 1; i <= ticks; i++) {
    m.aim(
      from.x + ((x - from.x) * i) / ticks,
      from.z + ((z - from.z) * i) / ticks,
    );
    m.step();
  }
  const aim = vec(m.claw);
  assert(m.drop());
  let n = 0,
    peak = 0,
    clutter = 0,
    contact = 0;
  for (; !m.ready && n < 1100; n++) {
    m.step(0, steer && (stage === 1 || stage === 4) && n > 8 ? 1 : 0);
    if (m.state === "CONTACT" || m.state === "CLOSING") {
      contact++;
      if (m.toys.filter((o) => m.contacts(o, 0.006).size).length >= 2)
        clutter++;
    }
    if (m.toys.includes(t)) peak = Math.max(peak, centre(t).y - target.y);
  }
  const removed = list.filter((o) => !m.toys.includes(o));
  assert.deepEqual(
    removed.map((o) => o.spec.id).sort(),
    m.awards.slice().sort(),
  );
  assert(m.ready && !m.grips.length && m.recovered === 0);
  assert.equal(m.world.bodies.len(), 10 + m.toys.length);
  assert(m.nudgeTravel <= 0.15001);
  for (const o of m.toys) {
    const c = centre(o);
    assert(
      Math.abs(c.x) < 1.51 && Math.abs(c.z) < 1.12 && Number.isFinite(c.y),
    );
  }
  const cleared = initialCover && m.toys.includes(t) && !cover();
  rows.push({
    layout,
    steer,
    stage,
    under: t.spec.id,
    over: b.spec.id,
    initialCover,
    aim,
    turn: angle * 30,
    initial: vec(target),
    orientation: [q.x, q.y, q.z, q.w].map(round),
    error: round(Math.hypot(aim[0] - before.x, aim[2] - before.z)),
    angleTarget: toy.spec.id,
    clutter,
    contact,
    travel: round(m.nudgeTravel),
    shift:
      block && m.toys.includes(b) ? round(distance(block, centre(b))) : null,
    removedCover: removed.includes(b),
    cleared,
    peak: round(peak),
    lifted: m.lifted,
    won: removed.includes(t),
    awards: m.awards.slice(),
    seconds: round(n * dt),
  });
}
for (let i = 0; i < 40; i++) {
  for (const steer of [false, true]) {
    const m = new Machine();
    loadPile(m, i, pileRandom(i + 124));
    for (let n = 0; n < 170; n++) m.step();
    assert(!m.awards.length && m.toys.length === 17);
    const options = covered(m);
    if (options.length) {
      const { t, b } =
        options.find(
          (o) =>
            Math.abs(centre(o.t).x) < 1.06 && Math.abs(centre(o.t).z) < 0.68,
        ) ?? options[0];
      drop(m, i % 4, b, 0, -0.115, steer, i, 1, t, b);
      if (m.toys.includes(t)) drop(m, 1, t, 0, 0, steer, i, 2, t, b);
      if (m.toys.includes(t)) drop(m, 2, t, 0, 0, steer, i, 3, t, b);
      // A second pass. Move the highest remaining obstruction or try
      // pulling the original prize away from the back rail.
      if (m.toys.includes(t)) {
        const next = covered(m).find((o) => o.t === t)?.b ?? t;
        drop(m, 1, next, 0, -0.09, steer, i, 4, t, b);
      }
      if (m.toys.includes(t)) drop(m, 2, t, 0, 0, steer, i, 5, t, b);
      if (m.toys.includes(t)) {
        const p = centre(t),
          head = t.body.collider(2).translation();
        drop(
          m,
          1,
          t,
          (head.x - p.x) / 2,
          (head.z - p.z) / 2,
          steer,
          i,
          6,
          t,
          b,
        );
      }
    }
    m.world.free();
  }
  if (i % 10 === 9) console.log("tested", i + 1, rows.length);
}
mkdirSync("captures", { recursive: true });
writeFileSync("captures/dig.json", JSON.stringify(rows));
for (const steer of [false, true]) {
  const group = rows.filter((r) => r.steer === steer);
  const first = group.filter((r) => r.stage === 1);
  console.log({
    steer,
    piles: first.length,
    drops: group.length,
    delivered: group.filter((r) => r.awards.length).length,
    prizes: group.flatMap((r) => r.awards).length,
    cleared: first.filter((r) => r.cleared).length,
    shifted: first.filter((r) => r.shift >= 0.085).length,
    removed: first.filter((r) => r.removedCover).length,
    moved: first.filter((r) => r.travel > 0).length,
    contact: first.filter((r) => r.clutter).length,
    won: group.filter((r) => r.won).map((r) => [r.layout, r.stage]),
  });
}

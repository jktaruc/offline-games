// Measure moving vertices in the animal's frame, independent of chase-camera yaw.
// The bank tests remove the torso rotation while preserving local wing trim.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const THREE = require("../../parramatta-park-v2/three.min.js");
const scope = vm.createContext({ THREE });
for (const name of [
  "../wild-parramatta-park/cockatoo.js",
  "flying-fox.js",
  "flock.js",
  "species.js",
])
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", name), "utf8"), scope);
const profiles = vm.runInContext("wildlife", scope);
function symmetry(name, pose, tips, tolerance = 0.0001) {
  let worst = 0,
    low = Infinity,
    high = -Infinity;
  for (let i = 0; i < 180; i++) {
    pose(i / 60);
    const [a, b] = tips();
    worst = Math.max(worst, Math.abs(a.y - b.y), Math.abs(a.x + b.x), Math.abs(a.z - b.z));
    low = Math.min(low, a.y);
    high = Math.max(high, a.y);
  }
  console.log(
    name,
    "maximum mirror error (mm)",
    Math.round(worst * 1000),
    "stroke height (mm)",
    Math.round((high - low) * 1000),
  );
  assert.ok(worst < tolerance, name + " left and right wing strokes diverged");
  assert.ok(high - low > 0.16, name + " wings must actually flap");
}
function outer(mesh) {
  const pos = mesh.geometry.attributes.position;
  let i = 0;
  for (let k = 1; k < pos.count; k++) if (pos.getX(k) > pos.getX(i)) i = k;
  return new THREE.Vector3().fromBufferAttribute(pos, i);
}
for (const id of ["cockatoo", "fox"])
  for (const roll of [0, 0.45])
    test(id + " wings · roll " + roll, () => {
      const rig = profiles[id].model(new THREE.Scene());
      const body = rig.root.children[0];
      let tips;
      if (id === "cockatoo") {
        const hands = body.children.filter((a) => a.children[0]?.isGroup).map((a) => a.children[0]);
        const tip = outer(hands[0].children[0]);
        tips = () => hands.map((h) => body.worldToLocal(h.localToWorld(tip.clone())));
      } else {
        const webs = body.children.filter(
          (m) => m.isMesh && m.geometry.attributes.position.count === 49 * 13,
        );
        tips = () =>
          webs.map((m) =>
            new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, 48 * 13),
          );
      }
      symmetry(
        id + " " + roll,
        (t) => {
          rig.pose(1 / 60, t, false, true, 0, roll, 0.15, false);
          rig.root.updateMatrixWorld(true);
        },
        tips,
        roll ? 0.055 : 0.0001,
      );
    });
test("each flock companion mirrors its own wingbeat", () => {
  const scene = new THREE.Scene();
  const flock = scope.makeFlock({ scene, H: () => 0, obstacle: () => -Infinity });
  for (const bird of scene.children) {
    const tip = outer(bird.children[0].children[0]);
    symmetry(
      "companion",
      (t) => {
        flock(1 / 60, new THREE.Vector3(0, 10, -9 * t), 0, false, true);
        scene.updateMatrixWorld(true);
      },
      () =>
        bird.children.map((arm) => bird.worldToLocal(arm.children[0].localToWorld(tip.clone()))),
    );
  }
});

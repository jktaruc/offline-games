// The physics tests sample the V2 elevation triangles used in the game.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const THREE = require("../../parramatta-park-v2/three.min.js");
const { LivingWorld } = require("../simulation.js");
const { duck } = require("../species.js");
const { FieldJournal, readBackup } = require("../progression.js");
const ctx = vm.createContext({ THREE });
for (const name of ["motion", "river", "coat", "duck"])
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", name + ".js"), "utf8"), ctx);
const { riverBeds, swimmingChannel, flightMargin } = vm.runInContext(
  "({riverBeds,swimmingChannel,flightMargin})",
  ctx,
);
const tile = fs.readFileSync(path.resolve(__dirname, "../../parramatta-park-v2/relief.bin"));
const terrain = (x, z) => {
  const u = (x - 64) / 4,
    v = z / 4,
    i = Math.floor(u) + 129 * Math.floor(v),
    a = u % 1,
    b = v % 1;
  const h = (k) => tile.readInt16LE((i + k) * 2) / 100;
  return a + b <= 1
    ? h(0) * (1 - a - b) + h(1) * a + h(129) * b
    : h(130) * (a + b - 1) + h(129) * (1 - a) + h(1) * (1 - b);
};
const channel = swimmingChannel(
  {
    H: terrain,
    obstacle: (x, z) => (Math.abs(x - 222.9 + 0.418 * (z - 98.25)) < 1.4 ? 3 : -Infinity),
  },
  flightMargin,
);
test("All five feeding patches have take-off clearance and room to paddle", () => {
  for (const [x, z, yaw] of riverBeds) {
    assert.ok(channel.wet(x, z));
    const h = channel.runway({ x, z }, yaw);
    assert.ok(Number.isFinite(h));
    for (let r = 0; r <= 8; r += 0.1)
      assert.ok(channel.wet(x + Math.sin(h) * r, z - Math.cos(h) * r));
  }
  assert.equal(channel.runway({ x: 222.9, z: 98.25 }, 0), null);
  assert.equal(channel.wet(192, 116), false);
  assert.equal(channel.wet(120, 45), false);
});
test("Return approaches find wet sites from the treetops, lawns and flight limits", () => {
  for (const [x, z] of [
    [125, 33],
    [192, 96],
    [223, 98],
    [254, 199],
    [514, 345],
    [410, 240],
    [163, 75],
    [330, 128],
  ]) {
    for (let k = 0; k < 8; k++) {
      const target = channel.landing(new THREE.Vector3(x, 24, z), (k * Math.PI) / 4);
      assert.ok(target && channel.wet(target.x, target.z));
      assert.equal(target.y, -0.4);
      assert.ok(Math.abs(target.x - 222.9 + 0.418 * (target.z - 98.25)) >= 1.4);
    }
  }
});
test("Existing v2 backups survive and duck meals, water positions and records stay independent", () => {
  const old = {
    game: "through-wild-eyes",
    version: 2,
    adventures: { version: 1 },
    progression: new FieldJournal(),
    prefs: {
      animal: "cockatoo",
      quality: 1,
      living: true,
      adventure: false,
      extraMode: "",
      sound: false,
      reduced: false,
      left: false,
      sensitivity: 1,
      difficulty: "normal",
    },
  };
  delete old.progression.duck;
  old.progression.cockatoo.meals = 9;
  const save = readBackup(JSON.stringify(old));
  const journal = new FieldJournal(save.progression);
  assert.equal(journal.duck.meals, 0);
  const world = new LivingWorld();
  world.select(duck);
  world.animal.pond = [192, 96, -1.5];
  world.animal.beds = { 0: world.minutes + 120 };
  world.visit(0);
  journal.duck.meals = 1;
  journal.duck.swim = 23.25;
  save.prefs.animal = "duck";
  save.progression = journal;
  save.world = world.snapshot();
  const restored = readBackup(JSON.stringify(save)),
    after = new LivingWorld(restored.world);
  after.select(duck);
  assert.deepEqual(after.animal.pond, world.animal.pond);
  assert.deepEqual(after.animal.beds, world.animal.beds);
  assert.equal(restored.progression.cockatoo.meals, 9);
  assert.equal(restored.progression.duck.swim, 23.25);
  for (const bad of [
    [1, 2, 3, 4],
    ["a", 3, 2],
    [192, 96, Math.PI + 1],
  ]) {
    save.world.slots.duck.pond = bad;
    assert.throws(() => readBackup(JSON.stringify(save)));
  }
});
test("Family swimming loops leave room for turns, banks and the footbridge", () => {
  const paths = ctx.duckRoutes();
  assert.equal(paths.length, 5);
  for (const path of paths) {
    for (let i = 0; i < 360; i++) {
      const p = path.getPointAt(i / 360);
      const t = path.getTangentAt(i / 360);
      for (const offset of [-1.5, 0, 1.4, 2.5]) {
        const x = p.x - t.z * offset, z = p.z + t.x * offset;
        assert.ok(channel.wet(x, z));
        assert.ok(Math.abs(x - 222.9 + 0.418 * (z - 98.25)) > 5);
      }
    }
  }
});
function riverScene() {
  const scene = new THREE.Scene();
  scene.userData.duckMaterial = new THREE.MeshBasicMaterial(); // no canvas in Node
  return scene;
}
test("Roaming families swim in three reusable batches and disappear away from the river", () => {
  const scene = riverScene();
  const families = ctx.swimmingFamilies({ scene, quality: 0 });
  const house = new THREE.Vector3(250, 18, 234), river = new THREE.Vector3(216, 8, 125);
  families.draw(house, 0);
  assert.equal(scene.children.length, 0);
  families.hide();
  families.draw(river, 0);
  const [adults, chicks, wakes] = scene.children;
  const mat = new THREE.Matrix4();
  const first = adults.instanceMatrix.array.slice(12, 15);
  for (let i = 1; i <= 320; i++) {
    families.draw(river, i / 2);
    const groups = adults.count / 2;
    assert.ok(groups > 0 && groups < 5);
    assert.equal(chicks.count, 3 * groups);
    assert.equal(wakes.count, 5 * groups);
    for (const mesh of scene.children) {
      assert.ok(mesh.isInstancedMesh && mesh.visible);
      for (let n = 0; n < mesh.count; n++) {
        mesh.getMatrixAt(n, mat);
        assert.ok(channel.wet(mat.elements[12], mat.elements[14]));
        assert.ok(Math.abs(mat.elements[13] + 0.4) < 0.03);
      }
    }
  }
  assert.notDeepEqual(adults.instanceMatrix.array.slice(12, 15), first);
  families.draw(house, 161);
  assert.ok(scene.children.every(m => !m.visible));
  families.hide();
  families.draw(river, 0);
  assert.equal(scene.children.length, 3);
  assert.deepEqual(adults.instanceMatrix.array.slice(12, 15), first);
  families.hide();
  assert.ok(scene.children.every(m => !m.visible));
});
test("Passing families leave the player and its short brood trail room at Bend and Inlet", () => {
  const scene = riverScene();
  const families = ctx.swimmingFamilies({ scene, quality: 0 });
  const matrix = new THREE.Matrix4(), bird = new THREE.Vector3();
  for (const [x, z, yaw] of [riverBeds[0], riverBeds[2]]) {
    families.hide();
    const player = new THREE.Vector3(x, -0.4, z);
    const forward = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
    const trail = new THREE.Vector3();
    let nearest = Infinity;
    for (let i = 0; i <= 120; ++i) {
      const time = i / 20;
      player.set(x, -0.4, z).addScaledVector(forward, 2 * time);
      trail.copy(player).addScaledVector(forward, -0.8);
      families.draw(player, time, true);
      for (const mesh of scene.children.slice(0, 2)) {
        for (let k = 0; k < mesh.count; k++) {
          mesh.getMatrixAt(k, matrix);
          bird.setFromMatrixPosition(matrix);
          assert.ok(channel.wet(bird.x, bird.z));
          nearest = Math.min(nearest, bird.distanceTo(player), bird.distanceTo(trail));
        }
      }
    }
    assert.ok(nearest > 0.85 && nearest < 4, `closest bird was ${nearest} m away`);
  }
});

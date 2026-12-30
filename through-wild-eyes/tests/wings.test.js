// Measure moving vertices in the animal's frame, independent of chase-camera yaw.
// The bank tests remove the torso rotation while preserving local wing trim.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const THREE = require("../../parramatta-park-v2/three.min.js");
const scope = vm.createContext({ THREE });
for (const name of ["coat.js", "cockatoo.js", "flying-fox.js", "flock.js", "species.js"])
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
  for (const young of [false, true])
    for (const roll of [0, 0.45])
      test(id + (young ? " juvenile" : " adult") + " wings · roll " + roll, () => {
        const rig = profiles[id].model(new THREE.Scene(), young);
        const body = rig.root.children[0];
        let tips;
        if (id === "cockatoo") {
          const hands = body.children
            .filter((a) => a.children[0]?.isGroup)
            .map((a) => a.children[0]);
          const tip = outer(hands[0].children[0]);
          tips = () => hands.map((h) => body.worldToLocal(h.localToWorld(tip.clone())));
        } else {
          const webs = body.children.filter((m) => m.name === "patagium");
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

test("Juveniles have different geometry, reuse their rig and share the coat material", () => {
  const park = { scene: new THREE.Scene(), rigs: new Map() };
  const materials = new Set();
  for (const id of ["cockatoo", "fox"]) {
    const adult = scope.animalRig(park, profiles[id], false);
    const young = scope.animalRig(park, profiles[id], true);
    assert.equal(scope.animalRig(park, profiles[id], true), young);
    assert.notEqual(young, adult);
    assert.notDeepEqual(young.head.scale.toArray(), adult.head.scale.toArray());
    for (const rig of [adult, young]) {
      rig.pose(1, 0, true, false, 0, 0, 0, false);
      for (let k = 0; k < 40; k++) rig.pose(1 / 60, k / 60, false, true, 0, 0.15, -0.11, false);
      rig.root.traverse((m) => {
        if (!m.isMesh) return;
        materials.add(m.material);
        for (const attribute of Object.values(m.geometry.attributes)) {
          assert.ok(attribute.array.every(Number.isFinite));
          assert.equal(attribute.count, m.geometry.attributes.position.count);
        }
        assert.ok(m.geometry.index.array.every((i) => i < m.geometry.attributes.position.count));
      });
      rig.pose(0.05, 1, true, false, 0, 0, 0, true);
      assert.equal(rig.root.visible, false);
    }
  }
  assert.equal(park.rigs.size, 4);
  assert.equal(materials.size, 1);
  assert.equal(park.scene.userData.coat.uniforms.ready.value, 0);
});
test("Folded flying fox membranes stay still while the head looks around", () => {
  const rig = profiles.fox.model(new THREE.Scene());
  const web = rig.root.getObjectByName("patagium").geometry.attributes.position;
  rig.pose(1, 0.2, true, false, 0, 0, 0, false);
  const version = web.version,
    gaze = rig.head.rotation.y;
  for (let t = 1; t <= 60; t++) rig.pose(1 / 60, t / 60, true, false, 0, 0, 0, false);
  assert.equal(web.version, version);
  assert.notEqual(rig.head.rotation.y, gaze);
  rig.pose(0.05, 1.05, false, true, 0, 0, 0.1, false);
  assert.ok(web.version > version);
});

test("Pip follows the seven-second idle, blinking without shifting the grip", () => {
  const { root, head, pose } = profiles.cockatoo.model(new THREE.Scene(), false);
  const crest = root.getObjectByName("Pip crest");
  const toes = root.getObjectByName("Pip toes");
  const eyes = root.getObjectByName("Pip eyes");
  const vanes = crest.children[0].geometry.attributes.position;
  // Furthest swept-back vertex in the resting pose belongs to the longest plume.
  let tip = 0;
  for (let i = 1; i < vanes.count; i++) if (vanes.getZ(i) > vanes.getZ(tip)) tip = i;
  const tipHeight = () => vanes.getY(tip);
  const samples = [];
  for (let i = 0; i <= 210; i++) {
    pose(1 / 30, i / 30, true, false, 0, 0, 0, false);
    root.updateMatrixWorld(true);
    samples.push({
      head: head.matrixWorld.toArray(),
      crest: crest.matrixWorld.toArray(),
      tip: tipHeight(),
      grip: toes.matrixWorld.toArray(),
      open: eyes.scale.y,
    });
  }
  const first = samples[0];
  assert.deepEqual(samples[210], first);
  assert.deepEqual(
    samples.flatMap((p, i) => (p.open < 0.04 ? [i] : [])),
    [46, 125, 160],
  );
  assert.ok(samples.every((p) => p.grip.every((n, i) => n === first.grip[i])));
  assert.ok(samples[159].head[13] < first.head[13] - 0.008);
  assert.ok(samples[92].head[13] > first.head[13] + 0.005);
  assert.ok(samples[46].crest[14] < first.crest[14] - 0.007);
  assert.ok(first.tip < 0.01 && samples[92].tip > 0.08);
  assert.ok(samples.filter((p) => p.tip < 0.01).length > 140);
  for (let i = 1; i < samples.length; i++)
    assert.ok(Math.abs(samples[i].tip - samples[i - 1].tip) < 0.015);
  pose(1, 92 / 30, false, true, 0, 0, 0, false);
  assert.equal(tipHeight(), first.tip, "the crest folds in flight even at the alert beat");
  pose(1, 0, true, false, 0, 0, 0, false, true);
  assert.ok(toes.scale.y < 0.25);
  root.updateMatrixWorld(true);
  const tail = root.children[0].children[0];
  assert.ok(new THREE.Box3().setFromObject(tail).min.y > 0, "tail should clear the ground");
  pose(1, 0, true, false, 0, 0, 0, false);
  assert.equal(toes.scale.y, 1);
});

for (const id of ["cockatoo", "fox"]) {
  test(id + " companions settle in sequence and grip the same branch on repeat visits", () => {
    const scene = new THREE.Scene();
    const pair = scope.makeRoamFlock({scene}, id);
    const site = {pos: new THREE.Vector3(7,5,3), out: new THREE.Vector3(.6,0,.8)};
    const visible = () => scene.children.filter(r => r.visible);
    let actors;
    for (let visit = 0; visit < 2; visit++) {
      for (let i = 0; i < 200; i++) {
        const done = pair.perch(1/60, site, profiles[id], Math.atan2(-.8,.6), i/60);
        if (i === 16) assert.equal(visible().length, 1);
        if (i < 120) continue;
        assert.ok(done);
        assert.equal(visible().length, 2);
        scene.updateMatrixWorld(true);
        for (const [j, root] of visible().entries()) {
          const target = site.pos.clone().addScaledVector(site.out, j ? .35 : -.35);
          const feet = id === "fox"
            ? root.children[0].localToWorld(new THREE.Vector3(0,0,.092))
            : root.getObjectByName("Pip toes").getWorldPosition(new THREE.Vector3());
          assert.ok(feet.distanceTo(target) < .001);
          const height = new THREE.Box3().setFromObject(root);
          if (id === "fox") assert.ok(height.min.y < target.y - .3);
          else assert.ok(height.max.y > target.y + .3);
        }
      }
      actors ??= [...scene.children];
      assert.equal(scene.children.length, actors.length);
      assert.ok(actors.every((a,i) => a === scene.children[i]));
      pair.hide();
      assert.equal(visible().length, 0);
    }
  });

  test(id + " Free Roam pair beats both wings together, separates and rejoins", () => {
    const scene = new THREE.Scene();
    const park = {
      scene, camera: new THREE.PerspectiveCamera(56, 4 / 3, .024, 390),
      trees: [], H: () => 0, obstacle: () => -Infinity,
    };
    const pair = scope.makeRoamFlock(park, id);
    const roots = [...scene.children];
    assert.equal(roots.length, 2);
    assert.ok(roots.every(root => !root.visible));
    const pos = new THREE.Vector3(0, 10, 0);
    const flight = (landing = 0) => {
      pos.z -= 0.15;
      pair.fly(1 / 60, pos, 0, 0, 0, true, false, landing);
      scene.updateMatrixWorld(true);
    };
    for (let i = 0; i < 120; i++) flight();
    assert.ok(roots[0].position.x < -1 && roots[1].position.x > 1);
    for (const root of roots) {
      assert.ok(root.visible && root.position.z < pos.z);
      let tips;
      if (id === "fox") {
        const webs = root.children[0].children.filter(m => m.name === "patagium");
        const attr = webs[0].geometry.attributes.position;
        let tip = 0;
        for (let i = 1; i < attr.count; i++)
          if (Math.abs(attr.getX(i)) > Math.abs(attr.getX(tip))) tip = i;
        tips = () => webs.map(web => new THREE.Vector3().fromBufferAttribute(web.geometry.attributes.position, tip));
      } else {
        const tip = outer(root.children[0].children[0]);
        tips = () => root.children.map(arm => root.worldToLocal(arm.children[0].localToWorld(tip.clone())));
      }
      symmetry(root.name, () => flight(), tips);
    }
    for (let i = 1; i <= 60; i++) flight(i / 60);
    assert.ok(roots.every(root => Math.abs(root.position.x) > 4));
    pair.hide();
    assert.ok(roots.every(root => !root.visible));
    park.obstacle = () => 12;
    flight();
    assert.ok(roots.every(root => root.visible && root.position.y > 12.5));
    assert.equal(scene.children.length, 2);
  });
}

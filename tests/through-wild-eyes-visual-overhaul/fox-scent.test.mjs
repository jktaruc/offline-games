import test from 'node:test';
import assert from 'node:assert/strict';
import {Points, Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {FoxScent} from '../../through-wild-eyes-visual-overhaul/js/fox-scent.js';

const gum = (tree, x) => ({tree, x, y: 15, z: 8, kind: 'blossom', r: 5, uses: 4, max: 4});
function setup(presetName = 'low') {
  const n = gum(5, 20);
  const g = {
    presetName, animal: {species: {id: 'flyingfox'}, pos: new Vector3()},
    renderer: {getPixelRatio: () => .8}, rig: {}, env: {wind: new Vector3(2, 0, 0)},
    res: {glow: new Points(), scented: [n], glowBoost: 0}, eco: {closed: new Set()}
  };
  const trail = new FoxScent(g);
  const draw = (strength = 1) => {
    trail.update(1 / 30, strength);
    const count = trail.mesh.geometry.drawRange.count;
    assert.equal(trail.mesh.visible, count > 0);
    assert.ok(count <= trail.points.count);
    return count;
  };
  return {g, n, trail, draw};
}

test('fox scent drifts downwind, follows Sniff and holds still in reduced motion', () => {
  const {g, n, trail, draw} = setup();
  assert.equal(draw(), 18);
  const {mesh, points} = trail;
  const drift = () => points.getX(14) - n.x;
  assert.ok(drift() > 10);
  const first = drift(), base = mesh.material.uniforms.strength.value;
  g.res.glowBoost = 1;
  draw();
  assert.notEqual(drift(), first);
  assert.ok(mesh.material.uniforms.strength.value > base);
  g.env.wind.negate();
  draw();
  assert.ok(drift() < -10);
  g.rig.reduced = true;
  draw();
  const still = points.array.slice();
  g.env.wind.set(0, 0, 5);
  for (let i = 0; i < 40; i++) draw();
  assert.deepEqual(points.array, still);
  assert.deepEqual(n, gum(5, 20));
  assert.deepEqual(g.res.glow.children, [mesh]);
});

test('only active blooms contribute, with a fixed buffer across new days and vision toggles', () => {
  for (const quality of ['low', 'high']) {
    const {g, n, trail, draw} = setup(quality);
    const storage = trail.points.array;
    const size = draw();
    const density = trail.density.getX(7);
    n.uses = 1;
    draw();
    assert.ok(trail.density.getX(7) < density);
    n.uses = 0;
    assert.equal(draw(), 0);
    n.uses = 4;
    g.eco.closed.add(n.tree);
    assert.equal(draw(), 0);
    g.eco.closed.clear();
    n.dormant = true;
    assert.equal(draw(), 0);
    g.res.scented = [{...n, dormant: false, kind: 'fig'}, gum(17, 260)];
    assert.equal(draw(), 0);
    g.res.glowBoost = 1;
    assert.equal(draw(), size);
    const old = g.res.glow;
    g.res.glow = new Points();
    g.res.scented = Array.from({length: 16}, (_, i) => gum(i, 160 - 10 * i));
    assert.equal(draw(), quality === 'low' ? 36 : 112);
    assert.equal(trail.points.array, storage);
    assert.equal(trail.sources[0].x, 10);
    assert.equal(old.children.length, 0);
    assert.equal(trail.mesh.parent, g.res.glow);
    assert.equal(draw(0), 0);
    assert.equal(trail.mesh.parent, null);
  }
});

test('respect story destinations, existing trails, staged shots and species switches', () => {
  const {g, n, trail, draw} = setup();
  const second = gum(6, 40);
  g.res.scented.push(second);
  g.dusk = {step: 'nectar', site: {tree: second.tree}};
  assert.equal(draw(), 18);
  assert.deepEqual(trail.sources, [second]);
  g.night = {plume: {visible: true}};
  assert.equal(draw(), 0);
  g.night = null;
  g.dusk.step = 'city';
  assert.equal(draw(), 0);
  g.dusk = null;
  g.instincts = {plume: {mesh: {visible: true}}, node: second};
  assert.equal(draw(), 18);
  assert.deepEqual(trail.sources, [n]);
  g.tour = {scenes: {stage: {}}};
  assert.equal(draw(), 0);
  g.tour = null;
  g.lens = {active: true};
  assert.equal(draw(), 0);
  g.lens = null;
  g.animal.species.id = 'cockatoo';
  assert.equal(draw(), 0);
});

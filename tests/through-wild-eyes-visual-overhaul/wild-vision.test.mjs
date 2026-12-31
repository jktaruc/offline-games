import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4, Scene} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {migrate} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {Vision, VISION, SeedHighlights} from '../../through-wild-eyes-visual-overhaul/js/vision.js';

test('the old vision preference stays with the flying fox, including after a save round trip', () => {
  const save = migrate(null);
  save.settings.vision = true;
  const g = {W: {render() {}}, animal: {species: {id: 'cockatoo'}}, save};
  const v = new Vision(g);
  assert.equal(v.active(), null);
  g.animal.species.id = 'flyingfox';
  assert.equal(v.active(), VISION.flyingfox);
  save.settings[VISION.flyingfox.key] = false;
  save.settings[VISION.cockatoo.key] = true;
  g.save = migrate(JSON.parse(JSON.stringify(save)));
  assert.equal(v.active(), null);
  g.animal.species.id = 'cockatoo';
  assert.equal(v.active(), VISION.cockatoo);
  v.set(v.active());
  assert.equal(v.mat.uniforms.sharp.value, true);
  v.set(VISION.flyingfox);
  assert.equal(v.mat.uniforms.sharp.value, false);
});

test('cockatoo highlights track edible portions, closed trees, distance and the draw limit', () => {
  const base = Array.from({length: 60}, (_,i) => new Matrix4().makeTranslation(i, 1, 0));
  const n = {kind:'lawn', x:0, z:0, first:10, per:40, uses:5, max:5,
    mesh:{visible:true, userData:{base}}};
  const g = {renderer:{getPixelRatio:()=>1}, animal:{pos:{x:0,z:0}},
    eco:{closed:new Set()}, res:{nodes:[n]}};
  const h = new SeedHighlights(new Scene());
  function check(count) {
    h.update(g);
    assert.equal(h.mesh.geometry.drawRange.count, count);
    assert.equal(h.mesh.visible, count > 0);
  }
  check(10);
  assert.equal(h.xyz.getX(0), n.first);
  n.uses = 4; check(8);
  n.uses = 0; check(0);
  n.uses = 5; n.kind = 'blossom'; check(0);
  n.kind = 'gumnut'; n.tree = 6; check(10);
  n.dormant = true; check(0);
  n.dormant = false; g.eco.closed.add(n.tree); check(0);
  g.eco.closed.clear(); n.x = 120; check(0);
  n.x = 0; n.mesh.visible = false; check(0);
  n.mesh.visible = true;
  g.res.nodes = Array(100).fill(n); check(96);
});

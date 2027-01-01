import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { BranchMotion } from '../js/branch-motion.js';

function fixture(species, radius = .032) {
  const tree = { x: 217.8, y: 12, z: 198.3, s: 1.21, r: -.72, t: 1 };
  const motion = new BranchMotion({ list: [tree], meshes: [[], []] });
  const pos = new Vector3(tree.x+3.2, tree.y+8, tree.z+.9);
  const model = { root: new Group() };
  model.root.position.copy(pos).add(new Vector3(.03, .006, -.009));
  const site = { tree: 0, r: radius, top: pos.clone(), bottom: pos.clone() };
  const animal = { species: {id:species}, pos, site, model, state: species === 'cockatoo' ? 'perch' : 'hang' };
  const game = { mode:'free', animal, rig:{reduced:false} };
  const initial = JSON.stringify([site,pos]);
  function draw(dt) {
    const rest = model.root.position.clone();
    const frame = motion.begin(game,dt);
    if (frame) {
      const slot = motion.slots[1], stem = slot.stem.value, p = slot.grip.value;
      assert.equal(stem.x,tree.x);
      assert.equal(stem.y,tree.z);
      const point = new Vector3(p.x,p.y+stem.z,p.z).multiplyScalar(tree.s)
        .applyAxisAngle(new Vector3(0,1,0),tree.r).add(tree);
      assert.ok(point.distanceTo(model.root.position) < 1e-10, 'visual grip and rig move together');
      assert.ok(Math.abs((p.x**2+p.z**2)*p.w-1)<1e-8, 'full displacement under the grip');
      frame.end();
    }
    assert.equal(motion.slots[0].stem.value.z,0);
    assert.deepEqual(model.root.position, rest);
    assert.equal(JSON.stringify([site,pos]),initial);
    return motion.offset;
  }
  return {tree, motion, game, animal, draw};
}

for (const species of ['cockatoo','flyingfox']) {
  test(species+' · loading an existing perch starts at rest, landing and release settle once',()=>{
    const {motion,animal,draw,game} = fixture(species);
    const initial=draw(0), state=animal.state;
    assert.ok(initial<-.01 && initial>-.035);
    assert.equal(draw(.05),initial);
    assert.ok(fixture(species,.14).draw(0)>initial,'stiffer limb');
    animal.state='fly';
    let rebound=false;
    for (let i=0;i<45;i++) if (draw(.05)>0) rebound=true;
    assert.ok(rebound);
    assert.equal(motion.slot,null);
    animal.state='approach';
    draw(.03);
    animal.state=state;
    const first=draw(.05), low=draw(.05);
    assert.ok(low<first && low<initial && low>-.06);
    game.paused=true;
    assert.equal(draw(.05),low);
    game.paused=false;
    game.photo=true;
    assert.equal(draw(.05),low);
    game.photo=false;
    for (let i=0;i<45;i++) draw(.05);
    assert.equal(draw(.05),initial);
    assert.equal(motion.velocity,0);
    game.rig.reduced=true;
    assert.equal(draw(.03),0);
    assert.equal(motion.slot,null);
    game.rig.reduced=false;
    assert.equal(draw(.03),initial);
    game.mode='tour';
    assert.equal(draw(.03),0);
    assert.equal(motion.slots[1].stem.value.z,0);
  });
}

test('A hop produces the same deflection at 20, 30 and 60 fps',()=>{
  const drops = [20,30,60].map(fps=>{
    const {animal,draw}=fixture('cockatoo');
    draw(.01);
    animal.hop={};
    for(let i=0;i<fps/2;i++)draw(1/fps);
    animal.hop=null;
    for(let i=0;i<fps/10;i++) draw(1/fps);
    return draw(0);
  });
  assert.ok(Math.max(...drops)-Math.min(...drops)<1e-9);
});

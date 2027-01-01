import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, PerspectiveCamera } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { FoxLife } from '../js/fox-life.js';
import { CAMP } from '../js/ambient.js';

function visit(preset) {
  const g=fixture('flyingfox',preset);
  g.presetName=preset;
  g.clock.h=g.clock.sunset+.25;
  g.animal.pos.set(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
  const life=g.foxLife=new FoxLife(g);
  g.lens={active:true};
  life.update(1/30);
  const n=life.nectar;
  assert.ok(n.root.visible && n.node && n.site);
  assert.equal(n.node.tree,n.site.tree);
  assert.ok(n.root.position.distanceTo(n.site.bottom)<.21);
  g.lens.shot=n.focus;
  return {g,life,n};
}

for(const preset of ['low','high']) {
  test('Visitor learns a second nectar source without charging the family on '+preset,()=>{
    const {g,n}=visit(preset),save=JSON.stringify(g.save);
    const uses=g.res.nodes.map(n=>n.uses),phases=[],contact=[0,0];
    const look=n.focus;
    let pollen=false;
    for(let frame=0;frame<350;frame++) {
      const before=n.t;
      n.update(.05,true);
      if(n.phase!==phases.at(-1))phases.push(n.phase);
      assert.equal(n.focus,look);
      for(const [i,arm] of n.arms.entries()) {
        assert.ok(Number.isFinite(arm.anchor.rotation.z));
        if(arm.last<=before)continue;
        // The animated tongue tip actually reaches the brush.
        const tongue=arm.rig.head.localToWorld(new Vector3(.0018,-.027,-.075));
        const cup=arm.twig.getWorldPosition(new Vector3());
        assert.ok(tongue.distanceTo(cup)<.029);
        contact[i]++;
      }
      pollen ||= n.detail.children.some(c=>c.isInstancedMesh&&c.visible&&c.count>0);
    }
    assert.deepEqual(phases,['check','feed','test','guard','yield','split','check','known']);
    assert.ok(pollen && contact.every(c=>c>1));
    assert.ok(n.record.tasted && n.record.split);
    assert.equal(JSON.stringify(g.save),save);
    assert.deepEqual(g.res.nodes.map(n=>n.uses),uses);
    g.eco.weather.phase='storm';
    for(let i=0;i<30;i++)n.update(.05,true);
    assert.equal(n.phase,'shelter');
    assert.ok(n.alert>.98 && n.arms.every(a=>a.sip<.01));
    assert.ok(!n.detail.children.some(c=>c.isInstancedMesh&&c.visible));
  });
}

test('Empty and closed trees are unavailable, quiet motion skips airborne pollen and tours detach the rivals',()=>{
  const {g,n,life}=visit('low');
  g.rig={reduced:true};
  for(let i=0;i<65;i++)n.update(.05,true);
  assert.ok(n.record.tasted);
  assert.ok(!n.detail.children.some(c=>c.isInstancedMesh&&c.visible));
  const old=n.node;
  old.uses=0;
  for(let i=0;i<65;i++)n.update(.05,true);
  assert.ok(n.node && n.node!==old);
  for(const b of g.res.nodes.filter(b=>b.kind==='blossom'))g.eco.closed.add(b.tree);
  n.update(.05,true);
  assert.equal(n.root.visible,false);
  assert.equal(n.node,null);
  g.mode='tour';
  life.update(.05);
  assert.equal(n.root.parent,null);
  assert.equal(n.memory.size,0);
});

test('A familiar gum survives the daytime break and the close-up costs no distant draw calls',()=>{
  const {g,n,life}=visit('low');
  const camera=new PerspectiveCamera();
  n.root.updateMatrixWorld();
  for(const near of [false,true,false]) {
    camera.position.copy(n.root.position);
    camera.position.z+=near?1:80;
    camera.updateMatrixWorld();
    n.root.update(camera);
    assert.equal(n.detail.visible,near);
    assert.ok(n.root.visible);
  }
  for(let i=0;i<230;i++)n.update(.05,true);
  const known=n.record;
  assert.ok(known.split);
  g.clock.h=12;
  life.update(.05);
  assert.equal(n.root.parent,null);
  g.clock.h=g.clock.sunset;
  life.update(.05);
  assert.equal(n.record,known);
  for(let i=0;i<20;i++)n.update(.05,true);
  assert.equal(n.phase,'known');
  const tree=n.node.tree;
  g.eco.weather.phase='storm';
  n.update(.05,true);
  n.update(.05,false);
  g.eco.weather.phase='clear';
  n.update(.05,true);
  assert.ok(n.node && n.node.tree!==tree);
});

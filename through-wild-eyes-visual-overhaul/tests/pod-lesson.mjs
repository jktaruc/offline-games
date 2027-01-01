import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { BirdLife } from '../js/bird-life.js';
import { Matrix4,Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

function meal(preset='high') {
  const g=fixture('cockatoo',preset),B=g.env.branches,a=g.animal;
  g.env.col={resolve(){}};
  const point=a.pos.clone().set(300,g.env.H(300,244)+12,244);
  const branches=B.treesNear(300,244,45).flatMap(tree=>B.siblings({tree,id:-1}))
    .filter(o=>o.height>6 && o.r>.025)
    .sort((x,y)=>x.top.distanceToSquared(point)-y.top.distanceToSquared(point));
  a.placeOnSite(branches[0]);
  const pair=new BirdLife(g),sounds=[];
  pair.update(1/30);
  g.natureSound={play:kind=>sounds.push(kind)};
  g.lens={active:true,shot:pair.focus};
  pair.set('meal');
  function advance(t,dt=1/30){
    for(let i=0;i<200 && pair.elapsed<t && pair.phase==='meal';i++)pair.update(dt);
  }
  return {g,pair,pods:pair.pods,advance,sounds};
}

for(const preset of ['low','high'])test('Cockatoos learn a grip by watching a successful opening on '+preset,()=>{
  const {pair,pods,advance,sounds}=meal(preset);
  const [lead,watcher]=pods.bout;
  advance(1.2);
  assert.equal(lead.attempts,1);
  assert.equal(lead.missed,true);
  assert.equal(watcher.copied,false);
  assert.equal(pods.fragments.mesh.visible,false);
  advance(1.82);
  assert.equal(lead.attempts,2);
  assert.ok(watcher.watched>.28 && watcher.copied);
  assert.equal(watcher.attempts,0);
  const pieces=pods.fragments.mesh;
  assert.ok(pieces.visible);
  assert.equal(pieces.parent,pair.actors[0].model.root);
  assert.ok(pieces.getWorldPosition(new Vector3()).distanceTo(pods.nuts[0].nut.getWorldPosition(new Vector3()))<.04);
  const y=new Matrix4();
  pieces.getMatrixAt(2,y);
  const first=y.elements[13];
  advance(2.04);
  pieces.getMatrixAt(2,y);
  assert.ok(y.elements[13]<first-.12);
  assert.equal(pods.nuts[0].cap.morphTargetInfluences[0],1);
  advance(3.16);
  assert.equal(watcher.attempts,1);
  assert.ok(watcher.opened);
  assert.deepEqual(sounds,['crack','crack']);
  assert.ok(Math.abs(watcher.opened-lead.opened)>1);
  advance(4.75);
  assert.equal(pieces.parent,null);
  pair.set('meal');
  advance(1,.05);
  assert.equal(pods.bout[0].attempts,1);
  assert.ok(pods.bout[0].opened<lead.opened);
  assert.equal(pods.bout[1].copied,false);
  pair.clear();
  assert.equal(pieces.parent,null);
  assert.equal(pods.nuts[0].nut.visible,false);
});

test('A local call diverts the observer, which must find the split for itself',()=>{
  const {g,pods,pair,advance}=meal();
  g.animal.call=1;
  advance(1.54);
  assert.equal(pair.view.label,'A call nearby');
  g.animal.call=0;
  advance(3.35);
  assert.equal(pods.bout[1].copied,false);
  assert.equal(pods.bout[1].missed,true);
  assert.equal(pods.bout[1].opened,0);
  advance(4.1);
  assert.equal(pods.bout[1].attempts,2);
  assert.ok(pods.bout[1].opened);
});

test('An interrupted inspection never becomes a learned meal, reduced motion retains learning without debris',()=>{
  const {g,pair,pods,advance,sounds}=meal('low');
  advance(1.08);
  g.eco.weather.phase='storm';
  advance(2.3);
  assert.equal(pair.phase,'shelter');
  assert.deepEqual(pods.skill,[0,0]);
  assert.deepEqual(sounds,[]);
  assert.equal(pods.bout,null);
  g.eco.weather.phase='clear';
  g.rig={reduced:true};
  pair.set('meal');
  advance(1.9,.05);
  assert.ok(pods.bout[1].copied);
  assert.equal(pods.fragments.mesh.visible,false);
  assert.equal(pair.view.radius,.34);
  assert.deepEqual(sounds,['crack']);
});

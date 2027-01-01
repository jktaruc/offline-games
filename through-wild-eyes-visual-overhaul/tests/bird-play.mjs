import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {BirdLife} from '../js/bird-life.js';

function park(preset,preferences={}) {
  const g=fixture('cockatoo',preset),B=g.env.branches,a=g.animal;
  g.env.col={resolve(){}};
  const point=new Vector3(300,g.env.H(300,244)+12,244);
  const seats=B.treesNear(300,244,45).flatMap(tree=>B.siblings({tree,id:-1}))
    .filter(o=>o.height>6 && o.r>.025)
    .sort((x,y)=>x.top.distanceToSquared(point)-y.top.distanceToSquared(point));
  a.placeOnSite(seats[0]);
  const pair=new BirdLife(g),outcomes=[];
  g.playmates={birds:{turn:0,...preferences,finish:kind=>outcomes.push(kind)}};
  pair.update(1/30);
  pair.set('twig');
  function advance(t){
    for(let i=0;i<300 && pair.phase==='twig' && pair.elapsed<t;i++)pair.update(1/30);
  }
  const {actors,twigs}=pair;
  return {g,pair,actors,twigs,outcomes,advance};
}

for(const preset of ['low','high'])test('Two bills grip opposite ends of one twig on '+preset,()=>{
  const {g,pair,actors,twigs,outcomes,advance}=park(preset);
  const food=g.res.nodes.map(n=>n.uses),here=g.animal.pos.clone();
  const {stick,leaf}=twigs;
  assert.equal(twigs.mode,'squabble');
  function touching(i) {
    const grip=stick.localToWorld(new Vector3(i?-.065:.065,0,0));
    const bill=actors[i].model.head.localToWorld(new Vector3(0,-.056,-.058));
    assert.ok(grip.distanceTo(bill)<.001);
  }
  advance(.8);touching(1);
  advance(2.3);touching(0);touching(1);
  advance(3.7);touching(0);
  assert.ok(leaf.visible && stick.visible);
  const y=leaf.position.y;
  advance(4.93);
  assert.ok(!stick.visible && leaf.visible && leaf.position.y<y-.12);
  assert.deepEqual(outcomes,[]);
  advance(7);
  assert.deepEqual(outcomes,['squabble']);
  assert.equal(pair.phase,'chase');
  assert.ok(!stick.parent && !leaf.parent);
  assert.ok(here.equals(g.animal.pos));
  assert.deepEqual(g.res.nodes.map(n=>n.uses),food);
});

test('A familiar pair offers the twig, but a storm interrupts the exchange',()=>{
  const {g,pair,twigs,outcomes,advance}=park('high',{familiar:true});
  advance(1.85);
  assert.equal(twigs.mode,'share');
  assert.equal(pair.view.label,'Sharing the twig');
  g.eco.weather.phase='storm';
  advance(3);
  assert.equal(pair.phase,'shelter');
  assert.deepEqual(outcomes,[]);
  assert.ok(!twigs.stick.parent && !twigs.leaf.parent);
});

test('An inspection in reduced motion keeps the pair perched and the leaf still',()=>{
  const {g,pair,twigs,outcomes,advance}=park('low',{wary:true});
  g.rig={reduced:true};
  pair.set('twig');
  advance(2);
  assert.equal(twigs.mode,'explore');
  assert.equal(pair.view.radius,.34);
  assert.ok(!twigs.inverted && twigs.stick.visible && !twigs.leaf.visible);
  advance(7);
  assert.deepEqual(outcomes,['explore']);
});

test('Kip steps along a thin branch and swings around it without moving the navigation seat',()=>{
  const {pair,actors:[a],twigs,outcomes,advance}=park('high',{wary:true});
  a.site={...a.site,r:.024,dir:new Vector3(Math.cos(a.yaw),.25,-Math.sin(a.yaw)).normalize()};
  const anchor=a.pos.clone(),root=a.model.root;
  pair.set('twig');
  advance(.13);
  const {left,right}=twigs.shuffle(pair.elapsed);
  const planted=left.lift<right.lift?left:right;
  assert.ok(Math.max(left.lift,right.lift)>.01);
  assert.ok(Math.abs(planted.x+twigs.shift)<1e-7 && planted.lift<1e-7);
  advance(2.4);
  assert.ok(twigs.inverted && !twigs.stick.visible);
  const pivot=root.localToWorld(new Vector3(0,-a.site.r/root.scale.y,0));
  const delta=pivot.sub(anchor);
  delta.y+=a.site.r;
  assert.ok(delta.cross(a.site.dir).length()<.001);
  assert.ok(a.model.head.getWorldPosition(new Vector3()).y<anchor.y-.14);
  assert.ok(a.pos.equals(anchor));
  advance(6.4);
  assert.ok(!twigs.inverted);
  advance(7);
  assert.deepEqual(outcomes,['explore']);
});

test('A cautious Kip watches the twig from a distance',()=>{
  const {twigs,pair,advance}=park('low',{cautious:true,wary:true});
  advance(2);
  assert.equal(twigs.mode,'explore');
  assert.ok(!twigs.swing && twigs.stick.visible);
  assert.equal(pair.view.label,'Keeping a little distance');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './wild-pair.mjs';
import { Neighbours } from '../../through-wild-eyes-visual-overhaul/js/wild-neighbours.js';
import { nodeKey } from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

function resident(sp) {
  const g=setup(sp);
  g.placeAtStart(g.animal);
  const n=g.neighbours=new Neighbours(g);
  function advance(seconds,until=()=>false) {
    for(let i=0;i<seconds*30 && !until();i++) {
      g.t+=1/30;n.update(1/30);
    }
  }
  return {g,n,advance};
}

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · neighbours forage for their young, then teach the next flight',()=>{
    const {g,n,advance}=resident(sp),stock=g.res.nodes.map(x=>x.uses),pos=g.animal.pos.clone();
    advance(.6);
    const home=n.home,actor=n.adult,child=n.young;
    assert.ok(actor && child);
    assert.equal(actor.site.tree,child.site.tree);
    assert.notEqual(actor.site.tree,g.animal.site.tree);
    assert.ok(actor.pos.distanceTo(child.pos)>=.74);
    assert.equal(n.phase,'rest');
    assert.ok(n.watch());
    advance(12,()=>n.alert);
    assert.equal(n.alert,'lost');
    assert.equal(actor.state,'fly');
    assert.equal(child.site.id,home[1].id);
    assert.ok(n.call());
    assert.ok(n.friendly);
    const target=n.node;
    advance(90,()=>n.phase==='feed');
    assert.equal(n.phase,'feed');
    assert.equal(g.res.at(actor),target);
    assert.ok(actor.feedT>0);
    assert.equal(child.site.id,home[1].id);
    advance(90,()=>n.phase==='share');
    assert.equal(n.phase,'share');
    assert.equal(actor.site.id,home[0].id);
    assert.ok(child.gift);
    assert.equal(n.mem.meals,1);
    advance(100,()=>n.phase==='feed');
    assert.equal(n.phase,'feed');
    assert.ok(n.joining);
    assert.equal(g.res.at(actor),n.node);
    assert.equal(g.res.at(child),n.node);
    assert.ok(child.pos.distanceTo(actor.pos)>.69);
    assert.equal(actor.model.foodKind,n.node.kind);
    assert.ok(actor.feedT>0);
    advance(1);
    assert.ok(!child.feedT && !child.model.foodKind);
    advance(1.6);
    assert.ok(n.lesson.imitating && child.feedT>0);
    assert.equal(child.model.foodKind,n.node.kind);
    assert.ok(child.model.head.getObjectByName('Food · '+n.node.kind)?.visible);
    advance(100,()=>n.phase==='share');
    assert.equal(n.mem.meals,2);
    assert.ok(!child.model.foodKind && !actor.model.foodKind);
    assert.equal(child.site.id,home[1].id);
    assert.ok(g.animal.pos.equals(pos));
    assert.deepEqual(stock,g.res.nodes.map(x=>x.uses));
    const saved=JSON.stringify(n.mem);
    n.clear();
    assert.equal(actor.model.root.parent,null);
    assert.equal(child.model.root.parent,null);
    g.rec().wild.neighbours=JSON.parse(saved);
    advance(.1);
    assert.equal(n.adult,actor);
    assert.equal(n.young,child);
    assert.ok(n.friendly);
    assert.equal(n.mem.meals,2);
    assert.equal(n.home[0].tree,home[0].tree);
    assert.ok(saved.length<250);
  });

  test(sp+' · interrupting a lesson cancels the bite and the delivery',()=>{
    const {n,advance}=resident(sp);
    advance(.6);
    n.mem.meals=1;
    advance(120,()=>n.phase==='feed');
    assert.ok(n.lesson && !n.lesson.imitating);
    n.goHome();
    advance(3);
    assert.ok(!n.lesson && !n.young.feedT);
    assert.ok(!n.adult.model.foodKind && !n.young.model.foodKind);
    assert.equal(n.mem.meals,1);
  });

  test(sp+' · disturbance aborts foraging, residents actually fly away from a closed tree',()=>{
    const {g,n,advance}=resident(sp);
    g.mode='survival';
    advance(8,()=>n.phase==='out');
    const target=n.node;
    g.eco.threats.push({kind:sp==='cockatoo'?'dog':'crew',r:12,x:target.x,z:target.z});
    advance(.5);
    assert.equal(n.phase,'home');
    assert.equal(n.node,null);
    assert.ok(!n.call(),'no passive interception outside Watch');
    assert.ok(n.watch());
    assert.ok(n.call());
    advance(10,()=>n.phase==='rest');
    assert.equal(n.mem.meals,0);
    const original=n.home[0].tree,here=n.young.pos.clone();
    g.eco.closed.add(original);
    advance(.5);
    assert.notEqual(n.home[0].tree,original);
    assert.ok(['fly','approach'].includes(n.young.state));
    assert.ok(n.young.pos.distanceTo(here)<10);
    advance(42,()=>n.phase==='rest');
    assert.equal(n.young.site.tree,n.home[0].tree);
    assert.equal(n.adult.site.tree,n.home[0].tree);
  });
}

test('Rivalry changes a food choice and meeting your youngster eases it only at close range',()=>{
  const {g,n,advance}=resident('cockatoo');
  advance(80,()=>n.phase==='feed');
  const old=n.node;
  assert.ok(old);
  g.animal.placeOnGround(n.adult.pos.x+.9,n.adult.pos.z,0);
  old.uses=1;g.res.consume(old);n.fed(old);
  assert.equal(n.mem.rival,nodeKey(old));
  advance(.6);
  old.uses=old.max;
  g.animal.placeOnSite(g.branches.nearest(n.young.pos,0,10,'top',.012,n.young.site.id));
  advance(80,()=>n.phase==='out');
  assert.ok(n.node && n.node!==old);
  assert.ok(!n.encounter({pos:n.young.pos.clone().addScalar(33)},'Pip'));
  assert.ok(n.encounter({pos:n.young.pos.clone().addScalar(1)},'Pip'));
  assert.equal(n.mem.rival,null);
  assert.ok(!n.encounter({pos:n.young.pos},'Pip'));
  assert.ok(n.describe().some(t=>t.includes('met')));
});

test('Banned modes stay idle, tampered memory is bounded and per-species, and far actors sleep',()=>{
  const {g,n,advance}=resident('cockatoo');
  const data={v:1,meals:-13,adult:99,young:NaN,rival:'blossom@1/1',helped:'yes',met:0,home:'invalid'};
  g.rec().wild={neighbours:data};
  for(const mode of ['story','life','career','daily','sandbox']) {
    g.mode=mode;advance(.1);assert.equal(n.adult,null);
  }
  g.mode='free';
  for(const guard of ['paused','photo','bench','blackout']) {
    g[guard]=true;advance(.1);assert.equal(n.adult,null);g[guard]=false;
  }
  g.autopilot.on=true;advance(.1);assert.equal(n.adult,null);g.autopilot.on=false;
  assert.equal(g.rec().wild.neighbours,data);
  advance(.1);
  assert.equal(n.mem.rival,null);
  assert.equal(n.mem.adult,3);
  assert.equal(n.mem.young,0);
  assert.equal(n.mem.helped,false);
  const paused=n.timer;
  g.animal.pos.addScalar(700);
  advance(20);
  assert.equal(n.timer,paused);
  assert.equal(n.adult.model.root.visible,false);
});

import {fixture} from './wild-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {lookoutSites} from '../../through-wild-eyes-visual-overhaul/js/wild-career.js';
import {sharedScale,distance, nodeKey, roostTarget,routeFood,usableFood} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import {FLOCK_HOME} from '../../through-wild-eyes-visual-overhaul/js/kit.js';
import {CAMP} from '../../through-wild-eyes-visual-overhaul/js/ambient.js';

test('100 seeded maps · two species · all four branch presets · forced loss and repeatability',()=>{
  const profiles=['low','medium','high','ultra'].map(p=>[fixture('cockatoo',p),fixture('flyingfox',p)]);
  for (const [bird] of profiles) {
    bird.branches.local.forEach((sites,t)=>{
      const minScale=Math.min(...sites.map(s=>Math.max(.012/s.r,3/s.top.y)));
      assert.ok(minScale<sharedScale[t], 'Recalculate canopy threshold for tree type '+t);
    });
  }
  const source=profiles[0][0];
  // These predicates are pure and the tree/river coordinates recur for every seed.
  const cache=f=>{
    const results=new Map();
    return (x,z)=>{
      const k=x+'/'+z;
      if (!results.has(k)) results.set(k,f(x,z));
      return results.get(k);
    };
  };
  source.W.inPark=cache(source.W.inPark);source.env.overWater=cache(source.env.overWater);
  let changed=0,alternative=0,scoutFallback=0;
  for(let i=1;i<=100;i++) {
    const seed=i*7919;
    source.res.place(seed,source.anchors());
    const nodes=source.res.nodes;
    if(i<=3) {
      source.res.place(seed,source.anchors());
      assert.deepEqual(nodes.map(nodeKey),source.res.nodes.map(nodeKey));
    }
    let baseline;
    for (const [bird,fox] of profiles) {
      bird.res.nodes=fox.res.nodes=nodes;
      const home=roostTarget(bird);
      assert.ok(home,'Missing roost for seed '+seed);
      const food=routeFood(bird,['lawn'],[],FLOCK_HOME);
      assert.ok(food && usableFood(bird,food));
      const sites=lookoutSites(bird,food);
      if (sites.length<2) scoutFallback++;
      const gum=routeFood(fox,['blossom'],[],CAMP);
      assert.ok(gum && usableFood(fox,gum));
      const second=routeFood(fox,['blossom'],[nodeKey(gum)],gum);
      assert.ok(second && gum.tree!==second.tree && usableFood(fox,second));
      const route=[food,gum,second].map(nodeKey).join(',');
      baseline??=route;
      if (baseline!==route) changed++;
      const uses=food.uses;
      food.uses=0;
      const refuge=routeFood(bird,['lawn'],[],food);
      assert.ok(refuge && refuge!==food && distance(refuge,food)>50);
      food.uses=uses;
      fox.eco.closed.add(second.tree);
      const other=routeFood(fox,['blossom'],[nodeKey(gum)],gum);
      assert.ok(other && other!==second && usableFood(fox,other));
      fox.eco.closed.clear(); alternative+=2;
    }
  }
  console.log({presetDifferences:changed,successfulForcedRetargets:alternative,lawnsWithFewerThanTwoLookouts:scoutFallback});
  assert.equal(changed,0);
  assert.equal(alternative,800);
});

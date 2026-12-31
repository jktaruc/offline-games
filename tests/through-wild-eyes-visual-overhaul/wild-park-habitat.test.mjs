import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture} from './wild-fixture.mjs';
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {ParkHabitat,parkSeed} from '../../through-wild-eyes-visual-overhaul/js/wild-park-habitat.js';
import {Ecology} from '../../through-wild-eyes-visual-overhaul/js/ecology.js';
import {FOOD} from '../../through-wild-eyes-visual-overhaul/js/resources.js';
import {nodeKey,restoreForage,memory} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {forage,passHours,resumeHabitat,ecosystem,damaged,stormLoss,restDay,avoidLawn} from '../../through-wild-eyes-visual-overhaul/js/wild-ecosystem.js';

const copy=o=>JSON.parse(JSON.stringify(o));
function start(sp,save) {
  const g=fixture(sp);
  g.env.center={x:0,z:0};g.env.radius=1800;
  g.W.inSlice=()=>true;g.camera=new THREE.PerspectiveCamera();
  g.camera.position.set(1800,100,1800);
  g.life={people:[]};g.eco=new Ecology(g,1234);g.eco.updateWeatherFx=()=>{};
  g.eco.setDay(1);g.started=true;g.needs.set('off');
  g.park={habitat:new ParkHabitat(g)};
  g.persist=()=>g.park.habitat.capture();
  if(save)g.save=copy(save);
  restoreForage(g.save,g.res,FOOD);resumeHabitat(g);g.park.habitat.restore();
  return g;
}
const get=(g,key)=>g.res.nodes.find(n=>nodeKey(n)===key);
function eat(g,n) {g.res.consume(n);forage(g,n);}
const observations=(g,k)=>g.park.habitat.entries().filter(e=>e.kind===k);

test('The same lawn regrows while the fox is active, including a reload after full recovery',()=>{
  const bird=start('cockatoo'),n=bird.res.nodes.find(n=>n.kind==='lawn'),key=nodeKey(n);
  for(let i=0;i<3;i++)eat(bird,n);
  assert.equal(n.uses,2);assert.ok(avoidLawn(bird,n));
  bird.paused=true;bird.persist();
  const fox=start('flyingfox',bird.save),m=copy(fox.save.species.cockatoo);
  assert.equal(get(fox,key).uses,2);assert.match(observations(fox,'lawn')[0].text,/Heavily/);
  assert.ok(restDay(fox));assert.equal(get(fox,key).uses,5);
  assert.deepEqual(fox.save.species.cockatoo,m);
  const back=start('cockatoo',fox.save);
  assert.equal(get(back,key).uses,5);
  assert.ok(!avoidLawn(back,get(back,key)));
  assert.equal(memory(back).hours,0);assert.equal(back.clock.day,2);
});

test('A dormant gum opens from the fox’s pollen while the cockatoo is active, exactly once',()=>{
  const fox=start('flyingfox');
  const [a,b]=fox.res.nodes.filter(n=>n.kind==='blossom'&&!n.dormant);
  eat(fox,a);eat(fox,b);fox.persist();
  const bird=start('cockatoo',fox.save),before=copy(bird.save.species.flyingfox);
  const count=()=>bird.res.nodes.filter(n=>n.kind==='blossom'&&!n.dormant).length;
  const initial=count();
  assert.ok(restDay(bird));assert.equal(count(),initial+1);
  assert.deepEqual(bird.save.species.flyingfox,before);
  const key=bird.save.parkHabitat.flower.key;
  assert.ok(!get(bird,key).dormant);
  assert.ok(observations(bird,'blossom').some(row=>row.text.includes('pollen')));
  const back=start('flyingfox',bird.save);
  assert.ok(!ecosystem(back).seed);
  assert.equal(ecosystem(back).flower.key,key);assert.ok(get(back,key).uses>0);
  passHours(back,25);assert.ok(!ecosystem(back).flower);
  assert.equal(back.res.nodes.filter(n=>n.kind==='blossom'&&!n.dormant).length,initial+1);
});

for(const sp of ['cockatoo','flyingfox']) test(sp+' · storm damage and fresh blossom survive a switch and heal on the shared clock',()=>{
  const g=start(sp);
  if(sp==='flyingfox')eat(g,g.res.nodes.find(n=>n.kind==='blossom'&&!n.dormant));
  const r=g.eco.shiftFlowering(7919,3,'storm');stormLoss(g,r.done);g.persist();
  assert.equal(r.done.length,3);
  const other=start(sp==='cockatoo'?'flyingfox':'cockatoo',g.save);
  assert.equal(observations(other,'storm').length,3);
  assert.ok(observations(other,'blossom').length);
  for(const n of r.done) {
    const tree=get(other,nodeKey(n));
    assert.ok(tree.dormant);assert.ok(damaged(other,tree));
  }
  passHours(other,23.99);
  const moved=other.eco.shiftFlowering(888,15,'day');
  assert.ok(!moved.born.some(n=>r.done.some(old=>nodeKey(old)===nodeKey(n))));
  passHours(other,.02);
  assert.equal(observations(other,'storm').length,0);
  other.persist();
  const back=start(sp,other.save);
  for(const n of r.done) {
    const tree=get(back,nodeKey(n));
    assert.ok(!tree.dormant);assert.ok(!damaged(back,tree));assert.equal(tree.uses,tree.max);
  }
});

test('The scheduled walker resumes on the same real path, then becomes an expiring sighting outside the walking window',()=>{
  const g=start('cockatoo');
  g.clock.h=8;
  for(let i=0;i<40;i++)g.eco.update(1/30);
  g.park.habitat.update(.1);g.persist();
  const first=g.eco.humans.dogs[0];
  assert.ok(first);assert.equal(observations(g,'dog').length,1);
  const next=start('flyingfox',g.save);next.clock.h=8;next.eco.update(1/30);
  const second=next.eco.humans.dogs[0];
  assert.equal(first.plan.route,second.plan.route);
  assert.ok(Math.abs(first.s-second.s)<.1);
  assert.ok(first.dpos.distanceTo(second.dpos)<.2);
  next.clock.h=22;next.eco.update(1/30);
  assert.match(observations(next,'dog')[0].text,/earlier/);
  passHours(next,24);assert.equal(observations(next,'dog').length,0);
});

test('Old and malformed data, foreign locations, future versions and challenge layouts stay isolated',()=>{
  const g=start('cockatoo');
  assert.equal(g.save.parkHabitat,undefined);
  g.persist();assert.equal(parkSeed(g.save,9999),1234);
  assert.ok(JSON.stringify(g.save.parkHabitat).length<5800);
  const snapshot=copy(g.save.parkHabitat);
  for(const mode of ['career','story','lab','daily','survival','sandbox','life']) {
    g.mode=mode;g.park.habitat.restore();g.park.habitat.advance(15);g.persist();
    assert.deepEqual(g.save.parkHabitat,snapshot);
  }
  g.mode='free';g.autopilot.on=true;g.park.habitat.advance(30);g.persist();
  assert.deepEqual(g.save.parkHabitat,snapshot);
  g.autopilot.on=false;
  g.save.parkHabitat={v:1,seed:-5,day:1e12,age:-1,
    food:[null,{key:'lawn@0/0',left:1},...snapshot.food.map(n=>({...n,left:900}))],
    damage:[{key:'blossom@1/1',until:999}],seen:[null,{kind:'crew',x:999999,z:1},{}]};
  assert.equal(parkSeed(g.save,1234),1234);
  g.park.habitat.restore();g.persist();assert.deepEqual(g.save.parkHabitat,snapshot);
  g.save.parkHabitat={v:2,future:true};g.park.habitat.restore();g.persist();
  assert.deepEqual(g.save.parkHabitat,{v:2,future:true});
});

test('An existing fox save first opened as the cockatoo keeps the same dormant gum and pollen reward',()=>{
  const g=start('flyingfox');
  const [a,b]=g.res.nodes.filter(n=>n.kind==='blossom'&&!n.dormant);
  eat(g,a);eat(g,b);
  const hit=g.eco.shiftFlowering(44,1,'storm');
  stormLoss(g,hit.done);delete g.save.parkHabitat;
  const out=start('cockatoo',g.save);
  assert.ok(get(out,nodeKey(hit.done[0])).dormant);
  assert.ok(restDay(out));assert.ok(out.save.parkHabitat.flower);
  assert.deepEqual(out.save.species.flyingfox,g.save.species.flyingfox);
  const back=start('flyingfox',out.save);
  assert.equal(ecosystem(back).flower.key,out.save.parkHabitat.flower.key);
  assert.ok(!ecosystem(back).seed && !ecosystem(back).damage.length);
});

test('Tree work closes the same real tree, and the same picnic keeps its remaining food on reload',()=>{
  const g=start('cockatoo');
  const old=globalThis.document;
  try {
    globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
    const tree=g.env.trees.findIndex(t=>t.t===0&&g.W.inPark(t.x,t.z));
    function midday(game) {
      const n=game.res.nodes.find(n=>n.kind==='lawn');
      game.eco.plan.crew={tree,start:8,end:14.5,seed:7};
      game.eco.plan.picnic={x:n.x,z:n.z,size:4,start:11,end:14.5,seed:9};
      game.clock.h=12;game.eco.update(1/30);
    }
    midday(g);
    g.res.consume(g.eco.humans.picnic.node);
    g.persist();
    const next=start('flyingfox',g.save);
    midday(next);
    assert.equal(next.eco.humans.picnic.node.uses,2);
    assert.ok(next.eco.closed.has(tree));
    assert.equal(next.eco.humans.crew.tree,tree);
    assert.equal(observations(next,'crew').length,1);
    next.clock.h=23;next.eco.update(1/30);
    assert.ok(!next.eco.closed.has(tree));
    assert.match(observations(next,'picnic')[0].text,/earlier/);
  } finally {
    globalThis.document=old;
  }
});

test('Tracking follows the walker, then reports an earlier sighting when they leave',async()=>{
  const {OnePark}=await import('../../through-wild-eyes-visual-overhaul/js/wild-park.js');
  const g=start('cockatoo');
  g.hud.tipClose=()=>{};
  const park=g.park=new OnePark(g);
  park.reset();
  const dog={plan:{route:0,start:8},dpos:g.animal.pos.clone(),s:0,dir:1};
  g.eco.humans.dogs=[dog];
  park.habitat.observe();
  const first=observations(g,'dog')[0];
  assert.ok(park.follow(first));
  dog.dpos.x+=52;
  park.habitat.observe();
  assert.equal(park.sense(),undefined);
  assert.equal(park.tracking.point.x,dog.dpos.x);
  dog.leaving=true;
  g.animal.pos.copy(dog.dpos);
  assert.match(park.sense(),/seen earlier/);
  assert.equal(park.tracking,null);
});

test('A regrown lawn no longer reports its earlier food count on inspection',async()=>{
  const {OnePark}=await import('../../through-wild-eyes-visual-overhaul/js/wild-park.js');
  const g=start('cockatoo');
  g.hud.tipClose=()=>{};
  const park=g.park=new OnePark(g);
  park.reset();
  const n=g.res.nodes.find(m=>m.kind==='lawn');
  eat(g,n);
  const first=observations(g,'lawn')[0];
  assert.ok(park.follow(first));
  n.uses=n.max;
  g.animal.pos.copy(first.point);
  assert.match(park.sense(),/conditions have changed/);
  assert.equal(park.tracking,null);
});

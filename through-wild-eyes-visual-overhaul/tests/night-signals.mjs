import test from 'node:test';
import assert from 'node:assert/strict';
import { KinSignal, riverGap } from '../js/night.js';
import { Voices } from '../js/sound.js';
import { Dusk } from '../js/dusk.js';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

test('The family call is optional, delayed, spatial and throttled',()=>{
  const signal=new KinSignal();
  assert.ok(signal.call('leave'));
  assert.equal(signal.call('leave'),false);
  assert.ok(!signal.tick(.44,'leave'));
  assert.ok(signal.tick(.14,'leave'));
  assert.equal(signal.reply,2);
  assert.equal(signal.tick(3.1,'scent'),false);
  assert.equal(signal.call('city'),false);
  assert.equal(signal.returned,false);
  assert.equal(signal.call('home'),true);
  assert.equal(signal.returned,true);
  assert.ok(!signal.tick(.6,'home'));
  assert.ok(signal.tick(.27,'home'));
  assert.ok(!signal.tick(.5,'home'));
  const calls=[];
  Voices.prototype.kin.call({burst:x=>calls.push(x)},-.42,1);
  assert.deepEqual([...new Set(calls.map(x=>x.when))],[0,.15,.43]);
  assert.ok(calls.every(x=>x.bus==='calls' && x.pan===-.42));
});
test('A quick departure gets one echo and a fresh play inherits no answer',()=>{
  const signal=new KinSignal();
  assert.ok(!signal.tick(.01,'leave'));
  assert.ok(!signal.tick(.12,'scent'));
  assert.ok(signal.tick(.24,'nectar'));
  assert.ok(!signal.tick(5,'nectar'));
  assert.ok(!signal.returned);
});
test('The bend only counts a sustained wide line, independently of navigation targets',()=>{
  const s=new KinSignal(), center={x:112,z:0}, wide={x:35,z:20};
  assert.equal(riverGap(center),0); assert.ok(riverGap(wide)>44);
  s.tick(.5,'bend',wide); s.tick(.4,'bend',center);
  assert.equal(s.wide,false);
  for(let i=0;i<20;i++) s.tick(.05,'bend',wide);
  s.tick(2,'bend',center);
  assert.equal(s.wide,true);
});
test('A stripped gum or closure retargets without spending pollen or crediting a feed',()=>{
  const site=tree=>({tree,bottom:new Vector3(tree,0,0)});
  const g={story:{step:{id:'carry'},flags:{pollinated:0}},lastBlossomTree:1,
    animal:{pos:new Vector3()},branches:{closed:new Set([3])}};
  const blooms=[1,2,3,4].map(site);
  const d=Object.assign(Object.create(Dusk.prototype),{g,blooms,second:blooms[1],
    nodes:new Map(blooms.map(({tree})=>[tree,{uses:tree===2?0:3}]))});
  d.recover();
  assert.equal(d.site.tree,4);
  assert.equal(g.lastBlossomTree,1);
  assert.equal(g.story.flags.pollinated,0);
});
test('An alternate branch inside the camp is a valid manual landing',()=>{
  const at=(x,z)=>({bottom:new Vector3(x,9,z)});
  const site=at(436,-463);
  const g={story:{step:{id:'home'}},animal:{pos:new Vector3(437,16,-463),state:'fly',yaw:0},
    branches:{nearest:()=>site}};
  const d=Object.assign(Object.create(Dusk.prototype),{g,back:[],home:at(370,-475)});
  assert.equal(d.landing(),site);
  d.assist=true;
  assert.equal(d.landing(),null);
});

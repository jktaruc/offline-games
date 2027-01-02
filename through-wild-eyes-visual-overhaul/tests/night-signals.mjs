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
  const mixer={audible:true,levels:{calls:1},ctx:{currentTime:4},cool:new Map(),g:{},
    async play(id,bus,vol,opts) {
      calls.push({id,bus,vol,...opts});
      this.cool.set(opts.key,this.ctx.currentTime+opts.gap);
    }};
  const v=new Voices(mixer);
  v.kin(-.42,1);
  v.kin(-.42,1);
  assert.equal(calls.length,1);
  assert.equal(calls[0].id,'fox-3');
  assert.equal(calls[0].rate,1);
  assert.equal(calls[0].bus,'calls');
  assert.equal(calls[0].pan,-.42);
  mixer.ctx.currentTime+=3;
  v.kin(0,.78,true);
  assert.notEqual(calls[1].id,calls[0].id);
  mixer.ctx.currentTime+=.86;
  v.kin(.5,.55);
  assert.equal(calls[2].id,calls[0].id);
  assert.equal(calls[2].pan,.5);
  assert.ok(calls[2].vol<calls[0].vol);
  mixer.levels.calls=0;
  mixer.ctx.currentTime+=3;
  v.kin(0,1);
  assert.equal(calls.length,3);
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

test('The final bend gives a single bearing without claiming a player call',()=>{
  const kin=new KinSignal();
  kin.tick(1,'leave');
  kin.tick(.5,'scent');
  kin.tick(3,'home');
  kin.nearCamp();
  assert.equal(kin.tick(.2,'home'),false);
  assert.equal(kin.tick(.21,'home'),true);
  assert.equal(kin.returned,false);
  kin.tick(5,'home');
  kin.nearCamp();
  assert.equal(kin.tick(1,'home'),false);
  assert.ok(kin.call('home'));
  const pending=new KinSignal();
  pending.tick(1,'leave');
  pending.tick(3,'home');
  pending.call('home');
  pending.nearCamp();
  assert.equal(pending.tick(.42,'home'),false);
  assert.ok(pending.tick(.45,'home'));
  assert.equal(pending.tick(4,'home'),false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './wild-fixture.mjs';
import {objectSolids, crossesTrunk} from '../../through-wild-eyes-visual-overhaul/js/park-solids.js';
import {GripSpace} from '../../through-wild-eyes-visual-overhaul/js/grip-space.js';
import {SolidSpace} from '../../through-wild-eyes-visual-overhaul/js/solid-space.js';

const p = (x,y,z) => ({x,y,z});

test('a fast low pass hits park furniture at its actual height and leaves room above it', () => {
  const W = {H:()=>3, data:{F:{
    paths:[{pts:[[0,2],[20,2]]}],
    points:['bench','info','bbq','waste_basket','tap'].map((k,i)=>({k,x:2+i*4,z:0}))
  }}};
  const space = new SolidSpace(W);
  const across = (x,y) => space.crosses(p(x,3+y,1),p(x,3+y,-1),.09);
  assert.equal(across(2.87,.45),true); // outer slat beyond the old walking disk
  assert.equal(across(2,.83),true);
  assert.equal(across(2,1),false);
  assert.equal(across(6,.35),false); // open between information board posts
  assert.equal(across(6.62,.35),true);
  assert.equal(across(6,1.6),true);
  assert.equal(across(10,.82),true);
  assert.equal(across(14,.97),true);
  assert.equal(across(18,.86),true);
  for (let i=0;i<5;i++) assert.equal(across(2+i*4,2),false);
});

test('a fence follows the terrain without a phantom wall at the low end', () => {
  const W = {H:x=>x/10,furn:{colliders:[{seg:[0,0,20,0]},{seg:[3,4,3,4]}]}};
  assert.equal(objectSolids(W).length,12);
  const space = new SolidSpace(W);
  assert.equal(space.crosses(p(1,.65,-2),p(1,.65,2)),true);
  assert.equal(space.crosses(p(1,1.6,-2),p(1,1.6,2)),false);
  assert.equal(space.crosses(p(1,1.95,-2),p(1,1.95,2)),true); // rail at mid-span height
  assert.equal(space.crosses(p(19,2.4,-2),p(19,2.4,2)),true);
  assert.equal(space.crosses(p(21,2.4,-2),p(21,2.4,2)),false);
});

test('Old Government House portico keeps its open passage between columns', () => {
  const W = {H:()=>0,ogh:{floor:1,colliders:[{x:0,z:0,r:.3},{x:5.4,z:0,r:.3}]}};
  const space = new SolidSpace(W);
  assert.equal(space.crosses(p(0,2,-3),p(0,2,3)),true);
  assert.equal(space.crosses(p(2.7,2,-3),p(2.7,2,3)),false);
  assert.equal(space.crosses(p(2.7,5,-3),p(2.7,5,3)),true);
});

for (const quality of ['low','high']) {
  test(`${quality} bark tubes stop fast crossings for all five tree models while keeping canopy gaps`,()=>{
    const {branches} = fixture('cockatoo',quality);
    for (let i=0; i<branches.bark.length; i++) {
      const one={treesNear:()=>[0], bark:branches.bark,
        trees:[{x:0,z:0,y:1,s:1,r:.7,t:i}]};
      const across = (a,b,h) => crossesTrunk(one, p(a,h,0),p(b,h,0),.12);
      assert.equal(across(-4,4,1.8),true);
      assert.equal(across(-4,4,28),false);
      assert.equal(across(.14,4,1.8),false); // leave initial contact
      assert.equal(across(.14,-4,1.8),true); // never cross through
      assert.equal(crossesTrunk(one,p(0,32,0),p(0,1.8,0),.12),true);
      assert.equal(across(-4,-2,1.8),false);
      assert.equal(crossesTrunk(one,p(0,2,-3),p(0,2,3),.12),true);
      assert.equal(crossesTrunk(one,p(3,2,-3),p(3,2,3),.12),false);
    }
  });
}

for (const id of ['cockatoo','flyingfox']) {
  test(`${id} no longer glides through the mapped tap or barbecue`,()=>{
    const {W,animal:a,env} = fixture(id);
    env.center={x:130,z:80}; env.radius=1100;
    env.solidSpace=new SolidSpace(W,env.branches);
    for (const kind of ['bbq','tap']) {
      const {x,z} = W.data.F.points.find(n=>n.k===kind);
      a.pos.set(x,W.H(x,z)+.62,z+1.4);
      Object.assign(a,{speed:12,vy:0,yaw:0,state:'fly',roll:0,pitch:0,boost:0});
      a.flight.deflectUntil=-Infinity;
      for (let k=0;k<5;k++) {
        a.flight.update(a,1/30,{x:0,y:0,flap:false},env,{assist:false});
        assert.ok(a.pos.z-z > (kind==='bbq'?.39:.09));
      }
    }
  });
}

test('Low · a cockatoo can land after the first flight despite the limb in front of the closest grip',()=>{
  const g=fixture('cockatoo'), {animal:a,env}=g;
  env.solidSpace=new SolidSpace(g.W,g.branches);
  env.gripSpace=new GripSpace(g);
  a.pos.set(296.47168278374,22.54550277444,225.24043548514);
  a.yaw=Math.atan2(.35167345,-.12417254);
  a.state='fly';
  const blocked=g.branches.site(684,1);
  assert.ok(!a.approachM.clear(a,blocked,env));
  const site=a.target();
  assert.ok(site && site.id!==blocked.id);
  assert.ok(a.act('perchAt',{site}));
  for(let i=0;i<360 && a.state==='approach';i++)a.update(1/30,{x:0,y:0},{});
  assert.equal(a.state,'perch');
  assert.equal(a.site.id,site.id);
});

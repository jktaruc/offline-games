import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {Animal} from '../../through-wild-eyes-visual-overhaul/js/movement.js';
import {SPECIES} from '../../through-wild-eyes-visual-overhaul/js/species.js';
import {Camp} from '../../through-wild-eyes-visual-overhaul/js/ambient.js';
import {game} from './wild-game.mjs';

function setup(id,points) {
  const near=[], reactions=[];
  const sites=[[0,0,0],...points].map(([x,y,z],i)=>({
    top:new V(x,y,z),bottom:new V(x,y,z),dir:new V(1,0,0),
    id:i,tree:0,r:.04,yaw:0
  }));
  const env={trees:[{t:0}],branches:{local:[sites],treesNear:()=>[0],site:(_,i)=>sites[i],closed:new Set()},
    gripSpace:{near:()=>near,react:(a,hop)=>reactions.push(hop)}};
  const a=new Animal(SPECIES[id],env,{model:{}});
  a.placeOnSite(sites[0]);
  const add=(x,y,z,kind=a.contact)=>near.push({pos:new V(x,y,z),kind});
  return {a,sites,near,add,reactions,available:()=>a.actions().some(b=>b.id==='clamber')};
}
function tick(a,n=40,x=0) {
  for(let i=0;i<n;i++) a.branch.update(a,1/30,{x,y:0},a.env);
}

for (const id of ['cockatoo','flyingfox']) {
  test(id+' checks new arrivals even at a cached grip and chooses a clear alternative',()=>{
    const {a,sites,near,add,reactions,available}=setup(id,[[0,0,-1],[1,0,0]]);
    assert.ok(available());
    add(0,0,-1); add(1,0,0);
    assert.ok(!available());
    assert.equal(a.act('clamber'),false);
    near.pop();
    assert.ok(available());
    assert.ok(a.act('clamber'));
    assert.equal(a.hop.site,sites[2]);
    assert.ok(!available());
    tick(a,3);
    assert.equal(a.act('clamber'),false);
    assert.equal(reactions.length,1);
    assert.equal(a.hop,reactions[0]);
    tick(a);
    assert.deepEqual(a.events,['clambered','grip']);
    assert.equal(a.site,sites[2]);
    assert.ok(a.act('clamber'),'return is allowed when the only clear choice');
  });

  test(id+' allows leaving a tight starting spot and checks the actual arc',()=>{
    const {a,near,add,available}=setup(id,[[0,0,-3]]);
    add(0,0,.09);
    assert.ok(available());
    add(0,id==='cockatoo' ? .56 : -.4,-1.53);
    assert.equal(a.act('clamber'),false);
    near.pop();
    add(0,id==='cockatoo' ? -.08 : .08,-1.5,id==='cockatoo' ? 'bottom' : 'top');
    assert.ok(a.act('clamber'),'well separated on the other side of the limb');
  });

  test(id+' sidling stops at neighbours and an interrupted hop retraces to this seat',()=>{
    const {a,sites,add}=setup(id,[[0,0,-1.5]]);
    add(.5,0,0);
    tick(a,90,1);
    assert.ok(a.along>.2 && a.along<=.301);
    const from=a.pos.clone(),along=a.along;
    assert.ok(a.act('clamber'));
    tick(a,4,1);
    add(0,0,-1.5);
    tick(a,85);
    assert.ok(!a.hop);
    assert.equal(a.site,sites[0]);
    assert.equal(a.along,along);
    assert.ok(a.pos.equals(from));
    assert.deepEqual(a.events,[]);
  });

  test(id+' handles closing both ends and taking off mid-transfer',()=>{
    const {a,sites,add}=setup(id,[[0,0,-1]]);
    a.act('clamber'); tick(a,5);
    const pos=a.pos.clone();
    assert.ok(a.act('takeoff'));
    assert.equal(a.hop,null);
    assert.ok(a.pos.equals(pos));
    a.placeOnSite(sites[0]);
    a.act('clamber');
    tick(a,id==='cockatoo' ? 8 : 16);
    const y=a.pos.y;
    add(0,y,a.pos.z-.28); add(0,y,a.pos.z+.28);
    for(let i=0;i<60 && a.hop;i++) tick(a,1);
    assert.equal(a.hop,null);
    assert.equal(a.state,'fly');
    assert.ok(!a.events.includes('clambered'));
  });

  test(id+' can continue past the previous grip or deliberately look back',()=>{
    const {a,sites}=setup(id,[[0,0,-1],[1.55,0,-1]]);
    sites[1].yaw=Math.PI;
    assert.ok(a.act('clamber'));
    tick(a,90);
    assert.equal(a.site,sites[1]);
    assert.ok(a.act('clamber'));
    assert.equal(a.hop.site,sites[2]);
    a.placeOnSite(sites[1]);
    a.lookYaw=.4;
    assert.ok(a.act('clamber'));
    assert.equal(a.hop.site,sites[0]);
  });
}

test('a bill-assisted transfer uses the displaced seat, even when the centre is clear',()=>{
  const {a,add,near}=setup('cockatoo',[[.47,.232,-.157]]);
  add(0,.232,-.157);
  assert.ok(!a.act('clamber'));
  near.pop();
  assert.ok(a.act('clamber'));
  assert.ok(a.hop.anchor);
  tick(a);
  assert.ok(Math.abs(a.along+.47)<1e-6);
});

test('Low park opening climb avoids the sleeper between the two original grips',()=>{
  const g=game('flyingfox','low'),a=g.animal;
  g.camp=new Camp(g.env,g.scene,160);
  g.placeAtStart(a);
  const near=Array.from({length:g.camp.N},(_,i)=>({kind:'bottom',pos:g.camp.detail.sleeper(i,new V())}));
  g.env.gripSpace={near:()=>near};
  assert.ok(a.act('clamber'));
  assert.notEqual(a.hop.site.id,48963);
  for(let i=0;i<35;i++) {
    tick(a,1);
    for (const {pos} of near) if (Math.abs(pos.y-a.pos.y)<.34)
      assert.ok(Math.hypot(pos.x-a.pos.x,pos.z-a.pos.z)>=.2);
  }
  assert.deepEqual(a.events,['clambered','grip']);
});

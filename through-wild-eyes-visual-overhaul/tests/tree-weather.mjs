import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { TreeWeather } from '../js/tree-weather.js';
import { PlantTraces } from '../js/plant-traces.js';

function park(id,quality) {
  const p=new T.Float32BufferAttribute([1,2,0],3);
  const lod={leaves:{geometry:{attributes:{position:p}}}};
  const g={
    mode:'free',scene:new T.Scene(),rig:{reduced:false},presetName:quality,
    W:{P:{treeHi:quality==='high'},trees:{meshes:[[lod,lod]]}},
    env:{trees:[{t:0,x:0,y:0,z:0,r:Math.PI/2,s:1.2}],branches:{treesNear:()=>[0]},
      floor:()=>0,overWater:()=>false},
    animal:{species:{id},pos:new T.Vector3(),site:{bottom:new T.Vector3(0,2,0)},
      state:id==='cockatoo'?'perch':'hang'},
    eco:{weather:{rain:0}}};
  return {g,w:new TreeWeather(g)};
}

for(const [id,q] of [['cockatoo','low'],['flyingfox','high']]) {
  test(id+' · leaf tips hold water briefly after rain, with bounded work and a dry reset',()=>{
    const {w,g}=park(id,q);
    g.eco.weather.rain=1;
    const tick=n=>{for(let i=0;i<n;i++){
      w.update(1/30);
      assert.ok(w.count>=0 && w.count<=w.drops.length);
    }};
    tick(1);
    assert.equal(w.drops[0].p.z,-1.2);
    assert.equal(w.drops[0].p.y,2.4);
    tick(60);
    g.eco.weather.rain=0;
    tick(60);
    assert.ok(w.count && w.air.mesh.visible);
    tick(810);
    assert.equal(w.water,0);
    assert.equal(w.count,0);
    assert.ok(!w.air.mesh.visible);
    w.loosen();
    g.animal.state='fly';
    tick(4);
    assert.ok(w.air.mesh.visible);
    g.rig.reduced=true;
    g.eco.weather.rain=1;
    tick(2);
    assert.ok(!w.air.mesh.visible && !w.lastGrip && !w.water);
    g.rig.reduced=false;
    g.env.branches.treesNear=()=>[];
    tick(20);
    assert.equal(w.count,0);
  });
  test(id+' · particles originate at the visible food and clear when a mode changes',()=>{
    const {w,g}=park(id,q);
    const head=new T.Group(),item=new T.Group(),foodKind=id==='cockatoo'?'gumnut':'blossom';
    item.name='Food · '+foodKind;
    head.position.y=2;
    item.position.x=1;
    head.add(item);
    Object.assign(g.animal,{feedT:3,model:{root:head,head,foodKind}});
    for(let i=0;i<(id==='cockatoo'?37:18);i++)w.update(1/30);
    assert.ok(w.air.mesh.count);
    assert.deepEqual(w.feeding[0].point.toArray(),[1,2,0]);
    g.mode='lab';
    w.update(1/30);
    assert.ok(!w.air.mesh.visible);
    assert.equal(w.feeding[0].animal,null);
  });
}

test('Documentary particles reproduce the same poses after a seek, then leave no idle draw',()=>{
  const scene=new T.Scene(),air=new PlantTraces(scene,14),at=new T.Vector3(0,3,0);
  for(const kind of ['blossom','gumnut','shed','twig']) {
    const pose=age=>{
      air.clear();
      air.burst(kind,at,age,0);
      air.finish();
      return air.mesh.instanceMatrix.array.slice(0,air.mesh.count*16);
    };
    const sample=pose(.25);
    assert.ok(sample.length && sample.length<=14*16);
    assert.ok(sample.every(Number.isFinite));
    assert.equal(pose(2).length,0);
    assert.ok(!air.mesh.visible);
    assert.deepEqual(pose(.25),sample);
  }
  air.dispose();
  assert.ok(!scene.children.length);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { addRiverfront } from '../js/riverfront.js';
import data from '../js/riverfront-data.js';

function wet(x,z) {
  return data.water.some(poly=>{
    let crossing=false;
    for(let i=1;i<poly.length;i++){
      const [a,b]=poly[i-1],[c,d]=poly[i];
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))crossing=!crossing;
    }
    return crossing;
  });
}

const street=[
  {w:12,pts:[[545.69,92.18],[523.71,181.18]]},
  {w:12,pts:[[514.70,178.39],[536.95,90.27]]},
];
function scene() {
  const W={
    scene:new T.Scene(),H:()=>6,waterLevel:4.45,overWater:wet,
    bridges:{decks:[]},airColliders:[],tex:()=>null,
    water:new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial()),
    data:{F:{buildings:[],paths:street}},gltfs:{},
    atmo:{sky:{material:{uniforms:{sunPosition:{value:new T.Vector3()}}}}},
    trees:{imp:{material:new T.MeshBasicMaterial()},impSize:Array(5).fill({w:8,h:13,bottom:0})}
  };
  W.scene.fog=new T.FogExp2(0xadbbaa,.002);
  const root=addRiverfront(W);
  root.updateMatrixWorld(true);
  return {root,W};
}

const {root,W}=scene();

test('The Powerhouse lobby, galleries and roof meet the mapped footprint, including the corner facing the river',()=>{
  const skin=root.getObjectByName('River · glazing');
  const [,height,poly]=data.buildings.find(([id])=>id===1415865381);
  const ground=Math.min(...poly.map(p=>W.H(...p)));
  const [x,z]=poly[5],[bx,bz]=poly[6];
  const normal=new T.Vector3(z-bz,0,bx-x).normalize();
  for(const h of [2.5,9,height-1]){
    const at=new T.Vector3((x+bx)/2,ground+h,(z+bz)/2);
    const ray=new T.Raycaster(at.clone().addScaledVector(normal,4),normal.clone().negate());
    const [hit]=ray.intersectObject(skin);
    assert.ok(hit && hit.point.distanceTo(at)<.001);
    assert.ok(hit.face.normal.dot(normal)>.999);
  }
  const roof=W.airColliders.find(b=>b.poly===poly);
  const ray=new T.Raycaster(new T.Vector3(996,ground+height+4,215),new T.Vector3(0,-1,0));
  assert.ok(Math.abs(ray.intersectObject(root,true)[0].point.y-roof.top)<.001);
  assert.equal(roof.top,ground+height);
  assert.ok(skin.geometry.index.count/3<=data.buildings.reduce((n,b)=>n+b[2].length*2,0));
});

test('River planting uses one crown batch on dry land and keeps the waterway and existing colliders clear',()=>{
  const bank=root.getObjectByName('River · gallery forest');
  assert.ok(bank.isInstancedMesh && bank.count>40);
  const m=new T.Matrix4();
  for(let i=0;i<bank.count;i++){
    bank.getMatrixAt(i,m);
    const {x,y,z}=new T.Vector3().setFromMatrixPosition(m);
    assert.ok(!wet(x,z));
    for(const {pts,w} of street){
      const road=new T.Line3(...pts.map(([a,b])=>new T.Vector3(a,0,b)));
      const trunk=new T.Vector3(x,0,z);
      assert.ok(road.closestPointToPoint(trunk,true,new T.Vector3()).distanceTo(trunk)>w/2);
    }
    if(x<1320)assert.ok(Math.abs(y-W.H(x,z)+.22)<.02);
  }
  const buildings=data.buildings.filter(([id])=>id!==907626857);
  const decks=data.bridges.reduce((n,[,p])=>n+p.length-1,0);
  assert.equal(W.airColliders.length,buildings.length+decks);
  assert.ok(root.getObjectByName('River · rushes').geometry.attributes.position.count<30000);
});

test('Facade lighting follows the sky through sunset without adding a texture sampler',()=>{
  const skin=root.getObjectByName('River · glazing');
  const shader={...T.ShaderLib.standard,uniforms:{}};
  skin.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.solar,W.atmo.sky.material.uniforms.sunPosition);
  assert.equal(shader.uniforms.hazeTint.value,W.scene.fog.color);
  assert.match(shader.vertexShader,/vBay=vec4/);
  assert.match(shader.fragmentShader,/fwidth\(vBay/);
  assert.match(shader.fragmentShader,/#include <fog_fragment>/);
  const samplers=s=>s.match(/uniform\s+sampler[^;]+;/g);
  assert.deepEqual(samplers(shader.fragmentShader),samplers(T.ShaderLib.standard.fragmentShader));
});

test('The distant bend matches the real water at every seam vertex without extending playable water',()=>{
  const bend=root.getObjectByName('River · distant bend');
  assert.equal(bend.material,W.water.material);
  const positions=bend.geometry.attributes.position;
  const points=Array.from({length:positions.count},(_,i)=>new T.Vector3().fromBufferAttribute(positions,i));
  const cap=data.water.flat().filter(([x])=>x>1300);
  for(const [x,z] of cap){
    const seam=new T.Vector3(x,W.waterLevel,z);
    assert.ok(points.some(p=>p.distanceTo(seam)<.0001));
  }
  assert.equal(W.overWater(1438,422),false);
  assert.ok(W.H(1438,422)>W.waterLevel);
  assert.ok(!data.water.flat().some(([x])=>x>1400));
  const ray=new T.Raycaster(new T.Vector3(1438,50,422),new T.Vector3(0,-1,0));
  const [hit]=ray.intersectObject(root,true);
  assert.equal(hit?.object.name,bend.name);
  assert.ok(Math.abs(hit.point.y-W.waterLevel)<.0001);
});

test('The centre of the channel remains open through the seam and around the new bend',()=>{
  const shore=root.getObjectByName('River · floodplain');
  const bend=root.getObjectByName('River · distant bend');
  const down=new T.Vector3(0,-1,0);
  const line=[[1220,266],[1350,335],[1395,358],[1418,377],[1431,397],[1438,425],[1437,446],[1430,464]];
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[a,b]=line[i];
    for(let t=0;t<1;t+=.0625){
      const X=x+(a-x)*t,Z=z+(b-z)*t;
      const ray=new T.Raycaster(new T.Vector3(X,50,Z),down);
      const [ground]=ray.intersectObject(shore);
      assert.ok(ground && ground.point.y<W.waterLevel,`channel blocked at ${X},${Z}`);
      assert.ok(wet(X,Z)||ray.intersectObject(bend).length,`uncovered bank at ${X},${Z}`);
    }
  }
});

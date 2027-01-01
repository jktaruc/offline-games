import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {restShadows,treeCasters} from '../js/high-view.js';
import {batchDistrict} from '../js/perf.js';

test('Stationary exposures reuse bounded shadow ages and invalidate on view, lighting and support changes',()=>{
  const sun=new T.DirectionalLight();
  const camera=new T.PerspectiveCamera(55,1,.04,1500);
  const refresh=restShadows(sun), site={};
  const step=(target=site,dt=.03)=>{
    sun.shadow.needsUpdate=false; // after the renderer consumes the exposure
    return refresh(camera,dt,target);
  };
  assert.ok(step() && step());
  sun.shadow.map=new T.WebGLRenderTarget(2048,2048);
  assert.ok(step());
  assert.ok(!step() && !step() && !step() && step());
  assert.ok(!step());
  camera.rotation.y+=.09;
  assert.ok(step());
  camera.aspect=2; camera.updateProjectionMatrix();
  assert.ok(step());
  sun.position.z+=1;
  assert.ok(step());
  camera.position.x+=.6;
  assert.ok(step());
  assert.ok(step({},0) && step(null,0) && step(null,0));
  sun.shadow.map.dispose();
});

test('Tree batches preserve offscreen casters and restore the complete source on a cut',()=>{
  const xs=[-88,-30,-4,0,2,5,7,11,13,19,23,30,42,44,50];
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),xs.length);
  xs.forEach((x,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0)));
  const sun=new T.DirectionalLight(), camera=new T.OrthographicCamera(-5,5,5,-5,.1,90);
  const select=treeCasters(mesh,sun.shadow);
  const values=()=>Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[16*i+12]).sort((a,b)=>a-b);
  for(let i=0;i<70;i++){
    const x=i%17*4-32, y=34-i%16*4;
    sun.position.set(y,14,0);sun.target.position.set(y,0,0);
    sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
    camera.position.set(x,0,14);camera.updateMatrixWorld();
    const eye=new T.Frustum().setFromProjectionMatrix(new T.Matrix4()
      .multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    select(eye,i%3!==0);
    if(i%3!==0){
      mesh.onBeforeShadow(null,null,camera,sun.shadow.camera);
      const cast=values();
      assert.ok(xs.every(v=>Math.abs(v-y)>5 || cast.includes(v)));
      mesh.onAfterShadow();
    }
    mesh.onBeforeRender();
    const colour=values();
    assert.ok(xs.every(v=>Math.abs(v-x)>5 || colour.includes(v)));
    mesh.onAfterRender();
    assert.deepEqual(values(),xs);
  }
});

test('Town batches keep wall collisions separate from roofing and preserve transformed geometry',()=>{
  const group=new T.Group(), mat=new T.MeshStandardMaterial();
  for(const x of [0,12,24])for(const wall of [true,false]){
    const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),mat);
    mesh.position.set(x,+wall,0);
    mesh.userData.collide=mesh.castShadow=wall;
    group.add(mesh);
  }
  batchDistrict(group);
  assert.equal(group.children.length,2);
  assert.equal(group.children.filter(m=>m.userData.collide).length,1);
  for(const m of group.children){
    assert.equal(m.castShadow,m.userData.collide);
    assert.equal(m.geometry.attributes.position.count,108);
    m.geometry.computeBoundingBox();
    assert.equal(m.geometry.boundingBox.max.x,24.5);
  }
});

import {packAmbientNormals,shareDepth} from '../js/high-view.js';
import {prepareLensDepth} from '../js/ronin-wildlife/portrait-lens.js';

test('High carries signed normals through the ambient pass, preserving denoiser taps and fallback',()=>{
  const ao=new T.GTAOPass(new T.Scene(),new T.PerspectiveCamera(),80,44);
  ao.updatePdMaterial({samples:12});
  const composer={readBuffer:new T.WebGLRenderTarget(80,44),writeBuffer:new T.WebGLRenderTarget(80,44)};
  const world={composer,aoPass:ao,presetName:'high'};
  prepareLensDepth(world);
  shareDepth(world);
  const shade=ao.gtaoMaterial.fragmentShader;
  const filter=ao.pdMaterial.fragmentShader;
  ao.pdMaterial.fragmentShader=filter.replace('sampleTexel.rgb','sampleTexel.xyz');
  assert.equal(packAmbientNormals(ao),false);
  assert.equal(ao.gtaoMaterial.fragmentShader,shade);
  ao.pdMaterial.fragmentShader=filter;
  assert.equal(packAmbientNormals(ao),true);
  assert.equal(ao.pdMaterial.defines.SAMPLES,12);
  assert.match(ao.gtaoMaterial.fragmentShader,/vec4\(ao,viewNormal\)/);
  assert.doesNotMatch(ao.pdMaterial.fragmentShader,/getViewNormal\(sampleUv\)|texel.rgb|sampleTexel.rgb/);
  ao.dispose();composer.readBuffer.dispose();composer.writeBuffer.dispose();
});

import DATA from '../js/riverfront-data.js';
import {skyline} from '../js/park-light.js';

test('Reflected tower envelopes follow the tallest three mapped footprints and local water height',()=>{
  const blocks=skyline(DATA.buildings,()=>6,2);
  assert.equal(blocks.length,3);
  for(const b of blocks){
    const [,h,ring]=DATA.buildings.find(([id])=>id===b.id);
    assert.ok(h>=100 && b.h===h+4);
    const {x,y,z,w}=b.box;
    for(const [u,v] of ring)assert.ok(x<=u&&u<=z&&y<=v&&v<=w);
  }
  assert.deepEqual(skyline([],()=>0,0),[]);
});

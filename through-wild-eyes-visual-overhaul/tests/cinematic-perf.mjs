import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {treeCasters,shareDepth} from '../js/high-view.js';
import {FrameMeter,frameSummary} from '../js/perf.js';
import {prepareLensDepth} from '../js/ronin-wildlife/portrait-lens.js';

test('A visible stall is timed in full, separate from the physics step',()=>{
  const meter=new FrameMeter();
  assert.equal(meter.sample(0),undefined);
  for (let i=0;i<30;i++)meter.sample(1/60);
  const first=meter.sample(2.6);
  assert.equal(first.peakMs,2600);
  assert.ok(Math.abs(first.fps-10)<1e-8);
  assert.deepEqual(meter.sample(4),{fps:.25,peakMs:4000});
  const log=frameSummary([1/60,1/60,1/60,3]);
  assert.deepEqual(log,{frames:4,averageFps:1.31,medianFps:60,fps1Low:.33,fps5Low:.33,worstFrameMs:3000});
});

test('Sun frustum rejects distant tree instances while retaining every matrix for the eye',()=>{
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial(),5);
  const coords=[-80,0,80,2,-1];
  coords.forEach((x,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0)));
  const sun=new T.DirectionalLight();
  const shadow=sun.shadow;
  const select=treeCasters(mesh,shadow);
  const xs=()=>Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[i*16+12]).sort((a,b)=>a-b);
  for(const x of [0,-80,80,0,400,0]){
    sun.position.set(x,10,0);sun.target.position.set(x,0,0);
    sun.updateMatrixWorld();sun.target.updateMatrixWorld();shadow.updateMatrices(sun);
    const expected=coords.filter(u=>Math.abs(x-u)<5).sort((a,b)=>a-b);
    assert.equal(select(),expected.length);
    mesh.onBeforeShadow(null,mesh,null,shadow.camera);
    assert.deepEqual(xs(),expected);
    mesh.onAfterShadow();
    assert.deepEqual(xs(),[-80,-1,0,2,80]);
  }
});

test('High reuses actual depth across compositor swaps, resizing and photo rendering',()=>{
  const camera=new T.PerspectiveCamera(), scene=new T.Scene();
  const ao=new T.GTAOPass(scene,camera,40,32);
  const c={readBuffer:new T.WebGLRenderTarget(40,32),writeBuffer:new T.WebGLRenderTarget(40,32)};
  const world={camera,scene,aoPass:ao,composer:c,presetName:'low'};
  prepareLensDepth(world);
  assert.equal(c.readBuffer.depthTexture,null);
  world.presetName='high';prepareLensDepth(world);
  const bind=shareDepth(world);
  for(let i=0;i<4;i++){
    [c.readBuffer,c.writeBuffer]=[c.writeBuffer,c.readBuffer];
    c.readBuffer.setSize(60+i,40);
    bind();
    assert.equal(ao.depthTexture,c.readBuffer.depthTexture);
    assert.equal(ao.gtaoMaterial.uniforms.tDepth.value,ao.depthTexture);
    assert.equal(ao.pdMaterial.uniforms.tDepth.value,ao.depthTexture);
    assert.equal(ao.gtaoMaterial.defines.NORMAL_VECTOR_TYPE,0);
  }
  ao.dispose();c.writeBuffer.dispose();c.readBuffer.dispose();
});

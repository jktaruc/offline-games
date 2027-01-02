import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {terrainView,treeCasters} from '../js/high-view.js';
import {roostDetail} from '../js/ronin-wildlife/roost.js';

test('Incremental terrain uploads restore exact indices after orbit, crop, re-entry and a pending Photo frame',()=>{
  const geo=new T.PlaneGeometry(106,58,106,58).rotateX(-Math.PI/2);
  const source=geo.index.array.filter((_,i)=>i<7500 || i>13514);
  const index=new T.BufferAttribute(source.slice(),1);
  geo.setIndex(index);
  const position=geo.attributes.position, point=new T.Vector3(), tiles=new Map(), owners=[];
  for(let i=0;i<source.length;i+=3) {
    const key=Math.floor(position.getX(source[i])/16)+':'+Math.floor(position.getZ(source[i])/16);
    if(!tiles.has(key))tiles.set(key,new T.Box3());
    const tile=tiles.get(key);
    owners.push(tile);
    for(let j=0;j<3;j++)tile.expandByPoint(point.fromBufferAttribute(position,source[i+j]));
  }
  for(const tile of tiles.values())tile.expandByScalar(.05);
  const mesh=new T.Mesh(geo), update=terrainView(mesh), gpu=source.slice();
  const eye=new T.OrthographicCamera(-8,8,6,-6,.05,200);
  const projection=new T.Matrix4();
  let partial=false;
  for(let i=0;i<88;i++){
    // Occasionally change the receiver only or hold the eye still.
    if(i%9) {
      eye.position.set(52*Math.sin(i*.13),48,24*Math.cos(i*.17));
      eye.lookAt(eye.position.x,0,eye.position.z-3);
      eye.updateMatrixWorld();
    }
    mesh.castShadow=i%19===0 || i===87;
    mesh.position.x=i<44 ? 0 : -13;
    mesh.updateMatrixWorld();
    projection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    update(projection);
    const version=index.version;
    update(projection);
    assert.equal(index.version,version);
    if(i%4===2)continue; // simulate a second view before the upload
    for(const {start,count} of index.updateRanges){
      if(start>0)partial=true;
      gpu.set(index.array.subarray(start,start+count),start);
    }
    index.clearUpdateRanges();
    const frustum=new T.Frustum().setFromProjectionMatrix(projection.multiply(mesh.matrixWorld));
    const wanted=source.filter((_,j)=>mesh.castShadow || frustum.intersectsBox(owners[Math.floor(j/3)]));
    assert.deepEqual(gpu.slice(0,geo.drawRange.count),wanted);
  }
  assert.ok(partial);
});

test('Rotated, offset and non-uniform tree bounds match all eight transformed corners',()=>{
  const g=new T.BoxGeometry(9,16,4).translate(.28,8,-.19);
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial(),72);
  m.rotation.set(.17,.19,-.32);
  m.position.set(3,7,-8);
  m.updateMatrixWorld();
  const source=new T.Object3D();
  for(let i=0;i<m.count;i++){
    source.position.set(i-36,5*Math.sin(i),12*Math.cos(i*6.3));
    source.rotation.set(.02*i,.45*i,.06*i);
    source.scale.set(.8+Math.cos(i)*.3,1.2,.64);
    source.updateMatrix();
    m.setMatrixAt(i,source.matrix);
  }
  const sun=new T.DirectionalLight(),eye=new T.OrthographicCamera(-6,6,16,-16,.1,120);
  const select=treeCasters(m,sun.shadow);
  for(let i=0;i<20;i++){
    eye.position.set(i*4-40,6,45);
    eye.updateMatrixWorld();
    const volume=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(
      eye.projectionMatrix,eye.matrixWorldInverse));
    select(volume,false);
    const full=m.count;
    m.onBeforeRender();
    const selected=m.count;
    m.onAfterRender();
    for(let j=0;j<full;j++){
      const mat=new T.Matrix4();
      m.getMatrixAt(j,mat);
      const box=g.boundingBox.clone().applyMatrix4(mat.premultiply(m.matrixWorld)).expandByScalar(1.5);
      assert.equal(j<selected,volume.intersectsBox(box));
    }
  }
});

test('A stationary roost still responds to reservations, membership, portrait focus and projection changes',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.05,120);
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),4);
  const sites=[[0,0,-4],[1,0,-6],[0,0,-40],[20,0,-18]];
  sites.forEach((p,i)=>m.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));
  const detail=roostDetail(scene,m,4,1), here=new T.Vector3(),focus=new T.Vector3(0,0,-40);
  detail.update(here,4,0);
  detail.cull(camera);
  assert.equal(m.count+detail.near.count,3);
  const version=detail.near.instanceMatrix.version;
  detail.update(here,4,1);
  detail.cull(camera);
  assert.equal(detail.near.instanceMatrix.version,version);
  assert.equal(scene.userData.coat.uniforms.colonyTime.value,1);
  detail.cull(camera,focus);
  assert.equal(detail.near.instanceMatrix.array[14],-40);
  focus.z=-4;
  detail.cull(camera,focus);
  assert.equal(detail.near.instanceMatrix.array[14],-4);
  detail.reserve([focus]);
  detail.cull(camera,focus);
  assert.equal(detail.near.instanceMatrix.array[14],-6);
  camera.aspect=3;camera.updateProjectionMatrix();
  detail.reserve();
  detail.update(here,4,2);
  detail.cull(camera);
  assert.equal(m.count+detail.near.count,4);
  detail.update(here,1,3);
  detail.cull(camera);
  assert.equal(m.count+detail.near.count,1);
});

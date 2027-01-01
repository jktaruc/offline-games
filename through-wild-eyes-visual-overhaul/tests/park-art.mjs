import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {fitGumSprays} from '../js/ronin-vegetation/foliage.js';
import {LeafFX,WaterFX} from '../js/waterfx.js';
import {landmarkLight} from '../js/park-light.js';

async function template(name) {
  const file=new URL('../../parramatta-park-v3/assets/trees/'+name+'.glb',import.meta.url);
  const {scene}=await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
    .parseAsync(new Uint8Array(readFileSync(file)).buffer,'');
  const parts={};
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if (!o.isMesh) return;
    // Match the park loader's conversion of the packed vertex positions.
    const g=o.geometry.clone(), a=g.attributes.position;
    const xyz=new T.Float32BufferAttribute(new Float32Array(a.count*3),3);
    for (let i=0;i<a.count;i++) xyz.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));
    g.setAttribute('position',xyz);
    g.applyMatrix4(o.matrixWorld);
    parts[/lea/i.test(o.material.name)?'leaves':'bark']=g;
  });
  return parts;
}
const key=p=>[p.x,p.y,p.z].map(v=>Math.round(v*1000)).join(',');

for (const suffix of ['','_lo']) test('Attached, folded gum crowns retain the shipped triangle budget '+(suffix?'Low':'High'), async()=>{
  for (const type of ['gum_med','gum_tall','gum_spread']) {
    const {leaves,bark}=await template(type+suffix);
    const old=leaves.attributes.position.array.slice();
    const out=fitGumSprays(T,leaves,bark);
    const {position,uv}=out.attributes;
    assert.deepEqual(out.index.array,leaves.index.array);
    assert.deepEqual(old,leaves.attributes.position.array);
    assert.equal(position.count,old.length/3);
    assert.ok(position.array.every(Number.isFinite));
    const wood=new Set(), point=new T.Vector3();
    for(let j=0;j<bark.attributes.position.count;j++)
      wood.add(key(point.fromBufferAttribute(bark.attributes.position,j)));
    const corners=Array.from({length:4},()=>new T.Vector3()), plane=new T.Plane();
    let attached=0,folded=0;
    for (let i=0;i<out.index.count;i+=6) {
      for(let j=0;j<6;j++) {
        const k=out.index.getX(i+j);
        corners[2*uv.getY(k)+uv.getX(k)].fromBufferAttribute(position,k);
      }
      const [a,b,c,d]=corners;
      if(wood.has(key(point.lerpVectors(c,d,.5)))) attached++;
      if(Math.abs(plane.setFromCoplanarPoints(a,b,c).distanceToPoint(d))>.03) folded++;
    }
    const count=out.index.count/6;
    assert.ok(attached>.93*count,type+' attachment '+attached+'/'+count);
    assert.ok(folded>.96*count,type+' fold '+folded+'/'+count);
  }
});

test('Landing leaves curl and thin wave crests fade out without new draws',()=>{
  const scene=new T.Scene(), leaves=new LeafFX(scene,8), water=new WaterFX(scene,0);
  const count=scene.children.length;
  leaves.burst(new T.Vector3(1,2,3),4);
  water.ring(1,2);
  leaves.update(.01);
  water.update(.01);
  assert.equal(leaves.mesh.count,4);
  leaves.mesh.geometry.computeBoundingBox();
  assert.ok(leaves.mesh.geometry.boundingBox.getSize(new T.Vector3()).z>.003);
  assert.equal(water.rings.count,1);
  const tint=water.rings.geometry.attributes.color;
  assert.ok(tint.getY(0)<tint.getY(33));
  for(let i=0;i<75;i++){water.update(.05);leaves.update(.05);}
  assert.equal(water.rings.count+leaves.mesh.count,0);
  assert.equal(scene.children.length,count);
});

test('Old Government House and gatehouse shelter retain the park material hooks',()=>{
  const W={};
  for (const [model,name] of [['ogh','render'],['gate','brick']]) {
    const group=new T.Group(), map=new T.Texture();
    const material=new T.MeshStandardMaterial({map});
    material.onBeforeCompile=shader=>{shader.uniforms.contact={value:1};};
    const mesh=new T.Mesh(new T.BoxGeometry(),material);
    mesh.name=name;
    group.add(mesh);
    W[model]={group,floor:12.4};
  }
  landmarkLight(W);
  for (const {group} of Object.values(W)) {
    const {material,name}=group.children[0];
    const shader={...T.ShaderLib.standard,uniforms:{}};
    material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.contact.value,1);
    assert.equal(shader.uniforms.lodgeFloor.value,name==='render'?12.4:-.5);
    assert.match(shader.fragmentShader,name==='render'?/float porch=/:/float arch=/);
    assert.equal(Object.keys(shader.uniforms).length,2);
  }
});

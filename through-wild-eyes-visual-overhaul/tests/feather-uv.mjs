import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {portrait, familyPortrait} from '../js/portrait.js';
import {makeCockatoo} from '../js/models/cockatoo.js';

test('The player, Pip and flock share the same feather signal across independent weather materials',()=>{
  const scene=new T.Scene(), bird={id:'cockatoo'};
  const player=portrait(scene,bird), pip=familyPortrait(scene,bird,true);
  const shared=scene.userData.coat.uniforms.cockatooUV;
  assert.equal(shared.value,0);
  for (const model of [player,pip]) {
    const tags=new Set();
    model.root.traverse(o=>{
      const surface=o.geometry?.attributes.surface;
      if(!surface)return;
      assert.equal(o.material.uniforms.cockatooUV,shared);
      for(let i=0;i<surface.count;i++)tags.add(surface.getZ(i));
    });
    // Contour, chest, crest, both covert faces, long vanes, folded wing.
    for(const tag of [.0625,.125,.1875,.21875,.3125,.375,.4375])assert.ok(tags.has(tag));
  }
  const flock=makeCockatoo(.5);
  let feathers=0,other=0,material;
  flock.root.traverse(o=>{
    if(!o.isMesh)return;
    material=o.material;
    const {vane,position}=o.geometry.attributes;
    assert.equal(vane.count,position.count);
    assert.equal(vane.normalized,true);
    for(const value of vane.array)if(value)feathers++;else other++;
  });
  assert.ok(feathers && other);
  const shader={vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.cockatooUV,shared);
  assert.match(shader.vertexShader,/vane>0\./);
});

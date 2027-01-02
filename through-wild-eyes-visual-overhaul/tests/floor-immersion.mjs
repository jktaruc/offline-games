import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { grassLayers } from '../js/ronin-vegetation/grass.js';
import { groundLight } from '../js/ronin-vegetation/ground.js';
import { PRESETS } from '../js/ronin-vegetation/field.js';
import { wildlifeContact } from '../js/woodland.js';
import { cockatooUV } from '../js/cockatoo-uv.js';

for (const preset of ['low','high']) {
  test(preset+' turf varies shoot height within the previous vertex budget', () => {
    const layers = grassLayers(T, PRESETS[preset], wildlifeContact({trees:{meshes:[]}}).flow);
    const [bunch] = layers.tussock;
    const positions = bunch.attributes.position;
    const uv = bunch.attributes.uv;
    const tips = [];
    for (let i = 0; i < positions.count; i+=2) {
      if (uv.getY(i)===1) tips.push(positions.getY(i));
      if (uv.getY(i)===0) assert.equal(positions.getY(i),0);
    }
    assert.ok(tips.length > (preset==='low'?5:10));
    assert.ok(Math.max(...tips) > 1.6*Math.min(...tips));
    assert.ok(positions.count <= (preset==='low'?40:80));
    assert.ok(bunch.index.count <= (preset==='low'?75:150));
    assert.deepEqual(positions.array, grassLayers(T,PRESETS[preset],{}).tussock[0].attributes.position.array);
    assert.equal(layers.tussock[1],layers.distant[1]);
    const shader={...T.ShaderLib.standard,uniforms:{}};
    layers.tussock[1].onBeforeCompile(shader);
    assert.equal(shader.uniforms.rvUV,cockatooUV);
    assert.match(shader.vertexShader,/vColor.rgb=mix\(vColor.rgb,turf,rvUV/);
  });
}

test('Foraging shadows only follow visible grounded birds and release with terrain', t => {
  const prior = globalThis.document;
  t.after(() => { if (prior) globalThis.document=prior; else delete globalThis.document; });
  const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (o,k) => o[k] ?? (()=>{}) });
  globalThis.document = {createElement:()=>({getContext:()=>ctx})};
  const { flow, dispose } = wildlifeContact({trees:{meshes:[]}});
  const material = new T.MeshStandardMaterial();
  const release = groundLight(T, {width:1,height:1,ground:new Uint8Array(2)},
    [[material,false]], PRESETS.low, flow);
  const { vertexShader, fragmentShader } = T.ShaderLib.standard;
  const shader = {vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.rvUV,cockatooUV);
  assert.match(shader.fragmentShader,/rvUV\*lawn/);
  const {rvFeeding,rvForagers} = shader.uniforms;
  const birds = [2,5].map(x => ({model:{root:{parent:true,visible:true}},
    pos:new T.Vector3(x,1,3),yaw:0,state:'ground'}));
  assert.equal(rvFeeding.value,0);
  flow.shadeBirds(birds);
  assert.equal(rvFeeding.value,2);
  const slot=rvForagers.value[0];
  assert.equal(slot.x,2);
  birds[0].state='fly';
  flow.shadeBirds(birds);
  assert.equal(rvFeeding.value,1);
  assert.equal(slot.x,5);
  birds[1].model.root.parent=null;
  flow.shadeBirds(birds);
  assert.equal(rvFeeding.value,0);
  flow.shadeBirds();
  assert.equal(rvFeeding.value,0);
  release();
  dispose();
  assert.equal(flow.shadeBirds,undefined);
});

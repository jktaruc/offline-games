import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { PRESETS, random } from '../js/ronin-vegetation/field.js';
import { prepareCanopy, spray } from '../js/ronin-vegetation/foliage.js';
import { canopy as lightCanopy } from '../js/light.js';
import { wildlifeContact } from '../js/woodland.js';
import { cockatooUV } from '../js/cockatoo-uv.js';

const canvas = methods => new Proxy(methods,{ get:(obj,key)=>obj[key] ?? (()=>{}) });

test('Gum leaves grow from attached shoots with varied, reproducible tips within the texture',()=>{
  function paint(seed) {
    const leaves=[];
    let x,y,angle,tip;
    const ctx=canvas({
      lineTo(u,v){x=u;y=v;},
      translate(u,v){assert.equal(x,u);assert.equal(y,v);tip=null;},
      rotate(a){angle=a;},
      bezierCurveTo(a,b,c,d,len) {
        if(!len || tip)return;
        tip=[x+Math.cos(angle)*len,y+Math.sin(angle)*len];
        assert.ok(tip.every(z=>z>0&&z<512));
        leaves.push(tip);
      }
    });
    spray(ctx,'sickle',random(seed));
    return leaves;
  }
  const tips=paint(940);
  assert.ok(tips.length>=250);
  assert.deepEqual(tips,paint(940));
  assert.notDeepEqual(tips,paint(941));
});

for(const quality of ['low','high'])test('One filtered gum texture across all gum types on '+quality,t=>{
  const old=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>canvas({})})};
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
  const material=()=>({material:new T.MeshStandardMaterial()});
  const trees={imp:material(),meshes:Array.from({length:5},()=>[{cap:1,leaves:material(),bark:material()}])};
  // The park supplies this hook on its instanced wind materials.
  const leaf=trees.meshes[0][0].leaves.material;
  leaf.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n float hgt = max(0.,position.y);');
  };
  const {flow:wind}=wildlifeContact({trees});
  const slots=trees.meshes.map(()=>({stem:{value:new T.Vector4()},grip:{value:new T.Vector4()}}));
  // Apply the same lighting hooks as the game. High moves the alpha test
  // later in the shader and must still receive the leaf markings.
  const empty={group:new T.Group()};
  leaf.alphaTest=.42;
  lightCanopy({presetName:quality,trees,camera:new T.PerspectiveCamera(),scene:{fog:{color:new T.Color()}},
    water:material(),furn:empty,ogh:empty,gate:empty});
  const canopy=prepareCanopy(T,trees,PRESETS[quality],wind,{slots});
  const maps=trees.meshes.map(([m])=>m.leaves.material.map);
  assert.equal(new Set(maps).size,3);
  assert.equal(maps[0],maps[1]);
  assert.equal(maps[0],maps[4]);
  assert.equal(maps[0].image.width,PRESETS[quality].card);
  assert.equal(maps[0].minFilter,T.LinearMipmapLinearFilter);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  leaf.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/float spraySeed=/);
  assert.match(shader.vertexShader,/rvStem.z\*amount/);
  assert.equal(shader.fragmentShader.match(/texture2D\(map,/g)?.length,1);
  assert.equal(shader.uniforms.rvTime,wind.time);
  assert.equal(shader.uniforms.rvStrength,wind.strength);
  assert.equal(shader.uniforms.rvStem,slots[0].stem);
  assert.equal(shader.uniforms.rvUV,cockatooUV);
  assert.match(shader.vertexShader,/vFlush=detail/);
  const code=shader.fragmentShader;
  const cutout=code.indexOf('diffuseColor.a*=smoothstep'), pigment=code.indexOf('vFlush*ridge');
  assert.ok(cutout>=0 && pigment>cutout && code.indexOf('#include <lights_physical_fragment>')>pigment);
  if(quality==='high') assert.ok(code.includes('if (diffuseColor.a >= alphaTest)'));
  assert.equal(Object.keys(shader.uniforms).filter(k=>shader.uniforms[k]?.value?.isTexture).length,0);
  let freed=0;
  maps[0].addEventListener('dispose',()=>freed++);
  canopy.dispose();
  assert.equal(freed,1);
  assert.equal(leaf.map,null);
});

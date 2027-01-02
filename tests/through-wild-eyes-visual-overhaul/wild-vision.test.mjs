import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4, Scene} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {migrate} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {Vision, VISION, SeedHighlights} from '../../through-wild-eyes-visual-overhaul/js/vision.js';

test('the old vision preference stays with the flying fox, including after a save round trip', () => {
  const save = migrate(null);
  save.settings.vision = true;
  const g = {W: {render() {}}, animal: {species: {id: 'cockatoo'}}, save};
  const v = new Vision(g);
  assert.equal(v.active(), null);
  g.animal.species.id = 'flyingfox';
  assert.equal(v.active(), VISION.flyingfox);
  save.settings[VISION.flyingfox.key] = false;
  save.settings[VISION.cockatoo.key] = true;
  g.save = migrate(JSON.parse(JSON.stringify(save)));
  assert.equal(v.active(), null);
  g.animal.species.id = 'cockatoo';
  assert.equal(v.active(), VISION.cockatoo);
  v.set(v.active());
  assert.equal(v.mat.uniforms.sharp.value, true);
  v.set(VISION.flyingfox);
  assert.equal(v.mat.uniforms.sharp.value, false);
});

test('cockatoo highlights track edible portions, closed trees, distance and the draw limit', () => {
  const base = Array.from({length: 60}, (_,i) => new Matrix4().makeTranslation(i, 1, 0));
  const n = {kind:'lawn', x:0, z:0, first:10, per:40, uses:5, max:5,
    mesh:{visible:true, userData:{base}}};
  const g = {renderer:{getPixelRatio:()=>1}, animal:{pos:{x:0,z:0}},
    eco:{closed:new Set()}, res:{nodes:[n]}};
  const h = new SeedHighlights(new Scene());
  function check(count) {
    h.update(g);
    assert.equal(h.mesh.geometry.drawRange.count, count);
    assert.equal(h.mesh.visible, count > 0);
  }
  check(10);
  assert.equal(h.xyz.getX(0), n.first);
  n.uses = 4; check(8);
  n.uses = 0; check(0);
  n.uses = 5; n.kind = 'blossom'; check(0);
  n.kind = 'gumnut'; n.tree = 6; check(10);
  n.dormant = true; check(0);
  n.dormant = false; g.eco.closed.add(n.tree); check(0);
  g.eco.closed.clear(); n.x = 120; check(0);
  n.x = 0; n.mesh.visible = false; check(0);
  n.mesh.visible = true;
  g.res.nodes = Array(100).fill(n); check(96);
});

test('cockatoo transition follows the draw clock, reverses and respects reduced motion', () => {
  const save = migrate(null), id = {id: 'cockatoo'};
  const g = {W:{render() {}}, save, animal:{species:id}, tour:{hold:true}, rig:{reduced:false}};
  const v = new Vision(g);
  const uv = v.mat.uniforms.strength;
  assert.equal(v.advance(0),null);
  save.settings.cockatooVision = true;
  for (let i=0; i<6; ++i) v.advance(1/30);
  const mid = uv.value;
  assert.ok(mid>.4 && mid<.6);
  save.settings.cockatooVision = false;
  assert.equal(v.advance(1/30), VISION.cockatoo);
  assert.ok(uv.value<mid && uv.value>0);
  for (let i=0; i<8; ++i) v.advance(1/30);
  assert.equal(uv.value,0);
  assert.equal(v.advance(.03),null);
  save.settings.cockatooVision = true;
  g.rig.reduced = true;
  assert.equal(v.advance(0),VISION.cockatoo);
  assert.equal(uv.value,1);
  g.rig.reduced = false;
  id.id='flyingfox';
  assert.equal(v.advance(0),null);
  assert.equal(uv.value,0);
  save.settings.vision = true;
  assert.equal(v.advance(0),VISION.flyingfox);
  assert.equal(uv.value,0);
});

test('colour key is shared by edible props and film seed heads, with no markers at the distant gameplay position',async () => {
  const {cockatooUV,edibleMaterial}=await import('../../through-wild-eyes-visual-overhaul/js/cockatoo-uv.js');
  const {ShaderLib}=await import('../../parramatta-park-v3/js/vendor/three-bundle.min.js');
  for (const meadow of [true,false]) {
    const mat=edibleMaterial({},meadow);
    const shader={uniforms:{},fragmentShader:ShaderLib.standard.fragmentShader};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.cockatooUV,cockatooUV);
    assert.equal(shader.fragmentShader.includes('vColor.r - vColor.g'),meadow);
    assert.match(shader.fragmentShader,/totalEmissiveRadiance \+= kernel/);
  }
  const g={W:{render(){}},scene:new Scene(),save:migrate(null),res:{nodes:[]},animal:{species:{id:'cockatoo'},pos:{x:0,z:0}},
    tour:{scenes:{stage:{}}},renderer:{getPixelRatio:()=>1}};
  const v=new Vision(g);
  v.post=()=>{};
  g.save.settings.cockatooVision=true;
  g.W.render(.03);
  assert.ok(!v.seeds);
  g.tour.scenes.stage=null;
  g.W.render(.03);
  assert.equal(v.seeds.mesh.material.uniforms.strength,cockatooUV);
  g.animal.species.id='flyingfox';
  g.W.render(.03);
  assert.equal(cockatooUV.value,0);
  assert.equal(v.seeds.mesh.visible,false);
});

test('Fox view fades both ways and clears all night cues on a species change',async()=>{
  const {foxSight}=await import('../../through-wild-eyes-visual-overhaul/js/fox-light.js');
  const g={W:{atmo:{night:1},render(){}},save:migrate(null),animal:{species:{id:'flyingfox'}},rig:{}};
  const v=new Vision(g),u=v.mat.uniforms;
  assert.equal(v.advance(.05),null);
  g.save.settings.vision=true;
  for(let i=0;i<4;i++)v.advance(.05);
  const half=foxSight.value;
  assert.ok(half>.40 && half<.6);
  assert.equal(u.foxFade.value,half);
  assert.equal(u.strength.value,0);
  g.save.settings.vision=false;
  assert.equal(v.advance(.05),VISION.flyingfox);
  assert.ok(foxSight.value>0 && foxSight.value<half);
  g.rig.reduced=true;
  assert.equal(v.advance(0),null);
  g.save.settings.vision=true;
  v.advance(0);
  assert.equal(foxSight.value,1);
  g.W.atmo.night=.32;
  v.advance(0);
  assert.equal(foxSight.value,.32);
  g.animal.species.id='cockatoo';
  assert.equal(v.advance(0),null);
  assert.equal(foxSight.value,0);
  assert.equal(u.foxFade.value,0);
});

test('Light sampling never overwrites its input and returns the previous framebuffer',async()=>{
  const {NightMeter}=await import('../../through-wild-eyes-visual-overhaul/js/fox-light.js');
  const m=new NightMeter(), normal={};
  let target=normal,count=0;
  const r={getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},render:quad=>{
    assert.notEqual(target.texture,quad.material.uniforms.last.value);
    assert.equal(target.width*target.height,1);
    assert.equal(quad.material.uniforms.first.value,count===0);
    count++;
  }};
  const a=m.update(r,null,{},0);
  assert.equal(m.update(r,null,{},.04),a);
  assert.notEqual(m.update(r,null,{},.07),a);
  assert.equal(count,2);
  assert.equal(target,normal);
  m.reset();
  r.render=()=>{throw Error('interruption')};
  assert.throws(()=>m.update(r,null,{},0),/interruption/);
  assert.equal(target,normal);
});

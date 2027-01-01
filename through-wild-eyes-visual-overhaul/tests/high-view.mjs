import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { terrainView, foodView, shadowWindow } from '../js/high-view.js';

function view(x, range) {
  const camera = new T.OrthographicCamera(-range, range, range, -range, .1, 150);
  camera.position.set(x, 0, 50);
  camera.updateMatrixWorld();
  return new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
}

test('Terrain turns, gaps and a return to the entire park preserve the original index stream', () => {
  const geo = new T.PlaneGeometry(64, 32, 64, 32).rotateX(-Math.PI/2);
  // Include a gap like the one under the detailed slice and a raised bank.
  const position = geo.getAttribute('position');
  position.setY(10, 5);
  const src = geo.index.array.filter((_, i) => i < 384 || i >= 408);
  geo.setIndex(new T.BufferAttribute(src.slice(), 1));
  const mesh = new T.Mesh(geo);
  const update = terrainView(mesh);
  const drawn = () => geo.index.array.slice(0, geo.drawRange.count);
  for (const x of [24, -24, 0, 16, -16]) {
    update(view(x, 2.5));
    assert.ok(geo.drawRange.count <= 2 * 16 * 32 * 6);
    const visible = new Set(drawn());
    for (const i of src) if (Math.abs(position.getX(i)-x) <= 2.5) assert.ok(visible.has(i));
    const v = geo.index.version;
    update(view(x, 2.5));
    assert.equal(geo.index.version, v, 'same tiles need no upload');
  }
  update(view(130, 8));
  assert.equal(geo.drawRange.count, 0);
  update(view(0, 64));
  assert.deepEqual(drawn(), src);
  mesh.castShadow = true;
  update(view(130, 8));
  assert.deepEqual(drawn(), src, 'never remove potential casters');
});

test('Food viewed from either side keeps its colour, depletion, regrowth and Vision positions', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(.1, .1, .1), new T.MeshBasicMaterial(), 6);
  const base = mesh.userData.base = [];
  for (let i=0; i<6; ++i) {
    base.push(new T.Matrix4().makeTranslation((i < 3 ? -20 : 20) + i%3, 0, 0));
    mesh.setColorAt(i, new T.Color(i/8, 1, .5));
  }
  const nodes = [0,3].map(first => ({ first, per:3, max:3, uses:3 }));
  const update = foodView(mesh, nodes);
  function check(x, range, expected) {
    update(new T.Frustum().setFromProjectionMatrix(view(x, range)));
    assert.equal(mesh.count, expected.length);
    expected.forEach((id, i) => {
      const m = new T.Matrix4();
      mesh.getMatrixAt(i, m);
      assert.deepEqual(m, base[id]);
      assert.equal(mesh.instanceColor.getX(i), id/8);
    });
  }
  check(-20, 5, [0,1,2]);
  check(20, 5, [3,4,5]);
  nodes[1].uses = 1;
  check(20, 5, [3]);
  nodes[0].uses = 0;
  check(-20, 5, []);
  nodes[0].uses = 2;
  check(0, 50, [0,1,3]);
  nodes[0].uses = nodes[1].uses = 3;
  check(0, 50, [0,1,2,3,4,5]);
  assert.deepEqual(base.map(m => m.elements[12]), [-20,-19,-18,20,21,22]);
});

test('Sun and camera motion never crop visible shadow samples, including filter taps', () => {
  const sun = new T.DirectionalLight(), shadow = sun.shadow;
  Object.assign(shadow.camera, {left:-70, right:70, top:70, bottom:-70, near:1, far:900});
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = .018;
  const fit = shadowWindow(sun);
  const camera = new T.PerspectiveCamera(60, .46, .045, 6000);
  fit(camera); // no map until first draw
  const map = shadow.map = new T.WebGLRenderTarget(2048,2048);
  let cropped = 0, full = 0, samples = 0;
  for (const aspect of [.46, 2.16]) for (let i=0; i<32; ++i) {
    const angle = i * Math.PI / 16;
    sun.position.set(200 * Math.cos(angle), 310, -150);
    camera.position.set(4, 9, 2);
    camera.aspect = aspect;
    camera.rotation.set(-.2, angle, .18, 'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    fit(camera);
    if (!map.scissorTest) { full++; continue; }
    cropped++;
    const { x, y, z:w, w:h } = map.scissor;
    for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) for (const dz of [-1,0,.99,.999,.9999,1]) {
      const p = new T.Vector3(dx,dy,dz).unproject(camera).applyMatrix4(shadow.matrix);
      if (p.x<0 || p.y<0 || p.x>1 || p.y>1) continue;
      samples++;
      assert.ok(x <= Math.max(0,p.x*2048-2) && x+w >= Math.min(2048,p.x*2048+2));
      assert.ok(y <= Math.max(0,p.y*2048-2) && y+h >= Math.min(2048,p.y*2048+2));
    }
  }
  assert.ok(cropped > 0 && full > 0 && samples > 100);
});

test('High leaf shading preserves the coverage threshold and the original shading operations', async () => {
  const { canopy } = await import('../js/light.js');
  function fragment(presetName, source = T.ShaderLib.standard.fragmentShader) {
    const material = new T.MeshStandardMaterial({ alphaTest:.285 });
    const empty = {group:new T.Group()};
    canopy({presetName, camera:new T.PerspectiveCamera(), scene:{fog:{color:new T.Color()}},
      water:{material:new T.MeshStandardMaterial()}, furn:empty, ogh:empty, gate:empty,
      trees:{meshes:[[{leaves:{material}}]]}});
    const shader = { vertexShader:T.ShaderLib.standard.vertexShader, fragmentShader:source, uniforms:{} };
    material.onBeforeCompile(shader);
    return shader.fragmentShader;
  }
  const low = fragment('low'), high = fragment('high');
  const gate = high.indexOf('if (diffuseColor.a >= alphaTest)');
  assert.ok(gate > high.indexOf('#include <lights_physical_fragment>'));
  assert.ok(gate < high.indexOf('#include <lights_fragment_begin>'));
  assert.ok(high.includes('} else { discard; }'));
  assert.ok(!high.includes('#include <alphatest_fragment>'));
  assert.ok(low.includes('#include <alphatest_fragment>'));
  for (const chunk of ['map_fragment','normal_fragment_begin','lights_physical_fragment',
      'lights_fragment_begin','lights_fragment_maps','fog_fragment','dithering_fragment'])
    assert.ok(high.includes('#include <' + chunk + '>'));
  const changed = T.ShaderLib.standard.fragmentShader.replace('#include <dithering_fragment>', '');
  assert.equal(fragment('high',changed), fragment('low',changed));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { buildSliceTerrain } from '../../parramatta-park-v3/js/world.js';
import { groundLight } from '../js/ronin-vegetation/ground.js';

// Exercise the actual shared park shader and the game's additions together.
// A failed link here leaves sky showing through the central hole in the coarse grid.
function terrain(t, normalMaps, blocked = false) {
  const prior = globalThis.document;
  t.after(() => { if (prior) globalThis.document = prior; else delete globalThis.document; });
  let reads = 0;
  globalThis.document = { createElement() {
    let image, flipped;
    const ctx = {
      createRadialGradient: () => ({ addColorStop() {} }),
      setTransform(a, b, c, d) { flipped = d === -1; },
      drawImage(img) { image = img; },
      getImageData() {
        if (blocked) throw new Error('Readback blocked');
        reads++;
        const data = new Uint8Array(8).fill(image.id);
        data[flipped ? 4 : 0] = 255;
        return { data };
      },
    };
    return { getContext: () => new Proxy(ctx, { get: (o, k) => o[k] ?? (() => {}) }) };
  }};
  const tex = name => {
    const id = 1 + ['gravel_n.jpg', 'asphalt_n.jpg', 'riverbank_n.jpg', 'litter_n.jpg'].indexOf(name);
    const texture = new T.Texture({ width: 1, height: 2, id });
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  };
  const hf = { x0: 0, z0: 0, px: 1, w: 4, h: 4, sample: () => 0 };
  const mesh = buildSliceTerrain(hf, tex(), tex, { normalMaps, terrainStep: 1 }, tex());
  const dispose = groundLight(T, { ground: new Uint8Array(2), width: 1, height: 1 },
    [[mesh.material, true]], { card: 2 }, {});
  t.after(dispose);
  return () => {
    const { vertexShader, fragmentShader } = T.ShaderLib.standard;
    const shader = { vertexShader, fragmentShader, uniforms: {} };
    mesh.material.onBeforeCompile(shader);
    // Three also binds base colour, environment and DFG lookup, plus
    // the base normal and directional shadow on Medium and above.
    const custom = Object.values(shader.uniforms).filter(u => u?.value?.isTexture).length;
    const count = custom + 3 + (normalMaps ? 2 : 0);
    assert.ok(count <= 16, 'WebGL 2 fragment texture budget exceeded');
    assert.doesNotMatch(shader.fragmentShader, /\bn(Gravel|Asphalt|Mud|Litter)\b/);
    return { count, source: shader.fragmentShader, layers: shader.uniforms.rvNormals?.value, reads };
  };
}

test('Detailed ground shares four full normal layers across renders within 16 samplers', t => {
  const render = terrain(t, true);
  const { count, source, layers } = render();
  assert.equal(count, 14);
  assert.equal(layers.image.depth, 4);
  assert.equal(layers.anisotropy, 8);
  assert.equal(layers.wrapS, T.RepeatWrapping);
  assert.equal(layers.generateMipmaps, true);
  ['0.42','0.22','0.3','0.35'].forEach((scale, i) => {
    assert.ok(source.includes('texture(rvNormals, vec3(vWP.xz * ' + scale + ', ' + i + '.0))'));
    assert.equal(layers.image.data[i * 8], i + 1);
    assert.equal(layers.image.data[i * 8 + 4], 255, 'preserve vertical orientation');
  });
  const next = render();
  assert.equal(next.layers, layers);
  assert.equal(next.reads, 4);
});

test('Low keeps its original texture count and skips the array', t => {
  const { count, layers, reads, source } = terrain(t, false)();
  assert.equal(count, 11);
  assert.equal(reads, 0);
  assert.equal(layers, undefined);
  assert.doesNotMatch(source, /rvNormals/);
});

test('Blocked canvas readback still draws textured soil, paths and shadows', t => {
  const { count, layers, source } = terrain(t, true, true)();
  assert.equal(count, 13);
  assert.equal(layers, undefined);
  assert.doesNotMatch(source, /rvNormals/);
  assert.equal(source.match(/texture2D\(normalMap,/g).length, 5);
  for (const key of ['rvShade', 'tAsphalt', 'tGravel', 'tLitter', 'tMud', 'rvShadow']) assert.ok(source.includes(key));
});

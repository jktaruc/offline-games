// Exercise the terrain index compactor without requiring a WebGL context.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {
  thinSprays,
  atlasBounds,
  sprayUV,
} from '../../through-wild-eyes-definitive/js/ronin-vegetation/crowns.js';
import {
  fallenLimb,
  addLimb,
  addShelf,
} from '../../through-wild-eyes-definitive/js/ronin-vegetation/deadwood.js';
import { reserveInstances } from '../../through-wild-eyes-definitive/js/ronin-vegetation/grass.js';
import { linearTile } from '../../through-wild-eyes-definitive/js/ronin-vegetation/ground.js';
import { roots } from '../../through-wild-eyes-definitive/js/ronin-vegetation/understorey.js';
import { gumLaterals } from '../../through-wild-eyes-definitive/js/ronin-vegetation/laterals.js';
import { canopyAir } from '../../through-wild-eyes-definitive/js/ronin-vegetation/air.js';
import { terrainVisibility } from '../../through-wild-eyes-definitive/js/ronin-vegetation/visibility.js';
import {
  canopyLight,
  stableShadows,
  skipSolidCards,
  reuseSceneShadows,
} from '../../through-wild-eyes-definitive/js/ronin-vegetation/skylight.js';
import { lattice } from '../../through-wild-eyes-definitive/js/ronin-vegetation/surface.js';

import {
  PRESETS,
  zoneAt,
  noise as meadowNoise,
  moistureGrid,
  moisture,
} from '../../through-wild-eyes-definitive/js/ronin-vegetation/field.js';

{
  // Cross a packed byte and a row boundary at different offsets.
  const zones = Uint8Array.of(0, 1, 2, 1, 2, 0, 1, 2, 0, 0);
  const packed = { zoneBits: Uint8Array.of(0b01100100, 0b10010010, 0) };
  for (let i = 0; i < zones.length; i++) {
    assert.equal(zoneAt(packed, i), zones[i]);
    assert.equal(zoneAt({ zones }, i), zones[i]);
  }
  const bytes = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) bytes.set([i, i, i, 255 - i], i * 4);
  const tile = new T.DataTexture(bytes, 16, 16);
  tile.colorSpace = T.SRGBColorSpace;
  linearTile(T, tile);
  for (let i = 0; i < 256; i++) {
    const decoded = new T.Color().setRGB(i / 255, i / 255, i / 255, T.SRGBColorSpace).r;
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(bytes[i * 4 + c] / 255 - decoded) < 0.501 / 255);
    assert.equal(bytes[i * 4 + 3], 255 - i);
  }
  assert.equal(tile.colorSpace, T.NoColorSpace);
  tile.dispose();
}

{
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1);
  mesh.count = 0;
  let released = 0;
  mesh.addEventListener('dispose', () => released++);
  const matrix = new T.Matrix4(),
    ink = new T.Color();
  for (let i = 0; i < 5; i++) {
    assert.ok(reserveInstances(T, mesh, 5));
    mesh.setMatrixAt(i, matrix.makeTranslation(i, 1, 2));
    mesh.setColorAt(i, ink.setRGB(1, i / 4, 0));
    mesh.count++;
  }
  assert.equal(released, 3);
  assert.equal(reserveInstances(T, mesh, 5), false);
  assert.equal(mesh.instanceMatrix.count, 5);
  assert.equal(mesh.instanceColor.count, 5);
  for (let i = 0; i < 5; i++) {
    mesh.getMatrixAt(i, matrix);
    mesh.getColorAt(i, ink);
    assert.equal(matrix.elements[12], i);
    assert.equal(ink.g, i / 4);
  }
  mesh.dispose();
  mesh.geometry.dispose();
  mesh.material.dispose();
}

{
  const map = {
    x0: 100,
    z0: 160,
    width: 20,
    height: 20,
    zones: new Uint8Array(400).fill(1),
    shade: new Uint8Array(400).fill(181),
  };
  const field = { map, height: (x, z) => x * 0.04 + z * 0.02, water: 0 };
  const tree = { x: 109.4, z: 168, t: 4, s: 1 };
  const path = fallenLimb(field, tree);
  assert.ok(path.length > 6);
  assert.deepEqual(path, fallenLimb(field, tree));
  const pieces = [];
  addLimb(path, pieces);
  assert.ok(pieces.length >= 4 && pieces.every(([row]) => row.every((pt) => pt.every(Number.isFinite))));
  const caps = pieces.filter(([, , kind]) => kind === 'bracket');
  assert.equal(caps.length, 4);
  for (const cap of caps) {
    const [rows] = cap;
    const pts = [],
      uv = [],
      colors = [],
      indices = [];
    addShelf(cap, pts, uv, colors, indices);
    assert.equal(indices.length, 40 * 3);
    assert.equal(pts.length, colors.length);
    assert.equal(uv.length * 3, pts.length * 2);
    assert(uv.every((u, j) => j % 2 || u < 0));
    for (let j = 0; j < indices.length; j += 3) {
      const tri = indices.slice(j, j + 3).map((k) => new T.Vector3().fromArray(pts, k * 3));
      assert(new T.Triangle(...tri).getArea() > 1e-10, 'invalid or degenerate shelf');
    }
    for (const row of [rows[0], rows.at(-1)]) {
      assert(
        path.some(([a, b, c, r]) => Math.hypot(row[0] - a, row[1] - b, row[2] - c) < r * 0.95),
        'detached bracket',
      );
    }
    const [x, y, z] = rows[0];
    assert(path.some(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r));
    assert(rows[1][3] > rows[2][3] && rows[2][3] > rows[3][3]);
  }
  for (const [x, y, z, w] of path) assert.ok(y - w < field.height(x, z) && y > field.height(x, z));
  const [x, , z] = path[1];
  assert.equal(fallenLimb({ ...field, water: 12 }, tree), null);
  assert.equal(fallenLimb({ ...field, height: (x) => x * 9 }, tree), null);
  assert.equal(
    fallenLimb({ ...field, mask: (u, v) => [0, Math.hypot(u - x, v - z) < 0.05 ? 1 : 0, 0] }, tree),
    null,
  );
  // Crossing a cell on the same stand must preserve uploaded geometry,
  // including a fallen limb and all four fungal shelves.
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const detail = roots(T, scene, [tree], field, PRESETS.ultra, null, canopyLight(T, null));
  camera.position.set(109, 2, 168);
  detail.update(camera);
  const geo = detail.mesh.geometry;
  assert.equal(detail.limbs.length, 1);
  assert(geo.index.array instanceof Uint16Array);
  const used = new Set(geo.index.array);
  assert.equal(used.size, geo.attributes.position.count);
  assert(Math.max(...used) < geo.attributes.position.count);
  assert.equal(geo.attributes.uv.count, used.size);
  for (const attr of Object.values(geo.attributes)) assert(attr.array.every(Number.isFinite));
  assert.equal(geo.attributes.uv.array.filter((x, i) => i % 2 === 0 && x < 0).length, 4 * 24);
  let releases = 0;
  geo.addEventListener('dispose', () => releases++);
  camera.position.x = 110.1;
  detail.update(camera);
  assert.equal(detail.mesh.geometry, geo);
  assert.equal(releases, 0);
  assert.equal(detail.limbs.length, 1);
  camera.position.x = 199;
  detail.update(camera);
  assert.equal(releases, 1);
  assert.equal(detail.mesh.visible, false);
  assert.equal(detail.limbs.length, 0);
  camera.position.x = 109;
  detail.update(camera);
  assert.deepEqual(detail.mesh.geometry.index.array, geo.index.array);
  assert.deepEqual(detail.mesh.geometry.attributes.position.array, geo.attributes.position.array);
  detail.dispose();
  const dense = roots(
    T,
    scene,
    Array.from({ length: 140 }, () => ({ ...tree })),
    field,
    PRESETS.ultra,
    null,
    canopyLight(T, null),
  );
  dense.update(camera);
  const big = dense.mesh.geometry;
  assert(big.attributes.position.count > 65535 && big.index.array instanceof Uint32Array);
  assert(big.index.array.includes(big.attributes.position.count - 1));
  assert(big.index.array.every((i) => i < big.attributes.position.count));
  dense.dispose();
  console.log('Root reuse, disposal, deterministic re-entry and 16/32-bit indices passed');
  map.zones.fill(0);
  assert.equal(fallenLimb(field, tree), null);
  console.log('Fallen limbs follow sloping ground and respect water, paths and exclusion zones');
}

// Exercise the longer-lived shrubs outside the normal grass footprint.
// A blocked site must remain empty even beside a valid tree.
{
  const map = {
    x0: -64,
    z0: -64,
    width: 128,
    height: 128,
    zones: new Uint8Array(128 * 128).fill(2),
    shade: new Uint8Array(128 * 128).fill(200),
  };
  const field = {
    map,
    height: (x, z) => x * 0.05 - z * 0.01,
    water: -4,
    mask: (x) => (x < 0 ? [1, 0, 0] : [0, 0, 0]),
  };
  const trees = [-21, 21].map((x) => ({ x, y: 0, z: 0, s: 1, t: 4 }));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  for (const profile of Object.values(PRESETS)) {
    const detail = roots(T, scene, trees, field, profile, null, canopyLight(T, null));
    camera.position.set(0, 1, 0);
    detail.update(camera);
    const drift = detail.thickets.map((site) => ({ ...site }));
    assert.equal(drift.length, profile.simple ? 0 : 6);
    for (const s of drift) {
      assert(s.x > 0 && s.y === field.height(s.x, s.z));
      assert(s.h > 0 && s.w > s.h && s.bank);
    }
    camera.position.x = 130;
    detail.update(camera);
    assert.equal(detail.thickets.length, 0);
    camera.position.x = 0;
    detail.update(camera);
    assert.deepEqual(detail.thickets, drift);
    detail.dispose();
    assert.equal(scene.children.length, 0);
  }
  console.log('Shrub site exclusion, height sampling, repeatability and release passed on all presets');
}

// Render-only wood must leave every source perch and triangle intact.
// The two collars are separate rings on this simplified cylindrical gum.
{
  const trunk = new T.CylinderGeometry(0.21, 0.35, 5, 8, 10, true);
  trunk.translate(0, 2.5, 0);
  for (let i = 0; i < trunk.attributes.uv.count; i++)
    trunk.attributes.uv.setY(i, trunk.attributes.position.getY(i));
  const spray = new T.PlaneGeometry(1, 1);
  const level = { cap: 1, bark: { geometry: trunk }, leaves: { geometry: spray } };
  assert.equal(gumLaterals(T, level, 2, 0), undefined);
  const counts = [];
  for (const lod of [0, 1]) {
    const undo = gumLaterals(T, level, 1, lod);
    assert.equal(typeof undo, 'function');
    let count = 0,
      disposed = 0;
    for (const [old, mesh] of [
      [trunk, level.bark],
      [spray, level.leaves],
    ]) {
      const geo = mesh.geometry;
      assert.notEqual(geo, old);
      assert.deepEqual(geo.index.array.slice(0, old.index.count), old.index.array);
      for (const [name, attr] of Object.entries(geo.attributes)) {
        const source = old.attributes[name].array;
        assert.deepEqual(attr.array.slice(0, source.length), source);
        assert(attr.array.every(Number.isFinite));
      }
      assert(geo.index.array.every((i) => i < geo.attributes.position.count));
      count += geo.index.count - old.index.count;
      geo.addEventListener('dispose', () => disposed++);
    }
    counts.push(count / 3);
    undo();
    assert.equal(disposed, 2);
    assert.equal(level.bark.geometry, trunk);
    assert.equal(level.leaves.geometry, spray);
  }
  assert(counts[0] > counts[1] && counts[0] < 340 && counts[1] < 165);
  console.log('Gum render batches restore source geometry. Additional triangles per tree', counts);
}

// Cell choice survives thinning. Changing index order cannot move a UV
// to the other half of the atlas. An unsupported layout gets no remap.
{
  const g = new T.BufferGeometry();
  const uv = new T.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0], 2);
  g.setAttribute('uv', uv);
  const source = uv.array.slice();
  g.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
  const full = sprayUV(T, g, 5);
  assert.ok(full.normalized && full.array.BYTES_PER_ELEMENT === 2);
  assert.ok(Math.abs(full.getX(0) + full.getX(2) - (full.getX(4) + full.getX(6))) > 0.99);
  g.setIndex([4, 5, 6, 6, 5, 7]);
  assert.deepEqual(sprayUV(T, g, 5).array, full.array);
  assert.deepEqual(uv.array, source);
  g.setIndex([0, 1, 2, 2, 1, 7]);
  assert.equal(sprayUV(T, g, 5), null);
  g.setIndex([0, 1, 2, 2, 1, 3]);
  uv.setX(0, 0.25);
  assert.equal(sprayUV(T, g, 5), null);
  console.log('Crossed spray UV, thinning and unknown mesh fallback passed');
}

// Dense crown LOD drops only redundant pairs of crossed cards. Host
// triangles, positions and normals must stay available for disposal.
{
  const src = new T.BufferGeometry(),
    positions = [],
    indices = [];
  for (let i = 0; i < 1000; i++) {
    const x = i % 2 ? 3 : 0,
      radius = i === 900 ? 0.9 : 0.45;
    for (let a = 0; a < 2; a++) {
      const k = positions.length / 3;
      for (const [u, v] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ])
        positions.push(x + (a ? 0 : u * radius), v * radius, a ? u * radius : 0);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  src.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  src.setIndex(indices);
  const lod = thinSprays(T, src, 0.5);
  assert.equal(lod.index.count, 24);
  assert.equal(lod.index.array[0], 900 * 8);
  assert.equal(lod.attributes.position, src.attributes.position);
  assert.equal(src.index.count, 12000);
  src.index.array[3] = 1;
  assert.equal(thinSprays(T, src, 0.5), null);
  const mesh = { geometry: src };
  const [crop] = atlasBounds(T, {
    impSize: [{ h: 10, bottom: -5 }],
    meshes: [[{ cap: 1, bark: mesh, leaves: mesh }]],
  });
  assert.ok(crop.x < 0.41 && crop.x > 0.37 && crop.y > 0.59 && crop.y < 0.63 && crop.z === 0.5);
  console.log('Crown pair retention, fallback and guarded atlas bounds passed');
}

// The canopy projection follows the sun and is independent of camera
// position. A calm wind must leave a stationary opening, even at noon.
const light = canopyLight(T, {});
const direction = new T.Vector3(0.6, 0.8, 0);
light.update(direction, 1, 5, 0);
assert.deepEqual(light.warmth.value.toArray(), [1, 1, 1]);
const calm = light.sky.value.clone();
const air = light.air.value;
const noon = air.clone();
assert(noon.w > 0 && noon.w < 1 && noon.z > noon.x, 'cool midday scattering');
light.update(direction, 0.5, 12, 0);
assert.equal(air.w, noon.w / 2, 'overcast attenuation');
light.update(new T.Vector3(-1, 0.12, 0).normalize(), 3, 13, 0);
assert(air.x > air.z && air.w === noon.w && light.sky.value.x < 0, 'warm low sun and bounded strength');
light.update(direction, 1, 15, 0);
assert.deepEqual(light.sky.value, calm);
assert.equal(air, light.air.value, 'reuse the shared uniform');
assert.deepEqual(air, noon, 'air must not drift with time');
assert.ok(Math.abs(calm.x - 0.75) < 1e-6 && calm.w === 1);
light.update(new T.Vector3(1, 0, 0), 0, 15, 2);
assert.equal(air.w, 0, 'no additive haze at night');
assert(light.warmth.value.x > 1 && light.warmth.value.z < 1);
assert.ok(light.sky.value.toArray().every(Number.isFinite) && light.sky.value.w === 0);
for (const preset of Object.values(PRESETS)) {
  const air = canopyAir(T, preset, light);
  if (preset.mobile) {
    assert.equal(air, null);
    continue;
  }
  const n = preset.radius > 20 ? 32 : 18;
  air.begin();
  for (let j = 0; j < 120; j++) air.add({ x: 1 + j, z: 10, y: 0, t: 4, s: 1 }, j * j);
  air.end();
  assert.equal(air.update(), 0);
  light.update(direction, 0.82, 7, 0.35);
  assert.equal(air.update(), n);
  const [shafts, dust] = air.group.children;
  assert.equal(shafts.geometry.instanceCount, n);
  assert.equal(dust.geometry.drawRange.count, 7 * n);
  const motes = dust.geometry.attributes.position;
  for (let i = 0; i < 7 * n; i++) assert.equal(motes.getZ(i) < 0, i % 7 === 0);
  assert.equal(shafts.geometry.attributes.gap.getX(0), 1);
  assert.ok(shafts.material.depthTest && !shafts.material.depthWrite);
  shafts.onBeforeRender(null, { overrideMaterial: {} });
  assert.equal(shafts.geometry.drawRange.count, 0);
  shafts.onBeforeRender(null, { overrideMaterial: null });
  assert.equal(shafts.geometry.drawRange.count, 6);
  light.update(direction, 0, 9, 0.4);
  assert.equal(air.update(), 0);
  let disposed = 0;
  for (const mesh of air.group.children)
    for (const resource of [mesh.geometry, mesh.material])
      resource.addEventListener('dispose', () => disposed++);
  air.dispose();
  assert.equal(disposed, 4);
}
console.log('Shaft and pollen budgets, daylight fade, override pass exclusion and disposal passed');
const marker = '#include <shadowmap_pars_fragment>';
const originalShader = T.ShaderChunk.shadowmap_pars_fragment;
for (const profile of Object.values(PRESETS)) {
  const shader = { fragmentShader: marker };
  stableShadows(T, shader, profile);
  assert.equal(shader.fragmentShader.includes('vec2(.632'), !profile.simple);
  assert.equal(T.ShaderChunk.shadowmap_pars_fragment, originalShader);
}
const fallback = { fragmentShader: marker };
stableShadows({ ShaderChunk: { shadowmap_pars_fragment: 'different engine' } }, fallback, { mobile: true });
assert.equal(fallback.fragmentShader, marker);

// Reproduce the terrain shader's texel-center sampling and interpolation
// independently of the vegetation generator. Exercise both sides of zero.
const pixels = moistureGrid(),
  { margin, size, frequency, offset } = moisture;
const smooth = (t) => t * t * (3 - 2 * t);
let worst = 0;
for (let x = 50.13; x <= 668; x += 1.21)
  for (let z = -50; z <= 448; z += 2.04) {
    const u = x * frequency + offset,
      v = z * frequency;
    const col = Math.floor(u) + margin,
      row = Math.floor(v) + margin;
    assert.ok(col >= 0 && row >= 0 && col < size - 1 && row < size - 1);
    const k = col + size * row,
      s = smooth(u - Math.floor(u)),
      t = smooth(v - Math.floor(v));
    const texel =
      ((1 - t) * ((1 - s) * pixels[k] + s * pixels[k + 1]) +
        t * ((1 - s) * pixels[k + size] + s * pixels[k + size + 1])) /
      255;
    worst = Math.max(worst, Math.abs(texel - meadowNoise(u, v)));
  }
assert.ok(worst <= 1 / 255, 'turf and blade moisture diverged');
console.log('Meadow and blade masks agree to one byte', worst);

const noise = lattice(385);
for (let i = -40; i <= 40; i++) {
  const u = i / 93,
    v = (i + 7) / 81;
  assert.ok(Math.abs(noise(u, v, 13, 6) - noise(u + 1, v - 1, 13, 6)) < 1e-12);
}
const width = 82,
  height = 67,
  points = [],
  indices = [],
  boxes = [];
for (let z = 0; z < height; z++)
  for (let x = 0; x < width; x++) {
    const y = x === 18 && z === 41 ? 31 : noise(x / width, z / height, 7, 4) * 4;
    points.push(x, y, z);
    // An opening in the coarse park grid and partial blocks along both edges.
    if (x === width - 1 || z === height - 1 || (x >= 26 && x < 51 && z >= 25 && z < 35)) continue;
    const a = x + width * z,
      d = a + width;
    indices.push(a, d, a + 1, a + 1, d, d + 1);
  }
const g = new T.BufferGeometry();
g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
g.setIndex(indices);
const corner = new T.Vector3();
for (let i = 0; i < indices.length; i += 6) {
  const box = new T.Box3();
  for (const j of [0, 1, 2, 5])
    box.expandByPoint(corner.fromBufferAttribute(g.attributes.position, indices[i + j]));
  boxes.push(box);
}
const original = g.index.array.slice(),
  usage = g.index.usage;
// Exercise the coarser park block height and ensure the exact matrix
// shortcut expires on a lens change, even if the camera position stays put.
{
  const coarse = g.clone().scale(4, 1, 4),
    backup = coarse.index.array.slice();
  const lens = new T.PerspectiveCamera(35, 1, 0.01, 120);
  lens.position.set(148, 8, 192);
  lens.lookAt(148, 0, 16);
  lens.updateMatrixWorld();
  const park = terrainVisibility(T, [coarse]);
  const slim = park.update(lens);
  assert(slim > 0 && slim < park.full);
  lens.fov = 105;
  lens.updateProjectionMatrix();
  assert(park.update(lens) > slim);
  park.dispose();
  assert.deepEqual(coarse.index.array, backup);
  coarse.dispose();
}
const terrain = terrainVisibility(T, [g]),
  cam = new T.PerspectiveCamera(55, 1.6, 0.05, 63),
  frustum = new T.Frustum();
const clip = new T.Matrix4();
let required = 0;
for (let i = 0; i < 120; i++) {
  const a = (i * Math.PI) / 60;
  cam.position.set(36 + 31 * Math.cos(a), 5 + (i % 11), 31 + 24 * Math.sin(a));
  cam.lookAt(35, 2, 37);
  cam.aspect = i % 2 ? 1.6 : 0.625;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const count = terrain.update(cam),
    version = g.index.version;
  assert.equal(terrain.update(cam), count);
  assert.equal(g.index.version, version, 'stationary camera triggered an upload');
  assert.equal(g.drawRange.count, count * 3);
  const submitted = new Set();
  for (let k = 0; k < g.drawRange.count; k += 6) submitted.add(g.index.array[k]);
  assert.equal(submitted.size * 2, count);
  for (let k = 0; k < boxes.length; k++)
    if (frustum.intersectsBox(boxes[k])) {
      assert.ok(submitted.has(original[k * 6]), 'terrain gap while turning');
      required++;
    }
}
terrain.dispose();
assert.deepEqual(g.index.array, original);
assert.equal(g.index.usage, usage);
assert.equal(g.drawRange.count, Infinity);
g.setIndex([2, 3, 5, 4, 3, 2]);
assert.equal(terrainVisibility(T, [g]).full, 0);
assert.deepEqual([...g.index.array], [2, 3, 5, 4, 3, 2]);
console.log(
  '120 alternating camera aspects,',
  required,
  'visible quad checks, restoration and texture wrap passed',
);

// A normal-only render must neither fill in cutouts nor suppress the next
// shadow, colour, or custom override pass. Keep existing callbacks intact.
{
  const calls = [];
  const mesh = {
    count: 23,
    onBeforeRender() {
      calls.push('before');
    },
    onAfterRender() {
      calls.push('after');
    },
  };
  const original = { ...mesh };
  assert.equal(skipSolidCards(mesh, PRESETS.low), undefined);
  assert.deepEqual(mesh, original);
  const restore = skipSolidCards(mesh, PRESETS.high);
  for (const material of [{ isMeshNormalMaterial: true }, null, { isMeshDepthMaterial: true }]) {
    const scene = { overrideMaterial: material };
    mesh.onBeforeRender(null, scene);
    assert.equal(mesh.count, material?.isMeshNormalMaterial ? 0 : 23);
    mesh.onAfterRender(null, scene);
    assert.equal(mesh.count, 23);
  }
  assert.equal(calls.join(','), 'before,after,before,after,before,after');
  restore();
  assert.deepEqual(mesh, original);
}
console.log('Normal pass cutout exclusion and shadow pass restoration passed');

{
  const renderer = { shadowMap: { enabled: true, autoUpdate: true, needsUpdate: false } };
  const pass = {
    normalMaterial: {},
    render(r, fail) {
      assert.equal(this, pass);
      assert.equal(r, renderer);
      if (fail) throw new Error('interrupted pass');
      return r.shadowMap.autoUpdate;
    },
  };
  const original = pass.render;
  const restore = reuseSceneShadows(pass);
  assert.equal(pass.render(renderer), false);
  assert.equal(renderer.shadowMap.autoUpdate, true);
  assert.throws(() => pass.render(renderer, true), /interrupted pass/);
  assert.equal(renderer.shadowMap.autoUpdate, true);
  renderer.shadowMap.needsUpdate = true;
  assert.equal(pass.render(renderer), true);
  renderer.shadowMap.autoUpdate = false;
  assert.equal(pass.render(renderer), false);
  assert.equal(renderer.shadowMap.autoUpdate, false);
  restore();
  assert.equal(pass.render, original);
  reuseSceneShadows(undefined)();
  console.log('GTAO shadow reuse, explicit requests, exception recovery and disposal passed');
}

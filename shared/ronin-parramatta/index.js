// A map has no loop, input, player, persistence or service worker of its own.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { loadPark } from '../../parramatta-park-v3/js/park.js';
import { presetDate } from '../../parramatta-park-v3/js/sun.js';
import { canopy } from './light.js';
import { woodland } from './woodland.js';
import { addRiverfront } from './riverfront.js';
import { addNorthBank } from './north-bank.js';
import { clearance, constrainNorth } from './north-edge.js';
import { BranchIndex } from './sites.js';
import { SolidSpace } from './solid-space.js';
import { batchDistrict, mergeStatic } from './batch.js';
import { ParkLight } from './park-light.js';

export { THREE, clearance, constrainNorth };
export { default as northData } from './north-data.js';
export { default as riverfrontData } from './riverfront-data.js';
export { victoriaZ, drawDistrict } from './north-edge.js';
export { createStadium } from './stadium.js';
export { createCathedralSquare } from './cathedral-square.js';

const eastScale = 111320 * Math.cos(33.81 * Math.PI / 180);
export function project(lat, lon) {
  return { x: (lon - 150.995) * eastScale, z: (-lat - 33.81) * 110950 };
}
export function unproject(x, z) {
  return { lat: -33.81 - z / 110950, lon: 150.995 + x / eastScale };
}

const additionalPlaces = [
  {id:'powerhouse', name:'Powerhouse Parramatta', x:1001, z:215, r:62},
  {id:'stadium', name:'CommBank Stadium', x:466.6, z:-156.5, r:105},
  {id:'cathedral', name:'St Patrick’s Cathedral', x:776, z:-131, r:37},
  {id:'square', name:'Prince Alfred Square', x:862, z:-91, r:65},
];

function stillContact(wind) {
  const zero = () => ({value: new THREE.Vector4(0,0,0,0)});
  return { flow: {
    ...wind, direction: {value:new THREE.Vector2(.92,-.38)},
    axis: {value:new THREE.Vector2()}, contact:zero(), shadow:zero()
  }};
}

// Only release objects created by the loader. Actors attached by the host
// after loading may have a longer lifetime than the map.
function releaseWorld(W, owned) {
  W.detachContext?.();
  W.vegetation?.dispose();
  const resources = new Set();
  function collect(node) {
    if (node.isInstancedMesh) resources.add(node);
    if (node.geometry) resources.add(node.geometry);
    for (const material of [node.material].flat()) {
      if (!material || resources.has(material)) continue;
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      for (const u of Object.values(material.uniforms || {})) if (u.value?.isTexture) resources.add(u.value);
    }
  }
  for (const root of owned) {
    if (root.parent === W.scene) root.removeFromParent();
    root.traverse(collect);
  }
  W.atmo.envScene.traverse(collect);
  for (const obj of resources) obj.dispose?.();
  W.atmo.sun.shadow.dispose();
  W.atmo.env?.dispose();
  W.atmo.pmrem.dispose();
  W.scene.environment = null;
  for (const pass of W.composer?.passes || []) pass.dispose?.();
  W.composer?.dispose();
  W.renderer.dispose();
}

/** Load on a dedicated canvas. Hosts can opt into custom contact uniforms
 * and drive lighting and visibility manually via the underlying world. */
export async function loadParramatta({
  canvas, preset = 'low', time = 'midday', build = 'parramatta',
  base = new URL('../../parramatta-park-v3/', import.meta.url),
  ui, onContextLost, onContextRestored = () => {},
  wind = {time:{value:0}, strength:{value:.6}, fade:{value:new THREE.Vector4(0,0,0,0)}},
  contact = () => stillContact(wind),
} = {}) {
  if (!canvas?.getContext) throw new TypeError('A dedicated canvas is required');
  const graphics = preset === 'low' ? {pr:.64, treeLo:39, treeFar:610, grass:0} : {grass:0};
  const W = await loadPark({
    canvas, preset, build, wind, graphics, onContextLost, onContextRestored,
    base: String(base).replace(/\/?$/, '/'),
    ui: {status: s => ui?.status?.(s), progress: (n,p) => ui?.progress?.(n,p)}
  });
  try {
    const { scene, camera, renderer } = W;
    // The riverfront extends the DEM, then the stadium and square refine
    // ground and roof queries. Build static indices only after both steps.
    canopy(W);
    const riverfront = addRiverfront(W);
    const north = addNorthBank(W);
    W.vegetation = woodland(W, contact(W));
    const branches = new BranchIndex(W);
    const solids = new SolidSpace(W, branches);
    batchDistrict(W.gen.group);
    mergeStatic(W.bridges?.group);
    const light = new ParkLight(W);
    const owned = scene.children.slice();
    const landmarks = [...W.data.landmarks, ...additionalPlaces].map(place => ({...place}));
    let elapsed = 0, refresh = true, disposed = false;

    function resize(width = canvas.clientWidth || innerWidth, height = canvas.clientHeight || innerHeight) {
      if (!(width > 0 && height > 0)) return;
      if (W.presetName === 'low') {
        W.pr = W.maxPR = Math.min(devicePixelRatio || 1, W.P.pr, Math.sqrt(325000/(width*height)));
        renderer.setPixelRatio(W.pr);
      }
      renderer.setSize(width, height, false);
      W.composer?.setPixelRatio(W.pr);
      W.composer?.setSize(width, height);
      camera.aspect = width/height;
      camera.updateProjectionMatrix();
      refresh = true;
    }
    function setTime(value) {
      const date = value instanceof Date ? value : presetDate(value);
      const sun = W.atmo.set(date);
      north.update(W.atmo.night);
      light.relight(sun);
      W.trees.setDaylight(sun.day, W.atmo.night);
      return sun;
    }
    function update(dt, focus = camera.position) {
      elapsed += dt;
      wind.time.value = elapsed;
      light.update(elapsed, 0, wind.strength.value);
      W.atmo.follow(focus, dt, elapsed);
      camera.updateMatrixWorld();
      W.trees.update(camera, dt, refresh);
      refresh = false;
      W.vegetation.update(camera, camera.position.y - W.H(camera.position.x,camera.position.z) < 25);
    }
    resize();
    if (time !== null) setTime(time);
    return {
      scene, camera, renderer, world: W, branches, solids, light, wind, north, riverfront, landmarks,
      heightAt: W.H, roofAt: W.roofAt, overWater: W.overWater, waterLevel: W.waterLevel,
      floorAt: (x,z,y) => Math.max(W.H(x,z), W.roofAt(x,z,y)),
      clearance, constrainNorth, setTime, resize, update, render: W.render,
      dispose() {
        if (disposed) return;
        disposed = true;
        releaseWorld(W, owned);
      }
    };
  } catch (error) {
    releaseWorld(W, W.scene.children.slice());
    throw error;
  }
}

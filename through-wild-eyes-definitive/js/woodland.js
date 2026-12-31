// Parramatta adapter. The generator has no references to gameplay or the park loader.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';
import { PRESETS, habitat, gridSampler } from './ronin-vegetation/field.js?v=9bcd90c681';
import { terrainVisibility } from './ronin-vegetation/visibility.js?v=9bcd90c681';
import { groundLight } from './ronin-vegetation/ground.js?v=9bcd90c681';
import { reuseSceneShadows } from './ronin-vegetation/skylight.js?v=9bcd90c681';
import { herbs, roots } from './ronin-vegetation/understorey.js?v=9bcd90c681';
import { prepareCanopy } from './ronin-vegetation/foliage.js?v=9bcd90c681';
import { grassLayers, scatter } from './ronin-vegetation/grass.js?v=9bcd90c681';

// Decode during park setup. The host atlas remains usable if WebP is missing.
const ridge = new Image();
ridge.src = new URL('./ronin-vegetation/ridge.webp', import.meta.url).href;

export function woodland(W) {
  const {
      scene,
      data: { F, V1 },
      trees,
    } = W,
    profile = PRESETS[W.presetName];
  // A coarser height grid underlaps the detailed terrain along the seam.
  const slice = scene.getObjectByName('terrain-slice'),
    park = scene.getObjectByName('terrain-park');
  const fine = gridSampler(slice.geometry),
    coarse = gridSampler(park.geometry);
  const visible = terrainVisibility(THREE, [slice.geometry, park.geometry]);
  const height = (x, z) => {
    const h = fine(x, z);
    if (x > 51 && x < 667 && z > -49 && z < 447) return h;
    return Math.max(h, coarse(x, z));
  };
  const map = habitat({
    x0: -640,
    z0: -960,
    width: 1536,
    height: 2048,
    land: V1.park,
    block: [...V1.surfaces, ...V1.buildings.map((b) => b[0]), ...F.buildings.map((b) => b.pts)],
    paths: [...V1.roads, ...V1.tracks.map((p) => [p, 2]), ...F.paths.map((p) => [p.pts, p.w || 2])],
    water: [...V1.water, ...F.river],
    trees: trees.list,
  });
  const field = { map, height, water: W.waterLevel, mask: W.splat };
  // The host has already decoded both CC0 scans for its terrain. Reuse
  // the pixels at setup without retaining any additional GPU samplers.
  const scans = { leaves: W.tex('litter_d.jpg').image, grass: W.tex('grass2_d.jpg').image };
  const contact = groundLight(
    THREE,
    map,
    [
      [slice, true],
      [park, false],
    ],
    profile,
    scans,
  );
  const canopy = prepareCanopy(THREE, trees, profile, wind, contact.light, scans, ridge);
  const layers = {
    ...grassLayers(THREE, profile, wind, contact.light),
    ...herbs(THREE, profile, wind, contact.light, scans),
  };
  const detail = roots(THREE, scene, trees.list, field, profile, canopy.bark, contact.light);
  const system = scatter(THREE, { scene, field, profile, layers, detail, contact });
  const restoreAO = reuseSceneShadows(W.aoPass);
  return {
    ...system,
    field,
    profile,
    update(camera, enabled, scale, force) {
      // The host also uses this light for the moon and dims it in storms.
      const sun = W.atmo.sun;
      const daylight = sun.color.r >= sun.color.b ? (1 - W.atmo.night) * (sun.intensity / 2.6) : 0;
      contact.light.update(W.atmo.dir, daylight, wind.time.value, wind.strength.value);
      canopy.update(camera, sun);
      system.stats.terrain = visible.update(camera);
      system.stats.unclipped = visible.full;
      system.update(camera, enabled, scale, force);
    },
    dispose() {
      restoreAO();
      visible.dispose();
      system.dispose();
      canopy.dispose();
      contact.dispose();
    },
  };
}

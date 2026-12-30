// Parramatta adapter. The generator has no references to gameplay or the park loader.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';
import { PRESETS, habitat, gridSampler } from './ronin-vegetation/field.js';
import { terrainVisibility } from './ronin-vegetation/visibility.js';
import { groundLight } from './ronin-vegetation/ground.js';
import { herbs, roots } from './ronin-vegetation/understorey.js';
import { prepareCanopy } from './ronin-vegetation/foliage.js';
import { grassLayers, scatter } from './ronin-vegetation/grass.js';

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
  const contact = groundLight(
    THREE,
    map,
    [
      [slice, true],
      [park, false],
    ],
    profile,
    wind,
  );
  const canopy = prepareCanopy(THREE, trees, profile, wind);
  const layers = { ...grassLayers(THREE, profile, wind), ...herbs(THREE, profile, wind) };
  const detail = roots(THREE, scene, trees.list, field, profile, canopy.bark);
  const system = scatter(THREE, { scene, field, profile, layers, detail, contact });
  return {
    ...system,
    field,
    profile,
    update(camera, enabled, scale, force) {
      canopy.update();
      system.stats.terrain = visible.update(camera);
      system.stats.unclipped = visible.full;
      system.update(camera, enabled, scale, force);
    },
    dispose() {
      visible.dispose();
      system.dispose();
      canopy.dispose();
      contact.dispose();
    },
  };
}

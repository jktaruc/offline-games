// Parramatta adapter. The generator has no references to gameplay or the park loader.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { BranchMotion } from './branch-motion.js?v=2c8fe7f5c1';
import { habitatContact } from './habitat-contact.js?v=2c8fe7f5c1';
import { PRESETS, habitat, gridSampler } from './ronin-vegetation/field.js?v=2c8fe7f5c1';
import { groundLight } from './ronin-vegetation/ground.js?v=2c8fe7f5c1';
import { herbs, roots } from './ronin-vegetation/understorey.js?v=2c8fe7f5c1';
import { prepareCanopy } from './ronin-vegetation/foliage.js?v=2c8fe7f5c1';
import { grassLayers, scatter } from './ronin-vegetation/grass.js?v=2c8fe7f5c1';

export function woodland(W) {
  const {
      scene,
      data: { F, V1 },
      trees,
    } = W,
    profile = PRESETS[W.presetName];
  // A coarser height grid underlaps the detailed terrain along the seam.
  const fine = gridSampler(scene.getObjectByName('terrain-slice').geometry);
  const coarse = gridSampler(scene.getObjectByName('terrain-park').geometry);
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
  const { flow: wind, follow } = habitatContact(W);
  wind.sun = { value: W.atmo.dir };
  const field = { map, height, water: W.waterLevel, mask: W.splat };
  const releaseLight = groundLight(
    THREE,
    map,
    [
      [scene.getObjectByName('terrain-slice').material, true],
      [scene.getObjectByName('terrain-park').material, false],
    ],
    profile,
    wind,
  );
  // The loader's multisampled atlas has a single mip level. Resolve it
  // once to a filtered texture, then release the large bake target. This
  // also applies on Low where distant trees start much nearer the lens.
  const source = trees.atlas;
  if (source.isRenderTargetTexture) {
    const atlas = new THREE.FramebufferTexture(source.image.width, source.image.height);
    atlas.flipY = false;
    atlas.colorSpace = source.colorSpace;
    atlas.generateMipmaps = true;
    atlas.minFilter = THREE.LinearMipmapLinearFilter;
    atlas.magFilter = THREE.LinearFilter;
    W.renderer.copyTextureToTexture(source, atlas);
    trees.atlas = trees.imp.material.map = atlas;
    source.renderTarget?.dispose();
  }
  const branchMotion = new BranchMotion(trees);
  const canopy = prepareCanopy(THREE, trees, profile, wind, branchMotion);
  const layers = { ...grassLayers(THREE, profile, wind), ...herbs(THREE, profile, wind) };
  const detail = roots(THREE, scene, trees.list, field, profile, canopy.bark);
  const system = scatter(THREE, { scene, field, profile, layers, detail, wind });
  return {
    ...system,
    follow,
    branchMotion,
    flow: wind,
    field,
    profile,
    dispose() {
      system.dispose();
      canopy.dispose();
      releaseLight();
    },
  };
}

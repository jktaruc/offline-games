# Ronin vegetation

The renderer lives under the game's `js/` directory so the existing offline builder discovers its modules automatically. It accepts Three.js and scene data from a host. All game imports stay in [woodland.js](../woodland.js). No wildlife-model module, animal state, input, network requests or save access are required. See the [forest light study](../../qa/vegetation/forest/README.md), the [canopy light and walking study](../../qa/vegetation/canopy/README.md), the [grass and distant foliage report](../../qa/vegetation/edges/README.md), the [understorey study](../../qa/vegetation/refinement/README.md) and the [first study](../../qa/vegetation/README.md).

## Private build

Run these commands at the root of the vegetation worktree with Python 3. The output directory is new on each run.

```sh
export TMPDIR="$PWD/../"
preview=$(python3 tests/through-wild-eyes-definitive/vegetation-preview.py | tail -1)
python3 -m http.server 8773 --bind 127.0.0.1 --directory "$preview"
```

Open `http://localhost:8773/through-wild-eyes-vegetation/?q=medium&autostart=1&species=ibis` on the machine serving it. Choose **Menu → Graphics** to change the preset or set `q` on a fresh launch. The private preview script copies the edition and shared park, substitutes the `twe-vegetation-lab-` prefix for saves, benchmark data and caches in that copy, stamps all imports and writes a matching manifest before renaming the game folder. Its worker lives under the vegetation path. No production save migration occurs. For the regression suite only, add `--fixture` to that Python command. It adds local aliases for tests that expect the original URL structure. Keep the fixture private.

## Presets

| Preset | Tuft LOD centre | Maximum grass radius | Candidates per m² | Card edge | Tree detail and shadows |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 4 m | 10 m | 2.3 | 256 px | Reduced tree mesh to 39 m, impostors to 610 m, contact shade, no shadow map |
| Medium | 7 m | 15 m | 7.8 | 512 px | Full trees to 28 m, reduced to 95 m, 1,024 px shadows |
| High | 9 m | 20 m | 10 | 512 px | Full trees to 60 m, reduced to 170 m, 2,048 px shadows and ambient occlusion |
| Ultra | 12 m | 25 m | 13 | 512 px | Full trees to 110 m, reduced to 280 m, 4,096 px shadows and the extended ambient occlusion preset |

Candidate counts are upper sampling rates before habitat rejection. Actual density varies. Low uses simpler wind, smaller grass clumps and ferns, and omits separate stick, stone and shrub batches. Medium adds those batches and travelling wind. High and Ultra use the full gust amplitude. The host's dynamic pixel ratio also scales the ground radius on Low and Medium down to 60%. The close ground layer switches off in aerial view and above 25 m. Trees and terrain remain visible. The existing WebGL 2 renderer and labelled 2D fallback are unchanged.

## Distance transitions

- Keep the large-scale colour patches under the plants. The detailed ground uses an R8 lookup of the same seeded field that decides whether a grass site is dry. The table covers the detailed park slice in metres. Check the grid test before changing its origin or scale. The outer park keeps its mapped surface.
- Each clump uses two crossed cutouts with identical base vertices, UVs and colours at both levels. The single-channel coverage texture is 256 × 128 on Low or 512 × 256 otherwise, about 43 or 171 KiB including mipmaps. The three extra curved blades on Low and six elsewhere shrink between 54% and 79% of the tuft distance, including their wind offset. Their geometry retires between 80% and 120% according to site rank. The remaining four triangles darken and shrink into the turf near the draw limit.
- Cull by 5 m tile and then by plant, with a margin for plant size, camera motion and rotation. A projection change invalidates the visible set immediately. Keep the camera matrices current during a resize.
- The distant tree atlas stays in one draw. World position selects a stable reflection, width, lean and cool-to-warm light gradient, independent of batch ordering. This is approximate shading. At long range the trees are still camera-facing cards, with one base silhouette per species.
- On Medium, a private texture view uses conventional mip filtering on the grass normal. Its source image remains shared. The path and bank colours retain their own filtering and use explicit derivatives so the shader can skip unused surfaces. The original material and textures remain available after disposal.

### Crown geometry and grass retirement

- `crowns.js` works on the reduced, indexed paperbark and fig meshes. `thinSprays` keeps the largest crossed pair in a spatial cell. It checks the card topology and centres before replacing the index. The full near model stays intact. Low uses 57 cm cells, Medium uses 48 cm and High and Ultra use 42 cm. The replacement geometry shares the original vertex attributes. Disposal restores the original geometry.
- `atlasBounds` measures the full crown and trunk against each baked atlas slot. The shader trims empty vertical margins with a 3% guard and anchors height variation at the ground. A second row of triangles permits the upper canopy to flare independently. Distant trees still use a single batch. The texture has one base image per species, with shading and shape derived from position. These are approximations at oblique and aerial angles.
- Grass now carries a single float per instance, `rvRange`, derived from the seeded retirement distance. The vertex shader lowers and darkens each clump smoothly as the camera advances. It collapses the last blades 62 cm before the distance limit, covering the 60 cm cache update threshold. The contact mask follows the same height curve at each rebuild. If the host increases that threshold, update both fades and the frustum margin together.

## Canopy light and the forest floor

`skylight.js` takes a Three.js namespace and the ground detail texture. Its alpha channel holds a mipmapped tile of canopy gaps. The ground owns the texture. Pass the returned light to the tree, root and herb builders. Call `light.update(direction, daylight, time, strength)` once before rendering with a world-space unit vector pointing toward the sun, a daylight factor from zero to one, elapsed seconds and the current wind strength. The adapter reads the park's existing sun and sky. It attenuates the pattern as the light dims and disables it for the blue moonlight. This does not change the sun, fog or exposure for wildlife.

The terrain, lower trunks, roots, ferns and shrubs project the same openings along the light direction onto a fixed plane at 8 m. The angle is limited near the horizon. Wind moves the projection a few centimetres. This provides the warm patches and cooler shaded areas without an additional render target. The pattern repeats and cannot reproduce the precise outline of individual branches. Medium and higher presets also receive real shadows.

- Low and Medium use matte Lambert bark and roots. High and Ultra use standard physically based materials. The mobile presets draw the opaque trunks early and distant cutouts late. Disposal restores the host's materials and render order.
- On Medium, `stableShadows` replaces the rotating five-sample PCF filter with three fixed, hardware-filtered samples on the terrain, grass, herbs and roots only. The substitution is local to the material. If the Three.js r187 shader block changes, it falls back to the host filter. Check the shader test when upgrading Three.js.
- The root mesh uses the existing tree list, indexed once in spatial buckets. Recreate the system if the host moves trees. When crossing a 5 m tile boundary, only nine neighbouring buckets are searched around the new tile centre. Every root section still samples the local slope.
- Fern leaflets alternate along a curved spine. Medium and higher fold the fronds along a raised midrib. Bark and moss use the same tile at two scales. The extra detail needs no additional texture assets or scene lights.

### Additional layers by preset

| Preset | Forest floor | Light in the air |
| --- | --- | --- |
| Low | Short grass, ferns, litter and roots | Disabled |
| Medium | Adds fallen limbs, shrubs, strap leaves, sticks and stones | Disabled |
| High | Full floor with physically based bark | Up to 18 shafts and 126 pollen points |
| Ultra | Full floor with wider coverage | Up to 32 shafts and 224 pollen points |

`deadwood.js` samples a curved centre line and both edges of a fallen limb against the terrain and exclusion masks. A broken fork and peeling strips join the same root mesh, with contact shade stamped into the existing red channel. Small debris is decorative. It does not affect perching or movement. The shrub texture also carries strap leaves for damp and open sites. Its one-byte `rvRush` attribute selects the half of the texture to use. The new plant forms are procedural interpretations of eucalyptus and native ground cover. No external plant textures or reference photographs ship with this change.

`air.js` takes the same light object as the forest floor. `canopyAir` returns null for both mobile profiles. For higher settings, call `begin`, `add(tree, squaredDistance)` and `end` during the existing root tile rebuild. Attach its group to the ground layer and call `update` before rendering. It returns the number of active shaft anchors. The system sorts nearby trees, puts openings to the sides of the trunk along the sun direction and fades the effect over distance and at dusk. An instanced mesh and a points batch use depth testing without depth writes. The shaft draw range is zero during the normal override pass. The result approximates scattered light without tracing individual branches or allocating a full-screen target. Check the override pass if the renderer changes. Call `dispose` to release both geometries and both materials.

The vegetation statistics include `limbs` for the most recent local tile set and `gaps` for the current active shaft count. The aerial camera disables the whole ground layer. No changes to the host adapter or engine are required for this pass.

## Interfaces

- `field.js` exports the profiles and species traits, a repeatable seeded generator, terrain sampling and spatial masks. Supply planar coordinates in metres and a regular grid with the park's diagonal split. The adapter uses the highest surface along the overlapping terrain seam. A metre-resolution map stores two bytes per cell for shade and habitat. It excludes paths, buildings, water and non-park land, then consults detailed texture weights where available. A separate rank per candidate staggers LOD switches and shrinks plants toward their range limit.
- `grass.js` builds isolated blades, tussocks and bank sedges. The host supplies live `time` and `strength` uniform objects. The gust utility is shared with the crown pass. Five-metre tiles use frustum checks before generation, a bounded neighbourhood cache, near-first allocation and fixed-capacity instance buffers. Each layer shares geometry and material across its instances. Only the populated buffer ranges are uploaded. Litter and sticks align to the local slope. Each resident site caches its slope rotation on first use. The camera fades the size of nearby plants, with a longer fade for fronds to protect ground-level sightlines.
- `foliage.js` makes deterministic, two-sided cutout leaf sprays with mipmaps, adds a grain and roughness pass to the host's bark and normal maps, and tints the existing distant atlas. Shape variation affects foliage. Canopy leaf sprays use two-sided Lambert shading with a directional transmission term. The underlying five tree forms, tapered branches, source positions, collision radii and perch meshes stay intact. Twig detail within sprays is painted into their cutouts.
- `understorey.js` supplies arched fronds, shrubs, litter, bark chips, forked twigs, small stones and a combined mesh of roots sampled along the slope.
- `surface.js` supplies repeating seeded value noise and a mipmapped RGBA surface generator. Paint colour into the canvas, then write the alpha channel in the raw buffer to avoid premultiplication. The litter tile carries a separate canopy light field in alpha. Bark carries a moss mask, also used on exposed roots. These local textures use the preset card sizes. No new decoder or download is required.
- `ground.js` keeps the existing path, water and building masks. The fine terrain repurposes the second grass albedo and old litter sampler slots for the surface and contact maps. The coarse terrain retains the park map. Contact shade uses a single resampled red channel, 96 × 96 on Low and 256 × 256 otherwise. The patch follows visible batches at texel increments. Its outer border is clear, and disabling the near layer also disables its shade. Tree cover stays in the original metre-resolution shade field. Dapple uses the shared directional pattern described below. Low and Medium use Lambert terrain shading. Medium samples the grass normal across the blend to save four normal reads. High and Ultra keep all terrain normals and physically based ground.
- `visibility.js` accepts untransformed, ungrouped terrain grids with the park's diagonal split. It checks the index order, stores one original corner per quad and builds padded bounds for 16 × 16 blocks. Unsupported index sequences pass through. The renderer compacts visible spans into each original index buffer only when the set of visible blocks changes, preserving holes and the triangle winding. No new terrain draw call is needed. Disposal rewrites the original indices and restores usage and draw range. The sampler reads immutable vertex positions. Run this pass once the camera matrices are current, before rendering. An additional independent camera would require its own update before each draw.
- Call `woodland(W)` once after the park and riverfront load. Call `update(camera, visible, resolutionScale, force)` after the camera matrices update. `stats` reports the last populated instance counts, visibility, cached tile count, CPU rebuild milliseconds for the plant pass, visible terrain triangles (`terrain`) and the original count (`unclipped`). Hidden layers keep their last counts. `dispose()` releases instance buffers, meshes, generated textures, materials and restores shader hooks. Loading another world requires a fresh adapter.
- Only the derived habitat and rendering system are shared. A future local-bending interface could accept world-space contact positions, radii and strengths from the combined host. No animal or rig currently sends these contacts. Keep gripping, perching and landing on the existing branch index. No new circular imports are required.

## Integration notes

1. This pass changes only the vegetation module, tests and QA evidence. Use the agreed integration branch to combine the two features. When resolving edits to `woodland.js`, keep the shared ground light passed to the builders and update it from the atmosphere before drawing. Run `canopy.update()` after the host tree update, even during aerial flight. It checks the atlas attribute version before adjusting upload ranges and bounds. The earlier branch integration points are in `js/game.js`. Keep the woodland import, disabling the legacy grass pass for this edition before park loading, creation after the riverfront and the vegetation update after the camera matrices. Resolve conflicts in these four places by hand. The rig, models and simulation remain independent. Keep the earlier first-person vision work separate until integration.
2. Preserve the original game path, journal and cache identifiers for the combined edition. Never copy the temporary preview's namespace substitutions into production. There are no edits to shared park code, original games, service worker source, mobile touch runtime, asset loaders or deployment workflows. The existing configuration is shared within a document. Hosts loading two parks in one document should give each its own graphics configuration.
3. Regenerate imports and the worker manifest once in the combined checkout with `python3 tools/sync-mobile-touch.py` then `python3 tools/twe/definitive.py`. This avoids conflicting generated versions in the two feature branches. The branch source by itself is not a stamped offline release. If the Three.js or terrain shader version changes, review shader insertion points, the ground sampler budget and crown fade hooks. The browser checks inspect the compiled shader sources and the bounds and upload ranges of the tree batches.
4. Run the complete suite and repeat the matched camera and device measurements before any production decision. The current Pages workflow publishes from main. This work does not add another public host or deploy the feature branch.

## Source and licence notes

All new blade, frond, twig, litter, root and shader artwork is procedural and original to this change. No user reference image, downloaded foliage pack or external texture is redistributed. The existing game supplies the five local tree meshes, park assets and textures. [Park asset sources and licences](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) include Three.js and ez-tree under MIT and Poly Haven terrain textures under CC0. [Geographic data sources](../../../parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md) include © OpenStreetMap contributors under ODbL. Forest-floor distribution is an artistic habitat approximation. The fern and sedge forms represent local growth habits and are not a surveyed species inventory.

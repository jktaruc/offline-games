# Ronin vegetation

The renderer lives under the game's `js/` directory so the existing offline builder discovers its modules automatically. It accepts Three.js and scene data from a host. All game imports stay in [woodland.js](../woodland.js). No wildlife-model module, animal state, input, network requests or save access are required. See the [new comparison and test report](../../qa/vegetation/refinement/README.md) and the [first study](../../qa/vegetation/README.md).

## Private build

Run these commands at the root of the vegetation worktree with Python 3. The output directory is new on each run.

```sh
export TMPDIR="$PWD/../"
preview=$(python3 tests/through-wild-eyes-definitive/vegetation-preview.py | tail -1)
python3 -m http.server 8773 --bind 127.0.0.1 --directory "$preview"
```

Open `http://localhost:8773/through-wild-eyes-vegetation/?q=medium&autostart=1&species=ibis` on the machine serving it. Choose **Menu → Graphics** to change the preset or set `q` on a fresh launch. The private preview script copies the edition and shared park, substitutes the `twe-vegetation-lab-` prefix for saves, benchmark data and caches in that copy, stamps all imports and writes a matching manifest before renaming the game folder. Its worker lives under the vegetation path. No production save migration occurs. For the regression suite only, add `--fixture` to that Python command. It adds local aliases for tests that expect the original URL structure. Keep the fixture private.

## Presets

| Preset | Full tufts to approximately | Maximum grass radius | Candidates per m² | Card edge | Tree detail and shadows |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 4 m | 10 m | 2.3 | 256 px | Reduced tree mesh to 39 m, impostors to 610 m, contact shade, no shadow map |
| Medium | 7 m | 15 m | 7.8 | 512 px | Full trees to 28 m, reduced to 95 m, 1,024 px shadows |
| High | 9 m | 20 m | 10 | 512 px | Full trees to 60 m, reduced to 170 m, 2,048 px shadows and ambient occlusion |
| Ultra | 12 m | 25 m | 13 | 512 px | Full trees to 110 m, reduced to 280 m, 4,096 px shadows and the extended ambient occlusion preset |

Candidate counts are upper sampling rates before habitat rejection. Actual density varies. Low uses simpler wind, smaller grass clumps and ferns, and omits separate stick, stone and shrub batches. Medium adds those batches and travelling wind. High and Ultra use the full gust amplitude. The host's dynamic pixel ratio also scales the ground radius on Low and Medium down to 60%. The close ground layer switches off in aerial view and above 25 m. Trees and terrain remain visible. The existing WebGL 2 renderer and labelled 2D fallback are unchanged.

## Interfaces

- `field.js` exports the profiles and species traits, a repeatable seeded generator, terrain sampling and spatial masks. Supply planar coordinates in metres and a regular grid with the park's diagonal split. The adapter uses the highest surface along the overlapping terrain seam. A metre-resolution map stores two bytes per cell for shade and habitat. It excludes paths, buildings, water and non-park land, then consults detailed texture weights where available. A separate rank per candidate staggers LOD switches and shrinks plants toward their range limit.
- `grass.js` builds isolated blades, tussocks and bank sedges. The host supplies live `time` and `strength` uniform objects. The gust utility is shared with the crown pass. Five-metre tiles use frustum checks before generation, a bounded neighbourhood cache, near-first allocation and fixed-capacity instance buffers. Each layer shares geometry and material across its instances. Only the populated buffer ranges are uploaded. Litter and sticks align to the local slope. Each resident site caches its slope rotation on first use. The camera fades the size of nearby plants, with a longer fade for fronds to protect ground-level sightlines.
- `foliage.js` makes deterministic, two-sided cutout leaf sprays with mipmaps, adds a grain and roughness pass to the host's bark and normal maps, and tints the existing distant atlas. Shape variation affects foliage. Canopy leaf sprays use two-sided Lambert shading with a directional transmission term. The underlying five tree forms, tapered branches, source positions, collision radii and perch meshes stay intact. Twig detail within sprays is painted into their cutouts.
- `understorey.js` supplies arched fronds, shrubs, litter, bark chips, forked twigs, small stones and a combined mesh of roots sampled along the slope.
- `surface.js` supplies repeating seeded value noise and a mipmapped RGBA surface generator. Paint colour into the canvas, then write the alpha channel in the raw buffer to avoid premultiplication. The litter tile carries a separate canopy light field in alpha. Bark carries a moss mask, also used on exposed roots. These local textures use the preset card sizes. No new decoder or download is required.
- `ground.js` keeps the existing path, water and building masks. The fine terrain repurposes the second grass albedo and old litter sampler slots for the surface and contact maps. The coarse terrain retains the park map. Contact shade uses a single resampled red channel, 96 × 96 on Low and 256 × 256 otherwise. The patch follows visible batches at texel increments. Its outer border is clear, and disabling the near layer also disables its shade. Tree cover stays in the original metre-resolution shade field. Dapple is a filtered approximation. Only the host shadow map is directional. Low and Medium use Lambert terrain shading. Medium samples the grass normal across the blend to save four normal reads. High and Ultra keep all terrain normals and physically based ground.
- `visibility.js` accepts untransformed, ungrouped terrain grids with the park's diagonal split. It checks the index order, stores one original corner per quad and builds padded bounds for 16 × 16 blocks. Unsupported index sequences pass through. The renderer compacts visible spans into each original index buffer only when the set of visible blocks changes, preserving holes and the triangle winding. No new terrain draw call is needed. Disposal rewrites the original indices and restores usage and draw range. The sampler reads immutable vertex positions. Run this pass once the camera matrices are current, before rendering. An additional independent camera would require its own update before each draw.
- Call `woodland(W)` once after the park and riverfront load. Call `update(camera, visible, resolutionScale, force)` after the camera matrices update. `stats` reports the last populated instance counts, visibility, cached tile count, CPU rebuild milliseconds for the plant pass, visible terrain triangles (`terrain`) and the original count (`unclipped`). Hidden layers keep their last counts. `dispose()` releases instance buffers, meshes, generated textures, materials and restores shader hooks. Loading another world requires a fresh adapter.
- Only the derived habitat and rendering system are shared. A future local-bending interface could accept world-space contact positions, radii and strengths from the combined host. No animal or rig currently sends these contacts. Keep gripping, perching and landing on the existing branch index. No new circular imports are required.

## Integration notes

1. This refinement changes only the vegetation module, its existing adapter, tests and QA evidence. Use the agreed integration branch to combine the two features. The only changes to pre-existing runtime code are in `js/game.js`. Keep the woodland import, disabling the legacy grass pass for this edition before park loading, creation after the riverfront and the vegetation update after the camera matrices. Resolve conflicts in these four places by hand. The rig, models and simulation remain independent. Keep the earlier first-person vision work separate until integration.
2. Preserve the original game path, journal and cache identifiers for the combined edition. Never copy the temporary preview's namespace substitutions into production. There are no edits to shared park code, original games, service worker source, mobile touch runtime, asset loaders or deployment workflows. The existing configuration is shared within a document. Hosts loading two parks in one document should give each its own graphics configuration.
3. Regenerate imports and the worker manifest once in the combined checkout with `python3 tools/sync-mobile-touch.py` then `python3 tools/twe/definitive.py`. This avoids conflicting generated versions in the two feature branches. The branch source by itself is not a stamped offline release. If the Three.js or terrain shader version changes, review shader insertion points, the ground sampler budget and crown fade hooks.
4. Run the complete suite and repeat the matched camera and device measurements before any production decision. The current Pages workflow publishes from main. This work does not add another public host or deploy the feature branch.

## Source and licence notes

All new blade, frond, twig, litter, root and shader artwork is procedural and original to this change. No user reference image, downloaded foliage pack or external texture is redistributed. The existing game supplies the five local tree meshes, park assets and textures. [Park asset sources and licences](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) include Three.js and ez-tree under MIT and Poly Haven terrain textures under CC0. [Geographic data sources](../../../parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md) include © OpenStreetMap contributors under ODbL. Forest-floor distribution is an artistic habitat approximation. The fern and sedge forms represent local growth habits and are not a surveyed species inventory.

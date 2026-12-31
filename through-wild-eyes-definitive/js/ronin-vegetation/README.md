# Ronin vegetation

The renderer lives under the game's `js/` directory so the existing offline builder discovers its modules automatically. It accepts Three.js and scene data from a host. All game imports stay in [woodland.js](../woodland.js). No wildlife-model module, animal state, input, network requests or save access are required. See the [Phase 16 grass comparison](../../qa/vegetation/grassland/README.md), the [Phase 15 forest floor and distant trees](../../qa/vegetation/duff/README.md), the [Phase 14 daylight study](../../qa/vegetation/sunbreak/README.md), the [Phase 13 canopy comparison](../../qa/vegetation/sprays/README.md), the [Phase 12 habitat study](../../qa/vegetation/habitat/README.md), the [Phase 11 woodland comparison](../../qa/vegetation/woodland/README.md), the [forest light study](../../qa/vegetation/forest/README.md), the [canopy light and walking study](../../qa/vegetation/canopy/README.md), the [grass and distant foliage report](../../qa/vegetation/edges/README.md), the [understorey study](../../qa/vegetation/refinement/README.md) and the [first study](../../qa/vegetation/README.md).

## Private build

Run these commands at the root of the vegetation worktree with Python 3. The output directory is new on each run.

```sh
export TMPDIR="$PWD/../"
preview=$(python3 tests/through-wild-eyes-definitive/vegetation-preview.py | tail -1)
python3 -m http.server 8773 --bind 127.0.0.1 --directory "$preview"
```

Open `http://localhost:8773/through-wild-eyes-vegetation/?q=medium&autostart=1&species=ibis` on the machine serving it. Choose **Menu → Graphics** to change the preset or set `q` on a fresh launch. The private preview script copies the edition and shared park, substitutes the `twe-vegetation-lab-` prefix for saves, benchmark data and caches in that copy, stamps all imports and writes a matching manifest before renaming the game folder. Its worker lives under the vegetation path. No production save migration occurs. For the regression suite only, add `--fixture` to that Python command. It adds local aliases for tests that expect the original URL structure. Keep the fixture private.

## Presets

| Preset | Tuft reference distance | Maximum grass radius | Candidates per m² | Card edge | Tree detail and shadows |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 4 m | 10 m | 2.3 | 256 px | Reduced tree mesh to 39 m, impostors to 610 m, contact shade, no shadow map |
| Medium | 7 m | 15 m | 7.8 | 512 px | Full trees to 28 m, reduced to 95 m, 1,024 px shadows |
| High | 9 m | 20 m | 10 | 512 px | Full trees to 60 m, reduced to 170 m, 2,048 px shadows and ambient occlusion |
| Ultra | 12 m | 25 m | 13 | 512 px | Full trees to 110 m, reduced to 280 m, 4,096 px shadows and the extended ambient occlusion preset |

Candidate counts are upper sampling rates before habitat rejection. Actual density varies. Low uses simpler wind, smaller grass clumps and ferns, and omits separate stick, stone and shrub batches. Medium adds those batches and travelling wind. High and Ultra use the full gust amplitude. The host's dynamic pixel ratio also scales the ground radius on Low and Medium down to 60%. The close ground layer switches off in aerial view and above 25 m. Trees and terrain remain visible. The existing WebGL 2 renderer and labelled 2D fallback are unchanged.

## Phase 20 light, cutouts and shadow submission

The art pass changes the painted shapes, grass pigments, fern curvature, leaf litter, lichen and light response in the existing maps and materials. Small clumps mirror both fans together using a stable site coordinate. All presets retain their tree sites, grass distances, shadow resolution, wind and postprocessing budgets. No additional runtime files, downloads or texture units are required. All new artwork is procedural and uses the same credited scan sources.

### High and Ultra

- `texture(T, size, paint, grain, columns, linear)` in `foliage.js` defaults to the existing sRGB canvas path. For High and Ultra, it reuses the temporary canvas readback buffer as linear RGBA8 with the same orientation, mip filter and anisotropy. `surface.js` converts RGB through a 256-entry lookup and keeps alpha unchanged. The same conversion applies to bark. Existing imports from `ground.js` still work. Quantisation rounds linear channels to the nearest byte, which can lose some precision in very deep shade.
- `tintGutters(image)` gives fully transparent pixels a muted version of the opaque leaf colour. Each square in the paired spray atlas gets its own colour. This limits dark fringes under minification without changing the cutout threshold. Low and Medium keep their existing storage and filtering path.
- The host may pass its existing directional light to `canopy.update(camera, sun)`. This is the sole adapter change. The sun predicts the light volume during a complete LOD upload. A missing light disables the prediction. Wind still runs in the colour shader. The standard Three.js shadow material draws the original positions.
- `casterPrefix(T, mesh)` in `visibility.js` expects an opaque or alpha-tested, matrix-only park batch with ordinary rotation and scale. Do not use it for persistent instance IDs, per-instance attributes, shears, sorted transparency or displaced depth shaders. The park rewrites every populated matrix on a version change. Call `refresh(predictedFrustum)` only after such a rewrite and before the host uploads the populated range. Each batch reuses its own swap list. No second GPU buffer is allocated.
- A shadow draw checks the trailing instance bounds against the actual orthographic camera, including a 25 cm margin. It stops on the first possible caster. A wrong prediction therefore retains extra work. The normal hook restores the full count after every shadow draw. Other passes and unfamiliar depth cameras retain the full list. On disposal, restore the previous hooks and undo swaps only if the host has not already written a newer stand.

### Reproducing the checks

Run the following at the repository root with Playwright, Chromium and the isolated vegetation fixture on the indicated local port. Choose a writable output directory for `SHOTS`.

```sh
node tests/through-wild-eyes-definitive/vegetation-casters.mjs
for q in high ultra; do
  RONIN_URL=http://localhost:8773 QUALITY=$q RESEED_RESIDENTS=1 SHADOW_PIXELS=1 \
    node tests/through-wild-eyes-definitive/vegetation.cjs final
done
```

The first check sweeps a moving light, including off-camera casters and stale predictions. It checks cleanup, atlas boundaries and coverage. The browser test compares every RGBA byte from the same frozen view with the shadow restriction active and bypassed. It also checks GL status and restores the instance counts. This isolates the optimisation from intentional art changes between releases.

## Phase 19 tree visibility and light

Low uses the same tree sites, distance bands and wind as the park. With shadows off, a second visibility check can omit the high crown above a low camera while keeping its trunk. It runs only on populated near and middle distance batches. It leaves impostors, shadow casters and the gameplay tree list alone.

- `lowStand(T, mesh, leaves)` in `visibility.js` groups complete indexed triangles into three-metre height bands by the first vertex. Each bounding box contains all three corners and an allowance for lean, crown deformation and the shared wind shader. When changing the shader, update this allowance and rerun the pixel test. A wind strength above three bypasses the extra filter.
- The adapter expects the park's world-space instancing under an identity parent. The host replaces the full populated prefix and increments `trees.impCell.version` at each LOD refresh. Cache those matrices before filtering, even if the count stayed the same. Scratch space doubles when needed and stays proportional to the busiest populated prefix. Never read the compacted array as the original set. Submit in source order, mark changed ranges for upload and restore the latest unfiltered prefix on teardown.
- The first nonempty submission per mesh allows initial GPU upload. Later camera turns and aspect changes can reselect any saved matrix before the next park update. The mesh bounding sphere still covers the unfiltered group.
- The updated forest floor, leaf sprays and dappled light reuse the existing textures, light masks and material passes. Low samples less sharply biased mip levels on dry grass and terrain. The fallen wood mask wraps around the tube, with finer flecks on top. No new texture downloads or settings are needed.

### Verification

Run `node tests/through-wild-eyes-definitive/vegetation-stand.mjs` from the worktree root for camera sweeps, empty batches, changes in direction, replacement and restoration. On an isolated local fixture run the following to compare raw RGBA output with the complete pre-filter park batch, in separate draws of the same held scene.

```sh
RONIN_URL=http://localhost:8773 QUALITY=low STAND_PIXELS=1 RESEED_RESIDENTS=1 \
  node tests/through-wild-eyes-definitive/vegetation.cjs check
```

The ten-minute test also installs `vegetation-trace.cjs` before the game starts. It labels first submissions by group or scene registration stack and tracks disposal using weak keys. The ground group includes dynamic roots and plant batches. Host tree batches are part of the park group. An owner records one registration site, even when several objects share the geometry. `other` is the difference between renderer accounting and observed draw calls. Neither these counters nor Chromium heap readings measure resident GPU bytes. The recorder does not ship in the game.

## Phase 18 forest floor and camera movement

- The stand of nearby trunks now determines when to rebuild the root mesh. Every new five-metre cell still updates distant shrubs, canopy light and the set of nearby trees. Only unchanged, ordered sets of static tree objects reuse a mesh. Recreate the adapter after editing trees, terrain heights or exclusion masks. This matches the existing static tree index. The cache holds one stand and no old geometries.
- The wood generator counts ordinary tube rings and the two open shelf rims separately, then writes directly into the final positions, UVs, colours and indices. Stands with 65,535 vertices or more use 32-bit indices. The WebGL 2 host supports those natively. A WebGL 1 port would need the corresponding extension or smaller batches.
- `visibility.js` keeps padded bounds and row spans in typed arrays. Only an exact match of the view-projection matrix reuses a terrain visibility result. The static plant sites, wildlife collision geometry and clearance rules are unchanged.
- All four presets use the same one-time conversion of the generated meadow and litter colours and sample the broad illumination pattern at terrain vertices. High and Ultra limit the meadow colour filter to 2×. The two grass profiles have independent shoulder tones, and the secondary axis varies by site through the LOD transition. The curled litter, moss, fern arches and irregular distant crowns reuse the current maps, meshes and wind system.
- From the repository root run `node tests/through-wild-eyes-definitive/vegetation-allocations.mjs` to test deterministic mesh reuse. An optional earlier checkout path runs the same fixture for comparison. The byte total counts all new geometry buffers over the route. It measures allocation volume.
- Serve an isolated fixture as above. Run `RONIN_URL=http://localhost:8773 node tests/through-wild-eyes-definitive/vegetation-soak.cjs` for a ten-minute live Low test with adaptive rendering. It alternates real walking and turning inputs with camera changes at four fixed park starts. It records frame gaps and memory in `soak.json` under `SHOTS` (default `../shots`). A gap over twice the median of the current leg counts as a spike. The checks look for empty batches, draw errors and loss of camera or character motion. They cannot rule out every partially occluded leaf or visually subtle pop.

## Storage and lighting

- The two generated ground colour tiles use linear RGBA8. `linearTile` converts the colour bytes once, before the first upload. Run it only on a newly painted sRGB tile. The fourth channel carries the existing light mask and must be preserved. The broad 14 m light pattern comes from the terrain vertices. Clump moisture, contact and path boundaries still use per-pixel samples. The canopy adapter suppresses empty tree batches at each tree refresh and restores host visibility on disposal.
- The soil, leaf and twig marks wrap across the existing tile. Dark flecks of moss follow the low parts of the seeded surface pattern. They leave plant counts and the heightfield unchanged. Normal and colour samples follow the same rotation and scale. All textures still come from the original sources and local procedural work.
- Call `zoneAt(map, k)` for a row-major site. It understands both the compact two-bit field from `habitat` and an older host's byte-per-site `zones`. The shader still samples eight-bit shade. `sampleSite` returns a fresh site by default. Pass a fourth argument only if a scratch object can be overwritten on the next success.
- On High and Ultra each ground batch starts with one eighth of its former matrix and colour capacity, rounded up, with a minimum of 64 or the batch limit if smaller. `reserveInstances` doubles capacity only on demand, up to the same limit. It releases the obsolete WebGL attributes before swapping in the new pair. Read current attributes from the mesh after each update. The small geometry-owned `rvRange` and `rvRush` attributes keep the full limit. Capacity stays at its high-water mark until disposal. Low and Medium keep their smaller fixed buffers.
- For the repeated Ultra route, serve the isolated fixture as described above, then run the following from the repository root with Chromium and Playwright available. The test collects the JS heap between laps. It records ArrayBuffer backing storage separately. GPU memory and device working set require separate measurement.

```sh
RONIN_URL=http://localhost:8773 RESEED_RESIDENTS=1 QUALITY=ultra VEGETATION_MEMORY=1 \
  node tests/through-wild-eyes-definitive/vegetation.cjs phase17
```

## Distance transitions

- Keep the large-scale colour patches under the plants. The detailed ground uses an R8 lookup of the same seeded field that decides whether a grass site is dry. The table covers the detailed park slice in metres. Check the grid test before changing its origin or scale. The outer park keeps its mapped surface.
- Each clump uses two crossed cutouts with identical base vertices, UVs and colours at both levels. The single-channel coverage texture is 256 × 128 on Low or 512 × 256 otherwise, about 43 or 171 KiB including mipmaps. The three extra curved blades on Low and six elsewhere shrink between 54% and 79% of the tuft distance, including their wind offset. The batch switches to the cheaper four-triangle core 61 cm beyond the end of that fade, allowing 60 cm of movement between updates. The remaining four triangles darken and shrink into the turf near the draw limit.
- Cull by 5 m tile and then by plant, with a margin for plant size, camera motion and rotation. A projection change invalidates the visible set immediately. Keep the camera matrices current during a resize.
- The distant tree atlas stays in one draw. World position selects a stable reflection, width, lean and cool-to-warm light gradient, independent of batch ordering. This is approximate shading. At long range the trees are still camera-facing cards, with three fixed rotations per species. Each site chooses a rotation once from its position. The image faces the camera as the player moves. No view switching or extra blending pass is needed.
- A private texture view uses conventional mip filtering on the grass normal on Medium and caps anisotropy at 2 on High and Ultra. The latter retain the PBR shader and full path colour filtering. Its source image remains shared. The path and bank colours retain their own filtering and use explicit derivatives so the shader can skip unused surfaces. The original material, normal map and filter settings are restored on disposal.

### Camera jumps and orientation changes

After updating the camera's world matrix and the host tree batches, call `canopy.update(camera)`. A change in `trees.impCell.version` means the host has already populated the batches. If the host skipped this frame, compare the camera with the last submitted tree view. A move of 12 m, turn of 24 degrees or change in aspect requires an immediate refresh through the host's `trees.update(camera, 0, true)`. A stationary view or small movement keeps the park's normal 300 ms cadence. The check uses a reusable vector and quaternion, a squared distance and an absolute quaternion dot product. Calling `update()` without a camera keeps the older behaviour.

Run `RONIN_URL=http://localhost:8773 node tests/through-wild-eyes-definitive/vegetation-play.cjs` against a local preview. The test reproduces a same-mode move between two tree updates, then walks an ibis, cycles the four cameras and takes off through real browser key input. The companion `vegetation-checks.cjs` verifies that rapid turns and rotations rebuild immediately, while small movements and already refreshed views do no duplicate work.

Run `RONIN_URL=http://localhost:8773 node tests/through-wild-eyes-definitive/vegetation-live.cjs` for a second route that leaves the normal animation loop and adaptive resolution enabled. It measures actual walking distance before switching between tablet orientations and taking off.

### Ground cover and slope alignment

- The two halves of the grass mask contain six fans of swept leaves and one seed stem. The same byte holds both coverage and a brightness variation. Keep a black gutter either side of the midpoint to prevent colour leaking across the profiles. Use the same mask for the nearby and distant batches. The top edge spans 46% of the base width, reducing the planar area of each card by 27%. Move its U coordinates by the same proportion to keep the blades in place. The browser test checks each visible texel against both sloping edges at both mask resolutions.
- `scatter` samples the rendered surface at four points around the base of a clump the first time it is submitted. It caches the rotation with the site until tile eviction. Width determines the sample spacing. A missing neighbour or flat patch leaves the up axis vertical. A tilted clump keeps its centre under the surface and the same yaw when it loses the extra blades.
- `bladeFade` in `field.js` sets the fade interval as fractions of the reference distance. The curved blades disappear at 3.16, 5.53, 7.11 and 9.48 m on Low through Ultra. Their batches switch at 3.77, 6.14, 7.72 and 10.09 m. This is independent of the seeded range of each clump. Keep the CPU range, the shader and the contact map together when tuning distances.
- `turf` paints curved, flattened grass and its shade across the edges of the existing tile once during initialisation. It reuses the local leafy grass scan and the existing terrain sampler. It can also paint a denser pattern without the scan. No textures, per-frame draws or external dependencies were added.

### Crown geometry and grass retirement

- `crowns.js` works on the indexed paperbark and fig meshes at both distances. `thinSprays` keeps the largest crossed pair in a spatial cell. It checks the card topology and centres before replacing the index. The smaller clusters on near trees use 40 cm cells on Medium and 35 cm on High and Ultra. The reduced trees use 86 cm cells on Low, 75 cm on Medium and 65 cm on High and Ultra. The replacement geometry shares the original vertex attributes. Disposal restores the original geometry.
- `atlasBounds` measures the full crown and trunk against each baked atlas slot. The shader trims empty vertical margins with a 3% guard and anchors height variation at the ground. A second row of triangles permits the upper canopy to flare independently. Distant trees still use a single batch. The original one-view texture stays available as a fallback. These are approximations at oblique and aerial angles.
- Grass now carries a single float per instance, `rvRange`, derived from the seeded retirement distance. The vertex shader lowers and darkens each clump smoothly as the camera advances. It collapses the last blades 62 cm before the distance limit, covering the 60 cm cache update threshold. The contact stamp follows that outer fade and the earlier curved blade fade at each rebuild. The stamp is gone before the detailed geometry retires. If the host increases that threshold, update both fades and the frustum margin together.

### Asymmetric growth and the contact mesh

`laterals.js` exposes `gumLaterals(THREE, level, species, lod)`. Call it once when preparing the instanced bark and leaf pair, before measuring the atlas bounds. For the three gum forms the function finds two trunk rings using the packed model’s cylindrical UVs. It installs copies with tapered, crooked side branches, smaller forks and hanging sprays. The extra geometry costs 308 triangles per detailed gum and 156 per reduced gum, within the existing two batches. Thinning overlapping sprays on figs and paperbarks saves triangles in denser stands. The site-level result depends on the species mix. The custom growth assumes the current five species and the local generator’s ring UVs. Unrecognised species or missing collars pass through. Recheck collar heights when replacing the tree assets.

The returned cleanup function restores both geometry references and disposes the copies. Run it before releasing any earlier geometry substitutions. The original GLTF bark, positions and indices stay available for the host's branch index. Additional twigs and foliage have no contact points. A future combined build should review landing clearance with the wildlife rigs. Avoid deriving perches from the supplemental triangles. No wildlife import or contact callback is required.

### Paired leaf sprays

The crown pass draws two distinct fork patterns into one local canvas per species. Tall, medium and spreading gums use hanging, curved blades. Figs carry broader leaves and paperbarks carry fine, narrow foliage. Each leaf has two tones around the midrib, a seeded bend and an exposure offset inherited from a shoot. The same artwork and cutout feed both detail levels. The ground shrubs keep their existing drawing routine.

| Preset | Leaf image per species | Previous image | Approximate memory for five RGBA8 mip chains |
| --- | --- | --- | --- |
| Low | 352 × 176 | 256 × 256 | 1.58 MiB, previously 1.67 MiB |
| Medium, High, Ultra | 512 × 256 | 384 × 384 | 3.33 MiB, previously 3.75 MiB |

The estimate excludes source canvases and driver overhead. `sprayUV(THREE, geometry, seed)` in `crowns.js` returns a new normalized two-component unsigned short attribute. It expects indexed, four-vertex cards with one complete UV square each. Original vertex numbers determine the cell and reflection so removing a neighbouring spray cannot flip the remaining cards. The two members of a crossed pair use opposite cells. The pass replaces UVs only on privately owned geometry created by thinning or by `gumLaterals`. When either level is unrecognised or shared, both levels use a single unsplit image. Foliage uses the existing material and texture unit. Teardown uses the same geometry restoration callbacks. No leaf is a separate scene object.

### Preparing distant trees

The optional 960 × 576 WebP holds fifteen 192 px square cells. The development tool renders three rotations of each species with a fixed light at twice the output resolution. It shades the crown interior and records seven numbers for each view in `ridge.js`. These give the left and right bounds in host widths, the left foot and tip scales, the right foot and tip scales, and the height of the full-width row measured from the ground.

The bake copies the mobile textures and enables sRGB decoding on the copies. The game normally decodes leaf colour after its alpha test. A standalone Lambert material needs this conversion too. Gaps between groups of leaves, cool interior shadows and warm outer shoots are baked into the same image. Only the development tool runs those fragment calculations. It releases its temporary materials and maps after each view.

The renderer takes the horizontal distance of the camera from the trunk once. It shares that distance between atmospheric tint and crown shape. At the host's `trees.preset.treeLo` distance the card uses its measured proportions. Extra spread, lean and asymmetry increase smoothly over the next 82 metres. This reduces the jump in dimensions without overlapping two representations. The change between a full mesh and one of three baked views remains discrete.

For each cell the bake measures the two sides of every occupied scanline against the projected trunk. It tries 21 positions for the full-width row and retains the smallest pair of trapezoids that encloses the coverage with a two-texel margin. The shader moves the middle two vertices to that height and maps the UVs to the same point. It chooses the correct edge even when mirroring a tree. Geometry remains six vertices per instance. Older four-number rows default to symmetric scales with the widest part at half height. The browser test checks the decoded alpha against both sides of the fitted silhouette. Keep the WebP, frame data and shader together.

Run the following command in the checkout with a local, staged Medium preview. When replacing the source meshes or the leaf artwork, regenerate both files together, then rebuild the fixture before testing it. Keep a working copy of the existing atlas for the bake. A second argument after the script name can name a scratch output directory.

```sh
RONIN_URL=http://localhost:8773 node tests/through-wild-eyes-definitive/vegetation-bake.cjs
```

The adapter starts loading the image alongside the park. Pass that optional image to `prepareCanopy`. If it is absent, the wrong size or still loading, the shader uses the host atlas. The replacement uses one additional texture and shares the original material slot and draw call. Its full RGBA8 mip chain costs about 2.81 MiB. For the individual leaf maps, use the current sizes in [Paired leaf sprays](#paired-leaf-sprays). The distant atlas has the same dimensions across all presets. These are size estimates excluding driver overhead, CPU copies and the compressed asset. The host target remains intact for fallback and disposal.

The software tests inspect the pixels and shader hooks. High and Ultra skip instanced cutouts during the host normal override so blank leaf-card areas do not occlude the sky or soil. Shadow and colour draws retain the original count. Solid surfaces still contribute ambient occlusion. The substitute is an approximation for fine leaves.

## Canopy light and the forest floor

`skylight.js` takes a Three.js namespace and the ground detail texture. Its alpha channel holds a mipmapped tile of canopy gaps. The ground owns the texture. Pass the returned light to the tree, root, grass and herb builders. Call `light.update(direction, daylight, time, strength)` once before rendering with a world-space unit vector pointing toward the sun, a daylight factor from zero to one, elapsed seconds and the current wind strength. The adapter reads the park's existing sun and sky. It attenuates the pattern as the light dims and disables it for the blue moonlight. This does not change the sun, fog or exposure for wildlife.

The terrain, lower trunks, roots, grasses, ferns and shrubs project the same openings along the light direction onto a fixed plane at 8 m. The angle is limited near the horizon. Wind moves the projection a few centimetres. This provides the warm patches and cooler shaded areas without an additional render target. The pattern repeats and cannot reproduce the precise outline of individual branches. Medium and higher presets also receive real shadows.

- Low and Medium use matte Lambert bark and roots. High and Ultra use standard physically based materials. All presets draw the opaque trunks early and distant cutouts late. Disposal restores the host's materials and render order.
- On Medium, High and Ultra, `stableShadows` replaces the rotating five-sample PCF filter with three fixed, hardware-filtered samples on the terrain, grass, herbs, trunks, crowns and roots. The substitution is local to the material. If the Three.js r187 shader block changes, it falls back to the host filter. Check the shader test when upgrading Three.js.
- The root mesh uses the existing tree list, indexed once in spatial buckets. Recreate the system if the host moves trees. When crossing a 5 m tile boundary, only nine neighbouring buckets are searched around the new tile centre. Every root section still samples the local slope.
- Fern leaflets alternate along a curved spine. Medium and higher fold the fronds along a raised midrib. Bark and moss use the same tile at two scales. The extra detail needs no additional texture assets or scene lights.

### Phase 14 woodland light

- `grassLayers(THREE, profile, wind, light)` accepts the same optional light object as the other ground layers. Omitting it preserves the earlier grass shader. With it, each vertex reads the ground texture at the tuft origin using a fixed mip level, 2 on Low or 3 elsewhere. Both crossed profiles therefore see the same opening through wind and detail transitions. The grass material binds one more existing texture. There is no new texture allocation or draw pass.
- `rvGlade` is affine in world space. Both terrain grids interpolate the projection from their untransformed positions. Hosts with translated terrain must provide world coordinates here. Squaring the smoothed opening gives a soft edge around the direct light. The sky tint on up-facing roots uses the view-space normal against world up. Lichen and moss share the existing bark channels.
- `woodlandAir` supplies a distance response for both live crowns and the baked tree atlas. Measure horizontal distance from the trunk foot. The first 6 m stay clear. After that, a further 78 m gives half the limiting contribution of 55% at full daylight. Only the tree materials receive this atmospheric colour, before the host applies normal fog. Real and baked shading still differ across detail changes. The daylight weight scales with the weather and reaches zero at night.
- The sun direction drives both the side lighting on distant trees and the backlighting of nearby sprays. The latter is evaluated per vertex. Low and Medium keep the colour bytes of the two leaf atlases encoded through mip filtering and discard cutouts before the polynomial sRGB conversion. Filtered edges can be darker than hardware sRGB on High and Ultra. The mobile bark shader uses explicit gradients so it can skip two detail reads above the relief band.

### Additional layers by preset

| Preset | Forest floor | Light in the air |
| --- | --- | --- |
| Low | Short grass, ferns, litter and roots | Disabled |
| Medium | Adds fallen limbs, bracket fungi, shrub drifts, strap leaves, sticks and stones | Disabled |
| High | Full floor with physically based bark | Up to 18 shafts, 108 pollen points and 18 falling leaves |
| Ultra | Full floor with wider coverage | Up to 32 shafts, 192 pollen points and 32 falling leaves |

When changing ground tiles, `roots.update` also samples up to six sites per nearby tree on Medium and above. A separate deterministic seed preserves the root layout. Water, road, path, building, bank and shade masks still apply. `scatter` submits those drifts last into unused slots in the existing shrub batch. They fade over the final 3 m or less, with maximum reach equal to the active grass radius plus 18 m. The plant can disappear sooner if the batch fills in a dense stand. Low skips this extra search. The trait table remains the single source of crown sizes.

The local `litter.js` module exports two seeded canvas painters. Pass a 512 × 512 drawing context to `leafBed(ctx, scan)` for a wrapped mix of torn leaves and twigs over the optional park scan. The procedural fallback fills bare areas when no scan is available. Pass the same logical canvas size to `drifts(ctx)` for four cutout patterns. They share one 256 × 256 final texture. A world position hash selects a quadrant per litter instance. Camera movement and tile replacement keep the same pattern at a given location. These functions borrow their inputs and retain no WebGL resources.

The fan-shaped fungi use 40 triangles per shelf. Curved rims and bands of colour share the root mesh and material. Keep the embedded ends inside the limb and the patterned cap coordinates within their reserved range when changing the geometry. The placement test checks these constraints.

`deadwood.js` samples a curved centre line and both edges of a fallen limb against the terrain and exclusion masks. A broken fork, peeling strips and four small tiered fruiting bodies on thicker sections join the same root mesh, with contact shade stamped into the existing red channel. Small debris is decorative. It does not affect perching or movement. The shrub texture also carries strap leaves for damp and open sites. Its one-byte `rvRush` attribute selects the half of the texture to use. The new plant forms are procedural interpretations of eucalyptus and native ground cover. No external plant textures or reference photographs ship with this change.

`air.js` takes the same light object as the forest floor. `canopyAir` returns null for both mobile profiles. For higher settings, call `begin`, `add(tree, squaredDistance)` and `end` during the existing root tile rebuild. Attach its group to the ground layer and call `update` before rendering. It returns the number of active shaft anchors. The system sorts nearby trees, puts openings to the sides of the trunk along the sun direction and fades the effect over distance and at dusk. An instanced mesh and a points batch use depth testing without depth writes. One of the seven points per gap has a negative phase marker. Its shader uses the host wind clock to animate a curved, tumbling fleck with a roughly 14 s repeat. It fades above the soil. The illusion is for a lit leaf at a distance. Ground litter stays static. All presets update the warm tint of light patches from the sun elevation once per frame. Night and storm attenuation remain tied to the host atmosphere. The shaft draw range is zero during the normal override pass. The result approximates scattered light without tracing individual branches or allocating a full-screen target. Check the override pass if the renderer changes. Call `dispose` to release both geometries and both materials.

The vegetation statistics include `limbs` for the most recent local tile set and `gaps` for the current active shaft count. The aerial camera disables the whole ground layer. No changes to the host adapter or engine are required for this pass.

## Interfaces

- `field.js` exports the profiles and species traits, a repeatable seeded generator, terrain sampling and spatial masks. Supply planar coordinates in metres and a regular grid with the park's diagonal split. The adapter uses the highest surface along the overlapping terrain seam. A metre-resolution map stores two bytes per cell for shade and habitat. It excludes paths, buildings, water and non-park land, then consults detailed texture weights where available. A separate rank per candidate staggers LOD switches and shrinks plants toward their range limit.
- `grass.js` builds isolated blades, tussocks and bank sedges. The host supplies live `time` and `strength` uniform objects. The gust utility is shared with the crown pass. Five-metre tiles use frustum checks before generation, a bounded neighbourhood cache, near-first allocation and fixed-capacity instance buffers. Each layer shares geometry and material across its instances. Only the populated buffer ranges are uploaded. Litter and sticks align to the local slope. Each resident site caches its slope rotation on first use. The camera fades the size of nearby plants, with a longer fade for fronds to protect ground-level sightlines.
- `foliage.js` makes deterministic, two-sided cutout leaf sprays with mipmaps, adds a grain and roughness pass to the host's bark and normal maps, and tints the existing distant atlas. Shape variation affects foliage. Canopy leaf sprays use two-sided Lambert shading with a directional transmission term. The underlying five tree forms, tapered branches, source positions, collision radii and perch meshes stay intact. Twig detail within sprays is painted into their cutouts.
- `understorey.js` supplies arched fronds, shrubs, litter, bark chips, forked twigs, small stones and a combined mesh of roots sampled along the slope.
- `surface.js` supplies repeating seeded value noise and a mipmapped RGBA surface generator. Paint colour into the canvas, then write the alpha channel in the raw buffer to avoid premultiplication. The litter tile carries a separate canopy light field in alpha. Bark carries a moss mask, also used on exposed roots. These local textures use the preset card sizes. Those materials reuse image pixels already decoded by the park.
- `ground.js` keeps the existing path, water and building masks. The fine terrain repurposes the second grass albedo and old litter sampler slots for the surface and contact maps. The coarse terrain retains the park map. Contact shade uses a single resampled red channel, 96 × 96 on Low and 256 × 256 otherwise. The patch follows visible batches at texel increments. Its outer border is clear, and disabling the near layer also disables its shade. Tree cover stays in the original metre-resolution shade field. Dapple uses the shared directional pattern described below. Low and Medium use Lambert terrain shading. Medium samples the grass normal across the blend to save four normal reads. High and Ultra keep all terrain normals and physically based ground.
- `visibility.js` accepts untransformed, ungrouped terrain grids with the park's diagonal split. It checks the index order, stores the original order as contiguous row spans and builds padded bounds for 8 × 16 blocks. Grids with at least four metres between columns use shorter 8 × 8 blocks. Unsupported index sequences pass through. The renderer compacts visible spans into each original index buffer only when the set of visible blocks changes, preserving holes and the triangle winding. No new terrain draw call is needed. Disposal rewrites the original indices and restores usage and draw range. The sampler reads immutable vertex positions. Run this pass once the camera matrices are current, before rendering. An additional independent camera would require its own update before each draw.
- Call `woodland(W)` once after the park and riverfront load. Call `update(camera, visible, resolutionScale, force)` after the camera matrices update. `stats` reports the last populated instance counts, visibility, cached tile count, CPU rebuild milliseconds for the plant pass, visible terrain triangles (`terrain`) and the original count (`unclipped`). Hidden layers keep their last counts. `dispose()` releases instance buffers, meshes, generated textures, materials and restores shader hooks. Loading another world requires a fresh adapter.
- Only the derived habitat and rendering system are shared. A future local-bending interface could accept world-space contact positions, radii and strengths from the combined host. No animal or rig currently sends these contacts. Keep gripping, perching and landing on the existing branch index. No new circular imports are required.

## Integration notes

1. Phase 16 calls `reuseSceneShadows(W.aoPass)` in the Parramatta adapter after the tree and ground systems are ready. Keep its cleanup function in the disposal path. Only attach this helper to a GTAO pass whose normal buffer follows a lit scene render. It suspends automatic shadow updates during that pass and restores them immediately in a finally block, including on errors. Explicit updates and hosts without GTAO are left alone. A lit scene still computes fresh shadows for every moving character and tree.
2. Phase 14 passes the existing `contact.light` as the fourth argument to `grassLayers` in `js/woodland.js`. Retain that argument if the wildlife integration also touches the adapter. Keep the shaders and `skylight.js` together. Phases 12 and 13 change only this module, its tests and QA. Keep the seven-number frame data, the new spray remapping in `crowns.js` and the material changes in `foliage.js` together. Preserve the destination’s animal clearance and contact hooks. Keep `laterals.js`, `ridge.webp` and `ridge.js` in the combined build. Phase 11 adds two adapter inputs and a manifest inclusion alongside the vegetation module, tests and QA. Keep the WebP glob in `tools/twe/definitive.py` so the offline manifest and hash both include the atlas. Use the agreed integration branch to combine the two features. When resolving edits to `woodland.js`, keep the shared ground light passed to the builders and update it from the atmosphere before drawing. Run `canopy.update()` after the host tree update, even during aerial flight. It checks the atlas attribute version before adjusting upload ranges and bounds. The earlier branch integration points are in `js/game.js`. Keep the woodland import, disabling the legacy grass pass for this edition before park loading, creation after the riverfront and the vegetation update after the camera matrices. Resolve conflicts in these four places by hand. The rig, models and simulation remain independent. Keep the earlier first-person vision work separate until integration.
3. Preserve the original game path, journal and cache identifiers for the combined edition. Never copy the temporary preview's namespace substitutions into production. There are no edits to shared park code, original games, service worker source, mobile touch runtime, asset loaders or deployment workflows. The existing configuration is shared within a document. Hosts loading two parks in one document should give each its own graphics configuration.
4. Regenerate imports and the worker manifest once in the combined checkout with `python3 tools/sync-mobile-touch.py` then `python3 tools/twe/definitive.py`. This avoids conflicting generated versions in the two feature branches. The branch source by itself is not a stamped offline release. If the Three.js or terrain shader version changes, review shader insertion points, the ground sampler budget and crown fade hooks. The browser checks inspect the compiled shader sources and the bounds and upload ranges of the tree batches.
5. Run the complete suite and repeat the matched camera and device measurements before any production decision. The current Pages workflow publishes from main. This work does not add another public host or deploy the feature branch.

## Source and licence notes

Leaf and frond shapes, blades, twigs, roots and shaders are original procedural work. The `scans` argument supplies the park's existing CC0 [dry decay leaves](https://polyhaven.com/a/dry_decay_leaves) and [leafy grass](https://polyhaven.com/a/leafy_grass) images. Canvas combines them with the hand-shaped cutouts and repeating litter before generating mipmaps. The bark grain uses the park's [brown bark](https://polyhaven.com/a/bark_brown_02) scan. These are surface details on procedural plants. No individual species was photographed for this build. The new atlas is a local render of the park meshes. The user reference images are excluded from the game. The existing game supplies the five local tree meshes, park assets and textures. [Park asset sources and licences](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) include Three.js and ez-tree under MIT and Poly Haven terrain textures under CC0. [Geographic data sources](../../../parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md) include © OpenStreetMap contributors under ODbL. Forest-floor distribution is an artistic habitat approximation. The fern and sedge forms represent local growth habits and are not a surveyed species inventory.

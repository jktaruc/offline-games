# Through Wild Eyes · Wildlife motion and contact review

This is a preview for review. The source branch is `feature/wildlife-realism-2`, based on `7084ca2eae8eff32a78f16dd66f4f8f008d77ccb`. The comparison uses the earlier combined preview at `51fb25868d6d42c36334a115d56e00ed9009c03c` (build `db03ddcba6`). The candidate build is `d7c3a7a404`. Production stays separate.

[Play the combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=b93d3e070840594323364a81f4f118e4306920ea) · [Previous anatomy review](ANATOMY-POLISH.md) · [Photographs, footage, time codes and credits](FIELD-REVIEW.md)

## Observations and changes

I used the field review of 17 stills, six Creative Commons recordings and eight watermarked stock previews as the reference set. These are qualitative comparisons. Distances and angles refer to the rigs and test fixtures. They are not measurements of the wild animals.

| Animal | What changed | What still needs judgement |
| --- | --- | --- |
| Grey-headed flying fox | The benchmark retains the grey muzzle and russet mantle. The membrane bows across the span. At a quiet daytime roost, the wings wrap asymmetrically as the lids close. Grooming and feeding interrupt rest. A fig follows the jaw. | Check individual toes and the membrane against narrow forks. Fruit handling has no independently solved fingers or tongue. |
| Sulphur-crested cockatoo | Distal primaries bend during flight and move closer together as the wing closes. The bill works on a gumnut or a blade of grass. The lateral step reads local bark height. | No transfer from foot to bill. Branch contact uses a bounded vertical correction. |
| Pacific black duck | The duck tips forward and resurfaces with plant matter. Swimming adds a lighter film than direct rain. The webbed feet of siblings move independently during walking and paddling. | Waterline and wake need checking in waves. Juvenile strides use blended shapes. |
| Australian white ibis | Probing precedes bill lift. A hanging worm appears during retrieval. The moving wrist responds to load. | The neck uses a short chain of joints. The bill can miss a steeply sloping bank. |
| Common brushtail possum | The muzzle follows a leaf or fig while the possum sits up to chew. A nearby caller can attract a glance. Wet fur darkens. | The leaf follows a jaw socket. The paws do not manipulate the stem. |
| Eastern water dragon | The lower jaw opens downwards and carries a small insect. Wet scales lose roughness. | No separate yabby prop. The wet film has no droplets or local waterline. |
| Laughing kookaburra | The pale lower bill now lowers during a call or gulp. The flight feathers respond to load. Captured prey moves with the head during bashing and uses a bounded pool. | The Lab uses a worm to demonstrate a bite. In play the actual catch remains attached until swallowed or delivered. |

The previous nest groups, ambient mammals, small prey, flyout and colony remain available in the Lab. They have no new independent anatomical approval. All seven player rigs use personal exposure state. The wet surface control applies to the current playable rig. The earlier model and distant companions retain their usual materials. The sheen, time to dry and wind response are artistic choices.

## Integration and testing

* `ronin-wildlife` reads the existing branch site, tree scale and bark triangles through `BranchIndex`. The rig caches a short profile for the sampled surface. Birds consult the upper surface, the hanging fox the lower surface. Collision, landing and tree geometry remain authoritative. Missing geometry falls back to the site frame.
* The previous camera test made tree 765 disappear on the first frame after a jump. The new view invalidates tree instances on a cut or a change of animal, support or view mode. In the seeded test, the first restored frame contains the trunk, the feet receive a −3.52 mm correction, and the next static frame leaves the instance buffer alone. A scripted cut is only one case.
* The game supplies existing wind, rain, shelter, immersion, food type and nearby callers. Looking, feeding and nearby threats take precedence over social attention. These are visual inputs. They do not change resource ownership, flock decisions, cooldowns, saves or ability outcomes. The stock ambient lighting, ground shadows, water effects and grass displacement remain in use.
* The replay track retains the wetness value and primary feather weights in memory. No save migration is required. New prop meshes remain hidden outside feeding. Feet on siblings share vertex data. The original player feather batches use relative position targets. Companion rigs omit those targets.
* Likely integration conflicts are `game.js`, `sites.js`, `movement.js`, `portrait.js`, `tour.js`, model code and stamped module imports. Preserve the vegetation implementation and the camera invalidation together. Reconcile source changes before running `python3 -B tools/twe/definitive.py` to regenerate import stamps and the manifest. Generate the preview with `tools/twe/visual-overhaul.py` in a separate clean tree. Compare the generated tree against the current Pages tree. Publish only the preview path. The main game directory, shared renderer, worker source, cache scope and save keys did not move.
* Use `python3 -B tools/twe/wildlife/serve.py 8915` for the local development viewer. The portable version uses `pack.py output.html --baseline 7084ca2` to compare this pass directly with its predecessor. The server's default original audit baseline is `73e82d7`. Select a pose and compare Dry and Wet at the same time and angle.
* Run `node tests/through-wild-eyes-definitive/wildlife-realism.mjs` for deterministic checks. The browser test `wildlife-support.cjs` takes a served game URL ending in a slash and a writable screenshot prefix. It uses Chromium and Playwright. A forced refresh after the first capture tests recovery independently of the frame that matters.
* No new third-party files were added. New motion, geometry and material code use the existing project assets and local Three.js distribution. The gallery links to references under their original licences. No reference images, stock video or audio are bundled into this release. See [asset credits](../../../through-wild-eyes/docs/ASSET_MANIFEST.md), [world assets](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) and [Three.js](../../../parramatta-park-v3/js/vendor/THREE_LICENSE).

## Measurements

These paired measurements compare the earlier combined preview on the left with this release on the right. Playwright used Chromium with ANGLE SwiftShader, Low, a 1024 × 768 touch viewport, a 655 × 491 drawing buffer, the same seed and identical cameras. A frame includes a simulation step, a draw and a blocking pixel read. Each view used three warm-ups and 12 measured frames. The frame column is the median. GL time covers the query across all 12 frames, including waits between submissions. JavaScript heap is sampled after a collection before each group. It excludes GPU and most native allocations.

| Species | Draws | Triangles | Frame ms | GL ms | JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| flyingfox | 37 → 37 | 207,914 → 207,914 | 774.05 → 699.55 | 785.3 → 729.8 | 67.8 → 68.0 |
| cockatoo | 142 → 142 | 319,718 → 319,718 | 1,166.40 → 1,167.10 | 1,181.2 → 1,151.3 | 67.7 → 67.4 |
| duck | 92 → 92 | 295,871 → 295,985 | 482.40 → 462.35 | 480.2 → 465.8 | 69.2 → 69.5 |
| ibis | 156 → 156 | 325,549 → 325,613 | 414.35 → 451.35 | 426.0 → 454.3 | 70.2 → 70.8 |
| possum | 260 → 260 | 332,898 → 332,898 | 628.15 → 713.70 | 644.6 → 718.0 | 71.4 → 71.9 |
| waterdragon | 53 → 53 | 287,081 → 287,565 | 354.90 → 335.70 | 359.4 → 351.2 | 71.2 → 71.8 |
| kookaburra | 150 → 150 | 361,789 → 361,725 | 1,534.45 → 1,346.40 | 1,491.7 → 1,374.1 | 72.8 → 73.4 |

The median of seven frame medians was 628.15 → 699.55 ms. Peak sampled JS heap was 72.8 → 73.4 MiB. One startup per build took 13.26 → 12.87 s. These short software-rendered runs cannot establish sustained frame rates or physical GPU utilisation. The same camera can now draw a previously missing tree after a cut. The raw captures show exactly what was submitted.

An additional check replayed the ibis and possum cameras in reverse build order. It skipped rendering intermediate steps for the earlier species. The previous and revised medians were 419.35 → 426.80 ms for the ibis and 698.75 → 615.70 ms for the possum. The previous build drew 144 and 257 calls, against 156 and 260 on the revision. A different tree refresh after relocation changes the workload. The possum slowdown in the first pass did not repeat. The ibis remained slower in both passes. In the full seven-species run the mean across all 84 measured frames was 762.05 → 744.72 ms. These measurements do not demonstrate an overall performance improvement.

The independent world comparison uses an unchanged production baseline (`09de9a78b0`) captured earlier on the same renderer. It pins the first-person eye to that baseline. Seven Low views plus one each on Medium, High and Ultra measure the full combined world. The following rows use the third-person view with three samples each. GPU process CPU is the number of CPU cores used by the software renderer, not a physical GPU load percentage.

| Preset | Draws | Triangles | Mean ms | GL ms | GPU process CPU | JS heap MiB | Transfer MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| high | 348 | 2,712,717 | 3888 | 3869.2 | 3.83 | 111.46 | 11 |
| low | 80 | 317,962 | 443 | 441.6 | 3.57 | 69.21 | 6.03 |
| medium | 114 | 663,458 | 2089 | 2086.4 | 3.79 | 90.76 | 6.75 |
| ultra | 316 | 4,623,533 | 6154 | 6150.0 | 3.91 | 93.59 | 11 |

## Regression record

The suite covers save migration, isolation and reload, free play, abilities, collision and river movement, interactions, mode entry, all seven guided tours, replay, film layouts, tablet views, input interruption, embedded play, warm offline reopening and worker upgrades. The development Lab passed offline loading and local reference import. The gallery has 75 pairs. The action sheet covers 183 rig and action combinations. It includes lower detail models, juveniles and small wildlife. The reel has 420 frames, encoded at 15 fps from fixed simulation steps. It is a demonstration, not a live frame-rate recording.

The initial concurrent repository tests timed out during a Skyfold reload and an offline touch check. Both complete suites were rerun sequentially with the same time limits. The final dragon jaw adjustment was followed by a rebuild, regenerated dragon captures and a repeat of the affected model, game, WebKit, save and offline checks. The independent vegetation test uses its own generated fixture.

## Acceptance

Targets iPad mini 4; physical-device testing pending. Test Safari on iPadOS 15.8.x, a representative Android phone and a capable desktop. Record sustained frame pacing, GPU counters, process memory, temperature and warm offline startup. Include rain, repeated species changes, landing on slopes, simultaneous gestures, orientation changes, backgrounding and a 15-minute thermal run. The targets remain 30 FPS on supported mobile hardware and 60 FPS on capable hardware.

The visual review remains open for extremes of gripping, rapid transitions and occlusion. Do not promote the preview to production until visual and hardware acceptance.

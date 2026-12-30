# Through Wild Eyes · Branch grip study

[Combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=4693b2f14b0d9d2fcc45c189a81b0238683727b9) · [Previous motion review](REALISM.md) · [Field references and time codes](FIELD-REVIEW.md)

The source branch is `feature/wildlife-grip`, based on `a321c4687ff21f8e44d0001cce6185862ab63e19`. The comparison uses preview build `d7c3a7a404` at `b93d3e070840594323364a81f4f118e4306920ea`. The initial grip build is `e7ee2fa9f0`. Its parent on Pages is `0883c1bad4603fc853e4c432c859a9bc7821fb30`. The follow-up den fix is build `d7199a4b1d` at `4693b2f14b0d9d2fcc45c189a81b0238683727b9`. The production game is separate.

## What to look for

The benchmark for this pass was the sulphur-crested cockatoo. The two forward and two rear toes now bend to different radii. Follow the claws as the bird sidesteps and releases the perch. The upper leg stays inside the folded plumage. Foreground branches can still obscure or cut through individual claws.

* The Australian white ibis plants its long toes around the branch. The leg folds above the ankle instead of leaning the whole pair of legs into the slope. The laughing kookaburra uses a shorter shin, smaller grip and tighter angle limits. Its leg sometimes reaches the travel limit.
* The grey-headed flying fox moves both hanging feet together under the branch. The same offset moves its torso and the membrane attachments. The model cannot search separately with each toe. Review hanging, feeding and returning to rest at a fork.
* Each of the common brushtail possum’s four paw targets samples a separate patch of bark. The legs use the existing two-link solve. Corrections stay within 16 mm of the circular fallback. At a branch tip the hind paws can run out of bark.
* The Pacific black duck, eastern water dragon and distant wildlife keep their existing anatomy and animation cost. The new surface search is for the controlled animal. Existing gameplay chooses the landing site. Collision, the camera target, ability rules, wind, lighting and progression remain independent.

The previous field study documents the reference set, including the cockatoo departure, kookaburra perch, hanging colony and climbing possum. Those observations inform posture and timing. The numeric thresholds below are engineering checks on the game rigs. They do not measure free-living animals.

## Measuring contact

The fixture uses 271 candidate sites from the five park trees at both mesh detail levels. Both revisions used the same 181 locations with nominal radii from 15 to 110 mm and unit tree scale. A site passes when **both** ankle markers are less than 3 mm vertically from the connected bark at their final lateral positions. A ray that misses the branch fails the site. For the flying fox the measurement uses the two ends of the limited support plane in the settled pose. It does not measure individual claw tips. The possum has a separate bounded-placement test.

| Rig | Previous sites within tolerance | New sites within tolerance | New sites with both surfaces found |
| --- | ---: | ---: | ---: |
| Sulphur-crested cockatoo | 57 | 181 | 181 |
| Australian white ibis | 12 | 181 | 181 |
| Laughing kookaburra | 70 | 179 | 181 |
| Grey-headed flying fox | 69 | 172 | 179 |

The matched comparison in the review archive evaluates both revisions with the same triangle lookup. It measures where the previous rigs actually placed their legs. The separate `direct` field in the regression test counts raw rays from a nominal, unadjusted stance. A ray hit by itself does not imply accurate foot height.

The Lab cylinder separates toe curvature from site selection. The park comparisons use the high-detail meshes in the same light, with a plain material for visibility. The two larger birds use spreading gum site 1, the kookaburra fig site 13, the fox paperbark site 28 and the possum fig site 16. The two short recordings have 405 paired frames in total at 15 fps. They use fixed simulation steps. The cylinder changes radius and inclination for inspection. The park clips orbit an actual stationary branch. A uniform cylinder alone cannot demonstrate the new underside and paw placement.

## Integration

1. Keep the two vertex indices from `js/sites.js` with each local site. The existing shared park loader supplies indexed bark in tree-local coordinates. The site and its physical point stay unchanged. Tree geometry, materials and vegetation ownership remain with the park.
2. `js/ronin-wildlife/bark.js` groups connected triangles once per geometry. It restricts surface tests to the piece containing the selected vertex. `contact.js` supplies offsets, separate toe curvatures, bounded foot angles and the fallback for an older site without indices. Planting caches the last fitted support. Changing trees, position along the branch or facing invalidates that support. A short inward shift can keep the stance on a branch end.
3. Preserve the damped visual adjustment in `movement.js`, the existing camera invalidation on cuts, and the contact inputs in the three bird models, `fox-motion.js` and `stance.js`. The new `grip.js` deforms the original digit ranges and normals in their existing draw batches. The ibis and kookaburra gain a small pad under each shank. Planted toes do not trigger repeated geometry uploads. `tour.js` records six numbers per articulated foot for in-memory replay. Saved games require no migration.
4. Resolve concurrent edits to these files before regenerating version stamps. Most other diffs, including vegetation module imports, are generated cache keys. Run `python3 -B tools/twe/definitive.py` in the source tree and `python3 -B tools/twe/visual-overhaul.py <clean-worktree>` for the preview. Compare the resulting folder against the latest Pages tree and publish only `through-wild-eyes-visual-overhaul/`. Worker source, scope, cache prefix and save keys are unchanged.
5. Run `node tests/through-wild-eyes-definitive/wildlife-grip.mjs`. The test covers crossing but disconnected limbs, scaled trees, reversed travel, misses, slopes, radii, release, replay and planted uploads. For inspection run `python3 -B tools/twe/wildlife/serve.py 8915`, then open the [local Lab](http://127.0.0.1:8915/lab/). Use **Frame grip**, change the slope and radius, then rotate. The server compares with the original audit baseline. For this exact comparison use `python3 -B tools/twe/wildlife/pack.py output.html --baseline a321c46`. The Lab stays outside the shipped game.

No third-party art, footage, textures or audio were added. See the [existing assets](../../../through-wild-eyes/docs/ASSET_MANIFEST.md), [park assets](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md) and [Three.js licence](../../../parramatta-park-v3/js/vendor/THREE_LICENSE).

## Possum den follow-up

The original preview and the first grip release both showed a detached opening on tree 803. At the seeded starting site, the nearest bark was 35 cm from the entrance on the low tree and 61 cm on the high tree. A ray behind the opening missed both meshes. The hollow used a radius estimate around the original tree axis, which can fall between the limbs of a fork.

`possums.js` now passes the den list to `ronin-wildlife/den.js`. The routine selects a bark triangle behind the lip, builds the rim and wall as one mesh, and borrows the existing eucalypt texture. The den stays in its original coordinate system. Tree meshes, the collision map, branch IDs, den ownership, camera and saved position are unchanged. The previous hollow stays in use if there is no suitable surface. This change covers possum dens only. Bird nest openings have their own sizing and interactions.

The three matched views kept the same entrance coordinates, lip coordinates and draw counts of 260, 219 and 143. A test checks the actual intersection between a wall edge and bark on both tree mesh sets, the unchanged site, mesh count and resource disposal. The wall has 320 triangles in the existing rim draw. The player can still see a simplified connection from the rear and the head silhouette at the opening depends on lighting. Other tree instances and distant switches between detail levels have not all been inspected.

A separate possum start from the first grip build to the den fix measured 260 → 260 calls, 332858 → 333722 triangles, 659.9 → 737.55 ms median, 671.93 → 751.7 ms on the software GL timer, 69.6 → 69.7 MiB peak sampled heap and 13245 → 4884 ms to the test hook. The seven-scene comparison below measures the earlier grip change. The new check isolates the affected starting view.

To check the slower first timing, a second test alternated the old rim and new wall on the same stationary scene. Across 12 samples each after three paired warm-ups, the old median was 688.25 ms and the new median 679.1 ms. This did not reproduce the slowdown. Both used 260 calls. Neither result predicts physical-device performance.

The den revision passed the anatomy, contact, save, gameplay, tour, film, input, WebKit, preview and offline checks. A concurrent run timed out on Jeepney City. The complete site-wide mobile test then passed alone under its original limits.

## Measurements

Chromium used ANGLE with SwiftShader on the low preset at 1024 × 768 CSS pixels and a 655 × 491 buffer. Each game used a fresh browser context. The camera, field of view, time of day and seed matched for each pair. Dynamic resolution was disabled. Each sample includes a simulation step, rendering and a synchronous pixel read. The table reports previous → new for 12 samples after three warm-up frames.

| Player | Draw calls | Triangles | Median ms | GL timer ms | Peak JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| flyingfox | 37 → 37 | 207914 → 207914 | 705.8 → 751.1 | 721.0 → 763.8 | 68.1 → 68.2 |
| cockatoo | 142 → 142 | 319718 → 319718 | 1066.0 → 1046.2 | 1087.6 → 1058.0 | 68.4 → 67.7 |
| duck | 92 → 92 | 295985 → 295985 | 486.9 → 413.1 | 489.2 → 418.7 | 69.5 → 69.8 |
| ibis | 156 → 156 | 325613 → 325813 | 441.6 → 401.9 | 444.7 → 400.3 | 70.8 → 71.1 |
| possum | 260 → 260 | 332898 → 332898 | 612.8 → 581.7 | 625.9 → 596.6 | 71.9 → 72.2 |
| waterdragon | 53 → 53 | 287565 → 287565 | 352.3 → 323.9 | 358.7 → 328.9 | 71.9 → 73 |
| kookaburra | 150 → 153 | 361725 → 363081 | 1407.4 → 1374.6 | 1432.5 → 1381.5 | 73.7 → 73.8 |

Median of the seven frame medians was 612.8 → 581.7 ms. Peak sampled heap was 73.7 → 73.8 MiB. Boot to the test hook was 10.99 → 12.66 s in one local run per build. Median CPU usage of the browser GPU process was 3.91 → 3.91 core equivalents. GL timer values measure the software renderer. The heap excludes the driver and other native memory. These short measurements cannot establish hardware GPU utilisation, thermal stability or a sustained frame rate.

The separate Node.js benchmark timed just the support calculation on 181 sites, alternating revision order. Each value is the median of nine batch means, in microseconds per query after two warm-ups. A fresh landing bypasses the per-animal cache but reuses prepared geometry. The possum checks four paws even when still. The browser tests and these CPU timings measure different work.

| Rig | Landing µs | Planted µs | Moving µs |
| --- | ---: | ---: | ---: |
| cockatoo | 1.08 → 29.28 | 0.34 → 0.77 | 0.41 → 26.57 |
| ibis | 0.69 → 33.19 | 0.23 → 0.44 | 1.91 → 38.88 |
| kookaburra | 0.45 → 30.72 | 0.29 → 0.26 | 0.26 → 17.87 |
| flyingfox | 0.55 → 77.78 | 0.37 → 0.32 | 0.27 → 19.21 |
| possum | 0.29 → 8.46 | 0.2 → 8.23 | 0.2 → 6.95 |

The separate world comparison uses retained production captures from build `09de9a78b0` at ten matched cameras and presets. These are distinct from the previous-preview comparisons above. The evidence archive includes the full world measurements, images and the isolated Lab results.

The two extra modules and associated edits added 18,827 bytes to the uncompressed preview folder. Compressing the JavaScript files independently with gzip increased the total by 6,665 bytes. This is a local size estimate. Server compression may differ.

The kookaburra scene recorded three more draws in the first timed run. A separate instrumented run replayed all seven starts with the same cameras and simulation steps while omitting intermediate rasterisation. Its final frame reproduced 150 scene calls in both builds. The player accounted for 12 draws each time. The only change to the mesh draw list was 100 triangles per foot. The initial three-draw difference remains unexplained. No reduction in hardware load or improvement in startup is claimed.

## Verification and acceptance

The tests cover save import and isolation, ten modes, all seven tours, film layouts and notes, mobile input, the original audit comparisons, 24 motion sequences, the portable Lab, tablet WebKit, preview updates, offline recovery and the independent vegetation fixture. A camera cut returned to tree 765 with its bark visible in the first frame. The repeated stationary frame left the tree instance buffer untouched. Two tabs upgrading from the previous preview kept the journal and unrelated caches. The gallery was verified through a local HTTP response because the test browser blocks file navigation.

Targets iPad mini 4; physical-device testing pending. Check Safari on iPadOS 15.8.x, Android and a capable desktop. Include a 15-minute thermal run, repeated takeoff and landing, close turns, branch tips, reaching, wet plumage, rain, two-finger input, rotation, backgrounding and a warm offline restart. Record actual GPU time, process memory and sustained frame pacing against the 30 and 60 FPS goals. Remaining visual checks include individual claw penetration, short branches, occluding forks and the eleven bird or fox sites outside tolerance. Keep production unchanged until visual and hardware acceptance.
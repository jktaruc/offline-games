# Through Wild Eyes · Foot placement and roost spacing

[Play the combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=aacba8bf24c0902e60faa611258329179e51bfc9) · [Earlier branch study](GRIP.md) · [Species field references](FIELD-REVIEW.md)

The source baseline for `feature/wildlife-footing` is `f201a356e1f494c2d5c9b8b8f163391a263a469e`. The starting preview was `4693b2f14b0d9d2fcc45c189a81b0238683727b9`, build `d7199a4b1d`. The revised preview is `aacba8bf24c0902e60faa611258329179e51bfc9`, build `5d890f3392`. Only the combined preview directory changes on the Pages branch.

## What the measurements mean

The test uses the indexed bark triangles of the five bundled park tree types at both detail levels. It selects an interconnected piece of wood from the landing vertex. The reference rays intersect the authored mesh separately from the ankle or paw transforms. All distances are in the rendered world at unit tree and adult scale. The contact tolerance is 3 mm.

| Measured at rest | Before | Revised | Sample |
| --- | ---: | ---: | ---: |
| Cockatoo, both ankles | 181 | 181 | 181 sites |
| Ibis, both ankles | 181 | 181 | 181 sites |
| Kookaburra, both ankles | 179 | 181 | 181 sites |
| Flying fox, both support targets | 172 | 181 | 181 sites |
| Flying fox, actual toe pads | 1,015 | 1,810 | 1,810 pads |
| Flying fox, sites with all ten pads in tolerance | 35 | 181 | 181 sites |
| Flying fox, digit strips penetrating by over 3 mm | 1,067 | 0 | 1,810 strips |
| Possum, wrist and hind pad pivots | 235 | 704 | 704 paws |
| Possum, all four pivots in tolerance | 6 | 176 | 176 poses |

Bird and bat sites have a nominal radius of 15–110 mm. The possum fixture uses 88 sites at 30–110 mm in both directions. The old bat support score in GRIP.md was a measurement of a plane. The expanded check transforms every vertex of each 78-vertex digit strip into branch coordinates. It checks the closest point on the fourth cross section for contact and all 13 sections for intrusion wherever the branch has a surface. The worst measured penetration on these rays fell from 52.81 to 2.58 mm. The branch tests also cover synthetic inclines, reversals, a scaled and rotated tree, release into flight, replay and unchanged geometry buffers while resting.

## Findings from play

* A bird changing direction could drag its feet. A signed stride now follows displacement along the perch. Each leg has its own return swing. The short-legged kookaburra can adjust across an inclined branch before flexing its ankles. The ibis and kookaburra retain the horizontal rest position when leaving the branch. A takeoff from a sidestep caught a missing value in the first candidate.
* The flying fox can narrow its stance, stagger its ankles, then curl individual digits around a facet. A hind limb, its membrane anchor and its toes share the foot motion. The optional replay data holds the shape of a planted grip across frames. Stationary colony instances prefer a clear patch away from the centre of a playable perch. The random sequence, counts and batches stay intact.
* A possum can move its stance inwards at a branch tip. The support search allows a visual shift of about 12 cm, measures the surface in the tilted body frame and considers leg reach. A narrow twig can require the two wrists to land one ahead of the other.
* The first swimming frame could inherit the height and facing of the previous pose. This was visible when a duck glided into the water. The duck and water dragon now use the water surface and current heading immediately. No species gained a new ability.
* Some tree models move a limb by more than a metre when detail changes. The cockatoo, kookaburra and possum use collars fitted separately to the two tree meshes. A check on 120 generated entrances, including the three nest sizes, tested actual triangle intersections on both detail levels. All 240 checks passed. The termite mound keeps its original burrow. Geometry is released when the site set is disposed.
* The first landing playtest exposed a bough between the camera and the kookaburra. At site 48973 on tree 765 all three sampled lines of sight crossed the trunk mesh. After the fix the camera is 0.90 m from the point above the bird’s feet instead of 1.35 m. All three lines are clear. In third-person view the resting camera checks the supporting tree and eases back as the obstruction clears. Photo mode and the animal’s eye view keep their own camera controls. Retain the check in `camera.js` after calculating the desired chase view.
* A scripted Chromium playtest covered all seven animals at Low on the combined build. It logged 55 states and 36 screenshots. It exercised sidestepping, reversing, turning, leaving and finding a perch, launching from water, walking, interacting and changing views. All model transforms remained finite and WebGL reported no errors. At the test roost the closest stationary neighbour was 0.247 m from the player’s origin among 155 instances. This measures origin spacing. It does not test wing intersections.

## Integration and scope

The collision and save positions of sites remain authoritative. The wildlife module observes branch vertices, transforms, scale and the park's low-detail instance matrices. It reads the matrix version before inspecting membership. The only extra frame hooks in `game.js` ask the three hollow groups to refresh after the park updates its trees. The code never rewrites a tree instance. A different vegetation renderer should supply equivalent detail membership at that point. Preserve the hook if reconciling changes to tree culling or camera cuts. The most likely conflicts are the tree update order in `game.js`, the chase view in `camera.js`, perch metadata in `sites.js` and the generated import versions.

Keep the motion changes in `movement.js`, the optional replay shape in `tour.js`, the colony layout in `ambient.js` and the hollow calls in `kit.js` and `kookaburras.js` together with the model and `ronin-wildlife` changes. The Lab fixture supplies the tree and site identifiers now used by the colony. Rebuild using `python3 -B tools/twe/definitive.py` after resolving source changes. Regenerate import stamps and the manifest instead of hand-merging hashes. Use `tools/twe/visual-overhaul.py` in a clean staging worktree and transfer only the resulting preview folder. Retain separate worker scopes, cache prefixes and preview saves. No upgrade to the production game is part of this change.

All meshes, code, perches and texture references are local. No new third-party files were added. The collars borrow the park's existing bark map, which remains owned by the park. The offline Lab includes the Three.js licence. The original wildlife media used for inspection are documented in FIELD-REVIEW.md and are excluded from the game and the download.

## Combined rendering measurements

The seven Low preset starts used the same seeded park, clock, camera position, orientation and field of view on both builds. Each started in Chromium with a 1024 × 768 touch viewport. Three warm-up frames preceded twelve timed frames per animal with a synchronous WebGL pixel read. Each row below uses the median frame time and the maximum sampled JavaScript heap for that species. Draw counts include the scene. Each arrow runs from the previous preview to the revised preview.

| Animal | Calls | Triangles | Frame ms | Heap MiB |
| --- | ---: | ---: | ---: | ---: |
| Flying fox | 37 → 37 | 207,914 → 207,914 | 941.75 → 769.9 | 67.9 → 68.6 |
| Cockatoo | 142 → 142 | 321,734 → 322,798 | 1,261.15 → 1,052.4 | 67.9 → 68.2 |
| Duck | 104 → 92 | 300,941 → 298,141 | 510.1 → 458.35 | 70 → 70.3 |
| Ibis | 144 → 156 | 324,025 → 327,905 | 429.5 → 387.75 | 71.2 → 71.5 |
| Possum | 257 → 260 | 332,606 → 334,810 | 632.4 → 637.85 | 72.4 → 72.6 |
| Water dragon | 53 → 53 | 287,565 → 287,565 | 298.65 → 385.95 | 73.3 → 73.5 |
| Kookaburra | 159 → 150 | 364,965 → 362,297 | 1,451.65 → 1,629.8 | 74.1 → 74.3 |

Across species the medians were 632.4 → 637.9 ms for a synchronised frame, 643.4 → 690.7 ms for the WebGL timer query, 3.90 → 3.91 CPU cores in Chromium’s graphics process, and 71.2 → 71.5 MiB of JS heap. One local page start per build took 6,745 → 12,010 ms to reach the test harness. The largest single measured frame took 1688.4 → 1749.5 ms. These samples use SwiftShader software rendering. Neither timer is a measure of hardware GPU utilisation, and JS heap excludes native and GPU memory. Use these comparisons to investigate large regressions. They cannot validate 30 or 60 FPS on hardware.

A separate startup check alternated build order for four pairs in fresh browser contexts, with service workers disabled. Median time to observe the started flag on an animation frame was 4.30 s → 4.60 s. Reading back a pixel after observing a non-empty render took 12.44 s → 12.96 s from navigation. The ranges were 12.02–12.80 s → 12.45–15.79 s. Each navigation requested 117 resources. The run includes software shader compilation and host scheduling. The started flag alone does not guarantee a visible frame. These are localhost timings, distinct from download speed and warm offline reopen.

The two largest increases in frame time were for the water dragon (+87.3 ms) and kookaburra (+178.2 ms). The water dragon submitted the same 53 calls and 287,565 triangles. The kookaburra submitted 150 calls and 362,297 triangles, down from 159 and 364,965. A second run instrumented draw calls at the same poses with intermediate rasterisation skipped. It recorded the following player-only counts. The scenery, colony and hollow collars are outside the player hierarchy.

| Animal | Player draws | Player triangles |
| --- | ---: | ---: |
| Flying fox | 5 → 5 | 19,276 → 19,276 |
| Cockatoo | 11 → 11 | 15,116 → 15,116 |
| Duck | 7 → 7 | 13,368 → 13,368 |
| Ibis | 11 → 11 | 17,572 → 17,572 |
| Possum | 5 → 5 | 4,824 → 4,824 |
| Water dragon | 19 → 19 | 12,236 → 12,236 |
| Kookaburra | 12 → 12 | 12,872 → 12,872 |

Each player submitted the same draw count and triangle count in both builds. The new hollow collars added visible triangles in some scenes. For example, the cockatoo view contained the same number of draws and 1,064 additional triangles across the possum and kookaburra entrances. In the water dragon scene, submitted draw counts, material types and triangle counts matched. These samples do not isolate a cause for the slower frames. Lighting, pixel coverage, shadow passes, visibility and scheduling all affect time. Include both starts when profiling physical devices.

The separate park comparison uses ten paired views across Low, Medium, High and Ultra. Its baseline is the earlier production capture at `09de9a78b0`. The archive contains both sets of measurements, the camera values and all pairs. The 79 preview files grew by 26,155 bytes in total. Compressing each JavaScript file independently with gzip adds 8,447 bytes relative to the previous build. No new network dependency was added.

## Cost of contact

The Node.js test alternated the source revisions and recorded the median of nine batch means after two warm-up batches. The values below are microseconds per query. Fresh landing creates a new actor with a prepared tree. The moving test advances in 0.5 mm steps. This includes the flying fox’s claw profile and the possum’s four paw targets, excluding the rest of the animation and all rendering.

| Rig | New landing µs | Stationary µs | Moving µs |
| --- | ---: | ---: | ---: |
| Cockatoo | 21.13 → 26.38 | 1.04 → 0.72 | 18.83 → 17.56 |
| Ibis | 23.14 → 23.88 | 0.48 → 0.49 | 16.33 → 18.66 |
| Kookaburra | 21.15 → 25.81 | 0.30 → 0.30 | 15.48 → 18.83 |
| Flying fox | 63.99 → 308.15 | 0.20 → 0.31 | 22.02 → 245.26 |
| Possum | 6.73 → 1507.44 | 4.26 → 0.93 | 4.53 → 47.97 |

The full reach search on a new possum landing and reshaping ten moving bat toes cost more CPU time. The landing fit is retained as the player moves. Repeated stationary queries reuse the solved pose. Distant wildlife skips these solves. Profile repeated tree changes on slower hardware before widening the search or applying it to NPCs.

## Verification and limits

* Run `node tests/through-wild-eyes-definitive/wildlife-grip.mjs` for the contact, replay, branch support, water, hollow and blocked camera regressions. The other checks cover save import and isolation, gameplay modes, tours, film, colony behaviour, rendering, controls, mobile input and warm offline starts. The two-tab worker update held activation until the old session released it and restored the journal and settings offline. Production and preview caches were kept separate.
* The original audit comparison exercised 24 rigs and detail variants in 120 views. The portable Lab was built against source `f201a35`. A separate offline sweep exercised 183 action and rig combinations across 24 entries, checking both versions for invalid transforms, bones, missing geometry and WebGL errors. The portable Lab is for local development. No public inspection route was added.
* The sampled bird anchors and possum paw pivots do not test every toe surface. The settled checks do not cover all mid-step, fork, juvenile or weather combinations. A neighbouring tree may still obscure a view. The tests measure contact and stability. A visual review against the field references is still needed for final artistic approval.
* Linux WebKit exercised Low, both tablet orientations, simultaneous pointers, release, scrolling, swimming, launching and a fresh offline navigation. Chromium exercised the mobile touch suite. These tests exclude real iOS and Android browsers, installed PWAs and itch.io.

Targets iPad mini 4; physical-device testing pending. Use Safari on iPadOS 15.8.x, a representative Android device and a capable desktop. Record sustained frame times, memory pressure, graphics load and heat for at least 15 minutes. Include repeated perch changes, the fork on tree 765, branch reversals, wet coats, wind, two-finger input, rotation, backgrounding, save reload and offline reopening. Verify 30 FPS on the mobile target and 60 FPS on capable hardware before production approval.

# Through Wild Eyes · Anatomy and animation review

The combined preview includes a second pass on all seven playable rigs, the duck brood and two nest groups. This is a review build. The playable models retain their authored shapes, controls, atlas and progression. [Open the combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=51fb25868d6d42c36334a115d56e00ed9009c03c).

| Comparison | Source revision | Pages revision | Combined build |
| --- | --- | --- | --- |
| Previous field review | `f617a74197382d5b51e82c0980a2a368eecbf35e` | `728203c1e10bb254e38503d230fbf883e59d0098` | `c0055f4023` |
| Anatomy and motion | `dc2112ad064256443ba059f769152865e01cbad4` | `51fb25868d6d42c36334a115d56e00ed9009c03c` | `db03ddcba6` |

The source revision identifies the game, lab and model changes. Use the tip of `feature/wildlife-anatomy-polish` for the corrected camera test and report. The generated Definitive build on that branch is `90fa890cc6`. The Pages diff consists of 50 files inside `through-wild-eyes-visual-overhaul/`. No source branch needs to be merged into production to use this preview.

## What to look for

The [earlier field review](FIELD-REVIEW.md) records photographic comparisons, clips and time codes for all seven adults. References cover 17 stills, six Commons recordings and eight watermarked previews. The measurements below describe model coordinates and test fixtures. They do not measure the animals in the footage. Default triangle and draw counts describe the isolated actor, without a branch gauge.

| Subject | Triangles / draws | What changed and how to check it | Remaining limit |
| --- | ---: | --- | --- |
| Grey-headed flying fox | 19,276 / 5 | First benchmark. The silver muzzle clears the rust mantle on a head turn. Compare one free wrist during grooming with the two wrists gathering in front during feeding. Peak travel in the existing opening test stays at 96.20 mm with the toes anchored. | No simulated fur strands, grasped fruit or tongue contact. Inverted feeding remains an authored gesture. |
| Sulphur-crested cockatoo | 15,116 / 11 | The breast follows the neck down to forage. The lowest point of the head and bill reaches 1.24 mm above a level surface and lifts to 28.02 mm. Watch the yellow underside as the wrist folds and the crest settles after a call. | Seed height, sloping ground and a partly hidden perch can change apparent contact. |
| Pacific black duck | 13,368 / 7 | A drinking dip stays shallower than upending. Resting turns the bill into the shoulder, and the covered wing yields as the wrist extends. | The isolated lab has no water surface. Check submerged paddling and wake timing in the world. |
| Australian white ibis | 17,372 / 11 | Pale vanes soften the bare neck boundary. The folded and open wings overlap during a stretch. The probe retains 3.13 to 11.08 mm bill-centre clearance on level ground. | Three main neck joints approximate the curve. The solver cannot establish prey contact in sediment. |
| Common brushtail possum | 14,800 / 19 | The ear has a recessed cup. The paws counter-rotate on a branch. Turning head down on descent keeps the belly toward the trunk. The hind and fore pairs have different timing in a bound. | Short turns and forks can exceed the reach of a wrist. Test the brush against neighbouring wood. |
| Eastern water dragon | 11,816 / 19 | Finer scale and cheek markings surround the ear opening. Dorsal spines share the weighted tail. The forelimbs tuck on a fast run. The dragon backs down a trunk. | A sprint can outrun a planted hind foot. Water entry and sharp changes of direction still warrant inspection. |
| Laughing kookaburra | 12,672 / 12 | The streaked nape tapers to the throat. Blue patches break up the folded shoulder. Watch the wrist curl before the elbow closes. | A grazing view can reveal the separate resting coverts and flying surfaces. |
| Ducklings | 2,684 / 2 | Siblings turn independently toward the adult while sharing geometry. | Feet are fixed within a simple waddle. |
| Cockatoo and kookaburra nest groups | 3,464 / 4 and 4,908 / 6 | Lower bills articulate at different times. The hooked and straight bills, crown tips and eye bands distinguish the groups. | Only the heads are visible in the hollow. The young still lack dedicated age-specific reference approval. |

The existing dog, colony, fly-out, worm, beetle, grasshopper and skink were included in the lab sweep. Their designs were retained. Small and distant animals remain simplified. The four bird types share wrist and covert timing functions while retaining different authored wings. These rigs mix pivots, deformed vertices and weighted chains. They do not all have a continuous skinned skeleton. Interruptible idle actions use independent timing. Calls, locomotion and nearby threats can interrupt a bout. The render poses do not grant new feeding, climbing or movement abilities.

## Contact and integration

* `ronin-wildlife/contact.js` reads the existing tree index and height through `env.branches.trunkR(tree, height)` when available. It passes metres to the visual solver in `stance.js`. The motor's 50 mm offset and collision geometry stay unchanged. An absent radius uses a local tangent. Distant AI skips this sampling.
* In each direction at 0.32 m/s on a 220 mm radius trunk, at least two pads stayed within 1 mm after settling. The maximum swing gaps were 20.54 mm for the possum and 8.72 mm for the dragon. The closest sampled tail vertices cleared the bark by 91.69 and 15.03 mm respectively. Samples cover 140 simulation steps after a 70-step warmup, with tail vertices checked every tenth step. Possum pads also passed on branch radii of 20, 45 and 85 mm.
* The shared movement edit corrects possum pitch on rising branches. Resolve changes there, in portrait pose routing, brood and nest handlers, the coat projection and player models by hand. Keep the existing flight replay layout. The vegetation module has no new dependency. Its import suffixes are generated. Preserve any concurrent vegetation logic and rebuild the identifiers after integration.
* The existing wind, lighting, contact shadows, branch data, grass displacement, water effects, camera, graphics presets and first-person sensory approximations remain shared. The [sensory notes](../../../through-wild-eyes-v3/docs/ANIMAL_SENSES.md) distinguish artistic choices from biological evidence. Save keys, worker policy, touch controls and production paths stay separate from this preview.

## Inspection and tests

The comparison gallery contains 51 paired views and the short film covers all seven adults. The lab sweep sampled 181 model and action combinations on 24 variants, including seven lower-detail rigs. The largest sample was 24,860 triangles during an ibis stretch. The maximum draw count in any sample was 24 including gauges. The 120 standard lab views and flight framing check use the original audit revision `73e82d7`. The gallery uses the prior field review. New actions have no exact prior equivalent, so the earlier pose shows how that model responds to the same input.

Gameplay, controls, mode matrix, social and river interactions, tour replay, film layouts, saves and invalid imports passed. Contact, skinning, replay, both detail levels, transition sequences, alert interruption and the portable lab also passed. Combined scene and isolated vegetation checks passed. Worker activation across two tabs preserved the journal on update from `c0055f4023` and left unrelated caches intact. Warm 3D and 2D reopening passed. WebKit 26.5 on Linux rendered all seven on Low at 1024 × 768 and exercised swimming, takeoff, rotation, release, menu scroll and a 768 × 1024 portrait scene. The worker reopened the saved game with the server stopped. Chromium touch coverage included 58 protected outputs in both orientations and nine warm reloads.

A first mobile run timed out on another game during concurrent tests. The repeat passed. The update test needed the repository working directory, and the portable comparison used a local document with the network disabled because direct file navigation was restricted. For the 78 JavaScript files in the runtime manifest and worker, esbuild produced identical syntax for Safari 15 and iOS 15 compared with its esnext target. The selected newer API scan found local method names and a comment. This check cannot establish runtime support.

The first paired benchmark detected micrometre-scale drift on water. The corrected test advances the simulation once per sample and pins the camera before drawing. It still requires exact camera equality.

The first low-preset capture immediately after scripted relocation can show the flying fox before the nearby branch is drawn. This also occurs on the prior preview. The tree list refreshes on an interval. The evidence retains the initial frames in test/perf and a separate pass in test/settled with the same cameras, an explicit tree refresh and another 12 simulation steps. Use the second pass for visual comparison. The renders do not exclude momentary tree pop-in on abrupt switches. The runtime tree culling policy is unchanged.

## Frame and loading measurements

Previous combined preview → revised combined preview. Chromium used ANGLE SwiftShader, a 1024 × 768 touch viewport, a 655 × 491 Low drawing buffer and a seeded scene. Both builds used the same view matrix and projection per species. Each run stepped the simulation, rendered and read a pixel synchronously. Three warmups preceded 12 measured frames. Frame time is the median. GL time divides the elapsed query spanning those frames by 12, including waiting between submissions. The query and frame timer measure different intervals. The heap is sampled JavaScript memory after a forced collection before each species.

| Playable animal | Draws | Triangles | Frame ms | GL ms | Peak JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Grey-headed flying fox | 37 → 37 | 207,174 → 207,914 | 642.5 → 652.3 | 653.9 → 648.3 | 67.7 → 67.7 |
| Sulphur-crested cockatoo | 142 → 142 | 319,838 → 319,718 | 945.6 → 902.2 | 949.8 → 949.3 | 68.1 → 68.2 |
| Pacific black duck | 104 → 104 | 298,853 → 298,811 | 411.2 → 405.7 | 419.7 → 415.0 | 69.1 → 69.2 |
| Australian white ibis | 144 → 144 | 320,169 → 322,737 | 418.9 → 374.1 | 432.0 → 377.3 | 70.2 → 70.3 |
| Common brushtail possum | 257 → 257 | 332,526 → 331,806 | 608.1 → 549.8 | 608.8 → 566.5 | 71.4 → 71.5 |
| Eastern water dragon | 55 → 53 | 286,589 → 287,145 | 310.9 → 302.4 | 316.8 → 306.8 | 71.2 → 71.3 |
| Laughing kookaburra | 159 → 165 | 364,123 → 367,013 | 1359.0 → 1323.0 | 1378.3 → 1318.7 | 72.0 → 72.3 |

The median across the seven species medians was 608.1 → 549.8 ms. Median draws were 142 → 142. Peak sampled heap was 72.0 → 72.3 MiB. Median GL time was 608.8 → 566.5 ms. Chromium's GPU process averaged the equivalent of 3.90 → 3.90 CPU cores at the median site. The renderer reported up to 445 → 443 geometries and 48 → 48 textures.

Median time from navigation to game started over four fresh contexts per build was 5.28 → 4.87 s. Ranges were 4.54–10.91 and 4.71–13.06 s. The three extra runs per build alternated launch order on loopback with workers blocked. Median transferred subresources were 6.00 → 6.01 MiB. These short software runs are sensitive to host scheduling and scene variation.

The separate original-audit comparison used 31 animation-frame intervals. The isolated flying fox held five draws and 50 ms median in both versions at 744 × 768. In the full park at 512 × 384 the original and revised runs took 416.6 → 516.6 ms median and 866.6 → 1050.0 ms at the 95th percentile, with 32 → 37 draws. That comparison includes vegetation and earlier upgrades. Sampling does not establish hardware utilization, total memory, VRAM, thermals or device FPS.

The second scene suite compares the original Definitive site against the combined preview using seven Low views and a third-person view at each of Medium, High and Ultra. The original eye sits 125 mm behind the revised first-person ibis camera. Set MATCH_FIRST to the path of before-low.json for the after capture with vegetation.cjs to reproduce the original position. The test records nativeEye and retains the native orientation and field of view. Both native first-person views are also in the evidence. See the CSV for per-view values.

| Original game → combined, third person | Draws | Triangles | Mean frame ms | GL ms | Sampled heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 74 → 96 | 313,688 → 322,142 | 456 → 507 | 451.1 → 504.1 | 64.4 → 69.1 |
| Medium | 108 → 114 | 666,954 → 663,458 | 1,595 → 1,744 | 1589.1 → 1741.5 | 68.9 → 84.4 |
| High | 334 → 348 | 2,750,185 → 2,712,717 | 3,546 → 3,922 | 3530.9 → 3901.8 | 79.3 → 102.8 |
| Ultra | 332 → 316 | 4,696,413 → 4,623,533 | 5,345 → 5,856 | 5341.5 → 5851.4 | 82.5 → 115.3 |

Each 960 × 600 viewport sample uses three synchronized draws after warm-up. In Ultra the revised scene submitted fewer triangles and draws but took 9.6% longer. The additional shader work and vegetation buffers need profiling on real hardware. These point-in-time heap readings include allocations since the last collection. They do not establish retained memory or a leak. The new dragon shares one skinned tail draw with its dorsal spines. Ducklings share mesh data within a brood. Settled wings skip redundant uploads. These changes are local to the animal rigs.

## Reproduce

Run these from the source branch with both historical revisions available locally. Keep staging and comparison roots separate. The lab uses esbuild and WebGL 2. It and the reference viewer remain development tools outside the published game.

```sh
python3 -B tools/twe/definitive.py
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline f617a74
node tests/through-wild-eyes-definitive/wildlife-field.mjs
node tests/through-wild-eyes-definitive/wildlife-joints.mjs
node tests/through-wild-eyes-definitive/wildlife-polish.mjs
git worktree add --detach ../audit-site 73e82d7
python3 -B tools/twe/visual-overhaul.py ../audit-site
git -C ../audit-site add through-wild-eyes-visual-overhaul tools/mobile-touch-targets.json tools/sync-mobile-touch.py
git -C ../audit-site diff --cached --exit-code 51fb258
python3 -B tests/through-wild-eyes-definitive/wildlife-webkit.py ../audit-site
```

Serve the complete site trees for `728203c` and `51fb258` on two loopback ports. Set CHROME_BINARY to the path of Chromium. Run the two builds serially without competing render jobs.

```sh
node tests/through-wild-eyes-definitive/wildlife-paired-perf.cjs http://127.0.0.1:8831 http://127.0.0.1:8842 /tmp/paired
```

See [the species pass](SPECIES-PASS.md) and [integration report](../VISUAL_OVERHAUL.md) for the rest of the suite. Keep the lab, tests and generated Definitive output out of the public diff. To roll back only this preview, restore its directory from the previous Pages revision into a fresh worktree and rerun the scope, worker and touch checks before publishing.

## Review by phase

| Phase | Current evidence | Open acceptance work |
| --- | --- | --- |
| 0 · Audit | Original model comparison, multi-view lab and adult field references | Video coverage for juvenile and background wildlife |
| 1 · Anatomy | Revised silhouettes and individual anatomical landmarks on all seven players | Close review of joints at extreme poses and the visible parts of younger animals |
| 2 · Surfaces | Authored atlas, procedural microdetail, feather layers, hairs and membranes | Check feather edges, thin surfaces and short fur in backlight on a physical display |
| 3 · Rigging | Weighted chains, articulated pivots, replay, pad and grip tests | Continuous deformation at the wing roots and reliable contact in tight forks |
| 4 · Locomotion | State transitions, stride and climb tests, paired motion clips | Check starts, stops, rapid turns and maximum speed with real frame pacing |
| 5 · Species detail | Seven adult comparisons against field material | Fine food handling and close contact between the bill or mouth and food |
| 6 · Behaviour | Independent timing, interruptible actions, brood following and begging | Longer observations of group timing and young animals |
| 7 · Interaction | Existing shared wind, lighting, grass and water tests plus new trunk contacts | Uneven bark, mixed branches and submerged movement |
| 8 · First person | Existing eye positions, comfort controls and sensory notes preserved | Comfort and peripheral visibility over extended play |
| 9 · Lab | Portable viewer, paired actions, lighting, LOD, material, joint, reference and export checks | Keep separate from public game assets |
| 10 · Performance | Four preset comparisons, startup samples and seven matched gameplay views | Sustained mobile and desktop rates, actual GPU load, process and graphics memory |
| 11 · Quality gates | Automated finite geometry, weight, viewport, transition, contact and regression tests | Final artistic review and physical testing for each species |
| 12 · Architecture | Reusable wildlife utilities and existing branch, terrain and wind interfaces | Recheck interfaces if the vegetation or movement owners change them |
| 13 · Integration | Combined preview tree, isolated save and worker update tests | Production release withheld pending separate acceptance |

## Assets and release decision

All new anatomy, procedural surfaces, animation and tests are project work. The existing WebP atlas and local Three.js bundle are reused. No external model, photograph, footage or music is added to the game or redistributed with these comparisons. The source links and licensing notes are in [the field review](FIELD-REVIEW.md), the [wildlife register](README.md), the [game manifest](../../../through-wild-eyes/docs/ASSET_MANIFEST.md) and the [park manifest](../../../parramatta-park-v3/docs/ASSET_MANIFEST.md).

Targets iPad mini 4; physical-device testing pending. Test Safari on iPadOS 15.8.x, Android Chrome and a capable desktop. Record cold and installed offline launches, multi-touch interruption, rotation, a 15-minute thermal run, frame pacing, process memory and GPU counters. The targets remain 30 FPS on supported mobile devices and 60 FPS on capable hardware. Visual approval also remains open for irregular branch contacts, extreme transitions, underwater movement, juvenile anatomy and distant wildlife. Keep production unchanged pending acceptance.

# Wildlife visibility and flying fox roosts

[Combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=cb7d047385b0eccfc59e99ef436ca841803257c7) · [Previous footing review](FOOTING.md) · [Species references](FIELD-REVIEW.md)

The branch `feature/wildlife-visibility` starts at `3fa1140f5a836024525d88726680bcf7e5f90142`. The previous Pages build was `5d890f3392` at `aacba8bf24c0902e60faa611258329179e51bfc9`. The revised source build is `e07a5a32c5`. Its separate combined preview is `c66fa52a50` at `cb7d047385b0eccfc59e99ef436ca841803257c7`. Only files in `through-wild-eyes-visual-overhaul/` change on the Pages branch.

## Why distant birds could flash back into view

A flock hid its models at the distance limit. The next scheduled animation could immediately show the model again when updating its first-person mask. That happened every fourth simulation step for distant cockatoos and every third for the other birds. A hidden possum or water dragon also continued doing pose work.

The flock now checks visibility and shadow distance on every step. The movement controller skips pose and joint blending for hidden NPCs while keeping their world position current. On re-entry between scheduled steps a bird gets one fresh pose without advancing its AI twice. Any blend from a transition while hidden is discarded. The 250, 220, 230 and 240 metre limits for cockatoos, ducks, ibises and kookaburras respectively, the 35 metre shadow limit, the player camera and the AI schedules are unchanged.

At each of seven starting cameras the test ran five settling steps and 48 measured steps. It inspected 14 NPCs per step. Of 4,704 decisions, 2,160 should have hidden the actor. This checks the model visibility flag before frustum culling. A flag error can be outside the frame, so the counts do not imply the same number of visible flashes or draw calls.

| NPC | Out of range | Incorrectly enabled before | After |
| --- | ---: | ---: | ---: |
| Sulphur-crested cockatoo | 96 | 24 | 0 |
| Pacific black duck | 192 | 64 | 0 |
| Australian white ibis | 432 | 144 | 0 |
| Laughing kookaburra | 528 | 176 | 0 |
| Common brushtail possum | 480 | 0 | 0 |
| Eastern water dragon | 432 | 0 | 0 |
| **Total** | **2,160** | **408** | **0** |

The pose counter includes the five settling steps. It fell from 1,463 calls on hidden actors to zero. A separate camera cut test for each bird checks a transition from ground to flight behind the distance limit, immediate re-entry, return of close shadows and the number of AI updates.

## Room for each sleeper

Daniel Vianna's [hanging flying foxes](https://commons.wikimedia.org/wiki/File:Hanging_flying_foxes.JPG) show clustered, individual inverted bodies suspended from different points. The reference informs the silhouette and clustering. The clearance distances below are game geometry choices. They are not biological estimates. No reference media, new models, textures, licences or network dependencies were added.

The old spacing check worked per site, so different sites could occupy the same piece of wood. Some exhausted sites placed a bat without finding support. The revised layout indexes the whole camp in one-metre horizontal cells, including the player hang points. It rejects positions closer than 20 cm horizontally when vertical separation is below 38 cm. It checks the underside at the centre and both foot offsets, caches branch samplers, and searches other grips when a spot is full. If every option fails, only the placed instances are drawn. It still consumes the same four seeded random numbers per candidate, keeping the departure stream consistent.

| Trees and requested count | Perch sites | Pairs under 19 cm, before → after | Unsupported midpoints, before → after | Closest revised pair | Revised count |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low, 160 | 394 | 5 → 0 | 5 → 0 | 22.85 cm | 160 |
| Detailed, 700 | 1,700 | 9 → 0 | 9 → 0 | 20.62 cm | 700 |
| Low, 700, stress test only | 394 | 218 → 0 | 169 → 0 | 21.27 cm | 700 |

The pair metric is straight-line distance between grips. The midpoint check samples the same connected branch and allows 1 mm of vertical error. An independent check measures the distance from each stored float32 instance origin to the closest actual bark triangle in the park. Every revised origin passed the 0.1 mm tolerance. This avoids failing a vertical ray that barely misses a triangle edge after rounding. The tests also reserve player hang points and verify the near and far counts sum to the original population. A sparse test branch has space for only two of six requested sleepers.

The measurements describe grip origins and minimum clearance. They cannot guarantee that every moving wing, claw or part of a neighbouring branch remains free of intersections in all poses. The inspection scenes use neutral light and the real bark geometry with a plain material and no foliage. The seven normal game views use matched cameras, a fixed clock and the same random seed.

## Performance

The placement-only Node benchmark alternated revisions, discarded two warmups and took 11 samples per build. The median for the 160-bat camp changed from 1.452 to 1.176 ms. The 700-bat camp changed from 16.095 to 13.140 ms. Layout runs during setup.

The local paired run used Chromium with ANGLE SwiftShader, Low, a 1024 × 768 tablet viewport and a 655 × 491 drawing buffer. Each of seven starts used 12 timed frames per build including synchronous pixel readback. Frame time is the median of the seven within-view medians. Other summary rows are medians of the per-view readings. These software timings cannot establish mobile FPS or GPU utilisation. The GPU process runs software rendering here. Its CPU time per wall second is expressed in CPU cores. The JavaScript heap excludes native and device memory.

| Metric | Previous → revised |
| --- | ---: |
| Frame time (ms) | 561.25 → 569.45 |
| GL timer per frame (ms) | 572.91 → 576.76 |
| GPU process CPU cores | 3.90 → 3.91 |
| Draw calls | 142 → 142 |
| Triangles | 322,798 → 322,798 |
| Heap (MiB) | 71.5 → 71.4 |
| Geometries | 232 → 220 |
| Textures | 40 → 40 |
| Startup marker, fresh context (ms) | 3,955 → 4,087 |
| Startup through pixel readback (ms) | 10,743 → 10,987 |
| Resource entries at readback | 117 → 117 |
| Transferred resource bytes at readback | 6,377,216 → 6,379,344 |

Pooling all 84 frame samples per build gives medians of 561.25 and 562.50 ms, with means of 648.93 and 635.11 ms. The highest sampled frame was 1,364.9 ms before and 1,304.0 ms after. A separate draw trace recorded identical player submissions, including draw counts and triangles for all seven species. The ibis and possum scenes submit fewer draws for other objects. The other five scenes have the same draw counts. Results vary by view, so this test does not establish a consistent frame-time improvement.

| Starting animal | Calls | Triangles | Frame time (ms) | Heap (MiB) |
| --- | ---: | ---: | ---: | ---: |
| Flying fox | 37 → 37 | 207,914 → 207,850 | 625.90 → 628.60 | 68.6 → 68.4 |
| Cockatoo | 142 → 142 | 322,798 → 322,798 | 952.40 → 900.80 | 68.1 → 69.1 |
| Duck | 92 → 92 | 298,141 → 298,205 | 414.90 → 436.50 | 70.2 → 70.2 |
| Ibis | 156 → 144 | 327,905 → 325,093 | 405.90 → 383.35 | 71.5 → 71.4 |
| Possum | 260 → 244 | 334,810 → 329,964 | 561.25 → 569.45 | 72.6 → 72.4 |
| Water dragon | 53 → 53 | 287,565 → 287,565 | 297.75 → 299.65 | 72.6 → 73.2 |
| Kookaburra | 150 → 150 | 362,297 → 362,297 | 1,261.60 → 1,194.25 | 73.6 → 74.3 |

Startup uses four fresh browser contexts per build on localhost with service workers blocked and the running order reversed between pairs. The synchronised reading includes the initial GPU wait. Results vary with the host and browser scheduling. This is a regression sample, too small to claim a sustained speedup.

## Verification and integration

Use the definitive test directory for `wildlife-grip.mjs` and `wildlife-visibility.cjs`. The first reads the real compressed tree meshes, terrain and instance transforms. Run the second with Playwright and `RONIN_URL` set to the origin serving the combined preview. It uses the browser so the duck can create its canvas texture. The seven-species playtest covers branch movement, takeoff, landing, ground movement and swimming. It uses deterministic setup for some transitions, including water entry. The standard gameplay suite covers 64 mode and species combinations, touch, release, camera control, social behaviour, the river journey and an iframe. The suites also exercise save import, cache isolation, upgrades from the prior service worker, warm offline reopening and the fallback renderer. The Lab compares 24 rigs with its original baseline. The separate release comparisons above use the immediately preceding preview.

For integration, bring the wildlife changes from `ambient.js`, `ducks.js`, `ibises.js`, `kookaburras.js`, `movement.js`, `perf.js` and `ronin-wildlife/roost.js` into the combined source. The shared points to check are the animation entry point, shadow policy, flock scheduling and the camp constructor. Retain any concurrent work there. No vegetation files, shared lighting, terrain, controls, save formats, worker policy or production paths are changed. Regenerate import and manifest stamps with the existing build tools after integration. Keep the preview namespace separate. Re-run the grip, visibility, game, mobile, update, offline and rendering checks before any production decision.

Chromium with SwiftShader and Linux WebKit 26.5 are software browser tests. WebKit exercised both tablet orientations, play, input release, menu scrolling and offline restore. Targets iPad mini 4; physical-device testing pending. Test cold launch, sustained frame time, heat, memory pressure, simultaneous touches, rotation, interrupted input, save recovery and offline launch on Safari 15.8.x and installed iOS and Android builds. The 30/60 FPS goals remain unverified on hardware. No production promotion or itch upload is included.

# Through Wild Eyes · Phase 18

Parramatta Park understorey, distant trees and camera movement

| Vegetation branch | Source revision | Private build |
| --- | --- | --- |
| Phase 17 baseline | [ce54df0](https://github.com/jktaruc/offline-games/commit/ce54df0373c53e5aee829b7f1025348b67740cf2) | `ffcea18de8` |
| Phase 18 renderer | [e0ec480794095d269c250b30da9455eae8e705ae](https://github.com/jktaruc/offline-games/commit/e0ec480794095d269c250b30da9455eae8e705ae) | `9c238ef991` |

Only the separate `feature/ronin-vegetation` worktree was used for development. The wildlife branch remains independent. This review does not deploy or merge either one.

![Three pairs from the same fern bed, at the roots and beside the fallen limb](Understorey-comparison.jpg)

## What changed

- The reference photos show overlapping fern arches and pools of light between dark leaves. New curved fronds fold over a higher central rib and catch light along the upper edges. Grass changes width and highlights across each clump, with darker roots and more curved tips. The root, angle and long axis persist through detail changes.
- Curled eucalyptus litter shows warmer edges, deeper folds and a stronger contact edge. The moss follows damp ridges around fallen wood. Existing bark samples also supply the fine lichen pattern. The shade under the ferns now blends into slightly warmer soil. Soft gaps in the canopy light separate successive layers.
- Distant crowns have a wider range of leans, shoulders and high points. Less blue haze separates them from the sky without adding another billboard, plant batch or render pass.
- The renderer reuses the current stand of roots, writes changed wood into pre-sized buffers and avoids rebuilding static visibility. The coarse terrain uses shorter blocks. The four presets keep the original placement, density limits, wind system and camera distances. Broad lighting variation comes from the terrain vertices. Clump colour and contact stay per pixel.
- The existing footprint, roads, river, tree positions and collision rules constrain the result. Open parkland remains open. The log and fronds show the clearest changes. The distant skyline shifts more subtly. Close to the soil, some leaves still look painted and individual grass cards can be recognised from above. The photographs were visual references only.

## Frame cost

Low spent 1.3% less time per frame in the held views, but its p95 rose from 244 to 251 ms. The dry verge was the largest outlier. Walking was slower in both orders (+1.4% and +7.5%). Its combined p95 fell from 226 to 220 ms. Flight results depended on the launch order (−6.2% and +2.6%). Medium had the clearest improvement in the held views. Ultra reversed direction between trials. These results leave Low walking and the irregular long frames open for follow-up before integration.

| Preset or view | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 192 | 192.6 → 190.1 | -1.3% | 193.0 → 188.0 | 244.0 → 251.0 | 5.19 → 5.26 | 99 |
| Medium | 56 | 737.8 → 706.6 | -4.2% | 736.5 → 699.5 | 1,001.0 → 977.0 | 1.36 → 1.42 | 40 |
| High | 16 | 2,029.8 → 1,975.1 | -2.7% | 2,005.0 → 1,912.5 | 2,527.0 → 2,493.0 | 0.49 → 0.51 | 11 |
| Ultra | 6 | 2,920.3 → 2,896.2 | -0.8% | 2,975.0 → 2,923.0 | 3,141.0 → 3,047.0 | 0.34 → 0.35 | 3 |
| Low · walk | 36 | 173.7 → 181.3 | +4.4% | 171.5 → 179.5 | 226.0 → 220.0 | 5.76 → 5.51 | 14 |
| Low · flight | 48 | 206.6 → 202.2 | -2.1% | 203.0 → 198.0 | 278.0 → 266.0 | 4.84 → 4.95 | 25 |

**Method.** Chromium 156 on Linux, WebGL 2 through SwiftShader, four virtual CPU cores. Each page ran the same ibis scene at 08:30 AEST on 10 April 2026 in a 960 × 600 CSS pixel viewport. Pixel ratio was 0.64 for Low and 1 for the other presets. The camera, sun, wildlife and render clock were held for stills. Every sample includes a single synchronous pixel readback. In each pair both pages warmed the same view and alternated draw order. The second trial swapped which page opened first and traversed the views in reverse. Ultra has only six pairs at one site. The walk and flight use moving cameras in both launch orders. All timed comparisons ran separately from the stress test.

The date matters because the game seeds resident wildlife at startup. A preliminary memory trial crossed midnight and produced different geometry counts. Those results were discarded. The test harness now pins the date before opening either page when reseeding is enabled. These changes are confined to the test harness.

The rows pool individual frames. p95 is the nearest-rank percentile. Equivalent FPS is 1,000 divided by the mean milliseconds, including readback. These software measurements cannot verify 30 or 60 FPS on a phone. Small differences are sensitive to scheduling, and the tail of a six-pair run is just its maximum. [All paired frame times](paired-frames.csv) include the launch order. [Individual poses and resource counts](grass-measurements.csv) include the original order and the Low repeat.

<details>
<summary>Breakdown by camera</summary>

| Preset or view | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · Dry verge | 32 | 214.8 → 217.1 | +1.0% | 212.0 → 209.0 | 249.0 → 308.0 | 4.65 → 4.61 | 18 |
| Low · Open slope | 32 | 162.0 → 158.7 | -2.0% | 161.0 → 156.0 | 201.0 → 188.0 | 6.17 → 6.30 | 16 |
| Low · Worn path | 32 | 207.0 → 205.4 | -0.8% | 204.0 → 200.5 | 268.0 → 268.0 | 4.83 → 4.87 | 16 |
| Low · Animal eye | 32 | 172.6 → 170.5 | -1.2% | 173.5 → 175.5 | 213.0 → 198.0 | 5.79 → 5.87 | 16 |
| Low · Chase | 32 | 199.0 → 200.9 | +1.0% | 195.5 → 203.0 | 243.0 → 248.0 | 5.03 → 4.98 | 13 |
| Low · At the roots | 32 | 200.4 → 188.2 | -6.1% | 196.5 → 187.0 | 311.0 → 228.0 | 4.99 → 5.31 | 20 |
| Medium · At the roots | 8 | 980.1 → 940.9 | -4.0% | 990.5 → 960.0 | 1,039.0 → 1,006.0 | 1.02 → 1.06 | 6 |
| Medium · Fern bed | 8 | 782.5 → 761.9 | -2.6% | 793.0 → 790.5 | 839.0 → 868.0 | 1.28 → 1.31 | 7 |
| Medium · Fallen limb | 8 | 576.8 → 541.0 | -6.2% | 578.0 → 524.0 | 684.0 → 713.0 | 1.73 → 1.85 | 6 |
| Medium · Dry verge | 8 | 768.9 → 701.2 | -8.8% | 760.0 → 706.5 | 878.0 → 797.0 | 1.30 → 1.43 | 6 |
| Medium · Worn path | 8 | 589.1 → 579.2 | -1.7% | 598.0 → 584.5 | 680.0 → 638.0 | 1.70 → 1.73 | 5 |
| Medium · Animal eye | 8 | 704.9 → 677.1 | -3.9% | 719.0 → 681.0 | 821.0 → 755.0 | 1.42 → 1.48 | 5 |
| Medium · Chase | 8 | 762.6 → 745.1 | -2.3% | 763.5 → 768.5 | 866.0 → 808.0 | 1.31 → 1.34 | 5 |
| High · Dry verge | 8 | 1,808.4 → 1,785.0 | -1.3% | 1,823.5 → 1,780.5 | 2,017.0 → 1,923.0 | 0.55 → 0.56 | 5 |
| High · At the roots | 8 | 2,251.2 → 2,165.1 | -3.8% | 2,296.5 → 2,193.0 | 2,527.0 → 2,493.0 | 0.44 → 0.46 | 6 |
| Ultra · Dry verge | 6 | 2,920.3 → 2,896.2 | -0.8% | 2,975.0 → 2,923.0 | 3,141.0 → 3,047.0 | 0.34 → 0.35 | 3 |

</details>

### Work submitted and startup

| Preset | Calls | Triangles | Textures | Geometries | Ready s | Reverse ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 111.2 → 111.2 | 241,309 → 240,112 | 33.5 → 33.5 | 156.3 → 156.3 | 5.57 → 10.26 | 9.86 → 4.98 |
| Medium | 152.1 → 152.1 | 396,491 → 395,686 | 47.6 → 47.6 | 201.7 → 201.7 | 6.54 → 5.43 | 11.17 → 5.89 |
| High | 286.5 → 286.5 | 1,266,457 → 1,262,089 | 53.5 → 53.5 | 155.0 → 155.0 | 6.04 → 10.23 | 5.36 → 6.12 |
| Ultra | 363.0 → 363.0 | 2,183,879 → 2,179,271 | 54.0 → 54.0 | 195.0 → 195.0 | 6.08 → 5.34 | 10.90 → 6.08 |

These are the means of the initial stills per preset. Texture and geometry figures are resource counts. The fixed-time test environment did not return performance.memory in the original timed stills. Those raw heap fields remain null. A later test-only fallback reads the DevTools heap outside the timer. Use the dedicated retained-memory measurements below for all four presets. The two ready columns report seconds from navigation to the frozen harness after startup. The initial order opened Phase 18 first and the reverse opened Phase 17 first. Both columns read Phase 17 → Phase 18. The first page often pays more renderer setup cost.

All 16 timed views kept the same plant counts, tree detail levels and draw calls. Terrain culling removed 384 to 4608 triangles per view. On the first 24 flight pairs, the difference was 1152 to 2048 triangles. The 18-step grass walk crossed 13 detail switches with no plant bases shifting and no disappear-and-return events. In a stationary 0.25-pixel offset test across 129,554 foreground pixels, the fraction with a luminance change above 24 levels rose from 0.48% to 0.58%. This includes normal high-contrast edges. Check the tips for shimmer on a physical screen. The extra five tree views below are visual checks captured during other tests. They are excluded from timing.

## Retained memory by preset

The [separate Chromium memory runs](profiles.csv) measured each build after the fourth lap. The first Low visit to the outer park loaded a texture and a geometry in both builds. Low, Medium and High therefore record a cold reading and warm the route once before the five measured endpoints. The Ultra trial kept the existing cold verge start. Compare across phases within each preset. A small change in the retained total can be normal runtime variation.

| Preset | JS MiB | Backing MiB | Combined MiB | Ground instance MiB | Texture count | Geometry count |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 19.26 → 19.18 | 45.25 → 45.32 | 64.52 → 64.50 | 0.12 → 0.12 | 29 | 96 |
| Medium | 21.67 → 21.35 | 54.91 → 55.11 | 76.58 → 76.46 | 1.00 → 1.00 | 39 | 131 |
| High | 23.44 → 22.84 | 64.83 → 65.18 | 88.27 → 88.02 | 0.40 → 0.40 | 53 | 154 |
| Ultra | 24.83 → 24.28 | 66.46 → 66.81 | 91.29 → 91.09 | 0.81 → 0.81 | 54 | 195 |

- Low · [Before](base-low-memory.json) · [After](final-low-memory.json)
- Medium · [Before](base-medium-memory.json) · [After](final-medium-memory.json)
- High · [Before](base-high-memory.json) · [After](final-high-memory.json)

### Ultra memory

| Ultra scene | JS before | JS after | Backing before | Backing after | Instances before | Instances after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Verge | 24.21 | 23.64 | 66.41 | 66.76 | 0.76 | 0.76 |
| Lap 1 | 24.54 | 24.02 | 66.46 | 66.81 | 0.81 | 0.81 |
| Lap 2 | 24.79 | 24.15 | 66.46 | 66.81 | 0.81 | 0.81 |
| Lap 3 | 24.80 | 24.26 | 66.46 | 66.81 | 0.81 | 0.81 |
| Lap 4 | 24.83 | 24.28 | 66.46 | 66.81 | 0.81 | 0.81 |

All figures are MiB after forced collection. JS and external backing storage come from Chromium's DevTools Runtime. The instance column measures the ground attributes inside backing storage. It must not be added again. The largest **observed** live JS readings before collection were 34.87 → 32.99 MiB from only five snapshots per build. The two retained categories together ended at 91.29 → 91.09 MiB. None of these measurements covers total browser or GPU memory.

Four laps included 52 updates with location jumps and camera turns. Each lap ended with an actual draw and readback at the verge. Both builds had identical batch counts and tile counts throughout. The five sampled endpoints also matched in their number of textures, geometries and instance bytes. [Before](base-ultra-memory.json) · [After](final-ultra-memory.json) · [All pre- and post-collection samples](ultra-memory.csv)

### Avoiding repeated work

In a synthetic 30-tree stand, 32 crossings of a five-metre boundary used to replace the same mesh 32 times, allocating 31,011,840 bytes of final geometry buffers in total. Phase 18 reused it every time. Where the tree set really changed, both versions rebuilt it 32 times and produced 28,743,456 bytes. The recorded buffer fingerprints agreed for all six poses. These totals measure cumulative geometry allocations. They exclude transient JavaScript objects and do not describe peak memory. [Before](base-allocations.json) · [After](final-allocations.json)

## Playtesting

![Live ibis route in two orientations and two camera modes, including takeoff](Live-walk.jpg)

In 609.5 seconds, adaptive Low rendered 1,501 frames across 20 legs at four starting points. Every leg included forward motion, turning and both first-person and chase views. No sample had a missing terrain, grass or distant tree batch, a bad camera matrix or a GL error. The smallest visible grass count was 55 and the largest tile cache was 20 of 25. The camera reported 0 recoveries.

With the camera returned to the same starting point, retained JS was 19.40 → 22.21 MiB and backing storage was 45.32 → 45.49 MiB. The game warms caches throughout play. This one ten-minute run cannot exclude longer-term growth. 133 frame gaps exceeded twice their own leg's median. The slowest gap was 3,361 ms. Several other software browsers shared the CPU during this stress test. Use the separate paired trials above to compare frame cost. The ten minutes measure elapsed time. The simulation limits the advance per frame, so game time ran more slowly.

[Ten-minute run](soak.json) · [Live movement and rotation](live.json) · [Seven-step camera route](ibis-route.json) · [Automated test record](automated-checks.txt)

All 11 automated groups passed. The mobile suite covered 57 playable entry points in portrait and landscape and nine warm offline reloads. The regression suite exercised the seven animals, river story, modes, interactions, tours, playback and captions, simulated simultaneous touches, gesture isolation, both orientations, saves and offline launches in 3D and 2D. Tests also checked the mobile input protection and the cross-origin iframe case. Desktop WebKitGTK ran the private package including offline reload. Static checks included the iOS 15 and Safari 15 syntax targets.

The vegetation checks covered 12368 ground contacts, 11207 slope checks and 59 detail transitions. One early Low grass profile left only 20 tip pixels above the coverage threshold. Lengthening its upper blades brought this to 33 with no clipped opaque pixels. The original cutout check passed. Grid tests included 120 camera rotations and aspect changes, 219,809 visible quad checks, unsupported geometry, disposal, re-entry and 16/32-bit root indices.

### Where the geometry count grew

During live play, whole-scene geometry rose from 215 at the end of the first leg to 410 at the end of the last leg. A separate controlled run alternated the same four starting locations and two cameras for six laps. Both builds produced identical counts at all 48 draws. The ground group held six resident geometries and released 29 replaced geometries per build. Total geometry reached 175 by the fourth draw and stayed there. During warm-up the 71 additional geometries consisted of four from the original park, 26 already present in the game scene and 41 first seen after startup. Twelve geometries in each snapshot lay outside direct draw attribution.

This controlled route advances 96 seconds of simulation over 48 draws. It cannot identify every resource first seen as the camera moves continuously, or explain the full growth in the live run. Repeat the longer test with draw tracking on the combined host. [Phase 17 draw tracking](resources-ffcea18de8.json) · [Phase 18 draw tracking](resources-9c238ef991.json)

## Integration and remaining device work

No shared lighting, world adapter, animal, camera, controls, loader, service worker, manifest or save schema changed. Keep this branch separate until the wildlife pass is ready. The [renderer guide](../../../js/ronin-vegetation/README.md) describes presets, local CC0 materials, the disposal contract and private builds.

1. For combined testing, retain the host's existing `woodland(W)` adapter. Keep the camera matrix update before vegetation submission, and draw each additional camera only after a matching visibility update. Static roots depend on immutable terrain and trees. Recreate the adapter after editing those inputs.
2. Resolve overlaps in `ground.js`, `visibility.js` or the vegetation shader hooks if another branch changed terrain submission or lighting. Recheck Three.js shader chunk names and any changes to depth or shadow materials. Any shared camera or feature initialization must preserve the update order. No animal-to-vegetation dependency was introduced. Defer foot contacts and branch grip integration.
3. Rebuild the combined manifest and cache stamps from the integrated source. Never copy the private fixture over production. Its isolated scope is `through-wild-eyes-vegetation/` and its save and cache prefix is `twe-vegetation-lab-`. GitHub Pages publishes the whole site from main, so there is no independent public preview.
4. Test on a physical iPad mini 4 with Safari 15.8.x, followed by a recent iPad or phone. Use the same views, then run at least ten minutes of Low movement, touch, launches, camera turns and landings. Check orientation changes, page backgrounding and resumption, offline relaunch, heat, memory pressure, WebGL context loss and frame-time tails. Repeat High and Ultra on capable hardware, including the new animal meshes. Check the 2D fallback if WebGL 2 fails. Neither the 30 FPS mobile goal nor the 60 FPS capable-device goal is verified here.

<details>
<summary>Reproduce the comparisons</summary>

Use the [private build instructions](../../../js/ronin-vegetation/README.md) with `--fixture` in each checkout. Serve the baseline on localhost port 8900 and the candidate on 8901. Run the candidate's tests from the candidate root with Playwright and Chromium available. Keep the automated test fixtures off public servers.

```sh
T=tests/through-wild-eyes-definitive
export SHOTS="$PWD/../phase18-proof"
export RONIN_URL=http://localhost:8901 BASELINE_URL=http://localhost:8900
export RESEED_RESIDENTS=1 PAIRED_STILLS=1
QUALITY=low SAMPLES=16 VIEWS="verge bank meadow first third floor" node "$T/vegetation.cjs" trial
QUALITY=medium SAMPLES=4 VIEWS="floor shade log verge meadow first third" node "$T/vegetation.cjs" trial
QUALITY=low WALK=1 node "$T/vegetation.cjs" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$T/vegetation.cjs" trial
QUALITY=high SAMPLES=4 VIEWS="verge floor" node "$T/vegetation.cjs" trial
QUALITY=ultra SAMPLES=3 VIEWS=verge node "$T/vegetation.cjs" trial
QUALITY=medium SAMPLES=1 VIEWS="canopy sprig ridge horizon highbank" node "$T/vegetation.cjs" treeline
unset PAIRED_STILLS
export RONIN_URL=http://localhost:8900 BASELINE_URL=http://localhost:8901
QUALITY=low SAMPLES=16 VIEWS="floor third first meadow bank verge" node "$T/vegetation.cjs" mirror
QUALITY=medium SAMPLES=4 VIEWS="third first meadow verge log shade floor" node "$T/vegetation.cjs" mirror
QUALITY=high SAMPLES=4 VIEWS="floor verge" node "$T/vegetation.cjs" mirror
QUALITY=ultra SAMPLES=3 VIEWS=verge node "$T/vegetation.cjs" mirror
QUALITY=low WALK=1 node "$T/vegetation.cjs" mirror
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$T/vegetation.cjs" mirror
unset BASELINE_URL
for q in low medium high ultra; do QUALITY=$q VEGETATION_MEMORY=1 node "$T/vegetation.cjs" base; done
node "$T/vegetation-resources.cjs"
export RONIN_URL=http://localhost:8901
for q in low medium high ultra; do QUALITY=$q VEGETATION_MEMORY=1 node "$T/vegetation.cjs" final; done
node "$T/vegetation-resources.cjs"
node "$T/vegetation-allocations.mjs"
node "$T/vegetation-grid.mjs"
node "$T/vegetation-checks.cjs"
node "$T/vegetation-live.cjs"
node "$T/vegetation-play.cjs"
node "$T/vegetation-soak.cjs"
```

The mirror files label the candidate `before` and the baseline `after` because their launch order is reversed. The tables and CSV restore chronological phase order.

- Low · [Phase 17](trial-low-before.json) · [Phase 18](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 17](trial-medium-before.json) · [Phase 18](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 17](trial-high-before.json) · [Phase 18](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 17](trial-ultra-before.json) · [Phase 18](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low repeat across all six views with raw keys reversed](mirror-low.json)
- Supplemental canopy views · [Phase 17](treeline-medium-before.json) · [Phase 18](treeline-medium-after.json)
- Low repeats · [Walk baseline](mirror-low-walk.json) · [Walk candidate](mirror-low-reference-walk.json) · [Flight](mirror-low-flight.json)
- [Medium repeat](mirror-medium.json) · [High repeat](mirror-high.json) · [Ultra repeat](mirror-ultra.json)

</details>

## Matched screenshots

Open either frame for the full resolution. Each still uses the same lens, position and lighting across both phases. Three selected pairs each illustrate the walk and flight.

| Preset and camera | Phase 17 | Phase 18 |
| --- | --- | --- |
| Low · Dry verge | [![Low · Dry verge · Before](trial-low-before-verge.jpg)](trial-low-before-verge.jpg) | [![Low · Dry verge · After](trial-low-after-verge.jpg)](trial-low-after-verge.jpg) |
| Low · Open slope | [![Low · Open slope · Before](trial-low-before-bank.jpg)](trial-low-before-bank.jpg) | [![Low · Open slope · After](trial-low-after-bank.jpg)](trial-low-after-bank.jpg) |
| Low · Worn path | [![Low · Worn path · Before](trial-low-before-meadow.jpg)](trial-low-before-meadow.jpg) | [![Low · Worn path · After](trial-low-after-meadow.jpg)](trial-low-after-meadow.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](trial-low-before-first.jpg)](trial-low-before-first.jpg) | [![Low · Animal eye · After](trial-low-after-first.jpg)](trial-low-after-first.jpg) |
| Low · Chase | [![Low · Chase · Before](trial-low-before-third.jpg)](trial-low-before-third.jpg) | [![Low · Chase · After](trial-low-after-third.jpg)](trial-low-after-third.jpg) |
| Low · At the roots | [![Low · At the roots · Before](trial-low-before-floor.jpg)](trial-low-before-floor.jpg) | [![Low · At the roots · After](trial-low-after-floor.jpg)](trial-low-after-floor.jpg) |
| Medium · At the roots | [![Medium · At the roots · Before](trial-medium-before-floor.jpg)](trial-medium-before-floor.jpg) | [![Medium · At the roots · After](trial-medium-after-floor.jpg)](trial-medium-after-floor.jpg) |
| Medium · Fern bed | [![Medium · Fern bed · Before](trial-medium-before-shade.jpg)](trial-medium-before-shade.jpg) | [![Medium · Fern bed · After](trial-medium-after-shade.jpg)](trial-medium-after-shade.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · Before](trial-medium-before-log.jpg)](trial-medium-before-log.jpg) | [![Medium · Fallen limb · After](trial-medium-after-log.jpg)](trial-medium-after-log.jpg) |
| Medium · Dry verge | [![Medium · Dry verge · Before](trial-medium-before-verge.jpg)](trial-medium-before-verge.jpg) | [![Medium · Dry verge · After](trial-medium-after-verge.jpg)](trial-medium-after-verge.jpg) |
| Medium · Worn path | [![Medium · Worn path · Before](trial-medium-before-meadow.jpg)](trial-medium-before-meadow.jpg) | [![Medium · Worn path · After](trial-medium-after-meadow.jpg)](trial-medium-after-meadow.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](trial-medium-before-first.jpg)](trial-medium-before-first.jpg) | [![Medium · Animal eye · After](trial-medium-after-first.jpg)](trial-medium-after-first.jpg) |
| Medium · Chase | [![Medium · Chase · Before](trial-medium-before-third.jpg)](trial-medium-before-third.jpg) | [![Medium · Chase · After](trial-medium-after-third.jpg)](trial-medium-after-third.jpg) |
| High · Dry verge | [![High · Dry verge · Before](trial-high-before-verge.jpg)](trial-high-before-verge.jpg) | [![High · Dry verge · After](trial-high-after-verge.jpg)](trial-high-after-verge.jpg) |
| High · At the roots | [![High · At the roots · Before](trial-high-before-floor.jpg)](trial-high-before-floor.jpg) | [![High · At the roots · After](trial-high-after-floor.jpg)](trial-high-after-floor.jpg) |
| Ultra · Dry verge | [![Ultra · Dry verge · Before](trial-ultra-before-verge.jpg)](trial-ultra-before-verge.jpg) | [![Ultra · Dry verge · After](trial-ultra-after-verge.jpg)](trial-ultra-after-verge.jpg) |
| Low · flight 1 | [![Low · flight 1 · Before](trial-low-flight-before-12.jpg)](trial-low-flight-before-12.jpg) | [![Low · flight 1 · After](trial-low-flight-after-12.jpg)](trial-low-flight-after-12.jpg) |
| Low · flight 7 | [![Low · flight 7 · Before](trial-low-flight-before-18.jpg)](trial-low-flight-before-18.jpg) | [![Low · flight 7 · After](trial-low-flight-after-18.jpg)](trial-low-flight-after-18.jpg) |
| Low · flight 12 | [![Low · flight 12 · Before](trial-low-flight-before-23.jpg)](trial-low-flight-before-23.jpg) | [![Low · flight 12 · After](trial-low-flight-after-23.jpg)](trial-low-flight-after-23.jpg) |
| Low · walk 1 | [![Low · walk 1 · Before](trial-low-reference-walk-0.jpg)](trial-low-reference-walk-0.jpg) | [![Low · walk 1 · After](trial-low-walk-0.jpg)](trial-low-walk-0.jpg) |
| Low · walk 9 | [![Low · walk 9 · Before](trial-low-reference-walk-8.jpg)](trial-low-reference-walk-8.jpg) | [![Low · walk 9 · After](trial-low-walk-8.jpg)](trial-low-walk-8.jpg) |
| Low · walk 18 | [![Low · walk 18 · Before](trial-low-reference-walk-17.jpg)](trial-low-reference-walk-17.jpg) | [![Low · walk 18 · After](trial-low-walk-17.jpg)](trial-low-walk-17.jpg) |
| Medium · Looking up | [![Medium · Looking up · Before](treeline-medium-before-canopy.jpg)](treeline-medium-before-canopy.jpg) | [![Medium · Looking up · After](treeline-medium-after-canopy.jpg)](treeline-medium-after-canopy.jpg) |
| Medium · Branch height | [![Medium · Branch height · Before](treeline-medium-before-sprig.jpg)](treeline-medium-before-sprig.jpg) | [![Medium · Branch height · After](treeline-medium-after-sprig.jpg)](treeline-medium-after-sprig.jpg) |
| Medium · Far bank | [![Medium · Far bank · Before](treeline-medium-before-ridge.jpg)](treeline-medium-before-ridge.jpg) | [![Medium · Far bank · After](treeline-medium-after-ridge.jpg)](treeline-medium-after-ridge.jpg) |
| Medium · Distant trees | [![Medium · Distant trees · Before](treeline-medium-before-horizon.jpg)](treeline-medium-before-horizon.jpg) | [![Medium · Distant trees · After](treeline-medium-after-horizon.jpg)](treeline-medium-after-horizon.jpg) |
| Medium · Above the river | [![Medium · Above the river · Before](treeline-medium-before-highbank.jpg)](treeline-medium-before-highbank.jpg) | [![Medium · Above the river · After](treeline-medium-after-highbank.jpg)](treeline-medium-after-highbank.jpg) |

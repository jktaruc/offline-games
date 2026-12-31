# Phase 14 · Light through the gums

Phase 13 at [fc3f001](https://github.com/jktaruc/offline-games/commit/fc3f00145a2178c8136ef477dfb96afbd0c75fc9) is the [baseline](../sprays/README.md). The matched builds are `0132ac9288` and `e0e32466ba` on `feature/ronin-vegetation`. Only the isolated vegetation fixture was tested. The production games and the parallel wildlife preview remain independent.

## Visual review

- **Fern bed and chase camera.** Look at the sunlit fronds on the left, then the shaded grass behind the bird. Grass tips respond to the same openings as the ground and the ferns. The soft edges come from the existing tile of gaps, projected in world space. The tile repeats. It approximates filtered light through the canopy.
- **Fallen limb.** Pale lichen interrupts the continuous green moss. Diffuse light picks out upward-facing ridges of the wood, leaving the sides darker. The bark channels already supply the variation in the lichen. At this distance, faceted fungi and the angular leaf litter still show the limits of the scene.
- **Across the river.** The trunk position anchors the distance tint for both full trees and the distant atlas. It changes with daylight and sun angle. Compare the receding silhouettes with the nearby paperbarks and the 22:00 control. Distant trees still turn to face the viewer. Thin sheets of leaves can be seen edge-on.
- **Scope.** The park layout, tree sites, wildlife exposure, camera and atmospheric fog are unchanged. The [module guide](../../../js/ronin-vegetation/README.md) covers presets and sources. No new external assets were introduced.

The table samples the same rectangles in the unedited JPEG captures. The values are the 10th, 50th and 90th percentile of 8-bit display luma, rounded from 0.2126 R + 0.7152 G + 0.0722 B. They describe the change in shadow and highlight levels within each crop. They do not measure physical illumination or artistic quality.

| Region | Left, top, width, height in pixels | Phase 13 | Phase 14 |
| --- | --- | --- | --- |
| Ferns · Medium shade | 0, 337, 610, 145 | 31 / 66 / 128 | 27 / 60 / 133 |
| Wood · Medium log | 70, 170, 780, 164 | 18 / 44 / 105 | 11 / 41 / 91 |
| Opposite bank · Medium grove | 545, 209, 319, 97 | 41 / 79 / 191 | 42 / 77 / 191 |
| Sky · Medium sun | 0, 0, 155, 83 | 158 / 162 / 181 | 158 / 162 / 181 |
| Night · Night horizon | 0, 0, 614, 384 | 21 / 34 / 67 | 21 / 33 / 64 |

## Frame cost

Measurements use local Chromium WebGL 2 with SwiftShader. The camera, ibis, resident seeds, preset, field of view and time were held fixed across each pair. The viewport was 960 × 600 CSS pixels at a 0.64 pixel ratio on Low and 1 elsewhere. The morning clock was set to 08:30 on 10 April in Sydney. The last two sets of stills use 17:00 and 22:00. The harness warmed each still before alternating which build rendered first. A synchronous one-pixel readback is timed. JPEG encoding is excluded.

| Preset and scene | Pairs | Mean ms | Change | Median ms | Slowest ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 6 views | 60 | 258.0 → 255.9 | -0.8% | 243.8 → 248.8 | 437.3 → 413.6 | 29 |
| Medium · 13 views | 39 | 857.2 → 821.2 | -4.2% | 879.2 → 805.5 | 1,238.1 → 1,196.0 | 29 |
| High · 2 views | 2 | 2,420.3 → 2,456.4 | +1.5% | 2,420.3 → 2,456.4 | 2,951.8 → 2,708.8 | 1 |
| Ultra · 1 view | 1 | 6,190.7 → 6,182.4 | -0.1% | 6,190.7 → 6,182.4 | 6,190.7 → 6,182.4 | 1 |
| Medium 17:00 · 3 views | 3 | 1,232.8 → 1,241.6 | +0.7% | 1,347.9 → 1,281.2 | 1,483.6 → 1,517.9 | 1 |
| Low 22:00 · 2 views | 2 | 234.4 → 398.2 | +69.9% | 234.4 → 398.2 | 274.6 → 464.9 | 0 |
| Low · four laps | 48 | 270.5 → 266.5 | -1.5% | 267.9 → 259.3 | 504.7 → 397.0 | 26 |
| Low · walk | 18 | 214.2 → 215.7 | +0.7% | 200.7 → 203.4 | 349.7 → 356.0 | 11 |
| Low repeat · Across the river | 32 | 227.9 → 237.7 | +4.3% | 220.2 → 226.9 | 294.0 → 375.4 | 14 |
| Medium repeat · Chase | 12 | 924.5 → 898.4 | -2.8% | 911.4 → 897.0 | 1,125.2 → 1,059.7 | 8 |
| Low additional · Animal eye | 24 | 196.2 → 213.3 | +8.7% | 194.1 → 199.8 | 249.2 → 349.4 | 11 |
| Low additional · Across the river | 24 | 211.7 → 215.7 | +1.9% | 207.4 → 212.8 | 316.9 → 253.8 | 7 |
| Medium additional · Fallen limb | 14 | 671.7 → 645.4 | -3.9% | 661.6 → 642.8 | 835.3 → 748.5 | 9 |
| Low combined · Across the river | 66 | 224.1 → 234.2 | +4.5% | 214.6 → 223.8 | 316.9 → 400.5 | 25 |
| Low combined · Animal eye | 34 | 199.9 → 212.7 | +6.4% | 194.2 → 202.4 | 302.9 → 349.4 | 13 |
| Medium combined · Chase | 15 | 918.5 → 887.6 | -3.4% | 910.5 → 896.5 | 1,125.2 → 1,059.7 | 10 |
| Medium combined · Fallen limb | 17 | 671.2 → 667.3 | -0.6% | 664.9 → 661.1 | 835.3 → 817.4 | 10 |
| Low 22:00 repeat · Paperbarks | 20 | 282.5 → 303.6 | +7.4% | 280.6 → 282.0 | 336.9 → 446.0 | 8 |
| Low 22:00 repeat · Across the river | 20 | 203.1 → 214.7 | +5.7% | 198.7 → 209.7 | 269.5 → 308.1 | 10 |
| Low 22:00 repeat · both views | 40 | 242.8 → 259.1 | +6.7% | 234.4 → 256.5 | 336.9 → 446.0 | 18 |
| Low reversed 08:30 · Animal eye | 32 | 199.8 → 199.6 | -0.1% | 193.0 → 195.4 | 301.5 → 248.8 | 15 |
| Low reversed 08:30 · Across the river | 32 | 220.8 → 213.3 | -3.4% | 214.6 → 209.8 | 286.9 → 311.0 | 21 |
| Low reversed 22:00 · Paperbarks | 20 | 286.7 → 270.5 | -5.7% | 276.2 → 269.1 | 402.1 → 385.1 | 14 |
| Low reversed 22:00 · Across the river | 20 | 211.4 → 212.6 | +0.6% | 203.8 → 201.9 | 269.7 → 281.1 | 9 |

Negative changes mean lower frame time. The initial Low run has ten pairs per view and Medium has three. High, Ultra, late afternoon and night have just one pair at each pose. Those four initial sets are visual checks. The Low flight is four laps of twelve views with tree updates. The walk is one sequence per build over eighteen camera positions at 85 cm, with the foreground batches changing along the route. Combined rows pool each named morning pose across its initial and follow-up runs with Phase 14 launched first. They reuse the same data and do not contribute additional samples.

The primary morning run averaged 0.8% less time across Low and 4.2% less across Medium. The Low median rose 5 ms. The four Low flight laps averaged 1.5% less and the ground walk averaged 0.7% more. Draw calls, triangle counts, live geometry counts and texture counts matched at every one of the 27 fixed camera pairs. All four counts also matched on the 48 timed flight pairs.

The initial Low horizon was 10.6% slower and the next 32 pairs were 4.3% slower. The Medium chase view improved 5.6% in the first sample and 2.8% in the next twelve pairs. The initial three Medium log pairs were 15.1% slower. The additional 14 log pairs improved 3.9%, bringing the 17-pair mean to 0.6% faster. The two individual night frames rose 69.9% on average. With 20 more pairs at each night view the increase fell to 6.7%.

### Launch order sensitivity on Low

The earlier trials always launched the new build first. The reversed trials launched Phase 13 first and still alternated draw order. The raw reversed JSON files therefore store Phase 14 under `before` and Phase 13 under `after`. The report and CSV always show Phase 13 followed by Phase 14. For the estimates below, each launch order has equal weight. Morning uses all the timed samples for each order. Night uses the two 20-pair trials per view, excluding the individual screenshot draws. These small differences depend on the launch order. They leave a possible Low cost in the first-person view and night scene.

| Low view | Pairs by order | Mean ms with equal order weights | Change |
| --- | ---: | ---: | ---: |
| 08:30 horizon | 66 + 32 | 222.4 → 223.7 | +0.6% |
| 08:30 animal eye | 34 + 32 | 199.9 → 206.1 | +3.1% |
| 22:00 grove | 20 + 20 | 284.6 → 287.0 | +0.8% |
| 22:00 horizon | 20 + 20 | 207.3 → 213.7 | +3.1% |

## Resources

| Preset | Calls | Triangles | Textures | Geometries | JS heap MiB | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 99.3 → 99.3 | 251,678 → 251,678 | 35.2 → 35.2 | 191.8 → 191.8 | 70.3 → 68.2 | 6.49 → 7.35 |
| Medium | 132.5 → 132.5 | 407,734 → 407,734 | 52.3 → 52.3 | 299.8 → 299.8 | 86.1 → 82.1 | 6.39 → 7.89 |
| High | 193.5 → 193.5 | 1,298,360 → 1,298,360 | 52.0 → 52.0 | 115.0 → 115.0 | 102.7 → 95.3 | 7.14 → 12.15 |
| Ultra | 496.0 → 496.0 | 3,604,613 → 3,604,613 | 61.0 → 61.0 | 243.0 → 243.0 | 126.0 → 102.6 | 6.66 → 6.13 |
| Medium 17:00 | 204.7 → 204.7 | 464,334 → 464,334 | 48.0 → 48.0 | 286.0 → 286.0 | 90.9 → 80.7 | 6.88 → 12.16 |
| Low 22:00 | 123.5 → 123.5 | 258,210 → 258,210 | 31.5 → 31.5 | 136.5 → 136.5 | 71.7 → 70.5 | 5.70 → 5.99 |

Each row averages across views. Three.js reports live texture and geometry counts. Heap covers JavaScript and excludes GPU allocations. The grass shader binds the existing canopy texture for one vertex lookup. It reuses the existing mip chain. No additional texture or render target is allocated. On Low and Medium, bark detail stops above the relief band, and mobile leaf cutouts discard empty pixels before colour conversion. The filtered colour can differ on thin edges from High and Ultra.

## Startup

The main trials opened Phase 14 first in each Chromium process. The table combines those results with separate cold browser launches in reverse order. Times include navigation and setup to the held scene. One observation per position is insufficient to establish a startup trend.

| Preset | Phase 13 as first tab | Phase 13 as second | Phase 14 as first | Phase 14 as second |
| --- | ---: | ---: | ---: | ---: |
| [Low](launch-low.json) | 5.23 s | 6.49 s | 7.35 s | 6.15 s |
| [Medium](launch-medium.json) | 11.81 s | 6.39 s | 7.89 s | 6.59 s |

## Automated checks

- Chromium compiled the lighting hooks and tested the shared grass and fern texture, shader cutout ordering, daylight, storm attenuation and night shutdown. The seeded field, plant exclusion, atlas bounds, shader fallback, terrain and cleanup tests passed. The grid test checked 219,809 visible quads during 120 camera changes.
- Across 12,368 plant contacts at eight sites the maximum height error was 1.401 cm. Repeat visits held at 189 geometries and 40 textures, then fell to 166 and 25 after disposal. Both walks counted 17 detail transitions, zero base shifts and zero disappearing and returning clumps. A quarter-pixel camera shift moved the mean absolute luma difference from 1.63 to 1.58 over 129,554 pixels. This check includes ordinary edges.
- The game harness exercised 64 mode and animal combinations, including swimming, climbing, pouncing, takeoff and social behaviour. It completed the flying-fox river journey, seven guided days, playback controls, film entry and caption placement at six viewport sizes. Separate Chromium profiles reopened both 3D and the labelled 2D fallback offline. The cache was `twe-vegetation-lab-e0e32466ba-input2`. Save import, isolation and malformed data checks passed.
- The archive contains 169 files. The check matched all 14 renderer files and the adapter to the source, including the local baked atlas and versioned imports. Static checks passed for the iOS 15 and Safari 15 syntax targets. The review gallery loaded all 48 pairs and exercised the divider, keyboard and zoom at 390 px and 1190 px widths.
- The original, beta, V3 and private Definitive builds launched from the local fixture. The mobile suite loaded all 57 protected pages in two orientations, exercised nine warm offline reloads, and checked rapid taps, multitouch, app pinch, rotation reset and editable menus in a top-level page and a cross-origin iframe.
- Linux WebKitGTK ran the unpacked archive under a virtual display. Synthetic contacts steered and launched the flying fox at 1024 × 768. Rotation to 768 × 1024 released the controls. The test scrolled the menu, finished a guided day and saved the subtitle choice. With the server refusing new requests it reopened Low with the worker, the new build stamp, the 960 px atlas and the saved choice.


Targets iPad mini 4. Physical-device testing pending. Before integration approval, check iPadOS 15.8.x Safari under sustained play, including both orientations, several passes through the river trees, touch release on rotation, thermal behaviour, memory pressure and offline restart. Recheck the 30 and 60 FPS targets on real devices. Linux software-rendered frame times cannot establish either target.

## Integration notes

1. Keep the five renderer files with the updated adapter and pass the existing ground light as the optional fourth argument of `grassLayers`. Keep the shared light update before drawing, and retain the cleanup of the existing ground, tree and local scatter resources. No change to the worker, gameplay, saves, mobile input, global lights or shared renderer is required for this phase.
2. The [parallel preview at 8457769](https://github.com/jktaruc/offline-games/tree/8457769a9f76a880f84c29f714144d9484bb34c3/through-wild-eyes-visual-overhaul/js) has a separate `woodland.js` and copies of `foliage.js`, `grass.js`, `ground.js` and `understorey.js`. Its adapter passes materials to `groundLight` and receives a cleanup function. This branch passes meshes and receives an object including `light` and `dispose`. Resolve the signatures by hand in the combined branch. Preserve the other adapter's `habitatContact(W)`, `follow`, directional wind, animal bending, animal shadow and grip protections. Its grass and tree shaders use `rvContact` as a vector. This ground shader uses the same name for a texture in a different program. Keep these bindings separate.
3. Rebuild the destination manifest and stamped imports once using the destination build tools. Keep the appropriate cache, scope and save keys for that build. Repeat the moving cameras, perching, wind, mobile and memory checks with both upgrades. GitHub Pages uses main and offers no feature-branch deployment in the current workflow. This review stops on the feature branch.

## Reproduce the comparison

Make an isolated fixture from each commit with `python3 tests/through-wild-eyes-definitive/vegetation-preview.py --fixture`. Serve their output directories from two private localhost ports. Run the same driver against both servers. These commands assume the reference server on 8850 and the new server on 8851. Run measurements without competing browser tests.

```sh
export BASELINE_URL=http://localhost:8850 RONIN_URL=http://localhost:8851
export RESEED_RESIDENTS=1 SHOTS=/tmp/sunbreak-captures
mkdir -p "$SHOTS"
driver=tests/through-wild-eyes-definitive/vegetation.cjs
PAIRED_STILLS=1 QUALITY=low SAMPLES=10 VIEWS="horizon sprig grove first third highbank" node "$driver" trial
PAIRED_STILLS=1 QUALITY=medium SAMPLES=3 VIEWS="log shade grove third horizon ground first sprig fork aerial sun canopy highbank" node "$driver" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=4 node "$driver" trial
QUALITY=low WALK=1 node "$driver" trial
PAIRED_STILLS=1 QUALITY=high SAMPLES=1 VIEWS="sprig aerial" node "$driver" trial
PAIRED_STILLS=1 QUALITY=ultra SAMPLES=1 VIEWS=sun node "$driver" trial
PAIRED_STILLS=1 QUALITY=medium SOLAR_HOUR=17 VIEWS="grove shade highbank" SAMPLES=1 node "$driver" amber
PAIRED_STILLS=1 QUALITY=low SOLAR_HOUR=22 VIEWS="horizon grove" SAMPLES=1 node "$driver" night
QUALITY=low SAMPLES=32 VIEWS=horizon node "$driver" repeat
QUALITY=medium SAMPLES=12 VIEWS=third node "$driver" repeat
QUALITY=low REVERSE_BOOT=1 node "$driver" launch
QUALITY=medium REVERSE_BOOT=1 node "$driver" launch
QUALITY=medium VIEWS=log SAMPLES=14 node "$driver" detail
QUALITY=low VIEWS="first horizon" SAMPLES=24 node "$driver" detail
QUALITY=low SOLAR_HOUR=22 VIEWS="grove horizon" SAMPLES=20 node "$driver" moon
export BASELINE_URL=http://localhost:8851 RONIN_URL=http://localhost:8850
QUALITY=low VIEWS="first horizon" SAMPLES=32 node "$driver" swapped
QUALITY=low SOLAR_HOUR=22 VIEWS="grove horizon" SAMPLES=20 node "$driver" swapped-night
```

## Measurements and matched images

- Low · [Phase 13](trial-low-before.json) · [Phase 14](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 13](trial-medium-before.json) · [Phase 14](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 13](trial-high-before.json) · [Phase 14](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 13](trial-ultra-before.json) · [Phase 14](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Medium 17:00 · [Phase 13](amber-medium-before.json) · [Phase 14](amber-medium-after.json) · [Pairs](amber-medium.json)
- Low 22:00 · [Phase 13](night-low-before.json) · [Phase 14](night-low-after.json) · [Pairs](night-low.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low repeat](repeat-low.json)
- [Medium repeat](repeat-medium.json)
- [Low additional trial](detail-low.json)
- [Medium additional trial](detail-medium.json)
- [Low 22:00 repeat](moon-low.json)
- [Low 08:30 reversed launch order, raw keys reversed](swapped-low.json)
- [Low 22:00 reversed launch order, raw keys reversed](swapped-night-low.json)

| Preset and camera | Phase 13 | Phase 14 |
| --- | --- | --- |
| Low · Across the river | [![Low · Across the river · Before](trial-low-before-horizon.jpg)](trial-low-before-horizon.jpg) | [![Low · Across the river · After](trial-low-after-horizon.jpg)](trial-low-after-horizon.jpg) |
| Low · Gum shoots | [![Low · Gum shoots · Before](trial-low-before-sprig.jpg)](trial-low-before-sprig.jpg) | [![Low · Gum shoots · After](trial-low-after-sprig.jpg)](trial-low-after-sprig.jpg) |
| Low · Paperbarks | [![Low · Paperbarks · Before](trial-low-before-grove.jpg)](trial-low-before-grove.jpg) | [![Low · Paperbarks · After](trial-low-after-grove.jpg)](trial-low-after-grove.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](trial-low-before-first.jpg)](trial-low-before-first.jpg) | [![Low · Animal eye · After](trial-low-after-first.jpg)](trial-low-after-first.jpg) |
| Low · Chase | [![Low · Chase · Before](trial-low-before-third.jpg)](trial-low-before-third.jpg) | [![Low · Chase · After](trial-low-after-third.jpg)](trial-low-after-third.jpg) |
| Low · River corridor | [![Low · River corridor · Before](trial-low-before-highbank.jpg)](trial-low-before-highbank.jpg) | [![Low · River corridor · After](trial-low-after-highbank.jpg)](trial-low-after-highbank.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · Before](trial-medium-before-log.jpg)](trial-medium-before-log.jpg) | [![Medium · Fallen limb · After](trial-medium-after-log.jpg)](trial-medium-after-log.jpg) |
| Medium · Fern bed | [![Medium · Fern bed · Before](trial-medium-before-shade.jpg)](trial-medium-before-shade.jpg) | [![Medium · Fern bed · After](trial-medium-after-shade.jpg)](trial-medium-after-shade.jpg) |
| Medium · Paperbarks | [![Medium · Paperbarks · Before](trial-medium-before-grove.jpg)](trial-medium-before-grove.jpg) | [![Medium · Paperbarks · After](trial-medium-after-grove.jpg)](trial-medium-after-grove.jpg) |
| Medium · Chase | [![Medium · Chase · Before](trial-medium-before-third.jpg)](trial-medium-before-third.jpg) | [![Medium · Chase · After](trial-medium-after-third.jpg)](trial-medium-after-third.jpg) |
| Medium · Across the river | [![Medium · Across the river · Before](trial-medium-before-horizon.jpg)](trial-medium-before-horizon.jpg) | [![Medium · Across the river · After](trial-medium-after-horizon.jpg)](trial-medium-after-horizon.jpg) |
| Medium · At the roots | [![Medium · At the roots · Before](trial-medium-before-ground.jpg)](trial-medium-before-ground.jpg) | [![Medium · At the roots · After](trial-medium-after-ground.jpg)](trial-medium-after-ground.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](trial-medium-before-first.jpg)](trial-medium-before-first.jpg) | [![Medium · Animal eye · After](trial-medium-after-first.jpg)](trial-medium-after-first.jpg) |
| Medium · Gum shoots | [![Medium · Gum shoots · Before](trial-medium-before-sprig.jpg)](trial-medium-before-sprig.jpg) | [![Medium · Gum shoots · After](trial-medium-after-sprig.jpg)](trial-medium-after-sprig.jpg) |
| Medium · Under a fork | [![Medium · Under a fork · Before](trial-medium-before-fork.jpg)](trial-medium-before-fork.jpg) | [![Medium · Under a fork · After](trial-medium-after-fork.jpg)](trial-medium-after-fork.jpg) |
| Medium · From above | [![Medium · From above · Before](trial-medium-before-aerial.jpg)](trial-medium-before-aerial.jpg) | [![Medium · From above · After](trial-medium-after-aerial.jpg)](trial-medium-after-aerial.jpg) |
| Medium · Sunlit gum | [![Medium · Sunlit gum · Before](trial-medium-before-sun.jpg)](trial-medium-before-sun.jpg) | [![Medium · Sunlit gum · After](trial-medium-after-sun.jpg)](trial-medium-after-sun.jpg) |
| Medium · Looking up | [![Medium · Looking up · Before](trial-medium-before-canopy.jpg)](trial-medium-before-canopy.jpg) | [![Medium · Looking up · After](trial-medium-after-canopy.jpg)](trial-medium-after-canopy.jpg) |
| Medium · River corridor | [![Medium · River corridor · Before](trial-medium-before-highbank.jpg)](trial-medium-before-highbank.jpg) | [![Medium · River corridor · After](trial-medium-after-highbank.jpg)](trial-medium-after-highbank.jpg) |
| High · Gum shoots | [![High · Gum shoots · Before](trial-high-before-sprig.jpg)](trial-high-before-sprig.jpg) | [![High · Gum shoots · After](trial-high-after-sprig.jpg)](trial-high-after-sprig.jpg) |
| High · From above | [![High · From above · Before](trial-high-before-aerial.jpg)](trial-high-before-aerial.jpg) | [![High · From above · After](trial-high-after-aerial.jpg)](trial-high-after-aerial.jpg) |
| Ultra · Sunlit gum | [![Ultra · Sunlit gum · Before](trial-ultra-before-sun.jpg)](trial-ultra-before-sun.jpg) | [![Ultra · Sunlit gum · After](trial-ultra-after-sun.jpg)](trial-ultra-after-sun.jpg) |
| Medium 17:00 · Paperbarks | [![Medium 17:00 · Paperbarks · Before](amber-medium-before-grove.jpg)](amber-medium-before-grove.jpg) | [![Medium 17:00 · Paperbarks · After](amber-medium-after-grove.jpg)](amber-medium-after-grove.jpg) |
| Medium 17:00 · Fern bed | [![Medium 17:00 · Fern bed · Before](amber-medium-before-shade.jpg)](amber-medium-before-shade.jpg) | [![Medium 17:00 · Fern bed · After](amber-medium-after-shade.jpg)](amber-medium-after-shade.jpg) |
| Medium 17:00 · River corridor | [![Medium 17:00 · River corridor · Before](amber-medium-before-highbank.jpg)](amber-medium-before-highbank.jpg) | [![Medium 17:00 · River corridor · After](amber-medium-after-highbank.jpg)](amber-medium-after-highbank.jpg) |
| Low 22:00 · Across the river | [![Low 22:00 · Across the river · Before](night-low-before-horizon.jpg)](night-low-before-horizon.jpg) | [![Low 22:00 · Across the river · After](night-low-after-horizon.jpg)](night-low-after-horizon.jpg) |
| Low 22:00 · Paperbarks | [![Low 22:00 · Paperbarks · Before](night-low-before-grove.jpg)](night-low-before-grove.jpg) | [![Low 22:00 · Paperbarks · After](night-low-after-grove.jpg)](night-low-after-grove.jpg) |
| Low · flight 1 | [![Low · flight 1 · Before](trial-low-flight-before-36.jpg)](trial-low-flight-before-36.jpg) | [![Low · flight 1 · After](trial-low-flight-after-36.jpg)](trial-low-flight-after-36.jpg) |
| Low · flight 7 | [![Low · flight 7 · Before](trial-low-flight-before-42.jpg)](trial-low-flight-before-42.jpg) | [![Low · flight 7 · After](trial-low-flight-after-42.jpg)](trial-low-flight-after-42.jpg) |
| Low · flight 12 | [![Low · flight 12 · Before](trial-low-flight-before-47.jpg)](trial-low-flight-before-47.jpg) | [![Low · flight 12 · After](trial-low-flight-after-47.jpg)](trial-low-flight-after-47.jpg) |
| Low · walk 1 | [![Low · walk 1 · Before](trial-low-reference-walk-0.jpg)](trial-low-reference-walk-0.jpg) | [![Low · walk 1 · After](trial-low-walk-0.jpg)](trial-low-walk-0.jpg) |
| Low · walk 9 | [![Low · walk 9 · Before](trial-low-reference-walk-8.jpg)](trial-low-reference-walk-8.jpg) | [![Low · walk 9 · After](trial-low-walk-8.jpg)](trial-low-walk-8.jpg) |
| Low · walk 18 | [![Low · walk 18 · Before](trial-low-reference-walk-17.jpg)](trial-low-reference-walk-17.jpg) | [![Low · walk 18 · After](trial-low-walk-17.jpg)](trial-low-walk-17.jpg) |

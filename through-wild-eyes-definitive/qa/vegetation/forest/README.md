# Phase 10 · Forest light at Parramatta Park

This study compares `9548ba266b91d6af3ffed5e564ad2a8b204051fb` (private build `41ead094dc`) with renderer `ae634c89f0fbc62800b2187a9222cf0b51f7e7a8` (private build `331d2a2496`) on `feature/ronin-vegetation`. The [previous study](../canopy/README.md) found inconsistent performance on Low. The [module guide](../../../js/ronin-vegetation/README.md) documents presets, integration and asset sources.

- In the **river grove**, look across the paperbarks on the left. Removing overlapping leaf sprays opens gaps between the branches. A second row of triangles bends the distant crowns. Their base images still repeat, particularly when viewed from above.
- In **distant trees**, compare the shape of the hanging leaves against the sky and the cooler colour between consecutive ridgelines. In **meadow**, compare the ends of the clumps nearest the gravel. The fade now follows the camera between updates.
- **Fallen limb** shows peeling bark and a broken fork beside the spreading gum. The new contact shadow follows the slope. Damp sites also have fans of strap leaves. Fallen wood is decorative and does not add collision bodies.
- **Sunlight** shows pale shafts and pollen to either side of the gum. These are translucent, depth-tested surfaces. The effect can intersect other trees and cannot precisely reconstruct individual gaps in a moving canopy. The first placement crossed the main trunk, so the revised placement offsets the beams across the sunlight direction.

This work preserves the locations and layout of the mapped park. The reference images informed the shapes and materials. All added artwork is procedural.

## Stationary results

Chromium 156.0.8078.79 using WebGL 2 and SwiftShader, with a 960 × 600 CSS viewport. The pixel ratio was fixed at 0.64 on Low and 1 on the other presets. We froze the ibis simulation at 08:30 Sydney time on 10 April and matched position, heading, field of view and tree level counts. The harness measures the whole game render plus a blocking one-pixel readback. One warm-up preceded three timed draws per view on Low and Medium. High and Ultra have one timed sample per view in this table. The [High repeat](#alternating-high-repeat) below checks both scenes with alternating builds. The table averages per-camera values. The frame rate in the detailed table is the reciprocal of mean frame time.

The Low and Medium comparisons are useful for relative costs. The High and Ultra samples are too short to establish a trend. In particular the High close-up went from 3,073 to 3,473 ms even though it submitted fewer triangles. Heap readings include temporary JS allocations and exclude GPU allocations. Navigation time measures the load until the game reports ready, with its first draw held. These CPU renderer timings cannot establish physical mobile frame rates.

| Preset (views) | Frame ms | Change | Triangles | Calls | JS heap MiB | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low (4) | 333.8 → 281.5 | -15.7% | 277,040.2 → 262,384.2 | 118.2 → 118.2 | 76.0 → 76.3 | 35.2 → 35.2 | 188.8 → 188.8 |
| Medium (9) | 1,113.7 → 971.3 | -12.8% | 454,742.2 → 438,408.4 | 141.4 → 140.7 | 84.7 → 86.2 | 45.1 → 45.1 | 255.1 → 255.1 |
| High (2) | 3,282.5 → 3,424.0 | +4.3% | 2,182,813.0 → 2,003,694.0 | 366.0 → 376.0 | 109.0 → 113.8 | 60.5 → 60.5 | 234.5 → 243.5 |
| Ultra (1) | 8,111.0 → 7,436.0 | -8.3% | 4,911,653.0 → 4,530,295.0 | 510.0 → 527.0 | 104.8 → 102.4 | 60.0 → 60.0 | 231.0 → 240.0 |

## Motion and image stability

| Preset | Mean ms | Median ms | Maximum ms | Mean change | Clump switches | Pixel difference |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Low before](paired-low-reference-walk.json) · [after](paired-low-walk.json) | 283.6 → 223.5 | 282.6 → 214.7 | 389.5 → 336.1 | -21.2% | 17 → 17 | 0.576 → 0.536 % |
| [Medium before](paired-medium-reference-walk.json) · [after](paired-medium-walk.json) | 1,160.3 → 1,044.3 | 1,097.7 → 994.8 | 1,699.6 → 1,403.9 | -10.0% | 117 → 117 | 1.83 → 1.652 % |

Each trial moves 6.25 m through 18 positions, including a tile boundary. The camera was 85 cm above local ground with a 64° field of view. The two builds were resident side by side. They alternated which one drew first at each step. The timer included the tree update, full render and one-pixel readback. JPEG encoding and checks on instances happened after the timed readback. The comparison clip holds the endpoints and plays at three camera steps per second for inspection.

Both presets were faster on this route. This is consistent with the Low crown pilot. The 17 switches on Low and 117 on Medium completed with no tracked clumps changing base height, disappearing and returning, or changing count between builds. Geometry and texture counts stayed constant within each walk.

The last column shows the share of the lower 55% of the image changing by more than 24 luma levels under a quarter-pixel shift. The share decreased on both presets. The test includes ordinary edges and cannot rule out visible shimmer during turns.

| Matched positions | Faster on revised build | Median paired time change | Mean calls | Mean triangles |
| --- | ---: | ---: | ---: | ---: |
| Low | 18 of 18 | −54.4 ms | 83.0 → 83.0 | 256,423 → 245,138 |
| Medium | 14 of 18 | −85.3 ms | 120.9 → 120.9 | 475,269 → 451,916 |

The paired change subtracts times for the same pose before taking the median. This reduces the influence of isolated stalls. Each walk is a single short trial in software rendering. The result supports the Low optimisation in this test, with further device checks needed.

## Matched captures

| View | Previous | Revised |
| --- | --- | --- |
| Low · Under the gum | [![Low · Under the gum · previous](before-low-ground.jpg)](before-low-ground.jpg) | [![Low · Under the gum · revised](after-low-ground.jpg)](after-low-ground.jpg) |
| Low · River grove | [![Low · River grove · previous](before-low-grove.jpg)](before-low-grove.jpg) | [![Low · River grove · revised](after-low-grove.jpg)](after-low-grove.jpg) |
| Low · Animal eye | [![Low · Animal eye · previous](before-low-first.jpg)](before-low-first.jpg) | [![Low · Animal eye · revised](after-low-first.jpg)](after-low-first.jpg) |
| Low · Chase | [![Low · Chase · previous](before-low-third.jpg)](before-low-third.jpg) | [![Low · Chase · revised](after-low-third.jpg)](after-low-third.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · previous](before-medium-ground.jpg)](before-medium-ground.jpg) | [![Medium · Fallen limb · revised](after-medium-ground.jpg)](after-medium-ground.jpg) |
| Medium · River grove | [![Medium · River grove · previous](before-medium-grove.jpg)](before-medium-grove.jpg) | [![Medium · River grove · revised](after-medium-grove.jpg)](after-medium-grove.jpg) |
| Medium · Distant trees | [![Medium · Distant trees · previous](before-medium-horizon.jpg)](before-medium-horizon.jpg) | [![Medium · Distant trees · revised](after-medium-horizon.jpg)](after-medium-horizon.jpg) |
| Medium · Fern beds | [![Medium · Fern beds · previous](before-medium-shade.jpg)](before-medium-shade.jpg) | [![Medium · Fern beds · revised](after-medium-shade.jpg)](after-medium-shade.jpg) |
| Medium · Meadow | [![Medium · Meadow · previous](before-medium-meadow.jpg)](before-medium-meadow.jpg) | [![Medium · Meadow · revised](after-medium-meadow.jpg)](after-medium-meadow.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · previous](before-medium-first.jpg)](before-medium-first.jpg) | [![Medium · Animal eye · revised](after-medium-first.jpg)](after-medium-first.jpg) |
| Medium · Chase | [![Medium · Chase · previous](before-medium-third.jpg)](before-medium-third.jpg) | [![Medium · Chase · revised](after-medium-third.jpg)](after-medium-third.jpg) |
| Medium · Forest floor | [![Medium · Forest floor · previous](before-medium-floor.jpg)](before-medium-floor.jpg) | [![Medium · Forest floor · revised](after-medium-floor.jpg)](after-medium-floor.jpg) |
| Medium · Aerial | [![Medium · Aerial · previous](before-medium-aerial.jpg)](before-medium-aerial.jpg) | [![Medium · Aerial · revised](after-medium-aerial.jpg)](after-medium-aerial.jpg) |
| High · Sunlight | [![High · Sunlight · previous](before-high-sun.jpg)](before-high-sun.jpg) | [![High · Sunlight · revised](after-high-sun.jpg)](after-high-sun.jpg) |
| High · Ground | [![High · Ground · previous](before-high-ground.jpg)](before-high-ground.jpg) | [![High · Ground · revised](after-high-ground.jpg)](after-high-ground.jpg) |
| Ultra · Sunlight | [![Ultra · Sunlight · previous](before-ultra-sun.jpg)](before-ultra-sun.jpg) | [![Ultra · Sunlight · revised](after-ultra-sun.jpg)](after-ultra-sun.jpg) |
| Low · start | [![Low · start · previous](paired-low-reference-walk-0.jpg)](paired-low-reference-walk-0.jpg) | [![Low · start · revised](paired-low-walk-0.jpg)](paired-low-walk-0.jpg) |
| Low · midpoint | [![Low · midpoint · previous](paired-low-reference-walk-8.jpg)](paired-low-reference-walk-8.jpg) | [![Low · midpoint · revised](paired-low-walk-8.jpg)](paired-low-walk-8.jpg) |
| Low · end | [![Low · end · previous](paired-low-reference-walk-17.jpg)](paired-low-reference-walk-17.jpg) | [![Low · end · revised](paired-low-walk-17.jpg)](paired-low-walk-17.jpg) |
| Medium · start | [![Medium · start · previous](paired-medium-reference-walk-0.jpg)](paired-medium-reference-walk-0.jpg) | [![Medium · start · revised](paired-medium-walk-0.jpg)](paired-medium-walk-0.jpg) |
| Medium · midpoint | [![Medium · midpoint · previous](paired-medium-reference-walk-8.jpg)](paired-medium-reference-walk-8.jpg) | [![Medium · midpoint · revised](paired-medium-walk-8.jpg)](paired-medium-walk-8.jpg) |
| Medium · end | [![Medium · end · previous](paired-medium-reference-walk-17.jpg)](paired-medium-reference-walk-17.jpg) | [![Medium · end · revised](paired-medium-walk-17.jpg)](paired-medium-walk-17.jpg) |

## Per-camera measurements

| View | Frame ms | Render FPS | Calls | Triangles | Heap MiB | Change in frame time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · Under the gum | 306 → 253 | 3.27 → 3.95 | 83 → 83 | 245,708 → 237,580 | 94.23 → 97.34 | -17.3% |
| Low · River grove | 514 → 404 | 1.95 → 2.48 | 212 → 212 | 340,667 → 312,787 | 68.19 → 67.45 | -21.4% |
| Low · Animal eye | 244 → 237 | 4.09 → 4.23 | 83 → 83 | 253,079 → 241,869 | 70.15 → 69.51 | -2.9% |
| Low · Chase | 271 → 232 | 3.69 → 4.31 | 95 → 95 | 268,707 → 257,301 | 71.49 → 70.95 | -14.4% |
| Medium · Fallen limb | 1,202 → 1,026 | 0.83 → 0.97 | 122 → 122 | 417,862 → 397,082 | 94.12 → 94.03 | -14.6% |
| Medium · River grove | 1,774 → 1,523 | 0.56 → 0.66 | 283 → 283 | 725,822 → 703,418 | 105.65 → 105.4 | -14.1% |
| Medium · Distant trees | 1,171 → 917 | 0.85 → 1.09 | 99 → 92 | 314,826 → 302,994 | 79.76 → 83.99 | -21.7% |
| Medium · Fern beds | 1,039 → 950 | 0.96 → 1.05 | 119 → 119 | 505,992 → 498,246 | 78.81 → 89.81 | -8.6% |
| Medium · Meadow | 777 → 679 | 1.29 → 1.47 | 182 → 182 | 334,616 → 327,620 | 83.23 → 83.52 | -12.6% |
| Medium · Animal eye | 966 → 815 | 1.04 → 1.23 | 121 → 121 | 462,820 → 439,664 | 78.67 → 79.52 | -15.6% |
| Medium · Chase | 1,026 → 907 | 0.98 → 1.1 | 145 → 145 | 488,874 → 470,784 | 80.58 → 82.08 | -11.6% |
| Medium · Forest floor | 1,230 → 1,085 | 0.81 → 0.92 | 123 → 123 | 386,116 → 371,812 | 80.26 → 79.32 | -11.8% |
| Medium · Aerial | 838 → 840 | 1.19 → 1.19 | 79 → 79 | 455,752 → 434,056 | 81.46 → 78.14 | +0.2% |
| High · Sunlight | 3,492 → 3,375 | 0.29 → 0.3 | 432 → 449 | 2,405,165 → 2,197,903 | 117.85 → 109.79 | -3.4% |
| High · Ground | 3,073 → 3,473 | 0.33 → 0.29 | 300 → 303 | 1,960,461 → 1,809,485 | 100.15 → 117.78 | +13.0% |
| Ultra · Sunlight | 8,111 → 7,436 | 0.12 → 0.13 | 510 → 527 | 4,911,653 → 4,530,295 | 104.84 → 102.36 | -8.3% |

## Navigation to ready and raw data

Low · [before-low](before-low.json) 11.40 s  [after-low](after-low.json) 11.49 s

Medium · [before-medium](before-medium.json) 11.79 s  [after-medium](after-medium.json) 11.61 s

High · [before-high](before-high.json) 11.41 s  [after-high](after-high.json) 6.66 s

Ultra · [before-ultra](before-ultra.json) 12.15 s  [after-ultra](after-ultra.json) 11.98 s


## Incremental checks

| Pilot | Preset | View | Frame ms | Triangles | Samples |
| --- | --- | --- | ---: | ---: | ---: |
| [Reduce crossed sprays and crop atlas margins](thin-low.json) | Low | grove | 350 | 311,363 | 3 |
| [Bend and shade distant silhouettes](silhouette-medium.json) | Medium | horizon | 1,328 | 302,994 | 2 |
| [Update the grass fade per frame](grass-medium.json) | Medium | meadow | 890 | 327,620 | 2 |
| [Repaint eucalyptus leaf fans](euc-medium.json) | Medium | horizon | 971 | 302,994 | 2 |
| [Place fallen limbs](wood-medium.json) | Medium | ground | 1,052 | 397,002 | 2 |
| [Lower fork, vary ground cover and adjust moss](floor-medium.json) | Medium | ground | 1,088 | 397,082 | 2 |
| [First shaft alignment, rejected](rays-high.json) | High | sun | 3,274 | 2,197,895 | 1 |
| [Move openings away from trunk](beams-high.json) | High | sun | 3,154 | 2,197,903 | 1 |

The pilots tested incremental revisions with overlapping camera sets. Their raw JSON links include the build identifiers, timed samples and view transforms. Different builds and positions cannot isolate a feature's GPU cost. Only the final comparison used the complete stationary set. All timing runs were separate from the gameplay suite.

In the isolated crown pilot, the Low walking route dropped from [290.0](thin-low-reference-walk.json) to [224.7](thin-low-walk.json) ms per frame. The final route above includes the subsequent grass and silhouette changes.

### Alternating High repeat

The initial single draw at the fallen limb took 13.0% longer on High. To check that result, the two builds stayed open together for a second trial. After one warm-up per build at each location, we recorded three draws per build, alternating which drew first and waiting for each readback to finish before starting the next. The driver checked camera position, rotation, field of view and tree levels before timing.

| View | Mean before (ms) | Mean after (ms) | Change |
| --- | ---: | ---: | ---: |
| Sunlight | 3,671.7 | 3,339.6 | -9.0% |
| Fallen limb | 3,300.6 | 3,213.7 | -2.6% |
| Both views | 3,486.1 | 3,276.7 | -6.0% |

All six pairs favoured the revised build in the [repeat measurements](paired-high.json). The slower initial close-up did not recur. The difference in the closest pair was just 15.7 ms on a draw of more than three seconds. Both runs are short and their results differ in direction, so the High performance trend remains uncertain.

## Regression suite

- CPU checks covered crown pair retention and topology fallback, guarded atlas margins, slope and path exclusions for deadwood, atmospheric budgets, day and night changes, the normal override pass and disposal. The terrain tests checked 219,809 quads across 120 camera transforms. Moisture lookup error stayed within one byte.
- Chromium tested the shader hooks, continuous grass fade limits, wind repeatability, tree restoration and planting across eight sites. It checked 12,368 placements with a maximum offset of 0.0141 m or less and a peak of 23 tiles. Repeated site visits retained 168 geometries and 39 textures. Disposal left 159 geometries and 25 textures. These short tests cannot exclude slow leaks.
- The isolated preview reopened offline with the independent cache and journal. The save import and isolation checks passed. The mobile sync and coverage checks passed. The staged scripts and worker parsed for iOS 15 and Safari 15 using esbuild.
- The gallery opened and decoded 22 pairs at 390 and 1,180 CSS pixels, toggled 2× detail, moved the divider by keyboard and checked for horizontal overflow.
- In WebKitGTK on Linux the new build started in Low at 1024 × 768. Two synthetic pointers steered and took off. Rotation to 768 × 1024 released the joystick and action. The menu scrolled 480 pixels. The flying-fox tour reached its summary. With the test server refusing requests, the new build opened offline with the subtitle preference restored, its own worker in control and vegetation active.
- The Chromium gameplay tests passed 64 mode and species selections across seven animals, including the swim, takeoff and trunk checks. The tests also exercised simultaneous input, zoom and release, iframe, menu scrolling, social actions, steering takeover, all seven river checkpoints and the return to the colony.
- The archive passed integrity and byte-for-byte game file checks across the packaged manifest, shared dependencies and local notices. It contains 165 entries. The extracted archive produced byte-identical sunlight captures on High and Ultra.
- All seven tours passed in Chromium. The film link, playback, caption placement and saved preference passed in six phone and tablet layouts. The isolated service worker reopened WebGL 3D on Low and the labelled 2D fallback with networking disabled.
- The local edition comparison smoke test opened the original, beta, V3 and Definitive fixtures. The other editions have different rendering configurations. Their frames are excluded from all before-and-after metrics.
- The repository mobile suite opened 57 protected pages in portrait and landscape and reopened nine warm caches offline. Rapid taps, multitouch, in-game pinch, rotation reset, callout and drag protection and editable menu interaction passed at the top level and in a cross-origin iframe. These are automated browser checks.

## Reproduction and integration

Generate two [private fixtures](../../../js/ronin-vegetation/README.md) in isolated checkouts and serve the baseline on port 8810 and the revised build on 8811. From the newer checkout with Playwright available, run the following commands.

```sh
export CHROME_BINARY=/usr/bin/chromium SHOTS="$PWD/../forest-captures"
driver=tests/through-wild-eyes-definitive/vegetation.cjs
for QUALITY in low medium high ultra; do
    export QUALITY
    export SAMPLES=3
    case "$QUALITY" in
        low) export VIEWS="ground grove first third" ;;
        medium) export VIEWS="ground grove meadow shade first third horizon floor aerial" ;;
        high) export VIEWS="sun ground" SAMPLES=1 ;;
        ultra) export VIEWS="sun" SAMPLES=1 ;;
    esac
    RONIN_URL=http://localhost:8810 node "$driver" before
    RONIN_URL=http://localhost:8811 node "$driver" after
done
for QUALITY in low medium; do
    export QUALITY
    BASELINE_URL=http://localhost:8810 RONIN_URL=http://localhost:8811 WALK=1 node "$driver" paired
done
BASELINE_URL=http://localhost:8810 RONIN_URL=http://localhost:8811 QUALITY=high SAMPLES=3 VIEWS="sun ground" node "$driver" paired
```

Changes in this pass are confined to `js/ronin-vegetation`, the vegetation tests and QA evidence. There are no shared engine, adapter, wildlife, input, journal, service worker or production build edits. The disposable worker uses `through-wild-eyes-vegetation/` and the `twe-vegetation-lab-` prefix. Keep fixture aliases and storage substitutions private. GitHub Pages builds from main, so this branch has no public preview.

At integration, preserve the existing update order in `woodland.js`, review any changes to the host atlas, indexed tree geometry, camera, sun and normal override pass and run the shader checks again. The new code requires the existing host interfaces only. Keep animal contacts and perching independent. Generate imports and the offline manifest once for the combined edition. Repeat the camera measurements with the wildlife branch included before deciding on release.

Physical device checks remain pending. Test the available renderer or labelled fallback on iPad mini 4 with iPadOS 15.8.x and on recent hardware. Measure sustained frame-time percentiles and memory pressure over at least 15 minutes. Check thermal throttling, quick turns, brightness at dusk, pollen visibility, fine blade shimmer, landing views, actual multitouch, rotation and a warm offline launch. The 30 and 60 FPS targets are unverified.

### Separate visual overhaul preview

A read-only comparison against main at `728203c1e10bb254e38503d230fbf883e59d0098` found no changes in the original Definitive source, its tests or the shared park JS since the common ancestor. That commit contains a separate `through-wild-eyes-visual-overhaul/` preview. It uses an earlier copy of the vegetation module. Copying files over it would lose its animal contact and lighting hooks. No files in that preview were changed or tested here.

1. During joint integration, retain `habitatContact(W)` in that preview's adapter and keep its `flow` and `follow` return properties. Preserve `cover.follow` before `cover.update` in `game.js`, including the replay root position.
2. Port the preview's directional gust and animal bend into `addMotion` alongside the new per-instance distance fade. Keep its `rvShadow` and `rvAxis` ground uniforms and the coat lighting update. The grass shader's animal contact vector and the terrain shader's new `rvContact` texture have different types. Keep those uniforms scoped to separate materials.
3. The current adapter passes terrain meshes to `groundLight` and receives a light and a contact map with a disposer. The earlier adapter passed materials and expected a cleanup function. Adopt the newer lifecycle while retaining the preview's animal shadow, the terrain visibility pass and crown bounds refresh. Do not mix stamped imports.
4. Recheck movement through grass, perching, swimming, replay, animal contact shadows and disposal in the combined build. Rerun the paired walks before and after integration. No combined performance claim is made here.

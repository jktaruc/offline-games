# Phase 12 · Gum woodland, fern beds and riverbank

On `feature/ronin-vegetation`, the [Phase 11 baseline](../woodland/README.md) at `0fd3326c7ee98f2884c9da8ba7afc99b6fb9e144` produced private build `a7e4f698ff`. The first Phase 12 build is `9ac2db48c6` at `efe2b71`. The [final Low shader results, stills and retests](low/README.md) use `8fcc45c57f`. The measurements below preserve the initial pass. Medium, High and Ultra retain the same rendering path. The [renderer guide](../../../js/ronin-vegetation/README.md) lists the four presets, integration points and asset licences. Both builds use separate local origins, the vegetation fixture route, a dedicated worker scope and an isolated journal. There is no public preview or merge.

## Three comparison areas

- **Gum woodland.** Look up from (102, 173) at the fork of the spreading gum. Staggered side branches, smaller forks and drooping fans break up the repeated Y shape. Each gum adds 308 triangles up close or 156 at the next level. The original climbing surface and perching vertices are unchanged. The new lateral branches are visual only.
- **Fern beds and fallen wood.** The bed at (287, 85) shows the brighter ridges and lower outer fronds. At (110.35, 170.5) compare the patches of bark, fine moss and litter. Thicker fallen limbs also carry small bracket fungi. Their visibility depends on the camera angle and the surrounding fronds.
- **Riverbank.** The view from (449.8, 180.8) looks through the trees towards the opposite bank. On Medium and above, small groups of shrubs extend beyond the grass. They share the existing shrub capacity. Low keeps a simpler floor. The distant views use a new local bake with separate silhouette limits at the foot and tip of each tree.

The references show a densely wooded trail and a heavily decayed log. The open lawn, mapped trees, paths and riverfront remain those of the park. Distant crowns are still camera-facing, the canopy shadows are approximate, and narrow leaf cards can look flat from below. The result retains the game’s stylised appearance.

## Stationary measurements

Chromium with SwiftShader and WebGL 2. The camera harness freezes an ibis at 08:30 Sydney time on 10 April. All matched positions, rotations, fields of view, tree level counts and preset names were checked against the raw JSON. The CSS viewport was 960 × 600 with pixel ratio 0.64 on Low and 1 otherwise. The timer includes the whole game render and a synchronous one-pixel readback. Each view had one warm-up followed by four draws on Low, two on Medium or one draw on High and Ultra. These are short software measurements. Draws, triangles and heap are whole-scene numbers. Navigation to ready excludes the first held draw.

| Preset · cameras | Mean ms | Change | Calls | Triangles | Heap MiB | Textures | Geometries | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 5 | 248.2 → 230.4 | -7.2% | 102.0 → 102.0 | 251,079 → 248,689 | 82.3 → 75.7 | 34.4 → 34.4 | 166.0 → 170.8 | 8.68 → 12.03 |
| Medium · 13 | 931.2 → 934.8 | +0.4% | 135.0 → 132.9 | 425,147 → 413,980 | 85.6 → 89.4 | 47.3 → 47.3 | 272.4 → 280.2 | 6.81 → 11.81 |
| High · 3 | 2,507.0 → 2,520.0 | +0.5% | 331.3 → 331.3 | 1,441,458 → 1,430,858 | 106.7 → 108.5 | 59.7 → 59.7 | 252.3 → 259.7 | 5.74 → 10.97 |
| Ultra · 2 | 5,762.0 → 4,992.5 | -13.4% | 443.0 → 436.0 | 3,376,841 → 3,354,669 | 100.2 → 122.2 | 59.0 → 59.0 | 267.0 → 270.5 | 17.90 → 10.37 |

Each row is a mean across the listed morning views. Negative percentages mean lower frame time. FPS in the detailed table is the reciprocal of the measured render time. These short captures include compilation and system noise. Heap means JavaScript heap and excludes GPU allocations. Texture and geometry counts are renderer objects. The 125,436 byte compressed atlas retains the same 960 × 576 dimensions and about 2.81 MiB of estimated RGBA8 storage including mipmaps. Smaller terrain blocks and fewer overlapping sprays on figs and paperbarks offset the new gum geometry in these averages. Individual shots can cost more.

- Low [before](before-low.json) · [after](after-low.json)
- Medium [before](before-medium.json) · [after](after-medium.json)
- High [before](before-high.json) · [after](after-high.json)
- Ultra [before](before-ultra.json) · [after](after-ultra.json)

## Moving cameras

Both builds were resident and alternated which drew first at each pose. Each measured step includes the tree update and synchronous readback, with JPEG encoding afterward. An 18-step walk crosses the tile boundary at 85 cm above ground. A separate 12-step flight crosses the river flat with the animal-eye lens clearance. Both are fixed camera tests with a frozen simulation. The comparison video plays three steps per second for inspection.

| Preset and route | Mean ms | Change | Median ms | Peak ms | Faster poses | Median paired difference ms | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium walk | 922.9 → 908.9 | -1.5% | 884.0 → 893.6 | 1,182.1 → 1,102.2 | 9/18 | +3.6 | 120.9 → 121.0 | 428,853 → 420,537 |
| Low walk | 234.1 → 209.0 | -10.7% | 224.1 → 201.8 | 362.1 → 264.4 | 12/18 | -27.5 | 83.0 → 83.0 | 243,346 → 241,519 |
| Medium flight | 834.3 → 892.7 | +7.0% | 829.0 → 868.0 | 1,058.1 → 1,305.2 | 7/12 | -7.1 | 81.6 → 83.7 | 361,846 → 358,166 |
| Low flight | 390.4 → 328.8 | -15.8% | 333.1 → 318.7 | 655.9 → 478.8 | 6/12 | -6.1 | 59.3 → 57.0 | 241,653 → 238,776 |

- Medium walk [before](paired-medium-reference-walk.json) · [after](paired-medium-walk.json). The same 117 clump changes completed without any base shifts or disappearances followed by returns. The quarter-pixel sensitivity probe changed from 1.528% to 1.583%. This includes ordinary edges and does not exclude visible shimmer.
- Low walk [before](paired-low-reference-walk.json) · [after](paired-low-walk.json). The same 17 clump changes completed without any base shifts or disappearances followed by returns. The quarter-pixel sensitivity probe changed from 0.53% to 0.536%. This includes ordinary edges and does not exclude visible shimmer.
- Medium flight [paired frames](paired-medium-flight.json)
- Low flight [paired frames](paired-low-flight.json)

## Low repeat

The Low horizon and ground cameras each received 30 further draws per build. Both pages were loaded and warmed before timing. Each pair alternated the first draw. [Raw timings](extended-low.json).

| Low | Mean ms | Change | Median ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: |
| horizon | 251.6 → 258.2 | +2.6% | 245.8 → 255.8 | 12/30 |
| ground | 288.7 → 276.4 | -4.2% | 270.2 → 253.1 | 18/30 |
| All views | 270.1 → 267.3 | -1.0% | 253.1 → 254.8 | 30/60 |

## Additional timing checks

I repeated the Low horizon with 54 new timed draws per build. I also repeated three slower Medium views, looking at the canopy, ground and horizon. The order within pairs alternates. These repeats were selected to investigate the slower views and are separate from the four-preset averages. Both pages are resident from warm-up to the last timing. The ground-layer simulation is frozen in the stationary tests.

| Profile and view | Pairs | Mean ms | Mean change | Median ms | Median paired difference | Faster draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · horizon | 54 | 247.7 → 254.0 | +2.5% | 244.9 → 249.3 | +9.6 ms | 23 |
| Medium · canopy | 8 | 536.9 → 559.8 | +4.3% | 475.1 → 541.0 | +76.6 ms | 1 |
| Medium · ground | 8 | 1231.2 → 1204.7 | -2.2% | 1226.5 → 1160.1 | -31.4 ms | 5 |
| Medium · horizon | 8 | 986.5 → 987.0 | +0.0% | 990.0 → 970.8 | -8.9 ms | 4 |

[Low measurements](repeat-low.json) and [Medium measurements](repeat-medium.json).

The two alternating Low horizon runs together covered 84 pairs. The mean was 249.1 → 255.5 ms (+2.6%). The median paired difference was +8.4 ms. The sample standard deviation of those differences was 39.0 ms. The results apply only to these camera positions on this software renderer. Both average and slow frames should be checked again on real GPUs.

## Background wildlife control

The initial Medium flight included two longer frames. The first camera path held the animal, date, lighting, camera poses and simulation advance fixed, with the same global seed at boot. Object creation can consume random numbers before the resident wildlife is placed. The extra trial resets the random stream in the test page just before the game creates the residents. It leaves the application and saved state unchanged. It repeats the 12 flight poses twice, reversing the order of the renderers on the second lap, and checks Low at the horizon on a fresh launch.

| Trial | Mean ms | Change | Median ms | Peak ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Medium · lap 1 | 929.8 → 937.1 | +0.8% | 985.0 → 1019.8 | 1229.3 → 1176.8 | 7/12 |
| Medium · lap 2 | 806.7 → 790.5 | -2.0% | 803.8 → 805.3 | 1034.0 → 1124.8 | 8/12 |
| Medium · combined | 868.2 → 863.8 | -0.5% | 869.5 → 849.5 | 1229.3 → 1176.8 | 15/24 |
| Low · horizon | 243.1 → 260.5 | +7.2% | 241.1 → 249.6 | 297.1 → 358.6 | 10/30 |

[Controlled flight](controlled-medium-flight.json) and [controlled horizon](controlled-low.json). To repeat, set `RESEED_RESIDENTS=1` alongside the other test variables. For the flight use `FLIGHT=1 FLIGHT_LAPS=2 QUALITY=medium`. For the stationary view use `VIEWS=horizon SAMPLES=30 QUALITY=low`.

## Interpreting the costs

The new silhouettes address wasted transparent corners even where the timing results are mixed. The sum of the 15 unbent atlas shapes is 12.9% smaller in normalised units. For each tree orientation the area estimate is `(right − left) × (base scale + 2 + tip scale) / 4`. It assumes unit height, the same site width, and equal representation of each view. The estimate describes geometry. It does not measure covered pixels. The number and overlap of trees, shader workload, visibility, browser scheduling and device all affect whole-frame cost.

The walking tests showed lower mean times and no grass base shifts on either preset. Some stationary views took longer. Both repeat runs of the original Low horizon were slower despite the smaller outlines. Looking up into the new Medium crown also took longer on average in the eight-pair retest. The initial Medium flight included two slow frames. A single startup sample per preset is insufficient to estimate launch performance. In the first comparisons, Low, Medium and High took longer to become ready. Extra uncompressed gum buffers and shader compilation merit further profiling. Keep the performance decision open for joint testing with the animals, particularly on memory-constrained hardware.

## Matched captures

Four more views use the same four Medium poses at 17:00 on both builds. [Before](amber-before-medium.json) and [after](amber-after-medium.json) contain their raw data. These single late-afternoon samples are excluded from the morning performance table. The two macro views at the end were captured separately ([before](close-before-medium.json), [after](close-after-medium.json)) during the regression checks. Their timings include competing workloads and are excluded as well.

| View | Phase 11 | Phase 12 |
| --- | --- | --- |
| Medium · Fern beds | [![Medium · Fern beds · Before](before-medium-shade.jpg)](before-medium-shade.jpg) | [![Medium · Fern beds · After](after-medium-shade.jpg)](after-medium-shade.jpg) |
| Medium · Distant crowns | [![Medium · Distant crowns · Before](before-medium-horizon.jpg)](before-medium-horizon.jpg) | [![Medium · Distant crowns · After](after-medium-horizon.jpg)](after-medium-horizon.jpg) |
| Medium · Forest floor | [![Medium · Forest floor · Before](before-medium-roots.jpg)](before-medium-roots.jpg) | [![Medium · Forest floor · After](after-medium-roots.jpg)](after-medium-roots.jpg) |
| Medium · River grove | [![Medium · River grove · Before](before-medium-grove.jpg)](before-medium-grove.jpg) | [![Medium · River grove · After](after-medium-grove.jpg)](after-medium-grove.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · Before](before-medium-ground.jpg)](before-medium-ground.jpg) | [![Medium · Fallen limb · After](after-medium-ground.jpg)](after-medium-ground.jpg) |
| Medium · Grasses | [![Medium · Grasses · Before](before-medium-floor.jpg)](before-medium-floor.jpg) | [![Medium · Grasses · After](after-medium-floor.jpg)](after-medium-floor.jpg) |
| Medium · Meadow | [![Medium · Meadow · Before](before-medium-meadow.jpg)](before-medium-meadow.jpg) | [![Medium · Meadow · After](after-medium-meadow.jpg)](after-medium-meadow.jpg) |
| Medium · Path edge | [![Medium · Path edge · Before](before-medium-path.jpg)](before-medium-path.jpg) | [![Medium · Path edge · After](after-medium-path.jpg)](after-medium-path.jpg) |
| Medium · Looking up | [![Medium · Looking up · Before](before-medium-canopy.jpg)](before-medium-canopy.jpg) | [![Medium · Looking up · After](after-medium-canopy.jpg)](after-medium-canopy.jpg) |
| Medium · Gum branches | [![Medium · Gum branches · Before](before-medium-sun.jpg)](before-medium-sun.jpg) | [![Medium · Gum branches · After](after-medium-sun.jpg)](after-medium-sun.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](before-medium-first.jpg)](before-medium-first.jpg) | [![Medium · Animal eye · After](after-medium-first.jpg)](after-medium-first.jpg) |
| Medium · Chase | [![Medium · Chase · Before](before-medium-third.jpg)](before-medium-third.jpg) | [![Medium · Chase · After](after-medium-third.jpg)](after-medium-third.jpg) |
| Medium · Aerial | [![Medium · Aerial · Before](before-medium-aerial.jpg)](before-medium-aerial.jpg) | [![Medium · Aerial · After](after-medium-aerial.jpg)](after-medium-aerial.jpg) |
| High · Limb | [![High · Limb · Before](before-high-ground.jpg)](before-high-ground.jpg) | [![High · Limb · After](after-high-ground.jpg)](after-high-ground.jpg) |
| High · Sunlight | [![High · Sunlight · Before](before-high-sun.jpg)](before-high-sun.jpg) | [![High · Sunlight · After](after-high-sun.jpg)](after-high-sun.jpg) |
| High · Trees | [![High · Trees · Before](before-high-horizon.jpg)](before-high-horizon.jpg) | [![High · Trees · After](after-high-horizon.jpg)](after-high-horizon.jpg) |
| Ultra · Limb | [![Ultra · Limb · Before](before-ultra-ground.jpg)](before-ultra-ground.jpg) | [![Ultra · Limb · After](after-ultra-ground.jpg)](after-ultra-ground.jpg) |
| Ultra · Sunlight | [![Ultra · Sunlight · Before](before-ultra-sun.jpg)](before-ultra-sun.jpg) | [![Ultra · Sunlight · After](after-ultra-sun.jpg)](after-ultra-sun.jpg) |
| Low · Distant trees | [![Low · Distant trees · Before](before-low-horizon.jpg)](before-low-horizon.jpg) | [![Low · Distant trees · After](after-low-horizon.jpg)](after-low-horizon.jpg) |
| Low · Tree base | [![Low · Tree base · Before](before-low-ground.jpg)](before-low-ground.jpg) | [![Low · Tree base · After](after-low-ground.jpg)](after-low-ground.jpg) |
| Low · River grove | [![Low · River grove · Before](before-low-grove.jpg)](before-low-grove.jpg) | [![Low · River grove · After](after-low-grove.jpg)](after-low-grove.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](before-low-first.jpg)](before-low-first.jpg) | [![Low · Animal eye · After](after-low-first.jpg)](after-low-first.jpg) |
| Low · Chase | [![Low · Chase · Before](before-low-third.jpg)](before-low-third.jpg) | [![Low · Chase · After](after-low-third.jpg)](after-low-third.jpg) |
| Medium walk · 1 | [![Medium walk · 1 · Before](paired-medium-reference-walk-0.jpg)](paired-medium-reference-walk-0.jpg) | [![Medium walk · 1 · After](paired-medium-walk-0.jpg)](paired-medium-walk-0.jpg) |
| Medium walk · 9 | [![Medium walk · 9 · Before](paired-medium-reference-walk-8.jpg)](paired-medium-reference-walk-8.jpg) | [![Medium walk · 9 · After](paired-medium-walk-8.jpg)](paired-medium-walk-8.jpg) |
| Medium walk · 18 | [![Medium walk · 18 · Before](paired-medium-reference-walk-17.jpg)](paired-medium-reference-walk-17.jpg) | [![Medium walk · 18 · After](paired-medium-walk-17.jpg)](paired-medium-walk-17.jpg) |
| Low walk · 1 | [![Low walk · 1 · Before](paired-low-reference-walk-0.jpg)](paired-low-reference-walk-0.jpg) | [![Low walk · 1 · After](paired-low-walk-0.jpg)](paired-low-walk-0.jpg) |
| Low walk · 9 | [![Low walk · 9 · Before](paired-low-reference-walk-8.jpg)](paired-low-reference-walk-8.jpg) | [![Low walk · 9 · After](paired-low-walk-8.jpg)](paired-low-walk-8.jpg) |
| Low walk · 18 | [![Low walk · 18 · Before](paired-low-reference-walk-17.jpg)](paired-low-reference-walk-17.jpg) | [![Low walk · 18 · After](paired-low-walk-17.jpg)](paired-low-walk-17.jpg) |
| Medium flight · 1 | [![Medium flight · 1 · Before](paired-medium-flight-before-0.jpg)](paired-medium-flight-before-0.jpg) | [![Medium flight · 1 · After](paired-medium-flight-after-0.jpg)](paired-medium-flight-after-0.jpg) |
| Medium flight · 7 | [![Medium flight · 7 · Before](paired-medium-flight-before-6.jpg)](paired-medium-flight-before-6.jpg) | [![Medium flight · 7 · After](paired-medium-flight-after-6.jpg)](paired-medium-flight-after-6.jpg) |
| Medium flight · 12 | [![Medium flight · 12 · Before](paired-medium-flight-before-11.jpg)](paired-medium-flight-before-11.jpg) | [![Medium flight · 12 · After](paired-medium-flight-after-11.jpg)](paired-medium-flight-after-11.jpg) |
| Low flight · 1 | [![Low flight · 1 · Before](paired-low-flight-before-0.jpg)](paired-low-flight-before-0.jpg) | [![Low flight · 1 · After](paired-low-flight-after-0.jpg)](paired-low-flight-after-0.jpg) |
| Low flight · 7 | [![Low flight · 7 · Before](paired-low-flight-before-6.jpg)](paired-low-flight-before-6.jpg) | [![Low flight · 7 · After](paired-low-flight-after-6.jpg)](paired-low-flight-after-6.jpg) |
| Low flight · 12 | [![Low flight · 12 · Before](paired-low-flight-before-11.jpg)](paired-low-flight-before-11.jpg) | [![Low flight · 12 · After](paired-low-flight-after-11.jpg)](paired-low-flight-after-11.jpg) |
| 17:00 · sun | [![17:00 · sun · Before](amber-before-medium-sun.jpg)](amber-before-medium-sun.jpg) | [![17:00 · sun · After](amber-after-medium-sun.jpg)](amber-after-medium-sun.jpg) |
| 17:00 · shade | [![17:00 · shade · Before](amber-before-medium-shade.jpg)](amber-before-medium-shade.jpg) | [![17:00 · shade · After](amber-after-medium-shade.jpg)](amber-after-medium-shade.jpg) |
| 17:00 · ground | [![17:00 · ground · Before](amber-before-medium-ground.jpg)](amber-before-medium-ground.jpg) | [![17:00 · ground · After](amber-after-medium-ground.jpg)](amber-after-medium-ground.jpg) |
| 17:00 · grove | [![17:00 · grove · Before](amber-before-medium-grove.jpg)](amber-before-medium-grove.jpg) | [![17:00 · grove · After](amber-after-medium-grove.jpg)](amber-after-medium-grove.jpg) |
| Forest floor · log | [![Forest floor · log · Before](close-before-medium-log.jpg)](close-before-medium-log.jpg) | [![Forest floor · log · After](close-after-medium-log.jpg)](close-after-medium-log.jpg) |
| Forest floor · bracket | [![Forest floor · bracket · Before](close-before-medium-bracket.jpg)](close-before-medium-bracket.jpg) | [![Forest floor · bracket · After](close-after-medium-bracket.jpg)](close-after-medium-bracket.jpg) |

## Per-view results

| Camera | Mean ms | Change | Render FPS | Calls | Triangles | Heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium · Fern beds | 951 → 938 | -1.4% | 1.05 → 1.07 | 119 → 119 | 455,302 → 438,858 | 79.4 → 85.8 |
| Medium · Distant crowns | 865 → 960 | +11.0% | 1.16 → 1.04 | 106 → 92 | 311,986 → 298,420 | 78.4 → 79.5 |
| Medium · Forest floor | 1,266 → 1,115 | -11.9% | 0.79 → 0.90 | 100 → 100 | 500,083 → 484,505 | 93.7 → 101.5 |
| Medium · River grove | 1,394 → 1,198 | -14.1% | 0.72 → 0.83 | 283 → 283 | 640,234 → 613,994 | 106.4 → 89.5 |
| Medium · Fallen limb | 1,049 → 1,163 | +10.9% | 0.95 → 0.86 | 122 → 123 | 382,786 → 380,622 | 88.0 → 95.3 |
| Medium · Grasses | 1,128 → 1,067 | -5.4% | 0.89 → 0.94 | 123 → 123 | 359,604 → 357,328 | 97.6 → 106.1 |
| Medium · Meadow | 677 → 703 | +3.8% | 1.48 → 1.42 | 189 → 182 | 330,608 → 323,208 | 79.7 → 89.3 |
| Medium · Path edge | 901 → 876 | -2.8% | 1.11 → 1.14 | 121 → 121 | 429,255 → 415,307 | 81.4 → 82.7 |
| Medium · Looking up | 427 → 523 | +22.5% | 2.34 → 1.91 | 52 → 52 | 294,334 → 288,874 | 79.2 → 80.6 |
| Medium · Gum branches | 882 → 950 | +7.7% | 1.13 → 1.05 | 195 → 188 | 552,998 → 536,728 | 80.5 → 82.2 |
| Medium · Animal eye | 760 → 849 | +11.7% | 1.32 → 1.18 | 121 → 121 | 416,640 → 408,232 | 83.0 → 94.2 |
| Medium · Chase | 948 → 984 | +3.8% | 1.05 → 1.02 | 145 → 145 | 449,152 → 441,680 | 82.1 → 96.1 |
| Medium · Aerial | 857 → 827 | -3.5% | 1.17 → 1.21 | 79 → 79 | 403,928 → 393,984 | 83.1 → 79.5 |
| High · Limb | 2,716 → 2,835 | +4.4% | 0.37 → 0.35 | 288 → 288 | 1,562,961 → 1,563,941 | 111.3 → 112.6 |
| High · Sunlight | 2,739 → 2,571 | -6.1% | 0.37 → 0.39 | 433 → 419 | 1,870,747 → 1,835,375 | 102.3 → 104.2 |
| High · Trees | 2,066 → 2,154 | +4.3% | 0.48 → 0.46 | 273 → 287 | 890,665 → 893,257 | 106.5 → 108.8 |
| Ultra · Limb | 5,370 → 4,673 | -13.0% | 0.19 → 0.21 | 376 → 376 | 3,097,097 → 3,104,725 | 98.2 → 122.5 |
| Ultra · Sunlight | 6,154 → 5,312 | -13.7% | 0.16 → 0.19 | 510 → 496 | 3,656,585 → 3,604,613 | 102.2 → 121.8 |
| Low · Distant trees | 242 → 222 | -8.3% | 4.14 → 4.50 | 37 → 37 | 214,818 → 212,462 | 74.6 → 68.0 |
| Low · Tree base | 247 → 238 | -3.6% | 4.05 → 4.19 | 83 → 83 | 236,236 → 234,776 | 79.9 → 73.4 |
| Low · River grove | 308 → 267 | -13.3% | 3.25 → 3.75 | 212 → 212 | 308,755 → 303,983 | 83.8 → 77.2 |
| Low · Animal eye | 203 → 199 | -2.0% | 4.92 → 5.02 | 83 → 83 | 240,077 → 238,549 | 85.9 → 79.2 |
| Low · Chase | 241 → 226 | -6.2% | 4.15 → 4.42 | 95 → 95 | 255,509 → 253,677 | 87.4 → 80.8 |

## Test results

- Node geometry checks passed, including 219,809 quad comparisons over 120 camera transforms. All four presets passed the new shrub mask, terrain height, repeatability and removal checks. The branch tests verified the original buffers, two growth levels, disposal and restoration. The light tests checked the sun tint, one falling leaf per gap on High and Ultra, and no air batches on mobile. Legacy save import and journal isolation passed.
- Chromium checked 12,368 placements across 8 locations. Maximum base offset was 1.401 cm. Peak resident tiles numbered 23. The browser checked both original gum levels on all three forms, exact source positions and indices, attachment preservation, all 15 decoded alpha silhouettes, the compiled shader hooks, wind response, the independent service worker scope, and restoration after disposal. Repeated camera visits retained 189 geometries and 40 textures. Disposal left 166 geometries and 25 textures in the host. This short sample cannot rule out slow leaks.
- The game regression ran 64 mode and species combinations across the seven animals. It exercised steering, simultaneous input, zoom, release, menus, embedding, social behaviour, swimming, climbing, takeoff and the river adventure through return to the roost. Seven guided tours passed with automated progression. The film entry, controls, subtitle placement and persisted preference passed at six window sizes. The comparison smoke test loaded the original, beta, V3 and isolated Definitive entries. Only the vegetation fixtures are included in the performance comparison.
- The Low 3D scene and the labelled 2D fallback reopened with the network disabled. The game and worker scripts passed esbuild’s iOS and Safari 15 syntax targets. Mobile coverage classified 57 protected outputs, two inputs and ten other documents with no sync needed. Chromium tested rapid taps, concurrent pointers, pinch, cancellation, rotation, editing and menu scrolling, including an embedded frame. Repository automation visited 57 pages in both orientations and reopened nine warm caches.
- Linux WebKitGTK on a virtual display ran the unpacked private build. At 1024 × 768, synthetic simultaneous steering and takeoff entered flight. A switch to 768 × 1024 released input. Scrolling the menu, completing the guided day, saving the subtitle option and reopening offline with the updated atlas passed. WebKitGTK and SwiftShader are software tests. The 30 and 60 FPS targets remain unverified.
- All 41 comparison pairs loaded at 390 and 1180 CSS pixels. Keyboard operation, zoom and overflow checks passed. The walking video uses captured frames held for inspection. It does not show real-time playback speed. Archive checks matched the staged files and local module imports to the generated manifest.

## Development and integration

The branch stays isolated. GitHub Pages publishes through main. There was no production deployment, public preview, pull request or change to another session’s branch. No service worker source, journal key, touch code, animal, shared loader or park file changed in this pass. The private build received a new content stamp from the existing generator. Its `through-wild-eyes-vegetation/` aliases and `twe-vegetation-lab-` prefixes belong only to the fixture.

1. Carry the vegetation module as a unit into the eventual integration checkout. Keep the updated four-component `ridge.js` frames with the matching WebP, shader and `laterals.js`. Existing raw GLTFs remain the source for ground collisions, grips and branch indexing. The new render geometry needs no extra object in the scene.
2. At main `b93d3e070840594323364a81f4f118e4306920ea`, the separate [visual overhaul adapter](https://github.com/jktaruc/offline-games/blob/b93d3e070840594323364a81f4f118e4306920ea/through-wild-eyes-visual-overhaul/js/woodland.js) already calls `habitatContact(W)`. That parallel preview lives at a different path. Reconcile its adapter and module interfaces by hand. Keep its flow, follow, animal contact, directional wind and near-grip protection. Combine the ground shader’s animal shadow and axis inputs with the scan inputs and plant shade map. Keep the `rvContact` sampler on terrain distinct from the vector used by the grass and tree shaders. Check `grass.js`, `foliage.js`, `ground.js` and `understorey.js` together. See the [module guide](../../../js/ronin-vegetation/README.md#integration-notes).
3. Generate import stamps and the offline manifest for the actual destination. Retain its scope and existing save keys. Test hanging, brush contact, camera clearance, replay, changing wind, offline updates and the walking and flight costs again with the combined animals before deciding on a release.
4. Targets iPad mini 4; physical-device testing pending. On iPadOS 15.8.x check sustained Low play and thermal stability, 30 FPS frame pacing, launch and recovery under memory pressure, two-thumb play, rotation, text editing, saved games and a warm offline launch. Also check 60 FPS on capable hardware and the actual Safari home-screen app. The 3D engine requires WebGL 2. The existing labelled 2D fallback remains available.

# Light through the canopy

**Through Wild Eyes · Vegetation · Phase 20**
Parramatta Park, Australian white ibis, 08:30 AEST. Independent review on `feature/ronin-vegetation`.

[Phase 19 baseline](https://github.com/jktaruc/offline-games/commit/69b3a3b8186671ede7127b6cbd6503a1f95816b4) · [Phase 20 renderer](https://github.com/jktaruc/offline-games/commit/c86748e68c482b1f308f8fb7492952424b985e4d) · [Module, presets, interfaces and credits](../../../js/ronin-vegetation/README.md)

- Phase 19 · `69b3a3b8186671ede7127b6cbd6503a1f95816b4` · build `708d4cba3d`
- Phase 20 · `c86748e68c482b1f308f8fb7492952424b985e4d` · build `fd9caa3570`

![Matched Ultra fern fronds, fallen wood and grassy clearing](Closeup-comparison.jpg)

## Reading the pictures

The reference photographs show fine backlit leaflets, broad patches of cool shade, scattered warm leaf litter and pale marks on damp wood. Look along the near edge of a fern for the uneven spacing and folds. The grass fans bend away from their centre with a fine highlight along some blades. Around the fallen limb the patches of lichen pick up the ridges in the bark and the dry leaves vary more in size. The change is most apparent near the camera. Far tree silhouettes still use the same atlas. This is open parkland. The angular timber, repeated distant clumps and flat cards seen edge-on still give away the real-time geometry.

[High and Ultra](Presets-comparison.jpg) · [Medium fern bed](Understorey-comparison.jpg) · [Grass and animal eye](Woodland-comparison.jpg) · [Low chase view](Distance-comparison.jpg) · [Above and below the canopy](Trees-comparison.jpg) · [Continuous play](Live-walk.jpg)

The [fern and log shots](closeup.json) and [canopy shots](canopy.json) were captured alongside other tests for visual inspection alone. Their timings are excluded. Where the same view is repeated, the camera, orientation, field of view, lighting and tree counts match across the two builds.

## Performance verdict

Mean frame time fell **7.4% on High** and **13.9% on Ultra** from Phase 19. Both presets improved in each launch order. High won 13 of 16 pairs and Ultra won all eight. The forest floor improved most on High, down 10.7%. High at the dry verge improved 3.3% on average but the slowest draw increased from 1,535 to 1,602 ms. The raw table retains every pair. As a sensitivity check, dropping the first draw of every four on both builds still gives reductions of 8.1% and 11.1% respectively.

The main tradeoff is texture storage. High and Ultra account for about 4.75 MiB more retained backing storage each, while the retained JS heap changes by less than 0.15 MiB and the ground instance buffers stay the same size. Actual device memory use and speed remain open questions.

In a direct two-order rerun against Phase 18, High averaged 4.6% less time and Ultra 9.3% less. The High dry verge still averaged 2.7% more time than Phase 18 even though Phase 20 won five of its eight pairs. In that view Phase 20 averaged 7.1% slower in the initial order and 2.4% faster with the launch order reversed. Recheck this particular view on hardware. The tested improvements do not establish a speedup across the entire park.

Low stills averaged 3.7% less time across both orders with 29 wins in 48 pairs. The Low walk and flight also improved in their single runs. Medium was close to even with seven wins in 14 pairs. These are regression checks on the common art changes. The new texture conversion and tree shadow filtering apply to High and Ultra.

### Phase 19 → Phase 20

| Route | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 48 | 148.9 → 143.4 | -3.7% | 146.0 → 140.0 | 201.0 → 178.0 | 6.72 → 6.97 | 29 |
| Medium | 14 | 560.3 → 550.2 | -1.8% | 534.0 → 527.5 | 803.0 → 726.0 | 1.78 → 1.82 | 7 |
| High | 16 | 1,488.0 → 1,378.4 | -7.4% | 1,508.5 → 1,354.5 | 1,945.0 → 1,637.0 | 0.67 → 0.73 | 13 |
| Ultra | 8 | 2,276.5 → 1,959.5 | -13.9% | 2,169.5 → 1,929.5 | 3,210.0 → 2,361.0 | 0.44 → 0.51 | 8 |
| Low walk | 18 | 139.8 → 130.2 | -6.9% | 134.5 → 126.5 | 241.0 → 171.0 | 7.15 → 7.68 | 10 |
| Low flight | 24 | 168.8 → 156.9 | -7.1% | 168.5 → 156.5 | 234.0 → 178.0 | 5.92 → 6.37 | 17 |

Chromium 156 with SwiftShader, WebGL 2, four shared CPU cores, 960 × 600 CSS pixels. The Low preset uses a smaller drawing buffer. The browser freezes the simulation and wind, seeds residents to day 20553, warms each view, alternates draw order each pair and includes a blocking pixel readback. JPEG encoding takes place outside the measurement. Low, High and Ultra each ran four pairs per view, then another four with the two build URLs reversed. The High run covers the verge and forest floor. Ultra covers the verge. Medium stills and Low movement are shorter checks in one launch order. FPS is 1000 divided by the mean frame time. It measures this synchronous software test only. Nearest-rank p95 is often the slowest frame given these sample sizes.

[All paired frame times](samples.csv) · [Held views, walk, flight, cameras and raw samples](performance.json)

### Phase 18 → Phase 20

| Preset | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| High | 16 | 1,526.7 → 1,455.8 | -4.6% | 1,527.5 → 1,491.0 | 1,847.0 → 1,702.0 | 0.66 → 0.69 | 13 |
| High · verge | 8 | 1,363.4 → 1,400.8 | +2.7% | 1,320.5 → 1,356.5 | 1,550.0 → 1,702.0 | 0.73 → 0.71 | 5 |
| High · floor | 8 | 1,690.0 → 1,510.9 | -10.6% | 1,718.5 → 1,523.5 | 1,847.0 → 1,645.0 | 0.59 → 0.66 | 8 |
| Ultra | 8 | 2,216.6 → 2,010.1 | -9.3% | 2,176.5 → 1,946.5 | 2,551.0 → 2,365.0 | 0.45 → 0.50 | 7 |

A separate direct comparison against build `9c238ef991` uses the same three High and Ultra views with four pairs per view in each of two launch orders. It helps check whether the earlier slowdown remains. These results use separately timed runs and serve as a check against the earlier regression. [Raw comparison](earlier-build.json)

### Draw and resource counts

| Route | Calls | Triangles | Textures | Geometries | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 110.8 → 110.8 | 236,556 → 236,556 | 33.5 → 33.5 | 156.3 → 156.3 | 6.22 → 6.24 |
| Medium | 152.1 → 152.1 | 395,686 → 395,686 | 47.6 → 47.6 | 201.7 → 201.7 | 5.54 → 9.43 |
| High | 286.5 → 286.5 | 1,262,089 → 1,195,758 | 53.5 → 53.5 | 155.0 → 155.0 | 7.21 → 6.95 |
| Ultra | 363.0 → 363.0 | 2,179,271 → 2,147,773 | 54.0 → 54.0 | 195.0 → 195.0 | 6.82 → 7.10 |
| Low walk | 133.8 → 133.8 | 238,835 → 238,835 | 30.0 → 30.0 | 136.0 → 136.0 | — |
| Low flight | 108.6 → 108.6 | 245,710 → 245,710 | 32.3 → 32.3 | 151.7 → 151.7 | — |

The held views show the mean of the first order's per-view counts. Movement rows use the whole route. Ready time includes game initialisation. Low, High and Ultra average both tab orders. Medium has one run with Phase 20 opening first and paying for the initial WebGL setup. See startupMs in the raw data for both orders. Cache state and order can dominate this metric. Resource counts refer to Three.js renderer counters. Triangles include shadow and ambient occlusion passes.

### Per view and order

| Route | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · verge | 8 | 168.0 → 160.0 | -4.8% | 168.0 → 140.0 | 201.0 → 274.0 | 5.95 → 6.25 | 5 |
| Low · bank | 8 | 132.8 → 122.2 | -7.9% | 136.5 → 118.0 | 147.0 → 146.0 | 7.53 → 8.18 | 6 |
| Low · meadow | 8 | 147.4 → 148.5 | +0.8% | 149.5 → 145.5 | 162.0 → 176.0 | 6.79 → 6.73 | 4 |
| Low · first | 8 | 133.6 → 128.6 | -3.7% | 137.5 → 125.0 | 152.0 → 150.0 | 7.48 → 7.77 | 4 |
| Low · third | 8 | 149.9 → 156.6 | +4.5% | 150.0 → 144.5 | 170.0 → 218.0 | 6.67 → 6.38 | 5 |
| Low · floor | 8 | 161.6 → 144.5 | -10.6% | 152.0 → 146.0 | 204.0 → 178.0 | 6.19 → 6.92 | 5 |
| Low · initial order | 24 | 144.8 → 149.7 | +3.4% | 143.5 → 141.5 | 172.0 → 218.0 | 6.91 → 6.68 | 12 |
| Low · reverse order | 24 | 153.0 → 137.1 | -10.4% | 147.5 → 136.0 | 202.0 → 176.0 | 6.54 → 7.29 | 17 |
| Medium · floor | 2 | 699.5 → 686.5 | -1.9% | 699.5 → 686.5 | 708.0 → 717.0 | 1.43 → 1.46 | 1 |
| Medium · shade | 2 | 599.0 → 527.0 | -12.0% | 599.0 → 527.0 | 664.0 → 532.0 | 1.67 → 1.90 | 2 |
| Medium · log | 2 | 367.0 → 371.5 | +1.2% | 367.0 → 371.5 | 375.0 → 390.0 | 2.72 → 2.69 | 1 |
| Medium · verge | 2 | 488.5 → 513.5 | +5.1% | 488.5 → 513.5 | 492.0 → 520.0 | 2.05 → 1.95 | 0 |
| Medium · meadow | 2 | 474.5 → 516.0 | +8.7% | 474.5 → 516.0 | 534.0 → 564.0 | 2.11 → 1.94 | 1 |
| Medium · first | 2 | 652.5 → 638.0 | -2.2% | 652.5 → 638.0 | 702.0 → 726.0 | 1.53 → 1.57 | 1 |
| Medium · third | 2 | 641.0 → 599.0 | -6.6% | 641.0 → 599.0 | 803.0 → 675.0 | 1.56 → 1.67 | 1 |
| Medium · initial order | 14 | 560.3 → 550.2 | -1.8% | 534.0 → 527.5 | 803.0 → 726.0 | 1.78 → 1.82 | 7 |
| High · verge | 8 | 1,345.0 → 1,300.6 | -3.3% | 1,299.0 → 1,271.0 | 1,535.0 → 1,602.0 | 0.74 → 0.77 | 5 |
| High · floor | 8 | 1,631.0 → 1,456.1 | -10.7% | 1,578.0 → 1,449.5 | 1,945.0 → 1,637.0 | 0.61 → 0.69 | 8 |
| High · initial order | 8 | 1,472.1 → 1,404.8 | -4.6% | 1,508.5 → 1,367.5 | 1,560.0 → 1,602.0 | 0.68 → 0.71 | 6 |
| High · reverse order | 8 | 1,503.9 → 1,352.0 | -10.1% | 1,444.5 → 1,310.0 | 1,945.0 → 1,637.0 | 0.66 → 0.74 | 7 |
| Ultra · verge | 8 | 2,276.5 → 1,959.5 | -13.9% | 2,169.5 → 1,929.5 | 3,210.0 → 2,361.0 | 0.44 → 0.51 | 8 |
| Ultra · initial order | 4 | 2,505.0 → 2,074.2 | -17.2% | 2,298.5 → 2,052.0 | 3,210.0 → 2,361.0 | 0.40 → 0.48 | 4 |
| Ultra · reverse order | 4 | 2,048.0 → 1,844.8 | -9.9% | 2,048.5 → 1,786.0 | 2,126.0 → 2,051.0 | 0.49 → 0.54 | 4 |
| Low walk · trial | 18 | 139.8 → 130.2 | -6.9% | 134.5 → 126.5 | 241.0 → 171.0 | 7.15 → 7.68 | 10 |
| Low flight · trial | 24 | 168.8 → 156.9 | -7.1% | 168.5 → 156.5 | 234.0 → 178.0 | 5.92 → 6.37 | 17 |

## Why these changes

The [Phase 19 Ultra profile](profile.json) recorded 365,404 trunk triangles and 179,472 leaf triangles in the shadow pass. The same scene took 2,929 ms at the median. Temporarily omitting the leaf batches gave 1,578 ms, and holding shadow updates gave 2,308.5 ms. These diagnostic costs overlap. The review build still draws leaves and refreshes shadows.

High and Ultra now convert generated cutouts and bark to linear RGBA8 once at creation. Coverage stays in alpha. Transparent pixels carry dim leaf colour into mip edges, independently for the two spray motifs. A shadow pass can skip a trailing group of trees beyond the actual light volume. It keeps trees behind the player when their shadow can reach the picture. The colour and ambient occlusion passes still get the complete batches. Grass distance, density, texture resolution, anisotropy, shadow map size, ambient occlusion, wind and adaptive thresholds are unchanged.

### Isolating the shadow optimisation

| Preset | View | Full triangles | Filtered triangles | Shadow instances skipped | Pixels checked | Pixels changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| High | verge | 1,237,349 | 1,213,045 | 26 | 576,000 | 0 |
| High | floor | 1,286,829 | 1,178,471 | 109 | 576,000 | 0 |
| High | highbank | 1,105,199 | 1,007,663 | 88 | 576,000 | 0 |
| Ultra | verge | 2,179,271 | 2,147,773 | 32 | 576,000 | 0 |
| Ultra | floor | 2,229,271 | 2,006,103 | 226 | 576,000 | 0 |
| Ultra | highbank | 1,956,521 | 1,738,695 | 206 | 576,000 | 0 |

Each row compares the same Phase 20 output with only the instance limit enabled and bypassed. The pixel check compares all four bytes per pixel after rendering. Art changes between versions are intentionally excluded. The totals include all passes. Tests also sweep the light past a stale prediction and verify matrix restoration, off-camera casters, alpha values and colour boundaries. [Full comparison](shadow-parity.json) · [Low visibility check](filter.json)

## Retained memory

| Preset | Last JS heap MiB | Last backing MiB | Peak retained heap MiB | Peak retained backing MiB | Instances KiB | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| High | 22.84 → 22.95 | 65.19 → 69.94 | 22.84 → 22.95 | 65.19 → 69.94 | 412.4 → 412.4 | 53 → 53 | 154 → 154 |
| Ultra | 24.31 → 24.45 | 66.82 → 71.58 | 24.31 → 24.45 | 66.82 → 71.58 | 832.7 → 832.7 | 54 → 54 | 195 → 195 |

Each build visited the same sequence of 13 camera updates four times, returning to the verge for a draw and a garbage collection after each lap. High also warmed the route before recording. The tests check all instance counts, capacities, geometry counts and textures. V8 heap and external backing storage are separate accounting categories. The latter includes typed arrays but does not measure the canvas surfaces they replaced, total process memory or GPU memory. [Snapshots](retention.csv) · [Full routes](memory.json)

## Movement and long play

The 18-position ground walk recorded 13 changes of plant representation, zero vanish-and-return events and zero shifted roots. A quarter-pixel camera nudge changed average absolute brightness by 1.387 → 1.428 byte values and the proportion of differences above 24 by 0.439 → 0.482 percent. This includes ordinary edges. The river sequence covers two 12-frame laps.

Across 609.4 seconds of wall time the adaptive Low game rendered 1,492 monitored frames on 20 legs. The ibis moved from four fixed starts using movement keys and two view switches per leg. The route recorded 0 frames without grass, 0 invalid frames and a maximum of 20 active tiles. Measured simulation time ended at 74.6 seconds. Other browsers shared these four CPU cores during this test, so the live frame intervals are excluded from the performance comparison.

The renderer tracked 257 geometries at the end of leg one and 440 at leg 20. The ground group held six geometries in every sample and 51 disposals. Host trees belong to the broader park group, which ranged from 105 to 162. Ten resources in each sample remained outside the direct draw count.

Collected JS heap was 20.87 → 22.38 MiB and backing storage was 45.33 → 45.50 MiB.

| First submission owner | Leg 1 | Last leg | Change |
| --- | ---: | ---: | ---: |
| added humans.js:161 / ecology.js:99 | 0 | 15 | 15 |
| boot ambient.js:113 / game.js:100 | 0 | 14 | 14 |
| boot ducks.js:28 / game.js:106 | 0 | 18 | 18 |
| boot kookaburras.js:203 / game.js:118 | 0 | 26 | 26 |
| boot kookaburras.js:206 / game.js:118 | 0 | 15 | 15 |
| boot park.js:191 / game.js:97 | 15 | 45 | 30 |
| boot possums.js:39 / game.js:112 | 4 | 8 | 4 |
| boot sites.js:120 / kookaburras.js:159 | 0 | 4 | 4 |
| ground | 6 | 6 | 0 |
| park | 105 | 162 | 57 |

The counts above are grouped by first submission. People, wildlife and the park can introduce geometry on demand. The live test is too short to establish their long-term memory behaviour. [Playtest trace](soak.json) · [Accelerated resource and disposal test](diagnostic.json) · [Live input and camera data](live.json)

## Regression coverage and handoff

[Checks and browser logs](checks.txt) cover placement, transitions, shader startup, allocation, restoration and disposal, V3 save import, isolation, the seven species, game modes, river adventure, touch controls, orientation, film layout, tours, internet loss and the 2D fallback. The tablet-sized desktop WebKitGTK test is a software compatibility check. Physical iPad Safari, GPU memory, heat and sustained frame rates remain unverified. Test High and Ultra on a capable real GPU, then repeat the rotation, multitouch, offline launch and ten-minute route on the minimum iPad with adaptive Low. Measure memory after multiple tours and camera cuts. Repeat the same checks with the wildlife build before combined release.

The only host change is passing the existing sun into the optional second argument of the canopy update in `js/woodland.js`. Preserve any parallel update calls in that adapter when integrating. Check for concurrent edits there, in vegetation material hooks and in the vegetation test entry point. Carry the eight module changes and adapter together. Rebuild from source with the normal manifest tool so versioned imports remain in sync. Keep the temporary vegetation cache, save namespace and scope confined to the review fixture. Shared light settings, gameplay, saves, terrain geometry, wildlife, input handling and service workers are unchanged. No new external assets. No merge or public deployment.

## Reproduce

Serve isolated Phase 19 and Phase 20 vegetation fixtures on separate loopback origins. With Playwright and Chromium available run the following from the worktree root.

```sh
T=tests/through-wild-eyes-definitive
export RONIN_URL=http://localhost:8931 BASELINE_URL=http://localhost:8930
export RESEED_RESIDENTS=1 SHOTS=/tmp/phase-20 CHROME_BINARY=/usr/bin/chromium
mkdir -p "$SHOTS"
node "$T/vegetation-casters.mjs"
QUALITY=high VIEWS="verge floor" SAMPLES=4 PAIRED_STILLS=1 node "$T/vegetation.cjs" trial
QUALITY=ultra VIEWS=verge SAMPLES=4 PAIRED_STILLS=1 node "$T/vegetation.cjs" trial
unset BASELINE_URL
for q in high ultra; do
  QUALITY=$q SHADOW_PIXELS=1 node "$T/vegetation.cjs" final
  QUALITY=$q VEGETATION_MEMORY=1 node "$T/vegetation.cjs" final
done
```

Repeat the paired tests with the URLs interchanged and a new label. Repeat memory tests on the baseline. For Medium use floor, shade, log, verge, meadow, first and third with two pairs. For Low use verge, bank, meadow, first, third and floor with four pairs, followed by separate runs using WALK=1 and FLIGHT=1 FLIGHT_LAPS=2.

## Original frames

| Camera | Phase 19 | Phase 20 |
| --- | --- | --- |
| Medium · log | [Before](trial-medium-before-log.jpg) | [After](trial-medium-after-log.jpg) |
| Medium · shade | [Before](trial-medium-before-shade.jpg) | [After](trial-medium-after-shade.jpg) |
| Medium · floor | [Before](trial-medium-before-floor.jpg) | [After](trial-medium-after-floor.jpg) |
| Medium · first | [Before](trial-medium-before-first.jpg) | [After](trial-medium-after-first.jpg) |
| Medium · meadow | [Before](trial-medium-before-meadow.jpg) | [After](trial-medium-after-meadow.jpg) |
| Medium · sprig | [Before](treeline-medium-before-sprig.jpg) | [After](treeline-medium-after-sprig.jpg) |
| Medium · horizon | [Before](treeline-medium-before-horizon.jpg) | [After](treeline-medium-after-horizon.jpg) |
| Medium · highbank | [Before](treeline-medium-before-highbank.jpg) | [After](treeline-medium-after-highbank.jpg) |
| Medium · canopy | [Before](treeline-medium-before-canopy.jpg) | [After](treeline-medium-after-canopy.jpg) |
| Medium · ridge | [Before](treeline-medium-before-ridge.jpg) | [After](treeline-medium-after-ridge.jpg) |
| Low · third | [Before](trial-low-before-third.jpg) | [After](trial-low-after-third.jpg) |
| Low · verge | [Before](trial-low-before-verge.jpg) | [After](trial-low-after-verge.jpg) |
| Low · floor | [Before](trial-low-before-floor.jpg) | [After](trial-low-after-floor.jpg) |
| High · floor | [Before](trial-high-before-floor.jpg) | [After](trial-high-after-floor.jpg) |
| High · verge | [Before](trial-high-before-verge.jpg) | [After](trial-high-after-verge.jpg) |
| High · shade | [Before](detail-high-before-shade.jpg) | [After](detail-high-after-shade.jpg) |
| High · log | [Before](detail-high-before-log.jpg) | [After](detail-high-after-log.jpg) |
| Ultra · shade | [Before](detail-ultra-before-shade.jpg) | [After](detail-ultra-after-shade.jpg) |
| Ultra · log | [Before](detail-ultra-before-log.jpg) | [After](detail-ultra-after-log.jpg) |
| Ultra · verge | [Before](trial-ultra-before-verge.jpg) | [After](trial-ultra-after-verge.jpg) |
| Low · walking 1 | [Before](trial-low-reference-walk-0.jpg) | [After](trial-low-walk-0.jpg) |
| Low · walking 9 | [Before](trial-low-reference-walk-8.jpg) | [After](trial-low-walk-8.jpg) |
| Low · walking 18 | [Before](trial-low-reference-walk-17.jpg) | [After](trial-low-walk-17.jpg) |
| Low · flight 1 | [Before](trial-low-flight-before-12.jpg) | [After](trial-low-flight-after-12.jpg) |
| Low · flight 7 | [Before](trial-low-flight-before-18.jpg) | [After](trial-low-flight-after-18.jpg) |
| Low · flight 12 | [Before](trial-low-flight-before-23.jpg) | [After](trial-low-flight-after-23.jpg) |

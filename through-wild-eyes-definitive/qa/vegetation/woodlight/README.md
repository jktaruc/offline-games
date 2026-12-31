# Under the river gums

**Through Wild Eyes · Phase 19 · Parramatta Park**

[Phase 18](https://github.com/jktaruc/offline-games/commit/da18bb373f7a5249b57a3cc9fb1b2d3bd171057b) · [Phase 19 renderer](https://github.com/jktaruc/offline-games/commit/209e54496c3b01d123ed6f4df2706b5e4f566061) · [Module, presets and credits](../../../js/ronin-vegetation/README.md)

- Baseline `da18bb373f7a5249b57a3cc9fb1b2d3bd171057b`, build `9c238ef991`
- Candidate `209e54496c3b01d123ed6f4df2706b5e4f566061`, build `708d4cba3d`
- Branch `feature/ronin-vegetation` in a separate worktree. No production merge, combined wildlife integration or public deployment.

![Matched Phase 18 and 19 images at the roots, in the fern bed and beside the log](Understorey-comparison.jpg)

## What to look for

The reference photographs have warm islands of light beneath cool, overlapping leaves. On the forest floor, small dry leaves surround much larger shapes such as the mossy limb and fern fans. The most visible change here is the scale and colour of the sunlit litter. Its irregular boundaries continue into shade on the ferns. Green moss and lighter lichen now break around the top of the log. The shelf fungi, roots and collision surfaces stay in place.

Near tree sprays have smaller twisting leaves, a slight downward fold, warm exposed tips and cooler undersides. Across the river, the same distant atlas retains more contrast between neighbouring crowns. The park is still open woodland. Card edges, angular branches, sparse slopes and texture repetition are visible in some views. Low trades some fine turf contrast for smoother movement. A pre-existing gap beyond the uphill ground is visible at the left edge of the Low forest-floor pair. The lighting masks approximate filtered sunlight and the distant trees are still silhouettes rendered on flat surfaces.

![Canopy, distant crowns and river crossing](Trees-comparison.jpg)

[Medium meadow and eye height](Woodland-comparison.jpg) · [Low dry verge, floor and chase camera](Distance-comparison.jpg) · [Live input and orientation changes](Live-walk.jpg)

## Performance

The most consistent Low change is a smaller submission at walking height and a less sensitive ground texture. The means improved modestly on Low. The sign of each Low timing change flipped between launch orders. The measured 95th percentile improved in each pooled Low route. This is insufficient evidence of a reliable frame-rate increase on hardware.

**The higher-preset performance goal remains open.** Medium had a lower median but took 1.1% longer on average. Its fern-bed view took 9.4% longer. High averaged 4.6% slower across the verge and forest floor. Ultra averaged 8.6% slower in the dry-verge comparison. High and Ultra were slower in both initial launch orders, with unchanged call and triangle counts. These results warrant further profiling before integration. The filter applies only on Low and the new materials apply on every preset.

| Route | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 120 | 188.6 → 186.2 | -1.3% | 190.0 → 182.5 | 243.0 → 238.0 | 5.30 → 5.37 | 55 |
| Medium | 56 | 696.4 → 703.8 | +1.1% | 695.0 → 683.0 | 966.0 → 1,020.0 | 1.44 → 1.42 | 26 |
| High | 16 | 2,012.1 → 2,105.2 | +4.6% | 2,017.0 → 2,115.5 | 2,433.0 → 2,684.0 | 0.50 → 0.48 | 6 |
| Ultra | 8 | 2,531.9 → 2,750.0 | +8.6% | 2,527.0 → 2,731.0 | 2,730.0 → 2,974.0 | 0.39 → 0.36 | 2 |
| Low walk | 36 | 177.9 → 176.8 | -0.7% | 177.5 → 175.0 | 261.0 → 227.0 | 5.62 → 5.66 | 16 |
| Low flight | 48 | 214.2 → 210.1 | -1.9% | 205.5 → 206.0 | 285.0 → 269.0 | 4.67 → 4.76 | 27 |

Chromium 156 on Linux, SwiftShader WebGL 2 and four virtual CPU cores. Both private pages use the same Australian white ibis, resident seed, 10 April 2026 at 08:30 AEST, camera and preset. The viewport is 960 × 600 CSS pixels. Low uses a fixed 0.64 pixel ratio. Others use 1. Each paired draw alternates which build goes first. Timings include a synchronous pixel readback. Image encoding and file writes run outside the timed section. The first flight frame and camera changes can include extra work. Tree detail captures taken during concurrent checks are for visual inspection only.

Mean milliseconds include all pairs in each row. The 95th percentile uses nearest rank. Equivalent FPS is 1,000 divided by mean milliseconds. These software figures cannot establish a mobile frame rate. Small differences and the single Ultra view are particularly sensitive to scheduling and shader warm-up. The initial comparison opened the new build first. Reverse trials opened the old build first and reversed the held camera order. The two Low flight runs each include two laps. [Frame pairs](samples.csv) and [raw results](performance.json) include both orders where measured.

<details>
<summary>Individual camera and movement comparisons</summary>

| Route | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · verge | 20 | 196.8 → 204.7 | +4.0% | 200.0 → 190.5 | 241.0 → 315.0 | 5.08 → 4.89 | 10 |
| Low · bank | 20 | 165.6 → 172.3 | +4.1% | 163.5 → 171.5 | 197.0 → 208.0 | 6.04 → 5.80 | 5 |
| Low · meadow | 20 | 205.1 → 202.4 | -1.3% | 201.5 → 203.5 | 226.0 → 238.0 | 4.88 → 4.94 | 8 |
| Low · first | 20 | 173.2 → 169.8 | -2.0% | 172.5 → 162.5 | 219.0 → 191.0 | 5.77 → 5.89 | 11 |
| Low · third | 20 | 194.2 → 188.5 | -2.9% | 195.0 → 194.0 | 236.0 → 204.0 | 5.15 → 5.31 | 10 |
| Low · floor | 20 | 197.0 → 179.8 | -8.7% | 186.0 → 180.0 | 289.0 → 207.0 | 5.08 → 5.56 | 11 |
| Low · initial order | 60 | 186.9 → 188.7 | +0.9% | 190.0 → 183.0 | 238.0 → 232.0 | 5.35 → 5.30 | 26 |
| Low · reverse order | 60 | 190.3 → 183.8 | -3.4% | 189.0 → 182.5 | 266.0 → 238.0 | 5.25 → 5.44 | 29 |
| Medium · floor | 8 | 938.0 → 977.5 | +4.2% | 954.5 → 984.0 | 992.0 → 1,045.0 | 1.07 → 1.02 | 1 |
| Medium · shade | 8 | 721.5 → 789.2 | +9.4% | 733.0 → 761.0 | 806.0 → 1,067.0 | 1.39 → 1.27 | 3 |
| Medium · log | 8 | 540.2 → 547.6 | +1.4% | 546.0 → 549.0 | 617.0 → 601.0 | 1.85 → 1.83 | 3 |
| Medium · verge | 8 | 741.2 → 723.0 | -2.5% | 750.0 → 721.0 | 824.0 → 807.0 | 1.35 → 1.38 | 5 |
| Medium · meadow | 8 | 560.1 → 563.1 | +0.5% | 572.5 → 552.0 | 608.0 → 701.0 | 1.79 → 1.78 | 4 |
| Medium · first | 8 | 660.2 → 641.8 | -2.8% | 694.0 → 642.0 | 723.0 → 728.0 | 1.51 → 1.56 | 6 |
| Medium · third | 8 | 713.8 → 684.2 | -4.1% | 706.0 → 680.0 | 897.0 → 790.0 | 1.40 → 1.46 | 4 |
| Medium · initial order | 28 | 662.3 → 656.0 | -1.0% | 662.5 → 644.0 | 905.0 → 991.0 | 1.51 → 1.52 | 15 |
| Medium · reverse order | 28 | 730.6 → 751.6 | +2.9% | 730.0 → 735.5 | 966.0 → 1,045.0 | 1.37 → 1.33 | 11 |
| High · verge | 8 | 1,845.6 → 1,927.0 | +4.4% | 1,722.5 → 1,829.0 | 2,343.0 → 2,679.0 | 0.54 → 0.52 | 2 |
| High · floor | 8 | 2,178.5 → 2,283.4 | +4.8% | 2,281.5 → 2,281.5 | 2,433.0 → 2,684.0 | 0.46 → 0.44 | 4 |
| High · initial order | 8 | 1,817.1 → 1,921.1 | +5.7% | 1,781.5 → 1,961.0 | 2,291.0 → 2,287.0 | 0.55 → 0.52 | 2 |
| High · reverse order | 8 | 2,207.0 → 2,289.2 | +3.7% | 2,287.0 → 2,323.5 | 2,433.0 → 2,684.0 | 0.45 → 0.44 | 4 |
| Ultra · verge | 8 | 2,531.9 → 2,750.0 | +8.6% | 2,527.0 → 2,731.0 | 2,730.0 → 2,974.0 | 0.39 → 0.36 | 2 |
| Ultra · initial order | 4 | 2,474.2 → 2,756.0 | +11.4% | 2,494.5 → 2,736.5 | 2,537.0 → 2,974.0 | 0.40 → 0.36 | 0 |
| Ultra · reverse order | 4 | 2,589.5 → 2,744.0 | +6.0% | 2,598.0 → 2,728.0 | 2,730.0 → 2,888.0 | 0.39 → 0.36 | 2 |
| Low walk · trial | 18 | 180.2 → 176.1 | -2.3% | 175.5 → 175.5 | 304.0 → 275.0 | 5.55 → 5.68 | 8 |
| Low walk · mirror | 18 | 175.7 → 177.4 | +1.0% | 177.5 → 174.5 | 261.0 → 227.0 | 5.69 → 5.64 | 8 |
| Low flight · trial | 24 | 223.2 → 209.7 | -6.1% | 224.0 → 213.5 | 294.0 → 263.0 | 4.48 → 4.77 | 15 |
| Low flight · mirror | 24 | 205.1 → 210.4 | +2.6% | 198.0 → 201.5 | 270.0 → 295.0 | 4.88 → 4.75 | 12 |

</details>

### Submission and loading

| Route | Calls | Triangles | Textures | Geometries | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 111.2 → 110.8 | 240,112 → 236,556 | 33.5 → 33.5 | 156.3 → 156.3 | 4.97 → 9.39 |
| Medium | 152.1 → 152.1 | 395,686 → 395,686 | 47.6 → 47.6 | 201.7 → 201.7 | 5.71 → 9.78 |
| High | 286.5 → 286.5 | 1,262,089 → 1,262,089 | 53.5 → 53.5 | 155.0 → 155.0 | 5.97 → 9.87 |
| Ultra | 363.0 → 363.0 | 2,179,271 → 2,179,271 | 54.0 → 54.0 | 195.0 → 195.0 | 5.75 → 12.07 |
| Low walk | 134.0 → 133.8 | 246,766 → 238,835 | 30.0 → 30.0 | 136.0 → 136.0 | — |
| Low flight | 108.6 → 108.6 | 246,310 → 245,710 | 32.3 → 32.3 | 151.7 → 151.7 | — |

Calls, triangles, geometries and textures are means over camera poses. The first four rows use the initial capture. Ready time is a single startup sample taken after scene setup, before measured rendering. Startup includes local serving, browser scheduling and first-tab costs. Geometry and texture counts are renderer resources, not byte measurements.

On Low, culling the trunk and crown separately removed a mean of 7,931 triangles per walking frame. At the final pose a quarter-pixel horizontal shift changed 0.580 → 0.439% of the lower frame by more than 24 luminance levels. Mean absolute change was 1.871 → 1.387 levels. This measures sensitivity to movement, including ordinary edges. Wind and long-range flicker still need human review. There were 13 observed changes between grass detail levels, zero observed reappearances after retirement and zero displaced roots in that walk.

### Tree visibility

We rendered each of 13 Low views twice, first with filtered instances and then with all instances restored to the park's LOD order. The camera, art and animation were held fixed. There were **zero different pixels in 3,065,088 comparisons**, with 44,740 fewer triangles submitted in total. In some views all tree batches were already visible, so the filter removed nothing. This comparison isolates culling from the artwork changes between phases. [Per-view pixel counts](filter.json)

The additional camera test checks 33,042 visible vertices over 288 synthetic views, including pitch, aspect, first upload, a turn between LOD refreshes, replaced instances, empty groups and teardown. The browser placement test covered 12,368 ground contacts and 11,207 grass slopes across eight locations. It recorded 161 geometries and 40 textures at both ends of the repeated route, then 147 and 25 after disposal.

### Ultra shadow diagnostic

An additional dry-verge run after a warm-up of each state alternated normal updates and reuse of the last directional shadow map. Both builds were held in the same pose. Each pair alternated tab order within a state. These 12 pairs are separate from the 284 primary measurements.

| Ultra dry verge | Pairs | Mean ms | Change | Median ms | p95 ms | Equivalent FPS | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal update | 6 | 2,583.0 → 2,586.0 | +0.1% | 2,583.5 → 2,592.0 | 2,691.0 → 2,706.0 | 0.39 → 0.39 | 3 |
| Frozen map | 6 | 2,041.8 → 2,047.3 | +0.3% | 2,045.0 → 2,024.0 | 2,251.0 → 2,202.0 | 0.49 → 0.49 | 3 |

Refreshing shadows added 37 calls and 554,614 submitted triangles in each version. The difference between the two state means was about 541 ms before and 539 ms after. This repeat did not reproduce the large Ultra gap seen in the primary comparison. It does not identify a shadow regression or prove parity on hardware. The diagnostic set only the test renderer’s shadowMap.autoUpdate flag between draws. Freezing shadows during play would leave moving trees and animals with stale shadows. No such change ships. [Diagnostic data](shadows.json)

## Memory

| Preset | Last JS heap MiB | Last backing MiB | Peak retained heap MiB | Peak retained backing MiB | Instances KiB | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 19.19 → 19.29 | 45.32 → 45.33 | 19.19 → 19.29 | 45.32 → 45.33 | 123.2 → 123.2 | 29 → 29 | 96 → 96 |
| Ultra | 24.29 → 24.31 | 66.81 → 66.82 | 24.29 → 24.31 | 66.81 → 66.82 | 832.7 → 832.7 | 54 → 54 | 195 → 195 |

Each build warmed the route, then repeated the same 13 updates four times per preset. Measurements were taken on return to the verge after forced garbage collection. Each pair retained identical ground layer counts, capacities and attribute byte lengths. Peaks are maxima across five collected samples, so transient allocations between samples may be larger. Chromium backing storage includes external buffers. From lap one to lap four, collected candidate heap increased 158 KiB on Low and 319 KiB on Ultra. Backing growth over those same laps was 56 and 3 bytes respectively. These counters do not quantify resident GPU memory or the browser's total footprint. [Memory samples](retention.csv) · [Allocation counts and route data](memory.json)

### Live route and geometry ownership

Across 609.8 seconds of wall time the adaptive Low game rendered 1,203 monitored frames on 20 legs. The ibis moved from four fixed starts using movement keys and two view switches per leg. The route recorded 0 frames without grass, 0 invalid frames and a maximum of 21 active tiles. Measured simulation time ended at 60.5 seconds. Other browsers shared these four CPU cores during this test, so the live frame intervals are excluded from the performance comparison.

The renderer tracked 217 geometries at the end of leg one and 379 at leg 20. The ground group held six geometries in every sample and 48 disposals. Host trees belong to the broader park group, which ranged from 105 to 137. Ten resources in each sample remained outside the direct draw count.

Collected JS heap was 19.74 → 22.29 MiB and backing storage was 45.33 → 45.50 MiB.

| First submission owner | Leg 1 | Last leg | Change |
| --- | ---: | ---: | ---: |
| added humans.js:161 / ecology.js:99 | 0 | 15 | 15 |
| added humans.js:170 / ecology.js:101 | 0 | 40 | 40 |
| boot kookaburras.js:203 / game.js:118 | 0 | 26 | 26 |
| boot kookaburras.js:206 / game.js:118 | 0 | 11 | 11 |
| boot park.js:191 / game.js:97 | 15 | 45 | 30 |
| boot possums.js:39 / game.js:112 | 4 | 8 | 4 |
| boot sites.js:120 / kookaburras.js:159 | 0 | 4 | 4 |
| ground | 6 | 6 | 0 |
| park | 105 | 137 | 32 |

The increase of 162 comprised 85 people and equipment geometries, 45 wildlife and site geometries and 32 from the pre-existing park scene. In the tested build, `humans.js` line 161 registers joggers and line 170 registers a maintenance crew, van and traffic cones. The registration at `park.js` line 191 adds walkers and bicycles. Entries labelled boot already existed before gameplay. The broader park bucket includes meshes present when the test installed its scene hook. First drawing an object may happen much later than its creation. The test records one registration site per drawn geometry and tracks explicit disposal. An object leaving the camera does not imply disposal. The trace cannot exclude leaks after repeated jogger or crew replacement or during longer play. Those systems are outside the vegetation branch.

[Live trace](soak.json) · [Accelerated geometry and disposal test](diagnostic.json) · [Live input captures and camera data](live.json)

## Regression coverage

[Automated results](checks.txt) cover field placement, shader startup, visibility, resource release, mesh reuse, all seven playable species, mode transitions, assisted flight and steering takeover, landing, the dusk adventure, camera controls, social interactions, guided tours, film layout, saves, cache isolation, offline reopening and mobile input. The initial concurrent touch run reached the eight-second readiness timeout in Crimson Dragon and Greed and Graves 17c. The complete touch suite was repeated in isolation with the same timeout. The other game comparison entries were launch checks only. Their concurrent timings are excluded from the comparison.

Desktop WebKitGTK opened the extracted package at 1024 × 768 and 768 × 1024, handled simultaneous synthetic steering and flight, cleared input on rotation, scrolled the menu, finished a simulated flying-fox tour and reopened offline with the saved setting and 960-pixel tree atlas. Safari 15 syntax checks passed. This leaves physical iPad mini 4 testing open, including real touch, orientation changes, tab backgrounding, memory pressure, thermal throttling, first launch, offline reopening and frame pacing during prolonged movement. Verify the 30 FPS mobile and 60 FPS capable-device targets on hardware.

## Integration

Only the vegetation module, its tests and evidence changed. No scene startup, shared loaders, service worker, presets, save keys, controls, geography or wildlife models changed. There are no new third-party assets. The private fixture still uses the `through-wild-eyes-vegetation/` scope with `twe-vegetation-lab-` namespaces. The production manifests must be regenerated only during the separate integration.

Keep the seven renderer modules together. The new selector assumes a world-space tree group, a complete host prefix at each LOD update and the current wind deformation. Review any concurrent work on `visibility.js`, `foliage.js`, shader hooks, camera order, tree transforms or the shared screenshot driver. Do not reuse the compacted draw prefix for perches, collisions or gameplay. Continue using authoritative park positions. Repeat pixel parity, retained memory, walking, flight, offline and control checks with both upgrades active before deciding on a merge.

## Reproduction

Use the private fixture instructions in the module guide in each checkout. Use the candidate's driver for both builds. Serve the baseline and candidate at separate localhost origins. For example, from the candidate root run the following.

```sh
T=tests/through-wild-eyes-definitive
export RONIN_URL=http://localhost:8911 RESEED_RESIDENTS=1 CHROME_BINARY=/usr/bin/chromium
export SHOTS=../private-vegetation-results
node "$T/vegetation-stand.mjs"
QUALITY=low STAND_PIXELS=1 node "$T/vegetation.cjs" final
QUALITY=ultra VEGETATION_MEMORY=1 node "$T/vegetation.cjs" final
node "$T/vegetation-soak.cjs"
export BASELINE_URL=http://localhost:8910
QUALITY=low WALK=1 node "$T/vegetation.cjs" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$T/vegetation.cjs" trial
QUALITY=low VIEWS="verge bank meadow first third floor" PAIRED_STILLS=1 SAMPLES=10 node "$T/vegetation.cjs" trial
```

Repeat memory measurements on both origins for Low and Ultra. For held shots on Medium use floor, shade, log, verge, meadow, first and third. High uses verge and floor. Ultra uses verge. Run four pairs per view on those presets, then repeat in reverse order. [Canopy camera metadata](canopy.json) includes the separate visual views. Swap the two origins to reverse launch order. Never use the private test aliases or worker scope for deployment.

## Selected original frames

| View | Phase 18 | Phase 19 |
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
| Ultra · verge | [Before](trial-ultra-before-verge.jpg) | [After](trial-ultra-after-verge.jpg) |
| Low · walking 1 | [Before](trial-low-reference-walk-0.jpg) | [After](trial-low-walk-0.jpg) |
| Low · walking 9 | [Before](trial-low-reference-walk-8.jpg) | [After](trial-low-walk-8.jpg) |
| Low · walking 18 | [Before](trial-low-reference-walk-17.jpg) | [After](trial-low-walk-17.jpg) |
| Low · flight 1 | [Before](trial-low-flight-before-12.jpg) | [After](trial-low-flight-after-12.jpg) |
| Low · flight 7 | [Before](trial-low-flight-before-18.jpg) | [After](trial-low-flight-after-18.jpg) |
| Low · flight 12 | [Before](trial-low-flight-before-23.jpg) | [After](trial-low-flight-after-23.jpg) |

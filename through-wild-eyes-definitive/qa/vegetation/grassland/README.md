# Phase 16 · Grass in the glade

These comparisons use the corrected [Phase 15 build](../duff/README.md) at [023a46f](https://github.com/jktaruc/offline-games/commit/023a46f2e876db5d9e2a6dd1fff215005995c4b1). The two private build IDs are `d574ee6d74` and `5e30d136f3`. Performance changes are in [438c151](https://github.com/jktaruc/offline-games/commit/438c1513ec0e488d567c50c0c305b2ac798cd68a). The initial grass implementation is [3f5b4ee](https://github.com/jktaruc/offline-games/commit/3f5b4ee1658360c9ffc7eae1e158b069d2943838). Work stays on `feature/ronin-vegetation`.

## What to look for

[![Matched grass at the verge and below the trees](Understorey-comparison.jpg)](Understorey-comparison.jpg)

The dry verge used to have blunt, pale strips above a dark green surface. The new clumps have finer arcing blades, softer colour differences within each fan and a few taller stems. Short flattened leaves pick up those colours at ground level. Look at the base of the gum in the second row. The dark ends of the clumps follow the incline more closely, and the gaps show the same leaf bed. The grass can still look flat at very low angles. The two silhouettes repeat, especially where the dry tips line up. The forest photographs guided the shapes and palette. No image from them was inserted in the game.

The dry and damp patches, paths, buildings, tree positions and animal sight lines use the existing world data. The renderer keeps the same vegetation sites and texture sizes. A black border separates the two grass profiles. Their single red channel carries both coverage and tonal variation. A tuft samples the slope at first use and keeps its orientation until its tile leaves the cache. The near blade geometry and the contact shade now disappear together. The grass batch only retains the collapsed geometry for a 61 cm margin to cover camera motion between updates.

## How the measurements were made

Chromium used SwiftShader and WebGL 2, with the ibis, other residents, field of view, camera pose and light matched between builds at 08:30 on 10 April 2026. Each viewport was 960 × 600 CSS pixels. The test fixed the drawing buffer at 614 × 384 on Low and 960 × 600 on the other presets. It alternated which tab drew first and included a synchronous pixel read in the timer. It encoded screenshots outside the timer. The two moving trials include tree updates.

The [initial comparison](early/grass-measurements.csv) against build `17b26b9986` showed a slowdown of 3.3% on High and 2.8% on Ultra across two launch orders. See the original [High](early/trial-high.json) and [Ultra](early/trial-ultra.json) runs and the [High](early/reverse-high.json) and [Ultra](early/reverse-ultra.json) repeats. The [cutout trial](early/trimmed-high.json) alone still averaged more time than the baseline. The final build trims the unpainted top corners, caps the meadow normal filter on the PBR presets and avoids regenerating the shadow map during the normal-only GTAO pass. Both High captures from the cutout trial and the final build had identical JPEG bytes. The extra shadow pass added no visible detail in either view.

The columns run from Phase 15 to Phase 16. Lower milliseconds are better. These tests measure the software renderer on this host. Physical mobile frame rates, GPU memory, heat and battery use remain unmeasured.

| Preset and scene | Pairs | Mean ms | Change | Median ms | Slowest ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 6 views | 36 | 216.5 → 229.2 | +5.9% | 213.1 → 226.9 | 299.5 → 395.0 | 16 |
| Medium · 7 views | 21 | 805.3 → 800.7 | -0.6% | 754.4 → 772.4 | 1,111.8 → 1,135.8 | 10 |
| High · 2 views | 8 | 2,298.0 → 2,048.4 | -10.9% | 2,336.7 → 2,091.1 | 2,556.8 → 2,283.2 | 7 |
| Ultra · 1 view | 3 | 3,306.5 → 2,907.2 | -12.1% | 3,317.8 → 2,834.6 | 3,431.9 → 3,208.1 | 3 |
| Low · two laps | 24 | 217.3 → 216.9 | -0.2% | 211.6 → 205.4 | 308.9 → 320.0 | 11 |
| Low · walk | 18 | 182.7 → 181.0 | -0.9% | 180.9 → 179.6 | 278.3 → 244.6 | 10 |
| Low reversed · 3 views | 24 | 212.4 → 196.3 | -7.6% | 207.8 → 196.8 | 370.2 → 236.5 | 15 |
| Low reversed · 6 views | 72 | 196.0 → 186.1 | -5.1% | 188.9 → 188.2 | 312.1 → 262.3 | 39 |
| Low pooled · 6 views | 108 | 202.8 → 200.5 | -1.2% | 199.9 → 194.9 | 312.1 → 395.0 | 55 |

The first six Low positions averaged 5.9% more time, while the three-camera reverse check averaged 7.6% less time. To avoid drawing a conclusion from a different selection of cameras, a second repeat used all six positions in reverse order. The table below gives each full order the same weight. The pooled figure above gives each frame the same weight. The three-camera check is separate.

| Low view | Initial mean ms | Repeat mean ms | Equal weighting ms | Change |
| --- | ---: | ---: | ---: | ---: |
| Dry verge | 239.1 → 275.2 | 214.9 → 202.9 | 227.0 → 239.1 | +5.3% |
| Open slope | 201.8 → 195.0 | 161.9 → 163.3 | 181.8 → 179.1 | -1.5% |
| Worn path | 226.3 → 237.0 | 203.4 → 200.8 | 214.9 → 218.9 | +1.9% |
| Animal eye | 205.2 → 191.2 | 183.3 → 160.0 | 194.2 → 175.6 | -9.6% |
| Chase | 221.7 → 236.1 | 196.7 → 201.6 | 209.2 → 218.8 | +4.6% |
| At the roots | 204.8 → 240.9 | 215.9 → 187.9 | 210.4 → 214.4 | +1.9% |
| Overall | 216.5 → 229.2 | 196.0 → 186.1 | 206.2 → 207.7 | +0.7% |

With both Low runs weighted equally, the overall change was +0.7%. The dry verge and chase view still warrant attention, particularly on the target device. With individual frames weighted equally the difference was −1.2%. The sign depends on the sampling, so this test establishes no consistent improvement on Low. Medium changed by less than 1%. High averaged 10.9% less time over two cameras and Ultra 12.1% less at the verge. The three Ultra samples represent one location. High fell from 295 to 270.5 calls per view and Ultra from 384 to 347. The shadow update still runs for the lit view on every normal frame. The smaller differences in the walk and flight are within the variation seen on this host.

On the walk, plant counts matched on every frame. There were 13 changes of detail, no shifts and no instances reappearing after a gap. At the endpoint a quarter-pixel camera offset changed 0.491% of sampled pixels by over 24 brightness levels compared with 0.537% before. Ordinary edges contribute to that measurement. It cannot exclude shimmer elsewhere.

The 16 stationary views had 13,310 grass submissions across both levels of detail per build. Detailed submissions dropped from 2,943 to 2,006. The same number of geometries and textures were resident. Low and Medium kept the same draw counts in every matched view. The movement margin sometimes retains a tuft longer on Low. The worn path view gained 15 triangles while the Low average fell by 20. The Ultra JavaScript heap sample rose by 12.5 MiB. A single reading at this location cannot distinguish temporary allocations from retained objects. Check sustained memory use on real hardware before release.

## Resources

| Preset | Calls | Triangles | Textures | Geometries | JS heap MiB | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 82.7 → 82.7 | 237,499 → 237,479 | 35.2 → 35.2 | 134.3 → 134.3 | 75.8 → 70.9 | 6.06 → 10.70 |
| Medium | 124.4 → 124.4 | 402,377 → 401,074 | 43.0 → 43.0 | 163.4 → 163.4 | 87.1 → 85.8 | 6.09 → 10.42 |
| High | 295.0 → 270.5 | 1,507,609 → 1,264,337 | 53.5 → 53.5 | 155.0 → 155.0 | 105.1 → 95.1 | 6.89 → 11.51 |
| Ultra | 384.0 → 347.0 | 2,749,093 → 2,181,759 | 54.0 → 54.0 | 195.0 → 195.0 | 116.1 → 128.6 | 6.16 → 10.01 |

Calls and geometry, triangle and texture counts are averages over the matched views. They describe the complete frame. Heap figures are live JavaScript allocations and can vary with garbage collection. The ready time includes the first scene and WebGL startup. The new tab opened first in the main tests. With the launch order reversed on Low, the earlier build took 9.53 s to open first and the new build took 4.88 s to open second. A single launch per order cannot isolate the cost of painting the tile.

The [measurements CSV](grass-measurements.csv) includes frame times by camera and the equivalent draws per second. The [automated test record](automated-checks.txt) lists the checks run in addition to the timed trials.

## Controls, play and offline checks

- The [placement and rendering checks](../../../../tests/through-wild-eyes-definitive/vegetation-checks.cjs) passed 12,368 placement checks across eight locations. These include repeated visits and 11,207 checks of grass alignment on slopes. The largest centre offset was 1.41 cm, which includes the intentional 1.4 cm grass embed. The separate 41-position retreat observed 59 detail changes without a gap, duplicate, rotation or shift. The sum of the isolated contact mask values fell from 356 to 68 to zero as the extra blades retired.
- The warm route kept 189 geometries and 40 textures. It used at most 23 resident ground tiles on Low. The renderer reported 166 geometries and 25 textures after vegetation disposal. This is a bounded exercise, with no evidence of persistent GPU resource growth in that run.
- The [continuous walk](../../../../tests/through-wild-eyes-definitive/vegetation-live.cjs) left the normal simulation, camera and resolution adjustments running. The first draft measured time from before taking a screenshot. That allowed the test to sample the first-person view after just 11 cm of actual travel. It now waits for 1.25 m of movement, checks the bird is hidden in first person, rotates the viewport in both directions and waits for takeoff relative to the local ground. [Recorded samples](live.json) and [gameplay frames](Live-walk.jpg) show this second route. It is a functional test. Other suites were running at the same time.
- The [fixed-step playtest](../../../../tests/through-wild-eyes-definitive/vegetation-play.cjs) used browser key events to walk and steer the ibis through third-person, animal-eye, cinematic and aerial cameras before takeoff and glide. The [seven recorded frames](ibis-route.json) passed the camera, terrain visibility, tree refresh and WebGL checks.
- Both mask resolutions passed a check of every opaque texel against the actual sloped UV edges. The shader tests verified both the value and coverage hook. The High ground material restored its original normal texture and sampler after disposal. The GTAO test exercised explicit shadow refresh requests and recovery after a render failure.
- Placement, shader, visibility, wind, disposal and wrap tests passed, including 219,809 quad checks across 120 alternating camera aspects. The independent save import, invalid import and namespace tests passed. Browser tests verified the isolated journal and service worker, the matching atlas and offline 3D and 2D launches.
- Gameplay tests covered 64 species and mode combinations, the river adventure and all seven guided days. They checked multiple simultaneous touches, steering, zoom, release, rotation, scrollable menus, tour playback, replay and captions. The film layout passed at six sizes.
- Mobile protection checks classified 69 HTML pages and found all 57 protected entry points in sync. The mobile regression checked 57 portrait and landscape entries, nine warm offline reopens and cross-origin iframe events.
- The extracted private archive contained 170 files. The 15 module files and host adapter matched the sources with versioned imports. The iOS 15 and Safari 15 syntax check passed. WebKitGTK on a virtual display exercised the extracted Low package at 1024 × 768 and 768 × 1024. It checked two simulated pointer contacts, input release after rotation, menu scrolling, a full flying-fox tour, the saved subtitle preference and warm reopening with the server disconnected.

**Physical-device testing is still pending.** Test Safari on an iPad mini 4 with iPadOS 15.8.x. Check boot, time to control, sustained frame pacing while flying and walking, memory pressure, heat, touch gestures, orientation changes and reopening offline after Safari is closed. Repeat the higher settings on capable physical GPUs. The 3D host requires WebGL 2. The labelled 2D mode remains available when 3D cannot run.

## Integration

- Bring `field.js`, `grass.js`, `ground.js` and `skylight.js` together with the adapter. The new shared `bladeFade` values control the shader, contact map and CPU detail cutoff. [Preset distances and asset credits](../../../js/ronin-vegetation/README.md) are recorded with the module.
- The three-line change to `js/woodland.js` imports and registers `reuseSceneShadows` and calls its cleanup on disposal. Keep both calls if the wildlife branch also extends setup or teardown. The adapter must have a lit render before GTAO. No camera, input, animal, loader, service worker or save code changed. A future animal contact effect could touch the same wind shader and instance matrices. Preserve the rooted rotation and both fade windows when adding such an effect. Keep contacts in the host. The renderer imports no wildlife module.
- Regenerate the combined build manifest and versioned imports in the integration worktree. Preserve that build's own cache prefix, save names and worker scope. Repeat the routes with the final wildlife meshes and run device checks before considering release.
- The local package uses `through-wild-eyes-vegetation/` and `twe-vegetation-lab-`. The repository publishes Pages from main. The isolated branch was left unmerged and no preview was published.

## Reproduction

From separate worktrees use [vegetation-preview.py](../../../../tests/through-wild-eyes-definitive/vegetation-preview.py) at each revision to build private fixtures. Serve the earlier copy on localhost port 8880 and the new one on 8881. Use an empty capture directory and a local Chromium binary with Playwright installed.

```sh
export CHROME_BINARY=/usr/bin/chromium
export BASELINE_URL=http://localhost:8880 RONIN_URL=http://localhost:8881
export RESEED_RESIDENTS=1 PAIRED_STILLS=1
export SHOTS="$(mktemp -d)"
driver=tests/through-wild-eyes-definitive/vegetation.cjs
QUALITY=low SAMPLES=6 VIEWS="verge bank meadow first third floor" node "$driver" trial
QUALITY=medium SAMPLES=3 VIEWS="verge floor shade meadow bank first third" node "$driver" trial
QUALITY=low WALK=1 node "$driver" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$driver" trial
QUALITY=high SAMPLES=4 VIEWS="verge floor" node "$driver" trial
QUALITY=ultra SAMPLES=3 VIEWS="verge" node "$driver" trial
unset PAIRED_STILLS
export BASELINE_URL=http://localhost:8881 RONIN_URL=http://localhost:8880
QUALITY=low SAMPLES=8 VIEWS="first verge third" node "$driver" reverse
QUALITY=low SAMPLES=12 VIEWS="floor third first meadow bank verge" node "$driver" mirror
```

## Source captures

- Low · [Phase 15](trial-low-before.json) · [Phase 16](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 15](trial-medium-before.json) · [Phase 16](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 15](trial-high-before.json) · [Phase 16](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 15](trial-ultra-before.json) · [Phase 16](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low reversed browser launch order. The raw keys are swapped.](reverse-low.json)
- [Low repeat across all six views with raw keys reversed](mirror-low.json)

| Preset and camera | Phase 15 | Phase 16 |
| --- | --- | --- |
| Low · Dry verge | [![Low · Dry verge · Before](trial-low-before-verge.jpg)](trial-low-before-verge.jpg) | [![Low · Dry verge · After](trial-low-after-verge.jpg)](trial-low-after-verge.jpg) |
| Low · Open slope | [![Low · Open slope · Before](trial-low-before-bank.jpg)](trial-low-before-bank.jpg) | [![Low · Open slope · After](trial-low-after-bank.jpg)](trial-low-after-bank.jpg) |
| Low · Worn path | [![Low · Worn path · Before](trial-low-before-meadow.jpg)](trial-low-before-meadow.jpg) | [![Low · Worn path · After](trial-low-after-meadow.jpg)](trial-low-after-meadow.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](trial-low-before-first.jpg)](trial-low-before-first.jpg) | [![Low · Animal eye · After](trial-low-after-first.jpg)](trial-low-after-first.jpg) |
| Low · Chase | [![Low · Chase · Before](trial-low-before-third.jpg)](trial-low-before-third.jpg) | [![Low · Chase · After](trial-low-after-third.jpg)](trial-low-after-third.jpg) |
| Low · At the roots | [![Low · At the roots · Before](trial-low-before-floor.jpg)](trial-low-before-floor.jpg) | [![Low · At the roots · After](trial-low-after-floor.jpg)](trial-low-after-floor.jpg) |
| Medium · Dry verge | [![Medium · Dry verge · Before](trial-medium-before-verge.jpg)](trial-medium-before-verge.jpg) | [![Medium · Dry verge · After](trial-medium-after-verge.jpg)](trial-medium-after-verge.jpg) |
| Medium · At the roots | [![Medium · At the roots · Before](trial-medium-before-floor.jpg)](trial-medium-before-floor.jpg) | [![Medium · At the roots · After](trial-medium-after-floor.jpg)](trial-medium-after-floor.jpg) |
| Medium · Fern bed | [![Medium · Fern bed · Before](trial-medium-before-shade.jpg)](trial-medium-before-shade.jpg) | [![Medium · Fern bed · After](trial-medium-after-shade.jpg)](trial-medium-after-shade.jpg) |
| Medium · Worn path | [![Medium · Worn path · Before](trial-medium-before-meadow.jpg)](trial-medium-before-meadow.jpg) | [![Medium · Worn path · After](trial-medium-after-meadow.jpg)](trial-medium-after-meadow.jpg) |
| Medium · Open slope | [![Medium · Open slope · Before](trial-medium-before-bank.jpg)](trial-medium-before-bank.jpg) | [![Medium · Open slope · After](trial-medium-after-bank.jpg)](trial-medium-after-bank.jpg) |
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

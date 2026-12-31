# Phase 15 · Forest floor and distant trees

The [Phase 14 baseline](../sunbreak/README.md) is [b5e5d21](https://github.com/jktaruc/offline-games/commit/b5e5d210352b4faf2baac1313def96104b0c2147). The private preview builds are `e0e32466ba` and `2136ab295b` on `feature/ronin-vegetation`. The playtest caught a camera issue after those comparisons. The fixed build is `d574ee6d74`, [bdd2a1a](https://github.com/jktaruc/offline-games/commit/bdd2a1a59910e24d2e71b2896be3dbb6410735a1). All tests use the isolated vegetation branch.

## Bug caught in play

[![First frame before and after the tree refresh fix](Tree-refresh.jpg)](Tree-refresh.jpg)

The simulation moved the bird to the grove without changing camera mode. The terrain, bird and grass appeared immediately but the list of visible trees could still describe the previous view for up to 300 ms. The first-frame assertion failed against the original build and passed with the fix. The corrected frame contains 10 nearby trees and 875 distant tree instances in the submitted batches.

The [keyboard route](../../../../tests/through-wild-eyes-definitive/vegetation-play.cjs) deliberately moves the bird between tree updates. It then uses browser key events to walk, steer, change views, take off and glide. It checks the rendered frames for camera recovery, WebGL errors, animal visibility and ground detail returning after the aerial view. It uses fixed simulation steps between inputs. The [frame records](ibis-route.json) and [playtest sheet](Ibis-playtest.jpg) cover the corrected route.

A turn of 24 degrees, a 12 m move or an aspect change now refreshes the list immediately. The camera test checks one refresh per cut and none on a 25 cm pan, a stationary view or a frame the park already refreshed. The timed camera routes force tree updates on both builds so they cannot quantify the additional cost during repeated fast turns.

## What changed

- The two piles under the fallen limb used to repeat a few flat orange shapes and rectangular pieces of bark. Creased and torn leaves now form four patterns with different silhouettes. Smaller fragments and curved twigs tile between them. The change keeps the same ground texture slots and uses the existing CC0 park scans.
- The shelf fungi have shaded undersides, a pale margin and bands following the rim. Each uses 40 triangles, down from 42. Low continues to omit fallen limbs. The ground cover grows independently, so individual fern tips can still cross a log.
- On Low, look above the river for openings between the branches. The offline tree renderer now decodes the mobile leaf colours correctly and lights the outer shoots separately. A mesh used to change size abruptly as the renderer switched to a distant image. The image now starts at the measured scale, then gains variation over 82 m. Distant trees still face the camera. There are three views per species and a discrete change in detail, particularly visible from steep angles.
- The 960 × 576 local WebP grew from 120,200 to 131,338 bytes. The change adds no runtime textures, passes or scene objects. The [module guide](../../../js/ronin-vegetation/README.md) covers presets, source licences, shader behaviour, offline staging and cleanup.

## Frame time

All times use a local Chromium process with SwiftShader. Smaller times are better. The benchmark freezes the game clock at 08:30 on 10 April 2026, fixes the ibis and other residents, matches the camera transform, field of view and tree counts, and alternates which tab draws first. Each render includes a synchronous pixel read. The viewport is 960 × 600 CSS pixels. Low uses a 614 × 384 buffer. Other presets use full resolution. The flight includes updating the tree levels. The walking test advances a camera 85 cm above the ground.

| Preset and scene | Pairs | Mean ms | Change | Median ms | Slowest ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 5 views | 45 | 239.3 → 257.9 | +7.8% | 238.8 → 237.4 | 364.2 → 431.4 | 18 |
| Medium · 8 views | 24 | 900.8 → 919.8 | +2.1% | 892.6 → 849.5 | 1,283.3 → 1,578.7 | 14 |
| High · 2 views | 2 | 2,163.2 → 2,301.1 | +6.4% | 2,163.2 → 2,301.1 | 2,241.1 → 2,693.6 | 1 |
| Ultra · 1 view | 1 | 3,700.0 → 3,537.6 | -4.4% | 3,700.0 → 3,537.6 | 3,700.0 → 3,537.6 | 1 |
| Low · two laps | 24 | 327.6 → 338.9 | +3.4% | 327.9 → 312.4 | 494.7 → 569.2 | 10 |
| Low · walk | 18 | 206.3 → 195.7 | -5.1% | 196.1 → 194.8 | 309.2 → 268.0 | 12 |
| Low reversed · 3 views | 42 | 246.5 → 232.3 | -5.8% | 238.2 → 233.8 | 436.6 → 299.8 | 25 |
| Low · reversed flight | 24 | 272.9 → 288.4 | +5.7% | 277.2 → 283.5 | 357.7 → 432.7 | 8 |
| Low · combined flight | 48 | 300.3 → 313.7 | +4.5% | 284.1 → 291.4 | 494.7 → 569.2 | 18 |
| Fixed · Low · 5 views | 30 | 273.0 → 269.0 | -1.5% | 241.0 → 241.1 | 730.7 → 498.7 | 18 |
| Fixed · Low · flight | 24 | 305.2 → 280.6 | -8.1% | 288.3 → 262.0 | 575.8 → 527.4 | 12 |
| Fixed · Low · reversed flight | 24 | 319.8 → 326.9 | +2.2% | 302.6 → 301.6 | 429.6 → 519.2 | 12 |
| Fixed · Low · combined flight | 48 | 312.5 → 303.7 | -2.8% | 295.8 → 291.2 | 575.8 → 527.4 | 24 |

At five Low views, the corrected build reproduced the Phase 15 images byte for byte. Draw calls, texture and geometry counts matched Phase 14 in all 16 visual pairs. Submitted triangles stayed level or fell by up to 48 per scene. Walking took 5.1% less time on average. Medium stills took 2.1% more on average and the median fell from 892.6 to 849.5 ms.

Before the camera fix, the two flight orders averaged 4.5% more time than Phase 14. After the fix the differences were -8.1% and +2.2%, or -2.8% combined. The forced refresh on these routes already updates the tree list, so the new stale-view check has little to do. Variation between runs is too large to infer a device speedup or guarantee identical performance. On Low stills the two initial launch orders also gave different results. Giving the same three views and each launch order equal weight gives −7.0% at animal eye height, +5.8% in chase and +4.8% across the river. Check the river corridor and quick camera turns on hardware.

Rows marked Fixed compare the camera correction directly with Phase 14. Other rows describe the vegetation work before that fix. The reversed trials launch the earlier build first. Their raw files store the newer build under `before`. The table and CSV always show Phase 14 followed by Phase 15. The initial Low stills have nine pairs per view, the reversed run has fourteen and the corrected build has six. Medium has three pairs per view. High and Ultra are visual spot checks with one pair per pose. Each combined flight row pools both orders. The timings cannot establish physical mobile frame rates.

## Resources

| Preset | Calls | Triangles | Textures | Geometries | JS heap MiB | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 79.6 → 79.6 | 233,704 → 233,704 | 33.4 → 33.4 | 121.0 → 121.0 | 70.6 → 68.9 | 6.31 → 11.64 |
| Medium | 148.8 → 148.8 | 407,863 → 407,848 | 51.2 → 51.2 | 252.1 → 252.1 | 83.0 → 81.0 | 8.41 → 12.69 |
| High | 280.0 → 280.0 | 1,121,837 → 1,121,805 | 61.5 → 61.5 | 166.5 → 166.5 | 120.7 → 96.2 | 6.90 → 11.56 |
| Ultra | 299.0 → 299.0 | 2,416,289 → 2,416,241 | 61.0 → 61.0 | 136.0 → 136.0 | 121.6 → 98.8 | 6.66 → 11.74 |
| Fixed · Low | 79.6 → 79.6 | 233,704 → 233,704 | 33.4 → 33.4 | 121.0 → 121.0 | 76.0 → 71.5 | 7.67 → 11.97 |

The table uses means over matched views. Three.js counts geometries, textures and draw calls. Heap is live JavaScript memory and excludes GPU memory. The ready time includes initialising the scene in a new tab. Phase 15 opened first and paid for the first WebGL context in each main trial. The Low reverse trial took 6.67 s for Phase 14 first and 6.21 s for the next tab with the first Phase 15 build. These few launches vary with browser warmup. They do not isolate asset processing time.

## Gameplay and regression checks

- Static tests passed for deterministic plants, excluded locations, embedded shelves, stable seeds, geometry restoration, 219,809 terrain quad checks across 120 camera changes, save isolation and import handling. The JS build passed the Safari 15 syntax check. The input audit classified 69 HTML pages with no changes needed.
- Chromium compiled the shaders and checked cutout margins, four distinct litter cells, tree bounds, wind, lights, camera refreshes and fallback after delayed image loading. There were 12,368 contacts across eight sites with a maximum ground error of 1.401 cm. Return visits kept the counts at 189 geometries and 40 textures. They fell to 166 and 25 after cleanup. Both walks had 17 transitions, zero base shifts and zero clumps reappearing. The quarter-pixel jitter probe changed mean luminance difference from 1.580 to 1.526. Pixels changing by more than 24 levels increased from 0.515% to 0.537%.
- The game suite passed 64 animal and mode combinations, the flying-fox river objectives, all seven guided days, replay and speed changes, film entry, captions and saved settings. The browser opened both 3D and the labelled 2D fallback offline. The pre-fix run also opened the public, beta and V3 games on the local fixture. Only the isolated edition changed.
- Input tests covered rapid taps, simultaneous contacts, camera pinch, rotation, release, editable menus and a cross-origin frame. They loaded 57 entries in portrait and landscape and checked nine warm offline reloads. The final private worker uses `twe-vegetation-lab-d574ee6d74-input2`. All 15 vegetation files, their versioned imports and the adapter matched the extracted 170-file package.
- Linux WebKitGTK opened the extracted game at 1024 × 768. Simulated stick and flap contacts launched the flying fox, and turning to 768 × 1024 released both. The menu scrolled, the guided day completed and the game reopened with the saved preference and 960 px atlas after blocking the local server. This check used a virtual display.
- Targets iPad mini 4. Physical-device testing pending. On iPadOS 15.8.x and current mobile browsers check sustained frame pacing, heat, real multitouch, abrupt turns and landings, memory pressure, orientation changes, save recovery and offline home-screen launch. Verify 30 and 60 FPS targets separately on hardware. The combined wildlife build has not been tested.

## Integration

1. Start from the reviewed Phase 14 vegetation branch. Keep `litter.js` with `ground.js` and `understorey.js`. Ship the matching `deadwood.js` geometry builder and the updated `grass.js` tint. Keep the two generated ridge files with `foliage.js` and `skylight.js`. The shader reads the existing tree detail threshold and the shared distance helper now takes metres.
2. The single adapter change passes the existing camera to `canopy.update(camera)` in `woodland.js`. Call this after the camera matrices and the host tree update, before rendering. The camera rig, gameplay, input runtime, global lighting, worker and save keys are unchanged. When integrating with a parallel preview, compare the other copy of `woodland.js` and the vegetation shaders by hand. Keep the destination's animal contact, branch grip, wind and shadow protections. The [Phase 14 adapter notes](../sunbreak/README.md#integration-notes) explain the two ground light interfaces. The module has no wildlife imports.
3. Rebuild the destination's asset list and versioned imports once. Keep its own worker scope, caches and saves. Repeat the movement, landing, tour, orientation and performance checks after combining with wildlife. The current Pages workflow only publishes from main. This private build has no new public URL.

## Reproduce

Serve three private copies built with the [preview tool](../../../../tests/through-wild-eyes-definitive/vegetation-preview.py) from their own worktrees. Use the Phase 15 driver for both copies. In this study port 8860 served Phase 14, port 8861 served the first Phase 15 build and port 8863 served the fix.

```sh
export RONIN_URL=http://localhost:8861 BASELINE_URL=http://localhost:8860 RESEED_RESIDENTS=1
export SHOTS=../forest-results CHROME_BINARY=/usr/bin/chromium
driver=tests/through-wild-eyes-definitive/vegetation.cjs
export PAIRED_STILLS=1
QUALITY=low SAMPLES=9 VIEWS="horizon first third highbank floor" node "$driver" trial
QUALITY=medium SAMPLES=3 VIEWS="log floor shade grove horizon first third highbank" node "$driver" trial
QUALITY=low WALK=1 node "$driver" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$driver" trial
QUALITY=high SAMPLES=1 VIEWS="log horizon" node "$driver" trial
QUALITY=ultra SAMPLES=1 VIEWS=log node "$driver" trial
unset PAIRED_STILLS
export RONIN_URL=http://localhost:8860 BASELINE_URL=http://localhost:8861
QUALITY=low SAMPLES=14 VIEWS="first horizon third" node "$driver" reverse
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$driver" repeat
export RONIN_URL=http://localhost:8863 BASELINE_URL=http://localhost:8860
node tests/through-wild-eyes-definitive/vegetation-play.cjs
QUALITY=low SAMPLES=6 VIEWS="horizon first third highbank floor" PAIRED_STILLS=1 node "$driver" shipped
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$driver" shipped
export RONIN_URL=http://localhost:8860 BASELINE_URL=http://localhost:8863
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$driver" check
```

## Raw observations and images

- Low · [Phase 14](trial-low-before.json) · [Phase 15](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 14](trial-medium-before.json) · [Phase 15](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 14](trial-high-before.json) · [Phase 15](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 14](trial-ultra-before.json) · [Phase 15](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low reversed browser launch order. The raw keys are swapped.](reverse-low.json)
- [Low flight repeat with raw keys reversed](repeat-low-flight.json)
- Final camera fix · [Phase 14](shipped-low-before.json) · [Fixed](shipped-low-after.json) · [Still pairs](shipped-low.json) · [Flight](shipped-low-flight.json)
- [Fixed flight repeat with raw keys reversed](check-low-flight.json)

| Preset and camera | Phase 14 | Phase 15 |
| --- | --- | --- |
| Low · Across the river | [![Low · Across the river · Before](trial-low-before-horizon.jpg)](trial-low-before-horizon.jpg) | [![Low · Across the river · After](trial-low-after-horizon.jpg)](trial-low-after-horizon.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](trial-low-before-first.jpg)](trial-low-before-first.jpg) | [![Low · Animal eye · After](trial-low-after-first.jpg)](trial-low-after-first.jpg) |
| Low · Chase | [![Low · Chase · Before](trial-low-before-third.jpg)](trial-low-before-third.jpg) | [![Low · Chase · After](trial-low-after-third.jpg)](trial-low-after-third.jpg) |
| Low · River corridor | [![Low · River corridor · Before](trial-low-before-highbank.jpg)](trial-low-before-highbank.jpg) | [![Low · River corridor · After](trial-low-after-highbank.jpg)](trial-low-after-highbank.jpg) |
| Low · At the roots | [![Low · At the roots · Before](trial-low-before-floor.jpg)](trial-low-before-floor.jpg) | [![Low · At the roots · After](trial-low-after-floor.jpg)](trial-low-after-floor.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · Before](trial-medium-before-log.jpg)](trial-medium-before-log.jpg) | [![Medium · Fallen limb · After](trial-medium-after-log.jpg)](trial-medium-after-log.jpg) |
| Medium · At the roots | [![Medium · At the roots · Before](trial-medium-before-floor.jpg)](trial-medium-before-floor.jpg) | [![Medium · At the roots · After](trial-medium-after-floor.jpg)](trial-medium-after-floor.jpg) |
| Medium · Fern bed | [![Medium · Fern bed · Before](trial-medium-before-shade.jpg)](trial-medium-before-shade.jpg) | [![Medium · Fern bed · After](trial-medium-after-shade.jpg)](trial-medium-after-shade.jpg) |
| Medium · Paperbarks | [![Medium · Paperbarks · Before](trial-medium-before-grove.jpg)](trial-medium-before-grove.jpg) | [![Medium · Paperbarks · After](trial-medium-after-grove.jpg)](trial-medium-after-grove.jpg) |
| Medium · Across the river | [![Medium · Across the river · Before](trial-medium-before-horizon.jpg)](trial-medium-before-horizon.jpg) | [![Medium · Across the river · After](trial-medium-after-horizon.jpg)](trial-medium-after-horizon.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](trial-medium-before-first.jpg)](trial-medium-before-first.jpg) | [![Medium · Animal eye · After](trial-medium-after-first.jpg)](trial-medium-after-first.jpg) |
| Medium · Chase | [![Medium · Chase · Before](trial-medium-before-third.jpg)](trial-medium-before-third.jpg) | [![Medium · Chase · After](trial-medium-after-third.jpg)](trial-medium-after-third.jpg) |
| Medium · River corridor | [![Medium · River corridor · Before](trial-medium-before-highbank.jpg)](trial-medium-before-highbank.jpg) | [![Medium · River corridor · After](trial-medium-after-highbank.jpg)](trial-medium-after-highbank.jpg) |
| High · Fallen limb | [![High · Fallen limb · Before](trial-high-before-log.jpg)](trial-high-before-log.jpg) | [![High · Fallen limb · After](trial-high-after-log.jpg)](trial-high-after-log.jpg) |
| High · Across the river | [![High · Across the river · Before](trial-high-before-horizon.jpg)](trial-high-before-horizon.jpg) | [![High · Across the river · After](trial-high-after-horizon.jpg)](trial-high-after-horizon.jpg) |
| Ultra · Fallen limb | [![Ultra · Fallen limb · Before](trial-ultra-before-log.jpg)](trial-ultra-before-log.jpg) | [![Ultra · Fallen limb · After](trial-ultra-after-log.jpg)](trial-ultra-after-log.jpg) |
| Low · flight 1 | [![Low · flight 1 · Before](trial-low-flight-before-12.jpg)](trial-low-flight-before-12.jpg) | [![Low · flight 1 · After](trial-low-flight-after-12.jpg)](trial-low-flight-after-12.jpg) |
| Low · flight 7 | [![Low · flight 7 · Before](trial-low-flight-before-18.jpg)](trial-low-flight-before-18.jpg) | [![Low · flight 7 · After](trial-low-flight-after-18.jpg)](trial-low-flight-after-18.jpg) |
| Low · flight 12 | [![Low · flight 12 · Before](trial-low-flight-before-23.jpg)](trial-low-flight-before-23.jpg) | [![Low · flight 12 · After](trial-low-flight-after-23.jpg)](trial-low-flight-after-23.jpg) |
| Low · walk 1 | [![Low · walk 1 · Before](trial-low-reference-walk-0.jpg)](trial-low-reference-walk-0.jpg) | [![Low · walk 1 · After](trial-low-walk-0.jpg)](trial-low-walk-0.jpg) |
| Low · walk 9 | [![Low · walk 9 · Before](trial-low-reference-walk-8.jpg)](trial-low-reference-walk-8.jpg) | [![Low · walk 9 · After](trial-low-walk-8.jpg)](trial-low-walk-8.jpg) |
| Low · walk 18 | [![Low · walk 18 · Before](trial-low-reference-walk-17.jpg)](trial-low-reference-walk-17.jpg) | [![Low · walk 18 · After](trial-low-walk-17.jpg)](trial-low-walk-17.jpg) |

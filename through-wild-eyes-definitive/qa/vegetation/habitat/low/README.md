# Phase 12 · Low graphics follow-up

The [main comparison](../README.md) records the first Phase 12 build (`9ac2db48c6` at `efe2b71`). This follow-up supersedes its Low results. The baseline stays at Phase 11 (`0fd3326`, fixture `a7e4f698ff`). The final fixture is `8fcc45c57f`. Medium, High and Ultra keep their previous sampling and lighting path.

The Low tree material checks opacity before converting the colour of a distant tree to linear light. The atlas is sampled in encoded space, with an approximate sRGB conversion on the remaining fragments. This keeps trilinear filtering, the exposure response, the original resolution and all three tree views per species. The fallback render target stays linear. A close look at the opposite shore shows slightly darker edges. The five Low captures differ from the first Phase 12 captures by at most 1.30 intensity levels in any channel’s mean absolute difference on a scale of 0–255. This compares decoded JPEGs with identical camera poses. It does not test flicker.

## Measurements

Chromium, SwiftShader, WebGL 2. Lower render time is better. The timer includes a synchronous one-pixel readback. Camera poses, field of view and lighting match. In each trial both game pages were resident. The benchmark alternated which game drew first. The five held poses used 12 pairs per view with the resident animals seeded separately. A separate trial used 42 pairs with the horizon camera alone. The walking and flying cameras used the existing movement scripts with the same boot seed on both sides.

| Trial | Pairs | Mean ms | Change | Median ms | Peak ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opposite bank | 12 | 308.2 → 336.4 | +9.1% | 317.7 → 266.5 | 402.9 → 687.5 | 8 |
| Ground | 12 | 315.8 → 276.1 | -12.6% | 287.0 → 276.8 | 431.3 → 306.4 | 6 |
| River grove | 12 | 391.8 → 333.3 | -14.9% | 375.6 → 326.9 | 599.8 → 414.9 | 10 |
| Animal eye | 12 | 233.3 → 216.5 | -7.2% | 219.0 → 209.8 | 312.3 → 265.0 | 8 |
| Chase | 12 | 278.4 → 276.2 | -0.8% | 272.6 → 253.6 | 335.2 → 382.8 | 6 |
| Five views combined | 60 | 305.5 → 287.7 | -5.8% | 287.0 → 267.9 | 599.8 → 687.5 | 38 |
| Horizon in a separate run | 42 | 255.6 → 267.7 | +4.7% | 252.3 → 255.9 | 339.6 → 431.2 | 17 |
| Walk | 18 | 237.1 → 210.6 | -11.2% | 217.4 → 203.9 | 422.7 → 337.6 | 11 |
| Flight | 12 | 288.2 → 342.3 | +18.8% | 287.7 → 292.9 | 399.8 → 934.0 | 5 |

[Five-camera samples](five-low.json) · [Horizon samples](controlled-low.json) · [Walk before](paired-low-reference-walk.json) · [Walk after](paired-low-walk.json) · [Paired flight](paired-low-flight.json)

On both walks the same 17 clumps changed detail. No bases shifted or reappeared after retirement. The quarter-pixel sensitivity probe recorded 0.53% → 0.536% of ground pixels over the brightness threshold. Edges contribute to this measure. Examine it during motion on a device.

The [before](../before-low.json) and [after](after-low.json) stills each record four samples per camera in separate launches. These shorter runs averaged 248.2 → 263.4 ms per frame. They include two slower character views. The five-camera means were 102.0 → 102.0 draw calls, 251,079.0 → 248,689.4 triangles, 82.3 → 78.5 MiB of JavaScript heap, 166.0 → 170.8 geometries and 34.4 → 34.4 textures. A single launch took 8.68 → 10.84 seconds. Heap excludes graphics allocations. These short runs cannot establish sustained performance, launch time or battery impact.

## Flight retest

The first 12 poses included a 934 ms frame at the start. The retest used a separate launch, the fixed resident seed and four complete laps. Which page drew first at each pose switched each lap. The initial result above includes every sample, as does this retest. The highest Phase 12 time on the four laps was 355.5 ms. [Raw four-lap results](stable-low-flight.json).

| Trial | Pairs | Mean ms | Change | Median ms | Median paired change ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lap 1 | 12 | 288.9 → 255.6 | -11.6% | 288.3 → 255.2 | -16.2 | 8/12 |
| Lap 2 | 12 | 252.4 → 255.0 | +1.0% | 254.4 → 258.1 | +0.2 | 6/12 |
| Lap 3 | 12 | 269.9 → 279.3 | +3.5% | 277.3 → 283.4 | -3.8 | 7/12 |
| Lap 4 | 12 | 252.1 → 249.6 | -1.0% | 250.9 → 256.1 | -5.9 | 7/12 |
| All four | 48 | 265.8 → 259.9 | -2.2% | 269.8 → 266.8 | -3.5 | 28/48 |

## Low shader comparison

This comparison uses the original Phase 12 material (`9ac2db48c6`) on the left and the candidate Low material (`8fcc45c57f`) on the right. Everything else is held constant. There are twelve pairs per view. [Raw material comparison](direct-low.json).

| Trial | Pairs | Mean ms | Change | Median ms | Median paired change ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Horizon | 12 | 256.8 → 268.5 | +4.6% | 256.1 → 248.7 | -1.0 | 6/12 |
| Ground | 12 | 273.6 → 264.3 | -3.4% | 264.9 → 261.1 | -21.2 | 8/12 |
| Grove | 12 | 311.1 → 300.5 | -3.4% | 301.7 → 302.6 | +2.5 | 6/12 |
| First | 12 | 221.1 → 204.5 | -7.5% | 214.5 → 199.8 | -17.6 | 8/12 |
| Third | 12 | 245.6 → 237.1 | -3.4% | 240.6 → 233.7 | -5.6 | 8/12 |
| All five | 60 | 261.6 → 255.0 | -2.5% | 259.1 → 247.0 | -11.1 | 36/60 |

## Decision

Keep the Low change for this branch. The isolated comparison shows a 2.5% reduction in mean time over all five positions. The first-person view shows the largest benefit at 7.5%. The average at the opposite shore rose by 4.6% in that comparison, despite a slightly lower median. Software results fluctuate significantly between launches. The initial short captures, separate horizon trial and first flight still show slower frames. The longer five-view run, walking route and repeated flight show lower means. This leaves a real risk around distant foliage and first frames. Retain the measurement gates when combining the wildlife changes and repeat in Safari on hardware before making a performance claim.

## Matched images

| View | Phase 11 | Phase 12 · final Low |
| --- | --- | --- |
| Opposite bank | [![Opposite bank before](../before-low-horizon.jpg)](../before-low-horizon.jpg) | [![Opposite bank after](after-low-horizon.jpg)](after-low-horizon.jpg) |
| Ground | [![Ground before](../before-low-ground.jpg)](../before-low-ground.jpg) | [![Ground after](after-low-ground.jpg)](after-low-ground.jpg) |
| River grove | [![River grove before](../before-low-grove.jpg)](../before-low-grove.jpg) | [![River grove after](after-low-grove.jpg)](after-low-grove.jpg) |
| Animal eye | [![Animal eye before](../before-low-first.jpg)](../before-low-first.jpg) | [![Animal eye after](after-low-first.jpg)](after-low-first.jpg) |
| Chase | [![Chase before](../before-low-third.jpg)](../before-low-third.jpg) | [![Chase after](after-low-third.jpg)](after-low-third.jpg) |
| Walk 1 | [![Walk 1 before](paired-low-reference-walk-0.jpg)](paired-low-reference-walk-0.jpg) | [![Walk 1 after](paired-low-walk-0.jpg)](paired-low-walk-0.jpg) |
| Walk 9 | [![Walk 9 before](paired-low-reference-walk-8.jpg)](paired-low-reference-walk-8.jpg) | [![Walk 9 after](paired-low-walk-8.jpg)](paired-low-walk-8.jpg) |
| Walk 18 | [![Walk 18 before](paired-low-reference-walk-17.jpg)](paired-low-reference-walk-17.jpg) | [![Walk 18 after](paired-low-walk-17.jpg)](paired-low-walk-17.jpg) |
| Flight 1 | [![Flight 1 before](paired-low-flight-before-0.jpg)](paired-low-flight-before-0.jpg) | [![Flight 1 after](paired-low-flight-after-0.jpg)](paired-low-flight-after-0.jpg) |
| Flight 7 | [![Flight 7 before](paired-low-flight-before-6.jpg)](paired-low-flight-before-6.jpg) | [![Flight 7 after](paired-low-flight-after-6.jpg)](paired-low-flight-after-6.jpg) |
| Flight 12 | [![Flight 12 before](paired-low-flight-before-11.jpg)](paired-low-flight-before-11.jpg) | [![Flight 12 after](paired-low-flight-after-11.jpg)](paired-low-flight-after-11.jpg) |

## Reproduction

Run the two isolated fixtures using `python3 tests/through-wild-eyes-definitive/vegetation-preview.py --fixture` from each checkout and serving the output directories on separate localhost ports. Set `RONIN_URL` to the new build origin, `BASELINE_URL` to the Phase 11 origin and `SHOTS` to a scratch directory. For the last command point ORIGINAL_PHASE_12 at the first Phase 12 fixture on a third local origin.

```sh
export QUALITY=low
test_script=tests/through-wild-eyes-definitive/vegetation.cjs
RESEED_RESIDENTS=1 SAMPLES=42 VIEWS=horizon node "$test_script" controlled
RESEED_RESIDENTS=1 SAMPLES=12 VIEWS="horizon ground grove first third" node "$test_script" five
WALK=1 node "$test_script" paired
FLIGHT=1 node "$test_script" paired
RESEED_RESIDENTS=1 FLIGHT=1 FLIGHT_LAPS=4 node "$test_script" stable
BASELINE_URL="$ORIGINAL_PHASE_12" RESEED_RESIDENTS=1 SAMPLES=12 VIEWS="horizon ground grove first third" node "$test_script" direct
```

## Validation of the final fixture

- The browser checked the compiled Low shader for an actual discard before RGB decoding, the trilinear atlas filter, ground contact, shared geometry safety, atlas coverage, offline reload, cache and journal isolation, wind and disposal. The numeric vegetation checks and the Safari 15 and iOS 15 syntax checks passed. The first Phase 12 testing counts for placement, object retention and disposal were unchanged.
- Chromium passed the 64 gameplay combinations, seven tours, six film sizes, control checks, original-game smoke comparison, V3 import and offline WebGL 2 and 2D checks. WebKitGTK ran the unpacked ZIP in both tablet orientations, took off with simultaneous inputs, changed orientation, completed a guided day, saved the preference and reopened offline on Low. Both 390 and 1180 pixel gallery widths passed all 41 matched pairs.
- The concurrent mobile run had three timeouts in unrelated games. The same mobile test ran again with its own local server and no competing browser tests. All 57 protected pages passed both orientations, including all three former timeouts. All nine warm offline reloads and the separate cross-origin gesture checks passed.
- The Low path needs physical testing for warm and cold launches, slow frames on takeoff, scrolling and rotation, long flights, shimmer and offline recovery. Targets iPad mini 4 on iPadOS 15.8.x. Physical-device testing remains pending.

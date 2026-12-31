# Phase 17 · Beneath the gums

The [Phase 17 renderer](https://github.com/jktaruc/offline-games/commit/c4d6672a106019ccc113c3e02addec32e5d4cf9e) is a private vegetation review for Through Wild Eyes, built on `feature/ronin-vegetation`. The comparison starts at [Phase 16](https://github.com/jktaruc/offline-games/commit/e0dc00dcc18fbb694fd4a18dea0ea98cc242b43a) and compares fixture stamps `5e30d136f3` and `ffcea18de8`. The [renderer guide](../../../js/ronin-vegetation/README.md) describes the presets, storage formats and integration.

[![Phase 16 on the left and Phase 17 on the right, at the gum, in the fern bed and by the fallen limb](Understorey-comparison.jpg)](Understorey-comparison.jpg)

The most visible differences are between the clumps and around the log. The new leaf bed uses larger, paler curled leaves, darker creases, more twigs and irregular green patches. Damp recesses take less orange light. Fern leaflets have a more visible central rib and deeper shading on the underside. The trunk, shelf fungi, path, vegetation sites and camera are unchanged. The reference photos guided tone, shapes and distribution. No photo pixels or new external assets went into the game.

The ground remains a repeating surface. Very close to the camera some markings look soft and flat, the moss has no physical depth and isolated grass cards can show straight edges. The open park still has wider sight lines than the reference woodland. Low retains the sparse ground layer and lacks the extra small shrubs, stones and sticks on the richer presets.

## Performance

Chromium ran WebGL 2 with SwiftShader. The test fixed the time at 08:30 on 10 April 2026, placed the Australian white ibis and other residents consistently and checked the camera, orientation, field of view and tree levels. The 960 × 600 CSS viewport used a 614 × 384 drawing buffer on Low and 960 × 600 on the other presets. Each frame includes a synchronous pixel readback. Screenshots were encoded outside the timer. The builds alternated which one submitted a frame first.

The six Low views ran twice in separate browser processes, ten paired frames per pose per run. The repeat reversed the build launch order and the route. The table reads Phase 16 to Phase 17, so a negative change is faster. The [CSV](grass-measurements.csv) also gives the equivalent FPS, calculated as 1,000 divided by mean milliseconds. The short trials on the other presets use three pairs per view. These are software rendering checks. A phone or tablet has a different graphics processor, memory budget and thermal limits.

| Preset and scene | Pairs | Mean ms | Change | Median ms | Slowest ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 6 views | 60 | 204.7 → 209.0 | +2.1% | 198.9 → 204.4 | 308.0 → 356.5 | 32 |
| Medium · 7 views | 21 | 690.6 → 712.6 | +3.2% | 643.7 → 680.5 | 988.6 → 1,029.6 | 7 |
| High · 2 views | 6 | 2,096.5 → 2,132.5 | +1.7% | 2,079.1 → 2,144.8 | 2,376.2 → 2,369.1 | 1 |
| Ultra · 1 view | 3 | 3,067.5 → 3,003.5 | -2.1% | 3,034.1 → 2,992.3 | 3,302.9 → 3,088.6 | 2 |
| Low · two laps | 24 | 237.3 → 219.9 | -7.3% | 234.4 → 217.9 | 310.6 → 292.1 | 14 |
| Low · walk | 18 | 208.4 → 194.2 | -6.8% | 202.3 → 186.6 | 325.9 → 254.1 | 12 |
| Low reversed · 6 views | 60 | 201.5 → 190.9 | -5.3% | 201.6 → 192.7 | 357.7 → 326.7 | 38 |
| Low pooled · 6 views | 120 | 203.1 → 200.0 | -1.5% | 200.9 → 196.2 | 357.7 → 356.5 | 70 |

### Low cameras

| Low view | Initial mean ms | Repeat mean ms | Equal weighting ms | Change |
| --- | ---: | ---: | ---: | ---: |
| Dry verge | 220.0 → 230.6 | 200.4 → 203.9 | 210.2 → 217.3 | +3.4% |
| Open slope | 178.5 → 167.4 | 166.4 → 154.9 | 172.5 → 161.1 | -6.6% |
| Worn path | 218.4 → 216.6 | 197.8 → 191.9 | 208.1 → 204.3 | -1.8% |
| Animal eye | 182.2 → 201.1 | 182.4 → 167.2 | 182.3 → 184.2 | +1.0% |
| Chase | 235.1 → 252.2 | 227.9 → 227.9 | 231.5 → 240.1 | +3.7% |
| At the roots | 193.7 → 186.0 | 234.2 → 199.5 | 214.0 → 192.8 | -9.9% |
| Overall | 204.7 → 209.0 | 201.5 → 190.9 | 203.1 → 200.0 | -1.5% |

Across both orders Low averaged 1.5% less time on the static views, with 70 of 120 pairs faster. Launch order affected the result. The first order took 2.1% more time and the reverse took 5.3% less. The walk improved by 6.8% and two river flights by 7.3%. The 18-step walk crossed 13 detail boundaries without shifts or vanishing and returning plants. The paired paths match in plant counts. Draw calls and triangles matched across the stills. Moving cases include tree refreshes.

The three positions with higher combined means received a second test, using 32 pairs in each order per camera. Both runs include the first timed frame after loading each pose. The p95 column gives the 95th percentile using the nearest rank. See [all 192 pairs](low-camera-check.csv), the [first order](focus-low.json) and [reverse order](alternate-low.json). In the reverse JSON the keys follow launch order, so read after as Phase 16 and before as Phase 17. The combined CSV always labels the actual phases.

| Low camera | Frames per build | First test ms | Reversed ms | Mean ms | Change | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chase | 64 | 202.5 → 206.7 | 206.6 → 196.3 | 204.5 → 201.5 | -1.5% | 202.3 → 196.8 | 248.6 → 270.1 |
| Animal eye | 64 | 178.0 → 165.3 | 179.8 → 159.5 | 178.9 → 162.4 | -9.2% | 177.4 → 160.4 | 236.9 → 191.6 |
| Dry verge | 64 | 191.9 → 188.6 | 189.7 → 181.6 | 190.8 → 185.1 | -3.0% | 189.6 → 187.5 | 248.1 → 235.2 |
| All three | 192 | 190.8 → 186.9 | 192.0 → 179.1 | 191.4 → 183.0 | -4.4% | 191.0 → 182.8 | 248.6 → 235.2 |

Across the longer check Low took 4.4% less time overall. The animal-eye view and the dry verge improved in both launch orders. Chase is mixed. Its overall mean fell 1.5%, but the first order was slower, and p95 went from 248.6 to 270.1 ms. Occasional chase hitches remain an open issue. The longer test complements the original six-camera run and does not replace it. The results support a reduction in typical software rendering time. Performance on a real tablet remains unknown.

### Render resources

| Preset | Calls | Triangles | Textures | Geometries | JS heap MiB | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 82.7 → 82.7 | 237,479 → 237,479 | 35.2 → 33.5 | 134.3 → 123.0 | 77.3 → 67.0 | 5.33 → 10.16 |
| Medium | 134.1 → 134.1 | 393,889 → 393,889 | 47.6 → 47.6 | 190.3 → 190.3 | 90.1 → 82.7 | 6.09 → 9.94 |
| High | 270.5 → 270.5 | 1,264,337 → 1,264,337 | 53.5 → 53.5 | 155.0 → 155.0 | 105.7 → 103.3 | 6.10 → 10.18 |
| Ultra | 347.0 → 347.0 | 2,181,759 → 2,181,759 | 54.0 → 54.0 | 195.0 → 195.0 | 115.2 → 120.4 | 5.99 → 10.85 |

These are means across the original stills for each preset. The heap samples use Chromium's live estimate and include allocations that may later be collected. Ready time is a single initialisation reading. Phase 17 started the first browser tab in these rows and paid the first WebGL startup cost. The reversed Low launch recorded 10.055 s for Phase 16 and 5.237 s for Phase 17. The table cannot establish a startup regression by itself.

Low decodes both generated terrain tiles once, applies the broad light variation at terrain vertices and avoids setting up empty tree batches. The loaded geometry count fell by 10 to 14 across the Low captures. Full per-pixel path masks, native grass sites, animal clearance and the drawing buffer size are preserved. The Medium and High stills took 3.2% and 1.7% more time respectively. Check those views on hardware before integration. The single Ultra scene is too small a sample for a performance conclusion.

## Ultra storage

| Ultra scene | JS before | JS after | Backing before | Backing after | Instances before | Instances after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Verge | 23.94 | 23.96 | 73.11 | 66.26 | 4.62 | 0.76 |
| Lap 1 | 24.21 | 24.25 | 73.11 | 66.31 | 4.62 | 0.81 |
| Lap 2 | 24.49 | 24.53 | 73.11 | 66.31 | 4.62 | 0.81 |
| Lap 3 | 24.51 | 24.56 | 73.11 | 66.31 | 4.62 | 0.81 |
| Lap 4 | 24.56 | 24.58 | 73.11 | 66.31 | 4.62 | 0.81 |

All numbers are MiB after forced collection except the instance columns, which are exact array lengths converted to MiB. Instance attributes are already included in backing storage. Do not add the two columns. The original Ultra screenshot estimate rose from 115.2 to 120.4 MiB. The largest pre-collection JS sample in the separate route also rose, from 36.88 to 41.89 MiB. Transient pressure still needs attention on devices.

At lap four the retained JS difference was just 0.02 MiB. Backing storage dropped by 6.80 MiB. Ground instance attributes went from 4,843,584 to 852,672 bytes, an 82.4% reduction. Their capacity stabilised after lap one. The test also saw the same 195 geometries and 54 textures. Each lap made 13 forced vegetation updates at turns and cuts, then rendered the original verge and collected garbage. All 52 updates agreed on instance counts and cached tile counts. The median CPU rebuild took 9.20 ms before and 8.35 ms after. These updates do not represent 52 rendered frames or a sustained flight.

The changes pack four land sites per byte, keep runs of terrain indices for restoration and release old instance buffers when capacity grows. The implementation retains the original per-layer limits. A denser route may grow additional buffers. The [raw Phase 16 measurements](base-ultra-memory.json), [Phase 17 measurements](final-ultra-memory.json) and [CSV](ultra-memory.csv) use the DevTools Runtime heap and backing storage counters. These do not capture full browser memory, GPU residency or maximum memory during loading.

## Validation and integration

[![Live game review in landscape, first person, flight and portrait](Live-walk.jpg)](Live-walk.jpg)

- [Automated test record](automated-checks.txt), [live frames](live.json) and [ibis playtest](ibis-route.json). The live proof is separate from the frozen benchmark. It includes the HUD, motion and resolution changes.
- The browser tests cover all seven species, story and free play, tours and playback, touch input, turning the camera, transitions between orientations, restoration after disposal, save persistence, and warm offline launches in 3D and fallback mode. The new WebGL check draws an instance, grows its buffers and reads both colours from the next rendered image. The grid tests also exercise the packed land classes and all 256 colour levels.
- Desktop WebKitGTK uses a software display. Its tablet-sized viewports exercise a separate engine. The Safari 15 build check covers syntax. Neither verifies iPadOS Safari. Test actual iPad mini 4 hardware on Low, including a sustained trip, quick camera cuts, multitouch, portrait rotation, title reload and a launch without network. On current hardware measure Ultra with the wildlife upgrade enabled, including peak GPU and process memory, thermal throttling and performance through several journeys. The 30 and 60 FPS goals remain open.
- Changes stay within `js/ronin-vegetation`, vegetation tests and review files. There are no edits to the host scene, wildlife, cameras, gameplay, graphics controls, asset loader, journal, mobile protections or service worker. Both original games are untouched. Refresh the tree batches before the vegetation update, including after a camera cut. Read `zoneAt` for new land queries. Never retain a reference to the previous instance attributes across a batch update.
- The integration risk is any other change to the same shader hooks, test fixtures or terrain/instance readers. Bring the vegetation files and tests across together in the future integration checkout. Keep the separate wildlife budget. Regenerate the combined worker and module stamps once as described in the renderer guide, then repeat the device and gameplay runs. Do not transplant private cache names. This branch is unmerged. The repository publishes Pages from main, so this preview is packaged locally under `through-wild-eyes-vegetation/`.

## Repeating these checks

In isolated checkouts of the two revisions build fixtures with `python3 tests/through-wild-eyes-definitive/vegetation-preview.py --fixture` and serve the returned folders separately. Use port 8890 for Phase 16 and 8891 for Phase 17. The new test driver can measure either build. Use a separate output folder for any rerun.

```sh
export RONIN_URL=http://localhost:8891 BASELINE_URL=http://localhost:8890
export SHOTS=../phase17-check RESEED_RESIDENTS=1
T=tests/through-wild-eyes-definitive
QUALITY=low PAIRED_STILLS=1 SAMPLES=10 VIEWS="verge bank meadow first third floor" node "$T/vegetation.cjs" trial
QUALITY=low BASELINE_URL=http://localhost:8891 RONIN_URL=http://localhost:8890 SAMPLES=10 VIEWS="floor third first meadow bank verge" node "$T/vegetation.cjs" mirror
QUALITY=low WALK=1 node "$T/vegetation.cjs" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=2 node "$T/vegetation.cjs" trial
QUALITY=medium PAIRED_STILLS=1 SAMPLES=3 VIEWS="floor shade log verge meadow first third" node "$T/vegetation.cjs" trial
QUALITY=high PAIRED_STILLS=1 SAMPLES=3 VIEWS="verge floor" node "$T/vegetation.cjs" trial
QUALITY=ultra PAIRED_STILLS=1 SAMPLES=3 VIEWS=verge node "$T/vegetation.cjs" trial
unset BASELINE_URL
QUALITY=ultra VEGETATION_MEMORY=1 RONIN_URL=http://localhost:8890 node "$T/vegetation.cjs" base
QUALITY=ultra VEGETATION_MEMORY=1 node "$T/vegetation.cjs" final
node "$T/vegetation-grid.mjs"
node "$T/vegetation-checks.cjs"
```

For the extra Low checks set `SAMPLES=32` with `PAIRED_STILLS=1` and use `third first verge` in the first order and `verge first third` in the reverse order.

### Raw captures

- Low · [Phase 16](trial-low-before.json) · [Phase 17](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 16](trial-medium-before.json) · [Phase 17](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 16](trial-high-before.json) · [Phase 17](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 16](trial-ultra-before.json) · [Phase 17](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low repeat across all six views with raw keys reversed](mirror-low.json)

| Preset and camera | Phase 16 | Phase 17 |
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

# Phase 13 · Gum sprays and distant crowns

The [Phase 12 Low follow-up](../habitat/low/README.md) was the baseline on `feature/ronin-vegetation` at `e2d9ba1fdd17bbfc840ceeef865eee748d8ff0d0`. Its local fixture was `8fcc45c57f`. The new fixture is `0132ac9288`. Both were made from the isolated vegetation worktree with the same builder. No production game, save, shared loader, mobile code or service-worker source changed.

## What to look for

- **At branch height.** The fans at the lower right of the gum split into smaller shoots with curved, two-tone leaves. Each tree form has two seeded sprays in one texture. Both detail levels share the same pair. The geometry, trunk and branch attachments stay in place.
- **From above.** Look for gaps through the outer leaves and the lighter folds on exposed leaf tips. The canopy still uses overlapping planes. Thin edges and angular branches can be visible from below or very close up.
- **Across the river.** Compare the open spaces under the crowns to either side of the trunks. Each of the fifteen baked silhouettes now has its own widest height and separate left and right tapers. They still face the camera and look soft under magnification. These are the existing park trees at their mapped positions. This pass leaves the grass, fern beds, logs, paths and water alone.

The [renderer guide](../../../js/ronin-vegetation/README.md) covers the original procedural artwork, existing local CC0 texture sources, placement, presets, fallback and cleanup. No new external assets or network dependencies were added.

## Performance

Chromium and SwiftShader in WebGL 2 at 960 × 600 CSS pixels. Low used pixel ratio 0.64 and other presets used 1. Each game held an ibis at 08:30 Sydney time on 10 April, using the same resident-animal seed. The harness checked camera positions, heading, field of view and visible tree counts. Both builds remained loaded. After a warm-up at each pose, the benchmark alternated which build drew first. The timer includes the scene render and one synchronous pixel readback. Image encoding is outside the timed portion.

| Preset and scene | Pairs | Mean ms | Change | Median ms | Slowest ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 6 views | 60 | 250.7 → 251.6 | +0.4% | 246.8 → 244.8 | 344.9 → 428.5 | 34 |
| Medium · 12 views | 36 | 851.1 → 855.9 | +0.6% | 876.8 → 881.3 | 1,318.5 → 1,259.2 | 16 |
| High · 2 views | 2 | 2,214.1 → 2,303.9 | +4.1% | 2,214.1 → 2,303.9 | 2,493.9 → 2,666.0 | 0 |
| Ultra · 1 view | 1 | 7,128.8 → 6,167.7 | -13.5% | 7,128.8 → 6,167.7 | 7,128.8 → 6,167.7 | 1 |
| Low · four laps | 48 | 260.7 → 261.8 | +0.4% | 261.5 → 261.0 | 342.4 → 412.6 | 21 |
| Low · walk | 18 | 225.8 → 212.1 | -6.1% | 218.3 → 201.1 | 329.9 → 247.0 | 11 |
| Low repeat · Across the river | 32 | 239.1 → 246.5 | +3.1% | 227.7 → 240.3 | 436.1 → 352.8 | 11 |
| Low repeat · Chase | 32 | 260.2 → 258.0 | -0.8% | 251.4 → 245.3 | 362.1 → 457.7 | 14 |
| Low repeat · At branch height | 32 | 316.6 → 315.0 | -0.5% | 312.4 → 299.8 | 438.4 → 485.9 | 17 |
| Medium repeat · Chase | 10 | 938.7 → 979.5 | +4.3% | 949.9 → 983.4 | 1,015.3 → 1,143.7 | 2 |
| Medium repeat · Animal eye | 10 | 919.7 → 923.0 | +0.4% | 857.0 → 881.4 | 1,164.2 → 1,081.9 | 4 |

Negative changes mean shorter frame times. The main Low trials have ten pairs per view, Medium three, High and Ultra one. The last two presets have too few samples for speed claims. Each movement test includes tree visibility updates. The four flight laps reverse the order at every pose and again at the start of each lap. The walkers move through the same 18 poses at a height of 85 cm, with a held simulation. All 17 grass changes kept their bases fixed with no disappearances followed by returns.

### Costs and caveats

| Preset | Calls | Triangles | Textures | Geometries | JS heap MiB | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 99.3 → 99.3 | 251,678 → 251,678 | 35.2 → 35.2 | 191.8 → 191.8 | 73.4 → 69.4 | 6.28 → 12.02 |
| Medium | 133.3 → 133.3 | 411,345 → 411,345 | 49.3 → 49.3 | 268.4 → 268.4 | 85.2 → 83.0 | 6.39 → 11.84 |
| High | 193.5 → 193.5 | 1,298,360 → 1,298,360 | 52.0 → 52.0 | 115.0 → 115.0 | 116.8 → 94.4 | 6.66 → 10.48 |
| Ultra | 496.0 → 496.0 | 3,604,613 → 3,604,613 | 61.0 → 61.0 | 243.0 → 243.0 | 125.4 → 103.6 | 6.89 → 11.34 |

Stationary values are averages across poses. Heap is JavaScript memory and excludes GPU storage. Texture and geometry counts are live renderer objects. The new leaf images reduce estimated RGBA8 storage including mipmaps from 1.67 to 1.58 MiB on Low and 3.75 to 3.33 MiB on the other presets. The 960 × 576 distant atlas shrank from 125,436 to 120,200 compressed bytes. It keeps the same decoded size.

All fifteen fitted shapes use less area. For a normalised height of one, multiply half of each side’s width by one plus the height-weighted mean of its foot and tip scales, then add both sides. Equal weighting of the fifteen views gave 0.7433 → 0.6187, a 16.8% reduction. This estimates the shape in the model plane. Screen coverage varies by projection and the amount of foliage behind other objects.

Mean time over the main trials changed by +0.4% on Low and +0.6% on Medium. Walking improved, while the repeated Low horizon averaged 3.1% longer. The shorter horizon sample had been 0.3% quicker. The first Low chase sample rose 4.6% and the longer retest fell 0.8%. Medium chase and animal eye initially rose 10.6% and 4.1% over three draws per view. The separate ten-pair runs changed by +4.3% and +0.4% respectively. These timings are noisy. A consistent horizon speedup and stable frame rates on mobile remain unproven.

### Launch order

The main captures opened Phase 13 first and Phase 12 second in a new Chromium process for each preset. Ready time includes navigation and scene preparation, before the held draws. Separate launches reversed that order for Low and Medium.

| Preset | Phase 12 as first tab | Phase 12 as second | Phase 13 as first | Phase 13 as second |
| --- | ---: | ---: | ---: | ---: |
| [Low](launch-low.json) | 13.13 s | 6.28 s | 12.02 s | 6.29 s |
| [Medium](launch-medium.json) | 12.07 s | 6.39 s | 11.84 s | 6.44 s |

The longer startup followed whichever build opened first. Both second tabs took about 6.3–6.4 seconds. This small check separates first-tab and second-tab observations. It cannot predict starting time from the iPad home screen.

## Checks and integration

- The browser validated the actual cutouts at both detail levels, the GPU shader hooks, the alpha borders on all fifteen distant tree views and disposal of the local atlas. Each cutout contained a distinct amount of foliage. At the Low resolution the two tall gum images cover 25.8% and 27.8% of their tiles. Coverage across all species ranged from 19.7% to 41.5%.
- Across 12,368 plant contacts at eight locations, the maximum base offset was 1.401 cm. Repeated visits held at 189 geometries and 40 textures, with 166 and 25 remaining in the host after disposal. This sample cannot exclude longer-term leaks. The static vegetation tests checked unknown geometry, thinning, deterministic cell assignment, source restoration, lighting, ground masks and 219,809 terrain visibility cases.
- The iOS 15 and Safari 15 syntax checks, save importer and offline manifest checks passed. All 42 pairs in the offline comparison gallery loaded with the controls at 390 and 1190 CSS pixels. The gallery adds all 18 walking positions to the 21 still views and three flight positions. This page includes the start, midpoint and end of the walk.
- The game harness passed 64 mode and animal combinations, including takeoff, swimming, climbing, input release, social behaviour and the complete flying-fox river adventure. The seven guided days, pause, playback speeds, replay, captions at six viewport sizes and saved preference passed. The original, beta, V3 and isolated Definitive games also launched in the comparison smoke test.
- Chromium reopened the 3D scene and the labelled 2D fallback offline and checked the isolated cache and journal. The mobile suite tested 57 protected pages in portrait and landscape and nine warm offline reloads. It exercised rapid taps, pinch, simultaneous input, cancellation and menu editing, including the cross-origin frame.
- The unpacked ZIP ran under Linux WebKitGTK on a virtual display. Two synthetic contacts steered and launched a flying fox at 1024 × 768. Rotation to 768 × 1024 released controls. The test scrolled the menu, finished a guided day, saved the subtitle setting and reloaded Low offline with the new 960 px atlas. No physical Apple or Android device was used.


The current Pages workflow publishes through main. No merge or deployment is part of this phase. The private preview uses the `through-wild-eyes-vegetation/` path, a separate journal and worker scope, and a new content stamp. Avoid copying test aliases or test keys into a production build.

1. Bring `crowns.js`, `foliage.js`, `ridge.js` and `ridge.webp` over together. Keep the destination's woodland adapter and animal proximity, camera fade, grip and wind hooks. The seven numbers describing each cell must match its image. No new gameplay contacts are attached to foliage.
2. The separate visual-overhaul entry has its own copy of these shaders. Reconcile foliage code manually. Keep its animal contact and wind integrations when applying the changes. Do not replace that entry with this test fixture. This phase needs no wildlife import or change to shared rendering infrastructure.
3. Rebuild the destination manifest and imports using its normal build process. Repeat the perching, wind, camera and motion tests after combining the branches. Measure long flights, warm launch, thermal stability, two-thumb controls and offline recovery in Safari on a physical iPad mini 4 with iPadOS 15.8.x. Check 60 FPS on capable devices and aim for 30 FPS sustained on the Low target. The 3D engine requires WebGL 2. Keep the existing labelled 2D fallback.

## Reproduce the comparison

Make an isolated fixture from each commit with `python3 tests/through-wild-eyes-definitive/vegetation-preview.py --fixture`. Serve their output directories from two private localhost ports. Run the Phase 13 driver against both servers. These commands assume the reference server on 8840 and the new server on 8841. Run measurements without competing browser tests.

```sh
export BASELINE_URL=http://localhost:8840 RONIN_URL=http://localhost:8841
export RESEED_RESIDENTS=1 SHOTS=/tmp/canopy-captures
driver=tests/through-wild-eyes-definitive/vegetation.cjs
PAIRED_STILLS=1 QUALITY=low SAMPLES=10 VIEWS="horizon sprig grove first third highbank" node "$driver" trial
PAIRED_STILLS=1 QUALITY=medium SAMPLES=3 VIEWS="sprig fork aerial sun shade canopy grove horizon ground first third highbank" node "$driver" trial
QUALITY=low FLIGHT=1 FLIGHT_LAPS=4 node "$driver" trial
QUALITY=low WALK=1 node "$driver" trial
PAIRED_STILLS=1 QUALITY=high SAMPLES=1 VIEWS="sprig aerial" node "$driver" trial
PAIRED_STILLS=1 QUALITY=ultra SAMPLES=1 VIEWS=sun node "$driver" trial
QUALITY=low SAMPLES=32 VIEWS="horizon third sprig" node "$driver" repeat
QUALITY=medium SAMPLES=10 VIEWS="third first" node "$driver" repeat
QUALITY=low REVERSE_BOOT=1 node "$driver" launch
QUALITY=medium REVERSE_BOOT=1 node "$driver" launch
```

## Measurements and matched images

- Low · [Phase 12](trial-low-before.json) · [Phase 13](trial-low-after.json) · [Pairs](trial-low.json)
- Medium · [Phase 12](trial-medium-before.json) · [Phase 13](trial-medium-after.json) · [Pairs](trial-medium.json)
- High · [Phase 12](trial-high-before.json) · [Phase 13](trial-high-after.json) · [Pairs](trial-high.json)
- Ultra · [Phase 12](trial-ultra-before.json) · [Phase 13](trial-ultra-after.json) · [Pairs](trial-ultra.json)
- Low movement · [Flight](trial-low-flight.json) · [Walk before](trial-low-reference-walk.json) · [Walk after](trial-low-walk.json)
- [Low repeat](repeat-low.json)
- [Medium repeat](repeat-medium.json)

| Preset and camera | Phase 12 | Phase 13 |
| --- | --- | --- |
| Low · Across the river | [![Low · Across the river · Before](trial-low-before-horizon.jpg)](trial-low-before-horizon.jpg) | [![Low · Across the river · After](trial-low-after-horizon.jpg)](trial-low-after-horizon.jpg) |
| Low · At branch height | [![Low · At branch height · Before](trial-low-before-sprig.jpg)](trial-low-before-sprig.jpg) | [![Low · At branch height · After](trial-low-after-sprig.jpg)](trial-low-after-sprig.jpg) |
| Low · Paperbarks | [![Low · Paperbarks · Before](trial-low-before-grove.jpg)](trial-low-before-grove.jpg) | [![Low · Paperbarks · After](trial-low-after-grove.jpg)](trial-low-after-grove.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](trial-low-before-first.jpg)](trial-low-before-first.jpg) | [![Low · Animal eye · After](trial-low-after-first.jpg)](trial-low-after-first.jpg) |
| Low · Chase | [![Low · Chase · Before](trial-low-before-third.jpg)](trial-low-before-third.jpg) | [![Low · Chase · After](trial-low-after-third.jpg)](trial-low-after-third.jpg) |
| Low · River corridor | [![Low · River corridor · Before](trial-low-before-highbank.jpg)](trial-low-before-highbank.jpg) | [![Low · River corridor · After](trial-low-after-highbank.jpg)](trial-low-after-highbank.jpg) |
| Medium · At branch height | [![Medium · At branch height · Before](trial-medium-before-sprig.jpg)](trial-medium-before-sprig.jpg) | [![Medium · At branch height · After](trial-medium-after-sprig.jpg)](trial-medium-after-sprig.jpg) |
| Medium · Under a fork | [![Medium · Under a fork · Before](trial-medium-before-fork.jpg)](trial-medium-before-fork.jpg) | [![Medium · Under a fork · After](trial-medium-after-fork.jpg)](trial-medium-after-fork.jpg) |
| Medium · From above | [![Medium · From above · Before](trial-medium-before-aerial.jpg)](trial-medium-before-aerial.jpg) | [![Medium · From above · After](trial-medium-after-aerial.jpg)](trial-medium-after-aerial.jpg) |
| Medium · Sunlit gum | [![Medium · Sunlit gum · Before](trial-medium-before-sun.jpg)](trial-medium-before-sun.jpg) | [![Medium · Sunlit gum · After](trial-medium-after-sun.jpg)](trial-medium-after-sun.jpg) |
| Medium · Fern bed | [![Medium · Fern bed · Before](trial-medium-before-shade.jpg)](trial-medium-before-shade.jpg) | [![Medium · Fern bed · After](trial-medium-after-shade.jpg)](trial-medium-after-shade.jpg) |
| Medium · Looking up | [![Medium · Looking up · Before](trial-medium-before-canopy.jpg)](trial-medium-before-canopy.jpg) | [![Medium · Looking up · After](trial-medium-after-canopy.jpg)](trial-medium-after-canopy.jpg) |
| Medium · Paperbarks | [![Medium · Paperbarks · Before](trial-medium-before-grove.jpg)](trial-medium-before-grove.jpg) | [![Medium · Paperbarks · After](trial-medium-after-grove.jpg)](trial-medium-after-grove.jpg) |
| Medium · Across the river | [![Medium · Across the river · Before](trial-medium-before-horizon.jpg)](trial-medium-before-horizon.jpg) | [![Medium · Across the river · After](trial-medium-after-horizon.jpg)](trial-medium-after-horizon.jpg) |
| Medium · At the roots | [![Medium · At the roots · Before](trial-medium-before-ground.jpg)](trial-medium-before-ground.jpg) | [![Medium · At the roots · After](trial-medium-after-ground.jpg)](trial-medium-after-ground.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](trial-medium-before-first.jpg)](trial-medium-before-first.jpg) | [![Medium · Animal eye · After](trial-medium-after-first.jpg)](trial-medium-after-first.jpg) |
| Medium · Chase | [![Medium · Chase · Before](trial-medium-before-third.jpg)](trial-medium-before-third.jpg) | [![Medium · Chase · After](trial-medium-after-third.jpg)](trial-medium-after-third.jpg) |
| Medium · River corridor | [![Medium · River corridor · Before](trial-medium-before-highbank.jpg)](trial-medium-before-highbank.jpg) | [![Medium · River corridor · After](trial-medium-after-highbank.jpg)](trial-medium-after-highbank.jpg) |
| High · At branch height | [![High · At branch height · Before](trial-high-before-sprig.jpg)](trial-high-before-sprig.jpg) | [![High · At branch height · After](trial-high-after-sprig.jpg)](trial-high-after-sprig.jpg) |
| High · From above | [![High · From above · Before](trial-high-before-aerial.jpg)](trial-high-before-aerial.jpg) | [![High · From above · After](trial-high-after-aerial.jpg)](trial-high-after-aerial.jpg) |
| Ultra · Sunlit gum | [![Ultra · Sunlit gum · Before](trial-ultra-before-sun.jpg)](trial-ultra-before-sun.jpg) | [![Ultra · Sunlit gum · After](trial-ultra-after-sun.jpg)](trial-ultra-after-sun.jpg) |
| Low · flight 1 | [![Low · flight 1 · Before](trial-low-flight-before-36.jpg)](trial-low-flight-before-36.jpg) | [![Low · flight 1 · After](trial-low-flight-after-36.jpg)](trial-low-flight-after-36.jpg) |
| Low · flight 7 | [![Low · flight 7 · Before](trial-low-flight-before-42.jpg)](trial-low-flight-before-42.jpg) | [![Low · flight 7 · After](trial-low-flight-after-42.jpg)](trial-low-flight-after-42.jpg) |
| Low · flight 12 | [![Low · flight 12 · Before](trial-low-flight-before-47.jpg)](trial-low-flight-before-47.jpg) | [![Low · flight 12 · After](trial-low-flight-after-47.jpg)](trial-low-flight-after-47.jpg) |
| Low · walk 1 | [![Low · walk 1 · Before](trial-low-reference-walk-0.jpg)](trial-low-reference-walk-0.jpg) | [![Low · walk 1 · After](trial-low-walk-0.jpg)](trial-low-walk-0.jpg) |
| Low · walk 9 | [![Low · walk 9 · Before](trial-low-reference-walk-8.jpg)](trial-low-reference-walk-8.jpg) | [![Low · walk 9 · After](trial-low-walk-8.jpg)](trial-low-walk-8.jpg) |
| Low · walk 18 | [![Low · walk 18 · Before](trial-low-reference-walk-17.jpg)](trial-low-reference-walk-17.jpg) | [![Low · walk 18 · After](trial-low-walk-17.jpg)](trial-low-walk-17.jpg) |

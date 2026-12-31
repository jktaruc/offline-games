# Parramatta Park vegetation study

[Phase 20 light through the canopy](filtered/README.md) compares High and Ultra frame times against both earlier builds, checks shadow coverage pixel by pixel and follows a ten-minute ground walk.

[Phase 19 tree visibility and filtered light](woodlight/README.md) compares the new forest floor and crowns, Low walking and flight, pixel parity, retained memory and the sources of geometry growth during live play.

[Phase 18 woodland and movement study](gully/README.md) compares the fern bed, fallen wood, grass and distant trees, with repeated frame timings, root allocations, Ultra memory and a ten-minute playtest.

[Phase 17 understorey and memory study](shade/README.md) covers Low frame times in both launch orders, repeated Ultra memory measurements, matched screenshots and live gameplay.

[Phase 16 grass and meadow comparison](grassland/README.md) covers sloping ground, grass silhouettes, the transition to flat turf and paired walking and flight trials.

[Phase 15 forest floor and distant trees](duff/README.md) compares the leaf bed, fallen wood, river views and movement through the trees.

[Phase 14 woodland light](sunbreak/README.md) compares canopy depth, filtered sunlight on ferns and grass, and the riverbank at three times of day.

[Phase 13 canopy comparison](sprays/README.md) covers the new leaf sprays, asymmetrical distant tree shapes and matched performance trials.

[Phase 12 habitat comparison](habitat/README.md) follows the lower branches, riverbank, fern beds and ground detail from morning to late afternoon.

[Phase 11 woodland comparison](woodland/README.md) covers the photographed surface details, three rotations per tree type, moving routes and integration checks.

**[Review the forest light upgrade across all four presets and two walking trials](forest/README.md).**

**[Compare canopy lighting, the forest floor and a moving camera across nineteen matched views](canopy/README.md).**

**[Compare grass and distant foliage across sixteen matched views](edges/README.md).**

**[View the follow-up study with twelve matched comparisons and the updated measurements](refinement/README.md).** This page records the first study.

Branch `feature/ronin-vegetation` starts at `73e82d7ebb4948286390a6e981e2fce1c27dcf2c`. The private test build is `a6576fb8ee`. The source tree intentionally leaves production build stamps alone. [Generation and integration instructions](../../js/ronin-vegetation/README.md) cover the disposable build, its independent cache and the final rebuild after integration.

## The same grove, before and after

Select either capture for the full image. The ibis is at (111.4, 172.8) beside the spreading gum at (109.4, 168), on the modelled slope above the river. The benchmark uses the same Sydney morning on 10 April at 08:30, the same camera transforms and a fixed random seed. The close ground and upward views are inspection cameras. The other three use the game's camera rig. The UI is excluded by reading the canvas directly.

| View | Baseline | Vegetation |
| --- | --- | --- |
| Ground · Medium | [![Old ground](baseline-medium-ground.jpg)](baseline-medium-ground.jpg) | [![Fern, gum base and litter](upgraded-medium-ground.jpg)](upgraded-medium-ground.jpg) |
| Ibis · Medium | [![Old chase](baseline-medium-third.jpg)](baseline-medium-third.jpg) | [![Ibis in grass](upgraded-medium-third.jpg)](upgraded-medium-third.jpg) |
| Animal eye · Medium | [![Old eye view](baseline-medium-first.jpg)](baseline-medium-first.jpg) | [![Low vegetation and scattered debris](upgraded-medium-first.jpg)](upgraded-medium-first.jpg) |
| Looking up · Medium | [![Old canopy](baseline-medium-canopy.jpg)](baseline-medium-canopy.jpg) | [![Bark and leaf sprays](upgraded-medium-canopy.jpg)](upgraded-medium-canopy.jpg) |
| Aerial · Medium | [![Old aerial](baseline-medium-aerial.jpg)](baseline-medium-aerial.jpg) | [![Overlapping crowns](upgraded-medium-aerial.jpg)](upgraded-medium-aerial.jpg) |
| Ibis · Low | [![Old Low](baseline-low-third.jpg)](baseline-low-third.jpg) | [![Reduced tufts](upgraded-low-third.jpg)](upgraded-low-third.jpg) |
| Animal eye · Low | [![Old Low first person](baseline-low-first.jpg)](baseline-low-first.jpg) | [![Reduced first-person detail](upgraded-low-first.jpg)](upgraded-low-first.jpg) |

### Visual review

The initial renderer reused a single set of blade offsets every 12 m. Low had no blade pass. The placement mask covered only the central detailed terrain. Litter consisted of plain flat rectangles, and a previous sparse tile's live count could cap later litter. Leaf cards lost coverage as their alpha mip levels changed. Smooth trunk bases stood out against a uniform soil surface.

The references informed the arched fern fronds, lighter tips, darker root contacts and patches of filtered light. The actual park has maintained lawns and open gum stands. These remain open. New leaf sprays reveal twig structure and give the paperbark canopy greater coverage from above. Up close, the chase camera still frames the ibis and the eye view has a clear line of sight. The first trial left large empty areas between grass clumps. A second pass increased sheltered density, separated the fern leaflets and toned down bright turf. Ground cover was tested around this grove before enabling it throughout eligible park terrain.

Remaining visual limits include distant flat tree impostors, a visible bark seam on the benchmark gum, some foliage shimmer, and occasional changes in tuft silhouette near the geometry switch. Shadows beneath the crowns combine an approximate shade map with preset-dependent real shadow maps. The reference photos are visual direction only. No photo pixels are included.

## Rendering measurements

Chromium 156.0.8078.79, WebGL 2 with SwiftShader, 960 × 600 CSS pixels, locked pixel ratio of 1 for Medium and 0.64 for Low. The game clock and movement are held for comparison. Each cell gives baseline → vegetation. The frame sample averages three renders following a warm-up, with a synchronous single-pixel GPU readback each frame. FPS is the reciprocal of the mean time. These are short software rendering measurements. Device frame rates, VRAM and sustained thermals remain unknown.

| Preset and camera | Frame ms | FPS | Calls | Triangles | JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low chase | 409 → 433 | 2.45 → 2.31 | 74 → 95 | 313,688 → 321,234 | 65.45 → 67.87 |
| Low eye | 353 → 400 | 2.83 → 2.50 | 62 → 83 | 296,516 → 304,032 | 66.92 → 69.65 |
| Medium ground | 1,684 → 1,865 | 0.59 → 0.54 | 116 → 93 | 610,508 → 605,055 | 65.94 → 81.24 |
| Medium chase | 1,502 → 1,670 | 0.67 → 0.60 | 138 → 115 | 676,534 → 674,586 | 67.69 → 83.96 |
| Medium eye | 1,269 → 1,512 | 0.79 → 0.66 | 114 → 91 | 645,296 → 643,615 | 65.78 → 73.31 |
| Medium canopy | 610 → 782 | 1.64 → 1.28 | 47 → 54 | 555,650 → 553,293 | 65.70 → 73.55 |
| Medium aerial | 1,272 → 1,598 | 0.79 → 0.63 | 79 → 79 | 669,982 → 670,046 | 65.76 → 73.62 |

One navigation-to-start observation took 9.29 → 5.86 seconds on Low and 5.76 → 14.75 seconds on Medium. Startup varies with shader compilation and system load. Treat the slower Medium start as a follow-up risk. The captures include the entire scene. Background creatures and other draws can vary during boot even at a locked camera. The difference in draw counts cannot be attributed solely to vegetation. In chase view the renderer tracked 202 → 223 geometries and 30 → 39 textures on Low, 266 → 227 geometries and 41 → 49 textures on Medium. Heap snapshots include transient allocations.

[Low baseline data](baseline-low.json) · [Low vegetation data](upgraded-low.json) · [Medium baseline data](baseline-medium.json) · [Medium vegetation data](upgraded-medium.json)

### Packaged build

The separately extracted preview rendered the same chase camera on [High](packaged-high-third.jpg) and [Ultra](packaged-ultra-third.jpg) without shader or texture errors. Each had one measured frame following a warm-up. The [High result](packaged-high.json) recorded 3,716 ms, 258 calls and 2,717,199 triangles. The [Ultra result](packaged-ultra.json) recorded 5,648 ms, 316 calls and 4,674,549 triangles. These are software smoke tests. They do not establish sustained frame rates. Both include the host's shadow and ambient occlusion passes.

### Performance decision

The visual improvement costs frame time in all seven samples. The simplified Low pass brought the chase sample down from 489 ms in the first preflight to 433 ms. It still costs 24 ms above the baseline in this software test. Keep the changes isolated until the integrated game is profiled on hardware. Priorities are shader compilation at startup, the aerial canopy cost, and overdraw in dense banks. Use 33.3 ms and 16.7 ms per frame as the 30 and 60 FPS targets on actual supported devices.

## Test evidence

### Chromium automation

- In the isolated test build the vegetation test visited eight locations five times, including the flying-fox colony and the western park. It checked 9,163 instance positions including revisits. The greatest absolute ground offset was 0.01401 m, consistent with the 14 mm root inset. It checked habitat eligibility, seeded regeneration, the triangle diagonal, bounded tile retention, adaptive scaling and hiding the ground layer from altitude. It observed 125 sedge placements across repeated visits.
- With all other animated objects hidden, the vegetation image changed with wind time and returned to the same pixels when time was restored. Five return trips left renderer counts at 132 geometries and 36 textures. Disposal reduced those counts to 126 geometries and 26 textures. This is a bounded resource check. Long sessions still need a hardware memory profile.
- The independent vegetation worker installed cache `twe-vegetation-lab-a6576fb8ee-input2`. Chromium relaunched it offline with a saved preference while preserving a sentinel in the production journal. No shader compilation or missing texture errors were reported in the game tests.
- The edition suite exercised an embedded fallback, simulated two-finger steering and action, pinch, interruption, rotation, menu scrolling, camera visibility, species-specific motion and collision checks, companions and mode entry across seven animals. The guided flowering and pollination route returned the flying fox to a hanging position after 4.3 simulated minutes. This checks mode entry, not full completion of each career.
- All seven accelerated wildlife tours reached their ending. The separate film test exercised pause, replay controls, captions, the saved preference and six tablet and phone layouts. Both the map and the 3D game passed the offline test. Journal migration and isolation passed separately. The original four-edition comparison ran against the same localhost fixture with its port substituted.

### Repository checks

The coverage classifier found 69 HTML entries and 57 protected outputs. The input synchronizer reported zero changes. The full mobile gate passed all 57 portrait and landscape loads, rapid taps, multitouch, intentional pinch, interruption, native menu editing, iframe exercises and nine warm offline reloads. One initial concurrent run timed out loading another game, `run-baboy-run`. The unchanged gate passed on a separate run. None of these browser tests verify physical iOS performance.

### WebKit and hardware

A WebKitGTK 2.52.6 WebView on an isolated Linux display started the staged Low build at 1024 × 768. Two synthetic touch pointers steered and launched the flying fox. Resizing to 768 × 1024 released both contacts. The menu scrolled 480 pixels. The accelerated tour completed all five chapters and opened its summary. When the local server stopped responding, WebKit reopened the cached game in 3D with the vegetation active and the saved subtitle choice intact. The production save key remained absent. The staged modules and worker passed an esbuild syntax check targeting iOS 15 and Safari 15.

Targets iPad mini 4; physical-device testing pending. No physical iOS or Android device, installed PWA or itch.io run was performed. Check real Safari 15.8.x boot and fallback, pinch and simultaneous touches, offline reopening, sustained flight and heat, motion near the bank and canopy, and frame pacing over 15 minutes. Recheck the same route after combining the wildlife renderer. Test higher presets on a capable tablet or desktop.

## Reproducing the checks

Use the [fixture instructions](../../js/ronin-vegetation/README.md) with `--fixture`. Run the following in a second shell at the repository root with Chromium and Playwright available. Set `CHROME_BINARY` when Chromium is installed elsewhere. For before captures, serve the untouched baseline on a separate localhost port and run the same screenshot driver from this branch with that port and the output name `baseline`.

```sh
export RONIN_URL=http://localhost:8773
export CHROME_BINARY=/usr/bin/chromium
export SHOTS="$PWD/../vegetation-checks"
mkdir -p "$SHOTS"
node tests/through-wild-eyes-definitive/vegetation.cjs upgraded
QUALITY=low VIEWS='third first' node tests/through-wild-eyes-definitive/vegetation.cjs upgraded
node tests/through-wild-eyes-definitive/vegetation-checks.cjs
node tests/through-wild-eyes-definitive/saves.mjs
node tests/through-wild-eyes-definitive/run.cjs
node tests/through-wild-eyes-definitive/tour.cjs
node tests/through-wild-eyes-definitive/film.cjs
node tests/through-wild-eyes-definitive/offline.cjs
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
node tests/mobile-touch.cjs
```

# Canopy light and forest floor

This pass compares the previous vegetation branch at `7c6e50599ac4718b836d1b4741e06df23dad5002` (private build `47bd637ba2`) with the revised renderer at `61bc23d04f7f793535e121e6c1f91ae84b40138e` (private build `41ead094dc`). The [earlier study](../README.md) compares the original game with the first vegetation pass. See the [module and integration notes](../../../js/ronin-vegetation/README.md) for rebuilding.

## What to look for

- **Under the gum** shows a patch of morning light crossing bark, fern tips and litter. The light follows the sun and fades in storms. During the blue moonlight phase the sun pattern switches off. The leaf litter itself stays in place.
- **River grove** shows cooler shade, warmer openings and more separation between the distant crowns. **Fern beds** shows alternating leaflets and a raised spine. On Low the same cutout uses a simpler mesh.
- **Roots** shows the second scale of bark grain, the pale edges of cracks and smaller islands of moss. This close view was the most variable in the stationary timings.
- **Distant trees** shows a subtle lift in the darkest colours. The background still uses a single atlas and repeated tree forms. Open parkland remains visible behind the fern beds. No additional tree locations or obstacles were introduced.

The reference images guided the contrast, fern structure and ground detail. The result still shows flat cutout edges in places, especially in side views of distant trees. Canopy gaps use a repeating projection. They do not track individual leaves. The game retains its original weather, geography and open sightlines.

## Matched captures

Both runs use the same ibis, 08:30 Sydney time on 10 April, the same camera positions, orientations, tree detail counts, viewport and quality. Click a scene for its full resolution. These are canvas captures from the game with the menus excluded.

| View | Previous | Revised |
| --- | --- | --- |
| Medium · Under the gum | [![Medium · Under the gum · before-medium](before-medium-ground.jpg)](before-medium-ground.jpg) | [![Medium · Under the gum · after-medium](after-medium-ground.jpg)](after-medium-ground.jpg) |
| Medium · Roots | [![Medium · Roots · before-medium](before-medium-roots.jpg)](before-medium-roots.jpg) | [![Medium · Roots · after-medium](after-medium-roots.jpg)](after-medium-roots.jpg) |
| Medium · River grove | [![Medium · River grove · before-medium](before-medium-grove.jpg)](before-medium-grove.jpg) | [![Medium · River grove · after-medium](after-medium-grove.jpg)](after-medium-grove.jpg) |
| Medium · Fern beds | [![Medium · Fern beds · before-medium](before-medium-shade.jpg)](before-medium-shade.jpg) | [![Medium · Fern beds · after-medium](after-medium-shade.jpg)](after-medium-shade.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · before-medium](before-medium-first.jpg)](before-medium-first.jpg) | [![Medium · Animal eye · after-medium](after-medium-first.jpg)](after-medium-first.jpg) |
| Medium · Chase | [![Medium · Chase · before-medium](before-medium-third.jpg)](before-medium-third.jpg) | [![Medium · Chase · after-medium](after-medium-third.jpg)](after-medium-third.jpg) |
| Medium · Path | [![Medium · Path · before-medium](before-medium-path.jpg)](before-medium-path.jpg) | [![Medium · Path · after-medium](after-medium-path.jpg)](after-medium-path.jpg) |
| Medium · Bank | [![Medium · Bank · before-medium](before-medium-river.jpg)](before-medium-river.jpg) | [![Medium · Bank · after-medium](after-medium-river.jpg)](after-medium-river.jpg) |
| Medium · Distant trees | [![Medium · Distant trees · before-medium](before-medium-horizon.jpg)](before-medium-horizon.jpg) | [![Medium · Distant trees · after-medium](after-medium-horizon.jpg)](after-medium-horizon.jpg) |
| Low · ground | [![Low · ground · before-low](before-low-ground.jpg)](before-low-ground.jpg) | [![Low · ground · after-low](after-low-ground.jpg)](after-low-ground.jpg) |
| Low · grove | [![Low · grove · before-low](before-low-grove.jpg)](before-low-grove.jpg) | [![Low · grove · after-low](after-low-grove.jpg)](after-low-grove.jpg) |
| Low · eye | [![Low · eye · before-low](before-low-first.jpg)](before-low-first.jpg) | [![Low · eye · after-low](after-low-first.jpg)](after-low-first.jpg) |
| Low · chase | [![Low · chase · before-low](before-low-third.jpg)](before-low-third.jpg) | [![Low · chase · after-low](after-low-third.jpg)](after-low-third.jpg) |

## Measurements

Chromium 156.0.8078.79 with WebGL 2 over SwiftShader. The CSS viewport was 960 × 600 at a locked pixel ratio of 1 on Medium and 0.64 on Low. Each timed view follows one warm-up and includes four stationary renders with a synchronous one-pixel readback. Frame times show the arithmetic mean. FPS is its reciprocal. Times include the whole frame. They cannot predict sustained Safari or mobile GPU performance.

| View | Frame ms | FPS | Calls | Triangles | JS heap MiB | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium · Under the gum | 1,196 → 1,258 | 0.84 → 0.79 | 122 → 122 | 417,070 → 417,862 | 92.78 → 96.39 | +5.2% |
| Medium · Roots | 1,518 → 1,929 | 0.66 → 0.52 | 100 → 100 | 569,945 → 570,809 | 99.34 → 103.11 | +27.1% |
| Medium · River grove | 1,642 → 1,786 | 0.61 → 0.56 | 283 → 283 | 724,202 → 725,822 | 79.51 → 86.86 | +8.8% |
| Medium · Fern beds | 1,039 → 1,148 | 0.96 → 0.87 | 119 → 119 | 505,884 → 505,992 | 79.31 → 79.39 | +10.5% |
| Medium · Animal eye | 902 → 959 | 1.11 → 1.04 | 121 → 121 | 461,056 → 462,820 | 80.16 → 78.75 | +6.3% |
| Medium · Chase | 1,020 → 1,028 | 0.98 → 0.97 | 145 → 145 | 487,290 → 488,874 | 80.42 → 79 | +0.8% |
| Medium · Path | 1,113 → 1,130 | 0.9 → 0.88 | 121 → 121 | 475,459 → 477,295 | 81.47 → 81.17 | +1.5% |
| Medium · Bank | 1,203 → 1,163 | 0.83 → 0.86 | 98 → 98 | 550,948 → 552,172 | 81.2 → 81.09 | -3.3% |
| Medium · Distant trees | 1,106 → 1,107 | 0.9 → 0.9 | 99 → 99 | 314,826 → 314,826 | 82.74 → 81.72 | +0.1% |
| Low · ground | 353 → 288 | 2.83 → 3.48 | 83 → 83 | 245,708 → 245,708 | 74.53 → 70.62 | -18.4% |
| Low · grove | 484 → 512 | 2.07 → 1.95 | 212 → 212 | 340,667 → 340,667 | 79.47 → 75.32 | +5.8% |
| Low · eye | 227 → 228 | 4.41 → 4.39 | 83 → 83 | 253,229 → 253,079 | 81.6 → 77.22 | +0.4% |
| Low · chase | 294 → 253 | 3.41 → 3.96 | 95 → 95 | 268,857 → 268,707 | 83.24 → 78.73 | -13.9% |

### Raw data and startup times

- [before-medium](before-medium.json) · 13.28 s
- [after-medium](after-medium.json) · 13.73 s
- [before-low](before-low.json) · 10.48 s
- [after-low](after-low.json) · 10.02 s

## Repeat with alternating frames

For the second trial the browser held both builds open. At each site each build warmed up once, then rendered four timed frames. The build drawn first alternated each round. Each readback finished before the next render. This reduces drift from changing CPU load. It also keeps two WebGL contexts resident. The game used the same camera transforms and tree levels on both sides. The combined column weights both trials equally, using eight measurements per build per view. A negative change means less time to draw a frame.

| View | Alternating, ms | Both trials, ms | Both trials, change |
| --- | ---: | ---: | ---: |
| Under the gum | 1,227.1 → 1,239.6 | 1,211.5 → 1,249.0 | +3.1% |
| Roots | 1,417.3 → 1,383.1 | 1,467.8 → 1,656.1 | +12.8% |
| River grove | 1,797.2 → 1,754.5 | 1,719.4 → 1,770.5 | +3.0% |
| Fern beds | 1,292.6 → 1,182.0 | 1,165.8 → 1,165.2 | -0.1% |
| Animal eye | 985.5 → 982.6 | 943.5 → 970.8 | +2.9% |
| Chase | 977.3 → 999.7 | 998.6 → 1,013.8 | +1.5% |
| Path | 1,098.2 → 1,071.7 | 1,105.7 → 1,101.1 | -0.4% |
| Bank | 1,229.9 → 1,201.2 | 1,216.2 → 1,182.0 | -2.8% |
| Distant trees | 1,140.4 → 1,127.9 | 1,123.2 → 1,117.5 | -0.5% |
| **Medium mean** | 1,240.6 → 1,215.8 | 1,216.9 → 1,247.3 | +2.5% |
| Low · ground | 330.0 → 381.9 | 341.5 → 334.8 | -2.0% |
| Low · grove | 567.3 → 546.8 | 525.6 → 529.5 | +0.7% |
| Low · eye | 265.8 → 293.1 | 246.4 → 260.4 | +5.7% |
| Low · chase | 322.8 → 354.0 | 308.1 → 303.3 | -1.6% |
| **Low mean** | 371.5 → 393.9 | 355.4 → 357.0 | +0.4% |

Raw repeats for [Medium](alternating-medium.json) and [Low](alternating-low.json).

### How to read the timings

| Preset | Mean frame ms, solo | Mean frame ms, alternating | Pooled frame ms | Pooled FPS | Mean calls | Mean triangles | Mean JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium | 1,193 → 1,279 | 1,240.6 → 1,215.8 | 1,216.9 → 1,247.3 | 0.82 → 0.80 | 134.2 → 134.2 | 500,742 → 501,830 | 84.1 → 85.3 |
| Low | 340 → 320 | 371.5 → 393.9 | 355.4 → 357.0 | 2.81 → 2.80 | 118.3 → 118.3 | 277,115 → 277,040 | 79.7 → 75.5 |

Stationary frame time increased by 2.5% on Medium and 0.5% on Low when both trials were pooled. The signs differed between trials. The roots view was 27.1% slower in the first trial and 2.4% faster with alternating frames. Its combined cost rose by 12.8%. These short tests do not establish a consistent speedup or cost parity. The added light projection and fine bark sampling do work per pixel even when geometry and call counts barely change. The timing harness includes full-scene rendering and synchronous readback on the CPU renderer. Mean calls, triangles and heap come from the first trial. Texture and geometry counts matched for every paired still.

## Along the forest floor

A fixed 64° lens travels about 6.25 m at 85 cm above the local terrain. The 18 samples cover a five-metre tile boundary. The scene and animal simulation stay paused while the camera moves. The timer includes tree updates, the full draw and a blocking readback. The screenshots, instance checks and two extra subpixel samples are outside the timed interval. This run measures the cost of rendering a route, separate from gameplay frame pacing.

| View | Previous | Revised |
| --- | --- | --- |
| Medium · start | [![Medium · start · before](before-medium-walk-0.jpg)](before-medium-walk-0.jpg) | [![Medium · start · after](after-medium-walk-0.jpg)](after-medium-walk-0.jpg) |
| Medium · midpoint | [![Medium · midpoint · before](before-medium-walk-8.jpg)](before-medium-walk-8.jpg) | [![Medium · midpoint · after](after-medium-walk-8.jpg)](after-medium-walk-8.jpg) |
| Medium · end | [![Medium · end · before](before-medium-walk-17.jpg)](before-medium-walk-17.jpg) | [![Medium · end · after](after-medium-walk-17.jpg)](after-medium-walk-17.jpg) |
| Low · start | [![Low · start · before](before-low-walk-0.jpg)](before-low-walk-0.jpg) | [![Low · start · after](after-low-walk-0.jpg)](after-low-walk-0.jpg) |
| Low · midpoint | [![Low · midpoint · before](before-low-walk-8.jpg)](before-low-walk-8.jpg) | [![Low · midpoint · after](after-low-walk-8.jpg)](after-low-walk-8.jpg) |
| Low · end | [![Low · end · before](before-low-walk-17.jpg)](before-low-walk-17.jpg) | [![Low · end · after](after-low-walk-17.jpg)](after-low-walk-17.jpg) |

| Preset | Mean ms | Median ms | Peak ms | Mean calls | Mean triangles | Detail switches | Plants changing height / reappearing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Medium before](before-medium-walk.json) · [after](after-medium-walk.json) | 1,084.4 → 954.2 | 1,071.0 → 972.0 | 1,295.7 → 1,096.8 | 120.9 → 120.9 | 473,612.8 → 475,268.8 | 117 → 117 | 0 / 0 on both |
| [Low before](before-low-walk.json) · [after](after-low-walk.json) | 277.3 → 288.8 | 275.9 → 287.9 | 356.0 → 360.2 | 83.0 → 83.0 | 256,422.8 → 256,422.8 | 17 → 17 | 0 / 0 on both |

At the last pose the camera projection moved horizontally by a quarter of a drawing-buffer pixel. In the lower 55% of the frame, the fraction of pixels changing by over 24 luma levels rose from 1.617% to 1.830% on Medium and 0.522% to 0.576% on Low. That includes genuine edges on fern leaflets, bark and litter. This test cannot isolate shimmer. Inspect fine detail in motion on hardware. The instance check follows tussocks, sedges, distant grass and ferns by world position. It cannot detect every visible change in opacity or silhouette.

### Repeat walk

A second run reversed the build order. Each trial drew the same poses once per build. On the repeat, the browser encoded all 18 images after the corresponding timed readbacks, compared with three in each first run. This adds untimed work between frames. The paired frames at each step are for inspecting transitions. The review clip uses three steps per second. It does not show runtime FPS.

| Preset | Repeat, ms | Both walks, ms | Both walks, change | Mean render FPS from pooled times |
| --- | ---: | ---: | ---: | ---: |
| [Medium before](repeat-before-medium-walk.json) · [after](repeat-after-medium-walk.json) | 1,005.6 → 982.5 | 1,045.0 → 968.3 | -7.3% | 0.96 → 1.03 |
| [Low before](repeat-before-low-walk.json) · [after](repeat-after-low-walk.json) | 254.7 → 292.2 | 266.0 → 290.5 | +9.2% | 3.76 → 3.44 |

### Low with the builds alternating at each step

Low took longer on both individual walks, so a further test kept two builds open and alternated which rendered first at every pose. It checked matching camera positions and plant counts at each step. This run includes the cost of two resident contexts. The times stay separate from the single-context walks.

| Build | Mean ms | Median ms | Maximum ms |
| --- | ---: | ---: | ---: |
| [Previous](paired-low-reference-walk.json) | 348.5 | 334.7 | 590.4 |
| [Revised](paired-low-walk.json) | 331.8 | 318.4 | 434.3 |

The new build drew 10 of 18 positions faster and its average was 4.8% lower. A single 307.1 ms difference at the eighth pose accounts for almost the entire gap. The median paired difference was −8.1 ms. The evidence is mixed. Treat the 9.2% higher cost on Low across the two separate walks as an unresolved risk. On Medium both separate walks improved, by 7.3% pooled. Neither result establishes frame rate on a phone or tablet.

The first run saved three JPEGs per walk. The current test saves all 18 outside the timed region. Geometry and texture counts stayed constant over each individual route. The number of plant switches matched between builds on every step. Counts alone cannot guarantee visual continuity, so also inspect the images above and the review clip.

## Regression evidence

- The CPU tests checked sun projection, calm air, grazing angles, the Medium shadow substitution and its fallback, wrap seams and restoration. The terrain test covered 219,809 visible quads across 120 camera transforms. The largest difference between shader and placement moisture was 0.003791. Save import, invalid import and isolation passed.
- The Chromium placement sweep submitted 12,368 plants at eight locations. The peak was 23 tiles. The largest planting offset was 0.0141 m or less. Across repeated site visits the renderer retained 169 geometries and 39 textures. Disposing of the vegetation left 163 geometries and 25 textures and restored the original bark materials and draw ordering. This short test cannot rule out long-session leaks.
- The browser checked the actual WebGL shader sources, mipmaps, canopy lighting during day, night and storms, growth and shrinkage of visible batches on aspect changes, 67 grass detail transitions and isolation of the production journal. Only `twe-vegetation-lab-41ead094dc-input2` was active on the new fixture.
- Gameplay checks covered seven species, 64 species and mode selections, swimming, takeoff, trunk collision, social behaviour, camera and input, and the return to the colony via the river and Powerhouse. Guided Tour playback and all seven tours passed. Film controls, captions, offline preference and layout passed at six phone and tablet sizes.
- The WebKitGTK test on Linux started Low at 1024 × 768 and used simultaneous synthetic pointers to steer and take off. Changing to 768 × 1024 released the controls, the menu scrolled 480 pixels and the flying-fox tour reached the summary. The first offline navigation with the old worker active returned build `47bd637ba2`. This is the existing waiting-worker policy. After closing the last client and reopening, the server refused requests and the offline game started on `41ead094dc` with vegetation and the saved subtitle setting intact. No forced activation or cache deletion was added.
- The private archive contains 162 entries. The packaged game files were compared byte for byte with the preview. After extraction, the browser rendered the chase view on [High](packaged-high-third.jpg) at 348 calls and 2,117,093 triangles and [Ultra](packaged-ultra-third.jpg) at 436 calls and 4,050,121 triangles. These were single smoke checks during other tests, excluded from timing comparisons.
- The desktop and phone gallery test decoded all 19 image pairs at 1,180 and 390 CSS pixels, toggled 2× detail and moved the comparison slider with the keyboard.
- Chromium reopened the installed 3D game on Low and the labelled 2D fallback with network access disabled. The local comparison smoke test loaded the public, beta, V3 and Definitive editions. These have different clocks and rendering configurations, so the measurements in this report only compare the two matching vegetation fixtures.
- The repository mobile checks loaded 57 protected entries in portrait and landscape and reopened nine warm offline launches. The gesture tests passed at both phone orientations and in an embedded cross-origin frame, including rapid taps, simultaneous contacts, pinch, cancellation, rotation reset and editable menus. Coverage and the sync check passed. The staged game scripts, modules and service worker parsed with esbuild targeting iOS and Safari 15. This is a syntax check only.

## How to reproduce the captures

Use two isolated checkouts. Generate the [private fixture](../../../js/ronin-vegetation/README.md) for each. Serve the earlier version on port 8810 and the revised one on 8811. From the revised checkout, use the same Chromium executable and Playwright installation for both. The driver disables service workers for captures. Offline tests use a separate browser context.

```sh
export SHOTS="$PWD/../canopy-results"
export CHROME_BINARY=/usr/bin/chromium
export SAMPLES=4
driver=tests/through-wild-eyes-definitive/vegetation.cjs
for QUALITY in medium low; do
    export QUALITY
    if [ "$QUALITY" = medium ]; then
        export VIEWS="ground roots grove shade first third path river horizon"
    else
        export VIEWS="ground grove first third"
    fi
    RONIN_URL=http://localhost:8810 node "$driver" before
    RONIN_URL=http://localhost:8811 node "$driver" after
    BASELINE_URL=http://localhost:8810 RONIN_URL=http://localhost:8811 node "$driver" alternating
    WALK=1 RONIN_URL=http://localhost:8810 node "$driver" before
    WALK=1 RONIN_URL=http://localhost:8811 node "$driver" after
    WALK=1 RONIN_URL=http://localhost:8811 node "$driver" repeat-after
    WALK=1 RONIN_URL=http://localhost:8810 node "$driver" repeat-before
done
BASELINE_URL=http://localhost:8810 RONIN_URL=http://localhost:8811 QUALITY=low WALK=1 node "$driver" paired
```

The harness seeds the random generator, holds the initial game render and freezes the simulation after one tick. The full frame includes the existing wildlife. The walk advances the vegetation clock at fixed steps. Browser and shader compilation costs can vary. Each single boot entry above is navigation to game ready, with the first draw held. The JS heap includes temporary allocations and excludes GPU memory.

## Integration and physical testing

The only runtime file outside `js/ronin-vegetation/` changed in this pass is the existing `js/woodland.js` adapter. Keep the light object shared by the ground, tree, herb and root builders. Preserve the update from the atmosphere before drawing and after tree and camera updates. Resolve any concurrent edits to that adapter by hand. Shader hooks depend on the host's terrain, atlas and Three.js version. No shared engine, animal, gesture, scene initialization, save, worker source or deployment workflow was edited. Animal contacts and any branch-grip changes remain deferred to joint integration.

Follow the [module instructions](../../../js/ronin-vegetation/README.md) to stamp imports and regenerate the manifest once in the combined checkout. Keep the existing production profile and cache names. The isolated preview uses its own path, `twe-vegetation-lab-` prefix and service worker. Do not publish the regression fixture. GitHub Pages builds this repository from main. This study remains on `feature/ronin-vegetation` without a merge or public deployment.

Check the renderer or labelled fallback on physical iPad mini 4 Safari with iPadOS 15.8.x and repeat on a newer mobile GPU. Measure 15 minutes of frame pacing, memory pressure and heat with touch, repeated camera turns, orientation changes, shadows, a cold start and a warm offline start. Review fern shimmer, twilight colours, grass transitions, the riverbank and the landing view. Repeat after combining wildlife and vegetation. The 30 and 60 FPS targets remain unverified.

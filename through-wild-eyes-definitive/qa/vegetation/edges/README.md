# Distant foliage and grass transitions

This pass compares the previous vegetation branch at `c92215c12d448a577658f0c162a5c81aee2257e7` (private build `75d06a7b04`) with the revised renderer at `49a178d125e21dd8ff7cceb17117a2061e30a493` (private build `47bd637ba2`). The [earlier study](../README.md) compares the original game with the first vegetation pass. See the [module and integration notes](../../../js/ronin-vegetation/README.md) for rebuilding.

## What changed

The woodland references show warm light on a few fronds, darker grass roots and layers of cooler foliage behind them. The park in the game also has open lawns. The comparison keeps its surveyed tree locations, open river views and the time of day fixed.

- **Dry verge and fern beds**. The near and far versions of a tussock keep the same bent blade profiles. The tall blades taper away before the switch. Dry blades now sit over patches of straw-coloured ground, so they stand out less abruptly at the edge of the grass radius.
- **Ridge and river**. Compare the gaps in the canopy, the cooler trees behind it and the colours of the open slope. The distant crowns use the original atlas with a stable choice of shape, orientation and lighting at each tree. No extra distant tree draw or new texture download is needed.
- **Limits**. The foreground still shows cutout edges at low resolution. The outermost trees remain flat when viewed obliquely. Nearby foliage shadows use the game's sun and an approximate contact layer. The two reference photographs supplied visual direction only.

## Performance in brief

The values below are for software rendering in Chromium, with eight timed renders per build per camera over two trials. The triangle, draw and JavaScript heap values are means from the first trial. The whole-frame counts include animated residents and other scenery.

| Preset | Views | Mean frame ms | Time change | Triangles | Calls | JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium | 12 | 1,123.5 → 1,043.5 | −7.1% | 471,545 → 454,500 | 131.6 → 134.8 | 83.4 → 86.1 |
| Low | 4 | 341.8 → 285.2 | −16.5% | 269,150 → 267,480 | 86.0 → 85.8 | 77.5 → 77.3 |

Both presets improved on average in each trial. The largest savings were on the ridge. On Medium the combined mean rose on the lawn (+3.8%), the meadow (+2.1%) and the path (+0.5%). All three reversed direction in the second trial. The repeats are too short to establish a small per-camera difference reliably. Check these positions again on a physical GPU. A single-channel grass mask adds one resident texture. The renderer uploads just the populated tree and plant buffers and culls more off-screen plants. The new clump uses four triangles at distance.

## Matched captures

Both runs use the same ibis, 08:30 Sydney time on 10 April, the same camera positions, orientations, tree detail counts, viewport and quality. Click a scene for its full resolution. These are canvas captures from the game with the menus excluded.

| View | Previous | Revised |
| --- | --- | --- |
| Medium · Dry verge | [![Medium · Dry verge · before-medium](before-medium-verge.jpg)](before-medium-verge.jpg) | [![Medium · Dry verge · after-medium](after-medium-verge.jpg)](after-medium-verge.jpg) |
| Medium · Ridge | [![Medium · Ridge · before-medium](before-medium-ridge.jpg)](before-medium-ridge.jpg) | [![Medium · Ridge · after-medium](after-medium-ridge.jpg)](after-medium-ridge.jpg) |
| Medium · Across the river | [![Medium · Across the river · before-medium](before-medium-horizon.jpg)](before-medium-horizon.jpg) | [![Medium · Across the river · after-medium](after-medium-horizon.jpg)](after-medium-horizon.jpg) |
| Medium · Fern beds | [![Medium · Fern beds · before-medium](before-medium-shade.jpg)](before-medium-shade.jpg) | [![Medium · Fern beds · after-medium](after-medium-shade.jpg)](after-medium-shade.jpg) |
| Medium · Meadow | [![Medium · Meadow · before-medium](before-medium-meadow.jpg)](before-medium-meadow.jpg) | [![Medium · Meadow · after-medium](after-medium-meadow.jpg)](after-medium-meadow.jpg) |
| Medium · Park lawn | [![Medium · Park lawn · before-medium](before-medium-bank.jpg)](before-medium-bank.jpg) | [![Medium · Park lawn · after-medium](after-medium-bank.jpg)](after-medium-bank.jpg) |
| Medium · River grove | [![Medium · River grove · before-medium](before-medium-grove.jpg)](before-medium-grove.jpg) | [![Medium · River grove · after-medium](after-medium-grove.jpg)](after-medium-grove.jpg) |
| Medium · Chase | [![Medium · Chase · before-medium](before-medium-third.jpg)](before-medium-third.jpg) | [![Medium · Chase · after-medium](after-medium-third.jpg)](after-medium-third.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · before-medium](before-medium-first.jpg)](before-medium-first.jpg) | [![Medium · Animal eye · after-medium](after-medium-first.jpg)](after-medium-first.jpg) |
| Medium · Park path | [![Medium · Park path · before-medium](before-medium-path.jpg)](before-medium-path.jpg) | [![Medium · Park path · after-medium](after-medium-path.jpg)](after-medium-path.jpg) |
| Medium · Ground | [![Medium · Ground · before-medium](before-medium-ground.jpg)](before-medium-ground.jpg) | [![Medium · Ground · after-medium](after-medium-ground.jpg)](after-medium-ground.jpg) |
| Medium · Aerial | [![Medium · Aerial · before-medium](before-medium-aerial.jpg)](before-medium-aerial.jpg) | [![Medium · Aerial · after-medium](after-medium-aerial.jpg)](after-medium-aerial.jpg) |
| Low · verge | [![Low · verge · before-low](before-low-verge.jpg)](before-low-verge.jpg) | [![Low · verge · after-low](after-low-verge.jpg)](after-low-verge.jpg) |
| Low · shade | [![Low · shade · before-low](before-low-shade.jpg)](before-low-shade.jpg) | [![Low · shade · after-low](after-low-shade.jpg)](after-low-shade.jpg) |
| Low · chase | [![Low · chase · before-low](before-low-third.jpg)](before-low-third.jpg) | [![Low · chase · after-low](after-low-third.jpg)](after-low-third.jpg) |
| Low · eye | [![Low · eye · before-low](before-low-first.jpg)](before-low-first.jpg) | [![Low · eye · after-low](after-low-first.jpg)](after-low-first.jpg) |

## First trial with separate captures

Chromium 156.0.8078.79 with WebGL 2 over SwiftShader. The CSS viewport was 960 × 600 at a locked pixel ratio of 1 on Medium and 0.64 on Low. Each timed view follows one warm-up and includes four stationary renders with a synchronous one-pixel readback. Frame times show the arithmetic mean. FPS is its reciprocal. Times include the whole frame. They cannot predict sustained Safari or mobile GPU performance.

| View | Frame ms | FPS | Calls | Triangles | JS heap MiB | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium · Dry verge | 1,110 → 1,082 | 0.9 → 0.92 | 119 → 119 | 508,625 → 479,920 | 97.53 → 96.99 | -2.5% |
| Medium · Ridge | 870 → 572 | 1.15 → 1.75 | 159 → 173 | 364,750 → 329,112 | 76.81 → 78.1 | -34.3% |
| Medium · Across the river | 1,365 → 1,123 | 0.73 → 0.89 | 87 → 99 | 303,935 → 314,826 | 101.22 → 100.78 | -17.7% |
| Medium · Fern beds | 1,285 → 1,071 | 0.78 → 0.93 | 119 → 119 | 524,358 → 505,884 | 84.13 → 108.25 | -16.7% |
| Medium · Meadow | 752 → 812 | 1.33 → 1.23 | 168 → 182 | 337,847 → 334,616 | 76.95 → 78.24 | +8.0% |
| Medium · Park lawn | 899 → 1,015 | 1.11 → 0.99 | 55 → 55 | 491,287 → 468,812 | 77.53 → 78.27 | +12.9% |
| Medium · River grove | 1,747 → 1,706 | 0.57 → 0.59 | 283 → 283 | 749,076 → 724,202 | 78.7 → 79.95 | -2.3% |
| Medium · Chase | 1,197 → 1,070 | 0.84 → 0.93 | 145 → 145 | 506,834 → 487,290 | 79.73 → 81.27 | -10.6% |
| Medium · Animal eye | 988 → 954 | 1.01 → 1.05 | 121 → 121 | 480,315 → 461,056 | 80.49 → 81.28 | -3.4% |
| Medium · Park path | 1,113 → 1,201 | 0.9 → 0.83 | 121 → 121 | 498,286 → 475,459 | 81.89 → 82.34 | +7.9% |
| Medium · Ground | 1,358 → 1,170 | 0.74 → 0.85 | 123 → 122 | 437,471 → 417,070 | 82.52 → 83.34 | -13.8% |
| Medium · Aerial | 978 → 904 | 1.02 → 1.11 | 79 → 79 | 455,752 → 455,752 | 82.79 → 84.53 | -7.6% |
| Low · verge | 359 → 302 | 2.79 → 3.31 | 83 → 82 | 270,908 → 268,527 | 76.97 → 76.65 | -15.9% |
| Low · shade | 347 → 264 | 2.88 → 3.79 | 83 → 83 | 280,628 → 279,308 | 73.58 → 73.28 | -23.9% |
| Low · chase | 327 → 270 | 3.06 → 3.7 | 95 → 95 | 270,434 → 268,857 | 79.11 → 78.87 | -17.4% |
| Low · eye | 295 → 225 | 3.39 → 4.44 | 83 → 83 | 254,630 → 253,229 | 80.39 → 80.32 | -23.7% |

### Raw data and startup times

- [before-medium](before-medium.json) · 13.32 s
- [after-medium](after-medium.json) · 5.86 s
- [before-low](before-low.json) · 10.02 s
- [after-low](after-low.json) · 10.08 s

## Repeat with alternating frames

For the second trial the browser held both builds open. At each site each build warmed up once, then rendered four timed frames. The build drawn first alternated each round. Each readback finished before the next render. This reduces drift from changing CPU load. It also keeps two WebGL contexts resident. The game used the same camera transforms and tree levels on both sides. The combined column weights both trials equally, using eight measurements per build per view. A negative change means less time to draw a frame.

| View | Alternating, ms | Both trials, ms | Both trials, change |
| --- | ---: | ---: | ---: |
| Dry verge | 1,074.9 → 1,097.3 | 1,092.5 → 1,089.9 | -0.2% |
| Ridge | 760.0 → 557.0 | 815.0 → 564.5 | -30.7% |
| Across the river | 1,266.2 → 1,123.6 | 1,315.5 → 1,123.5 | -14.6% |
| Fern beds | 1,052.5 → 1,023.1 | 1,169.0 → 1,047.2 | -10.4% |
| Meadow | 764.3 → 736.6 | 758.2 → 774.1 | +2.1% |
| Park lawn | 942.4 → 896.0 | 920.6 → 955.6 | +3.8% |
| River grove | 1,747.9 → 1,656.9 | 1,747.4 → 1,681.4 | -3.8% |
| Chase | 1,082.6 → 1,056.3 | 1,139.8 → 1,063.0 | -6.7% |
| Animal eye | 1,159.2 → 1,030.9 | 1,073.7 → 992.2 | -7.6% |
| Park path | 1,122.0 → 1,043.7 | 1,117.3 → 1,122.3 | +0.4% |
| Ground | 1,328.2 → 1,209.6 | 1,342.9 → 1,189.9 | -11.4% |
| Aerial | 1,002.2 → 932.3 | 989.9 → 918.0 | -7.3% |
| **Medium mean** | 1,108.5 → 1,030.3 | 1,123.5 → 1,043.5 | -7.1% |
| Low · verge | 396.0 → 357.4 | 377.4 → 329.8 | -12.6% |
| Low · shade | 337.0 → 333.4 | 342.2 → 298.6 | -12.8% |
| Low · chase | 373.1 → 295.4 | 350.1 → 282.9 | -19.2% |
| Low · eye | 300.3 → 233.9 | 297.5 → 229.7 | -22.8% |
| **Low mean** | 351.6 → 305.0 | 341.8 → 285.2 | -16.5% |

Raw repeats for [Medium](alternating-medium.json) and [Low](alternating-low.json).

## Reproduce these views

Use the same Chromium build and current driver for both branches. Create a [private preview](../../../js/ronin-vegetation/README.md) for each worktree and serve the old and new preview roots separately. The example assumes a clean directory for screenshots outside the source trees. Run each command sequentially on an idle machine.

```bash
export CHROME_BINARY=/usr/bin/chromium SHOTS=../comparison SAMPLES=4
old=http://localhost:8810
new=http://localhost:8811
driver=tests/through-wild-eyes-definitive/vegetation.cjs
for preset in medium low
do
  export QUALITY="$preset" VIEWS="verge horizon shade ridge meadow bank grove third first path ground aerial"
  if [ "$preset" = low ]
  then
    export VIEWS="shade verge third first"
  fi
  RONIN_URL="$old" node "$driver" before
  RONIN_URL="$new" node "$driver" after
  BASELINE_URL="$old" RONIN_URL="$new" node "$driver" alternating
done
```

The visual driver seeds the random generator, holds the first draw until the world loads, advances one game tick and freezes simulation. It locks dynamic resolution. The last three controls reduce run-to-run variation from animated residents and adaptive quality. Counts come from the complete renderer, including shadows and wildlife. Cameras, time and tree levels match. Total scene calls can differ between runs. Boot time is a single navigation-to-ready observation and varies with compilation. Heap samples include temporary allocations and exclude GPU memory. A separate regression test moves between sites and checks for resource growth.

## Regression evidence

- The CPU coverage test exercised 219,809 visible quads over 120 camera transforms, including alternating aspect ratios. The maximum difference between the procedural moisture field and the simulated shader lookup was 0.003791 or less. The test also covered texture seams and terrain restoration.
- After tightening plant culling, the original single-direction camera sweep failed its aggregate coverage check. The revised sweep looks in all four directions from each of the same eight sites, including the flying-fox camp. It retains the original coverage, tile and planting-depth thresholds. Over five circuits it checked 12,368 submitted placements, including 1,015 grass placements at camp. Peak cached tiles were 23. The maximum vertical offset of 14.01 mm includes the intentional 14 mm planting depth.
- A separate 8 m walk with 41 observations tracked 67 switches between detailed and distant grass, with no duplicates, reappearances, changes in heading or shifts in planting height. The test validates instance transforms and shared silhouettes. It cannot detect every subpixel shimmer.
- The Low browser run checked actual WebGL shader sources, tree upload ranges, wind movement and repeatability, 18,412 projected terrain vertices, camera resize and disposal. A wider viewport changed submission from 99 to 148 instances without moving the camera. Five return cycles stayed at 126 geometries and 35 textures, falling to 120 and 24 on vegetation disposal. This is a short resource stability test.
- The isolated worker cache was `twe-vegetation-lab-47bd637ba2-input2`. The journal persisted on offline reload while the production save marker remained intact. The separate V3 import and invalid-save checks passed. Static checks targeted Safari and iOS 15. Touch coverage and synchronization reported 57 protected outputs and no changes.
- Chromium checked the seven species and applicable modes, the river adventure, movement and camera transitions, simultaneous touches, gestures and input release. All seven tours completed in the simulation.
- The film link, notes, playback, touch controls, safe layout and saved offline preference passed in Chromium. The separate offline suite reopened the 3D game and the labelled 2D fallback.
- On WebKitGTK for Linux the isolated build started at 1024 × 768. Two synthetic pointers steered and took off. Rotation to 768 × 1024 released both inputs. The menu scrolled 480 pixels and the flying-fox tour reached the summary. With the server refusing all requests, the worker reopened build `47bd637ba2` on Low with the saved preference and vegetation active.
- Chromium denied iframe storage when mixing `127.0.0.1` and `localhost`. The events test passed with distinct origins on the same local site, including rapid taps, two touches, pinch handling, cancellation and editable menus. Cross-site storage restrictions remain in effect.
- The public, beta, V3 and Definitive comparison script completed on the private fixture. The review archive passed integrity checks on all 161 files. The extracted copy rendered the chase view in [High](packaged-high-third.jpg) and [Ultra](packaged-ultra-third.jpg) without reported shader errors. The complete frames submitted 2,112,773 and 4,043,281 triangles respectively. Those runs shared the machine with another test, so they establish rendering coverage only.
- A concurrent run of the full mobile suite timed out on Bloomwater and the Run Baboy Run preview. A standalone rerun with the original timeouts and assertions passed all 57 protected pages at both orientations and all nine warm offline launches. Gallery QA also opened and decoded each of the 16 pairs at 390 and 1,180 px widths, toggled 2× detail and moved the divider by keyboard.

## Integration and remaining checks

`feature/ronin-vegetation` remains separate from wildlife and production. The changes since `c92215c` are in `js/ronin-vegetation/{field,foliage,grass,ground}.js`, its README, `js/woodland.js`, the three vegetation test drivers and this evidence. The only runtime change outside the module is the canopy update in the existing adapter. It needs the host tree update to run first. Coordinate the order if another branch changes camera or tree updates. Test the shader hooks again if the host tree atlas, terrain masks or Three.js change. This pass adds no wildlife dependency, save migration, asset download, service worker edit, new setting or input change.

Use the [integration notes](../../../js/ronin-vegetation/README.md) to regenerate a single manifest after the branches have been reviewed together. Never publish the temporary fixture aliases or copy its private storage prefix to the main game. The repository deploys GitHub Pages from main. No isolated public preview or merge is part of this pass.

Physical testing is pending. On an iPad mini 4 with iPadOS 15.8.x Safari, check the available renderer and fallback, cold start, offline restart, actual thumb controls, camera turns at the river, viewport rotation and grass shimmer along the path. Record frame-time percentiles, memory pressure and temperature over at least 15 minutes. Repeat on a current GPU and with the wildlife upgrade integrated. The 30 and 60 FPS goals remain unverified.

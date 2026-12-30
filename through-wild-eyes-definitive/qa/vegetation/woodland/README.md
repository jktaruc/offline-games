# Phase 11 · Woodland light and texture

The [previous phase](../forest/README.md) at `9ddd59bd8c9780fd204642a240ce9476df2fc9d2` generated private build `331d2a2496`. This revision generates `a7e4f698ff`. Both were staged in private fixtures on the vegetation worktree. The [module guide](../../../js/ronin-vegetation/README.md) covers preset differences, asset sources and rebuilding the WebP.

## What to inspect

- **Fern beds and forest floor.** More pinnae, cooler frond bases, lighter ridges, leaf litter and worn wood. The light field is wider and broken up by small gaps. Look for warm, sunlit spots next to the shaded roots. The comparison uses the existing sites around the spreading gum and river flat. No trees were moved to stage a scene.
- **Distant crowns.** Look across the water. Different orientations, signed bounds and filtered alpha replace the single unfiltered silhouette. This mitigates the speckled appearance of the smallest leaves. Trees remain camera-facing at distance and can look soft or repetitive, especially when zoomed in on Low.
- **Sky on High and Ultra.** Gaps between leaves remain open in the ambient occlusion pass. Directional shadows remain. The simplified treatment omits screen-space ambient occlusion from fine foliage. The projected sun pattern approximates canopy gaps and does not follow individual leaves.
- **Ground cover.** Litter, bark and surface colour borrow three licensed photographic scans. The native leaf and fern shapes remain procedural. The open park has less undergrowth than the reference woodland. This preserves the mapped paths, riverbank, lawn, sightlines, tree coordinates and the original collision and perch data.

## Stationary measurements

Chromium with SwiftShader and WebGL 2. The camera harness freezes an ibis at 08:30 Sydney time on 10 April. All matched positions, rotations, fields of view, tree level counts and preset names were checked against the raw JSON. The CSS viewport was 960 × 600 with pixel ratio 0.64 on Low and 1 otherwise. The timer includes the whole game render and a synchronous one-pixel readback. Each view had one warm-up followed by two draws on Low and Medium or one draw on High and Ultra. These are short software measurements. Draws, triangles and heap are whole-scene numbers. Navigation to ready excludes the first held draw.

| Preset · cameras | Mean ms | Change | Calls | Triangles | Heap MiB | Textures | Geometries | Ready s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low · 5 | 250.2 → 261.4 | +4.5% | 102.0 → 102.0 | 252,871 → 251,079 | 74.1 → 73.5 | 35.6 → 36.6 | 196.2 → 198.2 | 11.10 → 12.34 |
| Medium · 13 | 977.7 → 951.5 | -2.7% | 132.8 → 135.0 | 448,199 → 425,147 | 85.2 → 85.2 | 46.3 → 47.3 | 270.4 → 272.4 | 6.46 → 6.18 |
| High · 3 | 2,868.0 → 2,510.3 | -12.5% | 349.7 → 331.3 | 1,662,086 → 1,441,458 | 103.4 → 109.4 | 58.7 → 59.7 | 252.7 → 252.3 | 11.98 → 12.06 |
| Ultra · 2 | 6,258.0 → 5,045.0 | -19.4% | 459.0 → 443.0 | 4,134,343 → 3,376,841 | 123.5 → 122.9 | 58.0 → 59.0 | 265.0 → 267.0 | 11.14 → 11.55 |

The initial Low mean includes two slow frames at the gum and grove. The Medium aggregate includes three views with more draw calls. The distant trees still render in one batch. The extra resident texture is the new atlas. Its 117,812 compressed bytes correspond to about 2.81 MiB as RGBA8 with mipmaps. The five smaller canopy maps offset this storage on Medium and above. Low has no corresponding saving. JS heap excludes GPU memory. Ultra had a slower ground view (5,066 → 5,287 ms) and a faster sun view (7,450 → 4,803 ms). Two draws cannot establish sustained speed.

- Low [before](before-low.json) · [after](after-low.json)
- Medium [before](before-medium.json) · [after](after-medium.json)
- High [before](before-high.json) · [after](after-high.json)
- Ultra [before](before-ultra.json) · [after](after-ultra.json)

## Moving cameras

Both builds were resident and alternated which drew first at each pose. Each measured step includes the tree update and synchronous readback, with JPEG encoding afterward. An 18-step walk crosses the tile boundary at 85 cm above ground. A separate 12-step flight crosses the river flat with the animal-eye lens clearance. Both are fixed camera tests with a frozen simulation. The comparison video plays three steps per second for inspection.

| Preset and route | Mean ms | Change | Median ms | Peak ms | Faster poses | Median paired difference ms | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium walk | 965.4 → 881.4 | -8.7% | 941.9 → 858.4 | 1,421.9 → 1,313.7 | 16/18 | -81.0 | 120.9 → 120.9 | 451,916 → 428,853 |
| Low walk | 272.8 → 243.3 | -10.8% | 242.4 → 237.8 | 472.0 → 345.8 | 10/18 | -15.0 | 83.0 → 83.0 | 245,138 → 243,346 |
| Medium flight | 906.4 → 845.2 | -6.7% | 919.0 → 885.5 | 1,487.6 → 1,001.8 | 9/12 | -23.7 | 82.8 → 81.6 | 371,356 → 361,846 |
| Low flight | 280.0 → 255.9 | -8.6% | 280.3 → 247.1 | 386.8 → 402.1 | 9/12 | -20.5 | 61.7 → 59.3 | 244,060 → 241,653 |

- Medium walk [before](paired-medium-reference-walk.json) · [after](paired-medium-walk.json). The same 117 clump changes completed without any base shifts or disappearances followed by returns. The quarter-pixel sensitivity probe changed from 1.652% to 1.528%. This includes ordinary edges and does not exclude visible shimmer.
- Low walk [before](paired-low-reference-walk.json) · [after](paired-low-walk.json). The same 17 clump changes completed without any base shifts or disappearances followed by returns. The quarter-pixel sensitivity probe changed from 0.536% to 0.53%. This includes ordinary edges and does not exclude visible shimmer.
- Medium flight [paired frames](paired-medium-flight.json)
- Low flight [paired frames](paired-low-flight.json)

## Low repeat

After the five initial Low captures, the same views were timed again with both builds loaded, a warm-up and six timed draws per build at each position. The harness alternated which page rendered first. [Raw draws](repeat-low.json).

| Low | Mean ms | Change | Median ms | Faster pairs |
| --- | ---: | ---: | ---: | ---: |
| ground | 265.4 → 303.9 | +14.5% | 267.4 → 299.9 | 1/6 |
| grove | 345.6 → 327.8 | -5.1% | 337.1 → 327.4 | 4/6 |
| first | 232.9 → 225.5 | -3.2% | 230.1 → 225.0 | 4/6 |
| third | 317.4 → 293.4 | -7.6% | 294.2 → 277.0 | 3/6 |
| horizon | 239.3 → 253.5 | +5.9% | 223.8 → 253.7 | 2/6 |
| All views | 280.2 → 280.8 | +0.2% | 269.1 → 265.9 | 14/30 |

## Extended Low test

The first alternating trial was 0.2% slower overall. The ground view took 14.5% longer and the horizon 5.9% longer. A separate run reversed the order of those two cameras, kept the same resolution and lighting, and collected [24 pairs per camera](extended-low.json) after the regression browsers had closed. Each draw blocked for readback before the next.

| Low view | Mean ms | Change | Median ms | P95 ms | Faster pairs | Median paired difference ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| horizon | 245.3 → 255.1 | +4.0% | 245.9 → 253.3 | 312.9 → 361.7 | 10/24 | +8.7 |
| ground | 255.9 → 245.6 | -4.0% | 260.2 → 235.9 | 285.1 → 295.7 | 14/24 | -11.5 |

The original ground slowdown did not recur. The horizon remained slightly slower in the alternating checks, with a higher 95th percentile. The two extended means pooled differ by less than 0.2%. Treat the overall Low still result as mixed, with an open horizon performance risk. Motion results improved on average in both presets. Some individual positions were slower and the single worst Low flight frame increased. The samples are too short and the shared software environment too variable to promise that every camera will be faster on a device.

## Matched captures

| View | Phase 10 | Phase 11 |
| --- | --- | --- |
| Medium · Fern beds | [![Medium · Fern beds · Before](before-medium-shade.jpg)](before-medium-shade.jpg) | [![Medium · Fern beds · After](after-medium-shade.jpg)](after-medium-shade.jpg) |
| Medium · Distant crowns | [![Medium · Distant crowns · Before](before-medium-horizon.jpg)](before-medium-horizon.jpg) | [![Medium · Distant crowns · After](after-medium-horizon.jpg)](after-medium-horizon.jpg) |
| Medium · Forest floor | [![Medium · Forest floor · Before](before-medium-roots.jpg)](before-medium-roots.jpg) | [![Medium · Forest floor · After](after-medium-roots.jpg)](after-medium-roots.jpg) |
| Medium · River grove | [![Medium · River grove · Before](before-medium-grove.jpg)](before-medium-grove.jpg) | [![Medium · River grove · After](after-medium-grove.jpg)](after-medium-grove.jpg) |
| Medium · Fallen limb | [![Medium · Fallen limb · Before](before-medium-ground.jpg)](before-medium-ground.jpg) | [![Medium · Fallen limb · After](after-medium-ground.jpg)](after-medium-ground.jpg) |
| Medium · Grasses | [![Medium · Grasses · Before](before-medium-floor.jpg)](before-medium-floor.jpg) | [![Medium · Grasses · After](after-medium-floor.jpg)](after-medium-floor.jpg) |
| Medium · Meadow | [![Medium · Meadow · Before](before-medium-meadow.jpg)](before-medium-meadow.jpg) | [![Medium · Meadow · After](after-medium-meadow.jpg)](after-medium-meadow.jpg) |
| Medium · Path edge | [![Medium · Path edge · Before](before-medium-path.jpg)](before-medium-path.jpg) | [![Medium · Path edge · After](after-medium-path.jpg)](after-medium-path.jpg) |
| Medium · Looking up | [![Medium · Looking up · Before](before-medium-canopy.jpg)](before-medium-canopy.jpg) | [![Medium · Looking up · After](after-medium-canopy.jpg)](after-medium-canopy.jpg) |
| Medium · Openings | [![Medium · Openings · Before](before-medium-sun.jpg)](before-medium-sun.jpg) | [![Medium · Openings · After](after-medium-sun.jpg)](after-medium-sun.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · Before](before-medium-first.jpg)](before-medium-first.jpg) | [![Medium · Animal eye · After](after-medium-first.jpg)](after-medium-first.jpg) |
| Medium · Chase | [![Medium · Chase · Before](before-medium-third.jpg)](before-medium-third.jpg) | [![Medium · Chase · After](after-medium-third.jpg)](after-medium-third.jpg) |
| Medium · Aerial | [![Medium · Aerial · Before](before-medium-aerial.jpg)](before-medium-aerial.jpg) | [![Medium · Aerial · After](after-medium-aerial.jpg)](after-medium-aerial.jpg) |
| High · Limb | [![High · Limb · Before](before-high-ground.jpg)](before-high-ground.jpg) | [![High · Limb · After](after-high-ground.jpg)](after-high-ground.jpg) |
| High · Sunlight | [![High · Sunlight · Before](before-high-sun.jpg)](before-high-sun.jpg) | [![High · Sunlight · After](after-high-sun.jpg)](after-high-sun.jpg) |
| High · Trees | [![High · Trees · Before](before-high-horizon.jpg)](before-high-horizon.jpg) | [![High · Trees · After](after-high-horizon.jpg)](after-high-horizon.jpg) |
| Ultra · Limb | [![Ultra · Limb · Before](before-ultra-ground.jpg)](before-ultra-ground.jpg) | [![Ultra · Limb · After](after-ultra-ground.jpg)](after-ultra-ground.jpg) |
| Ultra · Sunlight | [![Ultra · Sunlight · Before](before-ultra-sun.jpg)](before-ultra-sun.jpg) | [![Ultra · Sunlight · After](after-ultra-sun.jpg)](after-ultra-sun.jpg) |
| Low · Distant trees | [![Low · Distant trees · Before](before-low-horizon.jpg)](before-low-horizon.jpg) | [![Low · Distant trees · After](after-low-horizon.jpg)](after-low-horizon.jpg) |
| Low · Tree base | [![Low · Tree base · Before](before-low-ground.jpg)](before-low-ground.jpg) | [![Low · Tree base · After](after-low-ground.jpg)](after-low-ground.jpg) |
| Low · River grove | [![Low · River grove · Before](before-low-grove.jpg)](before-low-grove.jpg) | [![Low · River grove · After](after-low-grove.jpg)](after-low-grove.jpg) |
| Low · Animal eye | [![Low · Animal eye · Before](before-low-first.jpg)](before-low-first.jpg) | [![Low · Animal eye · After](after-low-first.jpg)](after-low-first.jpg) |
| Low · Chase | [![Low · Chase · Before](before-low-third.jpg)](before-low-third.jpg) | [![Low · Chase · After](after-low-third.jpg)](after-low-third.jpg) |
| Medium walk · 1 | [![Medium walk · 1 · Before](paired-medium-reference-walk-0.jpg)](paired-medium-reference-walk-0.jpg) | [![Medium walk · 1 · After](paired-medium-walk-0.jpg)](paired-medium-walk-0.jpg) |
| Medium walk · 9 | [![Medium walk · 9 · Before](paired-medium-reference-walk-8.jpg)](paired-medium-reference-walk-8.jpg) | [![Medium walk · 9 · After](paired-medium-walk-8.jpg)](paired-medium-walk-8.jpg) |
| Medium walk · 18 | [![Medium walk · 18 · Before](paired-medium-reference-walk-17.jpg)](paired-medium-reference-walk-17.jpg) | [![Medium walk · 18 · After](paired-medium-walk-17.jpg)](paired-medium-walk-17.jpg) |
| Low walk · 1 | [![Low walk · 1 · Before](paired-low-reference-walk-0.jpg)](paired-low-reference-walk-0.jpg) | [![Low walk · 1 · After](paired-low-walk-0.jpg)](paired-low-walk-0.jpg) |
| Low walk · 9 | [![Low walk · 9 · Before](paired-low-reference-walk-8.jpg)](paired-low-reference-walk-8.jpg) | [![Low walk · 9 · After](paired-low-walk-8.jpg)](paired-low-walk-8.jpg) |
| Low walk · 18 | [![Low walk · 18 · Before](paired-low-reference-walk-17.jpg)](paired-low-reference-walk-17.jpg) | [![Low walk · 18 · After](paired-low-walk-17.jpg)](paired-low-walk-17.jpg) |
| Medium flight · 1 | [![Medium flight · 1 · Before](paired-medium-flight-before-0.jpg)](paired-medium-flight-before-0.jpg) | [![Medium flight · 1 · After](paired-medium-flight-after-0.jpg)](paired-medium-flight-after-0.jpg) |
| Medium flight · 7 | [![Medium flight · 7 · Before](paired-medium-flight-before-6.jpg)](paired-medium-flight-before-6.jpg) | [![Medium flight · 7 · After](paired-medium-flight-after-6.jpg)](paired-medium-flight-after-6.jpg) |
| Medium flight · 12 | [![Medium flight · 12 · Before](paired-medium-flight-before-11.jpg)](paired-medium-flight-before-11.jpg) | [![Medium flight · 12 · After](paired-medium-flight-after-11.jpg)](paired-medium-flight-after-11.jpg) |
| Low flight · 1 | [![Low flight · 1 · Before](paired-low-flight-before-0.jpg)](paired-low-flight-before-0.jpg) | [![Low flight · 1 · After](paired-low-flight-after-0.jpg)](paired-low-flight-after-0.jpg) |
| Low flight · 7 | [![Low flight · 7 · Before](paired-low-flight-before-6.jpg)](paired-low-flight-before-6.jpg) | [![Low flight · 7 · After](paired-low-flight-after-6.jpg)](paired-low-flight-after-6.jpg) |
| Low flight · 12 | [![Low flight · 12 · Before](paired-low-flight-before-11.jpg)](paired-low-flight-before-11.jpg) | [![Low flight · 12 · After](paired-low-flight-after-11.jpg)](paired-low-flight-after-11.jpg) |

## Per-view results

| Camera | Mean ms | Change | Render FPS | Calls | Triangles | Heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium · Fern beds | 964 → 909 | -5.7% | 1.04 → 1.10 | 119 → 119 | 498,246 → 455,302 | 80.1 → 78.5 |
| Medium · Distant crowns | 913 → 967 | +5.9% | 1.10 → 1.03 | 92 → 106 | 302,994 → 311,986 | 78.3 → 78.1 |
| Medium · Forest floor | 1,456 → 1,244 | -14.6% | 0.69 → 0.80 | 100 → 100 | 534,851 → 500,083 | 92.7 → 99.7 |
| Medium · River grove | 1,577 → 1,332 | -15.5% | 0.63 → 0.75 | 283 → 283 | 703,418 → 640,234 | 105.4 → 87.5 |
| Medium · Fallen limb | 1,135 → 1,110 | -2.2% | 0.88 → 0.90 | 122 → 122 | 397,082 → 382,786 | 87.0 → 93.8 |
| Medium · Grasses | 1,089 → 1,308 | +20.1% | 0.92 → 0.76 | 123 → 123 | 371,812 → 359,604 | 96.6 → 103.6 |
| Medium · Meadow | 667 → 649 | -2.7% | 1.50 → 1.54 | 182 → 189 | 327,620 → 330,608 | 80.0 → 80.1 |
| Medium · Path edge | 1,060 → 927 | -12.5% | 0.94 → 1.08 | 121 → 121 | 464,863 → 429,255 | 81.3 → 81.8 |
| Medium · Looking up | 494 → 427 | -13.6% | 2.02 → 2.34 | 52 → 52 | 311,790 → 294,334 | 79.1 → 79.1 |
| Medium · Openings | 942 → 895 | -5.0% | 1.06 → 1.12 | 188 → 195 | 569,410 → 552,998 | 80.3 → 79.9 |
| Medium · Animal eye | 707 → 744 | +5.2% | 1.41 → 1.34 | 121 → 121 | 439,664 → 416,640 | 81.9 → 81.3 |
| Medium · Chase | 849 → 973 | +14.6% | 1.18 → 1.03 | 145 → 145 | 470,784 → 449,152 | 83.6 → 81.3 |
| Medium · Aerial | 857 → 885 | +3.3% | 1.17 → 1.13 | 79 → 79 | 434,056 → 403,928 | 81.3 → 82.3 |
| High · Limb | 3,157 → 2,957 | -6.3% | 0.32 → 0.34 | 303 → 288 | 1,809,485 → 1,562,961 | 108.6 → 114.8 |
| High · Sunlight | 3,173 → 2,493 | -21.4% | 0.32 → 0.40 | 449 → 433 | 2,197,903 → 1,870,747 | 98.8 → 104.5 |
| High · Trees | 2,274 → 2,081 | -8.5% | 0.44 → 0.48 | 297 → 273 | 978,869 → 890,665 | 102.9 → 108.7 |
| Ultra · Limb | 5,066 → 5,287 | +4.4% | 0.20 → 0.19 | 391 → 376 | 3,738,391 → 3,097,097 | 124.8 → 123.0 |
| Ultra · Sunlight | 7,450 → 4,803 | -35.5% | 0.13 → 0.21 | 527 → 510 | 4,530,295 → 3,656,585 | 122.2 → 122.7 |
| Low · Distant trees | 227 → 219 | -3.5% | 4.40 → 4.57 | 37 → 37 | 214,818 → 214,818 | 77.0 → 76.4 |
| Low · Tree base | 234 → 270 | +15.4% | 4.27 → 3.71 | 83 → 83 | 237,580 → 236,236 | 69.0 → 68.4 |
| Low · River grove | 325 → 376 | +15.7% | 3.07 → 2.66 | 212 → 212 | 312,787 → 308,755 | 73.2 → 72.7 |
| Low · Animal eye | 206 → 204 | -1.0% | 4.85 → 4.90 | 83 → 83 | 241,869 → 240,077 | 75.0 → 74.4 |
| Low · Chase | 259 → 238 | -8.1% | 3.86 → 4.20 | 95 → 95 | 257,301 → 255,509 | 76.3 → 75.7 |

## Regression checks

- The terrain and crown checks passed, including 219,809 quad comparisons over 120 camera transforms, slope and habitat masks, paired branch retention, and the day and night cycle. Normal-pass suppression restored counts and prior callbacks on the subsequent colour and depth renders. Legacy save import and journal isolation passed.
- The Chromium vegetation test checked 12,368 placements across eight locations, with a maximum height error below 1.41 cm and a peak of 23 cached tiles. It verified the wind, shader insertions, protected tree bases, occupancy and margins in all 15 atlas cells, late image disposal and host restoration. Five repeated site visits retained 186 geometries and 40 textures. Teardown left 175 geometries and 25 textures. This short run cannot rule out slow leaks. The Low scene reloaded its atlas offline with the independent journal and worker.
- The game regression suite covered 64 species and mode combinations across seven animals. It exercised steering, zoom, simultaneous input and release, scrolling menus, an embedded game, social actions, swimming, climbing, takeoff and seven river checkpoints through return to the colony.
- The film link, tap, subtitles, safe layout and saved caption preference passed in six portrait and landscape window sizes. The independent gallery loaded all 35 pairs at 390 and 1,180 CSS pixels. Keyboard operation, detail zoom and horizontal overflow checks passed in both.
- All local module and worker scripts parsed with esbuild targeting iOS and Safari 15. The mobile policy checks reported 57 protected outputs, two build inputs and ten non-game pages, with no sync required. The archive integrity test verified every game file against its staged source and all local module version stamps.
- Chromium passed the seven guided tours with automated progression. The offline fixtures reopened the Low WebGL scene and the labelled 2D fallback with networking disabled. The repository mobile automation loaded 57 pages in portrait and landscape and reopened nine warm caches. Rapid taps, simultaneous contacts, in-app pinch, rotation reset, drag and callout protection, and menu editing passed at the top level and inside a cross-origin iframe.
- The original, beta, V3 and Definitive fixture comparison smoke tests opened each edition. They use different cameras and graphics settings and are excluded from all performance comparisons.
- WebKitGTK on a Linux virtual display ran the extracted review archive. The first launcher had no Xvfb on PATH. Loading the existing workspace WebKit environment fixed the launcher. With a clean profile, the 1024 × 768 Low run accepted simultaneous steering and takeoff. Rotation to 768 × 1024 released both pointers. The menu scrolled 480 px and the flying-fox tour reached its summary. With the server disconnected, the package relaunched Low, restored the subtitle setting and loaded the new 960 px wide atlas from the game cache. No physical iOS or Android hardware was used.

## Development and integration

All changes are on `feature/ronin-vegetation`. GitHub Pages publishes from main. This isolated build has no public deployment. Keep the production game and the two original editions unchanged.

- The private adapter in `js/woodland.js` reads the image objects already held by `W.tex` and preloads the local WebP. Pass the scan images to the ground, canopy and herb builders. Pass the optional decoded atlas to the canopy. Disposal must restore the host texture, alpha threshold, geometry, callbacks and shader keys. The existing cache scope and save prefix substitutions belong only in the private fixture.
- Keep the scoped WebP glob when merging `tools/twe/definitive.py`. It adds the compressed asset to the hash and manifest. The tested manifest includes 70 local files plus shared dependencies. There are no changes to the service worker, shared park engine, global lighting, controller, journal, wildlife assets or deployment workflow.
- If the joint preview already has animal interactions, preserve the host contact and perching hooks, replay position, directional gust and the animal's ground shadow. Review `woodland.js`, `grass.js`, `ground.js` and `foliage.js` for conflicts. Use the [previous integration checklist](../forest/README.md#separate-visual-overhaul-preview). Keep the near-camera fade. Keep the normal pass exclusion scoped to instanced cutouts. Regenerate the joint manifest and repeat both routes with the new animals before any release.
- In the first floor trial the shade was too blue. A second pass warmed the pockets around the roots and left more scan detail visible. Fixed camera widths cut across several rendered boughs. The new bake fits each rotation independently. After the first Low walk was 1% slower, the two lower corners of each distant card were tightened and the reduced cluster spacing adjusted. The browser tests check the compressed pixels against the final silhouette. A pilot camera path manually repositioned the camera without moving its leaf clearance. The final flight test uses the existing 2.2 m animal-eye clearance on both builds.

## Reproducing the measurements

Use the [private fixture instructions](../../../js/ronin-vegetation/README.md) in each checkout. Serve the previous build at port 8820 and the current build at 8821. Use the current test driver for both. Run on an otherwise idle renderer. These are rendering experiments, separate from the gameplay checks.

```sh
export SHOTS="$PWD/../woodland-results" CHROME_BINARY=/usr/bin/chromium
driver=tests/through-wild-eyes-definitive/vegetation.cjs
for side in before after; do
    port=8820
    if [ "$side" = after ]; then port=8821; fi
    export RONIN_URL=http://localhost:$port
    QUALITY=low VIEWS="ground grove first third horizon" SAMPLES=2 node "$driver" "$side"
    QUALITY=medium VIEWS="ground roots floor grove shade meadow first third aerial horizon canopy sun path" SAMPLES=2 node "$driver" "$side"
    QUALITY=high VIEWS="ground sun horizon" SAMPLES=1 node "$driver" "$side"
    QUALITY=ultra VIEWS="ground sun" SAMPLES=1 node "$driver" "$side"
done
export BASELINE_URL=http://localhost:8820 RONIN_URL=http://localhost:8821
for mode in WALK FLIGHT; do
    for QUALITY in low medium; do
        export QUALITY
        env "$mode=1" node "$driver" paired
    done
done
QUALITY=low VIEWS="ground grove first third horizon" SAMPLES=6 node "$driver" repeat
QUALITY=low VIEWS="horizon ground" SAMPLES=24 node "$driver" extended
```

## Device testing

The fixed-size SwiftShader checks measure relative software rendering costs. No hardware frame-rate or mobile battery-life claim follows from them. On the iPad mini 4 with iPadOS 15.8.x and on a newer device, check boot, available renderer or labelled fallback, texture memory pressure and a 15-minute sustained run. Check rapid turns and flight at dusk, flapping through foliage, landing visibility, physical multitouch, rotation, menus, saved settings and offline relaunch. Log the OS, device, frame-time percentiles and any thermal or context loss. The 30 and 60 FPS targets remain unverified.

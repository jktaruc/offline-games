# Parramatta understorey and mobile rendering

This pass compares the previous vegetation branch at `5bbaff1633e8d5dcf1077322c1613fba93b0ba0c` (private build `a6576fb8ee`) with the revised renderer (private build `75d06a7b04`). The [earlier study](../README.md) compares the original game with the first vegetation pass. See the [module and integration notes](../../../js/ronin-vegetation/README.md) for rebuilding.

## Matched captures

Both runs use the same ibis, 08:30 Sydney time on 10 April, the same camera positions, orientations, tree detail counts, viewport and quality. Click a scene for its full resolution. The camera along the path faces the city. The close riverbank trunk is deliberately kept in shot. These are canvas captures from the game with the menus excluded.

| View | Previous | Revised |
| --- | --- | --- |
| Medium · Ground | [![Medium · Ground · previous-medium](previous-medium-ground.jpg)](previous-medium-ground.jpg) | [![Medium · Ground · refined-medium](refined-medium-ground.jpg)](refined-medium-ground.jpg) |
| Medium · River grove | [![Medium · River grove · woods-medium](woods-medium-grove.jpg)](woods-medium-grove.jpg) | [![Medium · River grove · riverside-medium](riverside-medium-grove.jpg)](riverside-medium-grove.jpg) |
| Medium · Roots | [![Medium · Roots · previous-medium](previous-medium-roots.jpg)](previous-medium-roots.jpg) | [![Medium · Roots · refined-medium](refined-medium-roots.jpg)](refined-medium-roots.jpg) |
| Medium · Chase | [![Medium · Chase · previous-medium](previous-medium-third.jpg)](previous-medium-third.jpg) | [![Medium · Chase · refined-medium](refined-medium-third.jpg)](refined-medium-third.jpg) |
| Medium · Animal eye | [![Medium · Animal eye · previous-medium](previous-medium-first.jpg)](previous-medium-first.jpg) | [![Medium · Animal eye · refined-medium](refined-medium-first.jpg)](refined-medium-first.jpg) |
| Medium · Park path | [![Medium · Park path · previous-medium](previous-medium-path.jpg)](previous-medium-path.jpg) | [![Medium · Park path · refined-medium](refined-medium-path.jpg)](refined-medium-path.jpg) |
| Medium · Riverbank | [![Medium · Riverbank · woods-medium](woods-medium-river.jpg)](woods-medium-river.jpg) | [![Medium · Riverbank · riverside-medium](riverside-medium-river.jpg)](riverside-medium-river.jpg) |
| Medium · Lawn | [![Medium · Lawn · previous-medium](previous-medium-bank.jpg)](previous-medium-bank.jpg) | [![Medium · Lawn · refined-medium](refined-medium-bank.jpg)](refined-medium-bank.jpg) |
| Medium · Looking up | [![Medium · Looking up · previous-medium](previous-medium-canopy.jpg)](previous-medium-canopy.jpg) | [![Medium · Looking up · refined-medium](refined-medium-canopy.jpg)](refined-medium-canopy.jpg) |
| Medium · Aerial | [![Medium · Aerial · previous-medium](previous-medium-aerial.jpg)](previous-medium-aerial.jpg) | [![Medium · Aerial · refined-medium](refined-medium-aerial.jpg)](refined-medium-aerial.jpg) |
| Low · chase | [![Low · chase · previous-low](previous-low-third.jpg)](previous-low-third.jpg) | [![Low · chase · refined-low](refined-low-third.jpg)](refined-low-third.jpg) |
| Low · eye | [![Low · eye · previous-low](previous-low-first.jpg)](previous-low-first.jpg) | [![Low · eye · refined-low](refined-low-first.jpg)](refined-low-first.jpg) |

## Measurements

Chromium 156.0.8078.79 with WebGL 2 over SwiftShader. The CSS viewport was 960 × 600 at a locked pixel ratio of 1 on Medium and 0.64 on Low. Each timed view follows one warm-up and includes three stationary renders with a synchronous one-pixel readback. Frame times show the arithmetic mean. FPS is its reciprocal. Times include the whole frame. They cannot predict sustained Safari or mobile GPU performance.

| View | Frame ms | FPS | Calls | Triangles | JS heap MiB | Time change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium · Ground | 2,132 → 1,434 | 0.47 → 0.7 | 93 → 123 | 605,055 → 437,471 | 93.99 → 77.28 | -32.7% |
| Medium · River grove | 2,822 → 1,886 | 0.35 → 0.53 | 273 → 273 | 861,788 → 745,372 | 85.32 → 89.15 | -33.2% |
| Medium · Roots | 2,032 → 1,653 | 0.49 → 0.61 | 109 → 100 | 723,966 → 585,946 | 76.44 → 80.4 | -18.7% |
| Medium · Chase | 1,640 → 1,177 | 0.61 → 0.85 | 115 → 145 | 674,586 → 507,374 | 77.9 → 81.34 | -28.2% |
| Medium · Animal eye | 1,667 → 1,128 | 0.6 → 0.89 | 91 → 121 | 643,615 → 480,855 | 73.33 → 83.44 | -32.3% |
| Medium · Park path | 1,712 → 1,088 | 0.58 → 0.92 | 121 → 121 | 667,804 → 498,286 | 74.21 → 77.26 | -36.4% |
| Medium · Riverbank | 2,207 → 1,291 | 0.45 → 0.77 | 98 → 98 | 741,307 → 561,609 | 88.68 → 92.97 | -41.5% |
| Medium · Lawn | 1,288 → 884 | 0.78 → 1.13 | 55 → 55 | 669,363 → 491,287 | 75.88 → 79.58 | -31.4% |
| Medium · Looking up | 704 → 525 | 1.42 → 1.91 | 54 → 54 | 553,293 → 339,139 | 73.56 → 75.86 | -25.4% |
| Medium · Aerial | 1,544 → 1,025 | 0.65 → 0.98 | 79 → 79 | 670,046 → 455,752 | 73.64 → 76.2 | -33.6% |
| Low · chase | 428 → 360 | 2.34 → 2.78 | 80 → 80 | 317,030 → 266,230 | 67.59 → 66.07 | -15.9% |
| Low · eye | 377 → 306 | 2.65 → 3.27 | 68 → 68 | 299,828 → 250,426 | 68.67 → 67.8 | -18.8% |

### Raw data and startup times

- [previous-medium](previous-medium.json) · 14.92 s
- [refined-medium](refined-medium.json) · 7.69 s
- [woods-medium](woods-medium.json) · 14.82 s
- [riverside-medium](riverside-medium.json) · 14.20 s
- [previous-low](previous-low.json) · 11.18 s
- [refined-low](refined-low.json) · 12.83 s

### Interpreting these samples

| Mean across matched views | Frame ms | Submitted triangles | Draw calls | JS heap MiB | Renderer textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Medium, ten views | 1,774.8 → 1,209.1 | 681,082 → 510,309 | 108.8 → 116.9 | 79.30 → 81.35 | 50.8 → 47.5 |
| Low, two views | 402.5 → 333.0 | 308,429 → 258,328 | 74 → 74 | 68.13 → 66.94 | 39 → 39 |

Frame time decreased 31.9% on Medium and 17.3% on Low. The grass, tree and terrain passes still share the frame with the rest of the game. The Medium ground, chase and animal-eye samples each issued 30 more draws. The roots sample issued nine fewer. Tree counts match in all pairs. Initial scene activity before the clock is held can vary, and the single startup sample for each process is sensitive to system load. Treat the measurements as a comparison of whole frames. They do not isolate the cost of any one material. The Low startup took 1.65 seconds longer in this run.

The previous terrain meshes submitted 220,534 triangles per Medium view. In the revised chase view, 37,778 remain. Both height grids retain their original positions, normals, UVs, hole boundaries and sampling. Visibility uses one original corner per quad for reconstruction, approximately 431 KiB at Medium, plus bounds and span records. The new single-channel plant contact patch uses 9 KiB on Low or 64 KiB on the other presets. The heap column excludes GPU memory.

### Visual findings

- **At the roots** the trunk shows more variation in peeling bark and moss. The old horizontal band is less prominent. Buttresses follow the terrain under a bed of warmer curved leaves. The leaves still lie on a surface and look softer at shallow angles.
- **Beside the path** the filtered light breaks up the ground beneath each crown. Open lawns, the path width and existing tree positions are preserved. Sun patches use a moving texture and the tree shade field. An individual branch does not cast an exact moving silhouette into this field.
- **At animal height** overlapping fronds have brighter tips, separated leaflets and cooler undersides. An early trial produced conspicuous lime-green fans across the camera. The final shapes have a shorter reach, variable colour and a stronger near-camera fade. Grass blades are narrower. Fine leaves can still shimmer at distance.
- **Above the canopy** the host retains distant tree impostors, with the original skyline and branching geometry. Distant crowns and the transition from close grass to open lawn remain the least convincing details. The photos guided material and lighting choices. The scene remains modelled Parramatta parkland.

### Automated checks

- The visibility test covered 120 rotating views with alternating aspect ratios, a high point in a synthetic grid, an irregular edge and a rectangular opening. It checked 219,809 visible quads, stable index versions for a stationary camera, exact index restoration, rejection of unsupported triangles and texture wrapping.
- Chromium checked 18,412 projected terrain vertices in six directions, repeatable wind, the four seeded presets and 9,345 plant and debris placements on five passes through eight locations. Peak resident tiles were 21. The largest vertical offset was 14.01 mm, including deliberate planting depth. Five return cycles held 137 geometries and 36 textures. Disposal reduced these to 131 and 25. This short check cannot rule out long-session memory growth.
- The private worker and journal passed offline reload with a sentinel production save unchanged. The game matrix covered seven playable species, the river story and the available mode combinations. All seven tours completed. The module syntax check targeted Safari and iOS 15. Save import and mobile input coverage and sync checks passed.
- WebKitGTK on Linux opened Low on a 1024 × 768 virtual display. Two simultaneous synthetic touch pointers moved the joystick and took off. Resizing to 768 × 1024 released both inputs. The menu scrolled to 480 px and the flying-fox tour reached its final chapter. With the test server refusing requests, the service worker reopened build `75d06a7b04` with the persisted subtitle setting and vegetation loaded. This is desktop WebKit.
- The standalone comparison viewer decoded both sides of all 12 pairs at desktop and phone widths. An exported ZIP passed its file integrity and manifest checks, then rendered [High](packaged-high-third.jpg) and [Ultra](packaged-ultra-third.jpg) in Chromium from a separate extraction. See the [High sample](packaged-high.json) and [Ultra sample](packaged-ultra.json). These single frames ran alongside regressions under CPU contention and are for shader and asset verification only.
- The film layout passed six viewport sizes, tap controls and the saved offline preference. The offline suite reopened the 3D flying-fox camp and the labelled 2D fallback, preserving the original games' journal keys. The four-edition Chromium smoke test opened the original, beta, V3 and isolated Definitive fixture.
- The first repository mobile gate ran during other rendering tests and timed out loading Skyfold. The unchanged standalone rerun passed all 57 protected pages in portrait and landscape, nine warm offline reloads and three gesture scenarios including a cross-origin iframe.

### Integration and remaining checks

This checkout stays on `feature/ronin-vegetation`. The performance change is `df7238d` and the visual pass is `a616c1c`. Relative to the previous vegetation commit, the runtime changes are confined to the `ronin-vegetation` modules and `js/woodland.js`. The adapter now connects the two terrain meshes to camera culling, passes the contact map to the plant batcher and restores both systems on disposal. No new dependencies on animal meshes or input events were added.

Keep the host's existing woodland setup in the combined build. Review any parallel changes to the terrain grid, shader chunks, shared wind uniforms, camera update order and shadow presets. Use the [integration instructions](../../../js/ronin-vegetation/README.md) for the final worker manifest. Keep the isolated save and cache prefixes out of production. This pass does not publish a Pages deployment. The current Pages workflow deploys main only.

Physical testing remains open on an iPad mini 4 running iPadOS 15.8.x Safari. Check the labelled fallback, first load and offline reopening, actual two-thumb gestures, orientation changes, frond shimmer, changes of detail on the river route and at least 15 minutes of continuous movement with frame pacing, memory pressure and temperature checks. The targets are 33.3 ms on supported phones and tablets and 16.7 ms on capable hardware. Repeat with the wildlife upgrade after a separate integration review.

### Reproduction

Use Node 22.7 or newer for ES module detection, Playwright Chromium and the [private fixture](../../../js/ronin-vegetation/README.md). Serve each snapshot from its own localhost port. Run the driver from the revised worktree against both. Use `previous` and `woods` as the output names for the earlier build. The other test commands are recorded in the [original regression checklist](../README.md#reproducing-the-checks).

```sh
export RONIN_URL=http://localhost:8773
export CHROME_BINARY=/usr/bin/chromium
export SHOTS="$PWD/../vegetation-refinement"
mkdir -p "$SHOTS"
node tests/through-wild-eyes-definitive/vegetation-grid.mjs
node tests/through-wild-eyes-definitive/vegetation-checks.cjs
VIEWS='ground third first canopy aerial path bank roots' node tests/through-wild-eyes-definitive/vegetation.cjs refined
VIEWS='grove river' node tests/through-wild-eyes-definitive/vegetation.cjs riverside
QUALITY=low VIEWS='third first' node tests/through-wild-eyes-definitive/vegetation.cjs refined
```

# Pilot performance budget

These are proposed limits, not device results. Record startup and frame pacing separately. Test cold HTTPS with 10 Mbit/s downstream, 2 Mbit/s upstream and 80 ms RTT. Start the clock at navigation, select entry immediately, stop on the first rendered frame with working controls. Repeat five times, report median and worst. Aim for <5 s, <2 MB compressed through first interaction and no mandatory external requests. Defer material detail and cache the complete local set with a route-scoped worker.

|Preset|DPR cap|Shadow map target|Proposed render budget|
|---|---:|---:|---|
|Low|0.8|off|33 ms on older phones|
|Medium|1|1024|33 ms on iPhone 13|
|High|1.25|2048|16.7 ms on suitable desktop|
|Ultra|2|4096|desktop stills, measure separately|

For acceptance run a 10 minute gate–house–bridge loop, recording hardware, OS, browser, thermal state, resolution, median FPS, p95 frame time, draw calls, triangles and peak memory. Target sustained ≥30 FPS on physical iPhone 13 Medium and ~60 FPS on desktop High. Repeat after three reloads and check tab retention, resource growth, context restore and airplane mode. Aim for ≤128 MiB resident GPU resources on Medium. Renderer.info counts alone cannot verify this. Never treat Linux WebKit as Safari device evidence.

## Pilot measurements

Playwright on a four-vCPU Linux container, 390 × 844 touch emulation, DPR 1, Medium at the path. Times are navigation to the ready flag after the first render submission. GPU completion, presentation and response to input can be later. The unthrottled tests navigate once to the entry screen before measurement, so some resources may be warm.

|Run|Result|
|---|---|
|Chromium 156 SwiftShader, local HTTP|2.78 and 3.36 s in two smoke runs|
|Playwright WebKit 26.5 Linux, local HTTP|9.97 and 5.82 s in two smoke runs. Misses five seconds.|
|Cold Chromium SwiftShader, local HTTP with CDP 10/2 Mbit/s and 80 ms latency, one sample|4.536 s submission. Seven early animation callbacks spanned 8.97 s (about 0.67 Hz). Severe startup stalls on this software renderer.|
|Static bytes, including all optional materials and cover, before HTTP compression|1,811,456 bytes, of which 608,928 are material JPEGs. Excludes tests and docs.|

**No performance acceptance.** The short synthetic callback rate is not sustained device FPS. Test on physical iOS Safari and a desktop GPU before making claims. No thermal, crash endurance, peak GPU memory, hardware FPS or five-trial cold HTTPS results. Batch geometry construction, shader compilation, alpha overdraw and the first shadow render are profiling priorities. The network timeout cannot interrupt synchronous main-thread work. Low removes shadows and normals. Camera presets are independent of the four graphics presets selected at entry. Rendering still uses the v1 terrain tile topology. No dynamic resolution, full distance LOD or compressed GPU textures yet.

## Reproduction

Serve the repository root with `python -m http.server 3000`. With Python Playwright, Chromium, WebKit and Pillow installed, run from the repository root:

```sh
python parramatta-park-v2/tests/smoke.py chromium
python parramatta-park-v2/tests/smoke.py webkit
python parramatta-park-v2/tests/mechanics.py
python parramatta-park-v2/tests/compare.py
python parramatta-park-v2/tests/timing.py
```

* Both engines passed real WebGL startup, portrait menu, landscape controls, bike/night toggles, aerial mode, river discovery, two existing stamps and injected no-WebGL and missing-terrain fallback. Chromium also reopened the House offline on Low. The scoped service worker needs HTTPS or localhost. Bump the cache suffix in sw.js when shipping changes.
* The Chromium simulation harness instruments a test response only. It steps movement without rendering, dispatches keyboard and two synthetic pointers, switches perspective, tests aerial zoom and positions the player at all twelve landmarks. All stamps persisted after reload. This is not an end-to-end physical walk.
* High screenshots in Chromium matched the four committed baselines on repeat (maximum channel mean difference 0/255, failure threshold 5). This checks repeatability only. Use compare.py --record to regenerate after intentional approved changes.
* Outstanding tests include actual Safari touch, context restore on hardware, long network stalls, Ultra, repeated quality changes and a complete pedestrian route. Offline imagery is best effort until the cache finishes and subject to browser eviction. Keep the v1 route as a compatibility option.

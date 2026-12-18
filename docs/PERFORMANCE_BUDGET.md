# Pilot performance budget

These are proposed limits, not device results. Record startup and frame pacing separately. Test cold HTTPS with 10 Mbit/s downstream, 2 Mbit/s upstream and 80 ms RTT. Start the clock at navigation, select entry immediately, stop on the first rendered frame with working controls. Repeat five times, report median and worst. Aim for <5 s, <2 MB compressed through first interaction and no mandatory external requests. Defer material detail and cache the complete local set with a route-scoped worker.

|Preset|DPR cap|Shadow map target|Proposed render budget|
|---|---:|---:|---|
|Low|0.8|off|33 ms on older phones|
|Medium|1|static canopy projection|33 ms on iPhone 13|
|High|1.25|2048|16.7 ms on suitable desktop|
|Ultra|2|4096|desktop stills, measure separately|

For acceptance run a 10 minute gate–house–bridge loop, recording hardware, OS, browser, thermal state, resolution, median FPS, p95 frame time, draw calls, triangles and peak memory. Target sustained ≥30 FPS on physical iPhone 13 Medium and ~60 FPS on desktop High. Repeat after three reloads and check tab retention, resource growth, context restore and airplane mode. Aim for ≤128 MiB resident GPU resources on Medium. Renderer.info counts alone cannot verify this. Never treat Linux WebKit as Safari device evidence.

## Updated pilot measurements

The final five runs used a fresh Chromium 156 process and touch viewport, 390 × 844 at DPR 1, Medium on `?view=path`, local HTTP, CDP 10 Mbit/s down, 2 Mbit/s up and 80 ms latency. Playwright ran sequentially on Linux with SwiftShader. The marker fires just after the first WebGL render submission. Frame presentation, texture completion and time to responsive input can be later. Each short callback rate covers six early requestAnimationFrame intervals after that marker.

|Build|Cold submission times in seconds|Median|Worst|Median early callback rate|
|---|---|---:|---:|---:|
|First pilot f092fab, repeated in this environment|10.330, 4.320, 4.729|4.729 s|10.330 s|0.83 Hz|
|Intermediate asset pass|5.319, 3.221, 3.215, 3.222, 3.155|3.221 s|5.319 s|2.21 Hz|
|Final preview, including grazing-angle correction|4.316, 4.378, 3.237, 3.678, 3.395|3.678 s|4.378 s|2.10 Hz|

The median time to submit fell by about 22% from the earlier preview. Sample counts differ and run-to-run variation is substantial. All five final submissions were under 5 seconds. Early callbacks still stall badly on the software renderer. **Performance acceptance is open.** Neither the cold HTTPS interaction goal nor sustained device FPS has been demonstrated. No physical iPhone, Safari on iOS, thermal measurement, GPU memory trace or sustained desktop benchmark was available.

The unthrottled final smoke runs, after a menu visit, submitted in 1.847 s on Chromium and 2.566 s on Playwright WebKit 26.5 for Linux. Prior WebKit samples included a 5.014 s run. Both engines loaded the 1024-wide atlas, avoided the large atlas and normal requests on Medium, handled missing grid and missing relief files, decoded the emergency atlas after a 503 and showed the fallback on a synthetic context-loss event. Chromium reloaded offline with the cached atlas. The four High camera comparisons gave zero mean channel error on repeat.

### Transfer and rendering costs

* Local files before HTTP compression total 1,200,817 bytes for the runtime, data and cover, plus 936,010 bytes across all texture options. The total across variants grew to 2,136,827 bytes. A typical mobile scene requests 340,166 bytes of maps, down from 608,928. High requests 778,194. These totals exclude tests, tools and documentation.
* 1,518,695 resource body bytes completed by the ready marker in each final run, excluding the navigation document and separate worker activity. The v3 worker caches required files and warms the mobile set and 15,656-byte emergency atlas. Initial direct-view registration waits for submission. Installation may refetch core files, and browser storage may be evicted. This measurement is incomplete for total network use.
* Pixel limits are 220k, 400k, 2.2M and 8.3M, with the DPR caps above. Mobile uses a 1024-square surface mask, no MSAA, no reflection pass and no live shadow map. Medium projects authored crowns into a contact mask once. High and Ultra retain live local shadows, a reflected view near Noller and brick/roof normal maps. Desktop uses 2048-square surface masks. Smaller encoded files reduce transfers. GPU textures still expand in memory.
* Instanced trunks and leaf clusters switch to whole-tree silhouettes beyond 12, 31, 61 or 82 m by preset. Standing cameras cull distant groups outside the view or past 340 m. Background placement is precomputed. Travel can expose LOD jumps. Future in-corridor work should profile on-device frame pacing, shader compilation, texture upload, overdraw and memory before increasing density.

## First pilot measurements, retained for comparison

Playwright on a four-vCPU Linux container, 390 × 844 touch emulation, DPR 1, Medium at the path. Times are navigation to the ready flag after the first render submission. GPU completion, presentation and response to input can be later. The unthrottled tests navigate once to the entry screen before measurement, so some resources may be warm.

|Run|Result|
|---|---|
|Chromium 156 SwiftShader, local HTTP|2.78 and 3.36 s in two smoke runs|
|Playwright WebKit 26.5 Linux, local HTTP|9.97 and 5.82 s in two smoke runs. Misses five seconds.|
|Cold Chromium SwiftShader, local HTTP with CDP 10/2 Mbit/s and 80 ms latency, one sample|4.536 s submission. Seven early animation callbacks spanned 8.97 s (about 0.67 Hz). Severe startup stalls on this software renderer.|
|Static bytes, including all optional materials and cover, before HTTP compression|1,811,456 bytes, of which 608,928 are material JPEGs. Excludes tests and docs.|

**No performance acceptance.** The short synthetic callback rate is not sustained device FPS. Test on physical iOS Safari and a desktop GPU before making claims. No thermal, crash endurance, peak GPU memory, hardware FPS or five-trial cold HTTPS results. Batch geometry construction, shader compilation, alpha overdraw and the first shadow render are profiling priorities. The network timeout cannot interrupt synchronous main-thread work. Low removes shadows and normals. Camera presets are independent of the four graphics presets selected at entry. Rendering still uses the v1 terrain tile topology. No dynamic resolution, full distance LOD or compressed GPU textures yet.

## Reproduction

Serve the repository root with `python -m http.server 3000`. Run the checks below from the repository root with Python Playwright, Chromium, WebKit, NumPy and Pillow installed.

```sh
python parramatta-park-v2/tests/assets.py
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

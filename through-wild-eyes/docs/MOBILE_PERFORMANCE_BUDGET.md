# Mobile performance budget

## Audit at 8784a6b

One local Chromium software-rendered pass per scene, 844 × 390 touch viewport at 0.65 device scale. Service workers blocked. The samples are ten requestAnimationFrame intervals at rest. Selector navigation, different startup screens and software GPU work are included. The V2 sample began after a fixed wait. These are diagnostic observations on Linux, not comparable cold-load or phone frame rates.

|Scene|Time to test observation|Callback rate|Capture|
|---|---:|---:|---|
|Wild at the House|7.33 s|4.5 Hz|[Branch](benchmark/bird.jpg)|
|V3 flying fox|23.70 s|0.7 Hz|[Camp](benchmark/fox.jpg)|
|V2 path|5.54 s|5.0 Hz|[Path](benchmark/park.jpg)|

The V3 animal is hard to distinguish from the backdrop at this size. Prioritise silhouette, warmer rim lighting and a close tracking camera over rendering a full camp. Retain V2 instancing, projected tree shade, progressive textures and distance LOD. Keep only one active scene, controller and audio graph.

## Gates

Target 30 FPS or better on iPhone 13 class Medium and 60 FPS on suitable desktop High. Aim for an interactive start in 5 s over 10 Mbit/s and 80 ms RTT, camera p95 ≤33.3 ms on Medium and ≤128 MiB GPU resources. Test five cold runs, a ten-minute loop, rotations, memory after repeated switching, thermal load and offline reload on physical hardware. Measure frame presentation separately from first render submission.

Use Low for older phones, Medium for touch, High on desktop, Ultra only on request. Cut pixel count first. Keep the mirror and real-time shadow maps to High and Ultra. Require timeouts, retry, WebGL detection, loss recovery, an accessible V2 map link and a versioned local cache. Cache only this game and its explicit dependencies.

## Phase 1 observations

Local HTTP, Linux headless browsers, touch emulation at 0.65 DPR, default Medium. First observation is navigation through automated selection to a visible Hanging HUD. A single sample includes page load, tap and selector checks. Measurements are deliberately small smoke tests. The hanging scene is portrait 390 × 844. The cockatoo is landscape 844 × 390 after a switch. Sizes below are the actual WebGL buffer. The harness ran on shared software rendering with other test activity. Timings and triangle counts vary with camera, device and warm-up.

|Browser|First observation|Hanging at river, 253 × 548|Perched at house, 548 × 253|
|---|---:|---:|---:|
|Chromium 156|6.83 s|6.2 Hz, 25 draws, 83,115 triangles|3.0 Hz, 33 draws, 135,797 triangles|
|WebKit 26.5|6.57 s|8.5 Hz, 25 draws, 83,115 triangles|3.0 Hz, 33 draws, 135,797 triangles|

These are short callback samples from tests/play.py. Neither five-second startup nor 30 FPS has been demonstrated. The cold network test, device thermal loop, GPU memory and real iOS Safari remain open. First profile terrain and vegetation overdraw during camera turns and first material upload on a phone. The launch caps are 235k, 455k, 1.9M and 3.6M rendered pixels, with DPR ceilings of 0.8, 1.18, 1.6 and 2 respectively. V2 controls mesh LOD, light maps and optional reflections. All code and textures use site-relative paths.

### Cold network sample

One separate Chromium run with tests/cold.py disabled HTTP cache and service workers, set a 390 × 844 touch viewport at device scale 3 and emulated 10 Mbit/s down, 2 Mbit/s up and 80 ms latency through CDP. Medium rendered a 458 × 992 canvas. The first HUD state after render submission appeared at 4.00 s from navigation. The page reported 1,968,096 encoded resource bytes by the end of the 10-interval sample. The early callback rate was 3.13 Hz. A touch launch then reached Gliding. This local server used software rendering. The HUD timestamp does not measure presentation or fully responsive input. A second, contended WebKit smoke run took 11.49 s to the visible-selector check. Neither result predicts iPhone performance.

## Phase 2 Living World

One cold Medium fox launch with the same 390 × 844 Chromium test, DPR 3, HTTP cache and worker disabled, 10 Mbit/s down, 2 Mbit/s up and 80 ms latency produced a 458 × 992 buffer. The first HUD update appeared after 4.05 s. The page reported 1,994,454 encoded resource bytes at the end of the ten-frame sample, 26 draws and 89,331 triangles. The short software-rendered callback rate was 2.97 Hz. A tap then launched the animal into a glide. This sample measures submission and startup on Linux. The physical iPhone and sustained frame-rate gates are still open.

Compared with the same river branch in Free Roam at 25 draws and 83,115 triangles, a flower spray contributes one draw and 6,216 triangles. Nearby sprays share that draw. Beyond 24 m, keep only the simulated resources and guidance. Recheck proximity twice per second or after changes to contact or food. No new image or model downloads are required. Profile on hardware before adding animated flocks.

## Phase 3 tablet compatibility

Fresh iPadOS 15 sessions identified by the iPad user agent or desktop Safari 15 with multiple touch points default to Low. Explicit saved preferences take precedence. Choose Low under Settings before starting if the device reports a different browser identity. Low keeps the 235,000 pixel limit and reduces the distant terrain canvas from 1,536 × 2,048 to 768 × 1,024. The raw RGBA backing store drops from 12 MiB to 3 MiB. This is a calculated canvas size, excluding graphics driver copies and mipmaps. Map coordinates, height samples and collision geometry stay unchanged.

WebGL 2 remains preferred. If no such context is available, attempt WebGL 1 using the bundled Three.js renderer on Low. Require instancing, unsigned integer element indices and at least ten vertex attribute slots. Unsupported contexts retain the existing retry and Explorer map link.

[Tablet test](../tests/tablet.py) uses a desktop-style Safari 15 user agent, simulated touch input, device scale factor 2 and 768 × 1,024 and 1,024 × 768 CSS pixels. The emulated portrait drawing buffer was 419 × 559. WebKit 26.5 used WebGL 2. Chromium 156 exercised WebGL 1 by blocking requests for a WebGL 2 context. Both completed a touch launch, rotation, branch contact, map inspection, animal switch and first adventure objective using unmodified game code on Linux. It cannot establish compatibility, memory pressure, sustained performance or touch comfort on a physical iPad mini 4 with Safari on iPadOS 15.8.7.

The Phase 3 cold Medium sample under the same Chromium network conditions as Phase 2 recorded 5.48 s to first HUD, 2,017,770 encoded resource bytes, 26 draws and 89,331 triangles. The ten-frame software-rendered sample measured 2.83 Hz. Touch launch reached gliding. This sample missed the five-second target. The two story companions are built only after a call and add at most ten visible draws. No physical mobile frame-rate result is available.

## Phase 4 progression

The family follower is created only when the player is near the family branch or has reached the paired flight. Only one young animal can be visible. It reuses the active species model and animation without a separate file. Before the young animal flies, the rig skips work when the player is more than 24 m from its branch. The journal and the two new modes use local scripts. The review videos stay outside the offline cache.

The [controlled Chromium run](../tests/progression.py) recorded 49 draws and 171,067 triangles in the [portrait cockatoo flight](benchmark/progress-cockatoo-pair.jpg) and 39 draws and 196,609 triangles in the [landscape flying fox flight](benchmark/progress-fox-pair.jpg). These are whole-scene counts at different locations. They include the surrounding trees, buildings and terrain. The extra animal warrants a sustained Low-quality hardware trial.

The 768 × 1,024 tablet simulation and its landscape rotation again passed in WebKit 26.5 and Chromium 156, including the forced WebGL 1 path in Chromium. The Low starting view used 419 × 559 pixels and 27 draws. The separate Chromium offline test entered all five modes with the network disabled. A local upgrade from the previous worker used the v4 cache until the v5 worker completed installation. After activation an offline reload preserved a seeded adventure count, feeding history, last branch and unrelated Explorer data.

One isolated [cold Chromium sample](../tests/cold.py) used Medium, a 390 × 844 touch viewport, DPR 3, no worker or HTTP cache, 10 Mbit/s down, 2 Mbit/s up and 80 ms latency. The first HUD state appeared at 3.677 s. A touch launch reached Gliding. The river view submitted 26 draws and 89,331 triangles to a 458 × 992 buffer. The ten-interval software sample measured 3.13 Hz and reported 2,054,853 encoded resource bytes. This single startup observation is below five seconds. It cannot establish the time to responsive input or sustained 30 fps on a phone or iPad. Physical iPad mini 4 and iPhone tests remain open.

## Wildlife model rebuild

[The model test](../tests/models.py) isolates one animal at a time at fixed angles. Counts come from the Three.js renderer, with the previous build at fd4b3e7. The movement tests record the mirrored stroke in body space separately.

|Pose|Previous triangles|New triangles|Previous draws|New draws|
|---|---:|---:|---:|---:|
|Cockatoo perched|22,164|13,436|7|7|
|Cockatoo gliding|29,244|19,768|10|10|
|Flying fox hanging or gliding|19,376|16,236|4|5|
|Flock bird|3,920|2,332|5|5|

The juvenile variants use the revised counts for their species. The game keeps at most four main rigs, including the family followers. The two flock companions share geometry. The flying fox stops uploading membrane positions and normals once fully folded. During flight, each membrane updates its own buffer and normals. GPU cost depends on shading, overdraw and draw calls as well as geometry.

The new shared atlas costs 340,364 bytes over the network before HTTP headers. One 1,024 × 1,024 texture at four bytes per pixel requires about 5.33 MiB including mipmaps, plus browser decoding and driver overhead. The material can draw using vertex colours until the image decodes. Offline cache version 6 includes the atlas and local model scripts. The demonstration stills and videos stay outside that cache.

The family scenes include the park and two animals. In the [portrait flight](benchmark/progress-cockatoo-pair.jpg) the count changed from 49 draws and 171,067 triangles to 49 draws and 157,603 triangles. The [landscape flight](benchmark/progress-fox-pair.jpg) went from 39 draws and 196,609 triangles to 41 draws and 195,537 triangles. One extra moving part per fox adds two draws to the family scene. The new models have not been benchmarked on a physical iPad mini 4 or iPhone.

The 768 × 1,024 [tablet simulation](../tests/tablet.py) passed on WebKit 26.5 and Chromium 156 with WebGL 1 forced in Chromium. Both engines loaded the atlas on Low. The cockatoo started at 419 × 559 pixels, 27 draws and 100,920 triangles. After rotating, switching animals and returning to a roost, the flying fox used 24 draws and 94,787 triangles. Browser engines on Linux with simulated touch input do not reproduce iPadOS 15.8.7 or its GPU limits.

A local upgrade from the published v5 worker to v6 retained sample adventures, feeding records, habitat discoveries, Explorer data and the previous perch. Both species rendered with the 1,024 px texture offline. With a separate request deliberately blocked in a fresh session, the cockatoo reached Gliding using vertex colours. The model test also checks that opening a review image or video after offline installation serves the correct media type.

One isolated [cold Chromium run](../tests/cold.py) used Medium, 390 × 844 touch emulation at DPR 3, no worker or HTTP cache, 10 Mbit/s down, 2 Mbit/s up and 80 ms latency. The first HUD state appeared at 4.828 s and a subsequent touch launch reached Gliding. The sample reported 2,408,086 encoded resource bytes, 27 draws and 91,399 triangles at 458 × 992. Ten software-rendered intervals measured 2.90 Hz. One observation below five seconds does not establish consistent startup time, first input latency or device FPS.

## Pip

[Pip](PIP.md) uses the original shared wildlife atlas again. Removing the additional 191,278-byte WebP saves about 5.33 MiB of GPU memory for the 1,024 × 1,024 RGBA texture and mipmaps. The new captures are outside the install list.

|Isolated character, [test](../tests/models.py)|Draw calls|Triangles|
|---|---:|---:|
|Pip perched|8|15,116|
|Pip gliding|11|20,488|
|Superseded Pip perched|8|17,890|
|Superseded Pip gliding|11|19,798|

The independently folding crest is a single draw. Perched and extended poses meet the 11 draw and 22,000 triangle limits. During the short wing transition both folded and open meshes can be submitted.

A local Medium Chromium run using `tests/cold.py --pip` reported 3.930 s to the first HUD state, 2,413,512 encoded bytes and 33 draws / 118,068 triangles at 458 × 992. Ten software-rendered intervals measured 4.32 Hz. The run used a cold 390 × 844 viewport, DPR 3, no service worker, 10 Mbit/s down, 2 Mbit/s up and 80 ms latency. The HUD measurement does not wait for optional surface detail. The test separately verified that the texture loaded and touch launch reached gliding. Browser emulation does not establish sustained device FPS or compatibility with a physical iPad mini 4 running iPadOS 15.8.7.

## Phase 5 ecosystem

[Activity](WILDLIFE_SIMULATION.md#phase-5-ecosystem) runs in Living World and Survival. Two groups score 10 daytime or 12 nighttime sites twice per simulation second. There are two path users, drawn in one instanced batch. Only the closest feeding group gets animated meshes. The other group keeps its choice of tree. Low draws at most one additional bird, other settings at most two. After dusk, all settings use one additional flying fox. Beyond 24 m, flapping poses update at most 15 times per second. Rendering ranges are 42, 62, 82 and 98 m. Visitors use horizontal range. No new atlas is required.

|390 × 844 touch capture in Chromium and WebKit|Scene draws|Scene triangles|
|---|---:|---:|
|Medium, opening branch|34|120,068|
|Walker passing below Pip|41|130,594|
|Two flock birds, inspection camera|35|90,453|
|Flying fox, inspection camera|38|118,231|

These are individual frames. The view changes which terrain and animal meshes are submitted. Both browser runs dropped the activity meshes at the distant lookout and removed them in Free Roam. The Low test in [ecosystem.test.js](../tests/ecosystem.test.js) switches between day and night four times and checks that the same three activity objects are reused.

The Chromium offline upgrade check installed the version 7 service worker and assets from `012a37c`, then replaced them on the same origin with version 9. With networking disabled both animals resumed feeding prompts. The new cache contained the ecosystem script and omitted the old Pip texture. Prior adventure, journal, Living World and Explorer sentinel values survived. Captures and review videos are outside the offline install.

The integrated build reached its first HUD in 3.785 s in a single cold `tests/cold.py --pip` run with the Medium network profile above, 2,428,334 encoded bytes, 34 draws and 120,068 triangles. The shared atlas loaded and a touch launched Pip. Ten software-rendered frame intervals sampled 3.68 Hz. Both tablet runs (Chromium forced WebGL 1 and WebKit 26.5 WebGL 2) passed orientation, layout, launch, grip, map, species switching and the first objective on Low with a 419 × 559 buffer. These are browser simulations. Physical iPadOS 15 compatibility, sustained 30 FPS and thermal behaviour remain unverified.

## Phase 6 river benchmark

The standalone model used 7 draws and 12,056 triangles while floating, 10 draws and 16,120 triangles in flight. The original 512 × 512 duck atlas is created on first use and retained with the rig. RGBA8 with mipmaps needs about 1.33 MiB. A shared mesh draws the plant patches and a separate transparent plane draws contact shading, ripples and a short wake. The offline cache includes both new scripts and excludes the gameplay video.

|Fixed frame, [test](../tests/river.py)|Chromium Medium, draws / triangles|WebKit Medium|Chromium forced WebGL 1, Low tablet|
|---|---:|---:|---:|
|Swimming|24 / 76,609|24 / 76,609|24 / 76,765|
|Dabbling|24 / 76,609|24 / 76,609|24 / 76,765|
|Water run|42 / 147,341|41 / 139,147|39 / 127,135|
|Glide|42 / 140,825|42 / 140,819|38 / 127,127|

The first two frames use a 390 × 844 viewport, the last two 844 × 390. Tablet emulation uses 768 × 1,024 and its landscape rotation. Visible geometry depends on the view. The powered-flight test sampled 180 transformed wingtip pairs. Left and right vertical travel matched within 0.1 mm over a stroke of about 0.664 m in all three runs.

A single local Chromium `tests/cold.py --duck` sample reached the HUD at 4.558 s with 2,465,354 encoded body bytes on the 10 Mbit/s, 80 ms profile above. The Medium drawing buffer was 458 × 992. Ten software-rendered intervals sampled 3.57 Hz. These data do not verify physical iPadOS 15.8.7 compatibility, 30 FPS or long-session thermals. The cache upgrade test installed v9 from `e14f13b` and updated to v11 on the same origin. With networking disabled, all three feeding prompts worked and the existing world, journal, adventures and Explorer test values survived.

## Beta profile

The graphics budgets and V2 geometry are unchanged. Development build with snapshot e4c69b6cdb85b524, system Chromium 156 and WebKit 26.5 on Linux. Software rasterization and shared CPU.

* Repeating the two-person walker loop after warm-up removed 84 Three.js Vector3 constructions per frame. Median per 1,000 updates across five batches fell from 23.04 to 19.92 ms on this host. This measures that one function only.
* The instrumented Living World test ran 60 one-second buckets of 30 frames for each species after warm-up. Median / p95 bucket means in ms per frame were 0.477 / 1.727 for Cockatoo, 2.040 / 3.787 for Flying Fox and 0.100 / 0.287 for Duck. Timing includes simulation and pose work with GPU submission disabled.
* At 390 × 844 DPR 1, Medium, each browser ran four rounds of Cockatoo → Duck → Flying Fox in Free Roam. After each round there were three rigs, 55 renderer geometries, 14 textures and 18 shader programs. On the last round each engine sampled 32 / 25 / 27 draw calls and 121,236 / 87,151 / 95,347 triangles respectively. Scene traversal counted 14.98 MiB of referenced attribute and index buffers and estimated 33.92 MiB for RGBA textures including mipmaps. These estimates omit render targets, driver overhead and allocations outside the scene. They cannot measure device GPU memory.
* A 600.7 s Chromium session in Duck Living World sampled 1,584 active frame intervals while other browser jobs ran. It included feeding, calling young, camera changes, taps and two rotations. There were no page errors, lost contexts or crashes. Per-minute samples ranged from 18 to 37 draws and 67,663 to 119,549 triangles. New objects came into view during the run. Resources reached 48 geometries, 13 textures and 17 programs at minute seven and remained there through minute ten. All frame intervals exceeded 50 ms. Per-minute mean rates were 1.37–3.70 Hz and p95 intervals 367–917 ms. This session checks stability under load. It does not meet the performance target on the test host.
* The Low tablet sample was 419 × 559 pixels in both engines. Forced WebGL 1 Chromium sampled 36 calls and 123,570 triangles. WebKit sampled 31 and 121,238 using WebGL 2. Both played through grip, rotation and an objective.
* The first cold samples ran concurrently with other browsers. Cockatoo, Flying Fox and Duck first HUD times were 6.309, 5.689 and 4.883 s. Do not use these as an isolated before/after comparison. [Hardware protocol](BETA_QA.md#device-release-checks).

### Isolated cold start

Fresh Chromium context per animal. DevTools network profile 10 Mbps down, 2 Mbps up, 80 ms latency. No service worker or HTTP cache. Medium, 390 × 844 CSS pixels, DPR 3, 458 × 992 render buffer. tests/cold.py starts the timer at navigation, taps the animal and records the first HUD state. Each animal subsequently accepted launch input and reached a glide.

|Animal|Visual checkpoint HUD|Candidate HUD|Draws|Triangles|Short callback sample|
|---|---:|---:|---:|---:|---:|
|Cockatoo|3.556 s|3.493 s|34|124,580|5.61 Hz|
|Flying Fox|3.150 s|3.048 s|30|106,579|5.61 Hz|
|Duck|2.860 s|2.985 s|26|89,151|5.56 Hz|

All three resource timing samples had 2,528,367 body bytes at observation. This is a partial transfer snapshot. The complete worker manifest contains 3,118,188 bytes across 47 files. The input probe and first visible frame can follow the DOM change. One sample per case is insufficient to infer a trend or guarantee five-second interactivity. No browser results were taken as hardware measurements.

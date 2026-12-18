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

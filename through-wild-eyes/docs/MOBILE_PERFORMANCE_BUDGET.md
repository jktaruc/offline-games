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

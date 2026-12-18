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

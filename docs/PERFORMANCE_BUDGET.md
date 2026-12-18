# Pilot performance budget

These are proposed limits, not device results. Record startup and frame pacing separately. Test cold HTTPS with 10 Mbit/s downstream, 2 Mbit/s upstream and 80 ms RTT. Start the clock at navigation, select entry immediately, stop on the first rendered frame with working controls. Repeat five times, report median and worst. Aim for <5 s, <2 MB compressed through first interaction and no mandatory external requests. Defer material detail and cache the complete local set with a route-scoped worker.

|Preset|DPR cap|Shadow map target|Proposed render budget|
|---|---:|---:|---|
|Low|0.8|off|33 ms on older phones|
|Medium|1|1024|33 ms on iPhone 13|
|High|1.25|2048|16.7 ms on suitable desktop|
|Ultra|2|4096|desktop stills, measure separately|

For acceptance run a 10 minute gate–house–bridge loop, recording hardware, OS, browser, thermal state, resolution, median FPS, p95 frame time, draw calls, triangles and peak memory. Target sustained ≥30 FPS on physical iPhone 13 Medium and ~60 FPS on desktop High. Repeat after three reloads and check tab retention, resource growth, context restore and airplane mode. Aim for ≤128 MiB resident GPU resources on Medium. Renderer.info counts alone cannot verify this. Never treat Linux WebKit as Safari device evidence.

# Through Wild Eyes · Development notes

The [baseline](BETA_POLISH_BASELINE.md) and [startup checks](BETA_PHASE_1.md) record the first two gates. These are development builds on a private test origin. Production remains separate.

## Phase 2 · A first success

New Living World players see a recommended Cockatoo and a description of each mode. A short response to the player's actions replaces a text tutorial. Turn, glide and grip a branch or paddle and dabble. Skip and replay are available. No instruction appears in Free Roam. Settings include an optional simple display with need icons, numbers for low needs, left-handed actions and reduced camera motion. The existing display remains the default. The title illustration was preserved. An unavailable Duck is explained in place until the river routes are ready.

Compare the [original menu](beta-baseline/touch-menu.jpg) with [phone](beta-controls/chromium-menu390.jpg), [landscape](beta-controls/chromium-menu844.jpg) and [desktop](beta-controls/chromium-menu1280.jpg). Initial left-handed lessons appear here for [Cockatoo](beta-controls/chromium-intro-cockatoo.jpg), [Flying Fox](beta-controls/chromium-intro-fox.jpg) and [Duck](beta-controls/chromium-intro-duck.jpg).

- Changed index.html, flight.css, game.js, motion.js, sw.js and [introductions.py](../tests/introductions.py). An optional preferences bitmask remembers which animals have completed or dismissed their introductions.
- Both engines completed the three lessons with real pointer and tap input on a controlled physics clock. Seven layouts from 320 × 568 to 1280 × 720 passed target bounds, skip, replay and persistence checks. Small-phone artwork and a wrapping recommendation were corrected after inspection. Chromium Living World and river checks and all 41 Node cases passed. No added geometry or GPU passes.
- Human time to first success and one-handed comfort still need evaluation. Next check launch, turning and contact in motion.

## Phase 3 · Contact and camera

The controllers, meshes, idle behaviour and actual contact heights remain intact. The cockatoo compresses its body as the wings open, both fox membranes build power as the grip releases, and the duck leans into a paddle turn with asymmetric foot propulsion. The camera checks banks between player and lens and pulls back gradually after clearing an obstacle. Bank unwinds on approach. First-person motion reacts to dabbling and has less vibration during flight.

- Files include motion.js, cockatoo.js, flying-fox.js, duck.js, river.js, sw.js and [the fixed-clock capture](../tests/views.py).
- Sample the [Cockatoo](visual-review/movement/cockatoo.mp4), [Flying Fox](visual-review/movement/fox.mp4) and [Duck](visual-review/movement/duck.mp4) motion studies. Recorded through the game renderer at 12 simulation frames per second during development. The final build retains slightly more camera distance for inverted landings and restores the previous bank framing after two original image comparisons failed. The [previous clips](benchmark/) remain intact.
- The final camera passed all 11 original flight view comparisons without changing reference files or tolerances. All 41 Node cases passed. Adult straight wing mismatch was 0 mm to reported precision, with unchanged 32 mm and 39 mm bank trim. Mechanics passed 24 perches, 24 grips and four roof approaches. The river checks passed in both engines. Initial Duck swimming still used 24 draws and 76,609 triangles in the separate Chromium river test.
- Sampled poses cannot prove clearance of every possible approach. Compare low-light separation and shoreline views next.

## Phase 4 · Environmental benchmark

**Owner review requested.** Compare all [eight matched views and the draw counts](visual-review/README.md). The proposed direction keeps the original geography, animal meshes and V2 park source unchanged. It adds colour from terrain depth and canopy positions, small instanced rushes, quieter duck ripples, lighting at the ends of the day, additional leaf sprays, contact shading on the House and beams beneath the bridge. No paid services, new maps or extra runtime files.

- Runtime changes are in habitat.js, coat.js, river.js, foraging.js and sw.js. This phase adds 11,214 bytes on disk, approximately 3,855 bytes when gzip-compressed separately. One 64 KiB local mask and one visible instanced batch at the river replace the need for a live mirror pass on mobile. The original pixel limits remain. All eight benchmarks stayed under 65 draws.
- The new [comparison check](../tests/compare_views.py) verifies the view data. [Living World](../tests/living.py) checks the morning to midday transition in Chromium and WebKit. The original [river](../tests/river.py) and [flight](../tests/visual.py) pixel tests caught the changed water and lighting. Ten changed frames now use separate, inspected candidate references. All four river frames and all eleven flight frames passed on a fresh run at unchanged tolerances. All 41 Node regressions passed. The WebGL 1 river test, WebKit swim and offline restart, isolated model checks, and both engines' introductions passed.
- This check does not establish physical-device performance or human enjoyment. Straight edges remain along parts of the bank. The duck's bill needs inspection on physical Safari. The flying fox is easier to pick out in the measured glide, but it can still blend into dark trees.
- Next after the visual decision is Phase 5, bounded wildlife encounters and sound. Beta publication still requires independent storage and worker isolation. Do not publish this branch as a directory copy over the existing game.

### Cost of the proposed environment

[Open the mobile review PDF](visual-review/Through-Wild-Eyes-Visual-Review.pdf). It uses the same sixteen in-game captures as the gallery. The PDF and recordings are review material, excluded from the worker's offline list.

One fresh Chromium context per animal in [cold.py](../tests/cold.py), with a simulated 10 Mbps down, 2 Mbps up and 80 ms latency. Medium used a 458 × 992 buffer on a 390 × 844 touch viewport at DPR 3. The [Phase 1 results](BETA_PHASE_1.md) used the same network profile.

|Animal|Phase 1 first HUD|Phase 4 first HUD|Draws|Triangles|10-interval callbacks/s|Resource body bytes at sample|
|---|---:|---:|---:|---:|---:|---:|
|Cockatoo|3.521 s|3.556 s|34|124,580|6.00|2,097,707|
|Flying Fox|2.985 s|3.150 s|30|106,579|4.76|2,498,443|
|Duck|2.894 s|2.860 s|25|87,151|5.50|2,498,443|

All three accepted a tap and reached Gliding. First HUD measures a DOM state change and can precede the first visible frame. Progressive assets can arrive after the resource snapshot, which excludes the HTML document. One run per species on this software renderer gives no evidence of sustained mobile frame rate or a statistically significant startup difference.

Targets iPad mini 4. Physical-device testing pending. Check Low on Safari 15.8.7 and Medium on an iPhone 13-class device. Try turning and flapping simultaneously, landing near leaves, tracking the fox over dark water with the screen dimmed, dabbling, rotating and resuming. Record first responsive input, ten-minute frame times, heat and memory.

### Regression results at the visual checkpoint

- 41 of 41 Node cases passed, including the original 37. The final runs of 31 browser configurations passed across the phase. These were the [28 Phase 1 configurations](BETA_PHASE_1.md), both [introduction tests](../tests/introductions.py) and a [Chromium iframe check](../tests/embedded.py). The 216-frame Duck recording ran against a temporary copy of the test files to preserve the original video. The eight-view comparison and three movement captures are separate.
- The game tests mix real inputs, real-time play, simulated hardware and fixed-step runs. The tablet tests launched, gripped, opened the map, switched animals and completed an objective at Low. The 419 × 559 buffer used WebGL 1 in Chromium and WebGL 2 in WebKit. The initial sample used 36 draws and 123,570 triangles in Chromium, 31 draws and 121,238 triangles in WebKit.
- System Chromium 156 denied third-party local storage in the repository's synthetic cross-origin fixture. Its unguarded cleanup call failed. The real game in a loopback iframe also received a storage SecurityError, handled it and let the player start Duck Free Roam, swim, rotate to landscape and launch without uncaught errors. Persistence requires storage access. The test records the policy since browser versions differ.
- Duck still supports Living World and Free Roam. The other three Duck modes require Phase 6. Game tests cover the current 12 playable combinations. No physical iOS, Android, installed PWA or itch.io run was performed.
- Both mobile sync and coverage checks passed. The full repository touch suite timed out at bloomwater/compare.html under concurrent load and interrupted five following navigations. On its own, the unchanged suite passed with the CI-pinned Playwright Chromium, including the iframe fixture, all 54 entries in portrait and landscape and nine warm offline reloads. Through Wild Eyes itself has separate Chromium and WebKit offline recovery checks.

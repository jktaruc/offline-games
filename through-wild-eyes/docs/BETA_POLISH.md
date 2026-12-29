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

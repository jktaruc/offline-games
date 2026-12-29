# Through Wild Eyes · Development notes

The [baseline](BETA_POLISH_BASELINE.md) and [startup checks](BETA_PHASE_1.md) record the first two gates. These are development builds on a private test origin. Production remains separate.

## Phase 2 · A first success

New Living World players see a recommended Cockatoo and a description of each mode. A short response to the player's actions replaces a text tutorial. Turn, glide and grip a branch or paddle and dabble. Skip and replay are available. No instruction appears in Free Roam. Settings include an optional simple display with need icons, numbers for low needs, left-handed actions and reduced camera motion. The existing display remains the default. The title illustration was preserved. An unavailable Duck is explained in place until the river routes are ready.

Compare the [original menu](beta-baseline/touch-menu.jpg) with [phone](beta-controls/chromium-menu390.jpg), [landscape](beta-controls/chromium-menu844.jpg) and [desktop](beta-controls/chromium-menu1280.jpg). Initial left-handed lessons appear here for [Cockatoo](beta-controls/chromium-intro-cockatoo.jpg), [Flying Fox](beta-controls/chromium-intro-fox.jpg) and [Duck](beta-controls/chromium-intro-duck.jpg).

- Changed index.html, flight.css, game.js, motion.js, sw.js and [introductions.py](../tests/introductions.py). An optional preferences bitmask remembers which animals have completed or dismissed their introductions.
- Both engines completed the three lessons with real pointer and tap input on a controlled physics clock. Seven layouts from 320 × 568 to 1280 × 720 passed target bounds, skip, replay and persistence checks. Small-phone artwork and a wrapping recommendation were corrected after inspection. Chromium Living World and river checks and all 41 Node cases passed. No added geometry or GPU passes.
- Human time to first success and one-handed comfort still need evaluation. Next check launch, turning and contact in motion.

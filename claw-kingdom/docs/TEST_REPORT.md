# First playable evidence · 0.1.0

## Phase 0
Started at jktaruc/offline-games 994b6de on feature/claw-kingdom. The Pages API reported legacy publishing from main at /. No workflow changes. Reused shared/ronin-mobile-input.js through a selector entry and cache rule. No game catalog or other game edits. Dev smoke with Three and Rapier in Chromium at 390×844 and 1280×720 rendered a shaded ball resting at 0.19872 m for 0.20 m radius after 120 steps. Strict TypeScript and production Vite build passed.

## Phase 1
Inspected the [desktop](screens/chromium1280.webp), [phone](screens/chromium390.webp), [small phone](screens/webkit375.webp), [landscape](screens/chromium844.webp), [side](screens/chromiumside.webp) and [overhead](screens/chromiumtop.webp) captures. The small portrait and landscape controls fit the viewports. Service hatch and separate touch deck appear in portrait. The camera cuts the top away for elevation. Some rear faces are occluded by design. Check bare fingers, camera limits, notches and readability on hardware.

## Phase 2 · Milestone A
Vitest passed six tests. 127 automated cycles completed with no watchdog or recovery needed. An additional deliberately invalid spawn triggered one safe recovery. There were 100 independent full-bed drops, 24 sequential drops in one world with body counts checked, and empty, light and overload trials. [Raw results](physics.json) record target, requested offsets, finger count, peak body-origin height across the bed, deliveries and time.

| Stocked bed | Target deliveries | Any delivery |
| --- | ---: | ---: |
| Centred or 4.5 cm perturbation | 50/50 | 50/50 |
| Deliberately offset | 4/50 | 4/50 |

Each group uses five points per toy and the same ten-toy layout. Offset X is 24–40 cm inward and Z is 5–41 cm toward the opposite row. Machine limits clamp all commands. This is a reproducible positioning comparison, not a prediction of player win rates. Drop to ready took 7.80–9.49 simulated seconds excluding positioning. Initial single-ball runs showed off-axis rolling. The overload trial exposed a rigid cage that could carry 1.6 kg. Finger back-drive corrected it. Later physical shelf stops changed offset results from 2/50 to 4/50. No probability adjustments.

## Phase 3
Reviewed [all ten model renders](screens/plush.webp) and the stocked cabinet. Added rear support to stop the rabbit tipping in its starting pose. Corrected the eye patch and facial details on the dog, frog, capybara and penguin. Rigid sewn-panel meshes use simplified sphere compounds. Minor clipping of trim, cloth and protrusions can occur. Gallery and lab remain development-only.

## Phase 4 subset · Milestone B review build
Playwright passed four cases per engine in Linux Chromium and WebKit, including a separate WebKit update run. Tested 375×667, 390×844, 430×932, 844×390, 768×1024, 1280×720 and 1920×1080. Exercised control visibility, camera buttons, keyboard positioning, tutorial hints, [lift](screens/chromium-lift.webp), [release](screens/chromium-release.webp), [collection](screens/chromium-book.webp), token settlement, pause/resume, reload, Free Play, offline reload, iframe and local waiting-worker upgrade. Chromium also exercised simultaneous joystick and pinch with touch cancellation. The update fixture substitutes a new worker revision and checks that the mode survives activation. Fixed native Escape cancelling a newly opened pause dialog. Repository input sync check passed for all 43 entries.

Precache 22 files, 5,393,311 bytes before HTTP compression, including JS with inlined WASM at 999.21 kB gzip. Vite warns about this chunk size. Initial callback samples were 8.1/s Chromium and 21.4/s WebKit. After simplifying small cabinet bevels and bounding the drawing area and catch-up work, one 390×844 cycle including pause measured 10.1/s and 21.6/s respectively in headless software graphics. These short noisy observations fall below the 30/60 targets and do not establish hardware FPS or causal improvement. The 24-cycle body-count check does not measure heap or GPU memory.

## Open acceptance
No physical device, listener panel or human playtest. No installed PWA, itch.io, thermal, long memory soak, real background interruption or cross-device determinism claim. Human ratings remain pending for cabinet, prizes, physics, controls, mobile usability, enjoyment and progression clarity (8/10 targets), sound (7), performance (8) and stability (9). Browser coverage is limited to tested paths.

Next run 10 minutes on physical iPhone Safari and Android Chrome. Log cold startup, median FPS, p95 frame time, temperature, interruptions, repeat attempts and memory. Ask new players to collect the bear without coaching, check depth, explain a miss and decide whether to try again. Check haptics, sound comfort, contrast and one-handed usability before expanding features.

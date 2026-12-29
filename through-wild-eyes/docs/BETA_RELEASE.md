# Through Wild Eyes · Beta verification

The Phase 4 environmental benchmark received owner approval. See [the earlier phase reports](BETA_POLISH.md) for the original views, staged changes and limitations.

## 5 · Encounters and sound

The same two foraging groups now take turns dipping towards crops, seek quieter sites in brief gusts and react to the same visitor and crop state regardless of frame rate. The clock shifts gusts each day. Follow a group for a richer crop, or stay when it leaves. Living World announces wind and the opening of blossoms. Free Roam remains unpressured.

Changes cover ecosystem.js, foraging.js, motion.js, game.js, river.js, sw.js and the ecosystem tests. The new river, rustle, footfall and wildlife cues use Web Audio noise and short oscillator envelopes written for this game. Splash noise now reuses one buffer. There are no downloaded samples or additional visible agents. The call timbres, times, locations, shelter preferences and food bonuses are game approximations.

42 Node cases passed. Chromium and WebKit followed a visitor displacing the flock, watched it return and checked nectar and food renewal. The opening flock draw remained at 34 calls and 124,580 triangles. Chromium passed the four approved Duck views, including the 25-draw swim. Sound balance still needs human listening on mobile speakers. Next, extend the river guide to the other three modes.

## 6 · Pacific black duck

All 15 combinations are now selectable. The five feeding beds are gameplay sites on the same water surface. Duck gets a separate RiverJourney, RiverSurvival and river controls, while keeping the existing simulator, field journal, cameras, flight and map. [Start as a duckling](beta-scenes/duck-first-swim.jpg), feed, swim, rest, fledge, splash down, call two young, [lead them](beta-scenes/duck-family.jpg), share food and settle as a family. Flights are unavailable to ducklings and escorting parents. The next generation starts on the other side. The four Adventures rotate after a finish. Survival varies cover, bank activity, heat, gusts and family duties. The bridge uses the existing instanced visitor mesh. Brood positions follow the real trail while playing and regroup at the saved water location after reopening.

Changes cover waterways.js, river.js, ecosystem.js, progression.js, motion.js, game.js, startup.js, sw.js, index.html, flight.css, the river selection assertion and new waterways tests. Older Duck saves have no required new fields. 45 Node cases passed. Chromium and WebKit finished a story, opened a descendant, completed all four trails, interrupted a family crossing, completed two normal Survival days and exported and imported the checkpoint. These tests used pointer input and an accelerated simulation clock. Four difficulties and rescue were checked in simulation. The visitor added one visible batch and 2,000 triangles in the 26-draw swim sample. The earlier image tolerances held. Actual life stages, food, disturbance radii and the compressed time scale are gameplay estimates. Next, vary later generations and survival days.

## 7 · Replay

A third circuit for both fliers changes where the family settles and when water interrupts a flight. A resumed older route keeps its original order and home. On the second Survival day water comes first and heat or wind starts earlier. The next day the arrow favours water-rich food while any suitable meal counts. No changes to Free Roam. See adventures.js, survival.js, progression.js, sw.js, tests/adventure.py and tests/progression.test.js.

46 Node checks passed, including third-generation completion and old checkpoint routing. Both engines completed the new adventures with the standard camera, controls and assisted approach. The fixed-clock runs measured 758 m for Cockatoo and 1,000 m with two pollen transfers for Flying Fox. No new renderer work. Human playtesting is still needed to compare the routes and decide whether to adjust their length. Next, secure the offline update and saves.

## 8 · Save and worker isolation

The [update and import guide](BETA_SAVES.md) explains the preview namespace. The [update screen](beta-scenes/update.jpg) uses the game's existing Settings sheet. Changes cover coat.js, flight.css, game.js, index.html, progression.js, sw.js and tests/release.py, tests/update.py, tests/progression.py and tests/progression.test.js. The animal skin URL previously referred directly to the production path. It now resolves next to the preview.

46 Node cases passed. In fresh Chromium and WebKit contexts, tests/update.py played a Duck meal from the actual reviewed revision 213ec76, imported its checkpoint into an empty preview, deliberately changed a required file, checked rejection and then applied a matching snapshot during a different Duck story. The first WebKit run caught an activation race. Reload now waits for the selected worker to be activated and controlling. Both engines then reloaded once, restored the correct story and left the original cache and save intact. A separate origin-shutdown test reopened Low, rotated and completed another flight. Both engines rejected a malformed import and a conflicting tab write before accepting a valid restore. Storage denial still limits persistence. The 47-file snapshot was 3.12 MB including optional materials, excluding worker and HTTP overhead. Next check repeated switching and sustained play.

## 9 · Mobile profiling

In ecosystem.js the instanced walkers reuse limb vectors. The nearest group updates at most 30 times per second, others at 15, with a refresh after the camera moves two metres. In motion.js repeated HUD values avoid DOM writes. The worker in sw.js fingerprints the result. tests/visitor-cost.cjs, tests/cpu.py and tests/profile_browser.py separate CPU work, switching and wall-clock diagnostics. No resolution or quality budget was raised.

46 Node checks passed. Both engines completed four rounds of three animals with the same 55 geometries, 14 textures and 18 shader programs after each round. The walker test dropped from 84 transient vectors per frame to zero after warm-up. The ten-minute Chromium session stayed live through two rotations. This was a slow, CPU-contended session. See [sample details](MOBILE_PERFORMANCE_BUDGET.md#beta-profile). Neither hardware frame rates nor absence of a memory leak is proven. Next check the complete release matrix and rerun cold starts with an idle host.

## 10 · Release QA

Added tests/matrix.py, tests/preview.py, a tablet URL override in tests/tablet.py, the screenshots and camera records under beta-scenes, [the QA report and human checklist](BETA_QA.md) and the [isolated cold results](MOBILE_PERFORMANCE_BUDGET.md#isolated-cold-start). Coverage grew from 37 to 46 Node tests and 12 to 15 playable pairs. All 46 passed. The final 41 browser configurations passed across the gameplay, recovery and profiling phases. The initial Chromium matrix timed out under a batch limit. The rerun finished all 18 phone and desktop entries. WebKit captures now wait for the renderer to show the selected animal. Eight matching camera states passed, ranging from 26 to 33 draws.

Isolated first HUD observations ranged from 2.985 to 3.493 s at the documented network profile. No gameplay code was added in this phase. The owner still needs to assess movement enjoyment and physical-device performance. Next publish and verify only the separate candidate.

## 11 · Owner review

[Play the separate beta](https://jktaruc.github.io/offline-games/through-wild-eyes-beta/?v=e87311fa45b91a0f2f16096512b12f58fe9e2f70) · [Release notes and itch.io recommendations](BETA_NOTES.md) · [Controls](CONTROLS.md) · [QA and device checklist](BETA_QA.md) · [Watch the silent trailer](beta-scenes/through-wild-eyes.mp4)

The development branch contains the updated README, controls, release notes, design and simulation corrections, asset credits, the preview test, tests/trailer.py and the review media. [The Pages commit](https://github.com/jktaruc/offline-games/commit/e87311fa45b91a0f2f16096512b12f58fe9e2f70) adds only the 24 playable files under through-wild-eyes-beta and the exact beta registration in tools/mobile-touch-targets.json and tools/sync-mobile-touch.py. No media or development tooling was added to the 3.12 MB offline snapshot. Maps and materials remain shared with V2. The public original, its saves and the other games are unchanged.

The local input suite passed all 56 portrait and landscape loads and nine selected offline reloads. Live Chromium verified both fliers, a Duck meal and an offline reopen from Pages with the same checkpoint. The release test checked worker and page bytes as well as the URL. The trailer is fixed-step game footage. Hardware and human playtesting are still open. Recommendation is to evaluate this preview with the device and enjoyment checklist before considering wider distribution. No replacement of the original or itch.io publication is approved.

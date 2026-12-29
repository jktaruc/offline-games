# Through Wild Eyes · Beta verification

The Phase 4 environmental benchmark received owner approval. See [the earlier phase reports](BETA_POLISH.md) for the original views, staged changes and limitations.

## 5 · Encounters and sound

The same two foraging groups now take turns dipping towards crops, seek quieter sites in brief gusts and react to the same visitor and crop state regardless of frame rate. The clock shifts gusts each day. Follow a group for a richer crop, or stay when it leaves. Living World announces wind and the opening of blossoms. Free Roam remains unpressured.

Changes cover ecosystem.js, foraging.js, motion.js, game.js, river.js, sw.js and the ecosystem tests. The new river, rustle, footfall and wildlife cues use Web Audio noise and short oscillator envelopes written for this game. Splash noise now reuses one buffer. There are no downloaded samples or additional visible agents. The call timbres, times, locations, shelter preferences and food bonuses are game approximations.

42 Node cases passed. Chromium and WebKit followed a visitor displacing the flock, watched it return and checked nectar and food renewal. The opening flock draw remained at 34 calls and 124,580 triangles. Chromium passed the four approved Duck views, including the 25-draw swim. Sound balance still needs human listening on mobile speakers. Next, extend the river guide to the other three modes.

## 6 · Pacific black duck

All 15 combinations are now selectable. The five feeding beds are gameplay sites on the same water surface. Duck gets a separate RiverJourney, RiverSurvival and river controls, while keeping the existing simulator, field journal, cameras, flight and map. [Start as a duckling](beta-scenes/duck-first-swim.jpg), feed, swim, rest, fledge, splash down, call two young, [lead them](beta-scenes/duck-family.jpg), share food and settle as a family. Flights are unavailable to ducklings and escorting parents. The next generation starts on the other side. The four Adventures rotate after a finish. Survival varies cover, bank activity, heat, gusts and family duties. The bridge uses the existing instanced visitor mesh. Brood positions follow the real trail while playing and regroup at the saved water location after reopening.

Changes cover waterways.js, river.js, ecosystem.js, progression.js, motion.js, game.js, startup.js, sw.js, index.html, flight.css, the river selection assertion and new waterways tests. Older Duck saves have no required new fields. 45 Node cases passed. Chromium and WebKit finished a story, opened a descendant, completed all four trails, interrupted a family crossing, completed two normal Survival days and exported and imported the checkpoint. These tests used pointer input and an accelerated simulation clock. Four difficulties and rescue were checked in simulation. The visitor added one visible batch and 2,000 triangles in the 26-draw swim sample. The earlier image tolerances held. Actual life stages, food, disturbance radii and the compressed time scale are gameplay estimates. Next, vary later generations and survival days.

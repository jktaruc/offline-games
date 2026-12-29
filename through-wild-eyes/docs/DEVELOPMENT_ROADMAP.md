# Through Wild Eyes roadmap

The active [beta scope](BETA_RELEASE.md) keeps Cockatoo, Flying Fox and Duck, all playable in five modes. New species, modes and maps in this original roadmap are deferred pending owner review.

Each row is bounded. Record inputs, screenshots, regression checks and device limitations before extending scope. Reassess after at most three unsuccessful asset iterations.

|Phase|Deliverable|Exit evidence|
|---|---|---|
|0 · Audit|Inspect V2, V3 Wild and Wild, confirm rights, choose renderer.|[Decision](GAME_DESIGN_DOCUMENT.md), [inputs](ASSET_MANIFEST.md), [measurements](MOBILE_PERFORMANCE_BUDGET.md).|
|1 · Movement|Two Free Roam species on V2, first and third person, assisted contacts, launch, glide and bank.|Two distinct traces, verified grip endpoints, repeat launch, WebKit and Chromium touch checks, offline and failure paths, multi-angle footage and phone evaluation. Hold if controls, contact or readability fail.|
|2 · Shared simulation|Needs, resource sites, schedules and versioned saves.|[Living World](WILDLIFE_SIMULATION.md) covers renewal, sleep, both drinking behaviours and safe recovery. Migration preserves existing keys. Review first-time guidance and real phone performance before story routes.|
|3 · First sessions|Morning flock and dusk nectar routes.|[Two seven-goal routes](GAME_DESIGN_DOCUMENT.md#phase-3-adventures) with guided flight, replay and checkpoint tests. Automated direct routes take 2–2½ minutes. The 5–10 minute first-time player target and physical-device trial remain open.|
|4 · Progression|Survival intensity, Life Story, skill goals, journal.|[Two ten-goal stories](GAME_DESIGN_DOCUMENT.md#phase-4-progression), parent checkpoints, descendants, two species reaching day two, safe recovery and [backup tests](../tests/progression.py). Measure physical tablet performance and first-time player pacing. Free Roam stays open.|
|Model review before Phase 5|Adults, juvenile variants, flock birds and roost details.|[Matching views and motion](MOVEMENT_ARCHITECTURE.md#wildlife-model-review-before-phase-5), stroke symmetry, story transitions, offline cache and Low rendering checks. Physical device testing remains open.|
|Pip · before Phase 5|Bring the reference performance to the earlier textured cockatoo. Keep the bird free of equipment.|[Reference, motion and evidence](PIP.md). Check three blinks, a staggered crest lift and a low flight profile.|
|5 · Ecosystem|Nearby social agents, path users, disturbance and weather.|[Recorded clock seeds and touch scenarios](WILDLIFE_SIMULATION.md#phase-5-ecosystem) change the feeding route. [Render limits](MOBILE_PERFORMANCE_BUDGET.md#phase-5-ecosystem) cap local actors. Review on a physical phone before extending the simulation.|
|6 · Water|Pacific black duck alone.|[Living World and Free Roam](GAME_DESIGN_DOCUMENT.md#phase-6-river-exploration) support paddling, feeding and assisted splashdowns. [River tests](../tests/river.py) cover contact, switching and save recovery. Review the [movement capture](benchmark/duck.mp4) and physical phone performance before moving on.|
|7 · Species|Ibis, possum, kookaburra, water dragon in order.|Approve one movement and ecology benchmark before the next.|
|8 · Modes|Discovery, Daily Challenge, Wildlife Career, Sandbox and Scenic Journey.|Cited observations, seeded local reruns, explicit medals, settings and quiet tours. Defer Migration until multiple environments exist.|
|9 · Polish|Motion, audio, accessibility and mobile tuning.|Physical device runs and regression suite.|
|10 · Beta|Publish guide, captures, trailer, credits and save compatibility.|Live verification and cold and offline launches.|

No expansion of the geographic slice in this benchmark. See [species](SPECIES_DESIGN.md), [movement](MOVEMENT_ARCHITECTURE.md) and [simulation](WILDLIFE_SIMULATION.md).

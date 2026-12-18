# Development roadmap

Status as of 19 December 2026. Branch: `feature/parramatta-park-v3`. The game is published at `/through-wild-eyes-v3/`.
It was built on the v3 world, as requested. Codex's separate V2-based build went live at `/through-wild-eyes/` while
this one was in progress. It is left untouched and was not audited in this round. The two builds can be compared
before one of them takes the main path.

## Phase 0: audit (done)

| Implementation | What exists | Quality | Reuse decision |
|---|---|---|---|
| **Parramatta Park v3** (`parramatta-park-v3/`, Claude) | Geographic digital twin. LiDAR-derived terrain, OSM paths and buildings, a reference-modelled Old Government House and gatehouse, 2,186 typed trees with LOD and impostors, water, solar lighting, presets, a reliable loader, offline cache. 33 automated tests. | Round 2 visual benchmark 6/10 overall | **Foundation** (as you asked). Its world construction was split into a shared `park.js` that v3 and this game both import. All 33 v3 tests still pass. |
| **Flying-fox prototype** (v3 Wild mode, `parramatta-park-v3/js/wildlife.js`, Claude) | One-night foraging loop: camp, fly-out, flowering gums, pollination, dawn return. Simple flight physics and a basic bat model with pivoting wings. | Loop good; model and flight basic | Camp, fly-out shader, night lighting and chatter **adapted**. Model and flight **replaced**. The foraging loop is to be ported in Phase 2–3. The v3 Wild mode itself is unchanged. |
| **Cockatoo prototype** (`wild-parramatta-park/`, Codex) | Built on the v2 slice with three r128. Detailed procedural cockatoo. Arcade flight; an excellent assisted perch and landing approach with a clearance profile. 24 hand-placed perches. Park Trail plus Free Roam. Chromium/WebKit and deterministic mechanics tests. | Model and landing very good; world v2; fixed lighting | Model **ported** (r187, scene lighting, walking legs, crest and feeding poses, detail levels). Approach and ground-site logic **adapted** into shared components. Perches, corridor and trail **not reused**. The prototype itself is unchanged. |

**Technical risks found and handled:**

- Two engines, three r128 and r187: the cockatoo was ported to r187.
- Two coordinate frames, v2 and v3: the v3 frame is used.
- Hand-placed perches don't scale: branch sites now come from tree geometry.
- The world was copied per game: the world is now shared.

**Remaining:** no rigged glTF animals yet; physical-device performance not measured.

## Phase 1: two-species movement benchmark (implemented; awaiting a hands-on phone check)

Delivered in Free Roam:

- the cockatoo and the flying-fox on shared components with distinct parameters and mechanics;
- assisted and advanced flight;
- perching on top of branches vs hanging underneath;
- ground walking vs crawling, and trunk climbing (bat);
- clambering between branches;
- five camera modes;
- touch, keyboard and gamepad controls with accessibility options;
- saves with migration, export and import;
- the Flight Lab test course;
- the one-tap `?bench=1` benchmark;
- 7 design documents;
- an automated suite (see below).

### Evaluation

Scores are out of 10. They come from automated runs and fixed-view captures (`docs/benchmark/`), not hands-on play on a
phone:

| Area | Cockatoo | Flying-fox | Notes |
|---|---|---|---|
| Movement and controls | 7 | 7 | Stable in tests. Distinct: 42 vs 24 km/h cruise, 2.05 vs 1.15 rad/s turns, perch vs hang, jump vs drop. Feel has not been checked with real thumbs. |
| Species distinctness | 8 | 8 | Different speeds, landings, ground behaviour, time of day, lighting and sound |
| Animation | 7 | 6 | Cockatoo: a strong model, folded and open wings, walking legs. Bat: correct finger and membrane articulation, wrapped hang, climb pose. The flight beat is procedural and could use more curvature and follow-through. |
| Branch and ground contact | 8 | 8 | 0.000 m contact error on real branches; feet on the ground while walking |
| Environment integration | 6 | 6 | The near-camera leaf fade keeps animals visible, but dithering shows inside dense crowns |
| Camera | 7 | 7 | No-lag chase in flight; orbit and photo modes; pull-in at roofs and terrain |
| Mobile | ? | ? | Layout and touch verified in emulation only; fps not measured on a device |

**Phase 1 gate** ("satisfying movement, stable controls and believable animations"): met in automated and emulated
testing. Please fly both animals on a phone and run `?bench=1&autostart=1` before Phase 1 is called complete.

### Visual review captures

These are in `docs/benchmark/` and were rendered by the software renderer on the High preset:

- b1, b2: cockatoo perched (side and front);
- b3, b4: cockatoo flapping (side) and gliding (from below);
- b5: cockatoo walking;
- b6: flying-fox hanging;
- b7: camp roost;
- b8, b9, b10: flying-fox flapping, upstroke and gliding;
- b11: flying-fox climbing a trunk.

### Automated tests

`tests/through-wild-eyes-v3/test_twe.py`, Chromium:

- startup and species choice;
- branch-site extraction;
- full flight and landing for both species;
- distinct parameters and measured cruise speeds;
- clambering;
- cockatoo ground walking;
- the flying-fox's hard ground take-off and trunk climb;
- building collisions;
- species switching;
- save and reload;
- explorer saves untouched;
- Flight Lab;
- time of day and night vision;
- cameras and photo mode;
- save migration;
- simulated phone portrait and landscape (layout, FLAP button, stick, left-handed mode);
- presets;
- retry after a transient failure;
- the permanent-failure screen;
- the no-WebGL fallback;
- offline restart;
- console errors.

WebKit runs through the same script, but this environment's WebKit has never reported back from CI, so the CI result
is pending.

## Next: Phase 2, shared wildlife simulation (recommended)

Bounded to the two existing species:

1. Needs: hunger, hydration, energy, health, security; the bat's daylight sensitivity. Relaxed/Normal/Challenging/
   Realistic intensity.
2. Resources with seasonal and daily availability:
   - flowering eucalypts and figs for the bat (port the v3 Wild loop, including pollination credit);
   - lawn seeds and gum nuts for the cockatoo, with lookout behaviour;
   - the river for water.
3. Day/night schedules: the bat returns before sunrise; the cockatoo forages in the morning and evening and roosts
   communally at night.
4. Save the needs and discoveries per species. Schema 3, with a migration from 2.

**Then:**

- **Phase 3:** the first 5–10-minute structured loops, as defined in the brief.
- **Phase 4:** Survival, Life Story and dynamic objectives.
- **Phase 5:** utility AI, human activity reactions and emergent events.
- **Phase 6:** the duck. A new water movement component: swimming, water take-off and landing.
- **Phase 7:** ibis, possum, kookaburra and water dragon, one at a time.
- **Phase 8:** remaining modes, prioritised by play quality.
- **Phase 9:** polish.
- **Phase 10:** public beta.

## Polish backlog found during Phase 1

- **Bat flight beat:** add membrane billowing (curvature) and a stronger downstroke follow-through.
- **Cockatoo hop:** turn the hop into a real clamber with beak and feet.
- **Roofs:** add ridge and gutter perches; at the moment roofs are walkable surfaces.
- **Leaf fade:** soften the dither inside dense crowns, perhaps with alpha-to-coverage on High and Ultra.
- **Medium-detail player cockatoo** for the Low and Medium presets.
- **Hollows:** identify tree hollows (from fig and gum trunk geometry) for nesting in Life Story.
- **Cockatoo presence:** confirm a park-specific record before in-game text calls it a park resident.

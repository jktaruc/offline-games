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

## Phase 2: shared wildlife simulation (done)

See WILDLIFE_SIMULATION.md for the details.

- **Needs:** food, water, energy, health and safety, at five intensity levels (Off, Relaxed, Normal, Challenging, Realistic). Failure is non-graphic.
- **Food and water:** seeded per day and per replay, so food moves between plays.
  - Flowering gums and figs for the flying-fox; feeding at a second flowering gum counts as pollination.
  - Lawn seeds and roots, and gum nuts (on the ground or in the tree), for the cockatoo.
  - River drinking: the bat skims; the cockatoo drinks at the bank.
  - Food depletes visibly and regrows.
- **Senses:**
  - The bat's **Sniff the air** reveals flowering trees up to 350 m away and brightens their scent glow.
  - The cockatoo's **Look around** marks food, water, other cockatoos and nearby people.
  - Both are labelled in-game as game visualisations.
- **Day and night:**
  - A game clock with sunrise and sunset from the solar model.
  - The bat is unsafe in daylight away from the camp.
  - The cockatoo forages in the morning and afternoon and roosts communally at sunset.
  - Food regrows as time passes.
- **Saves:** schema 3, with a 2 → 3 migration (the energy switch becomes Free Roam needs; new per-species stats and story records).

## Phase 3: first playable loops (done)

These are the **Story** chapters, each 5–10 minutes. Steps are guided by an objective card, an arrow and a minimap ring, and anything done early still counts.

- **First Day (cockatoo, 15:24 → sunset).** Learn to fly to another tree → look around → forage on the grass → drink at the bank → find the flock and screech (it answers and starts following you) → roost with the flock in the tall tree at sunset. Time speeds up while you wait for evening.
- **First Night (flying-fox, dusk → before sunrise).** Let go and leave the camp → sniff the air → feed at a flowering gum → feed at a second gum (pollination) → skim the river → hang in the camp before sunrise. If dawn comes first, the night ends with a gentle retry screen.

If an animal becomes exhausted in a story, it wakes in a safe roost and carries on, and the end screen counts it as a close call.

## Phase 4, started early: Survival mode

- Needs at the chosen intensity; the clock runs at 1 game hour per real minute (Realistic: a quarter of that).
- Exhaustion ends the run with a summary and a personal best per species and intensity. Relaxed never ends.

## Also in this update

- **The park is never named in the game.** Places are described as an animal might know them ("The big white house on the rise", "The stone gate by the city"). Locals should recognise the place without being told. Licence credits stay in the menu.
- **iPadOS 15 (Safari 15) can start the game.** The shared three.js r187 bundle used class static blocks, which need Safari 16.4. It is now down-levelled with esbuild for Safari 15, which also fixes the v3 explorer on iPadOS 15. Safari 15 and older start on Low, which now uses a lighter player cockatoo, 2 AI cockatoos and 350 camp bats. This was tested by emulating the iPadOS 15 user agent; a real iPad mini 4 has **not** been tested.

## Next: Phase 4, objectives and progression (recommended)

1. **Life Story:** juvenile to parent for both species, built from more chapters on the Story framework:
   - cockatoo: hollow search, pairing, raising chicks;
   - flying-fox: first flight from the camp as a juvenile (young fly at about 3 months), then established colony
     member, then parent.
2. **Dynamic objectives** from the world state: flowering shifts, a crowded picnic lawn, a storm.
3. **Discoveries and an encyclopedia,** with sources.
4. **Species mastery,** turning Flight Lab into bronze, silver and gold challenges.

**Then:**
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

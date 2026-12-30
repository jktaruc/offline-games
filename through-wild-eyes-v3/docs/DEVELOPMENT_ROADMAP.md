# Development roadmap

Status as of 26 December 2026 (laughing kookaburra added; Phase 7 complete). Branch: `feature/parramatta-park-v3`. The game is published at `/through-wild-eyes-v3/`.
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

## Phase 4: objectives and progression (done)

### Survival mode

- Needs at the chosen intensity; the clock runs at 1 game hour per real minute (Realistic: a quarter of that).
- Exhaustion ends the run with a summary and a personal best per species and intensity. Relaxed never ends.

### Life Story

Five chapters per species, from juvenile to parent, built on the Story framework. Each chapter sets the life stage, so a juvenile flies slower, turns wider and tires sooner. Steps done early still count. The last chapter ends with **Continue as your chick / pup**, which starts generation 2 at chapter 1 and keeps the record of completed chapters.

| Cockatoo | What you do |
|---|---|
| 1. Fledgling | Hop between branches of the nest tree, fly to your parent in the next tree, follow it down to the grass and forage beside it. |
| 2. First Day | The Phase 3 story. |
| 3. Home Range | Visit 3 places, feed at 3 spots, land on a rooftop, fly a 4-ring course between the trees. |
| 4. Lookout | Join the flock, keep watch from a high perch while it feeds, screech when a person walks towards it, then lead it to a new lawn. |
| 5. Raising Chicks | Find a mate, find a hollow in a big old gum, carry food back to the chicks 3 times, watch the chick's first flight. |

| Flying-fox | What you do |
|---|---|
| 1. Crèche | A young bat in the camp: hang in 4 camp trees, climb across a branch, call to the colony. Near dawn your mother returns; hang beside her. |
| 2. First Night | The Phase 3 story. |
| 3. Long Night | Feed at 3 flowering gums and a fig, range 600 m from the camp, be home before sunrise. |
| 4. A Place in the Camp | Claim a high branch, move lower out of the midday heat, rest through the afternoon, skim the river at dusk. |
| 5. Raising a Pup | Forage while carrying your pup (slower, heavier), leave it in the crèche, feed again, get back to it before sunrise; weeks later, lead it on a flight round the camp. |

Time skips inside a chapter ("Later that night…", "Midday", "Weeks later…") show a short title card.

**Companions:** a parent that leads, a mate and a fledgling that follow, chicks in the hollow, a mother and a pup that hang beside you, a pup that clings to you in flight, and a walking person for the lookout chapter.

**Tree hollows** are placed on large gums at 6–11 m. **Look around** reveals them in the nesting chapter.

### Skills that change how you play

Five skills level up from what you do. Each level has a small, stated effect:

| Skill | Earned by | Effect per level |
|---|---|---|
| Flight efficiency | km flown | flapping costs 3% less energy |
| Landing precision | landings | branches are spotted 2 m further away |
| Foraging | feeds | feeding is 6% faster and gives 5% more |
| Knowing the place | places and food spots found | senses reach 7% further |
| Social confidence | calls answered | others answer from 8 m further away |

### Dynamic objectives

In Free Roam and Survival, an optional objective appears every so often from the current situation: an unexplored place nearby, food nearby, thirst, the evening roost (cockatoo), dawn coming (flying-fox), or a 3-ring agility course. Tap the card to skip one. Completing one gives skill XP.

### Field notes and mastery

- **Field notes** unlock as you play: species behaviour and habitat facts, each with its source (Australian Museum, NSW National Parks and Wildlife Service, BirdLife Australia and others). They are in the menu under Field notes.
- **Mastery** gives bronze, silver and gold tiers per species. Cockatoo: branch landings, rooftops, feeds, Flight Lab medal, Life Story chapters. Flying-fox: trees pollinated, home before sunrise, feeds, Flight Lab medal, Life Story chapters.

### Saves

Schema 4, with a 3 → 4 migration. It adds the Life Story record, field notes, the landing and rooftop counters, and the home-before-sunrise count. Earlier progress is kept.

### Fixes in this update

- **Cockatoo wing beat.** The wings beat alternately because the left wing's rotation was not mirrored. Both wings now beat together. A test checks that the left and right wing tips mirror each other through the stroke, for both species.
- **Climb across** only shows when a branch is within reach.
- The objective arrow for drinking now points at open water, not the river bank.
- Agility rings are placed in open air: clear of trunks, crowns and every part of a nearby roof.
- Skimming the river works along its whole length. The low-flight assist used the terrain model, which sits above the water surface in places, and lifted the bat off the water there; over the river it now uses the water surface.
- A save with missing settings no longer stops the game from starting; defaults fill the gaps.
- **Mixed-build start failure (found on a phone after release):** an offline cache from the previous version served an old `movement.js` next to a new `companions.js`, and the game stopped with "Importing binding name 'TREE_H' is not found". Every import between the game's own files now carries the build id, and the page is fetched network-first. A test plants old copies of every file in the offline cache and checks that the game still starts.
- Flying-fox branch climbing reaches 3.2 m, and trees now have up to 48 perch and hang points each (was 28), so camp trees have neighbouring branches to climb to.
- The drinking field note now describes belly-dipping, with sources (Sydney Bats; Department for Environment and Water, South Australia).

### Tests

- Each species plays through all 5 chapters and continues into generation 2, from a script (`tests/through-wild-eyes-v3/life_script.js`) driving the real controls and the deterministic `step()`.
- Skills change movement.
- Field notes, mastery and skills show in the menu.
- Dynamic objectives appear, can be skipped, and complete with XP.
- Ring courses started at every landmark can be flown ring by ring (48 of 48 rings).
- From every food tree and landmark, the drink target is open water and a low pass along it counts as a drink.
- The wing beat is symmetric.
- Save migration 3 → 4 keeps progress.

## Phase 5: ecosystem (done)

The world now runs on its own, and animals react to it rather than to scripts. One seeded plan per game day (`js/ecology.js`) decides the weather, the afternoon heat, the day's people and how flowering moves, so a day replays the same way.

### Wildlife AI

- **AI cockatoos run utility AI** (`js/utility.js`). Each bird has its own needs (food, water, energy) and a seeded personality (boldness, curiosity, sociability). At each decision it scores shelter, shade, drink, forage, scavenge, lookout, regroup, explore and rest, and takes the best, with a small bias towards what it is already doing. Story modes still steer the whole flock (forage, follow, roost).
- **Threats are judged per bird.** Every person, jogger, dog, picnic and tree crew is a threat with its own reach. A bird's flight distance is that reach scaled by boldness, so bold birds let people come closer. Perched birds only mind a crew's noise. When one ground bird flees, the others within 30 m go too.
- **Flock memory.** The flock knows the food near home. Exploring birds add new feeding spots, and a picnic within 60 m is noticed. Feeding birds draw their flockmates to the same patch.
- **Flying-fox camp.** A storm holds most of the colony in at dusk. The fly-out heads for trees in flower, so its direction moves when flowering moves (for example after a storm). A chasing dog, a crowd or a tree crew near the camp in daylight lifts 10–25 bats, which circle and resettle. On a very hot day a few bats fly down to belly-dip and drink in daylight, a sign of heat stress.
- **Ibis** (the shared park's birds) wait in a ring round a seated picnic, further out the more people sit there, walk in for the crumbs when the people leave, and hurry away from a dog.

### Human activity

- **Picnics** (weekends and some weekdays): a group walks in from the nearest path, spreads a blanket and sits. Scraps appear for bold cockatoos.
- **Dog walkers** in the morning and evening, on park paths. An off-lead dog roams and chases ground birds and barks.
- **Joggers** in the morning and evening.
- **A tree crew** on some weekdays: a van with a raised platform, two workers in hi-vis and a ring of cones close one big gum for the day. Nothing can land in it, and the flock roosts in another tall gum if it was theirs.
- People and dogs arrive out of the player's sight. Beyond 230 m they are hidden.

### Weather and heat

- **Storms** roll in on some afternoons when time flows; with time standing still, one passes every 6–10 minutes. The sky darkens, fog thickens, rain falls (500–1,800 drops by preset), gusts bend the trees and drift a flying animal, and distant thunder rumbles. There is no lightning flash. After a storm some gums finish flowering and others open.
- **Heat** follows the hour and the day's maximum. Shade halves its effect on water loss.
- New setting **Weather: Changing (storms roll in)**, now the default. Stories and Life Story chapters stay storm-free and crew-free, and their dogs stay on the lead, so scripted steps stay fair. The Flight Lab and the benchmark have no events.

### Gameplay

- New optional objectives come from the world: **shelter before a storm** (replaces the current objective), **rest in the shade** on a hot afternoon, **grab picnic scraps**, **warn the flock** when a dog heads for it (screech from a lookout perch), and **find the new flowering** after a storm (flying-fox).
- Safety now reacts to dogs, crowds, a crew's noise and being out in a storm. Flying into storm gusts costs extra energy.
- Toasts tell you about nearby events: a picnic, an off-lead dog, a tree crew, the flock finding food or being flushed, the camp lifting.
- The clock shows the weather ("Storm building", "Storm", "Clearing", "Hot").
- New field notes: *Coping with heat* (flying-fox; NSW Department of Climate Change, Energy, the Environment and Water; South Australian Department for Environment and Water), and two game notes, *Shelter from storms* and *Sharing the park*.
- New synthesised sounds: a dog's bark, thunder and rain.

### Saves

- Schema 5. A save on the old default weather ("calm") moves to "changing"; a chosen "breezy" or "windy" is kept. Explorer saves are not touched.

### Tests

- Utility scores: storm → shelter, heat → shade, thirst → drink, hunger → forage (less without a lookout), bold and hungry → picnic scraps, timid with a dog about → not; lookout, regroup, rest at night; flight distance shrinks with boldness.
- Storm: gusts, rain and dim light; the shelter objective takes over and completes; AI birds shelter; flowering moves afterwards.
- A fenced-off tree refuses a landing.
- An off-lead dog flushes the ground-feeding flock; a screech from a lookout warns them in time.
- Picnic: scraps, the flock spots them, ibis wait round the blanket, a bold hungry cockatoo takes scraps, the picnic packs up.
- Exploring adds food to the flock's memory.
- Camp: disturbance and resettling, fly-out direction follows flowering, a storm holds bats in.
- The day plan is deterministic, and stories stay storm-free.
- Cost per frame of the ecology and the AI flock, measured.
- Save migration 4 → 5.

## Phase 6: the Pacific black duck (done)

The third playable animal, and the first that isn't only a flier. It proves the movement architecture beyond flying animals: one new component (`SwimMotor`), a water landing target, and small marked branches in the shared motors.

- **Swimming.** Paddle with W or the stick; Shift (or the stick pushed fully) rushes, half paddling and half flapping, at a cost in energy. The duck glides on when it stops paddling and turns like a boat. Floating quietly is restful. It walks out up a low bank and back into the water; a steep bank stops it.
- **Water take-off.** The duck springs straight up off the water before it speeds forward, as dabbling ducks do.
- **Water landing.** The landing button picks open water ahead (nothing overhead, water all round) and makes an assisted approach that ends in a short skid. Gliding in low with the stick held down also lands on the water.
- **Feeding.** Dabble (the duck tips up, tail in the air) at patches of water plants near the banks, graze on lawns, and drink anywhere on the river.
- **Flight.** Fast and direct, little gliding, wide turns. Whistling wingbeats.
- **Model.** An original procedural Pacific black duck in the cockatoo's style: shingled, fawn-edged brown plumage (a small canvas texture), a cream face with two dark bands, a dark crown, a grey bill, a glossy green speculum (also on the folded wing), white underwings. Poses for swimming, tipping up, walking, flying and landing with feet forward.
- **AI ducks** replace the shared park's placeholder ducks (hidden at runtime; the shared module is unchanged). They paddle about, dabble, rest, swim out from people at the bank, and spring up and fly to quieter water when a dog comes close. Quack near them and they join you and paddle behind.
- **Ducklings** follow in a line on the water and waddle after you on a bank. They cannot fly.
- **Water effects.** Rings spread behind a paddling duck, spray flies on take-off and landing.
- **Story: River Morning.** Paddle, dabble, drink, spring off the water, land on the marked water downstream, find your ducklings and lead them to a quiet bank, away from people and dogs. If someone comes to the bank, the game picks another one.
- Free Roam, Survival and the Flight Lab (finishing on the water) all work for the duck. Life Story for the duck comes later; its menu button says so.
- Duck objectives: water plants or a lawn to feed at, a drink, other ducks to join, shelter on the water under the bank trees in a storm, shade on a hot afternoon.
- New skill: **Swimming efficiency** (duck only): paddle 3 % faster per level, practised by paddling.
- Field notes: Pacific black duck, yurangai, Dabbling, Straight up, The speculum, At home on land, Mixed ancestry, Ducklings (sources: Centennial Parklands, Field of Mars EEC, Ducks Unlimited, Macaulay Library).
- Mastery: distance paddled, water landings, feeds, Flight Lab medal, River Morning completions.
- The loading screen offers three animals.

### Tests

- River Morning plays through from the real controls (routes follow a path found over the water).
- Paddling builds speed, coasts and slows; rushing is about twice as fast.
- Walking out up a low bank and back into the water.
- The springing take-off rises before it moves forward.
- A glide-in landing on open water.
- The duck's Flight Lab finishes on the water with a time and medal.
- AI ducks paddle, dabble and rest; a dog flushes them and they land again on the river; a quack joins them.
- Survival starts on the water; the storm objective points at water under the bank trees.
- Measured: triangles for the player and AI duck models; AI duck and water-effect cost per frame.

## Phase 7, part 1: the Australian white ibis (done)

The fourth playable animal, and the first that lives mostly on foot. Phase 7 adds the remaining species one at a time; the ibis is first.

- **On foot.** Walk (about 0.7 m/s) or run with Shift (about 2 m/s). The ibis is a big, bold city bird: people only bother it when they are within about 3 m.
- **Wading** (a new part of the ground motor, not a reskin). The ibis walks into the water near a bank, a little slower, with its legs in the water. Deeper water, further than 3.5 m from dry ground, turns it back. It does not swim. A wading ibis can drink where it stands.
- **Probing.** Push the bill into soft lawns for worms and grubs, and into the shallows for crayfish and insects. These are its natural foods.
- **Bins and picnics.** A bin or picnic scraps fill an ibis up, but people food costs a little health, with a joke each time ("A single chip. Worth it? Not really."). Raiding a bin with people close by, or hanging about beside a picnic blanket, gets you shooed: a newspaper is flapped, picnickers wave their arms, safety drops and you hop back a step. No objective ever sends you to a bin.
- **Competition.** Another ibis feeding at a spot keeps it. Puff up and croak (Call): the croak-and-raised-wings display makes most give way, though a dominant bird may croak back.
- **Nesting material.** Pick up fallen sticks and carry one in the bill to the colony tree; land in it to work the stick into a nest.
- **Rain brings the worms up.** After a storm the soft lawns are full again, and a Free Roam objective points to one (from the 2018 Sydney research on ibis switching to earthworms after rain).
- **Flight.** Slow, heavy wingbeats with long glides, neck stretched out, legs trailing. Takes off from the ground or a branch; perches on branches (top contact) and lands on open ground.
- **Model.** An original procedural ibis: white body with a little grime underneath, bare black head and neck, long down-curved black bill, black-tipped flight feathers, lacy black plumes over the tail, the bare red skin under the wing (visible in the display), long dark legs. Poses for walking, probing, wading, perching, the display and flight.
- **AI ibis** replace the shared park's placeholder ibis (hidden at runtime; the shared module is unchanged). They probe the lawns, wade the shallows and raid bins on their own, flying when a target is far; give way to a stronger bird; wait in a ring round a picnic and walk in for crumbs when it packs up; step aside from people; run from dogs and fly up into a tree if chased; roost in the colony tree at night and come down in the morning.
- **Story: City Ibis.** Probe a lawn, wade and probe the shallows, perch in a tree, get past a picnic without being shooed (the chapter starts its own picnic nearby), and carry two sticks to the colony tree.
- Free Roam, Survival and the Flight Lab work for the ibis. Life Story comes later; its menu button says so.
- Ibis objectives: a lawn or the shallows to probe, a drink, a stick for the nests, getting past a busy picnic, worms after rain, shelter in a storm, shade on a hot afternoon.
- Field notes: Australian white ibis, Probing, A natural diet, City foragers, After the rain, In formation, Croaks and displays, Nests of sticks, A hidden red patch, Plenty in the park, Fewer in the wild (sources: Australian Museum, Field of Mars EEC, CSIRO, Museums Victoria, the Australian Museum and University of Wollongong rain study, the park's biodiversity strategy).
- Mastery: natural feeds, sticks taken to the colony, tree landings, Flight Lab medal, City Ibis completions.
- New sounds: a drawn-out guttural croak (stylised), slow soft wingbeats, a bin rummage.
- The loading screen offers four animals, two to a row.

### Fixes in this update

- The duck and ibis models shared one colour object between body parts, so tinting one part could darken another (the ibis's wings came out black). Each part now gets its own copy.
- Picnickers can be brought in from close by (a chapter no longer waits a minute for them to walk in from the path).
- The bank-drinking check is cached per half-metre, saving several water lookups a frame on the ground.

### Tests

- City Ibis plays through from the real controls (walking straight at targets; when blocked, flying over and landing on the ground again).
- Walking and running speeds; wading in with the legs in the water, being turned back short of deep water, and walking out.
- Take-off from the ground and a ground landing.
- Probing is natural food; a bin feeds the ibis but costs a little health; people near a bin or a blanket shoo it off; picnickers wave.
- A contested feeding spot: blocked, then won with a display.
- AI ibis forage on their own, wait in a ring round a picnic, run from a dog, roost in the colony tree at night and come down in the morning.
- After rain the lawns refill and the worms objective appears; ibis objectives include sticks and never a bin.
- Flight Lab medal, Survival start, field notes unlocked in play.
- Measured: triangles for the player and AI ibis models; AI ibis cost per frame.
- The Phase 5 picnic test now checks the game's own AI ibis instead of the shared park's.

## Phase 7, part 2: the common brushtail possum (done)

The fifth playable animal and the first that cannot fly. It lives in the trees at night.

- **Park presence.** The park's own pages and strategies do not name the brushtail possum. It is common in Sydney's suburbs (Australian Museum), and the in-game text never says it lives in this park.
- **Climbing** (the trunk climber shared with the flying-fox, tuned higher). The possum climbs into the crown, about 1.2 m/s, and steps on to a branch beside it, or into a hollow.
- **Running the branches** (a new canopy motor, not a reskin). Forward walks along the branch; at the end of a stretch it scampers on to the next connected one, in the same tree or a touching neighbour. Left and right choose at a fork; pulling back turns round; Shift hurries.
- **Balance.** Thin branches slow it, and hurrying on them makes it wobble and stop to steady itself.
- **Short leaps** of up to 3.2 m, aimed where the possum is looking, to another branch or into the next tree; a marker shows where a leap would land. It can jump down from a low branch, or run back along the limb to the trunk.
- **On the ground** it bounds (about 3.4 m/s) but is exposed.
- **Dens.** Tree hollows round its home; a neighbour's hollow is never free. Curled up in a hollow it is safe; out of one by day it is not. A night ends well when it is in a hollow at dawn.
- **Neighbours.** A few AI possums, each with a den and a small home range. They sleep in their dens by day, come out after dusk to run the branches and feed, and go home before dawn. Getting close to one in its range makes it growl and rear up; staying close starts a dispute: it lunges and chases you off (non-graphic; safety drops).
- **Food.** Fresh eucalypt leaves in the gums round home, eaten up in the branches; blossom and figs; bins on the ground (people food costs a little health, as for the ibis).
- **Sniff** shows food, free and taken hollows, neighbours and their scent-marked patches.
- **Story: Night Out.** Leave the hollow and step on to a branch; eat leaves; cross to another tree without touching the ground; get past a neighbour's tree without a dispute; find blossom or figs; at dawn, find a new free hollow and settle in.
- Free Roam and Survival work; the Flight Lab says a climbing course comes later; Life Story comes later.
- New skill: Climbing (leaps and canopy crossings make climbing and branch-running faster). Flight and landing skills are no longer listed for the possum.
- Field notes (10): the species, living with people, dens, leaves, blossom and fruit, built for trees, scent and squabbles, night noises, pouch and piggyback, short of hollows (sources: Australian Museum, Field of Mars EEC, NSW National Parks, Centennial Parklands, the park's biodiversity strategy).
- Mastery: natural feeds, canopy crossings, hollows used, nights survived, Night Out completions.
- New sounds: a growl and hiss (stylised), claws on bark, leap and landing thumps.
- The park's trees are mostly well spaced: measured from the tree models, only about 25 pairs of trees in the whole park have branches within leaping distance (the exact pairs differ between the simplified Low trees and the detailed ones). The possum's home is set in a stand with a few such pairs, and its den is on one of them.
- The loading screen offers five animals; the no-3D map page now describes the duck, ibis and possum too.

### Tests

- Night Out plays through from the real controls on Low and Medium trees (within one tree the test puts the possum on the branch nearest the next tree before it leaps).
- Climbing speed and height; trunk to branch and back; walking and scampering along branches; turning round; wobbling on a thin branch.
- Leaps both ways across a gap between neighbouring trees, each counted as a crossing.
- Dens: a neighbour's is refused, a free one accepted; safety by day and night in a den, on a branch and on the ground.
- A neighbour growls, then disputes; neighbours in dens by day, out at night, home at dawn.
- The Flight Lab refuses the possum politely; Survival starts in the den at dusk; field notes; cost per frame and triangles.

## Phase 7, part 3: the eastern water dragon (done)

The sixth playable animal, and the first reptile. Its presence is confirmed by the park's own pages (visitors see eastern water dragons) and its 2026 nature strategy (they shelter in the riverside vegetation near the amphitheatre); the dragon's stretch of bank is there.

- **Warmth** (new): a 0–100 game value shown as a bar, not a temperature in degrees. Basking (keeping still in the sun) warms it fast; moving in the sun warms it a little; shade, the river and night cool it. Cold makes it slow on land and in the water; too hot and it must cool off (it loses health if needs are on). Sun means daytime, no storm, and not under a crown or roof (its own tree doesn't shade a dragon on a branch).
- **Keeping still** is a disguise: after two seconds still, safety rises. A dog, or a person very close while it moves, disturbs it.
- **Running** with a sideways body wave; sprints are run up on the hind legs.
- **Swimming** (the duck's water motor, with a dragon's numbers) and **diving**: under water it is safe, cools, and holds its breath for up to 90 seconds (real dragons can stay under far longer); out of breath it comes up.
- **Climbing** trunks and **perching** on branches; from a branch over or beside the river it can **drop into the water** and dive.
- **Food:** insects in the bankside plants; yabbies and snails in the shallows.
- **Display** (the Call button): head-bobs and arm-waves; a big male nearby answers.
- **AI dragons** bask on the bank (males bob now and then), move between basking spots, and run into the river and dive when a dog or person comes close, coming back out later. A male displays at a young dragon that comes close.
- **Story: Sun on the River.** Bask until warm; catch insects; a dog comes along the bank: get into the river and dive; climb a branch beside the water and bask there; at dusk, roost on the branch (or float quietly in the river).
- Free Roam and Survival work; the Flight Lab says it is for flyers; Life Story comes later.
- Field notes (10): the species, dragons of this park, living by the sun, dive and wait, tail power, a mixed diet, bobs and waves, a place for the night, winter burrows, bold city dragons (sources: Australian Museum, Museums Victoria, Field of Mars EEC, National Parks Association of NSW, the park's 2026 nature strategy, a 2019 study of urban water dragon behaviour).
- Mastery: basks, insects and yabbies caught, dives, basks on a branch over water, story completions.
- The tree models give few branches out over the river (two within 400 m of the bank, measured), so "over the water" means a branch within 4 m of open water, and the drop is a short leap.

### Tests

- Sun on the River plays through from the real controls on Low and Medium trees (the test puts the dragon on the branch nearest the water within its tree).
- Warmth: basking gain, cooling in the river, slow when cold, the too-hot prompt, safety when still.
- Diving: depth, surfacing when out of breath, a drop from a branch into the river.
- AI dragons flee a dog into the water and dive; a male displays.
- No Flight Lab; Survival; objectives; field notes; cost.

## Phase 7, part 4: the laughing kookaburra (done)

The seventh playable animal, and the last species of Phase 7. Presence: the park's own pages and biodiversity strategy don't list it, but the local council lists the laughing kookaburra among the area's hollow-dependent native birds, the regional park plan for the river lists it along the banks, and citizen-science checklists for the park and its surroundings include recent records. In-game text never calls it an established resident of this park. Its family territory is the open parkland with big old gums between the house on the rise and the southern gardens, away from the other animals' homes.

- **Watching** (new): perched and still, the kookaburra spots prey moving in the grass below after a moment (a gold ring marks it). Higher perches see further but make longer dives; moving along the branch spots nothing. The third-person view tips down and pulls back to frame the ground. The Watch button marks everything moving nearby.
- **Prey** (new): earthworms, beetles, grasshoppers and skinks in open ground near trees. Each comes out of cover for a few seconds at a time and moves in its own way: worms stay put, beetles crawl, grasshoppers hop, skinks scuttle and stop. A bird on the ground, a person or a dog sends them into cover; at night nothing is out. Prey is generated per 24 m patch from a seed, so the same spots are there each visit, with more inside the territory.
- **The pounce** (new movement): from a perch the bird drops on to the marked prey with its wings swept back. Skinks may dart and grasshoppers hop as it starts, and a worm seen from far off pulls back if the dive is slow, so the dive is steered (left/right across the line of the dive, forward/back along it, up to 2.4 m). Assisted play drifts the aim towards the prey. Pull up aborts the dive.
- **Bash and swallow:** small prey is swallowed at once. A skink is too big: carry it up to a branch and bash it against the branch (E), then swallow it. Food for the chicks is carried to the nest instead.
- **Territory:** a Home ground bar that fades over time; perching in a part of the territory not visited for a while, laughing with the family and seeing off an intruder restore it. In Free Roam, a neglected territory brings an intruder from the next family.
- **The laugh** (Call): a territorial call. The family joins in when close; the next family answers from its own territory; an intruder close by leaves.
- **AI family** (2 to 4 birds by preset: a breeding pair and helpers): they hunt from perches round the territory and drop on to prey, move between perches, laugh at first light and towards dusk, roost together in one tree at night, and bring food to the chicks once there are chicks.
- **Nest candidates:** three hollows on big gums (one roomy, one too small, one already taken by lorikeets) and a termite nest high on a trunk. They are landing spots of their own; perching at one shows what it's like inside.
- **Story: Home Ground.** Laugh with the family at first light; find a hunting perch; catch 2 prey; catch a skink and bash it on a branch; patrol 3 parts of the territory; see off an intruder; find a good nest hollow; weeks later, feed the chicks twice.
- Free Roam objectives: a new hunting perch, a catch, a patrol of a part not visited for a while, the dawn or dusk chorus, an intruder. Survival works; the Flight Lab works (it flies); Life Story comes later.
- Field notes (13): the species, not really laughing, first light and dusk, wait and pounce, a good whack, what kookaburras eat, family helpers, home all year, hollows and termite nests, hollow users, everyone helps, breeding season, please don't feed them (sources: Australian Museum, NSW National Parks and Wildlife Service, NSW Environment and Heritage, Parks Australia, Centennial Parklands, Wildlife Victoria, San Diego Zoo Wildlife Alliance, the local council's hollows guide).
- New skill: Hunting (spot prey a little faster and catch it a little further off-centre with practice). Mastery: catches, hunting perches found, family choruses, intruders seen off, story completions.
- Possum fix: Night Out's neighbour step now points at the neighbour whose den is nearest yours. It used to take whichever neighbour was listed first, which on some days (the dens are seeded by date) was 130 m away across open ground.
- Test fix: the picnic test brings the picnickers in from close by, so its timing no longer depends on which lawn the day's seed picks.
- Shared fix: the game can now offer landing spots that aren't tree-model branches (the nest candidates). The cockatoo's Life Story hollows use the same route once found, so a player can land at a hollow with the Perch button (before, only the test could).

### Tests

- Home Ground plays through from the real controls on Low and Medium trees (flights are flown until 25 m from the branch, then the test lands on it; the test turns the camera to look at a prey animal).
- Watching: no marks while moving; marks after keeping still; all four prey kinds present; the view tips down.
- The pounce: a beetle made to dart 1.1 m sideways is missed without steering and caught when the dive is steered; a far-off worm pulls back.
- Bash: too big on the ground; bashed on a branch, then swallowed (food rises).
- Prey hides from a bird on the ground; nothing to pounce on at night; perch safer than ground.
- Family hunts, laughs with you, roosts together, laughs at dawn; an intruder moves in when the territory is neglected and leaves when laughed at; the hold fades and patrolling restores it.
- Nest candidates; Flight Lab; Survival; objectives; field notes; cost.

## Phase 8: Wildlife Career, Daily Challenge, Scenic Journey, Discovery and Sandbox (done)

All five modes are built on the systems that already existed: the course and ring checkpoints of the Flight Lab and Companions, the food spots, the stats and field notes of Phase 4, the weather, people and dogs of Phase 5, and each animal's own movement. Nothing is online, and no paid service is needed. Saves gain career medals, daily records, discoveries and the last Sandbox setup the first time each is used (no schema change).

Priority went by how well each mode played in measured runs: Wildlife Career and the Daily Challenge first (every course and count was played through by a bot, and the medal thresholds come from those runs), then Scenic Journey (the autopilot was made to finish every route before captions were written), then Discovery, then Sandbox.

- **Wildlife Career:** 14 challenges, two per animal (see GAME_DESIGN_DOCUMENT). Each states its measure and its bronze, silver and gold before you start, and shows the result, your best and your medal at the end. The menu lists them for the current animal with best results, plus medal totals for all animals.
- **Daily Challenge:** a seed from the local date picks the animal, the task and the targets (40 test days gave 23 different scenarios across all seven animals). Course times for medals come from the length of the day's course and the animal's speed, and are shown at the start. The best result per day and a medal streak are kept on the device.
- **Scenic Journey:** one route per animal, with the cinematic camera, the interface hidden and captions taken from the sourced field notes. The cockatoo, flying-fox, duck, ibis and kookaburra routes have an autopilot (flying, paddling, low flight and splash-downs, perching and hanging) that hands over as soon as you steer or flap; the possum and water dragon routes are steered.
- **Discovery:** 35 entries in six groups, each with a source (the park's biodiversity strategy and managers' pages, NSW Government and Environment pages, the local council's history and hollows pages, the Australian Museum and University of Wollongong, Parks Australia, and the field notes' own sources). Discovery mode shows beacons at the places still to find. Entries also unlock in Free Roam, Sandbox and Scenic Journey; the journal is in the menu. Landmarks are described, never named.
- **Sandbox:** animal, start place, time and time flow, weather (up to a storm now), survival needs, wildlife (quiet hides every second AI animal; busy adds a cockatoo flock and more ibis), people (none hides them; busy brings picnics, dogs and joggers), food abundance and movement assistance. Animal switching from the menu keeps the world. Leaving restores the player's own assistance and weather settings.
- **Fixes:** the in-game and help text said "W dives, S climbs"; the controls have always been the other way round (W climbs, S dives), so the text now matches. The river routes used by challenges stop where the river outline leaves the park instead of jumping to the far bank. A daily route shuffle used a random sort, which differs between browsers; it is now a seeded shuffle. Daily courses are built from the animal's fixed home point (or the day's start landmark), not from wherever the animal happens to be, so a day's targets and medal times are the same whatever the player did before. Every career and daily run starts clean: no storm, picnic, dogs or people left over, and nothing carried.

### Measured (Medium preset, desktop Chrome, bot players)

Bots fly straight at targets and land directly from 25 m, so they are faster than a person; gold was set at roughly 1.4 to 1.6 times a bot's time (or about 75% of a bot's count). Career challenges place food from a seed made from the challenge, so every attempt has the same layout (before this, the layout changed each attempt and the same bot made anything from 5 to 15 ibis feeds).

| Challenge | Bot result | Bronze / silver / gold |
|---|---|---|
| Aerial agility (cockatoo) | 19 s | 60 / 40 / 28 s |
| Perch precision (cockatoo) | 21 s | 80 / 55 / 36 s |
| River exploration (duck) | 36 s | 110 / 75 / 52 s |
| Water landings (duck) | 38 s | 150 / 95 / 60 s |
| Territory patrol (kookaburra) | 51 s | 150 / 100 / 70 s |
| Natural forager (ibis) | 9 feeds | 3 / 5 / 7 |
| Bankside hunter (water dragon) | 21 catches | 8 / 12 / 16 |
| Night foraging (flying-fox) | 7 to 10 trees | 2 / 4 / 6 |
| Perch hunter (kookaburra) | 3 to 4 catches | 2 / 3 / 5 |
| Habitat survival (water dragon) | 175 of 180 s | 95 / 125 / 150 s |

Not timed by a bot (thresholds are estimates; the counters were checked): Nest builder (ibis), Canopy navigation and Hollow hunt (possum), Dawn return (flying-fox). Scenic Journeys with the autopilot took 1.0 to 1.8 minutes.

### Tests

- Every career challenge starts for its own animal with an objective card; courses, counts and the hold played by bots end with a medal.
- Daily: same date, same scenario; variety over 40 days; a route played through; a retry gets the same targets; a storm day sheltered from, with the storm cleared afterwards; the streak.
- Scenic Journey: five autopilot routes completed with captions and a minimal interface; taking over by steering; the possum route has no autopilot; the interface comes back afterwards.
- Discovery: off in the stories; places, behaviours seen in other animals, people and combined entries; the journal; beacons hide when found.
- Sandbox: every setting takes effect; switching animal keeps the world; leaving restores your settings.
- The four menu sheets build for all seven animals.

## Phase 9: Polish and optimisation (done)

Measured first, then fixed the biggest problems, then measured again with the same tool (`tools/twe/perf_baseline.py`). All
measurements are emulated (headless Chromium, software rendering); nothing has been measured on a physical device yet. See
MOBILE_PERFORMANCE_BUDGET.md for the full tables.

- **Performance:** triangles down 24–40% on Low and Medium on every device; flight-scene draw calls down 9–59% (phone Low
  111 → 45). Blossom and figs use 20-triangle flowers (3,072 blossom flowers had been 245k triangles, always drawn); the
  flying-fox camp roost is hidden beyond 420 m; the shared park's bridges are merged at runtime into 3 meshes (up to 96 draw
  calls before); AI animals cast shadows only within 35 m.
- **Bug fixed:** AI ducks, ibis, kookaburras and cockatoos far from the camera froze in place, all but the first of each
  group, because of two frame-skipping checks that never lined up.
- **Loading:** already had retries, a watchdog, a failure screen and context-loss handling. The failure screen now says in
  plain language what to do (offline or not). New tests cover a stalled download and a missing game file.
- **Tutorials and UI:** a short tip card the first time you play each animal and each Phase 8 mode, with Got it and No more
  tips; Show tips again in the menu also replays the first-time control prompts. Every menu sheet was checked on a phone in
  portrait and landscape: dropdowns and sliders are now 44 px tall, checkbox rows and journal headings are 44 px tap targets,
  and no text is under 12 px. Scenic Journey's Autopilot and End journey buttons were tested with taps.
- **Accessibility:** a Text size option (Normal, Large, Larger; the fixed-size action buttons, map and markers stay as they
  are). A contrast audit of every text element against a worst-case bright sky behind the panels found nothing below WCAG
  AA (lowest 5.5:1); journey captions gained a dark backing. Captions for important sounds the player didn't make, when
  subtitles are on: thunder, a dog barking, the cockatoo flock's alarm and kookaburras laughing. Reduced motion now holds
  the cinematic camera steady. Volume sliders for each sound type already existed.
- **Balance:** the four Wildlife Career challenges no bot had played were timed: Dawn return 108 s (now 340/230/160 s),
  Nest builder 6 sticks (2/3/5), Hollow hunt 23 s (75/50/35 s). Canopy navigation could be farmed by leaping back and forth
  between two branches; counting new trees instead didn't work either, because the canopy near the possum's home is patchy
  (the biggest group of trees joined by leapable branches is 4 on Medium and 2 on Low). It is now a timed route: leap into
  the next tree, then reach two more marked trees, with 5 s added for each touch of the ground (bot 49 s + 2 touches = 58 s;
  185/120/85 s). The water dragon could fill its food need by foraging only about 5% of the time: bankside insects now give
  14 food (was 20) and last 3 feeds (was 4); Bankside hunter re-timed (bot 18; 6/10/14). Survival drain rates are the same
  for every animal (food 6.6 a minute on the ground, 11.4 in flight, on a 0–100 scale); with them, the ibis forages about
  11% of the time and the flying-fox about 19%, so those stay as they are.
- **Animation, audio, environment:** landings and take-offs no longer snap: every joint cross-fades for 0.25 s when the
  animal changes between resting, flying, swimming, climbing and leaping (not the flying-fox, whose membrane is rebuilt from
  its bones); the camera eases its distance, height and heading for 0.7 s; and a bird turns to face the perch over the last
  45% of its approach instead of the last tenth of a second (peak turn rate down about a third). The sound mix was measured
  by rendering every sound offline (`tools/twe/audio_levels.py`): calls had spanned 22 dB (the flying-fox chatter was 20 dB
  quieter than the cockatoo's screech) and now sit within 6 dB of each other; thunder, barks and splashes were lifted.
  Leaves are knocked loose when a bird lands in a crown; the flying-fox's skim drink splashes; the water dragon's dives and
  surfacing ring the water; a wading ibis's steps ring it too. The animal models were not changed.
- **Known issues:** the once-blank journey screenshot could not be reproduced (a lost WebGL context would have shown its
  own overlay); the camera and the animal's position now recover from an invalid value, and the suite checks none occur.
  Daily Challenge targets are now the same at every graphics preset: the Perch run marks trees (tree positions are the same
  everywhere) instead of branch sites (which come from each preset's tree models); 59 daily courses compared identical.

### Tests

The suite gained checks for: the tip cards; sound captions; text size; the steady reduced-motion camera; the scene
optimisations; far-away animals animating; landing cross-fades, camera easing and leaves; the position guards; a non-empty
journey frame; a stalled download and a missing game file; the four newly timed career challenges; and daily targets matching
on Low, Medium and High.

## Phase 10, part 1: animal vision for the flying-fox (done)

Research on how each of the seven animals perceives the world is in ANIMAL_SENSES.md, with sources. The first view built
is the grey-headed flying-fox's (`js/vision.js`, the Vision button or G; remembered between visits):

- **At night:** rods only, so one channel, weighted towards blue-green light, with a slight blue-grey tint and a little brighter.
- **By day:** two cone types, so a protanope-style colour model with colour muted to half.
- **Always:** softer detail; the scent glow of trees in flower drawn in colour on top (larger and stronger than usual).
- **How:** the finished frame is copied and redrawn through one shader pass, so the shared park renderer is unchanged and
  it works on every preset (on High the ambient-occlusion pass leaves no depth, so the glow is drawn without occlusion there).
- **Cost (emulated, software renderer):** 5–10% more render time (phone Low +1.9 ms, iPad Medium +22.6 ms of 222 ms). A first
  version with four exact-gamma taps cost 19–24%. Only drawn while switched on.
- **First use** explains it as a game visualisation. Other animals have no Vision button yet.

Next views, in the order of the research: cockatoo (ultraviolet false colour), kookaburra (movement), ibis (remote touch),
duck (near-360° panorama), possum (scent trails, whiskers), water dragon.

## Phase 10, part 2: Free Roam autopilot (done)

The Auto button (or O) hands the animal over in Free Roam, Sandbox and Discovery (`js/autopilot.js`). It chooses what to do
next from the time of day and the needs (or a steady round of feeding, drinking and resting when needs are off), and drives
the same controls a player uses, so it flies, walks, swims and climbs with the real movement. Steering, flapping or pressing an
action takes the controls back; the camera, Vision, photo and menu keep it on. The status card says what it is doing.

- **Cockatoo:** gum nuts in the trees, seeds on the lawns, a drink at the river, rests in a gum; roosts at night.
- **Flying-fox:** out from dusk: blossom and figs, a low skim over the nearest river for a drink; back to the camp before dawn.
- **Duck:** dabbles for water plants, grazes, floats and preens; rests on the water at night.
- **Ibis:** probes lawns and shallows (croaks to claim contested food), drinks while wading; roosts in the colony tree at night.
- **Kookaburra:** hunting perches, watches, pounces and steers the pounce, bashes and swallows on a perch, laughs; roosts at night.
- **Possum:** at night leaves the hollow, climbs to leaves and blossom; at dawn climbs into a free hollow to sleep.
- **Water dragon:** basks when cold, cools off in the river when hot, snaps up insects and yabbies; rests at night.
- **Danger:** a dog close by (or a person right beside a grounded animal) sends a flyer away.

Two minutes unattended per animal (emulated): cockatoo 13 feeds, ibis 10, duck 8, kookaburra 8, water dragon 7, possum 4,
flying-fox 3 (plus a skim); every animal stayed on autopilot. Generators run one step per frame; the planner costs no draw calls.

## Phase 10, part 3: the riverfront (done)

The map continues east past the park, down the river to the city and the white-lattice museum, from OpenStreetMap data (see the
README, "Riverfront"): ground from x 895 m to 1,235 m, 40 buildings (the tallest 177 m), 36 paths, 5 bridges and crossings, a
lit forecourt and planting. Roofs are flight colliders and can be landed on; the minimap reaches the museum; places are described,
not named. Path and bridge ribbons are batched into one mesh per material (21 meshes in all). Cost (emulated): nothing from inside
the park (it is beyond the view); at the riverfront +20 draw calls and +54k triangles on Low.

## Next

- **Phase 10 (public beta):** description, screenshots, trailer, control guide, known limitations, credits, licences and save notes.
- **Before or during Phase 10:** measure on a physical phone and the iPad mini 4 (`?bench=1&autostart=1`); consider simpler far-away models for AI animals; the possum's patchy canopy (more leapable links near its home).
- **Later for the kookaburra:** Life Story (fledgling to breeding bird), fledglings learning to laugh, snakes as prey.
- **Later for the water dragon:** Life Story, winter burrows, nesting.
- **Later for the possum:** Life Story (juvenile to parent), roof dens on buildings, a climbing course.
- **Later for the ibis:** Life Story from juvenile to nesting adult (the brief's progression: juvenile, skilled forager, adaptable adult, established nesting individual).
- **Later for the duck:** Life Story from duckling to parent.
- **Phase 9:** polish.
- **Phase 10:** public beta.

Still pending from earlier phases: a hands-on test on a physical phone and on the iPad mini 4 (iPadOS 15), and a `?bench=1&autostart=1` run on them.

### Also from earlier updates

- **The park is never named in the game.** Places are described as an animal might know them ("The big white house on the rise", "The stone gate by the city"). Locals should recognise the place without being told. Licence credits stay in the menu.
- **iPadOS 15 (Safari 15) can start the game.** The shared three.js r187 bundle used class static blocks, which need Safari 16.4. It is now down-levelled with esbuild for Safari 15, which also fixes the v3 explorer on iPadOS 15. Safari 15 and older start on Low, which uses a lighter player cockatoo, 2 AI cockatoos and 350 camp bats. This was tested by emulating the iPadOS 15 user agent; a real iPad mini 4 has **not** been tested.

## Polish backlog found during Phase 1

- **Bat flight beat:** add membrane billowing (curvature) and a stronger downstroke follow-through.
- **Cockatoo hop:** turn the hop into a real clamber with beak and feet.
- **Roofs:** add ridge and gutter perches; at the moment roofs are walkable surfaces.
- **Leaf fade:** soften the dither inside dense crowns, perhaps with alpha-to-coverage on High and Ultra.
- **Medium-detail player cockatoo** for the Low and Medium presets.
- **Hollows:** placed on large gums for Life Story (done in Phase 4); a later pass could take them from real trunk geometry.
- **Cockatoo presence:** confirm a park-specific record before in-game text calls it a park resident.

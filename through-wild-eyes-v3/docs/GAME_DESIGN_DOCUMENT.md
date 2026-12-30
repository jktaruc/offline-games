# Through Wild Eyes — Game Design Document

Ronin Lab · working title · preview build. The environment is the Parramatta Park v3 recreation. This document covers
Phases 0–3 and the start of Phase 4.

**Unnamed on purpose.** The game never names the park or its landmarks. The page title, loading screen, HUD,
discoveries and menu describe places as an animal might know them, such as "The big white house on the rise" or "The
river bend". The goal is that someone from the area realises where they are by themselves. Licence credits stay in
the menu, and the design documents use real names.

## 1. Vision

Players experience one real place, Parramatta Park in Sydney, through the eyes of the animals that live there. The same
tree, roof or river means something different to each species:

- **Tree:** a perch and lookout for a cockatoo; a roost and a place to hang for a flying-fox. Later it is a climbing
  route for a possum.
- **Roof:** somewhere a cockatoo can land and walk. It is an obstacle for a flying-fox.
- **River:** a drinking stop the flying-fox skims on the wing. Later it is a home for a duck and an obstacle for a
  possum.

The tone is family-friendly, curious and calm. Survival pressure is optional, and consequences are never graphic.

## 2. Design pillars

The brief's priorities, in order:

1. **Satisfying movement.** Each animal moves by its own rules. Shared components are tuned per species, not reskinned.
2. **Distinct identities.**
   - The cockatoo is fast, agile and social. It lands often, perches on top of branches, walks on the grass and roofs,
     and screeches.
   - The flying-fox is slow and powerful. It glides long distances at dusk, lands by grabbing a branch and hanging
     upside down, and drops off a branch to take flight. It struggles on the ground and climbs trunks to relaunch.
3. **Meaningful exploration.** Landmarks are discovered by visiting them. Branches, roofs, the river and the camp are
   places to use, not decoration.
4. **A strong first five minutes** (see §5).
5. **Replayability and variety:** time of day, wind, Flight Lab times, two animals, and more to come.
6. **Believable animation:** see the visual quality review in DEVELOPMENT_ROADMAP.md.
7. **Mobile performance and accessibility:** see MOBILE_PERFORMANCE_BUDGET.md.
8. **Geographic and ecological accuracy.** The park geometry is the v3 digital twin. Species facts are sourced, and
   gameplay adaptations are labelled as such (SPECIES_DESIGN.md).

## 3. What this build contains (through Phase 4)

| Area | Implemented |
|---|---|
| Species | Sulphur-crested cockatoo and grey-headed flying-fox, both fully playable. Duck, ibis, possum, kookaburra and water dragon appear in the picker as planned. |
| Modes | **Free Roam**: instant species choice, time-of-day and weather controls, optional relaxed needs, optional flowing time, photo mode. **Story**: *First Day* (cockatoo) and *First Night* (flying-fox), 5–10 minutes each. **Life Story**: five chapters per species from juvenile to parent, then continue as your chick or pup (see DEVELOPMENT_ROADMAP.md). **Survival**: needs at a chosen intensity, flowing time, a personal best. **Flight Lab**: the test course with medals. |
| Progression | Five skills (flight, landing, foraging, knowing the place, social) that level up from play and each give a small stated bonus. Optional dynamic objectives in Free Roam and Survival. Field notes with sources. Bronze, silver and gold mastery per species. |
| Simulation | Needs: food, water, energy, health, safety. Seeded food and water. Senses: Sniff and Look. A day/night clock with species schedules. A flock that forages with a lookout, follows you when you join it, and roosts at sunset. |
| Movement | Flight (flapping, gliding, banking, climbing, diving, stalls in advanced mode) and an assisted approach and landing (perch on top or hang underneath). Branch sidling and clambering, ground walking (cockatoo) or crawling (bat), and trunk climbing (bat). |
| World use | Perch and hang points come from the real branch geometry of every tree. Roofs are solid and can be landed on. The river can be skimmed, and the camp is home for the bats. |
| Ambient life | A flying-fox camp of about 700 bats hanging from real branch undersides; part of the colony streams out at dusk. A small AI cockatoo flock uses the player's movement components. Walkers, cyclists, ibis and ducks come from v3. |
| Cameras | Third person, animal-eye first person, cinematic, aerial, and photo mode with capture. |
| Controls | Keyboard and mouse, gamepad, and touch: floating stick, drag to look, context buttons. Left-handed layout, sensitivity, optional climb and descend buttons, reduced motion, subtitles for calls. |
| Saves | Versioned local save with migrations, per-species records, and export and import. Explorer saves are never touched. |
| Reliability | Real loading progress, a 30 s timeout with 3 retries per asset, a watchdog, Retry / Low quality / 2D map options, a WebGL 2 check, context-loss handling and an offline cache. |

## 4. Core loop (Free Roam)

The loop is: look around, choose a destination, take off, fly, land, rest or observe, then repeat. Landmarks the
animal visits are added to its discoveries. Energy is off by default. When it is on, flapping costs more than
gliding, and resting on a branch or the ground recovers energy. A tired animal can only flap weakly and is prompted to
land. Nothing fails.

## 5. The first five minutes

**Cockatoo (morning).**
1. You start on a branch near Old Government House. Calls from the flock carry across the lawn.
2. The prompt says to hold TAKE OFF; you launch with a burst of wingbeats.
3. A gold ring marks the nearest branch within 42 m, with its distance.
4. Tap PERCH (or the ring) and the bird flares and lands on the branch.
5. Next: try a roof, walk on the lawn, screech (nearby AI cockatoos answer), or hop to the next branch.
6. The minimap shows landmarks; reaching one gives a "Discovered" message.

**Flying-fox (dusk).**
1. You wake hanging in the riverside camp among the colony, which chatters around you.
2. LET GO drops you into flight. The bat is slower and heavier than the bird, and long glides are its strength.
3. Part of the colony streams out over the park as you leave.
4. HANG lands you on a branch: the bat swoops up, flips and hangs from its feet.
5. Landing on the ground is possible but awkward. A short flap won't lift the bat; you either hold FLAP for a laboured
   launch or climb a trunk and drop.
6. Skimming the river gives a drink.

## 6. Planned modes

These follow DEVELOPMENT_ROADMAP.md:

- **The Pacific black duck** is playable (Phase 6): swimming, dabbling, a springing take-off from water, water landings, Free Roam, Survival, the Flight Lab and its story, River Morning. Its Life Story comes later.
- **The Australian white ibis** is playable (Phase 7, the first of the remaining species): walking, wading near banks, probing lawns and shallows, bins and picnics with harmless comic shooing (people food costs a little health, so natural food is the better choice), displays over feeding spots, carrying sticks to the colony tree, Free Roam, Survival, the Flight Lab and its story, City Ibis. Its Life Story comes later. 
- **The common brushtail possum** is playable (Phase 7): the first animal that cannot fly. Climbing trunks, running and balancing along branches, short leaps between trees, dens in hollows by day, territorial neighbours at night, Free Roam, Survival and its story, Night Out. Its park presence is not confirmed by the park's own sources, so the game never claims it lives there.
- **The eastern water dragon** is playable (Phase 7): warmth from the sun, basking and keeping still, swimming and diving, climbing and dropping off branches into the river, AI dragons on the bank, Free Roam, Survival and its story, Sun on the River.
- **The laughing kookaburra** is playable (Phase 7, the last species of the phase): watching the ground from a perch, steering a pounce on to prey that darts, bashing a skink on a branch, a family group that hunts, laughs and roosts together, a territory to patrol and defend from a neighbour, nest hollows to check, Free Roam, Survival, the Flight Lab and its story, Home Ground. Its park presence is in the area but not named by the park's own sources, so the game never calls it a park resident.
- **Survival** and **Life Story** are built (Phase 4). Phase 5 adds storms, heat, dogs, picnics and a tree crew to Free Roam and Survival, with optional objectives built from them (shelter before a storm, shade, picnic scraps, warn the flock, new flowering). Stories stay storm-free so their steps stay fair.
- **Wildlife Career** (built, Phase 8): two mastery challenges for each animal, each with bronze, silver and gold on one stated measure (a time, a count, or seconds held in good shape). Cockatoo: Aerial agility (rings and a landing, low course) and Perch precision (five marked branches). Flying-fox: Night foraging (trees pollinated) and Dawn return (a river drink, then hang in the camp). Duck: River exploration (five markers on the water) and Water landings (four markers). Ibis: Natural forager (natural feeds only) and Nest builder (sticks to the colony tree). Possum: Canopy navigation (a timed route: leap into the next tree, then reach two more marked trees; each touch of the ground adds 5 s) and Hollow hunt (a free hollow). Water dragon: Habitat survival (warm enough, not too hot, out of a dog’s way, for three minutes) and Bankside hunter. Kookaburra: Perch hunter (catches) and Territory patrol (all six parts). Medal times were set from measured bot runs (see DEVELOPMENT_ROADMAP).
- **Daily Challenge** (built, Phase 8): one scenario a day, from a seed made from the local date: an animal, a task (a food route, a hunt, a chain of perches, a river run, a storm to shelter from, or three places to discover) and its targets. Everyone gets the same animal, task, targets and medal times on the same date, at any graphics setting: courses are built from the animal's fixed home point, and the Perch run marks trees rather than individual branches. Times for medals are set from the length of the day’s course and shown at the start. Records and the medal streak stay on the device; nothing goes online.
- **Discovery** (built, Phase 8): 35 entries in six groups (habitats, behaviours, native plants, ecological relationships, conservation, landmarks), each with its source. Places unlock by visiting them (Discovery mode shows a blue beacon at each place still to find, with an arrow to the nearest), behaviours by watching other animals do them or doing them yourself, and conservation entries by finding the entries they draw on. Discoveries also unlock in Free Roam, Sandbox and Scenic Journey, never in the stories, and the journal is in the menu. Landmarks are described, never named.
- **Sandbox** (built, Phase 8): choose the animal, where to start (its usual place or any landmark), time of day and whether it flows, weather (calm to a storm now), survival needs (off to challenging), wildlife (quiet, normal, busy: an extra cockatoo flock and more ibis), people (none, normal, busy: picnics, dogs and joggers all day), food (scarce to plenty) and movement assistance. Switching animal from the menu keeps the world; leaving restores your own settings.
- **First-time tips** (Phase 9): a short card the first time you play each animal and each of these modes; Show tips again in the menu replays them and the control prompts.
- **Scenic Journey** (built, Phase 8): one guided route per animal with captions taken from the field notes, the cinematic camera and almost no interface. Five have an autopilot you can take over by steering: the cockatoo’s Morning flight, the flying-fox’s Sunset departure, the duck’s River journey (paddling, low flight and splash-downs), the ibis’s Lawn to colony and the kookaburra’s Dawn chorus tour. The possum’s Night canopy route and the dragon’s Riverbank morning are steered by the player.
- **Migration**: future, once there is more than one environment.

## 7. Failure and recovery (non-graphic)

- Bumping into a building or crash-landing just slows the animal and shows a short "Bump!" message.
- Running out of energy (when meters are on) leaves only weak flapping, with a prompt to land and rest.
- Later modes will add returning to a safe habitat, checkpoints, or continuing as a descendant.

## 8. Controls

| Action | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Steer, climb, dive (flight); walk (ground) | WASD or arrows (W climbs, S dives; on the ground W walks, Shift runs) | left floating stick (or right side in left-handed mode) | left stick |
| Take off, flap (hold), let go | Space | big yellow button | A |
| Perch or hang on the marked branch | E | PERCH or HANG button, or tap the gold marker | B |
| Land on the ground, hop or climb across branches, climb a trunk | Q (L also lands on the ground) | secondary button | X |
| Call | R | Screech or Call | — |
| Look and zoom | mouse drag, wheel | drag right side, pinch | right stick |
| Camera, animal-eye view, photo, time, menu | C, V, P, T, M or Esc | Cam, Photo, Menu | Y, Select, Start |
| Animal vision (flying-fox so far): the view filtered towards what the animal sees | G | Vision | — |
| Autopilot (Free Roam, Sandbox, Discovery): the animal goes about its life; steer or press an action to take over | O | Auto | — |

Only actions that apply to the current animal and state are shown.

## 9. Ethics and tone

- There is no hunting or graphic harm in this phase. When the kookaburra arrives (Phase 7), prey capture will be
  abstracted.
- The game will not encourage feeding wildlife. The ibis design will show natural food and the risk of human food.
- The flying-fox is a threatened species, and in-game text presents the camp's protection.

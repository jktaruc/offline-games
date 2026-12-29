# Through Wild Eyes · Ronin Lab

The [beta](BETA_NOTES.md) supports Cockatoo, Flying Fox and Duck in all five modes. The earlier design decisions below document how the game evolved.

## Phase 0 decision

The first release asks a single question. From the same branch above the river, can players tell which animal they control by its departure, turn and arrival? Give both a complete, untimed Free Roam session. Keep the existing games as independent controls for comparison. This preview uses the V2 George Street–Old Government House–Noller Footbridge corridor. The edge turn protects the unfinished surroundings.

I reviewed the implementations at repository revision 8784a6b.

|Candidate|What works|What needs to change|
|---|---|---|
|[Wild](../../wild-parramatta-park/) | Three.js r128 with V2 data, camera clearance, touch capture, first person, sustained flapping, steerable descent, 24 explicit endpoints, curved approaches, launch cancellation, versioned offline startup. Park Trail has five ordered steps and a local time record. The custom bird has articulated primaries, crest, tail and paired feet. | A single bird is hard-coded into movement, pose, HUD and sound. Folded wings switch meshes. Contact is a root constraint with fixed claws. The daytime adapter has no clock. |
|[V3 Wild](../../parramatta-park-v3/js/wildlife.js) | Real flying-fox prototype found. Flight-path pitch, thrust, speed-dependent steering, drag, flap rhythm, colony instancing, dusk, nectar, pollen transfer, return before dawn, energy and score. Has joystick, flap, orbit and zoom. | Integrated into a different ES module renderer, world and UI. Primitive capsule body, hard-edged flat membranes and two pivots per wing. Crown proximity starts feeding. That is insufficient to prove gripping or controlled reacquisition of a branch. |
|[Parramatta Park V2](../../parramatta-park-v2/) | Relief, mapped vector surfaces, heritage detail, tree profiles, progressive maps, moving water, sky and LOD. Explorer retains its map, presets, walking, stamps and aerial view. | Aerial visibility exposes approximate areas. Mobile overdraw, shader compilation, reflections and narrow cameras near trees need measurement. Explorer navigation and its storage are outside the animal controller. |

Use Wild's V2 adapter, controls and contact solver. Adapt V3 flying-fox dynamics to V2 axes. Keep the V3 renderer, camp location and timed challenge in that game. Its distant camp lies beyond this benchmark. No new engine, account, API key or paid service.

## Player experience

Choose a species directly. The cockatoo surveys the house in daylight. The flying fox starts under a branch near the river at dusk. Look around before letting go. Compare sustained flapping and a glide, bank across the canopy, then choose a highlighted branch. A landing can be interrupted. Pause to move between three starting trees or change species. A second flight at the same place and time is useful for comparison.

No survival loss, countdown, locked species or mandatory route in this phase. Completion means the player can land and take off again, in either view, with one thumb steering and one controlling lift. Later stories connect these movements to food, social groups and safe returns. Avoid feeding by humans and graphic injury. See the [roadmap](DEVELOPMENT_ROADMAP.md) for gates.

## Phase 1 field review

Open the [portrait](benchmark/menu-portrait.jpg) or [landscape](benchmark/menu-landscape.jpg) selector. The [20-second clip](benchmark/flight.mp4) shows the flying fox first and the cockatoo second. The harness advances five 1/60 s physics steps for each frame, draws the camera and rig, and encodes the canvases at 12 frames per second. The two deliberate view changes at rest show the animals from the side. The on-screen controls are outside the canvas. Assess interaction separately in the live build.

|Check|Observation and evidence|Remaining work|
|---|---|---|
|Silhouette and anatomy|[Cockatoo side](benchmark/cockatoo-side.jpg) shows the crest, hook bill and swept tail. [Flying fox side](benchmark/fox-side.jpg) shows the russet collar, muzzle and hanging body. Each has two wings and two feet.|Close views show simplified ears, collar and feather transitions. Obtain qualified anatomical review before promoting these as high-fidelity models.|
|Materials and integration|White plumage reads against the house. The grey head and warm mantle contrast with the water at dusk. Foliage recedes near the lens.|Wing webbing and fur use vertex colour. The river is very dark in low light, background trees simplify and authored branch leaves are angular.|
|Take-off and camera|The first clip showed the branch between the lens and bat for three frames. The revised [drop](benchmark/fox-launch.jpg) keeps the camera below it. Compare the [powered jump](benchmark/cockatoo-launch.jpg).|A quick turn into a neighbouring tree can still bring foliage through a wing. First person uses a level reference while hanging for comfort.|
|Motion and glide|Compare [membrane bank](benchmark/fox-bank.jpg), [open membrane](benchmark/fox-glide.jpg), [feather bank](benchmark/cockatoo-bank.jpg) and [spread primaries](benchmark/cockatoo-glide.jpg). Wing joints follow a delayed beat. The same inputs produce different turns and launch directions.|The flight solver is assisted. Wingbeat cadence and contact timing are estimates. The bird's switch between folded feathers and spread primaries can be abrupt.|
|Landing and contact|[House perch](benchmark/cockatoo-contact.jpg) and [river grip](benchmark/fox-contact.jpg) retain a stable origin. The [final turn](benchmark/fox-grip-turn.jpg) keeps the lens below the branch as the bat rotates about its feet. Ground approaches are tested separately.|Root and curled digits approximate purchase. No inverse kinematics or individual talon solver. The automatic final turn can be brisk.|
|Controls and rendering|Touch checks cover launch, steering, cameras, grip, landing, changing species, light and restart. See [local measurements](MOBILE_PERFORMANCE_BUDGET.md).|Playwright cannot assess thumb comfort, frame pacing on iOS hardware or what a first-time player finds intuitive.|

**Decision.** Publish for movement evaluation. The controlled tests establish distinct flight and repeatable contacts. Keep the physical-device and player comfort gate open. Before starting needs or flock work, compare both animals on the same river route on a phone. Check readability, drift while gliding, cancellation and re-gripping, warm frame pacing and whether players discover the controls unaided. If that passes, Phase 2 should test one seed patch and two compatible blossom trees before adding longer stories.

## Phase 2 field review

The default for a new player is [Living World](WILDLIFE_SIMULATION.md). The [portrait](benchmark/menu-portrait.jpg) and [landscape](benchmark/menu-landscape.jpg) selectors lead with the animals. Omit location names from the title, interface, accessibility labels and launch prompts. Players can recognise the landscape through the architecture, river and approaches. Retain source attribution.

The [first feeding opportunity](benchmark/seeds.jpg) appears within reach at launch. The player can then look for a wetter meal, head for the bank or keep flying. A [dusk departure](benchmark/bloom.jpg) offers an alternative choice between figs and another compatible blossom. Free Roam retains manual lighting, launch sites and unlimited flight. Observe whether first-time players can discover a second feeding site and drink without instructions before building Phase 3 routes.

## Phase 3 adventures

Choose **Adventures** on the [portrait](benchmark/menu-portrait.jpg) or [landscape](benchmark/menu-landscape.jpg) selector. Both animals are immediately available. Each route has seven goals and its own clock. Returning players retain their chosen mode. New players still start with Living World selected.

|Goal|[Morning chorus](benchmark/cockatoo-brief.jpg)|[Before dawn](benchmark/fox-brief.jpg)|
|---|---|---|
|1|Launch from the hillside, reach the neighbouring tree and eat its berries.|Drop at dusk and hang beneath a flowering gum to sip nectar.|
|2|Find seed pods in the eastern grove and crack them.|Carry pollen to the far grove and sip nectar there.|
|3|Reach the meeting branch, call and hear two replies.|Find a fig tree and feed while hanging.|
|4|[Glide together](benchmark/formation.jpg) for eight seconds across as many glides as necessary.|Rest on that branch to recover flight energy.|
|5|Land at a high lookout with the flock.|Take water on the wing.|
|6|Drink on the bank.|Visit a flowering tree on the far bank.|
|7|Guide the flock to shelter, perch and [settle in](benchmark/cockatoo-complete.jpg).|Return to the original roost and [settle in](benchmark/fox-complete.jpg).|

Allow detours for food, water and rest. The objective button returns the player to route guidance. The [map](benchmark/fox-map.jpg) shows a direct bearing to the current goal. The line does not imply obstacle clearance. New players can tap the direction prompt to align before launch and ask for steering assistance in flight. The player controls height, powered flight, glide and final approach. The adventure guide in Pause repeats the current tip.

### What the benchmark shows

In the [touch test](../tests/adventure.py) both animals completed their routes without repositioning or directly advancing the objective index. A reload after the second goal checked resumption from the last branch. The test uses a controlled clock, instant decisions, a direct heading and frequent assisted arrivals. The first cockatoo route logged about 1,103 m in 2m 00s. The first flying fox route logged about 812 m in 2m 29s and two pollinations. It excludes time spent in menus or thinking between inputs. These runs are shorter than the 5–10 minute first-session target. Measure first-time navigation, missed approaches, detours and enjoyment with players before setting a duration or moving to broader progression. No delay or compulsory grinding has been added for pacing.

Each replay alternates selected branches while keeping the same behaviours and stretch of landscape. The first routes passed in WebKit and Chromium. The alternate branches passed a second Chromium run with a 1,086 m cockatoo trip (1m 59s) and 697 m flying fox trip (2m 07s). The two flock companions respond to a call, circle a resting bird and bank into formation in flight. They do not yet navigate complex foliage, occupy individual roost branches or maintain long-term relationships. The night story has no hard deadline. A player who misses a flowering window can wait on the branch. The score represents a game interpretation of pollen transfer.

## Phase 4 progression

Choose a mode on the [portrait](benchmark/progress-modes.jpg) or [landscape](benchmark/progress-wide.jpg) title screen. Each animal can start either new mode immediately. On a new device Living World stays selected. Route guidance, the branch map and manual steering work in both new modes.

### Life Story

|Stage|[A place in the flock](benchmark/progress-cockatoo-intro.jpg)|[Wings after dark](benchmark/progress-fox-intro.jpg)|
|---|---|---|
|Juvenile|Make a short first landing. Eat berries.|Drop from the branch. Hang and sip nectar.|
|Independent|Find a meeting tree and call the flock.|Carry pollen to a second blossom.|
|Flock member or forager|Reach the bank for a drink.|Skim the river.|
|Adult|Choose a sheltered tree.|Join the colony.|
|Parent|Collect seeds, [feed a chick](benchmark/progress-cockatoo-family.jpg), [glide together](benchmark/progress-cockatoo-pair.jpg), land at the lookout and [bring the chick home](benchmark/progress-cockatoo-finish.jpg).|Eat figs, [nurse a pup](benchmark/progress-fox-family.jpg), [fly together](benchmark/progress-fox-pair.jpg), share a blossom trail and [return to the roost](benchmark/progress-fox-finish.jpg).|

A generation spans ten goals. Detours are allowed. The family glide accumulates across short unpowered flights. The young animal waits at the family branch until care, then follows in flight and shares perches. Completion starts a new generation on request. The two route variants alternate family sites and feeding stops. Stage changes compress development into a few actions. These stages and the family interactions are narrative shorthand. They do not simulate reproduction, genetics or a persistent colony.

The [touch scenario](../tests/progression.py) completed both stories in Chromium and WebKit, resumed each after choosing a home and started the next generation. Controlled, direct flights took 1m 46s for the cockatoo (958 m) and 3m 35s for the flying fox (1,160 m). These times omit player decisions. A first-time player trial is still needed.

### Survival

Choose [difficulty](benchmark/progress-intensity.jpg) separately for each animal. Eat and drink in either order. Settle at the indicated shelter with enough food and water to [begin another day](benchmark/progress-day-two.jpg). A changing objective responds to scarce food, low needs and the last landing. Shelter rotates each day. Exposure and fatigue create a choice between resting and pressing on. [Recovery](benchmark/progress-recovery.jpg) returns the animal safely to its starting branch. Personal bests and [field journal](benchmark/progress-journal.jpg) entries persist. See the [simulation rules](WILDLIFE_SIMULATION.md#phase-4-survival-and-journal).

## Phase 6 river exploration

Choose **Pacific Black Duck** in **Living World** or **Free Roam**. Start at a floating plant patch. Tap **Dabble** and watch the duck tip forward. Push the stick ahead to paddle, steer sideways and release to coast. Tap **Plants** to swim towards the next patch. Steering overrides assistance. Tap **Take off** on open water, hold to climb and release to glide. Tap **Land** for a water approach or the plant prompt to fly to a feeding patch. Flap to cancel the approach. On desktop use WASD or arrow keys, E for the prompt, Space to launch or flap, L for landing and C for camera.

In Living World, tap the water icon to drink. Rest on the river to recover energy and advance the clock. The river map shows unconsumed patches and circles the nearest. In Free Roam, switch between three water starts or change the lighting from pause. The journal tracks paddling distance, successful splashdowns and meals across modes.

[Opening view](benchmark/duck-swim-hud.jpg) · [Dabbling](benchmark/duck-dabble.jpg) · [Water run](benchmark/duck-run.jpg) · [Glide](benchmark/duck-glide.jpg) · [14.4 s game recording](benchmark/duck.mp4)

### Beta river journeys

Life Story takes a young duck from its first meal to the journey home with two young. Keeping them close limits flight until the family settles. In Adventures the same river offers four shorter routes. Survival combines a feeding choice, weather and a return to cover. See [the river rules](WILDLIFE_SIMULATION.md#beta-river-journeys). Duck bank walking and a full biological breeding cycle are outside this release. The title art depicts the two fliers.

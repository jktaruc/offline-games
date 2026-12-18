# Through Wild Eyes · Ronin Lab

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

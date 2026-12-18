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

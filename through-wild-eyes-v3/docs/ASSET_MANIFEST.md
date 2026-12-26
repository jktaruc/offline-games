# Asset manifest

There are no paid assets, no recorded sounds and no third-party animal models. The world comes from the Parramatta Park
v3 recreation (`../parramatta-park-v3/`), loaded at runtime. Its data sources and licences are listed in
`parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md` and `parramatta-park-v3/docs/ASSET_MANIFEST.md`.

## Animals

| Asset | Origin | Licence and status | Size | Notes |
|---|---|---|---|---|
| Sulphur-crested cockatoo (player) | **Ported from Codex's prototype** `wild-parramatta-park/cockatoo.js` (same repository and owner) | Repository owner's own work | 33,444 triangles, 9 draw groups | Procedural: sculpted ovals, feather ribbons and bill rings, batched per joint. The port changes: three r187 ES module; scene-lit MeshStandardMaterial (was a fixed-light shader); separate legs for walking; crest raise; a feeding head bob; a `detail` parameter. |
| Sulphur-crested cockatoo (AI) | Same model at `detail = 0.5` | as above | 8,316 triangles | |
| Grey-headed flying-fox | **Original** for this game (`js/models/flyingfox.js`) | Ronin Lab | 4,090 triangles | Bat-wing skeleton: arm, forearm, thumb claw and four fingers. The membrane is rebuilt from the joints every frame. Poses: flight beat with upstroke wrist flex, glide, folded, wrapped (hanging), crawl, climb. Colours follow field marks: grey head, russet collar, dark body, fur to the ankle. |
| Roosting colony | Original: an instanced capsule hanging from its feet | Ronin Lab | 700 instances | Reduced fidelity |
| Fly-out silhouettes | Original instanced triangle silhouettes with wingbeat in the vertex shader | Ronin Lab | 120 instances | Adapted from the v3 Wild mode |

| Life Story companions (parent, mate, chicks, fledgling, mother, pup, crèche pup) | The same two models at `detail = 0.5`, scaled for age (`js/companions.js`) | as above | as the AI cockatoo / bat | Chicks are heads only, shown in the hollow entrance. |
| Walking person (Lookout chapter) | The v3 explorer's person model | Repository owner's own work | v3 | Reused from `ParkLife` |
| Tree hollows | Original (`js/sites.js` `makeHollows`): a dark ellipse with a bark rim on the trunk of large gums | Ronin Lab | 2 meshes per hollow | Up to 6 per nesting chapter |
| Agility rings, chapter markers | Original torus and ring markers | Ronin Lab | small | |

**Rigging:** none of the animals uses glTF skinning yet. Both are procedural hierarchies posed in code.

- **Why:** this kept the benchmark fast to iterate. The bat's wing membrane must deform with the fingers, which a
  procedural rebuild does directly.
- **When to revisit:** in Phase 9 polish, if a licensed or commissioned rigged model clearly beats these. The brief
  warns against sinking effort into an automated asset pipeline before it has proved its worth.

## Pacific black duck and ducklings (Phase 6)

Original and procedural (`js/models/duck.js`), built in the same way as the cockatoo: vertex-coloured ellipsoids and feather ribbons merged into one mesh per moving part. The body plumage is a 256 × 256 canvas texture drawn at runtime (shingled brown feathers with fawn fringes); the speculum uses a glossier material. Player detail about 25.5k triangles; AI ducks about 5.4k. The ducklings are a few ellipsoids each. Reference: field marks described by Centennial Parklands and Field of Mars EEC; no image or model was copied.

## Australian white ibis (Phase 7)

Original and procedural (`js/models/ibis.js`), built in the same way as the duck: vertex-coloured ellipsoids and feather ribbons merged into one mesh per moving part, with a three-joint bare neck, a decurved bill, black-tipped primaries, lacy black tail plumes, red underwing skin and long jointed legs. Player detail about 23.9k triangles; AI ibis about 5.5k. The stick carried in the bill is a thin cylinder.

## Laughing kookaburra, prey and nests (Phase 7)

Original and procedural (`js/models/kookaburra.js`): an off-white, faintly barred body with brown back and wings, blue-spotted shoulders, a big pale head with a dark brown crown and eye-stripe, a long deep bill (dark above, pale below, the lower half opens), a barred rufous tail that cocks when it laughs, white patches at the base of the flight feathers, short grey legs. Poses: perched upright, watching (leaning forward, head down), laughing (head thrown back, bill chopping, tail cocked), bashing, hopping, flying, diving with the wings swept back and the feet thrown forward to strike. Player detail about 13.3k triangles; AI kookaburras about 4.2k.

Prey (`js/kookaburras.js`): tiny meshes built from primitives (a worm tube, a beetle, a grasshopper with legs, a skink with tail and legs), pooled, only near the player. Gold rings (one shared torus geometry, 10 pooled) mark spotted prey; a larger pulsing ring marks the pounce target.

Nest candidates: three hollows from the shared hollow maker (scaled per kind) and a termite nest (a noise-displaced icosahedron with a dark entrance). Chicks: three simple fluffy heads with eye-stripes and dark bills.

## Eastern water dragon (Phase 7)

Original and procedural (`js/models/dragon.js`): a banded, flattened body with a red-flushed chest, a deep head with a dark eye stripe, cone spines along the nape, back and tail, sprawling clawed legs and a long jointed tail. Player detail about 6.6k triangles; AI dragons about 2.3k.

## Common brushtail possum and den hollows (Phase 7)

Original and procedural (`js/models/possum.js`): vertex-coloured ellipsoids and tubes, a jointed bushy tail, pointed ears, a dark-banded snout and pink nose. Player detail about 15.7k triangles; AI possums about 3.2k. Den hollows are dark openings with a rim on gum trunks (`js/sites.js`, shared with the cockatoo's hollows).

## Bins, sticks and soft soil (Phase 7)

Park bins (green bodies with lids), fallen sticks and small worm-cast mounds on the lawns are original and procedural (`js/resources.js`).

## Water plants and water effects (Phase 6)

Water plants are instanced leaves and seed heads (`js/resources.js`). Rings and spray are two instanced meshes (`js/waterfx.js`). All procedural.

## Food and markers

All original and procedural (`js/resources.js`): blossom clusters, fig clusters, seed-head stalks, gum nuts and the scent-glow sprite (a canvas gradient). Sense markers are HTML overlays.

## People, dogs and work gear (Phase 5)

- **People** (picnickers, dog walkers, joggers, tree workers) use the shared v3 person model (`parramatta-park-v3/js/player.js`), unchanged, with new shirt colours and a seated pose set at runtime.
- **Dogs, picnic blanket and basket, crumbs, work van with platform, traffic cones and rain** are original and procedural (`js/humans.js`, `js/ecology.js`). The blanket pattern is a canvas texture drawn at runtime.

## Engine build

The shared three.js r187 bundle (MIT licence) is down-levelled with esbuild 0.24 (`--target=safari15`) so Safari 15 can parse it. No code was changed, only syntax.

## Sound

Everything is synthesised at runtime with the Web Audio API (`js/sound.js`, plus v3 `audio.js` for park ambience):

- **Cockatoo screech:** sawtooth tones plus filtered noise with a falling pitch sweep. A stylised approximation, not a
  recording.
- **Flying-fox chatter:** short, high, squabbling sweeps.
- **Effects:** wingbeats (filtered noise at the species' beat rate; a feather "whoosh" vs a softer, lower membrane
  flap), branch grips, leaf rustles, footsteps, river splashes.
- **Duck (Phase 6):** a nasal quack series (sawtooth through two band-pass formants, falling in pitch), duckling peeps
  and quick whistling wingbeats. Stylised approximations.
- **Ibis (Phase 7):** a drawn-out guttural croak (a low sawtooth pulsed by a fast square wave, with noise, through a
  band-pass filter), slow soft wingbeats and a bin rummage (short high-passed noise bursts). Stylised approximations.
- **Possum (Phase 7):** a growl ending in a hiss (a low sawtooth pulsed by a triangle wave through a low-pass filter, then a burst of high-passed noise), claws on bark and leap thumps. Stylised approximations.
- **World (Phase 5):** a dog's bark (two falling sawtooth yaps through a band-pass filter), distant thunder (layered
  low-passed noise, no crack) and a rain bed (looped high-passed noise whose level follows the storm).
- **Ambience:** wind, river, distant city and generic birdsong, from v3.

There is no music, by design. Volume controls are master, ambience, effects and animal calls. A future phase may
replace the screech and chatter with licensed recordings. Candidates: CC-licensed recordings from Xeno-canto, after a
per-file licence check.

## Code reused

| Component | From | How it is reused |
|---|---|---|
| Park world (terrain, water, sky, buildings, trees, grass, colliders, park life) | Parramatta Park v3 | Imported, not copied: `parramatta-park-v3/js/park.js` was split out of v3's `main.js` so both games share it |
| Landing approach (Bézier path with clearance profile) | Codex cockatoo `motion.js` | Adapted into `ApproachMotor`; extended with the flying-fox hang and flip |
| Ground-site search, clearance look-ahead, chase-yaw camera | Codex cockatoo `motion.js` | Adapted |
| Camp location, roost instancing, fly-out shader, night-vision lighting, chatter | v3 Wild mode (flying-fox prototype) | Adapted |
| Near-camera leaf fade | New, added to the shared v3 leaf shader | Off unless a game turns it on, so v3 looks unchanged |

## Not reused

| Item | Reason |
|---|---|
| v2 world data and three r128 build used by the Codex prototype | The project uses v3 |
| Codex's 24 hand-placed perches | Replaced by branch sites taken from tree geometry, about 2,200 trees × 22–28 sites |
| Codex's flight corridor | Flight is now allowed over the whole park |
| Park Trail objectives | Objectives come in Phase 4 |
| Title-screen illustration (AI-generated) | This game uses no generated imagery |

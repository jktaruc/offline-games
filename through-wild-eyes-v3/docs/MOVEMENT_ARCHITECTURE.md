# Movement architecture

`js/movement.js` holds the reusable components. `js/species.js` holds the per-species numbers. One `Animal` controller
composes the components that a species supports. The same code drives the player and the AI cockatoos.

## States and components

```
            take off / let go / climb-and-drop                  land (assisted)
  perch ─┐  ───────────────────────────────▶  fly  ──────────────▶ approach ──▶ perch (cockatoo: branch top)
  hang  ─┤                                    ▲ │                       │      └▶ hang  (flying-fox: branch underside)
  ground ┤◀──── glide in low with the stick down│                       └──────▶ ground
  climb ─┘  (flying-fox: ground → climb trunk → let go)       walk off a roof edge ─▶ fly
  swim  ──── spring off the water ──▶ fly ── land on water (assisted, or glide in low) ──▶ approach ──▶ swim (duck)
  swim ◀──▶ ground  (walk out up a low bank / walk back into the water)
  ground ◀──▶ ground, wading  (ibis: walk into the shallows near a bank / walk out again)
  perch ──▶ pounce ──▶ ground  (kookaburra: drop on to prey, steering the dive; Pull up ──▶ fly)
```

| Component | States | Reads from species | What differs per species |
|---|---|---|---|
| `FlightMotor` | fly | `flight.{cruise, glide, max, min, accel, climb, sink, dive, zoom, turn, bank, inertia, cost}` | speed, agility, inertia, glide efficiency, energy use |
| `ApproachMotor` | approach | `flight.cruise`; target kind | the end pose: standing on top with a flare, hanging underneath with a flip, or the ground |
| `BranchMotor` | perch, hang | `perch` or `hang` `{contact, sidle, hop, minR}` | the contact side; hop distance (3 m bird hop vs 3.2 m hand-over-hand climb). **Climb across** / **Hop across** only shows when a branch is within reach; speed |
| `SwimMotor` + dive | swim (water dragon) | `swim.dive.{depth, breath}` | the duck's water motor with a dive: under water the dragon sits `depth` m down and holds its breath for up to `breath` s, then surfaces. A water dragon also drops off a branch into the river (a short arc), and on land a cold dragon is slowed (`groundK`) |
| `CanopyMotor` | perch (possum) | `canopy.{walk, run, thin, span, link, leap, leapMin, drop, toTrunk}` | extends `BranchMotor`: walks along branches and scampers to the next connected branch point (same tree or a neighbour), steering at forks; thin branches slow it and hurrying makes it wobble and stop; leaps up to `leap` m aimed where the animal looks; jumps down from low branches; runs back along a limb to the trunk. The trunk climber (`ClimbMotor`) gains `topFrac`, `reach` and `reachY` so the possum can climb into the crown and step on to a branch or into a hollow |
| `PounceMotor` | pounce (kookaburra) | `pounce.{steer, catchR}` | an accelerating drop from the perch that falls away below the straight line early, then shoots forward. The stick shifts the aim point across and along the line of the dive (up to 2.4 m at `steer` m/s); assisted play drifts it towards the prey at 1.5 m/s. It never steers into water or on to a roof. The dive ends on the ground; the game decides whether the prey was within `catchR`. **Extra landing sites:** the game can offer sites that aren't tree-model branches (the kookaburra's nest candidates, the cockatoo's found hollows); `Animal.target()` scores them the same way as branches, with a slight preference |
| `GroundMotor` | ground | `ground.{walk, run, turn, gait}`, `wade.{reach, depth, slow}` | waddle and run vs slow crawl. **Wading** (ibis, Phase 7): over water within `reach` m of dry ground the bird walks on at `slow` × speed with its legs `depth` m in the water (eased in), and is turned back beyond that; each step taken must itself be over water, because the river outline and the terrain disagree in places. Leaving the water never drops a wader into flight |
| `ClimbMotor` | climb | `climb.{speed, maxHeight}` | flying-fox only |
| `SwimMotor` | swim | `swim.{paddle, rush, turn, drag, accel, exit}` | duck only so far: paddling with momentum (it glides on when it stops; sideways drift dies faster than forward glide, so it turns like a boat), a rush with half-flaps, walking out up a bank lower than `exit` |
| Take-off rules | — | `flight.takeoff.{from, v, vy, boost, drop}`, `flight.groundTakeoff` | the cockatoo jumps; the bat drops; the bat's ground launch is laboured; the duck springs straight up off the water (its forward speed is held low until the spring ends) |
| Water landing | approach → swim | `flight.land: 'water'` | a water spot ahead (open water, nothing overhead, water 3 m round it), an approach that uses the water surface for clearance, a short skid on touchdown |

Nothing about a species is hard-coded in the motors. The few species-specific branches in the controller (which model
pose to drive, skimming water) are marked and kept small.

## Flight model

Flight is an accessible energy-style model, not a full aerodynamic simulation:

- **Speed.** Speed eases towards a target: the cruise speed while flapping, the glide speed while gliding. Diving
  raises the target.
- **Vertical speed.** This eases towards a target too:
  - flapping climbs at `climb × input`;
  - gliding sinks at `sink`, and pulling up trades airspeed for height (`zoom`);
  - a glide climb bleeds speed.
- **Turning.** The bank angle follows the stick, and the turn rate is proportional to bank × √(speed / cruise).
- **Assisted flight** (default, recommended on mobile):
  - auto-levels the wings when the stick is centred;
  - lifts over terrain and roofs using an 18 m look-ahead;
  - prevents stalls.
- **Advanced flight:**
  - stalls below `min`, and the nose drops;
  - no clearance help;
  - hard impacts slow the animal.
- **Collisions.**
  - Buildings are solid prisms from OSM footprints with roof heights. In the detailed slice, Old Government House and
    the gatehouse use their modelled heights.
  - Trunks push the animal around them.
  - Crowns slow it (foliage drag) and make a rustle.
  - Terrain and water clamp height.
  - Near the park edge the animal turns back gently.
- **Wind.** In Breezy and Windy weather a west-south-west wind with gusts drifts the animal. It also sways the trees
  through the shared shader.

## Landing approach

The landing approach is adapted from Codex's cockatoo prototype (`wild-parramatta-park/motion.js`, functions `descend`
and `follow`):

1. Build a quadratic Bézier curve from the current position to the contact point.
2. Build a clearance profile along it: never below terrain or roof plus a margin; slopes limited; corners smoothed.
3. Follow the curve, easing in, and turn to face the branch in the last 27 %.
4. Flare at the end. The bat's hang approach swoops below the branch and **flips** (0 → 1) over the last 32 %, so the
   body rotates head-down while the feet meet the branch.

Pressing FLAP during an approach cancels it.

## Branch sites from real geometry

`js/sites.js` (`BranchIndex`) works out branch sites from each tree model's bark mesh, so animals land on visible
branches:

- **Perch points.** A vertex whose normal points up sits on top of a near-horizontal branch.
- **Hang points.** Its partner directly below, with a downward normal, sits on the underside.
- **Branch thickness.** The gap between the two gives the branch radius (sites kept: 1–32 cm).
- **Branch direction.** Edges between neighbouring top vertices give the branch direction, and the animal faces across
  the branch, away from the trunk.
- **Selection.** Farthest-point sampling keeps up to 48 sites per model at least 0.8 m apart, preferring branches far
  from the trunk. The current counts are 25–48 per model. (Phase 1 kept 28 at 1.1 m; that left too few neighbouring
  branches for the bat to climb to.)
- **Placement.** Sites are placed per tree instance (position, rotation, scale) on demand. A spatial grid answers
  "nearest site ahead within *r* metres" queries.
- **Low preset.** Sites come from the simplified models that the Low preset draws.
- **Trunk radius.** The trunk radius profile is measured from the same mesh, in 0.5 m bins. Trunk climbing and stem
  collisions use it.

In tests, contact error at touchdown is 0.000 m for both species.

## Adding a species

1. Add a definition to `SPECIES`: size, camera, schedule, the movement list, and the parameter blocks for the
   components it uses.
2. Provide a model factory that returns `{ root, pose(state), tris }`.
3. Add a new component only for genuinely new movement. The duck added `SwimMotor` and a water landing target; flight,
   the approach and the ground motor are shared unchanged apart from small, marked branches for a swimmer (walking into
   water, gliding in onto water, the springing take-off).
4. Add the species' entries to the HUD action labels and the tests.

## Known limitations

- Water is the river outline where the ground model is below the water surface (`env.swimmable`). About 12 % of the
  outline has ground above the surface (bank misalignment in the shared world data); those parts count as bank.
- Swimming has no current and no diving.
- Wing poses are procedural, not keyframed from reference footage.
- There is no foot inverse kinematics; feet are placed at the contact point.
- Perching on roofs is ground-walking on the roof surface; ridges and gutters aren't perches yet.
- The cockatoo's hop between branches is a short arc, not true beak-and-foot climbing.
- Branch sites aren't checked for foliage clearance, so a few sites are deep inside a crown. The near-camera leaf fade
  keeps the animal visible.

# Wildlife simulation

What runs in the preview build today, and the plan for Phases 2–5.

## Built now

### Player animal

The movement states are described in MOVEMENT_ARCHITECTURE.md. Energy is the only need, and it is optional ("Show
energy" in the menu, off by default in Free Roam):

| Activity | Energy per second | Notes |
|---|---|---|
| Flapping | cockatoo −0.45, flying-fox −0.55 | Tuned for play |
| Gliding | cockatoo −0.05, flying-fox −0.08 | Gliding is the efficient choice |
| Resting on a branch | +1.2 | Perched or hanging |
| Resting on the ground | +0.6 | Less restful than a branch |
| Flying-fox ground launch | −6 (once) | The laboured take-off |
| River skim (flying-fox) | +8 | At most once every 3 s |
| At 0 | — | Weak flapping only, with a prompt to land and rest. Nothing fails. |

### Flying-fox camp (reduced fidelity)

- About 700 roosting bats, drawn as one instanced mesh. Each hangs from a real branch underside in the camp trees,
  2–4 to a branch, and they are denser towards the camp centre.
- At dusk and at night up to 110 bats stream out over the park on randomised headings. They are drawn as an instanced
  silhouette mesh with wingbeats done in the vertex shader. As they leave, the roost count drops.
- Camp chatter (synthesised squabbles) grows louder and more frequent near the camp and at night.

### AI cockatoo flock

There are 2, 3, 5 or 6 birds, by graphics preset. Each one is a full `Animal` with the player's own components, using
a lower-detail model. Their state machine:

```
perched/ground ──(rest timer runs out, not night) or (player within 1.2–2.5 m)──▶ choose a branch 20–70 m away in the home range
      ▲                                                                                       │
      └──── ApproachMotor lands on the branch ◀── steer + flap (FlightMotor) ◀── take off ◀────┘
```

- Birds occasionally screech when the player is within 70 m.
- When the player screeches, nearby birds answer with a 60 % chance.
- The flock's home range drifts towards a cockatoo player who stays nearby. This is the seed of "join a flock" in
  Phase 5.
- At night the birds stay roosted.
- **Level of detail:** within 120 m a bird updates every frame; beyond that, every 4th frame, and its pose is animated
  at a quarter of the rate. Beyond 250 m it is hidden.

### Human activity and other wildlife

These come from v3's `ParkLife`, unchanged:

- 9 walkers and cyclists on real paths.
- 7 ibis on the lawns, which walk away from an animal on the ground.
- 7 ducks drifting on the river.

People more than 160 m from the camera are hidden.

## Planned (Phases 2–5)

### Needs (Phase 2)

| Need | Applies to | Gameplay meaning |
|---|---|---|
| Hunger | all | Food sites (resources below) |
| Hydration | all | The river and creek; the bat skims, the cockatoo drinks from the bank |
| Energy | all | Built now |
| Health | all | Recovers with rest; bumps and exhaustion reduce it. Non-graphic. |
| Security | all | Distance from disturbances (dogs, crowds, noise); safe roosts restore it |
| Daylight sensitivity | flying-fox | Must be back at a roost before sunrise |
| Social connection | cockatoo, flying-fox | Flock or colony presence |
| Body temperature | water dragon | Basking and shade (Phase 7) |
| Nest safety | parents | Life Story (Phase 4) |

**Survival intensity** scales drain rates and warnings:

| Level | Behaviour |
|---|---|
| Relaxed | Meters are visible but slow; there is no failure |
| Normal | The default for Survival |
| Challenging | Faster drains; resources run down |
| Realistic | Realistic timescales; the night is not compressed |

**Failure** is always non-graphic: the animal is too tired or too thirsty and has to rest. Recovery is by returning to
a safe habitat, a checkpoint, or continuing as a descendant (Life Story).

### Resources (Phase 2)

Each resource defines which species can use it, its nutrition, availability, renewal, time dependence, season and
habitat:

| Resource | Species | Notes |
|---|---|---|
| Eucalypt blossom (nectar, pollen) | flying-fox | Seasonal, at night. Pollination credit comes from visiting a second tree (the v3 Wild mode mechanic, to be ported). |
| Native figs | flying-fox, later cockatoo | Fruiting season |
| Grass and weed seeds on lawns | cockatoo | Morning and evening foraging, with lookouts in nearby trees |
| Fallen gum nuts, seed pods | cockatoo | Under the canopy |
| Insects and larvae | cockatoo, kookaburra, ibis | Soil and bark |
| Aquatic plants | duck | River edges |
| Water | all | River, creek, pools after rain |

Food availability must change where animals go. Flowering trees should differ by season and day (seeded), so the best
route changes.

### Habitats and interaction points

- **Built now:** branch tops and undersides (from geometry), roofs, the ground, the river surface, the camp.
- **Planned:** tree hollows for nesting (cockatoo, possum), basking rocks (water dragon), riverbank entry points (duck),
  lookout perches (kookaburra), and connected canopy paths for possums (from the same branch data and neighbouring
  crowns).

### AI behaviour states (Phase 5)

The states are: rest, explore, forage, drink, sleep, socialise, flee, return to shelter, protect nest, follow flock,
investigate, and species-specific actions.

- The model is lightweight utility AI. Each state scores from needs, time of day, distance and threats. This gives
  each species its own daily routine.
- Distant animals are simulated in aggregate: a camp count, flock centroids. Only nearby animals run full
  controllers.

### Environmental events (Phase 5)

Events come out of the systems rather than being scripted:

- A storm reduces visibility and pushes flying-foxes onto other foraging routes.
- A crowded picnic area changes where ibis forage.
- A dog off-lead flushes ground birds.
- Heat sends animals into shade.
- Maintenance work closes a canopy route.

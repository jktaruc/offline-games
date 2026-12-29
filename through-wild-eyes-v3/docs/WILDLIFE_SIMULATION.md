# Wildlife simulation

What runs in the preview build today (Phases 1–3, plus Survival), and the plan for Phases 4–5.

## Phase 2 systems (built)

### Needs

There are five needs, each 0–100, where 100 is good: food, water, energy, health and safety. Rates are gameplay tuning, per real second at Normal intensity:

| Need | Drain | Restored by |
|---|---|---|
| Food | −0.11, plus −0.08 when flying | A feed: blossom +30 (and energy +10), figs +35, lawn seeds and roots +18, gum nuts +24 |
| Water | −0.09, plus −0.05 when flying; up to ×1.5 in midday heat | Bank drink +40 (cockatoo); river skim +20 (flying-fox) |
| Energy | Flapping and gliding costs (see movement) | Resting: ×0.3 when food is below 20 |
| Health | −0.35 each when food or water is below 5; −0.15 at zero energy; −0.2 when unsafe | +0.25 when resting with food and water above 40 |
| Safety | Eases towards a target set by where you are | — |

Safety targets:

- **Flying-fox:** camp roost 100; another branch 82; flying 72; climbing 45; on the ground 25. In daylight away from the camp: 12 (40 if hanging).
- **Cockatoo:** a high perch 92; a low perch 75; flying 76; on the ground 58. At night when not on a high perch: 35.
- **People:** a person within 7 m (or 3 m when perched) caps safety at 25.

Intensities:

| Level | Effect |
|---|---|
| Relaxed | ×0.5 drain; floors at 15; never fails (Free Roam needs and Story chapters use this) |
| Normal | ×1 |
| Challenging | ×1.6; food regrows at half speed |
| Realistic | ×1 drain with a 4× slower clock |

When health reaches 0:

- **Story:** the screen fades with "Exhausted… you rest until you feel better", and the animal wakes in a safe roost (the camp, or the flock's roost tree).
- **Survival:** the run ends with a summary.

### Food and water

See `js/resources.js`. Locations are seeded per day and per replay:

- 20 flowering gums (about a third within 110–360 m of the camp);
- 3–4 fruiting figs;
- 16 open-lawn patches (half near the cockatoo's start);
- 10 gum-nut trees;
- up to 14 drinking spots on the bank.

Each patch holds 3–5 feeds and regrows one every 3–8 game hours. Visuals: cream blossom clusters, dark fig clusters, seed-head stalks on the lawn, and gum nuts under the tree. Eaten food disappears in proportion.

**Pollination** is credited when a flying-fox feeds at a flowering gum after feeding at a different one.

**Adaptations.** Which trees flower, how much a feed restores, and the regrowth times are invented for play. That flying-foxes feed on eucalypt nectar, pollen and native fruit is real; so is cockatoos foraging on the ground for seeds and roots, with lookouts.

### Senses

See `js/senses.js`:

- **Sniff the air (flying-fox):** reveals trees with food within 350 m and brightens their scent glow for about 6 s.
- **Look around (cockatoo):** marks food, water, other cockatoos and people within 150 m, in a wide arc ahead.
- **Passive discovery:** within 60 m (flying-fox) or 25 m (cockatoo).
- **Cooldown:** 4 s.

In-game text calls both markers "a game visualisation".

### Clock and schedules

The clock runs at a mode's speed:

| Mode | Speed |
|---|---|
| Free Roam | stopped, or 60× with "Time flows" |
| Survival | 60× (Realistic: 15×) |
| First Day | 40× (320× while waiting for evening) |
| First Night | 70× |

Sunrise and sunset come from the solar model, and lighting is refreshed every 3 s. At sunset the flock flies to its roost tree; after sunrise it goes back to foraging.

### Flock (built)

- **Wander:** home range of about 80 m. 35 % of moves are to lawn patches to forage, but only while another bird stays up in a tree as a lookout. A person within 7 m flushes ground-feeding birds with an alarm screech.
- **Follow:** when a cockatoo player screeches near the flock, it answers and follows. Birds land near the player and forage beside it.
- **Roost:** at sunset all birds go to the tallest big gum in their range.

## Phase 4 systems (built)

### Life stages

Each Life Story chapter applies movement modifiers through `Animal.setMods`, on top of the species' flight values:

| Stage | Modifiers |
|---|---|
| Juvenile (both) | drawn at 0.8 scale (the crèche bat at 0.75), cruise ×0.85, turn ×0.9, flapping cost ×1.3, landing range ×0.8 |
| Flying-fox carrying a pup | cruise ×0.9, flapping cost ×1.3, climb ×0.85 |
| Adults | none |

### Skills

Skill levels multiply into the same modifiers: flapping cost (−3% per Flight level), landing range (+2 m per Landing level), feed time and food value (Foraging), sense range (Knowing the place) and the distance at which the flock or colony answers a call (Social, +8 m per level).

### Companions

Chapter companions are lightweight AI animals that reuse the player's movement components (`js/companions.js`):

- **Leader** (cockatoo parent): waits until you are close for a moment, then flies to its next stop (a tree, then the lawn) and feeds there.
- **Follower** (mate, flying pup): keeps a few metres behind you, lands near you, and counts how far it has flown with you.
- **Hanger** (mother, crèche pup): hangs from a camp branch and waits for you.
- **Pup on the body:** a small bat attached under the player; carrying it changes the flight modifiers.
- **Walker:** a person who walks towards the feeding flock until the flock is warned, or turns back if you are too late.

### Hollows

Up to 6 hollows are placed on large gums at 6–11 m, facing out from the trunk. Hollow sites behave like perch sites, except that sidling is clamped to the lip. Food carried back to a hollow feeds the chicks.

### Dynamic objectives

A new objective is chosen about every 40 s when none is active. Urgent ones come first: dawn for the bat, the evening roost for the cockatoo, and thirst. Otherwise one is picked at random from an unexplored place, nearby food and a ring course. An objective expires after 4 minutes.

## Phase 1 baseline

### Player animal

The movement states are described in MOVEMENT_ARCHITECTURE.md. In Phase 1, energy was the only need, and it was optional ("Show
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
- The flock's home range drifts towards a cockatoo player who stays nearby.
- At night the birds stay roosted.
- **Level of detail:** within 120 m a bird updates every frame; beyond that, every 4th frame, and its pose is animated
  at a quarter of the rate. Beyond 250 m it is hidden.

### Human activity and other wildlife

These come from v3's `ParkLife` (the module is unchanged; Phase 5 moves the ibis' home points at runtime):

- 9 walkers and cyclists on real paths.
- 7 ibis on the lawns, which walk away from an animal on the ground.
- 7 ducks drifting on the river (hidden by this game since Phase 6; its own AI ducks replace them).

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

### AI behaviour (built in Phase 5)

**AI cockatoos** (`js/utility.js`, `js/ambient.js`). In the home range each bird decides for itself:

| Action | Scores higher when | What the bird does |
|---|---|---|
| flee | a threat is inside its flight distance | flies up and away; ground birds within 30 m follow |
| shelter | a storm is building and it is exposed | flies to a branch deep in a dense crown, near the trunk |
| shade | the afternoon is hot and it is in the sun | moves low inside a crown |
| drink | it is thirsty (more so in heat) | lands on the river bank |
| forage | it is hungry, at feeding times, with a lookout up | feeds on a known lawn or gum-nut patch, joining flockmates |
| scavenge | it is hungry and bold, and the flock knows of a picnic | lands 2.6–3.4 m from the blanket |
| lookout | flockmates feed on the ground with nobody watching | perches high near them |
| regroup | it is far from the flock (sociable birds more so) | flies back to the others |
| explore | it is rested and curious | visits another tree; may find new food, or checks out a new picnic |
| rest | it is tired, at night, or nothing else scores | stays put |

- Needs drift with what the bird does: feeding fills food, drinking fills water, flying spends energy.
- **Flight distance** is the threat's reach (a person 7–10 m, a dog 12–26 m, a crowd 8 m, a crew its tree plus
  14 m) multiplied by 1.3 − 0.6 × boldness. Perched birds ignore everything but a crew. A bird feeding on picnic scraps
  tolerates the picnickers.
- The flock keeps a memory of food: lawns and gum nuts within 170 m of home at the start; exploring birds add more.
- Stories still steer the whole flock with modes (forage, follow, roost); threats flush birds in every mode.
- The roost is the tallest big gum near home, or the next tallest if a crew has fenced it off.

**Flying-fox camp.** A storm cuts the fly-out to about 15 % of the usual 110 bats. About 65 % of outgoing bats head for
trees in flower, so the stream's direction follows flowering. A daytime disturbance (a chasing dog, a crowd or a crew
within 55 m of the camp) lifts 10–25 bats for 30–55 s, at most once every 90 s. Above 0.7 heat, a bat leaves every
14–28 s to belly-dip in the river and returns. Grey-headed flying-foxes do drink by day in heatwaves, which they would
not normally do, and seek shade lower in their trees (South Australian Department for Environment and Water; NSW
Department of Climate Change, Energy, the Environment and Water).

**Ibis.** Until Phase 7 the shared park's ibis were moved round picnics at runtime. Since Phase 7 the game's own AI
ibis (below) do this, and the shared park's ibis are hidden.

### Kookaburras and their prey (built in Phase 7)

**Prey.** Worms, beetles, grasshoppers and skinks live in open ground near trees (in the park, dry, no roof, not
within 1.8 m of a trunk, a tree within 22 m, fairly flat). They are generated per 24 m patch from a seed: 3 per patch
inside the family's territory, 1–2 elsewhere, so a player who comes back finds the same patches. Each one hides for 3–9
s, then comes out for about 3.5–7.5 s (worms longer after rain is not yet wired up). Worms stay put, beetles crawl
(0.07 m/s), grasshoppers hop every 1.5–3.5 s, skinks scuttle in bursts; they stay within 2.2 m of their spot. A bird on
the ground within 4 m, or a person or dog within 5 m, sends them into cover for 8–14 s; at night they stay hidden.
When a dive starts at one: a skink darts 0.9–1.4 m 60% of the time, a grasshopper hops 0.6–1 m 40% of the time, and a
worm pulls back if the dive takes longer than 0.95 s. A caught animal is replaced in its patch after 90–160 s; one that
escaped hides for 15–30 s. Only prey within 46 m of the player is simulated, and only when the player is a kookaburra.

**Spotting.** Perched and still for 0.8 s, the player's kookaburra spots active prey in a wide arc ahead (up to about
96° each side of where it is looking) within 6 m + 1.6 × its height above the ground (up to 24 m), at least 1.2 m
below. Spotting takes roughly a second, quicker for skinks and grasshoppers than for worms and beetles, and quicker
close up. Marked prey stays marked until it has been in cover for 2.5 s.

**The family.** 2 birds on Low, 3 on Medium and High, 4 on Ultra: a breeding pair and helpers. Each sits on a hunting
perch in the territory (a branch 2.5–10 m up with open ground in at least three of eight directions at 7 m) for 4–40 s,
then either drops on to a spot 3–9 m ahead (60%), sits on the ground 1.5–3.5 s and flies to another perch, or moves to
another perch. At first light and towards dusk they laugh together once each day, the birds joining in turn 0.4 s
apart; they also laugh when the player laughs within 70 m. At night they fly to the roost tree (a big gum near the
middle with at least four branches 6–16 m up) and sit together. Once there are chicks, the parents (and sometimes a
helper) take food to the nest after a catch. Beyond 110 m from the camera they update every third frame.

**The neighbour.** One bird of the next family lives 118 m away. When the player's Home ground has fallen below 35
(Free Roam and Survival, near the territory, at most every 4 minutes) it flies in and sits on a perch 30–90 m inside
the territory, laughing every 12–22 s. Laughing within 16 m of it sends it home; after 3 minutes it goes home anyway
and Home ground drops by 10.

**Home ground** fades by 0.12 per second in daylight; perching in a part of the territory not visited for a minute adds
14 (3 otherwise), a family chorus 10, seeing off an intruder 15.

### AI water dragons (built in Phase 7)

A few dragons (2 on Low, 3 on Medium, 4 on High, 5 on Ultra) on bank spots (dry ground within 3 m of water) round
the dragon's start. They bask (adult males bob their heads now and then), move to a free basking spot now and again,
and when a dog comes within 9 m, a person within 4.5 m, or a non-dragon player animal within 3 m, they run into the
water, dive for 10–25 s and walk back out. A male displays at a player dragon within 3 m. Beyond 120 m from the camera
a basking dragon holds still.

### AI possums (built in Phase 7)

A few brushtail possums (2 on Low, 3 on Medium, 4 on High, 5 on Ultra) round the possum's home, each with a den
hollow and a home range: its den tree and the trees it can reach by one or two leaps. They use the same `Animal`
controller as the player possum. By day they are curled up in their dens. After dusk they leave the den (off the lip
or up the trunk to a branch), then walk the branches, feed for 5–11 s, sit, or leap to another branch in their range.
Before dawn they go home: leaping back towards the den tree, along the limb to the trunk, and climbing to the den.
A player possum within 3.5 m of one, inside its range (16 m of its den tree), gets a growl and a rearing display; if
it stays about 2.4 s more, the neighbour lunges (a dispute). Far from the camera (over 120 m) they hold still.

### AI ibis (built in Phase 7)

A few Australian white ibis (3 on Low, 5 on Medium, 6 on High, 8 on Ultra) round a colony tree near the ibis's start.
They use the same `Animal` controller as the player ibis (walking, wading, flying, perching), and replace the shared
park's placeholder ibis, which are hidden at runtime.

| Behaviour | When |
|---|---|
| probe | walk to a soft lawn (45 % of choices), the shallows (20 %) or a bin (20 %) and feed for 5–11 s; otherwise wander near home and probe about |
| fly | the target is more than 45 m away, or the way is blocked for 4 s and the target is more than 12 m away; it lands on dry ground beside the target and walks the rest |
| give way | arriving at a spot another ibis holds: the less dominant bird walks off, the other raises its wings and croaks |
| step aside | a person within 2.5 m |
| run, then fly up | a dog within 6 m (run); a chasing dog or one within 3.5 m sends it up into a tree for 20–40 s |
| picnic ring | a picnic within 150 m of home or 200 m of the bird: wait 4 m + 0.6 m per seated person from the blanket; walk in for crumbs when it packs up |
| roost | at night, fly up into the colony tree (birds perched elsewhere join it); come down in the morning |
| contested by the player | a player ibis that displays (Call) near a feeding ibis makes it give way, unless that bird is very dominant and the player is new to this |

They update every frame within 100 m of the camera, every 3rd frame beyond, and are hidden beyond 230 m.

### AI ducks (built in Phase 6)

A few Pacific black ducks (2 on Low, 3 on Medium, 4 on High, 5 on Ultra) on the river near the duck's start. They use
the same `Animal` controller and `SwimMotor` as the player duck, and replace the shared park's seven placeholder ducks,
which are hidden at runtime.

| Behaviour | When |
|---|---|
| paddle | to somewhere else on their stretch of river, often to water plants |
| dabble | tip up for 4–10 s, at water plants or anywhere |
| rest | float for 4–16 s |
| swim out | a person within about 1.6 × their reach of a duck on the water |
| spring up and fly | a dog within 10 m (18 m if chasing), or anything inside its reach while the duck is ashore; it flies to water 70 m away and lands |
| follow | a player duck has quacked near them: they paddle in loose formation behind it and dabble when it does |

They update every frame within 100 m of the camera, every 3rd frame beyond, and are hidden beyond 220 m.

### Human activity (built in Phase 5)

| Activity | When | Threat reach |
|---|---|---|
| Park walkers and cyclists (shared) | all day | 7 m (9 m cyclists) |
| Joggers | 6:00–9:00 and 17:00–19:30 | 10 m |
| Dog walkers | 6:30–9:30 and 16:20–19:00; off the lead on about half of days | dog 12 m on the lead, 18 m off, 26 m chasing |
| Picnic, 3–6 people | weekends, and about half of weekdays, around midday | crowd 8 m |
| Tree crew | about 40 % of weekdays, 8:00–14:30 | tree crown + 14 m |

Everything comes from one seeded plan per game day. Activities start out of the player's view.

### Environmental events (built in Phase 5)

Events come out of the systems rather than being scripted:

- A storm dims the light, thickens fog, brings rain and gusts, holds the camp in, and moves flowering afterwards, so
  the flying-fox route changes.
- A crowded picnic moves where ibis forage and draws bold cockatoos.
- An off-lead dog flushes ground birds and can lift part of the camp.
- Heat sends animals into shade, and some flying-foxes to the river.
- A tree crew closes a tree; birds keep clear and the flock may roost elsewhere.

### Level of detail

- AI cockatoos: every frame within 120 m, every 4th frame beyond, hidden beyond 250 m.
- People and dogs: hidden and not animated beyond 230 m (shared park walkers beyond 160 m).
- The camp is one instanced roost mesh plus up to 120 flying silhouettes.

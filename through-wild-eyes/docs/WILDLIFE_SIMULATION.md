# Living World

All three animals can explore in Free Roam without survival needs. In the game, players recognise the setting from scenery. Place names only appear in technical documentation and external source material.

## Free Roam encounters

Take off as Cockatoo or Flying Fox and two companions of the same species join from the sides. They bank with you and spread out as you approach a landing. They stay with you through river skims and changes in lighting. In portrait and first person they fly slightly farther ahead to stay in view. This formation is a gameplay choice.

**Call** brings the pair closer in flight or invites them to the starting branch. Two synthesised replies are spaced apart and a caption confirms both even with sound off. After every branch landing the pair approach in sequence. Cockatoos grip from above, flying foxes hang below. Shared roosting uses the existing tree contacts and ends on takeoff. Calls have a 2.4-second pause and never affect needs, saved relationships or objectives.

The lighting choice controls the independent foragers. Cockatoos move between trees by day, flying foxes at dusk and night. Visitors walk or jog on paths and cross the footbridge until night. Six short routes connect existing perches. Only the nearest foraging group in range is rendered. Low shows a single nearby forager in addition to your flight companions. These routes and schedules are game interpretations.

As Cockatoo or Flying Fox, choose **Pause → River** and glide out over the water. As Duck, paddle forward from the starting bend toward the footbridge. Two adults and three ducklings swim together on each of five loops along the channel. The ducklings follow the bends behind the lead bird. When you swim close, a passing group veers together and then returns to its route. The routes and family sizes are authored for the game and do not represent a wildlife survey. The families are active at every lighting setting and use no food or save slots.

A separate elapsed timer drives these animations, so the saved Living World clock, needs and food supplies stay paused. Dabble as Duck to attract two ducklings of your own. They follow your swimming trail until takeoff or a change of starting point. Other families keep swimming independently. No feeding task, time limit, escort requirement or flight restriction applies.

## What changes a flight

* A cockatoo wakes on a seed branch. Crack the pods, face the next tree and take off. After the first meal, a nearby berry spray offers more water than another seed pod. Drink by touching down on dry ground at the water’s edge.
* A flying fox starts upside down near blossom at dusk. Sip nectar and move to a different flowering tree. A second nectar meal records pollen transfer. A return to the same tree cannot score. A river skim restores water and leaves the animal airborne.
* Tap food, water or energy to pick a nearby compatible destination. The target stays selected during turns. Tap the direction prompt from rest to face the target. In flight, the prompt turns gold inside the animal’s approach range. The map includes the entire resource network even when individual fruit is too small to render.
* The journal on pause counts distinct branches and meals, plus pollinations for the fox. This is an open loop. Choose Adventures for the Phase 3 flock and roost routes.

## Rules

[Species profiles](../species.js) supply diet, activity window and per-minute costs. [LivingWorld](../simulation.js) owns the shared clock, food supply and two individual records. [Foraging](../foraging.js) connects the simulation to the branch geometry, map, guidance, feeding animations and safe river approaches. Positions come from the current environment. Habitat assignments are authored game choices.

|Resource|Consumers|Branches|Hours|Food / water points|Renewal in world minutes|
|---|---|---:|---|---|---:|
|Seed pods|Cockatoo|6|Day|46 / 2|240|
|Berries|Cockatoo|4|All|28 / 26|300|
|Gum blossom|Flying fox|7|Dusk and night|36 / 32|180|
|Figs|Flying fox|5|All|43 / 21|300|

Each branch has at most one portion. An uninterrupted 1.15 seconds of feeding consumes it and restores up to 12 energy. Availability is checked again at completion. Flap to cancel a meal or approach. The last two branches without food can still provide rest. Water is available at all hours. Four candidate bank transects use the V2 height field. Bridge, elevation and clearance checks filter each species’ endpoints.

One day takes 12 minutes of simulation at normal speed. Day starts at 06:00, dusk at 18:00 and night at 20:00. First selection advances to 07:00 for a new cockatoo or 18:00 for a new fox. Later switches preserve the current world time. Only the active animal incurs costs. Branch rest advances by 30 game minutes during active hours. Outside them, sleep skips to the animal’s next active window. Both restore full energy.

The clock updates twice a second of simulated flight or rest. Powered flight costs more than gliding. Low food or water and flying outside active hours accelerate fatigue. At less than 20 energy, powered climb is capped at 1.4 m/s subject to safety clearance. A falling need highlights a recovery destination. There is no death or permanent penalty. Inactive tabs, paused games and Free Roam suspend the clock.

## Persistence

The local record `through-wild-eyes.v2` holds version 2 preferences, shared minutes and renewal deadlines, plus per-animal food, water, energy, last branch, visited branches, meals, pollen source and pollinations. Each safe branch, completed interaction and pause saves progress. Flight also saves every ten simulation seconds. Resume at the last branch even after a bank landing, mid-air departure or reload. Read preferences from v1 on first upgrade and leave the original key intact. Reject invalid branch indices and out-of-range needs. Keep future versions intact. If storage is unavailable, the pause sheet reports session-only play.

## Evidence and scope

See the [cockatoo](benchmark/seeds.jpg), [fox](benchmark/bloom.jpg) and [resource map](benchmark/mapped.jpg). Five [unit scenarios](../tests/simulation.test.js) cover feeding, renewal, rest, scheduling, energy, pollen and save validation. The [browser scenario](../tests/living.py) uses deterministic simulation time and real touch events. It checks cancellation, assisted arrivals, both water contacts, pollen transfer, sleep, switching modes and restoring progress.

[Wildlife references](SPECIES_DESIGN.md) support broad food and activity choices. The habitat assignments, bank approaches, instant rehydration, flowering hours, compressed time and score for pollen transfer are gameplay abstractions. They cannot establish real local plant distribution or successful fertilisation. The season is fixed. Persistent social groups, seasonal changes and wider environmental disturbances remain future work.

## Adventures and the existing save

Phase 3 uses the same needs, clock, water and interaction rules. Each animal starts its own adventure world at its preferred hour. The flying fox starts at 58 energy to make efficient gliding useful on the long crossing. The separate Living World clock and resources remain unchanged.

[Adventure](../adventures.js) consumes successful meals, contacts, rest, call and drink events. A meal on the wrong branch cannot advance the current destination. Time spent resting, flapping or in an assisted landing does not count as a flock glide. If an earlier detour depleted a required food tree, wait at that branch to advance to renewal or the next activity period. The summary estimates horizontal travel from flight speed.

The v2 save adds an optional `adventures` object with its own version 1. Each species stores a route number, goal index, elapsed simulation seconds, flight distance, accumulated glide time and private Living World snapshot. Resuming uses the last safe branch. Completion retains the next route number and clears that animal’s finished run. The results screen summarises a single flight. There is no permanent leaderboard. Existing v2 data with no adventures starts clean and unknown future schemas are protected.

## Phase 4 Survival and journal

Each animal has one Life Story and four independent Survival slots. [Survival](../survival.js) uses the same world clock, consumable food, activity windows and bank or skim contacts. The nearest open feeding tree is measured from the last safe branch. Players may choose other suitable trees. An urgent deficit redirects the guide. One meal, one drink and a return to the day's shelter with both needs at least 24 complete a day. The next active period restores energy and charges 25 food and 28 water with a floor of 24. A pause shows the run's distance, security, health and best consecutive days.

Relaxed, Normal, Challenging and Realistic multiply basic costs by 0.55, 1, 1.45 and 1.9. The names describe game difficulty. Heat from 10:00 to 15:00 raises the bird’s water cost. Headwinds from 20:00 to 02:00 tax powered fox flight. Inactive hours and these conditions increase airborne exposure. Shelter restores security. An empty need or zero security lowers health except on Relaxed. At zero health the run resets with full energy at the original branch. Conditions are time-based rules with HUD feedback. There is no weather forecast service or measured physiological model.

The [journal](../progression.js) tracks six groups of branches, four skills and seven achievements for each animal. A starting or restored branch counts as a discovery only. Gameplay landings contribute to perch or grip mastery. Only glides outside assisted approaches count toward an energy saving of up to 6% at 800 m in the two new modes. The other award thresholds are twelve landings, eight meals and either two flock calls or four pollen transfers.

The existing v2 record gains a versioned progression section. Import older local discoveries, meals, pollinations and completed adventures once. Keep pre-existing adventure and shared world records. The title journal exports the complete local record as JSON. Imports check the game, versions, settings, branch indices, needs, routes and survival slots, with a 128 KiB limit and an explicit replacement step. The pause journal is read-only. Clearing browser data without a backup can still lose progress.

[Unit scenarios](../tests/progression.test.js) cover alternate generations, food eligibility, weather, emergency returns, mastery and malformed imports. The browser exercise uses real controls with accelerated simulation, injects a deficit to test recovery, and checks that restoring progress leaves the Explorer key intact.

## Phase 5 ecosystem

**Try a morning flight.** In Living World, start Pip at the seed tree at 07:00. Tap the selected food icon to follow the flock. Watch for a [passing walker](benchmark/path-visitors.jpg) and the [change of direction](benchmark/flock-hud.jpg). Fly to the berry tree, or tap food again to stay with the nearest meal. In Survival, select food first. Tap the objective to resume its route. Free Roam, Adventures and Life Story keep their original rules.

**Watching other animals pays off.** Orange dots on the branch map and the words “Rich crop” identify food that yields up to 14 additional food points and regenerates in half the usual time. The bonus locks when a bite begins. The tree still needs to be available when the bite ends. Normal meals remain possible even when a visitor scatters the flock. Finishing a meal moves the local group to a different open site. Pollen transfer still requires a second blossom.

**Reproducible choices.** [Ecosystem rules](../ecosystem.js) evaluate two feeding areas per active species. Each has an ordered list of compatible branches. The seed is the whole number of 90-minute periods since the first 07:00 for birds or 18:00 for foxes. Each period advances the starting offset by five places. The second area starts one place further along. The same clock, species, and renewal deadlines reproduce the choices after a reload. No extra save key is needed.

|Saved minute|Seed|Western group with all sites open|
|---|---:|---|
|420, 07:00|0|Seed branch 0|
|444, 07:24|0|A visitor passes close to 0. The flock shifts to berries at 3, about 29 m away.|
|468, 07:48|0|The path clears and the group returns to 0.|
|510, 08:30|1|Berries at 21|
|600, 10:00|2|Heat favours a berry tree over dry pods.|
|1080, 18:00|0|Flying foxes seek nectar at 1.|
|1200, 20:00|1|Headwinds favour a fruit tree.|

Each group skips depleted sites and prefers trees clear of visitors. The walker follows one mapped V2 circuit at 1.42 m/s and the jogger follows another at 2.9 m/s. Their influence radii are 9 and 13 metres. Both leave at 19:00 and return at 06:00. The preferences during dry heat and headwinds use Survival's clock windows. The animals, daily routes, responses and food bonuses are gameplay fiction. There are no real visitor counts or measured tree yields.

**Review.** [Unit cases](../tests/ecosystem.test.js) cover the seed, time windows, busy and depleted sites, reloads and full exhaustion of food. [Touch tests](../tests/ecosystem.py) follow the departure and return, eat both meals, move beyond the rendering range, switch animals, then leave for Free Roam. Run with Chromium and WebKit on localhost port 3000. The `--capture` option on Chromium updates the benchmark images. The [opening view](benchmark/flock-start.jpg) uses the game camera. [Daytime flock](benchmark/flock-route.jpg), [dusk forager](benchmark/fox-forager.jpg) and the path view use test cameras for inspection.

The animals circle trees, switch to powered flight and regroup. The approach animation interpolates locally and can brush foliage. Distant groups retain a destination only. They do not consume the player's last portion. Persistent individual relationships, nest territories, larger crowds, storms and seasonal plant growth are outside this pass.

## Phase 6 duck records

The duck participates in the existing Living World clock. The two daily foraging groups and path visitors are shared. Five named patches provide aquatic plants. A completed 1.72 s dabble gives up to 38 food and refills water. A patch renews after 120 game minutes. Launching cancels an incomplete bite. Free Roam has its own patch timers and leaves the shared needs and time alone. Rest or drink while floating.

The v2 save accepts an optional duck journal and Living World slot. The slot holds plant deadlines and the last safe swimming position and heading. On resume, water clearance is checked again. Invalid positions fall back to a feeding site. Mid-flight reload returns to water. Old two-species v2 backups remain readable, and new exports include duck records. Existing tree resource IDs and the separate Explorer storage are unchanged.

### Duckling escort

In Living World, dabble once to start a swim with two ducklings. Tap Plants or steer to a different patch and dabble again to earn **Family fed**. The pair follow the adult’s recent swimming path. Taking off, switching animals or reloading ends the escort. The achievement survives in the duck journal. This short activity uses fictional feeding sites and is separate from Life Story. [Phone capture](benchmark/ducklings.jpg)

### Beta river journeys

The three structured modes combine the five feeding sites, water controller, shared clock and species journal with [river journey rules](../waterways.js). Ducklings in the story cannot fly until the time skip. A family crossing requires both followers to reach the patch before sharing food. They follow a sampled path and regroup at the last safe water checkpoint after a reload. A descendant begins on the other side of the bend. Short Adventures rotate between exploration, feeding, escort and shelter.

Duck Survival uses the same difficulty multipliers and safe rescue panel as the fliers. It checks visitors, weather and whether young have been fed before settling. Each difficulty has its own record. Free Roam omits this pressure. The pair size, timed hazards, generations and progression are design choices. See [the species sources](SPECIES_DESIGN.md) for the observed feeding behaviour.

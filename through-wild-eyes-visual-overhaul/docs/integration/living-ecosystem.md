# Living ecosystem

This local Visual Overhaul change builds on World Memory. Only the cockatoo and the grey-headed flying-fox earn these changes, during manual Free Roam and Survival play. Wildlife art, controls and the shared park remain as supplied. The timers, feeding cycle, pollen effect and distances are gameplay abstractions.

## From one visit to the next

In **Menu → Field guide → Living habitat**, the last matching stop shows available portions and the next refill. Each animal has its own elapsed game hours. Enable the existing time setting in Free Roam to let time advance during flight. A safe perch or hanging site also offers **Rest until tomorrow** when Free Roam needs are off and there is no pending outing, guided route, searching scout, nearby threat or building storm. Rest advances one day while retaining the time of day. It applies resource recovery and the next daily plan without simulating thousands of movement frames. Survival uses its regular clock and fresh run rules. Time spent outside the game has no cost.

After a successful search or an existing scout bond, **Follow** checks for a viable site 20–245 m away with at least two portions. The scout travels there using the existing movement controller. The player can fly with the scout or recall it. Candidate checks exclude known warnings, recovering lawns, nearby disturbances and inaccessible landing sites. Normal search and family flights remain available.

## Cockatoo

- Wattle looks for a lawn outside the recent food list. The third missing portion delays the next refill by six game hours, capped at twelve hours of base recovery. Regrowth clears this pressure. Family flights prefer other lawns while possible.
- An ordinary flock member foraging on the ground near the player can take one portion after five seconds. A six-game-hour cooldown per lawn, a protected last portion and checks for a current meal, route and scout limit competition. The event records flock feeding without crediting a player meal.
- Two distinct nearby flock alarms on a lawn within twelve game hours discourage the flock from returning for twelve hours. Scattering applies to the actual list of flock feeding sites. A first alarm expires if it is not repeated.

## Flying-fox

- Eating at two different flowering gums within twelve game hours can open another suitable dormant gum after a day. The guide offers **Visit new blossom** if the site is still available. Sharing and scout discoveries do not earn pollen. A guided pollen flight uses its existing reward.
- Storm turnover can strip a familiar flowering gum. A damaged site stays out of normal flowering for a day. Other flowering sites remain available. Recovery respects tree closures.
- At extreme heat, part of the existing camp group moves towards a reachable shaded tree for six game hours. The home route follows that refuge when valid. It can change again if heat persists. This is a local movement within camp.
- Nectar and the evening stream favour a new direction every three game days, cycling north, east, south and west. Actual flowering, fruit, hazards, available portions and reachability still influence the destination. This represents seasonal changes inside the existing park. It does not simulate long-distance migration.

## Save and performance boundaries

The existing schema 5 key `twe-visual-overhaul-save` keeps `species[id].wild.ecosystem` version 1 alongside `wild.memory`. Locations use the same rounded coordinates as World Memory. The cockatoo keeps up to eight affected lawns. The flying-fox keeps four storm records and one record each for pollen, pending blossom, recent flowering and refuge. Only exact existing sites can regain stored changes. A changed layout can make an old stop unavailable. No real-time clock, cloud save, new permissions, assets or cache namespace are introduced.

The loader validates coordinates and expiry windows, ignores unsupported future versions and avoids storing actor references. Competition and heat scans run at most twice per second. The habitat code persists discrete actions and transitions, and uses the existing save path for elapsed time.

Run `node --test tests/through-wild-eyes-visual-overhaul/wild-ecosystem.test.mjs` from the source root. The tests cover real movement to scout targets, cooldowns, recovery, imported records, resource restoration, route validation, heat and storm behaviour. Build through `tools/twe/build_visual_living.py` to produce versioned module URLs and an offline manifest.

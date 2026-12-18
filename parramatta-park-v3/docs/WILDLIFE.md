# Wild mode — play as Parramatta Park's wildlife

Open it with the bat button in the action bar, from "Play as a flying-fox" on the loading screen, or directly with
`?wild=ghff`. The picker lists three animals. Only the **grey-headed flying-fox** (*Pteropus poliocephalus*) is
playable so far; the Australian white ibis and the Pacific black duck are marked "coming soon".

## How a night plays

1. **Dusk at the camp.** You hang in a riverside tree at the camp in the north-east corner of the park, among
   about 900 roosting bats (an instanced stand-in for a camp of 5,000–10,000). Hold FLAP (or Space) to launch. The
   colony streams out over the park towards feeding grounds to the south.
2. **Forage.** About 20 flowering eucalypts and 3 fruiting figs are picked each night from the mapped trees across
   the whole park (some inside the detailed slice). Their blossom glows faintly (the "scent glow") so you can find them
   in the dark. The HUD arrow and the minimap point to the nearest food. Fly into a crown to land and feed: lapping
   nectar and pollen restores energy.
3. **Pollinate.** Pollen picked up at one gum and carried to a *different* gum counts as pollination. The night's
   goal is 6 pollinated gums.
4. **Drink.** Skim low over the river to drink and regain a little energy.
5. **Dawn.** The night lasts 7 minutes of play (dusk to first light). At first light the arrow points home; land back in
   the camp before full daylight. Running out of energy on the ground, or staying out too late, also ends the night.
   The end sheet shows gums pollinated, feeds, distance flown, drinks and a score. The best score is kept in
   `localStorage['ppark-v3-wild']`.

## Controls

| | Desktop | Touch |
|---|---|---|
| Steer / climb / dive | WASD or arrows (up = climb) | left joystick |
| Flap | hold Space (Shift also flaps) | hold the big FLAP button |
| Look around | mouse drag | drag on the right |
| Zoom | wheel | pinch |
| Leave | Esc or Exit | Exit |

## Flight model

The model works along the flight path. Lift carries part of the bat's weight (an effective 6 m/s² gravity term along
the path), flapping adds 4.5 m/s² of thrust, and drag is 0.07·v². Level flapping settles at about 8 m/s (29 km/h).
Gliding sinks about 0.85 m/s, and below 3.2 m/s the nose drops (stall). These numbers are tuned for play, not
measured. Flapping costs energy at about four times the gliding rate.

Collisions:

- **Buildings in the detailed slice:** OSM footprints extruded to roof height. You bounce off and lose energy.
- **Old Government House and the gatehouse:** use their real heights.
- **Ground and water:** clamped, with a "too low" bump.
- **Tree crowns:** brushing through them slows you.
- **Outer park:** has no building prisms, because it has no detailed buildings.

## Natural-history basis (what is real and what is simplified)

| In the game | Status |
|---|---|
| Breeding camp on the Parramatta River banks, north-east corner of the park | Real. The camp centre position (≈ 372 m E, 472 m N of the frame origin) is approximate. The real camp also extends onto neighbouring land. |
| Camp size 5,000–10,000 (influxes up to 20,000) | Real figure. The game shows about 900 roosting bats and a 170-bat fly-out stream for performance. |
| Keystone pollinator of eucalypts, threatened (Vulnerable in NSW and nationally) | Real. Shown in the end-of-night text. |
| Leave camp at dusk, feed on blossom nectar and pollen and on fruit, return before dawn | Real behaviour. |
| Russet collar, grey head, dark wings, wingspan ≈ 1 m | Modelled. The bat is a low-poly procedural model, not a scan. |
| Which trees are flowering | **Invented.** Picked at random each night from the tree layer, whose own species split is inferred (see ASSET_MANIFEST.md). |
| Night compressed to 7 min; "bat-eye" night lighting lifted for visibility | Game simplification. |
| Real flying-foxes fly tens of km a night, mostly outside the park | Simplified. Play is limited to the park area. |

Sources:
- Greater Sydney Parklands, *Grey-headed flying-fox camp*: https://www.greatersydneyparklands.nsw.gov.au/explore/grey-headed-flying-fox-camp
- Greater Sydney Parklands, *Natural heritage* (camp location in the north-east corner): https://www.greatersydneyparklands.nsw.gov.au/natural-heritage
- Sydney.com, *Grey-headed Flying-fox Camp* (only threatened animal in the park, recorded since 1798): https://www.sydney.com/destinations/sydney/sydney-west/parramatta/attractions/grey-headed-flying-fox-camp
- NSW Environment, *Living with grey-headed flying-foxes* (pollinators and seed dispersers, Vulnerable status): https://www.environment.nsw.gov.au/sites/default/files/living-with-grey-headed-flying-foxes-230061.pdf

## Tests

`tests/parramatta-park-v3/test_v3.py` has seven wild-mode checks:

- The picker opens the mode.
- Take-off speed is realistic.
- Feeding, and pollination between two gums.
- Buildings block flight below roof height.
- Dawn return ends the night and saves the best score.
- Passport stamps are untouched.
- A simulated iPhone portrait run: the `?wild=ghff` link, flying with the FLAP button, and the HUD clear of the minimap.

All simulated mobile checks use device emulation, not a physical phone.

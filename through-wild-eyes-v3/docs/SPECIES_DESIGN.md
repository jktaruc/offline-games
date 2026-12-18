# Species design

Species are defined as data in `js/species.js`, and the movement components read those values. This document has
three parts:

- the evidence that each species lives in or near Parramatta Park;
- the facts used, with sources;
- what is simulated faithfully and what is a gameplay adaptation.

## Evidence of presence

| Species | Parramatta Park status | Evidence |
|---|---|---|
| Grey-headed flying-fox | **Established resident.** A breeding camp on the Parramatta River banks, 5,000–10,000 bats with influxes up to 20,000. It is the only threatened animal recorded in the park, noted since 1798. | Greater Sydney Parklands camp page; Sydney.com listing; park natural-heritage page (camp in the north-east corner) |
| Sulphur-crested cockatoo | **Very likely present; no park-specific record cited yet.** Common across Sydney. Recorded at nearby Lake Parramatta Reserve (eBird checklist, June 2024) and in City of Parramatta eDNA surveys. | eBird hotspot list; City of Parramatta eDNA detection list. *A Parramatta Park survey record should be added before the game calls it a park resident.* |
| Pacific black duck, Australian white ibis, laughing kookaburra (planned) | Recorded in nearby Parramatta-area reserves | eBird hotspot lists; still to be confirmed for the park itself |
| Common brushtail possum, eastern water dragon (planned) | Not yet researched | — |

The in-game text describes only the flying-fox camp as a park fact. The cockatoo's text describes the species in
general.

## Sulphur-crested cockatoo (*Cacatua galerita*; Darug: garraway)

**Facts used:**

- Large white cockatoo with a dark grey-black bill, a sulphur-yellow crest and a yellow wash under the wings; the sexes
  look alike (BirdLife Australia).
- Wingspan about 1 m; length about 45–55 cm (field guides).
- Gregarious. Flocks forage together on the ground, often with a few birds perched nearby keeping lookout, and roost
  together in trees (BirdLife).
- The most common call is a loud screech (BirdLife; NZ Birds Online).
- Diet: seeds, nuts, berries and roots, plus grass seeds and insects. Cockatoos mainly feed in the morning and evening
  (Field of Mars EEC; BirdLife).
- Stays in the same area all year. Wing-tagged Sydney birds mostly live within a 2–5 km range (Australian Museum
  Wingtag project).
- Nests in tree hollows that breeding pairs defend (NZ Birds Online).

**Gameplay:**

| Feature | How it plays | Basis |
|---|---|---|
| Fast, agile flight | Flapping cruise 13.5 m/s (measured about 42–49 km/h in play), turn rate 2.05 rad/s, bank 1.15 rad | **Adapted.** Tuned for agility and readability; there is no wind-tunnel value for this species. |
| Quick take-off from a perch or the ground | Jump, then a 0.5 s flap burst | Real behaviour, simplified |
| Perching on top of branches and roofs | Assisted approach to a real branch top (radius ≥ 1.2 cm) or a roof | Real |
| Waddling on the ground, running with Shift | 0.55 m/s walk, 1.4 m/s run | Real behaviour; speeds estimated |
| Hopping between branches | "Hop across" to a branch within 3 m | Stands in for climbing with beak and feet (true clambering comes later) |
| Screech; the crest rises | The call raises the crest; nearby AI cockatoos answer | Real behaviour; the answer chance is invented |
| Morning by default | Species default time | Real (diurnal) |

**Planned progression:** juvenile, independent bird, experienced adult, flock member, successful parent. The later
phases cover feeding sites (seeding grasses, fallen nuts), flocks with lookouts, hollow searches and agility
challenges.

## Grey-headed flying-fox (*Pteropus poliocephalus*)

**Facts used:**

- Australia's largest native bat, with a wingspan up to about 1 m. It has a rusty red-brown collar, a light grey head,
  a dark grey body, and leg fur down to the ankle (NSW National Parks; Queensland Government).
- Weighs 0.6–1 kg (Animal Diversity Web via Facts and Details).
- In wind-tunnel tests it flew at 21–24 km/h. Higher speeds of 49–63 km/h were recorded with wind assistance (EOL /
  ADW).
- Special locking mechanisms in its legs let it hang upside down easily. It takes flight by letting go and dropping
  from a height (NSW National Parks).
- Camps can hold many thousands of bats. It leaves the camp at sunset to feed and returns in the early hours or at
  dawn. It may travel 50 km to feed (Australian Museum; ClimateWatch).
- More than 30 different calls (ClimateWatch).
- A keystone pollinator and seed disperser for native forests. Listed as vulnerable in NSW and nationally (Greater
  Sydney Parklands; NSW Environment).

**Gameplay:**

| Feature | How it plays | Basis |
|---|---|---|
| Slow, powerful flight with long glides | Cruise 6.7 m/s (measured about 24 km/h), glide sink 0.8 m/s, turn rate 1.15 rad/s, more inertia | **Real** cruise speed (wind tunnel); glide and turn values are tuned |
| Landing by hanging | The approach ends with a swoop and flip onto a branch underside | Real |
| Take-off by letting go | "Let go" drops the bat about 1.4 m into flight | Real |
| Weak on the ground | A short flap does nothing. Holding FLAP for 1.4 s launches the bat at an energy cost; or it climbs a trunk and drops. | Clumsiness on the ground is real; the exact mechanic is a gameplay adaptation |
| Climbing trunks | Clings to the real trunk surface, head up | Flying-foxes climb with thumbs and feet; the speed is estimated |
| Camp life | About 700 bats hanging from real branch undersides; part of the colony flies out at dusk; chatter grows louder near the camp | Real behaviour at reduced scale (the real camp holds 5,000–10,000) |
| Skimming the river to drink | Fly low and fast over the water | Real behaviour (filmed in related species); the energy gain is an adaptation |
| Night lighting | At dusk and at night the scene is lifted with cool moonlight | **Adaptation** for visibility. Flying-foxes see well in low light, but this is not a claim about how they see. |
| Dusk by default | Species default time | Real (nocturnal) |

**Planned progression:** juvenile, first independent flight, experienced forager, established colony member, parent.
Phase 2–3 brings back the v3 foraging loop (flowering gums, figs, pollination, return to camp before dawn) on the new
architecture.

## Planned species (Phases 6–7)

Each will get its own movement component, so none of them is a reskin:

- **Duck:** swimming, water take-off and landing.
- **Ibis:** probing and wading.
- **Possum:** branch-network traversal.
- **Kookaburra:** perch-and-pounce.
- **Water dragon:** basking, swimming and staying still.

Each must have its park presence confirmed before its in-game text claims it lives there.

## Sources

- Greater Sydney Parklands, Grey-headed flying-fox camp: https://www.greatersydneyparklands.nsw.gov.au/explore/grey-headed-flying-fox-camp
- Greater Sydney Parklands, Natural heritage: https://www.greatersydneyparklands.nsw.gov.au/natural-heritage
- Sydney.com, Grey-headed Flying-fox Camp: https://www.sydney.com/destinations/sydney/sydney-west/parramatta/attractions/grey-headed-flying-fox-camp
- NSW National Parks, Grey-headed flying-fox: https://www.nationalparks.nsw.gov.au/plants-and-animals/grey-headed-flying-fox
- Australian Museum, Grey-headed Flying-fox: https://australianmuseum.net.au/Grey-headed-Flying-fox
- EOL / Animal Diversity Web (flight speeds): https://api.eol.org/pages/327288/articles
- ClimateWatch, Grey-headed Flying-fox: https://climatewatch.org.au/species/mammals/grey-headed-flying-fox
- Queensland Government, Grey-headed flying-fox: https://www.qld.gov.au/environment/plants-animals/animals/living-with/bats/flying-foxes/roost-monitoring-locations/flying-fox-roost-monitoring-and-locations/grey-headed-flying-fox
- NSW Environment, Living with grey-headed flying-foxes: https://www.environment.nsw.gov.au/sites/default/files/living-with-grey-headed-flying-foxes-230061.pdf
- BirdLife Australia, Sulphur-crested Cockatoo: https://birdlife.org.au/bird-profiles/sulphur-crested-cockatoo
- Field of Mars EEC, Sulphur-crested cockatoo (garraway): https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/sulphur-crested-cockatoo.html
- NZ Birds Online, Sulphur-crested cockatoo: https://nzbirdsonline.org.nz/species/sulphur-crested-cockatoo
- Australian Museum, Facebook for birds (Wingtag): https://australian.museum/learn/news/blog/facebook-for-birds/
- eBird, Lake Parramatta Reserve bird list: https://ebird.org/region/L2556410/bird-list
- City of Parramatta, eDNA species detection list: https://www.cityofparramatta.nsw.gov.au/sites/council/files/2025-06/eDNA_species_detection_list.pdf

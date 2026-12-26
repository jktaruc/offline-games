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
| Pacific black duck | **Present; numbers not documented.** A Pacific black duck × mallard hybrid is photographed at the park (Macaulay Library) and listed on an iNaturalist checklist for the park and surrounds. The species is on the Parramatta checklist (Avibase) and is the most familiar duck on Sydney's ponds (Centennial Parklands). The park's biodiversity strategy (2015) does not name it; it names domestic mallards as a nuisance species. | Macaulay Library ML224013311; iNaturalist "Parramatta Park and surrounds" checklist; Avibase Parramatta checklist; Centennial Parklands |
| Australian white ibis | Overabundant in the park (biodiversity strategy) | Parramatta Park Biodiversity Strategy |
| Common brushtail possum | Not confirmed by the park's own sources; one of only two marsupials living in Sydney's urban areas in reasonable numbers | Australian Museum |
| Eastern water dragon | **Confirmed.** Visitors see them; they shelter in the riverside vegetation near The Crescent | Park environment page; Nature Positive Strategy (2026) |
| Laughing kookaburra | **Present in the area; not named by the park's own sources.** Listed by the City of Parramatta among the area's hollow-dependent native birds; listed along the river in the Parramatta River Regional Park plan; on the iNaturalist "Parramatta Park and surrounds" checklist with recent records; recorded at nearby Lake Parramatta Reserve (eBird, June 2024), where the council notes termite nests are favoured by kookaburras. The park's biodiversity strategy does not name it. | City of Parramatta nest boxes and hollows page; Parramatta River Regional Park plan of management; iNaturalist checklist; eBird; Lake Parramatta Reserve booklet |

The in-game text describes only the flying-fox camp as a park fact. The cockatoo's and the duck's text describe the
species in general; the duck's "Mixed ancestry" note says hybrids have been photographed here, which the Macaulay
Library record supports.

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

## Pacific black duck (*Anas superciliosa*; Darug: yurangai)

**Facts used:**

- Mottled brown, each feather edged fawn, not black; bold dark bands from the dark grey bill across a cream face, and
  a dark crown; a metallic green speculum edged with black on the upper wing; hybrids with mallards have odd plumage and
  yellow instead of grey legs (Centennial Parklands).
- 47–60 cm long (Gympie Regional Council; Greening Australia).
- A dabbling duck: it feeds at the surface or tips up, and rarely dives; dabblers spring straight up off the water
  instead of pattering across it like diving ducks (Ducks Unlimited; Missouri Department of Conservation).
- It also feeds across lawns and playing fields, sometimes well away from water (Centennial Parklands; Adelaide Park
  Lands Association).
- Pairs can breed twice a season with large clutches because duckling losses to predatory birds and eels are high
  (Centennial Parklands).
- Darug name yurangai (Field of Mars EEC).

**Simulated faithfully:** the springing take-off from water (up first, then forward); fast, direct flapping flight
with little gliding and wide turns; dabbling by tipping up; grazing on lawns; drinking while swimming; the field marks
above, including the speculum on the folded wing.

**Gameplay adaptations:**

| Value | Game | Note |
|---|---|---|
| Paddling speed | 0.75 m/s (rush 1.6 m/s) | Tuning; no measured figure used |
| Cruise flight | 16 m/s (58 km/h) | Tuning; dabbling ducks are fast fliers |
| Landing skid | about 1 m | Dabblers land accurately; divers skid further |
| Water plants | 5 feeds a patch, regrow in 5 game hours | Tuning |
| Ducklings | follow in a line; cannot fly | Story only; no growth yet |

**Not yet:** Life Story (duckling to parent), nesting, moult, males' and females' different calls (the game uses the
female's loud quack series for both).

## Australian white ibis (*Threskiornis molucca*)

**Presence:** the park's biodiversity strategy (2015) describes the Australian white ibis as overabundant in the park
and says the park's managers monitor its numbers and nesting.

**Facts used:**

- An almost entirely white body, a featherless black head and neck, and a long, down-curved black bill; also called
  the "bin chicken" (Australian Museum).
- Flight feathers tipped black; the bare skin patch under the wing turns dark scarlet in the breeding season; up to
  76 cm from bill to tail; flocks fly in V formations (Museums Victoria; Australian Museum).
- Feeds by probing soft mud, soil and grass with the long bill; in natural places it eats invertebrates such as
  crayfish and large insects, and small vertebrates such as frogs and fish (CSIRO). Favourite foods are crayfish and
  mussels, dug out with the bill (Australian Museum). Nostrils at the base of the bill let it breathe while probing
  (Field of Mars EEC).
- Some populations have learnt to exploit artificial foods in cities; abundance is decreasing in the natural range
  (Australian Museum). Natural habitats are the freshwater wetlands and marshes of inland Australia (Field of Mars EEC).
- In Sydney parks, worms were about 80 % more abundant after rain, and ibis switched towards earthworms then
  (Chard, French, Martin and Major 2018, PLOS ONE; Australian Museum and University of Wollongong).
- Drawn-out croaks (Australian Museum; BirdLife Australia).
- Large, often mixed-species colonies; a courting male holds a branch with noisy displays and aggression towards other
  males, then offers the female a twig; the pair build their nest elsewhere (Museums Victoria; Australian Museum).

**Simulated faithfully:** probing lawns and the shallows; wading near banks; the bare black head and neck, down-curved
bill, black wingtips and red underwing skin; neck stretched out and legs trailing in flight; roosting together in a
colony tree; displays over a branch or a feeding spot; using bins and picnics in a city park; more worms after rain.

**Gameplay adaptations:**

| Value | Game | Note |
|---|---|---|
| Walk / run | 0.7 / 2.0 m/s | Tuning; no measured figure used |
| Wading | up to 3.5 m from dry ground, legs 0.16 m in the water, 65 % speed | The river bed in the map data is unreliable near banks, so reach from the bank is used instead of depth |
| Cruise flight | 13 m/s, long glides | Tuning |
| People food | fills the ibis but costs 4 health | A game rule, so that the game never rewards bin raids over natural food; the urban research shows ibis prefer carbohydrates, not that they are harmed by them |
| Display | a Call near a feeding ibis usually makes it give way | Simplified from the courtship and territorial displays |
| Sticks | carried to the colony tree "for the nests" | The game does not model pairing or nest building; the twig note gives the real behaviour |
| Shooing | people within a few metres of a bin or blanket shoo the ibis | Comic and harmless; no person hurts a bird |

**Not yet:** Life Story (juvenile to nesting adult), pairing and nest building, juveniles' feathered necks, moult.

## Common brushtail possum (*Trichosurus vulpecula*)

**Presence:** not confirmed for this park. The park's pages and strategies name possums only in the pre-1788 timeline,
not as a current species. The brushtail is common in Sydney's urban areas (Australian Museum), so it is included as a
playable animal, but no in-game text says it lives in this park.

**Facts used:** nocturnal; by day it shelters in a hollow log, branch or trunk, or any dark space, even inside house
roofs; in the wild it eats leaves, blossoms and fruits, and in suburbia almost anything (Australian Museum). In urban
areas it also raids compost, garbage and gardens; it uses calls to keep in touch and defend its territory (Field of
Mars EEC). Strong claws, a prehensile tail and opposable digits (NSW National Parks). Silver-grey, pointed ears, a
bushy tail; head and body 35–55 cm, tail 25–40 cm (Queensland Government). A male marks territory with a scent gland
on his chest; young are raised in the pouch and then ride on the mother's back (Centennial Parklands). Main predators
include foxes, cats, pythons and dingoes (Australian Museum). The brushtail and ringtail are the only marsupials living
in Sydney's urban areas in reasonable numbers (Australian Museum).

**Simulated faithfully:** active at night, in a hollow by day; climbing trunks and running branches; leaves, blossom
and fruit; territorial neighbours who growl and chase rivals off; scent-marked patches.

**Gameplay adaptations:**

| Value | Game | Note |
|---|---|---|
| Climb | 1.2 m/s, up to 85 % of the tree's height | Tuning |
| Branch walk / hurry | 0.7 / 1.5 m/s, 60 % on thin branches | Tuning |
| Leap | up to 3.2 m, at most 1.5 m up | Tuning; no measured figure used |
| Ground walk / bound | 1.0 / 3.4 m/s | Tuning |
| Disputes | growl after a moment within 3.5 m in its range; a lunge after about 2.4 s | Simplified; no injuries |
| Branch running | scampers between the separate branch points the tree models give | The models don't store whole branches |

**Not yet:** roof dens, joeys and the Life Story, foxes and other night predators, ringtail possums.

## Eastern water dragon (*Intellagama lesueurii lesueurii*)

**Presence:** confirmed. The park's environment page says visitors have seen eastern water dragons; the Greater Sydney
Parklands Nature Positive Strategy (2026) says they use the riparian vegetation near The Crescent for refuge.

**Facts used:** Australia's largest dragon lizard, living along healthy waterways in Sydney; grey to brownish-grey with
black stripes along the dorsal ridge and tail; a deep angular head and a crest of spiny scales from the nape down the
body; habitat of flowing water with tree cover and basking sites; basks in the morning or on overcast days; juveniles
eat insects, adults are omnivorous; signals with head-bobbing, saluting and substrate licking (Australian Museum).
Perches on fallen trees, logs or rocks by flowing water; when startled dives and can stay submerged up to an hour;
6–17 eggs; up to 60 cm (Museums Victoria). Adults eat insects, frogs, fruit, flowers and berries, sometimes yabbies and
molluscs; strong swimmers using the tail; winter burrows sealed with soil (brumation) (Field of Mars EEC). Males defend
territories with a red chest, head-bobbing and arm-waving; at night they shelter in trees, in a burrow, or floating
with just the nostrils out (National Parks Association of NSW). Young raised from urban-population eggs are innately
bolder (Baxter-Gilbert, Riley and Whiting 2019).

**Gameplay adaptations:**

| Value | Game | Note |
|---|---|---|
| Warmth | 0–100, basking +3.2/s, river −1.6 to −2.4/s | An abstraction; no body temperatures claimed |
| Breath under water | 90 s | Real dragons up to an hour (Museums Victoria) |
| Walk / sprint | 0.8 / 3.6 m/s | Tuning |
| Swim / rush | 0.9 / 1.8 m/s | Tuning |
| Branch "over the water" | within 4 m of open water | The tree models rarely overhang the river |

**Not yet:** winter burrows, nesting, the Life Story.

## Laughing kookaburra (*Dacelo novaeguineae*)

**Presence:** in the area (see the table above). In-game text describes kookaburras in general and never says they are
established residents of this park; the "hollow users" note says the species is one of the area's hollow-dependent
native birds and that local kookaburras favour termite nests, which the council's pages support.

**Facts used:** the largest kingfisher; off-white below faintly barred with dark brown, brown back and wings, a
conspicuous dark brown eye-stripe; feeds mostly on insects, worms and crustaceans, also small snakes, mammals, frogs
and birds; pounces on prey from a perch; small prey swallowed whole, larger prey beaten against the ground or a branch;
the cackle is a territorial call, often sung in chorus; breeds August to January, believed to pair for life; nests in
a bare chamber in a tree hollow or a burrow in an arboreal termite mound; helpers (usually young of the previous one or
two years) share all parenting duties (Australian Museum). Wait-and-pounce from a post with a good view, dropping
straight down with the wings back (NSW Environment and Heritage). Heard most often shortly after dawn and from sunset to
dusk; please don't feed them, they come to depend on people and suffer in winter (Parks Australia, Booderee). Up to 3
eggs; every bird in the group cares for the young; adolescents can stay with the family for up to 4 years (NSW
National Parks). The same territory all year, announced by the family calling together (San Diego Zoo Wildlife
Alliance). Family groups of a mating pair and helpers (Wildlife Victoria). Nests in hollows or termite nests; in
Centennial Park often in the crowns of Canary Island date palms (Centennial Parklands). Up to 45 cm (Museums Victoria).

**Gameplay adaptations:**

| Value | Game | Note |
|---|---|---|
| Spotting prey | about 1 s of watching once a prey animal is out, in a wide arc ahead | A game visualisation (gold ring) |
| Watching range | 6 m + 1.6 × height above the ground, up to 24 m | Tuning: higher perches see further |
| Dive steering | up to 2.4 m of aim shift, 3.2 m/s | Tuning |
| Catch radius | 0.5 m (+10% per Hunting level) | Tuning |
| Territory | 110 m radius, six parts for patrols | Real territories are about 16 to 244 ha; this is smaller to fit the park |
| Family size | 2 to 4 birds by preset | Real groups have a pair and up to about six helpers |
| Flight | cruise 11 m/s, short flights | Tuning |
| Breeding | a time skip ("Weeks later") | The story compresses a season |

**Not yet:** snakes as prey, fledglings learning to laugh, the Life Story.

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
- Centennial Parklands, Pacific Black Duck: https://www.centennialparklands.com.au/visit/environment/birds/pacific-black-duck
- Field of Mars EEC, Pacific black duck fact sheet (yurangai): https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/birds/pacific-black-duck-fact-sheet
- Ducks Unlimited, Dabbling ducks: https://ducks.org/hunting/waterfowl-id/dabbling-ducks
- Missouri Department of Conservation, Dabblers vs Divers: https://mdc.mo.gov/blogs/discover-nature-notes/dabblers-vs-divers-0
- Macaulay Library ML224013311, Pacific Black Duck × Mallard at Parramatta Park: https://macaulaylibrary.org/asset/224013311
- iNaturalist, Parramatta Park and surrounds checklist: https://inaturalist.ala.org.au/check_lists/4370343-Parramatta-Park-and-surrounds--Check-List
- Avibase, Parramatta bird checklist: https://avibase.bsc-eoc.org/checklist.jsp?region=AUnspa
- Adelaide Park Lands Association, What bird is that? Pacific Black Duck: https://www.adelaide-parklands.asn.au/blog/2025/9/17/what-bird-is-that-pacific-black-duck
- Parramatta Park Biodiversity Strategy (2015): https://www.greatersydneyparklands.nsw.gov.au/sites/default/files/2025-02/PPT-Parramatta-Park-Biodiversity-Strategy.pdf
- Australian Museum, Australian White Ibis: https://australian.museum/learn/animals/birds/australian-white-ibis/
- Museums Victoria, Australian White Ibis: https://collections.museumsvictoria.com.au/species/8271
- Field of Mars EEC, Australian white ibis fact sheet: https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/birds/white-ibis-fact-sheet
- CSIRO, Waterbird foraging: https://research.csiro.au/ewkrwaterbirds/activities/waterbird-foraging
- BirdLife Australia, Australian White Ibis: https://birdlife.org.au/bird-profiles/australian-white-ibis/
- University of Wollongong, How the urban bird gets the worm (2018): https://uow.edu.au/media/2018/how-the-urban-bird-gets-the-worm.php
- Chard M, French K, Martin J, Major RE (2018) Rain drives foraging decisions of an urban exploiter. PLOS ONE 13(4): e0194484: https://doi.org/10.1371/journal.pone.0194484
- Australian Museum, Common Brushtail Possum: https://australian.museum/learn/animals/mammals/common-brushtail-possum
- Australian Museum, Sydney's wild mammals: https://australianmuseum.net.au/blogpost/Sydneys-wild-mammals
- Field of Mars EEC, Common brushtail possum fact sheet: https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/mammals/common-brushtail-possum-fact-sheet
- NSW National Parks, Common brushtail possum: https://www.nationalparks.nsw.gov.au/plants-and-animals/common-brushtail-possum
- Queensland Government, Common brushtail possum: https://www.qld.gov.au/environment/plants-animals/animals/discovering-wildlife/possum/common-brushtail-possum
- Centennial Parklands, Common Brushtail Possum: https://www.centennialparklands.com.au/visit/environment/animals/common-brushtail-possum
- Greater Sydney Parklands, Nature Positive Strategy (2026), Parramatta Park section: https://www.greatersydneyparklands.nsw.gov.au/sites/default/files/2026-09/GSP_NaturePositiveStrategy_2026_final.pdf
- Australian Museum, Australian Water Dragon: https://australian.museum/learn/animals/reptiles/water-dragon/
- Museums Victoria, Eastern Water Dragon: https://collections.museumsvictoria.com.au/species/8373
- Field of Mars EEC, Eastern water dragon fact sheet: https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/reptiles/eastern-water-dragon-fact-sheet
- National Parks Association of NSW, The Dragons Among Us (2016): https://npansw.org.au/2016/06/16/the-dragons-among-us/
- Baxter-Gilbert J, Riley JL, Whiting MJ (2019) Bold New World: urbanization promotes an innate behavioral trait in a lizard. Behavioral Ecology and Sociobiology: https://link.springer.com/10.1007/s00265-019-2713-9
- Greater Sydney Parklands, Parramatta Park environment: https://www.greatersydneyparklands.nsw.gov.au/parramatta-park-environment-and-nature
- Australian Museum, Laughing Kookaburra: https://australian.museum/learn/animals/birds/laughing-kookaburra/
- NSW Environment and Heritage, Laughing kookaburra: https://www.environment.nsw.gov.au/topics/animals-and-plants/native-animals/native-animal-facts/birds/laughing-kookaburra
- NSW National Parks, Kookaburra: https://www.nationalparks.nsw.gov.au/plants-and-animals/kookaburra
- Parks Australia, Booderee National Park, Kookaburra: https://parksaustralia.gov.au/booderee/discover/nature/birds/kookaburra
- Centennial Parklands, Laughing Kookaburra: https://www.centennialparklands.com.au/visit/environment/birds/laughing-kookaburra
- Wildlife Victoria, Laughing kookaburra: https://wildlifevictoria.org.au/learn/native-species-post/laughing-kookaburra/
- San Diego Zoo Wildlife Alliance, Laughing kookaburra: https://animals.sandiegozoo.org/node/119
- Museums Victoria, Laughing Kookaburra: https://collections.museumsvictoria.com.au/species/8174
- City of Parramatta, Nest boxes and artificial hollows: https://www.cityofparramatta.nsw.gov.au/environment/natural-areas/wildlife/nest-boxes-and-artificial-hollows
- City of Parramatta, Lake Parramatta Reserve booklet: https://www.cityofparramatta.nsw.gov.au/files/assets/public/v/1/environment/natural-areas/lake-parramatta-reserve-booklet.pdf
- NSW National Parks, Parramatta River Regional Park plan of management: https://nswdpe.intersearch.com.au/nswdpejspui/bitstream/1/13826/1/parramatta-river-regional-park-plan-of-management-150150.pdf
- Reyer HU, Schmidl D (1988) Helpers have little to laugh about: group structure and vocalisation in the laughing kookaburra. Emu 88(3): https://www.publish.csiro.au/MU/MU9880150

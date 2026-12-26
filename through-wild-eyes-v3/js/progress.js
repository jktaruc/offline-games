// Persistent progression: skills (practice makes small, plausible improvements), field notes (an encyclopedia
// unlocked by what you see and do, with general species sources) and mastery tracks (bronze, silver, gold).
// None of this is a magic upgrade. Skill effects stay within a few percent per level, as practice would give.

export const SKILLS = {
  flight: { label: 'Flight efficiency', unit: 'km flown', steps: [0, 2, 6, 15, 30, 60], effect: l => `flapping costs ${3 * l}% less energy`, only: ['cockatoo', 'flyingfox', 'duck', 'ibis', 'kookaburra'] },
  landing: { label: 'Landing precision', unit: 'landings', steps: [0, 5, 15, 40, 80, 150], effect: l => `spot landing branches ${2 * l} m further away`, only: ['cockatoo', 'flyingfox', 'duck', 'ibis', 'kookaburra'] },
  foraging: { label: 'Foraging', unit: 'feeds', steps: [0, 3, 10, 25, 50, 100], effect: l => `feed ${6 * l}% faster and get ${5 * l}% more from each feed` },
  knowledge: { label: 'Knowing the place', unit: 'places and food spots found', steps: [0, 3, 8, 15, 25, 40], effect: l => `senses reach ${7 * l}% further` },
  social: { label: 'Social confidence', unit: 'calls answered', steps: [0, 2, 6, 15, 30, 60], effect: l => `others answer from ${8 * l} m further away` },
  swimming: { label: 'Swimming efficiency', unit: '100 m paddled', steps: [0, 3, 8, 20, 40, 80], effect: l => `paddle ${3 * l}% faster for the same effort`, only: ['duck'] },
  hunting: { label: 'Hunting', unit: 'catches', steps: [0, 3, 10, 25, 50, 100], effect: l => `spot prey ${6 * l}% faster and catch it ${10 * l}% further off-centre`, only: ['kookaburra'] },
  climbing: { label: 'Climbing', unit: 'leaps and canopy crossings', steps: [0, 3, 10, 25, 50, 100], effect: l => `climb and run the branches ${3 * l}% faster`, only: ['possum'] },
};
export const skillLevel = (k, xp = 0) => { const s = SKILLS[k].steps; let l = 0; while (l + 1 < s.length && xp >= s[l + 1]) l++; return l; };
export function skillMods(skills = {}) {
  const L = k => skillLevel(k, skills[k]);
  return { flapCost: 1 - 0.03 * L('flight'), rangeAdd: 2 * L('landing'), feedTime: 1 - 0.06 * L('foraging'), gain: 1 + 0.05 * L('foraging'), sense: 1 + 0.07 * L('knowledge'), joinRange: 60 + 8 * L('social'), swim: 1 + 0.03 * L('swimming'), climb: 1 + 0.03 * L('climbing'), spot: 1 + 0.06 * L('hunting'), huntR: 1 + 0.1 * L('hunting') };
}

// Field notes. `species` limits a note to one animal's notebook; `src` is shown as the source.
const CPL = 'Centennial Parklands (Greater Sydney Parklands)', DU = 'Ducks Unlimited', MLIB = 'Macaulay Library (Cornell Lab of Ornithology)', SADEW = 'South Australian Department for Environment and Water', NPWS = 'NSW National Parks and Wildlife Service', AM = 'Australian Museum', BL = 'BirdLife Australia', CW = 'ClimateWatch', NSWE = 'NSW Department of Climate Change, Energy, the Environment and Water', FOM = 'Field of Mars Environmental Education Centre', NZB = 'New Zealand Birds Online', MV = 'Museums Victoria', CSIRO = 'CSIRO', UOW = 'Australian Museum and University of Wollongong research', PARK = 'The park’s biodiversity strategy', AMB = 'Australian Museum (Sydney’s wild mammals)', PARK2 = 'The park managers’ nature strategy (2026)', NPA = 'National Parks Association of NSW', URB = 'Baxter-Gilbert, Riley and Whiting (2019), Behavioral Ecology and Sociobiology', NSWEK = 'NSW Environment and Heritage (native animal facts)', PKA = 'Parks Australia (Booderee National Park)', SDZ = 'San Diego Zoo Wildlife Alliance', WV = 'Wildlife Victoria', COUNCIL = 'The local council’s guide to hollows and nest boxes';
export const NOTES = {
  // grey-headed flying-fox
  ff_species: { species: 'flyingfox', cat: 'Species', title: 'Grey-headed flying-fox', text: 'Australia’s largest native bat, with a wingspan of up to about 1 m. It has a grey head, a rusty red-brown collar and fur down to its ankles.', src: NPWS },
  ff_hang: { species: 'flyingfox', cat: 'Behaviour', title: 'Hanging to rest', text: 'Locking tendons in the legs let flying-foxes hang upside down without effort. To take off, they simply let go and drop.', src: NPWS },
  ff_camp: { species: 'flyingfox', cat: 'Behaviour', title: 'Camps', text: 'Flying-foxes roost together in camps that can hold many thousands of animals, hanging from tree branches.', src: AM },
  ff_flyout: { species: 'flyingfox', cat: 'Behaviour', title: 'Fly-out at dusk', text: 'At sunset the colony leaves the camp to feed, and returns in the early hours or at dawn.', src: CW },
  ff_travel: { species: 'flyingfox', cat: 'Behaviour', title: 'Long commutes', text: 'A grey-headed flying-fox may travel 50 km in a night to reach feeding areas.', src: AM },
  ff_pollinate: { species: 'flyingfox', cat: 'Ecology', title: 'Pollinator and seed spreader', text: 'Feeding on nectar, pollen and fruit, flying-foxes carry pollen between trees and spread seeds. This helps native forests regenerate.', src: NSWE },
  ff_calls: { species: 'flyingfox', cat: 'Behaviour', title: 'A noisy camp', text: 'More than 30 different calls have been described, used for things like finding young, defending a space and squabbling over food.', src: CW },
  ff_young: { species: 'flyingfox', cat: 'Life', title: 'Growing up', text: 'Young flying-foxes can fly at about three months old and feed independently at five to six months.', src: CW },
  ff_status: { species: 'flyingfox', cat: 'Conservation', title: 'Vulnerable', text: 'The species is listed as vulnerable to extinction in New South Wales and nationally, and is protected.', src: NSWE },
  ff_drink: { species: 'flyingfox', cat: 'Behaviour', title: 'Belly-dipping', text: 'To drink, grey-headed flying-foxes skim a river or pool so their belly fur gets wet, then land in a tree and lick the water off. They do it more on hot days. The game simplifies this: a low pass over the river counts as the drink.', src: 'Sydney Bats (sydneybats.org.au); Department for Environment and Water, South Australia' },
  // sulphur-crested cockatoo
  sc_species: { species: 'cockatoo', cat: 'Species', title: 'Sulphur-crested cockatoo', text: 'A large white cockatoo with a dark grey-black bill, a sulphur-yellow crest and a yellow wash under the wings. The sexes look alike. Darug name: garraway.', src: `${BL}; ${FOM}` },
  sc_screech: { species: 'cockatoo', cat: 'Behaviour', title: 'The screech', text: 'Its most common call is a loud, harsh screech, given in flight, when perched and when alarmed.', src: `${BL}; ${NZB}` },
  sc_lookout: { species: 'cockatoo', cat: 'Behaviour', title: 'Lookouts', text: 'Flocks often forage on the ground while a few birds stay up in nearby trees, keeping watch for danger.', src: BL },
  sc_diet: { species: 'cockatoo', cat: 'Food', title: 'What cockatoos eat', text: 'Seeds, nuts, berries and roots, plus grass seeds and insects. They mostly feed in the morning and evening.', src: `${BL}; ${FOM}` },
  sc_beak: { species: 'cockatoo', cat: 'Behaviour', title: 'Beak care', text: 'Cockatoos keep their powerful beaks in shape by biting off small branches and leaves.', src: FOM },
  sc_roost: { species: 'cockatoo', cat: 'Behaviour', title: 'Communal roosts', text: 'Outside the breeding season, cockatoos gather to roost together in stands of tall trees.', src: NZB },
  sc_hollow: { species: 'cockatoo', cat: 'Life', title: 'Nest hollows', text: 'Cockatoos nest in tree hollows, which breeding pairs defend. Hollows take many decades to form in old trees.', src: NZB },
  sc_range: { species: 'cockatoo', cat: 'Behaviour', title: 'Staying local', text: 'Wing-tagged cockatoos in Sydney mostly spend their lives within a 2–5 km range, despite being strong fliers.', src: AM },
  sc_roofs: { species: 'cockatoo', cat: 'Behaviour', title: 'At home in town', text: 'Cockatoos are common around people and can damage timber decking and buildings with their bills.', src: BL },
  // Pacific black duck
  dk_species: { species: 'duck', cat: 'Species', title: 'Pacific black duck', text: 'Not black at all: mottled brown, each feather edged with fawn, with bold dark bands across a cream face and a dark crown. The most familiar duck on Sydney’s ponds and rivers.', src: CPL },
  dk_name: { species: 'duck', cat: 'Culture', title: 'yurangai', text: 'Local Aboriginal peoples may have called the Pacific black duck yurangai, the Darug word for duck.', src: FOM },
  dk_dabble: { species: 'duck', cat: 'Food', title: 'Dabbling', text: 'Dabbling ducks feed at the surface or tip up, tail in the air, to reach water plants, seeds and small animals in the shallows. They rarely dive.', src: DU },
  dk_takeoff: { species: 'duck', cat: 'Behaviour', title: 'Straight up', text: 'Dabbling ducks spring straight up off the water, instead of pattering across the surface like diving ducks.', src: DU },
  dk_speculum: { species: 'duck', cat: 'Species', title: 'The speculum', text: 'A metallic green panel edged with black on the upper wing. It shows clearly in flight and can often be glimpsed on a swimming duck.', src: CPL },
  dk_land: { species: 'duck', cat: 'Behaviour', title: 'At home on land', text: 'They feed across lawns and playing fields too, sometimes well away from water.', src: CPL },
  dk_hybrid: { species: 'duck', cat: 'Species', title: 'Mixed ancestry', text: 'Pacific black ducks interbreed with introduced mallards. Hybrids, with odd plumage and yellow legs instead of grey, have been photographed here.', src: `${CPL}; ${MLIB}` },
  dk_ducklings: { species: 'duck', cat: 'Life', title: 'Ducklings', text: 'Pairs can breed twice in a season and lay large clutches, because many ducklings are taken by predatory birds and eels.', src: CPL },
  // Australian white ibis
  ib_species: { species: 'ibis', cat: 'Species', title: 'Australian white ibis', text: 'A big white wading bird with a bare black head and neck and a long, down-curved black bill. City people often call it the “bin chicken”.', src: AM },
  ib_probe: { species: 'ibis', cat: 'Food', title: 'Probing', text: 'Ibis feed by pushing the bill deep into soil and mud. Nostrils at the base of the bill let them keep breathing while they probe.', src: FOM },
  ib_diet: { species: 'ibis', cat: 'Food', title: 'A natural diet', text: 'In wild places ibis eat small creatures such as crayfish and large insects, and small animals such as frogs and fish.', src: CSIRO },
  ib_bins: { species: 'ibis', cat: 'Behaviour', title: 'City foragers', text: 'Some ibis have learnt to live on food from bins and picnics in cities. In this game people food costs a little health, and feeding wildlife is best avoided.', src: AM },
  ib_rain: { species: 'ibis', cat: 'Food', title: 'After the rain', text: 'Researchers found far more earthworms in city park lawns after rain, and ibis turned to eating them.', src: UOW },
  ib_flight: { species: 'ibis', cat: 'Behaviour', title: 'In formation', text: 'Flocks fly in distinctive V shapes. The white flight feathers have black tips.', src: MV },
  ib_display: { species: 'ibis', cat: 'Behaviour', title: 'Croaks and displays', text: 'Ibis give drawn-out croaks. A male holding a branch puts on noisy displays and drives other males away.', src: AM },
  ib_twig: { species: 'ibis', cat: 'Life', title: 'Nests of sticks', text: 'Ibis nest in large colonies. A courting male offers a female a twig; if she takes it, the pair build their nest somewhere else.', src: MV },
  ib_skin: { species: 'ibis', cat: 'Species', title: 'A hidden red patch', text: 'Under each wing is a patch of bare skin that turns dark scarlet in the breeding season.', src: MV },
  ib_numbers: { species: 'ibis', cat: 'Ecology', title: 'Plenty in the park', text: 'Ibis are very common in this park, and the park’s managers monitor their numbers and their nesting.', src: PARK },
  ib_range: { species: 'ibis', cat: 'Ecology', title: 'Fewer in the wild', text: 'Away from towns, in their natural inland wetlands, ibis numbers have been falling.', src: AM },
  // eastern water dragon
  dr_species: { species: 'waterdragon', cat: 'Species', title: 'Eastern water dragon', text: 'Australia’s largest dragon lizard, grey to brownish-grey with black bands down the back and tail, and a crest of spiny scales from the nape to the tail.', src: AM },
  dr_park: { species: 'waterdragon', cat: 'Ecology', title: 'Dragons of this park', text: 'In this park, water dragons shelter in the riverside vegetation below the grassy amphitheatre.', src: PARK2 },
  dr_bask: { species: 'waterdragon', cat: 'Behaviour', title: 'Living by the sun', text: 'Water dragons are often seen basking in the morning or on overcast days, on riverbanks and rocks or lounging in trees.', src: AM },
  dr_dive: { species: 'waterdragon', cat: 'Behaviour', title: 'Dive and wait', text: 'When startled, a water dragon dives into the water, where it can stay submerged for up to an hour. In the game it can stay under for a minute and a half.', src: MV },
  dr_swim: { species: 'waterdragon', cat: 'Behaviour', title: 'Tail power', text: 'Water dragons are strong swimmers, pushing themselves along with their long tails.', src: FOM },
  dr_diet: { species: 'waterdragon', cat: 'Food', title: 'A mixed diet', text: 'Young dragons eat only insects. Adults eat insects, frogs, fruit, flowers and berries, and sometimes yabbies and snails.', src: FOM },
  dr_display: { species: 'waterdragon', cat: 'Behaviour', title: 'Bobs and waves', text: 'Water dragons signal with head-bobs, arm-waves and licking the ground. Males defend territories and show a red chest.', src: NPA },
  dr_night: { species: 'waterdragon', cat: 'Behaviour', title: 'A place for the night', text: 'At night water dragons shelter in trees, in a burrow, or floating in the water with just their nostrils showing.', src: NPA },
  dr_winter: { species: 'waterdragon', cat: 'Life', title: 'Winter burrows', text: 'In the colder months water dragons dig burrows, seal the entrance with soil and slow right down. This is called brumation.', src: FOM },
  dr_urban: { species: 'waterdragon', cat: 'Ecology', title: 'Bold city dragons', text: 'Researchers who raised water dragons from eggs found that young from city populations were bolder, even without ever having lived in a city.', src: URB },
  // laughing kookaburra
  kb_species: { species: 'kookaburra', cat: 'Species', title: 'Laughing kookaburra', text: 'The largest of the kingfishers: off-white below, brown on the back and wings, with a dark brown stripe through the eye and a long, strong bill.', src: `${AM}; ${NPWS}` },
  kb_laugh: { species: 'kookaburra', cat: 'Behaviour', title: 'Not really laughing', text: 'The famous cackle is a territorial call that warns other kookaburras to stay away. It is often sung in chorus.', src: AM },
  kb_dawn: { species: 'kookaburra', cat: 'Behaviour', title: 'First light and dusk', text: 'Kookaburras can be heard at any time of day, but most often shortly after dawn and from sunset to dusk.', src: PKA },
  kb_pounce: { species: 'kookaburra', cat: 'Behaviour', title: 'Wait and pounce', text: 'A kookaburra takes up a post with a good view and waits. When prey appears, it drops straight down from its perch, wings back, with its bill ready.', src: NSWEK },
  kb_bash: { species: 'kookaburra', cat: 'Behaviour', title: 'A good whack', text: 'Small prey is swallowed whole. Larger prey is beaten against the ground or a branch before it is swallowed.', src: AM },
  kb_diet: { species: 'kookaburra', cat: 'Food', title: 'What kookaburras eat', text: 'Mostly insects, worms and crustaceans, and sometimes small snakes, mammals, frogs and birds.', src: AM },
  kb_family: { species: 'kookaburra', cat: 'Behaviour', title: 'Family helpers', text: 'Kookaburras live in family groups: a mating pair and several helpers, usually young from earlier seasons, who help with feeding and protection.', src: WV },
  kb_territory: { species: 'kookaburra', cat: 'Behaviour', title: 'Home all year', text: 'A family keeps the same territory all year round, and gathers to announce its boundaries with its calls.', src: SDZ },
  kb_nest: { species: 'kookaburra', cat: 'Life', title: 'Hollows and termite nests', text: 'The nest is a bare chamber in a tree hollow, or a burrow dug into a termite mound up in a tree.', src: `${AM}; ${CPL}` },
  kb_local: { species: 'kookaburra', cat: 'Ecology', title: 'Hollow users', text: 'Around here the laughing kookaburra is one of the native birds that depend on tree hollows. Termite nests in the trees are favoured by local kookaburras too.', src: COUNCIL },
  kb_chicks: { species: 'kookaburra', cat: 'Life', title: 'Everyone helps', text: 'The female lays up to 3 eggs. Raising the young is a family affair: every bird in the group cares for them, and young birds can stay with the family for up to 4 years.', src: NPWS },
  kb_season: { species: 'kookaburra', cat: 'Life', title: 'Breeding season', text: 'Kookaburras breed from August to January. Pairs are believed to stay together for life.', src: AM },
  kb_feeding: { species: 'kookaburra', cat: 'Ecology', title: 'Please don’t feed them', text: 'Kookaburras sometimes try to join a picnic. Feeding them does them no good: they come to rely on people, then struggle in winter when fewer visitors come.', src: PKA },
  // common brushtail possum
  pm_species: { species: 'possum', cat: 'Species', title: 'Common brushtail possum', text: 'A silver-grey marsupial with a bushy tail, pointed ears and a pink nose. It is probably the best known possum in Sydney, because it has adapted to living around people.', src: AM },
  pm_city: { species: 'possum', cat: 'Ecology', title: 'Living with people', text: 'The brushtail and ringtail possums are the only marsupials that live in Sydney’s urban areas in reasonable numbers.', src: AMB },
  pm_dens: { species: 'possum', cat: 'Behaviour', title: 'A den for the day', text: 'Brushtails are nocturnal. By day they shelter in a hollow log, branch or trunk, or any dark space, even inside a house roof.', src: AM },
  pm_leaves: { species: 'possum', cat: 'Food', title: 'Mostly leaves', text: 'In the wild a brushtail’s diet is leaves, blossoms and fruits. In the suburbs it will eat almost anything.', src: AM },
  pm_diet: { species: 'possum', cat: 'Food', title: 'Blossom and fruit', text: 'Besides leaves, brushtails eat flowers, buds and fruit, and sometimes insects. Near people they raid compost, bins and gardens.', src: FOM },
  pm_tail: { species: 'possum', cat: 'Species', title: 'Built for trees', text: 'Strong claws, a grasping tail and opposable digits make the brushtail well suited to life in the trees. The underside of the tail tip is bare.', src: NPWS },
  pm_territory: { species: 'possum', cat: 'Behaviour', title: 'Scent and squabbles', text: 'A male brushtail has a reddish scent gland on his chest that he uses to mark his territory.', src: CPL },
  pm_calls: { species: 'possum', cat: 'Behaviour', title: 'Night noises', text: 'Brushtails use a range of calls, from coughs to growls and hisses, to keep in touch and to defend their territory from rivals.', src: FOM },
  pm_joey: { species: 'possum', cat: 'Life', title: 'Pouch and piggyback', text: 'A young possum grows up in its mother’s pouch, then rides around on her back when it is old enough.', src: CPL },
  pm_hollows: { species: 'possum', cat: 'Ecology', title: 'Short of hollows', text: 'Old trees with hollows are precious. This park’s managers plan to keep hollows, create new ones when they prune dead wood, and add artificial ones.', src: PARK },
  // both
  ff_heat: { species: 'flyingfox', cat: 'Behaviour', title: 'Coping with heat', text: 'In extreme heat flying-foxes seek shade, cluster and move lower in their trees. Some fly down to dip their bellies in a river and drink during the day, which they would not normally do.', src: `${NSWE}; ${SADEW}` },
  habitat_shelter: { cat: 'Habitat', title: 'Shelter from storms', text: 'Deep inside a dense crown, close to the trunk, the wind and rain are weaker than out on the open branches.', src: 'Game note' },
  habitat_people: { cat: 'Habitat', title: 'Sharing the park', text: 'Picnics leave crumbs that bold birds and ibis are quick to find, but people, dogs and noise also keep most wildlife at a distance.', src: 'Game note' },
  habitat_river: { cat: 'Habitat', title: 'The river', text: 'Water to drink, insects above it, and a corridor of trees along its banks.', src: 'Game note' },
  habitat_lawn: { cat: 'Habitat', title: 'Open lawns', text: 'Grass seed, roots and insects, but out in the open, so safety is lower.', src: 'Game note' },
  habitat_canopy: { cat: 'Habitat', title: 'Tree canopy', text: 'Branches to perch or hang on, blossom and gum nuts to eat, and safety from the ground.', src: 'Game note' },
};

// Mastery tracks: value(rec) gives progress; tiers are bronze/silver/gold thresholds
export const MASTERY = {
  cockatoo: [
    { id: 'perches', label: 'Branch landings', tiers: [10, 40, 120], value: r => r.stats.perches || 0 },
    { id: 'roofs', label: 'Different rooftops landed on', tiers: [1, 3, 6], value: r => (r.stats.roofs || []).length },
    { id: 'feeds', label: 'Feeds', tiers: [5, 25, 60], value: r => r.stats.feeds || 0 },
    { id: 'lab', label: 'Flight Lab medal', tiers: [1, 2, 3], value: r => ({ Bronze: 1, Silver: 2, Gold: 3 })[r.records.lab?.medal] || 0, fmt: v => ['none', 'bronze', 'silver', 'gold'][v] },
    { id: 'life', label: 'Life Story chapters', tiers: [1, 3, 5], value: r => r.life?.done?.length || 0 },
  ],
  duck: [
    { id: 'swum', label: 'Distance paddled', tiers: [500, 3000, 10000], value: r => Math.round(r.stats.swum || 0), fmt: v => `${(v / 1000).toFixed(1)} km` },
    { id: 'splash', label: 'Water landings', tiers: [5, 25, 80], value: r => r.stats.waterLandings || 0 },
    { id: 'feeds', label: 'Feeds', tiers: [5, 25, 60], value: r => r.stats.feeds || 0 },
    { id: 'lab', label: 'Flight Lab medal', tiers: [1, 2, 3], value: r => ({ Bronze: 1, Silver: 2, Gold: 3 })[r.records.lab?.medal] || 0, fmt: v => ['none', 'bronze', 'silver', 'gold'][v] },
    { id: 'story', label: 'River Morning runs completed', tiers: [1, 3, 6], value: r => r.story?.riverMorning?.wins || 0 },
  ],
  kookaburra: [
    { id: 'catches', label: 'Prey caught by pouncing', tiers: [5, 25, 80], value: r => r.stats.catches || 0 },
    { id: 'perches', label: 'Hunting perches found', tiers: [3, 10, 25], value: r => (r.stats.huntPerches || []).length },
    { id: 'choruses', label: 'Family choruses', tiers: [3, 15, 40], value: r => r.stats.choruses || 0 },
    { id: 'rivals', label: 'Intruders seen off', tiers: [1, 5, 15], value: r => r.stats.rivals || 0 },
    { id: 'story', label: 'Home Ground runs completed', tiers: [1, 3, 6], value: r => r.story?.homeGround?.wins || 0 },
  ],
  waterdragon: [
    { id: 'basks', label: 'Basks in the sun', tiers: [3, 15, 50], value: r => r.stats.basks || 0 },
    { id: 'natural', label: 'Insects and yabbies caught', tiers: [5, 25, 60], value: r => r.stats.natural || 0 },
    { id: 'dives', label: 'Dives (stayed under)', tiers: [3, 15, 40], value: r => r.stats.dives || 0 },
    { id: 'branch', label: 'Basks on a branch over water', tiers: [1, 6, 20], value: r => r.stats.branchBasks || 0 },
    { id: 'story', label: 'Sun on the River runs completed', tiers: [1, 3, 6], value: r => r.story?.sunRiver?.wins || 0 },
  ],
  possum: [
    { id: 'natural', label: 'Natural feeds (leaves, blossom, fruit)', tiers: [5, 25, 60], value: r => r.stats.natural || 0 },
    { id: 'crossings', label: 'Trees crossed through the canopy', tiers: [3, 15, 50], value: r => r.stats.crossings || 0 },
    { id: 'dens', label: 'Hollows used', tiers: [2, 6, 12], value: r => r.stats.densFound || 0 },
    { id: 'nights', label: 'Nights survived (in a hollow at dawn)', tiers: [1, 5, 15], value: r => r.stats.nights || 0 },
    { id: 'story', label: 'Night Out runs completed', tiers: [1, 3, 6], value: r => r.story?.nightOut?.wins || 0 },
  ],
  ibis: [
    { id: 'natural', label: 'Natural feeds (probing and wading)', tiers: [5, 25, 60], value: r => r.stats.natural || 0 },
    { id: 'sticks', label: 'Sticks taken to the colony', tiers: [2, 10, 30], value: r => r.stats.sticks || 0 },
    { id: 'perches', label: 'Tree landings', tiers: [5, 25, 80], value: r => r.stats.perches || 0 },
    { id: 'lab', label: 'Flight Lab medal', tiers: [1, 2, 3], value: r => ({ Bronze: 1, Silver: 2, Gold: 3 })[r.records.lab?.medal] || 0, fmt: v => ['none', 'bronze', 'silver', 'gold'][v] },
    { id: 'story', label: 'City Ibis runs completed', tiers: [1, 3, 6], value: r => r.story?.cityIbis?.wins || 0 },
  ],
  flyingfox: [
    { id: 'pollinated', label: 'Trees pollinated', tiers: [2, 10, 30], value: r => r.stats.pollinated || 0 },
    { id: 'dawn', label: 'Home before sunrise', tiers: [1, 3, 7], value: r => r.stats.dawnHome || 0 },
    { id: 'feeds', label: 'Feeds', tiers: [5, 25, 60], value: r => r.stats.feeds || 0 },
    { id: 'lab', label: 'Flight Lab medal', tiers: [1, 2, 3], value: r => ({ Bronze: 1, Silver: 2, Gold: 3 })[r.records.lab?.medal] || 0, fmt: v => ['none', 'bronze', 'silver', 'gold'][v] },
    { id: 'life', label: 'Life Story chapters', tiers: [1, 3, 5], value: r => r.life?.done?.length || 0 },
  ],
};
export const tierOf = (m, v) => v >= m.tiers[2] ? 'Gold' : v >= m.tiers[1] ? 'Silver' : v >= m.tiers[0] ? 'Bronze' : '';

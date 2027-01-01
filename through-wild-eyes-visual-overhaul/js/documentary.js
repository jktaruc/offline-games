// The film clock also drives the animals. A planned stop can be interrupted
// by a hazard or a missed landing, so describe an action only if it happened.
// Natural history references are in docs/documentary.md.
function film(title, closing, chapters) {
  return {
    title, closing,
    titles: chapters.map(([heading]) => heading),
    day: chapters.map(([, ...lines]) => lines),
  };
}

const airborne = g => g.animal.state === 'fly';
const feeding = (g, kind) => g.animal.feedT > 0 && g.feeding?.kind === kind;
const recent = (g, t) => t > 0 && g.t >= t && g.t - t < 5;

export const documentaries = {
  cockatoo: film('A day with the flock',
    'A cockatoo can spend decades in the same neighbourhood. An old tree gives it a place to sleep, raise chicks and meet familiar birds again.', [
      ['First light',
        'Dawn in the treetops. The sulphur-crested cockatoos are waking.',
        'A tilt of the head and a flash of yellow can say as much as a call.',
        g => airborne(g) ? 'The flock takes wing. Pale yellow feathers flash beneath those white wings.'
          : 'Even a small change in posture gives the next bird a clue that it’s time to leave.',
        'Once a neighbour is out of sight, a screech can still reach it through the trees.'],
      ['Familiar voices',
        'Up close, the same bird has a much softer voice. A pair can chatter quietly as they sit side by side.',
        'A raised crest can signal excitement or alarm. The rest of the bird’s posture helps tell them apart.',
        'These birds spend years among familiar neighbours. Some stay close to their parents long after they can fly.'],
      ['Breakfast underfoot',
        'A patch of short grass holds a whole breakfast. Some of it is still underground.',
        g => feeding(g,'lawn') ? 'A curved bill prises food from the turf. Cockatoos eat roots as well as seeds.'
          : 'A cockatoo can pinch off a tiny seed or dig into the turf for a root with the same bill.',
        'With its head down, a feeding bird has a poor view of danger. A neighbour up a tree has a much better one.'],
      ['A clever way to drink',
        g => feeding(g,'water') || recent(g, g.lastDrinkT) ? 'A drink at the water’s edge takes the bird out from under the cover of the trees.'
          : 'A river is one place to find a drink. Some city cockatoos have discovered another.',
        'In western Sydney, researchers filmed wild cockatoos turning the handles of drinking fountains.',
        'The trick is to keep the water running while leaning over for a sip. Other birds sometimes wait their turn.'],
      ['Cracking a gumnut',
        'A gum tree hides its seeds inside hard, woody fruits called gumnuts.',
        g => feeding(g,'gumnut') ? 'The curved beak bites into the woody case. Inside are tiny seeds.'
          : 'A cockatoo can hold a gumnut in one foot and work at the case with its hooked bill.',
        'Each foot has two toes facing forwards and two facing back. The same grip works on a meal or a branch.'],
      ['The midday pause',
        g => g.animal.state === 'perch' ? 'In the midday shade, a branch becomes a place to rest and tend to feathers.'
          : 'Between feeding trips, the broad crown of a gum offers shade and a place to rest.',
        'Sometimes a bird snips off a perfectly good twig and lets it fall.',
        'A cockatoo’s bill keeps growing. All that chewing may help wear it down.'],
      ['A little help',
        'Flight depends on thousands of tiny hooks that hold neighbouring strands of a feather together.',
        'Drawing a feather through the bill helps those strands zip back into place.',
        'There’s one place a cockatoo’s bill can’t reach. A companion can gently preen the top of its head.'],
      ['The lookout',
        'A flock can spread across a lawn and still have eyes in the trees.',
        g => g.animal.state === 'ground' ? 'Down at grass level, even a small rise in the ground can hide an approaching animal.'
          : 'From a high branch, a lookout has a clear view beyond the birds feeding in the grass.',
        'An alarm call can send an entire feeding party into the air in a rush of white wings.'],
      ['Learning from neighbours',
        'Living close together gives a curious bird a chance to see how a neighbour solves a problem.',
        'In Sydney, a few cockatoos worked out how to lift the lids of rubbish bins. Others learned by watching.',
        'As the trick spread from suburb to suburb, local groups developed different ways to do it.'],
      ['Inside an old tree',
        'From outside, a nest can look like an ordinary hole where a branch once grew.',
        'Inside, a pair prepares the hollow together. The female usually lays between one and three eggs.',
        'Both parents take turns keeping the eggs warm. After about a month, the first chick can break through.'],
      ['The way home',
        'A young cockatoo spends about two more months inside the hollow before its first flight.',
        'Even after it leaves the nest, the youngster can travel and feed with its parents for months.',
        'As daylight fades, small groups gather at a shared sleeping place called a roost.'],
      ['One last call',
        'A single roost can bring hundreds of cockatoos together for the night.',
        g => g.animal.state === 'perch' ? 'The feet that held food so delicately now close around a branch for the night.'
          : 'The same tall trees can draw the same birds back year after year.',
        'As the last light drains away, another pair of wings is opening across the park.'],
    ]),

  flyingfox: film('Night of the pollinators',
    'The flying-foxes sleep by day. Far from their camp, flowers they visited can now set seed. A night’s feeding can shape a forest for years.', [
      ['Dusk in the camp',
        'At dusk, grey-headed flying-foxes stir in the riverside trees.',
        'A collar of rusty fur frames a grey face. Below it, two wings wrap around a warm body.',
        g => airborne(g) ? 'Feet let go, wings spread, and the evening fly-out begins.'
          : 'As the light fades, the bats leave their daytime roost in search of food.',
        'A flying-fox can stretch its wings a metre across. Much of each wing is a hand.'],
      ['Hands in the air',
        'Long finger bones spread a thin sheet of skin into a broad wing.',
        'Bending those fingers changes the shape of the wing as the bat turns between trees.',
        'The little thumb stays free. Its curved claw helps a flying-fox clamber along a branch.'],
      ['Finding flowers in the dark',
        'Many bats hunt by listening for echoes. A grey-headed flying-fox finds its meals by sight and smell.',
        'Large eyes make use of the fading light. The scent of blossom can lead to a meal of nectar.',
        'A tree in full flower may draw the same visitor back night after night.'],
      ['A dusting of pollen',
        g => feeding(g,'blossom') ? 'As the bat reaches in for nectar, grains of pollen brush onto its fur.'
          : 'Deep in a gum blossom is a drop of nectar. Getting to it can leave a bat’s muzzle dusted with pollen.',
        'At the next tree, some of that pollen rubs off on another flower of the same kind.',
        'That flower can now produce seeds. A tree rooted in one place has found a way to reach another.'],
      ['A drink on the wing',
        'A flying-fox can collect a drink without even opening its mouth.',
        g => recent(g, g.lastSkimT) ? 'That low pass left water clinging to the fur on the bat’s belly.'
          : 'Over an open stretch of river, a bat can dip just its belly into the water as it flies.',
        'Once it hangs from a branch again, it can lick the droplets from its wet fur.'],
      ['A branch worth defending',
        'Thousands of flying-foxes may share a daytime camp. A feeding branch can be a different matter.',
        'A bat guarding a rich patch of flowers may spread its wings and call loudly at a rival.',
        'A visitor driven away can leave with pollen on its face and carry it to a different tree.'],
      ['A changing menu',
        'Flowering comes in waves. One stand of gums may be heavy with nectar while the next has none.',
        'Grey-headed flying-foxes feed on flowers or fruit from more than a hundred kinds of native plants.',
        'As one patch finishes flowering, bats can move to another camp closer to the next food supply.'],
      ['A fig’s journey',
        g => feeding(g,'fig') ? 'Inside this soft fig are tiny seeds. Some will travel much farther than the fruit ever could.'
          : 'A ripe fig offers a sweet meal. Hidden in its flesh are hundreds of tiny seeds.',
        'A flying-fox swallows some of those seeds. Later they fall to the ground in its droppings.',
        'In a patch of sunlight far from the parent tree, a seed may take root.'],
      ['Beyond the river',
        'A river, a road or a row of houses can separate two patches of forest.',
        'A grey-headed flying-fox can travel as far as fifty kilometres from its camp to find food.',
        'A single night’s journey can carry pollen between trees on opposite sides of a city.'],
      ['A passenger in the dark',
        'In spring, a mother may leave camp with a tiny passenger tucked against her chest.',
        'Her newborn pup grips her fur with its claws and holds on with small, curved milk teeth.',
        'After a few weeks the pup grows too heavy to carry. It waits with other young bats in the camp.'],
      ['One voice among thousands',
        'Towards dawn, mothers return to a crowded canopy. How does each one find her pup?',
        'A mother knows her young by its call and its scent, even among thousands of other bats.',
        'At about three months old, a young flying-fox begins making flights of its own.'],
      ['The first light',
        'As daylight returns, the feeding grounds grow quiet and the riverside camp fills with sound.',
        g => g.animal.state === 'hang' ? 'Long toes grip the branch. The wings that carried the bat through the night fold around its body.'
          : 'A sheltered branch gives each bat room to hang by its feet and fold its wings around its body.',
        'The night shift is over. Somewhere among the leaves, a yellow crest rises in the morning light.'],
    ]),
};

// The first twelve seconds are the social encounter. Start the flight line
// on the actual departure, with a general line if takeoff is delayed.
export function filmCue(chapter, seconds, departed) {
  if (chapter === 0) return seconds >= 21 ? 3 : departed || seconds >= 15 ? 2 : seconds >= 6 ? 1 : 0;
  return Math.min(2, Math.floor(seconds / 10));
}

// The opening and homecoming follow the live animal. Close-ups and their
// narration use the same film clock. See docs/documentary.md for sources.
function film(title, closing, chapters) {
  return {
    title, closing,
    titles: chapters.map(([heading]) => heading),
    day: chapters.map(([, ...lines]) => lines),
  };
}

const airborne = g => g.animal.state === 'fly';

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
        'On a branch, two neighbours take turns. A quiet chatter is enough when the other bird is this close.',
        'One yellow crest rises, then the other. A raised crest can signal excitement or alarm.',
        'These two lean in until their bills almost touch. Cockatoos can spend years among familiar neighbours.'],
      ['Breakfast underfoot',
        'Down on the lawn, a cockatoo parts the grass with the tip of its bill.',
        'A tug brings up a green shoot. The same powerful bill can pick out a single seed.',
        'Head down in the grass, a bird can miss the first hint of danger. A neighbour keeps watch.'],
      ['A clever way to drink',
        'At the river’s edge the bird dips its bill, then lifts its head to swallow.',
        'In western Sydney, some cockatoos have found another way to drink. One foot twists a fountain handle.',
        'Now comes the tricky part. The bird leans across for a sip while its foot holds the water on.'],
      ['Cracking a gumnut',
        'A cockatoo lifts a gumnut to its bill. The seeds are inside a hard, woody case.',
        'The hooked tip bites into the case. Tiny chips break away as the bird works towards the seeds.',
        'Two toes face forwards and two face back. One foot holds the meal while the other grips the branch.'],
      ['The midday pause',
        g => g.animal.state === 'perch' ? 'In the midday shade, a branch becomes a place to rest and tend to feathers.'
          : 'Between feeding trips, the broad crown of a gum offers shade and a place to rest.',
        'Sometimes a bird snips off a perfectly good twig and lets it fall.',
        'A cockatoo’s bill keeps growing. All that chewing may help wear it down.'],
      ['Preening together',
        'With a turn of the head, a cockatoo brings its bill to the feathers along its side.',
        'Up goes one wing. Drawing a feather through the bill helps zip its tiny hooks back together.',
        'The bird bows its head. A companion gently preens the crown, just beyond the reach of its own bill.'],
      ['The lookout',
        'While one cockatoo feeds on the lawn, another keeps watch from a branch.',
        'From up here, the lookout can see much farther than the bird down in the grass.',
        'One sharp call from above. The feeding bird looks up, crest raised and wings ready.'],
      ['Learning from neighbours',
        'In Sydney, a closed bin can be an invitation. A cockatoo slips its bill under the edge of the lid.',
        'Step by step, it works towards the hinge, pushing the lid higher. A neighbour has a good view.',
        'Over it goes. As the trick spread across Sydney, different suburbs developed their own ways to do it.'],
      ['Inside an old tree',
        'An old gum has lost a limb. In the hollow it left behind, a pair of cockatoos have made a nest.',
        'Two white eggs lie on a bed of wood chips. Both parents take turns keeping them warm.',
        'Weeks later, there are two hungry chicks. One stretches up to meet its parent’s bill.'],
      ['The way home',
        'Both parents feed the chicks. It takes about two months in the hollow before a youngster can fly.',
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
        'The flying-fox pushes its nose into a gum blossom. Its tongue reaches deep for nectar.',
        'A dusting of yellow pollen clings to the fur around its nose.',
        'At the next tree, some of that pollen may brush onto another flower and help it set seed.'],
      ['A drink on the wing',
        'The flying-fox descends towards the river. It can collect a drink without opening its mouth.',
        'In slow motion, its belly skims the surface. A trail of ripples spreads behind it.',
        'Back on a branch, the bat curls up and licks the water from its wet fur.'],
      ['A branch worth defending',
        'Thousands of flying-foxes may share a daytime camp. A feeding branch can be a different matter.',
        'A bat guarding a rich patch of flowers may spread its wings and call loudly at a rival.',
        'A visitor driven away can leave with pollen on its face and carry it to a different tree.'],
      ['A changing menu',
        'Flowering comes in waves. One stand of gums may be heavy with nectar while the next has none.',
        'Grey-headed flying-foxes feed on flowers or fruit from more than a hundred kinds of native plants.',
        'As one patch finishes flowering, bats can move to another camp closer to the next food supply.'],
      ['A fig’s journey',
        'The bat closes its jaws around a ripe fig. Inside the soft flesh are hundreds of tiny seeds.',
        'As the bat chews, it swallows some of those seeds. Later they fall to the ground in its droppings.',
        'In a patch of sunlight far from the parent tree, a seed may take root.'],
      ['Beyond the river',
        'A river, a road or a row of houses can separate two patches of forest.',
        'A grey-headed flying-fox can travel as far as fifty kilometres from its camp to find food.',
        'A single night’s journey can carry pollen between trees on opposite sides of a city.'],
      ['Mother and pup',
        'Against the rusty fur on this mother’s chest, a tiny face appears. Her pup clings to her as she hangs.',
        'The mother bends towards her pup. With short strokes of her tongue, she cleans its fur.',
        'Her wings fold around them both. For the first few weeks, the pup goes with her on feeding trips.'],
      ['One voice among thousands',
        'Weeks later, the pup is too heavy to carry. Left in camp while its mother feeds, it calls out.',
        'Two noses meet. A mother can pick out her own pup by its call and its scent.',
        'For now, a wing shelters the youngster. At about three months, it will start flying on its own.'],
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

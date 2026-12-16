// Word reefs (slice 5). Each reef has 5 groups, one new group per lesson (lesson n uses groups 1..n).
// Picture words: CVC words with an emoji picture, grouped by their vowel. Sight words: Dolch pre-primer (no 1-letter words).
window.WORDS = {
  cvc: [
    [['cat', '🐱'], ['hat', '🎩'], ['bat', '🦇'], ['map', '🗺️'], ['van', '🚐'], ['bag', '🎒'], ['cap', '🧢'], ['pan', '🍳'], ['rat', '🐀']],
    [['dog', '🐶'], ['fox', '🦊'], ['box', '📦'], ['pot', '🍲'], ['log', '🪵'], ['hot', '🔥'], ['mop', '🧹']],
    [['pig', '🐷'], ['pin', '📌'], ['bin', '🗑️'], ['lip', '👄'], ['zip', '🤐'], ['six', '6️⃣'], ['kid', '🧒']],
    [['sun', '☀️'], ['bus', '🚌'], ['cup', '☕'], ['bug', '🐛'], ['nut', '🥜'], ['cub', '🐻'], ['hug', '🤗'], ['gum', '🍬']],
    [['bed', '🛏️'], ['hen', '🐔'], ['net', '🥅'], ['pen', '🖊️'], ['web', '🕸️'], ['leg', '🦵'], ['jet', '✈️'], ['ten', '🔟']],
  ],
  sight: [
    ['the', 'and', 'see', 'you', 'is', 'to', 'go', 'we'],
    ['me', 'my', 'up', 'it', 'in', 'big', 'run', 'can'],
    ['look', 'said', 'come', 'here', 'play', 'for', 'red', 'not'],
    ['one', 'two', 'help', 'make', 'jump', 'down', 'away', 'blue'],
    ['find', 'three', 'where', 'funny', 'little', 'yellow'],
  ].map(g => g.map(w => [w, ''])),
  // Sentences (slice 6): short ones built from the word reefs, lowercase, space between words. Typing i counts as "I".
  // 7-11 characters each, so a 3-sentence lesson stays near 30 key presses (150 s at 12 LPM).
  sent: [
    ['i see a cat', 'a big dog', 'we can go', 'i see you', 'a red bus', 'my hat'],
    ['i can jump', 'look at me', 'sun is up', 'a fat pig', 'my dog ran', 'we can run'],
    ['come and go', 'go to bed', 'help me up', 'a hen sat', 'the bug ran', 'it is hot'],
    ['where is it', 'find my cap', 'one and two', 'jump up', 'a big jet', 'look down'],
    ['yellow sun', 'funny dog', 'little pig', 'find a map', 'i like it', 'play here'],
  ].map(g => g.map(w => [w, ''])),
};

// Chapter 2 reefs (7-9): longer picture words, more sight words (Dolch primer), longer story sentences. No Filipino words.
window.WORDS.long = [
  [['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bear', '🐻'], ['lion', '🦁'], ['crab', '🦀'], ['goat', '🐐'], ['bird', '🐦']],
  [['cake', '🎂'], ['milk', '🥛'], ['corn', '🌽'], ['pear', '🍐'], ['bread', '🍞'], ['apple', '🍎'], ['pizza', '🍕'], ['grape', '🍇']],
  [['star', '⭐'], ['moon', '🌙'], ['tree', '🌳'], ['rain', '🌧️'], ['snow', '❄️'], ['leaf', '🍃'], ['rose', '🌹'], ['wave', '🌊']],
  [['bike', '🚲'], ['ship', '🚢'], ['bell', '🔔'], ['book', '📖'], ['ball', '⚽'], ['door', '🚪'], ['shoe', '👟'], ['drum', '🥁']],
  [['horse', '🐴'], ['tiger', '🐯'], ['zebra', '🦓'], ['train', '🚂'], ['house', '🏠'], ['robot', '🤖'], ['clock', '⏰'], ['cloud', '☁️']],
];
window.WORDS.sight2 = [
  ['all', 'are', 'at', 'ate', 'but', 'did', 'get', 'good'],
  ['have', 'he', 'like', 'new', 'now', 'out', 'our', 'ran'],
  ['saw', 'say', 'she', 'soon', 'that', 'they', 'this', 'too'],
  ['under', 'want', 'was', 'well', 'went', 'what', 'who', 'will'],
  ['black', 'brown', 'white', 'please', 'pretty', 'ride', 'yes', 'with'],
].map(g => g.map(w => [w, '']));
// Story sentences: 10-14 characters each (a little longer than reef 6).
window.WORDS.story = [
  ['the cat sat', 'we like fish', 'a big red bus', 'my dog can run', 'i see a frog', 'the sun is up'],
  ['she ate a pear', 'he has a ball', 'we play now', 'the bird can go', 'look at the star', 'i like cake'],
  ['it is a good day', 'they saw a bear', 'she can ride', 'what is that', 'we went out', 'i will help you'],
  ['the cat ran away', 'a duck is here', 'who has my book', 'it was so funny', 'we are under it', 'come and see me'],
  ['the pretty horse', 'please help me', 'a white cloud', 'he went to bed', 'the tiger ran fast', 'i want to play'],
].map(g => g.map(w => [w, '']));

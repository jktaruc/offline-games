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

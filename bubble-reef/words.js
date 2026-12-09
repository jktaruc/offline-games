// Word reefs (slice 5). Each reef has 5 groups, one new group per lesson (lesson n uses groups 1..n).
// Picture words: CVC words with an emoji picture, grouped by their vowel. Sight words: Dolch pre-primer (no 1-letter words).
window.WORDS = {
  cvc: [
    [['cat', '🐱'], ['hat', '🎩'], ['bat', '🦇'], ['map', '🗺️'], ['van', '🚐'], ['bag', '👜'], ['cap', '🧢'], ['pan', '🍳'], ['rat', '🐀']],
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
};

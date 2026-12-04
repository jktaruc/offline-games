// Detective Pip — a picture mystery game for young kids. Vanilla JS, no build step.
(() => {
'use strict';

// ================= CONTENT =================
const SAVE_KEY = 'detective-pip-v1';

const FUR = { orange: '#f08a24', brown: '#8b5a2b', gray: '#9aa3ad', yellow: '#f6c945', white: '#ffffff', pink: '#f59ac0' };
const ANIMALS = [
  { e: '🦊', kind: 'Fox', fur: 'orange', names: ['Felix', 'Fiona'] },
  { e: '🐯', kind: 'Tiger', fur: 'orange', names: ['Tilly', 'Toby'] },
  { e: '🐻', kind: 'Bear', fur: 'brown', names: ['Bella', 'Benny'] },
  { e: '🐵', kind: 'Monkey', fur: 'brown', names: ['Milo', 'Molly'] },
  { e: '🐨', kind: 'Koala', fur: 'gray', names: ['Kiki', 'Kip'] },
  { e: '🐭', kind: 'Mouse', fur: 'gray', names: ['Max', 'Mabel'] },
  { e: '🐱', kind: 'Cat', fur: 'yellow', names: ['Coco', 'Cleo'] },
  { e: '🦁', kind: 'Lion', fur: 'yellow', names: ['Leo', 'Lena'] },
  { e: '🐰', kind: 'Bunny', fur: 'white', names: ['Bonnie', 'Bobby'], gy: '.8em' },
  { e: '🐷', kind: 'Pig', fur: 'pink', names: ['Penny', 'Pablo'] },
];
const HATS = [
  { id: 'none' },
  { id: 'tophat', e: '🎩', name: 'a top hat', short: 'top hat' },
  { id: 'cap', e: '🧢', name: 'a cap', short: 'cap' },
  { id: 'sunhat', e: '👒', name: 'a sun hat', short: 'sun hat' },
];
const SCARVES = { red: '#e53935', blue: '#1e88e5', green: '#43a047', purple: '#8e44ad' };
// every scarf colour also has its own pattern symbol, so colour-blind players can tell them apart
const SCARF_MARK = { red: '♥', blue: '★', green: '♣', purple: '●' };
const SCARF_PATTERN = { red: 'hearts', blue: 'stars', green: 'clovers', purple: 'dots' };

const WITNESSES = [
  { fly: true, e: '🐦', name: 'Birdie', hi: 'Tweet tweet!' },
  { e: '🐌', name: 'Sally Snail', hi: 'Hello... slowly...' },
  { fly: true, e: '🦉', name: 'Olive Owl', hi: 'Hoo hoo!' },
  { e: '🐞', name: 'Lulu Ladybug', hi: 'Hi there!' },
  { fly: true, e: '🐝', name: 'Buzz Bee', hi: 'Bzzz!' },
  { e: '🐢', name: 'Tim Turtle', hi: 'Hello, friend!' },
  { fly: true, e: '🦋', name: 'Flutter', hi: 'Flap flap!' },
];

const CRIMES = [
  { e: '🎂', title: 'The Missing Cake', text: "Oh no! Someone ate Grandma Goose's birthday cake!", sorry: 'It smelled SO yummy! I will help bake a new one.' },
  { e: '🐹', title: 'Where is Nibbles?', text: 'The class hamster, Nibbles, is missing!', sorry: 'I just wanted to play with Nibbles! Here he is, safe and sound.' },
  { e: '🍪', title: 'The Cookie Jar Caper', text: 'Every cookie in the cookie jar is gone!', sorry: 'My tummy was rumbling! I will share my snacks with everyone.' },
  { e: '🎈', title: 'Bye Bye Balloons', text: 'All the party balloons are gone!', sorry: 'I wanted to see if they could lift me up. They could not!' },
  { e: '🌻', title: 'The Sunflower Snatcher', text: "Someone picked all of Mrs. Hen's sunflowers!", sorry: 'They were a present for my mom. I will plant new ones!' },
  { e: '🧦', title: 'The Sock Mystery', text: 'Who took all the left socks?!', sorry: 'I was making a giant sock snake! Here they are.' },
  { e: '🖍️', title: 'The Crayon Wall', text: 'Someone drew all over the wall with crayons!', sorry: 'I wanted to make it pretty! I will wash it off.' },
  { e: '🍦', title: 'The Melted Mystery', text: 'All the ice cream is gone from the freezer!', sorry: 'It was such a hot day! I am sorry.' },
  { e: '⚽', title: 'The Lost Ball', text: 'The big soccer ball is missing!', sorry: 'I was practicing my kicks! You can play too.' },
  { e: '🥧', title: 'The Pie Puzzle', text: 'Someone took one bite from every pie!', sorry: 'I could not pick just one!' },
  { e: '🧸', title: 'Teddy Trouble', text: "Baby Duck's teddy bear is missing!", sorry: 'I was giving Teddy a bubble bath! He is clean now.' },
  { e: '🍌', title: 'Banana Business', text: 'All the bananas at the market are gone!', sorry: 'I was making the biggest banana smoothie ever!' },
  { e: '🍕', title: 'The Pizza Party Puzzle', text: 'Someone ate all the pizza before the party!', sorry: 'I only wanted one slice... then one more... then ALL of them!' },
  { e: '🎨', title: 'The Pink Doghouse', text: "Someone painted Pip's doghouse pink!", sorry: 'Pink is the best color! Do you like it?' },
  { e: '🪁', title: 'The Runaway Kite', text: "Grandpa Goat's kite is missing!", sorry: 'I was flying it to say hi to the birds!' },
  { e: '🍯', title: 'The Honey Hunt', text: 'The honey pot is empty!', sorry: 'It was so sweet, I could not stop!' },
  { e: '🥕', title: 'The Carrot Caper', text: 'All the carrots in the garden are gone!', sorry: 'I was building a carrot snowman!' },
  { e: '👑', title: 'The Missing Crown', text: "The Queen's shiny crown is missing!", sorry: 'I wanted to be queen for one day!' },
  { e: '🎺', title: 'The Midnight Trumpet', text: 'Someone played a trumpet at midnight and woke everybody up!', sorry: 'I was practicing for the big show! Sorry for the noise.' },
  { e: '🧩', title: 'The Last Puzzle Piece', text: 'The last puzzle piece is missing!', sorry: 'Oops! It was stuck on my foot the whole time!' },
  { e: '🍓', title: 'Strawberry Surprise', text: 'Someone picked all the strawberries!', sorry: 'I was making a strawberry pie for everyone!' },
  { e: '🛁', title: 'The Bubble Flood', text: 'Someone filled the whole bathroom with bubbles!', sorry: 'I just wanted the biggest bubble bath ever!' },
  { e: '📚', title: 'The Upside-Down Books', text: 'All the library books are upside down!', sorry: 'I was reading while standing on my head!' },
  { e: '🎁', title: 'The Peeking Present', text: 'Someone opened a birthday present early!', sorry: 'I could not wait! I will wrap it back up.' },
  { e: '🥚', title: 'The Egg Escape', text: "Mrs. Hen's egg is missing from her nest!", sorry: 'I was keeping it warm for her! Here it is.' },
];

// Rooms for Mysteries. Every object STANDS somewhere:
//   [emoji, name, x, y, size, place]  x = centre, y = BOTTOM (% of scene); size = % of scene width
//   place: 'f' on the floor/ground (y below the floor line), 's' on a shelf (y = a shelf's y),
//          'w' hanging on the wall / in the sky (above the floor line), 'sea' floating on water
// wit: [x, y, 'a' air (flying witnesses) | 'f' floor (walking witnesses)]
const SCENES = [
  { name: 'Garden', out: true, fl: 52, top: '#a9dcff, #dff3ff', bot: '#9bd86f, #78c150',
    objs: [['🌳', 'tree', 12, 82, 17, 'f'], ['🌷', 'tulips', 31, 90, 8, 'f'], ['🪨', 'rock', 50, 95, 8, 'f'], ['🧺', 'basket', 71, 86, 9, 'f'], ['🚲', 'bike', 89, 80, 11, 'f'], ['🏠', 'house', 58, 60, 14, 'f']],
    wit: [[32, 24, 'a'], [84, 28, 'a'], [41, 74, 'f']] },
  { name: 'Kitchen', fl: 60, top: '#fff1c9, #ffe7a8', bot: '#e3bf8f, #d3a873', paper: 'tiles',
    objs: [['🪟', 'window', 18, 44, 13, 'w'], ['🍳', 'frying pan', 64, 34, 8, 'w'], ['🚪', 'door', 42, 61, 16, 'f'], ['📦', 'box', 12, 94, 11, 'f'], ['🪴', 'plant', 69, 90, 11, 'f'], ['🗑️', 'trash can', 88, 94, 9, 'f']],
    wit: [[30, 20, 'a'], [86, 30, 'a'], [56, 84, 'f']] },
  { name: 'Classroom', fl: 62, top: '#d9f0e3, #c6e6d3', bot: '#c9a57a, #b58d60', paper: 'stripes', shelves: [[6, 40, 50]],
    objs: [['📚', 'books', 14, 50, 9, 's'], ['🌍', 'globe', 32, 50, 8, 's'], ['🖼️', 'painting', 56, 38, 11, 'w'], ['🗑️', 'trash can', 72, 95, 9, 'f'], ['🎒', 'backpack', 88, 90, 11, 'f'], ['🪴', 'plant', 52, 92, 10, 'f']],
    wit: [[24, 18, 'a'], [86, 24, 'a'], [30, 88, 'f']] },
  { name: 'Park', out: true, fl: 48, top: '#aee0ff, #e2f5ff', bot: '#86cf5f, #67b844',
    objs: [['🌳', 'tree', 86, 72, 17, 'f'], ['⛲', 'fountain', 48, 74, 14, 'f'], ['🛝', 'slide', 15, 84, 14, 'f'], ['🪨', 'rock', 30, 96, 8, 'f'], ['🍄', 'mushroom', 66, 96, 8, 'f'], ['🌼', 'flowers', 88, 97, 8, 'f']],
    wit: [[25, 22, 'a'], [62, 20, 'a'], [47, 96, 'f']] },
  { name: 'Toy Shop', fl: 62, top: '#ffe0ef, #ffd0e6', bot: '#d8b4e2, #c69ad4', paper: 'dots', shelves: [[52, 94, 42]],
    objs: [['🧸', 'teddy bear', 14, 88, 12, 'f'], ['🎁', 'present', 34, 95, 10, 'f'], ['🪀', 'yo-yo', 62, 42, 7, 's'], ['🚂', 'toy train', 82, 42, 10, 's'], ['🪁', 'kite', 26, 40, 11, 'w'], ['📦', 'box', 86, 92, 11, 'f']],
    wit: [[46, 22, 'a'], [8, 28, 'a'], [60, 92, 'f']] },
  { name: 'Beach', where: 'at the beach', out: true, fl: 54, sea: [38, 54], top: '#a6e0ff, #d9f2ff', bot: '#f7dfa1, #efcf86',
    objs: [['🌴', 'palm tree', 11, 84, 16, 'f'], ['⛵', 'boat', 50, 50, 9, 'sea'], ['⛱️', 'umbrella', 72, 86, 12, 'f'], ['🪣', 'bucket', 30, 93, 8, 'f'], ['🐚', 'shell', 55, 97, 7, 'f'], ['🏰', 'sand castle', 90, 95, 10, 'f']],
    wit: [[30, 20, 'a'], [76, 18, 'a'], [43, 82, 'f']] },
  { name: 'Bakery', where: 'at the bakery', fl: 60, top: '#ffe9d6, #ffdcbc', bot: '#c98d5b, #b77a48', paper: 'stripes', shelves: [[5, 46, 42], [54, 95, 42]],
    objs: [['🧁', 'cupcakes', 14, 42, 8, 's'], ['🥖', 'bread', 34, 42, 10, 's'], ['🍞', 'loaf', 66, 42, 9, 's'], ['🫖', 'teapot', 85, 42, 8, 's'], ['🥨', 'pretzel', 30, 94, 8, 'f'], ['🧺', 'basket', 80, 94, 10, 'f']],
    wit: [[50, 22, 'a'], [50, 50, 'a'], [56, 92, 'f']] },
  { name: 'Farm', where: 'on the farm', out: true, fl: 50, top: '#c6ecff, #effaff', bot: '#c8df7a, #a2c95a',
    objs: [['🚜', 'tractor', 16, 88, 14, 'f'], ['🌾', 'hay', 40, 97, 9, 'f'], ['🏡', 'farmhouse', 78, 62, 14, 'f'], ['🌽', 'corn', 58, 86, 10, 'f'], ['🪵', 'log', 88, 97, 9, 'f'], ['🌲', 'pine tree', 34, 66, 12, 'f']],
    wit: [[12, 20, 'a'], [56, 18, 'a'], [72, 97, 'f']] },
  { name: 'Library', fl: 64, top: '#e8e0ff, #dcd1fb', bot: '#a5795a, #8f6546', paper: 'stripes', shelves: [[4, 30, 46], [36, 62, 46]],
    objs: [['📚', 'books', 16, 46, 10, 's'], ['📖', 'open book', 49, 46, 8, 's'], ['🕰️', 'clock', 78, 34, 9, 'w'], ['🪑', 'chair', 64, 94, 10, 'f'], ['🛋️', 'sofa', 86, 95, 13, 'f'], ['🪴', 'plant', 28, 94, 9, 'f']],
    wit: [[12, 20, 'a'], [56, 20, 'a'], [46, 90, 'f']] },
  { name: 'Bedroom', fl: 60, top: '#e3f2ff, #d3e9ff', bot: '#f4c6d7, #eab0c5', paper: 'dots',
    objs: [['🛏️', 'bed', 20, 94, 16, 'f'], ['🪟', 'window', 50, 44, 13, 'w'], ['🧸', 'teddy bear', 52, 95, 9, 'f'], ['👟', 'shoes', 70, 97, 8, 'f'], ['🪞', 'mirror', 84, 46, 11, 'w'], ['🧺', 'laundry basket', 88, 93, 9, 'f']],
    wit: [[24, 20, 'a'], [66, 22, 'a'], [36, 97, 'f']] },
];

// every 5th case is a Sneaky Shadow case: a masked culprit, one more suspect and one more clue
const SHADOW_CRIMES = [
  { e: '🏆', title: 'The Sneaky Shadow', text: "A masked animal took the town's golden trophy! They left a note: 'Catch me if you can! — The Sneaky Shadow'", sorry: 'You caught me! I just wanted to hold the shiny trophy. Here it is!' },
  { e: '🔔', title: 'The Shadow Strikes Again', text: 'The Sneaky Shadow rang the school bell at bedtime and woke everyone up!', sorry: 'Hee hee! I love the ding-dong sound. I will stop now.' },
  { e: '🗺️', title: "The Shadow's Treasure Map", text: 'The Sneaky Shadow took the treasure map from the museum!', sorry: 'I wanted to find treasure too! Let us look for it together.' },
  { e: '🍮', title: "The Shadow's Wobbly Trick", text: 'The Sneaky Shadow swapped all the party cakes for wobbly jelly!', sorry: 'Jelly is so wobbly and funny! Here are the cakes back.' },
  { e: '🌟', title: 'The Great Star Mystery', text: "The Sneaky Shadow climbed the clock tower and took the town's big star!", sorry: 'You are the best detective ever! Here is the star back.' },
];
const isShadow = level => level >= 5 && level % 5 === 0;
const DECOYS = [
  ['🧦', 'Just a lost sock. No clue here!'],
  ['🐛', 'A sleepy caterpillar. No clue here!'],
  ['🔘', 'A shiny button! Pretty, but not a clue.'],
  ['🐜', 'A tiny ant waves hello. No clue here!'],
  ['🍂', 'Just some leaves. Keep looking!'],
  ['🪙', 'A coin! Nice, but not a clue.'],
  ['💤', 'Nothing here. Keep looking!'],
];

const RANKS = [[0, 'Rookie Detective', '🔰'], [3, 'Junior Detective', '🥉'], [6, 'Detective', '🥈'], [10, 'Super Detective', '🥇'], [15, 'Master Detective', '🏆'], [25, 'Legendary Detective', '👑'], [40, 'Super-Duper Detective', '🌟']];

// ================= HELPERS =================
const $ = s => document.querySelector(s);
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hatOf = id => HATS.find(h => h.id === id);
const cap = s => s[0].toUpperCase() + s.slice(1);
const rankFor = n => RANKS.filter(r => n >= r[0]).pop();

// ================= CASE GENERATION =================
function settings(level) {
  return {
    n: level <= 2 ? 3 : level <= 7 ? 4 : 5,   // suspects
    k: level <= 4 ? 2 : 3,                    // clues needed
    neg: level >= 5,                          // "they had NO hat" style clues
    decoyWitness: level >= 3,
    ...(isShadow(level) ? { n: 5, k: 3, neg: true, shadow: true } : {}),   // 4 clues can't all be needed with only 2 animals per fur colour
  };
}

function matches(s, c) {
  if (c.type === 'fur') return s.a.fur === c.val;
  if (c.type === 'scarf') return s.scarf === c.val;
  if (c.type === 'hat') return s.hat === c.val;
  if (c.type === 'glasses') return s.glasses === c.val;
}
const fits = (s, clues) => clues.every(c => matches(s, c));

function combos(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [h, ...t] = arr;
  return combos(t, k - 1).map(c => [h, ...c]).concat(combos(t, k));
}

function genCase(level, st = settings(level)) {
  for (let tries = 0; tries < 5000; tries++) {
    const sus = shuffle(ANIMALS).slice(0, st.n).map(a => ({
      a, name: pick(a.names) + ' ' + a.kind,
      hat: pick(HATS).id, glasses: Math.random() < 0.5, scarf: pick(Object.keys(SCARVES)),
    }));
    const ci = rnd(st.n), cu = sus[ci];
    const cands = [{ type: 'fur', val: cu.a.fur }, { type: 'scarf', val: cu.scarf }];
    if (cu.hat !== 'none' || st.neg) cands.push({ type: 'hat', val: cu.hat });
    if (cu.glasses || st.neg) cands.push({ type: 'glasses', val: cu.glasses });
    for (const set of shuffle(combos(cands, st.k))) {
      const unique = sus.filter(s => fits(s, set)).length === 1;
      const eachHelps = set.every(c => sus.some(s => !matches(s, c)));
      const minimal = set.every((_, i) => sus.filter(s => fits(s, set.filter((_, j) => j !== i))).length > 1);
      if (unique && eachHelps && minimal) return buildCase(level, st, sus, ci, shuffle(set));
    }
  }
  if (st.k > 2) return genCase(level, { ...st, k: st.k - 1 });   // very rare: fall back to one fewer clue
  if (st.n > 3) return genCase(level, { ...st, n: st.n - 1 });
  throw new Error('could not generate case for level ' + level);
}

function buildCase(level, st, suspects, culprit, clues) {
  const crime = st.shadow ? SHADOW_CRIMES[(level / 5 - 1) % SHADOW_CRIMES.length] : CRIMES[(level - 1 + save.crimeShift) % CRIMES.length];
  const scene = SCENES[(level - 1) % SCENES.length];
  const objs = shuffle(scene.objs.map(([e, n, x, y, s, place]) => ({ kind: 'obj', e, n, x, y, s, place })));
  const witPos = shuffle(scene.wit);
  let pool = shuffle(WITNESSES);
  const witAt = ([x, y, t]) => {   // flyers can go anywhere; walkers only on the floor
    const w = pool.find(w => t === 'f' || w.fly); pool = pool.filter(q => q !== w);
    return { kind: 'wit', ...w, x, y, s: 7, place: t === 'f' ? 'f' : 'a' };
  };
  const spots = [];
  let oi = 0, wi = 0;
  clues.forEach((c, idx) => {
    if (c.type === 'fur' || c.type === 'scarf') spots.push({ ...objs[oi++], clue: idx });
    else spots.push({ ...witAt(witPos[wi++]), clue: idx });
  });
  while (oi < objs.length) { const d = pick(DECOYS); spots.push({ ...objs[oi++], clue: null, decoy: d }); }
  if (st.decoyWitness && wi < witPos.length)
    spots.push({ ...witAt(witPos[wi]), clue: null, decoy: ['💤', 'Zzz... I was taking a nap. I did not see anything!'] });
  return { level, crime, scene, suspects, culprit, clues, spots, shadow: !!st.shadow };
}

// ================= TEXT =================
function clueText(c, spot) {
  if (c.type === 'fur') return `<b>${cap(c.val)} fur</b> on the ${spot.n}!`;
  if (c.type === 'scarf') return `A <b>${c.val} ${SCARF_MARK[c.val]} scarf</b> thread on the ${spot.n}! <small>(${SCARF_PATTERN[c.val]})</small>`;
  const w = `${spot.name}: "${spot.hi} I saw them run past! `;
  if (c.type === 'hat') return w + (c.val === 'none' ? 'They had <b>NO hat</b>!"' : `They wore <b>${hatOf(c.val).name}</b>!"`);
  return w + (c.val ? 'They wore <b>glasses</b>!"' : 'They had <b>NO glasses</b>!"');
}
function clueShort(c) {
  if (c.type === 'fur') return c.val + ' fur';
  if (c.type === 'scarf') return c.val + ' ' + SCARF_MARK[c.val] + ' scarf';
  if (c.type === 'hat') return c.val === 'none' ? 'no hat' : hatOf(c.val).short;
  return c.val ? 'glasses' : 'no glasses';
}
function clueIcon(c, big) {
  const cls = 'ic' + (big ? ' big' : '');
  if (c.type === 'fur') return `<span class="${cls}"><span class="fluff" style="--c:${FUR[c.val]}"></span></span>`;
  if (c.type === 'scarf') return `<span class="${cls}"><svg class="thread" viewBox="0 0 40 40"><path d="M4 30 C12 4, 18 40, 26 12 S 34 22, 37 6" stroke="${SCARVES[c.val]}" stroke-width="5" fill="none" stroke-linecap="round"/></svg><span class="mark" style="color:${SCARVES[c.val]}">${SCARF_MARK[c.val]}</span></span>`;
  if (c.type === 'hat') return c.val === 'none' ? `<span class="${cls}">🎩<span class="no">🚫</span></span>` : `<span class="${cls}">${hatOf(c.val).e}</span>`;
  return c.val ? `<span class="${cls}">👓</span>` : `<span class="${cls}">👓<span class="no">🚫</span></span>`;
}
function why(s, c) { // why suspect s does NOT match clue c
  const nm = s.name;
  if (c.type === 'fur') return `${nm} has ${s.a.fur} fur, not ${c.val}!`;
  if (c.type === 'scarf') return `${nm} has a ${s.scarf} ${SCARF_MARK[s.scarf]} scarf, not ${c.val} ${SCARF_MARK[c.val]}!`;
  if (c.type === 'hat') {
    if (c.val === 'none') return `${nm} is wearing ${hatOf(s.hat).name}, but the sneaky one had no hat!`;
    if (s.hat === 'none') return `${nm} has no hat, but the sneaky one wore ${hatOf(c.val).name}!`;
    return `${nm} has ${hatOf(s.hat).name}, not ${hatOf(c.val).name}!`;
  }
  return c.val ? `${nm} has no glasses!` : `${nm} wears glasses, but the sneaky one did not!`;
}
function figHTML(s) {
  return `<div class="fig"${s.a.gy ? ` style="--gy:${s.a.gy}"` : ''}><span class="ani">${s.a.e}</span>` +
    (s.hat !== 'none' ? `<span class="hat">${hatOf(s.hat).e}</span>` : '') +
    (s.glasses ? '<span class="gl">👓</span>' : '') +
    `<span class="scarf" style="--c:${SCARVES[s.scarf]}" data-m="${SCARF_MARK[s.scarf].repeat(4)}"></span></div>`;
}

// ================= SOUND + SPEECH =================
let actx = null;
function tone(f, d = 0.15, type = 'sine', when = 0, vol = 0.15) {
  if (!save.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* no audio */ }
}
const sfx = {
  tap: () => tone(520, 0.08, 'triangle'),
  clue: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.09)),
  nope: () => tone(330, 0.12, 'triangle'),
  wrong: () => { tone(300, 0.2, 'sawtooth', 0, 0.06); tone(220, 0.3, 'sawtooth', 0.18, 0.06); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', i * 0.12)),
  cross: () => tone(250, 0.07, 'square', 0, 0.05),
};
// read-aloud: OFF unless the 🗣️ button is turned on (for kids who are still learning to read)
function say(html) {
  if (!save.voice || !window.speechSynthesis || /^#(qa|shot)/.test(location.hash)) return;
  try {
    const text = html.replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\p{Extended_Pictographic}\uFE0F\u200D♥★♣●]/gu, '').trim();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.92; u.pitch = 1.15;
    const v = speechSynthesis.getVoices().find(v => /en[-_](US|GB|AU)/.test(v.lang) && /Samantha|Karen|Google|Female/i.test(v.name));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { /* no speech */ }
}

// ================= STATE =================
let save = { level: 1, findLevel: 1, solved: 0, stars: 0, sound: true, voice: false, crimeShift: rnd(CRIMES.length), stickers: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) { /* fresh */ }
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };

let C = null;      // current case
const R = { found: new Set(), crossed: new Set(), wrong: 0, onPopClose: null };   // crossed = said "Not me!" (shown faded)

// ================= SCREENS =================
function show(id, label) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
  $('#home').style.visibility = id === 's-title' ? 'hidden' : 'visible';
  $('#case-no').textContent = id === 's-title' ? '' : label || `Case #${save.level}`;
  if (id === 's-play') requestAnimationFrame(sizeSuspects);
}

function showTitle() {
  const r = rankFor(save.solved);
  $('#rank').textContent = `${r[2]} ${r[1]} · ⭐ ${save.stars}`;
  $('#play').innerHTML = `🕵️ Mysteries<small>${save.solved ? 'Case #' + save.level : 'Solve a case!'}</small>`;
  $('#find').innerHTML = `🔎 Find It!<small>${save.findLevel > 1 ? 'Level ' + save.findLevel : 'Spot the sneaky one!'}</small>`;
  $('#reset').hidden = !save.solved && save.findLevel <= 1;
  $('#book').innerHTML = `📖 Sticker Book <small>${new Set(save.stickers.map(x => x.k)).size} of 10 caught</small>`;
  show('s-title');
}

function showBook() {
  const byKind = {};
  for (const st of save.stickers) (byKind[st.k] = byKind[st.k] || []).push(st);
  const caught = Object.keys(byKind).length;
  $('#book-count').textContent = caught === ANIMALS.length ? `You caught all ${ANIMALS.length} sneaky animals! 🏆 Super Sticker Collector!` : `You caught ${caught} of ${ANIMALS.length} sneaky animals`;
  $('#book-grid').innerHTML = ANIMALS.map(a => {
    const list = byKind[a.kind];
    if (!list) return `<div class="sticker locked"><div class="fig"><span class="ani">${a.e}</span></div><div class="st-name">???</div></div>`;
    const last = list[list.length - 1], best = Math.max(...list.map(x => x.s));
    const gold = list.some(x => x.g);
    return `<button class="sticker${gold ? ' gold' : ''}" data-k="${a.kind}">${gold ? '<span class="shadow-badge" title="Caught as the Sneaky Shadow">🦹</span>' : ''}${figHTML({ a, hat: last.hat, glasses: last.glasses, scarf: last.scarf })}<div class="st-name">${last.n}</div><div class="st-stars">${'⭐'.repeat(best)}</div>` + (list.length > 1 ? `<div class="st-count">×${list.length}</div>` : '') + '</button>';
  }).join('');
  const shadows = save.stickers.filter(x => x.g).length;
  $('#book-count').textContent += shadows ? ` · 🦹 ${shadows} Shadow case${shadows > 1 ? 's' : ''} solved` : '';
  $('#book-recent').innerHTML = save.stickers.length ? save.stickers.slice(-12).reverse().map(st => `<span class="crime" title="${st.t}">${st.c} <small>${st.n.split(' ')[0]}</small></span>`).join('') : '<span class="empty">Solve a mystery to get your first sticker!</span>';
  document.querySelectorAll('#book-grid button.sticker').forEach(b => b.onclick = () => {
    const list = byKind[b.dataset.k], last = list[list.length - 1];
    popup(figHTML({ a: ANIMALS.find(a => a.kind === last.k), hat: last.hat, glasses: last.glasses, scarf: last.scarf }), `<b>${last.n}</b> was caught ${list.length === 1 ? 'once' : list.length + ' times'}!<br>` + list.slice(-6).map(x => `${x.c} ${x.t}`).join('<br>'), null);
  });
  show('s-book', '📖 Sticker Book');
}

function startCase() {
  if (window.Music) Music.play('myst');
  C = genCase(save.level);
  R.found = new Set(); R.crossed = new Set(); R.wrong = 0;
  $('#i-title').textContent = (C.shadow ? '🦹 ' : '') + C.crime.title;
  $('#s-intro').classList.toggle('shadow', C.shadow);
  $('#i-item').textContent = C.crime.e;
  $('#i-text').textContent = C.crime.text + (C.shadow ? ' It is a tricky Shadow case — 5 suspects! Who is behind the mask?' : ' Can you find out who did it?');
  $('#i-sus').innerHTML = C.suspects.map(s => `<div class="sus">${figHTML(s)}<div class="nm">${s.name}</div></div>`).join('');
  show('s-intro');
  say(C.crime.text + ' Can you find out who did it?');
}

function startPlay() {
  renderScene(); renderClues(); renderSuspects(); $('#s-play').classList.remove('ready');
  show('s-play');
  pipSay(`Tap things ${C.scene.where || 'in the ' + C.scene.name.toLowerCase()} to find ${C.clues.length} clues! 🔍`);
}

function pipSay(html, speak = true) { $('#pip-say').innerHTML = html; if (speak) say(html); }

// ---------- 2.5D helpers ----------
// a ground plane tilted away from the viewer, so its pattern shrinks toward the horizon
const GROUND_PATTERNS = {
  grass: 'radial-gradient(ellipse, #0000000e 25%, transparent 29%) 0 0 / 1.3cqw 1.3cqw, radial-gradient(ellipse, #ffffff1c 25%, transparent 29%) .65cqw .65cqw / 1.3cqw 1.3cqw',
  sand: 'radial-gradient(circle, #a0783c30 22%, transparent 26%) 0 0 / 1.8cqw 1.8cqw',
  tiles: 'repeating-linear-gradient(90deg, transparent 0 4.7cqw, #0000001c 4.7cqw 5cqw), repeating-linear-gradient(transparent 0 4.7cqw, #0000001c 4.7cqw 5cqw)',
  boards: 'repeating-linear-gradient(90deg, transparent 0 6.6cqw, #0000002a 6.6cqw 7cqw), repeating-linear-gradient(transparent 0 19.6cqw, #0000001a 19.6cqw 20cqw)',
};
function perspGround(top, kind) {
  return `<span class="pg" style="top:${top}%"><i style="background:${GROUND_PATTERNS[kind]}"></i></span>`;
}
// far layers drift a little as the picture is moved/zoomed, or the mouse/tablet tilts
const TILT = { x: 0, y: 0 };
function parallax() {
  const v = $('#f-view'); if (!v) return;
  document.querySelectorAll('#f-world .par').forEach(el => {
    const k = +el.dataset.k;
    el.style.translate = `${v.scrollLeft * k - TILT.x * k * 3}px ${-TILT.y * k * 1.5}px`;
  });
}
function setTilt(x, y) { TILT.x = Math.max(-1, Math.min(1, x)) * 10; TILT.y = Math.max(-1, Math.min(1, y)) * 10; parallax(); }
function askTilt() {   // iPhone/iPad ask permission for motion; others just work
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* no tilt */ }
}
addEventListener('deviceorientation', e => { if (e.gamma != null && !$('#s-find').hidden) setTilt(e.gamma / 25, ((e.beta || 45) - 45) / 25); });

function roomBackground(sc) {
  const [t1, t2] = sc.top.split(','), [b1, b2] = sc.bot.split(','), fl = sc.fl, L = [];
  if (sc.sea) L.push(`linear-gradient(transparent ${sc.sea[0]}%, #63caf6 ${sc.sea[0]}%, #2ba6df ${sc.sea[1] - 1}%, #fffb ${sc.sea[1] - 1}% ${sc.sea[1]}%, transparent ${sc.sea[1]}%)`);
  L.push(`linear-gradient(${t1}, ${t2} ${fl}%, ${b1} ${fl}%, ${b2})`);
  return L.join(', ');
}
const WALLPAPER = {
  stripes: 'repeating-linear-gradient(90deg, #ffffff38 0 3%, transparent 3% 6%)',
  dots: 'radial-gradient(circle, #ffffff80 18%, transparent 20%) 0 0 / 4.5cqw 4.5cqw',
  tiles: 'linear-gradient(transparent 45%, #ffffff50 45%), repeating-linear-gradient(90deg, transparent 0 4.6%, #0000000d 4.6% 5%)',
};
function roomLayers(sc) {
  const fl = sc.fl, out = [];
  if (sc.paper) out.push(`<span class="layer" style="top:0;height:${fl}%;background:${WALLPAPER[sc.paper]}"></span>`);
  if (sc.out) out.push(perspGround(sc.sea ? sc.sea[1] : fl, sc.sea ? 'sand' : 'grass'), `<span class="layer" style="top:${fl - 0.5}%;height:1%;background:#ffffff60"></span>`);
  else out.push(perspGround(fl, 'boards'), `<span class="layer" style="top:${fl - 1.6}%;height:1.6%;background:#0000002a"></span>`);
  out.push('<span class="layer light"></span>');
  return out.join('');
}

function renderScene() {
  const sc = $('#scene'), room = C.scene;
  sc.style.background = roomBackground(room);
  sc.innerHTML = roomLayers(room);
  if (room.out) for (let i = 0; i < 3; i++) {
    const c = document.createElement('span'); c.className = 'cloud';
    c.textContent = '☁️'; c.style.cssText = `left:${10 + i * 32 + rnd(10)}%;top:${4 + rnd(10)}%;font-size:${8 + rnd(4)}cqw;animation-delay:-${rnd(40)}s`;
    sc.appendChild(c);
  }
  (room.shelves || []).forEach(([x0, x1, y]) => {
    const d = document.createElement('span'); d.className = 'shelf';
    d.style.cssText = `left:${x0}%;width:${x1 - x0}%;top:${y}%`;
    sc.appendChild(d);
  });
  C.spots.forEach((sp, i) => {
    if (sp.place === 'f' || sp.place === 's') {   // a soft shadow where it stands
      const sh = document.createElement('span'); sh.className = 'shadow';
      sh.style.cssText = `left:${sp.x}%;top:${sp.y}%;width:${sp.s * 0.85}cqw`;
      sc.appendChild(sh);
    }
    const b = document.createElement('button');
    b.className = 'spot' + (sp.kind === 'wit' ? ' wit' : '') + (sp.place === 'a' ? ' fly' : '') + (R.found.has(i) ? ' done' : '');
    b.style.cssText = `left:${sp.x}%;top:${sp.y}%;--s:${sp.s}`;
    b.textContent = sp.e; b.dataset.i = i;
    b.setAttribute('aria-label', sp.kind === 'wit' ? sp.name : sp.n);
    b.onclick = () => tapSpot(i);
    sc.appendChild(b);
  });
}

function renderClues() {
  $('#clues').innerHTML = C.clues.map((c, i) => {
    const sp = C.spots.find(s => s.clue === i);
    return R.found.has(C.spots.indexOf(sp)) ? `<div class="clue" data-c="${i}">${clueIcon(c)}${clueShort(c)}</div>` : '<div class="clue empty">?</div>';
  }).join('');
}

function renderSuspects() {
  const box = $('#suspects');
  box.innerHTML = '';
  C.suspects.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'sus' + (R.crossed.has(i) ? ' out' : '');
    b.innerHTML = `${figHTML(s)}<div class="nm">${s.name}</div>`;
    b.dataset.i = i;
    b.onclick = () => tapSuspect(i);
    box.appendChild(b);
  });
  sizeSuspects();
}

function sizeSuspects() {
  const box = $('#suspects'); if (!box || !C) return;
  const w = box.clientWidth || innerWidth, n = C.suspects.length;
  const fs = Math.max(30, Math.min(70, ((w - (n - 1) * 8) / n - 12) / 1.4, innerHeight * 0.085));
  box.style.setProperty('--fs', fs + 'px');
}

function foundClues() { return C.clues.map((c, i) => i).filter(i => R.found.has(C.spots.findIndex(s => s.clue === i))); }
function allFound() { return foundClues().length === C.clues.length; }

function tapSpot(i) {
  const sp = C.spots[i];
  const first = !R.found.has(i);
  R.found.add(i);
  const btn = $(`#scene .spot[data-i="${i}"]`);
  if (btn) btn.classList.add('done');
  if (sp.clue != null) {
    const c = C.clues[sp.clue];
    first ? sfx.clue() : sfx.tap();
    popup(`${sp.kind === 'wit' ? `<span>${sp.e}</span>` : ''}${clueIcon(c, true)}`, (first ? '🔍 A clue! ' : '') + clueText(c, sp), () => {
      renderClues();
      const card = $(`#clues .clue[data-c="${sp.clue}"]`); if (first && card) card.classList.add('new');
      afterClue();
    });
  } else {
    sfx.nope();
    popup(`<span>${sp.kind === 'wit' ? sp.e : sp.decoy[0]}</span>`, sp.kind === 'wit' ? `${sp.name}: "${sp.decoy[1]}"` : sp.decoy[1], () => afterClue(true));
  }
}

function afterClue(decoy) {
  const n = foundClues().length, k = C.clues.length;
  $('#s-play').classList.toggle('ready', allFound());
  if (allFound()) pipSay('You found ALL the clues! 🎉 Look at your clues 📒. Who matches them all? Tap who did it! 👉');
  else if (n === 0) pipSay(decoy ? 'Keep looking! Tap other things. 🔍' : '');
  else pipSay(`${n} of ${k} clues found! Keep looking! 🔍`);
}

// tapping a suspect = "you did it!" (only once all the clues are found)
function tapSuspect(i) {
  if (!allFound()) {
    sfx.nope();
    const left = C.clues.length - foundClues().length;
    return pipSay(`Find all the clues first! ${left} more to go. 🔍`);
  }
  if (R.crossed.has(i)) { sfx.nope(); return pipSay(`${C.suspects[i].name.split(' ')[0]} already said "Not me!" Try someone else. 🤔`); }
  accuse(i);
}

function accuse(i) {
  const s = C.suspects[i];
  if (i === C.culprit) return win();
  R.wrong++; sfx.wrong();
  const ci = C.clues.findIndex(c => !matches(s, c));
  R.crossed.add(i); renderSuspects();
  popup(figHTML(s), `"Not me!" says <b>${s.name}</b>. ${why(s, C.clues[ci])}`, () => pipSay('Look at your clues 📒 again. Who matches them all? 👉'));
}

function hint() {
  sfx.tap();
  if (!allFound()) {
    const unfound = C.spots.map((s, i) => i).filter(i => C.spots[i].clue != null && !R.found.has(i));
    const i = pick(unfound), b = $(`#scene .spot[data-i="${i}"]`);
    if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
    const sp = C.spots[i];
    return pipSay(`Try tapping the ${sp.kind === 'wit' ? sp.name.split(' ').pop().toLowerCase() : sp.n}! 👀`);
  }
  const s = C.suspects.find((s, i) => i !== C.culprit && !R.crossed.has(i));
  if (s) {
    const i = C.suspects.indexOf(s), ci = C.clues.findIndex(c => !matches(s, c));
    R.crossed.add(i); renderSuspects();
    return pipSay(`Look! ${why(s, C.clues[ci])} So it was not ${s.name.split(' ')[0]}.`);
  }
  pipSay(`Only ${C.suspects[C.culprit].name} matches all the clues! Tap them! 👉`);
}

function win() {
  const s = C.suspects[C.culprit];
  const stars = Math.max(1, 3 - R.wrong);
  save.solved++; save.stars += stars; save.level++;
  const before = rankFor(save.solved - 1), now = rankFor(save.solved);
  store();
  if (save.sound && window.Music) Music.jingle(); else sfx.win();
  confetti(C.crime.e);
  const had = save.stickers.filter(x => x.k === s.a.kind).length;
  save.stickers.push({ k: s.a.kind, n: s.name, hat: s.hat, glasses: s.glasses, scarf: s.scarf, c: C.crime.e, t: C.crime.title, s: stars, g: C.shadow || undefined });
  if (save.stickers.length > 300) save.stickers.splice(0, save.stickers.length - 300);
  store();
  const caughtN = new Set(save.stickers.map(x => x.k)).size;
  $('#w-fig').innerHTML = `<div class="win-sticker${had ? '' : ' new'}">${figHTML(s)}${had ? '' : '<span class="new-badge">NEW!</span>'}</div>` + `<span class="item">${C.crime.e}</span>`;
  $('#w-text').innerHTML = (C.shadow ? `🦹 The Sneaky Shadow was <b>${s.name}</b> all along!` : `It was <b>${s.name}</b>!`) + `<br>"${C.crime.sorry}"`;
  $('#w-stars').innerHTML = [0, 1, 2].map(j => `<span class="${j < stars ? '' : 'off'}">⭐</span>`).join('');
  const nextR = RANKS.find(r => r[0] > save.solved);
  $('#w-rank').innerHTML = now !== before ? `🎖️ New rank: <b>${now[2]} ${now[1]}</b>!` :
    `${now[2]} ${now[1]}` + (nextR ? ` · ${nextR[0] - save.solved} more to ${nextR[2]} ${nextR[1]}` : '');
  $('#w-rank').innerHTML += `<br>📖 ${had ? `Sticker added! (${s.a.kind} ×${had + 1})` : `<b>New sticker!</b> ${s.name.split(' ')[0]} is in your sticker book (${caughtN} of 10).`}`;
  show('s-win');
  say(`You did it! It was ${s.name}! ${s.name.split(' ')[0]} says: ${C.crime.sorry}` + (now !== before ? ` You are now a ${now[1]}!` : ''));
}

function popup(iconHTML, textHTML, onClose, okLabel = 'OK!') {
  $('#pop-ok').textContent = okLabel;
  $('#pop-icon').innerHTML = iconHTML;
  $('#pop-text').innerHTML = textHTML;
  $('#pop').hidden = false;
  R.onPopClose = onClose;
  say(textHTML);
}
function closePop() {
  $('#pop').hidden = true;
  const f = R.onPopClose; R.onPopClose = null;
  if (f) f();
}

function confetti(extra) {
  const box = $('#confetti');
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.textContent = pick(['⭐', '🎉', '✨', '🎈', extra || C.crime.e]);
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDuration = 1.8 + Math.random() * 1.8 + 's';
    s.style.animationDelay = Math.random() * 0.6 + 's';
    box.appendChild(s);
    setTimeout(() => s.remove(), 4500);
  }
}

// ================= FIND IT! (seek-and-find mode) =================
const ITEMS = [['🔑', 'key'], ['🍎', 'apple'], ['🧦', 'sock'], ['⚽', 'ball'], ['🍩', 'donut'], ['🔔', 'bell'],
  ['⭐', 'star'], ['🦴', 'bone'], ['🎀', 'bow'], ['🧩', 'puzzle piece'], ['🖍️', 'crayon'], ['🍭', 'lollipop'], ['🪙', 'coin'], ['🧤', 'glove'], ['🪁', 'kite']];
const SHIRTS = { blue: '#2f80ed', green: '#27ae60', purple: '#8e44ad', orange: '#f2994a', yellow: '#f2c94c', pink: '#ff7eb6' };
const PATTERNS = ['plain', 'striped', 'spotty'];
const PANTS = ['#2c3e50', '#6d4c41', '#7f8c8d', '#3949ab', '#455a64'];
const HELD = ['🍦', '🎈', '🛍️', '📷', '🌭'];
const WORLD_AR = 5 / 3;              // default world width / height (matched to the screen in startFind)
const FIG = 2.5;                     // a character's head size, % of world width (at depth 1); body is ~2.2x that tall
const F = { L: null, found: new Set(), hints: 0, zoom: 1, drag: null };

// sky/ground split at `hz` (% of height). People stand between `minY` and 98.
const FIND_SCENES = [
  { name: 'Park', hz: 30, sky: '#bfe8ff, #e9f8ff', ground: '#9bd86f, #6fbf4b', path: '#ead9a6',
    back: ['🌳', '🌲', '🌳', '🌳', '🌲'], backS: 6, props: [['🌳', 2.3], ['🌳', 2.3], ['⛲', 1.9], ['🌷', 0.6], ['🪨', 0.7], ['🌼', 0.5], ['🛝', 1.7], ['🌳', 2.3]], tuft: '🌱' },
  { name: 'Beach', hz: 24, sky: '#9fdcff, #d7f1ff', ground: '#f7e2a6, #efd08a', sea: [24, 42],
    boats: ['⛵', '🛥️', '⛵'], props: [['⛱️', 2], ['⛱️', 2], ['🏰', 1.1], ['🪣', 0.6], ['🐚', 0.45], ['🌴', 2.6], ['🌴', 2.6], ['🦀', 0.5]] },
  { name: 'Town Square', hz: 36, sky: '#c9ecff, #eef9ff', ground: '#ddd5c7, #cfc5b3', tiles: true,
    back: ['🏠', '🏪', '🏡', '🏫', '🏦', '🏨', '⛪', '🏬'], backS: 9, props: [['🌳', 2.2], ['⛲', 1.9], ['🚲', 1], ['🪴', 0.8], ['🛒', 0.9], ['🌳', 2.2], ['🪴', 0.8]] },
  { name: 'Funfair', hz: 34, sky: '#ffd9b0, #fff1dc', ground: '#b9e07a, #92c95a', path: '#f1dfb8',
    back: ['🎡', '🎪', '🎢', '🎠', '🎪'], backS: 12, props: [['🎪', 2.4], ['🎠', 2], ['🍿', 0.6], ['🎯', 0.8], ['🧸', 0.7], ['🎪', 2.4]], tuft: '🌱' },
  { name: 'Farm', hz: 32, sky: '#c6ecff, #effaff', ground: '#c8df7a, #a2c95a', path: '#d9c08a',
    back: ['🌲', '🏡', '🌳', '🌲', '🌾', '🌳'], backS: 7, props: [['🐄', 1.5], ['🐑', 1], ['🐖', 1], ['🐓', 0.6], ['🚜', 1.8], ['🌻', 0.8], ['🌾', 0.8], ['🐑', 1]], tuft: '🌾' },
  { name: 'Snow Day', hz: 32, sky: '#dbe9f7, #f4f8fc', ground: '#ffffff, #e8f0f8', path: '#dfe8f2',
    back: ['🌲', '🌲', '🏔️', '🌲', '🏠', '🌲'], backS: 8, props: [['⛄', 1.3], ['🌲', 2.4], ['🛷', 0.9], ['⛄', 1.3], ['🌲', 2.4]], tuft: '❄️' },
];

function findSettings(level) {
  return {
    n: Math.min(24 + 8 * (level - 1), 110),                 // characters in the crowd
    items: Math.min(2 + Math.floor((level - 1) / 2), 5),    // little things to find
    near: Math.min(0.3 + 0.06 * (level - 1), 0.75),         // share of look-alikes (one thing different)
    props: Math.min(4 + Math.floor(level / 2), 10),         // trees, stalls... (people can stand behind them)
    itemSize: Math.max(1.9 - 0.08 * (level - 1), 1.3),      // % of world width
  };
}
const LOOK_KEYS = ['a', 'hat', 'glasses', 'shirt', 'pat'];
const sameLook = (a, b) => LOOK_KEYS.every(k => a[k] === b[k]);
const randomLook = () => ({ a: pick(ANIMALS), hat: pick(HATS).id, glasses: Math.random() < 0.5, shirt: pick(Object.keys(SHIRTS)), pat: pick(PATTERNS) });
function nearLook(t) { // copy of t with exactly one thing different
  const o = Object.fromEntries(LOOK_KEYS.map(k => [k, t[k]])), k = pick(LOOK_KEYS);   // only the look, not the name/target flag
  if (k === 'a') o.a = pick(ANIMALS.filter(a => a !== t.a));
  if (k === 'hat') o.hat = pick(HATS.filter(h => h.id !== t.hat)).id;
  if (k === 'glasses') o.glasses = !t.glasses;
  if (k === 'shirt') o.shirt = pick(Object.keys(SHIRTS).filter(c => c !== t.shirt));
  if (k === 'pat') o.pat = pick(PATTERNS.filter(c => c !== t.pat));
  return o;
}
function dressUp(p) { // things that are NOT clues: trousers, pose, something in hand
  p.pants = pick(PANTS);
  p.pose = Math.random() < 0.18 ? 'wave' : Math.random() < 0.5 ? 'walk' : 'stand';
  p.flip = Math.random() < 0.5;
  p.held = p.pose !== 'wave' && Math.random() < 0.22 ? pick(HELD) : null;
  return p;
}

function genFind(level, ar = WORLD_AR) {
  const st = findSettings(level), scene = FIND_SCENES[(level - 1) % FIND_SCENES.length];
  const minY = (scene.sea ? scene.sea[1] : scene.hz) + 9;        // feet must be well below the horizon
  const depth = y => 0.7 + 0.55 * (y - minY) / (98 - minY);     // lower = closer = bigger
  const em = y => FIG * depth(y);                               // head size at y, in % of width
  const yW = dy => dy / ar;                                     // a y-distance (in % of height) as % of width
  // does `f` (something at f.y with height fh, width fw, in % of width) cover the head/centre of `b`?
  const covers = (f, fw, fh, b, bTop, bBot) => f.y > b.y - 0.5 && Math.abs(f.x - b.x) < fw / 2 + em(b.y) * 0.45 &&
    yW(f.y - b.y) < fh - bBot && yW(f.y - b.y) > -bTop;
  const rand = (y0 = minY, y1 = 97) => ({ x: 3 + Math.random() * 94, y: y0 + Math.random() * (y1 - y0) });

  // 1. big props (trees, stalls...)
  const props = [];
  for (let i = 0; i < st.props * 30 && props.length < st.props; i++) {
    const [e, k] = scene.props[props.length % scene.props.length];
    const p = { ...rand(minY + 3, 97), e, k };
    const w = k * 1.5 * em(p.y);
    if (props.every(q => Math.abs(q.x - p.x) > (w + q.k * 1.5 * em(q.y)) / 2 * 0.8 || Math.abs(yW(q.y - p.y)) > 4)) props.push(p);
  }
  const propW = p => p.k * 1.7 * em(p.y), propH = p => p.k * 1.6 * em(p.y);
  const propHides = (b, top, bot) => props.some(p => covers(p, propW(p), propH(p), b, top, bot));
  // 2. the target, with its head clear of props
  const target = dressUp(randomLook()); target.name = pick(target.a.names) + ' ' + target.a.kind; target.target = true;
  let tp; for (let i = 0; i < 3000; i++) { tp = rand(minY + 2, 95); if (!propHides(tp, em(tp.y) * 2.3, em(tp.y) * 1.2)) break; }
  Object.assign(target, tp);
  // 3. the little items, not behind props
  const items = [];
  for (const [e, n] of shuffle(ITEMS).slice(0, st.items)) {
    let p; for (let i = 0; i < 3000; i++) {
      p = rand(minY, 97);
      const s = st.itemSize * depth(p.y);
      if (!propHides(p, s, 0) && Math.hypot(p.x - target.x, yW(p.y - target.y)) > 6 && items.every(q => Math.hypot(p.x - q.x, yW(p.y - q.y)) > 8)) break;
    }
    items.push({ e, n, s: st.itemSize * depth(p.y), ...p });
  }
  // 4. the crowd — nobody's head in front of the target's head, nobody covering an item
  const people = [target];
  for (let i = 0; i < st.n * 40 && people.length < st.n; i++) {
    const p = rand();
    const e = em(p.y);
    if (covers(p, e * 1.3, e * 2.6, target, em(target.y) * 2.3, em(target.y) * 1.25)) continue;   // 2.6 = head + hat
    if (items.some(it => covers(p, e * 1.3, e * 2.6, it, it.s, 0) || Math.hypot(p.x - it.x, yW(p.y - it.y)) < it.s * 0.9)) continue;
    if (people.some(q => Math.abs(q.x - p.x) < e * 0.75 && Math.abs(yW(q.y - p.y)) < e * 0.5)) continue;   // not standing inside each other
    let look; do { look = Math.random() < st.near ? nearLook(target) : randomLook(); } while (sameLook(look, target));
    people.push(dressUp({ ...look, ...p }));
  }
  return { level, ar, scene, minY, target, people, props, items, st, em, depth };
}

function shirtName(t) { return `${t.pat === 'plain' ? '' : t.pat + ' '}${t.shirt} shirt`; }
function describe(t) {
  const first = t.name.split(' ')[0];
  return `${first} is a ${t.a.kind.toLowerCase()} with ${t.hat === 'none' ? 'no hat' : hatOf(t.hat).name}, ${t.glasses ? 'glasses' : 'no glasses'} and a ${shirtName(t)}.`;
}
function notThem(p, t) {
  const first = t.name.split(' ')[0];
  if (p.a !== t.a) return `That's a ${p.a.kind.toLowerCase()}! ${first} is a ${t.a.kind.toLowerCase()}.`;
  if (p.hat !== t.hat) return t.hat === 'none' ? `That one has a hat! ${first} has no hat.` : `Look at the hat! ${first} has ${hatOf(t.hat).name}.`;
  if (p.glasses !== t.glasses) return t.glasses ? `No glasses! ${first} wears glasses.` : `That one has glasses! ${first} has no glasses.`;
  if (p.shirt !== t.shirt) return `Look at the shirt color! ${first} has a ${t.shirt} shirt.`;
  return `Look at the shirt! ${first}'s shirt is ${t.pat === 'plain' ? 'plain, with no stripes or spots' : t.pat}.`;
}

// a whole character, drawn with CSS. 1em = head size; feet at the bottom.
function personHTML(p, style = '') {
  const sh = SHIRTS[p.shirt];
  const body = p.pat === 'striped' ? `repeating-linear-gradient(${sh} 0 .09em, #0003 .09em .18em), ${sh}`
    : p.pat === 'spotty' ? `radial-gradient(circle, #fffc .045em, transparent .055em) 0 0 / .17em .17em, ${sh}` : sh;
  const fur = FUR[p.a.fur];
  return `<div class="cp ${p.pose}${p.flip ? ' flip' : ''}" style="--sh:${sh};--pa:${p.pants || '#2c3e50'};--fur:${fur};--d:-${(Math.random() * 2).toFixed(2)}s;${style}">` +
    `<i class="sh"></i><i class="lg l"></i><i class="lg r"></i><i class="ar l"></i><i class="ar r">${p.held ? `<b class="held">${p.held}</b>` : ''}</i>` +
    `<i class="bd" style="background:${body}"></i><span class="hd">${p.a.e}</span>` +
    (p.hat !== 'none' ? `<span class="ht">${hatOf(p.hat).e}</span>` : '') +
    (p.glasses ? `<span class="gs${p.a.gy ? ' low' : ''}">👓</span>` : '') + '</div>';
}

function sceneBackground(L) {
  const sc = L.scene, hz = sc.hz, [s1, s2] = sc.sky.split(','), [g1, g2] = sc.ground.split(',');
  const layers = [`linear-gradient(${s1}, ${s2} ${hz}%, transparent ${hz}%)`];   // sky on top of everything
  if (sc.sea) layers.push(`linear-gradient(transparent ${sc.sea[0]}%, #5ec8f5 ${sc.sea[0]}%, #2aa7e0 ${sc.sea[1] - 1}%, #fff9 ${sc.sea[1] - 1}%, #fff9 ${sc.sea[1]}%, transparent ${sc.sea[1]}%)`);
  layers.push(`linear-gradient(${g1} ${hz}%, ${g2})`);
  return layers.join(', ');
}

function startFind() {
  if (window.Music) Music.play('find');
  show('s-find', `Find It! #${save.findLevel}`);
  const v = $('#f-view');
  const ar = Math.min(1.9, Math.max(0.75, (v.clientWidth || 4) / (v.clientHeight || 3)));
  F.L = genFind(save.findLevel, ar); F.found = new Set(); F.hints = 0;
  const L = F.L, sc = L.scene, w = $('#f-world'), html = [];
  w.style.background = sceneBackground(L);
  if (sc.path) html.push(`<svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${30 + rnd(30)} 101 C ${20 + rnd(60)} 80, ${20 + rnd(60)} ${sc.hz + 25}, ${35 + rnd(30)} ${sc.hz}" stroke="${sc.path}" stroke-width="9" fill="none" stroke-linecap="round"/></svg>`);
  // back row along the horizon: two loose rows so it doesn't look like a fence
  const back = [], sky = [];
  if (sc.back) for (const row of [0, 1]) {
    for (let x = -30 + row * sc.backS * 0.45; x < 130; x += sc.backS * (0.95 + Math.random() * 0.5)) {
      const s = sc.backS * (0.75 + Math.random() * 0.45) * (row ? 0.8 : 1);
      back.push(`<span class="bk" style="left:${x}%;top:${sc.hz + 1.5 - row * 1.2}%;font-size:${s}cqw;z-index:${2 - row}">${pick(sc.back)}</span>`);
    }
  }
  if (sc.boats) sc.boats.forEach((e, i) => back.push(`<span class="bk" style="left:${12 + i * 33 + rnd(12)}%;top:${sc.sea[0] + 6 + rnd(10)}%;font-size:${4 + rnd(3)}cqw">${e}</span>`));
  if (sc.tuft) for (let i = 0; i < 40; i++) {
    const x = Math.random() * 100, y = L.minY - 6 + Math.random() * (104 - L.minY);
    html.push(`<span class="tuft" style="left:${x}%;top:${y}%;font-size:${1.1 * L.depth(y)}cqw">${sc.tuft}</span>`);
  }
  html.push(perspGround(sc.sea ? sc.sea[1] : sc.hz, sc.tiles ? 'tiles' : sc.sea ? 'sand' : 'grass'));
  html.push(`<span class="haze" style="top:${sc.hz}%;height:${L.minY - sc.hz + 10}%;z-index:${Math.round((L.minY + 6) * 10)}"></span>`);
  sky.push('<span class="sun"></span>');
  for (let i = 0; i < 4; i++) sky.push(`<span class="cloud" style="left:${5 + i * 25 + rnd(10)}%;top:${2 + rnd(Math.max(2, sc.hz - 18))}%;font-size:${5 + rnd(3)}cqw;animation-delay:-${rnd(60)}s">☁️</span>`);
  for (let i = 0; i < 2; i++) sky.push(`<span class="bird" style="top:${4 + rnd(10)}%;font-size:1.6cqw;animation-delay:-${rnd(30)}s;animation-duration:${26 + rnd(14)}s">🐦</span>`);
  html.push(`<div class="par" data-k="0.5" style="z-index:1">${sky.join('')}</div>`, `<div class="par" data-k="0.25" style="z-index:2">${back.join('')}</div>`);
  L.props.forEach(p => html.push(`<span class="pshadow" style="left:${p.x}%;top:${p.y}%;width:${p.k * 1.3 * L.em(p.y)}cqw;z-index:${Math.round(p.y * 10) - 1}"></span>`));
  L.props.forEach(p => html.push(`<span class="prop" style="left:${p.x}%;top:${p.y}%;font-size:${p.k * 1.5 * L.em(p.y)}cqw;z-index:${Math.round(p.y * 10)}">${p.e}</span>`));
  L.people.forEach((p, i) => html.push(personHTML(p, `left:${p.x}%;top:${p.y}%;font-size:${L.em(p.y)}cqw;z-index:${Math.round(p.y * 10) + 1}`).replace('<div class="cp', `<div data-p="${i}" class="cp${p.target ? ' tgt' : ''}`)));
  L.items.forEach((it, i) => html.push(`<span class="item" data-it="${i}" style="left:${it.x}%;top:${it.y}%;font-size:${it.s}cqw;z-index:${Math.max(Math.round(it.y * 10), Math.round((L.minY + 6) * 10) + 1)}">${it.e}</span>`));
  w.innerHTML = html.join('');
  $('#f-target').innerHTML = personHTML({ ...L.target, pose: 'wave', held: null, flip: false });
  $('#f-name').textContent = L.target.name;
  renderFindList();
  fitWorld(true); parallax();
  requestAnimationFrame(() => { fitWorld(true); parallax(); });
  popup(`<div class="poster">${personHTML({ ...L.target, pose: 'wave', held: null, flip: false })}</div>`,
    `<b>${L.target.name}</b> is hiding in the crowd! ${describe(L.target)} Can you also find: ${L.items.map(i => i.e).join(' ')}?`,
    askTilt, '🔎 Let\'s look!');
}

function renderFindList() {
  const L = F.L;
  $('#f-items').innerHTML = L.items.map((it, i) => `<span class="fi${F.found.has('i' + i) ? ' got' : ''}" title="${it.n}">${it.e}</span>`).join('');
  $('#f-wanted').classList.toggle('got', F.found.has('t'));
}

function fitWorld(reset) {
  const v = $('#f-view'), w = $('#f-world');
  if (!v || !F.L) return;
  const AR = F.L.ar, fitW = Math.min(v.clientWidth, v.clientHeight * AR);
  if (reset) F.zoom = Math.min(3, Math.max(1, 24 / (fitW * FIG / 100)));   // heads at least ~24px
  const cx = (v.scrollLeft + v.clientWidth / 2) / (w.offsetWidth || 1), cy = (v.scrollTop + v.clientHeight / 2) / (w.offsetHeight || 1);
  w.style.width = fitW * F.zoom + 'px';
  w.style.height = fitW * F.zoom / AR + 'px';
  w.style.marginLeft = w.style.marginRight = Math.max(0, (v.clientWidth - fitW * F.zoom) / 2) + 'px';
  w.style.marginTop = Math.max(0, (v.clientHeight - fitW * F.zoom / AR) / 2) + 'px';
  if (reset) { v.scrollLeft = (w.offsetWidth - v.clientWidth) / 2; v.scrollTop = (w.offsetHeight - v.clientHeight) / 2; }
  else { v.scrollLeft = cx * w.offsetWidth - v.clientWidth / 2; v.scrollTop = cy * w.offsetHeight - v.clientHeight / 2; }
  $('#f-zout').disabled = F.zoom <= 1; $('#f-zin').disabled = F.zoom >= 4;
}
function zoomBy(f) { F.zoom = Math.min(4, Math.max(1, F.zoom * f)); fitWorld(false); sfx.tap(); }

// boxes in px, relative to the world
function personBox(p) {
  const L = F.L, w = $('#f-world'), W = w.offsetWidth, H = w.offsetHeight, e = L.em(p.y) / 100 * W;
  const x = p.x / 100 * W, y = p.y / 100 * H;
  return { l: x - e * 0.6, r: x + e * 0.6, t: y - e * 2.35, b: y };
}
function itemBox(it) {
  const w = $('#f-world'), W = w.offsetWidth, H = w.offsetHeight, s = it.s / 100 * W;
  const x = it.x / 100 * W, y = it.y / 100 * H;
  return { l: x - s * 0.6, r: x + s * 0.6, t: y - s * 1.05, b: y + s * 0.1 };
}
const inBox = (b, x, y, pad = 0) => x >= b.l - pad && x <= b.r + pad && y >= b.t - pad && y <= b.b + pad;

// a tap at (x%, y%) of the world
function findTap(x, y) {
  const L = F.L, w = $('#f-world'), px = x / 100 * w.offsetWidth, py = y / 100 * w.offsetHeight;
  if (!F.found.has('t') && inBox(personBox(L.target), px, py, 6)) return foundGoal('t');
  for (const [i, it] of L.items.entries()) if (!F.found.has('i' + i) && inBox(itemBox(it), px, py, 8)) return foundGoal('i' + i);
  // tapped someone else? (the one standing in front wins)
  const hit = L.people.filter(p => !p.target && inBox(personBox(p), px, py)).sort((a, b) => b.y - a.y)[0];
  if (hit) { sfx.nope(); toast(`${hit.a.e} ${notThem(hit, L.target)}`); }
}

function foundGoal(g) {
  const L = F.L;
  F.found.add(g); sfx.clue();
  const ring = document.createElement('span'); ring.className = 'ring';
  if (g === 't') {
    const t = L.target, e = L.em(t.y);
    ring.style.cssText = `left:${t.x}%;top:${t.y}%;width:${e * 2}cqw;height:${e * 2.9}cqw;translate:-50% -92%`;
    toast(`🎉 You found <b>${t.name}</b>!`);
  } else {
    const it = L.items[+g.slice(1)];
    ring.style.cssText = `left:${it.x}%;top:${it.y}%;width:${it.s * 1.9}cqw;height:${it.s * 1.9}cqw;translate:-50% -72%`;
    toast(`${it.e} You found the ${it.n}!`);
  }
  $('#f-world').appendChild(ring);
  renderFindList();
  if (F.found.size === L.items.length + 1) setTimeout(findWin, 900);
}

function findWin() {
  const L = F.L, stars = Math.max(1, 3 - F.hints);
  save.findLevel++; save.stars += stars; store();
  if (save.sound && window.Music) Music.jingle(); else sfx.win();
  confetti(L.target.a.e);
  popup(`<div class="poster">${personHTML({ ...L.target, pose: 'wave', held: null, flip: false })}</div>`,
    `You found ${L.target.name.split(' ')[0]} and everything else! ${'⭐'.repeat(stars)}`, () => startFind(), 'Next ➡');
}

function findHint() {
  const L = F.L, v = $('#f-view'), w = $('#f-world');
  const goal = !F.found.has('t') ? L.target : L.items.find((_, i) => !F.found.has('i' + i));
  if (!goal) return;
  F.hints++; sfx.tap();
  const r = Math.max(6, 16 - 5 * (F.hints - 1));      // circle gets smaller each time
  const gy = goal === L.target ? goal.y - L.em(goal.y) * L.ar : goal.y;
  const ox = (Math.random() - 0.5) * r * 0.8, oy = (Math.random() - 0.5) * r * 0.8 * L.ar;
  const old = w.querySelector('.hintc'); if (old) old.remove();
  const c = document.createElement('span'); c.className = 'hintc';
  c.style.cssText = `left:${goal.x + ox}%;top:${gy + oy}%;width:${r * 2}cqw;height:${r * 2}cqw`;
  w.appendChild(c);
  setTimeout(() => c.remove(), 4000);
  v.scrollTo({ left: (goal.x / 100) * w.offsetWidth - v.clientWidth / 2, top: (gy / 100) * w.offsetHeight - v.clientHeight / 2, behavior: 'smooth' });
  toast(goal === L.target ? `Look inside the circle for ${L.target.name.split(' ')[0]}! 👀` : `Look inside the circle for the ${goal.n}! 👀`);
}

let toastT = 0;
function toast(html) {
  const t = $('#f-toast'); t.innerHTML = html; t.hidden = false; say(html);
  t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
}

// tapping and dragging the picture
(() => {
  const v = $('#f-view');
  v.addEventListener('pointerdown', e => {
    F.drag = { x: e.clientX, y: e.clientY, sl: v.scrollLeft, st: v.scrollTop, moved: 0, mouse: e.pointerType === 'mouse' };
  });
  v.addEventListener('pointermove', e => {
    const d = F.drag; if (!d) return;
    d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (d.mouse && e.buttons) { v.scrollLeft = d.sl - (e.clientX - d.x); v.scrollTop = d.st - (e.clientY - d.y); v.classList.add('grabbing'); }
  });
  addEventListener('pointerup', () => { v.classList.remove('grabbing'); });
  v.addEventListener('click', e => {
    const d = F.drag; F.drag = null;
    if (d && d.moved > 8) return;
    const r = $('#f-world').getBoundingClientRect();
    findTap((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
  });
  v.addEventListener('scroll', parallax, { passive: true });
  v.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = v.getBoundingClientRect(); setTilt((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); } });
  v.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15); } }, { passive: false });
})();

// ================= WIRING =================
$('#play').onclick = () => { sfx.tap(); startCase(); };
$('#find').onclick = () => { sfx.tap(); startFind(); };
$('#book').onclick = () => { sfx.tap(); showBook(); };
$('#f-zin').onclick = () => zoomBy(1.5);
$('#f-zout').onclick = () => zoomBy(1 / 1.5);
$('#f-hint').onclick = findHint;
$('#go').onclick = () => { sfx.tap(); startPlay(); };
$('#next').onclick = () => { sfx.tap(); startCase(); };
$('#home').onclick = () => { sfx.tap(); $('#f-toast').hidden = true; if (window.speechSynthesis) speechSynthesis.cancel(); closePopSilently(); showTitle(); };
$('#hint').onclick = hint;
$('#pop-ok').onclick = () => { sfx.tap(); closePop(); };
$('#pop').onclick = e => { if (e.target.id === 'pop') closePop(); };
$('#reset').onclick = () => {
  if (!confirmReset()) return;
  Object.assign(save, { level: 1, findLevel: 1, solved: 0, stars: 0, stickers: [] }); store(); showTitle();
};
let resetArmed = 0;
function confirmReset() { // two taps instead of a blocking confirm() dialog
  if (Date.now() - resetArmed < 3000) return true;
  resetArmed = Date.now(); $('#reset').textContent = 'Tap again to start over'; setTimeout(() => { $('#reset').textContent = 'Start over'; }, 3000);
  return false;
}
function closePopSilently() { $('#pop').hidden = true; R.onPopClose = null; }
function updateSoundBtn() { $('#sound').textContent = save.sound ? '🔊' : '🔇'; $('#voice').classList.toggle('off', !save.voice); }
$('#voice').onclick = () => { save.voice = !save.voice; store(); updateSoundBtn(); if (save.voice) say('Okay! I will read everything out loud.'); else if (window.speechSynthesis) speechSynthesis.cancel(); };
$('#sound').onclick = () => { save.sound = !save.sound; store(); updateSoundBtn(); if (window.Music) save.sound ? Music.start() : Music.stop(); };
// browsers only allow sound after a tap: start the music on the first one (if sound is on)
addEventListener('pointerdown', () => { if (save.sound && window.Music && !/^#(qa|shot)/.test(location.hash)) Music.start(); }, true);
addEventListener('resize', () => { sizeSuspects(); if (!$('#s-find').hidden) fitWorld(false); });
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};

updateSoundBtn();
showTitle();

// test hook (tools/qa.py and tools/shots.py)
window.PIP = { genCase, settings, matches, fits, startCase, startPlay, tapSpot, tapSuspect, accuse, hint, closePop, win, showTitle,
  get C() { return C; }, R, save, store, SAVE_KEY, CRIMES, SCENES,
  showBook, genFind, findSettings, startFind, findTap, findHint, findWin, fitWorld, sameLook, F, FIG, WORLD_AR, personBox, itemBox, FIND_SCENES };
if (/^#(qa|shot)/.test(location.hash)) { const s = document.createElement('script'); s.src = 'tools/qa.js'; document.body.appendChild(s); }
})();

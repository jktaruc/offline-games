// Transcribed from the supplied 51-card proxy sheet, in print order.
// The two illustration palettes identify seats. Both decks are black.
import { rules } from './engine.mjs'
export const cards = {}
const leader = 'OP17-079',
  list = {}
const crew = 'Elbaph / Straw Hat Crew',
  emperor = 'Elbaph / The Four Emperors / Straw Hat Crew'
const giants = 'Giant / Elbaph / New Giant Pirates'
const baroque = 'The Seven Warlords of the Sea / Baroque Works'
const search =
  'On play, look at the top three cards. Reveal up to one Elbaph card and put it in hand. Trash the rest.'
const tall = 'With an Elbaph Leader this costs 12 more on the field.'
const bonus = 'Gains 3000 power while either player has a Character costing 12 or more. '
function add(n, id, name, short, cost, power, counter, attribute, traits, skill, text, ability = {}) {
  const art = Object.keys(list).length
  cards[id] = {
    id,
    name,
    short,
    cost,
    power,
    counter,
    attribute,
    traits,
    skill,
    text,
    art,
    colors: ['Black'],
    color: 'Black',
    ...ability
  }
  if (n) list[id] = n
}
add(
  0,
  leader,
  'Monkey.D.Luffy',
  'Luffy',
  0,
  5000,
  0,
  'Strike',
  emperor,
  'Leader',
  'Each of your Characters with a current cost of at least 12 gains Blocker. Rest an active Blocker to redirect an attack to it.',
  { leader: true, life: 5, grantsBlocker: (_, cost) => cost >= 12 }
)
add(
  2,
  'OP17-084',
  'Tony Tony.Chopper',
  'Chopper',
  1,
  2000,
  2000,
  'Strike',
  'Animal / ' + crew,
  'Unblockable',
  'On play, if either side has a Character costing at least 12, give up to one of your Characters Unblockable this turn.',
  { onPlay: 'pierce' }
)
add(
  4,
  'OP17-086',
  'Nami',
  'Nami',
  1,
  2000,
  2000,
  'Special',
  crew,
  'Draw',
  'On play, you may trash an Elbaph card from hand to draw two.',
  { onPlay: 'nami' }
)
add(2, 'OP17-094', 'Rodo', 'Rodo', 1, 2000, 2000, 'Slash', giants, 'Cost +12', tall, { giant: true })
add(4, 'OP17-080', 'Usopp', 'Usopp', 2, 2000, 1000, 'Ranged', crew, 'Search', bonus + search, {
  boost: true,
  onPlay: 'search'
})
add(
  4,
  'OP17-081',
  'Gerd',
  'Gerd',
  2,
  3000,
  2000,
  'Slash',
  giants,
  'Recover',
  tall +
    ' On play, you may trash one card from hand to return up to one Character costing 8 or less, except Gerd, from trash to hand.',
  { giant: true, onPlay: 'gerd' }
)
add(
  3,
  'OP17-082',
  'Sanji',
  'Sanji',
  2,
  2000,
  1000,
  'Strike',
  crew,
  'Cycle',
  bonus + 'On play, draw two cards, then trash two cards from hand.',
  { boost: true, onPlay: 'cycle' }
)
add(
  4,
  'OP17-087',
  'Nico Robin',
  'Robin',
  2,
  2000,
  1000,
  'Special',
  crew,
  'Weaken',
  bonus + 'On play, with such a Character in play, give up to one opposing Character −3000 power this turn.',
  { boost: true, onPlay: 'weaken' }
)
add(
  1,
  'OP17-090',
  'Franky',
  'Franky',
  2,
  2000,
  1000,
  'Strike',
  crew,
  'K.O.',
  bonus +
    'On play, with such a Character in play, K.O. up to one opposing Character with current cost 2 or less.',
  { boost: true, onPlay: 'franky' }
)
add(
  4,
  'OP17-095',
  'Roronoa Zoro',
  'Zoro',
  2,
  2000,
  1000,
  'Slash',
  crew,
  'Protect',
  bonus +
    'When an opposing effect would remove one of your Characters, you may instead put three cards from your trash on the bottom of your deck in any order.',
  { boost: true, protect: true }
)
add(
  3,
  'EB05-047',
  'Ripley',
  'Ripley',
  4,
  4000,
  2000,
  'Wisdom',
  'Giant / Elbaph',
  'Revive',
  'Gains 12 cost. On play, you may trash a card from hand to play up to one Character costing at most 2 from trash.',
  { extra: 12, onPlay: 'ripley' }
)
add(
  3,
  'OP17-089',
  'Jaguar.D.Saul',
  'Saul',
  4,
  6000,
  1000,
  'Wisdom',
  'Giant / Elbaph / Former Navy',
  'Search',
  'Gains 12 cost. ' + search,
  { extra: 12, onPlay: 'search' }
)
add(
  2,
  'OP15-088',
  'Pirates Docking Six',
  'Docking Six',
  5,
  7000,
  0,
  'Strike',
  'Straw Hat Crew',
  'Revive',
  'Gains 6 cost. On play, you may trash the top three cards of your deck to play up to one Straw Hat Crew Character costing 2 or less from trash.',
  { extra: 6, onPlay: 'mill' }
)
add(
  4,
  'OP17-119',
  'Loki',
  'Loki',
  6,
  8000,
  0,
  'Strike',
  'Giant / Elbaph',
  'K.O.',
  'Gains 12 cost and, on the opponent’s turn, 3000 power. On play, K.O. opposing Characters with combined cost at most 4.',
  { extra: 12, defense: 3000, onPlay: 'loki' }
)
add(
  2,
  'OP15-092',
  'Monkey.D.Luffy',
  'Luffy',
  7,
  7000,
  1000,
  'Special',
  'Straw Hat Crew',
  'Trash',
  'At 10 cards in your trash, base power becomes 9000 and cost increases by 10. At 20, your Leader’s base power becomes 7000 on the opponent’s turn. At 30, this Character gains 1000 power. These effects stack.',
  { thresholds: true }
)
add(
  1,
  'OP14-120',
  'Crocodile',
  'Crocodile',
  8,
  10000,
  0,
  'Special',
  baroque,
  'Lock',
  'On play, prevent up to one opposing Character costing 9 or less from attacking through the opponent’s next End Phase. Then draw one if an opposing Character costs 0 or at least 8. On K.O., you may trash a card from hand to replay this card from trash.',
  { onPlay: 'lock', revives: true }
)
add(
  3,
  'OP17-093',
  'Monkey.D.Luffy',
  'Luffy',
  8,
  8000,
  0,
  'Strike',
  emperor,
  'Rush',
  'Has Rush while either side has a Character costing 12 or more. On play, draw one, then play up to one Character costing at most 2 from your trash.',
  { rushIfTall: true, onPlay: 'luffy' }
)
add(
  2,
  'OP14-096',
  'Ground Death',
  'Ground Death',
  1,
  0,
  0,
  '',
  baroque,
  'Event',
  'Main • You may rest two more DON!! to negate up to one opposing Character costing 5 or less this turn. Counter • With at least 10 cards in your trash, give up to one friendly Leader or Character +4000 power for the battle.',
  { event: true, main: 'negate', pay: 2, condition: 'trash', amount: 4000 }
)
add(
  1,
  'OP17-096',
  "I'm Luffy!! The Man Who Will Be King of the Pirates!!",
  "I'm Luffy!!",
  1,
  0,
  0,
  '',
  emperor,
  'Event',
  'Counter • With a Character costing at least 12 on either side, give up to one friendly Leader or Character +4000 power for this battle. Trigger • Return up to one Elbaph card from your trash to hand.',
  { event: true, trigger: 'recover', condition: 'tall', amount: 4000 }
)
add(
  1,
  'OP17-098',
  'Gum-Gum Kong Gun',
  'Kong Gun',
  1,
  0,
  0,
  '',
  emperor,
  'Event',
  'Main • You may rest six more DON!! If either side has a Character costing 12 or more, K.O. up to two opposing Characters costing 6 or less each. Counter • Your Leader gains 3000 power for the battle.',
  { event: true, main: 'kong', pay: 6, amount: 3000 }
)
export const starters = [{ name: 'Elbaph Luffy', leader, list }]
export const format = { name: 'Elbaph practice pool', pool: Object.keys(cards) }
export const engine = rules(cards, format)

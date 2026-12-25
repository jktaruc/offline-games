import { parse, serialize, errors } from '../tcg-practice/decks.mjs'
import assert from 'node:assert/strict'
import { start, step, view, legal, blocker, currentCost, power } from '../tcg-practice/engine.mjs'
import { choose } from '../tcg-practice/policy.mjs'
import { cards, starters } from '../tcg-practice/cards.mjs'

const clone = (x) => JSON.parse(JSON.stringify(x))
const decide = (s, style) => choose(view(s, s.actor), legal(s), style)
const types = new Set()
function run(seed, first, decks = starters, style) {
  const s = start(seed, first, decks)
  for (let k = 0; k < 1500 && s.winner === null; k++) {
    for (const [i, p] of s.seats.entries()) {
      const ids = [...p.deck, ...p.hand, ...p.life, ...p.discard, ...p.field.slice(1).map((u) => u.id)]
      assert.equal(ids.length, 50)
      assert(ids.every((id) => cards[id].color === cards[decks[i].leader].color))
      assert(p.focus >= 0 && p.focus <= p.max && p.max <= 10)
      assert(p.field.length <= 5 && p.strikes <= 2)
    }
    const { action } = decide(s, style)
    assert(action)
    types.add(action.type)
    if (seed % 11 === 0) {
      const hidden = clone(s)
      hidden.seed++
      hidden.seats[1 - s.actor].hand.fill('secret')
      hidden.seats.forEach((p) => {
        p.life.fill('secret')
        p.deck.fill('secret')
      })
      hidden.decks = []
      hidden.history = []
      assert.deepEqual(view(s, s.actor), view(hidden, s.actor))
      assert.deepEqual(legal(s), legal(hidden))
      assert.deepEqual(decide(s, style), decide(hidden, style))
    }
    step(s, action)
  }
  assert.notEqual(s.winner, null)
  assert(s.number <= 84)
  assert.equal(legal(s).length, 0)
  return s.winner
}
const s = start(987)
assert.deepEqual(start(987), s)
assert.throws(() => step(s, { type: 'end' }))
step(s, { type: 'redraw' })
step(s, { type: 'keep' })
assert.equal(s.seats[0].hand.length, 5)
assert.equal(s.seats[1].life.length, 4)
for (let i = 0; i < 2; i++) {
  assert(!legal(s).some((a) => a.type === 'attack'))
  step(s, { type: 'end' })
}
step(s, { type: 'end' })
step(s, { type: 'end' })
const [p] = s.seats
p.hand = ['T09']
step(s, { type: 'play', i: 0 })
assert(!legal(s).some((a) => a.type === 'attack' && a.i === 1))
assert.equal(currentCost(p.field[1]), 4)
assert(!blocker(p, p.field[1]))
step(s, { type: 'attach', i: 1 })
assert(blocker(p, p.field[1]))
const overshoot = clone(s)
step(overshoot, { type: 'attach', i: 1 })
assert(!blocker(overshoot.seats[0], overshoot.seats[0].field[1]))
assert.throws(() => step(overshoot, { type: 'attach', i: 1 }))
step(s, { type: 'end' })
assert.throws(() => step(s, { type: 'attack', i: 0, j: 1 }))
step(s, { type: 'attack', i: 0, j: 0 })
assert.equal(s.phase, 'block')
assert.throws(() => step(s, { type: 'counter', i: 0 }))
step(s, { type: 'block', i: 1 })
assert(!blocker(p, p.field[1]))
step(s, { type: 'pass' })
step(s, { type: 'end' })
assert(!blocker(p, p.field[1]))
step(s, { type: 'end' })
p.life = ['T05']
p.hand = ['T02']
step(s, { type: 'attack', i: 0, j: 0 })
assert.equal(s.phase, 'counter')
step(s, { type: 'pass' })
assert.equal(p.life.length, 0)
assert.equal(p.hand.length, 3)
assert.equal(s.winner, null)
step(s, { type: 'end' })
step(s, { type: 'end' })
step(s, { type: 'attack', i: 0, j: 0 })
step(s, { type: 'counter', i: 0 })
step(s, { type: 'pass' })
assert.equal(s.winner, null)
step(s, { type: 'end' })
step(s, { type: 'end' })
step(s, { type: 'attack', i: 0, j: 0 })
step(s, { type: 'pass' })
assert.equal(s.winner, 1)
for (const first of [0, 1]) {
  let wins = 0
  for (let seed = 1; seed <= 100; seed++) wins += run(seed, first)
  console.log('First seat', first, '• Tide', 100 - wins, 'Ember', wins)
}
assert.equal(types.size, 9)
console.log('Timing, current-cost Blocker, Life, conservation, hidden information and full matches passed')
for (const d of starters) {
  const raw = serialize(d),
    parsed = parse(raw, d.name)
  assert.deepEqual(parsed.issues, [])
  assert.deepEqual(parsed.deck, d)
  for (const bad of [
    '',
    '1 T00',
    '1 E00\n' + raw,
    raw + '\n1 Unknown',
    raw + '\nCard Without ID',
    raw.replace('1 ', '2 '),
    raw.replace('4 ', '0 '),
    raw.replace('4 ', '5 '),
    raw.replace('4 ', '1.5 '),
    raw.slice(6),
    raw + '\n2 ' + d.leader
  ]) {
    assert(parse(bad, 'Bad').issues.length, bad)
  }
}
const custom = clone(starters)
custom[0].list.T01 -= 2
custom[0].list.T15 = 2
delete custom[1].list.E02
custom[1].list.E16 = 2
const mixed = clone(custom[0])
mixed.list.T01--
mixed.list.E01 = 1
assert(errors(mixed).some((msg) => msg.includes('outside')))
assert.throws(() => start(1, 0, [mixed, ...custom.slice(1)]))
const mirror = start(1, 0, [custom[1], custom[1]])
const frozen = clone(mirror.decks)
custom[1].name = 'New name'
assert.deepEqual(mirror.decks, frozen)
const trajectories = new Set()
for (const style of ['Aggressive', 'Defensive', 'Balanced']) {
  for (const first of [0, 1])
    for (const pair of [custom, [custom[1], custom[0]], [custom[0], custom[0]], [custom[1], custom[1]]]) {
      for (let seed = 1; seed <= 22; seed++) run(seed, first, pair, style)
    }
  const trace = start(44)
  for (let n = 0; n < 1500 && trace.winner === null; n++) step(trace, decide(trace, style).action)
  assert.notEqual(trace.winner, null)
  trajectories.add(JSON.stringify(trace.history))
}
assert.equal(trajectories.size, 3)
console.log('528 custom matches, mirrors, style differences, list snapshot and import checks passed')
// Exercise even the tiles omitted from the presets. Construct a late-game hand
// to isolate each card, including its discard and damage-trigger paths.
for (const c of Object.values(cards).filter((c) => !c.leader)) {
  const i = c.color === 'Tide' ? 0 : 1
  const game = start(123, i)
  step(game, { type: 'keep' })
  step(game, { type: 'keep' })
  for (let n = 0; n < 8; n++) step(game, { type: 'end' })
  const seat = game.seats[i]
  seat.hand = [c.id]
  const after = clone(game)
  step(game, { type: 'play', i: 0 })
  assert.equal(seat.field[1].id, c.id)
  assert.equal(seat.focus, 10 - c.cost)
  assert.equal(seat.hand.length, Number(c.skill === 'Scout'))
  assert.equal(
    legal(game).some((a) => a.type === 'attack' && a.i === 1),
    c.skill === 'Rush'
  )
  assert.equal(blocker(seat, seat.field[1]), c.skill === 'Blocker' || (i === 0 && c.cost === 5))
  assert.equal(power(seat, 1, true), c.power + i)
  step(after, { type: 'end' })
  const defense = after.seats[i]
  defense.life = [c.id]
  step(after, { type: 'attack', i: 0, j: 0 })
  const counter = clone(after)
  step(after, { type: 'pass' })
  assert.equal(defense.hand.length, c.skill === 'Surge' ? 3 : 2)
  if (c.counter) {
    step(counter, { type: 'counter', i: 0 })
    assert.equal(counter.battle.defense, 5 + c.counter)
    step(counter, { type: 'pass' })
    assert.equal(counter.seats[i].life.length, 1)
  } else assert.throws(() => step(counter, { type: 'counter', i: 0 }))
}
const dry = start(2)
step(dry, { type: 'keep' })
step(dry, { type: 'keep' })
dry.seats[1].deck = []
step(dry, { type: 'end' })
assert.equal(dry.winner, 0)
console.log('All 32 allies, Leader passives, attack timing and deck exhaustion passed')

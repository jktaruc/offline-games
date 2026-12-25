import { parse, serialize } from '../tcg-practice/decks.mjs'
import assert from 'node:assert/strict'
import { rules, currentCost } from '../tcg-practice/engine.mjs'
import { choose } from '../tcg-practice/policy.mjs'

// Mechanics fixtures only. These are not card records or playable presets.
const catalog = {},
  decks = []
for (const [color, life] of [
  ['A', 5],
  ['B', 4]
]) {
  const leader = 'TEST-' + color
  catalog[leader] = { leader: true, colors: [color], power: 5000, life }
  const list = {}
  for (let i = 1; i <= 13; i++) {
    const id = leader + i
    list[id] = i === 13 ? 2 : 4
    const cost = (i % 5) + 1
    catalog[id] = {
      colors: [color],
      cost,
      power: (cost + 1) * 1000,
      counter: i % 3 ? 1000 : 2000,
      keywords: []
    }
  }
  decks.push({ leader, list })
}
catalog['TEST-A'].grantsBlocker = (_, cost) => cost === 2
catalog['TEST-B1'].keywords = ['Blocker']
catalog['TEST-A2'].trigger = ({ draw }) => draw()
catalog['TEST-A3'].keywords = ['Rush']
catalog['TEST-B4'].keywords = ['Double Attack']
catalog['TEST-B5'].keywords = ['Banish']
const format = { name: 'Fixture', pool: Object.keys(catalog) }
const { start, step, decision, errors } = rules(catalog, format)
const clone = (s) => JSON.parse(JSON.stringify(s))
const legal = (s) => decision(s, s.actor).moves
const doMove = (s, type, i, j) => step(s, { type, i, j })
function main() {
  const s = start(24, 0, decks)
  doMove(s, 'keep')
  doMove(s, 'keep')
  return s
}
assert(errors({ ...decks[0], leader: 'TEST-B' }).length)
assert(errors({ ...decks[0], list: { 'TEST-A1': 50 } }).length)
assert(errors({ ...decks[0], list: { unknown: 1 } }).length)
assert(rules(catalog, { ...format, limits: { 'TEST-A1': 1 } }).errors(decks[0]).length)
assert(rules(catalog, { ...format, incompatible: [['TEST-A', 'TEST-A1']] }).errors(decks[0]).length)
assert.throws(() => rules(catalog, null).start(0, 0, decks))
const s = start(11, 1, decks)
assert.equal(s.actor, 1)
assert.equal(s.seats[0].hand.length, 5)
assert.equal(s.seats[0].life.length, 0)
doMove(s, 'redraw')
assert.equal(s.actor, 0)
const top = s.seats[1].deck.slice(0, 4)
doMove(s, 'keep')
assert.deepEqual(s.seats[1].life, top.reverse())
assert.equal(s.seats[0].life.length, 5)
assert.equal(s.seats[1].active, 1)
assert.equal(s.seats[1].hand.length, 5)
for (let i = 0; i < 2; i++) {
  assert(!legal(s).some((a) => a.type === 'attack'))
  doMove(s, 'end')
}
assert.equal(s.seats[0].hand.length, 6)
assert.equal(s.seats[0].active, 2)
assert.equal(s.seats[1].active, 3)
const t = main()
const [p] = t.seats
doMove(t, 'end')
doMove(t, 'end')
p.hand = ['TEST-A1', 'TEST-A2']
doMove(t, 'play', 0)
assert(!legal(t).some((a) => a.type === 'attack' && a.i === 1))
doMove(t, 'give', 1)
assert.equal(decision(t, 0).seats[0].field[1].power, 4000)
doMove(t, 'end')
assert.equal(decision(t, 0).seats[0].field[1].power, 3000)
assert.equal(currentCost(2, [-5, 2]), 0)
assert.equal(decision(t, 0).seats[0].field[1].canBlock, true)
p.field[1].costChanges = [1]
assert.equal(decision(t, 0).seats[0].field[1].canBlock, false)
p.field[1].costChanges.push(-1)
assert.throws(() => doMove(t, 'attack', 0, 1))
doMove(t, 'attack', 0, 0)
assert.equal(t.phase, 'block')
assert.throws(() => doMove(t, 'counter', 0, 0))
doMove(t, 'block', 1)
assert.throws(() => doMove(t, 'block', 1))
doMove(t, 'pass')
assert.equal(p.field.length, 1)
assert.equal(p.rested, 3)
doMove(t, 'end')
assert.equal(p.active, 5)
p.hand = ['TEST-A3']
doMove(t, 'play', 0)
assert(legal(t).some((a) => a.type === 'attack' && a.i === 1))
doMove(t, 'end')
p.life = ['TEST-A2']
doMove(t, 'attack', 0, 0)
doMove(t, 'pass')
assert.equal(t.phase, 'trigger')
assert.equal(decision(t, 0).pending, 'TEST-A2')
assert.equal(decision(t, 1).pending, undefined)
assert.deepEqual(decision(t, 1).moves, [])
const take = clone(t)
doMove(take, 'take')
assert.equal(take.seats[0].hand.pop(), 'TEST-A2')
doMove(t, 'activate')
assert.equal(p.trash.pop(), 'TEST-A2')
assert.equal(p.life.length, 0)
assert.equal(t.winner, null)
doMove(t, 'end')
doMove(t, 'end')
doMove(t, 'attack', 0, 0)
doMove(t, 'pass')
assert.equal(t.winner, 1)
const dry = main()
dry.seats[1].deck = ['TEST-B1']
doMove(dry, 'end')
assert.equal(dry.winner, 0)

function run(seed, first, style) {
  let state = start(seed, first, decks)
  for (let k = 0; k < 1600 && state.winner === null; k++) {
    const actor = state.actor
    const v = decision(state, actor)
    assert(v.moves.length)
    const pick = choose(v, catalog, style)
    if (k === 8) state = clone(state)
    if (seed % 10 === 0) {
      const altered = clone(state)
      altered.seed = 0
      altered.decks = []
      altered.seats[1 - actor].hand.fill('hidden')
      for (const side of altered.seats) {
        side.life.fill('hidden')
        side.deck.fill('hidden')
      }
      assert.deepEqual(decision(altered, actor), v)
      assert.deepEqual(choose(decision(altered, actor), catalog, style), pick)
    }
    step(state, pick.move)
    state.seats.forEach((seat, i) => {
      assert(seat.field.length <= 6)
      assert.equal(seat.donDeck + seat.active + seat.rested + seat.field.reduce((n, u) => n + u.don, 0), 10)
      const pending = Number(!!state.pending && i === state.actor)
      assert.equal(
        seat.hand.length +
          seat.deck.length +
          seat.life.length +
          seat.trash.length +
          seat.field.length -
          1 +
          pending,
        50
      )
    })
  }
  assert.notEqual(state.winner, null)
  assert.deepEqual(legal(state), [])
}
for (const style of ['Aggressive', 'Balanced', 'Defensive'])
  for (const first of [0, 1]) for (let seed = 1; seed <= 40; seed++) run(seed, first, style)
console.log('240 seeded fixture matches passed, both starting positions and three policies')
const raw = serialize(decks[0])
const imported = parse(raw, 'Round trip', catalog, errors)
assert.deepEqual(imported.issues, [])
assert.equal(serialize(imported.deck), raw)
for (const line of ['4 unknown name', '1 OP17-079', '1 TEST-B', '1 TEST-A1', '0 TEST-A2']) {
  const bad = parse(raw + '\n' + line, 'Rejected', catalog, errors)
  assert.equal(bad.deck, null)
  assert(bad.issues.length)
}
console.log('Import rejection and ID round trip passed')

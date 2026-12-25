import { cards, starters, engine } from '../tcg-practice/cards.mjs'
import { choose } from '../tcg-practice/policy.mjs'
import { parse, serialize } from '../tcg-practice/decks.mjs'
import assert from 'node:assert/strict'
const clone = (x) => JSON.parse(JSON.stringify(x))
const kinds = {},
  wins = {}
const deck = starters[0],
  custom = clone(deck)
custom.list['OP17-084']++
custom.list['OP17-086']--
custom.name = 'Test deck'
assert.deepEqual(engine.errors(custom), [])
assert.deepEqual(parse(serialize(deck), deck.name, cards, engine.errors).deck, deck)
for (const line of ['1 unknown', '3 Monkey D', '-2 OP17-086', '1 OP17-079', '1 OP17-086'])
  assert(!parse(serialize(deck) + '\n' + line, 'Invalid', cards, engine.errors).deck)
for (let i = 0; i < 240; i++) {
  const s = engine.start(i, i % 2, [i % 4 < 2 ? deck : custom, i % 8 < 4 ? deck : custom])
  let n = 0
  while (s.winner === null) {
    const v = engine.decision(s, s.actor),
      style = ['Aggressive', 'Defensive', 'Balanced'][(i + s.actor) % 3],
      { move } = choose(v, cards, style)
    if (!move || n++ > 1500) throw Error(JSON.stringify(v))
    if (i % 9 === 0) {
      const alt = clone(s)
      alt.seed = 123
      alt.decks = []
      alt.seats[1 - s.actor].hand.fill('secret')
      alt.seats.forEach((p, k) => {
        p.life.fill('secret')
        p.deck.fill('secret', k === s.actor && v.look ? 3 : 0)
      })
      const altered = engine.decision(alt, s.actor)
      assert.deepEqual(altered, v)
      assert.deepEqual(choose(altered, cards, style).move, move)
    }
    const k = s.effect?.kind || move.type
    kinds[k] = (kinds[k] || 0) + 1
    engine.step(s, move)
    s.seats.forEach((p, k) => {
      assert.equal(p.active + p.rested + p.donDeck + p.field.reduce((n, u) => n + u.don, 0), 10)
      assert(p.active >= 0 && p.field.length <= 6)
      const all = p.hand.concat(
        p.life,
        p.deck,
        p.trash,
        p.field.slice(1).map((u) => u.id)
      )
      if (s.pending && s.actor === k) all.push(s.pending)
      assert.equal(all.length, 50)
      if (i % 12 === 0)
        assert.deepEqual(
          all.sort(),
          Object.entries(s.decks[k].list)
            .flatMap(([id, n]) => Array(n).fill(id))
            .sort()
        )
    })
  }
  wins[s.reason] = (wins[s.reason] || 0) + 1
}
console.log(kinds, wins)

// Small reachable board situations, isolated from shuffle order.
const rodo = 'OP17-094',
  nami = 'OP17-086',
  usopp = 'OP17-080',
  gerd = 'OP17-081',
  zoro = 'OP17-095'
const ground = 'OP14-096',
  king = 'OP17-096',
  kong = 'OP17-098'
function setup(hand = [], enemy = []) {
  const s = engine.start(303, 0, [deck, deck])
  const p = s.seats[0],
    q = s.seats[1]
  const move = (type, i, j) => engine.step(s, { type, i, j })
  const view = (who = s.actor) => engine.decision(s, who)
  const field = (who = 0) => view(who).seats[who].field
  const unit = (id) => ({ id, rested: false, fresh: false, don: 0, costChanges: [] })
  move('keep')
  move('keep')
  move('end')
  move('end')
  p.active = 10
  p.donDeck = 0
  p.hand = hand.slice()
  q.field.push(...enemy.map(unit))
  return { s, p, q, move, view, field, unit }
}
{
  const { s, p, q, move, field, view } = setup([rodo, 'OP15-088'])
  move('play', 0)
  move('play', 0)
  move('skip')
  move('give', 2)
  assert.equal(field()[1].cost, 13)
  assert.equal(field()[2].cost, 11)
  assert(!field()[2].canBlock)
  p.field[1].costChanges = [-2]
  assert(!field()[1].canBlock)
  p.field[1].costChanges.push(1)
  assert.equal(field()[1].cost, 12)
  assert(field()[1].canBlock)
  move('end')
  move('attack', 0, 0)
  assert.deepEqual(
    view().moves.filter((a) => a.type === 'block'),
    [{ type: 'block', i: 1 }]
  )
  move('block', 1)
  assert(!field()[1].canBlock)
  assert.throws(() => move('block', 1))
  move('pass')
  assert.equal(p.life.length, 5)
  assert.equal(p.trash.pop(), rodo)
  assert.equal(s.phase, 'main')
}
{
  const { p, q, move, field } = setup(['OP15-092'])
  p.trash = Array(9).fill(nami)
  move('play', 0)
  assert(!field()[1].canBlock)
  p.trash.push(rodo)
  assert(field()[1].canBlock)
  assert.equal(field()[1].power, 9000)
  p.trash.push(...Array(10).fill(nami))
  assert.equal(field()[0].power, 5000)
  move('end')
  assert.equal(field()[0].power, 7000)
  p.trash.push(...Array(10).fill(nami))
  assert.equal(field()[1].power, 10000)
  p.trash.length = 9
  assert.equal(field()[0].power, 5000)
  assert(!field()[1].canBlock)
}
{
  const { s, p, q, move, view, field } = setup([usopp], [rodo])
  p.deck.unshift(nami, ground, gerd)
  move('play', 0)
  assert.deepEqual(view().look, [nami, ground, gerd])
  assert.equal(view(1).look, undefined)
  assert.throws(() => move('pick', 1))
  move('pick', 2)
  assert.deepEqual(p.hand, [gerd])
  assert.deepEqual(p.trash, [nami, ground])
  assert.equal(field()[1].power, 5000)
  move('play', 0)
  move('skip')
  assert.equal(field()[2].cost, 14)
}
{
  const { p, move, field, view } = setup(['EB05-047', gerd, usopp])
  p.trash = [rodo]
  move('play', 0)
  move('pick', 0)
  move('pick', 1)
  assert.equal(field()[2].id, gerd)
  move('pick', 0)
  assert.equal(view().effect.kind, 'retrieve')
  move('pick', 1)
  assert.deepEqual(p.hand, [usopp])
}
{
  const { s, p, q, move, field, view } = setup(['OP17-119'], [rodo, zoro, usopp])
  q.trash = [nami, gerd, rodo]
  move('play', 0)
  assert.throws(() => move('pick', 2))
  move('pick', 12)
  assert.equal(s.actor, 1)
  move('pick', 2)
  const publicTrash = view(0).seats[1].trash
  move('pick', 1)
  move('pick', 0)
  assert.equal(view(0).effect, undefined)
  assert.deepEqual(view(0).seats[1].trash, publicTrash)
  move('pick', 2)
  assert.deepEqual(q.deck.slice(-3), [gerd, nami, rodo])
  assert.deepEqual(q.trash, [usopp])
  assert.equal(q.field[2].id, zoro)
  move('end')
  assert.equal(field()[1].power, 11000)
}
{
  const { p, q, move, field } = setup([ground, kong], [rodo, zoro, usopp])
  q.trash = [rodo, gerd, nami]
  move('play', 0)
  move('pay')
  move('pick', 2)
  assert.equal(field(1)[2].power, 2000)
  assert.equal(p.active, 7)
  move('play', 0)
  move('pay')
  move('pick', 12)
  assert.equal(p.active, 0)
  assert.deepEqual(q.trash.slice(-2), [usopp, zoro])
  assert.equal(q.field[1].id, rodo)
}
{
  const { s, p, q, move, view } = setup([], [rodo])
  q.hand = [ground, king, kong]
  q.trash = Array(9).fill(nami)
  move('attack', 0, 0)
  assert.throws(() => move('counter', 0, 0))
  move('pass')
  assert.equal(s.phase, 'counter')
  assert.equal(view().moves.find((m) => m.i === 0).amount, 4000)
  move('counter', 0, 0)
  assert.equal(q.active, 1)
  move('counter', 0, 0)
  assert.equal(s.battle.counters[0], 8000)
  assert.throws(() => move('counter', 0, 0))
  move('pass')
  assert.equal(q.life.length, 5)
}
{
  const { s, p, q, move, view } = setup()
  q.life = [king]
  q.trash = [nami, ground]
  move('attack', 0, 0)
  move('pass')
  assert.equal(view(0).pending, undefined)
  const saved = clone(s)
  engine.step(saved, { type: 'take' })
  assert.equal(saved.seats[1].hand.pop(), king)
  move('activate')
  assert.throws(() => move('pick', 1))
  assert.throws(() => move('pick', 2))
  move('pick', 0)
  assert.deepEqual(q.trash, [ground, king])
  assert.equal(q.hand.pop(), nami)
  assert.equal(s.winner, null)
}
{
  const { s, p, q, move, view, field } = setup(['OP17-093', 'OP17-084'], [rodo])
  move('play', 0)
  move('skip')
  assert(field()[1].rush)
  move('play', 0)
  move('pick', 1)
  move('attack', 1, 0)
  assert.equal(s.phase, 'counter')
  move('pass')
  move('end')
  assert(!field()[1].pierce)
}
{
  const { s, p, q, move, view, field, unit } = setup(['OP14-120', nami], [usopp, rodo])
  move('play', 0)
  move('pick', 1)
  assert.equal(p.hand.length, 2)
  move('attack', 0, 0)
  move('pass')
  move('pass')
  p.field[1].rested = true
  move('end')
  assert(!view().moves.some((m) => m.type === 'attack' && m.i === 1))
  q.field.push(unit('OP14-120'))
  move('attack', 3, 1)
  move('pass')
  assert.equal(s.effect.kind, 'return')
  move('pick', 0)
  move('pick', 1)
  assert.equal(field()[1].id, 'OP14-120')
  assert(!field()[1].rested)
  move('end')
  assert(!field(1)[1].lockedUntil)
}
{
  const d = clone(custom)
  const s = engine.start(20, 1, [d, d])
  d.list[nami] = 0
  d.name = 'Changed'
  assert.deepEqual(s.decks, [custom, custom])
}
console.log(
  'Elbaph timing, current cost, Counters, protected K.O.s, private choices and snapshot tests passed'
)

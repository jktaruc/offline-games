import { errors } from './decks.mjs'
import { cards, starters } from './cards.mjs'

const copy = (x) => JSON.parse(JSON.stringify(x))
function shuffle(s, deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((s.seed / 4294967296) * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
const unit = (id) => ({ id, rest: false, fresh: true, focus: 0 })
export function start(seed, first = 0, decks = starters) {
  if (decks.length !== 2 || decks.some((d) => errors(d).length)) throw Error('Invalid deck')
  const s = {
    seed,
    first,
    turn: first,
    actor: first,
    number: 0,
    phase: 'opening',
    seats: [],
    battle: null,
    winner: null,
    reason: '',
    history: [],
    decks: copy(decks)
  }
  for (const { leader, list } of decks) {
    const deck = shuffle(
      s,
      Object.keys(list)
        .sort()
        .flatMap((id) => Array(list[id]).fill(id))
    )
    s.seats.push({
      field: [unit(leader)],
      deck,
      hand: deck.splice(0, 5),
      life: [],
      discard: [],
      focus: 0,
      max: 0,
      turns: 0,
      strikes: 0
    })
  }
  return s
}
export const currentCost = (u) => cards[u.id].cost + u.focus
export function blocker(p, u) {
  return (
    !u.rest &&
    !cards[u.id].leader &&
    (cards[u.id].skill === 'Blocker' || (cards[p.field[0].id].color === 'Tide' && currentCost(u) === 5))
  )
}
export function power(p, i, attack = false) {
  const u = p.field[i],
    c = cards[u.id]
  const spark = attack && i > 0 && cards[p.field[0].id].color === 'Ember'
  return c.power + u.focus + (spark ? 1 : 0)
}
// The only input passed to a policy. No instance IDs, random state, list snapshots or logs.
export function view(s, who) {
  return copy({
    who,
    number: s.number,
    turn: s.turn,
    phase: s.phase,
    battle: s.battle,
    seats: s.seats.map((p, i) => ({
      field: p.field,
      focus: p.focus,
      max: p.max,
      turns: p.turns,
      strikes: p.strikes,
      discard: p.discard,
      life: p.life.length,
      deck: p.deck.length,
      handSize: p.hand.length,
      ...(who === i ? { hand: p.hand } : {})
    }))
  })
}
export function legal(s) {
  if (s.winner !== null) return []
  const p = s.seats[s.actor],
    q = s.seats[1 - s.actor],
    out = []
  if (s.phase === 'opening') return [{ type: 'keep' }, { type: 'redraw' }]
  if (s.phase === 'block') {
    p.field.forEach((u, i) => {
      if (blocker(p, u)) out.push({ type: 'block', i })
    })
    return out.concat({ type: 'pass' })
  }
  if (s.phase === 'counter') {
    p.hand.forEach((id, i) => {
      if (cards[id].counter) out.push({ type: 'counter', i })
    })
    return out.concat({ type: 'pass' })
  }
  p.hand.forEach((id, i) => {
    if (cards[id].cost > p.focus) return
    if (p.field.length < 5) out.push({ type: 'play', i })
    else for (let j = 1; j <= 4; j++) out.push({ type: 'play', i, j })
  })
  p.field.forEach((u, i) => {
    if (p.focus && u.focus < 2) out.push({ type: 'attach', i })
    if (p.turns < 2 || p.strikes >= 2 || u.rest || (u.fresh && cards[u.id].skill !== 'Rush')) return
    q.field.forEach((t, j) => {
      if (!j || t.rest) out.push({ type: 'attack', i, j })
    })
  })
  return out.concat({ type: 'end' })
}
function finish(s, winner, reason) {
  Object.assign(s, { winner, reason, phase: 'done', battle: null })
}
function draw(s, i) {
  const p = s.seats[i]
  if (!p.deck.length) finish(s, 1 - i, 'No cards left to draw.')
  else p.hand.push(p.deck.shift())
}
function begin(s, i) {
  s.number++
  s.actor = s.turn = i
  s.phase = 'main'
  const p = s.seats[i]
  p.turns++
  p.focus = p.max = Math.min(10, p.max ? p.max + 2 : s.number === 1 ? 2 : 3)
  p.strikes = 0
  for (const u of p.field) Object.assign(u, { rest: false, fresh: false, focus: 0 })
  if (s.number !== 1) draw(s, i)
}
function resolve(s) {
  const { target, defense, attack } = s.battle,
    p = s.seats[s.actor]
  let result = 'The defense held.'
  if (attack >= defense) {
    if (target) {
      const id = p.field.splice(target, 1)[0].id
      p.discard.push(id)
      result = cards[id].name + ' fell.'
    } else if (!p.life.length) {
      finish(s, s.turn, 'Final strike landed at zero Life.')
      return s.reason
    } else {
      const id = p.life.shift()
      p.hand.push(id)
      result = 'Lost 1 Life.'
      if (cards[id].skill === 'Surge') {
        draw(s, s.actor)
        result += ' ' + cards[id].name + ' triggered Surge.'
      }
    }
  }
  s.battle = null
  if (s.winner === null) {
    s.actor = s.turn
    s.phase = 'main'
  }
  return result
}
// Validate before mutation, including hand, replacement and target indices.
export function step(s, action) {
  const a = legal(s).find((m) => m.type === action.type && m.i === action.i && m.j === action.j)
  if (!a) throw Error('Illegal action')
  const { type, i, j } = a,
    who = s.actor,
    p = s.seats[who],
    q = s.seats[1 - who]
  const name = (u) => cards[u.id].name
  const round = s.number
  let msg
  switch (type) {
    case 'keep':
    case 'redraw':
      if (type === 'redraw') {
        p.deck = shuffle(s, p.deck.concat(p.hand))
        p.hand = p.deck.splice(0, 5)
      }
      msg = type === 'keep' ? 'Kept opening hand.' : 'Drew a new hand.'
      if (who === s.first) s.actor = 1 - who
      else {
        s.seats.forEach((seat) => {
          seat.life = seat.deck.splice(0, 4)
        })
        begin(s, s.first)
      }
      break
    case 'end':
      msg = 'Ended the turn.'
      begin(s, 1 - who)
      break
    case 'play': {
      const id = p.hand.splice(i, 1)[0],
        c = cards[id]
      p.focus -= c.cost
      msg = 'Played ' + c.name
      if (j) {
        msg += ' over ' + name(p.field[j])
        p.discard.push(p.field[j].id)
        p.field[j] = unit(id)
      } else p.field.push(unit(id))
      if (c.skill === 'Scout') {
        draw(s, who)
        msg += ' and drew a card'
      }
      msg += '.'
      break
    }
    case 'attach':
      p.focus--
      p.field[i].focus++
      msg = 'Gave ' + name(p.field[i]) + ' +1 Focus.'
      break
    case 'attack':
      p.field[i].rest = true
      s.battle = { source: i, target: j, attack: power(p, i, true), defense: power(q, j) }
      p.strikes++
      msg = name(p.field[i]) + ' attacked ' + name(q.field[j]) + ' for ' + s.battle.attack + '.'
      s.actor = 1 - who
      s.phase = q.field.some((u) => blocker(q, u)) ? 'block' : 'counter'
      break
    case 'block':
      p.field[i].rest = true
      s.battle.target = i
      s.battle.defense = power(p, i)
      msg = name(p.field[i]) + ' blocked.'
      s.phase = 'counter'
      break
    case 'counter': {
      const id = p.hand.splice(i, 1)[0]
      p.discard.push(id)
      s.battle.defense += cards[id].counter
      msg = cards[id].name + ' added +' + cards[id].counter + ' defense.'
      break
    }
    case 'pass':
      if (s.phase === 'block') {
        s.phase = 'counter'
        msg = 'Passed Block.'
      } else msg = resolve(s)
      break
  }
  s.history.unshift({ who, msg, turn: round })
  s.history.length = Math.min(60, s.history.length)
  return msg
}

import { cards } from './cards.mjs'
import { power, blocker } from './engine.mjs'

// No game state or access to the random stream. Equal scores keep engine order.
export function choose(v, moves, style = 'Aggressive') {
  const aggressive = style === 'Aggressive',
    defensive = style === 'Defensive'
  const p = v.seats[v.who],
    q = v.seats[1 - v.who],
    b = v.battle
  const of = (t) => moves.filter((m) => m.type === t)
  const best = (xs, score) => xs.reduce((a, x) => (!a || score(x) > score(a) ? x : a), null)
  const act = (action, why) => ({ action, why })
  const pass = of('pass')[0]
  const hand = p.hand.map((id) => cards[id])
  if (v.phase === 'opening') {
    const keep = hand.some((c) => c.cost <= 2) && hand.some((c) => c.power >= 4)
    return act(
      of(keep ? 'keep' : 'redraw')[0],
      keep ? 'Early play and a threat' : 'Looking for a stronger opening'
    )
  }
  if (b) {
    const need = b.attack - b.defense + 1
    if (need <= 0) return act(pass, 'Already safe')
    const urgent = !b.target && p.life === 0
    const counters = of('counter')
    if (v.phase === 'block') {
      const blocks = of('block')
      const wall = best(
        blocks.filter((m) => power(p, m.i) > b.attack),
        (m) => power(p, m.i)
      )
      if (wall) return act(wall, 'Absorb the hit safely')
      const chump = best(blocks, (m) => -power(p, m.i))
      if (
        chump &&
        (urgent || power(p, chump.i) < (b.target ? b.defense : defensive ? 7 : aggressive ? 5 : 6))
      )
        return act(chump, 'Shield a more valuable target')
    } else {
      const values = counters.map((m) => hand[m.i].counter).sort((a, b) => b - a)
      const budget = urgent ? values.length : b.target && b.defense < 4 ? 0 : p.life < 2 || defensive ? 2 : 1
      if (values.slice(0, budget).reduce((a, x) => a + x, 0) >= need) {
        return act(
          best(counters, (m) => {
            const c = hand[m.i]
            return Math.min(need, c.counter) * 100 - c.counter * 10 - c.power
          }),
          urgent ? 'Stop the final strike' : 'Save the target'
        )
      }
    }
    return act(pass, urgent ? 'No way to stop the strike' : 'Conserve resources')
  }
  const plays = of('play'),
    attacks = of('attack'),
    boosts = of('attach')
  const playValue = (m) => {
    const c = hand[m.i],
      old = m.j ? p.field[m.j] : null
    const rush = c.skill === 'Rush' && p.turns > 1 && p.strikes < 2
    const value = c.power + (rush ? (aggressive ? 2 : 1) : 0) + (c.skill === 'Scout' ? 1 : 0)
    const guard = c.skill === 'Blocker' || (cards[p.field[0].id].color === 'Tide' && c.cost === 5)
    return value + (guard && defensive ? 2 : 0) - (old ? power(p, m.j) + (old.rest ? 1 : 3) : 0)
  }
  const play = best(plays, playValue)
  const score = (m) => {
    const base = power(p, m.i, true),
      target = power(q, m.j)
    const potential = base + Math.min(p.focus, 2 - p.field[m.i].focus)
    if (potential < target) return -100
    const priority = m.j ? target : q.life === 0 ? 25 : aggressive ? 8 : defensive ? 3 : 5
    return priority + Math.min(2, base - target) - (blocker(p, p.field[m.i]) ? (defensive ? 4 : 0.5) : 0)
  }
  const strike = best(attacks, score)
  const lethal = strike && score(strike) > 15
  if (play && playValue(play) > 0 && !lethal && (!strike || p.field.length < 4 || score(strike) < 0))
    return act(play, hand[play.i].skill === 'Rush' ? 'Add an immediate attacker' : 'Build the field')
  if (strike && score(strike) > 0) {
    const boost = boosts.find((m) => m.i === strike.i)
    if (boost && power(p, strike.i, true) <= power(q, strike.j) + (aggressive || lethal ? 1 : 0))
      return act(boost, 'Force a larger counter')
    return act(strike, strike.j ? 'Remove a threat' : 'Pressure Life')
  }
  if (play && playValue(play) > 0) return act(play, 'Upgrade the field')
  const reinforcement = (m) => {
    const u = p.field[m.i]
    if (u.rest) return -1
    if (!m.i) return 3
    if (blocker(p, u)) return blocker(p, { ...u, focus: u.focus + 1 }) ? 2 : -1
    return blocker(p, { ...u, focus: u.focus + 1 }) ? 4 : 1
  }
  const guard = best(boosts, reinforcement)
  if (guard && reinforcement(guard) > 0) return act(guard, 'Strengthen defense')
  return act(of('end')[0], 'No stronger play')
}

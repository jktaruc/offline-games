// The caller provides a seat-specific decision, never the match or either list.
export function choose(view, catalog, style = 'Aggressive') {
  const { who, seats, moves, battle } = view
  const me = seats[who],
    them = seats[1 - who]
  const attacking = style === 'Aggressive',
    defending = style === 'Defensive'
  const all = (type) => moves.filter((m) => m.type === type)
  const best = (xs, value) => xs.reduce((a, x) => (!a || value(x) > value(a) ? x : a), null)
  const hand = me.hand.map((id) => catalog[id])
  const play = (move, reason) => ({ move, reason })
  const pass = all('pass')[0]
  switch (view.phase) {
    case 'opening': {
      const keep = hand.some((c) => !c.event && c.cost <= 2) && hand.some((c) => c.power >= 4000)
      return play(
        all(keep ? 'keep' : 'redraw')[0],
        keep ? 'Keep an early play and an attacker.' : 'Look for an early play.'
      )
    }
    case 'effect': {
      const { kind } = view.effect
      const skip = all('skip')[0],
        pay = all('pay')[0],
        options = all('pick')
      const value = (c) =>
        c.power / 2 +
        (c.counter || c.amount || 0) +
        (c.giant ? 2400 : 0) +
        (c.boost ? 1200 : 0) -
        (c.cost > me.active + 3 ? 1400 : 0)
      const take = (m, reason) => play(m || skip, m ? reason : 'Decline the optional effect.')
      switch (kind) {
        case 'mill':
          return take(me.deck > 7 && pay, 'Fill the trash for a possible replay.')
        case 'event':
          return take(pay, 'Pay the additional DON!! for removal.')
        case 'nami':
        case 'gerd':
        case 'ripley':
        case 'discard':
        case 'return': {
          if (kind === 'nami' && me.deck <= 4) return take(null)
          const worst = best(
            options,
            (m) =>
              -value(catalog[m.ref]) +
              (kind === 'ripley' && catalog[m.ref].cost <= 2 && !catalog[m.ref].event ? 8000 : 0)
          )
          if (!worst) return take(null)
          if (
            kind === 'gerd' &&
            !me.trash.some(
              (x) =>
                !catalog[x].event &&
                catalog[x].name !== 'Gerd' &&
                value(catalog[x]) > value(catalog[worst.ref])
            )
          )
            return take(null)
          return take(worst, 'Trade a hand card for the effect.')
        }
        case 'protect':
          return take(
            best(options, (m) => me.field[m.i].power),
            'Keep a Character on the table.'
          )
        case 'bottom':
          return take(
            best(options, (m) => catalog[m.ref].cost),
            'Recycle a card for Zoro.'
          )
        case 'replace':
          return take(
            best(options, (m) => -me.field[m.i].power),
            'Make room for a Character.'
          )
        case 'pierce':
          return take(
            best(options, (m) => (me.field[m.i].rested ? -1 : me.field[m.i].power)),
            'Bypass opposing Blockers.'
          )
        case 'loki':
        case 'kong':
          return take(
            best(options, (m) => m.indices.reduce((sum, i) => sum + them.field[i].power + 2000, 0)),
            'Remove opposing attackers.'
          )
        case 'negate':
        case 'lock':
        case 'franky':
        case 'weaken':
          return take(
            best(
              options,
              (m) =>
                them.field[m.i].power +
                (kind === 'weaken' && them.field[m.i].rested ? 7000 : 0) +
                (kind === 'negate' && catalog[m.ref].protect ? 10000 : 0)
            ),
            'Disrupt an opposing Character.'
          )
        case 'revive':
          if (me.field.length === 6 && me.field.slice(1).every((u) => u.power > 5000)) return take(null)
          return take(
            best(
              options.filter((m) => me.deck > 5 || !['search', 'cycle'].includes(catalog[m.ref].onPlay)),
              (m) => value(catalog[m.ref])
            ),
            'Play a low-cost Character from trash.'
          )
        default:
          return take(
            best(options, (m) => value(catalog[m.ref])),
            'Add a useful card to hand.'
          )
      }
    }
    case 'trigger':
      if (!me.trash.some((x) => catalog[x].traits?.includes('Elbaph')) && catalog[view.pending].event)
        return play(all('take')[0], 'Keep the Event for later.')
      return play(all('activate')[0], 'Use the Life trigger.')
    case 'block':
    case 'counter': {
      const target = me.field[battle.target]
      const needed = them.field[battle.source].power - target.power + 1
      const lethal = !battle.target && me.life === 0
      if (needed <= 0) return play(pass, 'Defense is already high enough.')
      if (view.phase === 'block') {
        const cheap = best(all('block'), (m) => -me.field[m.i].power)
        const safe = all('block').find((m) => me.field[m.i].power > them.field[battle.source].power)
        if (safe) return play(safe, 'Block without losing a Character.')
        if (cheap && (lethal || me.field[cheap.i].power < target.power || defending))
          return play(cheap, 'Protect the target.')
      } else {
        const options = all('counter')
          .filter((m) => m.j === battle.target)
          .sort((a, b) => b.amount - a.amount)
        const max = lethal ? options.length : defending || me.life <= 1 || battle.target ? 2 : 1
        let don = me.active,
          total = 0,
          used = 0
        for (const m of options) {
          if (hand[m.i].event && !don) continue
          if (hand[m.i].event) don--
          total += m.amount
          if (++used >= max) break
        }
        if (total >= needed) {
          const pick = best(
            options,
            (m) => Math.min(needed, m.amount) * 100 - m.amount * 2 - hand[m.i].power / 2
          )
          return play(pick, 'Raise defense above the attacking power.')
        }
      }
      return play(pass, 'Save resources for another battle.')
    }
    case 'main': {
      const value = (m) => {
        const c = hand[m.i]
        if (c.event) {
          const valid =
            me.active >= c.cost + c.pay &&
            them.field.some(
              (u, k) =>
                k && (c.main === 'kong' ? u.cost <= 6 : catalog[u.id].protect && !u.negated && u.cost <= 5)
            )
          return valid && (c.main !== 'kong' || seats.some((p) => p.field.some((x) => x.cost >= 12)))
            ? 6500
            : -Infinity
        }
        if (me.deck <= 5 && ['cycle', 'luffy', 'search'].includes(c.onPlay)) return -Infinity
        const guard =
          (c.giant || c.extra >= 12 || c.keywords?.includes('Blocker')) &&
          (defending || !me.field.some((x) => x.canBlock))
        const rush = attacking && (c.rushIfTall || c.keywords?.includes('Rush'))
        return (
          c.power +
          (c.boost && seats.some((p) => p.field.some((x) => x.cost >= 12)) ? 3000 : 0) +
          (guard || rush ? 2000 : 0) -
          (m.j ? me.field[m.j].power + 1000 : 0)
        )
      }
      const recruit = best(all('play'), value)
      const reserve = defending && them.life > 0 && me.field.filter((u) => u.canBlock).length === 1
      const strike = best(
        all('attack').filter((m) => !reserve || !me.field[m.i].canBlock),
        (m) => {
          const gap = me.field[m.i].power - them.field[m.j].power
          if (gap + me.active * 1000 < 0) return -Infinity
          const priority = m.j
            ? them.field[m.j].power
            : them.life === 0
              ? 30000
              : attacking
                ? 9000
                : defending
                  ? 3000
                  : 5000
          return priority + Math.min(gap, 2000) - (defending && me.field[m.i].canBlock ? 3000 : 0)
        }
      )
      const useful = strike && me.field[strike.i].power + me.active * 1000 >= them.field[strike.j].power
      if (recruit && value(recruit) > 0 && (!useful || (them.life > 0 && me.field.length < 4)))
        return play(recruit, hand[recruit.i].event ? 'Use a Main effect.' : 'Develop the Character area.')
      if (useful) {
        const give = all('give').find((m) => m.i === strike.i)
        if (give && me.field[strike.i].power <= them.field[strike.j].power + (attacking ? 1000 : 0))
          return play(give, 'Increase the attack with DON!!.')
        return play(strike, strike.j ? 'Attack a rested Character.' : 'Pressure the opposing Leader.')
      }
      return play(
        all('end')[0],
        me.active && hand.some((c) => c.event)
          ? 'Keep DON!! ready for Counters.'
          : me.field.some((u) => u.canBlock)
            ? 'Keep a Blocker active.'
            : 'No useful attacks or plays remain.'
      )
    }
    default:
      throw Error('No decision expected')
  }
}

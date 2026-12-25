// Corresponding sections refer to the supplied English Comprehensive Rules v1.2.2.
// Card definitions and the format are injected. No fallback card data.
const copy = (x) => JSON.parse(JSON.stringify(x))
const unit = (id) => ({ id, rested: false, fresh: true, don: 0, costChanges: [] })

// 1-3-6-2. Preserve intermediate negatives. A DON!! is not a cost modifier.
export function currentCost(base, changes) {
  return Math.max(
    0,
    changes.reduce((n, change) => n + change, base)
  )
}

function shuffle(s, items) {
  for (let i = items.length - 1; i > 0; --i) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((s.seed * (i + 1)) / 4294967296)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function rules(catalog, format) {
  const card = (id) => (Object.hasOwnProperty.call(catalog, id) ? catalog[id] : null)
  const keyword = (u, k) => !u.negated && card(u.id).keywords?.includes(k) === true

  // 5-1. The caller supplies a closed, reviewed pool and any format-specific exclusions.
  function errors(d) {
    const reasons = []
    const leader = card(d.leader)
    if (!leader?.leader) reasons.push('Unsupported Leader: ' + d.leader)
    if (!format) reasons.push('No verified format supplied.')
    if (format && !format.pool.includes(d.leader)) reasons.push('Leader unavailable in ' + format.name)
    let count = 0
    for (const [id, n] of Object.entries(d.list)) {
      const c = card(id)
      if (!c || c.leader) reasons.push('Unsupported main-deck entry: ' + id)
      else if (leader?.leader && !c.colors.some((color) => leader.colors.includes(color)))
        reasons.push(id + ' does not match the Leader’s colors.')
      if (format && !format.pool.includes(id)) reasons.push(id + ' is outside ' + format.name + '.')
      const limit = format?.limits?.[id] ?? 4
      if (!Number.isInteger(n) || n < 1 || n > limit)
        reasons.push(id + ' has an invalid quantity (limit ' + limit + ').')
      count += n
    }
    if (count !== 50) reasons.push('Expected 50 cards, found ' + count + '.')
    for (const ids of format?.incompatible ?? []) {
      if (ids.every((id) => d.leader === id || d.list[id]))
        reasons.push('Cannot combine ' + ids.join(' and ') + '.')
    }
    return reasons
  }

  function start(seed, first, decks) {
    if (![0, 1].includes(first) || decks.length !== 2) throw Error('Choose two decks and a starting seat.')
    const issues = decks.flatMap(errors)
    if (issues.length) throw Error(issues.join(' '))
    const s = {
      seed,
      first,
      actor: first,
      turn: first,
      number: 0,
      phase: 'opening',
      winner: null,
      decks: copy(decks),
      battle: null,
      reason: '',
      seats: []
    }
    for (const d of decks) {
      const deck = shuffle(
        s,
        Object.keys(d.list)
          .sort()
          .flatMap((id) => Array(d.list[id]).fill(id))
      )
      s.seats.push({
        field: [unit(d.leader)],
        hand: deck.splice(0, 5),
        life: [],
        deck,
        trash: [],
        donDeck: 10,
        active: 0,
        rested: 0,
        turns: 0
      })
    }
    return s
  }

  function finish(s, loser, reason) {
    Object.assign(s, { phase: 'done', winner: 1 - loser, battle: null, reason })
  }
  function draw(s, i) {
    const p = s.seats[i]
    p.hand.push(p.deck.shift())
    if (!p.deck.length) finish(s, i, 'Deck empty') // 9-2-1-2. Immediate, even after a successful draw.
  }
  function begin(s, i) {
    for (const side of s.seats)
      for (const u of side.field) {
        delete u.pierce
        delete u.mod
        delete u.negated
        if (u.lockedUntil <= s.number) delete u.lockedUntil
      }
    s.number++
    s.turn = s.actor = i
    s.phase = 'main'
    const p = s.seats[i]
    p.turns++
    // 6-2 through 6-4. Attached DON!! stay on a card during the opponent's turn.
    for (const u of p.field) {
      p.rested += u.don
      u.don = 0
      u.rested = u.fresh = false
    }
    p.active += p.rested
    p.rested = 0
    if (s.number > 1) draw(s, i)
    if (s.winner !== null) return
    const add = Math.min(s.number === 1 ? 1 : 2, p.donDeck)
    p.donDeck -= add
    p.active += add
  }
  // Continuous effects are evaluated at the point of use. Costs in the trash
  // and hand come from the printed record, even for a former Blocker.
  const printed = (u) => (u.negated ? {} : card(u.id))
  const trait = (c, t) => c.traits?.split(' / ').includes(t)
  function cost(p, u) {
    const c = printed(u)
    const gain =
      c.giant && trait(card(p.field[0].id), 'Elbaph')
        ? 12
        : c.thresholds && p.trash.length >= 10
          ? 10
          : c.extra || 0
    return currentCost(card(u.id).cost, [gain, ...u.costChanges])
  }
  const tall = (s) => s.seats.some((p) => p.field.some((u, i) => i && cost(p, u) >= 12))
  const rush = (s, u) => keyword(u, 'Rush') || !!(printed(u).rushIfTall && tall(s))
  function power(s, who, index) {
    const p = s.seats[who],
      u = p.field[index],
      c = printed(u)
    const own = who === s.turn
    let n = card(u.id).power
    if (c.thresholds && p.trash.length >= 10) n = 9000 + (p.trash.length >= 30 ? 1000 : 0)
    if (!index && !own && p.trash.length >= 20 && p.field.some((x) => printed(x).thresholds)) n = 7000
    if (c.boost && tall(s)) n += 3000
    return n + (u.mod || 0) + (own ? 1000 * u.don : (c.defense || 0) + (s.battle?.counters[index] || 0))
  }
  function guard(p, u) {
    return (
      u !== p.field[0] &&
      (keyword(u, 'Blocker') || !!card(p.field[0].id).grantsBlocker?.(card(u.id), cost(p, u)))
    )
  }
  const blocker = (p, u) => !u.rested && guard(p, u)
  function leave(p, index) {
    const [u] = p.field.splice(index, 1)
    p.trash.push(u.id)
    p.rested += u.don
    return u
  }
  function spend(p, n) {
    p.active -= n
    p.rested += n
  }
  function counterPower(s, p, c) {
    if (!c.event) return c.counter
    // 2-7-3 and 7-1-3. The Event itself enters trash before resolution.
    if ((c.condition === 'trash' && p.trash.length + 1 < 10) || (c.condition === 'tall' && !tall(s))) return 0
    return c.amount
  }
  function main(s) {
    delete s.effect
    if (s.winner !== null) return
    s.actor = s.turn
    s.phase = 'main'
  }
  // All multi-step choices live in the save, including replacement costs.
  function ask(s, id, kind, data = {}) {
    if (s.winner !== null) return
    s.phase = 'effect'
    s.effect = { id, kind, ...data }
  }
  function deploy(s, id, slot) {
    const p = s.seats[s.actor]
    if (slot) leave(p, slot)
    p.field.splice(slot || p.field.length, 0, unit(id))
    const k = card(id).onPlay
    if (!k || (['pierce', 'weaken', 'franky'].includes(k) && !tall(s))) return main(s)
    if (k === 'cycle' || k === 'luffy') {
      draw(s, s.actor)
      if (s.winner !== null) return
      if (k === 'cycle') {
        draw(s, s.actor)
        return ask(s, id, 'discard', { left: 2 })
      }
      return ask(s, id, 'revive')
    }
    ask(s, id, k)
  }
  const subset = (mask) => [1, 2, 3, 4, 5].filter((i) => mask & (1 << i))
  function choices(s) {
    const p = s.seats[s.actor],
      q = s.seats[1 - s.actor]
    const { kind, id, targets } = s.effect
    const out = []
    const pick = (i, ref, zone) => out.push({ type: 'pick', i, ref, zone })
    const each = (zone, items, ok) =>
      items.forEach((ref, i) => {
        if (ok(card(ref), i)) pick(i, ref, zone)
      })
    const unitChoices = (side, zone, ok) =>
      side.field.forEach((u, i) => {
        if (i && ok(u, i)) pick(i, u.id, zone)
      })
    const c = card(id)
    switch (kind) {
      case 'search':
        each('look', p.deck.slice(0, 3), (x) => trait(x, 'Elbaph'))
        break
      case 'nami':
        each('hand', p.hand, (x) => trait(x, 'Elbaph'))
        break
      case 'discard':
      case 'gerd':
      case 'ripley':
      case 'return':
        each('hand', p.hand, () => true)
        break
      case 'recover':
        each('trash', p.trash, (x) => trait(x, 'Elbaph'))
        break
      case 'retrieve':
        each('trash', p.trash, (x) => !x.event && x.cost <= 8 && x.name !== 'Gerd')
        break
      case 'revive':
        each(
          'trash',
          p.trash,
          (x) => !x.event && x.cost <= 2 && (c.onPlay !== 'mill' || trait(x, 'Straw Hat Crew'))
        )
        break
      case 'replace':
      case 'pierce':
        unitChoices(p, 'own', () => true)
        break
      case 'lock':
      case 'negate':
      case 'franky':
      case 'weaken':
        unitChoices(
          q,
          'enemy',
          (u) => cost(q, u) <= { lock: 9, negate: 5, franky: 2, weaken: Infinity }[kind]
        )
        break
      case 'mill':
        if (p.deck.length >= 3) out.push({ type: 'pay' })
        break
      case 'event':
        if (p.active >= c.pay) out.push({ type: 'pay' })
        break
      case 'loki':
      case 'kong':
        for (let mask = 2; mask < 1 << q.field.length; mask += 2) {
          const indices = subset(mask),
            costs = indices.map((i) => cost(q, q.field[i]))
          if (
            kind === 'loki'
              ? costs.reduce((a, b) => a + b, 0) <= 4
              : indices.length <= 2 && costs.every((n) => n <= 6)
          )
            out.push({ type: 'pick', i: mask, zone: 'group', indices })
        }
        break
      case 'protect':
        unitChoices(p, 'own', (_, i) => targets.includes(i))
        break
      case 'bottom':
        each('trash', p.trash, (_, i) => !s.effect.order.includes(i))
        break
      default:
        throw Error('Unknown effect ' + kind)
    }
    if (!['discard', 'bottom', 'replace'].includes(kind)) out.push({ type: 'skip' })
    return out
  }

  // Select simultaneous K.O.s using current costs before changing either field.
  // Zoro replaces a removal, never a battle loss or a full-field substitution.
  function remove(s, id, targets) {
    const p = s.seats[s.actor]
    if (targets.length && p.trash.length >= 3 && p.field.some((u) => printed(u).protect))
      return ask(s, id, 'protect', { targets })
    for (const i of targets.slice().sort((a, b) => b - a)) leave(p, i)
    main(s)
  }
  function effect(s, a) {
    const { id, kind, left, targets, index } = s.effect,
      c = card(id)
    const who = s.actor,
      p = s.seats[who],
      q = s.seats[1 - who]
    const i = a.i,
      yes = a.type !== 'skip'
    const discard = () => p.trash.push(p.hand.splice(i, 1)[0])
    switch (kind) {
      case 'search': {
        const seen = p.deck.splice(0, 3)
        if (yes) p.hand.push(seen.splice(i, 1)[0])
        p.trash.push(...seen)
        if (!p.deck.length) return finish(s, who, 'Deck empty')
        break
      }
      case 'discard':
        discard()
        if (left > 1) return ask(s, id, kind, { left: left - 1 })
        break
      case 'nami':
      case 'gerd':
      case 'ripley':
      case 'return':
        if (!yes) break
        discard()
        if (kind === 'nami') {
          draw(s, who)
          if (s.winner === null) draw(s, who)
          break
        }
        if (kind === 'return') return deploy(s, p.trash.splice(index, 1)[0])
        return ask(s, id, kind === 'gerd' ? 'retrieve' : 'revive')
      case 'retrieve':
      case 'recover':
        if (yes) p.hand.push(p.trash.splice(i, 1)[0])
        if (kind === 'recover') {
          p.trash.push(id)
          delete s.pending
          delete s.effect
          return damage(s)
        }
        break
      case 'mill':
        if (!yes) break
        p.trash.push(...p.deck.splice(0, 3))
        if (!p.deck.length) return finish(s, who, 'Deck empty')
        return ask(s, id, 'revive')
      case 'revive':
        if (!yes) break
        if (p.field.length === 6) return ask(s, id, 'replace', { index: i })
        return deploy(s, p.trash.splice(i, 1)[0])
      case 'replace':
        return deploy(s, p.trash.splice(index, 1)[0], i)
      case 'pierce':
        if (yes) p.field[i].pierce = true
        break
      case 'weaken':
        if (yes) q.field[i].mod = (q.field[i].mod || 0) - 3000
        break
      case 'negate':
        if (yes) q.field[i].negated = true
        break
      case 'lock':
        if (yes) q.field[i].lockedUntil = s.number + (who === s.turn ? 1 : 0)
        if (q.field.some((u, k) => k && (cost(q, u) === 0 || cost(q, u) >= 8))) draw(s, who)
        break
      case 'event':
        if (!yes) break
        spend(p, c.pay)
        if (c.main !== 'kong' || tall(s)) return ask(s, id, c.main)
        break
      case 'franky':
      case 'loki':
      case 'kong':
        if (!yes) break
        s.actor = 1 - who
        return remove(s, id, a.indices || [i])
      case 'protect':
        if (yes) return ask(s, id, 'bottom', { left: 3, order: [], targets: targets.filter((k) => k !== i) })
        for (const k of targets.slice().sort((a, b) => b - a)) leave(p, k)
        break
      case 'bottom':
        // 3-1-8. Keep order private and move the three cards simultaneously.
        s.effect.order.push(i)
        if (--s.effect.left) return
        p.deck.push(...s.effect.order.map((k) => p.trash[k]))
        p.trash = p.trash.filter((_, k) => !s.effect.order.includes(k))
        return remove(s, id, targets)
    }
    main(s)
  }
  function legal(s) {
    if (s.winner !== null) return []
    const p = s.seats[s.actor],
      q = s.seats[1 - s.actor],
      out = []
    switch (s.phase) {
      case 'effect':
        return choices(s)
      case 'opening':
        return [{ type: 'keep' }, { type: 'redraw' }]
      case 'block':
        p.field.forEach((u, i) => {
          if (i !== s.battle.target && blocker(p, u)) out.push({ type: 'block', i })
        })
        return out.concat({ type: 'pass' })
      case 'counter':
        p.hand.forEach((id, i) => {
          const c = card(id)
          if (c.event && p.active < c.cost) return
          const amount = counterPower(s, p, c)
          if (amount)
            p.field.forEach((_, j) => {
              if (!c.event || c.condition || j === 0) out.push({ type: 'counter', i, j, amount })
            })
          if (c.event && c.condition) out.push({ type: 'counter', i, j: -1, amount: 0 })
        })
        return out.concat({ type: 'pass' })
      case 'trigger':
        return [{ type: 'activate' }, { type: 'take' }]
      case 'main':
        p.hand.forEach((id, i) => {
          if (card(id).cost > p.active) return
          if (card(id).event) {
            if (card(id).main) out.push({ type: 'play', i })
            return
          }
          if (p.field.length < 6) out.push({ type: 'play', i })
          else for (let j = 1; j <= 5; j++) out.push({ type: 'play', i, j })
        })
        p.field.forEach((u, i) => {
          if (p.active) out.push({ type: 'give', i })
          if (p.turns === 1 || u.rested || u.lockedUntil >= s.number) return
          q.field.forEach((v, j) => {
            if (j && !v.rested) return
            if (u.fresh && !rush(s, u) && !(j && keyword(u, 'Rush: Character'))) return
            out.push({ type: 'attack', i, j })
          })
        })
        return out.concat({ type: 'end' })
      default:
        throw Error('Unexpected phase')
    }
  }

  function endBattle(s) {
    s.battle = null
    s.phase = 'main'
    s.actor = s.turn
  }

  // 4-6, 7-1-4, 8-6-2 and 10-1. Pause damage for the Life owner's private decision.
  function damage(s) {
    const defender = s.seats[s.actor],
      b = s.battle
    const source = s.seats[s.turn].field[b.source]
    while (b.remaining > 0) {
      if (!defender.life.length) return endBattle(s)
      const id = defender.life.shift()
      b.remaining--
      if (keyword(source, 'Banish')) defender.trash.push(id)
      else if (card(id).trigger) {
        s.pending = id
        s.phase = 'trigger'
        return
      } else defender.hand.push(id)
    }
    endBattle(s)
  }
  function resolve(s) {
    const { source, target } = s.battle
    if (power(s, s.turn, source) < power(s, s.actor, target)) return endBattle(s)
    if (target) {
      const who = s.actor,
        p = s.seats[who]
      const u = leave(p, target)
      endBattle(s)
      if (printed(u).revives && p.hand.length) {
        s.actor = who
        ask(s, u.id, 'return', { index: p.trash.length - 1 })
      }
      return
    }
    if (!s.seats[s.actor].life.length) return finish(s, s.actor, 'Damage at zero Life')
    s.battle.remaining = keyword(s.seats[s.turn].field[source], 'Double Attack') ? 2 : 1
    damage(s)
  }
  function step(s, action) {
    const a = legal(s).find((m) => m.type === action.type && m.i === action.i && m.j === action.j)
    if (!a) throw Error('Illegal action')
    const { type, i, j } = a,
      who = s.actor,
      p = s.seats[who],
      q = s.seats[1 - who]
    if (s.phase === 'effect') return effect(s, a)
    switch (type) {
      case 'keep':
      case 'redraw':
        if (type === 'redraw') {
          p.deck = shuffle(s, p.deck.concat(p.hand))
          p.hand = p.deck.splice(0, 5)
        }
        if (who === s.first) s.actor = 1 - who
        else {
          for (const seat of s.seats) {
            // 5-2-1-7. Index zero is the top in both arrays.
            seat.life = seat.deck.splice(0, card(seat.field[0].id).life).reverse()
          }
          begin(s, s.first)
        }
        break
      case 'end':
        begin(s, 1 - who)
        break
      case 'give':
        p.active--
        p.field[i].don++
        break
      case 'play': {
        const [id] = p.hand.splice(i, 1)
        spend(p, card(id).cost)
        if (card(id).event) {
          p.trash.push(id)
          return ask(s, id, 'event')
        }
        return deploy(s, id, j)
      }
      case 'attack':
        p.field[i].rested = true
        s.actor = 1 - who
        s.battle = { source: i, target: j, counters: {} }
        s.phase =
          !p.field[i].pierce && !keyword(p.field[i], 'Unblockable') && q.field.some((u) => blocker(q, u))
            ? 'block'
            : 'counter'
        break
      case 'block':
        p.field[i].rested = true
        s.battle.target = i
        s.phase = 'counter'
        break
      case 'counter': {
        const [id] = p.hand.splice(i, 1)
        p.trash.push(id)
        const c = s.battle.counters
        if (card(id).event) spend(p, card(id).cost)
        if (j >= 0) c[j] = (c[j] || 0) + a.amount
        break
      }
      case 'pass':
        if (s.phase === 'block') s.phase = 'counter'
        else resolve(s)
        break
      case 'activate':
      case 'take': {
        const id = s.pending
        if (type === 'activate' && card(id).trigger === 'recover') return ask(s, id, 'recover')
        delete s.pending
        if (type === 'take') p.hand.push(id)
        else {
          card(id).trigger({ draw: () => draw(s, who) })
          p.trash.push(id)
        }
        if (s.winner === null) damage(s)
        break
      }
    }
  }

  // Use this boundary for both the AI and player. Never return a reference into state.
  function decision(s, who) {
    return copy({
      who,
      turn: s.turn,
      number: s.number,
      phase: s.phase,
      winner: s.winner,
      battle: s.battle,
      effect: who === s.actor ? s.effect : undefined,
      look: who === s.actor && s.effect?.kind === 'search' ? s.seats[who].deck.slice(0, 3) : undefined,
      pending: who === s.actor ? s.pending : undefined,
      moves: who === s.actor ? legal(s) : [],
      seats: s.seats.map((p, i) => ({
        field: p.field.map((u, k) => ({
          ...u,
          power: power(s, i, k),
          cost: k ? cost(p, u) : 0,
          blocker: guard(p, u),
          canBlock: blocker(p, u),
          rush: rush(s, u)
        })),
        turns: p.turns,
        active: p.active,
        rested: p.rested,
        donDeck: p.donDeck,
        trash: p.trash,
        deck: p.deck.length,
        life: p.life.length,
        handSize: p.hand.length,
        hand: i === who ? p.hand : undefined
      }))
    })
  }
  return { start, step, decision, errors }
}

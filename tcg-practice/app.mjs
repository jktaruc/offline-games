import { editor } from './builder.mjs'
import { errors } from './decks.mjs'
import { cards, starters, text } from './cards.mjs'
import { legal, step, start, power, blocker, currentCost, view } from './engine.mjs'
import { choose } from './policy.mjs'
import { icon } from './icons.mjs'

const app = document.querySelector('#app'),
  overlay = document.querySelector('#overlay')
const key = 'ronin-tcg-1/'
function read(k, def) {
  try {
    return JSON.parse(localStorage.getItem(key + k)) || def
  } catch {
    return def
  }
}
function save(k, value) {
  try {
    localStorage.setItem(key + k, JSON.stringify(value))
    return true
  } catch {
    document.querySelector('#notice').textContent = 'Storage unavailable. Changes last for this session only.'
    return false
  }
}
const pref = read('settings', {
  hints: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  why: true
})
let game = read('match', null),
  page = game && game.winner === null ? 'table' : 'setup',
  sel = '',
  targeting = '',
  timer,
  moves = []

const btn = (label, cmd, cls = '', attrs = '') =>
  `<button class="${cls}" data-cmd="${cmd}" ${attrs}>${label}</button>`
const tool = (id, cmd, label) => btn(icon(id), cmd, 'tool', `aria-label="${label}" title="${label}"`)
const esc = (str) =>
  String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const brand = `<div class="brand">${icon('mark')}<b>RONIN LAB</b><small>TCG PRACTICE</small></div>`
function header(links) {
  return `<header>${brand}<nav>${links}${tool('book', 'rules', 'How to play')}${tool('cog', 'settings', 'Settings')}</nav></header>`
}
function dialog(title, body) {
  clearTimeout(timer)
  overlay.innerHTML = `<div class="shade"><section role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="flex"><h2>${esc(title)}</h2>${tool('close', 'close', 'Close')}</div>${body}</section></div>`
  overlay.querySelector('button').focus()
}
function close() {
  overlay.innerHTML = ''
  if (page === 'table') schedule()
}
function settings() {
  dialog(
    'Settings',
    Object.entries({ hints: 'Highlight legal moves', motion: 'Card animations', why: 'Explain AI moves' })
      .map(([k, v]) =>
        btn(
          v + '<strong>' + (pref[k] ? 'On' : 'Off') + '</strong>',
          'set:' + k,
          'wide ' + (pref[k] ? 'on' : '')
        )
      )
      .join('')
  )
}
function rules() {
  dialog(
    'How to play',
    `<p>Break four Life, then land one more hit on the Leader. If you must draw from an empty deck, you lose.</p>
  <h3>Opening</h3><p>Keep five cards or shuffle them back and redraw once. Four cards become hidden Life. First player starts with 2 Focus and skips their first draw. Second starts with 3. Neither side can attack on its first turn.</p>
  <h3>Main phase</h3><p>Draw one and refresh each turn. Your Focus limit grows by 2 up to 10. Tap a hand card, then Play to pay its cost. At four allies, choose one to replace.</p>
  <p>Tap a unit to attach Focus. Each adds 1 power and 1 to an ally’s current cost until your next turn, up to two per unit. Look for the gold bolt. Tap View for a card’s full rules.</p>
  <h3>Combat</h3><p>Make up to two strikes per turn. Tap your ready Leader or ally, choose Attack, then tap the enemy Leader or a rested ally. A new ally needs one turn unless it has Rush.</p>
  <p>Block with a ready Blocker or pass. Next, discard Counter cards one by one for extra defense in this battle. Pass to resolve. Ties favor the attacker. A defeated ally is discarded. A hit to a Leader sends one Life card to hand and activates any Surge.</p>
  <h3>Leader abilities</h3><p>Ren · ${text.Tide}</p><p>Akari · ${text.Ember}</p>
  <p>Ronin Duel is an original, untimed solo format. Your match saves automatically on this device.</p>`
  )
}
function art(c) {
  if (c.leader) return '<span class="art hero ' + c.color + '"></span>'
  const x = c.art % 4,
    y = Math.floor(c.art / 4)
  return `<span class="art ${c.color}" style="background-position:${(100 * x) / 3}% ${(100 * y) / 3}%"></span>`
}
function inspect(id, unitInfo = '') {
  const c = cards[id]
  dialog(
    c.name,
    `<div class="view ${c.color}">${art(c)}<div><small>${c.color} · ${id}</small>
    <h3>${c.leader ? 'Leader' : 'Cost ' + c.cost} · Power ${c.power}</h3>
    ${c.leader ? '' : 'Counter +' + c.counter}
    <p>${c.skill ? '<b>' + c.skill + '</b> · ' + text[c.skill] : 'No special ability.'}</p>${unitInfo}</div></div>`
  )
}
const library = starters.concat(read('decks', []))
const config = read('setup', { slots: [0, 1], style: 'Aggressive', order: 'You' })
const storeSetup = () => save('setup', config)
const builder = editor({
  app,
  header,
  inspect,
  art,
  esc,
  btn,
  dialog,
  close,
  library,
  exit() {
    page = 'setup'
    render()
  },
  commit(d, i) {
    const next = library.slice()
    next[i] = d
    if (!save('decks', next.slice(2))) return
    library[i] = d
    page = 'setup'
    setup()
    dialog(
      'Deck saved',
      `<p>${esc(d.name)} is available for either side.</p>
    <div class="tools">${btn('Use for player', 'use:0:' + i, 'primary')}${btn('Use for AI', 'use:1:' + i)}</div>`
    )
  }
})
function banner(i) {
  const d = library[config.slots[i]],
    c = cards[d.leader]
  return btn(
    `<span class="frame">${art(c)}
  <span class="ribbon">${icon(i ? 'bot' : 'person')}${i ? 'AI opponent' : 'Player'}</span>
  <span class="decktitle"><span class="crest">${icon(c.color.toLowerCase())}</span>
    <span class="names"><b>${esc(d.name)}</b><span>${c.name} · ${c.color} Leader</span></span>
    ${icon('down')}</span></span>`,
    'select:' + i,
    'banner ' + c.color,
    `aria-label="Choose ${i ? 'AI' : 'player'} deck, ${esc(d.name)}"`
  )
}
function group(title, key, options) {
  return `<div class="choice"><small>${title}</small><div>${options
    .map(([val, id]) =>
      btn(
        (id ? icon(id) : '') + val,
        'option:' + key + ':' + val,
        config[key] === val ? 'chosen' : '',
        'aria-pressed="' + (config[key] === val) + '"'
      )
    )
    .join('')}</div></div>`
}
function setup() {
  const active = game && game.winner === null
  app.innerHTML =
    header(btn(icon('cards') + 'Deck Builder', 'builder', 'openBuilder')) +
    `
  <main class="setup">
  <h1><i></i>Match Setup<i></i></h1>
  <div class="versus">${banner(0)}<div class="vs"><span>VS</span></div>${banner(1)}</div>
  <div class="options">
    ${group('AI play style', 'style', [
      ['Balanced', 'balance'],
      ['Aggressive', 'swords'],
      ['Defensive', 'shield']
    ])}
    ${group('Goes first', 'order', [
      ['You', 'person'],
      ['AI', 'bot'],
      ['Random', 'shuffle']
    ])}
  </div>
  <div class="launch">${active ? btn('New Match', 'replace', 'new') : ''}
    ${btn(icon('swords') + (active ? 'Resume Match' : 'Start Match'), 'start', 'primary launchbtn')}
  </div>
  <div class="foot"><i></i>Solo practice <b>◆</b> Untimed <b>◆</b> Ronin Duel<i></i></div>
  </main>`
}
function selectDeck(side) {
  dialog(
    side === '0' ? 'Player deck' : 'AI deck',
    library
      .map((d, i) => {
        const c = cards[d.leader]
        return btn(
          art(c) +
            '<span>' +
            esc(d.name) +
            '<small>' +
            c.name +
            ' · ' +
            c.color +
            (i < 2 ? ' · Preset' : '') +
            '</small></span>' +
            (config.slots[side] === i ? '✓' : ''),
          'use:' + side + ':' + i,
          'wide deckrow ' + c.color
        )
      })
      .join('') + btn(icon('cards') + 'Deck Builder', 'builder', 'wide')
  )
}
function newMatch() {
  const decks = config.slots.map((index) => library[index])
  const problems = decks.flatMap((d) => errors(d))
  if (problems.length) return dialog('Invalid deck', '<p>' + esc(problems.join(' ')) + '</p>')
  const first = config.order === 'Random' ? Math.floor(Math.random() * 2) : Number(config.order === 'AI')
  game = start(Math.floor(Math.random() * 4294967296), first, decks)
  game.style = config.style
  page = 'table'
  save('match', game)
  table('draw')
}
function schedule() {
  clearTimeout(timer)
  if (page !== 'table' || overlay.firstChild || game.winner !== null || game.actor !== 1) return
  timer = setTimeout(
    () => {
      const { action, why } = choose(view(game, 1), legal(game), game.style)
      act(action, why)
    },
    pref.motion ? 800 : 330
  )
}
function act(action, why) {
  const who = game.actor,
    p = game.seats[who]
  const slot = action.type === 'play' ? action.j || p.field.length : action.i
  const before = game.seats[0].hand.length
  const msg = step(game, action)
  if (who) game.last = { msg, why }
  save('match', game)
  sel = targeting = ''
  table(action.type, who + '-' + slot, game.seats[0].hand.length > before)
}
const available = (type, i) => moves.some((a) => a.type === type && (i === undefined || a.i === i))
function card(id, key, p, i) {
  const c = cards[id],
    u = p && p.field[i],
    isGuard = u && blocker(p, u)
  const skill = u && isGuard ? 'Blocker' : c.leader ? 'Leader' : c.skill
  const target =
    targeting &&
    moves.some(
      (a) =>
        a.type === targeting &&
        a.i === Number(sel.split('-')[1]) &&
        a.j === i &&
        key[0] === (targeting === 'attack' ? '1' : '0')
    )
  const enabled =
    !targeting &&
    (p
      ? key[0] === '0' && ['block', 'attack', 'attach'].some((t) => available(t, i))
      : available('play', i) || available('counter', i))
  const b = game.battle
  const fighting = b && (key === game.turn + '-' + b.source || key === 1 - game.turn + '-' + b.target)
  const cls = [
    'card',
    c.color,
    u && u.rest ? 'rest' : '',
    sel === key ? 'selected' : '',
    target ? 'target' : enabled && pref.hints ? 'legal' : '',
    fighting ? 'battle' : ''
  ].join(' ')
  const cost = u ? currentCost(u) : c.cost,
    strength = fighting ? (key[0] === String(game.turn) ? b.attack : b.defense) : u ? power(p, i) : c.power
  const label =
    c.name +
    ' · ' +
    (c.leader ? 'Leader' : 'Cost ' + cost) +
    ' · Power ' +
    strength +
    (u && u.rest ? ' · Rested' : '')
  return btn(
    `${art(c)}<span class="cost">${c.leader ? icon('mark') : cost}</span>
    ${u && u.focus ? '<span class="boost">' + icon('spark') + u.focus + '</span>' : !u && c.counter ? '<span class="counter">+' + c.counter + '</span>' : ''}
    ${u && u.rest ? '<span class="flag">Rested</span>' : ''}
    <span class="caption">${skill ? '<em>' + skill + '</em>' : ''}<span>${c.name}</span><b>${strength}</b></span>`,
    (target ? 'target:' : 'pick:') + key,
    cls,
    `aria-label="${label}" data-key="${key}"`
  )
}
function area(who) {
  const p = game.seats[who],
    c = cards[p.field[0].id]
  const empty = '<span class="slot">' + icon('mark') + '</span>'
  const deck = `<div class="deck"><span class="back">${icon('mark')}</span><div>Deck <b>${p.deck.length}</b></div>${btn('Pile · ' + p.discard.length, 'discard:' + who)}</div>`
  const name = who ? 'Opponent' : 'You'
  return `<div class="seat ${c.color}">
    <div class="stats"><b>${name}</b><small>Life</small><div class="life">${icon('heart').repeat(p.life.length) || '0'}</div>
    <small>Focus</small><strong>${icon('spark')}${p.focus} / ${p.max}</strong><div class="meter">${Array.from({ length: 10 }, (_, i) => '<i class="' + (i < p.focus ? 'lit' : i < p.max ? 'used' : '') + '"></i>').join('')}</div></div>
    <div class="field">${p.field.map((u, i) => card(u.id, who + '-' + i, p, i)).join('')}${empty.repeat(5 - p.field.length)}</div>${deck}</div>`
}
function controls() {
  const g = game,
    b = g.battle
  if (g.winner !== null) return ['Match complete', btn('Match Setup', 'home')]
  if (!g.number && g.actor === 0)
    return [
      'Keep these five cards or redraw once?',
      btn('Redraw', 'do:redraw') + btn('Keep hand', 'do:keep', 'primary')
    ]
  if (g.actor) return [g.phase === 'opening' ? 'Opponent is choosing a hand…' : 'Opponent is thinking…', '']
  const [zone, at] = sel.split('-'),
    i = Number(at)
  if (targeting)
    return [
      targeting === 'attack'
        ? 'Tap a highlighted target to strike.'
        : 'Tap one of your allies to replace it.',
      btn('Cancel', 'cancel')
    ]
  if (sel) {
    const hand = zone === 'h',
      p = g.seats[0],
      c = cards[hand ? p.hand[i] : p.field[i].id]
    const actions = hand ? ['play', 'counter'] : ['attack', 'attach', 'block']
    const verbs = {
      attack: 'Attack',
      attach: '+1 Focus',
      play: 'Play · ' + c.cost,
      counter: 'Counter +' + c.counter,
      block: 'Block'
    }
    const options = actions
      .filter((t) => available(t, i))
      .map((t) => btn(verbs[t], 'do:' + t, 'primary'))
      .join('')
    let tip = c.skill || 'Power ' + c.power
    if (options && !hand && available('attack', i)) tip = 'Attack power ' + power(p, i, true)
    if (!options) {
      if (b) tip = g.phase === 'block' ? 'Choose a ready Blocker' : 'Choose a Counter from hand'
      else if (hand)
        tip = p.focus < c.cost ? 'Need ' + (c.cost - p.focus) + ' more Focus' : 'Wait for your turn'
      else
        tip = p.field[i].rest
          ? 'Rested'
          : p.turns === 1
            ? 'No attacks on first turn'
            : p.strikes === 2
              ? 'Both strikes used'
              : 'New ally'
    }
    return [
      c.name + ' · ' + tip,
      tool('close', 'cancel', 'Deselect') + btn(icon('eye') + 'View', 'view') + options
    ]
  }
  if (g.phase === 'block')
    return ['Tap a Blocker to take the hit, or pass to Counter.', btn('Pass block', 'do:pass')]
  if (g.phase === 'counter') {
    const need = b.attack - b.defense + 1
    return [
      need > 0
        ? available('counter')
          ? 'Use Counters for +' + need + ' total to stop the hit, or pass.'
          : 'No counters left. Pass to take the hit.'
        : 'Defense holds. Pass to finish.',
      btn('Pass', 'do:pass', 'primary')
    ]
  }
  return [
    g.seats[0].strikes === 2
      ? 'Both strikes used. Play, attach Focus or end your turn.'
      : g.seats[0].turns === 1
        ? 'Play a card or attach Focus. No strikes this turn.'
        : 'Tap a card to play, attach Focus or attack.',
    btn('End turn' + icon('next'), 'do:end', 'primary')
  ]
}
function table(effect = '', key = '', drew = false) {
  const g = game,
    p = g.seats[0],
    q = g.seats[1],
    b = g.battle
  moves = g.actor === 0 ? legal(g) : []
  const [prompt, buttons] = controls()
  const status = b
    ? `${cards[g.seats[g.turn].field[b.source].id].name} ${b.attack} → ${cards[g.seats[1 - g.turn].field[b.target].id].name} ${b.defense}`
    : !g.number
      ? 'Opening hand'
      : g.winner !== null
        ? 'Match complete'
        : (g.turn ? 'Opponent’s turn' : 'Your turn') + ' · ' + (2 - g.seats[g.turn].strikes) + ' strikes left'
  const last = g.last ? 'AI · ' + g.last.msg + (pref.why ? ' ' + g.last.why + '.' : '') : ''
  const resolution = g.history[0]
  const feedback = resolution && !resolution.who && effect === 'pass' && !b ? resolution.msg : last
  const info = `<div class="rail"><span>${icon('bot')}${esc(g.decks[1].name)} · ${g.style || 'Aggressive'}</span><div class="backs">${('<i class="back">' + icon('mark') + '</i>').repeat(Math.min(q.hand.length, 10))}</div><span>Hand · ${q.hand.length}</span></div>`
  const hand = p.hand.map((id, i) => card(id, 'h-' + i, null, i)).join('')
  const result =
    g.winner !== null
      ? `<div class="result"><h2>${g.winner ? 'Defeat' : 'Victory'}</h2>${g.reason}</div>`
      : ''
  app.innerHTML =
    header(btn(icon('back') + 'Setup', 'home') + tool('log', 'history', 'Match log')) +
    `
  <main class="table">${info}${area(1)}
  <div class="middle"><small>${g.number ? 'Turn ' + g.number : 'Practice'}</small><b>${status}</b><span>${feedback}</span></div>
  ${area(0)}
  <div class="prompt" aria-live="polite"><span>${prompt}</span><div>${buttons}</div></div>
  <div class="hand ${effect === 'draw' || effect === 'redraw' || drew ? 'draw' : ''}">${hand || 'Empty hand'}</div>${result}</main>`
  const handRow = app.querySelector('.hand')
  if (drew) handRow.scrollLeft = handRow.scrollWidth
  if (sel) {
    const chosen = app.querySelector('.hand .selected')
    if (chosen) handRow.scrollLeft = chosen.offsetLeft - (handRow.clientWidth - chosen.offsetWidth) / 2
  }
  const el = app.querySelector('[data-key="' + key + '"]')
  if (el && pref.motion) el.classList.add('anim-' + effect)
  schedule()
}
function pick(key) {
  const [zone, at] = key.split('-'),
    i = Number(at)
  if (zone === '1' || game.actor || game.winner !== null || !game.number || targeting) {
    const p = game.seats[zone === '1' ? 1 : 0]
    return zone === 'h' ? inspect(p.hand[i]) : inspectUnit(p, i)
  }
  sel = sel === key ? '' : key
  table()
}
function inspectUnit(p, i) {
  const u = p.field[i]
  inspect(
    u.id,
    '<p>' +
      [
        u.rest ? 'Rested' : 'Ready',
        i ? 'Current cost ' + currentCost(u) : '',
        'Power ' + power(p, i),
        blocker(p, u) ? 'Blocker' : '',
        u.focus + ' Focus'
      ]
        .filter(Boolean)
        .join(' · ') +
      '</p>'
  )
}
function render() {
  document.body.classList.toggle('still', !pref.motion)
  if (page === 'table') table()
  else if (page === 'builder') builder.draw()
  else setup()
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-cmd]')
  if (!el || !el.isConnected || (overlay.firstChild && !overlay.contains(el))) return
  const [cmd, arg, id] = el.dataset.cmd.split(':')
  const i = Number(sel.split('-')[1])
  switch (cmd) {
    case 'close':
      return close()
    case 'rules':
      return rules()
    case 'settings':
      return settings()
    case 'set':
      pref[arg] = !pref[arg]
      save('settings', pref)
      render()
      return settings()
    case 'home':
      page = 'setup'
      clearTimeout(timer)
      sel = targeting = ''
      return render()
    case 'option':
      config[arg] = id
      storeSetup()
      return setup()
    case 'select':
      return selectDeck(arg)
    case 'use':
      config.slots[arg] = Number(id)
      storeSetup()
      close()
      return setup()
    case 'builder':
      close()
      page = 'builder'
      return builder.open(config.slots[0])
    case 'build':
      return builder.command(arg, id)
    case 'replace':
      return dialog('Replace current match?', btn('Start new match', 'confirm', 'primary'))
    case 'confirm':
      close()
      return newMatch()
    case 'start':
      if (game && game.winner === null) {
        page = 'table'
        return table()
      }
      return newMatch()
    case 'history':
      return dialog(
        'Match log',
        game.history
          .map((h) => '<p>' + h.turn + ' · ' + (h.who ? 'AI' : 'You') + ' · ' + h.msg + '</p>')
          .join('') || '<p>No moves yet.</p>'
      )
    case 'discard':
      return dialog(
        'Discard pile',
        game.seats[arg].discard
          .slice()
          .reverse()
          .map((id) => '<p>' + cards[id].name + ' · ' + id + '</p>')
          .join('') || '<p>Empty</p>'
      )
    case 'pick':
      return pick(arg)
    case 'view':
      return sel[0] === 'h' ? inspect(game.seats[0].hand[i]) : inspectUnit(game.seats[0], i)
    case 'cancel':
      sel = targeting = ''
      return table()
    case 'target':
      return act({ type: targeting, i, j: Number(arg.split('-')[1]) })
    case 'do':
      if (arg === 'attack' || (arg === 'play' && game.seats[0].field.length === 5)) {
        targeting = arg
        return table()
      }
      return act(moves.find((a) => a.type === arg && (a.i === undefined || a.i === i)))
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay.firstChild) close()
})
render()
if (location.protocol !== 'file:' && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.querySelector('#notice').textContent = 'Offline cache unavailable.'
  })

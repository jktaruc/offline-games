import { editor } from './builder.mjs'
import { cards, starters, engine } from './cards.mjs'
const { start, step, decision, errors } = engine
import { choose } from './policy.mjs'
import { imageURL, artwork, printCount, restoreArtwork, applyArtwork, removeArtwork } from './artwork.mjs'
import { icon } from './icons.mjs'

const app = document.querySelector('#app'),
  overlay = document.querySelector('#overlay')
const key = 'op-practice-1/'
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
  if (overlay.querySelector('.facsimile')) overlay.querySelector('section').classList.add('cardViewer')
  overlay.querySelector('button').focus()
}
function close() {
  if (overlay.querySelector('[aria-busy="true"]')) return
  overlay.innerHTML = ''
  if (page === 'table') schedule()
}
function settings() {
  dialog(
    'Settings',
    btn('Card artwork<strong>' + artStatus() + '</strong>', 'artwork', 'wide') +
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
function artStatus() {
  if (!imageURL('OP17-079')) return 'Default'
  return artwork.saved ? 'Saved here' : 'This tab'
}

function artworkDialog(message = '') {
  const active = !!imageURL('OP17-079')
  const sample = ['OP17-079', 'OP17-086', 'OP17-095'].map((id) => art(cards[id])).join('')
  const status = active
    ? artwork.saved
      ? 'Saved in this browser'
      : 'Active until you reload'
    : 'Default illustrations'
  dialog(
    'Card artwork',
    `
    <div class="artworkPanel">
      <div class="artSummary"><div class="artSamples">${sample}</div>
        <div><small>${active ? printCount + ' cards · Elbaph' : 'Elbaph Luffy'}</small><h3>${status}</h3></div>
      </div>
      <p>${
        active
          ? 'Open Deck Builder to see your full deck. Tap a card to read it or change the quantity.'
          : 'Choose the six-page Elbaph Luffy PDF in Files. All 20 card images are matched automatically.'
      }</p>
      <p class="privacyNote">Nothing is uploaded. Saved images are kept in this browser’s site data. Clearing site data or leaving private browsing can erase them.</p>
      <div role="status" id="artStatus">${esc(message || artwork.error)}</div>
      ${
        active
          ? ''
          : `<label class="rememberArt"><input type="checkbox" id="rememberArt" data-ronin-native checked>Remember artwork in this browser</label>
        <label class="fileChoice primary">${icon('image')} Choose PDF
          <input type="file" id="artFile" data-ronin-native accept=".pdf,application/pdf" aria-label="Choose PDF">
        </label>`
      }
      ${active && page === 'setup' ? btn(icon('cards') + 'View deck', 'builder', 'wide primary') : ''}
      ${active ? btn('Done', 'close', page === 'setup' ? 'wide' : 'wide primary') : ''}
      ${active || artwork.saved ? btn('Remove local artwork', 'forgetArt', 'wide removeArt') : ''}
    </div>`
  )
  const input = overlay.querySelector('#artFile')
  if (input)
    input.onchange = () => {
      const file = input.files[0]
      const remember = overlay.querySelector('#rememberArt').checked
      if (file) changeArtwork(() => applyArtwork(file, remember))
    }
}

async function changeArtwork(update) {
  const panel = overlay.querySelector('section')
  panel.setAttribute('aria-busy', 'true')
  panel.querySelectorAll('input,button').forEach((el) => (el.disabled = true))
  panel.querySelector('#artStatus').textContent = 'Updating local artwork…'
  try {
    await update()
    render()
    artworkDialog()
  } catch (err) {
    artworkDialog(
      err instanceof DOMException
        ? 'Could not access the file or browser storage. Check Files and Safari settings and try again.'
        : err.message
    )
  }
}

function rules() {
  dialog(
    'How to play',
    `<p>Hit the opposing Leader at zero Life to win. If your deck reaches zero cards, you lose immediately.</p>
    <h3>Opening</h3><p>Keep five cards or shuffle them back and redraw once. Each Luffy starts with five Life. The starting player skips the first draw and takes one DON!! Both players skip attacks on their first turn.</p>
    <h3>Your turn</h3><p>Refresh, draw one and take two DON!! until you have all ten. Tap a hand card to play it, paying its cost in active DON!! At five Characters, choose which to trash first. Tap your Leader or a Character to give it DON!! Each adds 1000 power on your turn. Attached DON!! return at your next refresh.</p>
    <h3>Battle</h3><p>Choose an active attacker and tap Attack, then the opposing Leader or a rested Character. A newly played Character needs Rush. A ready Blocker can redirect the attack. Counters raise power for this battle. Pass to resolve. Ties favor the attacker.</p>
    <p>Defeated Characters go to trash. A hit on a Leader moves a Life card to hand unless you choose its Trigger.</p>
    <h3>Black Luffy · OP17-079</h3><p>${cards['OP17-079'].text} The table shows current cost. Tap View for the printed cost. DON!! never increases cost.</p>
    <p>Choose Card artwork in Settings to use the Elbaph PDF on this device. Tournament restrictions are unverified. The match saves after each choice.</p>`
  )
}
const palette = (side) => (side ? 'Ember' : 'Tide')
function art(c, side = 0) {
  const src = imageURL(c.id)
  if (src)
    return `<span role="img" aria-label="${c.id}" data-print="${c.id}" class="art localPrint${c.leader ? ' hero' : ''}" style="background-image:url('${src}')"></span>`
  if (c.leader) return '<span class="art hero ' + palette(side) + '"></span>'
  const x = c.art % 4,
    y = Math.floor((c.art % 16) / 4)
  return `<span class="art ${palette(c.art >= 16)}" style="background-position:${(100 * x) / 3}% ${(100 * y) / 3}%"></span>`
}
function inspect(id, unitInfo = '', side = 0) {
  const c = cards[id],
    original = !!imageURL(id)
  const face = original
    ? btn(art(c), 'zoom', 'facsimile', 'aria-label="Enlarge original card" aria-pressed="false"')
    : art(c, side)
  dialog(
    c.name,
    `<div class="view ${palette(side)}">${face}<div><small>${c.color} · ${id}</small>
    <h3>${c.leader ? 'Leader · ' + c.life + ' Life' : 'Cost ' + c.cost} · ${c.event ? 'Event' : 'Power ' + c.power}</h3>
    ${c.attribute}${c.counter ? ' · Counter +' + c.counter : ''}
    <p>${c.traits}</p><p>${c.text}</p>${unitInfo}${original ? btn(icon('eye') + 'Enlarge card', 'zoom') : ''}</div></div>`
  )
}
const library = starters.concat(read('decks', []))
const config = read('setup', { slots: [0, 0], style: 'Aggressive', order: 'You' })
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
    if (!save('decks', next.slice(starters.length))) return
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
    `<span class="frame">${art(c, i)}
  <span class="ribbon">${icon(i ? 'bot' : 'person')}${i ? 'AI opponent' : 'Player'}</span>
  <span class="decktitle"><span class="crest">${icon(palette(i).toLowerCase())}</span>
    <span class="names"><b>${esc(d.name)}</b><span>${c.name} · ${c.color} Leader</span></span>
    ${icon('down')}</span></span>`,
    'select:' + i,
    'banner ' + palette(i),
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
    header(
      btn(icon('image') + '<span>Artwork</span>', 'artwork', 'openArt', 'aria-label="Card artwork"') +
        btn(icon('cards') + 'Deck Builder', 'builder', 'openBuilder')
    ) +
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
  <div class="foot"><i></i>Solo practice <b>◆</b> Untimed <b>◆</b> Elbaph practice pool<i></i></div>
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
            (i < starters.length ? ' · Preset' : '') +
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
  game.history = []
  page = 'table'
  save('match', game)
  table('draw')
}
function schedule() {
  clearTimeout(timer)
  if (page !== 'table' || overlay.firstChild || game.winner !== null || game.actor !== 1) return
  timer = setTimeout(
    () => {
      const { move: action, reason: why } = choose(decision(game, 1), cards, game.style)
      act(action, why)
    },
    pref.motion ? 800 : 330
  )
}
function describe(a, v) {
  const p = v.seats[v.who],
    q = v.seats[1 - v.who]
  const name = (id) => cards[id].short
  const u = p.field[a.i]
  switch (a.type) {
    case 'play':
      return 'Played ' + name(p.hand[a.i]) + '.'
    case 'give':
      return 'Gave DON!! to ' + name(u.id) + '.'
    case 'attack':
      return name(u.id) + ' attacked ' + name(q.field[a.j].id) + '.'
    case 'block':
      return name(u.id) + ' blocked.'
    case 'counter':
      return name(p.hand[a.i]) + ' countered for +' + a.amount + '.'
    case 'activate':
      return 'Activated ' + name(v.pending) + '.'
    case 'pick':
      if (v.effect.kind === 'bottom') return 'Paid part of Zoro’s cost.'
      if (a.zone === 'look' || v.effect.kind === 'retrieve' || v.effect.kind === 'recover')
        return 'Revealed ' + name(a.ref) + ' (' + a.ref + ').'
      if (a.zone === 'group')
        return 'Targeted ' + a.indices.map((i) => name(q.field[i].id)).join(' and ') + '.'
      return name(v.effect.id) + ' · ' + name(a.ref) + '.'
    case 'skip':
      return 'Declined ' + name(v.effect.id) + ' effect.'
    case 'pay':
      return 'Paid for ' + name(v.effect.id) + '.'
    case 'pass':
      return v.phase === 'block' ? 'Passed block.' : 'Passed counter.'
    case 'take':
      return 'Took Life.'
    case 'end':
      return 'Ended turn.'
    case 'keep':
      return 'Kept opening hand.'
    case 'redraw':
      return 'Redrew five.'
  }
}
function act(action, why) {
  const who = game.actor,
    p = game.seats[who],
    v = decision(game, who)
  const slot = action.type === 'play' ? action.j || p.field.length : action.i
  const before = game.seats[0].hand.length
  const msg = describe(action, v)
  const entry = { turn: game.number, who, msg }
  step(game, action)
  game.history.unshift(entry)
  if (who) game.last = { msg, why }
  overlay.innerHTML = ''
  save('match', game)
  sel = targeting = ''
  table(action.type, who + '-' + slot, game.seats[0].hand.length > before)
}
const messages = {
  search: 'Take up to one Elbaph card. The others go to trash.',
  nami: 'Trash an Elbaph card to draw two?',
  gerd: 'Trash a hand card to recover a Character?',
  retrieve: 'Return a Character costing up to 8 to hand.',
  ripley: 'Trash a card to play a small Character from trash?',
  revive: 'Play a Character from your trash for free?',
  replace: 'Choose a Character to trash to make room.',
  return: 'Trash a card to play Crocodile again?',
  pierce: 'Choose a Character to make Unblockable this turn.',
  weaken: 'Give an opposing Character −3000 power this turn.',
  lock: 'Stop a Character from attacking through the next enemy End Phase.',
  franky: 'K.O. a Character costing at most 2?',
  mill: 'Trash the top three cards to play a small Straw Hat from trash?',
  negate: 'Negate an opposing Character’s effects this turn.',
  recover: 'Add an Elbaph card from your trash to hand.',
  loki: 'Choose Characters to K.O. for a total cost of 4 or less.',
  kong: 'K.O. up to two Characters costing 6 or less each.',
  protect: 'Use Zoro to prevent an effect K.O.? Choose a Character to save.'
}
let shown
function effectDialog() {
  const v = shown,
    e = v.effect
  if (v.phase === 'trigger') {
    const c = cards[v.pending]
    return dialog(
      'Your Life · ' + c.short,
      `${imageURL(c.id) ? `<div class="triggerPrint">${art(c)}<p>${c.text}</p></div>` : `<p>${c.text}</p>`}${btn('Take into hand', 'do:take')} ${btn('Activate Trigger', 'do:activate', 'primary')}`
    )
  }
  const c = cards[e.id],
    me = v.seats[0],
    them = v.seats[1]
  const msg =
    messages[e.kind] ||
    (e.kind === 'bottom'
      ? 'Choose ' + e.left + ' more for the bottom of your deck, in order.'
      : e.kind === 'discard'
        ? 'Trash ' + e.left + ' more from hand.'
        : c.text)
  const units = (p, i) => '#' + i + ' · ' + cards[p.field[i].id].short + ' · ' + p.field[i].power + ' power'
  const items = moves
    .map((a, i) => {
      const action = 'resolve:' + i
      if (a.type === 'skip') return btn(moves.length === 1 ? 'Continue' : 'Skip', action, 'wide')
      if (a.type === 'pay')
        return btn(e.kind === 'mill' ? 'Trash three' : 'Rest ' + c.pay + ' DON!!', action, 'primary wide')
      if (a.zone === 'group') return btn(a.indices.map((k) => units(them, k)).join(' + '), action, 'wide')
      const x = cards[a.ref]
      const field = a.zone === 'enemy' ? them : a.zone === 'own' ? me : null
      const info = field ? units(field, a.i) : x.short + ' · ' + x.id
      const detail = field
        ? 'Current cost ' + field.field[a.i].cost + (field.field[a.i].rested ? ' · Rested' : ' · Active')
        : 'Cost ' + x.cost + ' · ' + (x.event ? 'Event' : x.power + ' power · +' + x.counter)
      return btn(
        art(x) + '<span>' + info + '<small>' + detail + '</small></span>' + icon('next'),
        action,
        'wide deckrow Tide'
      )
    })
    .join('')
  const peek = v.look
    ? '<p>Top cards · ' + v.look.map((id) => cards[id].short + ' (' + id + ')').join(' / ') + '</p>'
    : ''
  dialog(
    e.kind === 'protect' || e.kind === 'bottom' ? 'Zoro · Protect' : c.short + ' · ' + e.id,
    '<p>' + msg + '</p>' + peek + items
  )
}
const available = (type, i) => moves.some((a) => a.type === type && (i === undefined || a.i === i))
function card(id, key, p, i) {
  const c = cards[id],
    u = p && p.field[i],
    isGuard = u && u.blocker
  const side = key[0] === '1'
  const skill = u
    ? u.negated
      ? 'Negated'
      : u.lockedUntil
        ? 'Locked'
        : u.pierce
          ? 'Unblockable'
          : isGuard
            ? 'Blocker'
            : u.rush
              ? 'Rush'
              : c.leader
                ? 'Leader'
                : ''
    : c.skill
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
      ? key[0] === '0' && ['block', 'attack', 'give'].some((t) => available(t, i))
      : available('play', i) || available('counter', i))
  const b = game.battle
  const fighting = b && (key === game.turn + '-' + b.source || key === 1 - game.turn + '-' + b.target)
  const cls = [
    'card',
    palette(side),
    u && u.rested ? 'rest' : '',
    sel === key ? 'selected' : '',
    target ? 'target' : enabled && pref.hints ? 'legal' : '',
    fighting ? 'battle' : ''
  ].join(' ')
  const cost = u ? u.cost : c.cost,
    strength = c.event ? '' : u ? u.power : c.power
  const label =
    c.name +
    ' · ' +
    (c.leader ? 'Leader' : 'Cost ' + cost) +
    ' · Power ' +
    strength +
    (u && u.rested ? ' · Rested' : '')
  return btn(
    `${art(c, side)}<span class="cost">${c.leader ? icon('mark') : cost}</span>
    ${u && u.don ? '<span class="boost">' + icon('spark') + u.don + '</span>' : !u && c.counter ? '<span class="counter">+' + c.counter + '</span>' : ''}
    ${u && u.rested ? '<span class="flag">Rested</span>' : ''}
    <span class="caption">${skill ? '<em>' + skill + '</em>' : ''}<span>${c.short}</span><b>${strength}</b></span>`,
    (target ? 'target:' : 'pick:') + key,
    cls,
    `aria-label="${label}" data-key="${key}"`
  )
}
function area(who) {
  const p = shown.seats[who]
  const empty = '<span class="slot">' + icon('mark') + '</span>'
  const deck = `<div class="deck"><span class="back">${icon('mark')}</span><div>Deck <b>${p.deck}</b></div>${btn('Trash · ' + p.trash.length, 'discard:' + who)}</div>`
  const name = who ? 'Opponent' : 'You'
  return `<div class="seat ${palette(who)}">
    <div class="stats"><b>${name}</b><small>Life</small><div class="life">${icon('heart').repeat(p.life) || '0'}</div>
    <small>DON!!</small><strong>${icon('spark')}${p.active} / ${10 - p.donDeck}</strong><div class="meter">${Array.from({ length: 10 }, (_, i) => '<i class="' + (i < p.active ? 'lit' : i < 10 - p.donDeck ? 'used' : '') + '"></i>').join('')}</div></div>
    <div class="field">${p.field.map((u, i) => card(u.id, who + '-' + i, p, i)).join('')}${empty.repeat(6 - p.field.length)}</div>${deck}</div>`
}
function controls() {
  const g = shown,
    p = g.seats[0],
    b = g.battle
  if (g.winner !== null) return ['Match complete', btn('Match Setup', 'home')]
  if (game.actor)
    return [g.phase === 'opening' ? 'Opponent is choosing a hand…' : 'Opponent is thinking…', '']
  if (!g.number)
    return [
      'Keep these five cards or redraw once?',
      btn('Redraw', 'do:redraw') + btn('Keep hand', 'do:keep', 'primary')
    ]
  if (g.effect || g.phase === 'trigger')
    return ['Finish the pending card effect.', btn('Choose', 'effect', 'primary')]
  const [zone, at] = sel.split('-'),
    i = Number(at)
  if (targeting)
    return [
      targeting === 'attack'
        ? 'Tap an opposing target to attack.'
        : targeting === 'play'
          ? 'Tap a Character to replace it.'
          : 'Tap a friendly target for this Counter.',
      (targeting === 'counter' && moves.some((m) => m.type === 'counter' && m.i === i && m.j === -1)
        ? btn('No target', 'emptyCounter')
        : '') + btn('Cancel', 'cancel')
    ]
  if (sel) {
    const hand = zone === 'h',
      c = cards[hand ? p.hand[i] : p.field[i].id]
    const actions = hand ? ['play', 'counter'] : ['attack', 'give', 'block']
    const amount = moves.find((m) => m.type === 'counter' && m.i === i)?.amount
    const verbs = {
      attack: 'Attack',
      give: '+1 DON!!',
      play: 'Play · ' + c.cost,
      counter: amount ? 'Counter +' + amount : 'Use for +0',
      block: 'Block'
    }
    const options = actions
      .filter((t) => available(t, i))
      .map((t) => btn(verbs[t], 'do:' + t, 'primary'))
      .join('')
    let tip = hand ? c.skill : 'Power ' + p.field[i].power
    if (!options)
      tip = b
        ? g.phase === 'block'
          ? 'Choose an active Blocker'
          : 'Choose a Counter from hand'
        : hand
          ? p.active < c.cost
            ? 'Need ' + (c.cost - p.active) + ' more DON!!'
            : 'Counter only'
          : p.field[i].rested
            ? 'Rested'
            : p.field[i].lockedUntil
              ? 'Cannot attack'
              : p.turns === 1
                ? 'No attacks on first turn'
                : 'New Character'
    return [
      c.short + ' · ' + tip,
      tool('close', 'cancel', 'Deselect') + btn(icon('eye') + 'View', 'view') + options
    ]
  }
  if (g.phase === 'block')
    return ['Tap an active Blocker to take the hit, or pass to Counter.', btn('Pass block', 'do:pass')]
  if (g.phase === 'counter') {
    const need = g.seats[1].field[b.source].power - p.field[b.target].power + 1
    return [
      need > 0
        ? moves.some((m) => m.type === 'counter' && m.j === b.target)
          ? 'Add +' + Math.ceil(need / 1000) * 1000 + ' with Counters to stop the hit, or pass.'
          : 'No useful Counter. Pass to take the hit.'
        : 'Defense holds. Pass to finish.',
      btn('Pass', 'do:pass', 'primary')
    ]
  }
  return [
    p.turns === 1
      ? 'Play a card or give DON!! No attacks this turn.'
      : 'Tap a card to play, give DON!! or attack.',
    btn('End turn' + icon('next'), 'do:end', 'primary')
  ]
}
function table(effect = '', key = '', drew = false) {
  shown = decision(game, 0)
  const g = shown,
    p = g.seats[0],
    q = g.seats[1],
    b = g.battle
  moves = g.moves
  const [prompt, buttons] = controls()
  const attacker = b && g.seats[g.turn].field[b.source],
    defender = b && g.seats[1 - g.turn].field[b.target]
  const status = b
    ? `${cards[attacker.id].short} ${attacker.power} → ${cards[defender.id].short} ${defender.power}`
    : !g.number
      ? 'Opening hand'
      : g.winner !== null
        ? 'Match complete'
        : g.turn
          ? 'Opponent’s turn'
          : 'Your turn'
  const feedback = game.last ? 'AI · ' + game.last.msg + (pref.why ? ' ' + game.last.why : '') : ''
  const info = `<div class="rail"><span>${icon('bot')}${esc(game.decks[1].name)} · ${game.style || 'Aggressive'}</span><div class="backs">${('<i class="back">' + icon('mark') + '</i>').repeat(Math.min(q.handSize, 10))}</div><span>Hand · ${q.handSize}</span></div>`
  const hand = p.hand.map((id, i) => card(id, 'h-' + i, null, i)).join('')
  const result =
    g.winner !== null
      ? `<div class="result"><h2>${g.winner ? 'Defeat' : 'Victory'}</h2>${game.reason}</div>`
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
  if (!game.actor && (g.phase === 'effect' || g.phase === 'trigger')) effectDialog()
  schedule()
}
function pick(key) {
  const [zone, at] = key.split('-'),
    i = Number(at)
  if (
    zone === '1' ||
    game.actor ||
    game.winner !== null ||
    !game.number ||
    targeting ||
    game.phase === 'effect' ||
    game.phase === 'trigger'
  ) {
    const p = shown.seats[zone === '1' ? 1 : 0]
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
        u.rested ? 'Rested' : 'Ready',
        i ? 'Current cost ' + u.cost : '',
        'Power ' + u.power,
        u.blocker ? 'Blocker' : '',
        u.don + ' DON!!',
        u.lockedUntil ? 'Cannot attack' : '',
        u.pierce ? 'Unblockable' : '',
        u.negated ? 'Effects negated' : ''
      ]
        .filter(Boolean)
        .join(' · ') +
      '</p>',
    Number(p === shown.seats[1])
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
    case 'zoom': {
      const section = overlay.querySelector('section')
      const zoom = section.classList.toggle('magnified')
      const face = section.querySelector('.facsimile')
      face.setAttribute('aria-pressed', String(zoom))
      face.setAttribute('aria-label', zoom ? 'Return to card details' : 'Enlarge original card')
      section.scrollTop = 0
      return
    }
    case 'artwork':
      return artworkDialog()
    case 'forgetArt':
      return dialog(
        'Remove local artwork?',
        '<p>Restore the default illustrations and delete the card images saved in this browser. Your PDF, decks and match stay intact.</p><div id="artStatus" role="status"></div>' +
          btn('Remove artwork', 'removeArt', 'wide primary') +
          btn('Keep artwork', 'artwork', 'wide')
      )
    case 'removeArt':
      return changeArtwork(removeArtwork)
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
    case 'print':
      return inspect(arg)
    case 'discard':
      return dialog(
        'Trash',
        game.seats[arg].trash
          .slice()
          .reverse()
          .map((id) =>
            btn(
              art(cards[id]) + '<span>' + cards[id].name + '<small>' + id + '</small></span>' + icon('eye'),
              'print:' + id,
              'wide deckrow Tide'
            )
          )
          .join('') || '<p>Empty</p>'
      )
    case 'pick':
      return pick(arg)
    case 'view':
      return sel[0] === 'h' ? inspect(game.seats[0].hand[i]) : inspectUnit(shown.seats[0], i)
    case 'cancel':
      sel = targeting = ''
      return table()
    case 'target':
      return act({ type: targeting, i, j: Number(arg.split('-')[1]) })
    case 'effect':
      return effectDialog()
    case 'resolve':
      return act(moves[Number(arg)])
    case 'emptyCounter':
      return act({ type: 'counter', i, j: -1 })
    case 'do':
      if (
        arg === 'attack' ||
        (arg === 'counter' && moves.some((m) => m.type === arg && m.i === i && m.j >= 0)) ||
        (arg === 'play' && moves.some((m) => m.type === arg && m.i === i && m.j))
      ) {
        targeting = arg
        return table()
      }
      return act(moves.find((a) => a.type === arg && (a.i === undefined || a.i === i)))
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay.firstChild) close()
})
function openLinkedArtwork() {
  if (location.hash !== '#artwork') return
  artworkDialog()
  history.replaceState(null, '', location.pathname + location.search)
}
restoreArtwork().then(() => {
  render()
  openLinkedArtwork()
  window.addEventListener('hashchange', openLinkedArtwork)
})
if (location.protocol !== 'file:' && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.querySelector('#notice').textContent = 'Offline cache unavailable.'
  })

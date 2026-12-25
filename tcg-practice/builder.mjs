import { cards, engine, starters } from './cards.mjs'
import { parse, serialize } from './decks.mjs'
import { icon } from './icons.mjs'
import { imageURL } from './artwork.mjs'

const { errors } = engine
const count = (d) => Object.values(d.list).reduce((a, b) => a + b, 0)
export function editor({ app, header, inspect, art, esc, btn, dialog, close, library, commit, exit }) {
  let draft, source, editing, dirty, query, filter, showDeck
  const el = (id) => document.getElementById(id)
  function open(index) {
    source = index
    editing = index >= starters.length
    draft =
      index < 0
        ? { name: '', leader: starters[0].leader, list: {} }
        : JSON.parse(JSON.stringify(library[index]))
    if (index >= 0 && index < starters.length) draft.name += ' copy'
    dirty = false
    showDeck = index >= 0 && !!imageURL(draft.leader)
    query = ''
    filter = 'All'
    draw()
  }
  function draw() {
    const leader = cards[draft.leader]
    app.innerHTML =
      header(btn(icon('back') + 'Match Setup', 'build:exit')) +
      `
      <main class="builder${showDeck ? ' showingDeck' : ''}">
      <div class="flex"><h1>Deck Builder</h1><div class="tools">
      ${btn('Import', 'build:import')}${btn('Export', 'build:export')}</div></div>
      <div class="deckSwitch" role="group" aria-label="Deck Builder view">
        ${btn('Cards', 'build:cards', '', 'aria-pressed="' + !showDeck + '"')}
        ${btn('Deck · <span id="total"></span>', 'build:deck', '', 'aria-pressed="' + showDeck + '"')}
      </div>
      <div class="collection">
        <div class="flex"><strong id="deckName"></strong>
        ${btn(icon('image') + 'Artwork', 'artwork')}</div>
        <div id="stacks"></div>
        <div class="tools">${btn('Edit cards', 'build:edit')}${btn('Save deck', 'build:gallerySave', 'primary', 'id="gallerySave"')}</div>
        <p id="deckIssue" role="status"></p>
      </div>
      <div class="workspace">
      <aside>
        <div class="flex"><small>Deck library</small>${btn('+ New', 'build:new')}</div>
        <select id="source" aria-label="Deck library"><option value="-1">New deck</option>${library.map((d, i) => `<option value="${i}" ${source === i ? 'selected' : ''}>${esc(d.name)}${i < starters.length ? ' · preset' : ''}</option>`).join('')}</select>
        ${source >= 0 ? btn(source < starters.length ? 'Editing a preset copy' : 'Duplicate deck', 'build:duplicate', '', source < starters.length ? 'disabled' : '') : ''}
        <label>Deck name<input id="name" maxlength="36" value="${esc(draft.name)}" placeholder="Enter a name"></label>
        <label>Leader · ${leader.color}<select id="leader">${Object.values(cards)
          .filter((c) => c.leader)
          .map(
            (c) => `<option value="${c.id}" ${c === leader ? 'selected' : ''}>${c.short} · ${c.id}</option>`
          )
          .join('')}</select></label>
        ${btn(art(leader) + 'Leader ability ' + icon('eye'), 'build:inspect:' + leader.id, 'ability')}
        <div class="flex"><small>Elbaph practice</small><b id="count"></b></div>
        <div id="progress"><i></i></div>
        <div id="errors" role="status"></div>
        ${btn(editing ? 'Save changes' : 'Save deck', 'build:save', 'primary', 'id="saveDeck"')}
      </aside>
      <div class="catalog">
        <div class="filters"><input type="search" id="query" placeholder="Search name or ID" aria-label="Search" value="${esc(query)}">
        <select id="filter" aria-label="Filter cards">${['All', 'In deck', 'Counter +2000', 'Rush', 'Search', 'Event', 'Elbaph', 'Straw Hat Crew'].map((f) => '<option ' + (f === filter ? 'selected' : '') + '>' + f + '</option>').join('')}</select></div>
        <div id="grid"></div>
      </div>
      </div>
    </main>`
    el('query').oninput = (e) => {
      query = e.target.value
      grid()
    }
    el('filter').onchange = (e) => {
      filter = e.target.value
      grid()
    }
    el('name').oninput = (e) => {
      draft.name = e.target.value
      dirty = true
      status()
    }
    el('source').onchange = (e) => {
      const n = Number(e.target.value)
      e.target.value = source
      check(String(n))
    }
    el('leader').onchange = (e) => {
      const id = e.target.value
      e.target.value = draft.leader
      if (count(draft))
        dialog(
          'Switch Leader?',
          `<p>The new colour cannot use these cards. Switching clears the working list. Saved decks stay unchanged.</p>${btn('Switch and clear', 'build:swap:' + id, 'primary')}`
        )
      else swap(id)
    }
    grid()
  }
  function swap(id) {
    draft.leader = id
    draft.list = {}
    dirty = true
    query = ''
    filter = 'All'
    draw()
  }
  function status() {
    const n = count(draft),
      issues = errors(draft)
    const name = draft.name.trim()
    if (!name) issues.push('Give your deck a name.')
    if (library.some((d, i) => (i !== source || !editing) && d.name.toLowerCase() === name.toLowerCase()))
      issues.push('Choose a unique deck name.')
    el('count').textContent = n + ' / 50'
    el('total').textContent = n
    el('deckName').textContent = name || 'New deck'
    el('deckIssue').textContent = issues.join(' ')
    el('gallerySave').disabled = !!issues.length
    el('gallerySave').textContent = editing ? 'Save changes' : 'Save deck'
    el('progress').firstChild.style.width = Math.min(100, n * 2) + '%'
    el('errors').textContent = issues.join(' ') || 'Practice only · 4 copies maximum'
    el('saveDeck').disabled = !!issues.length
  }
  function quantities(c) {
    const n = draft.list[c.id] || 0
    return `<div class="flex copies">${btn('−', 'build:minus:' + c.id, '', `aria-label="Remove ${c.name}" ${n ? '' : 'disabled'}`)}<b>${n}</b>${btn('+', 'build:plus:' + c.id, '', `aria-label="Add ${c.name}" ${n >= 4 ? 'disabled' : ''}`)}</div>`
  }
  function stack(c) {
    const n = c.leader ? 1 : draft.list[c.id]
    const badge = c.leader ? 'Leader' : '×' + n
    const caption = imageURL(c.id)
      ? ''
      : `<span class="stackTitle">${c.short}<small>${c.leader ? c.life + ' LIFE' : 'Cost ' + c.cost} · ${c.event ? 'Event' : c.power}</small></span>`
    return btn(
      '<i></i>'.repeat(n - 1) + `<span class="stackFace">${art(c)}${caption}</span><b>${badge}</b>`,
      'build:inspect:' + c.id,
      'stack' + (c.leader ? ' stackLeader' : ''),
      `aria-label="${c.name} · ${c.id} · ${badge}"`
    )
  }
  function grid() {
    status()
    if (showDeck) {
      const entries = Object.values(cards).filter((c) => draft.list[c.id])
      el('stacks').innerHTML = stack(cards[draft.leader]) + entries.map(stack).join('')
      return
    }
    const pool = Object.values(cards).filter(
      (c) =>
        !c.leader &&
        c.color === cards[draft.leader].color &&
        (c.name + ' ' + c.id).toLowerCase().includes(query.trim().toLowerCase()) &&
        (filter === 'All' ||
          (filter === 'In deck' && draft.list[c.id]) ||
          (filter === 'Counter +2000' && c.counter === 2000) ||
          filter === c.skill ||
          c.traits.split(' / ').includes(filter))
    )
    el('grid').innerHTML =
      pool
        .map((c) => {
          return `<article class="Tide">${btn(art(c) + `<span><b>${c.name}</b><small>${c.id} · ${c.skill || 'Ally'}</small></span>`, 'build:inspect:' + c.id, 'thumb')}
      <div class="numbers">Cost ${c.cost} <i></i> ${c.event ? 'Counter +' + c.amount : 'Power ' + c.power + ' · +' + c.counter}</div>
      ${quantities(c)}</article>`
        })
        .join('') || '<p>No matching cards.</p>'
  }
  function check(to) {
    if (!dirty) return go(to)
    dialog('Discard unsaved edits?', btn('Discard edits', 'build:leave:' + to, 'primary'))
  }
  function go(to) {
    if (to === 'exit') exit()
    else open(Number(to))
  }
  function command(cmd, id) {
    switch (cmd) {
      case 'exit':
        return check('exit')
      case 'new':
        return check('-1')
      case 'leave':
        close()
        return go(id)
      case 'swap':
        close()
        return swap(id)
      case 'inspect':
        return inspect(id, cards[id].leader ? '' : quantities(cards[id]))
      case 'edit':
      case 'cards':
      case 'deck':
        showDeck = cmd === 'deck'
        draw()
        return window.scrollTo(0, 0)
      case 'duplicate':
        editing = false
        source = -1
        draft.name = draft.name.slice(0, 31) + ' copy'
        dirty = true
        return draw()
      case 'minus':
      case 'plus': {
        const n = (draft.list[id] || 0) + (cmd === 'plus' ? 1 : -1)
        if (n < 0 || n > 4) return
        if (n) draft.list[id] = n
        else delete draft.list[id]
        dirty = true
        grid()
        if (document.querySelector('#overlay .copies')) command('inspect', id)
        return
      }
      case 'gallerySave':
      case 'save':
        if (!el('saveDeck').disabled)
          commit({ ...draft, name: draft.name.trim() }, editing ? source : library.length)
        return
      case 'import':
        return dialog(
          'Import a deck',
          `<p>Paste one quantity and ID per line, including one Leader. Use 50 cards of its colour, up to 4 of each. A valid import opens a new copy and replaces unsaved edits.</p><textarea id="raw" aria-label="Deck list" placeholder="1 OP17-079&#10;4 OP17-086&#10;2 OP17-094"></textarea><p id="problems" role="alert"></p>${btn('Import as copy', 'build:parse', 'primary')}`
        )
      case 'parse': {
        const { deck, issues } = parse(el('raw').value, 'Imported deck', cards, errors)
        if (issues.length) {
          el('problems').textContent = issues.join(' ')
          return
        }
        draft = deck
        source = -1
        editing = false
        dirty = true
        query = ''
        filter = 'All'
        showDeck = true
        close()
        return draw()
      }
      case 'export':
        return dialog(
          'Export deck',
          `<p>Elbaph practice · ${esc(draft.name)} · ${count(draft)} cards</p><textarea readonly id="raw" aria-label="Deck list">${serialize(draft)}</textarea>${btn('Copy list', 'build:copy')}`
        )
      case 'copy': {
        const area = el('raw')
        area.focus()
        area.select()
        area.setSelectionRange(0, area.value.length)
        const b = document.querySelector('[data-cmd="build:copy"]')
        const fallback = () => {
          b.textContent = document.execCommand('copy') ? 'Copied' : 'Selected · use Copy'
        }
        if (navigator.clipboard?.writeText)
          navigator.clipboard.writeText(area.value).then(() => (b.textContent = 'Copied'), fallback)
        else fallback()
      }
    }
  }
  return { open, command, draw }
}

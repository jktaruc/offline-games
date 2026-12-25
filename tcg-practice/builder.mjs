import { cards } from './cards.mjs'
import { count, errors, parse, serialize } from './decks.mjs'
import { icon } from './icons.mjs'

export function editor({ app, header, inspect, art, esc, btn, dialog, close, library, commit, exit }) {
  let draft, source, editing, dirty, query, filter
  const el = (id) => document.getElementById(id)
  function open(index) {
    source = index
    editing = index >= 2
    draft = index < 0 ? { name: '', leader: 'T00', list: {} } : JSON.parse(JSON.stringify(library[index]))
    if (index >= 0 && index < 2) draft.name += ' copy'
    dirty = false
    query = ''
    filter = 'All'
    draw()
  }
  function draw() {
    const leader = cards[draft.leader]
    app.innerHTML =
      header(btn(icon('back') + 'Match Setup', 'build:exit')) +
      `
    <main class="builder">
      <div class="flex"><h1>Deck Builder</h1><div class="tools">
      ${btn('Import', 'build:import')}${btn('Export', 'build:export')}</div></div>
      <div class="workspace">
      <aside>
        <div class="flex"><small>Deck library</small>${btn('+ New', 'build:new')}</div>
        <select id="source" aria-label="Deck library"><option value="-1">New deck</option>${library.map((d, i) => `<option value="${i}" ${source === i ? 'selected' : ''}>${esc(d.name)}${i < 2 ? ' · preset' : ''}</option>`).join('')}</select>
        ${source >= 0 ? btn(source < 2 ? 'Editing a preset copy' : 'Duplicate deck', 'build:duplicate', '', source < 2 ? 'disabled' : '') : ''}
        <label>Deck name<input id="name" maxlength="36" value="${esc(draft.name)}" placeholder="Enter a name"></label>
        <label>Leader<select id="leader">${Object.values(cards)
          .filter((c) => c.leader)
          .map(
            (c) =>
              `<option value="${c.id}" ${c === leader ? 'selected' : ''}>${c.name} · ${c.color} · ${c.id}</option>`
          )
          .join('')}</select></label>
        ${btn(art(leader) + 'Leader ability ' + icon('eye'), 'build:inspect:' + leader.id, 'ability')}
        <div class="flex"><small>Ronin Duel</small><b id="count"></b></div>
        <div id="progress"><i></i></div>
        <div id="errors" role="status"></div>
        ${btn(editing ? 'Save changes' : 'Save deck', 'build:save', 'primary', 'id="saveDeck"')}
      </aside>
      <div class="catalog">
        <div class="filters"><input type="search" id="query" placeholder="Search name or ID" aria-label="Search" value="${esc(query)}">
        <select id="filter" aria-label="Filter cards">${['All', 'In deck', 'Blocker', 'Counter +2', 'Rush', 'Scout', 'Surge'].map((f) => '<option ' + (f === filter ? 'selected' : '') + '>' + f + '</option>').join('')}</select></div>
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
          `<p>The new colour cannot use these allies. Switching clears the working list. Saved decks stay unchanged.</p>${btn('Switch and clear', 'build:swap:' + id, 'primary')}`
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
    el('progress').firstChild.style.width = Math.min(100, n * 2) + '%'
    el('errors').textContent = issues.join(' ') || 'Valid deck · 4 copies maximum'
    el('saveDeck').disabled = !!issues.length
  }
  function grid() {
    const pool = Object.values(cards).filter(
      (c) =>
        !c.leader &&
        c.color === cards[draft.leader].color &&
        (c.name + ' ' + c.id).toLowerCase().includes(query.trim().toLowerCase()) &&
        (filter === 'All' ||
          (filter === 'In deck' && draft.list[c.id]) ||
          (filter === 'Counter +2' && c.counter === 2) ||
          filter === c.skill)
    )
    el('grid').innerHTML =
      pool
        .map((c) => {
          const n = draft.list[c.id] || 0
          return `<article class="${c.color}">${btn(art(c) + `<span><b>${c.name}</b><small>${c.id} · ${c.skill || 'Ally'}</small></span>`, 'build:inspect:' + c.id, 'thumb')}
      <div class="numbers">Cost ${c.cost} <i></i> Power ${c.power} <i></i> Counter +${c.counter}</div>
      <div class="flex">${btn('−', 'build:minus:' + c.id, '', `aria-label="Remove ${c.name}" ${n ? '' : 'disabled'}`)}<b>${n}</b>${btn('+', 'build:plus:' + c.id, '', `aria-label="Add ${c.name}" ${n >= 4 ? 'disabled' : ''}`)}</div></article>`
        })
        .join('') || '<p>No matching allies.</p>'
    status()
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
        return inspect(id)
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
        return grid()
      }
      case 'save':
        if (!el('saveDeck').disabled)
          commit({ ...draft, name: draft.name.trim() }, editing ? source : library.length)
        return
      case 'import':
        return dialog(
          'Import a deck',
          `<p>Paste one quantity and ID per line, including one Leader. Use 50 allies of its colour, up to 4 of each. A valid import opens a new copy and replaces unsaved edits.</p><textarea id="raw" aria-label="Deck list" placeholder="1 T00&#10;4 T01&#10;4 T02"></textarea><p id="problems" role="alert"></p>${btn('Import as copy', 'build:parse', 'primary')}`
        )
      case 'parse': {
        const { deck, issues } = parse(el('raw').value, 'Imported deck')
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
        close()
        return draw()
      }
      case 'export':
        return dialog(
          'Export deck',
          `<p>Ronin Duel · ${esc(draft.name)} · ${count(draft)} allies</p><textarea readonly id="raw" aria-label="Deck list">${serialize(draft)}</textarea>${btn('Copy list', 'build:copy')}`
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

import { cards } from './cards.mjs'

export const count = (d) => Object.values(d.list).reduce((a, n) => a + n, 0)
export function errors(d) {
  const issues = []
  const leader = cards[d.leader]
  if (!leader?.leader) issues.push('Choose one supported Leader.')
  if (count(d) !== 50) issues.push('Need exactly 50 allies. Currently ' + count(d) + '.')
  for (const [id, n] of Object.entries(d.list)) {
    const card = cards[id]
    if (!card?.id) issues.push('Unsupported card ' + id + '.')
    else if (card.leader) issues.push(id + ' belongs in the Leader slot.')
    else if (leader && leader.color !== card.color)
      issues.push(card.name + ' is outside ' + leader.color + '.')
    if (!Number.isInteger(n) || n < 1 || n > 4) issues.push(id + ' needs 1–4 copies.')
  }
  return issues
}
export function serialize(d) {
  return [
    '1 ' + d.leader,
    ...Object.keys(d.list)
      .sort()
      .map((id) => d.list[id] + ' ' + id)
  ].join('\n')
}
export function parse(raw, name) {
  const d = { name, leader: '', list: {} },
    issues = []
  for (const line of raw.trim().split(/\r?\n/)) {
    if (!line.trim()) continue
    const part = line.trim().toUpperCase()
    let m = part.match(/^(\d+)(?:\s*[X,]\s*|\s+)([A-Z][\w-]*)$/)
    if (!m) {
      const alt = part.match(/^([A-Z][\w-]*?)(?:\s*[X,]\s*|\s+)(\d+)$/)
      if (alt) m = [part, alt[2], alt[1]]
    }
    if (!m || !cards[m[2]]) {
      issues.push('Unknown or unsupported line “' + line.trim() + '”.')
      continue
    }
    const id = m[2],
      n = Number(m[1])
    if (cards[id].leader) {
      if (d.leader || n !== 1) issues.push('Include exactly one Leader.')
      else d.leader = id
    } else if (!Number.isSafeInteger(n) || n < 1) issues.push('Invalid quantity for ' + id + '.')
    else d.list[id] = (d.list[id] || 0) + n
  }
  return { deck: d, issues: issues.concat(errors(d)) }
}

export function serialize(d) {
  return [
    '1 ' + d.leader,
    ...Object.keys(d.list)
      .sort()
      .map((id) => d.list[id] + ' ' + id)
  ].join('\n')
}
export function parse(raw, name, cards, errors) {
  const d = { name, leader: '', list: {} },
    issues = []
  for (const line of raw.trim().split(/\r?\n/)) {
    if (!line.trim() || /^(leader|main deck):?$/i.test(line.trim())) continue
    const part = line.trim().toUpperCase()
    let m = part.match(/^(\d+)(?:\s*[X,]\s*|\s+)([A-Z][\w-]*)$/)
    if (!m) {
      const alt = part.match(/^([A-Z][\w-]*?)(?:\s*[X,]\s*|\s+)(\d+)$/)
      if (alt) m = [part, alt[2], alt[1]]
    }
    if (!m || !Object.prototype.hasOwnProperty.call(cards, m[2])) {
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
  issues.push(...errors(d))
  return { deck: issues.length ? null : d, issues }
}

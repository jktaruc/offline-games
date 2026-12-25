// Ronin Lab • Duel format. Each position is a tile in a faction's 4x4 art sheet.
export const cards = {}
export const text = {
  Blocker: 'Rest to take an attack in place of its target.',
  Rush: 'Can attack on the turn it enters, after your first turn.',
  Surge: 'When taken from Life, reveal this card and draw one extra card.',
  Scout: 'Draw one card when played.',
  Tide: 'Your ready allies with current cost exactly 5 have Blocker. Attached Focus counts toward cost.',
  Ember: 'Your allies get +1 power when attacking.'
}
function faction(color, prefix, name, rows) {
  cards[prefix + '00'] = { id: prefix + '00', name, color, leader: true, power: 5, skill: color }
  rows.forEach(([name, cost, power, counter, skill = ''], art) => {
    const id = prefix + String(art + 1).padStart(2, '0')
    cards[id] = { id, name, cost, power, counter, skill, color, art }
  })
}
faction('Tide', 'T', 'Ren', [
  ['Genbu', 1, 1, 1, 'Blocker'],
  ['Kiri', 1, 2, 2],
  ['Heron', 2, 2, 1, 'Scout'],
  ['Haru', 2, 4, 1],
  ['Moon Koi', 2, 3, 2, 'Surge'],
  ['Sora', 3, 4, 1, 'Blocker'],
  ['Yumi', 3, 5, 1],
  ['Shiro', 3, 4, 2],
  ['Goro', 4, 6, 1],
  ['Fang', 4, 4, 1, 'Rush'],
  ['Mio', 4, 5, 1, 'Scout'],
  ['Orca', 5, 7, 0],
  ['Jin', 5, 6, 1, 'Surge'],
  ['Ryujin', 6, 8, 0],
  ['Hart', 6, 7, 1, 'Scout'],
  ['The Peak', 8, 10, 0]
])
faction('Ember', 'E', 'Akari', [
  ['Kitsu', 1, 2, 1, 'Surge'],
  ['Boar', 1, 3, 1],
  ['Talon', 2, 3, 1, 'Rush'],
  ['Riku', 2, 4, 1],
  ['Neko', 2, 3, 2],
  ['Oni', 3, 5, 1],
  ['Aya', 3, 4, 1, 'Rush'],
  ['Poko', 2, 2, 1, 'Blocker'],
  ['Rei', 3, 4, 2, 'Surge'],
  ['Tora', 4, 7, 1],
  ['Enso', 3, 3, 1, 'Scout'],
  ['Viper', 4, 6, 1, 'Blocker'],
  ['Raiden', 5, 6, 0, 'Rush'],
  ['Kaen', 6, 9, 0],
  ['Phoenix', 6, 7, 1, 'Rush'],
  ['Caldera', 8, 10, 0]
])
function preset(name, leader, counts) {
  const list = {}
  counts.forEach((n, i) => {
    if (n) list[leader[0] + String(i + 1).padStart(2, '0')] = n
  })
  return { name, leader, list }
}
export const starters = [
  preset('Midnight Tide', 'T00', [4, 4, 4, 4, 4, 4, 4, 4, 4, 2, 4, 2, 4, 2]),
  preset('Ember Fang', 'E00', [2, 2, 2, 4, 4, 4, 4, 2, 4, 4, 4, 4, 4, 4, 2])
]

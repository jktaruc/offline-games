// Places, named as an animal might know them. The game never names the park or its landmarks: players who know the
// place should recognise it themselves. Ids match the shared world's landmark list.
export const PLACE_NAMES = {
  ogh: 'The big white house on the rise', crescent: 'The grassy bowl', bath: 'The little bath house', boer: 'The stone monument',
  stones: 'The old stones', dairy: 'The old cottage by the water', river: 'The river bend', george: 'The stone gate by the city',
  mays: 'The far gate', macq: 'The southern gate', roses: 'The rose garden', play: 'The playground by the creek',
};
export const CAMP_NAME = 'The colony’s camp';
export function placeName(landmarks, x, z, camp) {
  if (camp && Math.hypot(x - camp.x, z - camp.z) < camp.r) return CAMP_NAME;
  if (x>360 && x<570 && z>-280 && z< -34) return 'The ring of lights';
  if (x>730 && x<800 && z>-171 && z< -90) return 'The sandstone spire';
  if (x>790 && x<945 && z>-158 && z< -13) return 'The green by the spire';
  if (x > 900) return Math.hypot(x - 1045, z - 195) < 110 ? 'The white lattice on the river' : 'The city by the river';   // Phase 10: the riverfront
  let best = null, bd = 1e9;
  for (const l of landmarks) { const d = Math.hypot(l.x - x, l.z - z); if (d < l.r * 1.6 && d < bd) { bd = d; best = l; } }
  return best ? PLACE_NAMES[best.id] || 'The park' : null;
}

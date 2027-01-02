// Solar position for Parramatta Park (approximate NOAA/Meeus formulation, ~0.1° accuracy — ample for lighting).
export const SITE = { lat: -33.8125, lon: 151.0005 };

export function sunPosition(date, lat = SITE.lat, lon = SITE.lon) {
  const rad = Math.PI / 180;
  const d = date.getTime() / 86400000 - 10957.5;            // days since J2000.0
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const H = (gmst * 15 + lon) * rad - ra;
  const phi = lat * rad;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H)); // from north, clockwise
  return { alt, az: (az + 2 * Math.PI) % (2 * Math.PI) };
}

// World direction (x east, y up, z south) pointing towards the sun.
export function sunDirection(alt, az) {
  return [Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)];
}

// Sydney civil time without relying on the device time zone.
// AEDT (+11) from the first Sunday in October to the first Sunday in April, otherwise AEST (+10).
function firstSunday(y, m) { const d = new Date(Date.UTC(y, m, 1)); return 1 + ((7 - d.getUTCDay()) % 7); }
export function sydneyOffsetHours(date) {
  const y = date.getUTCFullYear();
  const startDst = Date.UTC(y, 9, firstSunday(y, 9), 16);   // 2am AEST = 16:00 UTC previous day
  const endDst = Date.UTC(y, 3, firstSunday(y, 3), 16);     // 3am AEDT = 16:00 UTC previous day
  const t = date.getTime();
  return (t >= startDst || t < endDst) ? 11 : 10;
}
export function sydneyDate(base, hours) {           // Date for local Sydney clock time `hours` on base's Sydney day
  const off = sydneyOffsetHours(base);
  const local = new Date(base.getTime() + off * 3600000);
  const midnightUtc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off * 3600000;
  return new Date(midnightUtc + hours * 3600000);
}
export function sydneySunset(base) {
  for (let h = 21.5; h > 15; h -= 1 / 30) if (sunPosition(sydneyDate(base, h)).alt > -0.833 * Math.PI / 180) return h;
  return 19.5;
}
export const PRESETS = {
  morning: { label: 'Morning', hours: () => 8.0 },
  midday: { label: 'Midday', hours: () => 12.8 },
  golden: { label: 'Golden hour', hours: b => sydneySunset(b) - 0.75 },
  dusk: { label: 'Dusk', hours: b => sydneySunset(b) + 0.3 },
  night: { label: 'Night', hours: () => 22.5 },
  live: { label: 'Live (Sydney time)', hours: null },
};
export function presetDate(name, now = new Date()) {
  const p = PRESETS[name] || PRESETS.midday;
  return p.hours ? sydneyDate(now, p.hours(now)) : now;
}
export function fmtSydneyTime(date) {
  const off = sydneyOffsetHours(date); const l = new Date(date.getTime() + off * 3600000);
  return `${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')}`;
}

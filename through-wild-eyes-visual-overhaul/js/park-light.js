export * from '../../shared/ronin-parramatta/park-light.js';

// Keep the water and cloud clock in sync with filmed and replayed poses.
export function updateParkLight(light, g) {
  const t = g.tour?.replay?.frameTime ?? (g.tour && g.autopilot.on ? g.tour.time : g.t);
  light?.update(t, g.eco?.weather?.storm || 0, g.windStrength ?? .6);
}

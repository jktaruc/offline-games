// Game clock. Time can stand still (Free Roam), or run at a mode's speed in game-seconds per real second. The sun,
// sky and lighting follow it, recomputed every few real seconds because each update rebuilds the sky's light.
import { sunPosition, sydneyDate, sydneySunset, fmtSydneyTime } from '../../parramatta-park-v3/js/sun.js';

export function sunriseHours(base = new Date()) {
  let lo = 3, hi = 9;                                   // bisection on solar altitude crossing −0.833°
  const alt = h => sunPosition(sydneyDate(base, h)).alt * 180 / Math.PI + 0.833;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (alt(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
export class Clock {
  constructor() { this.base = new Date(); this.sunrise = sunriseHours(this.base); this.sunset = sydneySunset(this.base); this.h = 8; this.day = 1; this.scale = 0; this.acc = 1e9; }
  set(h, scale = 0) { this.h = h; this.scale = scale; this.acc = 1e9; }
  get date() { return sydneyDate(this.base, this.h); }
  get text() { return fmtSydneyTime(this.date); }
  get isNight() { return this.h < this.sunrise - 0.25 || this.h > this.sunset + 0.4; }
  // feeding windows used by the cockatoo (morning and late afternoon)
  get cockatooFeeding() { return (this.h > this.sunrise && this.h < this.sunrise + 3) || (this.h > this.sunset - 3.5 && this.h < this.sunset); }
  // midday heat 0..1 (drives water loss)
  get heat() { return Math.max(0, 1 - Math.abs(this.h - 13.5) / 3.5); }
  hoursUntil(target) { let d = target - this.h; if (d < -12) d += 24; return d; }
  // advance; returns true when lighting should be refreshed
  tick(dt) {
    if (!this.scale) return false;
    this.h += dt * this.scale / 3600; if (this.h >= 24) { this.h -= 24; this.day++; }
    this.acc += dt; if (this.acc > 3) { this.acc = 0; return true; } return false;
  }
}

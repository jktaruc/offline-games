// Procedural ambient audio (Web Audio API). Everything is synthesised at runtime, so there are no recording licences.
// Bird calls are stylised approximations (a warbling "magpie-like" phrase, short chirps and a whip-crack style call),
// not recordings of specific species.
export class Ambience {
  constructor(levels) {
    this.levels = Object.assign({ master: 0.8, wind: 0.6, birds: 0.6, river: 0.7, city: 0.5, steps: 0.7 }, levels);
    this.ctx = null; this.next = 0;
  }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.bus = {}; for (const k of ['wind', 'birds', 'river', 'city', 'steps']) { this.bus[k] = c.createGain(); this.bus[k].connect(this.master); }
    const noise = (type) => {
      const len = c.sampleRate * 4, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = type === 'brown' ? (l + 0.02 * w) / 1.02 : w; d[i] = type === 'brown' ? l * 3.5 : w; }
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s;
    };
    // wind through the canopy: band-limited noise with slow gusts
    const wn = noise('white'), wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.6;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.05; wn.connect(wf).connect(this.windGain).connect(this.bus.wind);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.035; lfo.connect(lg).connect(this.windGain.gain); lfo.start();
    // river: gentle broadband babble (scaled by distance to the water)
    const rn = noise('white'), rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1300; rf.Q.value = 0.4;
    const rf2 = c.createBiquadFilter(); rf2.type = 'lowpass'; rf2.frequency.value = 2600;
    this.riverGain = c.createGain(); this.riverGain.gain.value = 0; rn.connect(rf).connect(rf2).connect(this.riverGain).connect(this.bus.river);
    // distant city: low brown-noise rumble (scaled by distance to O'Connell / George St)
    const cn = noise('brown'), cf = c.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 260;
    this.cityGain = c.createGain(); this.cityGain.gain.value = 0.05; cn.connect(cf).connect(this.cityGain).connect(this.bus.city);
    this.apply();
  }
  apply() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.levels.master, t, 0.1);
    for (const k of Object.keys(this.bus)) this.bus[k].gain.setTargetAtTime(this.levels[k], t, 0.1);
  }
  set(k, v) { this.levels[k] = v; this.apply(); }
  tone(f0, f1, dur, when, vol = 0.05, type = 'sine') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) { p.pan.value = this.pan; o.connect(g).connect(p).connect(this.bus.birds); } else o.connect(g).connect(this.bus.birds);
    o.start(when); o.stop(when + dur + 0.05);
  }
  bird(day) {
    const c = this.ctx, t = c.currentTime + 0.05, r = Math.random(); this.pan = Math.random() * 1.6 - 0.8;
    if (r < 0.35) {               // fluting, warbled phrase
      let tt = t; const base = 700 + Math.random() * 300;
      for (let i = 0; i < 6 + Math.random() * 5; i++) { const f = base * (1 + Math.random() * 1.6); this.tone(f, f * (0.85 + Math.random() * 0.4), 0.09 + Math.random() * 0.14, tt, 0.03, 'triangle'); tt += 0.08 + Math.random() * 0.12; }
    } else if (r < 0.7) {         // small-bird chirps
      let tt = t; for (let i = 0; i < 3 + Math.random() * 4; i++) { const f = 3200 + Math.random() * 1800; this.tone(f, f * 1.25, 0.05, tt, 0.018); tt += 0.07 + Math.random() * 0.05; }
    } else if (r < 0.85) {        // whip-crack style call
      this.tone(1600, 5200, 0.22, t, 0.025); this.tone(4800, 3600, 0.08, t + 0.26, 0.02);
    } else {                      // distant raucous screech (cockatoo-like): noisy sawtooth
      this.tone(1100, 900, 0.35, t, 0.012 * day, 'sawtooth');
    }
  }
  step(surface, speed) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const len = 0.09, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, surface === 'grass' ? 3 : 6);
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter();
    f.type = surface === 'asphalt' ? 'highpass' : 'bandpass'; f.frequency.value = { gravel: 2400, asphalt: 1800, grass: 700, deck: 400 }[surface] || 900; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = (surface === 'grass' ? 0.12 : 0.22) * Math.min(1.4, 0.6 + speed * 0.25);
    s.connect(f).connect(g).connect(this.bus.steps); s.start(t);
  }
  update(dt, { riverDist, cityDist, day, wind }) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.riverGain.gain.setTargetAtTime(Math.max(0, 0.16 * (1 - riverDist / 90)), t, 0.4);
    this.cityGain.gain.setTargetAtTime(0.02 + 0.09 * Math.max(0, 1 - cityDist / 350), t, 0.5);
    this.windGain.gain.setTargetAtTime(0.03 + 0.04 * wind, t, 0.8);
    this.next -= dt;
    if (this.next <= 0) { this.next = (day > 0.3 ? 1.2 : 6) + Math.random() * (day > 0.3 ? 4 : 14); if (day > 0.1 || Math.random() < 0.2) this.bird(day); }
  }
}

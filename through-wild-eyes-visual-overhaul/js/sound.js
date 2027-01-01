// Species sounds, synthesised at runtime (no recordings, so no licences). These are stylised approximations:
//   cockatoo screech — a harsh, noisy, downward-sweeping call;
//   flying-fox camp — high squabbling chirps;
//   wingbeats — filtered noise pulses at the species' beat rate (feathers whoosh; the bat's membrane makes a softer, lower flap);
//   world — a dog's bark, distant thunder and rain (Phase 5);
//   duck quacks, duckling peeps and whistling duck wingbeats (Phase 6);
//   the kookaburra's laugh: low chuckles that rise into a loud, rapid 'ha-ha-ha' and fall away again (Phase 7).
// Volume groups: ambience (park ambience from v3), effects (wings, grips, steps) and calls. An optional brief score is mixed separately in the river story.
// Phase 9 mix, from rendering every sound offline at default levels (loudest 50 ms): calls had ranged from -27 dB (possum
// growl) to -49 dB (flying-fox chatter) and thunder was -50 dB. These factors bring calls to about -30 to -35 dB, lift the
// world sounds, and leave steps and claws subtle.
const MIX = { screech: 1, laugh: 2, quack: 1.5, croak: 1.5, chatter: 5, growl: 0.7, bark: 2, thunder: 2.5, splash: 1.8, wing: 1.6 };
export class Voices {
  constructor(amb) { this.amb = amb; this.levels = { effects: 0.8, calls: 0.8 }; }
  get ctx() { return this.amb.ctx; }
  bus(name) {
    const c = this.ctx; if (!c) return null; this._b ||= {};
    if (!this._b[name]) { const g = c.createGain(); g.gain.value = this.levels[name]; g.connect(this.amb.master); this._b[name] = g; }
    return this._b[name];
  }
  set(name, v) { this.levels[name] = v; if (this._b?.[name]) this._b[name].gain.value = v; }
  noise() { const c = this.ctx; if (!this._nb) { const len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this._nb = b; }
    const s = c.createBufferSource(); s.buffer = this._nb; return s; }
  burst({ f = 600, q = 1, dur = 0.12, vol = 0.1, type = 'bandpass', bus = 'effects', pan = 0, when = 0, sweep = 0 }) {
    const c = this.ctx, b = this.bus(bus); if (!c || !b) return; const t = c.currentTime + when, n = this.noise(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (sweep) fl.frequency.exponentialRampToValueAtTime(Math.max(60, f * sweep), t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    n.connect(fl).connect(g); out.connect(b); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.05);
  }
  wing(species, strength = 1) {
    strength *= MIX.wing;
    if (species === 'cockatoo') this.burst({ f: 900, q: 0.7, dur: 0.13, vol: 0.05 * strength, sweep: 0.5 });
    else if (species === 'duck') this.burst({ f: 1500, q: 1.4, dur: 0.07, vol: 0.04 * strength, sweep: 0.7 });   // quick, whistling duck wingbeats
    else if (species === 'ibis') this.burst({ f: 520, q: 0.8, dur: 0.24, vol: 0.055 * strength, sweep: 0.55 });  // big, slow, soft wingbeats
    else if (species === 'kookaburra') this.burst({ f: 1050, q: 0.8, dur: 0.1, vol: 0.045 * strength, sweep: 0.55 });   // quick, whirring beats
    else this.burst({ f: 340, q: 0.9, dur: 0.2, vol: 0.06 * strength, type: 'lowpass', sweep: 0.6 });
  }
  screech(pan = 0, vol = 1) {                         // cockatoo: harsh noisy screech with a downward sweep
    vol *= MIX.screech;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t = c.currentTime;
    for (const [f, d, v] of [[2300, 0.55, 0.12], [3400, 0.5, 0.07], [1500, 0.5, 0.06]]) {
      const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(), n = this.noise(), ng = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + d);
      fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 2.2; ng.gain.value = 0.6;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + 0.04); g.gain.setValueAtTime(v * vol, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(fl); n.connect(ng).connect(fl); fl.connect(g);
      let out = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; } out.connect(b);
      o.start(t); o.stop(t + d + 0.05); n.start(t); n.stop(t + d + 0.05);
    }
  }
  chatter(pan = 0, vol = 1) {                         // flying-fox squabble
    vol *= MIX.chatter;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t = c.currentTime;
    for (let i = 0; i < 2 + Math.random() * 4; i++) { const f = 2200 + Math.random() * 2600, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t + i * 0.07); o.frequency.exponentialRampToValueAtTime(f * (0.7 + Math.random() * 0.6), t + i * 0.07 + 0.08);
      g.gain.setValueAtTime(0.0001, t + i * 0.07); g.gain.exponentialRampToValueAtTime(0.035 * vol, t + i * 0.07 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.09);
      let out = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; } o.connect(g); out.connect(b); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.12); }
  }
  pip(pan,vol) {
    for(const when of [.29,.62]) {
      this.burst({f:1380,q:4,dur:.065,sweep:.55,pan,when,vol:.23*vol,bus:'calls'});
    }
    this.burst({f:2640,q:12,dur:.23,sweep:.67,pan,when:.88,vol:.21*vol,bus:'calls'});
  }
  // Two clipped chirrups followed by a longer, descending rasp.
  // A story cue, deliberately distinct from the random camp chatter.
  kin(pan,vol,young=false) {
    for(const [when,f,dur,sweep] of [[0,3480,.108,.62],[.15,3920,.112,.64],[.43,3610,.32,.41]]) {
      this.burst({f:f*(young?1.14:1),q:16,vol:.38*vol,pan,when,dur,sweep,bus:'calls'});
      this.burst({f:f*.53,q:5,vol:.064*vol,pan,when,dur,sweep,bus:'calls'});
    }
  }
  grip() { this.burst({ f: 1800, q: 3, dur: 0.06, vol: 0.05 }); this.burst({ f: 500, q: 1, dur: 0.18, vol: 0.04, when: 0.03 }); }
  leaves() { this.burst({ f: 3000, q: 0.5, dur: 0.35, vol: 0.035, type: 'highpass' }); }
  step(species) { this.burst({ f: species === 'cockatoo' ? 1200 : species === 'duck' ? 500 : species === 'ibis' ? 420 : species === 'kookaburra' ? 950 : 700, q: 2, dur: 0.05, vol: 0.025 }); }
  // Australian white ibis: a drawn-out, guttural croak (a pulsed, low, rough grunt; a stylised approximation)
  croak(vol = 1, pan = 0) {
    vol *= MIX.croak;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t = c.currentTime, d = 0.75 + Math.random() * 0.3, f = 125 + Math.random() * 25;
    const o = c.createOscillator(), am = c.createOscillator(), amg = c.createGain(), g = c.createGain(), fl = c.createBiquadFilter(), n = this.noise(), ng = c.createGain(), env = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.1, t); o.frequency.linearRampToValueAtTime(f * 0.86, t + d);
    am.type = 'square'; am.frequency.value = 24 + Math.random() * 8; amg.gain.value = 0.5; g.gain.value = 0.5; am.connect(amg).connect(g.gain);   // the rasp: rapid pulses
    fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 1.4; ng.gain.value = 0.35;
    const v = 0.2 * vol; env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(v, t + 0.06); env.gain.setValueAtTime(v * 0.8, t + d * 0.7); env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); n.connect(ng).connect(g); g.connect(fl).connect(env);
    let out = env; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; env.connect(p); out = p; } out.connect(b);
    for (const x of [o, am]) { x.start(t); x.stop(t + d + 0.05); } n.start(t); n.stop(t + d + 0.05);
  }
  // brushtail possum: a deep, rasping growl ending in a hiss (stylised)
  growl(vol = 1, pan = 0) {
    vol *= MIX.growl;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t = c.currentTime, d = 0.9 + Math.random() * 0.4;
    const o = c.createOscillator(), am = c.createOscillator(), amg = c.createGain(), g = c.createGain(), fl = c.createBiquadFilter(), env = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70 + Math.random() * 15, t); o.frequency.linearRampToValueAtTime(95, t + d * 0.6);
    am.type = 'triangle'; am.frequency.value = 11 + Math.random() * 4; amg.gain.value = 0.45; g.gain.value = 0.55; am.connect(amg).connect(g.gain);
    fl.type = 'lowpass'; fl.frequency.value = 900; const v = 0.22 * vol;
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(v, t + 0.08); env.gain.setValueAtTime(v, t + d * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(fl).connect(env); let out = env; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; env.connect(p); out = p; } out.connect(b);
    for (const x of [o, am]) { x.start(t); x.stop(t + d + 0.05); }
    this.burst({ f: 3500, q: 0.7, dur: 0.35, vol: 0.05 * vol, type: 'highpass', when: d * 0.65 });   // the hiss
  }
  // laughing kookaburra: a stylised laugh. A run of short, harsh notes: slow low chuckles that speed up and rise into
  // a loud 'ha-ha-ha', then fall away into chuckles again. `pitch` varies it per bird; `len` scales its length.
  laugh(vol = 1, pan = 0, pitch = 1, len = 1) {
    vol *= MIX.laugh;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t0 = c.currentTime + 0.02, N = Math.round(20 * len), fl = c.createBiquadFilter(), env = c.createGain();
    fl.type = 'bandpass'; fl.frequency.value = 1500 * pitch; fl.Q.value = 0.9; env.gain.value = 1;
    let out = env; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; env.connect(p); out = p; } fl.connect(env); out.connect(b);
    let t = t0;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), peak = Math.sin(Math.PI * Math.min(1, u * 1.15)), f = (430 + 900 * peak) * pitch * (0.96 + Math.random() * 0.08), d = 0.07 + 0.06 * (1 - peak), gap = 0.05 + 0.13 * (1 - peak);
      const o = c.createOscillator(), g = c.createGain(), n = this.noise(), ng = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f * 0.78, t + d);
      const v = (0.05 + 0.15 * peak) * vol; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      ng.gain.value = 0.35; o.connect(g); n.connect(ng).connect(g); g.connect(fl);
      o.start(t); o.stop(t + d + 0.02); n.start(t, Math.random() * 0.5); n.stop(t + d + 0.02); t += d + gap;
    }
  }
  rummage() { for (let i = 0; i < 4; i++) this.burst({ f: 2200 + Math.random() * 1800, q: 0.8, dur: 0.12, vol: 0.03, type: 'highpass', when: i * 0.16 + Math.random() * 0.05 }); }   // plastic and paper rustle
  // Pacific black duck: a loud, nasal quack, often in a falling series (a stylised approximation)
  quack(vol = 1, n = 3, pan = 0) {
    vol *= MIX.quack;
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t0 = c.currentTime;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * 0.24, f = 430 * (1 - i * 0.07), o = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.08, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.17);
      f1.type = 'bandpass'; f1.frequency.value = 1050; f1.Q.value = 3; f2.type = 'bandpass'; f2.frequency.value = 2400; f2.Q.value = 4; mix.gain.value = 1;
      const v = 0.16 * vol * (1 - i * 0.12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      o.connect(f1); o.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(g);
      let out = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; } out.connect(b); o.start(t); o.stop(t + 0.22);
    }
  }
  peep(vol = 0.4) {                                   // ducklings: thin, high peeps
    const c = this.ctx, b = this.bus('calls'); if (!c || !b) return; const t0 = c.currentTime;
    for (let i = 0; i < 2; i++) { const t = t0 + i * 0.13, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(3400, t); o.frequency.exponentialRampToValueAtTime(2700, t + 0.08);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g).connect(b); o.start(t); o.stop(t + 0.1); }
  }
  splash() { this.burst({ f: 1400, q: 0.6, dur: 0.4, vol: 0.06 * MIX.splash, sweep: 0.4 }); }
  // Phase 5 world sounds (also synthesised): a dog's bark, distant thunder and a rain bed whose level follows the storm
  bark(vol = 1) {
    vol *= MIX.bark;
    const c = this.ctx, b = this.bus('effects'); if (!c || !b) return; const t = c.currentTime;
    for (const [k, f] of [[0, 520], [0.2, 470]].slice(0, Math.random() < 0.5 ? 1 : 2)) {
      const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t + k); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + k + 0.12); fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t + k); g.gain.exponentialRampToValueAtTime(0.09 * vol, t + k + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + k + 0.14);
      o.connect(fl).connect(g).connect(b); o.start(t + k); o.stop(t + k + 0.18);
      this.burst({ f: 700, q: 0.8, dur: 0.1, vol: 0.05 * vol, when: k });
    }
  }
  thunder(vol = 1) {                                  // low rolling rumble, no crack (it is always distant)
    vol *= MIX.thunder;
    const c = this.ctx, b = this.bus('effects'); if (!c || !b) return;
    for (let i = 0; i < 4; i++) this.burst({ f: 90 + Math.random() * 60, q: 0.5, dur: 1.4 + Math.random() * 1.4, vol: 0.12 * vol * (1 - i * 0.18), type: 'lowpass', when: i * (0.35 + Math.random() * 0.5) });
  }
  rain(level) {
    if (Math.abs(level - (this._rainL ?? 0)) < 0.01) return; const c = this.ctx, b = this.bus('effects'); if (!c || !b) return; this._rainL = level;
    if (!this._rain) { const n = this.noise(), f = c.createBiquadFilter(), g = c.createGain(); n.loop = true; f.type = 'highpass'; f.frequency.value = 1600; g.gain.value = 0; n.connect(f).connect(g).connect(b); n.start(); this._rain = g; }
    this._rain.gain.setTargetAtTime(0.11 * level, c.currentTime, 0.6);
  }
}

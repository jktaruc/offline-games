// Shared (from Skyfold): sound: everything synthesized with WebAudio. Mix: sfx / wind / ambience / ui buses -> duck -> compressor -> master.
// Generic engine: keyboard, mouse, gamepad and touch feed one snapshot. Game-specific sounds live in the play() switch: add your own names there.
// Mute zeroes the master. play(name) counts every request (QA reads the counts) even before the context exists.
window.AUDIO = (() => {
  let ac = null, master, comp, duckG, noiseBuf, wind = null, birdT = 3, muted = false, sfxVol = 1;
  const bus = {}, played = {};
  const A = { played, ready: () => !!ac, muted: () => muted, level: {} };
  const rr = (a, b) => a + Math.random() * (b - a);

  A.init = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; comp.connect(master); master.connect(ac.destination);
    duckG = ac.createGain(); duckG.connect(comp);
    const mk = (name, g, out) => { bus[name] = ac.createGain(); bus[name].gain.value = g; bus[name].connect(out); };
    mk('sfx', 0.9 * sfxVol, comp); mk('ui', 0.6 * sfxVol, comp); mk('wind', 0.9 * sfxVol, duckG); mk('amb', 0.5 * sfxVol, duckG);
    bus.music = ac.createGain(); bus.music.gain.value = 1; bus.music.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2.2; }   // white with some warmth
    startWind();
  };

  function loopNoise(rate = 1) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 2); return s; }
  function startWind() {
    const filt = (type, f, q) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    // speed wind: a whistling band plus a low rumble
    const hiF = filt('bandpass', 500, 0.9), hiG = gain(0); loopNoise().connect(hiF).connect(hiG).connect(bus.wind);
    const loF = filt('lowpass', 170, 0.7), loG = gain(0); loopNoise(0.7).connect(loF).connect(loG).connect(bus.wind);
    // glider cloth flutter: high noise chopped by a fast LFO
    const flF = filt('highpass', 1400, 0.5), flG = gain(0), flAM = gain(0.5), lfo = ac.createOscillator(), lfoG = gain(0.5);
    lfo.frequency.value = 13; lfo.connect(lfoG).connect(flAM.gain); lfo.start();
    loopNoise(1.2).connect(flF).connect(flAM).connect(flG).connect(bus.wind);
    // island breeze bed with a slow swell
    const bF = filt('lowpass', 520, 0.5), bG = gain(0.09), sw = ac.createOscillator(), swG = gain(220);
    sw.frequency.value = 0.07; sw.connect(swG).connect(bF.frequency); sw.start();
    loopNoise(0.5).connect(bF).connect(bG).connect(bus.amb);
    wind = { hiF, hiG, loG, flG, lfo, bG };
  }

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  }
  function out(node, o) {
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; node.connect(p); p.connect(bus[o.bus || 'sfx']); }
    else node.connect(bus[o.bus || 'sfx']);
  }
  function nz(o) {
    const t = ac.currentTime + (o.t || 0), dur = o.dur || 0.1, a = o.a || 0.004;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = o.rate || 1;
    const f = ac.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + a + dur);
    const g = ac.createGain(); env(g, t, a, o.gain || 0.2, dur);
    s.connect(f).connect(g); out(g, o); s.start(t, Math.random() * 1.5); s.stop(t + a + dur + 0.05);
  }
  function tone(o) {
    const t = ac.currentTime + (o.t || 0), dur = o.dur || 0.1, a = o.a || 0.004;
    const s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + a + dur);
    const g = ac.createGain(); env(g, t, a, o.gain || 0.2, dur);
    let n = g; if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); n = f; }
    s.connect(g); out(n, o); s.start(t); s.stop(t + a + dur + 0.05);
  }
  const grunt = (k = 1, t = 0) => {   // a short breathy effort, made of noise through two vowel formants
    const p = rr(0.92, 1.1);
    nz({ t, f: 620 * p, f2: 720 * p, q: 5, gain: 0.16 * k, a: 0.012, dur: 0.11 });
    nz({ t, f: 1150 * p, f2: 1300 * p, q: 6, gain: 0.09 * k, a: 0.012, dur: 0.1 });
    tone({ t, type: 'sawtooth', f: 190 * p, f2: 240 * p, dur: 0.09, gain: 0.035 * k, lp: 900 });
  };
  const thud = (k, t = 0) => { tone({ t, f: 120, f2: 42, dur: 0.12 + 0.2 * k, gain: 0.25 + 0.4 * k }); nz({ t, type: 'lowpass', f: 380, q: 0.7, gain: 0.25 + 0.3 * k, dur: 0.08 + 0.2 * k }); };
  const foot = (kind, k) => {
    const p = rr(0.85, 1.18);
    if (kind === 'stone' || kind === 'wood') {
      nz({ f: (kind === 'wood' ? 1300 : 2600) * p, q: 3, gain: 0.13 * k, dur: 0.035 });
      tone({ type: 'triangle', f: (kind === 'wood' ? 260 : 520) * p, f2: 200 * p, dur: 0.04, gain: 0.07 * k });
    } else {
      nz({ f: 1100 * p, f2: 700 * p, q: 1.3, gain: 0.16 * k, dur: 0.07 });
      nz({ type: 'highpass', f: 3500, q: 0.7, gain: 0.04 * k, dur: 0.03, t: 0.012 });
    }
    tone({ f: 95 * p, f2: 55, dur: 0.05, gain: 0.12 * k });
  };
  const scrape = (kind, k = 1) => {
    const p = rr(0.9, 1.15), f = kind === 'wood' ? 900 : kind === 'grass' ? 1300 : 1900;
    nz({ f: f * p, f2: f * 1.6 * p, q: 2.2, gain: 0.11 * k, a: 0.01, dur: 0.09, pan: rr(-0.3, 0.3) });
    nz({ type: 'highpass', f: 4000, q: 0.6, gain: 0.03 * k, dur: 0.05, t: 0.03 });
  };
  const flap = (n, k = 1) => { for (let i = 0; i < n; i++) nz({ t: i * 0.045, type: 'highpass', f: rr(700, 1100), q: 0.8, gain: 0.2 * k * (1 - i / (n + 1)), dur: 0.035 }); };
  const chime = (notes, o = {}) => notes.forEach((f, i) => {
    tone({ t: i * (o.gap || 0.08), type: o.type || 'triangle', f, dur: o.dur || 0.5, gain: o.gain || 0.08, bus: 'ui' });
    tone({ t: i * (o.gap || 0.08) + 0.002, type: 'sine', f: f * 2, dur: (o.dur || 0.5) * 0.6, gain: (o.gain || 0.08) * 0.3, bus: 'ui' });
  });

  const SFX = {
    step: e => foot(e.kind, e.sprint ? 1.25 : 1),
    jump: e => { grunt(0.9); nz({ f: 700, f2: 1800, q: 0.8, gain: 0.06, dur: 0.15 }); foot(e.kind, 0.8); },
    land: e => {
      const k = Math.min(1, (e.speed || 0) / 18) + (e.heavy ? 0.5 : 0);
      thud(Math.min(1.2, k)); foot(e.kind, 0.8 + k);
      if (e.from === 'glide') { flap(2, 0.6); nz({ f: 1200, f2: 400, q: 0.7, gain: 0.07, dur: 0.25 }); }
      if (e.heavy) { grunt(1.1, 0.03); nz({ type: 'lowpass', f: 900, f2: 200, q: 0.5, gain: 0.2, dur: 0.5 }); A.duck(0.6, 0.5); }
    },
    glideOpen: () => { flap(4, 1); nz({ f: 400, f2: 1600, q: 0.7, gain: 0.12, a: 0.03, dur: 0.35 }); tone({ type: 'triangle', f: 520, f2: 780, dur: 0.18, gain: 0.03, bus: 'ui' }); },
    glideClose: e => { if (e.quiet) return; flap(2, 0.8); nz({ f: 1400, f2: 500, q: 0.7, gain: 0.08, dur: 0.2 }); },
    climbStart: e => { scrape(e.kind, 1.2); grunt(0.6); },
    grip: e => scrape(e.kind, 0.9),
    climbJump: () => { grunt(1); scrape('stone', 1.4); nz({ f: 600, f2: 1600, q: 0.8, gain: 0.07, dur: 0.18 }); },
    pant: () => { nz({ f: 1300, f2: 900, q: 3, gain: 0.07, a: 0.06, dur: 0.22 }); nz({ t: 0.32, f: 900, f2: 1200, q: 3, gain: 0.05, a: 0.08, dur: 0.2 }); },
    mantle: () => { grunt(0.8); scrape('stone', 1); thud(0.15, 0.2); },
    drop: () => nz({ f: 1200, f2: 500, q: 0.8, gain: 0.07, dur: 0.18 }),
    letGo: () => { nz({ f: 900, f2: 300, q: 3, gain: 0.12, a: 0.04, dur: 0.6 }); scrape('stone', 0.8); },
    exhausted: () => { nz({ f: 1000, f2: 420, q: 4, gain: 0.14, a: 0.05, dur: 0.7 }); tone({ f: 300, f2: 170, dur: 0.4, gain: 0.07, bus: 'ui' }); },
    recovered: () => { chime([660, 990], { gap: 0.07, dur: 0.3, gain: 0.05 }); nz({ f: 800, f2: 1100, q: 3, gain: 0.05, a: 0.08, dur: 0.3 }); },
    pulse: () => { tone({ f: 72, f2: 55, dur: 0.07, gain: 0.3, bus: 'ui' }); tone({ t: 0.13, f: 66, f2: 50, dur: 0.07, gain: 0.22, bus: 'ui' }); tone({ type: 'triangle', f: 880, dur: 0.03, gain: 0.02, bus: 'ui' }); },
    fallout: () => { nz({ type: 'lowpass', f: 3000, f2: 250, q: 0.7, gain: 0.18, a: 0.05, dur: 0.6 }); A.duck(0.5, 0.9); },
    respawn: () => { chime([523, 659, 784], { gap: 0.06, dur: 0.4, gain: 0.05 }); nz({ f: 2500, f2: 6000, q: 1, gain: 0.04, a: 0.1, dur: 0.4 }); },
    summit: () => { chime([523, 659, 784, 1047], { gap: 0.11, dur: 0.9, gain: 0.09 }); chime([392, 523], { gap: 0.2, dur: 1.4, gain: 0.05, type: 'sine' }); A.duck(0.4, 1.2); },
    click: () => tone({ type: 'triangle', f: 1100, f2: 900, dur: 0.04, gain: 0.05, bus: 'ui' }),
    // ---- combat ----
    swing: e => { const p = rr(0.9, 1.12), h = e.heavy ? 1.3 : 1; nz({ f: 900 * p, f2: 2600 * p, q: 1.6, gain: 0.13 * h, a: 0.02, dur: 0.12 * h }); nz({ type: 'highpass', f: 3000, q: 0.5, gain: 0.04, a: 0.02, dur: 0.08 }); if (e.heavy) grunt(1); else if (Math.random() < 0.4) grunt(0.6); },
    cast: e => { grunt(1.1); chime(e.id === 'skyfall' ? [392, 523, 659] : e.id === 'whirl' ? [523, 659, 784] : [659, 880], { gap: 0.04, dur: 0.25, gain: 0.045 });
      nz({ f: 500, f2: 3000, q: 1.2, gain: 0.14, a: 0.05, dur: 0.3 }); },
    hit: e => { const p = rr(0.9, 1.1), k = e.crit ? 1.3 : 1;
      nz({ type: 'lowpass', f: 2400, f2: 600, q: 0.8, gain: 0.32 * k, a: 0.002, dur: 0.09 }); tone({ type: 'square', f: 180 * p, f2: 70, dur: 0.09, gain: 0.12 * k, lp: 1200 });
      tone({ type: 'triangle', f: 1300 * p, f2: 900 * p, dur: 0.05, gain: 0.05 * k }); nz({ f: 700 * p, f2: 1500, q: 6, gain: 0.07, t: 0.03, dur: 0.09 });   // squeak
      if (e.crit) chime([1568, 2093], { gap: 0.03, dur: 0.2, gain: 0.04 }); },
    mobDie: () => { tone({ f: 600, f2: 1400, dur: 0.12, gain: 0.08 }); nz({ type: 'highpass', f: 2500, q: 0.6, gain: 0.12, dur: 0.15, t: 0.05 }); thud(0.3); chime([784, 988, 1319], { gap: 0.06, dur: 0.4, gain: 0.05 }); },
    levelUp: () => { chime([523, 659, 784, 1047, 1319], { gap: 0.08, dur: 0.9, gain: 0.08 }); chime([262, 392], { gap: 0.25, dur: 1.4, gain: 0.05, type: 'sine' }); A.duck(0.5, 1.2); },
    jobUp: () => { chime([659, 880, 1175], { gap: 0.09, dur: 0.7, gain: 0.07 }); },
    hurt: () => { grunt(1.2); thud(0.35); nz({ type: 'lowpass', f: 1800, f2: 400, q: 0.7, gain: 0.2, dur: 0.12 }); },
    miss: () => { nz({ f: 2000, f2: 5000, q: 1, gain: 0.08, dur: 0.15 }); tone({ type: 'triangle', f: 1400, f2: 1900, dur: 0.1, gain: 0.04, bus: 'ui' }); },
    faint: () => { tone({ f: 440, f2: 110, dur: 1.2, gain: 0.1, bus: 'ui' }); nz({ type: 'lowpass', f: 1200, f2: 200, q: 0.7, gain: 0.15, a: 0.1, dur: 1 }); A.duck(0.7, 1.5); },
    wake: () => chime([392, 523, 659], { gap: 0.1, dur: 0.6, gain: 0.05 }),
    notice: () => { tone({ type: 'triangle', f: 880, f2: 1320, dur: 0.08, gain: 0.06 }); tone({ type: 'triangle', t: 0.09, f: 1320, dur: 0.06, gain: 0.05 }); },
    tele: () => { tone({ type: 'sawtooth', f: 220, f2: 520, dur: 0.6, gain: 0.04, lp: 1400, a: 0.1 }); nz({ f: 400, f2: 900, q: 4, gain: 0.05, a: 0.2, dur: 0.5 }); },
    lunge: () => { nz({ f: 700, f2: 300, q: 1.5, gain: 0.14, dur: 0.2 }); tone({ f: 300, f2: 160, dur: 0.12, gain: 0.08 }); },
    mobLand: () => thud(0.12),
    deny: () => { tone({ type: 'square', f: 150, dur: 0.08, gain: 0.05, lp: 800, bus: 'ui' }); tone({ type: 'square', t: 0.1, f: 120, dur: 0.1, gain: 0.05, lp: 800, bus: 'ui' }); },
    lock: () => { tone({ type: 'triangle', f: 1200, f2: 1600, dur: 0.06, gain: 0.05, bus: 'ui' }); tone({ type: 'triangle', t: 0.05, f: 1800, dur: 0.05, gain: 0.04, bus: 'ui' }); },
    unlock: () => tone({ type: 'triangle', f: 1300, f2: 800, dur: 0.07, gain: 0.04, bus: 'ui' }),
    pickup: e => { const g = e && e.coin; tone({ type: 'triangle', f: g ? 1500 : 900, f2: g ? 2100 : 1300, dur: 0.06, gain: 0.04, bus: 'ui' }); if (g) tone({ type: 'sine', t: 0.05, f: 2600, dur: 0.08, gain: 0.025, bus: 'ui' }); },
    rare: () => { chime([880, 1175, 1568, 2093], { gap: 0.07, dur: 0.8, gain: 0.06 }); nz({ type: 'highpass', f: 4000, q: 0.5, gain: 0.05, a: 0.05, dur: 0.6 }); },
    potion: () => { nz({ f: 500, f2: 1400, q: 3, gain: 0.08, a: 0.02, dur: 0.25 }); chime([659, 988], { gap: 0.08, dur: 0.4, gain: 0.045 }); },
    equip: () => { tone({ type: 'square', f: 420, f2: 300, dur: 0.05, gain: 0.04, lp: 1500, bus: 'ui' }); tone({ type: 'triangle', t: 0.05, f: 1250, dur: 0.06, gain: 0.04, bus: 'ui' }); },
    sit: () => { nz({ type: 'lowpass', f: 600, q: 0.7, gain: 0.08, dur: 0.12 }); tone({ type: 'sine', f: 440, f2: 330, dur: 0.3, gain: 0.03, bus: 'ui' }); },
    burst: () => { nz({ f: 300, f2: 1200, q: 1, gain: 0.25, a: 0.01, dur: 0.35 }); thud(0.25); },
    dodge: () => { nz({ f: 600, f2: 1800, q: 0.9, gain: 0.12, a: 0.02, dur: 0.2 }); flap(2, 0.5); },
    slam: () => { thud(1.1); nz({ type: 'lowpass', f: 600, f2: 80, q: 0.6, gain: 0.35, dur: 0.6 }); tone({ f: 80, f2: 35, dur: 0.5, gain: 0.3 }); A.duck(0.5, 0.5); },
    bird: () => { const f = rr(2300, 3400), n = 2 + (Math.random() * 3 | 0), pan = rr(-0.8, 0.8); for (let i = 0; i < n; i++) tone({ t: i * 0.11, f: f * rr(0.9, 1.1), f2: f * rr(1.15, 1.35), dur: 0.06, gain: 0.025, bus: 'amb', pan }); },
  };
  A.play = (name, e = {}) => {
    played[name] = (played[name] || 0) + 1;
    if (!ac || muted || !SFX[name]) return;
    try { SFX[name](e); } catch (err) { /* a dropped sound is never worth a crash */ }
  };
  A.add = (name, fn) => { SFX[name] = fn; };   // games add their own sounds, built from the same helpers
  A.fx = { tone, nz, chime, thud, grunt, flap };
  A.duck = (amount, time) => {
    if (!ac) return; const t = ac.currentTime;
    duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(1 - amount, t, 0.03); duckG.gain.setTargetAtTime(1, t + time, 0.25);
  };
  // continuous layers follow the player every frame
  A.update = (dt, s) => {
    const sp = s.speed, glide = s.glide ? 1 : 0, k = Math.min(1, Math.max(0, (sp - 2.5) / 22));
    A.level.wind = Math.min(0.6, k ** 1.2 * 0.55 + glide * 0.1); A.level.flutter = glide * (0.05 + 0.08 * Math.min(1, sp / 9));
    if (!ac || !wind) return;
    const t = ac.currentTime, on = s.playing ? 1 : 0;
    wind.hiG.gain.setTargetAtTime(A.level.wind * on, t, 0.12); wind.hiF.frequency.setTargetAtTime(380 + sp * 48, t, 0.2);
    wind.loG.gain.setTargetAtTime(Math.min(0.5, sp / 26) * 0.5 * on, t, 0.15);
    wind.flG.gain.setTargetAtTime(A.level.flutter * on, t, 0.08); wind.lfo.frequency.setTargetAtTime(9 + sp * 0.8, t, 0.2);
    wind.bG.gain.setTargetAtTime(0.09 * on + 0.04 * Math.min(1, s.height / 20), t, 0.5);
    if (s.playing) { birdT -= dt; if (birdT <= 0) { birdT = rr(4, 10); if (s.height < 12) A.play('bird'); } }
  };
  // volume for every sound effect bus (0-1); music has its own bus (A.music()) so it can get its own slider
  A.setSfxVol = v => { sfxVol = Math.max(0, Math.min(1, v)); if (!ac) return; const t = ac.currentTime; for (const [n, b] of [['sfx', 0.9], ['ui', 0.6], ['wind', 0.9], ['amb', 0.5]]) bus[n].gain.setTargetAtTime(b * sfxVol, t, 0.03); };
  A.ctx = () => ac; A.music = () => bus.music || null; A.noise = () => noiseBuf;
  A.setMuted = m => { muted = !!m; if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ac.currentTime, 0.05); };
  return A;
})();

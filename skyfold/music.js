// Skyfold music: original, all generated live with WebAudio (no samples, nothing to download, works offline).
// Tracks are data in TRACKS: bpm, key, chords, and which layers play (pad, arp, bass, lead, perc, lift). Each track has its own gain,
// so switching crossfades. One scheduler (a 100 ms timer, 0.5 s look-ahead) writes notes for the current track only.
// Low graphics (lite) drops the lead, lift and echo and thins the arpeggio, so a phone runs at most ~4 voices at once.
// Starts only after AUDIO.init() (first user input). The Music slider sets the music bus; SFX has its own (AUDIO.setSfxVol).
window.MUSIC = (() => {
  const M = { cur: null, vol: 0.6, lite: false, want: 'title' };
  let ac = null, bus = null, tone = null, echo = null, tm = null, trk = null, nextT = 0, step = 0, held = null, stingUntil = 0, calmT = 0, fightT = 0, paused = false;
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12), rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

  // Chords are semitone offsets from the key root (midi). arp / perc patterns have 8 steps per bar (eighth notes), 4 beats a bar.
  // pad: how many chord tones sustain. arp: indices into the chord (wrapping up an octave), -1 = rest. perc: k kick, s brush, h tick, w wood.
  const TRACKS = {
    title: { bpm: 70, root: 60, scale: [0, 2, 4, 6, 7, 9, 11], bars: [[0, 4, 7, 11, 14], [-5, 2, 7, 11, 14], [-3, 0, 4, 7, 11], [-7, 0, 4, 6, 11]],
      pad: 0.16, arp: [0, -1, 2, -1, 3, -1, 2, -1], arpG: 0.06, bass: 0.1, lead: 0.5, leadG: 0.075 },
    town: { bpm: 100, root: 55, scale: [0, 2, 4, 7, 9], bars: [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, 0, 5, 9], [-5, 2, 7, 11]],
      pad: 0.07, arp: [0, 2, 1, 2, 3, 2, 1, 2], arpG: 0.07, arpType: 'pluck', bass: 0.11, bassPat: [1, 0, 0, 1, 1, 0, 0, 0], lead: 0.35, leadG: 0.07, perc: 'w.w.w.ww' },
    field: { bpm: 76, root: 62, scale: [0, 2, 4, 6, 7, 9, 11], bars: [[0, 7, 11, 14], [-5, 2, 7, 9], [-7, 0, 4, 7, 11], [-3, 4, 7, 11]],
      pad: 0.15, arp: [0, -1, 1, -1, 2, -1, 3, -1], arpG: 0.055, bass: 0.09, lead: 0.4, leadG: 0.07, lift: true },
    combat: { bpm: 126, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], bars: [[0, 7, 12, 15], [-2, 5, 10, 14], [-4, 3, 7, 12], [-5, 2, 7, 10]],
      pad: 0.07, arp: [0, 1, 2, 1, 0, 1, 3, 1], arpG: 0.06, arpType: 'pluck', bass: 0.14, bassPat: [1, 0, 1, 1, 1, 0, 1, 0], lead: 0.3, leadG: 0.06, perc: 'k.hsk.hs' },
    boss: { bpm: 140, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], bars: [[0, 7, 12, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 11]],
      pad: 0.1, arp: [0, 2, 1, 2, 0, 3, 1, 3], arpG: 0.07, arpType: 'pluck', bass: 0.17, bassPat: [1, 1, 0, 1, 1, 1, 0, 1], lead: 0.45, leadG: 0.08, perc: 'kwhskwhs', drone: true },
  };

  // ---- voices (each is a handful of nodes that stop themselves) ----
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur); }
  function osc(out, type, f, t, a, dur, peak, det) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
    env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dur + 0.05);
  }
  const bell = (out, f, t, peak, dur = 1.1) => { osc(out, 'sine', f, t, 0.004, dur, peak); if (!M.lite) osc(out, 'sine', f * 2.76, t, 0.003, dur * 0.25, peak * 0.22); };
  const pluck = (out, f, t, peak) => { osc(out, 'triangle', f, t, 0.003, 0.28, peak); };
  const soft = (out, f, t, dur, peak) => { osc(out, 'triangle', f, t, Math.min(0.25, dur * 0.3), dur, peak); };
  function noiseHit(out, t, f, peak, dur, type = 'highpass') {
    const nb = AUDIO.noise(); if (!nb) return; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nb; fl.type = type; fl.frequency.value = f; env(g, t, 0.003, peak, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, rr(0, 1.5)); s.stop(t + dur + 0.05);
  }
  function drum(out, c, t, k) {
    if (c === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); env(g, t, 0.004, 0.2 * k, 0.16); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22); }
    else if (c === 's') noiseHit(out, t, 2500, 0.07 * k, 0.1, 'bandpass');
    else if (c === 'h') noiseHit(out, t, 7000, 0.035 * k, 0.04);
    else if (c === 'w') osc(out, 'triangle', 880 * (Math.random() < 0.5 ? 1 : 1.12), t, 0.002, 0.05, 0.06 * k);
  }

  // ---- a track: its own gain node, scheduler state ----
  function build(name) {
    const d = TRACKS[name], g = ac.createGain(); g.gain.value = 0; g.connect(tone);
    return { name, d, g, lead: 3, liftG: 0, spb: 60 / d.bpm / 2 };   // seconds per eighth step
  }
  function chordAt(t, bar) { return t.d.bars[bar % t.d.bars.length]; }
  const note = (t, deg, oct = 0) => { const sc = t.d.scale; return t.d.root + oct * 12 + sc[((deg % sc.length) + sc.length) % sc.length] + 12 * Math.floor(deg / sc.length); };
  const chordNote = (t, ch, i) => t.d.root + ch[i % ch.length] + 12 * Math.floor(i / ch.length);

  function schedule(t, when, st) {   // st: eighth-step counter. 8 steps per bar
    const d = t.d, s = st % 8, bar = Math.floor(st / 8), ch = chordAt(t, bar), out = t.g, lite = M.lite;
    if (s === 0) {   // pad: the chord, a bar long, slow in and out
      const dur = t.spb * 8, n = lite ? 2 : Math.min(3, ch.length);
      for (let i = 0; i < n; i++) osc(out, 'sine', mtof(chordNote(t, ch, i) - (i === 0 ? 12 : 0)), when, dur * 0.35, dur * 0.8, d.pad, rr(-6, 6));
      if (d.drone && !lite) osc(out, 'sawtooth', mtof(d.root - 24), when, 0.3, dur, 0.03);
    }
    const ai = d.arp[s];   // arpeggio / pluck
    if (ai >= 0 && (!lite || s % 4 === 0 || d.arpType === 'pluck' && s % 2 === 0)) {
      const f = mtof(chordNote(t, ch, ai) + 12);
      if (d.arpType === 'pluck') pluck(out, f, when, d.arpG); else bell(out, f, when, d.arpG);
    }
    if (d.bass && (d.bassPat ? d.bassPat[s] : (s === 0 || s === 4))) osc(out, 'sine', mtof(chordNote(t, ch, 0) - 12), when, 0.01, t.spb * (d.bassPat ? 1.6 : 3.6), d.bass);
    if (d.perc && !lite || d.perc && s % 2 === 0) { const c = d.perc[s]; if (c !== '.') drum(out, c, when, 1); }
    if (d.lead && !lite && s % 2 === 0 && Math.random() < d.lead * (s === 0 ? 1.4 : 1)) {   // a sparse wandering melody, small steps
      t.lead = Math.max(0, Math.min(13, t.lead + pick([-2, -1, -1, 0, 1, 1, 2]))); soft(out, mtof(note(t, t.lead, 0) + 12), when, t.spb * pick([1.5, 2, 3]), d.leadG);
    }
    if (d.lift && !lite && s % 2 === 1) {   // a quick shimmer over the top, heard only while gliding (liftG follows the player)
      if (t.liftG > 0.03) bell(out, mtof(chordNote(t, ch, (step >> 1) % 4) + 24), when, 0.05 * t.liftG, 0.5);
    }
  }
  function tick() {
    if (!ac || !trk) return;
    const now = ac.currentTime; if (nextT < now - 0.1) nextT = now + 0.05;   // the tab slept: skip ahead instead of firing a burst
    while (nextT < now + 0.5) { schedule(trk, nextT, step++); nextT += trk.spb; }
  }

  // ---- switching ----
  function fadeTo(t, v, time) { t.g.gain.cancelScheduledValues(ac.currentTime); t.g.gain.setTargetAtTime(v, ac.currentTime, time); }
  M.play = name => {
    if (!ac || !TRACKS[name] || (trk && trk.name === name)) return;
    if (trk) { const old = trk; fadeTo(old, 0, 0.7); setTimeout(() => { try { old.g.disconnect(); } catch (e) { /* gone */ } }, 4500); }
    trk = build(name); fadeTo(trk, 1, 0.9); step = 0; nextT = ac.currentTime + 0.1; M.cur = name; tick();
  };
  M.begin = () => {   // call after AUDIO.init() (a user gesture has happened)
    if (ac) return; ac = AUDIO.ctx(); const mb = AUDIO.music(); if (!ac || !mb) return;
    bus = mb; tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 16000; tone.Q.value = 0.4;
    const mg = ac.createGain(); mg.gain.value = M.vol * 0.9; M.mg = mg; tone.connect(mg); mg.connect(bus);
    if (!M.lite) {   // a soft echo gives the airy room; skipped on Low
      echo = ac.createDelay(1); echo.delayTime.value = 0.375; const fb = ac.createGain(); fb.gain.value = 0.32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      tone.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); const eg = ac.createGain(); eg.gain.value = 0.5; lp.connect(eg); eg.connect(mg);
    }
    tm = setInterval(tick, 100); M.play(M.want);
  };
  M.setVol = v => { M.vol = Math.max(0, Math.min(1, v)); if (M.mg) M.mg.gain.setTargetAtTime(M.vol * 0.9, ac.currentTime, 0.05); };
  M.setLite = l => { M.lite = !!l; };
  M.sting = () => {   // the Chapter 1 ending: the music steps back, a short rising phrase resolves to a bright chord
    if (!ac) return; const t0 = ac.currentTime + 0.2; stingUntil = performance.now() + 9000;
    if (trk) fadeTo(trk, 0.12, 0.4);
    const g = ac.createGain(); g.gain.value = 1; g.connect(tone); const root = 60;
    [0, 4, 7, 11, 14, 16, 19].forEach((n, i) => { bell(g, mtof(root + 12 + n), t0 + i * 0.16, 0.1, 2.2); });
    [0, 4, 7, 11, 14].forEach((n, i) => osc(g, 'sine', mtof(root + (i ? n : -12)), t0 + 1.0, 1.1, 4.2, i ? 0.09 : 0.14, rr(-5, 5)));
    bell(g, mtof(root + 31), t0 + 1.4, 0.08, 3);
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, 8000);
  };

  // per frame: pick the track from what is happening; pause muffles the music; glide opens the lift layer
  M.update = (dt, s) => {
    if (!ac) return;
    paused = !!s.paused; tone.frequency.setTargetAtTime(paused ? 700 : 16000, ac.currentTime, 0.12);
    if (performance.now() < stingUntil) return;
    if (stingUntil) { stingUntil = 0; if (trk) fadeTo(trk, 1, 1.5); }
    let want = s.started ? (s.town ? 'town' : 'field') : 'title';
    if (s.started && !s.town) {
      if (s.boss) fightT = 5; else if (s.fight) fightT = Math.max(fightT, 3.5); else fightT = Math.max(0, fightT - dt);
      if (s.boss) want = 'boss'; else if (fightT > 0) want = 'combat';
      if (M.cur === 'boss' && !s.boss && fightT > 0) want = 'boss';
    }
    if (!paused) { if (want !== M.want) { calmT += dt; if (calmT > (want === 'boss' || want === 'combat' ? 0.25 : 1.2)) { M.want = want; calmT = 0; M.play(want); } } else calmT = 0; }
    if (trk) trk.liftG += ((s.glide ? 1 : 0) - trk.liftG) * Math.min(1, dt * 1.5);
  };
  return M;
})();

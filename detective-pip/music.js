// Detective Pip — background music, played live with Web Audio (no audio files).
// An original, gently sneaky tiptoe tune in A minor: plucky walking bass, soft melody, light ticks.
// Music.start() / Music.stop() / Music.on. Browsers only allow sound after a tap, so call start() from a tap.
window.Music = (() => {
  'use strict';
  let BPM = 104, EIGHTH = 60 / BPM / 2;
  const midi = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0); };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // one bar = 8 eighth notes; '-' = rest / hold
  const bar = str => str.trim().split(/\s+/);
  const MELODY = [
    // A section
    'A4 - C5 - E5 D5 C5 -', 'B4 - G#4 - B4 - E4 -', 'A4 - C5 - E5 - G5 F5', 'E5 - - - - - - -',
    'F5 - E5 - D5 - C5 -', 'B4 - C5 - D5 - E5 -', 'C5 - A4 - B4 - G#4 -', 'A4 - - - - - - -',
    // B section
    'D5 - F5 - A5 - F5 -', 'E5 - C5 - A4 - - -', 'F5 - E5 - D5 - C5 -', 'B4 - G#4 - E4 - - -',
    'D5 - F5 - A5 - G5 F5', 'E5 - C5 - E5 - A5 -', 'G#5 - E5 - D5 - B4 -', 'A4 - - - - - - -',
  ].flatMap(bar);
  const BASS = [
    'A2 C3 E3 C3', 'E2 G#2 B2 G#2', 'A2 C3 E3 G3', 'C3 E3 G3 E3', 'F2 A2 C3 A2', 'G2 B2 D3 B2', 'E2 G#2 B2 E3', 'A2 E2 A2 -',
    'D2 F2 A2 F2', 'A2 C3 E3 C3', 'F2 A2 C3 A2', 'E2 G#2 B2 G#2', 'D2 F2 A2 F2', 'A2 C3 E3 C3', 'E2 G#2 B2 E3', 'A2 E2 A2 -',
  ].flatMap(b => bar(b).flatMap(n => [n, '-']));   // quarter notes -> 2 eighths each
  // second tune for Find It!: bouncy and bright, in C major
  const FIND_MELODY = [
    'C5 - E5 G5 - E5 C5 -', 'D5 - F5 A5 - F5 D5 -', 'E5 G5 C6 - B5 G5 E5 -', 'D5 - - - G4 - - -',
    'C5 - E5 G5 - E5 C5 -', 'D5 - F5 A5 - G5 F5 -', 'E5 D5 C5 - G4 - B4 -', 'C5 - - - - - - -',
    'A4 - C5 E5 - C5 A4 -', 'G4 - B4 D5 - B4 G4 -', 'F4 A4 C5 F5 - E5 D5 -', 'E5 - D5 - C5 - B4 -',
    'A4 - C5 E5 - G5 F5 -', 'E5 - G5 C6 - B5 A5 -', 'G5 - F5 - D5 - B4 -', 'C5 - - - G4 - C5 -',
  ].flatMap(bar);
  const FIND_BASS = ['C3 G2 C3 G2', 'D3 A2 D3 A2', 'C3 G2 E3 G2', 'G2 D3 G2 B2', 'C3 G2 C3 G2', 'D3 A2 F3 A2', 'G2 D3 G2 B2', 'C3 G2 C3 -',
    'A2 E3 A2 E3', 'G2 D3 G2 D3', 'F2 C3 F2 C3', 'G2 D3 G2 B2', 'A2 E3 A2 C3', 'C3 G2 E3 G2', 'G2 D3 B2 D3', 'C3 G2 C3 -'].flatMap(b => bar(b).flatMap(n => [n, '-']));
  const TRACKS = { myst: { bpm: 104, mel: MELODY, bass: BASS, wave: 'triangle' }, find: { bpm: 124, mel: FIND_MELODY, bass: FIND_BASS, wave: 'square' } };
  let track = TRACKS.myst;
  const LEN = MELODY.length;

  let ctx = null, master = null, timer = null, step = 0, nextT = 0, noise = null;
  function ensure() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
    master.connect(lp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(freq, t, dur, type, vol, attack = 0.006) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function tick(t, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = vol;
    s.connect(f).connect(g).connect(master); s.start(t);
  }
  function holdLen(arr, i) { let n = 1; while (n < 8 && arr[(i + n) % arr.length] === '-') n++; return n; }
  function play(i, t) {
    const m = track.mel[i], b = track.bass[i];
    if (m !== '-') { const d = holdLen(track.mel, i) * EIGHTH; tone(hz(midi(m)), t, Math.min(d, 0.9), track.wave, track.wave === 'square' ? 0.07 : 0.22); tone(hz(midi(m)) * 2, t, 0.12, 'sine', 0.03); }
    if (b !== '-') tone(hz(midi(b)), t, 0.22, 'triangle', 0.32, 0.004);         // plucky, tiptoe bass
    if (i % 2 === 1) tick(t, 0.05);                                             // soft off-beat tick
    if (i % 8 === 0) tone(70, t, 0.18, 'sine', 0.18, 0.003);                    // gentle thump on beat one
  }
  function scheduler() {
    while (nextT < ctx.currentTime + 0.25) {
      play(step % track.mel.length, nextT);
      nextT += EIGHTH * (step % 2 === 0 ? 1.12 : 0.88);   // a little swing
      step++;
    }
  }
  return {
    get on() { return !!timer; },
    get state() { return ctx ? ctx.state : 'not started'; },
    start() {
      try {
        ensure(); ctx.resume();
        if (timer) return;
        nextT = ctx.currentTime + 0.08;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.2);   // fade in
        timer = setInterval(scheduler, 60); scheduler();
      } catch (e) { /* no audio on this device */ }
    },
    // switch tune (Mysteries or Find It!); starts from the top of the new tune
    play(name) {
      const t = TRACKS[name]; if (!t || t === track) return;
      track = t; BPM = t.bpm; EIGHTH = 60 / BPM / 2; step = 0;
    },
    get track() { return Object.keys(TRACKS).find(k => TRACKS[k] === track); },
    // a happy 'case solved!' jingle (music dips while it plays)
    jingle() {
      try {
        ensure(); ctx.resume();
        const t0 = ctx.currentTime + 0.05, out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
        const notes = [['C5', 0, 0.12], ['E5', 0.1, 0.12], ['G5', 0.2, 0.12], ['C6', 0.3, 0.25], ['G5', 0.55, 0.1], ['C6', 0.65, 0.5]];
        for (const [n, at, d] of notes) {
          for (const [mul, type, vol] of [[1, 'triangle', 0.25], [2, 'sine', 0.06]]) {
            const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(midi(n)) * mul;
            g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d + 0.2);
            o.connect(g).connect(out); o.start(t0 + at); o.stop(t0 + at + d + 0.3);
          }
        }
        if (timer) { master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.1); master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 2.2); }
      } catch (e) { /* no audio */ }
    },
    stop() {
      if (!ctx || !timer) return;
      clearInterval(timer); timer = null;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    },
  };
})();

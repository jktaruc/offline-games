// Inko's Bubble Reef sounds: all WebAudio synthesis, nothing downloaded.
// keys / fx / amb buses -> compressor -> master (mute = master 0). Ambience ducks while the voice speaks.
window.SFX = (() => {
  let ctx, master, noiseBuf, muted = false, blipT = 0, silent = false;   // silent: QA runs keep the master at 0 whatever mute says
  const bus = {}, log = [], LEVEL = { keys: .5, fx: .7, amb: .2 };
  // one C-pentatonic note per finger (left pinky .. right pinky), thumbs get the low G
  const NOTE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 196];
  const mark = n => { log.push(n); if (log.length > 120) log.shift(); return !!ctx && ctx.state !== 'closed'; };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    master = ctx.createGain(); master.gain.value = muted || silent ? 0 : .9; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(master);
    for (const k in LEVEL) { bus[k] = ctx.createGain(); bus[k].gain.value = LEVEL[k]; bus[k].connect(comp); }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ambience();
  }
  const now = () => ctx.currentTime;
  function osc(type, f, t, dur, gain, out, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
  }
  function noise(t, dur, gain, out, type, f, f2, q = 1) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  // marimba: sine body + the 4x overtone that rings briefly + a mallet click
  function marimba(f, t, gain, out, dur = .7) {
    osc('sine', f, t, dur, gain, out); osc('sine', f * 3.99, t, .14, gain * .3, out);
    osc('triangle', f * 2, t, .22, gain * .12, out); noise(t, .02, gain * .3, out, 'bandpass', Math.min(f * 7, 8000), 0, 2);
  }

  // ok: true = right key (bright note), false = wrong key (muted low thunk), null = just playing
  function key(finger, ok) {
    if (!mark(ok ? 'key+' : ok === false ? 'key-' : 'key')) return;
    const f = NOTE[finger] || NOTE[8], t = now();
    if (ok === false) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(bus.keys);
      osc('sine', f / 2, t, .22, .5, lp); noise(t, .03, .15, lp, 'lowpass', 900);
    } else marimba(ok ? f * 2 : f, t, ok ? .55 : .35, bus.keys);
  }
  function pop() {
    if (!mark('pop')) return; const t = now();
    noise(t, .09, .5, bus.fx, 'bandpass', 2600, 500, 3);
    osc('sine', 1150, t, .11, .45, bus.fx, 260);
    osc('sine', 2100, t + .03, .08, .12, bus.fx, 2900);
  }
  function bloop() {
    if (!mark('bloop')) return; const t = now();
    osc('sine', 320, t, .16, .28, bus.fx, 190); osc('sine', 230, t + .09, .22, .22, bus.fx, 140);
  }
  function chime() {
    if (!mark('chime')) return; const t = now();
    [0, 4, 7, 12, 16].forEach((s, i) => { osc('triangle', 880 * 2 ** (s / 12), t + i * .06, .5, .16, bus.fx); osc('sine', 1760 * 2 ** (s / 12), t + i * .06, .3, .05, bus.fx); });
  }
  function swish() {
    if (!mark('swish')) return; const t = now();
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = 'bandpass'; fl.Q.value = 2;
    fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(2400, t + .35); fl.frequency.exponentialRampToValueAtTime(500, t + .8);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + .85);
    s.connect(fl).connect(g).connect(bus.fx); s.start(t); s.stop(t + .9);
    [0, .12, .22, .3].forEach((d, i) => osc('sine', 500 + i * 180, t + .2 + d, .09, .1, bus.fx, 900 + i * 260));
  }
  function sting() {
    if (!mark('sting')) return; const t = now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { marimba(f, t + i * .13, .5, bus.fx, i === 3 ? 1.4 : .6); osc('triangle', f, t + i * .13, i === 3 ? 1.2 : .4, .12, bus.fx); });
    for (let i = 0; i < 10; i++) osc('sine', 2000 + Math.random() * 2600, t + .5 + i * .07, .18, .06, bus.fx);
  }
  // friend flies in from its shell: a quick run of glints that climbs
  function sparkle() {
    if (!mark('sparkle')) return; const t = now();
    [0, 3, 5, 7, 10, 12, 15].forEach((s, i) => { const f = 1568 * 2 ** (s / 12); osc('triangle', f, t + i * .045, .22, .07, bus.fx); osc('sine', f * 2.01, t + i * .045, .12, .03, bus.fx); });
    noise(t, .5, .05, bus.fx, 'highpass', 7000, 0, .7);
  }
  // golden bubble: a shimmering major-9 arpeggio with detuned pairs over a soft swell
  function gold() {
    if (!mark('gold')) return; const t = now();
    [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => { osc('triangle', f, t + i * .07, .7, .1, bus.fx); osc('sine', f * 1.004, t + i * .07, .9, .07, bus.fx); });
    osc('sine', 261.63, t, 1.2, .14, bus.fx); noise(t + .1, 1, .07, bus.fx, 'bandpass', 6000, 9000, 4);
    for (let i = 0; i < 12; i++) osc('sine', 2400 + Math.random() * 2400, t + .3 + i * .06, .14, .04, bus.fx);
  }
  // a new reef opens: rising marimba line into a held chord
  function fanfare() {
    if (!mark('fanfare')) return; const t = now();
    [392, 523.25, 659.25, 783.99].forEach((f, i) => marimba(f, t + i * .11, .45, bus.fx, .5));
    [523.25, 659.25, 783.99, 1046.5].forEach(f => { osc('triangle', f, t + .45, 1.6, .07, bus.fx); osc('sine', f / 2, t + .45, 1.6, .05, bus.fx); });
  }
  // ---- battle sounds ----
  // a sine that falls (or rises) with a fast vibrato: the boing of a hit and the monster's "hee hee"
  function wob(f, f2, t, dur, gain, rate, depth) {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    l.frequency.value = rate; lg.gain.value = depth; l.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(bus.fx); o.start(t); l.start(t); o.stop(t + dur + .05); l.stop(t + dur + .05);
  }
  // the monster bursts up through the sand: a low rumble, a sub drop, a rush of bubbles and a splash
  function rumble() {
    if (!mark('rumble')) return; const t = now();
    noise(t, 1.6, .6, bus.fx, 'lowpass', 170, 55, 2); osc('sine', 58, t, 1.4, .38, bus.fx, 36); osc('triangle', 87, t + .05, 1, .1, bus.fx, 58);
    for (let i = 0; i < 9; i++) osc('sine', 280 + i * 70 + Math.random() * 60, t + .55 + i * .06, .1, .07, bus.fx, 700 + i * 120);
    noise(t + .95, .6, .32, bus.fx, 'bandpass', 2200, 450, 1.4);
  }
  // a bubble blast flies: a rising whoosh with a glassy shimmer on top
  function blast() {
    if (!mark('blast')) return; const t = now();
    noise(t, .28, .32, bus.fx, 'bandpass', 450, 3800, 2.5); osc('sine', 320, t, .26, .13, bus.fx, 980); osc('triangle', 640, t + .03, .2, .05, bus.fx, 1900);
  }
  // it lands: a soft thump under a wobbly boing (never a smack)
  function hit() {
    if (!mark('hit')) return; const t = now();
    osc('sine', 130, t, .2, .6, bus.fx, 46); noise(t, .05, .3, bus.fx, 'lowpass', 1300);
    wob(640, 170, t + .01, .42, .3, 17, 34); osc('triangle', 1280, t + .01, .08, .06, bus.fx, 600);
  }
  // a miss in a battle: the monster giggles "hee hee!" (p raises the pitch: Inko giggles higher)
  function giggle(p = 1) {
    if (!mark('giggle')) return; const t = now();
    [0, .14, .28].forEach((d, i) => wob(900 * p * (1 + i * .05), 680 * p, t + d, .11, .13, 30, 70));
  }
  // the silly attack: a wave washes across, with droplets, plus each monster's own layer on top
  function splash(kind = 'wave') {
    if (!mark('splash')) return; const t = now();
    noise(t, 1.1, .42, bus.fx, 'lowpass', 3200, 280, .8); noise(t + .05, .35, .3, bus.fx, 'bandpass', 900, 2600, 2);
    for (let i = 0; i < 10; i++) osc('sine', 900 + Math.random() * 1400, t + .15 + i * .07, .09, .07, bus.fx, 400 + Math.random() * 300);
    if (kind === 'wiggle') [0, .16, .32].forEach((d, i) => wob(300 + i * 60, 520 + i * 80, t + .2 + d, .18, .14, 12, 40));   // the eel's boing-boing wiggle
    if (kind === 'rain') for (let i = 0; i < 22; i++) noise(t + .1 + i * .045 + Math.random() * .03, .03, .14, bus.fx, 'bandpass', 2500 + Math.random() * 2500, 0, 3);   // pitter-patter
    if (kind === 'pearl') { noise(t, .06, .4, bus.fx, 'bandpass', 1800, 900, 4); osc('square', 220, t, .05, .06, bus.fx, 120); [0, 1, 2, 3].forEach(i => marimba(1568 + i * 196, t + .25 + i * .1, .18, bus.fx, .4)); }   // a clack, then pearls ping
    if (kind === 'glow') [0, 1, 2, 3, 4, 5].forEach(i => osc('sine', 1318.5 * 2 ** ((i % 3) * 4 / 12), t + .2 + i * .09, .3, .06, bus.fx, 1318.5 * 2 ** ((i % 3) * 4 / 12) * 1.02));   // twinkly little lights
    if (kind === 'huff') { noise(t, .5, .3, bus.fx, 'lowpass', 600, 180, 2); for (let i = 0; i < 12; i++) osc('sine', 200 + i * 60, t + .2 + i * .05, .12, .08, bus.fx, 500 + i * 110); }   // a huff, then bubbles rise
  }
  // a letter inside a word colours in: a small glassy blip that climbs with each letter
  function letter(n = 1) {
    if (!mark('letter')) return; const t = now(), f = 880 * 2 ** (Math.min(n, 6) * 2 / 12);
    osc('sine', f, t, .1, .12, bus.fx, f * 1.5); osc('triangle', f * 2, t + .01, .05, .03, bus.fx);
  }
  // a whole word done: the pop plus a quick bright run of three marimba notes
  function word() {
    if (!mark('word')) return; const t = now();
    [1046.5, 1318.5, 1568].forEach((f, i) => marimba(f, t + .05 + i * .07, .2, bus.fx, .4));
    noise(t + .2, .3, .05, bus.fx, 'highpass', 7000, 0, .7);
  }
  // a pal swims by in a lesson: a friendly bubbly hello
  function pal() {
    if (!mark('pal')) return; const t = now();
    [784, 988, 1175].forEach((f, i) => marimba(f, t + i * .08, .16, bus.fx, .45));
    for (let i = 0; i < 4; i++) osc('sine', 500 + i * 140, t + .28 + i * .06, .09, .05, bus.fx, 900 + i * 160);
  }
  // a monster joins the reef: a bright major run into a held chord with sparkle (longer than the round sting)
  function victory() {
    if (!mark('victory')) return; const t = now();
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => { marimba(f, t + i * .09, .42, bus.fx, .5); osc('triangle', f, t + i * .09, .35, .07, bus.fx); });
    [523.25, 659.25, 783.99, 1046.5].forEach(f => { osc('triangle', f, t + .72, 1.9, .08, bus.fx); osc('sine', f * 1.004, t + .72, 2.1, .05, bus.fx); });
    osc('sine', 130.81, t + .72, 1.8, .16, bus.fx); osc('sine', 196, t + .72, 1.6, .08, bus.fx);
    for (let i = 0; i < 16; i++) osc('sine', 2000 + Math.random() * 2800, t + .6 + i * .08, .16, .05, bus.fx);
  }
  function flip() { if (!mark('flip')) return; const t = now(); noise(t, .18, .22, bus.fx, 'bandpass', 900, 3200, 1.4); osc('sine', 600, t + .08, .1, .06, bus.fx, 900); }
  function tap() { if (mark('tap')) osc('sine', 700, now(), .07, .18, bus.fx, 520); }

  // quiet underwater bed: filtered noise that breathes + a slow pad + the odd bubble blip
  function ambience() {
    const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = .7;
    lfo.frequency.value = .07; lg.gain.value = 160; lfo.connect(lg).connect(lp.frequency);
    g.gain.value = .5; s.connect(lp).connect(g).connect(bus.amb); s.start(); lfo.start();
    for (const f of [130.81, 196, 329.63]) {
      const o = ctx.createOscillator(), og = ctx.createGain(), tr = ctx.createOscillator(), tg = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5;
      og.gain.value = .05; tr.frequency.value = .1 + Math.random() * .1; tg.gain.value = .03;
      tr.connect(tg).connect(og.gain); o.connect(og).connect(bus.amb); o.start(); tr.start();
    }
  }
  function tick() {   // called by the game's frame loop: a soft bubble blip every few seconds
    if (!ctx || muted || ctx.state !== 'running' || now() < blipT) return;
    blipT = now() + 2.5 + Math.random() * 4;
    osc('sine', 500 + Math.random() * 300, now(), .12, .05, bus.amb, 1100 + Math.random() * 500);
  }
  function duck(on) { if (ctx) bus.amb.gain.setTargetAtTime(on ? LEVEL.amb * .3 : LEVEL.amb, now(), .15); }
  function setMuted(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m || silent ? 0 : .9, now(), .03); }
  function setSilent(v) { silent = v; setMuted(muted); }
  return { init, key, pop, bloop, chime, swish, sting, sparkle, gold, fanfare, flip, tap, rumble, blast, hit, giggle, splash, pal, victory, letter, word, tick, duck, setMuted, log, setSilent, get muted() { return muted; } };
})();

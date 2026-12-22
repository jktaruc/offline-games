// Small synthesized plucked-string and bell voices. No external samples.
let context,
  master,
  muted = false,
  beat = 0;
try {
  muted = localStorage.getItem('crossroads.muted') === '1';
} catch {}
export function wake() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.46;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
}
export function toggle() {
  muted = !muted;
  wake();
  if (master) master.gain.value = muted ? 0 : 0.46;
  try {
    localStorage.setItem('crossroads.muted', muted ? '1' : '0');
  } catch {}
  if (!muted) play('light');
}
export function silent() {
  return muted;
}
function note(pitch, volume, length, when = 0, end = pitch, type = 'sine') {
  const at = context.currentTime + when;
  const osc = context.createOscillator(),
    env = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(pitch, at);
  osc.frequency.exponentialRampToValueAtTime(end, at + length);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(volume, at + 0.013);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(master);
  osc.start(at);
  osc.stop(at + length);
}
export function play(sound) {
  if (!master || muted) return;
  if (sound === 'hit' || sound === 'hurt') {
    note(152, 0.72, 0.47, 0, 34, 'triangle');
    note(930, 0.15, 0.21, 0, 60, 'sawtooth');
  } else if (sound === 'parry') {
    for (const p of [950, 1490, 4121, 689]) note(p, 0.13, 1.1);
  } else if (sound === 'dodge') note(264, 0.37, 0.45, 0, 932, 'triangle');
  else if (sound === 'threat') {
    note(119, 0.5, 0.78, 0, 65);
    note(293, 0.12, 0.51);
  } else if (sound === 'step') note(90, 0.11, 0.14, 0, 55, 'triangle');
  else if (sound === 'light') {
    [587, 880, 1174].forEach((p, i) => note(p, 0.22, 1.4, 0.085 * i));
  } else if (sound === 'bell') {
    // Close partials beat gently while the higher overtones decay first.
    note(392, 0.34, 5.4);
    note(393.6, 0.16, 5.1);
    note(807, 0.12, 3.6);
    note(1151, 0.08, 2.2);
    note(1978, 0.07, 1.4);
    note(3220, 0.05, 0.4);
  } else if (sound === 'win') {
    [294, 440, 587, 660, 880, 1174].forEach((p, i) => note(p, 0.4, 3, 0.18 * i));
  } else note(440, 0.18, 0.33, 0, 392);
}
export function music(fast) {
  if (!master || muted) return;
  const n = [146.83, 220, 261.63, 293.66, 329.63, 392];
  const f = n[[0, 1, 4, 3, 1, 2, 0, 1, 4, 5, 3, 1, 2, 1, 3, 1][beat % 16]];
  note(f, 0.12, 2, 0, f, 'triangle');
  note(f * 2.003, 0.04, 1);
  if (beat % 4 === 0) note(73, 0.17, 6);
  if (fast) note(132, 0.45, 0.38, 0, 47);
  beat++;
}

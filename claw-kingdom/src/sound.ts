import type { State } from "./machine";
export class AudioFX {
  context?: AudioContext;
  gain?: GainNode;
  volume = 0;
  last = 0;
  start() {
    if (!this.context) {
      this.context = new AudioContext();
      this.gain = this.context.createGain();
      this.gain.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
    this.gain!.gain.value = this.volume;
  }
  level(value: number) {
    this.volume = value;
    if (this.gain) this.gain.gain.value = value;
  }
  note(
    hz: number,
    duration = 0.12,
    delay = 0,
    end = hz,
    volume = 0.15,
    wave: OscillatorType = "sine",
  ) {
    const c = this.context;
    if (!c || !this.volume) return;
    const osc = c.createOscillator(),
      g = c.createGain(),
      at = c.currentTime + delay;
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(volume, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(g);
    g.connect(this.gain!);
    osc.start(at);
    osc.stop(at + duration + 0.01);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }
  motor(f: number) {
    const now = this.context?.currentTime || 0;
    if (now - this.last > 0.112) {
      this.last = now;
      this.note(f, 0.22, 0, f * 1.16, 0.04, "triangle");
    }
  }
  event(s: State) {
    if (s === "DESCENDING") {
      this.note(920, 0.13);
      this.note(1380, 0.2, 0.08);
    }
    if (s === "CONTACT" || s === "CLOSING" || s === "RELEASING") {
      this.note(420, 0.09, 0, 69, 0.12, "triangle");
      this.note(250, 0.09, 0.082, 60);
    }
    if (s === "COMPLETE") this.note(370, 0.28, 0, 240, 0.065);
  }
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) =>
      this.note(f, 0.42, i * 0.085),
    );
  }
}

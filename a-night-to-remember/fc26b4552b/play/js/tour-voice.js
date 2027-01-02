// Read the same cue the viewer sees, using an installed English voice only.
// The generated route, pauses and ten-second replay all follow simulation time.
export class TourVoice {
  constructor(game, host = window) {
    this.g = game;
    try {
      this.synth = host.speechSynthesis;
      this.Utterance = host.SpeechSynthesisUtterance;
    } catch { return; }
    if (!this.synth?.getVoices || !this.Utterance) return;
    const $ = id => document.getElementById(id);
    this.pick = $('ldNarration');
    this.button = $('tVoice');
    const refresh = () => {
      let voices = [];
      try {
        voices = this.synth.getVoices().filter(v => v.localService && /^en(-|_|$)/i.test(v.lang));
      } catch { /* Private browsing can restrict access to the voice list. */ }
      this.voice = voices.find(v => /^en[-_]AU/i.test(v.lang)) || voices.find(v => v.default) || voices[0];
      $('ldVoice').hidden = this.button.hidden = !this.voice;
      if (!this.voice) this.stop();
    };
    this.synth.addEventListener?.('voiceschanged', refresh);
    refresh();
    this.pick.onchange = () => this.update();
    this.button.addEventListener('click', () => {
      this.pick.checked = !this.pick.checked;
      this.update();
      this.g.tour?.controls();
    });
    document.addEventListener('visibilitychange', () => this.update());
  }
  stop() {
    if (this.utterance) {
      this.utterance = null;
      try { this.synth.cancel(); } catch { /* The voice service may have stopped. */ }
    }
    this.text = '';
  }
  update() {
    if (!this.voice) return;
    const g = this.g, tour = g.tour, volume = g.save.settings.audio.master;
    const enabled = this.pick.checked;
    if (enabled !== this.enabled) {
      this.enabled = enabled;
      this.button.setAttribute('aria-pressed', String(enabled));
      this.button.textContent = enabled ? 'Voice on' : 'Voice off';
    }
    if (!enabled || !volume || !tour || !g.autopilot.on || tour.ended || tour.hold ||
        g.paused || g.photo || document.hidden) return this.stop();
    const text = tour.displayed || tour.note;
    if (!text || this.text === text) return;
    this.stop();
    this.text = text;
    let line;
    const failed = () => {
      if (line && this.utterance !== line) return;
      this.utterance = null;
      this.pick.checked = false;
      this.update();
      // Leave the words available even when the selected voice has failed.
      if (g.tour === tour && g.save.settings.tourNotes === false) document.getElementById('tNotes').click();
    };
    try {
      line = this.utterance = new this.Utterance(text);
      line.voice = this.voice;
      line.lang = this.voice.lang;
      line.volume = volume;
      line.rate = tour.rate === 2 ? 1.7 : tour.rate === .5 ? .85 : 1;
      line.onend = () => { if (this.utterance === line) this.utterance = null; };
      line.onerror = failed;
      this.synth.speak(line);
    } catch { failed(); }
  }
}

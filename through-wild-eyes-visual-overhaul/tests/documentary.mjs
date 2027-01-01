import test from 'node:test';
import assert from 'node:assert/strict';
import { documentaries, filmCue } from '../js/documentary.js';
import { sceneAt, scenes, chapterSeconds } from '../js/film-scenes.js';
import { TourVoice } from '../js/tour-voice.js';

for (const [species, film] of Object.entries(documentaries)) {
  test(species + ' · every chapter has readable, distinct natural history narration', () => {
    assert.equal(new Set(film.titles).size, 12);
    assert.equal(film.day.length, 12);
    const lines = new Set();
    film.day.forEach((chapter, index) => {
      assert.equal(chapter.length, index ? 3 : 4);
      const times = index ? [0, 10, 20] : [0, 6, 12, 21];
      for (const t of times) {
        const cue = chapter[filmCue(index, t, t >= 12)];
        const line = typeof cue === 'function' ? cue({ animal: { state: 'fly' } }) : cue;
        assert.ok(line && line.length <= 110, line);
        lines.add(line);
      }
    });
    assert.equal(lines.size, 37);
    assert.doesNotMatch([...lines, film.closing].join(' '), /\b(tap|press|steer|controls?|autopilot|button|missions?|tutorial|player|game|score|objective|unlock|flap to|you|your)\b/i);
  });
}

test('A flight line follows actual departure, even if takeoff is delayed', () => {
  assert.equal(filmCue(0, 11, false), 1);
  assert.equal(filmCue(0, 11, true), 2);
  assert.equal(filmCue(0, 15, false), 2);
  const g = { t: 130, animal: { state: 'perch', feedT: 0 }, feeding: { kind: 'lawn' }, lastDrinkT: 129 };
  const bird = documentaries.cockatoo.day;
  assert.doesNotMatch(bird[0][2](g), /flock takes wing/);
});

for (const [id, cuts] of Object.entries(scenes)) {
  test(id + ' · close-ups cover the narrated actions without waiting for a landing', () => {
    const day = documentaries[id].day;
    let previous = 0;
    for (const [start, end, kind, make] of cuts) {
      assert.ok(start >= previous && end > start && end <= day.length * chapterSeconds);
      assert.equal(typeof make, 'function');
      assert.equal(sceneAt(id, start)?.[2], kind);
      assert.equal(sceneAt(id, end - .001)?.[2], kind);
      assert.notEqual(sceneAt(id, end)?.[2], kind);
      for (let t = start; t < end; t++) {
        const ch = Math.floor(t / chapterSeconds);
        assert.equal(typeof day[ch][filmCue(ch, t % chapterSeconds)], 'string');
      }
      previous = end;
    }
    const moments = id === 'cockatoo'
      ? [[70,'graze',/seed/], [120,'gumnut',/gumnut/], [190,'preen',/wing/], [200,'preen',/companion/],
         [250,'bin',/hinge/], [280,'nest',/eggs/], [290,'nest',/chicks/]]
      : [[90,'blossom',/nectar/], [130,'skim',/belly/], [140,'lick',/licks/], [210,'fig',/fig/],
         [270,'pup',/clings/], [280,'pup',/cleans/], [290,'pup',/wings/], [310,'reunion',/noses/]];
    for (const [t, kind, text] of moments) {
      const ch = Math.floor(t / chapterSeconds);
      assert.match(day[ch][filmCue(ch,t%chapterSeconds)], text);
      assert.equal(sceneAt(id,t)?.[2], kind);
      assert.equal(sceneAt(id,t+9.99)?.[2], kind);
    }
  });
}

test('Read-aloud uses an installed voice only and tracks pause, replay, visibility, mute and failure', t => {
  const prior = globalThis.document;
  t.after(() => { if (prior) globalThis.document = prior; else delete globalThis.document; });
  const pick = { checked: false }, button = { setAttribute() {}, addEventListener(k, fn) { this[k] = fn; } };
  let visibility, refresh, stopped = 0;
  const calls = [], settings = { audio: { master: .8 }, tourNotes: false };
  const elements = { ldVoice: {}, ldNarration: pick, tVoice: button, tNotes: { click() { settings.tourNotes = true; } } };
  globalThis.document = { getElementById: id => elements[id], addEventListener(k, fn) { visibility = fn; } };
  const voices = [{ lang: 'en-US', localService: false }, { lang: 'de-DE', localService: true }];
  const host = {
    speechSynthesis: {
      getVoices: () => voices, addEventListener(k, fn) { refresh = fn; },
      speak(line) { calls.push(line); }, cancel() { stopped++; },
    },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  };
  const g = { save: { settings }, tour: { note: 'First light', controls() {} }, autopilot: { on: true } };
  const voice = new TourVoice(g, host);
  assert.equal(button.hidden, true);
  voices.push({ lang: 'en-GB', localService: true }, { lang: 'en-AU', localService: true });
  refresh();
  assert.equal(button.hidden, false);
  voice.update();
  assert.equal(calls.length, 0);
  button.click();
  voice.update();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].lang, 'en-AU');
  assert.equal(calls[0].volume, .8);
  g.tour.hold = true;
  voice.update();
  assert.equal(stopped, 1);
  g.tour.hold = false;
  g.tour.displayed = 'An earlier frame';
  voice.update();
  assert.equal(calls.at(-1).text, 'An earlier frame');
  document.hidden = true;
  visibility();
  assert.equal(stopped, 2);
  document.hidden = false;
  visibility();
  settings.audio.master = 0;
  voice.update();
  assert.equal(stopped, 3);
  settings.audio.master = 1;
  voice.update();
  calls.at(-1).onerror();
  assert.equal(pick.checked, false);
  assert.equal(settings.tourNotes, true);
  assert.doesNotThrow(() => new TourVoice(g, { get speechSynthesis() { throw Error(); } }));
});

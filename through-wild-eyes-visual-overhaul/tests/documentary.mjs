import test from 'node:test';
import assert from 'node:assert/strict';
import { documentaries, filmCue } from '../js/documentary.js';
import { sceneAt, scenes, chapterSeconds } from '../js/film-scenes.js';
import { TourVoice, documentaryLine } from '../js/tour-voice.js';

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

import {lines,cueNumbers} from '../js/spoken-lines.js';
import {existsSync} from 'node:fs';

test('Each documentary chapter has a matching fixed caption and local recording',()=>{
  for(const [species,film] of Object.entries(documentaries)) {
    for(let chapter=0;chapter<film.day.length;chapter++) {
      const id=(species==='cockatoo'?'bird':'fox')+'-doc-'+chapter;
      const cue=cueNumbers[id],displayed=film.day[chapter][cue];
      const tour={species,film,chapter,cue,displayed};
      assert.equal(displayed,lines[id]);
      assert.equal(documentaryLine(tour),id);
      for(const change of [{replay:{}},{ended:true},{displayed:'Other scene'},{cue:cue+1}]) {
        assert.equal(documentaryLine({...tour,...change}),'');
      }
      assert.ok(existsSync(new URL('../audio/'+id+'.mp3',import.meta.url)));
    }
  }
});
test('Narration cancels stale decodes, ducks the beds, skips, replays and survives missing audio', async t=>{
  const prior=globalThis.document, elements={};
  const getElementById=id=>elements[id]||=( {setAttribute(){}} );
  globalThis.document={getElementById};
  t.after(()=>globalThis.document=prior);
  const calls=[],audio={master:.8,narration:1},levels=audio;
  const g={save:{settings:{audio,narrate:true,subtitles:true}},persist(){},voices:{},amb:{
    ctx:{currentTime:2},levels,audible:true,duck(on){this.ducked=on;},stop(s){s.stopped=true;},
    play(id,bus,gain,opts){return new Promise(resolve=>calls.push({id,bus,opts,resolve}));}
  }};
  const v=new TourVoice(g);
  v.line('fox-leave');v.update();v.update();
  assert.equal(calls.length,1);
  v.line('fox-carry');v.update();
  assert.equal(calls[0].opts.valid(),false);
  assert.equal(calls[1].bus,'narration');
  const stale={},live={};
  calls[0].resolve(stale);calls[1].resolve(live);await Promise.resolve();
  assert.equal(stale.stopped,true);assert.equal(v.utterance,live);
  assert.ok(g.amb.ducked);
  elements.skipLine.onclick();
  assert.equal(live.stopped,true);assert.ok(!g.amb.ducked);
  elements.replayLine.onclick();
  calls.at(-1).resolve(null);await Promise.resolve();
  assert.equal(elements.spokenText.textContent,lines['fox-carry']);
  assert.ok(!g.amb.ducked);
  g.amb.audible=false;v.replay();assert.equal(calls.length,3);
  g.amb.audible=true;
  g.paused=true;v.update();assert.equal(v.current,'');
  g.paused=false;g.voices.priorityUntil=10;v.replay();assert.equal(calls.length,3);
  g.amb.ctx.currentTime=11;v.update();assert.equal(calls.length,4);
  document.hidden=true;v.update();assert.ok(!calls.at(-1).opts.valid());
});

test('A delayed direct launch keeps the opening voice until the first gesture, but never follows Cloud out of the opening',async t=>{
  const prior=globalThis.document, elements={};
  globalThis.document={getElementById:id=>elements[id]||=( {setAttribute(){}} )};
  t.after(()=>globalThis.document=prior);
  const calls=[],levels={master:.8,narration:1};
  const g={save:{settings:{audio:levels,narrate:true,subtitles:true}},persist(){},voices:{},feather:{step:'play'},amb:{
    levels,ctx:null,audible:false,duck(on){this.ducked=on;},score(){},stop(s){s.stopped=true;},
    play(id,bus,gain,opts){return new Promise(resolve=>calls.push({id,bus,opts,resolve}));}
  }};
  const v=new TourVoice(g);
  v.update();v.expires=-1;v.update();
  assert.equal(calls.length,0);
  g.amb.ctx={currentTime:0};g.amb.audible=true;
  v.update();
  assert.equal(calls[0]?.id,'bird-play');
  v.expires=-1;v.update();
  assert.ok(calls[0].opts.valid());
  calls[0].resolve({});await Promise.resolve();
  assert.ok(g.amb.ducked);
  elements.skipLine.onclick();v.update();
  assert.equal(calls.length,1);
  v.reset();g.amb.audible=false;v.update();
  g.feather.step='explore';g.amb.audible=true;v.update();
  assert.equal(calls.length,1);
  assert.equal(v.current,'');
  v.reset();g.feather.step='play';g.amb.audible=false;levels.master=0;
  v.update();v.expires=-1;v.update();
  assert.equal(v.current,'');
  assert.equal(calls.length,1);
});

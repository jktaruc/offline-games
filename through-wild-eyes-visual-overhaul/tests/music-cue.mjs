import test from 'node:test';
import assert from 'node:assert/strict';
import { DuskScore } from '../js/river-cue.js';

test('Optional score ignores mute, caches decoding and cancels a pending or active voice',async()=>{
  const calls=[];
  const ctx={currentTime:8,
    decodeAudioData(data){assert.ok(data.byteLength>16000);calls.push('decode');return Promise.resolve({});},
    createBufferSource(){return {context:ctx,start(){calls.push('play')},stop(t){calls.push(t)},connect:n=>n};},
    createGain(){return {gain:{setTargetAtTime(){}},connect(){}};}
  };
  const g={voices:{ctx},amb:{master:{}},save:{settings:{audio:{master:1}}}};
  const score=new DuskScore(g);
  globalThis.document={hidden:false};
  await score.play();
  assert.deepEqual(calls,[]);
  g.save.settings.riverMusic=true;g.save.settings.audio.master=0;
  await score.play();
  assert.deepEqual(calls,[]);
  g.save.settings.audio.master=.8;
  const pending=score.play();score.stop();await pending;
  assert.deepEqual(calls,['decode']);
  await score.play();score.stop();score.stop();
  assert.deepEqual(calls,['decode','play',8.14]);
});

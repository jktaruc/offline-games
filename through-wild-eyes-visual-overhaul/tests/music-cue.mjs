import test from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../js/river-cue.js';
import { ParkAudio } from '../js/park-audio.js';

test('One score per story beat, including after a late decode or silence',async()=>{
  const requests=[], stops=[];
  const mixer={audible:false,live:new Set(),score:ParkAudio.prototype.score,
    play(id,bus,vol,opts){return new Promise(resolve=>requests.push({id,bus,opts,resolve}));},
    stop(v,seconds){stops.push([v.id,seconds]);}};
  const first=score['fox-leave'], second=score['fox-carry'];
  assert.equal(new Set(Object.values(score)).size,7);
  mixer.score(first); assert.equal(requests.length,0);
  mixer.audible=true; mixer.score(first); mixer.score(first);
  assert.equal(requests.length,1);
  mixer.score(second);
  assert.equal(requests[0].opts.valid(),false);
  assert.equal(requests[1].opts.valid(),true);
  const next={id:second,bus:'music'};
  mixer.live=new Set([{id:'earlier',bus:'music'},{id:'pip',bus:'calls'},next]);
  requests[1].resolve(next);await Promise.resolve();
  assert.deepEqual(stops,[['earlier',1.05]]);
  mixer.musicId='';
  assert.equal(requests[1].opts.valid(),false);
});

test('Old music opt-outs survive the upgrade and a later manual change takes precedence',async()=>{
  const {migrate}=await import('../js/save.js');
  const saved=migrate({schema:5,settings:{riverMusic:false,audio:{master:.42,calls:.52}}});
  assert.equal(saved.settings.audio.music,0);
  assert.equal(saved.settings.audio.master,.42);
  assert.equal(saved.settings.audio.calls,.52);
  saved.settings.audio.music=.25;
  assert.equal(migrate(saved).settings.audio.music,.25);
  assert.equal(migrate(null).settings.audio.music,.65);
});

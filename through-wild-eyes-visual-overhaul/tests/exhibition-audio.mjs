import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkAudio } from '../js/park-audio.js';
import { TourVoice } from '../js/tour-voice.js';
import { Voices } from '../js/sound.js';

function stage(t) {
  const {document,window}=globalThis;
  t.after(()=>Object.assign(globalThis,{document,window}));
  const els={};
  globalThis.window={addEventListener(){}};
  globalThis.document={addEventListener(){},getElementById:id=>els[id]??={setAttribute(){}}};
  const audio={master:.8,calls:1,effects:1,narration:1,music:.65,ambience:.5};
  const g={started:true,opts:{build:'test'},save:{settings:{audio,narrate:true,subtitles:true}},voices:{}};
  const amb=g.amb=new ParkAudio(g);
  amb.ctx={currentTime:0,state:'running',decodeAudioData:async()=>({length:80,numberOfChannels:1})};
  return g;
}

test('Only the selected story primes its opening and respects mute and per-channel preferences',t=>{
  const g=stage(t),a=g.amb, ids=[];
  a.load=id=>ids.push(id);
  g.feather={step:'play'};
  a.levels.master=0;
  a.primeStory();
  assert.deepEqual(ids,[]);
  a.levels.master=.8;
  a.primeStory();
  assert.deepEqual(ids.splice(0),['bird-play','cockatoo-3','play','crack','leaves']);
  g.feather=null;
  g.dusk={step:'leave'};
  g.save.settings.narrate=false;
  a.levels.music=0;
  a.primeStory();
  assert.deepEqual(ids.splice(0),['fox-3','colony','leaves']);
  g.dusk.step='home';
  a.primeStory();
  assert.deepEqual(ids,[]);
});

test('A late timeout alarm allows a completed offline response through after a blocked draw',async t=>{
  const a=stage(t).amb;
  t.mock.timers.enable({apis:['setTimeout']});
  let at=0,complete,signal;
  t.mock.method(performance,'now',()=>at);
  t.mock.method(globalThis,'fetch',(_,options)=>{
    signal=options.signal;
    return new Promise(resolve=>{complete=resolve;});
  });
  const task=a.load('bird-play',true);
  at=23000;
  t.mock.timers.tick(at);
  assert.equal(signal.aborted,false);
  complete({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  assert.ok(await task);
  assert.equal(a.failed.size,0);
  t.mock.timers.tick(30000);
  assert.equal(signal.aborted,false);
});

test('Transient failures share one retry, a missing clip backs off, and a successful reload clears the failure',async t=>{
  const a=stage(t).amb;
  let at=12345,attempts=0;
  t.mock.method(Date,'now',()=>at);
  const ok={ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  t.mock.method(globalThis,'fetch',async()=>{
    attempts++;
    if(attempts===1) throw new TypeError('transport interrupted');
    if(attempts===3) return {ok:false,status:404};
    return ok;
  });
  const voice=a.load('bird-play',true);
  assert.equal(voice,a.load('bird-play'));
  assert.ok(await voice);
  assert.equal(attempts,2);
  assert.equal(await a.load('leaves'),null);
  assert.equal(await a.load('leaves'),null);
  assert.equal(attempts,3);
  at+=5001;
  assert.ok(await a.load('leaves'));
  assert.equal(a.failed.size,0);
  assert.equal(a.inFlight,0);
});

test('Decodes keep two active slots and room for a call and the narrator under load',async t=>{
  const a=stage(t).amb;
  const order=[];
  t.mock.method(globalThis,'fetch',async url=>{
    order.push(url.split('/').pop().split('.')[0]);
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  });
  const tasks=Array.from({length:12},(_,i)=>a.load('extra'+i));
  const overflow=a.load('late-effect');
  tasks.push(a.load('fox-3',true),a.load('fox-city',true));
  assert.equal(a.queue.length,12);
  assert.equal(a.inFlight,2);
  assert.equal(await overflow,null);
  assert.ok((await Promise.all(tasks)).every(Boolean));
  assert.deepEqual(order.slice(0,4),['extra0','extra1','fox-city','fox-3']);
  assert.equal(a.inFlight,0);
});

function landmark(t) {
  const g=stage(t),a=g.amb;
  g.dusk={step:'city',revealing:false};
  g.night={kin:{wait:null}};
  const loaded=[],played=[],music=[];
  a.load=id=>loaded.push(id);
  a.score=id=>music.push(id);
  a.stop=s=>{s.stopped=true;};
  a.duck=on=>{a.ducked=on;};
  a.play=async(id,bus,volume,opts)=>{
    const s={id,src:{buffer:{duration:5.4}},end:a.ctx.currentTime+5.4-opts.offset,opts};
    played.push(s);
    return s;
  };
  const v=g.tourVoice=new TourVoice(g);
  return {g,a,v,loaded,played,music};
}

test('Preload the approach, speak at first sight, leave room for Mum and finish the line once',async t=>{
  const {g,a,v,loaded,played,music}=landmark(t);
  v.update();v.update();
  assert.deepEqual(loaded,['fox-city','lattice']);
  assert.equal(played.length,0);
  g.dusk.revealing=true;
  v.update();
  await Promise.resolve();
  assert.equal(played[0].id,'fox-city');
  assert.deepEqual(music,['lattice']);
  a.ctx.currentTime=3;
  g.dusk.step='home';g.dusk.revealing=false;g.dusk.back=Array(6);
  g.night.kin.wait=.8;
  v.protect();v.update();
  assert.ok(played[0].stopped);
  assert.equal(a.ducked,false);
  assert.equal(played.length,1);
  g.night.kin.wait=null;
  g.voices.priorityUntil=6;
  a.ctx.currentTime=5;
  v.update();
  assert.equal(played.length,1);
  a.ctx.currentTime=6.1;
  v.update();
  await Promise.resolve();
  assert.equal(played[1].opts.offset,3);
  assert.equal(played[1].id,'fox-city');
  assert.ok(a.ducked);
  played[0].opts.finish();
  assert.equal(v.utterance,played[1]);
  played[1].opts.finish();v.update();
  assert.equal(played.length,2);
  assert.deepEqual(music,['lattice']);
  assert.equal(v.current,'');
  assert.equal(a.ducked,false);
});

test('An answer during landmark decode invalidates the old start and never speaks after moving upriver',async t=>{
  const {g,v,played}=landmark(t);
  g.dusk.revealing=true;
  v.update();
  v.protect();
  assert.equal(played[0].opts.valid(),false);
  await Promise.resolve();
  assert.ok(played[0].stopped);
  g.dusk={step:'home',back:Array(5)};
  v.update();
  assert.equal(played.length,1);
  assert.equal(v.current,'');
});

test('The wingbeat pattern rests between strokes and uses both takes at different strengths',t=>{
  const a=stage(t).amb, v=new Voices(a), strokes=[];
  a.play=(id,bus,gain,opts)=>{
    strokes.push({id,gain});
    a.cool.set(opts.key,a.ctx.currentTime+opts.gap);
  };
  for(let n=0;n<8;n++){
    a.ctx.currentTime=n*.3;
    v.wing('flyingfox');v.wing('flyingfox');
  }
  assert.equal(strokes.length,8);
  assert.deepEqual(strokes.slice(0,2).map(s=>s.id),['fox-wing-1','fox-wing-2']);
  assert.ok(strokes.some(s=>s.gain<.21));
  assert.ok(strokes.some(s=>s.gain>.22));
});

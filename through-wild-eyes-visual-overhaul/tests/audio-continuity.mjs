import test from 'node:test';
import assert from 'node:assert/strict';
import { TourVoice } from '../js/tour-voice.js';
import { ParkAudio } from '../js/park-audio.js';
import { Voices } from '../js/sound.js';
import { lines } from '../js/spoken-lines.js';

function fixture(t) {
  const prior=globalThis.document,els={};
  globalThis.document={hidden:false,getElementById:id=>els[id]??={setAttribute(){}}};
  t.after(()=>{globalThis.document=prior;});
  const levels={master:.8,narration:1},requests=[];
  const g={voices:{},save:{settings:{audio:levels,narrate:true,subtitles:true}},amb:{
    ctx:{currentTime:0},levels,audible:true,score(){},duck(on){this.ducked=on;},
    stop(source){source.cancelled=true;},
    async play(id,bus,gain,opts) {
      const source={id,opts,src:{buffer:{duration:5}},end:this.ctx.currentTime+5-opts.offset};
      requests.push(source);
      return source;
    }
  }};
  return {g,v:new TourVoice(g),a:g.amb,requests};
}

test('A menu pause followed by app sleep resumes Pip once, at the original position',async t=>{
  const {v,g,a,requests}=fixture(t);
  g.feather={step:'shelter'};
  v.update();
  await Promise.resolve();
  a.ctx.currentTime=1.25;
  g.paused=true;
  v.interrupt();
  document.hidden=true;
  v.interrupt(true);
  v.update();
  assert.equal(requests[0].cancelled,true);
  assert.equal(a.ducked,false);
  document.hidden=g.paused=a.audible=false;
  a.ctx.currentTime=42;
  v.expires=0;
  v.update();
  assert.equal(requests.length,1);
  a.audible=true;
  v.update();v.update();
  await Promise.resolve();
  requests[0].opts.finish();
  assert.equal(requests.length,2);
  assert.equal(requests[1].opts.offset,1.25);
  assert.equal(v.utterance,requests[1]);
  assert.ok(a.ducked);
  a.ctx.currentTime+=1;
  v.protect();
  g.feather.step='feather';
  v.update();
  assert.equal(v.current,'');
  assert.equal(requests.length,2);
});

test('A paused documentary keeps its voice position but a skipped line stays silent',async t=>{
  const {v,g,a,requests}=fixture(t);
  g.autopilot={on:true};
  g.rig={mode:'cinematic'};
  const tour=g.tour={species:'flyingfox',film:{},chapter:0,cue:0,displayed:lines['fox-doc-0'],rate:1};
  v.update();await Promise.resolve();
  a.ctx.currentTime=2;
  tour.hold=true;v.update();v.update();
  tour.hold=false;v.update();await Promise.resolve();
  assert.equal(requests[1].opts.offset,2);
  v.stop();
  tour.hold=true;v.update();
  tour.hold=false;v.update();
  assert.equal(requests.length,2);
  v.replay();await Promise.resolve();
  a.ctx.currentTime=requests[2].end-.1;
  tour.hold=true;v.update();
  tour.hold=false;v.update();
  assert.equal(requests.length,3);
});

test('Switching scenes while a delayed call is decoding drops the old sentence',async t=>{
  const {v,g,requests}=fixture(t);
  g.dusk={step:'carry'};
  v.update();
  document.hidden=true;
  v.update();
  assert.equal(requests[0].opts.valid(),false);
  await Promise.resolve();
  g.dusk.step='bend';
  document.hidden=false;
  v.update();
  assert.equal(requests.length,1);
  assert.equal(v.current,'');
});

test('The familiar calls and both twig taps pan with the turned camera',()=>{
  const source={x:5,z:0},g={animal:{yaw:0,pos:{x:0,z:0}},camera:{},night:{family:{source}},feather:{actor:{source}}};
  const calls=[],v=new Voices({g,ctx:{currentTime:0},levels:{calls:1},audible:true,cool:new Map(),
    async play(id,bus,level,{pan}) {calls.push([id,pan]);}});
  for(const dir of [1,-1]){
    g.camera.quaternion={x:0,y:dir<0?1:0,z:0,w:dir>0?1:0};
    v.kin(1,1);
    v.pip(1);
    assert.deepEqual(calls.splice(0),['fox-3','crack','crack','cockatoo-3'].map(id=>[id,.88*dir]));
  }
});

test('A crossfade anchors its ramp at the current level before cancelling pending automation',()=>{
  const log=[],gain={value:.18,cancelScheduledValues:t=>{gain.value=0;log.push(['cancel',t]);},
    setValueAtTime:(v,t)=>log.push([v,t]),linearRampToValueAtTime:(v,t)=>log.push([v,t])};
  const source={strip:{gain:{gain}},src:{stop:t=>log.push(['stop',t])}};
  ParkAudio.prototype.stop.call({live:new Set([source]),ctx:{currentTime:.5}},source,1);
  assert.deepEqual(log,[['cancel',.5],[.18,.5],[0,1.5],['stop',1.5]]);
});

test('Pausing during a family reply preserves the waiting line without talking over the call',async t=>{
  const {v,g,a,requests}=fixture(t);
  g.feather={step:'answer',heard:true,confirmed:true,reply:1};
  g.voices.priorityUntil=3;
  v.update();
  g.paused=true;
  v.update();
  g.paused=false;
  v.update();
  assert.equal(requests.length,0);
  a.ctx.currentTime=3.01;
  v.update();await Promise.resolve();
  assert.equal(requests.length,1);
  assert.equal(requests[0].id,'bird-reply');
  assert.equal(requests[0].opts.offset,0);
});

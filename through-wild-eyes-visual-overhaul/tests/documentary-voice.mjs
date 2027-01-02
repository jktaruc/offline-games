import test from 'node:test';
import assert from 'node:assert/strict';
import { TourVoice } from '../js/tour-voice.js';
import { lines, cueNumbers } from '../js/spoken-lines.js';

function screening(t,species='flyingfox') {
  const prior=globalThis.document,els={},requests=[];
  globalThis.document={getElementById:id=>els[id]??={setAttribute(){}}};
  t.after(()=>{globalThis.document=prior;});
  const levels={master:.8,narration:1};
  const amb={
    levels,audible:true,ctx:{currentTime:0},
    duck(on){this.ducked=on;},
    stop(s){s.stopped=true;},
    async play(id,bus,gain,opts){
      const s={id,opts,src:{buffer:{duration:6}},end:this.ctx.currentTime+6-opts.offset};
      requests.push(s);
      return s;
    }
  };
  const tour={film:{},species,rate:1},settings={audio:levels,tourNotes:false,narrate:true};
  const voice=new TourVoice({amb,tour,save:{settings},voices:{},rig:{mode:'cinematic'},autopilot:{on:true}});
  const chapter=i=>{
    const id=(species==='flyingfox'?'fox':'bird')+'-doc-'+i;
    Object.assign(tour,{chapter:i,cue:cueNumbers[id],displayed:lines[id]});
  };
  chapter(0);
  return {voice,tour,chapter,amb,requests,els,settings};
}

test('Direct autoplay supplies temporary captions until a gesture unlocks narration',async t=>{
  const {voice,amb,els,requests,settings}=screening(t);
  amb.audible=false;
  voice.update();
  assert.equal(requests.length,0);
  assert.equal(els.tCaption.hidden,false);
  amb.audible=true;
  voice.update();
  await Promise.resolve();
  assert.equal(requests[0].id,'fox-doc-0');
  assert.equal(els.tCaption.hidden,true);
  assert.equal(settings.tourNotes,false);
});

test('Returning from a ten-second replay resumes the same sentence at the same word',async t=>{
  const {voice,chapter,tour,amb,requests,els}=screening(t,'cockatoo');
  chapter(5);
  voice.update();
  await Promise.resolve();
  amb.ctx.currentTime=2.25;
  tour.replay={};
  voice.update();
  assert.ok(requests[0].stopped);
  assert.equal(amb.ducked,false);
  assert.equal(els.spoken.hidden,true);
  amb.ctx.currentTime+=10;
  voice.update();
  tour.replay=null;
  voice.update();
  await Promise.resolve();
  assert.equal(requests.length,2);
  assert.equal(requests[1].id,'bird-doc-5');
  assert.equal(requests[1].opts.offset,2.25);
  assert.equal(els.spoken.hidden,false);
  assert.ok(amb.ducked);
});

test('Chapter changes reject late decodes, double speed pauses narration without changing preferences',async t=>{
  const {voice,chapter,tour,requests,els,settings}=screening(t);
  voice.update();
  chapter(1);
  assert.equal(requests[0].opts.valid(),false);
  voice.update();
  await Promise.resolve();
  assert.equal(requests[1].id,'fox-doc-1');
  assert.ok(requests[1].opts.valid());
  tour.rate=2;
  voice.update();
  assert.ok(requests[1].stopped);
  assert.ok(els.tVoice.disabled);
  assert.equal(els.tVoice.textContent,'Voice paused');
  assert.ok(settings.narrate);
  chapter(2);
  voice.update();
  assert.equal(requests.length,2);
  tour.rate=1;
  voice.update();
  await Promise.resolve();
  assert.equal(els.tVoice.disabled,false);
  assert.equal(requests[2].id,'fox-doc-2');
  requests[2].opts.finish();
  tour.ended=true;
  voice.update();
  assert.ok(els.repeatLine.disabled);
});

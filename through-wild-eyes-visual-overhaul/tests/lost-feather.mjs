import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import {portrait} from '../js/portrait.js';
import {startLostFeather} from '../js/lost-feather.js';

function visit(preset='low', progress) {
  const g=fixture('cockatoo',preset);
  g.animal.model=portrait(g.scene,g.animal.species,null);
  const calls=[];
  const firstDay={v:1,chapter:'firstDay',step:'look'};
  g.rec().wild={story:firstDay,lostFeather:progress};
  g.mode='feather';
  g.rig={set(mode){this.mode=mode;},chase:0,yawOff:0};
  g.hud.tipClose=g.hud.showMarks=g.mark=()=>{};
  g.voices.screech=(pan,gain,id)=>calls.push({pan,gain,id,t:g.t});
  g.eco.forced={storm:.23};
  const f=startLostFeather(g);
  const a=g.animal;
  const tick=(n=1)=>{
    for(let i=0;i<n;i++){
      const input={x:0,y:0,flap:false};
      g.t+=1/30;
      f.drive(1/30,input);
      a.update(1/30,input,{assist:true});
      g.story.update(1/30);
    }
  };
  const until=check=>{
    for(let i=0;i<1800 && !check();i++) tick();
    assert.ok(check(),JSON.stringify({step:f.step,player:a.state,friend:f.friend.a.state,
      distance:f.friend.pos.distanceTo(a.pos),hint:f.hint()}));
  };
  const flyTo=site=>{
    assert.ok(a.act('takeoff'));
    until(()=>f.landing()===site);
    assert.ok(a.act('perchAt',{site}));
    until(()=>a.state==='perch');
  };
  return {g,f,a,tick,calls,firstDay,until,flyTo};
}

for (const preset of ['low','high']) test(preset+' · Cloud answers after a real separation and follows the player home',()=>{
  const {g,f,a,tick,calls,firstDay,until,flyTo}=visit(preset);
  assert.equal(g.story.def.id,'lostFeather');
  assert.equal(f.step,'play');
  assert.notEqual(a.site.id,f.friend.a.site.id);
  f.call();f.call();tick(30);
  assert.equal(calls.length,1);
  assert.ok(f.twig.visible);
  until(()=>f.step==='explore');
  assert.equal(calls[1].id,'friend');
  assert.ok(calls[1].t-calls[0].t>=1.1);
  f.toggle();
  flyTo(f.cover[0]);
  assert.equal(f.step,'storm');
  assert.ok(f.feather.visible);
  assert.ok(f.separated);
  g.wildSenseT=g.t;
  tick(2);
  assert.ok(f.clue);
  assert.equal(f.step,'storm','the clue does not confirm recognition');
  f.call();
  tick(25);
  assert.equal(f.step,'storm','allow the player call to finish');
  until(()=>f.step==='reply');
  assert.equal(calls.at(-1).id,'friend');
  assert.ok(Math.abs(calls.at(-1).pan)>.03);
  assert.ok(calls.at(-1).gain<calls[1].gain);
  assert.equal(g.rec().wild.lostFeather.step,'reply');
  flyTo(f.lost[0]);
  until(()=>f.together());
  tick(120);
  assert.equal(f.step,'reply','landing alone does not count as greeting');
  f.call();
  until(()=>f.step==='home');
  flyTo(f.home[0]);
  until(()=>g.story.done);
  assert.equal(f.friend.a.site.id,f.home[1].id);
  assert.equal(a.site.id,f.home[0].id);
  assert.equal(g.rec().wild.story,firstDay);
  f.dispose();
  assert.equal(g.eco.forced.storm,.23);
  assert.ok(!f.friend.a.model.root.parent && !f.feather.parent);
});

test('A restored story needs a fresh greeting and preserves other saves on replay',()=>{
  const {g,f,calls,firstDay}=visit('low',{version:1,step:'reply',friend:'Cloud',lost:'missing'});
  assert.equal(f.step,'reply');
  assert.ok(!f.together());
  f.call();
  f.dispose();
  const replay=startLostFeather(g);
  assert.equal(replay.friend,f.friend);
  assert.equal(replay.step,'reply');
  assert.equal(g.rec().wild.story,firstDay);
  for(let i=0;i<90;i++) {
    g.t+=1/30;
    replay.drive(1/30,{x:0,y:0});
    g.story.update(1/30);
  }
  assert.equal(calls.length,1,'the interrupted answer cannot leak into a new visit');
  assert.equal(replay.step,'reply');
  replay.dispose();
});

test('Steering cancels the guide. Leaving midway through the twig game resets the greeting.',()=>{
  const {g,f,a,tick}=visit();
  f.toggle();f.drive(1/30,{x:.4,y:0});
  assert.equal(f.assist,false);
  f.call();
  tick(10);
  a.act('takeoff');
  tick(90);
  assert.equal(f.step,'play');
  assert.ok(!f.twig.visible);
  assert.ok(!g.rec().wild.lostFeather);
  f.dispose();
});

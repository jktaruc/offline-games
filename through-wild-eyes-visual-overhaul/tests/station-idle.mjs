import test from 'node:test';
import assert from 'node:assert/strict';
import {IdleClock, GuideProgress, stationAccess, stationBusy, stationURL} from '../js/station.js';

test('Only an explicit staff rehearsal can switch off the visit timer',()=>{
  const options=q=>stationAccess(new URLSearchParams(q));
  assert.deepEqual(options('idle=0'),{staff:false,seconds:60});
  assert.deepEqual(options('staff=0&idle=0'),{staff:false,seconds:60});
  assert.deepEqual(options('staff=1&idle=0'),{staff:true,seconds:0});
  assert.deepEqual(options('staff=1&idle=unknown'),{staff:true,seconds:60});
  const src='https://example.test/?exhibit=1&idle=0&staff=1&single=1';
  for(const [seconds,expected] of [[0,60],[60,60],[180,180]]) {
    const q=new URL(stationURL(src,seconds)).searchParams;
    assert.equal(q.has('staff'),false);
    assert.equal(q.get('single'),'1');
    assert.deepEqual(stationAccess(q),{staff:false,seconds:expected});
  }
});

function flight(){
  return {animal:{state:'fly',pos:{x:500,z:0}},objTarget:{x:0,z:0},
    input:{keys:{},stick:{id:null},held:{},padPrev:[true]}};
}

for(const [name,step,radius] of [['dusk','nectar',55],['feather','shelter',47]]){
  test(name+' Guide protects a long flight but circling a missed landing expires',()=>{
    const game=flight(),progress=new GuideProgress(),clock=new IdleClock(60,0);
    game[name]={assist:true,step,landing:()=>game.animal.pos.x<radius};
    const sample=t=>clock.tick(t,stationBusy(game,progress,t,false));
    for(let t=0;t<=120000;t+=500){
      game.animal.pos.x=500-(500-radius)*t/120000;
      assert.equal(sample(t),'wait');
    }
    for(let t=120500;t<180000;t+=500) {
      game.animal.pos.x=t%1000===0?radius+8:radius-4;
      assert.equal(sample(t),'wait');
    }
    assert.equal(sample(180000),'warn');
    assert.equal(sample(195000),'reset');
    // A new waypoint is real progress even if it is farther away.
    game.objTarget.x=1000;
    game.animal.pos.x=100;
    assert.ok(stationBusy(game,progress,195001,false));
    assert.equal(stationBusy(game,progress,195501,false),false);
  });
}

test('Calls, the scent prompt and the invitation cannot be bypassed by auto-steering',()=>{
  const g=flight(),progress=new GuideProgress();
  for(const step of ['scent','answer','leadHome']){
    g.feather={assist:true,step,invited:false};
    assert.equal(stationBusy(g,progress,100,false),false);
  }
});

test('A deliberate hold, quiet glide, landing, feeding, reunion or playing documentary has time to finish',()=>{
  const g=flight(),progress=new GuideProgress();
  const busy=(since=90000,ending=false)=>stationBusy(g,progress,since,ending);
  assert.equal(busy(19000),true);
  assert.equal(busy(20000),false);
  g.input.stick.id=0;
  assert.equal(busy(),true);
  g.input.stick.id=null;
  g.input.held.primary=true;
  assert.equal(busy(),true);
  g.input.held.primary=false;
  g.input.keys.Space=true;
  assert.equal(busy(),true);
  g.input.keys.Space=false;
  assert.equal(busy(),false); // padPrev alone does not keep a disconnected controller active
  g.animal.state='approach';
  assert.equal(busy(),true);
  g.animal.state='hang';
  g.animal.feedT=1;
  assert.equal(busy(),true);
  g.animal.feedT=0;
  assert.equal(busy(),false);
  assert.equal(busy(90000,true),true);
  g.tour={hold:false,ended:false};g.autopilot={on:true};
  assert.equal(busy(),true);
  g.tour.hold=true;
  assert.equal(busy(),false);
  g.tour={hold:false,ended:true};
  assert.equal(busy(),false);
});

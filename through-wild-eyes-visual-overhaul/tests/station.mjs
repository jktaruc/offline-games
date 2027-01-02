// Unit-level guest/storage checks. The browser station pilot exercises the
// actual entry page, bindings and reload path. Neither certifies venue hardware.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IdleClock,stationURL} from '../js/station.js';

test('A held input, assisted viewing and a purposeful glide survive an idle boundary',()=>{
  const timer=new IdleClock('60',0);
  assert.equal(timer.tick(59000,false),'wait');
  assert.equal(timer.tick(62000,true),'wait');
  assert.equal(timer.tick(121900,false),'wait');
  assert.equal(timer.tick(122000,false),'warn');
  // A stale held flag alone cannot count as Keep playing.
  assert.equal(timer.tick(136999,true),'warn');
  assert.equal(timer.tick(137000,false),'reset');
  timer.resume(137050);
  assert.equal(timer.tick(137800,false),'wait');
  const long=new IdleClock('180',1);
  assert.equal(long.tick(180000,false),'wait');
  assert.equal(long.tick(180001,false),'warn');
  assert.equal(new IdleClock('0',0).tick(86400000,false),'wait');
  assert.equal(new IdleClock('unknown',0).interval,60000);
});

test('A handoff retains only station parameters and never autostarts a personal route',()=>{
  const cleaned=stationURL('https://offline.test/park/?q=low&exhibit=1&single=1&v=x&mode=river&species=duck&autostart=1&bench=1&adventure=lostFeather#secret',180);
  const url=new URL(cleaned);
  assert.equal(url.hash,'');
  assert.deepEqual(Object.fromEntries(url.searchParams),{q:'low',exhibit:'1',single:'1',v:'x',idle:'180'});
});

test('30 fresh guest stores protect two existing personal stories and a concurrent tab',async t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const previous=globalThis.TWE;
  let attempts=0;
  const key='twe-visual-overhaul-save';
  const seed={schema:5,settings:{lefty:true,audio:{master:.25}},species:{
    cockatoo:{wild:{story:{step:3},rescue:{active:true}}},
    flyingfox:{story:{dusk:{wins:2,done:true}}}
  }};
  const real=new Map([[key,JSON.stringify(seed)],['ronin-mobile-input/v1/through-wild-eyes-visual-overhaul','{"sensitivity":1.36}']]);
  const attempt=()=>{attempts++;throw Error('personal storage unavailable');};
  let denied=false;
  const backing={
    getItem(k){attempts++;return real.get(k)??null;},
    setItem(k,v){attempts++;real.set(k,v);},
    removeItem(k){attempts++;real.delete(k);},
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){return denied?attempt():backing;}});
  t.after(()=>{
    delete globalThis.localStorage;
    if(before) Object.defineProperty(globalThis,'localStorage',before);
    if(previous===undefined)delete globalThis.TWE;else globalThis.TWE=previous;
  });
  globalThis.TWE={exhibit:true};
  let stale;
  for(let i=0;i<30;i++){
    denied=i%3===2;
    const store=await import('../js/save.js?visit='+i);
    const first=store.loadSave();
    assert.deepEqual(first.species,{});
    assert.equal(first.current,'flyingfox');
    assert.equal(first.settings.tips,false);
    first.species[i%2?'cockatoo':'flyingfox']={story:{wins:i}};
    first.settings.lefty=true;
    assert.ok(store.writeSave(first));
    assert.deepEqual(store.loadSave(),first);
    await assert.rejects(store.importSave({text:attempt}),/guest/);
    store.exportSave(first);
    if(i===14) {
      seed.species.flyingfox.story.dusk.wins++;
      real.set(key,JSON.stringify(seed));
    }
    const expected=real.get(key);
    stale?.writeSave(first);
    store.resetSave();
    assert.deepEqual(store.loadSave().species,{});
    assert.equal(store.loadSave().settings.lefty,false);
    assert.equal(real.get(key),expected);
    stale=store;
  }
  globalThis.TWE.exhibit=false;
  assert.ok(stale.writeSave(stale.loadSave()));
  assert.equal(attempts,0);
  assert.equal(real.get(key),JSON.stringify(seed));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {carryFamily,family,learnedPatch,memoryText,partners,returned} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {nodeKey} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import {migrate,speciesRecord} from '../../through-wild-eyes-visual-overhaul/js/save.js';

function profile(id) {
  return {mode:'free',animal:{species:{id}},save:migrate(null),
    rec(){return speciesRecord(this.save,this.animal.species.id);}};
}
function reload(g) {
  g.save=migrate(JSON.parse(JSON.stringify(g.save)));
  return family(g);
}
function finish(g,patch,shared,lead) {
  const f=family(g);
  f.trip={step:'home',patch,shared};
  if (lead) f.trip.lead=lead;
  assert.ok(returned(g,f.trip));
  assert.equal(f.trip,null);
}

for(const sp of ['cockatoo','flyingfox']) {
  const bird=sp==='cockatoo',kind=bird?'lawn':'blossom';
  const stop=nodeKey({kind,x:31.3,z:-43.7}),other=nodeKey({kind,x:50,z:13});
  test(sp+' · learned stop is independent of the last meal and survives a guided round trip',()=>{
    const g=profile(sp);
    finish(g,other,false);
    assert.equal(learnedPatch(g),null);
    finish(g,stop,true);
    finish(g,other,false);
    const f=reload(g);
    assert.equal(f.patch,other);
    assert.equal(learnedPatch(g),stop);
    f.trip={step:'meal',patch:stop,shared:false,lead:'friend'};
    const active=reload(g);
    assert.deepEqual(active.trip,f.trip);
    assert.equal(returned(g,active.trip),false);
    active.trip.step='home';
    const home=reload(g);
    assert.equal(home.trip.lead,'friend');
    g.paused=true;
    assert.equal(returned(g,home.trip),false);
    assert.ok(!home.journal.some(j=>j.event==='guided'));
    g.paused=false;
    assert.ok(returned(g,home.trip));
    assert.equal(home.journal.filter(j=>j.event==='guided').length,1);
    finish(g,stop,true,'friend');
    const entries=reload(g).journal.filter(j=>j.event==='guided');
    assert.equal(entries.length,1);
    assert.equal(entries[0].role,'friend');
    assert.match(memoryText(g,entries[0]),bird?/Cloud led Sunny/:/Silk led Ember/);
    finish(g,other,true);
    assert.equal(learnedPatch(g),other);
  });
  test(sp+' · older taught saves migrate once and preserve the ordinary checkpoint and other records',()=>{
    const g=profile(sp),trip={step:'home',patch:other,shared:false};
    const old={v:1,gen:1,patch:stop,bonds:{friend:['shared','taught']},trip};
    g.rec().wild={family:old,route:{ordinal:3}};
    g.save.settings.lefty=true;
    g.save.species[bird?'flyingfox':'cockatoo']={distance:739};
    const f=reload(g);
    assert.deepEqual(f.trip,trip);
    assert.deepEqual(f.learned,{friend:stop});
    assert.ok(returned(g,f.trip));
    assert.equal(reload(g).patch,other);
    assert.equal(learnedPatch(g),stop);
    assert.equal(g.save.schema,5);
    assert.equal(family(g).v,1);
    assert.equal(g.save.settings.lefty,true);
    assert.deepEqual(g.rec().wild.route,{ordinal:3});
    assert.equal(g.save.species[bird?'flyingfox':'cockatoo'].distance,739);
  });
  test(sp+' · guided checkpoints require the correct role, taught stop and species',()=>{
    const g=profile(sp);
    const mismatch=bird?'blossom@313/-437':'lawn@313/-437';
    const restore=(learned,marks,lead,patch=stop)=>{
      g.rec().wild={family:{v:1,gen:1,patch:stop,learned,bonds:{friend:marks},
        trip:{step:'meal',patch,shared:false,lead}}};
      return reload(g);
    };
    for (const bad of [mismatch,null,1,'lawn@broken',[],{},kind+'@999999999/1']) {
      const f=restore({friend:bad,scout:stop},['taught'],'friend');
      assert.deepEqual(f.learned,{});
      assert.equal(learnedPatch(g),null);
      assert.equal('lead' in f.trip,false);
    }
    assert.deepEqual(restore({friend:stop},['shared'],'friend').learned,{});
    for (const bad of ['young','parent','scout','__proto__',['friend'],true]) {
      assert.equal('lead' in restore({friend:stop},['taught'],bad).trip,false);
    }
    assert.equal('lead' in restore({friend:stop},['taught'],'friend',other).trip,false);
    assert.equal(restore({friend:stop},['taught'],'friend',mismatch).trip,null);
    finish(g,other,true,'friend');
    assert.ok(!family(g).journal.some(j=>j.event==='guided'));
  });
  test(sp+' · only the route taught to a youngster passes to the next generation',()=>{
    const g=profile(sp);
    finish(g,stop,true);
    g.rec().life.ready=1;
    assert.equal(partners(g)[1].role,'young');
    assert.equal(learnedPatch(g),null);
    finish(g,other,true);
    finish(g,stop,false);
    assert.deepEqual(reload(g).learned,{friend:stop,young:other});
    carryFamily(g);
    g.rec().life.gen++;
    assert.deepEqual(reload(g).learned,{parent:other});
    assert.equal(learnedPatch(g),other);
    finish(g,other,false,'parent');
    const story=family(g).journal.find(j=>j.event==='guided');
    assert.match(memoryText(g,story),bird?/Sunny led Pip/:/Ember led Fig/);
    g.rec().life.ready=2;
    assert.equal(learnedPatch(g),null);
    carryFamily(g);
    g.rec().life.gen++;
    assert.deepEqual(reload(g).learned,{});
    assert.equal(learnedPatch(g),null);
  });
}

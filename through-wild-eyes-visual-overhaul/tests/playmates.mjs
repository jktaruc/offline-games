import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {Playmates} from '../js/wild-playmates.js';
import {Neighbours} from '../js/wild-neighbours.js';
import {setup} from '../../tests/through-wild-eyes-visual-overhaul/wild-pair.mjs';

const ids=['cockatoo','flyingfox'];
function park(species,stored) {
  const g={
    mode:'free',t:0,eco:{weather:{}},
    animal:{pos:new Vector3(),species:{id:species}},
    save:stored||{species:{cockatoo:{wild:{known:true}},flyingfox:{wild:{known:true}}}},
    rec(){return this.save.species[this.animal.species.id];},
    lens:{active:false,family:{}},
    birdLife:{focus:{point:new Vector3(3,0,0)}},
    foxLife:{play:{root:{visible:true},focus:{point:new Vector3(5,0,0)}}},
    writes:0,persist(){this.writes++;},
  };
  g.playmates=new Playmates(g);
  return g;
}

for(const sp of ids){
  test(sp+' · a disagreement changes the next meeting, then quiet play repairs trust across reloads',()=>{
    const g=park(sp),pair=g.playmates.current;
    assert.ok(!pair.wary && !pair.familiar);
    assert.equal(g.playmates.at(pair.focus),pair);
    assert.equal(g.playmates.at({}),null);
    assert.ok(pair.finish('squabble'));
    assert.equal(pair.turn,1);
    assert.ok(pair.wary);
    assert.equal(g.writes,1);
    const stored=JSON.parse(JSON.stringify(g.save));
    const visitor=park(sp,stored),again=visitor.playmates.current;
    assert.equal(again.last,'squabble');
    assert.ok(again.wary && !again.familiar);
    assert.ok(again.finish('explore'));
    assert.ok(again.familiar && !again.wary);
    assert.equal(again.mood,'At ease together');
    assert.ok(again.finish('share'));
    assert.equal(again.mood,'Close friends');
    const r=visitor.rec().wild;
    assert.ok(r.known);
    assert.ok(JSON.stringify(r.playmates).length<95);
    visitor.animal.species.id=ids.find(s=>s!==sp);
    assert.equal(visitor.playmates.current.turn,0);
    assert.equal(visitor.rec().wild.playmates,undefined);
    assert.equal(again.finish('explore'),false);
    assert.equal(visitor.rec().wild.playmates,undefined);
  });
  test(sp+' · calling in quick succession unsettles nearby animals without costing lasting trust',()=>{
    const g=park(sp),p=g.playmates.current;
    p.finish('share');
    const saved=JSON.stringify(g.save);
    g.animal.pos.x=34;
    p.call();p.call();
    assert.ok(p.familiar);
    g.animal.pos.x=sp==='flyingfox' ? 31 : 0;
    p.call();
    assert.ok(p.familiar && !p.wary);
    g.t=3;p.call();
    assert.ok(!p.familiar && p.wary && p.cautious);
    g.t=18;
    assert.ok(p.familiar && !p.wary);
    assert.equal(JSON.stringify(g.save),saved);
  });
  test(sp+' · no history is written for distant or interrupted play, or to a future save',()=>{
    const g=park(sp),p=g.playmates.current;
    g.animal.pos.x=50;
    assert.ok(!p.finish('share'));
    g.lens.active=true;g.lens.shot=p.focus;
    for(const key of ['paused','blackout','bench','photo']) {
      g[key]=true;assert.ok(!p.finish('share'));g[key]=false;
    }
    for(const mode of ['tour','survival','lab']) {
      g.mode=mode;assert.ok(!p.finish('share'));
    }
    g.mode='free';
    g.eco.weather.phase='storm';
    assert.ok(!p.finish('share'));
    g.eco.weather.phase='clear';
    assert.ok(!p.finish('bad'));
    assert.equal(g.writes,0);
    assert.ok(p.finish('explore'));
    g.rec().wild.playmates={v:1,turn:2.3,ease:44,last:'share'};
    p.resetVisit();
    assert.ok(!p.turn && !p.familiar);
    g.rec().wild.playmates={v:2,last:'future'};
    p.resetVisit();
    assert.ok(!p.finish('share'));
    assert.deepEqual(g.rec().wild.playmates,{v:2,last:'future'});
  });
  test(sp+' · the parent and young have distinct responses to the first sound',()=>{
    const g=setup(sp);
    g.placeAtStart(g.animal);
    const n=g.neighbours=new Neighbours(g);
    n.update(.04);
    g.lens={family:{}};
    const pairs=new Playmates(g);
    const profile=pairs.at(g.lens.family);
    assert.deepEqual(profile.characters.map(v=>v[0]),n.names);
    g.animal.pos.copy(n.adult.pos).x+=3;
    n.listen();
    n.orient(.15);
    const [first,second]=sp==='cockatoo' ? [n.adult,n.young] : [n.young,n.adult];
    assert.ok(first.crestAlarm>0);
    assert.equal(second.crestAlarm,0);
    n.stopListening();
    n.mem.rival='rival';
    assert.equal(profile.mood,'Keeping their distance');
    assert.equal(first.listenSide,0);
    n.clear();
  });
}

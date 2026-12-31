import assert from 'node:assert/strict';
import test from 'node:test';
import {setup} from './wild-pair.mjs';
import {OnePark} from '../../through-wild-eyes-visual-overhaul/js/wild-park.js';
import {Neighbours} from '../../through-wild-eyes-visual-overhaul/js/wild-neighbours.js';
import {Encounters,journal} from '../../through-wild-eyes-visual-overhaul/js/wild-encounters.js';
import {nodeKey} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';

function play(sp) {
  const g=setup(sp);
  g.eco.seed=1234;
  g.save.current=sp;
  g.animals={[sp]:g.animal};g.camera={};g.rig={set(){},update(){}};
  g.placeAtStart(g.animal);
  g.hud.showMarks=(pts,secs)=>{g.hud.markPts=pts;g.hud.markUntil=g.t+secs;};
  const n=g.neighbours=new Neighbours(g),x=g.encounters=new Encounters(g);
  const p=g.park=new OnePark(g);
  p.reset();
  function step(limit,until=()=>false) {
    for(let i=0;i<limit*30 && !until();i++) {
      g.t+=1/30;n.update(1/30);x.update(1/30);g.dyn.update(1/30);p.update(1/30);
    }
  }
  step(.1);
  return {g,x,n,p,step};
}

for(const [sp,other] of [['cockatoo','flyingfox'],['flyingfox','cockatoo']]){
  test(sp+' · neighbours and cross-species visitors never claim the same Call',()=>{
    const {g,x,n,p,step}=play(sp);
    assert.ok(x.join('listen'));
    assert.equal(p.visit(),false);
    assert.equal(p.follow({kind:'lawn',point:g.animal.pos}),false);
    step(15,()=>x.active?.kind==='lost');
    assert.equal(x.label(),'Answer');
    assert.equal(p.card(),null);
    const marker=g.hud.markPts;
    assert.equal(marker[0].label,n.names[1]);
    g.call();step(70,()=>!x.active);
    assert.deepEqual(journal(g),['found']);
    assert.deepEqual(g.hud.markPts,[]);
    assert.deepEqual(p.log.meetings,{});
    assert.ok(p.visit());
    step(.1);
    assert.equal(g.animal.species.id,other);
    assert.equal(x.join('listen'),false);
    g.useSense();
    assert.ok(p.greeting);
    g.call();
    assert.ok(p.log.meetings[other]);
    assert.deepEqual(journal(g),[]);
    assert.deepEqual(g.save.species[sp].wild.encounters.recent,['found']);
    step(5.2);
    assert.equal(p.tracking,null);
    assert.ok(x.join('listen'));
    g.setSpecies(sp);
    assert.equal(x.active,null);
    assert.equal(x.label(),null);
    assert.ok(!g.dyn.cur?.encounter);
    assert.deepEqual(journal(g),['found']);
    assert.ok(loadSave().onePark.meetings[other]);
  });

  test(sp+' · a yielded meal belongs to the shared park and only one animal’s journal',()=>{
    const {g,x,n,p,step}=play(sp);
    step(110,()=>n.phase==='feed');
    assert.equal(n.phase,'feed');
    const patch=n.node,stock=patch.uses,key=nodeKey(patch);
    assert.ok(x.join('food'));
    g.animal.pos.copy(n.adult.pos);g.animal.pos.x+=2;
    g.call();g.call();
    assert.deepEqual(journal(g),['yielded']);
    assert.equal(loadSave().parkHabitat.food.find(f=>f.key===key)?.left,stock-1);
    g.setSpecies(other);
    assert.equal(p.habitat.sites.get(key).uses,stock-1);
    assert.deepEqual(journal(g),[]);
    g.setSpecies(sp);
    assert.deepEqual(journal(g),['yielded']);
    assert.equal(p.habitat.sites.get(key).uses,stock-1);
  });

  test(sp+' · immersive encounters hide markers and release the marker layer on skip',()=>{
    const {g,x,p,step}=play(sp);
    g.save.settings.immersive=true;
    step(10,()=>x.choices().includes('lost'));
    assert.ok(x.join('lost'));
    assert.equal(p.immersive,true);
    assert.equal(g.dyn.cur.encounter,true);
    assert.deepEqual(g.hud.markPts,[]);
    g.save.settings.immersive=false;
    step(.65);
    assert.equal(g.hud.markPts,x.marker);
    const sensed=[{label:'Scent'}];
    g.hud.showMarks(sensed,7);
    step(.7);
    assert.equal(g.hud.markPts,sensed);
    g.dyn.skip();
    assert.equal(g.hud.markPts,sensed);
    assert.equal(x.active,null);
    assert.equal(p.blocked,false);
    assert.deepEqual(journal(g),[]);
  });
}

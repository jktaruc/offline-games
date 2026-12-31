import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {OnePark,namesFor} from '../../through-wild-eyes-visual-overhaul/js/wild-park.js';

function start(sp,record) {
  const g=setup(sp);
  g.eco.seed=1234;
  g.save.current=sp;
  if(record)g.save.onePark=record;
  g.animals={[sp]:g.animal};
  g.camera={};g.rig={set(){},update(){}};
  for(const b of g.flock.birds)b.parked=true;
  g.placeAtStart(g.animal);
  g.park=new OnePark(g);
  g.park.reset();
  return g;
}

const families={cockatoo:['Pip','Lemon','Flo'],flyingfox:['Fig','Amber','Luna']};
function visit(sp) {
  const g=start(sp),r=g.rec();
  r.life.gen=r.life.ready=2;
  r.wild={growth:{v:1,gen:2,practice:false,stage:'wild',kin:true,trips:2,visits:1}};
  const origin=g.animal.pos.clone();
  assert.ok(g.park.visit());
  assert.notEqual(g.animal.species.id,sp);
  g.park.update(.1);
  assert.deepEqual(g.park.visitors.nearby().map(v=>v.name),families[sp]);
  assert.ok(g.park.close.pos.distanceTo(origin)<.02);
  assert.notEqual(g.park.close.actor.site.id,g.animal.site.id);
  return g;
}

for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · meeting requires tracking, recognition and a call, and survives a reload',()=>{
    const g=visit(sp),p=g.park,player=g.animal.species.id;
    const before=JSON.stringify(g.save.species[sp]);
    assert.match(p.card().text,player==='cockatoo'?/Look/:/Sniff/);
    assert.equal(p.call(),false);
    g.useSense();
    assert.equal(p.tag().name,families[sp][0]);
    assert.ok(p.greeting);
    assert.deepEqual(g.save.onePark.meetings,{});
    g.call();
    assert.ok(!g.pair.members);
    assert.ok(p.card().text.includes(families[sp][0]));
    const meeting={[player]:{from:1,to:2,count:3}};
    assert.deepEqual(loadSave().onePark.meetings,meeting);
    assert.equal(JSON.stringify(g.save.species[sp]),before);
    g.t+=6;p.update(.1);
    assert.equal(p.card(),null);
    assert.equal(p.call(),false);
    g.save=loadSave();
    g.park=new OnePark(g);g.park.reset();g.park.update(.1);
    assert.deepEqual(g.park.log.meetings,meeting);
    assert.ok(g.park.close);
    assert.equal(g.park.tracking,null);
    g.save.species[sp].life.gen++;
    g.park.reset();
    assert.equal(g.park.follow(),false);
  });

  test(sp+' · stop tracking restores food markers and the normal pair call even beside the family',()=>{
    const g=visit(sp),p=g.park;
    g.useSense();
    assert.ok(p.greeting);
    p.stop();
    g.t+=5;p.update(.1);
    assert.ok(p.close);
    let marks;
    g.hud.showMarks=points=>{marks=points;};
    g.useSense();
    assert.ok(marks.some(m=>['lawn','gumnut','blossom','fig','water'].includes(m.kind)));
    assert.equal(p.tracking,null);
    assert.equal(p.tag(),null);
    assert.equal(p.portrait(),null);
    assert.ok(p.follow());
    g.useSense();
    assert.ok(p.greeting);
    p.stop();
    g.call();
    assert.equal(g.pair.members.length,2);
    assert.deepEqual(g.save.onePark.meetings,{});
    assert.equal(p.follow(),false);
    assert.equal(p.visit(),false);
  });
}

test('A rescue interrupts tracking and Survival leaves Free Roam sightings untouched',()=>{
  const g=visit('cockatoo'),p=g.park;
  g.useSense();
  g.dyn.cur={rescue:true};
  p.update(.1);
  assert.equal(p.tracking,null);
  assert.equal(p.follow(),false);
  assert.equal(p.call(),false);
  g.dyn.cur=null;
  const log=JSON.stringify(g.save.onePark);
  g.mode='survival';p.reset();p.update(.1);
  assert.equal(p.visitors.target(),null);
  assert.equal(p.follow(),false);
  assert.equal(p.visit(),false);
  assert.equal(p.call(),false);
  g.animal.pos.x+=20;
  g.persist();
  assert.equal(JSON.stringify(loadSave().onePark),log);
});

test('Only the current generation and earned descendants are named',()=>{
  const g=start('cockatoo'),r=g.rec();
  assert.deepEqual(namesFor(g.save,'cockatoo'),['Sunny']);
  r.life.ready=1;
  assert.deepEqual(namesFor(g.save,'cockatoo'),['Sunny','Pip']);
  r.wild={growth:{v:1,gen:1,practice:false,stage:'wild',kin:true,trips:2,visits:0}};
  assert.deepEqual(namesFor(g.save,'cockatoo'),['Sunny','Pip']);
  r.wild.growth.visits=1;
  assert.deepEqual(namesFor(g.save,'cockatoo'),['Sunny','Pip','Lemon']);
  r.life.gen=2;
  assert.deepEqual(namesFor(g.save,'cockatoo'),['Pip']);
});

test('A future park record is opaque and survives a save',()=>{
  const g=start('flyingfox',{v:2,places:'later',unknown:[1,2]});
  assert.equal(g.park.visit(),false);
  assert.equal(g.park.follow(),false);
  g.persist();
  assert.deepEqual(loadSave().onePark,{v:2,places:'later',unknown:[1,2]});
});

test('A visit without an open grip leaves the original animal and both saves alone',()=>{
  const g=start('cockatoo'),a=g.animal;
  g.persist();
  const before=JSON.stringify(g.save);
  for(const ti of g.branches.treesNear(a.pos.x,a.pos.z,50))g.eco.closed.add(ti);
  assert.equal(g.park.visit(),false);
  assert.equal(g.animal,a);
  assert.equal(g.park.tracking,null);
  assert.equal(JSON.stringify(g.save),before);
  assert.equal(JSON.stringify(loadSave()),before);
});

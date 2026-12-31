import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {chapterLabel} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';

function parent(sp) {
  const g=setup(sp);
  g.rec().life.chapter=4;
  g.setMode('life');
  return g;
}
function reload(g) {
  g.persist();
  g.setMode('free');
  g.save=loadSave();
  g.setMode('life');
}
function tick(g,seconds,input) {
  for(let i=0;i<seconds*30;i++) {
    g.t+=1/30;
    if(input)g.animal.update(1/30,input,{assist:true,meters:false});
    g.kit.update(1/30);
  }
}
test('Choosing a hollow fixes the nest through deliveries and a reload',()=>{
  const g=parent('cockatoo'),st=g.story;
  st.flags.paired=true;
  st.update(.1);
  assert.equal(st.step.id,'hollow');
  assert.ok(g.kit.revealHollows(2000).some(m=>m.label.startsWith('Lawn ')));
  const [nest,other]=g.kit.hollows.list;
  const grip=h=>{g.animal.placeOnSite(h);g.onEvent('grip','perch');};
  grip(nest);st.update(.1);
  assert.equal(st.step.id,'feed');
  st.flags.carrying=true;
  grip(other);
  assert.ok(st.flags.carrying);
  assert.equal(g.kit.hollow.tree,nest.tree);
  assert.equal(st.flags.count.hollowFeed||0,0);
  grip(nest);grip(nest);
  assert.equal(st.flags.count.hollowFeed,1);
  reload(g);
  assert.equal(g.kit.hollow.tree,nest.tree);
  assert.match(chapterLabel(g,g.story),/1\/3 deliveries/);
  for(let i=0;i<2;i++) {
    g.story.flags.carrying=true;
    grip(g.kit.hollow);g.story.update(.1);
  }
  assert.equal(g.story.step.id,'fledge');
  tick(g,20);
  assert.equal(g.kit.fledgling2.landed,true);
});
test('Pup learns only in joint flight, remembers the lesson and hangs with parent',()=>{
  const g=parent('flyingfox'),st=g.story,a=g.animal;
  a.placeOnSite(g.kit.crecheSpot);
  const tree=g.kit.crecheSpot.tree;
  st.i=4;st.flags.pupLeft=true;g.kit.leavePup();st.begin();
  const pup=g.kit.pupF;
  pup.a.act('takeoff');
  tick(g,1);
  assert.equal(pup.lesson,0);
  a.act('takeoff');
  const I={x:.4,y:0,flap:true,ascend:false,descend:false};
  tick(g,6,I);
  assert.ok(pup.lesson>0 && pup.lesson<120,'metres '+pup.lesson+' while '+a.state+' and '+pup.a.state);
  const before=pup.lesson;
  pup.pos.x+=150;
  tick(g,1,I);
  assert.equal(pup.lesson,before);
  assert.match(chapterLabel(g,st),/Circle back/);
  g.clock.h=21.5;reload(g);
  assert.equal(g.clock.h,21.5);
  assert.equal(g.kit.crecheSpot.tree,tree);
  const young=g.kit.pupF;
  assert.equal(young.lesson,before);
  const site=g.kit.crecheSpot;
  const other=g.camp.sites.find(s=>s.bottom.distanceTo(site.bottom)>25);
  a.placeOnSite(site);
  young.a.placeOnSite(site);
  assert.ok(!g.story.step.check(g.story.flags,g));
  a.act('takeoff');tick(g,25,I);
  assert.equal(young.lesson,120);
  a.placeOnSite(site);young.a.placeOnSite(other);
  assert.ok(!g.story.step.check(g.story.flags,g));
  tick(g,20);
  assert.ok(g.story.step.check(g.story.flags,g),'pup '+young.a.state+' at '+young.pos.distanceTo(a.pos)+' m');
});

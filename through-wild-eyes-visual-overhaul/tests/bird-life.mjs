import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import {BirdLife} from '../js/bird-life.js';

function park(preset) {
  const g=fixture('cockatoo',preset),B=g.env.branches,a=g.animal;
  g.env.col={resolve(){}};
  g.env.center={x:130,z:80};g.env.radius=1100;
  const pick=a.pos.clone().set(300,g.env.H(300,244)+12,244);
  const branches=B.treesNear(300,244,45).flatMap(tree=>B.siblings({tree,id:-1}))
    .filter(o=>o.height>6 && o.r>.025)
    .sort((x,y)=>x.top.distanceTo(pick)-y.top.distanceTo(pick));
  a.placeOnSite(branches[0]);
  const pair=new BirdLife(g);
  pair.update(1/30);
  return {g,pair};
}
function until(pair,condition,seconds=12) {
  for(let i=0;i<30*seconds && !condition();i++)pair.update(1/30);
  assert.ok(condition(),'timed out in '+pair.phase);
}

for(const preset of ['low','high'])test('An independent pair at the starting tree on '+preset,()=>{
  const {g,pair}=park(preset);
  const save=JSON.stringify(g.save),food=g.res.nodes.map(n=>n.uses),here=g.animal.pos.clone();
  const [a,b]=pair.actors,subject=pair.focus.subject;
  assert.ok(a.pos.distanceTo(here)<7);
  assert.equal(a.socialCue.style,'play');
  assert.ok(a.pos.distanceTo(b.pos)<.24);
  until(pair,()=>pair.phase==='preen' && pair.elapsed>4.3);
  const side=Math.sign((b.pos.x-a.pos.x)*Math.cos(a.yaw)-(b.pos.z-a.pos.z)*Math.sin(a.yaw));
  const crown=a.model.head.localToWorld(here.clone().set(.035*side,.03,-.014+.013*Math.sin(4*pair.elapsed)));
  const tip=b.model.head.localToWorld(here.clone().set(0,-.056,-.058));
  assert.ok(crown.distanceTo(tip)<.003,'partner actually touches the crown');
  until(pair,()=>pair.phase==='meal' && pair.elapsed>1);
  assert.ok(a.model.head.getObjectByName('Food · gumnut').visible);
  until(pair,()=>pair.phase==='chase' && a.state==='fly');
  assert.equal(b.state,'perch');
  until(pair,()=>b.state==='fly');
  until(pair,()=>pair.phase==='feed' && pair.elapsed>.23);
  const grass=a.model.head.getObjectByName('Food · lawn');
  assert.equal(grass.visible,false);
  until(pair,()=>pair.elapsed>.8);
  const bill=a.model.head.localToWorld(here.clone().set(0,-.056,-.058));
  assert.ok(Math.abs(g.env.floor(bill.x,bill.z)-bill.y)<.005,'reaches grass before lifting it');
  assert.ok(grass.visible);
  assert.equal(a.state,'ground');assert.equal(b.state,'ground');
  assert.ok(a.feedAnim>.8 && !b.feedAnim);
  until(pair,()=>b.feedAnim>.8 && !a.feedAnim);
  until(pair,()=>pair.phase==='home');
  until(pair,()=>pair.phase==='play');
  assert.equal(a.state,'perch');assert.equal(b.state,'perch');
  assert.equal(pair.focus.subject,subject);
  assert.ok(here.equals(g.animal.pos));
  assert.deepEqual(food,g.res.nodes.map(n=>n.uses));
  assert.equal(JSON.stringify(g.save),save);
  pair.clear();
  assert.equal(subject.parent,null);
  assert.equal(pair.focus,null);
});

test('The pair shelters in storms, flushes from a walker and gives the player room',()=>{
  const {g,pair}=park('low');
  g.eco.weather.phase='storm';
  until(pair,()=>pair.phase==='shelter');
  g.eco.weather.phase='clear';
  until(pair,()=>pair.phase==='feed',40);
  g.life={people:[{m:{visible:true},pos:pair.actors[1].pos.clone()}]};
  until(pair,()=>pair.phase==='flee');
  until(pair,()=>pair.actors.every(a=>a.state!=='ground'));
  pair.clear();pair.update(1/30);
  g.animal.placeOnSite(pair.actors[1].site);
  until(pair,()=>pair.phase==='flee');
  assert.notEqual(pair.home[0].site.tree,g.animal.site.tree);
});

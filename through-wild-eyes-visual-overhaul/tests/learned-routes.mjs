import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from '../../tests/through-wild-eyes-visual-overhaul/wild-pair.mjs';
import { Neighbours } from '../js/wild-neighbours.js';
import { nodeKey, wildRecord } from '../js/wild-goals.js';

function family(id) {
  const g=setup(id);
  g.placeAtStart(g.animal);
  const n=g.neighbours=new Neighbours(g);
  function step(seconds,done=()=>false) {
    for(let i=0;i<seconds*30 && !done();i++) {
      g.t+=1/30;
      n.update(1/30);
    }
  }
  step(.5);
  return {g,n,step};
}

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · the family learns the route on delivery, and remembers only usable food',()=>{
    const {g,n,step}=family(id),stock=g.res.nodes.map(p=>p.uses);
    step(95,()=>n.phase==='feed');
    assert.equal(n.phase,'feed');
    const target=n.node,key=nodeKey(target);
    assert.equal(n.mem.patch,null);
    step(20,()=>n.phase==='home');
    assert.equal(n.phase,'home');
    assert.equal(n.mem.patch,null);
    step(95,()=>n.phase==='share');
    assert.equal(n.mem.patch,key);
    assert.equal(n.mem.visits,1);
    assert.deepEqual(g.res.nodes.map(p=>p.uses),stock);
    const saved=JSON.stringify(wildRecord(g).neighbours);
    n.clear();
    wildRecord(g).neighbours=JSON.parse(saved);
    step(.5);
    assert.equal(n.mem.patch,key);
    assert.ok(n.choose());
    assert.ok(n.familiar);
    assert.equal(n.node,target);
    g.eco.threats.push({kind:'crew',x:target.x,z:target.z,r:2});
    n.setPhase('out',[n.food[0],n.roost[1]]);
    n.think();
    assert.equal(n.previousRisk,key);
    assert.equal(n.deliveryKey,null);
    g.eco.threats.pop();
    assert.ok(n.choose());
    assert.notEqual(n.node,target);
    g.t+=106;
    assert.ok(n.choose());
    assert.equal(n.node,target);
    target.uses=0;
    assert.ok(n.choose());
    assert.notEqual(n.node,target);
    n.clear();
    wildRecord(g).neighbours={v:1,meals:2,patch:id==='cockatoo'?'blossom@1/2':'lawn@1/2',visits:999};
    step(.5);
    assert.equal(n.mem.patch,null);
    assert.equal(n.mem.visits,0);
    assert.equal(n.mem.meals,2);
  });
  test(id+' · only a familiar voice gets a reply, once, with no trust reward',()=>{
    const {g,n}=family(id),heard=[];
    n.speak=a=>heard.push(a);
    g.animal.pos.copy(n.adult.pos).x+=3;
    n.listen();
    n.orient(1);
    assert.ok(n.adult.crestAlarm>0);
    assert.ok(!n.friendly && !heard.length);
    n.orient(2);
    n.listen();
    assert.equal(n.reaction,null);
    n.orient(6);
    n.mem.young=n.mem.adult=1;
    n.listen();
    n.orient(.9);
    n.orient(.5);
    assert.deepEqual(heard,[n.young]);
    assert.equal(n.mem.adult,1);
    g.eco.weather.storm=1;
    n.orient(.1);
    assert.equal(n.reaction,null);
    assert.equal(n.young.crestAlarm,0);
    assert.equal(n.adult.lookYaw,0);
  });
}

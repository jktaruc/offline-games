import test from 'node:test';
import assert from 'node:assert/strict';
import {FOOD} from '../../through-wild-eyes-visual-overhaul/js/resources.js';
import {setup} from './wild-pair.mjs';
import {importSave,loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {advanceMemory,bestStops,caution,encounter,foods,mealMemory,restoreForage,memory,nodeKey,point,warn,wildRecord} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {distance,outingFood,routeFood,usableFood} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import {family} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {flightOptions,rememberedStops,startFlight,pauseFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {markerLabel} from '../../through-wild-eyes-visual-overhaul/js/wild-landing.js';

for(const sp of ['cockatoo','flyingfox']) {
  const [kind,other]=foods(sp), hazard=sp==='cockatoo'?'dog':'crew';
  test(sp+' · natural food, return on a new instance, pause, changing availability and live threats',async()=>{
    const g=setup(sp),a=g.animal;
    assert.equal(memory(g),null);
    const n=routeFood(g,[other]);
    const grip=g.branches.siblings({tree:n.tree,id:-1}).find(s=>s.height>3&&s.r>=.012);
    a.placeOnSite(grip);
    g.feeding=g.res.at(a);assert.equal(g.feeding,n);
    g.onEvent('fed',a.state);
    const expected={key:nodeKey(n),at:0,meals:1,left:n.max-1,due:FOOD[other].renewH};
    assert.deepEqual(loadSave().species[sp].wild.memory.food,[expected]);
    g.save=await importSave({text:async()=>JSON.stringify(g.save)});
    g.res.place(1234,g.anchors());
    const target=rememberedStops(g)[0].node;
    assert.notEqual(target,n);
    assert.equal(nodeKey(target),nodeKey(n));
    assert.ok(!startFlight(g,n));
    assert.ok(startFlight(g,target));
    g.dyn.update(.3);
    assert.equal(markerLabel(g,grip),other==='fig'?'Figs':'Gum nuts');
    pauseFlight(g);g.save=loadSave();
    assert.equal(family(g).trip.patch,expected.key);
    assert.equal(startFlight(g,flightOptions(g)[0].node),false);
    assert.ok(startFlight(g));g.dyn.update(.5);
    assert.equal(g.pair.company.trip.meal,target);
    target.uses=0;
    assert.equal(rememberedStops(g)[0].status,'depleted');
    target.uses=1;g.eco.closed.add(target.tree);
    assert.equal(rememberedStops(g)[0].status,'closed');
    g.eco.closed.clear();
    g.eco.threats=[{kind:'crew',x:target.x,z:target.z,r:12}];
    assert.equal(rememberedStops(g)[0].status,'disturbed');
    g.pair.company.trip.retarget();
    assert.notEqual(g.pair.company.trip.meal,target);
    assert.deepEqual(memory(g).food,[expected]);
  });
  test(sp+' · free food and regrowth survive reload, stay on exact nodes, and leave Survival fresh',()=>{
    const g=setup(sp),step=FOOD[kind].renewH;
    const first=routeFood(g,[kind]),key=nodeKey(first);
    while(first.uses) {g.res.consume(first);mealMemory(g,first);}
    const reboot=()=>{
      g.persist();g.save=loadSave();
      g.res.place(1234,g.anchors());
      restoreForage(g.save,g.res,FOOD);
      return g.res.nodes.find(n=>nodeKey(n)===key);
    };
    let n=reboot();
    assert.equal(n.uses,0);assert.equal(n.regrow,step);
    assert.equal(rememberedStops(g)[0].status,'depleted');
    advanceMemory(g,step/2);
    n=reboot();assert.equal(n.uses,0);assert.equal(n.regrow,step/2);
    advanceMemory(g,step);n=reboot();assert.equal(n.uses,1);assert.equal(n.regrow,step/2);
    const count=memory(g).food[0].meals;
    n.uses=0;g.feeding=n;g.onEvent('fed',g.animal.state);
    assert.equal(memory(g).food[0].meals,count);
    g.res.nodes=g.res.nodes.filter(x=>x!==n);
    const fresh=g.res.nodes.map(x=>x.uses);
    restoreForage(g.save,g.res,FOOD);assert.deepEqual(g.res.nodes.map(x=>x.uses),fresh);
    advanceMemory(g,step*first.max);
    n=reboot();assert.equal(n.uses,n.max);assert.equal(n.regrow,0);
    g.mode='survival';g.res.consume(n);mealMemory(g,n);
    assert.equal(memory(g).food[0].left,undefined);
    n=reboot();assert.equal(n.uses,n.max);
  });
  test(sp+' · observed danger changes return routes and family choices, survives reboot, fades during play',()=>{
    const g=setup(sp);
    const first=routeFood(g,[kind]),second=routeFood(g,[kind],[nodeKey(first)]);
    mealMemory(g,first);mealMemory(g,first);mealMemory(g,second);
    const m=memory(g);assert.equal(bestStops(m)[0].key,nodeKey(first));
    wildRecord(g).preference='return';family(g).patch=nodeKey(first);
    assert.equal(outingFood(g,kind,[]),first);
    assert.ok(warn(g,first,hazard,true));
    assert.equal(warn(g,{x:first.x+2,z:first.z},hazard,true),false);
    assert.equal(m.friends[0].alerts,1);
    g.persist();g.save=loadSave();
    assert.ok(caution(memory(g),first));
    assert.notEqual(outingFood(g,kind,[]),first);
    assert.ok(!flightOptions(g).some(x=>x.node===first));
    assert.ok(rememberedStops(g).find(x=>x.node===first).risk);
    const saved=JSON.stringify(memory(g));
    for(const mode of ['lab','life','story','career','daily','discovery','sandbox','journey']) {
      g.mode=mode;advanceMemory(g,36);mealMemory(g,second);warn(g,second,hazard);encounter(g,'scout','finds');
      assert.equal(routeFood(g,[kind]),first);
    }
    g.mode='survival';
    for(const key of ['bench','photo','paused','blackout','auto']) {
      if(key==='auto')g.autopilot.on=true;
      else g[key]=true;
      advanceMemory(g,30);mealMemory(g,second);warn(g,second,hazard);encounter(g,'scout','finds');
      if(key==='auto')g.autopilot.on=false;
      else g[key]=false;
    }
    assert.equal(JSON.stringify(memory(g)),saved);
    advanceMemory(g,23.9);g.persist();g.save=loadSave();
    assert.ok(caution(memory(g),first));
    advanceMemory(g,.11);assert.equal(memory(g).alerts.length,0);
    assert.equal(outingFood(g,kind,[]),first);
    warn(g,first,hazard);mealMemory(g,first,'meals',null,false);
    assert.ok(caution(memory(g),first));
    mealMemory(g,first);assert.equal(memory(g).alerts.length,0);
    assert.equal(memory(g).friends[0].alerts,1);
  });
  test(sp+' · sightings by a real scout, a safer second choice and no double counting',()=>{
    const g=setup(sp);
    g.pair.call(g.animal);
    const s=g.pair.company.scout;
    assert.ok(s.start(true));const old=s.node,stock=old.uses;
    g.eco.threats=[{kind:hazard,x:old.x,z:old.z,r:12}];
    s.decide(.5,g.animal);
    const saved=loadSave().species[sp].wild.memory;
    assert.equal(saved.alerts[0].kind,hazard);
    assert.equal(saved.friends[0].alerts,1);
    assert.equal(old.uses,stock);
    g.eco.threats=[];
    const next=s.choose().node;
    if(g.res.nodes.some(n=>n!==old && n.kind===kind && n.uses>=2 &&
        distance(g.animal.pos,n)>18 && distance(g.animal.pos,n)<185 && usableFood(g,n))) assert.notEqual(next,old);
    g.res.nodes=[old];assert.equal(s.choose().node,old);
    assert.equal(memory(g).food.length,0);
  });
  test(sp+' · malformed memory recovery, bounded growth, no writes on simulation ticks',()=>{
    const g=setup(sp),r=wildRecord(g);
    r.memory={v:1,hours:-2,alerts:[null,{kind:'__proto__',key:'12/3'}],friends:[{role:'scout',gen:-1}],
      food:[{key:(sp==='cockatoo'?'fig':'lawn')+'@1/2',meals:5},{key:'bad'},42,null]};
    assert.deepEqual(memory(g),{v:1,hours:0,alerts:[],food:[],friends:[]});
    r.memory={v:2,untouched:1};
    assert.equal(memory(g),null);advanceMemory(g,18);assert.deepEqual(r.memory,{v:2,untouched:1});
    delete r.memory;
    let writes=0;g.persist=()=>writes++;
    for(const n of g.res.nodes.filter(n=>n.kind===kind && n.uses)) {
      mealMemory(g,n);warn(g,n,hazard,true);encounter(g,'parent','returns');
      g.rec().life.gen++;
    }
    for(let i=0;i<54000;i++) advanceMemory(g,.00001);
    const m=memory(g),bytes=Buffer.byteLength(JSON.stringify(m));
    console.log(sp,'memory bytes',bytes,'writes during 54k ticks',writes);
    assert.equal(writes,0);assert.equal(m.food.length,8);assert.equal(m.alerts.length,6);
    assert.equal(m.friends.length,6);assert.ok(bytes<2200);
    g.save=JSON.parse(JSON.stringify(g.save));assert.deepEqual(memory(g),m);
  });
}
test('Two profiles share storage without sharing warnings, meals or elapsed time',()=>{
  const a=setup('cockatoo'),b=setup('flyingfox');
  mealMemory(a,routeFood(a,['lawn']));a.persist();
  b.save=loadSave();assert.equal(memory(b),null);
  mealMemory(b,routeFood(b,['blossom']));advanceMemory(b,72);b.persist();
  a.save=loadSave();assert.equal(memory(a).hours,0);assert.equal(memory(a).food.length,1);
  assert.ok(memory(a).food[0].key.startsWith('lawn@'));
  assert.ok(memory(b).food[0].key.startsWith('blossom@'));
  const other={animal:{species:{id:'duck'}}};
  assert.equal(memory(other,true),null);
});

test('100 changing layouts per species · a remembered area never points to a removed or unusable stop',()=>{
  const a=setup('cockatoo'),b=setup('flyingfox');
  const cache=f=>{
    const map=new Map();
    return (x,z)=>{const key=x+'/'+z;if(!map.has(key))map.set(key,f(x,z));return map.get(key);};
  };
  a.W.inPark=cache(a.W.inPark);a.env.overWater=cache(a.env.overWater);
  for(const g of [a,b]) {
    const kind=foods(g.animal.species.id)[0];
    const result={here:0,nearby:0,unavailable:0};
    for(let i=1;i<=100;i++) {
      const past=routeFood(g,[kind]);
      mealMemory(g,past);
      a.res.place(i*7919,a.anchors());g.res.nodes=a.res.nodes;
      const hits=rememberedStops(g);
      assert.deepEqual(rememberedStops(g).map(e=>nodeKey(e.node)),hits.map(e=>nodeKey(e.node)));
      const seen=new Set();
      for(const h of hits) {
        if(!h.node){result.unavailable++;continue;}
        result[h.status]++;
        assert.ok(!seen.has(h.node));seen.add(h.node);
        assert.ok(g.res.nodes.includes(h.node)&&usableFood(g,h.node));
        assert.equal(h.node.kind,kind);
        assert.ok(distance(h.node,point(h.entry.key))<90);
      }
      assert.ok(flightOptions(g).length);
    }
    console.log(g.animal.species.id,'100 maps',result);
    assert.ok(result.nearby>0 && result.unavailable>0);
  }
});

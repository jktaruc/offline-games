import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {ecosystem,avoidLawn,lawnState,forage,scatter,watchHabitat,restDay,restReason,passHours,season,seasonalFood,refuge,resumeHabitat,stormLoss,damaged} from '../../through-wild-eyes-visual-overhaul/js/wild-ecosystem.js';
import {nodeKey,routeFood,closed,usableFood,distance} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import {memory,restoreForage,point} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {leadChoice,disturbance} from '../../through-wild-eyes-visual-overhaul/js/wild-scout.js';
import {family} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {flightOptions,newBloom,startFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {Ecology} from '../../through-wild-eyes-visual-overhaul/js/ecology.js';
import {FOOD} from '../../through-wild-eyes-visual-overhaul/js/resources.js';
import {Camp,CAMP} from '../../through-wild-eyes-visual-overhaul/js/ambient.js';
function start(sp) {
  const g=setup(sp);
  g.flock.res=g.res;g.flock.avoidPatch=n=>avoidLawn(g,n);
  g.eco.g=g;g.eco.log=[];g.eco.shiftFlowering=Ecology.prototype.shiftFlowering;
  return g;
}
function meal(g,n) {g.res.consume(n);forage(g,n);}
function reload(g) {
  g.persist();g.save=loadSave();g.res.place(1234,g.anchors());
  restoreForage(g.save,g.res,FOOD);resumeHabitat(g);
}
const find=(g,key)=>g.res.nodes.find(n=>nodeKey(n)===key);
test('Three portions slow a lawn once, save the delay and recover after a day',()=>{
  const g=start('cockatoo'),n=routeFood(g,['lawn']);
  const key=nodeKey(n);meal(g,n);meal(g,n);assert.equal(n.regrow,6);
  meal(g,n);meal(g,n);assert.equal(n.regrow,12);assert.equal(n.uses,1);
  assert.ok(avoidLawn(g,n));
  assert.ok(!flightOptions(g).some(o=>o.node===n));
  g.res.update(4.5);passHours(g,4.5);reload(g);
  const now=find(g,key);assert.equal(now.regrow,7.5);assert.equal(now.uses,1);
  assert.equal(restDay(g),true);
  assert.equal(now.uses,4);assert.equal(now.regrow,1.5);
  assert.ok(!avoidLawn(g,now));reload(g);
  assert.equal(find(g,key).uses,4);assert.equal(find(g,key).regrow,1.5);
  restDay(g);assert.equal(find(g,key).uses,5);
});
test('Grounded competitors take one portion per cooldown and leave the active stop alone',()=>{
  const g=start('cockatoo'),n=routeFood(g,['lawn']);
  g.animal.placeOnGround(n.x+8,n.z,0);
  for(const a of g.flock.birds) {a.placeOnGround(n.x,n.z,0);a.brain.node=n;a.brain.foraging=true;}
  g.food=n;
  const tick=n=>{for(let i=0;i<n;i++) watchHabitat(g,.5);};
  tick(11);assert.equal(n.uses,5);
  g.food=null;tick(9);assert.equal(n.uses,5);
  tick(1);assert.equal(n.uses,4);tick(24);assert.equal(n.uses,4);
  assert.equal(memory(g).food[0].flock,1);assert.equal(g.rec().stats.feeds,0);
  passHours(g,6.01);tick(12);assert.equal(n.uses,3);
  n.uses=1;passHours(g,7);tick(12);assert.equal(n.uses,1);
});
test('Two local flock alarms change the real flock food list until the area settles',()=>{
  const g=start('cockatoo'),n=routeFood(g,['lawn']);
  g.animal.placeOnGround(n.x,n.z,0);g.flock.home={x:n.x,z:n.z};
  g.flock.known.add(n.id);const available=()=>g.flock.knownFood(['lawn']).includes(n);
  scatter(g,{...n,kind:'dog',x:n.x+200});assert.equal(ecosystem(g),null);
  g.onWorld('flush',{...n,kind:'dog'});assert.ok(available());
  g.t+=6;g.onWorld('flush',{...n,kind:'crew'});assert.ok(!available());
  g.save=loadSave();assert.equal(lawnState(g,n).quiet,12);
  passHours(g,11.5);assert.ok(!available());passHours(g,.5);assert.ok(available());
});
test('Only separate personal blossom feeds earn one delayed bloom, retained on reload',()=>{
  const g=start('flyingfox'),a=routeFood(g,['blossom']),b=routeFood(g,['blossom'],[nodeKey(a)]);
  meal(g,a);meal(g,a);assert.ok(!ecosystem(g).seed);
  g.res.consume(b);forage(g,b,'finds','scout');assert.ok(!ecosystem(g).seed);
  passHours(g,12.1);meal(g,b);assert.ok(!ecosystem(g).seed);
  meal(g,a);assert.equal(ecosystem(g).seed.until,36.1);
  passHours(g,23.9);assert.ok(!ecosystem(g).flower);
  reload(g);passHours(g,.2);
  const e=ecosystem(g);assert.ok(!e.seed && e.flower);
  const n=newBloom(g,e.flower.key);assert.ok(n?.found && n.uses===n.max);
  const key=nodeKey(n);
  reload(g);assert.ok(!find(g,key).dormant);
  assert.equal(ecosystem(g).flower.key,key);
  assert.ok(restDay(g));assert.ok(!ecosystem(g).flower);
});
test('Storms remove a known gum, allow a different route and restore the original only after recovery',()=>{
  const g=start('flyingfox'),n=routeFood(g,['blossom']),key=nodeKey(n);
  meal(g,n);const loss=g.eco.shiftFlowering(93,3,'storm');
  assert.ok(loss.done.includes(n));g.onWorld('stormEnd',loss);
  assert.ok(damaged(g,n));assert.ok(!newBloom(g,key));assert.ok(!flightOptions(g).some(o=>o.node===n));
  reload(g);assert.ok(find(g,key).dormant);
  const swap=g.eco.shiftFlowering(17,100,'day');
  assert.ok(!swap.born.some(o=>nodeKey(o)===key));
  passHours(g,23.99);assert.ok(find(g,key).dormant);
  passHours(g,.02);assert.ok(!find(g,key).dormant);assert.ok(!damaged(g,find(g,key)));
});
test('Extreme heat directs the family and a real camp group to a reachable shaded grip',()=>{
  const g=start('flyingfox');
  g.eco.heat=.85;watchHabitat(g,.5);
  const s=refuge(g);assert.ok(s && !closed(g,s.tree) && distance(s.bottom,CAMP)<CAMP.r);
  assert.ok(g.eco.shaded({state:'hang',site:s,pos:s.bottom}));
  const n=flightOptions(g)[0].node;
  startFlight(g,n);g.pair.company.trip.headBack(false);
  assert.equal(g.pair.company.trip.home.tree,s.tree);
  const camp=new Camp(g.env,g.scene,10);
  const opts={refuge:s.bottom,storm:0};
  camp.update(.1,0,g.animal.pos,null,opts);
  assert.equal(camp.active,8);
  assert.ok(camp.fly.filter(b=>b.on).every(b=>b.d.equals(s.bottom)));
  for(let i=0;i<600;i++)camp.update(.05,0,g.animal.pos,null,opts);
  assert.equal(camp.active,0);
  g.eco.closed.add(s.tree);watchHabitat(g,.5);assert.notEqual(refuge(g)?.tree,s.tree);
  g.eco.heat=0;passHours(g,6.1);assert.equal(refuge(g),null);
});
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · no time skip in a restricted mode, on the ground, in danger or with a pending flight',()=>{
    const g=start(sp),before=g.clock.day;
    for(const mode of ['survival','career','daily','lab','story','life','discovery','sandbox']) {
      g.mode=mode;assert.equal(restDay(g),false);
      if(mode!=='survival') passHours(g,30);
    }
    g.mode='free';g.autopilot.on=true;assert.ok(!restDay(g));g.autopilot.on=false;
    g.eco.weather.phase='storm';assert.ok(!restDay(g));g.eco.weather.phase='clear';
    g.needs.set('relaxed');assert.ok(!restDay(g));g.needs.set('off');
    const site=g.animal.site;
    g.animal.placeOnGround(200,200,0);assert.ok(!restDay(g));g.animal.placeOnSite(site);
    family(g).trip={step:'meal',patch:nodeKey(flightOptions(g)[0].node)};
    assert.ok(!restDay(g));assert.equal(g.clock.day,before);assert.equal(memory(g),null);
    family(g).trip=null;
    assert.equal(restReason(g),'');assert.ok(restDay(g));
    assert.equal(memory(g).hours,24);assert.equal(g.clock.day,before+1);
    restDay(g);restDay(g);assert.equal(season(g).i,1);g.save=loadSave();assert.equal(season(g).i,1);
  });
  test(sp+' · trusted scouts find a viable lead and the normal movement controller reaches it',()=>{
    const g=start(sp);
    g.res.place(20818,g.anchors());
    assert.equal(leadChoice(g),null);
    family(g).bonds.scout.push('landed');
    const choice=leadChoice(g);assert.ok(choice);
    if(sp==='cockatoo') {meal(g,choice.node);assert.notEqual(leadChoice(g)?.node,choice.node);}
    const next=leadChoice(g);assert.ok(next);
    g.pair.call(g.animal);const scout=g.pair.company.scout;
    assert.ok(scout.start(true,true));assert.equal(scout.node,next.node);
    for(let i=0;i<2600 && scout.phase==='out';i++) {g.t+=1/30;g.pair.update(1/30,g.animal);g.dyn.update(1/30);}
    assert.equal(scout.phase,'waiting');assert.equal(g.res.at(scout.actor),next.node);
    assert.ok(scout.recall());
  });
}

test('A newly opened gum keeps the unspent portion count after reload',()=>{
  const g=start('flyingfox'),a=routeFood(g,['blossom']),b=routeFood(g,['blossom'],[nodeKey(a)]);
  meal(g,a);meal(g,b);restDay(g);
  const key=ecosystem(g).flower.key,patch=find(g,key);
  assert.equal(patch.max,3);meal(g,patch);meal(g,patch);
  reload(g);assert.equal(find(g,key).uses,1);assert.equal(find(g,key).regrow,3);
  passHours(g,1);reload(g);assert.equal(find(g,key).uses,1);assert.equal(find(g,key).regrow,2);
});
test('Imported and future ecosystem data stay isolated, with no per-tick save loop',()=>{
  for(const sp of ['cockatoo','flyingfox']) {
    const g=start(sp);memory(g,true);const r=g.rec().wild;
    r.ecosystem={v:1,lawns:[null,{key:'lawn@1/2',thin:-23,quiet:900}],damage:[{},null],seed:{key:'fig@8/9',until:19},shade:{key:{},until:2}};
    assert.deepEqual(ecosystem(g),sp==='cockatoo'?{v:1,lawns:[]}:{v:1,damage:[]});
    r.ecosystem={v:2,unknown:true};
    passHours(g,3);assert.deepEqual(r.ecosystem,{v:2,unknown:true});
    delete r.ecosystem;ecosystem(g,true);
    let writes=0;g.persist=()=>writes++;
    const begin=performance.now();
    for(let i=0;i<54000;i++) {passHours(g,1/1800);watchHabitat(g,1/30);}
    console.log(sp,'54k habitat ticks',Math.round(performance.now()-begin),'ms, storage writes',writes);
    assert.equal(writes,0);
  }
});
test('100 seeds per animal · same season, same route, and no trips to depleted or closed places',()=>{
  const a=start('cockatoo'),b=start('flyingfox');
  const cached=fn=>{
    const values=new Map();
    return (x,z)=>{const key=x+'/'+z;if(!values.has(key))values.set(key,fn(x,z));return values.get(key);};
  };
  a.W.inPark=cached(a.W.inPark);a.env.overWater=cached(a.env.overWater);
  for(const g of [a,b]) {
    family(g).bonds.scout.push('landed');
    let leads=0,fallbacks=0,declined=0;
    for(let i=1;i<=100;i++) {
      a.res.place(i*7919,a.anchors());g.res.nodes=a.res.nodes;
      memory(g,true).hours=72*(i%4);
      g.eco.closed.clear();g.eco.threats=[];
      if(g===b) for(const n of seasonalFood(g))assert.ok(usableFood(g,n));
      const choice=leadChoice(g);
      assert.equal(nodeKey(leadChoice(g)?.node),nodeKey(choice?.node));
      if(!choice) {declined++;assert.ok(flightOptions(g).length);continue;}
      const n=choice.node;
      leads++;
      assert.ok(usableFood(g,n) && !disturbance(g,n) && n.uses>=2 && distance(g.animal.pos,n)<=245);
      if(g===a) assert.equal(choice.target.state,'ground');
      else assert.equal(choice.target.site.tree,n.tree);
      if(g===b)g.eco.closed.add(n.tree);
      else n.uses=0;
      const replacement=leadChoice(g)?.node;
      if(replacement) {fallbacks++;assert.ok(replacement!==n && usableFood(g,replacement));}
      else assert.ok(flightOptions(g).length);
    }
    console.log(g.animal.species.id,'seasonal choices',{leads,declined,fallbacks});
    assert.ok(leads>50);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {family,partners,carryFamily} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {temperament,updateSocial,requestSocial,stopSocial} from '../../through-wild-eyes-visual-overhaul/js/wild-temper.js';

function seated(id='cockatoo') {
  const animal=x=>({species:{id},pos:new Vector3(x,7,0),yaw:0,site:{tree:2},
    state:id==='cockatoo'?'perch':'hang'});
  const g={animal:animal(0),mode:'free',t:40,save:{life:{gen:1},settings:{}},rec(){return this.save;},
    env:{branches:{closed:new Set()}},eco:{threats:[],weather:{phase:'clear'}}};
  const c={profiles:partners(g),members:[{a:animal(-1.2)},{a:animal(1.5)}],scout:{phase:'with'}};
  const tick=dt=>{g.t+=dt;return updateSocial(g,c,dt);};
  return {g,c,tick,player:g.animal,scout:c.members[0].a,friend:c.members[1].a};
}

test('Both starting pairs have four distinct, stable flight and greeting preferences',()=>{
  const traits=[];
  for (const sp of ['cockatoo','flyingfox']) {
    const {g,c}=seated(sp);
    for (const p of c.profiles) {
      const t=temperament(g,p);
      assert.ok(t.description);
      assert.equal(t.confident,false);
      g.save=JSON.parse(JSON.stringify(g.save));
      assert.deepEqual(temperament(g,p),t);
      traits.push(t);
    }
    g.rec().life.ready=1;
    const child=partners(g)[1],childTrait=temperament(g,child);
    assert.notEqual(childTrait.name,temperament(g,c.profiles[1]).name);
    family(g).bonds.young.push('rescued');
    carryFamily(g);g.rec().life.gen++;
    assert.equal(temperament(g,partners(g)[1]).confident,true);
    carryFamily(g);g.rec().life.gen++;
    const parent=partners(g)[1];
    assert.equal(parent.name,child.name);
    assert.deepEqual(temperament(g,parent),childTrait);
  }
  assert.deepEqual(traits.map(t=>t.name),['Adventurous','Playful','Cautious','Shy']);
  for (const key of ['trail','wait','comfort']) assert.equal(new Set(traits.map(t=>t[key])).size,4);
});

for (const id of ['cockatoo','flyingfox']) {
  test(id+' · quiet time triggers paired poses without moving or awarding either animal',()=>{
    const {g,c,tick,player,scout,friend}=seated(id);
    const wait=temperament(g,c.profiles[1]).wait;
    const before=JSON.stringify(g.save),poses=[player,scout,friend].map(a=>a.pos.clone());
    assert.equal(tick(wait-.02),false);
    assert.ok(tick(.03));
    assert.equal(c.social.partner,friend);
    assert.equal(c.social.style,id==='cockatoo'?'play':'rest');
    assert.ok(tick(1.6));
    assert.equal(friend.socialCue.style,player.socialCue.style);
    assert.ok(!scout.socialCue);
    assert.equal(tick(4),false);
    assert.ok(!friend.socialCue && !player.socialCue);
    assert.equal(tick(5),false);
    assert.ok(requestSocial(g,c),'an intentional greeting skips the idle wait');
    assert.equal(c.social.style,id==='cockatoo'?'rest':'groom');
    assert.equal(requestSocial(g,c),false,'no duplicate gesture');
    stopSocial(c);
    assert.ok(!friend.socialCue && !player.socialCue && !c.social.partner);
    assert.deepEqual([player.pos,scout.pos,friend.pos],poses);
    assert.equal(JSON.stringify(g.save),before);
  });

  test(id+' · reunion waits for safety, greets across two nearby trees, then clears once',()=>{
    const {g,c,tick,player,friend,scout}=seated(id);
    c.reunionAt=g.t;c.rescue={};
    friend.site.tree=5;
    assert.equal(tick(.1),false);
    c.rescue=null;g.eco.weather.phase='storm';
    assert.equal(tick(.1),false);
    g.eco.weather.phase='clear';
    friend.pos.x=12.01;
    assert.equal(tick(.1),false);
    friend.pos.x=12;friend.call=.3;
    assert.equal(tick(.1),false);
    friend.call=0;c.scout.phase='return';
    assert.ok(tick(.1));
    assert.equal(player.socialCue.style,'reunion');
    assert.equal(friend.socialCue.style,'reunion');
    assert.ok(!scout.socialCue);
    assert.equal(tick(4.1),false);
    assert.equal(tick(.1),false);
    assert.ok(!player.socialCue && !friend.socialCue);
    assert.equal(requestSocial(g,c),false);
    c.scout.phase='with';
    assert.ok(requestSocial(g,c));
    assert.equal(c.social.partner,scout);
    assert.notEqual(c.social.style,'reunion');
  });
}

test('A remembered rescue lets Silk greet sooner and feel safe a little farther away',()=>{
  const {g,c,tick,friend,scout}=seated('flyingfox');
  const who=c.profiles[1],first=temperament(g,who);
  scout.state='fly';friend.pos.x=first.comfort+.4;
  assert.equal(requestSocial(g,c),false);
  const f=family(g);
  f.journal.push({gen:f.gen,event:'rescued',role:'friend'});
  const now=temperament(g,who);
  assert.equal(now.name,first.name);
  assert.ok(now.confident && now.wait<first.wait && now.trail<first.trail);
  assert.equal(temperament(g,c.profiles[0]).confident,false);
  assert.ok(tick(now.wait+.01));
  assert.equal(c.social.partner,friend);
});

test('Reduced motion keeps a quiet reply without the wing stretch',()=>{
  for (const reduced of [false,true]) {
    const {g,c,tick,player}=seated();
    g.save.settings.reduced=reduced;
    assert.ok(requestSocial(g,c));
    assert.ok(tick(1.6));
    assert.equal(player.socialCue.stretch>0,!reduced);
  }
});

test('Actions, danger, autoguidance, photo and pause interrupt both animals immediately',()=>{
  const changes=[
    ({player:a})=>a.state='approach',({friend:a})=>a.state='fly',({player:a})=>a.hop={},
    ({friend:a})=>a.feedT=1,({player:a})=>a.gift={},({player:a})=>a.call=1,
    ({g})=>g.photo=true,({g})=>g.paused=true,({g})=>g.autopilot={on:true},({g})=>g.mode='life',
    ({c})=>c.warning='heat',({c})=>c.trip={},({c})=>c.rescue={},({c})=>c.scout.phase='out',
    ({g})=>g.eco.threats.push({kind:'crew',x:1,z:0,r:10}),({g})=>g.env.branches.closed.add(2)
  ];
  for (const change of changes) {
    const pair=seated(),{g,c,player,friend,tick}=pair;
    assert.ok(requestSocial(g,c));
    change(pair);
    assert.equal(tick(.05),false,change.toString());
    assert.ok(!player.socialCue && !friend.socialCue && !c.social.style);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './wild-pair.mjs';
import { Neighbours } from '../../through-wild-eyes-visual-overhaul/js/wild-neighbours.js';
import { Encounters, journal } from '../../through-wild-eyes-visual-overhaul/js/wild-encounters.js';
import { nodeKey } from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';

function forest(sp){
  const g=setup(sp);
  g.placeAtStart(g.animal);
  const n=g.neighbours=new Neighbours(g),x=g.encounters=new Encounters(g);
  const tick=(seconds,until=()=>false)=>{
    for(let i=0;i<seconds*30 && !until();i++) {
      g.t+=1/30;n.update(1/30);x.update(1/30);g.dyn.update(1/30);
    }
  };
  tick(.2);
  return {g,n,x,tick};
}

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · answer a live separation, wait for a real return, then welcome a visitor',()=>{
    const {g,n,x,tick}=forest(sp),p=g.animal.pos.clone(),life=JSON.stringify(g.rec().life);
    assert.ok(x.join('listen'));
    tick(18,()=>x.active?.kind!=='listen');
    assert.equal(x.active?.kind,'lost');
    assert.equal(g.dyn.cur.encounter,true);
    assert.equal(x.label(),'Answer');
    const gap=n.adult.pos.distanceTo(n.young.pos);
    assert.ok(gap>9);
    g.call();
    assert.equal(n.adult.pos.distanceTo(n.young.pos),gap);
    assert.deepEqual(journal(g),[]);
    tick(70,()=>!x.active);
    assert.deepEqual(journal(g),['found']);
    assert.ok(n.friendly && n.mem.helped);
    assert.equal(n.adult.site.id,n.home[0].id);
    assert.equal(n.young.site.id,n.home[1].id);
    assert.ok(x.join('visit'));
    const site=x.active.stop.site;
    assert.notEqual(site.id,g.animal.site.id);
    g.call();
    assert.ok(x.active);
    tick(80,()=>x.active?.stage==='landed');
    assert.equal(n.young.site?.id,site.id);
    g.call();g.call();
    assert.equal(x.active,null);
    assert.deepEqual(journal(g),['visit','found']);
    assert.ok(!g.pair.members);
    assert.ok(g.animal.pos.equals(p));
    assert.equal(JSON.stringify(g.rec().life),life);
    assert.equal(n.phase,'visit');
    tick(6);
    assert.notEqual(n.phase,'visit');
    assert.ok(!x.choices().includes('visit'));
    assert.deepEqual(JSON.parse(JSON.stringify(g.rec().wild.encounters)),{v:1,recent:['visit','found']});
  });
  test(sp+' · a single yielded portion supports a home delivery and a rest on watch',()=>{
    const {g,n,x,tick}=forest(sp);
    tick(20,()=>n.phase==='out' && n.timer>3);
    const node=n.node,stock=node.uses,meals=g.rec().stats.feeds;
    assert.ok(x.join('food'));
    tick(90,()=>n.adult.state===n.food?.[0].state && g.res.at(n.adult)===node);
    assert.equal(g.res.at(n.adult),node);
    assert.equal(g.dyn.target(),node);
    assert.equal(node.uses,stock);
    const home=g.animal.site;
    g.animal.pos.copy(n.adult.pos);g.animal.pos.x+=2;
    g.call();g.call();
    assert.deepEqual(journal(g),['yielded']);
    assert.equal(node.uses,stock-1);
    assert.equal(g.rec().stats.feeds,meals);
    g.animal.placeOnSite(home);
    tick(100,()=>n.phase==='share');
    assert.equal(n.mem.meals,1);
    assert.ok(x.join('wing'));
    g.call();
    tick(3);
    assert.equal(x.active.stage,'watch');
    g.animal.act('takeoff');
    tick(.5);
    assert.equal(x.active.time,0);
    g.animal.placeOnSite(home);g.call();
    tick(6.3);
    assert.deepEqual(journal(g),['guarded','yielded']);
    assert.equal(node.uses,stock-1);
  });
  test(sp+' · sharing and the last bite produce different memories',()=>{
    const {g,n,x,tick}=forest(sp);
    for(const count of [3,1]){
      tick(90,()=>n.phase==='feed');
      assert.equal(n.phase,'feed');
      const node=n.node;
      node.uses=count;
      assert.ok(x.join('food'));
      g.res.consume(node);
      x.fed(node);
      x.fed(node);
      assert.equal(node.uses,count-1);
      if(count>1){
        assert.deepEqual(journal(g),['shared']);
        assert.equal(n.mem.rival,null);
        tick(95);
      } else {
        assert.deepEqual(journal(g),['last','shared']);
        assert.equal(n.mem.rival,nodeKey(node));
        assert.equal(n.friendly,false);
      }
    }
  });
  test(sp+' · storms, occupied activities, skip, timeouts and stale food give control back',()=>{
    const {g,n,x,tick}=forest(sp);
    g.save.settings.suggestions=false;
    const r=g.rec().wild;
    r.guided=true;
    assert.equal(x.join('listen'),false);
    r.guided=false;
    g.growth={visible:true};
    assert.equal(x.join('listen'),false);
    g.growth=null;
    n.watchLeft=5;
    assert.equal(x.join('listen'),false);
    n.watchLeft=0;
    tick(12,()=>n.phase==='out' && n.timer>3);
    assert.equal(x.active,null);
    assert.equal(x.label(),null);
    const node=n.node,stock=node.uses;
    assert.ok(x.join('food'));
    g.dyn.skip();
    assert.equal(x.active,null);
    assert.equal(g.dyn.target(),null);
    assert.equal(node.uses,stock);
    assert.ok(x.join('listen'));
    g.eco.weather.phase='building';
    tick(.2);
    assert.equal(x.active,null);
    g.eco.weather.phase='clear';
    tick(90,()=>n.phase==='out' && n.timer>3);
    assert.ok(x.join('food'));
    n.node.dormant=true;
    tick(1);
    assert.equal(x.active,null);
    assert.deepEqual(journal(g),[]);
    assert.ok(!g.dyn.cur?.encounter);
    x.cooldown={lost:300,wing:300,food:300,visit:300};
    assert.ok(x.join('listen'));
    tick(96);
    assert.equal(x.active,null);
    assert.equal(r.encounters,undefined);
  });
}

test('encounter memories are bounded, species-local and tolerate unexpected saves',()=>{
  const {g,n,x,tick}=forest('cockatoo'),r=g.rec().wild;
  r.encounters={v:1,recent:['found','last',null,{},'guarded','visit','shared','visit']};
  assert.deepEqual(journal(g),['found','last','guarded','visit']);
  r.encounters={v:9,future:true};
  assert.deepEqual(journal(g),[]);
  tick(10,()=>n.phase==='out' && n.timer>2);
  assert.ok(x.join('lost'));
  g.call();tick(60,()=>!x.active);
  assert.equal(n.mem.helped,true);
  assert.deepEqual(r.encounters,{v:9,future:true});
  const other={mode:'free',animal:{species:{id:'duck'}},rec:()=>({})};
  other.neighbours=new Neighbours(other);
  const ex=new Encounters(other);
  assert.equal(ex.join('listen'),false);
  assert.equal(other.rec().wild?.encounters,undefined);
});

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · Survival suggestions stay optional and thirst interrupts an accepted call',()=>{
    const {g,n,x,tick}=forest(sp);
    g.mode='survival';g.needs.set('normal');
    const marks=[];
    g.hud.showMarks=(p)=>{g.hud.markPts=p;marks.push(p.length);};
    tick(9);
    assert.equal(x.active,null);
    assert.ok(g.events.some(t=>String(t).includes('Nearby encounters')));
    assert.ok(x.join('lost'));
    assert.deepEqual(marks,[1]);
    g.paused=true;
    const timer=x.active.age;
    tick(1);
    assert.equal(x.active.age,timer);
    g.paused=false;
    g.needs.v.water=26;
    tick(1.2);
    assert.equal(x.active,null);
    assert.deepEqual(marks,[1,0]);
    assert.equal(g.dyn.cur?.id,'water');
    assert.deepEqual(journal(g),[]);
    assert.equal(n.mem.helped,false);
  });
  test(sp+' · yielding the final portion still delivers food and keeps older journal entries bounded',()=>{
    const {g,n,x,tick}=forest(sp);
    g.rec().wild.encounters={v:1,recent:['shared','visit','last','guarded','shared','found']};
    tick(100,()=>n.phase==='feed');
    const node=n.node,home=g.animal.site;
    node.uses=1;
    assert.ok(x.join('food'));
    g.animal.pos.copy(n.adult.pos);g.animal.pos.x+=2;
    g.call();g.call();
    assert.equal(node.uses,0);
    assert.deepEqual(journal(g),['yielded','shared','visit','last','guarded','shared']);
    g.animal.placeOnSite(home);
    tick(100,()=>n.phase==='share');
    assert.equal(n.mem.meals,1);
    assert.equal(n.mem.rival,null);
  });
}

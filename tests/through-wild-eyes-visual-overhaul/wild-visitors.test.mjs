import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {WildVisitors} from '../../through-wild-eyes-visual-overhaul/js/wild-visitors.js';

const visitors={cockatoo:['Sunny','Pip','Lemon'],flyingfox:['Ember','Fig','Amber']};
const other=sp=>sp==='cockatoo'?'flyingfox':'cockatoo';
const record=(sp,p,state,tree=null)=>({sp,x:p.x,y:p.y,z:p.z,tree,state,names:visitors[sp]});
function scenario(sp) {
  const g=setup(other(sp)),v=new WildVisitors(g);
  const advance=(seconds,until=()=>false)=>{
    for(let i=0;i<30*seconds && !until();i++) {g.t+=1/30;v.update(1/30);}
  };
  g.placeAtStart(g.animal);
  // The ambient flock's random starting perches must not pre-occupy a
  // chosen grip. The landing test reserves one explicitly during play.
  for(const bird of g.flock.birds)bird.parked=true;
  // Select a real tree with space for all three generations near the player.
  const contact=sp==='cockatoo'?'top':'bottom';
  const p=g.animal.pos;
  const tree=g.branches.treesNear(p.x,p.z,45).filter(t=>t!==g.animal.site.tree).find(t=>{
    const sites=g.branches.siblings({tree:t,id:-1});
    return sites.filter(s=>s.height>4 && s.r>.018).length>=5;
  });
  const site=g.branches.siblings({tree,id:-1}).find(s=>s.height>4 && s.r>.018);
  const saved=record(sp,site[contact],sp==='cockatoo'?'perch':'hang',tree);
  return {g,v,advance,saved,site,contact};
}

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · the previous player and two descendants answer on separate real grips',()=>{
    const {g,v,advance,saved,site,contact}=scenario(sp);
    // Current park saves only store a centimetre-precision location.
    delete saved.tree;
    for(const k of ['x','y','z'])saved[k]=Math.round(saved[k]*100)/100;
    const save=JSON.stringify(g.save),source=JSON.stringify(saved),player=g.animal.pos.clone();
    const stock=g.res.nodes.map(n=>n.uses);
    v.reset(saved);
    advance(.3);
    const rows=v.nearby();
    assert.equal(rows.length,3);
    assert.equal(rows[0].actor.site.id,site.id);
    assert.deepEqual(rows.map(r=>r.name),visitors[sp]);
    assert.equal(new Set(rows.map(r=>r.actor.site.id)).size,3);
    for(const r of rows) {
      assert.equal(r.sp,sp);
      assert.equal(r.actor.state,saved.state);
      assert.equal(r.actor.site.tree,site.tree);
      assert.ok(r.pos.equals(r.actor.site[contact]));
      assert.equal(r.actor.model.root.parent,g.scene);
      assert.equal(r.actor.model.root.visible,true);
      assert.ok(r.actor.model.root.position.distanceTo(r.pos)<.01);
      assert.ok(rows.every(o=>o===r || o.pos.distanceTo(r.pos)>=.7));
    }
    assert.ok(rows[2].actor.sizeK<rows[1].actor.sizeK && rows[1].actor.sizeK<rows[0].actor.sizeK);
    assert.ok(v.call().includes(saved.names[0]));
    assert.equal(rows[0].actor.call,1);
    assert.equal(rows[1].actor.call,0);
    advance(.5);
    assert.ok(rows[1].actor.call>0 && !rows[2].actor.call);
    advance(.4);
    assert.ok(rows.every(r=>r.actor.call>0));
    advance(6,()=>rows[0].actor.socialCue?.groom>.5);
    assert.ok(rows[0].actor.socialCue?.groom>.5);
    assert.ok(player.equals(g.animal.pos));
    assert.deepEqual(g.res.nodes.map(n=>n.uses),stock);
    assert.equal(JSON.stringify(g.save),save);
    assert.equal(JSON.stringify(saved),source);
    v.reset(null);
    assert.ok(rows.every(r=>!r.actor.model.root.parent));
    assert.equal(v.target(),null);
    assert.equal(v.nearby().length,0);
  });
  test(sp+' · dormant at a distance, reused on return, and silent in unrelated modes',()=>{
    const {g,v,advance,saved,site,contact}=scenario(sp),start=g.animal.pos.clone();
    v.reset(saved);
    g.animal.pos.x+=400;
    advance(.5);
    assert.ok(v.target().equals(site[contact]));
    assert.equal(v.pool.size,0);
    assert.equal(v.nearby().length,0);
    assert.equal(v.call(),null);
    g.animal.pos.copy(start);
    advance(.5);
    const previous=v.nearby();
    assert.equal(previous.length,3);
    g.animal.pos.copy(v.target()).x+=90;
    advance(.25);
    assert.equal(v.call(),null);
    g.animal.pos.x+=140;
    advance(.5);
    assert.ok(previous.every(r=>r.actor.model.root.parent===null));
    g.animal.pos.copy(start);
    g.mode='survival';
    advance(.3);
    assert.ok(v.nearby().every((r,i)=>r.actor===previous[i].actor));
    v.reset({...saved,names:saved.names.slice(0,1)});
    advance(.2);
    assert.equal(v.nearby().length,1);
    assert.equal(v.nearby()[0].actor,previous[0].actor);
    assert.ok(!previous[1].actor.model.root.parent && !previous[2].actor.model.root.parent);
    g.mode='story';
    advance(.3);
    assert.equal(v.call(),null);
    assert.ok(!previous[0].actor.model.root.parent);
    g.mode='free';
    for(const input of [null,{...saved,x:1e20},{...saved,z:NaN},{...saved,sp:other(sp)},{...saved,names:[]}]){
      v.reset(input);advance(.1);assert.equal(v.target(),null);assert.equal(v.nearby().length,0);
    }
  });
  test(sp+' · when tree work begins, visitors fly to open branches using the shared flight motor',()=>{
    const {g,v,advance,saved}=scenario(sp);
    v.reset(saved);advance(.1);
    const rows=v.nearby(),start=rows[0].pos.clone();
    g.eco.closed.add(saved.tree);
    advance(.4);
    assert.ok(rows.every(r=>r.stop.site.tree!==saved.tree));
    assert.ok(['fly','approach'].includes(rows[0].actor.state));
    assert.ok(rows[0].pos.distanceTo(start)<7);
    const settled=()=>rows.every(r=>r.actor.site?.id===r.stop.site.id);
    advance(75,settled);
    assert.ok(settled());
  });
}

test('A cockatoo family pecks together without consuming portions and takes flight when a dog arrives',()=>{
  const {g,v,advance}=scenario('cockatoo');
  const lawn=g.res.nodes.find(n=>n.kind==='lawn'&&n.uses>0 && !g.branches.treesNear(n.x,n.z,2).length);
  const portions=lawn.uses;
  g.animal.placeOnSite(g.branches.nearest(g.animal.pos.clone().set(lawn.x,lawn.y+8,lawn.z),0,90,'bottom'));
  v.reset(record('cockatoo',lawn,'ground'));
  advance(1.6);
  const rows=v.nearby();
  assert.equal(rows.length,3);
  assert.ok(rows.every(r=>r.actor.state==='ground'&&g.res.at(r.actor)===lawn));
  assert.ok(rows[0].actor.feedT>0);
  assert.equal(lawn.uses,portions);
  g.eco.threats.push({kind:'dog',x:lawn.x,z:lawn.z,r:12});
  advance(.6);
  assert.ok(rows.every(r=>r.stop.site && r.actor.state!=='ground'));
  assert.equal(lawn.uses,portions);
});

for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · a departing player settles, makes room for an approaching player and never replays the launch',()=>{
    const {g,v,advance,saved,site}=scenario(sp);
    const p=site.top.clone();
    for(let i=0;i<24;i++) {
      p.x=saved.x+7*Math.cos(i);
      p.z=saved.z+7*Math.sin(i);
      p.y=saved.y+3;
      if(!g.branches.treesNear(p.x,p.z,1.3).length && p.y>g.env.floor(p.x,p.z)+3)break;
    }
    const before=g.animal.pos.clone();
    v.reset({...record(sp,p,'fly',saved.tree),names:saved.names.slice(0,1)});
    advance(.1);
    const row=v.nearby()[0];
    assert.ok(['approach','fly'].includes(row.actor.state));
    assert.ok(row.pos.distanceTo(p)<3);
    advance(30,()=>row.actor.site!=null);
    assert.equal(row.actor.state,saved.state);
    const here=row.actor.site;
    g.animal.state='approach';
    g.animal.approachTarget={site:here,pos:here[g.animal.contact]};
    advance(.5);
    assert.notEqual(row.stop.site.id,here.id);
    assert.ok(row.stop.pos.distanceTo(g.animal.approachTarget.pos)>.69);
    advance(35,()=>row.actor.site?.id===row.stop.site.id);
    assert.equal(row.actor.site.id,row.stop.site.id);
    g.animal.pos.x+=400;
    advance(.5);
    assert.equal(v.nearby().length,0);
    g.animal.pos.copy(before);
    advance(.5);
    assert.equal(v.nearby()[0].actor.state,saved.state);
    assert.equal(v.nearby()[0].actor.site.id,row.stop.site.id);
  });
}

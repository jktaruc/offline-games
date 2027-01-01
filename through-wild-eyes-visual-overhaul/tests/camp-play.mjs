import test from 'node:test';
import { strict as assert } from 'node:assert';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { CAMP, Camp } from '../js/ambient.js';
import { FoxLife } from '../js/fox-life.js';

function colony(preset,seed=1234) {
  const g=fixture('flyingfox',preset);
  g.presetName=preset;
  g.clock.h=g.clock.sunset+.21;
  g.animal.pos.set(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
  g.camp=new Camp(g.env,g.scene,preset==='low'?160:700);
  g.res.place(seed,g.anchors());
  g.foxLife=new FoxLife(g);
  g.foxLife.update(.03);
  const p=g.foxLife.play;
  assert.ok(p.site && p.root.visible);
  assert.ok(g.foxLife.nest);
  assert.equal(p.focus.subject,p.root);
  assert.notEqual(p.site.id,g.foxLife.nest.site.id);
  assert.equal(p.t,0,'distant, unobserved encounters do not advance');
  g.lens={shot:p.focus};
  return g;
}

for(const preset of ['low','high']) {
  test(`Young foxes keep both grips, exchange attention and reach the fruit on ${preset}`,()=>{
    const g=colony(preset);
    const p=g.foxLife.play;
    const start=p.rigs.map(r=>r.root.position.clone());
    const before=JSON.stringify(g.save);
    const phases=new Set();
    let closest=Infinity;
    for(let i=0;i<355;i++) {
      p.update(.05,true);
      phases.add(p.phase);
      if(p.phase==='touch') {
        const nose=p.rigs[0].head.localToWorld(new Vector3(0,-.021,-.071));
        const fig=p.twig.localToWorld(new Vector3(-.086,-.263,.052));
        closest=Math.min(closest,nose.distanceTo(fig));
      }
      if(p.t>1.8 && p.t<2.2)assert.ok(p.effort>.5);
      for(let j=0;j<2;j++)assert.ok(start[j].equals(p.rigs[j].root.position));
    }
    for(const phase of ['practice','join','reach','care','return','touch','quiet'])assert.ok(phases.has(phase),phase);
    assert.ok(closest<.025,`snout distance ${closest}`);
    assert.equal(JSON.stringify(g.save),before);
    g.mode='tour';
    g.foxLife.update(.03);
    assert.equal(p.root.parent,null);
  });
  test(`Fern initiates familiar play, backs off after a tussle and shelters on ${preset}`,()=>{
    const g=colony(preset,48001);
    const p=g.foxLife.play,ended=[];
    const pair={turn:1,familiar:true,wary:false,finish(outcome) {
      ended.push(outcome);
      this.wary=outcome==='squabble';
      this.turn++;
    }};
    g.playmates={foxes:pair};
    p.begin();
    assert.ok(p.bout.fernFirst);
    for(const outcome of ['share','squabble','explore']) {
      p.t=17.73;
      p.update(.05,true);
      assert.equal(ended.at(-1),outcome);
      assert.equal(p.bout.wary,outcome==='squabble');
    }
    p.t=17.73;
    pair.cautious=true;
    for(let i=0;i<14;i++)p.update(.05,true);
    assert.equal(p.phase,'shelter');
    assert.equal(p.t,0);
    assert.equal(ended.length,3);
    pair.cautious=false;
    g.rig={reduced:true};
    for(let i=0;i<26;i++)p.update(.05,true);
    assert.ok(p.t>0);
    assert.equal(Math.abs(p.twig.rotation.z),0);
    g.env.branches.closed.add(p.site.tree);
    p.update(.03,true);
    assert.equal(p.root.parent,null);
  });
}

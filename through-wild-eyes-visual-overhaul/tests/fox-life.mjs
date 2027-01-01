import { strict as assert } from 'node:assert';
import test from 'node:test';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { CAMP } from '../js/ambient.js';
import { RiverLight } from '../js/river-light.js';
import { FoxLife } from '../js/fox-life.js';

for (const preset of ['low','high']) {
  test(`A nursing pair hangs at the camp on ${preset} and shelters from disturbance`,()=>{
    const g=fixture('flyingfox',preset);
    g.presetName=preset;
    const start=new Vector3(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
    const branch=g.camp.sites.filter(s=>s.height>6 && s.r>.025)
      .sort((a,b)=>a.top.distanceToSquared(start)-b.top.distanceToSquared(start))[0];
    g.animal.placeOnSite(branch);
    const before=JSON.stringify(g.save);
    const life=new FoxLife(g);
    life.update(.03);
    const {site,root}=life.nest;
    assert.equal(root.parent,g.scene);
    assert.equal(life.focus.subject,root);
    assert.notEqual(site.id,branch.id);
    assert.ok(root.position.distanceTo(site.bottom)<.08);
    assert.ok(root.position.distanceTo(g.animal.pos)<2);
    g.eco.threatNear=()=>true;
    for(let i=0;i<15;i++)life.update(.05);
    assert.ok(life.alert>.9);
    assert.equal(life.focus.label,'Sheltering a pup');
    g.eco.threatNear=()=>false;
    for(let i=0;i<50;i++)life.update(.05);
    assert.ok(life.alert<.05);
    assert.equal(life.focus.subject,root);
    g.mode='tour';
    life.update(.01);
    assert.equal(life.focus,null);
    assert.equal(root.parent,null);
    assert.equal(life.river.root.parent,null);
    assert.equal(JSON.stringify(g.save),before);
  });

  test(`A flying-fox dips and returns to lick its wet coat on ${preset}`,()=>{
    const g=fixture('flyingfox',preset);
    g.presetName=preset;
    g.clock.h=g.clock.sunset+.25;
    let rings=0;
    g.fx={ring(){rings++;}};
    const life=new FoxLife(g);
    g.foxLife=life;
    const mirror=new RiverLight(g);
    const [x,z]=preset==='low'?[400,-468]:[355,140];
    g.animal.pos.set(x,9,z);
    g.camera={position:new Vector3(x,g.env.waterLevel+1,z+4)};
    g.eco.weather.phase='storm';
    for(let i=0;i<40;i++)life.update(.05);
    const {film,span,perch}=life.river;
    assert.equal(life.river.time,-span);
    g.eco.weather.phase='clear';
    const position=new Vector3(),last=perch.point.clone();
    let contact=false,lick=false;
    for(let i=0;i<320;i++){
      g.t+=.05;
      life.update(.05);
      film.bat.root.getWorldPosition(position);
      mirror.update();
      assert.equal(life.focus.subject,film.bat.root);
      assert.ok(position.distanceTo(last)<.62);
      last.copy(position);
      if(position.y<g.env.waterLevel+.049){
        assert.ok(g.env.overWater(position.x,position.z));
        assert.ok(film.wake.visible && film.drops.visible && film.drops.count>0);
        assert.equal(life.reflection,film.bat.root);
        assert.ok(mirror.image.visible);
        assert.equal(mirror.parts.filter(p=>p.name==='patagium').length,2);
        assert.ok(mirror.parts.length<=4);
        mirror.parts.forEach((p,i)=>{
          assert.equal(mirror.image.children[i].geometry,p.geometry);
          assert.ok(mirror.image.children[i].matrix.equals(p.matrixWorld));
        });
        contact=true;
      }
      if(life.river.time>span+2) {
        assert.ok(life.river.wet);
        assert.ok(position.distanceTo(perch.point)<.001);
        assert.equal(life.focus.label,'Licking wet fur');
        assert.equal(life.reflection,null);
        assert.ok(!mirror.image.visible);
        lick=true;
        break;
      }
    }
    assert.ok(contact && lick);
    assert.equal(rings,2);
    life.clear();
    g.animal.pos.y=g.env.waterLevel+1;
    for(let i=0;i<150;i++)life.update(.05);
    assert.equal(life.river.wet,false);
    assert.equal(rings,2);
  });
}

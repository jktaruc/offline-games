import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {Autopilot} from '../../through-wild-eyes-visual-overhaul/js/autopilot.js';
import {CameraRig} from '../../through-wild-eyes-visual-overhaul/js/camera.js';
import {DayTour} from '../../through-wild-eyes-visual-overhaul/js/tour.js';
import {PerspectiveCamera} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const dt=1/30;
function start(sp) {
  const g=setup(sp),a=g.animal;
  g.mode='tour';
  g.env.center={x:130,z:80};g.env.radius=1100;
  g.camera=new PerspectiveCamera(60,390/844,.05,2000);
  g.rig=new CameraRig(g.camera,g.env);
  g.rig.zoom=1.4;
  g.rig.pitch=.42;
  g.autopilot=new Autopilot(g);
  g.persist=()=>{};
  // Supply only the controls consumed by the tour. Browser checks exercise
  // the real menu, loader, summary and the rest of the scene.
  document.createElement=()=>({textContent:'',remove(){}});
  document.addEventListener=document.removeEventListener=()=>{};
  document.querySelectorAll=()=>[];
  for(const id of ['tNotes','tCaption','sumBody'])Object.assign(document.getElementById(id),{
    setAttribute(){},toggleAttribute(){},removeAttribute(){},prepend(){},appendChild(){},
    firstChild:{},lastChild:{}
  });
  globalThis.RoninMobileInput={active:{release(){}}};
  g.tour=new DayTour(g);
  g.onAction=id=>{if(id==='primary-down')a.act('takeoff');};
  g.setAutopilot(true);
  return g;
}
function step(g,seconds) {
  const t=g.tour,a=g.animal;
  const I={x:0,y:0,zoom:1,lookX:0,lookY:0,flap:false};
  for(let i=0;i<Math.round(seconds/dt);i++) {
    I.x=I.y=0;I.flap=false;
    g.clock.tick(dt);g.autoDrive(I,dt);
    a.update(dt,I,{assist:true});a.animate(dt,false);
    t.tick(dt);g.rig.update(dt,a,I);t.record();
  }
}
for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · six-minute tour opens on three real grips and follows the group into flight',()=>{
    const g=start(sp),t=g.tour;
    assert.equal(t.duration,360);
    assert.equal(t.facts.day.length,12);
    assert.equal(new Set(t.facts.titles).size,12);
    const group=t.flock.members.map(m=>m.a);
    step(g,1);
    assert.equal(new Set([g.animal,...group].map(a=>a.site.id)).size,3);
    assert.ok(group.every(a=>a.site.tree===g.animal.site.tree && a.model.root.parent===g.scene));
    assert.ok(t.flock.display);
    assert.ok(g.animal.socialCue.nod>.8);
    assert.ok(group.some(a=>a.socialCue?.style==='play'));
    assert.match(t.group,/ · 3$/);
    assert.equal(t.note, t.film.day[0][0]);
    const opening=g.animal.pos.clone();
    step(g,.7);
    assert.ok(group.some(a=>a.socialCue?.nod>.8));
    step(g,14.3);
    assert.ok(g.animal.pos.distanceTo(opening)>10);
    assert.equal(g.animal.state,'fly');
    assert.ok(group.every(a=>a.state==='fly' && a.pos.distanceTo(g.animal.pos)<5));
    assert.equal(t.group,'Flying together · 3');
    assert.equal(t.note,t.film.day[0][2](g));
    assert.equal(document.getElementById('tNote').textContent, t.note);
    assert.ok(t.ready);
    const roots=group.map(a=>a.model.root.position.clone()),elapsed=t.time;
    t.beginReplay();
    assert.ok(t.replay);
    assert.notEqual(t.displayed,t.note);
    assert.ok(group.every((a,i)=>a.model.root.position.distanceTo(roots[i])>8));
    t.live();
    assert.ok(group.every((a,i)=>a.model.root.position.equals(roots[i])));
    assert.equal(t.time,elapsed);
    assert.equal(t.displayed,t.note);
    g.setAutopilot(false);
    assert.ok(group.every(a=>!a.model.root.parent && !a.socialCue));
    assert.equal(g.rig.tourFrame,null);
    assert.equal(t.track.frames.length,0);
    t.tick(1);
    assert.equal(t.time,elapsed);
    g.setAutopilot(true);
    assert.ok(group.every(a=>a.model.root.parent===g.scene));
    t.time=300;step(g,54);
    assert.equal(t.chapter,11);
    assert.equal(g.animal.site?.id,t.home.id);
    assert.ok(group.every(a=>a.site?.tree===t.home.tree));
    assert.match(t.group,/ · 3$/);
    t.time=359.9;t.tick(.11);
    assert.ok(t.ended);
    assert.ok(!g.autopilot.on);
    t.dispose();
    assert.equal(g.rig.zoom,1.4);
    assert.equal(g.rig.pitch,.42);
    assert.equal(g.rig.mode,'third');
    assert.ok(!g.pair.members);
  });
}

for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · close-ups move on film time, rewind and return the exact camera and cast',()=>{
    const g=start(sp), t=g.tour, shots=t.scenes, cam=g.camera;
    const capture=()=>[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov,
      ...shots.actors.map(m=>m.root.visible),...g.animal.pos.toArray(),g.animal.state,g.clock.h];
    const sample=()=>{
      const before=capture();
      const view=shots.begin();
      assert.ok(view,'missing insert at '+t.time);
      assert.equal(view.stage.root.parent,g.scene);
      assert.ok(view.actors.every(m=>!m.root.visible));
      if (view.kind==='pup') {
        // At the original centre of camp, the Low foliage obscured the
        // entire frame. Keep this close camera in a gap in the canopy.
        const {x,z}=view.stage.root.position;
        assert.equal(g.env.branches.treesNear(x,z,12).length,0);
        assert.ok(view.stage.root.getObjectByName('Flying-fox pup').visible);
      }
      if (view.kind==='skim') {
        const water=view.stage.root.getObjectByName('Belly dip wake');
        assert.ok(water.visible && Math.abs(water.material.uniforms.flight.value)<1e-6);
        assert.ok(view.stage.root.getObjectByName('River spray').count>0);
      }
      const pose=[];
      view.stage.root.updateMatrixWorld(true);
      view.stage.root.traverseVisible(o=>pose.push(...o.matrixWorld.elements));
      assert.ok(pose.length>16 && pose.every(Number.isFinite));
      assert.ok(cam.position.toArray().every(Number.isFinite));
      const result={kind:view.kind,pose,eye:cam.position.toArray()};
      view.end();
      assert.deepEqual(capture(),before);
      return result;
    };
    const part=sp==='cockatoo'?6:4;
    t.seek(part);
    assert.equal(t.time,part*30);
    assert.equal(t.chapter,part);
    assert.equal(t.displayed,t.film.day[part][0]);
    assert.ok(!t.ready);
    t.time+=12;
    t.tick(0);
    t.record();
    const first=sample();
    assert.equal(first.kind,sp==='cockatoo'?'preen':'skim');
    t.time+=10;
    t.tick(0);
    t.record();
    const second=sample();
    assert.notDeepEqual(second.pose,first.pose);
    assert.equal(second.kind,sp==='cockatoo'?'preen':'lick');
    t.beginReplay();
    assert.equal(t.displayed,t.film.day[part][1]);
    assert.deepEqual(sample(),first);
    t.live();
    assert.deepEqual(sample(),second);
    t.seek(9);
    assert.equal(t.track.frames.length,1);
    assert.equal(sample().kind,sp==='cockatoo'?'nest':'pup');
    g.rig.set('third');
    assert.equal(shots.begin(),undefined);
    g.setAutopilot(false);
    assert.equal(shots.begin(),undefined);
    t.dispose();
    assert.equal(shots.sets.size,0);
    assert.equal(document.getElementById('tScenes').onchange,null);
  });
}

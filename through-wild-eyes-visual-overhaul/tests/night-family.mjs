import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { CAMP, Camp } from '../js/ambient.js';
import { CameraRig } from '../js/camera.js';
import { Dusk } from '../js/dusk.js';
import { portrait } from '../js/portrait.js';
import { NightFamily } from '../js/night-family.js';

const V=T.Vector3;
const input={lookX:0,lookY:0,x:0,y:0,flap:false,zoom:1};
const dt=1/30;

function camp(preset) {
  const g=fixture('flyingfox',preset);
  const a=g.animal;
  g.presetName=preset;
  g.camp=new Camp(g.env,g.scene,preset==='high'?700:160);
  g.camera=new T.PerspectiveCamera(60,1.75,.018,800);
  g.rig=new CameraRig(g.camera,g.env);
  g.hud.tipClose=()=>{};
  const start=new V(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
  g.placeAtStart=a=>a.placeOnSite(g.camp.sites.filter(s=>s.height>6 && s.r>.025)
    .sort((s,t)=>s.top.distanceTo(start)-t.top.distanceTo(start))[0]);
  a.model=portrait(g.scene,a.species);
  const dusk=new Dusk(g);
  a.setMods(g.stageMods);
  return {g,a,dusk};
}

function assertGrip(f) {
  const {contact,site}=f.grip;
  assert.ok(f.source.distanceTo(site.bottom)<.55);
  for(const x of [-contact.width,contact.width]) {
    const pad=contact.pad(x);
    assert.ok(pad && Number.isFinite(contact.trace(x,pad.depth)));
  }
  assert.ok(f.mother.captureClaws()?.every(Number.isFinite));
}

// Is the profile looking at its partner? The bat faces local -Z before
// inversion. Test in world space, including rotation about the branch.
function gaze(model,point) {
  model.root.updateMatrixWorld(true);
  const dir=new V(0,0,-1).transformDirection(model.head.matrixWorld);
  return dir.dot(point.clone().sub(model.root.position).normalize());
}

for(const quality of ['low','high']) {
  test(quality+' • the two story animals share measured bark, exchange gestures and free the roost',()=>{
    const {g,a,dusk}=camp(quality), {detail,roost,N}=g.camp;
    const scale=a.model.head.scale.clone(), saved=JSON.stringify(g.save);
    const f=new NightFamily(g,dusk), start=f.source.clone();
    detail.update(a.pos,N,0);
    assert.equal(a.familyView,f.source);
    assert.ok(a.nightPair && f.paired);
    assert.ok(f.source.distanceTo(a.pos)>.215);
    assert.ok(f.source.distanceTo(a.pos)<.49);
    assertGrip(f);
    for(const mesh of [roost,detail.near]) {
      for(let i=0;i<mesh.count;i++) {
        const p=new V().fromArray(mesh.instanceMatrix.array,i*16+12);
        assert.ok(p.distanceTo(a.pos)>.34 && p.distanceTo(f.source)>.34);
      }
    }
    // captureBend stores the base animation. Inspect the final deformed
    // frame actually submitted to each painted rig, including the call.
    const frames=new Map();
    for(const m of [f.mother,a.model]) {
      const draw=m.showBend;
      m.showBend=(state,claws)=>{ frames.set(m,state); draw(state,claws); };
    }
    for(let i=0;i<64;i++){
      a.animate(dt,false);
      f.update(dt,'leave',Math.max(0,2-i*dt));
      g.rig.update(dt,a,input);
      assert.ok(start.equals(f.source),'stationary claws');
      if(i===17) {
        assert.ok(gaze(f.mother,a.pos)>.27);
        assert.ok(frames.get(f.mother)[10]>1.5);
        assert.ok(frames.get(f.mother)[15]>.64);
        assert.ok(frames.get(a.model)[10]<1.12,'the youngster waits its turn');
      }
      if(i===32) {
        assert.ok(gaze(a.model,f.source)>.28);
        assert.ok(frames.get(a.model)[10]>1.28);
      }
    }
    assert.equal(f.mother.captureBend()[10],0);
    g.camera.updateMatrixWorld();
    for(const m of [a.model,f.mother]) {
      for (const o of [m.root,m.head]) {
        const v=o.getWorldPosition(new V()).project(g.camera);
        assert.ok(Math.abs(v.x)<.9 && Math.abs(v.y)<.9 && v.z<1);
      }
    }
    f.dispose();
    detail.update(a.pos,N,3);
    assert.equal(roost.count+detail.near.count,N);
    assert.equal(a.familyView,null);
    assert.equal(f.root.parent,null);
    assert.equal(f.flight.mesh.parent,null);
    assert.ok(a.model.head.scale.equals(scale));
    assert.equal(JSON.stringify(g.save),saved);
  });

  test(quality+' • staggered launch, route-dependent separation and the same mother at a real camp landing',()=>{
    const {g,a,dusk}=camp(quality);
    const f=new NightFamily(g,dusk), mother=f.mother;
    const {mesh}=f.flight, p=f.source.clone();
    assert.ok(a.act('takeoff'));
    for(let i=0;i<60;i++) {
      a.update(dt,input,{assist:true});
      f.update(dt,'scent',0);
      assert.ok(f.source.distanceTo(p)<.79);
      p.copy(f.source);
      if(i===8) assert.ok(mesh.count>0 && mesh.count<mesh.instanceMatrix.count);
    }
    assert.equal(mesh.count,mesh.instanceMatrix.count);
    assert.equal(f.flight.gone.size,mesh.count);
    assert.ok(!f.paired && !a.familyView && f.source.distanceTo(a.pos)>2);
    dusk.outbound.shift();
    f.update(dt,'bend',0);
    assert.equal(f.split,0,'stay close at the first bend');
    dusk.wide=quality==='low';
    if(!dusk.wide) dusk.outbound.splice(0,3);
    for(let i=0;i<420;i++) {
      a.update(dt,input,{assist:true});
      f.update(dt,'bend',0);
      if(f.returned) break;
    }
    assert.ok(f.returned && f.split>0);
    assert.ok(!mesh.visible && !f.mother.root.visible);
    const branch=quality==='low'?dusk.home:g.camp.sites.find(s=>s.r>.025 && s.height>6 &&
      s.bottom.distanceTo(dusk.home.bottom)>20 && s.bottom.distanceTo(dusk.home.bottom)<65);
    a.placeOnSite(branch);
    for(let i=0;i<36;i++){
      a.animate(dt,false);
      f.update(dt,'home',2-i*dt,i*dt);
    }
    assert.ok(f.paired && a.nightPair && f.mother.root.visible);
    assert.equal(f.mother,mother);
    assert.equal(f.site,branch);
    assertGrip(f);
    assert.ok(f.source.distanceTo(a.pos)>.2);
    f.dispose();
  });
}

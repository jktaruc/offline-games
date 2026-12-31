import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {homeStop} from '../../through-wild-eyes-visual-overhaul/js/wild-solo-flight.js';
import {CameraRig} from '../../through-wild-eyes-visual-overhaul/js/camera.js';
import {PerspectiveCamera} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · a visiting youngster stays in the portrait frame at the starting tree',()=>{
    const g=setup(sp),a=g.animal;
    g.placeAtStart(a);
    const guest=homeStop(g,a).pos;
    a.familyView=guest;
    a.visitFrame=true;
    const input={lookX:0,lookY:0,zoom:1};
    const camera=()=>new CameraRig(new PerspectiveCamera(60,390/844,.05,1000),g.env);
    for(const pitch of [-.6,-.32,-.18,0,.08,.14,.18,.24,.30,.38,.45,.6,.85,1,1.2]){
      for(let i=0;i<24;i++){
        const rig=camera(),yaw=rig.yawOff=Math.PI*i/12;
        rig.pitch=pitch;
        // Sample settled projections. Continuous flights use normal steps in the browser.
        rig.update(.55,a,input);rig.update(.55,a,input);
        rig.cam.updateMatrixWorld();
        const points=[a.pos,guest].map(p=>{
          const body=p.clone();
          body.y+=sp==='flyingfox'?-.27:.22;
          return body.project(rig.cam);
        });
        for(const p of points)assert.ok(Math.abs(p.x)<.88 && Math.abs(p.y)<.75 && Math.abs(p.z)<1,JSON.stringify({pitch,yaw,p}));
        assert.ok(Math.abs(points[0].x-points[1].x)>.25);
        assert.ok(Math.abs(Math.sin(rig.yawOff-yaw))<.00001);
        assert.equal(rig.zoom,1);
      }
    }
    const rig=camera();
    rig.yawOff=Math.atan2(guest.x-a.pos.x,guest.z-a.pos.z)-a.yaw;
    rig.reduced=true;
    rig.update(.2,a,input);
    assert.equal(rig.sharing,0);
    rig.reduced=false;
    rig.update(.2,a,{...input,looking:true});
    assert.equal(rig.sharing,0);
    rig.update(.2,a,{...input,zoom:.8});
    assert.equal(rig.sharing,0);
    rig.update(.2,a,{...input,zoom:1.25});
    assert.ok(rig.sharing>0);
    assert.ok(Math.abs(rig.visitAngle)>.6);
    a.familyView=null;a.visitFrame=false;
    const prev=rig.sharing;
    rig.update(1/30,a,input);
    assert.ok(rig.sharing>0 && rig.sharing<prev);
  });
}

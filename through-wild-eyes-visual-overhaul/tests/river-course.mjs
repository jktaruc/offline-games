import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Dusk, returnCourse } from '../js/dusk.js';

// Small geometry fixtures for the prompts. The real-time browser playthrough
// in tests/through-wild-eyes-visual-overhaul/browser uses only visible cues.
function route() {
  const g = {
    t: 9,
    env: { waterLevel: 0 },
    animal: { state: 'fly', pos: new Vector3(0, 20, 0), yaw: 0, vy: 0 },
    rig: { mode: 'third', chase: 0, yawOff: 0 },
    story: { step: { id: 'bend', text: 'Follow the river' } },
    hud: { toast() {} },
  };
  const dusk = Object.assign(Object.create(Dusk.prototype), {
    g, assist: false, outbound: [{ x: 0, y: 20, z: -80 }],
  });
  return { g, a: g.animal, dusk };
}

test('Animal-relative bearings follow the short arc even with the camera turned', () => {
  const { g, a, dusk } = route();
  g.rig.yawOff = Math.PI / 2;
  assert.equal(dusk.course(dusk.point()).label, 'Ahead · Glide · 80 m');
  for (const [x, name, sign] of [[40, 'Right', 1], [-40, 'Left', -1]]) {
    const p = { x, y: 20, z: 0 };
    const { bearing, label } = dusk.course(p);
    assert.equal(label, name + ' 90° · Glide · 40 m');
    assert.equal(Math.sign(bearing), sign);
    const stick = { x: 0, y: 0 };
    dusk.outbound = [p];
    dusk.drive(stick);
    assert.deepEqual(stick, { x: 0, y: 0 });
    dusk.toggle();
    dusk.drive(stick);
    assert.equal(Math.sign(stick.x), sign);
    dusk.drive(stick);
    assert.equal(dusk.assist, false);
  }
  a.yaw = Math.PI - .1;
  assert.match(dusk.course({ x: 10, y: 20, z: 100 }).label, /^Left 10°/);
});

test('Climb and descent cues persist through small changes in vertical speed', () => {
  const { a, dusk } = route();
  const cue = () => dusk.course(dusk.point()).label;
  a.pos.y = 15;
  assert.match(cue(), /Climb/);
  a.vy = 4;
  assert.match(cue(), /Climb/);
  a.pos.y = 18;
  assert.match(cue(), /Glide/);
  a.vy = 0;
  assert.match(cue(), /Glide/);
  a.pos.y = 32;
  assert.match(cue(), /Descend/);
  a.vy = -6;
  assert.match(cue(), /Descend/);
  a.pos.y = 25;
  assert.match(cue(), /Glide/);
});

test('Hang only appears within reach, then Feed and Let go in order', () => {
  const { g, a, dusk } = route();
  g.story.step.id = 'nectar';
  dusk.first = { tree: 77, bottom: new Vector3(0, 10, -54.9) };
  assert.equal(dusk.landing(), null);
  assert.doesNotMatch(dusk.hint(), /Tap Hang/);
  a.pos.y = 10;
  assert.match(dusk.hint(), /Tap Hang/);
  a.state = 'hang';
  a.site = dusk.first;
  g.food = { kind: 'blossom' };
  assert.match(dusk.hint(), /Tap Feed/);
  a.feedT = 1;
  g.feeding = g.food;
  assert.match(dusk.objective(), /Drinking/);
  // Leaving early cancels this meal. Keep a waiting cue until it counts.
  for (const touch of [false, true]) {
    assert.match(dusk.hint(touch), /Stay hanging until you finish drinking/);
    assert.doesNotMatch(dusk.hint(touch), /Let go|Tap Feed/);
  }
  a.feedT = 0;
  g.lastBlossomTree = 77;
  assert.match(dusk.hint(), /Let go/);
});

test('The Powerhouse pan leaves manual viewing, reduced motion and first person alone', () => {
  const { g, a, dusk } = route();
  g.story.step.id = 'city';
  dusk.city = { x: 1065, z: 164 };
  a.pos.set(980, 36, 140);
  const dt = 1 / 30;
  dusk.glance(dt, { looking: true });
  dusk.glance(dt, {});
  assert.equal(g.rig.yawOff, 0);
  g.t += 4;
  g.rig.reduced = true;
  dusk.glance(dt, {});
  assert.equal(g.rig.yawOff, 0);
  g.rig.reduced = false;
  g.rig.mode = 'first';
  dusk.glance(dt, {});
  assert.equal(g.rig.yawOff, 0);
  g.rig.mode = 'third';
  dusk.glance(dt, {});
  assert.ok(g.rig.yawOff < 0 && Math.abs(g.rig.yawOff) <= dt * 1.05);
  assert.equal(a.yaw, 0);
});

test('The gallery reveal opens above the player and releases back to chase without changing zoom', async () => {
  const {CameraRig}=await import('../js/camera.js');
  const {PerspectiveCamera}=await import('../../parramatta-park-v3/js/vendor/three-bundle.min.js');
  for(const aspect of [390/700,844/390]){
    const {g,a,dusk}=route();
    const cam=new PerspectiveCamera(60,aspect,.045,1500);
    Object.assign(g.env,{roofAt:()=>0,H:()=>0,floor:()=>0,overWater:()=>false,branches:{treesNear:()=>[]}});
    const rig=g.rig=new CameraRig(cam,g.env);
    g.story.step.id='city';
    dusk.city={x:1065,z:164};
    a.pos.set(963,36,120);
    Object.assign(a,{roll:0,yaw:-Math.PI/2,pitch:0,speed:14,
      species:{id:'flyingfox',camera:{near:1,dist:2.3,height:.5,fov:60}}});
    const input={lookX:0,lookY:0,zoom:1};
    const tick=()=>{rig.update(1/30,a,input);cam.updateMatrixWorld()};
    tick();
    for(let i=0;i<90;i++){dusk.glance(1/30,input);tick()}
    const hero=a.pos.clone().project(cam);
    assert.ok(hero.y<-.08 && hero.y>-.36);
    for(const h of [8,80]){
      const p=new Vector3(988,h,179).project(cam);
      assert.ok(Math.abs(p.x)<1 && Math.abs(p.y)<1);
    }
    g.story.step.id='home';
    for(let i=0;i<120;i++){dusk.glance(1/30,input);tick()}
    assert.equal(rig.zoom,1);
    assert.ok(rig.gallery===0 && Math.abs(cam.fov-67)<.1 && Math.abs(rig.yawOff)<.03);
  }
});

test('The gallery cue starts on approach and the return descent clears the riverfront',()=>{
  const {g,a,dusk}=route();
  g.story.step.id='city';
  dusk.city={x:1000,y:24,z:180};
  a.pos.set(849,40,180);
  assert.equal(dusk.revealing,false);
  a.pos.x+=2;
  assert.ok(dusk.revealing);
  assert.match(dusk.objective(),/white lattice/);
  g.story.step.id='home';
  dusk.back=[{x:700,y:20,z:140}];
  assert.equal(dusk.revealing,false);
  const height=x=>{
    a.pos.x=x;
    return dusk.altitude(dusk.point(),80);
  };
  assert.equal(height(860),38);
  assert.equal(height(680),38);
  assert.equal(height(550),29);
  assert.equal(height(420),20);
  dusk.back[0].y=45;
  assert.equal(height(810),45);
});

test('Small changes in approach do not flip the river turn towards the gallery',()=>{
  const {g,a,dusk}=route();
  g.story.step.id='home';
  const points=Array.from({length:18},()=>({x:896,z:87,y:29}));
  dusk.back=returnCourse(points,0);
  a.pos.set(1004,52,134);
  dusk.pass(dusk.back);
  for (const yaw of [-1.84,-2,-2.16]) {
    a.yaw=yaw;
    assert.match(dusk.course(dusk.point()).label,/^Left .*Glide/);
    dusk.assist=true;
    const stick={x:0,y:0};
    dusk.drive(stick);
    assert.ok(stick.x<0);
    dusk.assist=false;
  }
  a.pos.set(1000,38,117);
  dusk.pass(dusk.back);
  assert.equal(dusk.point(),points[14]);
  a.pos.set(890,38,90);
  dusk.pass(dusk.back);
  assert.equal(dusk.back.length,6);
});

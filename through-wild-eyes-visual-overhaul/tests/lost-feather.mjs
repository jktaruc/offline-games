import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { CameraRig } from '../js/camera.js';
import { portrait } from '../js/portrait.js';
import { LostFeather, validFeather } from '../js/lost-feather.js';
import { capture } from '../js/wild-checkpoint.js';
import { wildRecord } from '../js/wild-goals.js';

function start(quality='low',cp) {
  const g=fixture('cockatoo',quality);
  g.mode='story'; g.presetName=quality;
  g.camera=new T.PerspectiveCamera(58,1.6,.02,700);
  g.rig=new CameraRig(g.camera,g.env);
  g.hud.tipClose=g.hud.showMarks=g.voices.leaves=g.voices.pip=g.voices.screech=()=>{};
  g.eco.sheltered=()=>true;
  g.animal.model=portrait(g.scene,g.animal.species);
  wildRecord(g).story={chapter:'firstDay',flags:{held:true}};
  if(cp)wildRecord(g).lostFeather=cp;
  globalThis.document={body:{classList:{add(){},remove(){}}},getElementById(){return {classList:{add(){},remove(){}},focus(){}}}};
  g.feather=new LostFeather(g,false);
  g.animal.setMods(g.stageMods);
  return g;
}

// Steer using only the same bearing and climb cues shown by the HUD.
// This fixture exercises the motors at 30 Hz, not wall-clock performance.
for(const [quality,share,far] of [['low',true,false],['high',false,true]])test(quality+' · real motor flight, delayed reply, shared perch, two birds safely home',()=>{
  const g=start(quality),f=g.feather,a=g.animal,dt=1/30;
  const order=[], trees=[], actor=f.actor;
  let r,changed=false,peak=0;
  for(let i=0;i<30*330 && !r;i++){
    if(order.at(-1)!==f.step) {order.push(f.step);f.save();capture(g);assert.ok(validFeather(wildRecord(g).lostFeather));}
    const p=f.point(), label=p?f.course(p).label:'', hint=f.hint();
    const I={x:/Right /.test(label)?1:/Left /.test(label)?-1:0,
      y:label.includes('Climb')?1:label.includes('Descend')?-1:0,flap:label.includes('Climb')};
    if(hint.startsWith('Share'))f.action(share?'land':'call');
    else if(hint.startsWith('Lead') || hint.startsWith('Tap Call'))f.action('call');
    else if(hint.startsWith('Tap Look'))f.action('sense');
    else if(hint.startsWith('Tap Perch')){trees.push(f.landing().tree);f.action('land');}
    else if(hint.startsWith('Hold Take off')){if(!f.action('primary-down'))a.act('takeoff');I.flap=true;}
    if(f.step==='shelter' && far && a.state==='fly' && !changed){changed=true;f.action('sense');}
    g.t+=dt;
    a.update(dt,I,{assist:true});a.animate(dt,false);a.events.length=0;
    f.update(dt);peak=Math.max(peak,f.storm);
    r=g.story.update(dt)==='done';
  }
  assert.ok(r,JSON.stringify([order,f.step,f.hint(),a.state,f.timer,actor.actor.state,f.paired,trees]));
  assert.deepEqual(order,['play','explore','shelter','feather','answer','reunite','leadHome']);
  assert.equal(f.far,far);assert.equal(f.shared,share);
  assert.ok(f.looked && f.heard && f.greeted && f.confirmed && f.invited);
  assert.ok(actor.settled && actor.paired && f.on(f.home));assert.ok(peak>.6);
  assert.equal(trees.length,3);
  f.finish();f.dispose();
  assert.equal(wildRecord(g).lostFeather,undefined);
  assert.deepEqual(wildRecord(g).story,{chapter:'firstDay',flags:{held:true}});
});
test('Checkpoints are story-local and reject stale greetings, tree IDs and another partner',()=>{
  const g=start(),f=g.feather; f.save();
  const cp=wildRecord(g).lostFeather;
  assert.ok(validFeather(cp));
  for(const x of [{partner:'old'},{v:2},{owner:'flyingfox'},{trees:[1,2]},{step:'leadHome',shared:true}])
    assert.equal(!!validFeather({...cp,...x}),false);
  const again=start('high',{...cp,step:'feather',shared:false,far:true});
  assert.equal(again.feather.step,'feather');assert.ok(again.feather.on(again.feather.alternate));
  assert.equal(again.feather.reply,0);assert.equal(again.feather.heard,false);
  const old=again.feather.home;
  again.eco.closed.add(old.tree);again.feather.update(1/30);
  assert.notEqual(again.feather.home.tree,old.tree);
  again.feather.dispose();f.dispose();
});

test('Existing Cloud checkpoint migrates without overwriting First Day',()=>{
  for(const [before,after] of Object.entries({explore:'explore',storm:'feather',reply:'answer',home:'leadHome'})){
    const g=start('low',{version:1,friend:'Cloud',step:before,high:true,clue:true});
    const f=g.feather;
    assert.equal(f.step,after);
    assert.equal(f.reply,0);
    f.save();
    assert.ok(validFeather(wildRecord(g).lostFeather));
    assert.deepEqual(wildRecord(g).story,{chapter:'firstDay',flags:{held:true}});
    f.dispose();
  }
});

test('Guide can steer but cannot choose the gift, take off, look, answer or land for you',()=>{
  const g=start(), f=g.feather, a=g.animal;
  g.hud.toast=()=>{};
  assert.equal(f.assist,false);
  f.toggle();
  const idle={x:0,y:0,flap:false};
  f.drive(idle);
  assert.deepEqual(idle,{x:0,y:0,flap:false});
  assert.equal(f.shared,null);
  assert.equal(a.state,'perch');
  assert.equal(f.step,'play');
  f.action('land');
  for(let i=0;i<65;i++){g.t+=1/30;f.update(1/30);g.story.update(1/30);}
  assert.equal(f.step,'explore');
  assert.equal(a.state,'perch');
  assert.ok(a.act('takeoff'));
  const I={x:0,y:0,flap:false};
  f.drive(I);
  assert.ok(I.flap || I.x!==0 || I.y!==0);
  assert.ok(f.assist);
  const manual={x:.45,y:0,flap:false};
  f.drive(manual);
  assert.equal(f.assist,false);
  assert.equal(manual.x,.45);
  assert.ok(!f.heard && !f.invited && !f.looked && !f.greeted);
  f.dispose();
});

test('Pip’s reply has two visible taps and the first Lead home press releases takeoff',()=>{
  const g=start(),f=g.feather,a=g.animal,dt=1/30;
  const advance=n=>{for(let i=0;i<n;i++){g.t+=dt;f.update(dt);g.story.update(dt);}};
  g.photo=false;
  f.signal={firstElementChild:{style:{}},lastChild:{},dataset:{}};
  assert.ok(f.takeoffLocked && f.action('primary-down'));
  f.action('call'); // Keep
  f.action('land'); // A second touch cannot replace that choice.
  assert.equal(f.shared,false);
  advance(10);
  assert.equal(f.signal.hidden,false);
  assert.equal(f.signal.dataset.beat,'1');
  advance(10);
  assert.equal(f.signal.dataset.beat,'2');
  assert.match(f.signal.lastChild.textContent,/tap, tap/);
  advance(34);
  assert.equal(f.step,'explore');
  assert.equal(f.takeoffLocked,false);
  g.story.i=5;f.enter('reunite');
  a.placeOnSite(f.friend);
  f.actor.target(f.friend);
  f.actor.actor.placeOnSite(f.actor.seat);
  advance(1);
  assert.match(f.hint(),/^Tap Call/);
  f.action('call');
  advance(50);
  assert.equal(f.step,'leadHome');
  assert.match(f.hint(),/^Lead home/);
  assert.ok(f.takeoffLocked && f.action('primary-down'));
  assert.ok(!f.invited);
  f.action('call');
  assert.equal(f.invited,true);
  assert.equal(f.takeoffLocked,false);
  assert.equal(f.action('primary-down'),false);
});

for(const [quality,far,aspect] of [['low',false,1.6],['high',true,.56]])test(
  quality+' · both faces fit and the feather stays centred before the camera releases',()=>{
    const g=start(quality),a=g.animal,f=g.feather,dt=1/30;
    g.camera.aspect=aspect;
    g.camera.updateProjectionMatrix();
    const idle={x:0,y:0,flap:false,lookX:0,lookY:0,zoom:1};
    function frames(n){
      for(let i=0;i<n;i++){
        g.t+=dt;
        a.animate(dt,false);
        a.familyView=null;
        f.update(dt);
        g.rig.update(dt,a,idle);
        g.camera.updateMatrixWorld();
      }
    }
    frames(70);
    for(const bird of [a,f.actor.actor]){
      const face=bird.pos.clone();
      face.y+=.32;
      face.project(g.camera);
      assert.ok(Math.abs(face.x)<.9 && Math.abs(face.y)<.9 && Math.abs(face.z)<1);
    }
    g.story.i=3;f.enter('feather');f.setRefuge(far);a.placeOnSite(f.refuge);
    frames(50);
    f.action('sense');
    frames(66);
    assert.ok(a.inspectFeather && f.takeoffLocked && f.actor.feather.visible);
    const centre=f.actor.featherPoint.clone().project(g.camera);
    assert.ok(Math.abs(centre.x)<.1 && Math.abs(centre.y)<.1 && Math.abs(centre.z)<1);
    frames(40);
    assert.equal(a.inspectFeather,false);
    assert.equal(a.featherBearing,null);
    f.dispose();
  });

test('Finding Pip by sight gives the correct next action without repeating the call',()=>{
  const g=start(), f=g.feather;
  g.story.i=3;
  g.story.begin();
  g.animal.placeOnSite(f.friend);
  assert.match(f.hint(),/^Tap Call/);
  f.action('call');
  assert.ok(f.pending);
  assert.equal(f.hint(),'');
  for(let i=0;i<30;i++){
    g.t+=1/30;
    f.update(1/30);
    g.story.update(1/30);
  }
  assert.equal(f.step,'answer');
  assert.equal(f.confirmed,true);
  assert.ok(!f.looked && f.heard);
  assert.equal(f.hint(),'');
});

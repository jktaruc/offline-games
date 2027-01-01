import { strict as assert } from 'node:assert';
import test from 'node:test';
import { Group, PerspectiveCamera, Vector2, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';
import { WildLens } from '../js/wild-lens.js';

function fixture() {
  const root=new Group(),head=new Group();
  root.add(head);
  root.position.set(1,2,3);
  const animal={state:'perch',yaw:0,model:{root,head},pos:root.position.clone(),species:{id:'cockatoo'}};
  const g={mode:'free',autopilot:{on:false},rig:{mode:'third'},animal,
    camera:new PerspectiveCamera(62,.48,.01,900),
    env:{overWater:()=>false,floor:()=>0},
    W:{vegetation:{flow:{barkView:{value:new Vector2(.18,.3)}}}}};
  const lens=new WildLens(g);
  const bird={subject:new Group(),point:new Vector3(5,2,3),direction:new Vector3(1,.13,-1),radius:.45,label:'Preening'};
  lens.refresh(bird);
  return {g,bird,lens};
}

test('Wildlife tracks the real pair and restores the camera, canopy and bark after drawing',()=>{
  const {lens,bird,g}=fixture();
  const {camera,animal}=g,eye=camera.position.clone(),pose=camera.quaternion.clone();
  const before=wind.fade.value.clone(),bark=g.W.vegetation.flow.barkView.value;
  lens.open();
  assert.equal(lens.shot,bird);
  for(let i=0;i<10;i++) {
    bird.point.x+=.4;
    lens.refresh(bird);
    const shot=lens.begin(.04);
    camera.updateMatrixWorld();
    const centre=bird.point.clone().project(camera);
    assert.ok(Math.hypot(centre.x,centre.y)<1e-5);
    assert.equal(camera.fov,43);
    assert.equal(bark.x,0);
    shot.end();
    assert.ok(camera.position.equals(eye) && camera.quaternion.equals(pose));
    assert.equal(camera.fov,62);
    assert.ok(bark.equals(new Vector2(.18,.3)) && wind.fade.value.equals(before));
    assert.ok(animal.pos.equals(animal.model.root.position));
  }
  lens.next();
  assert.equal(lens.shot,lens.self);
  g.rig.reduced=true;
  lens.begin(.04).end();
  const range=lens.range;
  lens.begin(3).end();
  assert.equal(lens.range,range);
  lens.input({x:0,y:0,zoom:1,flap:true});
  assert.ok(!lens.active);
});

test('Wildlife releases the shot when animals leave, flight starts or a tour takes over',()=>{
  const {lens,g,bird}=fixture();
  lens.open();
  lens.refresh();
  assert.ok(!lens.active);
  for(const [obj,prop,value] of [[g,'mode','tour'],[g.animal,'state','fly'],[g,'photo',true],
    [g,'paused',true],[g.autopilot,'on',true],[g.rig,'mode','first']]) {
    const old=obj[prop];
    lens.refresh(bird);
    lens.open();
    assert.ok(lens.active);
    obj[prop]=value;
    lens.refresh(bird);
    assert.ok(!lens.active && !lens.canWatch());
    obj[prop]=old;
  }
});

test('A chosen family stays in sight on the feeding route, a flock shot follows a departure',()=>{
  const {lens,g}=fixture();
  const bird=x=>({...g.animal,model:{root:new Group()},pos:new Vector3(x,3,4)});
  const adult=bird(2), young=bird(3);
  g.neighbours={adult,young,names:['Banksia','Sprig'],watchLeft:3};
  lens.refresh();lens.open();
  assert.equal(lens.shot,lens.family);
  adult.state='fly';adult.pos.x=68;
  g.neighbours.watchLeft=0;
  lens.refresh();
  assert.equal(lens.shot.subject,adult.model.root);
  assert.equal(lens.shot.point.x,68);
  adult.state='ground';young.state='ground';young.pos.x=69;
  Object.assign(g.neighbours,{lesson:{imitating:true},joining:true});
  lens.refresh();
  assert.equal(lens.shot.label,'Sprig tries a bite');
  lens.close();
  g.neighbours=null;
  g.flock={birds:[bird(3),bird(5)],mode:'roost'};
  lens.refresh();lens.open();
  assert.equal(lens.shot.label,'Gathering at the roost');
  const [lead]=g.flock.birds;
  lead.state='fly';lead.pos.x=21;
  lens.refresh();
  assert.equal(lens.shot.label,'Leaving the flock');
  assert.equal(lens.shot.subject,lead.model.root);
});

test('The side card and portrait tray leave a clear optical centre, including after rotation',async()=>{
  const {frameRoom}=await import('../js/wild-lens.js');
  const {g,lens,bird}=fixture();
  g.rig.reduced=true;
  lens.open();
  for(const [w,h,bottom,side,top] of [[844,390,78,324,0],[390,844,126,0,242],[568,320,88,232,0]]){
    const cam=g.camera;
    cam.aspect=w/h;
    cam.updateProjectionMatrix();
    const old=cam.projectionMatrix.clone();
    const room=frameRoom(w,h,bottom,side,top);
    lens.room=()=>room;
    lens.begin(.04);
    cam.updateMatrixWorld();
    const projected=bird.point.clone().project(cam);
    assert.ok(Math.abs(projected.x-room.x)<1e-6 && Math.abs(projected.y-room.y)<1e-6);
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const edge=new Vector3(dx*bird.radius,dy*bird.radius,0).applyQuaternion(cam.quaternion).add(bird.point).project(cam);
      assert.ok((edge.x+1)*w/2>=side && edge.x<=1);
      assert.ok((1-edge.y)*h/2>=top && (1-edge.y)*h/2<=h-bottom);
    }
    lens.end();
    assert.ok(old.equals(cam.projectionMatrix));
  }
});

test('Hanging pair stays anchored to flexing wood while the view leaves the simulation alone',()=>{
  const {g,bird,lens}=fixture();
  bird.subject.position.set(5,2.18,3);
  g.foxLife={play:{focus:bird}};
  const original=bird.point.clone();
  lens.open();
  lens.begin(.03);
  assert.equal(lens.support.y,2.18);
  assert.ok(g.W.vegetation.flow.barkView.value.x<-.14);
  assert.ok(lens.focus.y<lens.support.y);
  lens.end();
  assert.ok(bird.point.equals(original));
});

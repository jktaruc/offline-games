// Exercise the rendered meshes in metres without a camera or a collision proxy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene, Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {attachPup} from '../js/companions.js';
import {cockatoo} from '../js/models/painted-cockatoo.js';
import {flyingFox} from '../js/models/painted-flying-fox.js';
import {makeNursery, makeFilmBats, wetFurLap} from '../js/film-bats.js';

const grip={radius:.036, slope:.22, heading:0};
const sample=new Vector3();
function nearest(mesh, point) {
  let d=Infinity;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,sample).applyMatrix4(mesh.matrixWorld);
    d=Math.min(d,sample.distanceToSquared(point));
  }
  return Math.sqrt(d);
}
function tongue(skull) {
  const face=skull.children.find(o=>o.isMesh);
  const {surface,position}=face.geometry.attributes;
  let tip=-1;
  for(let i=0;i<position.count;i++) {
    if(Math.abs(surface.getZ(i)-3.46)<.001 && (tip<0 || position.getZ(i)<position.getZ(tip)))tip=i;
  }
  assert.ok(tip>=0);
  return new Vector3().fromBufferAttribute(position,tip).applyMatrix4(face.matrixWorld);
}

test('A preening bill works down the folded feathers and loosens between strokes',()=>{
  const bird=cockatoo(new Scene());
  let wing;
  bird.root.traverse(o=>{if(o.morphTargetDictionary?.['Lower coverts'])wing=o;});
  const closed=[],sweep=[],feathers=[];
  for(let i=0;i<96;i++) {
    bird.pose(1/30,i/30,true,false,0,0,0,false,false,0,{groom:1,contact:grip});
    if(i<15)continue;
    bird.root.updateMatrixWorld(true);
    const bill=bird.head.localToWorld(new Vector3(0,-.0561,-.0582));
    if(bird.head.getObjectByName('Lower mandible').rotation.x>-.023)closed.push(nearest(wing,bill));
    sweep.push(bill.z);
    feathers.push(wing.morphTargetInfluences[0]);
  }
  assert.ok(closed.length>=10 && Math.max(...closed)<.008);
  assert.ok(Math.max(...sweep)-Math.min(...sweep)>.014);
  assert.ok(Math.max(...feathers)>.8 && Math.min(...feathers)<.2);
});

for(const fine of [false,true])test('The tongue meets the left wrist at each full lick, fine='+fine,()=>{
  const fox=flyingFox(new Scene(),false,false,fine);
  const wing=fox.spine.getObjectByName('patagium');
  let contacts=0, releases=0;
  for(let i=0;i<87;i++) {
    fox.pose({mode:'hang',time:i/30,dt:1/30,contact:grip,groom:true});
    const state=fox.captureBend();
    // Bark curvature and tangent engage as soon as the feet take weight.
    assert.ok(Math.abs(state[6]-grip.slope)<1e-6 && Math.abs(state[7]-grip.radius)<1e-6);
    if(i<15)continue;
    fox.root.updateMatrixWorld(true);
    const extent=state.web[10];
    if(extent>.95){
      const gap=nearest(wing,tongue(fox.head));
      assert.ok(gap<.005,'wrist gap in metres '+gap);
      contacts++;
    }else if(extent<.05 && nearest(wing,tongue(fox.head))>.013)releases++;
  }
  assert.ok(contacts>=3 && releases>=5);
});

test('The pup follows its mother on an offset grip, including while sheltering',()=>{
  const scene=new Scene(), g={scene,presetName:'high'};
  const flat=makeNursery(g,grip), shifted=makeNursery(g,{...grip,centre:.012,depth:-.017});
  for(const alert of [0,1]) {
    const pos=nest=>{
      nest.pose(5.7,alert);
      const pup=nest.root.getObjectByName('Flying-fox pup');
      const mother=nest.root.getObjectByName('Adult flying-fox');
      return mother.getObjectByName('Thorax').worldToLocal(pup.getWorldPosition(new Vector3()));
    };
    assert.ok(pos(flat).distanceTo(pos(shifted))<1e-6);
  }
});

test('After a river dip, the extended tongue meets ventral fur, even after a seek',()=>{
  const film=makeFilmBats({scene:new Scene(),presetName:'high'});
  const adult=film.root.getObjectByName('Adult flying-fox');
  const coat=adult.getObjectByName('Thorax').children.find(o=>o.isMesh&&o.name!=='patagium');
  const target=new Vector3(), eye=new Vector3();
  function lap(t){
    film.pose('lick',t,1.7,eye,target);
    adult.updateMatrixWorld(true);
    const tip=tongue(adult.getObjectByName('Skull'));
    const gap=nearest(coat,tip);
    assert.ok(gap<.008,'belly gap in metres '+gap);
    return tip;
  }
  assert.ok(wetFurLap(2.84,false)>.9);
  const first=lap(2.84);
  film.pose('pup',18,1.7,eye,target);
  assert.ok(lap(2.84).distanceTo(first)<1e-6);
  film.dispose();
});

test('A carried pup perks one ear after a call, then settles with both feet attached',()=>{
  const scene=new Scene();
  const mother={model:flyingFox(scene),env:{},state:'hang',call:0};
  const pup=attachPup(scene,mother,()=>flyingFox(scene,true,true));
  let listen=0;
  for(let i=0;i<110;i++) {
    mother.call=+(i===30 || i===80);
    mother.env.reducedMotion=i>=75;
    pup.update(1/30,i/30);
    const pose=pup.m.captureBend();
    assert.equal(pose[9],0);
    assert.equal(pose[10],0);
    if(i<35 || i>70)assert.ok(Math.abs(pose[14])<.001);
    listen=Math.max(listen,Math.abs(pose[14]));
  }
  assert.ok(listen>.4);
  pup.dispose();
});

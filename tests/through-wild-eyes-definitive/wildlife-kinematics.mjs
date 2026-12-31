// Independent measurements on the painted player rigs, in metres.
import assert from 'node:assert/strict';
import { Scene, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';

function rig(id, hz) {
  const m = portrait(new Scene(), { id });
  let time = 0;
  function step(mode, state = {}) {
    time += 1/hz;
    m.pose({ dt: 1/hz, time, mode, first: false, speed: 7, pitch: 0, roll: 0,
      rest: mode !== 'fly', flapping: mode === 'fly', ...state });
    m.root.updateMatrixWorld(true);
  }
  return { m, step };
}
const point = (mesh, i) =>
  new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld);
for (const hz of [30,60,120]) {
  const {m,step} = rig('flyingfox', hz);
  const wings=m.spine.children.filter(o=>o.name==='patagium');
  const pads=()=>wings.map(w=>point(w,w.geometry.attributes.position.count-3*78+18));
  const contact={heading:0, radius:.024, slope:0};
  for (let i=0;i<hz;i++) step('fly',{eta:1-i/hz});
  let anchor, sweep=0, slip=0;
  for (let i=0;i<2*hz;i++){
    step('hang',{contact});
    const toe=pads();
    anchor ||= toe;
    slip=Math.max(slip,...toe.map((p,k)=>p.distanceTo(anchor[k])));
    sweep=Math.max(sweep,Math.abs(m.head.getWorldPosition(new Vector3()).z));
  }
  console.log('Catch',hz,{sweep,slip});
  assert(slip < 1e-5 && sweep>.028 && sweep<.125);
  for (let i=0;i<hz;i++) step('hang',{contact,oneFoot:true});
  const shift=pads().map((p,k)=>p.distanceTo(anchor[k])).sort((a,b)=>a-b);
  assert(shift[0]<1e-5 && shift[1]>.025);
  let hot=0;
  for(let i=0;i<hz;i++) {
    step('hang',{contact,heat:1,dayRoost:true});
    hot=Math.max(hot,m.captureBend()[10]);
  }
  assert(hot>1.5);
  for(let i=0;i<hz;i++) step('hang',{contact,heat:1,dayRoost:true,call:1});
  assert(m.captureBend()[10]===0);
  assert(pads().every((p,k)=>p.distanceTo(anchor[k])<1e-5));
  for(let i=0;i<hz;i++) step('hang',{contact,foodKind:'fig',chew:1});
  const fig=m.head.getObjectByName('Food · fig');
  const pos=fig.getWorldPosition(new Vector3());
  for(let i=0;i<hz/6;i++) step('hang',{contact,foodKind:'fig',chew:1-i*3/hz});
  assert(fig.getWorldPosition(new Vector3()).y < pos.y-.06);
  step('fly');
  assert(!fig.visible);
}

for (const hz of [30,60,120]) {
  const {m,step}=rig('cockatoo',hz);
  const chest=m.root.getObjectByName('Pip chest');
  const toes=side=>m.root.getObjectByName(side+' tarsus').getObjectByName('Zygodactyl grip');
  const right=toes('Right'), left=toes('Left');
  const contact={heading:.28, slope:.11, radius:.034};
  for (let i=0;i<hz;i++) step('fly',{flare:i/hz});
  const hands=[];
  m.root.traverse(o=>{
    if(o.morphTargetDictionary?.['Primary overlap']!==undefined) hands.push(o);
  });
  assert.equal(hands.length,2);
  let low=1, foldedAt=0;
  for(let i=0;i<hz;i++){
    step('perch',{contact});
    low=Math.min(low,chest.position.y);
    if (hands[0].parent.parent.visible) foldedAt=(i+1)/hz;
    for (const hand of hands) {
      assert(Math.abs(hand.matrixWorld.elements[15]-1)<1e-6);
      assert(Math.abs(hand.parent.scale.x-1)<1e-6);
    }
  }
  assert(low<.145 && low>.118 && foldedAt>.31 && foldedAt<.46);
  assert(hands.every(h=>h.morphTargetInfluences[1]>.99));
  const fixed=point(right.children[0],6), start=point(left.children[0],6);
  let drift=0, reach=0;
  const seed=m.head.getObjectByName('Food · gumnut');
  for(let i=0;i<hz*2;i++){
    step('perch',{contact,foodKind:'gumnut',feed:1});
    drift=Math.max(drift,fixed.distanceTo(point(right.children[0],6)));
    reach=Math.max(reach,start.distanceTo(point(left.children[0],6)));
    if(i>hz) {
      const food=seed.getWorldPosition(new Vector3());
      const palm=left.children[0].localToWorld(new Vector3(-.036,-.021,0));
      assert(food.distanceTo(palm)<.0001);
      assert(food.distanceTo(m.head.localToWorld(new Vector3(0,-.045,-.061)))<.001);
      assert(m.head.position.y>.219 && m.head.position.y<.271);
    }
  }
  assert(drift<.0001 && reach>.142 && reach<.26);
  for(let i=0;i<hz;i++) step('perch',{contact});
  assert(!seed.visible && start.distanceTo(point(left.children[0],6))<.0001);
  for(let i=0;i<hz;i++){
    const hopPhase=i/hz;
    step('perch',{contact,hopPhase,hop:Math.sin(Math.PI*hopPhase)});
    assert(chest.matrixWorld.elements.every(Number.isFinite));
  }
  let twist=0;
  for(let i=0;i<hz;i++) {
    step('perch',{contact,wet:.83});
    twist=Math.max(twist,Math.abs(chest.rotation.z));
  }
  assert(twist>.075 && Math.abs(chest.rotation.z)<.01);
  console.log('Perch',hz,{low,foldedAt,drift,reach,twist});
}

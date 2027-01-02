import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V, PerspectiveCamera} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {GripSpace} from '../../through-wild-eyes-visual-overhaul/js/grip-space.js';
import {Humans} from '../../through-wild-eyes-visual-overhaul/js/humans.js';
import {fixture} from './wild-fixture.mjs';

function park(id) {
  const g=fixture(id);
  g.camera=new PerspectiveCamera();
  g.camera.position.set(1800,80,1800);
  g.W.inSlice=()=>true;
  g.env.col={resolve(){}};
  g.env.center={x:130,z:80};
  g.env.radius=1100;
  g.env.gripSpace=new GripSpace(g);
  g.eco.humans=new Humans(g,g.eco);
  return g;
}

for (const id of ['flyingfox','cockatoo']) {
  test(id+' · path bins stop flight, walking and landing and change with the park seed',()=>{
    const g=park(id),a=g.animal,s=g.env.gripSpace;
    const place=seed=>g.res.place(seed,{...g.anchors(),ibis:{x:340,z:205}}).filter(n=>n.kind==='bin');
    const bins=place(18943);
    assert.equal(bins.length,7);
    const p=new V().copy(bins[0]);
    a.state='fly';a.pos.copy(p);a.pos.z+=1.2;a.pos.y+=.6;
    Object.assign(a,{site:null,yaw:0,speed:12,vy:0,roll:0,pitch:0,boost:0});
    assert.ok(!a.act('landAt',{pos:p}));
    for(let k=0;k<7;k++)a.update(1/30,{x:0,y:0},{assist:false});
    assert.ok(a.events.includes('bump'));
    assert.ok(a.pos.z>p.z+.29);
    a.placeOnGround(p.x,p.z+.7,0);
    for(let k=0;k<120;k++)a.update(1/30,{x:0,y:1,sprint:true},{});
    assert.ok(a.pos.z>p.z+.29);
    for(const bin of bins) assert.ok(s.occupied(a,new V().copy(bin)));
    const replacement=place(24);
    assert.ok(!s.occupied(a,p));
    assert.ok(s.occupied(a,new V().copy(replacement[0])));
  });
  test(id+' · a rotated work van, raised boom and cones are solid only during work',()=>{
    const g=park(id),a=g.animal,h=g.eco.humans,s=g.env.gripSpace;
    a.state='fly';
    h.startCrew({tree:458,seed:38});
    const van=h.crew.grp.children[0],boom=van.userData.boom;
    const across=(root,y,z)=>s.crosses(a,root.localToWorld(new V(-2,y,z)),root.localToWorld(new V(2,y,z)));
    assert.ok(across(van,1.1,0));
    assert.ok(across(boom,0,-5),'arm');
    assert.ok(across(boom,0,-7.6),'bucket');
    assert.ok(!across(van,1.2,-4),'clear beneath the boom');
    assert.ok(!across(van,8,0),'clear sky');
    assert.ok(s.occupied(a,van.position));
    const cones=h.crew.grp.children.slice(1,11).map(c=>c.position);
    for(const p of cones) assert.ok(s.occupied(a,p));
    const down=van.position.clone();down.y+=4;
    assert.ok(s.crosses(a,down,van.position));
    h.endCrew();
    assert.ok(!h.crew && !across(van,1.1,0) && !across(boom,0,-5));
    for(const p of cones) assert.ok(!s.occupied(a,p));
    h.startCrew({tree:458,seed:38});h.clear();
    assert.ok(!s.occupied(a,van.position));
  });
}

test('A picnic blocks the basket but leaves the food nearby accessible until departure',t=>{
  const g=park('cockatoo'),h=g.eco.humans,s=g.env.gripSpace,a=g.animal;
  const doc=globalThis.document;
  t.after(()=>{globalThis.document=doc;});
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  h.startPicnic({size:2,x:301,z:188,seed:4,from:{x:280,z:190}});
  const p=h.picnic.grp.children[1].getWorldPosition(new V());
  const from=p.clone().add(new V(-1,0,-1)),to=p.clone().add(new V(1,0,1));
  a.state='fly';
  assert.ok(s.crosses(a,from,to) && s.occupied(a,p));
  assert.ok(!s.occupied(a,from));
  assert.ok(!s.crosses(a,p,to),'can leave an existing overlap');
  h.endPicnic();
  assert.ok(s.crosses(a,from,to),'still visible during departure');
  h.removePicnic();
  assert.ok(!s.crosses(a,from,to) && !s.occupied(a,p));
});

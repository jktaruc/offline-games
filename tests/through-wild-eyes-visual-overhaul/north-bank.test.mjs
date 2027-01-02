import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HeightField,makeHeight} from '../../parramatta-park-v3/js/world.js';
import {createStadium} from '../../through-wild-eyes-visual-overhaul/js/stadium.js';
import {createCathedralSquare} from '../../through-wild-eyes-visual-overhaul/js/cathedral-square.js';
import {indexRoofs} from '../../through-wild-eyes-visual-overhaul/js/north-bank.js';
import {clearance,constrainNorth,steerNorth,victoriaZ} from '../../through-wild-eyes-visual-overhaul/js/north-edge.js';
import {routePoints} from '../../through-wild-eyes-visual-overhaul/js/riverfront-data.js';
import data from '../../through-wild-eyes-visual-overhaul/js/north-data.js';
const read=file=>readFileSync(new URL('../../parramatta-park-v3/data/'+file,import.meta.url));
const {terrain}=JSON.parse(read('features.json'));
const grid=key=>new HeightField(terrain[key],Uint8Array.from(read('terrain_'+key+'.bin')).buffer);
const H=makeHeight(grid('slice'),grid('park'));

test('The playable edge follows both bends in Victoria Road, leaving the western camp and story corridor open',()=>{
  for(const [x,z] of data.border)assert.ok(Math.abs(z-victoriaZ(x))<1e-6);
  for(const [x,z] of [[372,-472],...routePoints,...data.stadium,...data.cathedral,...data.square]){
    assert.ok(clearance(x,z)>0,[x,z]);
    assert.equal(constrainNorth({x,z}),false);
  }
  for(const [x,z] of [[630,-700],[791,-311],[887,-177],[1171,-139]]){
    const p={x,z};assert.ok(constrainNorth(p));assert.ok(clearance(p.x,p.z)>=0);
    assert.ok(!constrainNorth(p));
  }
  for(const x of [708,896,1090]){
    const a={state:'fly',speed:22,pos:{x,z:victoriaZ(x)+41,y:70},yaw:0,env:{floor:()=>12}};
    for(let i=0;i<140;i++){
      a.pos.x-=Math.sin(a.yaw)*22/30;a.pos.z-=Math.cos(a.yaw)*22/30;
      steerNorth(a,1/30);assert.ok(clearance(a.pos.x,a.pos.z)>=0);
    }
    assert.ok(a.turningBack && a.pos.z>victoriaZ(x)+25);
  }
  for(const [id,,p] of data.buildings)assert.ok(p.every(([x,z])=>clearance(x,z)>0),String(id));
});

for(const low of [true,false]) test('The pitch stays open, the canopy has a solid top and the spire clears the nave, low='+low,()=>{
  const stadium=createStadium({H,low}),church=createCathedralSquare({H,low});
  const old={x0:-1,x1:1,z0:-1,z1:1,top:21,poly:[[-1,-1],[1,-1],[1,1],[-1,1]]};
  const W={airColliders:[old]};
  indexRoofs(W,[...stadium.colliders,...church.colliders]);
  assert.equal(W.airColliders[0],old);assert.equal(W.roofAt(0,0),21);
  assert.equal(W.roofAt(466.6,-156.5),-Infinity);
  assert.ok(stadium.ground(466.6,-156.5)>H(466.6,-156.5));
  assert.equal(stadium.ground(360,-450),undefined);
  assert.ok(W.roofAt(789.2,-159.3)>48);
  assert.ok(church.ground(865,-85)>H(865,-85));
  const roof=stadium.colliders.find(c=>c.bottom>35);
  const [x,z]=[0,1].map(i=>roof.poly.reduce((s,p)=>s+p[i],0)/roof.poly.length);
  assert.ok(W.roofAt(x,z)>=roof.top);assert.ok(W.roofAt(x,z,roof.bottom-.1)<roof.bottom);
  const lights=stadium.group.getObjectByName('stadium-floodlights');
  stadium.update(0);assert.equal(lights.visible,false);
  stadium.update(.18);assert.ok(lights.material.uniforms.night.value>0 && lights.material.uniforms.night.value<1);
  stadium.update(1);assert.equal(lights.visible,true);assert.equal(lights.material.uniforms.night.value,1);
  stadium.update(0);assert.equal(lights.visible,false);
  for(const site of [stadium,church]){
    let tris=0;
    site.group.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry;tris+=(g.index?.count??g.attributes.position.count)/3;
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    });
    assert.ok(tris>1000 && tris<(low?20000:33000));
  }
});

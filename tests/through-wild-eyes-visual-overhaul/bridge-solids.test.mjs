import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {HeightField,makeHeight,buildParkTerrain,buildBridges} from '../../parramatta-park-v3/js/world.js';
import {buildOGH,buildGatehouse} from '../../parramatta-park-v3/js/landmarks.js';
import {objectSolids} from '../../through-wild-eyes-visual-overhaul/js/park-solids.js';
import {GRAPHICS} from '../../parramatta-park-v3/js/park.js';
import {pip} from '../../parramatta-park-v3/js/player.js';
import {addRiverfront} from '../../through-wild-eyes-visual-overhaul/js/riverfront.js';
import {addNorthBank} from '../../through-wild-eyes-visual-overhaul/js/north-bank.js';
import {SolidSpace} from '../../through-wild-eyes-visual-overhaul/js/solid-space.js';
import data from '../../through-wild-eyes-visual-overhaul/js/riverfront-data.js';

// Use the real deck slopes, building footprints and public park DEM. No GPU,
// separate island of colliders or hard-coded stand-in wall in the test.
const read=x=>readFileSync(new URL('../../parramatta-park-v3/data/'+x,import.meta.url));
const F=JSON.parse(read('features.json'));
const field=k=>new HeightField(F.terrain[k],Uint8Array.from(read('terrain_'+k+'.bin')).buffer);
const park=field('park'),slice=field('slice'),H=makeHeight(slice,park);
const tex=()=>new T.Texture();
// Mirror the original park's roof heights. The shared loader normally builds
// these in the middle of its WebGL setup, before the two extensions run.
const original=F.buildings.filter(b=>b.b!=='roof' && b.pts.length>2).map(b=>{
  const x=b.pts.map(p=>p[0]),z=b.pts.map(p=>p[1]);
  const base=Math.min(...b.pts.map(([x,z])=>H(x,z)));
  const small=b.hist || /cottage|gatehouse/.test(b.b) || b.h<=3.6;
  const top=base+(b.id===214519085?11.5:b.id===925449560?14.5:small?6.5:b.h+1);
  return {poly:b.pts,top,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)};
});
const furn={colliders:F.fences.filter(f=>f.k==='fence').flatMap(({pts})=>
  pts.slice(1).map((p,i)=>({seg:[...pts[i],...p]})))};
function landmarks() {
  // The two builders paint procedural plaster textures. Skip only the paint.
  const ink={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},strokeRect(){}};
  const ctx={H,tex,footprint:id=>F.buildings.find(b=>b.id===id).pts};
  globalThis.document={createElement:()=>({getContext:()=>ink})};
  try {return {gate:buildGatehouse(ctx),ogh:buildOGH(ctx)};}
  finally {delete globalThis.document;}
}
const sites=landmarks();
function build(presetName) {
  const scene=new T.Scene();
  scene.fog=new T.Fog(0xdddddd,10,65);
  const W={H,data:{F},presetName,tex,scene,gltfs:{gum_med_lo:{scene:new T.Group()}},water:{material:new T.MeshBasicMaterial()},
    waterLevel:F.terrain.water,overWater:(x,z)=>F.river.some(r=>pip(x,z,r)),airColliders:[...original],
    ...sites,furn,trees:{imp:{material:new T.MeshBasicMaterial()},impSize:Array(5).fill({h:5,w:3,bottom:0})}};
  W.bridges=buildBridges(F,H,W.waterLevel,tex);
  scene.add(buildParkTerrain(park,slice,tex(),{x0:0,z0:0,w:1,h:1},tex,GRAPHICS[presetName]));
  addRiverfront(W);
  const north=addNorthBank(W);
  return {W,north,space:new SolidSpace(W)};
}
const low=build('low'), {W,north,space}=low;
const hit=(a,b,r=.12)=>space.crosses(new T.Vector3(...a),new T.Vector3(...b),r);

test('Every park span blocks descent, ascent and a side-on crossing through either railing',()=>{
  assert.ok(W.bridges.decks.length>=11);
  for(const {ax,az,bx,bz,yA,yB,w} of W.bridges.decks) {
    const x=(ax+bx)/2,z=(az+bz)/2,y=(yA+yB)/2;
    const l=Math.hypot(bx-ax,bz-az);
    assert.ok(hit([x,y+2,z],[x,y-.6,z]));
    assert.ok(hit([x,y-.6,z],[x,y+2,z]));
    for(const side of [-1,1]) {
      const edge=t=>[x+side*(az-bz)*t/l,y+.66,z+side*(bx-ax)*t/l];
      assert.ok(hit(edge(w/2+.75),edge(w/2-.75)));
    }
  }
});

test('Real water-level gaps remain open beside the central crossing piers',()=>{
  for(const r of [.12,.18]) {
    assert.ok(hit([510,5.8,136],[549,5.8,136],r));
    assert.ok(!hit([510,5.8,124],[549,5.8,124],r));
    assert.ok(!hit([510,19,136],[549,19,136],r));
  }
});

test('Downstream bridge decks have real undersides, with separate stone piers',()=>{
  for(const [id,p] of data.bridges)for(let i=1;i<p.length;i++) {
    const [ax,az]=p[i-1],[bx,bz]=p[i],x=(ax+bx)/2,z=(az+bz)/2;
    const y=W.waterLevel+(id===902937989?.65:id===186428858?7:8.8);
    assert.ok(hit([x,y+2,z],[x,y-.6,z]),String(id));
  }
  const [,p]=data.bridges.find(([id])=>id===186428858);
  const [[x,z],[u,v]]=p;
  const across=t=>{
    const a=x+t*(u-x),b=z+t*(v-z),c=(z-v)/4,d=(u-x)/4;
    return hit([a-c,6,b-d],[a+c,6,b+d]);
  };
  assert.ok(across(.5/Math.ceil(Math.hypot(u-x,v-z)/15)));
  assert.ok(!across(1/Math.ceil(Math.hypot(u-x,v-z)/15)));
});

test('Landmark details and public furniture block swept bodies outside the roof outlines',()=>{
  for (const [x,z] of [[955,136],[963,148],[1074,220],[592,-187]]) {
    const y=W.H(x,z)+2;
    assert.ok(hit([x-.8,y,z],[x+.8,y,z]),'scenery trunk '+x);
  }
  const deck=north.arena.group.position.y;
  const pitch=(x,y,z)=>[466.6+(4*x-z)/Math.sqrt(17),y+deck,-156.5+(x+4*z)/Math.sqrt(17)];
  assert.ok(hit(pitch(-4,7,50),pitch(0,7,50)));
  assert.ok(hit(pitch(0,3,48),pitch(0,3,52)));
  assert.ok(!hit(pitch(0,1,48),pitch(0,1,52)));
  assert.ok(hit([775,24,-144],[793,24,-144]));
  assert.ok(hit([954,24,208],[986,24,208]));
  for(const [x,z] of [[977,156],[822,-148],[841,-137.4]]) {
    const y=W.H(x,z)+2;
    assert.ok(hit([x-.7,y,z],[x+.7,y,z]),[x,z].join());
  }
});

// A polygon centroid can lie outside a concave building. Take the midpoint
// of the widest interior interval on a scan line between adjacent vertex rows.
function interior(poly) {
  const rows=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b);
  for(let k=1;k<rows.length;k++) {
    const z=(rows[k-1]+rows[k])/2, cuts=[];
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
      const [a,b]=poly[j],[c,d]=poly[i];
      if((b>z)!==(d>z))cuts.push(a+(z-b)*(c-a)/(d-b));
    }
    cuts.sort((a,b)=>a-b);
    let width=0,x;
    for(let i=1;i<cuts.length;i+=2) if(cuts[i]-cuts[i-1]>width) {
      width=cuts[i]-cuts[i-1];
      x=cuts[i-1]+width/2;
    }
    if(width>1e-9 && pip(x,z,poly))return {x,z};
  }
}

for(const preset of ['low','high']) test(`${preset} registers and stops a descent through every individual solid`,t=>{
  const {W,space}=preset==='low'?low:build(preset);
  const parkObjects=objectSolids(W);
  const solids=[...W.airColliders,...W.extraSolids,...parkObjects];
  assert.equal(space.count,solids.length);
  let tested=0,degenerate=0;
  for(const [i,b] of solids.entries()) {
    const {poly,top,bottom=-Infinity}=b;
    assert.ok(Number.isFinite(top) && top>bottom,`height at ${i}`);
    assert.ok(poly.length>=3 && poly.every(([x,z])=>Number.isFinite(x+z)));
    const point=interior(poly);
    if(!point) {degenerate++;continue;}
    const p={...point,y:top+1},q={...point,y:(Number.isFinite(bottom)?bottom:top)-1};
    // Isolate each piece as well so stacked walls or railings cannot mask a hole.
    const single=new SolidSpace({airColliders:[b]});
    assert.ok(single.crosses(p,q,0),`isolated prism ${i}`);
    assert.ok(space.crosses(p,q,.12),`world index ${i}`);
    tested++;
  }
  t.diagnostic(`${tested} swept, ${degenerate} degenerate. ${original.length} original, ${W.airColliders.length-original.length} added roofs, ${W.extraSolids.length} detail solids, ${parkObjects.length} park objects.`);
  assert.equal(degenerate,0);
});

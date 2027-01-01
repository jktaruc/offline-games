import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fitGumSprays } from '../js/ronin-vegetation/foliage.js';

test('Vertical sprays sharing a twig fan out around it and retain a common attachment', () => {
  const canopy=new T.BufferGeometry(), twig=new T.BufferGeometry();
  const position=[], uv=[], index=[];
  // Force the degenerate bearing case with perfect vertical cards.
  for (let i=0;i<32;i++) {
    const angle=i*Math.PI/16, x=Math.cos(angle), z=Math.sin(angle);
    position.push(-x,8,-z, x,8,z, -x,10,-z, x,10,z);
    uv.push(0,0, 1,0, 0,1, 1,1);
    index.push(...[0,1,2, 2,1,3].map(j=>4*i+j));
  }
  canopy.setAttribute('position',new T.Float32BufferAttribute(position,3));
  canopy.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  canopy.setIndex(index);
  canopy.computeVertexNormals();
  const anchor=new T.Vector3(.05,10,.1);
  twig.setFromPoints([anchor]);
  const crown=fitGumSprays(T,canopy,twig);
  const { position:p, normal:n }=crown.attributes;
  const mid=i=>new T.Vector3().fromBufferAttribute(p,i)
    .lerp(new T.Vector3().fromBufferAttribute(p,i+1),.5);
  const sectors=new Set();
  let hanging=0, lateral=0;
  for (let i=0;i<p.count;i+=4) {
    const foot=mid(i+2), heading=mid(i).sub(foot).normalize();
    assert.ok(foot.distanceTo(anchor)<1e-5);
    assert.ok(Math.abs(heading.dot(new T.Vector3().fromBufferAttribute(n,i)))<1e-5);
    sectors.add(Math.floor(Math.atan2(heading.z,heading.x)*2/Math.PI));
    if (heading.y<-.72) hanging++;
    if (heading.y>-.28) lateral++;
  }
  assert.equal(sectors.size,4);
  assert.ok(hanging>=4 && lateral>=4);
  assert.deepEqual(fitGumSprays(T,canopy,twig).attributes.position.array,p.array);
});

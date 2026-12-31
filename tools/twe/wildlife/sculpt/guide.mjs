// Pose the existing hero at full span. Blender uses this as an editable
// fitting guide for the shoulders, throat, abdomen and flight surfaces.
import { writeFileSync } from 'node:fs';
import { Scene, Matrix4, Vector3 } from '../../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../../../through-wild-eyes-definitive/js/portrait.js';

const [id, path] = process.argv.slice(2);
const m = portrait(new Scene(), { id });
for (let i=0; i<64; i++)
  m.pose({ time:i/60, dt:1/60, first:false, mode:'fly', speed:8,
    roll:0, pitch:0, flare:0, rest:false, flapping:false });
m.root.updateMatrixWorld(true);
const origin = m.spine || m.root.getObjectByName('Pip chest');
const inv = new Matrix4().copy(origin.matrixWorld).invert();
const meshes = [];
m.root.traverseVisible(o => {
  if (!o.isMesh || o.parent===origin && o.name!=='patagium') return;
  const tr = new Matrix4().multiplyMatrices(inv,o.matrixWorld);
  const g=o.geometry, a=g.attributes;
  const pos=[], uv=[], colour=[];
  const p=new Vector3();
  for(let j=0; j<a.position.count; j++) {
    o.getVertexPosition(j,p);
    pos.push(p.applyMatrix4(tr).toArray());
    uv.push([a.uv.getX(j),a.uv.getY(j)]);
    colour.push([a.color.getX(j),a.color.getY(j),a.color.getZ(j),a.surface.getX(j)]);
  }
  meshes.push({ name:o.name||o.parent.name||'Plumage',pos,uv,colour,triangles:Array.from(g.index.array) });
});
writeFileSync(path,JSON.stringify(meshes));

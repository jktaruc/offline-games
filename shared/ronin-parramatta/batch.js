import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const { BufferGeometryUtils } = THREE;

// Merge the direct mesh children of a static group into one mesh per material (the bridges: about 600 small boxes,
// up to 96 draw calls for about 1,150 triangles). Walking and collision use the bridge deck data, not these meshes.
export function mergeStatic(group) {
  if (!group) return 0;
  const by = new Map(), keep = [];
  for (const c of group.children) {
    if (!c.isMesh || c.isInstancedMesh || c.children.length || Array.isArray(c.material)) { keep.push(c); continue; }
    c.updateMatrix(); const geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); geo.applyMatrix4(c.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    const e = by.get(c.material) || { geos: [], cast: false, recv: false }; e.geos.push(geo); e.cast ||= c.castShadow; e.recv ||= c.receiveShadow; by.set(c.material, e);
  }
  let n = 0;
  for (const [mat, e] of by) {
    if (e.geos.length < 2) continue;
    const merged = BufferGeometryUtils.mergeGeometries(e.geos, false); if (!merged) continue;
    const m = new THREE.Mesh(merged, mat); m.castShadow = e.cast; m.receiveShadow = e.recv; m.name = (group.name || 'merged') + '-merged'; n++;
    for (const c of [...group.children]) if (c.isMesh && c.material === mat && !keep.includes(c)) { group.remove(c); c.geometry.dispose(); }
    group.add(m);
  }
  for (const g of by.values()) for (const geo of g.geos) if (!geo.attributes.position) geo.dispose();
  return n;
}

// Batch the distant town in neighbourhoods. Keep roof caps, shadow
// casters and solid raycast walls distinct, including their collision tag.
// The park's footprint, flight and height queries use independent data.
export function batchDistrict(group) {
  const blocks=new Map();
  for(const mesh of group.children){
    if(!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length)continue;
    const geo=mesh.geometry;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const {x,z}=geo.boundingSphere.center;
    const key=[Math.floor(x/270),Math.floor(z/270),mesh.material.id,mesh.castShadow,
      mesh.receiveShadow,mesh.userData.collide].join('/');
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push(mesh);
  }
  for(const parts of blocks.values()){
    if(parts.length<2)continue;
    const section=new THREE.Group();
    section.add(...parts);
    mergeStatic(section);
    for(const mesh of [...section.children]){
      mesh.userData.collide=parts[0].userData.collide;
      group.add(mesh);
    }
  }
}

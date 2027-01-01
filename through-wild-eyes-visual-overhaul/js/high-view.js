// The two static height fields share edges and overlap at the boundary of
// the detailed slice. Keep the original normals, UVs and triangle order.
// Only the index prefix submitted to the GPU changes with the camera.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function terrainView(mesh) {
  const geometry = mesh.geometry, position = geometry.getAttribute('position');
  const index = geometry.index, source = index.array.slice();
  // A row may skip the slice or end halfway through a tile. Group actual
  // triangles, expanding each box to include all three corners uphill and
  // across boundaries. Keep references to contiguous runs for fast copies.
  const side = 16 * (position.getX(1) - position.getX(0));
  const cells = new Map(), runs = [], point = new T.Vector3();
  let last;
  for (let i = 0; i < source.length; i += 3) {
    const x = Math.floor(position.getX(source[i]) / side);
    const z = Math.floor(position.getZ(source[i]) / side);
    const key = z * 65536 + x;
    let cell = cells.get(key);
    if (!cell) {
      cell = { box: new T.Box3(), visible: true };
      cells.set(key, cell);
    }
    if (last?.cell !== cell) {
      last = { cell, start: i, end: i };
      runs.push(last);
    }
    last.end += 3;
    for (let k = i; k < i + 3; k++)
      cell.box.expandByPoint(point.fromBufferAttribute(position, source[k]));
  }
  const tiles = Array.from(cells.values());
  for (const tile of tiles) tile.box.expandByScalar(.05);
  for (const run of runs) run.indices = source.subarray(run.start, run.end);
  index.setUsage(T.DynamicDrawUsage);
  const frustum = new T.Frustum(), clip = new T.Matrix4();
  return viewProjection => {
    // Only receiver meshes use this path. Never trim off-camera casters.
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(viewProjection, mesh.matrixWorld));
    let dirty = false;
    for (const tile of tiles) {
      const visible = mesh.castShadow || frustum.intersectsBox(tile.box);
      if (visible !== tile.visible) { dirty = true; tile.visible = visible; }
    }
    if (!dirty) return;
    let count = 0;
    for (const run of runs) {
      if (!run.cell.visible) continue;
      index.array.set(run.indices, count);
      count += run.indices.length;
    }
    geometry.setDrawRange(0, count);
    index.clearUpdateRanges();
    if (count) {
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
  };
}

function uploadPrefix(attribute, count) {
  attribute.clearUpdateRanges();
  if (count) attribute.addUpdateRange(0, count * attribute.itemSize);
}

// Instancing normally tests the union of hundreds of trees against the
// light camera. Partition each existing matrix buffer in place, keeping
// every tree in the colour pass. A shadow draw only uses the front slice.
// Never use the viewer's frustum to decide which trees can cast a shadow.
export function treeCasters(mesh, light) {
  const geometry=mesh.geometry;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const source=geometry.boundingSphere;
  const matrix=new T.Matrix4(), sphere=new T.Sphere();
  let full=0, casters=0;
  mesh.onBeforeShadow=(_r,_o,_eye,camera)=>{
    full=mesh.count;
    if(camera===light.camera)mesh.count=casters;
  };
  mesh.onAfterShadow=()=>{mesh.count=full;};
  return ()=>{
    const frustum=light.getFrustum(), data=mesh.instanceMatrix.array;
    casters=0;
    let moved=false;
    for(let i=0;i<mesh.count;i++){
      const offset=16*i;
      matrix.fromArray(data,offset).premultiply(mesh.matrixWorld);
      sphere.copy(source).applyMatrix4(matrix);
      sphere.radius+=1.5; // allowance for wind and droop at the canopy edge
      if(!frustum.intersectsSphere(sphere))continue;
      const dest=16*casters++;
      if(dest===offset)continue;
      for(let k=0;k<16;k++){
        const old=data[dest+k];
        data[dest+k]=data[offset+k];
        data[offset+k]=old;
      }
      moved=true;
    }
    if(moved){
      uploadPrefix(mesh.instanceMatrix,mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
    }
    return casters;
  };
}

// The bundled GTAO supports reconstructing normals from linearised depth.
// Use the real colour pass, including cutouts, deformed wings and wind.
// The default override pass treated every transparent leaf as solid wood.
export function shareDepth(world) {
  const ao=world.aoPass, c=world.composer;
  if(!ao?.setGBuffer || !c?.readBuffer.depthTexture || !c.writeBuffer.depthTexture)return;
  ao.setGBuffer(c.readBuffer.depthTexture,null);
  return ()=>{
    const depth=c.readBuffer.depthTexture;
    if(depth===ao.depthTexture)return;
    // Only the texture changes on a swap, never shader defines.
    ao.depthTexture=depth;
    for(const material of [ao.gtaoMaterial,ao.pdMaterial,ao.depthRenderMaterial])
      material.uniforms.tDepth.value=depth;
  };
}

export function highView(world, colony, food) {
  const { scene, camera, atmo } = world;
  const terrain = ['terrain-slice', 'terrain-park'].map(name => terrainView(scene.getObjectByName(name)));
  const projection = new T.Matrix4(), frustum = new T.Frustum();
  // The opaque sky sits at the far plane. Shade only the gaps left by
  // solid geometry, still before transparent water effects and clouds.
  atmo.sky.renderOrder = 1000;
  // Refresh shadows only once per exposure, including Photo captures.
  atmo.sun.shadow.autoUpdate = false;
  const fitShadow = shadowWindow(atmo.sun);
  const { trees } = world;
  const batches = trees.meshes.flat().flatMap(({ bark, leaves }) => [bark, leaves]);
  const casters=batches.filter(m=>m.castShadow && m.geometry.attributes.position)
    .map(m=>treeCasters(m,atmo.sun.shadow));
  batches.push(trees.imp);
  const bindDepth=shareDepth(world);
  return (shotFocus) => {
    bindDepth?.();
    atmo.sun.shadow.needsUpdate = true;
    fitShadow(camera);
    for(const partition of casters)partition();
    // The park reuses fixed-capacity buffers. Only the newly populated
    // prefixes matter, even when turning from a dense canopy to the sky.
    if (trees.acc === 0) {
      for (const mesh of batches) uploadPrefix(mesh.instanceMatrix, mesh.count);
      uploadPrefix(trees.impCell, trees.imp.count);
    }
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const update of terrain) update(projection);
    frustum.setFromProjectionMatrix(projection);
    for (const mesh of food.children) mesh.userData.foodView?.(frustum);
    colony.cull(camera,shotFocus);
  };
}

// Each food patch has its own stable range in userData.base, used by
// Vision and by the simulation. Pack a separate running list for drawing
// so simply looking away never changes the supply at a feeding site.
export function foodView(mesh, nodes) {
  const { geometry, instanceColor, instanceMatrix } = mesh;
  const base = mesh.userData.base, colors = instanceColor?.array.slice();
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const scratch = new T.Box3();
  const patches = nodes.map(node => {
    const box = new T.Box3();
    for (let i = 0; i < node.per; ++i)
      box.union(scratch.copy(geometry.boundingBox).applyMatrix4(base[node.first + i]));
    return { node, box: box.expandByScalar(.02), count: -1 };
  });
  return frustum => {
    let dirty = false;
    for (const patch of patches) {
      const { node } = patch;
      const count = frustum.intersectsBox(patch.box) ? Math.ceil(node.per * node.uses / node.max) : 0;
      if (count !== patch.count) { patch.count = count; dirty = true; }
    }
    if (!dirty) return;
    mesh.count = 0;
    for (const { node, count } of patches) {
      for (let k = node.first; k < node.first + count; ++k) {
        if (colors) instanceColor.setXYZ(mesh.count, colors[k*3], colors[k*3+1], colors[k*3+2]);
        mesh.setMatrixAt(mesh.count++, base[k]);
      }
    }
    if (!mesh.count) return;
    uploadPrefix(instanceMatrix, mesh.count);
    instanceMatrix.needsUpdate = true;
    if (instanceColor) {
      uploadPrefix(instanceColor, mesh.count);
      instanceColor.needsUpdate = true;
    }
  };
}

// Restrict shadow rasterisation to texels the camera can sample. Unlike
// culling casters with the eye camera, this still includes shadows from
// trees behind the player. A directional light has an orthographic map,
// so its projected extrema are always among the eight frustum corners.
export function shadowWindow(sun) {
  const corner = new T.Vector3(), bounds = new T.Box3();
  const toLight = new T.Matrix4();
  return camera => {
    const { shadow } = sun, { map } = shadow;

    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    shadow.updateMatrices(sun);
    if (!map) return; // The frustum is needed even before allocation.
    toLight.multiplyMatrices(shadow.matrix, camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    bounds.makeEmpty();
    for (let i = 0; i < 8; ++i) {
      corner.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1);
      bounds.expandByPoint(corner.applyMatrix4(toLight));
    }
    // Leave a border for normal bias, PCF, bilinear taps and rounding.
    const pad = 4 + Math.ceil(shadow.radius + Math.abs(shadow.normalBias) *
      map.width / (shadow.camera.right - shadow.camera.left));
    const x = Math.max(0, Math.floor(bounds.min.x * map.width) - pad);
    const y = Math.max(0, Math.floor(bounds.min.y * map.height) - pad);
    const right = Math.min(map.width, Math.ceil(bounds.max.x * map.width) + pad);
    const top = Math.min(map.height, Math.ceil(bounds.max.y * map.height) + pad);
    map.scissorTest = right > x && top > y &&
      (x !== 0 || y !== 0 || right < map.width || top < map.height);
    if (map.scissorTest) map.scissor.set(x, y, right - x, top - y);
  };
}

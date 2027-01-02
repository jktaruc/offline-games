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
  const cells = new Map(), starts = [], ids = [], point = new T.Vector3();
  let last;
  for (let i = 0; i < source.length; i += 3) {
    const x = Math.floor(position.getX(source[i]) / side);
    const z = Math.floor(position.getZ(source[i]) / side);
    const key = z * 65536 + x;
    let cell = cells.get(key);
    if (!cell) {
      cell = { box: new T.Box3(), id: cells.size, first: starts.length };
      cells.set(key, cell);
    }
    if (last !== cell) {
      last = cell;
      cell.last = starts.length;
      starts.push(i);
      ids.push(cell.id);
    }
    for (let k = i; k < i + 3; k++)
      cell.box.expandByPoint(point.fromBufferAttribute(position, source[k]));
  }
  const tiles = Array.from(cells.values());
  for (const tile of tiles) tile.box.expandByScalar(.05);
  starts.push(source.length);
  // A row crosses many neighbouring visible tiles. Keep a compact run
  // table, so a contiguous strip costs one copy instead of one per tile.
  const offsets = new Uint32Array(starts), owners = new Uint32Array(ids);
  const active = new Uint8Array(tiles.length).fill(1);
  // packed[i] is the output offset before run i. A changed tile affects
  // later rows only until the old and new output offsets agree again.
  const packed = offsets.slice();
  index.setUsage(T.DynamicDrawUsage);
  const frustum = new T.Frustum(), clip = new T.Matrix4(), previous = new T.Matrix4();
  let caster;
  return viewProjection => {
    // Only receiver meshes use this path. Never trim off-camera casters.
    clip.multiplyMatrices(viewProjection, mesh.matrixWorld);
    if (caster === mesh.castShadow && previous.equals(clip)) return;
    previous.copy(clip);
    caster = mesh.castShadow;
    frustum.setFromProjectionMatrix(clip);
    let first = owners.length, last = -1;
    for (const tile of tiles) {
      const visible = +(mesh.castShadow || frustum.intersectsBox(tile.box));
      if (visible === active[tile.id]) continue;
      first = Math.min(first, tile.first);
      last = Math.max(last, tile.last);
      active[tile.id] = visible;
    }
    if (last < 0) return;
    let count = packed[first], start = -1;
    for (let i = first; i < owners.length; i++) {
      if (active[owners[i]]) {
        if (start < 0) start = offsets[i];
        count += offsets[i+1] - offsets[i];
      }
      const done = i >= last && count === packed[i+1];
      if (start >= 0 && (done || !active[owners[i+1]])) {
        const end = offsets[i+1];
        index.array.set(source.subarray(start,end), count - (end-start));
        start = -1;
      }
      if (done) break;
      packed[i+1] = count;
    }
    geometry.setDrawRange(0, packed[owners.length]);
    if (count <= packed[first]) return;
    // A second view can be prepared before the previous upload is
    // consumed (resize, Photo). Keep any still-pending prefix intact.
    const pending = index.updateRanges[0];
    const from = pending ? Math.min(pending.start,packed[first]) : packed[first];
    const to = pending ? Math.max(count,pending.start+pending.count) : count;
    index.clearUpdateRanges();
    index.addUpdateRange(from,to-from);
    index.needsUpdate = true;
  };
}

function uploadPrefix(attribute, count) {
  attribute.clearUpdateRanges();
  if (count) attribute.addUpdateRange(0, count * attribute.itemSize);
}

// The shared park fills each buffer from a loose sphere every 300 ms.
// Partition the original matrices without losing the tail. Even if the eye
// moves before the next refill, a tree can re-enter immediately. Place the
// smaller pass first, the shared entries next, and rejected entries last.
export function treeCasters(mesh, light) {
  const geometry=mesh.geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const matrix=new T.Matrix4(), box=new T.Box3();
  const centre=geometry.boundingBox.getCenter(new T.Vector3());
  const half=geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5);
  const size=new T.Vector3();
  const flags=new Uint8Array(mesh.instanceMatrix.count);
  const scratch=new Float32Array(mesh.instanceMatrix.array.length);
  const sizes=new Uint32Array(4), offsets=new Uint32Array(4);
  let full=0, casters=0, colour=0;
  mesh.onBeforeShadow=(_r,_o,_eye,camera)=>{
    full=mesh.count;
    if(camera===light.camera)mesh.count=casters;
  };
  mesh.onAfterShadow=()=>{mesh.count=full;};
  mesh.onBeforeRender=()=>{full=mesh.count;mesh.count=colour;};
  mesh.onAfterRender=()=>{mesh.count=full;};
  return (eye,refresh=true)=>{
    const sun=light.getFrustum(), data=mesh.instanceMatrix.array;
    sizes.fill(0);
    for(let i=0;i<mesh.count;i++){
      matrix.fromArray(data,i*16).premultiply(mesh.matrixWorld);
      // Tree transforms are affine. Transform the centre once and project
      // the three half-axes onto each world axis. This is the same padded
      // box as transforming all eight corners, including rotated trees.
      const e=matrix.elements;
      size.set(
        Math.abs(e[0])*half.x+Math.abs(e[4])*half.y+Math.abs(e[8])*half.z+1.5,
        Math.abs(e[1])*half.x+Math.abs(e[5])*half.y+Math.abs(e[9])*half.z+1.5,
        Math.abs(e[2])*half.x+Math.abs(e[6])*half.y+Math.abs(e[10])*half.z+1.5);
      box.min.copy(centre).applyMatrix4(matrix);
      box.max.copy(box.min).add(size);
      box.min.sub(size);
      // 0 = outside both, 1 = eye only, 2 = sunlight only, 3 = both.
      flags[i]=(!eye||eye.intersectsBox(box)?1:0) | (refresh&&sun.intersectsBox(box)?2:0);
      sizes[flags[i]]++;
    }
    const first=sizes[1]<sizes[2]?1:2;
    offsets[first]=0;
    offsets[3]=sizes[first];
    offsets[3-first]=sizes[first]+sizes[3];
    offsets[0]=mesh.count-sizes[0];
    colour=first===1?sizes[1]+sizes[3]:offsets[0];
    casters=first===2?sizes[2]+sizes[3]:offsets[0];
    let dirty=false;
    for(let i=0;i<mesh.count;i++){
      const dest=16*offsets[flags[i]]++;
      if(dest===16*i)continue;
      if(!dirty){
        scratch.set(data.subarray(0,16*mesh.count));
        dirty=true;
      }
      for(let k=0;k<16;k++)data[dest+k]=scratch[16*i+k];
    }
    if(dirty){
      uploadPrefix(mesh.instanceMatrix,mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
    }
    return casters;
  };
}

// Keep a complete 2048px map for a stationary camera. Shadows can be
// shared across a few consecutive exposures, but never across a cut,
// projection change, appreciable sun movement or a photographic capture.
// The matrix and its texture are a pair. Do not refit on a reused frame.
export function restShadows(sun) {
  const eye=new T.Vector3(), turn=new T.Quaternion(), projection=new T.Matrix4();
  const source=new T.Vector3(), target=new T.Vector3();
  let age=Infinity, last=null, map=null;
  return (camera,dt,station)=>{
    age+=dt;
    const shadow=sun.shadow;
    if(station && station===last && map && shadow.map===map && age<.099 &&
        !shadow.needsUpdate && eye.distanceToSquared(camera.position)<.0025 &&
        Math.abs(turn.dot(camera.quaternion))>.99998 && projection.equals(camera.projectionMatrix) &&
        source.distanceToSquared(sun.position)<.025 && target.distanceToSquared(sun.target.position)<.025)
      return false;
    age=0;last=station;map=shadow.map;
    eye.copy(camera.position);turn.copy(camera.quaternion);
    projection.copy(camera.projectionMatrix);
    source.copy(sun.position);target.copy(sun.target.position);
    shadow.needsUpdate=true;
    return true;
  };
}

// GTAO reconstructs a normal from nine depths. The Poisson filter was
// doing that work again at its centre and at each of twelve neighbours.
// Store the signed normal with the scalar AO in the existing half-float
// target. Read normals by texel so a branch edge never blends with sky.
// AO itself stays bilinear. Keep both passes stock if either layout changes.
export function packAmbientNormals(ao) {
  const {gtaoMaterial:shade,pdMaterial:filter,gtaoRenderTarget:target}=ao;
  if(!target || target.texture.format!==T.RGBAFormat ||
      target.texture.type!==T.HalfFloatType ||
      filter.uniforms.tDiffuse.value!==target.texture ||
      shade.defines.NORMAL_VECTOR_TYPE!==0 || filter.defines.NORMAL_VECTOR_TYPE!==0 ||
      !shade.fragmentShader.includes('gl_FragColor = FRAGMENT_OUTPUT;') ||
      !shade.fragmentShader.includes('vec3 viewNormal = getViewNormal(vUv);'))return false;
  const edits=[
    ['vec3 sampleNormal = getViewNormal(sampleUv);',`
      if(sampleDepth>=1.)return;
      ivec2 size=textureSize(tDiffuse,0);
      ivec2 point=clamp(ivec2(sampleUv*vec2(size)),ivec2(0),size-1);
      vec3 sampleNormal=texelFetch(tDiffuse,point,0).gba;`],
    ['vec3 neighborColor = sampleTexel.rgb;', 'vec3 neighborColor = sampleTexel.rrr;'],
    ['vec3 viewNormal = getViewNormal(vUv);','vec3 viewNormal = textureLod(tDiffuse,vUv,0.).gba;'],
    ['vec3 center = texel.rgb;', 'vec3 center = texel.rrr;'],
    ['vec3 denoised = texel.rgb;', 'vec3 denoised = texel.rrr;']
  ];
  if(edits.some(([key])=>!filter.fragmentShader.includes(key)))return false;
  shade.fragmentShader=shade.fragmentShader.replace('gl_FragColor = FRAGMENT_OUTPUT;',
    'gl_FragColor = vec4(ao,viewNormal);');
  for(const [key,value] of edits)filter.fragmentShader=filter.fragmentShader.replace(key,value);
  shade.needsUpdate=filter.needsUpdate=true;
  return true;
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
  const fitShadow = shadowWindow(atmo.sun), refreshShadow=restShadows(atmo.sun);
  const { trees } = world;
  const batches = trees.meshes.flat().flatMap(({ bark, leaves }) => [bark, leaves]);
  const casters=batches.filter(m=>m.castShadow && m.geometry.attributes.position)
    .map(m=>treeCasters(m,atmo.sun.shadow));
  batches.push(trees.imp);
  const bindDepth=shareDepth(world);
  if(bindDepth)packAmbientNormals(world.aoPass);
  return (shotFocus,dt=0,station=null) => {
    bindDepth?.();
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    const refresh=refreshShadow(camera,dt,station);
    if(refresh)fitShadow(camera,station ? 32 : 0);
    for(const partition of casters)partition(frustum,refresh);
    // The park reuses fixed-capacity buffers. Only the newly populated
    // prefixes matter, even when turning from a dense canopy to the sky.
    if (trees.acc === 0) {
      for (const mesh of batches) uploadPrefix(mesh.instanceMatrix, mesh.count);
      uploadPrefix(trees.impCell, trees.imp.count);
    }
    for (const update of terrain) update(projection);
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
  return (camera,margin=0) => {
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
    const pad = 4 + margin + Math.ceil(shadow.radius + Math.abs(shadow.normalBias) *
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

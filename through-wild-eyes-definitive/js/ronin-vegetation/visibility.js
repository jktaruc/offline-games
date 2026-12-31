// Regroup grid quads into blocks. One dynamic index buffer per terrain mesh,
// with unchanged positions, UVs, normals and world-space sampling. The camera
// normally sees only a fraction of the two full park heightfields.
function gridBlocks(T, geometry) {
  const index = geometry.index,
    p = geometry.attributes.position;
  if (!index || !index.count || geometry.drawRange.start || geometry.drawRange.count < index.count)
    return null;
  const data = index.array;
  const stride = data[1] - data[0];
  // Don't guess a topology if the host switches away from its regular grid.
  if (stride < 2 || stride >= p.count || index.count % 6) return null;
  const blockWidth = 8,
    // Coarser grids span many metres per step. Shorter blocks keep
    // triangles behind the player out of the draw on these grids.
    blockHeight = Math.abs(p.getX(1) - p.getX(0)) >= 4 ? 8 : 16;
  // Keep compact bounds per cell and a single scratch Box3. Empty cells
  // (including the large hole underneath the park slice) are never drawn.
  const across = Math.ceil(stride / blockWidth),
    cells = across * Math.ceil(p.count / (stride * blockHeight)),
    bounds = new Float32Array(cells * 6),
    active = new Uint8Array(cells),
    box = new T.Box3(),
    point = new T.Vector3();
  const blockOf = (a) =>
    Math.floor(a / (stride * blockHeight)) * across + Math.floor((a % stride) / blockWidth);
  let spans = 0,
    last = -1;
  for (let j = 0; j < data.length; j += 6) {
    const a = data[j],
      b = a + 1,
      d = a + stride;
    if (
      d + 1 >= p.count ||
      a % stride === stride - 1 ||
      data[j + 1] !== d ||
      data[j + 2] !== b ||
      data[j + 3] !== b ||
      data[j + 4] !== d ||
      data[j + 5] !== d + 1
    )
      return null;
    const id = blockOf(a);
    if (id !== last || data[j - 6] + 1 !== a) spans++;
    last = id;
    if (active[id]) {
      box.min.fromArray(bounds, id * 6);
      box.max.fromArray(bounds, id * 6 + 3);
    } else {
      box.makeEmpty();
      active[id] = 1;
    }
    box.expandByPoint(point.fromBufferAttribute(p, a));
    box.expandByPoint(point.fromBufferAttribute(p, b));
    box.expandByPoint(point.fromBufferAttribute(p, d));
    box.expandByPoint(point.fromBufferAttribute(p, d + 1));
    box.min.toArray(bounds, id * 6);
    box.max.toArray(bounds, id * 6 + 3);
  }
  // Store the original row order as (cell, start, end) spans. It doubles
  // as the restoration data, so there is no second copy for teardown.
  const strips = new Uint32Array(spans * 3);
  let next = 0;
  for (let j = 0; j < data.length; j += 6) {
    const a = data[j],
      id = blockOf(a);
    if (next && strips[next - 3] === id && strips[next - 1] === a) strips[next - 1]++;
    else {
      strips[next++] = id;
      strips[next++] = a;
      strips[next++] = a + 1;
    }
  }
  const range = { ...geometry.drawRange },
    usage = index.usage;
  function compact(restore) {
    count = 0;
    for (let i = 0; i < strips.length; i += 3)
      if (restore || active[strips[i]] === 2) {
        for (let a = strips[i + 1]; a < strips[i + 2]; a++) emit(a);
      }
  }
  index.setUsage(T.DynamicDrawUsage);
  let count = 0,
    ready = false;
  function emit(a) {
    data[count++] = a;
    data[count++] = a + stride;
    data[count++] = a + 1;
    data[count++] = a + 1;
    data[count++] = a + stride;
    data[count++] = a + stride + 1;
  }
  function upload() {
    index.clearUpdateRanges();
    if (count) index.addUpdateRange(0, count);
    index.needsUpdate = true;
    geometry.setDrawRange(0, count);
  }
  return {
    full: index.count / 3,
    update(frustum) {
      let changed = !ready;
      for (let i = 0; i < cells; i++) {
        if (!active[i]) continue;
        box.min.fromArray(bounds, i * 6);
        box.max.fromArray(bounds, i * 6 + 3);
        box.expandByScalar(0.25);
        const state = frustum.intersectsBox(box) ? 2 : 1;
        if (state !== active[i]) {
          active[i] = state;
          changed = true;
        }
      }
      if (changed) {
        compact(false);
        upload();
        ready = true;
      }
      return count / 3;
    },
    dispose() {
      compact(true);
      index.setUsage(usage);
      upload();
      geometry.setDrawRange(range.start, range.count);
    },
  };
}
export function terrainVisibility(T, surfaces) {
  const grids = surfaces.map((g) => gridBlocks(T, g)).filter(Boolean);
  const clip = new T.Matrix4(),
    frustum = new T.Frustum(),
    previous = new T.Matrix4();
  let submitted = null;
  return {
    full: grids.reduce((n, g) => n + g.full, 0),
    update(camera) {
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      // Exact matrix comparison includes FOV, aspect and camera cuts.
      if (submitted !== null && previous.equals(clip)) return submitted;
      previous.copy(clip);
      frustum.setFromProjectionMatrix(clip);
      let n = 0;
      for (const grid of grids) n += grid.update(frustum);
      submitted = n;
      return n;
    },
    dispose() {
      for (const grid of grids) grid.dispose();
    },
  };
}

// The park chooses an LOD for the whole tree. A low, downward-looking
// camera can still miss the entire crown or see only a strip of trunk.
// Bound whole triangles by height, including triangles spanning two bands.
// Low has no shadow pass. Never filter casters against the viewing camera.
export function lowStand(T, mesh, leaves) {
  const pos = mesh.geometry.attributes.position,
    ix = mesh.geometry.index;
  if (mesh.castShadow || !pos || !ix?.count || ix.count % 3) return null;
  const bands = new Map(),
    p = new T.Vector3();
  for (let j = 0; j < ix.count; j += 3) {
    const key = Math.floor(pos.getY(ix.getX(j)) / 3);
    let box = bands.get(key);
    if (!box) bands.set(key, (box = new T.Box3()));
    for (let k = j; k < j + 3; k++) box.expandByPoint(p.fromBufferAttribute(pos, ix.getX(k)));
  }
  const bounds = [...bands.values()];
  for (const b of bounds) {
    const width = Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z));
    // In model space, include the shader's lean, droop and flutter.
    // Above the design wind range bypass the filter entirely.
    const lift = leaves ? 0.86 + 0.061 * width : 0.05;
    const height = Math.max(0, b.max.y + lift);
    const sway = height * height * (leaves ? 0.0016 : 0.0009) * 0.85 * 3;
    const reach = 0.75 + 0.11 * width + sway + (leaves ? 0.19 + 0.064 * width : 0);
    b.expandByVector(new T.Vector3(reach, lift, reach));
  }
  const m = new T.Matrix4(),
    box = new T.Box3(),
    attr = mesh.instanceMatrix;
  let original = new Float32Array(0),
    count = 0,
    selection = new Int32Array(0),
    primed = false;
  return {
    update(frustum, refresh) {
      if (refresh) {
        count = mesh.count;
        if (selection.length < count) {
          const capacity = Math.max(count, selection.length * 2, 4);
          original = new Float32Array(capacity * 16);
          selection = new Int32Array(capacity);
        }
        original.set(attr.array.subarray(0, count * 16));
      }
      // Allow the host to upload each species once on first encounter.
      // Delaying this until an edge barely enters view can hitch mid-pan.
      if (count && !primed) {
        frustum = null;
        primed = true;
      }
      let kept = 0,
        dirty = refresh;
      for (let i = 0; i < count; i++) {
        m.fromArray(original, i * 16);
        let visible = !frustum;
        if (!visible)
          for (const b of bounds) {
            if (frustum.intersectsBox(box.copy(b).applyMatrix4(m))) {
              visible = true;
              break;
            }
          }
        if (!visible) continue;
        if (refresh ? i !== kept : kept >= mesh.count || selection[kept] !== i) {
          for (let k = 0; k < 16; k++) attr.array[kept * 16 + k] = original[i * 16 + k];
          dirty = true;
        }
        selection[kept++] = i;
      }
      if (dirty && kept) {
        // The host already marked a new LOD buffer for upload.
        if (!refresh) attr.needsUpdate = true;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, kept * 16);
      }
      mesh.count = kept;
    },
    restore() {
      if (count) {
        attr.array.set(original.subarray(0, count * 16));
        attr.clearUpdateRanges();
        mesh.count = count;
        attr.needsUpdate = true;
      }
    },
  };
}

// The park writes a complete stand every LOD update. Group likely casters
// first in the same instance buffer, then recheck the tail at draw time
// against the actual shadow camera. A stale prediction only costs work.
// The colour pass and GTAO always receive the full set.
export function casterPrefix(T, mesh) {
  const geo = mesh.geometry;
  if (
    !mesh.castShadow ||
    mesh.instanceColor ||
    mesh.customDepthMaterial ||
    Object.values(geo.attributes).some((a) => a.isInstancedBufferAttribute)
  )
    return null;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const local = geo.boundingSphere;
  if (!local || !Number.isFinite(local.radius)) return null;
  const before = mesh.onBeforeShadow,
    after = mesh.onAfterShadow;
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    instance = new T.Matrix4();
  const ball = new T.Sphere(),
    buffer = mesh.instanceMatrix;
  let pairs = new Uint32Array(0),
    swaps = 0,
    saved = -1;
  function exchange(i, j) {
    const data = buffer.array;
    for (let k = 0; k < 16; k++) {
      const a = i * 16 + k,
        b = j * 16 + k,
        x = data[a];
      data[a] = data[b];
      data[b] = x;
    }
  }
  function inside(i) {
    mesh.getMatrixAt(i, instance);
    instance.premultiply(mesh.matrixWorld);
    ball.copy(local).applyMatrix4(instance);
    // Three's standard depth shader uses the unbent source positions.
    // Include a small guard for the projected edges of a shadow texel.
    ball.radius += 0.25;
    return frustum.intersectsSphere(ball);
  }
  mesh.onBeforeShadow = function (renderer, object, view, camera, geometry, material, group) {
    before.call(this, renderer, object, view, camera, geometry, material, group);
    if (
      !camera?.isOrthographicCamera ||
      !material?.isMeshDepthMaterial ||
      this.customDepthMaterial ||
      this.geometry !== geo
    )
      return;
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    saved = this.count;
    while (this.count && !inside(this.count - 1)) this.count--;
  };
  mesh.onAfterShadow = function (...args) {
    if (saved !== -1) this.count = saved;
    saved = -1;
    after.apply(this, args);
  };
  return {
    refresh(prediction) {
      swaps = 0;
      if (!prediction || mesh.count < 2) return;
      frustum.copy(prediction);
      if (pairs.length < mesh.count) pairs = new Uint32Array(Math.max(8, mesh.count, pairs.length * 2));
      let first = 0,
        last = mesh.count - 1;
      while (first < last) {
        if (inside(first)) {
          first++;
          continue;
        }
        if (!inside(last)) {
          last--;
          continue;
        }
        pairs[swaps++] = first;
        pairs[swaps++] = last;
        exchange(first++, last--);
      }
    },
    dispose(restoreOrder) {
      mesh.onBeforeShadow = before;
      mesh.onAfterShadow = after;
      if (restoreOrder && swaps) {
        for (let i = swaps - 2; i >= 0; i -= 2) exchange(pairs[i], pairs[i + 1]);
        buffer.needsUpdate = true;
      }
    },
  };
}

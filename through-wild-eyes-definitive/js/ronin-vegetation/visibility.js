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

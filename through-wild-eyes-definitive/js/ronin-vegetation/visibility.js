// Regroup grid quads into blocks. One dynamic index buffer per terrain mesh,
// with unchanged positions, UVs, normals and world-space sampling. The camera
// normally sees only a fraction of the two full park heightfields.
function gridBlocks(T, geometry) {
  const index = geometry.index,
    p = geometry.attributes.position;
  if (!index || !index.count || geometry.drawRange.start || geometry.drawRange.count < index.count)
    return null;
  const data = index.array;
  const stride = data[1] - data[0],
    blocks = new Map(),
    point = new T.Vector3();
  // Don't guess a topology if the host switches away from its regular grid.
  if (stride < 2 || index.count % 6) return null;
  // Smaller blocks along the grid rows trim the long strips outside
  // a narrow animal-eye lens without doubling the number of rows.
  const blockWidth = 8,
    blockHeight = 16;
  // Keep the exact original order for teardown, including holes. Long
  // contiguous runs need two offsets instead of one integer per quad.
  const runs = [];
  for (let j = 0; j < data.length; j += 6) {
    const a = data[j],
      b = a + 1,
      d = a + stride;
    if (
      data[j + 1] !== d ||
      data[j + 2] !== b ||
      data[j + 3] !== b ||
      data[j + 4] !== d ||
      data[j + 5] !== d + 1
    )
      return null;
    if (runs.length && runs[runs.length - 1] === a) runs[runs.length - 1]++;
    else runs.push(a, a + 1);
    const key = Math.floor(a / (stride * blockHeight)) * stride + Math.floor((a % stride) / blockWidth);
    let block = blocks.get(key);
    if (!block) {
      block = { bounds: new T.Box3(), spans: [], end: -1, visible: false };
      blocks.set(key, block);
    }
    if (block.end !== a) block.spans.push(a, a + 1);
    else block.spans[block.spans.length - 1] = a + 1;
    block.end = a + 1;
    // Heights can vary within a row. Include every corner in the bounds.
    block.bounds.expandByPoint(point.fromBufferAttribute(p, a));
    block.bounds.expandByPoint(point.fromBufferAttribute(p, b));
    block.bounds.expandByPoint(point.fromBufferAttribute(p, d));
    block.bounds.expandByPoint(point.fromBufferAttribute(p, d + 1));
  }
  const all = [...blocks.values()],
    range = { ...geometry.drawRange },
    usage = index.usage;
  for (const b of all) b.bounds.expandByScalar(0.25);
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
      for (const block of all) {
        const active = frustum.intersectsBox(block.bounds);
        if (active !== block.visible) {
          block.visible = active;
          changed = true;
        }
      }
      if (changed) {
        count = 0;
        for (const { visible, spans } of all)
          if (visible) {
            for (let i = 0; i < spans.length; i += 2) for (let a = spans[i]; a < spans[i + 1]; a++) emit(a);
          }
        upload();
        ready = true;
      }
      return count / 3;
    },
    dispose() {
      count = 0;
      for (let i = 0; i < runs.length; i += 2) for (let a = runs[i]; a < runs[i + 1]; a++) emit(a);
      index.setUsage(usage);
      upload();
      geometry.setDrawRange(range.start, range.count);
    },
  };
}
export function terrainVisibility(T, surfaces) {
  const grids = surfaces.map((g) => gridBlocks(T, g)).filter(Boolean);
  const clip = new T.Matrix4(),
    frustum = new T.Frustum();
  return {
    full: grids.reduce((n, g) => n + g.full, 0),
    update(camera) {
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(clip);
      let n = 0;
      for (const grid of grids) n += grid.update(frustum);
      return n;
    },
    dispose() {
      for (const grid of grids) grid.dispose();
    },
  };
}

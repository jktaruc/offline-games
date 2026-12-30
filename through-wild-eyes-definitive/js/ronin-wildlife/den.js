// The game owns the entrance and the landing point. A tree's radius profile
// cannot locate the wood behind a den on a leaning or forked trunk.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const V = T.Vector3;
export function denAnchor(geometry, tree, entrance, yaw, allowFront = false) {
  if (!geometry?.index || !tree) return null;
  const p = geometry.attributes.position,
    indices = geometry.index.array;
  const offset = new V(tree.x, tree.y, tree.z).sub(entrance);
  const localY = -offset.y / tree.s;
  const relative = new T.Matrix4()
    .makeRotationY(tree.r)
    .scale(new V(tree.s, tree.s, tree.s))
    .setPosition(offset);
  relative.premultiply(new T.Matrix4().makeRotationY(-yaw));
  const tri = new T.Triangle(),
    hit = new V(),
    target = new V(0, -0.09, -0.12);
  let best = null,
    score = Infinity;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    const low = Math.min(p.getY(a), p.getY(b), p.getY(c));
    const high = Math.max(p.getY(a), p.getY(b), p.getY(c));
    if (low > localY + 1.5 || high < localY - 1.5) continue;
    tri.setFromAttributeAndIndices(p, a, b, c);
    tri.a.applyMatrix4(relative);
    tri.b.applyMatrix4(relative);
    tri.c.applyMatrix4(relative);
    tri.closestPointToPoint(target, hit);
    const cost = hit.length() + Math.max(0, hit.z + 0.1) * 3 + Math.max(0, hit.y) * 0.25;
    if (cost < score && (allowFront || hit.z < 0.01)) {
      score = cost;
      const point = tri.getMidpoint(new V());
      point.lerp(hit, Math.max(0, 1 - 0.024 / Math.max(1e-6, point.distanceTo(hit))));
      best = { point, face: i, normal: tri.getNormal(new V()) };
    }
  }
  if (!best && !allowFront) return denAnchor(geometry, tree, entrance, yaw, true);
  return best;
}

// Loft a weathered rim into a widening broken bough. The final section
// crosses the selected bark triangle. Keep the original dark cavity disk.
function collar(anchor, faceNormal) {
  const n = 20,
    xyz = [],
    colors = [],
    uv = [],
    idx = [],
    start = new V(0, 0, -0.065);
  const end = anchor.clone().sub(start);
  end.z = Math.min(-0.045, end.z);
  const depth = end.length(),
    axis = end.clone().normalize();
  if (depth < 0.001) axis.set(0, 0, -1);
  // Close against the selected face itself. A narrow trunk end can fit
  // entirely inside the last ring, especially on a simplified mesh.
  const back = anchor.clone().addScaledVector(axis, 0.045);
  const side = new V(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 0, -1), axis));
  const up = new V().crossVectors(side, axis);
  const layers = [
    [0, 0.084, 0.138, 0.001, 0.07],
    [0, 0.092, 0.154, 0.023, 0.35],
    [0, 0.114, 0.177, 0.035, 0.85],
    [0, 0.131, 0.19, 0.012, 1],
    [0, 0.135, 0.18, -0.055, 0.94],
    [0.38, 0.124, 0.157, 0, 1],
    [0.78, 0.143, 0.178, 0, 0.96],
    [1, 0.161, 0.185, 0, 0.85],
    [1, 0.026, 0.026, 0, 0.64],
    [1, 0, 0, 0, 0.44],
  ];
  for (let j = 0; j < layers.length; j++) {
    const [t, w, h, z, l] = layers[j];
    const centre = t ? start.clone().lerp(back, t) : new V(0, 0, z);
    centre.y += 0.039 * Math.sin(Math.PI * t) * Math.min(1, depth / 0.31);
    const u = new V(1, 0, 0).lerp(side, Math.min(1, t * 2)).normalize();
    const v = new V(0, 1, 0).lerp(up, Math.min(1, t * 2)).normalize();
    for (let i = 0; i <= n; i++) {
      const a = ((i % n) * Math.PI * 2) / n,
        ridges = Math.sin(3 * a + 0.9) + 0.62 * Math.cos(7 * a) + 0.38 * Math.sin(9 * a + 1.2);
      const scale = 1 + (j === 0 ? 0 : 0.067 * ridges);
      const vertex = centre
        .clone()
        .addScaledVector(u, Math.cos(a) * scale * w)
        .addScaledVector(v, Math.sin(a) * scale * h);
      if (j && j < 4) vertex.z += 0.012 * ridges;
      if (j === layers.length - 1) vertex.copy(anchor).addScaledVector(faceNormal, -0.018);
      // The last small ring and its centre straddle the bark normal.
      // This joins the wood even when the rest of the collar encloses a tip.
      if (j === layers.length - 2)
        vertex
          .copy(anchor)
          .addScaledVector(faceNormal, 0.018)
          .addScaledVector(side, (Math.cos(a) - 1) * w)
          .addScaledVector(up, Math.sin(a) * h);
      xyz.push(vertex.x, vertex.y, vertex.z);
      const tone = l * (0.9 + 0.085 * ridges);
      colors.push(tone, tone * (j < 3 ? 0.68 : 0.95), tone * (j < 3 ? 0.47 : 0.88));
      uv.push(i / n, 0.038 * j + t * depth * 0.58);
      if (j && i) {
        const k = j * (n + 1) + i;
        if (j < layers.length - 1) idx.push(k - n - 2, k - 1, k);
        idx.push(k - n - 2, k, k - n - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // A UV cut needs two vertices but the bark shading is continuous.
  const normal = geo.attributes.normal,
    a = new V(),
    b = new V();
  for (let i = 0; i < normal.count; i += n + 1) {
    a.fromBufferAttribute(normal, i)
      .add(b.fromBufferAttribute(normal, i + n))
      .normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(i + n, a.x, a.y, a.z);
  }
  return geo;
}
function containsTrunk(mesh, tree) {
  const a = mesh.instanceMatrix.array;
  for (let k = 0; k < mesh.count * 16; k += 16) {
    if (Math.abs(a[k + 12] - tree.x) < 0.001 && Math.abs(a[k + 14] - tree.z) < 0.001)
      return true;
  }
  return false;
}

export function attachDens(dens, branches) {
  const built = [],
    swaps = [],
    maps = new Map();
  for (const [i, site] of dens.list.entries()) {
    const tree = branches.trees[site.tree];
    const levels = branches.W?.trees?.meshes?.[site.type];
    const high = levels?.[0]?.bark, low = levels?.[1]?.bark;
    const opening = dens.group.children[2 * i], rim = dens.group.children[2 * i + 1];
    const row = { tree, high, low, opening, rim, site, highVersion: -1, lowVersion: -1 };
    if (low?.instanceMatrix) swaps.push(row);
    // The termite mound and its burrow use their own shapes and materials.
    if (site.kind === 'termite') continue;
    const bark = branches.bark?.[site.type];
    const anchor = denAnchor(bark, tree, site.entrance, site.yaw);
    if (!anchor) continue;
    // The two meshes can diverge by more than a metre at a fork.
    // Fit the back of each collar independently, sharing its entrance.
    const far = low?.geometry !== bark && denAnchor(low?.geometry, tree, site.entrance, site.yaw);
    const map = levels?.[0]?.bark?.material?.map || null;
    const size = rim.scale.z;
    if (!maps.has(map))
      maps.set(
        map,
        new T.MeshStandardMaterial({
          vertexColors: true,
          map,
          roughness: 0.95,
          color: map ? 0xf1e9dc : 0x816751,
        }),
      );
    rim.material = maps.get(map);
    rim.position.copy(site.entrance);
    rim.scale.setScalar(size);
    rim.geometry = collar(anchor.point.divideScalar(size), anchor.normal);
    built.push(rim.geometry);
    if (far && low.instanceMatrix) {
      const coarse = collar(far.point.divideScalar(size), far.normal);
      built.push(coarse);
      row.coarse = coarse;
      row.fine = rim.geometry;
    }
  }
  // A billboard has no trunk surface to support a hollow. Observe the
  // actual batches, including capacity fallbacks, without changing sites.
  if (swaps.length)
    dens.updateBark = (nest, chicks) => {
      for (const row of swaps) {
        const { tree, high, low, rim, opening } = row;
        const highVersion = high?.instanceMatrix?.version, lowVersion = low.instanceMatrix.version;
        if (highVersion !== row.highVersion || lowVersion !== row.lowVersion) {
          row.highVersion = highVersion;
          row.lowVersion = lowVersion;
          const coarse = containsTrunk(low, tree);
          opening.visible = rim.visible = coarse || !high?.instanceMatrix || containsTrunk(high, tree);
          if (row.coarse) rim.geometry = coarse ? row.coarse : row.fine;
        }
        // Chicks can hatch while the camera and tree batches stay still.
        if (chicks && nest?.tree === row.site.tree) chicks.visible = opening.visible;
      }
    };
  const dispose = dens.dispose.bind(dens);
  dens.dispose = () => {
    built.forEach((geo) => geo.dispose());
    maps.forEach((m) => m.dispose());
    dispose();
  };
}

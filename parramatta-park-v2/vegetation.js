// The explicit groupings in groves.json approximate visible canopy masses.
function forest({ scene, trees, profiles, quality, time, contact, atlas }) {
  const T = THREE,
    V = T.Vector3;
  const bark = new T.MeshLambertMaterial({
    map: pixels("bark_bluegum", "#b5ab9a", quality),
    vertexColors: true,
  });
  const leaf = new T.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.29,
    vertexColors: true,
    side: T.DoubleSide,
  });
  const depth = new T.MeshDepthMaterial({
    map: atlas,
    alphaTest: 0.4,
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  // Slight motion at the shoot ends. The primary limbs stay rigid.
  leaf.onBeforeCompile = (s) => {
    s.uniforms.clock = time;
    // Suppress the sharp, dark slivers of edge-on sprays seen from below.
    s.fragmentShader =
      "varying float incidence;\n" +
      s.fragmentShader.replace(
        "#include <alphatest_fragment>",
        "diffuseColor.a *= smoothstep(.065,.31,incidence);\n#include <alphatest_fragment>",
      );
    s.vertexShader =
      "uniform float clock; varying float incidence;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    vec3 toEye = cameraPosition - (modelMatrix * instanceMatrix * vec4(position,1.)).xyz;
    incidence=abs(dot(normalize(toEye),normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal)));
    transformed.x += 0.046 * sin(clock * 1.35 + position.y * 1.15 + instanceMatrix[3].x) * uv.y;
   `,
      );
  };
  const distant = new T.MeshBasicMaterial({ map: atlas, alphaTest: 0.19, side: T.DoubleSide });
  function mesh(parts) {
    const g = new T.BufferGeometry();
    for (const [name, data] of Object.entries(parts)) {
      if (name === "index") g.setIndex(data);
      else g.setAttribute(name, new T.Float32BufferAttribute(data, name === "uv" ? 2 : 3));
    }
    g.computeVertexNormals();
    return g;
  }
  function skeleton({ wood, tips }, kind) {
    const stem = { position: [], uv: [], color: [], index: [] },
      foliage = { position: [], uv: [], color: [], index: [] };
    for (const points of wood) {
      const sides = points[0][3] > 0.28 ? 10 : points[0][3] > 0.1 ? 6 : 4;
      let offset = 0,
        axis = new V(1, 0, 0);
      // Transport the tangent basis along the curved stem to avoid twisted texture seams.
      for (let i = 0; i < points.length; i++) {
        const a = new V(...points[Math.max(0, i - 1)]),
          b = new V(...points[Math.min(points.length - 1, i + 1)]);
        const dir = b.sub(a).normalize(),
          p = new V(...points[i]),
          r = points[i][3];
        if (i) offset += p.distanceTo(a);
        if (Math.abs(dir.dot(axis)) > 0.99) axis.set(0, 0, 1);
        const normal = new V().crossVectors(dir, axis).normalize();
        axis.crossVectors(normal, dir).normalize();
        const gain =
          (kind === 2 ? 0.67 : kind === 3 ? 1.4 : 1.83) * (0.52 + 0.48 * Math.min(1, p.y * 0.6));
        for (let j = 0; j <= sides; j++) {
          const theta = (Math.PI * 2 * j) / sides;
          const q = p
            .clone()
            .addScaledVector(axis, r * Math.cos(theta))
            .addScaledVector(normal, r * Math.sin(theta));
          const n = stem.position.length / 3;
          stem.position.push(q.x, q.y, q.z);
          stem.color.push(gain, gain * 1.05, gain * 1.09);
          stem.uv.push(j / sides, offset / 2.5);
          if (i && j) stem.index.push(n - sides - 2, n - sides - 1, n - 1, n - 1, n - sides - 1, n);
        }
      }
    }
    for (const [x, y, z, size, roll] of tips) {
      // Two sloping planes on each independent twig, with elevation-dependent self shading.
      const gain = 0.54 + Math.min(0.78, y * 0.047) + z * 0.013;
      for (let j = 0; j < 2; j++) {
        const az = y * 2.17 + x + j * 1.57;
        const basis = new T.Euler(j ? 0.82 : -0.39, az, roll, "YXZ");
        const n = foliage.position.length / 3;
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const q = new V((u - 0.5) * size, (v - 0.44) * size * 0.87, 0).applyEuler(basis);
          foliage.position.push(q.x + x, q.y + y, q.z + z);
          foliage.uv.push((kind + 0.008 + u * 0.984) / 4, 0.504 + v * 0.492);
          const l = gain * (v ? 0.99 : 0.64);
          foliage.color.push(l, l, l);
        }
        foliage.index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
    }
    return [mesh(stem), mesh(foliage)];
  }
  const nearLimit = [12, 31, 61, 82][quality];
  const groups = profiles.map((profile, k) => {
    const stands = trees.filter((t) => t.kind === k);
    const plane = new T.PlaneGeometry(24, 24);
    plane.translate(0, 11.91, 0);
    const uv = plane.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (k + 0.008 + 0.984 * uv.getX(i)) / 4, 0.004 + 0.492 * uv.getY(i));
    const draw = skeleton(profile, k)
      .concat(plane)
      .map((geo, i) => {
        const m = new T.InstancedMesh(geo, [bark, leaf, distant][i], stands.length);
        m.frustumCulled = false;
        m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        m.castShadow = i < 2 && quality >= 2;
        if (i === 1) m.customDepthMaterial = depth;
        scene.add(m);
        return m;
      });
    return { stands, draw };
  });
  for (const t of trees) {
    if (t.x < 52 || t.z < -44 || t.x > 588 || t.z > 492) continue;
    contact(t.x, t.z, 9 * t.scale, 0.41);
    contact(t.x, t.z, 2.1 * t.scale, 0.69);
    // Low and Medium use broad, baked canopy occlusion instead of a second render pass.
    if (quality === 0 || (quality === 1 && !t.authored))
      contact(t.x - 5 * t.scale, t.z + 3 * t.scale, 8 * t.scale, 0.34);
  }
  const object = new T.Object3D(),
    previous = new V(Infinity, 0, 0),
    direction = new V(),
    lastDirection = new V();
  const frustum = new T.Frustum(),
    sphere = new T.Sphere(),
    matrix = new T.Matrix4();
  let previousFly, prevNight, previousAspect;
  return function update(camera, fly, night) {
    const eye = camera.position;
    camera.getWorldDirection(direction);
    if (
      !fly &&
      previousAspect === camera.aspect &&
      previousFly === fly &&
      eye.distanceToSquared(previous) < 0.35 &&
      direction.dot(lastDirection) > 0.999 &&
      night === prevNight
    )
      return;
    previousAspect = camera.aspect;
    lastDirection.copy(direction);
    previous.copy(eye);
    previousFly = fly;
    prevNight = night;
    for (const mat of [leaf, distant])
      mat.color.setHex(night ? 0x586c89 : 0xffffff).convertSRGBToLinear();
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { stands, draw } of groups) {
      let near = 0,
        far = 0;
      for (const t of stands) {
        const { x, y, z, scale } = t,
          range = Math.hypot(x - eye.x, z - eye.z);
        if (!fly && range > 340) continue;
        sphere.center.set(x, y + 8 * scale, z);
        sphere.radius = 16 * scale + 3;
        if (range > 76 && !frustum.intersectsSphere(sphere)) continue;
        object.position.set(x, y, z);
        object.scale.setScalar(scale);
        if (!fly && range < nearLimit && t.pilot) {
          object.rotation.set(0, t.angle, 0);
          object.updateMatrix();
          draw[0].setMatrixAt(near, object.matrix);
          draw[1].setMatrixAt(near++, object.matrix);
        } else {
          object.rotation.set(fly ? -0.8 : 0, fly ? 0 : Math.atan2(eye.x - x, eye.z - z), 0);
          object.updateMatrix();
          draw[2].setMatrixAt(far++, object.matrix);
        }
      }
      draw.forEach((m, i) => {
        m.count = i === 2 ? far : near;
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
      });
    }
  };
}

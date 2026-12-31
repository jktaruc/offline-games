import { skylight, stableShadows, skipSolidCards } from './skylight.js?v=9bcd90c681';
import { SIZE, tile, random, clamp, bladeFade } from './field.js?v=9bcd90c681';

// Shared travelling gust. World position gives coherent gusts, local offsets
// keep adjacent blade tips and branchlets from moving in lockstep.
export const gust = `
uniform float rvTime, rvStrength;
float rvWind(vec2 p){
  float phase=dot(p,vec2(.29,.18));
  float front=sin(phase*.33-rvTime*.74)+.26*sin(dot(p,vec2(.51,-.24))-.42*rvTime);
  return rvStrength*(.28*sin(phase-1.43*rvTime)+.13*sin(phase*1.63-2.1*rvTime)+.72*smoothstep(.86,1.24,front));
}`;

export function addMotion(mat, wind, profile, scale) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.rvTime = wind.time;
    shader.uniforms.rvStrength = wind.strength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + gust)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 base=instanceMatrix[3].xyz;
        // Thin the nearest foliage at low eye heights.
        transformed*=smoothstep(.22,${scale < 0.2 ? '1.42' : '.87'},distance(cameraPosition,base));
        float t=uv.y;
        float wave=rvWind(base.xz);
        float leaf=sin(rvTime*3.7+dot(base.xz,vec2(2.3,1.4))+position.x*3.8+position.z*4.);
        vec2 displacement=vec2(wave+.105*rvStrength*leaf,wave*.55);
        // Rotate the wind into local coordinates without affecting the base.
        transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),displacement),
                             dot(normalize(instanceMatrix[2].xz),displacement))*t*t*${(scale * profile.wind).toFixed(3)};
      `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `#include <aomap_fragment>
      #if NUM_DIR_LIGHTS > 0
        float wrap=pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.018+.078*wrap);
      #endif
    `,
    );
  };
  mat.customProgramCacheKey = () => 'ronin-blades-' + profile.wind + '-' + scale;
}

// Coverage and value share the same byte. Long arching leaves sit above
// shorter fans. A few stems finish in a narrow, alternating seed head.
function grassFan(ctx, x, size, lean, r) {
  const draw = (root, shoulder, end, width, grey) => {
    const [a, b] = root,
      [c, d] = shoulder,
      [e, f] = end;
    ctx.fillStyle = 'rgb(' + grey + ',' + grey + ',' + grey + ')';
    ctx.beginPath();
    ctx.moveTo(a - width, b);
    ctx.quadraticCurveTo(c - width, d - width, e, f);
    ctx.quadraticCurveTo(c + width, d + width, a + width, b);
    ctx.fill();
  };
  for (let j = 0; j < 22; j++) {
    const side = r() * 2 - 1;
    const base = x + side * 7.5 * size;
    const high = size * (83 + r() * 138);
    const sweep = side * (44 + 52 * r()) + lean;
    const y = 256 - high * (1 - 0.68 * side * side);
    const width = (0.61 + 1.1 * r()) * size;
    // Older blades curve away from the clump. A fine seam on one
    // side catches the light without adding a second texture sample.
    const shoulder = base + (0.06 + 0.49 * r()) * sweep;
    const lift = 256 - high * (0.89 + 0.34 * r());
    const point = x + sweep * size;
    const value = 113 + Math.floor(132 * r());
    draw([base, 256], [shoulder, lift], [point, y], width, value);
    if (j % 3 !== 1)
      draw(
        [base - 0.42 * width, 256],
        [shoulder - 0.6 * width, lift],
        [point, y],
        width * 0.34,
        Math.min(255, value + 65),
      );
  }
  if (size < 0.99) return;
  const tx = x + lean * 1.8;
  const y = 256 - size * 215;
  // Draw the culm right through the seed head so it stays attached.
  ctx.strokeStyle = '#e6e6e6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, 256);
  ctx.quadraticCurveTo(x - lean, y + 63, tx, y);
  ctx.lineTo(tx + lean * 0.53, y - 24);
  ctx.stroke();
  for (let j = 0; j < 6; j++) {
    const a = tx + (lean * 0.53 * (5 - j)) / 6,
      b = y - 20 + j * 4,
      side = j % 2 ? -1 : 1;
    draw([a, b], [a + side * 1.9, b - 4], [a + side * 4 + lean * 0.18, b - 8], 1.2, 244);
  }
}

// The texture is an R8 mask. Black is empty. Leave a gutter between
// profiles to avoid wide blades wrapping onto the neighbouring card.
function clumps(T, profile) {
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d');
  const r = random(3203);
  c.width = profile.simple ? 256 : 512;
  c.height = c.width / 2;
  ctx.scale(c.width / 512, c.width / 512);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 512, 256);
  grassFan(ctx, 67, 0.62, -10, r);
  grassFan(ctx, 153, 1, -17, r);
  grassFan(ctx, 190, 0.61, 6, r);
  // Keep the second silhouette legible when rasterised at half resolution.
  grassFan(ctx, 403, 0.94, 14, r);
  grassFan(ctx, 328, 0.81, -3, r);
  grassFan(ctx, 432, 0.67, 12, r);
  ctx.fillStyle = '#000';
  for (const edge of [0, 256, 512]) ctx.fillRect(edge - 4, 0, 8, 256);
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
  const alpha = new Uint8Array(c.width * c.height);
  for (let j = 0; j < alpha.length; j++) alpha[j] = pixels[4 * j];
  const map = new T.DataTexture(alpha, c.width, c.height, T.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function blades(T, kind, n, segments) {
  const geo = new T.BufferGeometry(),
    pts = [],
    colors = [],
    uv = [],
    idx = [];
  const r = random(29391 + n);
  // Identical crossed profiles survive the near-to-far change. Nearby
  // clumps have additional curved blades. Never rotate or reseed the core.
  for (let j = 0; j < 2; j++) {
    const half = kind === 'blade' ? 1.05 : 0.96;
    const k = pts.length / 3;
    for (const t of [0, 1]) {
      for (const side of [-1, 1]) {
        // Both profiles spread near the base and narrow above the shoulders.
        // Trim the two transparent corners without stretching the artwork.
        // Position and U use the same factor so the mapping stays affine.
        const edge = side * (1 - 0.54 * t);
        const d = edge * half;
        pts.push(j ? d : 0.16 * t, t * (j ? 0.82 : 0.98), j ? -0.14 * t : d);
        // Diverging light and dark shoulders interrupt the straight crease
        // where the two cards meet, including in the distant batch.
        const tone = t ? 1.32 + side * (j ? 0.22 : -0.17) : 0.137;
        colors.push(tone * (0.7 + 0.38 * t), tone, tone * 0.79);
        uv.push(0.5 * j + 0.25 + 0.249 * edge, t);
      }
    }
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  for (let b = 0; b < n; b++) {
    const a = 2.39996 * b + r() * 0.8,
      s = Math.sin(a),
      c = Math.cos(a);
    const len = 0.66 + 0.56 * r(),
      arc = kind === 'sedge' ? 0.12 + r() * 0.32 : 0.37 + 0.8 * r();
    const width = (kind === 'sedge' ? 0.018 : 0.016) * (0.65 + 0.73 * r()) * (segments === 2 ? 1.35 : 1);
    const spread = r() * (kind === 'blade' ? 0.66 : 0.23);
    const hue = 0.58 + 0.63 * r();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        w = width * (1 - t ** 1.5);
      const x = spread + arc * t * t,
        y = len * t - (0.09 + 0.46 * arc) * t * t * t;
      const tone = 0.16 + 1.19 * t;
      const j = pts.length / 3;
      for (const side of [-1, 1]) {
        pts.push(x * c - side * w * s, y, x * s + side * w * c);
        colors.push(tone * hue * (0.73 + t * 0.38), tone * hue, tone * hue * (0.68 + 0.16 * t));
        uv.push(-1, t);
      }
      if (i) {
        idx.push(j - 2, j - 1, j);
        if (i !== segments) idx.push(j, j - 1, j + 1);
      }
    }
  }
  for (const [name, data, k] of [
    ['position', pts, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, k));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function grassLayers(T, profile, wind, light) {
  const m = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    map: clumps(T, profile),
    alphaTest: 0.228,
  });
  addMotion(m, wind, profile, 0.27);
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader) => {
    compile(shader);
    stableShadows(T, shader, profile);
    if (light) {
      // Read the existing canopy alpha once per vertex at a clump-sized
      // mip level. The two profiles of each tuft share the same rooted UV.
      shader.uniforms.rvOpenings = light.tile;
      shader.uniforms.rvSky = light.sky;
      shader.uniforms.rvWarmth = light.warmth;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\n' + skylight + '\nuniform sampler2D rvOpenings;')
        .replace(
          '#include <project_vertex>',
          `
          float tuftSun=rvOpening(textureLod(rvOpenings,rvGlade(base),${profile.simple ? '2.' : '3.'}).a);
          vColor.rgb*=mix(vec3(1.),vec3(.81,.86,.94),rvSky.w)+
            vec3(1.61,1.45,.81)*rvWarmth*(tuftSun*(.39+.61*uv.y));
          #include <project_vertex>`,
        );
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float rvRange;')
      .replace(
        '#include <project_vertex>',
        `
      // Mirror the two fans together, keyed to the site across LODs.
      if(uv.x>=0. && fract(.38*base.x+.17*base.z)>.5)vMapUv.x=1.-vMapUv.x;
      float distanceXZ=distance(cameraPosition.xz,base.xz);
      if(uv.x<0.) transformed*=1.-smoothstep(${bladeFade.start},${bladeFade.end},distanceXZ/${profile.near.toFixed(1)});
      // Fade every draw, including between the host's 60 cm scatter updates.
      // The last 62 cm are fully collapsed before an instance can retire.
      float body=smoothstep(.62,.62+min(4.8,rvRange*.37),rvRange-distanceXZ);
      transformed.y*=body;
      transformed.xz*=body*(2.-body);
      vColor.rgb*=mix(vec3(.47,.55,.51),vec3(1.),body);
      #include <project_vertex>`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      if(vMapUv.x>=0.){
        float bladeInk=texture2D(map,vec2(vMapUv.x,1.-vMapUv.y),${profile.simple ? '-.16' : '-.51'}).r;
        diffuseColor.a=bladeInk;
        diffuseColor.rgb*=.41+.87*bladeInk;
      }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
      normal=normalize(mix(mat3(viewMatrix)*vec3(0.,1.,0.),normal,.38));`,
      );
  };
  const count = Math.ceil(profile.radius ** 2 * profile.density * 2.6);
  const low = profile.simple;
  return {
    blade: [blades(T, 'blade', 0, 2), m, count],
    tussock: [blades(T, 'tussock', low ? 3 : 6, 3), m, Math.ceil(profile.near ** 2 * profile.density * 3)],
    sedge: [blades(T, 'sedge', low ? 3 : 6, 3), m, Math.ceil(count * 0.27)],
    distant: [blades(T, 'tussock', 0, 2), m, count],
  };
}
const colours = {
  tussock: 0x7f9567,
  sedge: 0x759058,
  blade: 0x889a64,
  dry: 0xa3935e,
  fern: 0xffffff,
  shrub: 0xb8cbaf,
  stick: 0x64442f,
  stone: 0x70624d,
  litter: 0xf1ded0,
  faded: 0xd1c6b4,
};
// Three allocates a full matrix and colour buffer for the requested
// capacity. Keep a small resident prefix and grow only at a new high
// water mark. The geometry-owned scalar attributes retain their limits.
export function reserveInstances(T, mesh, limit) {
  if (mesh.count < mesh.instanceMatrix.count) return true;
  if (mesh.count >= limit) return false;
  const count = Math.min(limit, Math.max(1, mesh.count * 2));
  const resize = (old) => {
    const data = new Float32Array(count * old.itemSize);
    data.set(old.array);
    return new T.InstancedBufferAttribute(data, old.itemSize).setUsage(T.DynamicDrawUsage);
  };
  const matrix = resize(mesh.instanceMatrix);
  const colour = resize(mesh.instanceColor);
  // Release the old WebGL bindings while the original attributes are
  // attached. The next render uploads the replacement pair together.
  mesh.dispose();
  mesh.instanceMatrix = matrix;
  mesh.instanceColor = colour;
  return true;
}

export function scatter(T, { scene, field, profile, layers, detail, contact }) {
  const group = new T.Group(),
    batches = {},
    tiles = new Map(),
    stats = {};
  group.name = 'Ronin vegetation';
  scene.add(group);
  if (detail) group.add(detail.mesh);
  const air = detail?.air;
  if (air) group.add(air.group);
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    bounds = new T.Sphere();
  const matrix = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    s = new T.Vector3(),
    colour = new T.Color();
  const normal = new T.Vector3(),
    tilt = new T.Quaternion();
  for (const [key, [geo, mat, n]] of Object.entries(layers)) {
    const initial = profile.mobile ? n : Math.min(n, Math.max(64, Math.ceil(n / 8)));
    const m = new T.InstancedMesh(geo, mat, initial);
    if (['blade', 'distant', 'tussock', 'sedge'].includes(key)) {
      geo.setAttribute(
        'rvRange',
        new T.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage),
      );
    }
    if (mat.alphaTest) skipSolidCards(m, profile);
    m.name = 'ground-' + key;
    m.count = 0;
    m.receiveShadow = profile.wind >= 0.6;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0, colour);
    group.add(m);
    batches[key] = m;
  }
  // A batch can be reused for up to one camera step. Keep detailed
  // geometry for that margin even after the last curved blade disappears.
  const step = 0.6;
  const detailEnd = profile.near * bladeFade.end + step + 0.01;
  function put(a, d, end) {
    const tuft = a.layer === 'tussock' || a.layer === 'sedge';
    const layer = tuft && d > detailEnd ? 'distant' : a.layer;
    const m = batches[layer];
    if (!m || !reserveInstances(T, m, layers[layer][2])) return;
    const debris = layer === 'litter' || layer === 'stick' || layer === 'stone';
    const i = m.count++;
    q.setFromAxisAngle(up, a.rot);
    if (debris || tuft || layer === 'blade') {
      // A site's slope is invariant while its tile is resident.
      if (a.tilt === undefined) {
        const e = debris ? 0.09 : a.w * 0.48;
        normal.set(
          field.height(a.x - e, a.z) - field.height(a.x + e, a.z),
          2 * e,
          field.height(a.x, a.z - e) - field.height(a.x, a.z + e),
        );
        // The neighbouring sample can be outside a finite terrain grid.
        // Flat patches and those boundary points need no extra quaternion.
        a.tilt =
          Number.isFinite(normal.x + normal.z) && Math.abs(normal.x) + Math.abs(normal.z) > 0.001
            ? tilt.setFromUnitVectors(up, normal.normalize()).clone()
            : null;
      }
      if (a.tilt) q.premultiply(a.tilt);
    }
    const foot = debris ? (layer === 'litter' ? 0.009 : 0.004) : -0.014;
    const range = m.geometry.attributes.rvRange;
    if (range) range.setX(i, end);
    if (layer === 'shrub') m.geometry.attributes.rvRush.setX(i, a.bank || a.shade < 0.34 ? 1 : 0);
    const weight = range ? 1 : clamp((end - d) / Math.min(3, end * 0.27));
    const w = a.w * weight;
    p.set(a.x, a.y + foot, a.z);
    // Keep the long axis and the rooted tilt stable across LOD. Break
    // the repeating cross by varying the second axis at each site.
    const aspect =
      tuft || layer === 'blade' ? 0.72 + 0.34 * a.lod : layer === 'fern' ? 0.85 + 0.37 * a.cover : 1;
    matrix.compose(p, q, s.set(w, a.h * weight, w * aspect));
    m.setMatrixAt(i, matrix);
    const tone = a.dry ? (layer === 'litter' ? 'faded' : 'dry') : a.layer;
    colour.setHex(colours[tone]).multiplyScalar((0.78 + 0.39 * a.lod) * (1 - 0.33 * a.shade));
    if (tuft || layer === 'blade') {
      // Warmer stalks among cool, shaded clumps. Keep the tint
      // constant as an individual tuft changes representation.
      colour.r *= 0.81 + 0.31 * a.lod;
      colour.b *= 0.98 + 0.25 * a.shade;
      // Reduce contrast as the clumps give way to the matching turf.
      colour.multiplyScalar(
        (0.76 + 0.34 * a.lod) * (1 - 0.32 * clamp((d - profile.near * 0.65) / profile.near)),
      );
    }
    if (layer === 'fern') {
      const lit = 0.49 + 1.07 * a.cover;
      colour.r *= lit * (0.86 + 0.42 * a.lod);
      colour.g *= lit;
      colour.b *= lit * (1.12 - 0.55 * a.lod);
    }
    m.setColorAt(i, colour);
  }
  const last = new T.Vector3(1e6, 0, 0),
    dir = new T.Quaternion();
  const lastProjection = new T.Matrix4();
  const batchList = Object.values(batches),
    batchEntries = Object.entries(batches),
    chunks = [];
  let previous = -1;
  function update(camera, visible = true, scale = 1, force = false) {
    const pos = camera.position;
    group.visible = visible;
    stats.gaps = visible && air ? air.update() : 0;
    contact?.setVisible(visible);
    if (!group.visible) {
      stats.visible = false;
      return;
    }
    stats.visible = true;
    scale = Math.max(0.6, Math.min(1, scale));
    if (
      !force &&
      Math.abs(previous - scale) < 0.04 &&
      lastProjection.equals(camera.projectionMatrix) &&
      last.distanceToSquared(pos) < step * step &&
      Math.abs(dir.dot(camera.quaternion)) > 0.996
    )
      return;
    const start = performance.now();
    last.copy(pos);
    dir.copy(camera.quaternion);
    previous = scale;
    lastProjection.copy(camera.projectionMatrix);
    const radius = profile.radius * scale,
      ri = Math.ceil(radius / SIZE),
      cx = Math.floor(pos.x / SIZE),
      cz = Math.floor(pos.z / SIZE);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    for (const [key, chunk] of tiles)
      if (Math.abs(chunk.i - cx) > ri || Math.abs(chunk.j - cz) > ri) tiles.delete(key);
    for (const m of batchList) m.count = 0;
    chunks.length = 0;
    for (let i = cx - ri; i <= cx + ri; i++)
      for (let j = cz - ri; j <= cz + ri; j++) {
        const x = (i + 0.5) * SIZE,
          z = (j + 0.5) * SIZE,
          // Numeric key on the park grid. Use a string outside the
          // signed 16-bit domain to avoid aliasing other hosts.
          key = i >= -32768 && i < 32768 && j >= -32768 && j < 32768 ? i * 65536 + j : i + ',' + j;
        const d = Math.hypot(x - pos.x, z - pos.z);
        if (d > radius + SIZE * 0.72) continue;
        const y = field.height(x, z);
        if (!Number.isFinite(y)) continue;
        bounds.center.set(x, y + 0.45, z);
        bounds.radius = SIZE * 1.12;
        if (!frustum.intersectsSphere(bounds)) continue;
        let c = tiles.get(key);
        if (!c) {
          c = { i, j, items: tile(field, profile, i, j) };
          tiles.set(key, c);
        }
        c.d = d;
        chunks.push(c);
      }
    // Prioritise close patches on dense banks if a batch reaches its cap.
    chunks.sort((a, b) => a.d - b.d);
    for (const chunk of chunks)
      for (const item of chunk.items) {
        const d2 = (item.x - pos.x) ** 2 + (item.z - pos.z) ** 2;
        const end = radius * (0.61 + 0.39 * item.lod);
        if (d2 >= end * end) continue;
        const d = Math.sqrt(d2);
        // Include plant reach plus camera motion between cache rebuilds
        // (0.6 m translation and at most ~10.3 degrees of rotation).
        bounds.center.set(item.x, item.y + item.h * 0.4, item.z);
        bounds.radius = 0.68 + 0.19 * d + 1.35 * Math.max(item.w, item.h);
        if (!frustum.intersectsSphere(bounds)) continue;
        put(item, d, end);
      }
    detail?.update(camera);
    // Reuse the shrub batch and its existing capacity. Nearby plants
    // always get first choice. Farther drifts shrink at the outer edge.
    for (const site of detail?.thickets || []) {
      const d = Math.hypot(pos.x - site.x, pos.z - site.z);
      const end = (radius + 18) * (0.81 + 0.19 * site.lod);
      if (d >= end) continue;
      bounds.center.set(site.x, site.y + 0.5, site.z);
      bounds.radius = 2.3 + 0.19 * d;
      if (frustum.intersectsSphere(bounds)) put(site, d, end);
    }
    for (const [key, m] of batchEntries) {
      m.visible = m.count > 0;
      stats[key] = m.count;
      if (!m.count) continue;
      for (const attr of [
        m.instanceMatrix,
        m.instanceColor,
        m.geometry.attributes.rvRange,
        m.geometry.attributes.rvRush,
      ]) {
        if (!attr) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, m.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
    stats.tiles = tiles.size;
    if (air) stats.gaps = air.update();
    stats.limbs = detail?.limbs?.length || 0;
    contact?.rebuild(pos, batches, detail?.limbs);
    stats.rebuildMs = +(performance.now() - start).toFixed(2);
  }
  return {
    update,
    stats,
    group,
    batches,
    dispose() {
      group.removeFromParent();
      chunks.length = 0;
      tiles.clear();
      const materials = new Set();
      for (const m of Object.values(batches)) {
        m.dispose();
        m.geometry.dispose();
        materials.add(m.material);
      }
      for (const mat of materials) {
        mat.map?.dispose();
        mat.dispose();
      }
      detail?.dispose();
    },
  };
}

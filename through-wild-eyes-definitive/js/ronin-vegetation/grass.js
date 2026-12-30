import { skylight, stableShadows, skipSolidCards } from './skylight.js';
import { SIZE, tile, random, clamp } from './field.js';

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

// Shared, mipmapped blades for the body of a clump. The two profiles have
// different bend directions and seed heads. Their bases meet at the soil.
function clumps(T, profile) {
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d');
  const r = random(3203);
  c.width = profile.simple ? 256 : 512;
  c.height = c.width / 2;
  ctx.scale(c.width / 512, c.width / 512);
  for (let half = 0; half < 2; half++) {
    const centre = 128 + 256 * half;
    for (let j = 0; j < 41; j++) {
      const side = r() * 2 - 1,
        x = centre + side * (32 + r() * 46);
      const h = (0.17 + r() * 0.79) * (1 - 0.5 * side * side);
      const bend = side * (19 + 25 * r()) + 22 * half - 11;
      const tip = Math.min(centre + 123, Math.max(centre - 123, x + bend)),
        y = 256 - 252 * h;
      const w = 0.65 + 1.12 * r();
      ctx.beginPath();
      ctx.moveTo(x - w, 256);
      ctx.quadraticCurveTo(x - w + side * 7, y - 13, tip, y);
      ctx.quadraticCurveTo(x + w + side * 7, y - 9, x + w, 256);
      ctx.fillStyle = '#fff';
      ctx.fill();
      if (j % 12 === 0) {
        ctx.strokeStyle = '#efe2b5';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(tip, y);
        ctx.lineTo(tip + side * 8, y - 10);
        ctx.stroke();
      }
    }
  }
  // Store coverage only. Transparent texels must not darken distant blades
  // when the mip chain is averaged against an empty background.
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
  const alpha = new Uint8Array(c.width * c.height);
  for (let j = 0; j < alpha.length; j++) alpha[j] = pixels[4 * j + 3];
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
    const half = kind === 'blade' ? 1.05 : 0.85;
    const k = pts.length / 3;
    for (const t of [0, 1]) {
      for (const side of [-1, 1]) {
        const d = side * half;
        pts.push(j ? d : 0.16 * t, t * (j ? 0.82 : 0.98), j ? -0.14 * t : d);
        const tone = t ? 1.04 : 0.15;
        colors.push(tone * (0.69 + 0.36 * t), tone, tone * 0.88);
        uv.push(0.5 * j + (side > 0 ? 0.499 : 0.001), t);
      }
    }
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  for (let b = 0; b < n; b++) {
    const a = 2.39996 * b + r() * 0.8,
      s = Math.sin(a),
      c = Math.cos(a);
    const len = 0.66 + 0.56 * r(),
      arc = kind === 'sedge' ? 0.12 + r() * 0.32 : 0.2 + 0.89 * r();
    const width = (kind === 'sedge' ? 0.029 : 0.027) * (0.65 + 0.73 * r()) * (segments === 2 ? 1.35 : 1);
    const spread = r() * (kind === 'blade' ? 0.66 : 0.23);
    const hue = 0.58 + 0.63 * r();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        w = width * (1 - t ** 1.5);
      const x = spread + arc * t * t,
        y = len * t - (0.1 + 0.39 * arc) * t * t * t;
      const tone = 0.17 + 1.12 * t;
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
    alphaTest: 0.36,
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
          vColor.rgb*=mix(vec3(1.),vec3(.59,.73,.91),rvSky.w)+
            vec3(1.81,1.55,.83)*rvWarmth*(tuftSun*(.39+.61*uv.y));
          #include <project_vertex>`,
        );
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float rvRange;')
      .replace(
        '#include <project_vertex>',
        `
      float distanceXZ=distance(cameraPosition.xz,base.xz);
      if(uv.x<0.) transformed*=1.-smoothstep(.54,.79,distanceXZ/${profile.near.toFixed(1)});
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
      if(vMapUv.x>=0.) diffuseColor.a=texture2D(map,vec2(vMapUv.x,1.-vMapUv.y),-.34).r;`,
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
  tussock: 0x799368,
  sedge: 0x719562,
  blade: 0x889a64,
  dry: 0xa59661,
  fern: 0xffffff,
  shrub: 0xb8cbaf,
  stick: 0x64442f,
  stone: 0x70624d,
  litter: 0xf1ded0,
  faded: 0xd1c6b4,
};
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
    const m = new T.InstancedMesh(geo, mat, n);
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
  function put(a, d, end) {
    const tuft = a.layer === 'tussock' || a.layer === 'sedge';
    const layer = tuft && d > profile.near * (0.8 + 0.4 * a.lod) ? 'distant' : a.layer;
    const m = batches[layer];
    if (!m || m.count >= m.instanceMatrix.count) return;
    const debris = layer === 'litter' || layer === 'stick' || layer === 'stone';
    const i = m.count++;
    q.setFromAxisAngle(up, a.rot);
    if (debris) {
      // A site's slope is invariant while its tile is resident.
      if (!a.tilt) {
        const e = 0.09;
        normal
          .set(
            field.height(a.x - e, a.z) - field.height(a.x + e, a.z),
            2 * e,
            field.height(a.x, a.z - e) - field.height(a.x, a.z + e),
          )
          .normalize();
        a.tilt = tilt.setFromUnitVectors(up, normal).clone();
      }
      q.premultiply(a.tilt);
    }
    const foot = debris ? (layer === 'litter' ? 0.009 : 0.004) : -0.014;
    const range = m.geometry.attributes.rvRange;
    if (range) range.setX(i, end);
    if (layer === 'shrub') m.geometry.attributes.rvRush.setX(i, a.bank || a.shade < 0.34 ? 1 : 0);
    const weight = range ? 1 : clamp((end - d) / Math.min(3, end * 0.27));
    const w = a.w * weight;
    p.set(a.x, a.y + foot, a.z);
    matrix.compose(p, q, s.set(w, a.h * weight, w));
    m.setMatrixAt(i, matrix);
    const tone = a.dry ? (layer === 'litter' ? 'faded' : 'dry') : a.layer;
    colour.setHex(colours[tone]).multiplyScalar((0.81 + 0.34 * a.lod) * (1 - 0.33 * a.shade));
    if (tuft || layer === 'blade') {
      // Reduce contrast as the clumps give way to the matching turf.
      colour.multiplyScalar(
        (0.76 + 0.33 * a.lod) * (1 - 0.32 * clamp((d - profile.near * 0.65) / profile.near)),
      );
    }
    if (layer === 'fern') {
      const lit = 0.53 + 1.05 * a.cover;
      colour.r *= lit * (0.95 + 0.36 * a.lod);
      colour.g *= lit;
      colour.b *= lit * (1.12 - 0.55 * a.lod);
    }
    m.setColorAt(i, colour);
  }
  const last = new T.Vector3(1e6, 0, 0),
    dir = new T.Quaternion();
  const lastProjection = new T.Matrix4();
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
      last.distanceToSquared(pos) < 0.36 &&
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
    for (const m of Object.values(batches)) m.count = 0;
    const chunks = [];
    for (let i = cx - ri; i <= cx + ri; i++)
      for (let j = cz - ri; j <= cz + ri; j++) {
        const x = (i + 0.5) * SIZE,
          z = (j + 0.5) * SIZE,
          key = i + ',' + j;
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
    for (const [key, m] of Object.entries(batches)) {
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

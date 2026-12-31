import { drifts } from './litter.js?v=9bcd90c681';
import { canopyAir } from './air.js?v=9bcd90c681';
import { fallenLimb, addLimb, addShelf } from './deadwood.js?v=9bcd90c681';
import { lightPatch, stableShadows } from './skylight.js?v=9bcd90c681';
import { random, SPECIES, sampleSite, zoneAt } from './field.js?v=9bcd90c681';
import { texture, leaflet, spray } from './foliage.js?v=9bcd90c681';
import { addMotion } from './grass.js?v=9bcd90c681';

// Tapered pinnae on alternating sides of a curved midrib. Narrow
// openings between the pinnules survive downsampling on Low.
function frond(ctx) {
  const r = random(290);
  ctx.strokeStyle = '#b5b86b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.quadraticCurveTo(233, 260, 269, 12);
  ctx.stroke();
  for (let j = 0; j < 18; j++) {
    const t = j / 18,
      y = 448 - 418 * t;
    const u = (512 - y) / 500,
      mid = 256 - 46 * u + 59 * u * u;
    for (const side of [-1, 1]) {
      const dx = side * (0.82 + 0.18 * r()) * 211 * Math.pow(Math.sin(0.71 + 2.45 * t), 0.79);
      const dy = -17 - Math.abs(dx) * (0.23 + 0.32 * t);
      const sy = y + side * 6;
      // Cool, older pinnae at the base, fresh tips along the rachis.
      const hue = 121 - 43 * t + 9 * r(),
        lum = 21 + 17 * t + 11 * r() + 4 * side;
      const col = (offset) => 'hsl(' + hue + ',29%,' + (lum + offset) + '%)';
      leaflet(ctx, mid, sy, dx, dy, 4.6, 6, col(11));
      const count = Math.ceil(Math.abs(dx) * 0.077);
      for (let i = 0; i < count; i++) {
        const q = (i + 0.58) / count;
        const x = mid + dx * q,
          v = sy + dy * q + 17 * q * (1 - q);
        const l = (5 + 14 * (1 - q * q)) * (0.8 + 0.3 * r());
        // Fold a light-catching edge over a darker underside. Offset
        // the lower blade so adjacent leaflets do not form a ladder.
        const tx = side * l * (0.48 + 0.74 * q);
        leaflet(ctx, x, v, tx, -l, 5.3, -2, col(1 + r() * 10));
        leaflet(ctx, x, v, tx, -l, 1.35, -0.5, col(24));
        leaflet(ctx, x - side * 2, v + 1, side * l * 1.09, l * 0.49, 5.5, 1.5, col(-r() * 13));
      }
    }
  }
  leaflet(ctx, 266, 48, 4, -46, 8, -2, '#aabc61');
}
function fans(T, shrub, low) {
  const r = random(shrub ? 82 : 821),
    n = low ? 6 : shrub ? 8 : 11;
  const pts = [],
    uv = [],
    idx = [],
    colors = [];
  for (let j = 0; j < n; j++) {
    const a = j * 2.399 + r() * (shrub ? 0.36 : 0.91),
      tall = shrub ? j / n : (j + 0.21 * Math.sin(j * 17)) / n,
      h = 0.65 + 0.35 * r(),
      reach = shrub ? 0.5 : (1.53 - 0.94 * tall) * (0.81 + 0.38 * r()),
      twist = r() * 0.96 - 0.48;
    const folded = !shrub && !low,
      steps = shrub ? 2 : folded ? 3 : 4,
      stride = folded ? 3 : 2;
    const lean = shrub ? 0 : (r() - 0.5) * 0.76,
      arch = shrub ? 0 : (1.57 - 0.99 * tall) * (0.87 + 0.23 * r());
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        d = reach * t ** 1.18;
      const y = shrub ? t * h * 1.22 : h * (1.91 * t - arch * t * t - (0.15 - 0.12 * tall) * t * t * t);
      const w = (shrub ? 0.32 : 0.24 - 0.044 * tall) * h;
      const angle = a + lean * t * t,
        co = Math.cos(angle),
        si = Math.sin(angle);
      for (let edge = 0; edge < stride; edge++) {
        const sign = (2 * edge) / (stride - 1) - 1;
        const k = pts.length / 3;
        // A raised central spine catches side light while the edges twist.
        const fold = folded && sign === 0 ? 0.41 * w * Math.sin(t * Math.PI) : 0;
        pts.push(co * d - si * w * sign, y + sign * t * twist * w + fold, si * d + co * w * sign);
        uv.push(edge / (stride - 1), t);
        const shoulder = shrub ? 1 : 0.79 + 0.36 * Math.sin(Math.PI * t);
        const v = (0.23 + 1.37 * t) * (0.82 + 0.62 * tall) * (1 + sign * twist * 0.65) * shoulder;
        colors.push(v * (0.94 + 0.16 * t), v, v * (0.91 - 0.1 * t));
        if (i && edge) idx.push(k - stride - 1, k - stride, k - 1, k - 1, k - stride, k);
      }
    }
  }
  const geo = new T.BufferGeometry();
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

// Joined tapering open-ended tubes for forked sticks and flared roots.
function tubes(T, sections) {
  const axis = new T.Vector3(),
    side = new T.Vector3(),
    top = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    p = new T.Vector3();
  // Size the final vertex and index buffers before tessellation. A large
  // Ultra stand formerly grew four JS arrays and then copied them to GPU
  // attributes. The bracket is two open rims with one vertex at each pole.
  let vertices = 0,
    indices = 0;
  for (const [path, sides, kind] of sections) {
    const cap = kind === 'bracket';
    vertices += cap ? 2 * (sides + 1) + 2 : path.length * (sides + 1);
    indices += cap ? 12 * sides : (path.length - 1) * 6 * sides;
  }
  const pts = new Float32Array(vertices * 3),
    colors = new Float32Array(vertices * 3),
    uv = new Float32Array(vertices * 2),
    idx = vertices >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let cursor = 0,
    write = 0;
  for (const section of sections) {
    const [path, sides, kind] = section;
    if (kind === 'bracket') {
      // The shelf generator also serves standalone hosts with appendable arrays.
      const positions = [],
        coords = [],
        tones = [],
        triangles = [];
      addShelf(section, positions, coords, tones, triangles);
      pts.set(positions, cursor * 3);
      uv.set(coords, cursor * 2);
      colors.set(tones, cursor * 3);
      for (const j of triangles) idx[write++] = cursor + j;
      cursor += positions.length / 3;
      continue;
    }
    path.forEach(([x, y, z, r], i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      side.crossVectors(axis, up).normalize();
      top.crossVectors(side, axis);
      for (let j = 0; j <= sides; j++) {
        p.set(x, y, z);
        const ang = (j * 6.283185) / sides;
        p.addScaledVector(side, Math.cos(ang) * r).addScaledVector(top, Math.sin(ang) * r);
        const k = cursor++;
        pts[k * 3] = p.x;
        pts[k * 3 + 1] = p.y;
        pts[k * 3 + 2] = p.z;
        uv[k * 2] = j / sides;
        uv[k * 2 + 1] = i * (kind === 'wood' ? 0.25 : 0.42);
        const v =
          kind === 'peel'
            ? 1.35
            : (kind === 'wood' ? 0.36 : 0.34) + (kind === 'wood' ? 0.71 : 0.51) * Math.max(0, Math.sin(ang));
        colors[k * 3] = v;
        colors[k * 3 + 1] = 0.96 * v;
        colors[k * 3 + 2] = 0.88 * v;
        if (i && j) {
          const u = k - sides - 1;
          idx[write++] = u - 1;
          idx[write++] = k - 1;
          idx[write++] = k;
          idx[write++] = u - 1;
          idx[write++] = k;
          idx[write++] = u;
        }
      }
    });
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, k] of [
    ['position', pts, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.BufferAttribute(data, k));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  return geo;
}
// A leafy stem and a fan of strap leaves share the shrub texture. The
// second half is used by the rush-like growth on damp sites.
function groundCover(ctx) {
  ctx.save();
  ctx.scale(0.5, 1);
  ctx.beginPath();
  ctx.rect(0, 0, 512, 512);
  ctx.clip();
  spray(ctx, 'narrow', random(351));
  ctx.restore();
  const r = random(4521);
  for (let i = 0; i < 31; i++) {
    const side = r() * 2 - 1;
    const x = 384 + side * 42,
      y = 232 + r() * 260 - side * side * 106;
    const end = 384 + side * (70 + 44 * r());
    ctx.fillStyle = 'hsl(' + (55 + 37 * r()) + ', 26%, ' + (28 + 29 * r()) + '%)';
    ctx.beginPath();
    ctx.moveTo(x - 3, 0);
    ctx.quadraticCurveTo(x - 9, y * 0.92, end, y);
    ctx.quadraticCurveTo(x + 10, y * 0.85, x + 3, 0);
    ctx.fill();
    if (i % 7 === 0) leaflet(ctx, end, y, side * 7, 17, 2, 2, '#c8a966');
  }
}

export function herbs(T, profile, wind, light, scans = {}) {
  const cap = Math.ceil(profile.radius ** 2 * profile.herbs * 1.5),
    layers = {};
  for (const key of profile.simple ? ['fern'] : ['fern', 'shrub']) {
    const shrub = key === 'shrub';
    const map = texture(T, profile.card, shrub ? groundCover : frond, scans.grass, 1, !profile.mobile);
    if (profile.mobile) map.anisotropy = 1;
    if (shrub) {
      map.repeat.y = -1;
      map.offset.y = 1;
    }
    const mat = new T.MeshLambertMaterial({
      map,
      alphaTest: 0.27,
      vertexColors: true,
      side: T.DoubleSide,
    });
    addMotion(mat, wind, profile, 0.14);
    const compile = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      compile(shader);
      stableShadows(T, shader, profile);
      lightPatch(shader, light, 'fern');
      if (shrub)
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float rvRush;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x=(vMapUv.x+rvRush)*.5;');
    };
    mat.customProgramCacheKey = () => 'ronin-' + key + '-' + profile.wind;
    const geometry = fans(T, shrub, profile.simple);
    if (shrub)
      geometry.setAttribute(
        'rvRush',
        new T.InstancedBufferAttribute(new Uint8Array(cap), 1).setUsage(T.DynamicDrawUsage),
      );
    layers[key] = [geometry, mat, cap];
  }
  const n = Math.ceil(profile.radius ** 2 * profile.debris * 1.45);
  const leaf = new T.PlaneGeometry(1, 1);
  leaf.rotateX(-Math.PI / 2);
  const patches = texture(T, 256, drifts, scans.leaves, 1, !profile.mobile);
  if (profile.mobile) patches.anisotropy = 1;
  const litter = new T.MeshLambertMaterial({ map: patches, alphaTest: 0.38 });
  litter.onBeforeCompile = (shader) => {
    // The world site survives batch sorting, camera changes and tile eviction.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vec2 cell=step(vec2(.5),fract(instanceMatrix[3].xz*vec2(.731,.417)));
      vMapUv=(vMapUv+cell)*.5;`,
    );
  };
  litter.customProgramCacheKey = () => 'ronin-litter';
  layers.litter = [leaf, litter, n];
  if (profile.simple) return layers;
  const twig = tubes(T, [
    [
      [
        [-0.53, 0.02, 0, 0.043],
        [-0.09, 0.035, 0.09, 0.031],
        [0.25, 0.022, 0.055, 0.02],
        [0.5, 0.038, 0.12, 0.003],
      ],
      5,
    ],
    [
      [
        [-0.09, 0.035, 0.09, 0.018],
        [0.12, 0.048, -0.09, 0.012],
        [0.23, 0.053, -0.17, 0.003],
      ],
      4,
    ],
  ]);
  const stone = new T.IcosahedronGeometry(0.53, 1);
  const points = stone.attributes.position,
    colors = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const grit = Math.sin(x * 41 + y * 71 + z * 37);
    points.setXYZ(i, x * (1 + 0.21 * grit), y * 0.58 + grit * 0.046, z * 0.78);
    const value = (0.56 + y * 0.85) * (0.78 + grit * 0.25);
    colors.push(value, value * (1 + 0.16 * grit), value * 0.86);
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  stone.computeVertexNormals();
  const rough = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  layers.stick = [twig, rough, Math.ceil(n * 0.23)];
  layers.stone = [stone, rough, Math.ceil(n * 0.18)];
  return layers;
}

// A single local batch follows the viewer. Endpoint heights are sampled
// separately so a sloping bank does not leave roots suspended in the air.
export function roots(T, scene, trees, field, profile, bark, light) {
  const Material = profile.mobile ? T.MeshLambertMaterial : T.MeshStandardMaterial;
  const mat = new Material({
    map: bark,
    color: 0xd8cdbe,
    ...(profile.mobile ? {} : { roughness: 1 }),
    side: T.DoubleSide,
    vertexColors: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec4 barkPatch=texture2D(map,vMapUv);
    vec4 speck=texture2D(map,vMapUv*vec2(11.,7.95));
    // Pale lichen follows the grain, with broken patches of moss where
    // fissures hold water. Reuse the small-scale bark texture for both.
    // Moss gathers on damp upper ledges. Separate the short velvet
    // fringe from the core with the existing fine bark sample.
    // The first and last vertices of the tube share a periodic
    // height, avoiding a hard join along the upper surface.
    float shoulder=1.-4.*abs(fract(vMapUv.x+.25)-.5);
    float nap=barkPatch.a+.87*(speck.a-.5)+.091*shoulder+.16*(speck.g-.22);
    float moss=smoothstep(.395,.683,nap);
    float lichen=smoothstep(.631,.82,speck.a+.65*(barkPatch.a-.5));
    float fleck=.25+4.84*speck.g;
    vec3 mossColor=mix(vec3(.112,.174,.069),vec3(.364,.412,.318),lichen)*fleck;
    // Fine stippling and growth bands follow the curved cap.
    float band=abs(fract(13.*vMapUv.y+.32*barkPatch.a)-.5);
    float shell=.29+1.14*band+.69*speck.g;
    diffuseColor.rgb*=vMapUv.x<0. ? vec3(shell) : mix(barkPatch.rgb*(.53+1.4*speck.r),mossColor,moss);`,
    );
    stableShadows(T, shader, profile);
    lightPatch(shader, light, 'roots');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `// Upward faces receive diffuse skylight even out of the direct beam.
       float openSky=max(0.,dot(normal,viewMatrix[1].xyz));
       outgoingLight+=diffuseColor.rgb*vec3(.28,.39,.55)*(openSky*rvSky.w);
       #include <opaque_fragment>`,
    );
  };
  const air = canopyAir(T, profile, light);
  const mesh = new T.Mesh(new T.BufferGeometry(), mat);
  mesh.name = 'Exposed roots';
  mesh.receiveShadow = true;
  scene.add(mesh);
  // Index the stationary tree list once. A 3x3 window includes every
  // candidate. Centre the search on the tile so approaching it from the
  // other direction yields the same roots at the boundary.
  const reach = profile.radius + 4,
    fringe = profile.simple ? reach : profile.radius + 31,
    buckets = new Map();
  for (const tree of trees) {
    const key = Math.floor(tree.x / fringe) + ',' + Math.floor(tree.z / fringe);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(tree);
  }
  function* nearby(x, z) {
    const col = Math.floor(x / fringe),
      row = Math.floor(z / fringe);
    for (let i = col - 1; i <= col + 1; i++)
      for (let j = row - 1; j <= row + 1; j++) {
        const list = buckets.get(i + ',' + j);
        if (list) yield* list;
      }
  }
  // Ground and tree positions are immutable for the life of this adapter.
  // Only retain references to the current root set. Re-evaluate light and
  // outer shrubs independently, even if the near trunks have not changed.
  let last = '',
    trunks = null;
  return {
    mesh,
    limbs: [],
    thickets: [],
    air,
    update(camera) {
      const col = Math.floor(camera.position.x / 5),
        row = Math.floor(camera.position.z / 5);
      const key = col + ',' + row;
      const x = 5 * col + 2.5,
        z = 5 * row + 2.5;
      if (key === last) return;
      last = key;
      const near = [];
      this.thickets.length = 0;
      air?.begin();
      for (const tree of nearby(x, z)) {
        const d2 = (tree.x - x) ** 2 + (tree.z - z) ** 2;
        if (!profile.simple && d2 < fringe ** 2) {
          // Small drifts of taller ground cover persist beyond the grass
          // tiles. The same host tree generates the same drift on return.
          const seed = random(Math.floor(tree.x * 411 + tree.z * 107) ^ 1349);
          const bearing = 6.283 * seed(),
            distance = tree.s * SPECIES[tree.t].crown * (0.42 + 0.36 * seed());
          for (let i = 0; i < 6; i++) {
            const a = bearing + 0.37 * i;
            const u = tree.x + Math.cos(a) * distance,
              v = tree.z + Math.sin(a) * distance;
            const site = sampleSite(field, u, v);
            const lod = seed(),
              scale = seed();
            if (!site || site.shade < 0.19 || (!site.bank && site.cover < 0.37)) continue;
            const h = (site.bank ? 0.86 : 0.65) * (0.68 + 0.63 * scale);
            this.thickets.push({ ...site, rot: a, layer: 'shrub', lod, h, w: h * (1.34 + lod) });
          }
        }
        if (d2 > reach ** 2) continue;
        air?.add(tree, d2);
        near.push(tree);
      }
      air?.end();
      if (trunks && trunks.length === near.length && trunks.every((tree, i) => tree === near[i])) return;
      trunks = near;
      this.limbs.length = 0;
      const sections = [];
      for (const tree of near) {
        const limb = !profile.simple && fallenLimb(field, tree);
        if (limb) {
          this.limbs.push(limb);
          addLimb(limb, sections);
        }
        const r = random(Math.floor(tree.x * 411 + tree.z * 107)),
          w = SPECIES[tree.t].radius * tree.s;
        const n = profile.simple ? 3 : tree.t === 2 ? 9 : 6;
        for (let k = 0; k < n; k++) {
          const path = [],
            a = k * 2.4 + r() * 0.57,
            len = w * (2.65 + 1.55 * r());
          for (let i = 0; i <= 5; i++) {
            const t = i / 5,
              ang = a + r() * 0.24;
            const u = tree.x + Math.sin(ang) * len * t,
              v = tree.z + Math.cos(ang) * len * t;
            if (
              i > 1 &&
              !zoneAt(
                field.map,
                Math.floor(v - field.map.z0) * field.map.width + Math.floor(u - field.map.x0),
              )
            )
              break;
            const y = field.height(u, v);
            if (!Number.isFinite(y) || y < field.water) break;
            path.push([
              u,
              y + w * (1.1 * (1 - t) ** 5 - 0.035 + (0.11 - 0.07 * r()) * Math.sin(t * 3.14)),
              v,
              w * (0.59 * (1 - t) ** 1.62 + 0.034),
            ]);
          }
          // If a path or water cuts a root short, taper it underground.
          if (path.length >= 3) {
            const tip = path[path.length - 1];
            tip[1] = field.height(tip[0], tip[2]) - 0.05 * w;
            tip[3] = 0.024 * w;
            sections.push([path, profile.simple ? 5 : 9]);
          }
        }
      }
      mesh.geometry.dispose();
      mesh.geometry = tubes(T, sections);
      mesh.visible = !!sections.length;
    },
    dispose() {
      air?.dispose();
      trunks = null;
      buckets.clear();
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

import { canopyAir } from './air.js';
import { fallenLimb, addLimb } from './deadwood.js';
import { lightPatch, stableShadows } from './skylight.js';
import { random, SPECIES, sampleSite } from './field.js';
import { texture, leaflet, spray } from './foliage.js';
import { addMotion } from './grass.js';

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
      const dy = -14 - Math.abs(dx) * (0.25 + 0.21 * t);
      const sy = y + side * 6;
      const hue = 121 - 37 * t + 10 * r(),
        lum = 31 + 17 * t + 10 * r();
      const col = (offset) => 'hsl(' + hue + ',29%,' + (lum + offset) + '%)';
      leaflet(ctx, mid, sy, dx, dy, 4, 6, col(5));
      const count = Math.ceil(Math.abs(dx) * 0.077);
      for (let i = 0; i < count; i++) {
        const q = (i + 0.58) / count;
        const x = mid + dx * q,
          v = sy + dy * q + 17 * q * (1 - q);
        const l = (5 + 14 * (1 - q * q)) * (0.8 + 0.3 * r());
        leaflet(ctx, x, v, side * l * (0.45 + 0.61 * q), -l, 4.9, -1, col(r() * 11));
        leaflet(ctx, x, v, side * l * 1.01, l * 0.52, 5.4, 1, col(-r() * 13));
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
    const a = j * 2.399 + r() * 0.36,
      tall = j / n,
      h = 0.65 + 0.35 * r(),
      reach = shrub ? 0.5 : (1.37 - 0.77 * tall) * (0.84 + 0.33 * r()),
      twist = r() * 0.96 - 0.48;
    const folded = !shrub && !low,
      steps = shrub ? 2 : folded ? 3 : 4,
      stride = folded ? 3 : 2;
    const lean = shrub ? 0 : (r() - 0.5) * 0.49,
      arch = shrub ? 0 : (1.54 - 0.98 * tall) * (0.89 + 0.24 * r());
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        d = reach * t ** 1.18;
      const y = shrub ? t * h * 1.22 : h * (1.78 * t - arch * t * t);
      const w = (shrub ? 0.32 : 0.213) * h;
      const angle = a + lean * t * t,
        co = Math.cos(angle),
        si = Math.sin(angle);
      for (let edge = 0; edge < stride; edge++) {
        const sign = (2 * edge) / (stride - 1) - 1;
        const k = pts.length / 3;
        // A raised central spine catches side light while the edges twist.
        const fold = folded && sign === 0 ? 0.46 * w * Math.sin(t * 3.14) : 0;
        pts.push(co * d - si * w * sign, y + sign * t * twist * w + fold, si * d + co * w * sign);
        uv.push(edge / (stride - 1), t);
        const v = (0.34 + 1.29 * t) * (0.82 + 0.62 * tall) * (1 + sign * twist * 0.45);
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

// Draw litter and angular bark chips together in a single small mipmapped patch.
function litter(ctx) {
  const r = random(7712);
  for (let j = 0; j < 11; j++) {
    const x = 116 + r() * 280,
      y = 112 + r() * 248,
      a = r() * 6.28,
      d = 63 + r() * 115;
    const dx = d * Math.sin(a),
      dy = d * Math.cos(a);
    leaflet(ctx, x, y + 6, dx, dy, 21, 17, '#604731');
    leaflet(
      ctx,
      x,
      y,
      dx,
      dy,
      17 + r() * 11,
      18,
      'hsl(' + (26 + r() * 25) + ',28%,' + (47 + 40 * r()) + '%)',
    );
  }
  for (let j = 0; j < 4; j++) {
    ctx.save();
    ctx.translate(120 + r() * 300, 99 + r() * 280);
    ctx.rotate(5 * r());
    ctx.fillStyle = '#a07952';
    ctx.fillRect(0, 0, 85, 19);
    ctx.fillStyle = '#d5b88a';
    ctx.fillRect(2, 3, 77, 4);
    ctx.restore();
  }
}
// Joined tapering open-ended tubes for forked sticks and flared roots.
function tubes(T, sections) {
  const pts = [],
    uv = [],
    idx = [],
    colors = [];
  for (const [path, sides, kind] of sections) {
    path.forEach(([x, y, z, r], i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const fungus = kind === 'bracket';
      const side = new T.Vector3()
        .crossVectors(axis, fungus ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
        .normalize();
      const top = new T.Vector3().crossVectors(side, axis);
      for (let j = 0; j <= sides; j++) {
        const p = new T.Vector3(x, y, z),
          ang = (j * 6.283185) / sides;
        p.addScaledVector(side, Math.cos(ang) * r).addScaledVector(top, Math.sin(ang) * r);
        const k = pts.length / 3;
        pts.push(p.x, p.y, p.z);
        uv.push(j / sides, i * (kind === 'wood' ? 0.25 : 0.42));
        const v =
          kind === 'peel'
            ? 1.35
            : (kind === 'wood' ? 0.36 : 0.34) + (kind === 'wood' ? 0.71 : 0.51) * Math.max(0, Math.sin(ang));
        if (fungus) {
          // Ochre cap, cream lip and a shaded underside. A negative u
          // marks the fruiting body, which doesn't carry a bark texture.
          uv[uv.length - 2] = -1;
          const shade = [0.36, 1.24, 0.86, 0.56][i] * (1 + 0.08 * Math.cos(ang * 3));
          colors.push(shade, shade * (i === 1 ? 0.8 : 0.47), shade * (i === 1 ? 0.5 : 0.18));
        } else colors.push(v, 0.96 * v, 0.88 * v);
        if (i && j) {
          const u = k - sides - 1;
          idx.push(u - 1, k - 1, k, u - 1, k, u);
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
    geo.setAttribute(name, new T.Float32BufferAttribute(data, k));
  geo.setIndex(idx);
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
    const map = texture(T, profile.card, shrub ? groundCover : frond, scans.grass);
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
  layers.litter = [leaf, new T.MeshLambertMaterial({ map: texture(T, 256, litter), alphaTest: 0.38 }), n];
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
    vec4 speck=texture2D(map,vMapUv*vec2(7.0,4.85));
    // Pale lichen follows the grain, with broken patches of moss where
    // fissures hold water. Reuse the small-scale bark texture for both.
    float moss=smoothstep(.47,.63,barkPatch.a+.84*(speck.a-.5));
    float lichen=smoothstep(.56,.77,speck.a+.67*(barkPatch.a-.5));
    float fleck=.37+3.41*speck.g;
    vec3 mossColor=mix(vec3(.122,.19,.062),vec3(.39,.44,.33),lichen)*fleck;
    diffuseColor.rgb*=vMapUv.x<0. ? vec3(.61) : mix(barkPatch.rgb*(.53+1.4*speck.r),mossColor,moss);`,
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
  let last = '';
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
      const sections = [];
      this.limbs.length = this.thickets.length = 0;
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
              !field.map.zones[Math.floor(v - field.map.z0) * field.map.width + Math.floor(u - field.map.x0)]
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
      air?.end();
      mesh.geometry.dispose();
      mesh.geometry = tubes(T, sections);
      mesh.visible = !!sections.length;
    },
    dispose() {
      air?.dispose();
      buckets.clear();
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

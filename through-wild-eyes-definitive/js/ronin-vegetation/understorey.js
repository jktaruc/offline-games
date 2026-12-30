import { random, SPECIES } from './field.js';
import { texture, leaflet, spray } from './foliage.js';
import { addMotion } from './grass.js';

function frond(ctx) {
  const r = random(290);
  ctx.strokeStyle = '#bcba71';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.lineTo(256, 20);
  ctx.stroke();
  for (let j = 0; j < 18; j++) {
    const t = j / 18,
      y = 452 - 417 * t;
    const reach = 216 * Math.sin(0.84 + t * 2.3) ** 0.82;
    for (const side of [-1, 1]) {
      const dx = side * reach * (0.83 + 0.2 * r()),
        dy = -22 - Math.abs(dx) * 0.29;
      const sy = y + side * 4;
      const hue = 94 + 12 * r() - 9 * t;
      const lum = 29 + 12 * t + 8 * r();
      const col = (offset) => 'hsl(' + hue + ',32%,' + (lum + offset) + '%)';
      leaflet(ctx, 256, sy, dx, dy, 6, -6, col(7));
      const n = Math.ceil(Math.abs(dx) * 0.077);
      for (let i = 0; i < n; i++) {
        const q = (i + 0.4) / n,
          x = 256 + dx * q,
          v = sy + dy * q - 16 * q * (1 - q);
        const l = (1 - q * q) * 19 + 4;
        leaflet(ctx, x, v, side * l * 0.46, -l, 6, -2, col(r() * 8));
        leaflet(ctx, x, v, side * l * 0.87, l * 0.56, 7, 1, col(-r() * 9));
      }
    }
  }
  leaflet(ctx, 256, 48, 3, -46, 10, -2, '#a7bb62');
}
function fans(T, shrub, low) {
  const r = random(shrub ? 82 : 821),
    n = low ? 6 : shrub ? 8 : 12;
  const pts = [],
    uv = [],
    idx = [],
    colors = [];
  for (let j = 0; j < n; j++) {
    const a = j * 2.399 + r() * 0.36,
      c = Math.cos(a),
      s = Math.sin(a),
      tall = j / n,
      h = 0.65 + 0.35 * r(),
      reach = shrub ? 0.5 : 1.09 - 0.71 * tall,
      twist = r() * 0.96 - 0.48;
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        d = reach * t ** 1.26,
        y = shrub ? t * h * 1.22 : h * (1.66 * t - (1.42 - 0.86 * tall) * t * t);
      const w = (shrub ? 0.32 : 0.19) * h;
      const k = pts.length / 3;
      for (const sign of [-1, 1]) {
        pts.push(c * d - s * w * sign, y + sign * t * twist * w, s * d + c * w * sign);
        uv.push((sign + 1) * 0.5, t);
        const v = (0.33 + 1.01 * t) * (0.79 + 0.68 * tall);
        colors.push(v * (0.78 + 0.3 * t), v, v * (0.96 - 0.25 * t));
      }
      if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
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
  for (const [path, sides] of sections) {
    path.forEach(([x, y, z, r], i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const side = new T.Vector3().crossVectors(axis, new T.Vector3(0, 1, 0)).normalize();
      const top = new T.Vector3().crossVectors(side, axis);
      for (let j = 0; j <= sides; j++) {
        const p = new T.Vector3(x, y, z),
          ang = (j * 6.283185) / sides;
        p.addScaledVector(side, Math.cos(ang) * r).addScaledVector(top, Math.sin(ang) * r);
        const k = pts.length / 3;
        pts.push(p.x, p.y, p.z);
        uv.push(j / sides, i * 0.42);
        const v = 0.34 + 0.51 * Math.max(0, Math.sin(ang));
        colors.push(v, 0.96 * v, 0.88 * v);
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
export function herbs(T, profile, wind) {
  const cap = Math.ceil(profile.radius ** 2 * profile.herbs * 1.5),
    layers = {};
  for (const key of profile.simple ? ['fern'] : ['fern', 'shrub']) {
    const shrub = key === 'shrub';
    const map = texture(T, profile.card, shrub ? (ctx) => spray(ctx, 'narrow', random(351)) : frond);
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
    layers[key] = [fans(T, shrub, profile.simple), mat, cap];
  }
  const n = Math.ceil(profile.radius ** 2 * profile.debris * 1.45);
  const leaf = new T.PlaneGeometry(1, 1);
  leaf.rotateX(-Math.PI / 2);
  layers.litter = [
    leaf,
    new T.MeshStandardMaterial({ map: texture(T, 256, litter), alphaTest: 0.38, roughness: 1 }),
    n,
  ];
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
export function roots(T, scene, trees, field, profile, bark) {
  const mat = new T.MeshStandardMaterial({
    map: bark,
    color: 0xd8cdbe,
    roughness: 1,
    side: T.DoubleSide,
    vertexColors: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec4 barkPatch=texture2D(map,vMapUv);
    diffuseColor.rgb*=mix(barkPatch.rgb,vec3(.14,.20,.051)*(.6+2.*barkPatch.g),smoothstep(.44,.66,barkPatch.a));`,
    );
  };
  const mesh = new T.Mesh(new T.BufferGeometry(), mat);
  mesh.name = 'Exposed roots';
  mesh.receiveShadow = true;
  scene.add(mesh);
  let last = '';
  return {
    mesh,
    update(camera) {
      const { x, z } = camera.position;
      const key = Math.floor(x / 5) + ',' + Math.floor(z / 5);
      if (key === last) return;
      last = key;
      const sections = [];
      for (const tree of trees) {
        if ((tree.x - x) ** 2 + (tree.z - z) ** 2 > (profile.radius + 4) ** 2) continue;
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
      mesh.geometry.dispose();
      mesh.geometry = tubes(T, sections);
      mesh.visible = !!sections.length;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

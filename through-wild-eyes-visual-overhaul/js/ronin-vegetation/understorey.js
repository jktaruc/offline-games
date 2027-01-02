import { random, SPECIES } from './field.js?v=37dcc9346c';
import { texture, leaflet, spray } from './foliage.js?v=37dcc9346c';
import { addMotion } from './grass.js?v=37dcc9346c';

function frond(ctx) {
  const r = random(290);
  ctx.strokeStyle = '#a9ab5a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.lineTo(256, 12);
  ctx.stroke();
  for (let j = 0; j < 18; j++) {
    const t = j / 18;
    const y = 461 - 410 * t;
    const w = 195 * Math.pow(Math.sin(0.67 + t * 2.42), 0.8);
    for (const side of [-1, 1]) {
      const shade = 31 + 10 * t + 9 * r();
      const col = 'hsl(' + (77 + 12 * r()) + ',36%,' + shade + '%)';
      const len = w * (0.87 + 0.28 * r());
      leaflet(ctx, 256, y + side * 3, side * len, -(26 + len * 0.36), 7 + 4 * r(), side * 11, col, true);
      for (let n = 1; n < 10; n++) {
        const q = n / 10;
        const x = 256 + side * len * q;
        const v = y + side * 3 - (26 + len * 0.36) * q + 30 * q * (1 - q);
        leaflet(ctx, x, v, side * len * 0.075, -8, 2.1, 2, col);
      }
    }
  }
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
      c = Math.cos(a),
      s = Math.sin(a),
      tall = j / n,
      h = 0.62 + 0.42 * r(),
      reach = shrub ? 0.5 : 0.99 - 0.72 * tall;
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        d = reach * t ** 1.26,
        y = shrub ? t * h * 1.22 : h * (1.58 * t - (1.17 - 0.75 * tall) * t * t);
      const w = (shrub ? 0.32 : 0.21) * h;
      const k = pts.length / 3;
      for (const sign of [-1, 1]) {
        pts.push(c * d - s * w * sign, y + sign * t * 0.043, s * d + c * w * sign);
        uv.push((sign + 1) * 0.5, t);
        const v = (0.56 + 0.57 * t) * (0.8 + 0.31 * tall);
        colors.push(v, v, v * 0.94);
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
  const colours = ['#c4954d','#b4a775','#996035','#d6af78','#7b7842','#a85432'];
  for (let j = 0; j < 9; j++) {
    const x = 99 + r()*312, y = 92 + r()*319;
    // Angle from a loose ring into the patch, leaving a transparent
    // border. Differing petioles and creases keep the silhouettes distinct.
    const a = Math.atan2(256-y,256-x) + (r()-.5)*2.16;
    const length = 78 + 110*r();
    const dx = length*Math.cos(a), dy = length*Math.sin(a);
    const width = length*(.11 + r()*.10), curl = length*(r()-.5)*.88;
    leaflet(ctx,x+5,y+8,dx,dy,width+3,curl,'#432d1c');
    leaflet(ctx,x,y,dx,dy,width,curl,colours[j % colours.length],true);
    ctx.strokeStyle = '#896342';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x-.13*dx,y-.13*dy);
    ctx.lineTo(x,y);
    ctx.stroke();
  }
  // Split seed capsules among the curled leaves, baked into the litter
  // patch so they cast a contact shadow even with shadow maps off.
  for (let j=0;j<5;j++) {
    const x=216+j*22+11*Math.sin(4*j), y=318+27*Math.cos(2*j);
    for (const [dx,dy,r,c] of [[4,5,12,'#412817'],[0,0,11,'#c5a07b'],[1,-2,7,'#5b3826'],[2,0,4,'#322018']]) {
      ctx.beginPath();
      ctx.arc(x+dx,y+dy,r,0,Math.PI*2);
      ctx.fillStyle=c;
      ctx.fill();
    }
  }
  // Narrow strips of peeling bark with irregular ends.
  for (let j = 0; j < 3; j++) {
    ctx.save();
    ctx.translate(142 + r()*212,128 + r()*250);
    ctx.rotate(5*r());
    ctx.fillStyle = '#825336';
    ctx.beginPath();
    ctx.moveTo(-60,14);
    ctx.quadraticCurveTo(-14,-14,90,-9);
    ctx.lineTo(83,-2);ctx.lineTo(103,4);
    ctx.quadraticCurveTo(6,1,-60,27);
    ctx.fill();
    ctx.strokeStyle = '#d5b88a';
    ctx.lineWidth = 4;
    ctx.beginPath();ctx.moveTo(-56,17);
    ctx.quadraticCurveTo(-8,-8,76,-6);ctx.stroke();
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
    const mat = new T.MeshStandardMaterial({
      map,
      alphaTest: 0.33,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 1,
    });
    addMotion(mat, wind, profile, 0.14);
    layers[key] = [fans(T, shrub, profile.simple), mat, cap];
  }
  const n = Math.ceil(profile.radius ** 2 * profile.debris * 1.45);
  // A shallow roll gives the pile a raised centre and two grounded
  // edges. These pieces share the existing litter batch on both presets.
  const leaf = new T.PlaneGeometry(1, 1, 2, 1);
  leaf.rotateX(-Math.PI / 2);
  leaf.attributes.position.setY(1,.055);
  leaf.attributes.position.setY(4,.028);
  leaf.computeVertexNormals();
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
  const stone = new T.DodecahedronGeometry(0.53);
  stone.scale(1, 0.52, 0.78);
  const rough = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, flatShading: true });
  layers.stick = [twig, rough, Math.ceil(n * 0.23)];
  layers.stone = [stone, rough, Math.ceil(n * 0.18)];
  return layers;
}

// A single local batch follows the viewer. Endpoint heights are sampled
// separately so a sloping bank does not leave roots suspended in the air.
export function roots(T, scene, trees, field, profile, bark) {
  const mat = new T.MeshStandardMaterial({
    map: bark,
    color: 0x988257,
    roughness: 1,
    side: T.DoubleSide,
    vertexColors: true,
  });
  const mesh = new T.Mesh(new T.BufferGeometry(), mat);
  mesh.name = 'Exposed roots';
  mesh.receiveShadow = true;
  scene.add(mesh);
  // A moving camera only visits a small neighbourhood of the park.
  const cells = new Map(), side = profile.radius + 4;
  for (const tree of trees) {
    const key = Math.floor(tree.x / side) + ',' + Math.floor(tree.z / side);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(tree);
  }
  let last = '';
  return {
    mesh,
    update(camera) {
      const { x, z } = camera.position;
      const key = Math.floor(x / 5) + ',' + Math.floor(z / 5);
      if (key === last) return;
      last = key;
      const sections = [];
      const cx = Math.floor(x / side), cz = Math.floor(z / side);
      for (let i = cx - 1; i <= cx + 1; i++)
        for (let j = cz - 1; j <= cz + 1; j++)
          for (const tree of cells.get(i + ',' + j) || []) {
            if ((tree.x - x) ** 2 + (tree.z - z) ** 2 > (profile.radius + 4) ** 2) continue;
            const r = random(Math.floor(tree.x * 411 + tree.z * 107)),
              w = SPECIES[tree.t].radius * tree.s;
            const n = profile.simple ? 3 : tree.t === 2 ? 9 : 6;
            let junction,heading;
            for (let k = 0; k < n; k++) {
              // Use every third tube as a fork. Both branches sample the
              // bank at each bend, and the ends taper into the ground.
              const fork=!profile.simple && k%3===2 && junction;
              const path = [],
                a = fork ? heading+.48+r()*.61 : k*2.4+r()*.57,
                len = w * (fork ? 1.4+1.1*r() : 2.9+1.7*r()),
                rise = w * (fork ? .18 : 1);
              const x0=fork ? junction[0] : tree.x, z0=fork ? junction[2] : tree.z;
              for (let i = 0; i <= 5; i++) {
                const t = i / 5,
                  ang = a + r() * 0.24;
                const u = x0 + Math.sin(ang) * len * t,
                  v = z0 + Math.cos(ang) * len * t;
                const y = field.height(u, v);
                if (!Number.isFinite(y) || y < field.water) break;
                const crest = rise*(.93*(1-t)**6+.054*Math.sin(4*t));
                path.push([u, y+crest-.047*w, v, rise*(.52*(1-t)**2+.039)]);
              }
              if (!fork) {junction=path[2];heading=a;}
              if (path.length >= 2) sections.push([path, fork ? 4 : 6]);
            }
          }
      mesh.geometry.dispose();
      mesh.geometry = tubes(T, sections);
      mesh.visible = !!sections.length;
    },
    dispose() {
      cells.clear();
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

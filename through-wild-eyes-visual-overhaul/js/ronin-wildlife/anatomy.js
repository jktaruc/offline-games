// Sections are [longitudinal z, centre height, half width, half depth] in metres.
// Use one connected envelope between landmarks, including asymmetric profiles.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const { sin, cos, PI, max, min } = Math;

export function section(stations, at) {
  const f = at * (stations.length - 1);
  const i = min(stations.length - 2, Math.floor(f)),
    t = f - i;
  const a = stations[max(0, i - 1)],
    b = stations[i],
    c = stations[i + 1],
    d = stations[min(i + 2, stations.length - 1)];
  return b.map(
    (v, k) =>
      v +
      0.5 *
        t *
        (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))),
  );
}

export function patch(rows, sides, point, wrap = false) {
  const xyz = [],
    indices = [];
  const width = sides + (wrap ? 0 : 1);
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < width; j++) {
      xyz.push(...point(i / rows, j / sides));
      if (i === 0 || (!wrap && j === sides)) continue;
      const k = i * width + j,
        n = i * width + ((j + 1) % width);
      indices.push(k - width, n - width, k, k, n - width, n);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function contour(points, detail, sides = 22) {
  const rows = max(points.length - 1, Math.round(points.length * 2 * detail));
  return patch(
    rows,
    max(7, Math.round(sides * detail)),
    (t, u) => {
      const [z, y, w, h] = section(points, t);
      return [max(0.00001, w) * cos(2 * PI * u), y + max(0.00001, h) * sin(2 * PI * u), z];
    },
    true,
  );
}

// Taper around a curved centreline without the blunt, open end of a tube.
export function claw(path, radius, sides = 5) {
  const curve = new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v)));
  const g = new T.TubeGeometry(curve, 5, 1, sides, false);
  const p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (sides + 1)) / 5,
      c = curve.getPointAt(t),
      r = radius * (1 - 0.99 * t * t);
    p.setXYZ(i, c.x + n.getX(i) * r, c.y + n.getY(i) * r, c.z + n.getZ(i) * r);
  }
  g.computeVertexNormals();
  return g;
}

// Directional locks anchored to the same contour as the underlying skin.
// Short strips are merged by the species batcher. One sided at grazing angles.
export function guardHairs(part, parent, points, count, length, tint) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963,
      base = 0.1 + 0.67 * ((i * 43.371) % 1),
      span = 0.077 + 0.049 * sin(i * 1.63);
    const h = length * (0.68 + 0.3 * sin(3.74 * i));
    const g = patch(2, 1, (t, u) => {
      const [z, y, w, r] = section(points, base + t * 0.087);
      const b = a + (u - 0.5) * span * (1 - 0.99 * t) + 0.037 * t * cos(i);
      const lift = t * h - 0.0006;
      return [(w + lift) * cos(b), y + (r + lift) * sin(b), z + t * h];
    });
    part(parent, g, (ix, x, y, z) =>
      tint(x, y, z)
        .clone()
        .multiplyScalar(0.87 + 0.06 * ix),
    );
  }
}

// Independent idle clocks stay out of the game simulation's RNG stream.
let sequence = 0;
export function attention() {
  let seed = (++sequence * 15485863) % 2147483647;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let next = 0.7 + 2 * rand(),
    target = 0,
    blink = 0.9 + rand() * 3,
    turn = 0,
    ear = -1,
    side = 1,
    tidy = 6 + rand() * 11;
  const frame = {};
  return (s) => {
    const t = s.time,
      active = s.walk || s.call || s.feed || s.watch || s.mode === 'fly' || s.mode === 'climb';
    if (t > next) {
      target = (rand() - 0.5) * 0.65;
      next = t + 0.9 + rand() * 3.8;
      ear = t;
      side = rand() < 0.5 ? -1 : 1;
    }
    if (t > blink + 0.11) blink = t + 1.45 + rand() * 4.85;
    if (active) tidy = t + 4;
    if (t > tidy + 1.7) tidy = t + 6 + rand() * 18;
    turn += ((active ? 0 : target) - turn) * (1 - Math.exp(-5 * s.dt));
    frame.yaw = turn;
    frame.breath = 0.5 + 0.5 * sin(t * 2.44 + 0.2 * sin(t * 1.62) + side * 0.08);
    frame.open = max(0.045, min(1, Math.abs(t - blink) / 0.097));
    frame.ear = side * max(0, 1 - 6 * Math.abs(t - ear - 0.185));
    frame.groom = s.groom || (!active && t > tidy ? sin(((t - tidy) * PI) / 1.7) ** 2 : 0);
    return frame;
  };
}

// Bind an indexed loft in the first joint's local coordinates. The overlapping
// influence spans one joint interval. Distal caps stay on the terminal bone.
export function bindChain(geometry, joints, material, axis, spacing, colour) {
  const positions = geometry.attributes.position;
  const indices = [],
    weights = [],
    colors = [];
  for (let i = 0; i < positions.count; i++) {
    const f = min(joints.length - 1, max(0, positions.getComponent(i, axis) / spacing - 0.5));
    const j = Math.floor(f),
      b = f - j;
    indices.push(j, min(j + 1, joints.length - 1), 0, 0);
    weights.push(1 - b, b, 0, 0);
    const c = colour(positions.getX(i), positions.getY(i), positions.getZ(i));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(geometry, material);
  skin.frustumCulled = false;
  skin.castShadow = true;
  joints[0].add(skin);
  joints[0].updateWorldMatrix(true, true);
  skin.bind(new T.Skeleton(joints));
  return skin;
}

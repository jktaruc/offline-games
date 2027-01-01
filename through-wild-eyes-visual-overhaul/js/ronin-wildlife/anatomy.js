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
export function attention(habits = ['groom', 'stretch', 'resting']) {
  let seed = (++sequence * 15485863) % 2147483647;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let next = 0.7 + 2 * rand(),
    target = 0,
    blink = 0.9 + rand() * 3,
    turn = 0,
    ear = -1,
    side = 1,
    start = 6 + rand() * 11,
    action = '',
    duration = 0;
  const phase = rand() * PI * 2;
  const frame = { groom: 0, stretch: 0, resting: 0, drink: 0 };
  return (s,blinkCurve) => {
    const t = s.time, dt = min(.2, s.dt);
    const alert = Math.abs(s.look || 0) > .09;
    const active = alert || s.brace || s.walk || s.hop || s.sidle || s.call || s.feed || s.watch || s.bash ||
      s.flapping || s.first || ['fly','dive','climb','leap','den','approach'].includes(s.mode);
    if (t > next) {
      target = (rand() - 0.5) * 0.65;
      next = t + 0.9 + rand() * 3.8;
      ear = t;
      side = rand() < 0.5 ? -1 : 1;
    }
    if (t > blink + 0.11) blink = t + 1.45 + rand() * 4.85;
    // A disturbance cancels the whole bout. Never resume halfway through a
    // preen when a call, a dive or a feeding interaction finishes.
    if (active || s.social || (action && t >= start + duration)) {
      if (action || start < t + 2) start = t + 4 + rand() * 12;
      action = '';
    } else if (!action && t >= start) {
      action = habits[Math.floor(rand() * habits.length)];
      if (action === 'drink' && s.mode !== 'swim') action = 'resting';
      start = t;
      duration = (action === 'resting' ? 4.3 : 1.65) + rand() * .86;
    }
    const forced = s.groom ? 'groom' : s.stretch ? 'stretch' : s.resting ? 'resting' : s.drink ? 'drink' : '';
    const cue = active ? '' : forced || action;
    const amount = forced ? 1 : action ? sin((t - start) * PI / duration) ** 2 : 0;
    const gain = 1 - Math.exp(-(active ? 18 : 9) * dt);
    for (const key of habits) {
      // A paired preen or doze drives an eased weight, independent of
      // when this individual's next random idle was due.
      const weight=s.social && !s.call ? s.social[key] || 0 : key===cue ? amount : 0;
      frame[key] += (weight - frame[key]) * gain;
      if (frame[key] < .0001) frame[key] = 0;
    }
    turn += ((active || cue || s.social ? 0 : target) - turn) * (1 - Math.exp(-5 * dt));
    frame.yaw = turn;
    frame.breath = 0.5 + 0.5 * sin(t * 2.44 + 0.2 * sin(t * 1.62) + phase);
    frame.open = max(0.045, min(1, blinkCurve ? blinkCurve(t-blink) : Math.abs(t - blink) / .097, 1 - 1.24 * frame.resting));
    frame.ear = side * max(0, 1 - 6 * Math.abs(t - ear - 0.185));
    return frame;
  };
}

// Close the hand before the elbow. The authored resting coverts emerge
// from inside the torso while the flight feathers sweep down the flank.
// Each endpoint culls the hidden mesh. No alpha sorting or extra passes.
const ease = x => (x = min(1, max(0, x)), x*x*(3-2*x));
export function coverts(closed, opening, ruffle) {
  const amount = ease((.69 - opening) / .55);
  closed.visible = amount > .002;
  closed.scale.set(.47 + .53 * amount + .035 * ruffle, .61 + .39 * amount, .44 + .56 * amount);
}
// Two relative poses on the already batched flight feathers. The base of
// each vane stays seated at the wrist. Long outer tips flex the most.
// Only player wings use the extra position samples. No per-frame uploads.
function flightVanes(hand, stack) {
  const vanes=[];
  hand.traverse(o=>{
    if(!o.isMesh || o.isSkinnedMesh)return;
    const g=o.geometry;
    if(g.morphAttributes.position)return;
    const p=g.attributes.position;
    let length=.001;
    for(let i=0;i<p.count;i++) length=max(length,Math.hypot(p.getX(i),p.getZ(i)));
    const flex=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const fan=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const channels=[flex,fan];
    flex.name='Tip load'; fan.name='Primary overlap';
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), z=p.getZ(i);
      const w=min(1,max(0,(x-.008)/length));
      const theta=-.34*w*w*z/length;
      const c=cos(theta)-1,s=sin(theta);
      // Cup the pressure side and flex the tips. Rotate the outermost
      // feathers toward the centre of the fan on the return stroke.
      flex.setXYZ(i,-.009*x*w,.119*x*w*(1-.24*z/length),.021*w*z);
      fan.setXYZ(i,c*x-s*z,.026*w*z,c*z+s*x);
    }
    if (stack) {
      // Two quadrature poses give each primary a different phase and
      // torsional response without one uniform or draw per feather.
      const twist=fan.clone(), recoil=fan.clone();
      twist.array.fill(0);
      recoil.array.fill(0);
      twist.name='Rachis twist';
      recoil.name='Vane recoil';
      stack(p,fan,twist,recoil);
      channels.push(twist,recoil);
    }
    g.morphTargetsRelative=true;
    g.morphAttributes.position=channels;
    o.updateMorphTargets();
    vanes.push(o);
  });
  return vanes;
}

// A parrot flexes the elbow while sweeping the primaries along the back.
// Foreshorten just the inner wing. The wrist follows its end and the hand
// retains its length. All relative feather poses are stored by the tour.
export function foldParrot(arm, hand, opening, side, load, gust, stack, phase, power) {
  const vanes = hand._flightVanes ||= flightVanes(hand,stack);
  const spread = ease((opening-.12)/.84);
  const reach = ease(opening/.93);
  const arc = reach*(1-reach)*4;
  arm.visible = opening > .002;
  arm.scale.set(side,1,1);
  // Inner coverts pivot away from the breast as the elbow clears the flank.
  const span = .105+.895*reach;
  for(const part of arm.children) if(part!==hand)
    part.scale.set(span,.35+.65*reach,.17+.83*reach);
  // Settle the folded tips under the lesser coverts before culling.
  hand.position.set(.183*span-.012*(1-reach),.006-.024*(1-reach),-.016*reach+.023*arc);
  hand.rotation.x*=reach;
  hand.rotation.y=hand.rotation.y*spread-.41*(1-spread)-.29*arc;
  hand.rotation.z=hand.rotation.z*reach+.18*arc;
  hand.scale.z=.32+.68*spread;
  for(const vane of vanes) {
    const poses=vane.morphTargetInfluences;
    poses[0]=max(-1,min(1,opening*(load+.12*gust)+.32*arc));
    poses[1]=1-spread*(1-.22*max(0,-load));
    poses[2]=spread*(power*sin(phase)+.26*gust);
    poses[3]=spread*(power*cos(phase)+.24*load);
  }
}

export function foldHand(arm, hand, opening, side, load, gust=0) {
  if (load !== undefined) {
    const vanes = hand._flightVanes ||= flightVanes(hand);
    const travel=4*opening*(1-opening);
    for (const vane of vanes) {
      const poses=vane.morphTargetInfluences;
      poses[0]=max(-1,min(1,opening*(load+gust*.14)+.53*travel));
      poses[1]=min(1,.82*travel+.33*max(0,-load)*opening);
    }
  }
  const width = ease(opening / .41);
  arm.visible = opening > .002;
  arm.scale.y = .21 + .79 * width;
  arm.scale.z = .18 + .82 * width;
  arm.scale.x = side * (opening + .16 * opening * (1 - opening));
  const curl = ease((.91 - opening) / .79);
  hand.rotation.y -= .68 * curl;
  hand.rotation.z -= .18 * curl;
  hand.scale.z = 1 - .61 * curl;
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

// Jaw sockets are in each skull's local metres. Food remains a visual cue.
// Resource ownership, prey attachment, rewards and interruption stay in the game.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

import { edibleMaterial } from '../cockatoo-uv.js?v=4830a810e6';
import { smallPrey } from './small-animals.js?v=4830a810e6';

const sockets = {
  cockatoo: [0, -0.045, -0.061, ['gumnut', 'lawn']],
  duck: [0, -0.026, -0.144, ['weed', 'lawn']],
  possum: [0, -0.017, -0.09, ['leaves', 'fig']],
  ibis: [0, -0.054, -0.18, ['grubs', 'shallows']],
  waterdragon: [0, -0.009, -0.069, ['insects']],
  // Laboratory only. In the park Kookaburra uses the actual captured prey.
  kookaburra: [0, -0.016, -0.115, ['grubs']],
  flyingfox: [0, -0.029, -0.064, ['fig','blossom']],
};
const { sin, cos, PI, max, min } = Math;

// One indexed, coloured mesh per prop. The local origin is the bite point.
function morsel(kind) {
  const xyz = [],
    rgb = [],
    indices = [],
    colour = new T.Color();
  function patch(rows, cols, point) {
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const [x, y, z, c, shade = 1] = point(i / rows, j / cols, (2 * PI * j) / cols);
        colour.setHex(c).multiplyScalar(shade);
        rgb.push(colour.r, colour.g, colour.b);
        const k = xyz.length / 3,
          w = cols + 1;
        xyz.push(x, y, z);
        if (i && j) indices.push(k - w - 1, k - w, k, k - w - 1, k, k - 1);
      }
  }
  if (kind === 'fig') {
    // Uneven cheeks, short stalk, lighter ripening shoulder and ostiole.
    patch(15, 20, (t, u, a) => {
      const h = PI * t,
        r = 0.0145 * sin(h) * (1 - 0.16 * cos(h)) * (1 + 0.04 * cos(5 * a + t));
      const freckles = sin(111 * t + 77 * u) * sin(79 * u - 40 * t);
      return [
        r * cos(a) + 0.002 * t * t,
        0.016 * cos(h) - 0.005,
        r * sin(a) - 0.01,
        t > 0.91 ? 0x501d2e : freckles > 0.78 ? 0xe8a558 : t < 0.24 ? 0xa74c2e : 0x983344,
        0.85 + 0.14 * sin(8 * a + t * 7) + 0.12 * cos(h),
      ];
    });
    patch(4, 7, (t, u, a) => [
      0.004 * t * t + (0.002 - 0.001 * t) * cos(a),
      0.009 + 0.009 * t,
      -0.01 + 0.0016 * sin(a),
      0x738036,
      0.78 + 0.2 * cos(3 * a),
    ]);
  } else if (kind === 'blossom') {
    // A cupped calyx and a brush of stamens in one indexed mesh.
    patch(6,12,(t,u,a)=>{
      const r=.003+.006*Math.sin(t*1.8);
      return [r*cos(a),r*sin(a)-.003,-.012*t,t<.35?0x737c42:0xb76446];
    });
    for (let i=0;i<29;i++) {
      const phi=2.399963*i;
      const spread=Math.sqrt((i+.5)/29);
      patch(5,4,(t,u,a)=>{
        const r=spread*(.007+.012*t*t);
        const width=t>.98?.0014:.00058;
        return [r*cos(phi)+width*cos(a), r*sin(phi)+width*sin(a)-.003,
          -.009-(.019-.006*spread+.002*sin(i))*t,t>.98?0xfeb734:0xfff0ba];
      });
    }
  } else if (kind === 'grubs') {
    // A clitellum, fine annuli and two limp, unequally long ends.
    patch(40, 7, (t, u, a) => {
      const v = t * 2 - 1,
        r = 0.004 * (1 - 0.8 * v ** 8) * (1 + 0.09 * cos(40 * PI * t));
      return [
        v * 0.041,
        r * cos(a) - 0.026 * v * v,
        r * sin(a) + 0.004 * sin(5 * v),
        t > 0.29 && t < 0.41 ? 0xd69774 : 0x984633,
        0.93 + 0.07 * cos(40 * PI * t),
      ];
    });
  } else if (kind === 'gumnut') {
    patch(14, 14, (t, u, a) => {
      const r =
        0.011 *
        (0.92 - 0.7 * t ** 3 + 0.19 * sin(PI * t) - 0.14 * sin(4 * PI * t)) *
        (1 + 0.036 * sin(7 * a));
      return [
        r * cos(a),
        0.008 - 0.025 * t,
        r * sin(a) - 0.003,
        t < 0.12 ? 0xb29154 : 0x836039,
        0.88 + 0.12 * cos(a * 6),
      ];
    });
    patch(4, 14, (t, u, a) => [
      0.0102 * t * cos(a),
      0.004 + 0.004 * t,
      0.0102 * t * sin(a) - 0.003,
      0x50381f,
    ]);
  } else {
    // Fold about a pale midrib. Use shorter, narrower blades for grass.
    const blade = kind === 'lawn',
      long = blade ? 0.043 : kind === 'leaves' ? 0.088 : 0.064;
    patch(16, 8, (t, u) => {
      const v = 2 * u - 1,
        width = (blade ? 0.004 : 0.013) * sin(PI * t) ** 0.7;
      return [
        t * long - 0.01,
        -0.03 * t * t + 0.009 * sin(4 * t) + 0.36 * width * Math.abs(v),
        width * v - 0.01 * t,
        Math.abs(v) < 0.1 ? 0xb5bf69 : blade ? 0x98ac37 : kind === 'leaves' ? 0x578044 : 0x73a33e,
        0.86 + 0.1 * cos(24 * t - v * 2) + 0.12 * v,
      ];
    });
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}

export function equipForaging(model, id) {
  if (!sockets[id]) return model;
  const [x, y, z, kinds] = sockets[id];
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.79 });
  if (id === 'cockatoo') edibleMaterial(material);
  // Stable scene hierarchy so a tour can seek across a complete feeding bout.
  const props = kinds.map((kind) => {
    const o =
      kind === 'insects' || kind === 'shallows' ? smallPrey('beetle') : new T.Mesh(morsel(kind), material);
    o.name = 'Food · ' + kind;
    o.visible = false;
    o.position.set(x, y, z);
    model.head.add(o);
    return o;
  });
  const draw = model.pose;
  let inside = 0,
    previous = -1,
    bite = 0;
  model.pose = (s) => {
    const index = kinds.indexOf(s.foodKind || model.foodKind);
    const on =
      index >= 0 &&
      (s.chew || s.feed) &&
      !s.first &&
      !['fly', 'leap', 'climb', 'dive', 'approach'].includes(s.mode);
    if (previous !== index || !on) {
      if (previous >= 0) props[previous].visible = false;
      previous = index;
      inside = 0;
      bite = 0;
    }
    if (!on) return draw(s);
    const object = props[index];
    inside += s.dt;
    // Probe first, then bring the bill back up with the catch. Swimming
    // ducks also have to surface before they can work the plant material.
    const submerged = id === 'ibis' || (id === 'duck' && s.mode === 'swim');
    const delay = submerged ? 1.05 : 0;
    const liftOut = min(1, max(0, (inside - delay) * 2));
    const nut = kinds[index] === 'gumnut' && s.mode === 'perch' && !s.hop;
    const state = nut ? {...s, handle:T.MathUtils.smoothstep(inside,.11,.52)*min(1,s.chew||s.feed)} :
      submerged && liftOut>0 ? {...s,feed:s.feed*(1-liftOut)} : s;
    const beat = draw(state);
    if (inside < delay) return beat;
    const chew = 0.5 + 0.5 * sin(s.time * 19);
    const lift = min(1, (inside - delay) * 5);
    const ease = lift * lift * (3 - 2 * lift);
    const amount = min(1, s.chew || s.feed);
    bite = max(bite, min(1, (inside - delay) * 0.43));
    object.visible = true;
    const grub = kinds[index] === 'grubs';
    object.userData.move?.(s.time);
    object.rotation.set(
      0.27 * chew - 0.26,
      (kinds[index] === 'leaves' ? 0.92 : -0.35) + 0.62 * bite,
      grub ? 0.12 * sin(inside * 7) : 0.49 + 0.16 * sin(inside * 5),
    );
    object.position.set(
      x + 0.002 * sin(inside * 7),
      y - 0.002 * chew - 0.003 * (1 - ease),
      z + 0.002 * bite,
    );
    let grip=1;
    if (nut) {
      object.rotation.z = .23*sin(inside*8);
      object.rotation.y += .73*T.MathUtils.smoothstep(inside,.8,1.13);
      grip=model.feedFoot?.(object) ?? 1;
      object.visible=grip>0;
    }
    if (kinds[index] === 'blossom' && id === 'flyingfox' && !s.reduced && inside >= .48) {
      // The brush springs back at each contact as pollen comes loose.
      const tap = (inside - .48) % 1.03;
      const shake = Math.exp(-8*tap) * sin(32*tap);
      object.rotation.z += .36*shake;
      object.position.x += .006*shake;
    }
    if (kinds[index] === 'fig' && id === 'flyingfox') {
      // Rotate the fruit between bites. At the end of the feeding bout
      // release the spent pulp along gravity even with the skull inverted.
      const turn = 1 - Math.cos(Math.min(1,inside/1.6)*PI);
      object.rotation.y = -.14 + turn*.26;
      object.rotation.z *= .52;
      if (amount<1) {
        const drop = (1-amount)/3;
        model.head.updateWorldMatrix(true,false);
        object.position.applyMatrix4(model.head.matrixWorld);
        object.position.y -= 4.9*drop*drop;
        model.head.worldToLocal(object.position);
      }
    }
    object.scale.setScalar((object.isGroup ? 0.55 : 1) * ease * (1 - 0.34 * bite) * amount * grip);
    return beat;
  };
  return model;
}

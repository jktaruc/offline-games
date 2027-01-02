import { respiration, eyelid } from '../ronin-wildlife/quiet-motion.js?v=37dcc9346c';
import { Wingbeat } from '../ronin-wildlife/flight.js?v=37dcc9346c';
import { digits } from '../ronin-wildlife/grip.js?v=37dcc9346c';
import { coverts, foldHand, foldParrot, attention } from '../ronin-wildlife/anatomy.js?v=37dcc9346c';
import { stepCycle } from '../ronin-wildlife/contact.js?v=37dcc9346c';
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wildlifeMesh } from './coat.js?v=37dcc9346c';
// A hand-shaped Cacatua galerita. The horizontal face contours describe
// pixel height, bill-side edge, nape edge, half-width and cheek apex.
// The two sides meet at the forehead, chin and back of the skull.
function parrotFace(kit, head, young, low, fine) {
  const { grid, section, eyes } = kit,
    { sin, cos, PI } = Math;
  const unit = 0.000243,
    Z = (u) => (u - 324) * unit,
    Y = (v) => (225 - v) * unit;
  const face = [
    [48, 275, 279, 0.5, 277],
    [58, 200, 388, 49, 286],
    [83, 142, 462, 111, 292],
    [122, 95, 505, 166, 290],
    [172, 74, 550, 203, 285],
    [207, 83, 569, 216, 283],
    [253, 126, 578, 222, 278],
    [294, 170, 588, 220, 293],
    [347, 180, 598, 215, 313],
    [412, 166, 605, 214, 350],
    [465, 201, 604, 216, 366],
    [521, 255, 586, 205, 386],
    [592, 326, 556, 171, 404],
    [647, 397, 512, 105, 436],
    [693, 451, 453, 0.2, 452],
  ];
  function skull(t, s) {
    const [v, a, b, w, mid] = section(face, t),
      q = sin(s),
      u = mid + q * (q < 0 ? mid - a : b - mid);
    // Keep the yellow area in the atlas on the independently moving crest.
    const cap =
      Math.max(0, Math.min(1, (u - 245) / 158)) * Math.max(0, Math.min(1, (204 - v) / 70));
    const U = u - (u - 181) * cap * 0.81;
    return [cos(s) * w * unit, Y(v), Z(u), U, v + cap * 26, 1.07 - 0.2 * Math.pow(t, 5)];
  }
  grid(head, low ? 10 : fine ? 42 : 32, low ? 12 : fine ? 48 : 36, 0xf7f5ed, .0625, (t, u) => skull(t, 2 * PI * u));
  const beak = young ? 0.87 : 1;
  function bill(shape, tint, shade, joint=head) {
    grid(joint, low ? 7 : 18, low ? 8 : 21, tint, 3.0625, (t, f) => {
      const [v, a, b, w] = section(shape, t);
      const z = sin(2 * PI * f),
        u = (a + b) * 0.5 + (b - a) * 0.5 * z;
      return [
        unit * w * cos(2 * PI * f) * beak,
        Y(231 + (v - 231) * beak),
        Z(179 + (u - 179) * beak),
        u * 0.93 + 0.07 * (a + b) * 0.5,
        v,
        shade,
      ];
    });
  }
  bill(
    [
      [211, 87, 103, 13],
      [233, 74, 142, 69],
      [270, 47, 174, 101],
      [309, 32, 172, 105],
      [348, 28, 133, 83],
      [372, 32, 92, 59],
      [399, 43, 73, 37],
      [431, 60, 76, 20],
      [456, 84, 85, 0.2],
    ],
    0x454044,
    0.74,
  );
  if (!low) for (const side of [-1,1]) {
    // A shallow slit in the cere, with its outer edge raised into the
    // short feathers. Keep the pair tucked at the root of the upper bill.
    grid(head, 4, 12, 0x504a49, 3.1875, (t,u) => {
      const x=t*cos(2*PI*u), y=t*sin(2*PI*u);
      const rim=Math.exp(-((t-.78)**2)*60);
      return [
        side*(.0128+.00335*x)*beak,
        Y(238)+(.0018*y-.0011*x)*beak,
        Z(179+(-96+9*x-2.4*rim+4*y)*beak),
        null,null,.074+rim*.97+.08*t,
      ];
    });
    // Nest the dark lash line under a ridged blue-grey orbital rim.
    grid(head, 4, 24, 0x8e9fb4, 3.1875, (t,u) => {
      const a=2*PI*u, z=cos(a), y=sin(a);
      const r=.935+.59*t;
      return [
        side*(.05274+.00067*z*r+.00085*sin(PI*t)-.00132*t*t),
        Y(223)+.0058*y*r, Z(260)+.0061*z*r,
        null,null,(.15+.73*sin(PI*t))*(.95+.067*sin(16*a+t)),
      ];
    });
    // Short swept auriculars continue into the longer cheek coverts.
    for (let i=0; i<34; i++) {
      const row=Math.floor(i/7), j=i%7;
      const a=-.47+.217*j+.105*(row%2);
      const start=.406+.056*row+.012*sin(51*i);
      grid(head, 3, 2, 0xf5f3ee, .0625, (t,u) => {
        const b=a+.22*t+(u-.5)*.32*Math.sqrt(1-t**3);
        const q=skull(start+.097*t,b);
        const lift=-.00075+.0031*t+.00064*sin(PI*t)*sin(PI*u);
        q[0]=side*(q[0]+lift*cos(b));
        q[2]+=lift*sin(b);
        q[5]*=.82+.24*t+.052*sin(PI*u);
        return q;
      });
    }
  }
  const mandible = kit.group(head);
  mandible.name = "Lower mandible";
  bill(
    [
      [294, 154, 186, 72],
      [334, 116, 189, 90],
      [378, 82, 184, 91],
      [409, 111, 171, 68],
      [428, 154, 160, 5],
    ],
    0x463c38,
    0.68, mandible,
  );
  if (!low) {
    // Fleshy pad inside the lower beak. Batch it with the mobile mandible.
    grid(mandible, 6, 10, 0x855d62, 3.1875, (t,u) => {
      const a=PI*2*u, r=sin(PI*t);
      return [.011*r*cos(a), -.023-.014*t+.006*r*sin(a),
        -.034-.023*t,null,null,.48+.25*sin(a)];
    });
  }
  if (low && !head.isObject3D) return;
  // Stagger the throat and nape feathers around the curved neck. Their
  // overlapping tips bridge the head/chest seam when the bird looks up.
  if (!low) for (let row=0; row<5; row++) {
    const count=(fine ? 26 : 18)-row;
    for (let j=0; j<count; j++) {
      const angle=2*PI*(j+.48*(row%2))/count;
      const phase=7.31*j+3.14*row;
      const start=.435+.083*row+.013*sin(phase);
      grid(head,fine ? 5 : 3,fine ? 4 : 2,0xf6f3e9,.0625,(f0,u)=>{
        const t=1-(1-f0)**1.55;
        const e=u*2-1, width=(fine ? .19 : .24)*Math.sqrt(1-t**5);
        const phi=angle+width*e+.085*t*cos(angle);
        const f=start+t*(.131+.019*sin(phase*3));
        const q=skull(f,phi);
        const h=-.0017+.0055*t+.0017*(1-e*e)*sin(PI*t);
        q[0]+=cos(phi)*h;
        q[2]+=sin(phi)*h+.003*t*t;
        q[1]-=.0018*t*(1-e*e);
        q[5]*=.84+.16*t+.043*(1-e*e)+.028*sin(phase);
        return q;
      });
    }
  }
  return eyes(
    head,
    [0.0521, Y(223), Z(260)],
    [0.0033, 0.0058, 0.0061],
    [260, 222, 25, 24],
    0.00055,
    false,
  );
}

// Flight feathers are cambered vanes. The shaft sits off centre in each
// primary. Secondary feathers make a continuous fan between wrist and back.
// First ten grids on the adult hand are the primaries, inner to outer.
// Rotate the individual rachises into a shallow shingled stack about their
// own roots. Use the actual tip distances, including the short inner vanes.
const primaryRows=10, primaryCols=4;
function stackPrimaries(p,fan,twist,recoil) {
  const stride=(primaryRows+1)*(primaryCols+1);
  for(let k=0;k<10;k++) {
    const start=k*stride, end=start+stride-1;
    const x0=-.023, z0=.034-.008*k;
    const theta=-Math.atan2(p.getZ(end)-z0,p.getX(end)-x0)+(.047-.009*k);
    const c=Math.cos(theta), s=Math.sin(theta);
    for(let i=start;i<=end;i++) {
      const x=p.getX(i)-x0, z=p.getZ(i)-z0;
      const mid=i-(i-start)%(primaryCols+1)+primaryCols/2;
      const along=Math.floor((i-start)/(primaryCols+1))/primaryRows;
      const offset=(mid===i ? 0 : Math.sign(i-mid)*Math.hypot(p.getX(i)-p.getX(mid),p.getZ(i)-p.getZ(mid)));
      const delay=.23*k+.52*along;
      const bend=(.003+.00086*k)*along*along;
      const roll=(.26+.034*k)*offset*along;
      twist.setXYZ(i,0,roll*Math.cos(delay)-bend*Math.sin(delay),-.13*bend*Math.sin(delay));
      recoil.setXYZ(i,0,-roll*Math.sin(delay)-bend*Math.cos(delay),-.13*bend*Math.cos(delay));
      fan.setXYZ(i,(c-1)*x-s*z, (.012-.001*k-p.getY(i))*.8, s*x+(c-1)*z);
    }
  }
}
function parrotFan(kit, arm, hand, low, fine) {
  const { grid } = kit,
    { sin, cos, PI } = Math;
  function vane(b, x, y, z, X, Y, Z, width, kind, i) {
    const a = Math.atan2(Z - z, X - x),
      sz = cos(a),
      sx = -sin(a);
    // More samples along the rounded end of the vane. The leading web
    // narrows towards the outer primaries, leaving slots only at the tips.
    grid(b, low ? 6 : primaryRows, low ? 2 : primaryCols, 0xf3f3ed, .375, (f, u) => {
      const t = 1 - (1 - f) ** 1.4;
      const e = 1 - 2 * u, bow = sin(PI * t);
      // Keep the broad webs overlapped until the very end of the hand.
      // A deep notch produces needle-like tips when foreshortened from aft.
      const notch = kind === 1 && i > 3 ? (.046+.011*i+.045*e) * kit.T.MathUtils.smoothstep(t,.75,.93) : 0;
      const taper = Math.sqrt(Math.max(0, 1 - Math.pow(t, kind === 1 ? 12 : 8)));
      const d = width * (e + (kind === 1 ? .14 : .055)) * (.63 + .46 * sin(2.02*t) - notch) * taper;
      const curve = d + (kind === 1 ? .012 : .006) * bow;
      const U = 387 + 184 * t + 15 * e;
      const W = 987 + 195 * t - 13 * e;
      // Raised rachis, tucked leading web and shadow under the overlap.
      return [
        x + (X - x) * t + sx * curve,
        y + (Y - y) * t + bow * (.017 - .0018 * e * e) + d * .062 + (u === .5 ? .00045 * taper : 0),
        z + (Z - z) * t + sz * curve,
        U, W,
        (.94 + .24 * t + .016 * sin(3.7*i)) * (1 - .065 * e * e),
      ];
    });
  }
  const tips = [
    [.119, .193], [.157, .184], [.196, .168], [.23, .146], [.258, .116],
    [.282, .079], [.297, .036], [.291, -.009], [.268, -.054], [.228, -.091],
  ];
  for (let i = 0; i < tips.length; i++) {
    const [x, z] = tips[i];
    vane(
      hand,
      -0.023,
      0.014,
      0.034 - 0.008 * i,
      x,
      -0.045 + 0.004 * i,
      z,
      0.036 - 0.00057 * i,
      1,
      i,
    );
  }
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    vane(
      arm,
      0.169 * u,
      0.012,
      -0.015 - 0.028 * u,
      -0.006 + u * 0.304,
      -0.022 - 0.014 * u + 0.0018 * sin(i * 4),
      0.177 + 0.024 * sin(u * PI) + 0.003 * sin(i * 2.8),
      0.032,
      0,
      i,
    );
  }
  for (const b of [arm, hand]) {
    const out = b === hand;
    // Overlapping, closed radial sections run from the shoulder through
    // the wrist. The old uncapped cylinders left a gap during recovery.
    const edge = out ? [
      [-.043,.008,.001,-.018,.001],
      [-.012,.011,.024,-.011,.082],
      [.038,.014,.027,-.017,.099],
      [.096,.014,.022,-.032,.087],
      [.159,.008,.015,-.053,.047],
      [.211,.003,.002,-.060,.004],
    ] : [
      [-.04,.006,.002,-.003,.004],
      [.008,.01,.035,.006,.098],
      [.074,.014,.034,.014,.103],
      [.127,.017,.029,.007,.099],
      [.179,.018,.026,-.015,.086],
      [.214,.014,.016,-.023,.052],
      [.232,.009,.0005,-.02,.001],
    ];
    grid(b, low ? 9 : 15, low ? 8 : 12, 0xfcfaf3, 0, (t, u) => {
      const [x,y,h,z,w] = kit.section(edge,t), a = 2*PI*u;
      const c = sin(a);
      return [
        x, y + cos(a) * h * (1 - .35*c) - .011*c*c, z + w*c,
        55 + t * 220, 736 + c * 60 + 117 * t,
        1.1 - .09*c*c,
      ];
    });
    // One softly scalloped layer of greater coverts on each face. Follow
    // the shoulder's curvature into the long vanes, with staggered tips
    // so the shadow doesn't form a straight band across the wing.
    function cover(ventral) {
      const count = low ? 6 : out ? 9 : 10;
      for (let i=0; i<count; i++) {
        const phase=3.87*i+(out ? 1.74 : 0);
        const station=(i+.5+.075*sin(phase))/count;
        const start=out ? .128+.61*station : .113+.66*station;
        const width=(out ? .62 : .65)/count;
        const sweep=(out ? .13 : .033+.089*station)+.012*sin(phase);
        grid(b,fine ? 8 : 4, fine ? 6 : low ? 2 : 3, 0xf6f5f0, ventral ? .3125 : .21875,(f,u)=>{
          const t=1-(1-f)**1.45;
          const e=2*u-1;
          const dx=width*e*Math.sqrt(1-t**4);
          const at=start+sweep*t+dx;
          const [x,y,h,z,w]=kit.section(edge,at);
          const a=-.57+1.68*t;
          const c=sin(a), top=ventral?-1:1;
          const depth=t*t*t*(.042+.007*sin(phase))*(out ? 1-.86*station : 1);
          const lift=-.002+.004*t+.0012*(1-e*e)*sin(PI*t);
          const mantle=y+top*(h*cos(a)*(1-.35*c)+lift)-.011*c*c;
          return [
            x, mantle-depth*(ventral ? .15 : .39), z+w*c+depth,
            55+220*at+43*t, 736+60*c+117*at+37*t,
            1.046+.048*t-.044*e*e+.014*cos(phase),
          ];
        });
      }
    }
    cover(true);
    cover(false);
  }
}
// Sparse observations from the user's 30 fps clip. The offsets are in
// millimetres in the local frame, with pitch in radians. Ease between
// beats and close the loop on the original stance at frame 210.
const pipBeats = [
  [0, 0, 0, 0],
  [14, -2, 1.6, 0.015],
  [32, -12, -5, -0.077],
  [51, -11, -7, -0.084],
  [71, 2, 1, 0.018],
  [92, 9, 6, 0.051],
  [105, 8, 5, 0.046],
  [124, -2, -2, -0.008],
  [143, -2, 0, 0.004],
  [159, -11, -10, -0.085],
  [177, 5, 2, 0.026],
  [196, 2, -1, -0.006],
  [210, 0, 0, 0],
];
function pipIdle(frame) {
  let i = 1;
  while (frame > pipBeats[i][0]) i++;
  const a = pipBeats[i - 1],
    b = pipBeats[i],
    s = (frame - a[0]) / (b[0] - a[0]);
  const ease = s * s * (3 - 2 * s);
  return [a[1] + (b[1] - a[1]) * ease, a[2] + (b[2] - a[2]) * ease, a[3] + (b[3] - a[3]) * ease];
}
// Each vane hinges at the crown. The outer feathers open a little later
// and through a smaller angle than the central pair. They all share a draw.
function pipCrest(kit, head, young) {
  const { grid, group, build, T } = kit;
  const { sin, cos, PI, sqrt } = Math;
  const crest = group(head, 0, 0.035, -0.021);
  crest.name = "Pip crest";
  if (young) crest.scale.setScalar(0.76);
  const rows = 15,
    cols = 6,
    vanes = 11;
  for (let i = 0; i < vanes; i++) {
    const spread = i / (vanes - 1),
      side = i % 2 ? -1 : 1;
    grid(crest, rows, cols, 0xf7d350, .1875, (t, u) => {
      const e = 2 * u - 1,
        bow = sin(t * PI);
      const width = .0126 * sqrt(bow + .0004) * (1 - .28 * t);
      const taper = 1 - .34*spread + .048*sin(4*i);
      // Broad curved plumes. The upper third sweeps forward as they rise.
      const curl = .012*bow + .005*sin(2*PI*t) + (.024-.009*spread)*t**3;
      return [
        side * (.001 + .015 * spread) * (1 + .34*t) + e * width,
        (curl - .009*spread*t) * taper +
          width * (.23*(1-e*e) + .28*e*side) + .0018*t*sin(i*2.7),
        (.112*t + .004*bow) * taper - 0.003 * e * bow,
        402 + 141 * t,
        75 + 47 * t + e * 5 + 15 * bow,
        .78 + .16*t + .025*side - .06*e*e,
      ];
    });
  }
  const mesh = build(crest);
  crest.add(mesh);
  const g = mesh.geometry,
    { position, normal } = g.attributes;
  const base = position.array.slice(),
    normals = normal.array.slice();
  // All possible tip positions lie in this small sphere.
  g.boundingSphere = new T.Sphere(new T.Vector3(), 0.125);
  const stride = 3 * (rows + 1) * (cols + 1);
  let last = -1, drift=0;
  function fold(open, flex=0) {
    if (open === last && drift===flex) return;
    drift=flex;
    last = open;
    for (let i = 0; i < vanes; i++) {
      const k = i / (vanes - 1);
      const lift = T.MathUtils.smoothstep(open, 0.18 * k, 1);
      const angle = .154 + .058*k - (1.61 - .41*k)*lift;
      // Elastic return travels out to the tips instead of tearing the
      // feather roots away from the crown. Replay uses the same two inputs.
      for (let j = i * stride; j < (i + 1) * stride; j += 3) {
        const f=base[j+2]/.112;
        const theta=angle+flex*(.27+.65*k)*f*f;
        const c=cos(theta), s=sin(theta);
        position.array[j]=base[j]*(1+.43*lift*f);
        position.array[j + 1] = c * base[j + 1] - s * base[j + 2] - 0.003 * k;
        position.array[j + 2] = s * base[j + 1] + c * base[j + 2] + .009 * k;
        normal.array[j + 1] = c * normals[j + 1] - s * normals[j + 2];
        normal.array[j + 2] = s * normals[j + 1] + c * normals[j + 2];
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  fold(0);
  return fold;
}

let quietClock=0;
export function cockatoo(scene, young = false, companion = false, fine = !companion) {
  const kit = wildlifeMesh(scene);
  const { group, line, section, finish, T } = kit,
    { sin, cos, PI } = Math;
  // Close-up flock mates need a folding wing, toes, crest and eyes.
  // Reduce only the resolution of their body and folded feather surfaces.
  const grid = companion
    ? (part, rows, cols, ...args) => kit.grid(part, Math.min(12, rows), Math.min(12, cols), ...args)
    : kit.grid;
  const root = group(scene),
    body = group(root),
    head = group(root),
    feet = group(root),
    tail = group(body, 0, -0.003, 0.079),
    closed = group(body);
  head.scale.setScalar(young ? 1.06 : 1);
  root.name = young ? "Pip juvenile" : "Pip";
  body.name = "Pip chest";
  feet.name = "Pip grip";
  const eyes = parrotFace(kit, head, young, companion, fine);
  const fanCrest = pipCrest(kit, head, young);
  function fold(raise, lag) {
    fanCrest(raise,lag);
    // A quick constriction accompanies heightened attention. This
    // material belongs to the hero only, never to the surrounding flock.
    const pupil=eyes.children[0]?.material.uniforms?.pin;
    if(!companion && pupil) pupil.value=raise*(.72+.28*Math.min(1,Math.abs(lag)*6));
  }
  const frame = [
    [-0.15, 0.032, 0.006, 0.005],
    [-0.119, 0.022, 0.058, 0.056],
    [-0.066, 0.005, 0.081, 0.084],
    [-0.009, -0.005, 0.086, 0.093],
    [0.052, -0.006, 0.076, 0.078],
    [0.125, 0.004, 0.05, 0.048],
    [0.173, 0.007, 0.021, 0.021],
    [0.18, 0.002, 0.003, 0.003],
  ];
  grid(body, 24, 28, 0xfdfbf5, .125, (t, u) => {
    const [z, y, w, r] = section(frame, t),
      a = 2 * PI * u;
    return [
      w * cos(a),
      y + r * sin(a),
      z,
      361 + sin(a) * 148 + 19 * cos(15 * t + 3 * a),
      331 + 263 * t + 13 * sin(3 * a),
      1.06 - 0.23 * t + 0.1 * sin(a),
    ];
  });
  // Stagger small rows of breast feathers across the forward face
  // of the chest. The arc follows the body through a peck or a bank.
  for (let i=0; !companion && i<43; i++) {
    const row=Math.floor(i/11);
    const a=-PI+.17+(i%11)*.268+(row%2)*.129;
    const start=.13+row*.049+.016*sin(i*5);
    grid(body, 3, 2, 0xf6f3e8, .125, (t,u) => {
      const [z,y,w,r]=section(frame,start+t*(.082+.017*sin(3*i)));
      const b=a+.339*(u-.5)*Math.sqrt(1-t*t);
      const h=-.0006+t*.0029+.0012*sin(PI*t)*sin(PI*u);
      return [(w+h)*cos(b), y+(r+h)*sin(b), z,
        389+146*cos(b), 383+94*row/4+52*t, .85+.12*t+.052*sin(PI*u)];
    });
  }
  // The folded wing has its own compound curvature. Each row follows a
  // band of coverts on the atlas, from the belly to the scapular edge.
  // Only the loose trailing edge of each covert lifts. Two offsets
  // stored at build time carry the movement down the folded wing.
  // First surface in the batch is the left wing. Keep its sampling density
  // beside the shape so the bill can follow a real, moving row of coverts.
  const foldRows=companion ? 12 : 31, foldCols=companion ? 12 : 22;
  const tips=[[],[]];
  function foldedGrid(rows,cols,tint,kind,sample,band=-1) {
    if(companion)return grid(closed,rows,cols,tint,kind,sample);
    grid(closed,rows,cols,tint,kind,(t,u)=>{
      const q=sample(t,u);
      for(let k=0;k<2;k++) {
        if(k!==band){tips[k].push(0,0,0);continue;}
        const d=t*t*(.006+.002*sin(PI*u));
        tips[k].push(Math.sign(q[0])*d,.34*d,-.18*d);
      }
      return q;
    });
  }
  const folds = [
    [-0.115, 0.022, 0.04, 0.033, 0.035, 23, 680, 74, 653],
    [-0.095, -0.023, 0.078, 0.049, 0.042, 16, 789, 151, 665],
    [-0.054, -0.047, 0.081, 0.068, 0.044, 26, 892, 228, 675],
    [0.012, -0.054, 0.073, 0.073, 0.049, 85, 967, 335, 721],
    [0.07, -0.049, 0.063, 0.066, 0.046, 148, 1037, 420, 799],
    [0.124, -0.03, 0.04, 0.05, 0.035, 239, 1080, 505, 922],
    [0.181, -0.012, 0.022, 0.04, 0.028, 386, 1135, 548, 1030],
    [0.218, -0.011, 0.008, 0.032, 0.028, 490, 1163, 581, 1134],
    [0.246, -0.008, -0.006, 0.026, 0.026, 594, 1228, 593, 1224],
  ];
  for (const s of [-1, 1]) {
    function foldedSurface(t, u) {
      const [z, b, h, left, right, lx, ly, rx, ry] = section(folds, t),
        phi = 2 * PI * u,
        v = 0.5 + 0.5 * sin(phi);
      const x =
        left +
        (right - left) * v +
        cos(phi) * (0.037 * sin(PI * Math.pow(t, 0.66)) + 0.008) * (1 - 0.61 * t);
      return [
        s * x,
        b + (h - b) * v,
        z,
        lx + (rx - lx) * v,
        ly + (ry - ly) * v,
        1.01 + 0.13 * v - 0.1 * t,
      ];
    }
    foldedGrid(foldRows, foldCols, 0xf7f4ed, .4375, foldedSurface);
    // Stagger the rows on the actual folded wing. Taper the exposed
    // tips behind their neighbours and bury each leading edge.
    if (!companion) for (let row=0; row<4; row++) {
      const n=7-row;
      for (let j=0; j<n; j++) {
        const start=.077+.091*row+.024*Math.sin(j*2.7+row);
        const angle=-.136+.267*(j+.48*(row%2))/n;
        foldedGrid(5, 3, 0xf5f2e8, .4375, (t,u) => {
          const e=2*u-1;
          const a=angle+.033*t+.024*e*Math.sqrt(1-t**4);
          const q=foldedSurface(start+(.147+.022*row)*t,a);
          const h=-.0012 + t*(.0046-.00056*row)+.0011*(1-e*e)*sin(PI*t);
          q[0]+=s*h*cos(2*PI*a);
          q[1]+=h*sin(2*PI*a);
          q[5]*=.8+.22*t+.04*(1-e*e);
          return q;
        },row<2 ? 0 : 1);
      }
    }
    for (let i = 0; i < 5; i++) {
      foldedGrid(9, 3, 0xf1eee4, 0, (t, u) => {
        const q = (2 * u - 1) * Math.pow(0.001 + sin(t * PI), 0.42);
        return [
          s * (0.052 - 0.006 * i - 0.023 * t + 0.003 * q),
          0.008 + 0.01 * i - (0.012 + 0.006 * i) * t + q * 0.013,
          0.058 + (0.112 + 0.014 * i) * t,
          258 + 254 * t + q * 27,
          886 + 259 * t - q * 19,
          0.94 + 0.11 * t,
        ];
      });
    }
  }
  // Six matched pairs of rectrices. Each opens about its own quill,
  // retaining full feather length when the fan is spread to brake.
  tail.name = 'Rectrices';
  const tailRows = companion ? 7 : 13;
  for (let i = 0; i < 12; i++) {
    const k = (i - 5.5) / 5.5, edge = Math.abs(k);
    grid(tail, tailRows, 4, 0xf6f1d7, .375, (f,u) => {
      const t = 1 - (1 - f) ** 1.5, e = 2*u-1;
      const width = .018 * (.57 + .43*sin(2.08*t)) * Math.sqrt(1-t**9);
      return [
        k*(.016 + .029*t) + e*width,
        -.019*t - .013*edge + .003*(1-e*e) + .002*e*k + .003*t*t*sin(i*2.31),
        .012 + (.211 - .018*edge**2 + .002*sin(i*4))*t*(young ? .8 : 1),
        387 + 184*t + e*12, 987 + 195*t - e*12,
        .78 + .36*t - .09*edge - .065*e*e,
      ];
    });
  }
  // Preserve Pip's grasp on the branch and flatten the toes on the ground.
  const limbs = [];
  for (const s of [-1, 1]) {
    const x = 0.036 * s;
    const leg = group(feet), toes = group(leg);
    leg.name = s < 0 ? 'Left tarsus' : 'Right tarsus';
    toes.name = 'Zygodactyl grip';
    limbs.push({leg,toes,x});
    grid(leg, 8, 10, 0xe2e0d6, 0, (t, u) => {
      const r = 0.008 + 0.022 * Math.pow(t, 0.76),
        b = 2 * PI * u;
      return [
        x + cos(b) * r,
        0.038 + 0.066 * t + .003 * (1-t) * cos(4*b),
        0.014 - 0.018 * t + sin(b) * r,
        418 + sin(b) * 60,
        555 - 155 * t,
        0.79 + 0.18 * t,
      ];
    });
    line(
      leg,
      [
        [x, 0.068, 0.008, 0.011],
        [x, 0.046, 0.011, 0.0084],
        [x, 0.029, 0.0055, 0.0065],
        [x, 0.015, 0, 0.0079],
        [x, 0.008, 0, 0.004],
      ],
      0x59565a,
      9, 3.375,
    );
    for (const h of [-1, 1])
      for (const f of [-1, 1]) {
        const d = h * 0.0098,
          z = f * (h === s ? 0.043 : 0.039);
        const toe = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          toe.push([
            x + d * (0.18 + 0.82 * t),
            0.009 - 0.024 * t * t,
            z * t,
            0.0063 - 0.0022 * t + 0.00062 * (k % 2),
          ]);
        }
        // The scutes follow the bent toe instead of floating above its
        // knuckles as separate bright hoops.
        line(toes, toe, 0x5a585c, companion ? 4 : 9, 3.375);
        line(
          toes,
          [
            [x + d, -0.014, z, 0.0046],
            [x + d, -0.021, z * 1.1, 0.0037],
            [x + d * 0.98, -0.031, z * 1.15, 0.0028],
            [x + d * 0.91, -0.037, z * 1.12, 0.0016],
            [x + d * 0.83, -0.042, z * 1.05, 0.0002],
          ],
          0x312e30,
          8, 3.4375,
        );
      }
  }
  const wings = [1, -1].map((s) => {
    const arm = group(body, s * 0.045, 0.019, -0.056),
      hand = group(arm, 0.183, 0.006, -0.016);
    parrotFan(kit, arm, hand, companion, fine);
    return { arm, hand, s };
  });
  finish();
  // Narrow the chest and tuck the folded coverts against its sides.
  // Use the mesh axes, not the shoulder group. The carpal joints, open
  // wingspan, tail fan and planted feet keep their measured positions.
  const breast = body.children.find(o => o.isMesh);
  const mantle = closed.children.find(o => o.isMesh);
  breast.scale.set(young ? .93 : .85, young ? .91 : .82, 1);
  mantle.scale.set(young ? .94 : .865, young ? .94 : .87, 1);
  const breastX=breast.scale.x,breastY=breast.scale.y;
  if(!companion) {
    const g=mantle.geometry;
    g.morphTargetsRelative=true;
    g.morphAttributes.position=tips.map((data,k)=>{
      const target=new T.Float32BufferAttribute(data,3);
      target.name=k?'Lower coverts':'Tip load';
      return target;
    });
    mantle.updateMorphTargets();
    tips.length=0;
  }
  if (!companion) for (const limb of limbs) {
    limb.skin=limb.toes.children[0];
    limb.bend=digits(limb.skin,0,'cockatoo',limb.x);
  }
  // The cheek feathers lift with a call, then settle over the ear.
  // Reuse the tour's existing keyed feather channel with no new draws.
  const face=head.children.find(o=>o.isMesh);
  if (!companion) {
    const g=face.geometry, {position:p,surface}=g.attributes;
    const puff=new T.BufferAttribute(new Float32Array(p.count*3),3);
    puff.name='Tip load';
    for (let j=0;j<p.count;j++) {
      if (surface.getZ(j)!==.0625) continue;
      const x=p.getX(j), y=p.getY(j), z=p.getZ(j);
      const lift=T.MathUtils.smoothstep(-y,.012,.043)*(1-T.MathUtils.smoothstep(-y,.067,.104));
      const ear=lift*T.MathUtils.smoothstep(z,-.038,.002);
      puff.setXYZ(j,x*.112*ear,-.0027*lift,-.0018*ear);
    }
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[puff];
    face.updateMorphTargets();
  }
  const rectrices = tail.children[0];
  if (!companion) {
    const geom = rectrices.geometry, p = geom.attributes.position;
    // Tail flex and fan share the keyed replay path with the primaries.
    const load = new T.BufferAttribute(new Float32Array(p.count*3),3);
    const fan = new T.BufferAttribute(new Float32Array(p.count*3),3);
    load.name = 'Tip load';
    fan.name = 'Tail fan';
    for (let i=0;i<p.count;i++) {
      const k = (Math.floor(i/((tailRows+1)*5))-5.5)/5.5;
      const z = p.getZ(i)-.012, x = p.getX(i)-.016*k;
      const a=.56*k, c=cos(a)-1, d=sin(a);
      fan.setXYZ(i,c*x+d*z,-.008*k*k*z/.21,c*z-d*x);
      load.setXYZ(i,0,.39*z*z,-.014*z);
    }
    geom.morphTargetsRelative=true;
    geom.morphAttributes.position=[load,fan];
    rectrices.updateMorphTargets();
  }
  const step=stepCycle(.174,.024), scan=attention();
  const flatFoot = { ground: true };
  const neck = new T.Vector3(), hip = new T.Vector3();
  let brake=0, walking=0, gait=0, flex=0;
  let touchdown=1, flying=false, handle=0, shake=1, soaked=false;
  const seedGrip={radius:.021}, reachFoot={radius:.14};
  const palm=new T.Vector3(), bite=new T.Vector3(), inverse=new T.Quaternion();
  // The claws and the food stay attached to the same point even if the
  // branch runs at an angle to the bill. Express both in the root frame.
  function feedFoot(food) {
    if(!handle) return 0;
    const {leg,toes,x}=limbs[0];
    palm.set(x,-.021*(1-.48*handle),0).applyQuaternion(toes.quaternion).add(toes.position)
      .applyQuaternion(leg.quaternion).add(leg.position)
      .applyQuaternion(feet.quaternion).add(feet.position);
    bite.set(0,-.045,-.061).multiply(head.scale).applyQuaternion(head.quaternion);
    // Let the nut meet the bill at the top of the reach. Following the
    // foot all the way to the perch would drive the skull into the breast.
    const meeting=T.MathUtils.smoothstep(handle,.74,1);
    head.position.lerp(bite.subVectors(palm,bite),meeting);
    bite.copy(palm).sub(head.position);
    // The nut is carried by the toes for the entire lift. Interpolating
    // from the bill would leave it unsupported between the two sockets.
    food.position.copy(bite.applyQuaternion(inverse.copy(head.quaternion).invert())).divide(head.scale);
    return T.MathUtils.smoothstep(handle,.12,.34);
  }
  const feather=new T.Vector3(), nextFeather=new T.Vector3();
  function preen(weight,stroke,release) {
    // Sweep from scapula towards the tips. Work in the animal's own frame,
    // including the slight breathing motion of the wing and the juvenile bill.
    const row=(.195+.079*stroke)*foldRows;
    const i=Math.floor(row)*(foldCols+1);
    mantle.getVertexPosition(i,feather);
    mantle.getVertexPosition(i+foldCols+1,nextFeather);
    feather.lerp(nextFeather,row%1).multiply(mantle.scale).multiply(closed.scale);
    feather.x-=.003+.006*release;
    feather.applyQuaternion(body.quaternion).add(body.position);
    bite.set(0,young ? -.049 : -.0561,young ? -.0553 : -.0582)
      .multiply(head.scale).applyQuaternion(head.quaternion);
    head.position.lerp(feather.sub(bite),weight);
  }
  const jaw=head.getObjectByName('Lower mandible');
  const local = new Wingbeat('cockatoo', young);
  let crest = 0, display = 0, orient = 0, forage = 0, tuck = 1, legFold = 0;
  let alarm = 0, voice = 0, downwash = 0, tailLoad = 0;
  const offset=(++quietClock*2.399963)%(2*PI);
  let ribs=0, quietTime=0;
  const puff=t=>t>0 && t<1 ? sin(PI*t)**2 : 0;
  function pose(dt, t, rest, flap, flare, bank, pitch, first, grounded = false, calling = 0, state = {}) {
    root.visible = !first;
    // A documentary close-up can be sought or replayed in any order.
    // Its facial cues and foot lift are already eased on the film clock.
    const film = state.film;
    if (rest && flying) touchdown = 0;
    flying = !rest;
    touchdown = film ? 2 : touchdown + dt;
    // Two short impulses, first the feet take the weight, then the head
    // settles. The final brake strokes outlast the first contact.
    const compression = rest ? 30*touchdown*Math.exp(-11*touchdown) : 0;
    const loading = state.hop || 0;
    const grasp = !grounded && rest && !loading ? state.handle || 0 : 0;
    handle = film ? grasp : T.MathUtils.damp(handle,grasp,grasp>handle ? 13 : 18,dt);
    if (handle<.001) handle=0;
    tuck = T.MathUtils.clamp(tuck + (rest ? T.MathUtils.clamp(touchdown-.064,0,dt)*2.96 : -4.6*dt), 0, 1);
    brake = T.MathUtils.damp(brake, rest ? 0 : flare, rest ? 14 : 9, dt);
    flare = brake;
    const pace = grounded ? (state.walk || 0) : 0;
    walking = T.MathUtils.damp(walking, Math.min(1,Math.abs(pace)*5), 15, dt);
    gait = (gait + dt * pace / .174) % 1;
    const wing = state.wing || (rest
      ? local.reset()
      : local.advance(dt, flap, state.speed, bank, pitch, flare));
    const stroke = wing.phase;
    const thrust = wing.power * (1 - .34*wing.rush - .42*flare);
    const recover = Math.max(0,cos(stroke)) * thrust;
    const a = tuck * tuck * (3 - 2 * tuck),
      air = 1 - a,
      // Compress the body between the planted and fully extended poses.
      // Keep the grip, blink, crest and left/right phase curves intact.
      spring = 4 * a * air * thrust,
      heave = air * thrust * sin(stroke),
      cycle = (t + .24*sin(t*.71) + (companion && !film ? offset : 0)) % 7,
      frame = cycle * 30,
      [reach, lift, nod] = pipIdle(frame);
    const calm=rest && !grounded && !film && !state.reduced;
    ribs=calm ? respiration(6*PI*cycle/7+offset) : sin(6*PI*cycle/7);
    const breath=ribs*.00175*a;
    // The painted fallback uses the chest mesh. On the skinned hero
    // the pectoral bones take this movement and leave the shoulders fixed.
    if(breast.parent) {
      const rise=calm ? ribs : 0;
      breast.scale.set(breastX*(1+.018*rise),breastY*(1+.024*rise),1);
    }
    body.rotation.set(0.712*a + pitch + .28*flare + .037*heave, 0, bank, "ZXY");
    body.position.set(0, 0.16 + breath - 0.009 * heave - 0.016 * spring, 0.011 * a);
    head.position.set(
      0,
      0.199 + 0.099 * a + 0.11 * pitch + breath - 0.004 * heave - 0.018 * spring + a * lift * 0.001,
      -0.144 + 0.07 * a + a * reach * 0.001,
    );
    head.rotation.set(
      0.28 * pitch + a * nod,
      a * (-0.18 + 0.035 * sin((4 * PI * cycle) / 7) + reach * 0.002),
      0.33 * bank + a * nod * 0.38,
      "YXZ",
    );
    const f = film || scan(state.dt === dt && state.time === t ? state : {...state,dt,time:t},calm ? eyelid : null);
    // A lookout gives a partial lift when it orients to a sound. Strong
    // displays follow calls. Keep the crown swept back while feeding.
    const turn = rest && !state.feed ? (state.look || 0) : 0;
    orient = T.MathUtils.damp(orient, T.MathUtils.clamp(turn,-1,1), 8, dt);
    const watch = (1-walking)*(1-(film ? film.dip : forage))*(1-f.groom)*(1-f.resting);
    // Straighten a settled adult's neck above the shoulders. Yield fully
    // to bracing, handling a nut, reaching for food or springing off.
    if (!young) head.position.y += .011*a*watch*(1-handle)*(1-loading)*(1-(state.brace?.weight || 0));
    // Threats raise the crest without opening the bill. The quick rise
    // and slower return are purely visual. A nut or a braced bill takes
    // priority over stretching up to look for the source of the alarm.
    const danger = rest ? T.MathUtils.clamp(state.watch || 0,0,1) : 0;
    alarm = T.MathUtils.damp(alarm,danger,danger>alarm ? 17 : 3.7,dt);
    if (alarm<.0001) alarm=0;
    const listen = alarm*a*watch*(1-handle)*(1-loading)*(1-(state.brace?.weight || 0));
    const alert = Math.max(.88*listen,watch*Math.min(.82,.94*Math.abs(orient)+1.1*Math.abs(f.yaw)));
    body.rotation.x+=.036*listen;
    head.position.y+=.011*listen;
    head.rotation.x-=.084*listen;
    // The leading vane comes up first. Let the fan settle after a short call.
    const target = T.MathUtils.clamp(calling, 0, 1);
    display = T.MathUtils.damp(display, target, target > display ? 10 : 4, dt);
    if (Math.abs(display - target) < .001) display = target;
    const lastCrest = crest;
    crest = film ? film.crest : a * Math.max(alert, display);
    // The visual call counter runs for 1.25 seconds. The screech in
    // sound.js lasts only .55 seconds. Close the gape before the crest
    // settles, without changing the counter or playing another sound.
    const sounding = T.MathUtils.smoothstep(target,.56,.82);
    voice = T.MathUtils.damp(voice,sounding,42,dt);
    if (voice<.0001) voice=0;
    const wet = T.MathUtils.clamp(state.wet || 0,0,1);
    const wind = T.MathUtils.clamp((state.wind||0)*.14,0,1);
    // A gust reaches the primaries before the tail. Wet vanes react
    // more slowly and flutter less, while the main wing stroke is intact.
    const gust = wind*(.68*sin(t*4.8+.43*sin(t*1.9))+.32*sin(t*8.1));
    downwash = T.MathUtils.damp(downwash,air*(.49*gust+.23*wing.rush-.31*wet),15-6*wet,dt);
    tailLoad = T.MathUtils.damp(tailLoad,downwash,9-3*wet,dt);
    const lag = film ? 0 : T.MathUtils.clamp((crest-lastCrest)/Math.max(.001,dt),-4,4);
    flex = T.MathUtils.damp(flex,.048*lag+.069*wind*crest*sin(15*t+sin(8*t))*(1-.65*wet),18,dt);
    if(Math.abs(flex)<.0001) flex=0;
    fold(crest,flex);
    const ruffle = Math.max(0,gust)*(1-wet);
    // A quiet dry bird puffs its cheeks, raises the shoulder feathers
    // and settles them towards the tail. Interrupt on a change of task.
    const quiet=calm && !state.social && !state.feed && !state.watch && !state.step &&
      !state.brace && !loading && !calling && !handle && !f.groom && !f.resting && !f.stretch;
    quietTime=quiet ? quietTime+dt : 0;
    const age=(quietTime%(10+offset))-2.25-.32*offset;
    const cheek=puff(age)*(1-wet), shoulder=puff((age-.21)/1.14)*(1-wet);
    const trail=puff((age-.51)/1.21)*(1-wet);
    if(!companion) {
      mantle.morphTargetInfluences[0]=shoulder;
      mantle.morphTargetInfluences[1]=trail;
    }
    if (!companion) face.morphTargetInfluences[0]=a*Math.min(1,
      (.15+.09*sin(3.1*t)+.66*cheek+.21*ruffle+.18*listen+.56*display+.33*f.groom)*(1-.62*wet)+.13*voice);
    head.rotation.x += .15*display+.09*voice;
    head.position.z += .009 * a * display;
    // Take the breast and neck forward together while toes retain purchase.
    forage = film ? film.dip : T.MathUtils.damp(forage, rest && state.feed ? 1 : 0, 7, dt);
    const lean = a * forage * (grounded ? 1 : .55);
    // Lower the whole leading edge of the chest for ground foraging.
    // The neck travels with it and the pelvis remains above the feet.
    const peck = grounded ? lean * (film ? 1 : .95 + .05 * sin(t*10)) : 0;
    body.position.y -= .033 * peck;
    body.rotation.x -= .64 * peck;
    head.position.y -= .157 * peck;
    head.position.z -= .056 * peck;
    head.rotation.x -= .29 * peck;
    body.rotation.x -= .35 * lean;
    head.position.y -= .051 * lean;
    head.position.z -= .047 * lean;
    head.rotation.x -= .30 * lean;
    tail.rotation.x = 0.16 * flare - 0.09 * spring + (grounded ? -.208 : -.138) * a + 0.039 * heave;
    // The pelvis and neck follow the chest on steep banks. Keep the
    // eyes steadier than the flight plane, and the claws behind the rump.
    neck.set(0,.039,-.144).applyQuaternion(body.quaternion).add(body.position);
    head.position.lerp(neck,air);
    tail.rotation.z = -.22*bank*air;
    tail.rotation.y = (.12*bank + .11*wing.steer)*air;
    const fan = Math.min(1, air*(.22 + .16*thrust + .17*Math.abs(bank) + .68*flare - .14*wing.rush));
    if (companion) tail.scale.x = 1 + fan;
    else {
      rectrices.morphTargetInfluences[0] = air*(.45*heave - .32*recover - .48*flare + .48*tailLoad);
    }
    // Reach before touchdown. Never retract the feet again when the
    // controller clears its approach flag on the first perched frame.
    const extend = T.MathUtils.smoothstep(Math.max(flare, state.flare || 0), .08, .88);
    legFold = rest ? Math.min(air, legFold) : air * (1-extend);
    const pull = legFold;
    hip.set(0,-.061,.09).applyQuaternion(body.quaternion).add(body.position);
    feet.position.set(0,0,0).lerp(hip,pull);
    feet.rotation.set(-pull*1.04+pitch*pull,0,bank*pull,'ZXY');
    const contact=state.contact;
    const heading=rest&&!grounded ? contact?.heading||0 : 0;
    const phase=state.hopPhase||0;
    const stride=loading*cos(PI*phase);
    const sidle=state.step ? ((state.step.left?.lift||0)+(state.step.right?.lift||0))*55 : Math.abs(state.sidle||0);
    const peering=rest && !grounded ? Math.min(1,Math.abs(contact?.slope||0)*2)*sidle : 0;
    const sway=step(grounded ? (state.walk||0)*dt : (state.sidle||0)*dt,dt,limbs,({leg,toes,x,bend,skin},z,lift)=>{
      const perch=rest&&!grounded;
      const slope=perch ? (contact?.slope || 0) : 0;
      const shift=x<0?state.step?.left:state.step?.right;
      const sidestep=perch ? shift?.x ?? -z : 0;
      if(perch && shift)lift=shift.lift;
      if(perch) z=0;
      const fit=perch ? contact?.pad?.(x+sidestep) : null;
      if(fit) z=fit.depth;
      const surface=grounded ? contact?.height?.(x,z) || 0 : (x+sidestep)*Math.tan(slope)+(fit?.height??contact?.bark?.(x+sidestep)??0)-(contact?.lift||0);
      leg.position.set(sidestep,Math.max(-.024,Math.min(.024,surface))+lift+.018*(state.hop||0), z);
      // Pivot each shank back to its feathered thigh while the foot travels.
      leg.rotation.x=-Math.atan2(z,.091);
      toes.rotation.x=-leg.rotation.x;
      if(loading) {
        leg.position.y+=.013*loading;
        leg.position.z+=Math.sign(x)*.032*stride-.026*loading;
        leg.rotation.x=-Math.atan2(leg.position.z,.091-leg.position.y);
        toes.rotation.x=-leg.rotation.x+.38*stride;
      }
      // Raise a single foot, rolling its opposing toes up around the seed.
      // Counter-rotate the hip so the reach is forward in the bird's frame.
      const hold=x<0 ? handle : 0;
      leg.rotation.order='YXZ';
      leg.rotation.y=-heading*hold;
      if(hold) {
        const h=heading*hold;
        leg.position.x+=hold*(.013*cos(heading)+.118*sin(heading)) + x*(1-cos(h));
        leg.position.z+=hold*(.013*sin(heading)-.118*cos(heading)) - x*sin(h);
        leg.position.y+=hold*(.165+.003*sin(17*t))+.053*hold*(1-hold);
        const turn=state.reduced ? 0 : .5+.5*sin(5*t+.6*sin(3*t));
        leg.rotation.x+=hold*(1.93-.054*turn);
        toes.rotation.x+=hold*(.57+.145*turn+.045*sin(t*9));
      }
      const wrap=Math.max(.48,Math.min(1.08,(contact?.radius||.036)/.036));
      toes.scale.set(1,grounded ? (bend ? 1 : .32) : wrap*(1-.39*pull),grounded ? 1 : Math.sqrt(wrap)*(1-.55*pull));
      toes.position.y=grounded ? .012 : .009*(1-toes.scale.y)*(1-pull);
      if(bend) {
        const support = grounded ? flatFoot : hold>.3 ? seedGrip :
          perch && !loading ? contact : !rest && extend>.22 ? reachFoot : null;
        bend(support,hold>.3 ? null : fit,0,dt,grounded ? 1 : rest ? 1-Math.min(1,lift/.02) : extend);
        if(support) {
          // Keep the original ankle pivot. The new arc already contains
          // the radial foreshortening previously applied to the entire foot.
          toes.position.y=0;
          skin.scale.set(1,(1-.48*hold)/toes.scale.y,(1-.5*hold)/toes.scale.z);
        } else skin.scale.set(1,1,1);
      }
    });
    feet.rotation.y=heading;
    // Parrots transfer weight over the planted foot. The head pauses
    // during support, then advances as the other foot swings through.
    const travel = walking * (1-lean) * a;
    // A bird standing on the ground carries its tail above the feet.
    const stance = grounded ? a * (1-lean) * (1-walking) : 0;
    body.rotation.x -= .141*stance;
    head.position.y -= .019*stance;
    head.position.z -= .013*stance;
    body.position.y -= travel*(.009+.004*cos(4*PI*gait));
    body.rotation.x -= travel*.225;
    // A slow near-linear hold and a brief catch-up as the other
    // foot swings past. Signed gait preserves the hold in reverse.
    const holdPhase=4*PI*gait;
    head.position.z += travel*(-.024 + .0155*sin(holdPhase) - .00265*sin(2*holdPhase));
    head.position.x+=.002*travel*sway;
    body.rotation.y-=.039*travel*sway;
    head.position.y -= travel*(.036+.003*cos(4*PI*gait));
    head.rotation.x -= travel*.09;
    tail.rotation.y -= .065*sway;
    body.position.x=.008*sway+.018*handle;
    body.rotation.z+=.052*sway-.082*handle;
    head.rotation.z+=.13*handle-.12*peering;
    body.position.y-=.024*compression+.023*handle;
    body.rotation.x-=.113*handle;
    head.position.y-=.017*compression+.015*peering;
    body.rotation.x-=.155*compression+.084*peering;
    head.rotation.x-=.23*peering+.12*compression+.18*stride;
    head.position.z-=.016*loading;
    head.rotation.y+=.17*handle;
    body.rotation.x-=.18*(state.hop||0);
    tail.rotation.x+=.25*(state.hop||0);
    head.rotation.z += f.yaw*.49 - .26*watch*orient;
    // Turn over the left shoulder, then draw a covert through the bill.
    // Keep the neck in the collar during the turn.
    const draw=f.groom*f.groom;
    head.rotation.y+=.52*f.yaw+1.97*f.groom;
    head.position.x-=.055*f.groom;
    const brushTime=film ? t : t+.19*offset;
    const comb=f.groom ? 5.2*brushTime+.62*sin(4.1*brushTime) : 0;
    const sweepFeather=comb ? .5-.5*cos(comb) : 0;
    const nibble=f.groom ? .5+.5*sin(13*brushTime+.86*sin(4.2*brushTime)) : 0;
    const contactWeight=T.MathUtils.smoothstep(f.groom,.52,.96)*a;
    const release=!contactWeight || state.reduced ? 0 : Math.max(0,-sin(comb))*nibble;
    head.rotation.y+=.24*draw*sweepFeather;
    head.position.z+=draw*(.046+.007*sin(t*6)+.003*(1-nibble));
    head.rotation.z+=.275*f.groom;
    head.rotation.x-=f.groom*(.29+.061*(2*nibble-1));
    head.position.y-=.026*draw;
    // Brace the seed before cracking. A closed beak follows the raised foot
    // until the rim enters the gape, then the free toes rotate the capsule.
    const cracked=T.MathUtils.smoothstep(handle,.78,.98);
    const squeeze=state.feed ? .5+.5*sin(19*t+.52*sin(5*t)) : 0;
    jaw.rotation.x = -.29*voice - .096*f.groom*nibble
      - (state.feed||0)*(grasp ? .196*cracked*squeeze : .09*squeeze);
    if (state.brace && rest && !grounded && !state.feed && !handle) {
      const {weight,target}=state.brace;
      head.rotation.y*=1-weight;
      head.rotation.z*=1-weight;
      head.rotation.x+=(-.18-head.rotation.x)*weight;
      bite.set(0,-.0561,-.0582).applyQuaternion(head.quaternion);
      bite.subVectors(target,bite);
      // Only short, reachable transfers have a bill anchor. Ease out
      // before the chest passes the branch to avoid stretching the neck.
      const reach=1-T.MathUtils.smoothstep(head.position.distanceTo(bite),.078,.112);
      head.position.lerp(bite,weight*reach);
      body.rotation.x-=.17*weight;
      jaw.rotation.x-=.24*weight*(1-weight)*4;
    }
    if(!soaked && state.wet>.57 && rest && forage<.01 && loading<.01) {
      soaked=true;
      shake=0;
    }
    if(state.wet<.25) soaked=false;
    shake=Math.min(1,shake+dt*1.65);
    const ripple=shake<1 ? sin(PI*shake)**2*a*(1-forage) : 0;
    body.rotation.z+=ripple*.13*sin(29*t);
    head.rotation.z+=ripple*.31*sin(29*t-.84);
    tail.rotation.y+=ripple*.22*sin(29*t-1.65);
    eyes.scale.y=f.open;
    // Lead with the carpal joint before each recovery. Keep the tail
    // spread for a moment after the claws meet the perch.
    const settling=rest ? Math.exp(-9*touchdown) : 0;
    const stretch = .55 * f.stretch;
    const opening = Math.max(air, stretch, loading*.65, ripple*.14);
    coverts(closed,opening,f.groom*(1-2*nibble)+f.stretch+ripple+shoulder+a*(.46*ruffle-.31*wet));
    if(contactWeight>0 && closed.visible) {
      // Let the upper and lower feather rows spring back in sequence, leaving
      // the roots planted. Replay already records both relative channels.
      if(!companion && !state.reduced) {
        const flick=contactWeight*(1-wet);
        mantle.morphTargetInfluences[0]=Math.max(shoulder,flick*(.54-.46*cos(comb)));
        mantle.morphTargetInfluences[1]=Math.max(trail,flick*(.48-.4*cos(comb-.89)));
      }
      preen(contactWeight,sweepFeather,release);
    }
    tail.rotation.x+=.035*trail;
    head.rotation.x -= .31 * f.resting;
    head.rotation.y += 1.57 * f.resting;
    head.position.y -= .037 * f.resting;
    if (!companion) rectrices.morphTargetInfluences[1] = Math.min(1,fan+.41*f.stretch+.37*loading+.26*compression+.26*settling*a);
    tail.rotation.x -= .2 * f.stretch;
    for (const { arm, hand, s } of wings) {
      const spread = film && s < 0 ? Math.max(opening, film.lift) : opening + s*.114*opening*(1-opening);
      const up = film && s < 0 ? .73*film.lift : .44*loading*sin(2*PI*phase+.4);
      // The inside hand folds sooner and sweeps farther through the turn.
      // Tuck both wrists and narrow the tail as the dive gathers speed.
      const outside = s * air * (.55*bank + .45*wing.steer);
      const sweep = wing.rush * air;
      const lift = thrust * sin(stroke - .105*outside);
      const foldWrist = Math.max(0,cos(stroke-.21))*thrust*(1-.29*outside);
      // In a glide the elbow stays high and the outer fan relaxes below
      // it. Ease out of this shallow arch as the next stroke takes over.
      const glide = air*(1-thrust)*(1-.65*sweep);
      const camber = air*(.032*sin(stroke-.52)*thrust+.064*flare-.019*sweep);
      arm.rotation.set(
        .042*glide - .065*heave - .084*recover + .16*flare,
        -s * ((1 - spread) * 1.19 + .125*foldWrist + .045*thrust - .106*flare + .17*sweep - .065*outside),
        s * (0.108 + .108*glide + stretch + up + (.858 + .06*outside) * air * lift + 0.12 * flare + 0.02 * sin(t * 3)) + 0.077 * bank,
        "YZX",
      );
      hand.rotation.set(
        -.22*foldWrist + .11*lift + .14*flare + .074*outside + camber,
        -.04 - .51*foldWrist + .09*heave - .38*sweep + .11*outside,
        -.095 - .205*glide + .44*thrust*sin(stroke-1.06-.14*outside) - .38*foldWrist + .17*flare,
      );
      if(companion) foldHand(arm,hand,spread,s);
      else foldParrot(arm,hand,spread,s,
        .13 + .79*thrust*sin(stroke-1.21-.13*outside) + .36*flare + .11*outside + up + .53*downwash,
        wind*(1-.6*wet)*(.6*cos(5*t+s)+.4*sin(8*t-.67*s)),
        stackPrimaries,stroke-.32*outside-.28*wet,thrust*(1-.24*wet));
    }
    return heave;
  }
  return { root, head, pose, feedFoot, selfBlended: !companion,
    respiration: () => ribs, captureBend: () => crest, captureClaws: () => flex, showBend: fold };
}

// Small, pooled ground animals and nestlings. Static features at each joint
// share vertex colours and a draw. Units before the existing prey scale are m.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { contour, claw, patch, section } from './anatomy.js?v=074d5472e3';

function batch() {
  const xyz = [],
    colors = [],
    indices = [];
  function add(g, tone) {
    const p = g.attributes.position,
      k = xyz.length / 3;
    const solid = typeof tone !== 'function' && new T.Color(tone);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const c = solid || new T.Color(tone(x, y, z));
      xyz.push(x, y, z);
      colors.push(c.r, c.g, c.b);
    }
    for (const i of g.index.array) indices.push(k + i);
    g.dispose();
  }
  function oval(x, y, z, w, h, d, c) {
    add(new T.SphereGeometry(1, 8, 6).scale(w, h, d).translate(x, y, z), c);
  }
  function line(points, r, c) {
    add(claw(points, r, 4), c);
  }
  function mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 }));
  }
  return { add, oval, line, mesh };
}

export function nestling(parrot) {
  const b = batch(),
    c = parrot ? 0xf4eddb : 0xe1d2b6;
  const skull=[
    [-.035,-.006,.0001,.0001],[-.031,-.003,.017,.014],
    [-.021,.001,.026,.024],[.004,.002,.032,.032],
    [.024,-.003,.024,.025],[.037,-.012,.0001,.0001]
  ];
  b.add(contour(skull,1.14,20),(x,y,z)=>parrot ?
    (y<-.01 ? 0xe0d6bd : y>.018 ? 0xfffbee : c) :
    y>.021 ? 0x755534 : Math.abs(y-.003+z*.3)<.006 ? 0x402b1b : c);
  if (parrot) {
    // The down continues into the neck behind the rim of the hollow.
    b.oval(0,-.026,.018,.028,.038,.026,0xe1d6be);
    for(const s of [-1,1]){
      b.oval(s*.020,.005,-.020,.008,.0085,.0078,0xaba99e);
      b.oval(s*.022,.005,-.022,.0062,.0065,.0063,0x57412e);
      b.oval(s*.0235,.005,-.0235,.0052,.0055,.0052,0x1e1b1c);
      b.oval(s*.025,.0075,-.0274,.00125,.0012,.0012,0xfffeed);
      b.oval(s*.024,.0032,-.028,.00054,.0005,.0006,0xc4cdc9);
      b.oval(s*.009,.0038,-.038,.002,.0016,.0026,0x17161c);
    }
    // Five overlapping, sulphur-yellow pins and fine cream contour feathers.
    for(let i=-2;i<=2;i++){
      const x=.0045*i, lift=.046-.003*Math.abs(i);
      b.line([[x*.6,.026,-.004],[x*.93,.036,.003],
        [x,lift,.016],[x*1.17,lift+.003,.03]],.0036,i%2 ? 0xf0bf38 : 0xfcdc57);
    }
    for(let i=0;i<235;i++){
      const a=i*2.399963,base=.22+.53*((i*.37211)%1);
      b.add(patch(3,2,(t,u)=>{
        const [z,y,w,h]=section(skull,base+t*.105);
        const theta=a+(u-.5)*.16*(1-.98*t)+.027*t;
        const unit=.0009*(.45+Math.sin(3.7*i)*.32);
        const raise=-.0005+t*(unit+.0014)+.00045*Math.sin(Math.PI*u);
        return [(w+raise)*Math.cos(theta),y+(h+raise)*Math.sin(theta),z+.002*t];
      }),i%4===0?0xe9dfc9:i%3===0?0xfffbee:0xf6efdb);
    }
    b.add(contour([
      [-.051,-.020,.0009,.0009],[-.050,-.012,.0055,.0065],
      [-.045,-.004,.010,.009],[-.036,-.002,.0125,.011],
      [-.024,-.003,.012,.010]
    ],1.35,16),(x,y,z)=>z<-.049 ? 0x56504b : y>.004 ? 0x676063 : 0x39363b);
  } else {
    for(const s of [-1,1]){
      b.oval(s*.022,.005,-.014,.0065,.007,.008,0x583b27);
      b.oval(s*.026,.005,-.014,.005,.005,.005,0x211709);
      b.oval(s*.030,.007,-.016,.0012,.0012,.0012,0xffeed5);
    }
    b.add(
      contour(
        [
          [-0.07, -0.007, 0.0001, 0.0001],
          [-0.045, -0.003, 0.009, 0.007],
          [-0.023, -0.004, 0.012, 0.009],
          [-.015,.001,.001,.001],
        ],
        1,
        10,
      ),
      (_, y) => (y < -0.005 ? 0xc69968 : 0x30221b),
    );
  }
  // Lift a few tips above the down. The lower bill opens inside the
  // hooked maxilla on parrots and extends further in a kingfisher chick.
  for(let i=0;i<48;i++){
    const a = i*2.39996;
    b.add(patch(2,1,(t,u)=>{
      const p = a + (u-.5)*.16*(1-.99*t);
      const r = .028+(.004+.0013*Math.cos(13*i))*t;
      return [r*Math.cos(p), .002+r*Math.sin(p), -.003+(.01+.003*Math.sin(i))*t];
    }), parrot ? (i%2 ? c : 0xfffbee) : Math.sin(a)>.6 ? 0x6f543b : c);
  }
  const head = b.mesh();
  const lower = batch();
  lower.add(contour([ [parrot?-.021:-.041,-.004,.001,.001],
    [parrot?-.016:-.024,-.003,.008,.003],[-.006,-.002,.011,.005],
    [.005,0,.009,.005]],1,10),(_,y)=>y<-.003 ? (parrot?0x4f4947:0xba925d) : 0x914e36);
  const jaw=lower.mesh();
  jaw.position.set(0,-.008,-.026);
  jaw.name='Lower bill';
  head.add(jaw);
  return head;
}

export function smallPrey(kind) {
  const body = batch(),
    root = new T.Group();
  const dark = 0x17120c;
  let tail;
  if (kind === 'worm') {
    const path = new T.CatmullRomCurve3(
      [
        [-0.05, 0.005, 0],
        [-0.016, 0.007, 0.015],
        [0.02, 0.006, -0.01],
        [0.05, 0.005, 0.008],
      ].map((p) => new T.Vector3(...p)),
    );
    const tube = new T.TubeGeometry(path, 32, 0.005, 7, false),
      p = tube.attributes.position;
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      const ring = Math.floor(i / 8),
        t = ring / 32;
      v.fromBufferAttribute(p, i).lerp(
        path.getPointAt(t),
        0.09 * (ring % 2) + 0.63 * Math.pow(2 * t - 1, 8),
      );
      p.setXYZ(i, v.x, v.y, v.z);
    }
    body.add(tube, (x, y) => (x < -0.013 && x > -0.025 ? 0xc79372 : y > 0.009 ? 0xca8370 : 0x994d42));
  } else if (kind === 'skink') {
    body.add(
      contour(
        [
          [-0.049, 0.007, 0.002, 0.002],
          [-0.041, 0.009, 0.008, 0.006],
          [-0.03, 0.008, 0.008, 0.007],
          [-0.008, 0.008, 0.011, 0.007],
          [0.02, 0.007, 0.01, 0.007],
          [0.032, 0.007, 0.006, 0.006],
        ],
        0.85,
        10,
      ),
      (x, y, z) =>
        Math.abs(y - 0.01) < 0.002 && Math.abs(x) > 0.006 ? 0x332719 : y < 0.006 ? 0xd4b082 : 0x7a5d3b,
    );
    const tip = batch();
    tip.add(
      contour(
        [
          [0, 0.007, 0.007, 0.006],
          [0.029, 0.005, 0.005, 0.004],
          [0.058, 0.003, 0.002, 0.002],
          [0.075, 0.002, 0.0004, 0.0004],
        ],
        0.9,
        8,
      ),
      0x664d35,
    );
    tail = tip.mesh();
    tail.position.z = 0.027;
    root.add(tail);
    for (const s of [-1, 1]) {
      body.oval(0.007 * s, 0.011, -0.039, 0.0017, 0.0017, 0.0017, dark);
      for (const z of [-0.018, 0.019]) {
        body.line(
          [
            [s * 0.006, 0.008, z],
            [s * 0.016, 0.007, z + 0.004],
            [s * 0.018, 0.001, z - 0.003],
            [s * 0.02, 0.001, z - 0.008],
          ],
          0.0026,
          0x694a28,
        );
        for (const offset of [-1, 0, 1])
          body.line(
            [
              [s * 0.019, 0.001, z - 0.005],
              [s * 0.02 + 0.002 * offset, 0.001, z - 0.01],
            ],
            0.00068,
            0x634537,
          );
      }
    }
  } else {
    const beetle = kind === 'beetle';
    const c = beetle ? 0x36271e : 0x8c9a40;
    if (beetle) {
      body.oval(0, 0.008, 0, 0.012, 0.008, 0.018, (x, y) =>
        Math.abs(x) < 0.001 ? dark : y > 0.012 ? 0x324337 : 0x201c14,
      );
      body.oval(0, 0.008, -0.015, 0.0095, 0.007, 0.007, 0x291f1a);
    } else {
      body.add(
        contour(
          [
            [-0.018, 0.013, 0.004, 0.004],
            [-0.009, 0.013, 0.007, 0.008],
            [0.01, 0.011, 0.006, 0.006],
            [0.029, 0.012, 0.001, 0.001],
          ],
          1,
          9,
        ),
        (x, y, z) => (Math.abs(x) > 0.004 && z > 0 ? 0x635331 : y > 0.011 ? 0x697934 : 0xb1a149),
      );
    }
    body.oval(0, 0.011, -0.019, 0.006, 0.006, 0.006, c);
    for (const s of [-1, 1]) {
      body.oval(0.005 * s, 0.013, -0.022, 0.002, 0.002, 0.002, dark);
      body.line(
        [
          [0.003 * s, 0.014, -0.02],
          [0.006 * s, 0.018, -0.025],
          [0.01 * s, 0.021, -0.032],
        ],
        0.00072,
        dark,
      );
      for (let i = -1; i <= 1; i++) {
        const leap = !beetle && i === 1;
        body.line(
          [
            [0.005 * s, 0.009, 0.01 * i],
            [0.012 * s, leap ? 0.026 : 0.01, 0.015 * i],
            [0.017 * s, 0.001, 0.021 * i],
            [0.021 * s, 0.0006, 0.024 * i],
          ],
          leap ? 0.003 : 0.00135,
          c,
        );
      }
    }
  }
  const mesh = body.mesh();
  root.add(mesh);
  root.scale.setScalar(1.6);
  root.userData.move = (t) => {
    if (tail) tail.rotation.y = 0.24 * Math.sin(9 * t);
    else if (kind === 'worm') {
      mesh.scale.x = 0.93 + 0.07 * Math.sin(5 * t);
      mesh.scale.z = 1 + 0.17 * Math.cos(5 * t);
    } else mesh.rotation.z = 0.04 * Math.sin((kind === 'beetle' ? 19 : 7) * t);
  };
  return root;
}

export function walkerDog(colour) {
  const root = new T.Group(),
    body = batch(),
    face = batch(),
    brush = batch();
  const dark = 0x201712,
    pale = 0xe4cba5;
  body.add(
    contour(
      [
        [-0.36, 0.54, 0.06, 0.08],
        [-0.285, 0.489, 0.102, 0.142],
        [-0.195, 0.428, 0.135, 0.168],
        [-0.055, 0.422, 0.13, 0.143],
        [0.1, 0.44, 0.096, 0.102],
        [0.216, 0.423, 0.12, 0.132],
        [0.31, 0.436, 0.083, 0.096],
        [0.35, 0.458, 0.02, 0.023],
      ],
      0.77,
      16,
    ),
    (x, y, z) => (y < 0.34 && z < -0.075 ? pale : colour),
  );
  root.add(body.mesh());
  face.add(
    contour(
      [
        [-0.197, -0.025, 0.018, 0.015],
        [-0.155, -0.028, 0.043, 0.038],
        [-0.09, -0.014, 0.06, 0.059],
        [-0.039, 0.009, 0.096, 0.097],
        [0.021, 0.01, 0.104, 0.103],
        [0.104, 0, 0.051, 0.064],
      ],
      1,
      17,
    ),
    (x, y, z) => (y < -0.037 && z < -0.062 ? pale : colour),
  );
  face.oval(0, -0.016, -0.184, 0.032, 0.024, 0.021, dark);
  for (const s of [-1, 1]) {
    face.oval(0.067 * s, 0.024, -0.071, 0.017, 0.018, 0.015, dark);
    face.oval(0.075 * s, 0.03, -0.082, 0.004, 0.004, 0.004, 0xfff1d3);
    face.line(
      [
        [s * 0.056, 0.06, 0],
        [s * 0.085, 0.138, 0.025],
        [s * 0.108, 0.18, 0.042],
      ],
      0.042,
      colour,
    );
    face.line(
      [
        [s * 0.04, -0.047, -0.152],
        [s * 0.052, -0.046, -0.108],
        [s * 0.07, -0.038, -0.073],
      ],
      0.004,
      dark,
    );
  }
  const head = face.mesh();
  head.position.set(0, 0.56, -0.34);
  root.add(head);
  const legs = [];
  for (const z of [-0.2, 0.22])
    for (const s of [-1, 1]) {
      const upper = batch(),
        lower = batch(),
        back = z > 0,
        offset = back ? -0.052 : 0.032;
      upper.line(
        [
          [0, 0.046, 0],
          [0, -0.076, 0.008],
          [0, -0.186, offset],
          [0, -0.217, offset],
        ],
        back ? 0.073 : 0.055,
        colour,
      );
      lower.line(
        [
          [0, 0.026, 0],
          [0, -0.07, -offset],
          [0, -0.158, -offset],
          [0, -0.178, -offset],
        ],
        0.029,
        colour,
      );
      lower.oval(0, -0.168, -offset - 0.021, 0.033, 0.025, 0.056, pale);
      for (let i = -1; i <= 1; i++)
        lower.oval(0.018 * i, -0.173, -offset - 0.06, 0.012, 0.015, 0.019, pale);
      const leg = upper.mesh(),
        joint = lower.mesh();
      leg.position.set(s * 0.078, 0.378, z);
      joint.position.set(0, -0.184, offset);
      root.add(leg);
      leg.add(joint);
      legs.push(leg);
    }
  brush.line(
    [
      [0, 0, 0],
      [0, 0.058, 0.101],
      [0, 0.16, 0.168],
      [0, 0.242, 0.152],
    ],
    0.034,
    colour,
  );
  const tail = brush.mesh();
  tail.position.set(0, 0.49, 0.282);
  root.add(tail);
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  root.userData = { head, legs, tail };
  return root;
}

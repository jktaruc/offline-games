import { foxMotion } from "../ronin-wildlife/fox-motion.js?v=bba269f31e";
import { hindLimb } from "../ronin-wildlife/fox-limb.js?v=bba269f31e";
import { wildlifeMesh } from "./coat.js?v=bba269f31e";
// The skull is lofted along its long axis. The extra rings around the nose,
// brow and jaws keep the profile and reveal a narrow snout in front view.
function foxFace(kit, head, young, companion, fine) {
  const { grid, section, line, eyes } = kit,
    { sin, cos, PI } = Math;
  const scale = 0.000224,
    U = (x) => (x - 955) * scale,
    H = (y) => (221 - y) * scale;
  const face = [
    [649, 312, 324, 6],
    [654, 302, 337, 31],
    [673, 285, 354, 52],
    [713, 260, 367, 70],
    [774, 220, 378, 92],
    [809, 174, 381, 107],
    [849, 135, 388, 130],
    [880, 110, 395, 151],
    [925, 97, 394, 165],
    [988, 84, 377, 166],
    [1041, 93, 335, 148],
    [1090, 136, 297, 112],
    [1111, 194, 240, 34],
    [1114, 220, 221, 0.1],
  ];
  function skin(t, a) {
    const [x, top, bottom, w] = section(face, t),
      y = (top + bottom) / 2 + ((top - bottom) / 2) * sin(a);
    // A shallow, inclined socket. Match its rim to the corneal tangent
    // before easing back out into the temple and bridge.
    const dz = U(x) - U(868), dy = H(y) - H(203);
    const d = (dz / .007) ** 2 + (dy / .0071) ** 2;
    const arch = Math.exp(-(((x-850)/58)**2 + ((y-266)/45)**2));
    const cheek = Math.abs(cos(a)) * w * scale * (1 + .115*arch);
    const join = 1 - kit.T.MathUtils.smoothstep(d, 1.05, 5.2);
    const seat = .0303 + .51*dz - .00092*d;
    return [
      Math.sign(cos(a)) * (cheek + (seat - cheek)*join),
      H(y),
      U(x),
      x - Math.max(0, x - 1000) * 0.28,
      y + Math.max(0, 184 - y) * Math.max(0, sin(a)) ** 3 * 0.4,
      0.83 + 0.11 * sin(a),
    ];
  }
  grid(head, companion ? 13 : fine ? 48 : 35, companion ? 12 : fine ? 44 : 32, 0x7e7168, 1.125, (t, u) =>
    skin(t, 2 * PI * u),
  );
  const lids = eyes(
    head,
    [0.0294, H(203), U(868)],
    [0.00375, 0.0072, 0.00695],
    [875, 207, 27, 29],
    0.0036,
    true,
  );
  const pinnae = [
    [4, 1109, 1113, 0.05],
    [18, 1085, 1123, 0.049],
    [49, 1060, 1127, 0.045],
    [88, 1038, 1130, 0.041],
    [132, 1028, 1114, 0.039],
    [172, 1036, 1088, 0.035],
    [209, 1046, 1061, 0.022],
  ];
  // One curved nasal pad with a narrow cleft in the centre. Trace
  // each naris on the same convex surface, including the outer lip.
  function nose(x,y) {
    return U(635) + .007*(1-Math.sqrt(Math.max(0,1-x*x-y*y)))
      + .00067*Math.exp(-x*x*185)*(1-y);
  }
  grid(head, companion ? 6 : 13, companion ? 12 : 28, 0x31282a, 3.125, (t,u) => {
    const x = sin(PI*t)*cos(2*PI*u), y = sin(PI*t)*sin(2*PI*u);
    return [.012*x, H(316) + .0067*y + .002*x*x,
      t < .5 ? nose(x,y) : U(635)+.007*(1-cos(t*PI)),
      null,null,.91+.17*y];
  });
  for (const side of [1, -1]) {
    // Concave inner shell, rolled helix and convex back.
    grid(head, companion ? 6 : fine ? 21 : 14, companion ? 8 : fine ? 26 : 18, 0x392622, 3.25, (t, u) => {
      const [v, f, b, r] = section(pinnae, t),
        a = 2 * PI * u,
        w = sin(a),
        z = f + (b - f) * (0.5 + 0.5 * w);
      // Tilt the opening towards the muzzle. A rolled edge surrounds
      // the recessed concha. Both faces meet at each margin and apex.
      const width = (b - f) * scale * 1.13;
      const lobe = sin(PI * t) ** 0.56;
      const inner = cos(a) > 0;
      const rim = Math.exp(-Math.pow((Math.abs(w) - 0.81) * 6, 2));
      const cup = (inner ? .0034 * rim - .004 * (1 - w * w) : -.009 * (1 - w * w)) * lobe;
      const across = 0.72 * width * w;
      const centre = 0.015 - 0.021 * t;
      return [
        side * (r - 0.005 * (1-t) + 0.003 * lobe + across * 0.72 + cup * 0.7),
        H(v) * 1.04 + 0.001,
        centre + across * 0.7 - cup * 0.72,
        z,
        v,
        inner ? .63 + .55 * rim + .28 * (1-t) : .55,
      ];
    });
    if (companion) continue;
    // A narrow wet lid between globe and the dark orbital fur.
    const rim = [];
    for (let j=0; j<=16; j++) {
      const a = j*PI/8, dz = .00732*cos(a);
      rim.push([side*(.03045+.51*dz), H(203)+.0075*sin(a), U(868)+dz,
        .0007+.00036*Math.max(0,sin(a))]);
    }
    line(head,rim,0x281b19,4,3.34);
    // A short fringe of guard hairs breaks the cheek silhouette. Keep
    // their roots embedded and comb them back below the orbit.
    for (let i=0; i<48; i++) {
      const v=(i*17%49)/49, tilt=-.18-.62*(i*37%53)/53;
      grid(head,1,1,0x967f72,1.125,(t,u)=>{
        const a=tilt-.06*t+.12*(u-.5)*(1-t);
        const p=skin(.42+.18*v+.095*t,a);
        p[0]=side*(Math.abs(p[0])-.0007+t*(.003+.003*sin(i*4)));
        p[1]-=.004*v*t;
        p[2]+=.003*t;
        p[5]*=.77+.72*t;
        return p;
      });
    }
    // The helix and two shorter ridges sit inside the cup, sharing the
    // ear weight so the whole pinna responds together to a sound.
    for (let fold=0;fold<2;fold++) {
      grid(head, 9, 4, 0x643f32, 3.25, (t,u) => {
        const h=.39+.464*t+.072*fold;
        const [v,f,b,r]=section(pinnae,h);
        const w=-.57+.81*fold+.59*sin(PI*t)-.21*t+.124*(u-.5);
        const across=.72*(b-f)*scale*1.13*w;
        const lobe=sin(PI*h)**.56;
        const ridge=.00188*sin(PI*u)*sin(PI*t);
        const cup=-.004*(1-w*w)*lobe+ridge;
        return [side*(r-.005*(1-h)+.003*lobe+across*.72+cup*.7),
          H(v)*1.04+.001,.015-.021*h+across*.7-cup*.72,
          null,null,.58+.68*sin(PI*u)*sin(PI*t)];
      });
    }
    // A tapered orbital fold joins the convex cornea to the cheek.
    // The near edge of the eye is further inboard than the temporal corner.
    grid(head, 4, 22, 0x251919, 3, (t, u) => {
      const a = 2 * PI * u;
      const w = 0.929 + 0.385 * t;
      return [
        side * (0.02979 + 0.0036 * w * cos(a) + 0.00045 * sin(PI * t) - 0.0033 * t * t),
        H(203) + 0.0072 * w * sin(a), U(868) + 0.00695 * w * cos(a),
        null, null, 0.67 + 0.38 * sin(PI * t),
      ];
    });
    grid(head, 6, 14, 0x392729, 3.125, (t, u) => {
      const a = 2 * PI * u;
      const q = cos(a)*t, w = sin(a)*t;
      const x = .463 + .325*q, y = .005 + .365*w + .205*q + .098*q*q;
      const lip = Math.exp(-Math.pow((t-.79)*7,2));
      return [
        side*.012*x, H(316)+.0067*y+.002*x*x,
        nose(x,y)-.00036-.00105*lip,
        null, null, .052+1.04*lip+.065*t,
      ];
    });
    const mouth = [];
    for (let j = 0; j <= 10; j++) {
      const [x, y, z] = skin(0.154 + (0.237 * j) / 10, -0.76 - 0.27 * sin(j * 0.31));
      mouth.push([side * (x + 0.0002), y, z, j === 10 ? 0.00012 : 0.00044]);
    }
    line(head, mouth, 0x231619, 4, 3.4);
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = skin(0.218 + (0.14 * (i % 5)) / 5, 0.14 * sin(i * 5) - 0.21);
      // A curved, fine vibrissa grows out of the cheek. The root follows
      // the skull and the free end tapers away beyond the nasal pad.
      const path=[];
      for(let j=0;j<=5;j++){
        const t=j/5;
        path.push([side*(x-.001+.021*t),y+.009*t*sin(i*4.8)-.005*t*t,
          z-.019*t+.008*t*t*cos(i),.000115*(1-.95*t)]);
      }
      line(head,path,i%4===0?0x8c8073:0x342a29,3,3.3);
    }
  }
  if (companion) return lids;
  // The tongue retracts behind the labial fold. Its tip curls towards the
  // nasal pad during licking and a much shorter distance while feeding.
  grid(head,7,8,0x99565c,3.46,(t,u)=>{
    const w=sin(t*PI)**.45;
    return [.0049*cos(PI*2*u)*w,-.026-.0024*t+.0017*w*sin(2*PI*u),
      -.040-.014*t,null,null,.77+.19*t];
  });
  // Follow the skull contour across the temple. At the nape the
  // undercoat turns in, but the longer outer guard hairs continue back.
  for (let i = 0; i < 386; i++) {
    const a = i * 2.399963;
    const k = .544 + .233 * ((i * 97) % 421) / 421;
    const length = .0054 + .0039 * Math.sin(3.7 * i);
    const width = .021 + .034 * (1 + sin(i*7.1));
    grid(head, 2, 1, 0x807570, 1.125, (t, u) => {
      const b = a + width*(u-.5)*(1-.99*t) - .2*t*cos(a);
      const p = skin(k + .046*t, b);
      const h = -.0005 + (.0033 + .0017*cos(5*i))*t;
      p[0] += cos(b)*h;
      p[1] += sin(b)*h;
      p[2] += length*t*t;
      p[5] *= .73 + (.49 + .18*sin(i))*t;
      return p;
    });
  }
  for (let i=0; i<178; i++) {
    const k=.255+.302*((i*79)%179)/179;
    const a=-PI/2 + .94*sin(i*2.4);
    grid(head, 2, 1, 0x726861, 1.125, (t,u) => {
      const b=a+(u-.5)*.051*(1-t)+.068*t*cos(a);
      const p=skin(k+.033*t,b);
      const h=t*(.003+.0016*sin(i*5))-.00024;
      p[0]+=h*cos(b);
      p[1]+=h*sin(b);
      p[2]+=t*.002;
      p[5]*=.81+.42*t;
      return p;
    });
  }
  // Short, pale guard hairs over the bridge and brow.
  for (let i = 0; i < 130; i++) {
    const a = PI*.5 + .96*sin(i*2.4);
    const k = .304 + (i%19)*.017;
    grid(head, 2, 1, 0x928580, 1.125, (t,u) => {
      const b = a + (u-.5)*.079*(1-.99*t) - .08*t*cos(a);
      const p = skin(k+.053*t,b);
      const lift = (.0021+.00087*sin(7*i))*t-.00025;
      p[0] += lift*cos(b);
      p[1] += lift*sin(b);
      p[5] *= .84+(.59+.19*sin(i))*t;
      return p;
    });
  }
  // A swept silver fringe behind the cheeks softens the skin boundary
  // as the skull pivots inside the russet collar. Leave the eyes clear.
  if(fine) for(let i=0;i<284;i++){
    const angle=i*2.39996, k=.576+.195*((i*103)%293)/293;
    grid(head,2,1,0x827e77,1.125,(t,u)=>{
      const a=angle+.084*(u-.5)*(1-t)+.045*t*sin(5*i);
      const q=skin(k+.043*t,a);
      const height=-.00057+t*(.0043+.0019*cos(7*i));
      q[0]+=height*cos(a);
      q[1]+=height*sin(a);
      q[2]+=.007*t;
      q[5]*=.75+.59*t;
      return q;
    });
  }
  return lids;
}

// Each spanwise sample joins the articulated leading edge to a scalloped
// trailing edge. Long fingers diverge from the wrist. The thumb is free.
// Store all rest and flight coordinates once, then blend at the joints.
function foxWing(kit, spine, s, companion, fine) {
  const { grid, build, T } = kit,
    { sin, cos, PI } = Math;
  const holder = {},
    rows = companion ? 20 : fine ? 64 : 48,
    cols = companion ? 6 : fine ? 16 : 12,
    { max, min } = Math;
  const segments = [
    // inner leading x,z  outer x,z  scallop
    [0.019, -0.217, 0.041, 0.048, 0.048],
    [0.213, -0.256, 0.214, -0.008, 0.039],
    [0.249, -0.276, 0.383, -0.054, 0.031],
    [0.264, -0.284, 0.5, -0.112, 0.011],
    [0.564, -0.148, 0.564, -0.148, 0],
  ];
  const coords = [];
  function sample(u, t) {
    const k = Math.min(3, Math.floor(u * 4)),
      v = u * 4 - k,
      a = segments[k],
      b = segments[k + 1],
      arch = sin(v * PI),
      edge = sin(t * PI),
      lead = a[0] + v * (b[0] - a[0]),
      back = a[2] + v * (b[2] - a[2]),
      start = a[1] + v * (b[1] - a[1]) + (k === 0 ? 0.04 : k === 1 ? 0.013 : k===3 ? -.024 : -.004) * arch,
      end = a[3] + v * (b[3] - a[3]) - a[4] * arch;
    const x = lead + (back - lead) * t,
      z = start + (end - start) * t;
    // Tension rises towards each digit. Pleats are shallow in a loaded
    // panel and converge at the tip. The same surface drives the bones.
    const pleat=arch*edge*sin(PI*u);
    const y=.006+.012*edge*sin(PI*u)-.0062*arch+
      .0017*pleat*sin(PI*(23*u+1.4*t)+.7*sin(10*u));
    // At rest the wrist points down the sides of the chest and the
    // fingers tuck behind the ankles. Curved pleats wrap the rib cage.
    const fz =
      -0.178 -
      0.052 * sin(PI * u) +
      t * (0.226 + 0.015 * sin(PI * u)) * (1 - u ** 5) +
      0.177 * u ** 5;
    const theta = 1.41 - 3.12 * u + 0.16 * t + 0.08 * sin(PI * t * 2 + u * 4);
    const reach =
      (0.055 + 0.023 * sin(t * PI) - 0.034 * t + 0.003 * cos(u * 8 * PI) + 0.01 * sin(u * PI)) *
      (1 - 0.45 * u ** 5);
    const pleated=reach+.0038*pleat*cos(21*PI*u+3*t);
    const fx=.006+pleated*cos(theta), fy=pleated*sin(theta)-.004;

    // Smooth skin weights for the wrist, ankle and walking thumb.
    const foot = max(0, 1 - u * 4) * t * t;
    const wrist = sin(PI * u) * (1 - t);
    return [x, y, z, fx, fy, fz, foot, wrist, u, t];
  }
  grid(holder, rows, cols, 0x4d2926, 2, (u, t) => {
    const a = sample(u, t);
    coords.push(a);
    const rib = Math.abs(sin(u * 4 * PI));
    return [
      s * a[0],
      a[1],
      a[2],
      651 + a[0] * 1022,
      657 + (a[2] + 0.31) * 1491,
      (0.19 + 0.23 * rib) * (0.78 + 0.19 * sin(t * PI)),
    ];
  });
  // Tapered elongated phalanges, forearm and hooked thumb, bound to the
  // same curved surface as the membrane, in a single draw per wing.
  function bone(rows, points, radius) {
    grid(holder, companion ? rows / 2 : rows, companion ? 4 : 6, 0x402726, 3, (t, v) => {
      const [u, w, dx = 0, dy = 0, dz = 0] = points(t),
        a = sample(u, w);
      const joint = w > 0 ? max(0, 1-14*Math.abs(w-.32), 1-14*Math.abs(w-.68)) : 0;
      // The muscular upper arm narrows through the elbow and wrist.
      const deltoid=w===0 && !dx ? .43*Math.exp(-(((t-.106)/.123)**2))+.14*sin(5*PI*t)*(1-t) : 0;
      const r = radius * (1 - .81 * t) * (1 + .42*joint+deltoid),
        b = 2 * PI * v;
      a[0] += dx + (w > 0 ? r * cos(b) : 0);
      a[1] += dy + r * sin(b);
      a[2] += dz + (w === 0 ? r * cos(b) : 0);
      a[3] += dx + r * cos(b);
      a[4] += dy + r * sin(b);
      a[5] += dz;
      coords.push(a);
      return [s * a[0], a[1], a[2], null, null, 0.75 + 0.42 * t];
    });
  }
  bone(fine ? 64 : 48, (t) => [t, 0], .009);
  // Digit II lies beside the leading edge. Thumb and claw remain free.
  bone(16, (t) => [0.73 + 0.263 * t, 0.16 * sin(PI * t)], 0.0032);
  for (const f of [0.25, 0.5, 0.75]) bone(fine ? 24 : 16, (t) => [f, t], .0046-.0008*f);
  bone(10, (t) => [.74, 0, .013*t, .019*t+.004*sin(PI*t), -.023*sin(2.34*t)], .0044);
  const thumb = coords.length - (companion ? 30 : 77);
  const limb = hindLimb(kit, holder, coords.length, s);
  const mesh = build(holder);
  mesh.name = "patagium";
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -0.12), 0.72);
  spine.add(mesh);
  const g = mesh.geometry,
    attr = g.attributes.position;
  attr.setUsage(T.DynamicDrawUsage);
  g.attributes.normal.setUsage(T.DynamicDrawUsage);
  const count = coords.length;
  const data = new Float32Array(coords.flat());
  const sail = new Float32Array(count);
  const panel=new Uint8Array(count), pressureWeight=new Float32Array(count);
  const flutterWeight=new Float32Array(count);
  const rippleSin=fine ? new Float32Array(count) : null;
  const rippleCos=fine ? new Float32Array(count) : null;
  const motion=new Float32Array(7);
  const crease=new Float32Array(count);
  const knuckle = new Float32Array(count), palm = new Float32Array(count);
  const foldLead=new Float32Array(count);
  for (let j=0; j<count; j++) {
    const u=data[10*j+8], t=data[10*j+9];
    const rib=Math.abs(sin(4*PI*u));
    // Bow the leading edge into the light and deepen the trailing web
    // between the long fingers. Bake this into the open shape of both
    // the membrane and the bones, leaving the folded pleats and UVs intact.
    // Zero at the shoulder, ankle and last fingertip.
    const span=sin(PI*u);
    data[10*j+1]+=span*(.022*(1-t)+.012*sin(PI*t)-(.048-.014*rib)*t*t);
    data[10*j+2]+=span*.045*t;
    panel[j]=(s>0 ? 4 : 0)+min(3,Math.floor(4*u));
    sail[j]=sin(PI*t)*rib;
    pressureWeight[j]=sail[j]*(1.16-.48*t);
    crease[j]=sail[j]*sin(PI*u)*sin(PI*(23*u+1.4*t)+.7*sin(10*u));
    flutterWeight[j]=.0046*t*t*t*rib*sin(13*u+5*t);
    // Store both components of a travelling wake. Flutter can reach
    // the trailing edge but decays to zero on the spars and fingers.
    if(fine){
      const amplitude=.0038*t*t*rib*sin(PI*u);
      const lag=5.8*u+3.2*t;
      rippleSin[j]=amplitude*sin(lag);
      rippleCos[j]=amplitude*cos(lag);
    }
    // Flex the phalanges about two joints. Bones share the surface
    // coordinates so a taut rib cannot slide across a billowing web.
    knuckle[j] = sin(PI*u) * (max(0,t-.32) + .76*max(0,t-.68));
    palm[j] = Math.exp(-((u-.74)**2)*28) * (1-t)**2 * min(1,u*3,(1-u)*5);
    // Lead with the elbow, then sweep the hooked hand around the ribs.
    // Give the overlapping hand a shorter path. Zero at the ankle seam.
    foldLead[j]=(.102-.22*u+.023*s)*span*(1-data[10*j+6]);
  }
  const previous = new Float32Array(13).fill(NaN);
  const foldAnchor = sample(0, 1);
  const walkAnchor = sample(0.74, 0);
  const anchors = [0, 12, 24, 36, 48].map((i) => ((i * rows) / 48) * (cols + 1));
  function joints(pts) {
    const point = (i) =>
      new T.Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
    const world = (p) => p.clone().applyMatrix4(mesh.matrixWorld);
    for (let i = 1; i < anchors.length; i++) {
      pts.push(point(anchors[i - 1]), point(anchors[i]));
      if (i < 4) pts.push(point(anchors[i]), point(anchors[i] + cols));
    }
    pts.push(world(limb.hip), world(limb.knee), world(limb.knee), world(limb.ankle));
  }
  let lastClaws = null;
  function flex(state, claws) {
    const [beat, bank, stroke, phase, fold, walk, slope, radius, shift, raised, reach, brake, dive] =
      state;
    const roost = !walk && fold === 1;
    const gust = !fold ? s*slope : 0;
    const offset = roost ? 0 : shift, lift = roost ? 0 : raised;
    const groom = reach > 1 ? 0 : reach, fan = max(0,reach-1);
    // A quiet roost or glide needs no membrane upload or normal rebuild.
    let changed = lastClaws !== claws;
    lastClaws = claws;
    for (let i = 0; i < previous.length; i++) {
      if (i === 3 && !stroke) continue;
      // Positive reach only unwraps the left wing. Preserve the last
      // negative value until the right wing has settled after eating.
      if (i === 10 && s === 1 && !fan && groom >= 0 && previous[i] >= 0 && previous[i] <= 1) continue;
      if (Math.abs(previous[i] - state[i]) < 0.00001) continue;
      changed = true;
      previous[i] = state[i];
    }
    // Fast path for settled glides and quiet roosts. Compare only this
    // hand's pressure values and the actions that affect its surface.
    for(let i=0;i<7;i++){
      const k=i<4 ? i+(s>0 ? 4 : 0) : i===6 ? 11 : i+4;
      const value=state.web?.[k]||0;
      if(motion[i]!==value){motion[i]=value;changed=true;}
    }
    if (!changed) return;
    const wrap = max(0, -brake), flare = max(0, brake);
    // The metacarpals trail the forearm on the upstroke. Change
    // incidence progressively towards the tips, unloading on recovery.
    const outside = s*bank;
    const recovery = stroke * max(0,cos(phase-.24 + .15*outside));
    const twist = .012*stroke*cos(phase-.48) + .024*recovery - .012*flare;
    // Expose more web on the outside of a turn and flatten both
    // hands as airspeed builds. The thumb and wrist still share one arc.
    const load = .011 + .018*stroke*max(0,-cos(phase)) + .007*flare + .004*outside - .009*dive;
    // Lift the wrist, then let the outboard fingers follow the shoulder.
    // Relax into a shallow arc once the power stroke has faded.
    const glide = (1-stroke)*(1-.7*dive);
    const shoulder = .12 + .086*glide + (.78 + .044*outside)*beat + .094*outside + .26*flare;
    const hand = shoulder - .16 - .154*glide + .59 * stroke * sin(phase - 1.17) - .49 * recovery;
    const cx = cos(shoulder),
      cy = sin(shoulder),
      wx = cos(hand),
      wy = sin(hand);
    const sweep = .49*recovery + .54*dive - .11*flare - .09*outside;
    // Rotation about the wrist preserves projected length on recovery.
    // Load acts between the ribs. The leading edge and digits stay attached.
    const cs = cos(sweep), ss = sin(sweep);
    const pressure = .005 * stroke * sin(phase - 1.19) - .004 * flare + .006*gust;
    const flexion = .017*stroke*sin(phase-1.72) - .022*recovery - .008*flare + .005*gust;
    // On the recovery stroke loosen the web between digits. Under load
    // flatten the pleats. Zero weights on the fingers, wrist and ankle.
    const slack=.0023*recovery-.0013*max(0,-beat)-.0011*flare-.0007*dive;
    // The coarse companion and fallback wings use only panel pressure.
    const rebound=fine ? (.41*stroke+.63*recovery)*(1-.6*flare)*(1-.45*dive) : 0;
    const wakeSin=rebound ? rebound*sin(2*phase) : 0;
    const wakeCos=rebound ? rebound*cos(2*phase) : 0;
    const stretch=s<0 ? motion[4]*(1-walk) : 0;
    const scratch=s<0 ? motion[5]*(1-walk) : 0;
    const close=fold*(1-.78*stretch);
    const arc = close * (1-close) * 4;
    const ankle = limb.update(
      attr,
      fold,
      walk,
      fold ? slope : 0,
      radius,
      s * offset,
      max(0, s * lift) * 0.022,
      claws,
      roost ? shift : 0,
      roost ? max(0, s*raised) : 0,
    );
    // During grooming the wrist can only open as far as the muzzle
    // reaches. Leave full fanning and the other forearm independent.
    const clean=s<0 ? max(0,groom) : 0;
    const groomSide = (clean*(.56-.23*clean) + fan * (s === 1 ? .9 : 1)) * (1-walk);
    const cup = max(0, -groom) * (1 - walk);
    const ax = ankle.x - s * (0.041 + (foldAnchor[3] - 0.041) * close);
    const ay = ankle.y - (0.011 + 0.02 * cy + 0.006 * cx) * (1 - close) - foldAnchor[4] * close;
    const az = ankle.z - 0.048;
    const plant = (0.065 + walkAnchor[4]) / walkAnchor[7];
    for (let j = 0, i = 0; j < count; j++, i += 10) {
      const u = data[i + 8], t = data[i + 9];
      const h = data[i] - 0.021,
        foot = data[i + 6],
        wrist = data[i + 7];
      // Distribute the change of tangent over 6 cm on either side of the wrist.
      const k = min(1, max(0, (h - 0.184) / 0.12));
      // Same coordinates on the rods and web. The taper goes to zero
      // where both edges meet at the last fingertip.
      const chord = u*(1-u)*4;
      const camber = data[i+1] + (state.web?.[panel[j]]||0)*pressureWeight[j]
        + (rebound ? wakeSin*rippleCos[j] - wakeCos*rippleSin[j] : 0)
        + slack*crease[j] + motion[6]*flutterWeight[j] + pressure*sail[j] + flexion*knuckle[j] + chord*t*(4*(1-t)*load + k*twist);
      const outer = h > 0.304 ? h - 0.244 : 0.06 * k * k;
      const inner = h - outer;
      const x = 0.021 + inner * cx + outer * cs * wx - camber * (cy + (wy - cy) * k);
      const y = 0.011 + inner * cy + outer * cs * wy + camber * (cx + (wx - cx) * k);
      const z = data[i + 2] + ss * outer;
      // During open flight no folded-hand or crawling offsets contribute.
      if (fold === 0) {
        attr.setXYZ(j, s * x + foot * ax, y + foot * ay, z + foot * az);
        continue;
      }
      const open = walk * (1 - t) * (1 - u * u * u * u);
      // Unwrap the pleats with the wrist. The leading and trailing roots
      // stay on the shoulder and ankle, including on an inclined support.
      const peel = groomSide * wrist;
      // The thumbs come together under the muzzle. Keep the leading
      // edges outboard at the elbows and taper to the grip at the ankle.
      const cradle = cup * wrist, hold = cup * palm[j];
      // The wrists clear the rib cage before the finger tips turn inward.
      // Overlap the free edges unevenly when the bat tucks in its head.
      const wrapEdge = wrap * wrist * (s > 0 ? 1 : .79);
      const thumbTip = j < thumb ? 0 : Math.floor((j-thumb)/(companion?5:7))/(companion?5:10);
      const fx = data[i + 3] - wrapEdge * (.004 + .046 * u * u) + open * 0.066
        + peel * (0.084 + 0.018 * t) + cradle * .018 - scratch*palm[j]*(.028+.003*thumbTip) - hold * (.031 + .006*s + .026*thumbTip);
      const fy = data[i + 4] - .069*wrapEdge - wrist * (plant * walk - max(0, -s * lift) * 0.023) - 0.021 * peel - .038 * cradle + scratch*palm[j]*(.017+.003*thumbTip) - (.024+.021*thumbTip)*hold;
      const fz = data[i + 5] - .075*wrapEdge - 0.042 * peel - .044 * cradle - scratch*palm[j]*(.058+.003*thumbTip) + (.012 - .036*thumbTip)*hold - wrist * s * offset;
      const curl=close+arc*foldLead[j];
      attr.setXYZ(
        j,
        s * (x + (fx - x) * curl + arc * wrist * .056) + foot * ax,
        y + (fy - y) * curl + arc * wrist * .038 + foot * ay,
        z + (fz - z) * curl + arc * u * u * .115 + foot * az,
      );
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  }
  const next=new T.Vector3();
  function wristPoint(out,along) {
    // The actual leading edge, independent of the chosen mesh resolution.
    const row=rows*along, i=Math.floor(row)*(cols+1);
    return out.fromBufferAttribute(attr,i)
      .lerp(next.fromBufferAttribute(attr,i+cols+1),row%1);
  }
  return { flex, joints, wristPoint };
}
// Airborne companions share the player's silhouette, coat and membrane motion.
// Fewer surface samples and no individual hairs. Retain toes for shared roosts.
export function flyingFox(scene, young = false, companion = false, fine = !companion) {
  const kit = wildlifeMesh(scene),
    { group, grid, section, line, T } = kit,
    { sin, cos, PI } = Math;
  const root = group(scene),
    spine = group(root),
    head = group(spine, 0, 0.001, -0.292);
  head.scale.set(young ? 1.23 : 1.105, young ? 1.22 : 1.13, young ? 0.95 : 1.05);
  const lids = foxFace(kit, head, young, companion, fine);
  // A deep russet mantle tapers into a much darker abdomen.
  const hull = [
    [-0.302, -0.002, 0.007, 0.007, 291],
    [-0.272, -0.002, 0.035, 0.036, 345],
    [-0.254, 0, 0.051, 0.052, 396],
    [-0.216, 0.003, 0.06, 0.057, 484],
    [-0.17, 0.005, 0.055, 0.051, 549],
    [-0.12, 0.002, 0.049, 0.044, 576],
    [-0.042, 0.002, 0.032, 0.032, 603],
    [0.005, 0, 0.016, 0.022, 610],
    [0.019, 0, 0.001, 0.001, 612],
  ];
  function fur(t, a) {
    const [z, c, w, r, v] = section(hull, t);
    // The nape rises behind the ears. Recess the dorsal shoulder under
    // the skull so the collar cannot cross the brow in a forward glide.
    const hood = kit.T.MathUtils.smoothstep(sin(a), -.28, .76) *
      (1 - kit.T.MathUtils.smoothstep(z, -.28, -.225));
    const u = 1102 + 114 * sin(a) - 91 * t + 8 * sin(a * 3 + 9 * t);
    return [
      w * cos(a),
      c + r * sin(a) - .006*hood,
      z + .012*hood,
      u,
      v + (young ? 33 * (1 - t) : 0) + 8 * sin(3 * a),
      0.87 - 0.26 * t,
    ];
  }
  grid(spine, companion ? 12 : 25, companion ? 14 : 28, 0x703b20, 1, (t, u) => fur(t, 2 * PI * u));
  for (let i = 0; !companion && i < 540; i++) {
    const a = i * 2.399963,
      k = 0.079 + (((157 * i) % 541) / 541) * 0.51;
    grid(spine, 2, 1, 0xaa5621, 1.25, (t, u) => {
      const b = a + (u - 0.5) * (0.071 - 0.070 * t) - 0.091 * t * cos(i);
      const p = fur(k + (0.058 + 0.025 * sin(i * 7)) * t, b);
      const h = -.0007 + t * (0.0055 + 0.0029 * sin(i * 3.6));
      p[0] += h * cos(b);
      p[1] += h * sin(b);
      p[5] *= 0.87 + 0.54 * t;
      return p;
    });
  }
  if (!companion) for (let i = 0; i < 272; i++) {
    const a = i * 2.39996;
    grid(spine, 2, 1, 0x785244, 1.25, (t,u) => {
      const b = a + (u - .5) * .023 * (1 - t) + .154*t*sin(3.6*i);
      // A ruff growing up around the neck masks the seam as the head turns.
      const p = fur(.165 + .051 * sin(4.3 * i) - .032*t, b);
      p[2] -= (.008+.004*sin(i*3.6))*t;
      p[0] += cos(a) * (-.0008 + .004*t);
      p[1] += sin(a) * (-.0008 + .004*t);
      p[3] = 1030 + 54*sin(a) + 20*t;
      p[4] = 346 - 38*t + 25*sin(i);
      p[5] = .69 + .28*t;
      return p;
    });
  }
  const wings = [-1, 1].map((side) => foxWing(kit, spine, side, companion, fine));
  kit.finish();
  spine.name = "Thorax";
  head.name = "Skull";
  spine.scale.z = 0.84;
  head.scale.z /= 0.84;
  const express = faceControls(head, lids, spine, kit.material, companion);
  const motion = foxMotion(root, spine, head, young, express, (state, claws) => {
    // The fold channel drives takeoff, landing and recorded tour poses.
    // Companions use the shared coat without a player exposure.
    if (model.exposure) model.exposure.moonRim.value = 1 - state[4];
    for (const wing of wings) wing.flex(state, claws);
  },wings[0].wristPoint);
  const model = {
    root,
    head,
    spine,
    ...motion,
    jointLines(pts) {
      for (const w of wings) w.joints(pts);
    },
  };
  return model;
}

// Sparse weights keep the pinnae, cheeks and jaw in the original head draw.
// All motion starts at the rest coordinates, including when seeking a tour.
function faceControls(head, lids, spine, material, companion) {
  const mesh = head.children.find((o) => o.isMesh);
  const { position:p, normal:n, surface } = mesh.geometry.attributes;
  const mantle = spine.children.find((o) => o.isMesh && o.name !== "patagium");
  const mouth = [], ears = [[],[]];
  const { abs, min, max, cos, sin } = Math;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const kind = surface.getZ(i);
    if (abs(kind-3.46)<.001) {
      mouth.push([i,x,y,z,0,0,max(0,min(1,(-z-.04)/.014))]);
    } else if (kind === 3.25 && y>.004) {
      const w=min(1,(y-.004)/.020);
      ears[+(x>0)].push([i,x,y,z,n.getX(i),n.getY(i),n.getZ(i),w*w*(3-2*w)]);
    } else if ((kind===1.125 || kind>3.35) && z<-.022 && y<-.004) {
      const jaw=max(0,min(1,(-z-.027)/.026))*max(0,min(1,(-y-.018)/.014));
      const cheek=kind===1.125 && !companion
        ? max(0,1-((z+.039)/.017)**2-((y+.019)/.014)**2)*min(1,abs(x)/.013) : 0;
      if(jaw || cheek) mouth.push([i,x,y,z,jaw,cheek]);
    }
  }
  // Rotate the shell, ridges and their normals about the base of the
  // cartilage. The quiet ear follows only a fraction of its partner's turn.
  function swivel(points,side,signal,wrap) {
    const aim=abs(signal)*(signal*side>0 ? 1 : .21);
    const pitch=.36*wrap-.266*aim, roll=side*(.18*wrap-.087*aim);
    const cp=cos(pitch), sp=sin(pitch), cr=cos(roll), sr=sin(roll);
    for(const [i,x,y,z,nx,ny,nz,w] of points){
      const u=x-side*.022, v=y-.004, d=z+.006;
      const h=cp*v-sp*d, nh=cp*ny-sp*nz;
      p.setXYZ(i,x+w*(u*cr-h*sr-u),y+w*(u*sr+h*cr-v),z+w*(sp*v+cp*d-d));
      n.setXYZ(i,nx+w*(nx*cr-nh*sr-nx),ny+w*(nx*sr+nh*cr-ny),nz+w*(sp*ny+cp*nz-nz));
    }
  }
  let lastEar=0, lastWrap=0, previous=0;
  return (blink, ear, jaw, breath, wind, stateWrap, lick, cup) => {
    if (!companion) material.uniforms.furDrift.value = wind;
    lids(blink);
    const compression = max(0, -stateWrap);
    mantle.scale.set(1 + .013*breath - .045*compression, 1 + .021*breath - .033*compression, 1);
    if(ear!==lastEar || compression!==lastWrap){
      swivel(ears[0],-1,ear,compression);
      swivel(ears[1],1,ear,compression);
      lastEar=ear;
      lastWrap=compression;
      p.needsUpdate=n.needsUpdate=true;
    }
    if(!previous && !jaw && !lick && !cup) return;
    previous=jaw || lick || cup;
    // A cupped wrist distinguishes a bite from a call or a yawn. The
    // mandible travels sideways as it closes, pressing one cheek out.
    const slide=max(-cup,min(cup,lick/.18-cup));
    const pressure=max(0,cup-jaw);
    for(const [i,x,y,z,j,cheek,tongue] of mouth){
      if(tongue!==undefined){
        p.setXYZ(i,x+(.002*lick+.0013*slide)*tongue,
          y-.009*jaw*tongue+.008*lick*tongue*tongue,z-.025*tongue*lick);
        continue;
      }
      const side=x<0?-1:1;
      const bulge=pressure*cheek*(.74+.26*side*slide);
      p.setXYZ(i,x+.0016*slide*j+side*.0018*bulge,
        y-.009*j*jaw+.0011*bulge,z+.001*j*jaw);
    }
    p.needsUpdate=true;
  };
}

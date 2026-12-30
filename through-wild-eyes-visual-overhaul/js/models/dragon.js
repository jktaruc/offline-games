import { stance } from '../ronin-wildlife/stance.js?v=c66fa52a50';
import { attention, contour, bindChain, claw } from '../ronin-wildlife/anatomy.js?v=c66fa52a50';
import { surfaceDetail } from '../ronin-wildlife/surfaces.js?v=c66fa52a50';
// Eastern water dragon (Intellagama lesueurii lesueurii): original procedural model for Through Wild Eyes, in the same
// style as the other animals (vertex-coloured shapes, one merged mesh per moving part).
//
// Field marks (Australian Museum; Museums Victoria; Field of Mars EEC; NPA NSW):
//   - grey to brownish-grey above, with black bands along the back and down the long tail;
//   - a deep, angular head with a dark stripe behind the eye;
//   - a crest of spiny scales on the nape joining the crest down the back and tail;
//   - a long, flattened tail (about two thirds of the length; up to about 60 cm overall);
//   - adult males show a red chest in the breeding season.
// Local frame: snout points down −Z, +Y up; origin under the body (on the ground, a branch, or the water surface).
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makeDragon(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  if (D > .65) surfaceDetail(material, 'scale', .030);
  const scan = attention(['resting','stretch']);
  const eyeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 });
  const C = c => new T.Color(c), mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  const grey = C(0x7d7a68), olive = C(0x6b6b52), dark = C(0x2b2a24), pale = C(0xc8c2a6), red = C(0xb0503a), stripe = C(0x1f1e1a), eyeC = C(0x2a1a0e);
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const batches = new Map();
  function part(parent, geo, tone, mat = material) {
    const key = parent.uuid + mat.uuid; let b = batches.get(key);
    if (!b) { b = { parent, mat, p: [], n: [], c: [], ix: [] }; batches.set(key, b); }
    const { position: p, normal: n } = geo.attributes, k = b.p.length / 3;
    for (let i = 0; i < p.count; i++) { const c = tone(i, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); b.c.push(c.r, c.g, c.b); }
    for (const i of geo.index.array) b.ix.push(k + i);
    geo.dispose();
  }
  const scale = (x, y, z) => 0.9 + 0.1 * sin(x * 340 + z * 290) * sin(y * 410 + x * 170);   // a scaly speckle
  function oval(parent, fn, x, y, z, rx, ry, rz, mat, seg = 1) {
    const g = new T.SphereGeometry(1, Math.max(8, Math.round(18 * D * seg)), Math.max(6, Math.round(12 * D * seg)));
    g.scale(rx, ry, rz); g.translate(x, y, z);
    part(parent, g, (i, px, py, pz, ny) => (typeof fn === 'function' ? fn(px, py, pz, ny) : fn).clone().multiplyScalar((0.82 + 0.18 * ny) * (mat ? 1 : scale(px, py, pz))), mat);
  }
  function tube(parent, c, path, r) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new V(...p))), Math.max(3, Math.round(5 * D)), r, Math.max(4, Math.round(6 * D)), false);
    part(parent, g, () => c);
  }
  function spine(parent, x, y, z, h, c = dark) {                       // one spiny crest scale
    const g = new T.ConeGeometry(0.004, h, 4); g.translate(x, y + h / 2, z); part(parent, g, () => c);
  }
  const root = new T.Group(), body = group(root, 0, 0.038, 0), neck = group(body, 0, 0.012, -0.08), head = group(neck, 0, 0.008, -0.035);
  // ---- body: flattened, banded, pale underneath; red-flushed chest (an adult male)
  // Broken transverse bars fade down the flanks. Vary the edge along
  // each side while retaining the existing scale normals and tail rings.
  const back = (x,y,z) => {
    const wave = sin(127*z + 0.57*sin(119*x + 57*y) + 0.33*sin(171*y - 83*z));
    const dorsal = Math.max(0, Math.min(1, (y+.014)*44));
    const base = mix(grey, olive, .5+x*6);
    const bars = mix(base, dark, dorsal * (.44 + .56*wave));
    return mix(bars, pale, (-y-.006)*44 + dorsal * Math.max(0, -wave-.68));
  };
  part(body,contour([[-.099,.003,.017,.014],[-.067,0,.03,.026],[-.033,0,.033,.028],
    [.014,-.001,.036,.028],[.056,-.001,.031,.025],[.09,0,.014,.019]],D),(_,x,y,z)=>
    mix(back(x,y,z),red,(-y-.004)*30*Math.max(0,(-z-.03)*25)));
  for (let i = 0; i < 9; i++) spine(body, 0, 0.026 - Math.abs(i - 4) * 0.0005, -0.07 + i * 0.017, 0.008 + (i < 3 ? 0.005 : 0));
  // ---- neck and head: deep, angular head; dark stripe behind the eye
  part(neck,contour([[-.048,.006,.013,.013],[-.031,.005,.023,.02],
    [-.012,.003,.022,.021],[.006,0,.025,.024],[.024,-.006,.024,.021],
    [.036,-.01,.012,.01]],D,18),(_,x,y,z)=>mix(back(x,y,z),pale,(-y-.006)*46));
  for (let i = 0; i < 4; i++) spine(neck, 0, 0.02, 0.01 - i * 0.012, 0.016 - i * 0.002);
  // Flatten the ventral half of the snout at the lip. Carry the
  // cheek and throat behind the hinge rather than opening the skull.
  const skull=[[-.072,-.006,.0002,.0003],[-.070,-.005,.008,.005],[-.063,-.003,.014,.009],
    [-.043,.001,.019,.015],[-.029,.002,.022,.019],[-.012,.002,.026,.021],[.005,.001,.022,.017],[.016,0,.014,.015]];
  const upper=contour(skull,D,28), lip=upper.attributes.position;
  for(let i=0;i<lip.count;i++){
    const z=lip.getZ(i), y=lip.getY(i);
    if(y<-.008)lip.setY(i,y+(-.008-y)*Math.min(1,Math.max(0,(-z-.016)/.02)));
  }
  upper.computeVertexNormals();
  part(head,upper,(_,x,y,z,ny)=> z<-.037 && ny<-.83 ? C(0x572d24) :
    mix(mix(grey,pale,(-y-.004)*60),stripe,
      z > -.034 && Math.abs(x) > .014 ? 1.32 - Math.abs(y - .0005 + z*.20)*145 : 0));
  const eyes=group(head,0,.007,-.032);
  for(const side of [-1,1]){
    oval(eyes,C(0xbe8738),side*.020,0,0,.004,.005,.005,eyeMat,.83);
    oval(eyes,eyeC,side*.023,0,0,.002,.0035,.0035,eyeMat,.7);
    oval(eyes,C(0xffedcb),side*.0246,.0014,-.001,.0006,.0007,.0007,eyeMat,.45);
    oval(head,dark,side*.012,0,-.061,.0016,.001,.002,eyeMat,.48);
    if (D>.65) {
      // Exposed tympanum and a cream subocular stripe, behind the gold iris.
      oval(head,dark,side*.0255,.002,-.010,.0015,.0046,.0041,undefined,.56);
      oval(head,olive,side*.026,.002,-.010,.0016,.0033,.0031,undefined,.42);
      tube(head,pale,[[side*.019,-.001,-.04],[side*.022,-.002,-.029],[side*.025,-.004,-.016]],.0013);
    }
    tube(head,olive,[[.019*side,.009,-.042],[.021*side,.013,-.033],[.022*side,.011,-.024]],.0022);
    tube(head,dark,[[side*.006,-.008,-.070],[side*.014,-.008,-.061],[side*.018,-.008,-.044],[side*.020,-.008,-.027]],.00055);
    if(D>.65) for(let i=0;i<3;i++)
      tube(neck,olive,[[.019*side,.012,.01-i*.005],[.024*side,-.002,.006-i*.005],[.018*side,-.013,.009-i*.005]],.0012);
  }
  // The broad ramus stays buried in the cheek at maximum gape.
  // A narrowing chin and a darker oral surface meet the fixed upper lip.
  const jaw = group(head, 0, -.008, -.018);
  jaw.name='Mandible';
  const lower=contour([[-.053,-.001,.0001,.0001],[-.05,-.0018,.009,.002],
    [-.041,-.0025,.014,.0034],[-.025,-.003,.0185,.005],[-.009,-.0035,.021,.007],
    [.003,-.003,.022,.009],[.016,-.003,.016,.006],[.019,0,.009,.004]],D,22);
  part(jaw,lower,(_,x,y,z,ny)=> {
    if(z<-.006 && ny>.52)return mix(C(0x6d362c),red,Math.max(0,1-Math.abs(x)*85)*.62);
    return mix(mix(olive,pale,(-y-.0004)*146),grey,(z+.025)*38);
  });
  // ---- legs: sprawling, with long clawed toes
  const legs = [];
  for (const [x, z, front] of [[-0.03, -0.06, 1], [0.03, -0.06, 1], [-0.03, 0.055, 0], [0.03, 0.055, 0]]) {
    const s = Math.sign(x), hip = group(body, x, -0.005, z), knee = group(hip, s * (front ? 0.03 : 0.04), -0.01, 0);
    tube(hip, grey, [[0, 0, 0], [s * 0.016, -0.004, 0], [s * (front ? 0.03 : 0.04), -0.01, 0]], front ? 0.007 : 0.009);
    tube(knee, grey, [[0, 0, 0], [s * 0.006, -0.015, front ? -0.004 : 0.006], [s * 0.01, -0.027, front ? -0.006 : 0.008]], 0.0065);
    const paw = D>.65 ? group(knee,s*.01,-.03,front?-.011:.002) : knee;
    paw.name = front ? 'Fore pad' : 'Hind pad';
    const toeLengths=front?[.013,.018,.022,.021,.016]:[.015,.021,.03,.038,.019];
    const base=front?.005:.006;
    for(let digit=0;digit<5;digit++){
      const a=-.67+digit*.38, x=s*sin(a)*toeLengths[digit], z=base-cos(a)*toeLengths[digit];
      if (D>.65) tube(paw,grey,[[0,.004,base],[x,.001,z]],.0017);
      else {
        const shift=front?-.011:.002;
        tube(knee,grey,[[s*.01,-.026,base+shift],[x+s*.01,-.029,z+shift]],.0017);
      }
      if(D>.65) part(paw,claw([[x,.001,z],[x,.001,z-.003],[x,-.001,z-.005]],.0013),()=>dark);
    }
    legs.push({ hip, knee, paw, front, side: s });
  }
  // ---- tail: long and flattened side to side, banded, with the crest running down it; a chain of joints so it can
  // sweep from side to side when swimming
  const tail = []; let p = group(body, 0, 0.002, 0.08); const N = 9;
  for (let i = 0; i < N; i++) {
    const j = i ? group(p, 0, 0, 0.042) : p, t = i / (N - 1), r = 0.022 * (1 - t * 0.85);
    if (D<=.65) oval(j, (x, y, z) => mix(mix(grey, dark, Math.sin((z + i * 0.042) * 75) > 0.55 ? 0.75 : 0.1), pale, (-y - r * 0.5) * 60), 0, 0, 0.021, r * 0.7, r, 0.034, undefined, 0.7);   // fine dark bands
    if (D<=.65 && i < 6) spine(j, 0, r * 0.9, 0.02, 0.008 - i * 0.001);
    tail.push(j); p = j;
  }
  if(D>.65) {
    const tailSkin=contour([[-.019,0,.019,.022],[.04,0,.015,.021],[.11,0,.011,.018],
      [.19,0,.008,.013],[.28,0,.004,.008],[.35,0,.002,.004],[.38,0,.0004,.0005]],4,10);
    // Bind the dorsal ridge to the same weights as the tail. Independent
    // cones cost six draws and left the surface on a tight swimming turn.
    const xyz=Array.from(tailSkin.attributes.position.array);
    const indices=Array.from(tailSkin.index.array);
    tailSkin.dispose();
    for(let i=0;i<6;i++){
      const h=.008-i*.001;
      const y=.022*(1-.85*i/(N-1));
      const spike=new T.ConeGeometry(.004,h,4);
      spike.translate(0,y+.5*h-.002,.02+i*.042);
      const offset=xyz.length/3;
      xyz.push(...spike.attributes.position.array);
      for(const k of spike.index.array) indices.push(k+offset);
      spike.dispose();
    }
    const brush=new T.BufferGeometry();
    brush.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    brush.setIndex(indices);
    brush.computeVertexNormals();
    bindChain(brush,tail,material,2,.042,(x,y,z)=>mix(grey,dark,sin(z*75)>.5?.84:.09));
  }
  for (const [, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [n, v] of [['position', b.p], ['normal', b.n], ['color', b.c]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
    g.setIndex(b.ix); const m = new T.Mesh(g, b.mat); m.castShadow = true; b.parent.add(m);
  }
  batches.clear();
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  let ph = 0, up = 0, vert = 0, bob = 0, swimK = 0, flat = 0;
  /* s: { dt, time, mode: 'ground' | 'perch' | 'climb' | 'swim', walk (m/s), climbV, submerged, bask (0..1), call (head bob
          and arm wave), feed, look, first } */
  const plant=stance(body,legs,true);
  function pose(s) {
    const dt = Math.min(0.1, s.dt), mode = s.mode, v = s.walk || 0, k = 1 - Math.exp(-8 * dt);
    const run = mode === 'ground' && v > 2.2;                             // fast: up on the hind legs
    ph += dt * (mode === 'swim' ? 5 + v * 4 : mode === 'climb' ? Math.abs(s.climbV || 0) * 14 : v * (run ? 8.5 : 25));
    up += ((run ? 1 : 0) - up) * k; vert += ((mode === 'climb' ? 1 : 0) - vert) * k; swimK += ((mode === 'swim' ? 1 : 0) - swimK) * k; flat += ((s.bask ? 1 : 0) - flat) * k;
    bob = s.call > 0 ? Math.abs(sin(s.time * 9)) * Math.min(1, s.call) : bob * (1 - k);
    // body: pitched up when sprinting on two legs; vertical on a trunk; pressed flat and low while basking
    body.rotation.x = vert * pi / 2 + up * 0.55; body.position.set(0, 0.038 - flat * 0.01 + up * 0.04 - swimK * 0.02 + vert * 0.04, -vert * .010);
    body.rotation.z = mode === 'ground' || mode === 'swim' ? sin(ph) * 0.06 * Math.min(1, v + swimK) : 0;
    body.rotation.y = mode === 'ground' && !run ? sin(ph) * 0.12 * Math.min(1, v) : 0;   // the sideways body wave of a walking lizard
    for (const L of legs) {
      const off = (L.front ? 0 : pi) + (L.side > 0 ? pi : 0);
      let a = 0, b = 0;
      if (mode === 'swim') { a = L.front ? -0.2 : 0.9; b = 0; }                // legs folded back; the tail does the work
      else if (run && L.front) { a = -0.9; b = 0.4; }                         // forelegs tucked on a two-legged sprint
      else if (v > 0.05 || Math.abs(s.climbV || 0) > 0.05) { a = sin(ph + off) * 0.5; b = Math.max(0, cos(ph + off)) * 0.6; }
      if (L.front && s.call > 0 && L.side > 0) { a = -0.4 - 0.5 * Math.abs(sin(s.time * 5)); b = 0.3; }   // arm-wave
      L.hip.rotation.set(0, a * L.side * -0.6, (flat * 0.25 + b * 0.4) * L.side); L.knee.rotation.set(a * 0.4, 0, 0);
    }
    // tail: sweeps when swimming, drags gently when walking, hangs when climbing
    for (let i = 0; i < tail.length; i++) {
      const t = i / (tail.length - 1);
      tail[i].rotation.y = swimK * sin(ph - i * 0.7) * 0.28 * (0.4 + t) + (mode === 'ground' ? sin(ph - i * 0.5) * 0.08 * Math.min(1, v) : 0);
      tail[i].rotation.x = i === 0 ? -up * 0.5 + vert * -0.3 + 0.022 : (mode === 'perch' ? 0.12 : 0.009) * (1 + t);
    }
    neck.rotation.x = -bob * 0.35 - up * 0.4 + vert * 0.11 + (s.feed ? sin(s.time * 12) * 0.15 + 0.25 : 0); neck.rotation.y = (s.look || 0) * 0.6;
    const f=scan(s);
    eyes.scale.y=f.open;
    neck.rotation.y+=.63*f.yaw;
    // The snout stays above the shoulder even in a low bask.
    neck.rotation.x += flat * .46;
    head.rotation.x = -.19 * flat - .22 * f.resting;
    neck.rotation.x += .34*f.stretch-.26*f.resting;
    body.position.y -= .005*f.resting;
    body.scale.x = 1+.035*f.stretch;
    body.scale.y=1+.025*f.breath;
    jaw.rotation.x = -(s.feed || 0) * (.036 + .144 * Math.max(0, sin(s.time * 12)));
    if (D>.65) plant(s);
    head.visible = !s.first;
  }
  pose({ dt: 0.016, time: 0, mode: 'ground', walk: 0 });
  return { root, pose, tris, eye: 0.07, head, tail };
}

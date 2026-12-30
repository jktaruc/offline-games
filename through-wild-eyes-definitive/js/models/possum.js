import { stance } from '../ronin-wildlife/stance.js?v=efdc41ad6f';
import { attention, contour, claw, guardHairs, bindChain } from '../ronin-wildlife/anatomy.js?v=efdc41ad6f';
import { surfaceDetail } from '../ronin-wildlife/surfaces.js?v=efdc41ad6f';
// Common brushtail possum (Trichosurus vulpecula): original procedural model for Through Wild Eyes, built in the same
// style as the birds (vertex-coloured ellipsoids and tubes, one merged mesh per moving part).
//
// Field marks (Australian Museum; NSW National Parks; Queensland Government; Field of Mars EEC):
//   - silver-grey fur, a pale cream to yellowish belly, a darker band across the snout and a pink nose;
//   - large, pointed ears and big dark eyes (it is nocturnal);
//   - a bushy tail, black towards the end, prehensile, with bare skin on the underside of the tip;
//   - strong claws and grasping hands and feet; head and body 35–55 cm, tail 25–40 cm.
// Local frame: nose points down −Z, +Y up; origin under the feet (on the ground or the branch).
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makePossum(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  if (D > .65) surfaceDetail(material, 'fur', .073);
  const scan = attention();
  const wetMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05 });     // eyes and nose shine
  const C = c => new T.Color(c), mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  const grey = C(0x8d8a86), silver = C(0xa9a6a1), dark = C(0x4a4643), cream = C(0xd9cba6), black = C(0x161514),
    pink = C(0xc98d86), paw = C(0xb59b7a), eyeC = C(0x050505), earIn = C(0xb79a92);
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
  // fur: a little lighter on top, with a soft speckle so the grey doesn't read as plastic
  const speck = (x, y, z) => 0.92 + 0.08 * sin(x * 157 + y * 211) * sin(z * 173 + x * 97);
  function oval(parent, fn, x, y, z, rx, ry, rz, tilt = 0, mat, seg = 1) {
    const g = new T.SphereGeometry(1, Math.max(8, Math.round(20 * D * seg)), Math.max(6, Math.round(14 * D * seg)));
    g.scale(rx, ry, rz); g.rotateX(tilt); g.translate(x, y, z);
    part(parent, g, (i, px, py, pz, ny) => (typeof fn === 'function' ? fn(px, py, pz, ny) : fn).clone().multiplyScalar((0.84 + 0.16 * ny) * (mat ? 1 : speck(px, py, pz))), mat);
  }
  function tube(parent, c, path, r, mat) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new V(...p))), Math.max(3, Math.round(6 * D)), r, Math.max(4, Math.round(7 * D)), false);
    part(parent, g, () => c, mat);
  }
  const root = new T.Group(), body = group(root, 0, 0.12, 0), head = group(body, 0, 0.035, -0.16);
  // ---- body: silver-grey back, cream belly; the haunches are heavier than the shoulders
  const fur = (x, y) => mix(mix(silver, grey, 0.4 + y * 4), cream, (-y - 0.028) * 22);
  const trunk = [
    [-.177,.019,.028,.032],[-.13,.012,.062,.061],[-.084,.011,.07,.071],
    [.005,.019,.077,.083],[.073,.025,.086,.094],[.13,.018,.07,.079],[.167,.016,.021,.025]
  ];
  const mask = [
    [-.102,-.005,.007,.006],[-.09,-.007,.019,.014],[-.066,-.006,.027,.024],
    [-.043,.004,.036,.035],[-.019,.006,.047,.043],[.009,.002,.049,.047],[.055,0,.03,.029]
  ];
  // Dark tear markings converge on either side of a lighter nasal bridge.
  const faceTone = (x,y,z) => {
    const cheek = (y - .012 - .34 * (z + .033)) / .016;
    const mask = Math.exp(-cheek*cheek - ((z+.046)/.044)**2) * Math.min(1, Math.abs(x)*54);
    const bridge = Math.max(0, 1 - Math.abs(x)*63) * Math.max(0, -z*10);
    return mix(mix(grey,cream,bridge+(-y-.006)*30),black,mask);
  };
  part(body, contour(trunk,D),(_,x,y)=>fur(x,y));
  part(head, contour(mask,D,26),(_,x,y,z)=>faceTone(x,y,z));
  if(D>.65){
    guardHairs(part,body,trunk,340,.007,fur);
    guardHairs(part,head,mask,116,.003,faceTone);
  }
  const ears=[], lids=group(head,0,.014,-.033);
  oval(head, pink, 0, -0.003, -0.098, 0.011, 0.009, 0.008, 0, wetMat);
  for (const s of [-1, 1]) {
    oval(lids, eyeC, s*.037, 0, 0, .008, .010, .009, 0, wetMat,.7);
    oval(lids, C(0xd5dedb),s*.044,.003,-.003,.001,.0013,.0013,0,wetMat,.38);
    oval(head,dark,s*.033,.023,-.033,.008,.004,.012,0,undefined,.55);
    oval(head, dark, s*.0052, -.003, -.105,.002,.0017,.0016,0,wetMat,.4);
    if(D>.65) for(let i=0;i<9;i++){
      const y=.015*sin(i*1.78)-.007;
      part(head,claw([[s*.019,y*.38,-.082],[s*.037,y,-.091],[s*(.061+.01*cos(i)),1.6*y,-.098+.014*sin(i)]],.00052,3),()=>i%3?cream:dark);
    }
    const ear = group(head, s * 0.03, 0.035, 0.008); ear.rotation.z = -s * 0.32; ear.rotation.x = -0.12;
    ears.push({ear,s});
    oval(ear, (x, y) => mix(grey, dark, y * 16), 0, 0.024, 0, 0.021, 0.032, 0.008);
    oval(ear, earIn, 0, 0.022, -0.005, 0.013, 0.023, 0.003);
  }
  // ---- legs: short and strong; pale hands and feet with grasping toes
  const legs = [];
  for (const [x, y, z, front] of [[-0.048, -0.02, -0.105, 1], [0.048, -0.02, -0.105, 1], [-0.056, -0.01, 0.095, 0], [0.056, -0.01, 0.095, 0]]) {
    const hip = group(body, x, y, z), knee = group(hip, 0, -0.06, front ? 0.005 : -0.012);
    oval(hip, fur, 0, -0.025, 0, front ? 0.026 : 0.034, 0.045, front ? 0.028 : 0.04);
    tube(knee, grey, [[0, 0.01, 0], [0, -0.02, front ? -0.004 : 0.008], [0, -0.04, front ? -0.012 : 0.012]], front ? 0.014 : 0.016);
    oval(knee, paw, 0, -0.045, front ? -0.02 : -0.002, 0.016, 0.008, front ? 0.022 : 0.032);
    for (const a of [-0.5, -0.17, 0.17, 0.5]) tube(knee, paw, [[0, -0.045, front ? -0.03 : -0.02], [sin(a) * 0.014, -0.05, (front ? -0.03 : -0.02) - cos(a) * 0.016]], 0.0035);
    // Opposing inner digit. The hind hallux has a bare pad.
    const inward=-Math.sign(x), base=front?-.03:-.02;
    tube(knee,paw,[[0,-.045,base],[inward*.017,-.046,base+.009],[inward*.022,-.049,base+.019]],.004);
    if(D>.65) for (const a of [-.5,-.17,.17,.5]){
      const x=sin(a)*.014,z=base-cos(a)*.016;
      part(knee,claw([[x,-.05,z+.002],[x,-.05,z-.004],[x,-.053,z-.007]],.0022),()=>dark);
    }
    legs.push({ hip, knee, front, side: Math.sign(x) });
  }
  // ---- tail: bushy, grey at the base and black towards the end, in a chain of joints so it can curl round a branch;
  // the tip's underside is bare skin
  const tailJ = []; let parent = group(body, 0, 0.02, 0.16); const N = 8;
  for (let i = 0; i < N; i++) {
    const j = i ? group(parent, 0, 0, 0.042) : parent, t = i / (N - 1), r = (0.03 + 0.012 * sin(pi * Math.min(1, t * 1.6))) * (1 - t * 0.35);   // brush widest a third of the way
    if(D<=.65) oval(j, (x, y) => mix(mix(grey, black, t * 1.5 - 0.25), i >= N - 2 ? pink : black, (i >= N - 2 ? (-y - 0.006) * 60 : 0)), 0, 0, 0.022, r, r * 0.95, 0.05, 0, undefined, 0.7);
    tailJ.push(j); parent = j;
  }
  const brush = [[-.03,0,.014,.014],[.01,0,.032,.031],[.084,0,.044,.043],
    [.17,0,.041,.04],[.246,0,.034,.033],[.306,0,.023,.022],[.337,0,.002,.002]];
  if (D>.65) {
    const tailColour=(x,y,z)=>mix(mix(grey,black,z*8-.14),paw,Math.max(0,z-.266)*35*Math.max(0,-y)*75);
    const g=contour(brush,2,14);
    // Layered tufts follow the same bone weights as the skin.
    const pieces=[g];
    guardHairs((_,geo)=>pieces.push(geo),null,brush,360,.006,tailColour);
    const pos=[],ix=[];
    for(const part of pieces){
      const offset=pos.length/3;
      pos.push(...part.attributes.position.array);
      for(const i of part.index.array) ix.push(i+offset);
      part.dispose();
    }
    const skin=new T.BufferGeometry();
    skin.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    skin.setIndex(ix); skin.computeVertexNormals();
    bindChain(skin,tailJ,material,2,.042,tailColour);
  }
  for (const [, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [n, v] of [['position', b.p], ['normal', b.n], ['color', b.c]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
    g.setIndex(b.ix); const m = new T.Mesh(g, b.mat); m.castShadow = true; b.parent.add(m);
  }
  batches.clear();
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  const ownMeshes = g => g.children.filter(o => o.isMesh);
  let ph = 0, sit = 0, rear = 0, curl = 0, vert = 0, leapK = 0, denK = 0;
  /* s: { dt, time, mode: 'ground' | 'branch' | 'climb' | 'leap' | 'den', walk (m/s), climbV (m/s, + up), feed (0..1),
          call (0..1 hiss and rear), look, first } */
  const plant=stance(body,legs,false);
  function pose(s) {
    const dt = Math.min(0.1, s.dt), mode = s.mode, v = s.walk || 0, k = 1 - Math.exp(-8 * dt);
    const run = mode === 'ground' && v > 1.6, moving = Math.abs(v) > 0.05 || Math.abs(s.climbV || 0) > 0.05;
    ph += dt * (mode === 'climb' ? Math.abs(s.climbV || 0) * 9 : run ? v * 6.9 : Math.abs(v) * 16.4);
    sit += ((s.feed && !moving ? 1 : 0) - sit) * k; rear += ((s.call > 0 ? 1 : 0) - rear) * k;
    curl += (((mode === 'branch' && !moving) || mode === 'climb' ? 1 : 0) - curl) * k;
    vert += ((mode === 'climb' ? (s.climbV < -0.05 ? -1 : 1) : 0) - vert) * Math.min(1, k * 1.3);
    leapK += ((mode === 'leap' ? 1 : 0) - leapK) * Math.min(1, k * 2); denK = mode === 'den' ? 1 : 0;
    // body: upright when sitting to eat or rearing to hiss; vertical on a trunk (head up climbing, head down descending)
    const up = Math.max(sit * 0.9, rear * 1.1);
    body.rotation.x = vert * pi / 2 + up * (1 - Math.abs(vert)) - leapK * 0.15;
    body.position.set(0, 0.12 + up * 0.05 + (run ? Math.abs(sin(ph)) * 0.03 : moving ? Math.abs(sin(ph * 2)) * 0.006 : 0) - Math.abs(vert) * 0.06, Math.abs(vert) * 0.1);
    // legs: diagonal walk; bounding (both front, then both hind) when running; reaching when climbing; tucked mid-leap
    for (const L of legs) {
      let a = 0, kn = 0;
      if (mode === 'leap') { a = L.front ? -0.9 : 0.9; kn = 0.2; }
      else if (moving) { const off = run ? (L.front ? 0 : pi) : (L.front ? 0 : pi) + (L.side > 0 ? pi : 0) + (L.front ? 0 : pi / 2); a = sin(ph + off) * (run ? 0.75 : mode === 'climb' ? 0.6 : 0.45); kn = Math.max(0, -cos(ph + off)) * 0.6; }
      if (L.front && up > 0.05) { a = a * (1 - up) - up * 1.3; kn += up * 0.9 + (s.feed ? sin(s.time * 9) * 0.08 : 0); }
      if (!L.front && up > 0.05) a = a * (1 - up) + up * 0.9;
      L.hip.rotation.set(a, 0, mode === 'branch' || mode === 'climb' ? -L.side * 0.12 : 0); L.knee.rotation.x = -kn * (L.front ? -1 : 1);
    }
    // tail: carried out behind, dropping and curling round the branch when still; fluffed up when hissing
    for (let i = 0; i < tailJ.length; i++) {
      const t = i / (tailJ.length - 1);
      tailJ[i].rotation.x = i === 0 ? -0.35 + curl * 0.9 + up * 0.6 + leapK * 0.2 : (curl * 0.55 * t + 0.06 + sin(s.time * 1.3 + i) * 0.03 * (1 - curl)) * (1 + rear * 0.3);
      tailJ[i].rotation.y = i === 0 ? sin(s.time * 0.9) * 0.08 * (1 - curl) : 0; tailJ[i].scale.set(i ? 1 : 1 + rear * .14, i ? 1 : 1 + rear * .14,1);
    }
    // head: looks about; chews when feeding
    head.rotation.set(-up * 0.7 + (s.feed && !moving ? sin(s.time * 11) * 0.05 + 0.2 : 0) + (vert < -0.5 ? 0.4 : 0), (s.look || 0) * 0.7, 0);
    const f=scan(s);
    lids.scale.y=f.open;
    for(const {ear,s:side} of ears) ear.rotation.z=-side*(.32+.19*Math.max(0,f.ear*side)+.11*rear);
    body.scale.y=1+.017*f.breath;
    head.rotation.y+=f.yaw+.61*f.groom;
    head.rotation.x-=f.groom*(.58+.07*sin(s.time*13));
    // in a den only the head shows at the entrance
    head.position.z = denK ? 0.035 : -0.16;
    if (denK) head.rotation.y += pi;
    for (const m of [...ownMeshes(body), ...legs.flatMap(L => [...ownMeshes(L.hip), ...ownMeshes(L.knee)])]) m.visible = !denK;
    for (const m of tailJ.flatMap(ownMeshes)) m.visible = !denK && !s.first;           // the tail would fill an animal-eye view
    if (D>.65) plant(s);
    head.visible = !s.first;
  }
  pose({ dt: 0.016, time: 0, mode: 'ground', walk: 0 });
  return { root, pose, tris, eye: 0.17, head, tail: tailJ };
}

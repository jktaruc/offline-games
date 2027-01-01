import { digits, perchLeg } from '../ronin-wildlife/grip.js?v=a417ee993f';
import { coverts, foldHand, attention, contour, claw } from '../ronin-wildlife/anatomy.js?v=a417ee993f';
import { surfaceDetail } from '../ronin-wildlife/surfaces.js?v=a417ee993f';
// Laughing kookaburra (Dacelo novaeguineae): original procedural model for Through Wild Eyes, in the same style as
// the other birds (vertex-coloured ellipsoids and feather ribbons, one merged mesh per moving part).
//
// Field marks (Australian Museum; Booderee National Park; Museums Victoria):
//   - off-white head and underparts, faintly barred with dark brown;
//   - brown back and wings, with pale blue spots on the wing coverts (and a pale blue rump);
//   - a conspicuous dark brown stripe through the eye, and a darker brown crown;
//   - a big head and a long, deep, blade-like bill: dark above, pale below;
//   - a barred rufous-and-black tail with pale tips; white patches at the base of the flight feathers;
//   - short legs. Bill to tail up to about 45 cm.
// It perches upright with its tail hanging down. To laugh it throws its head back, opens its bill and cocks its
// tail; to hunt it leans forward, watches the ground and drops on to its prey with its wings swept back.
// Local frame: bill points down −Z, +Y up; origin at the feet on a branch or the ground, the body centre in flight.
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makeKookaburra(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8, metalness: 0 });
  if (D > .65) surfaceDetail(material, 'feather', .059);
  const scan = attention();
  const billMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.4, metalness: 0.05 });
  const C = c => new T.Color(c), mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  const cream = C(0xf1ece0), buff = C(0xe2d7c2), bar = C(0x8a6c52), brown = C(0x5c4130), dark = C(0x3a2a1f), cap = C(0x6a5038), stripe = C(0x33241a);
  const blue = C(0x7298af), blueD = C(0x4a6876), rufous = C(0xa65a2c), tailBar = C(0x2a1d16), billTop = C(0x1d1a18), billLow = C(0xd9ccb1), legC = C(0x878774), white = C(0xf4f1ea);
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
  function oval(parent, fn, x, y, z, rx, ry, rz, tilt = 0, mat) {
    const g = new T.SphereGeometry(1, Math.max(10, Math.round(18 * D)), Math.max(8, Math.round(13 * D)));
    g.scale(rx, ry, rz); g.rotateX(tilt); g.translate(x, y, z);
    part(parent, g, (i, px, py, pz, ny) => (typeof fn === 'function' ? fn(px, py, pz, ny) : fn).clone().multiplyScalar(0.84 + 0.16 * ny), mat);
  }
  function surface(parent, rows, cols, point, mat) {
    const p = [], idx = [], cs = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [v, c] = point(j / rows, i / cols); const n = p.length / 3; p.push(v.x, v.y, v.z); cs.push(c); if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    part(parent, g, i => cs[i], mat);
  }
  // a feather: a tapered ribbon from `from` to `to`, `span` gives its flat direction; colour(t, edge) along it
  function feather(parent, from, to, span, w, curve, colour, rows = 7) {
    const a = new V(...from), b = new V(...to), d = new V(...span).normalize(), bend = new V(...curve);
    const dir = b.clone().sub(a).normalize(), norm = new V().crossVectors(dir, d).normalize(); if (norm.y < 0) norm.negate();
    surface(parent, Math.max(3, Math.round(rows * D)), D < 0.7 ? 2 : 3, (t, u) => {
      const edge = u * 2 - 1, width = Math.pow(0.001 + sin(pi * Math.min(1, t * 0.9 + 0.1)), 0.45) * w * (0.8 + 0.3 * t);
      const v = a.clone().lerp(b, t).addScaledVector(bend, sin(pi * t)).addScaledVector(d, edge * width).addScaledVector(norm, (1 - Math.abs(edge)) * width * 0.2);
      return [v, colour(t, edge)];
    });
  }
  function tube(parent, c, path, r, mat) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new V(...p))), Math.max(3, Math.round(6 * D)), r, Math.max(4, Math.round(6 * D)), false);
    part(parent, g, () => c, mat);
  }
  const root = new T.Group(), body = group(root), tail = group(body, 0, 0.012, 0.1);
  // the neck levels the head whatever the body's tilt; the head turns and pitches inside it; the jaw opens
  const neck = group(body, 0, 0.045, -0.085), head = group(neck, 0, 0.03, -0.012), jaw = group(head, 0, -0.012, -0.038), beak = group(head, 0, -0.012, -0.118);
  const folded = group(body), legs = group(root), wings = [], legGroups = [];
  // ---- body: brown back, off-white belly faintly barred; a pale blue rump patch
  const belly = (x, y, z) => { const b = 0.5 + 0.5 * sin(z * 190 + y * 40); return y > 0.02 ? mix(brown, dark, 0.2 + 0.2 * sin(x * 80)) : mix(cream, bar, 0.12 * b * Math.min(1, -y * 18 + 0.4)); };
  const breast=[[-.12,.011,.011,.019],[-.099,.008,.045,.048],[-.062,.001,.062,.064],
    [-.009,-.006,.063,.066],[.044,0,.057,.062],[.089,.012,.042,.044],[.126,.015,.015,.017]];
  part(body,contour(breast,D,28),(_,x,y,z)=>y>.02?belly(x,y,z):mix(cream,bar,.05+.08*sin(163*z+23*y)));
  oval(body, (x, y, z) => mix(mix(blue, brown, 0.35), blueD, 0.3 + 0.3 * sin(x * 120)), 0, 0.048, 0.088, 0.022, 0.011, 0.022);   // rump (mostly hidden by the wings)
  // ---- head: big and pale, a dark brown crown, a dark stripe through the eye; a short thick neck
  const throat=contour([[-.051,0,.015,.018],[-.029,0,.044,.044],
    [-.002,.001,.048,.048],[.025,.003,.044,.043],[.045,0,.023,.023]],D,18);
  throat.rotateX(-pi/2);
  part(neck,throat,(_,x,y,z)=>mix(cream,buff,.24+z*6));
  // Narrow nape streaks break up the crown behind the dark eye stripe.
  if(D>.65) for(let i=-8;i<=8;i++){
    const x=.0042*i, z=Math.sqrt(.0022-x*x);
    feather(neck,[x,.028,z-.007],[x*1.22,-.026,z+.005],[1,0,-i*.095],
      .0039,[0,.003,.007],t=>mix(buff,i%3?cream:bar,.81*t));
  }
  const headTone = (x, y, z) => { const crown = y > 0.022 + 0.01 * Math.abs(x) * 20 ? 1 : 0; const st = Math.abs(y - .008 + z * .20 + .002*sin(z * 285 + x*72)) < .011 + .002*sin(160*z) && Math.abs(x) > 0.02 && z > -0.045 ? 1 : 0;
    return st ? stripe : crown ? mix(cap, dark, 0.25 + 0.25 * sin(z * 300)) : mix(cream, buff, 0.25 + 0.2 * sin(z * 260 + y * 90)); };
  const skull=[[-.055,0,.017,.016],[-.04,.003,.037,.035],[-.016,.005,.046,.043],
    [.01,.004,.047,.045],[.036,.001,.04,.036],[.056,-.005,.021,.023]];
  part(head,contour(skull,D,30),(_,x,y,z)=>headTone(x,y,z));
  const lids=group(head,0,.011,-.013);
  for (const s of [-1, 1]) {
    oval(lids,C(0x532f1b),s*.044,0,0,.006,.0083,.0085,0,billMat);
    oval(lids,C(0x140f0b),s*.048,0,0,.003,.0062,.0062,0,billMat);
    oval(lids,white,s*.050,.002,-.003,.0012,.0013,.0013,0,billMat);
    if(D>.65) for(let i=0;i<7;i++)
      feather(head,[s*.009,.042,-.019+i*.004],[s*(.016+.003*i),.039-i*.0013,.046-i*.003],
        [1,-.45*s,0],.005,[0,.012,0],t=>mix(cap,dark,t*.42));
  }
  // ---- the bill: long, deep and straight, a slight hook at the tip; dark upper half, pale lower half (the jaw opens)
  const bill = (par, top, len, w0, d0, col, hook) => surface(par, Math.max(8, Math.round(14 * D)), Math.max(6, Math.round(10 * D)), (t, u) => {
    const a = (top ? 0 : pi) + u * pi, w = w0 * (1 - 0.82 * t) + 0.0015, dpt = d0 * (1 - 0.75 * t) + 0.0015, z = -t * len, y = top ? -hook * t * t * t : 0;
    return [new V(w * cos(a), y + dpt * sin(a), z), mix(col, col.clone().multiplyScalar(0.85), 0.5 + 0.5 * sin(a))];
  }, billMat);
  bill(group(head, 0, -0.01, -0.038), true, 0.094, 0.017, 0.016, billTop, 0.008);
  bill(jaw, false, 0.088, 0.015, 0.012, billLow, 0);
  // ---- tail: long, barred rufous and black, pale tips; fans out in flight
  const tailCol = (t, e) => t > 0.9 ? white : mix(rufous, tailBar, sin(t * pi * 9) > 0.45 ? 0.85 : 0.05);
  const tailFeathers = group(tail);
  for (let i = -4; i <= 4; i++) { const k = Math.abs(i) / 4; feather(tailFeathers, [i * 0.006, 0, 0], [i * 0.011, -0.006 - k * 0.006, 0.16 - k * 0.02], [1, 0, 0], 0.013, [0, 0.004, 0], tailCol, D > .65 ? 23 : 7); }
  // ---- wings: brown, blue spots on the coverts, dark flight feathers with a white patch at the base of the primaries
  const coverts = (x, y, z) => mix(brown, (sin(x * 260) + sin(z * 300)) > 1.0 ? blue : brown, 0.85);
  for (const s of [-1, 1]) {
    const arm = group(body, s * 0.055, 0.03, -0.03), wrist = group(arm, 0.14, 0.004, -0.008);
    arm.scale.x = s; wings.push({ arm, wrist, s });
    oval(arm, coverts, 0.07, 0, 0, 0.08, 0.016, 0.045);
    oval(wrist, (x, y, z) => mix(brown, blueD, 0.35), 0.04, 0, -0.004, 0.06, 0.013, 0.034);
    for (let j = 0; j < 10; j++) { const f = j / 9; feather(arm, [f * 0.13, 0, -0.02], [0.012 + f * 0.15, -0.014, 0.13 - 0.03 * f], [1, 0, -0.08], 0.022, [0, 0.006, 0], t => mix(dark, brown, 0.35 + 0.3 * t)); }
    for (let j = 0; j < 9; j++) { const f = j / 8; feather(wrist, [0.004 + 0.06 * f, -0.002, -0.012], [0.03 + 0.2 * Math.pow(f, 0.8), -0.03 + 0.04 * f, 0.12 - 0.16 * f * f], [0.85 - f, 0, -0.15 - f], 0.022, [0.014, 0.006, -0.004],
      t => t < 0.32 ? white : mix(dark, C(0x241911), 0.4 * t)); }                                       // white base, dark tips
    for (let j = 0; j < 12; j++) { const f = j / 11, p = f < 0.6 ? arm : wrist, dx = f * 0.22 - (p === arm ? 0 : 0.14); feather(p, [dx, 0.01, -0.03], [dx + 0.025 + 0.02 * f, 0.01, 0.08 - 0.04 * f], [1, 0, -0.15], 0.016, [0, 0.008, 0], t => mix(brown, blue, f > 0.25 && f < 0.7 && t < 0.6 ? 0.5 : 0.08)); }   // mottled blue on the shoulder
    // folded wing along the flank: brown with blue-spotted shoulders, dark primary tips over the tail base
    oval(folded, (x, y, z) => z < 0.0 && (sin(y * 297 + z * 117) * cos(x * 310 - z * 221) > 0.67) ? blue : mix(brown, dark, 0.15 + 0.2 * sin(z * 90)), s * 0.058, 0.024, 0.024, 0.02, 0.043, 0.1, -0.08);
    if(D>.65) for(let row=0;row<3;row++)for(let j=0;j<6;j++){
      const y=.002+j*.009, z=.024*row-.047+.005*sin(j*4+row);
      feather(folded,[s*.065,y,z],[s*(.076-.002*row),y+.006,z+.058],[0,1,-.1],
        .007,[s*.006,.002,0],t=>mix(brown,(row+j)%3!==1 && row<2 ? blue:bar,t**3));
    }
    for (let j = 0; j < 5; j++) { const f = j / 4; feather(folded, [s * 0.064, -0.012 + f * 0.045, 0.03], [s * (0.05 - 0.012 * f), 0.004 + 0.03 * f, 0.155 - 0.015 * f], [0, 1, 0.15], 0.012, [s * 0.008, 0, 0], t => t > 0.7 ? C(0x241911) : mix(dark, brown, 0.4)); }
    // legs: short and grey-olive; three toes forward, one back
    const leg = group(legs, s * 0.024, 0, 0.0); legGroups.push(leg);
    const knee = group(leg, 0, 0.032, 0);
    tube(leg, legC, [[0, 0.034, 0.0], [0, 0.016, -0.002], [0, 0.003, 0]], 0.0045);
    oval(knee, (x, y) => mix(cream, buff, 0.4), 0, 0.02, 0.004, 0.016, 0.022, 0.02);
    // Join the spread digits at the plantar pad. The leg no longer ends
    // in an open tube when it flexes above a wrapped foot.
    if (D>.65) {
      const pad=new T.SphereGeometry(1,10,6);
      pad.scale(.005,.0035,.005).translate(0,.003,0);
      part(leg,pad,()=>legC);
    }
    const firstToe = batches.get(leg.uuid + material.uuid).p.length / 3;
    for (const a of [-0.4, 0, 0.4]) tube(leg, legC, [[0, 0.004, 0], [sin(a) * 0.014, 0.002, -cos(a) * 0.014], [sin(a) * 0.026, 0.0, -cos(a) * 0.026]], 0.0026);
    tube(leg, legC, [[0, 0.004, 0], [0, 0.002, 0.016]], 0.0024);
    const reach=.026;
    for(const a of [-.45,0,.45]){
      const x=sin(a)*reach,z=-cos(a)*reach;
      part(leg,claw([[x,.002,z+.003],[x,.002,z-.002],[x,-.002,z-.005]],.0019),()=>legC);
    }
    leg.userData = { knee, firstToe, restX:leg.position.x };
  }
  for (const [, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [n, v] of [['position', b.p], ['normal', b.n], ['color', b.c]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
    g.setIndex(b.ix); const m = new T.Mesh(g, b.mat); m.castShadow = true; b.parent.add(m);
  }
  batches.clear();
  if (D > .65) for (const leg of legGroups) {
    const mesh=leg.children.find(o=>o.isMesh);
    leg.userData.bend=digits(mesh,leg.userData.firstToe,'kookaburra');
  }
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  let fold = 1, power = 0, beat = 0, walkPh = 0, laugh = 0, watch = 0, dive = 0, bashK = 0, bashPh = 0, flick = 0;
  /* s: { dt, time, mode: 'perch' | 'ground' | 'fly' | 'dive', flapping, flare (landing; in a dive: the strike), roll, pitch, first,
          walk (m/s, hops), call (> 0: laughing), watch (0..1: leaning forward to watch the ground), bash (true while bashing prey
          on the branch), feed (0..1 gulping), look (head turn) } */
  function pose(s) {
    const dt = s.dt, time = s.time, mode = s.mode, flare = s.flare || 0, roll = s.roll || 0, pitch = s.pitch || 0;
    root.visible = !s.first;
    const rest = mode === 'perch' || mode === 'ground' ? 1 : mode === 'dive' ? 0.55 : 0;
    fold += Math.sign(rest - fold) * Math.min(Math.abs(rest - fold), dt * 4.2);
    power += ((s.flapping ? 1 : 0) - power) * (1 - Math.exp(-dt * 8));
    beat += dt * (25 + 6 * power);                                      // quick, shallow wingbeats between short glides
    const stroke = sin(beat) * power;
    laugh += (((s.call || 0) > 0.05 && mode !== 'fly' && mode !== 'dive' ? 1 : 0) - laugh) * (1 - Math.exp(-dt * 6));
    // A quick acquisition followed by a steady downward gaze.
    const aim = mode === 'perch' ? (s.watch || 0) : 0;
    watch += (aim - watch) * (1 - Math.exp(-dt * (aim > watch ? 8 : 4)));
    dive += ((mode === 'dive' ? 1 : 0) - dive) * (1 - Math.exp(-dt * 10));
    bashK += ((s.bash ? 1 : 0) - bashK) * (1 - Math.exp(-dt * 10)); if (s.bash) bashPh += dt * 7;
    walkPh += dt * (s.walk || 0) * 10;
    const step = mode === 'ground' && (s.walk || 0) > 0.02 ? 1 : 0, hop = Math.abs(sin(walkPh)) * step;   // kookaburras hop with both feet
    if ((flick -= dt) < -4 - (time * 7.3 % 3)) flick = 0.35;                // an occasional flick of the tail
    const chop = laugh * (0.5 + 0.5 * sin(time * 17)), gulp = (s.feed || 0) * Math.max(0, sin(time * 12));
    let tilt;
    if (mode === 'fly' || mode === 'dive') {
      body.position.set(0, 0, 0); tilt = pitch + 0.45 * flare * (1 - dive);
      body.rotation.set(tilt, 0, roll);
      neck.rotation.set(-tilt * (0.6 - 0.45 * dive), 0, 0);                   // head kept towards the line of flight; in a dive the bill points at the prey
      head.rotation.set(0.05 + 0.25 * dive, 0, 0, 'YXZ');
    } else {
      tilt = (mode === 'perch' ? 0.82 : 0.42) - 0.3 * watch + 0.25 * laugh - 0.12 * bashK;
      body.position.set(0, (mode === 'perch' ? 0.098 : 0.09) + hop * 0.04, 0.004);
      body.rotation.set(tilt, 0, roll * 0.3 + sin(bashPh) * 0.12 * bashK);
      neck.rotation.set(-tilt, 0, 0);                                         // keep the head level
      const look = (s.look || 0) + 0.35 * sin(time * 0.7) * (1 - watch) * (1 - step) * (1 - laugh) * (1 - bashK);
      // watching: head down towards the ground; laughing: head thrown back; bashing: swing to the side and whack down
      head.rotation.set(-0.55 * watch + 0.75 * laugh + 0.08 * hop - bashK * (0.25 + 0.55 * Math.max(0, sin(bashPh))) + 0.2 * gulp, look * (1 - bashK) + bashK * 0.9 * cos(bashPh * 0.5), 0, 'YXZ');
    }
    // The bill points along -Z. Positive pitch would cross the upper mandible.
    jaw.rotation.x = -0.42 * chop - 0.17 * gulp;
    tail.rotation.x = mode === 'fly' ? -0.1 - 0.35 * flare + 0.04 * stroke : mode === 'dive' ? -0.05 : 0.28 - 0.95 * laugh * (0.85 + 0.15 * sin(time * 9)) - 0.5 * Math.max(0, flick) + 0.24 * watch;
    tailFeathers.scale.x = mode === 'fly' ? 1 + 0.6 * flare + 0.2 * (1 - power) : 1;
    // legs: hopping on the ground, gripping a branch, tucked in flight, thrown forward to strike or land
    legs.visible = true;
    if (mode === 'fly' || mode === 'dive') {
      const reach = mode === 'dive' ? flare : flare;
      legs.position.set(0, -0.05 + 0.03 * (1 - reach), 0.02 - 0.06 * reach); legs.rotation.set((-1.3 * (1 - reach) + 0.6 * reach), 0, 0);
      legGroups.forEach(g => { g.rotation.x = 0; g.position.z=0; g.position.y = 0; g.userData.knee.rotation.x = 0; });
    } else if (mode==='perch' && s.contact && D>.65) {
      legs.position.set(0,0,0);
      legs.rotation.set(0,s.contact.heading||0,0);
      for (const leg of legGroups) perchLeg(leg,'kookaburra',s.contact,dt,s.step);
    } else {
      legs.position.set(0, 0, 0); legs.rotation.set(0, 0, mode==='perch' ? s.contact?.slope||0 : 0);
      legGroups.forEach(g => { g.position.z=0; g.rotation.x = -0.4 * hop; g.position.y=(s.contact?.bark?.(g.position.x)||0)+hop*.03+(s.contact?.height?.(g.position.x,0)||0); g.userData.knee.rotation.x = mode === 'perch' ? 0.5 : 0.2 * hop; });
    }
    if (mode!=='perch'||!s.contact) for(const leg of legGroups){leg.position.x=leg.userData.restX;leg.userData.bend?.(null,null,0,dt);}
    const f=scan(s);
    lids.scale.y=f.open;
    body.scale.y=1+.017*f.breath;
    head.rotation.z += f.yaw*.42*(1-watch) - .13*watch;
    head.rotation.y+=f.groom*1.37;
    head.rotation.x-=.48*f.groom;
    if(mode==='perch') legs.rotation.y=s.contact?.heading||0;
    const spread = Math.max(1 - Math.pow(fold, 1.6), .49 * f.stretch);
    coverts(folded,spread,f.groom*sin(16*time));
    tailFeathers.scale.x += .35 * f.stretch;
    head.rotation.x -= .38 * f.resting;
    neck.rotation.x += .24*f.stretch;
    head.rotation.y += .83 * f.resting;
    for (const { s: sd, arm, wrist } of wings) {
      arm.rotation.order = 'YZX';
      // mirrored left wing: negate z and y rotations so both wings beat together (see the cockatoo model)
      arm.rotation.z = sd * (0.08 + .58*f.stretch + stroke * 0.75 + 0.15 * flare * (1 - dive) - 0.25 * dive);
      arm.rotation.y = sd * (-(1-spread) * 1.2 - 0.06 * power - 0.35 * dive);   // swept back in a dive
      wrist.rotation.z = -0.05 + 0.45 * power * sin(beat - 0.9) + 0.1 * flare - 0.2 * dive;
      wrist.rotation.y = -0.05 - 0.14 * power * (1 - cos(beat)) - 0.4 * dive;
      foldHand(arm,wrist,spread,sd,D>.65 ? .14+.64*power*sin(beat-1.24)-.33*dive : undefined, (s.wind||0)*.18*cos(5*time+sd));
    }
    return stroke;
  }
  return { root, pose, tris, eye: 0.2, wings, head, beak };
}

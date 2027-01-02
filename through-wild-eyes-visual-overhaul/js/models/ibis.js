import { digits, perchLeg } from '../ronin-wildlife/grip.js?v=92422ff06f';
import { stride } from '../ronin-wildlife/contact.js?v=92422ff06f';
import { coverts, foldHand, attention, contour, claw, bindChain } from '../ronin-wildlife/anatomy.js?v=92422ff06f';
import { surfaceDetail } from '../ronin-wildlife/surfaces.js?v=92422ff06f';
// Australian white ibis (Threskiornis molucca): original procedural model for Through Wild Eyes, in the same style as
// the cockatoo and duck (vertex-coloured ellipsoids and feather ribbons, one merged mesh per moving part).
//
// Field marks (Australian Museum; Museums Victoria; Field of Mars EEC):
//   - almost entirely white body plumage;
//   - bare black head and neck, no feathers;
//   - long, black, down-curved bill;
//   - black-tipped flight feathers and lacy black plumes draped over the rump;
//   - a bare skin patch under each wing (scarlet in the breeding season);
//   - long dark legs. Bill to tail up to about 76 cm.
// In flight the neck is stretched straight out and the legs trail behind the tail.
// Local frame: bill points down −Z, +Y up; origin at the feet on the ground or a branch, the body centre in flight.
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makeIbis(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78, metalness: 0 });
  if (D > .65) surfaceDetail(material, 'feather', .082);
  const scan = attention();
  const skinMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.45, metalness: 0.05 });   // bare skin has a slight sheen
  const C = c => new T.Color(c), mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  const white = C(0xf4f2ec), cream = C(0xe6e0d2), grime = C(0xcdc4b2), black = C(0x141414), skin = C(0x1d1c1b), red = C(0xb8323a), legC = C(0x2a2a2a);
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
    const g = new T.SphereGeometry(1, Math.max(10, Math.round(24 * D)), Math.max(8, Math.round(16 * D)));
    g.scale(rx, ry, rz); g.rotateX(tilt); g.translate(x, y, z);
    part(parent, g, (i, px, py, pz, ny) => (typeof fn === 'function' ? fn(px, py, pz, ny) : fn).clone().multiplyScalar(0.86 + 0.14 * ny), mat);
  }
  function surface(parent, rows, cols, point, mat) {
    const p = [], idx = [], cs = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [v, c] = point(j / rows, i / cols); const n = p.length / 3; p.push(v.x, v.y, v.z); cs.push(c); if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    part(parent, g, i => cs[i], mat);
  }
  function plume(parent, from, to, span, w, curve, tip, base, tipFrom = 0.8) {
    const a = new V(...from), b = new V(...to), d = new V(...span).normalize(), bend = new V(...curve);
    const dir = b.clone().sub(a).normalize(), norm = new V().crossVectors(dir, d).normalize(); if (norm.y < 0) norm.negate();
    surface(parent, Math.max(3, Math.round(8 * D)), D < 0.7 ? 2 : 4, (t, u) => {
      const edge = u * 2 - 1, width = Math.pow(0.001 + sin(pi * t), 0.45) * w * (0.75 + 0.35 * t);
      const v = a.clone().lerp(b, t).addScaledVector(bend, sin(pi * t)).addScaledVector(d, edge * width).addScaledVector(norm, (1 - Math.abs(edge)) * width * 0.2);
      return [v, t > tipFrom ? tip : mix(base, white, 0.3 + 0.5 * t)];
    });
  }
  function tube(parent, c, path, r, mat) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new V(...p))), Math.max(3, Math.round(8 * D)), r, Math.max(4, Math.round(7 * D)), false);
    part(parent, g, () => c, mat);
  }
  const root = new T.Group(), body = group(root), tail = group(body, 0, 0.01, 0.17);
  // neck in three joints so it can stand in an S, stretch out in flight or reach down to probe
  const neck1 = group(body, 0, 0.05, -0.13), neck2 = group(neck1, 0, 0.1, 0), head = group(neck2, 0, 0.1, 0);
  const folded = group(body), legs = group(root), wings = [], legGroups = [];
  // ---- body: white, a little stained underneath (city birds often are)
  const breast = [[-.192,.036,.007,.009],[-.16,.023,.054,.057],[-.114,.008,.08,.084],
    [-.05,0,.091,.095],[.03,-.002,.083,.088],[.124,.004,.059,.058],[.192,.01,.017,.018]];
  part(body, contour(breast,D,30),(_,x,y,z)=>mix(white,grime,Math.max(0,-y*5+z*.33)));
  // ---- neck: bare black skin, faint creases
  const crease = (x, y) => mix(skin, C(0x2c2a28), 0.5 + 0.5 * sin(y * 260));
  if (D>.65){
    const column=contour([[-.018,0,.035,.035],[.02,0,.032,.033],[.072,0,.026,.027],
      [.121,0,.022,.023],[.166,0,.02,.021],[.204,0,.022,.023]],2.3,12);
    column.rotateX(-pi/2);
    bindChain(column,[neck1,neck2,head],skinMat,1,.1,(x,y,z)=>
      mix(crease(x,y),cream,(.042-y+.006*sin(x*580+z*140))*75));
  } else {
    oval(neck1, crease, 0,.05,0,.03,.078,.032,0,skinMat);
    oval(neck2, crease, 0,.05,0,.024,.075,.026,0,skinMat);
  }
  oval(neck1, (x, y) => mix(white, cream, 0.2), 0, 0.0, 0.004, 0.044, 0.03, 0.045);              // white feathered base of the neck
  // Uneven collar of short white vanes over the bare neck.
  if (D>.65) for(let i=0;i<25;i++){
    const a=i*2.39996, x=cos(a), z=sin(a);
    plume(neck1,[.032*x,-.012,.032*z],[.028*x,.04+.009*sin(4*i),.029*z],
      [z,0,-x],.009,[.014*x,0,.014*z],white,cream,.3);
  }
  // ---- head: small, bare and black; dark eye; long down-curved black bill
  part(head,contour([[-.045,.018,.01,.012],[-.026,.022,.024,.025],[-.006,.021,.028,.028],
    [.016,.015,.024,.023],[.026,.012,.012,.012]],D),()=>skin,skinMat);
  const lids=group(head,0,.026,-.016);
  for (const s of [-1,1]){
    oval(lids,C(0x733f2b),.026*s,0,0,.0048,.006,.006,0,skinMat);
    oval(lids,C(0x0e0a08),.029*s,0,0,.0024,.004,.004,0,skinMat);
    oval(lids,C(0xe8dbbf),.031*s,.0018,-.001,.0008,.0008,.0008,0,skinMat);
    tube(head,C(0x322c29),[[s*.008,.013,-.037],[s*.008,.001,-.1],[s*.004,-.027,-.158]],.0008,skinMat);
  }
  surface(head, Math.max(8, Math.round(16 * D)), Math.max(6, Math.round(10 * D)), (t, u) => {
    // the bill curves down along its length and tapers to a fine tip
    const a = u * 2 * pi, r = 0.011 * (1 - 0.85 * t) + 0.0012, z = -0.03 - 0.15 * Math.sin(t * pi * 0.45) / Math.sin(pi * 0.45), y = 0.016 - 0.07 * t * t;
    return [new V(r * cos(a) * 0.85, y + r * sin(a), z), mix(black, C(0x2b2b2b), 0.4 + 0.3 * sin(a))];
  }, skinMat);
  // ---- tail and the black plumes draped over the rump
  for (let i = -4; i <= 4; i++) { const k = Math.abs(i) / 4; plume(tail, [i * 0.008, 0, 0], [i * 0.016, -0.01 - k * 0.012, 0.11 - k * 0.025], [1, 0, 0], 0.02, [0, 0.006, 0], white, cream, 2); }
  for (let i = -3; i <= 3; i++) plume(folded, [i * 0.013, 0.05, 0.09], [i * 0.024, -0.005, 0.27], [1, 0, 0], 0.022, [0, 0.02, 0], black, C(0x2a2a2a), -1);   // lacy black plumes over the tail
  // ---- wings: broad and white with black tips; bare skin under the wing near the body
  for (const s of [-1, 1]) {
    const arm = group(body, s * 0.07, 0.05, -0.04), wrist = group(arm, 0.2, 0.006, -0.012);
    arm.scale.x = s; wings.push({ arm, wrist, s });
    oval(arm, (x, y) => (y < 0 && x < 0.07 ? red : white), 0.1, 0, 0, 0.12, 0.026, 0.06);
    oval(wrist, white, 0.055, 0, -0.004, 0.09, 0.019, 0.044);
    for (let j = 0; j < 12; j++) { const f = j / 11; plume(arm, [f * 0.19, 0, -0.03], [0.014 + f * 0.21, -0.02, 0.2 - 0.05 * f], [1, 0, -0.08], 0.03, [0, 0.008, 0], white, cream, 2); }
    for (let j = 0; j < 10; j++) { const f = j / 9; plume(wrist, [0.006 + 0.07 * f, -0.002, -0.015], [0.035 + 0.27 * Math.pow(f, 0.8), -0.045 + 0.055 * f, 0.17 - 0.21 * f * f], [0.85 - f, 0, -0.15 - f], 0.03, [0.02, 0.008, -0.005], black, white, 0.72); }
    for (let j = 0; j < 14; j++) { const f = j / 13, p = f < 0.65 ? arm : wrist, dx = f * 0.3 - (p === arm ? 0 : 0.2); plume(p, [dx, 0.012, -0.04], [dx + 0.03 + 0.025 * f, 0.012, 0.13 - 0.07 * f], [1, 0, -0.15], 0.022, [0, 0.012, 0], white, white, 2); }
    // folded wing along the flank, black tips just showing at the back
    oval(folded, (x, y, z) => mix(white, cream, 0.15), s * 0.08, 0.02, 0.03, 0.028, 0.06, 0.15, -0.05);
    for (let j = 0; j < 6; j++) { const f = j / 5; plume(folded, [s * 0.088, -0.02 + f * 0.06, 0.02], [s * (0.07 - 0.015 * f), 0.0 + 0.04 * f, 0.22 - 0.02 * f], [0, 1, 0.15], 0.016, [s * 0.01, 0, 0], black, white, 0.78); }
    if (D>.65) for(let i=0;i<8;i++){
      const y=-.018+.011*i;
      plume(folded,[s*.091,y,-.044],[s*.092,y+.006,.092+.013*sin(i*4)],
        [0,1,.09],.012,[s*.022,.002,0],white,cream,.62);
    }
    // legs: feathered thigh, long bare dark legs, long toes
    const leg = group(legs, s * 0.035, 0, 0.01); legGroups.push(leg);
    const knee = group(leg, 0, 0.15, 0);
    tube(leg, legC, [[0, 0.155, 0.0], [0, 0.08, 0.004], [0, 0.006, 0]], 0.0065);
    tube(knee, legC, [[0, 0.0, 0.0], [0, 0.06, -0.01], [0, 0.12, -0.005]], 0.0075);
    oval(knee, white, 0, 0.14, 0.0, 0.025, 0.035, 0.03);
    // Join the spread digits at the plantar pad. The leg no longer ends
    // in an open tube when it flexes above a wrapped foot.
    if (D>.65) {
      const pad=new T.SphereGeometry(1,10,6);
      pad.scale(.007,.005,.007).translate(0,.005,0);
      part(leg,pad,()=>legC);
    }
    const firstToe = batches.get(leg.uuid + material.uuid).p.length / 3;
    for (const a of [-0.45, 0, 0.45]) tube(leg, legC, [[0, 0.006, 0], [sin(a) * 0.03, 0.003, -cos(a) * 0.03], [sin(a) * 0.055, 0.001, -cos(a) * 0.055]], 0.0035);
    tube(leg, legC, [[0, 0.006, 0], [0, 0.003, 0.025]], 0.003);
    const reach=.055;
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
    leg.userData.bend=digits(mesh,leg.userData.firstToe,'ibis');
  }
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  // Solve the last part of a probe in the model frame. Rotate the base
  // of the neck about X without stretching the skin or translating the feet.
  const tip = new V(), armToTip = new V(), tangent = new V();
  function reachSurface(s, weight) {
    armToTip.set(0, -.054, -.18).applyQuaternion(head.quaternion).add(head.position)
      .applyQuaternion(neck2.quaternion).add(neck2.position).applyQuaternion(neck1.quaternion);
    const start = neck1.rotation.x;
    for (let i = 0; i < 2; i++) {
      tip.copy(armToTip).add(neck1.position).multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
      const ground = s.contact?.height?.(tip.x, tip.z) || 0;
      const target = ground + .003 + .004 * (1 + sin(8 * s.time));
      tangent.set(0, -armToTip.z, armToTip.y).multiply(body.scale).applyQuaternion(body.quaternion);
      if (tangent.y < .1) break;
      const angle = Math.max(-.48, Math.min(.48, (target - tip.y) / tangent.y));
      const y = armToTip.y, z = armToTip.z;
      armToTip.y = y*cos(angle) - z*sin(angle);
      armToTip.z = y*sin(angle) + z*cos(angle);
      neck1.rotation.x += angle;
    }
    neck1.rotation.x = start + weight * (neck1.rotation.x - start);
  }
  let display = 0, fold = 1, power = 0, beat = 0, walkPh = 0, probe = 0;
  /* s: { dt, time, mode: 'ground' | 'perch' | 'fly', flapping, flare, roll, pitch, first, walk (m/s), feed (0..1 probing),
          call (0..1: wings raised in display), look } */
  function pose(s) {
    const dt = s.dt, time = s.time, mode = s.mode, flare = s.flare || 0, roll = s.roll || 0, pitch = s.pitch || 0, call = Math.min(1, s.call || 0);
    root.visible = !s.first;
    const rest = mode !== 'fly' ? 1 : 0;
    fold += Math.sign(rest - fold) * Math.min(Math.abs(rest - fold), dt * 3.6);
    power += ((s.flapping ? 1 : 0) - power) * (1 - Math.exp(-dt * 7));
    beat += dt * (17 + 4 * power);                                      // slow, deep wingbeats; flat wings when gliding
    const stroke = sin(beat) * power;
    probe += ((mode !== 'fly' ? (s.feed || 0) : 0) - probe) * (1 - Math.exp(-dt * 6));
    walkPh += dt * (s.walk || 0) * (2*pi/.38);
    const step = mode === 'ground' && (s.walk || 0) > 0.02 ? 1 : 0, bob = sin(walkPh * 2) * step;
    if (mode === 'fly') {
      body.position.set(0, 0, 0); body.rotation.set(pitch + 0.35 * flare, 0, roll);
      neck1.rotation.x = -1.35 + 0.5 * flare; neck2.rotation.x = -0.15; head.rotation.x = 1.45 - 0.3 * flare;   // neck straight out ahead
    } else {
      const h = mode === 'perch' ? 0.25 : 0.33;
      body.position.set(0, h + Math.abs(sin(walkPh)) * 0.01 * step - 0.06 * probe, 0);
      body.rotation.set(-0.2 - 0.25 * probe + 0.15 * flare, 0, roll * 0.3 + sin(walkPh) * 0.05 * step);
      // standing: an S-curve; walking: the head bobs forward and back; probing: the neck reaches the bill down
      neck1.rotation.x = -0.25 - 0.9 * probe + 0.12 * bob; neck2.rotation.x = 0.55 - 0.6 * probe - 0.1 * bob;
      head.rotation.set(-0.15 + 1.05 * probe * (0.9 + 0.1 * sin(time * 11)) - 0.2 * call, (s.look || 0) + 0.3 * sin(time * 0.8) * (1 - probe) * (1 - step), 0, 'YXZ');
    }
    neck1.position.set(0, 0.05, mode === 'fly' ? -0.15 : -0.13);
    tail.rotation.x = -0.12 - 0.2 * flare + 0.03 * stroke;
    // legs: standing and walking (long strides), bent on a branch, trailing straight back in flight, forward to land
    legs.visible = true;
    if (mode === 'fly') {
      legs.position.set(0, -0.04 - 0.28 * flare, 0.43 - 0.43 * flare); legs.rotation.set(-1.5 * (1 - flare), 0, 0);   // thighs at the body, feet trailing behind the tail
      legGroups.forEach(g => { g.rotation.x = 0; g.position.y = 0; g.position.z=.01; g.userData.knee.rotation.x = 0; });
    } else if (mode==='perch' && s.contact && D>.65) {
      legs.position.set(0,0,0);
      legs.rotation.set(0,s.contact.heading||0,0);
      for (const leg of legGroups) perchLeg(leg,'ibis',s.contact,dt,s.step);
    } else {
      legs.position.set(0, 0, 0); legs.rotation.set(0, 0, mode==='perch' ? s.contact?.slope||0 : 0);
      legGroups.forEach((leg,i)=>{
        const phase=walkPh/(2*pi)+i*.5;
        const lift=.046*step*Math.max(0,-sin(phase*2*pi))**2;
        const advance=.38*step*stride(phase);
        const pitch=-Math.asin(advance/.30);
        leg.position.z=.01+advance;
        leg.position.y=lift+(s.contact?.bark?.(leg.position.x)||0)+(s.contact?.height?.(leg.position.x,leg.position.z)||0);
        leg.rotation.x=pitch;
        leg.userData.knee.rotation.x=mode==='perch'?.6:lift*6;
      });
    }
    if (mode!=='perch'||!s.contact) for(const leg of legGroups){leg.position.x=leg.userData.restX;leg.userData.bend?.(null,null,0,dt);}
    const f=scan(s);
    lids.scale.y=f.open;
    body.scale.y=1+.012*f.breath;
    if(mode!=='fly'){
      head.rotation.y+=.6*f.yaw+1.28*f.groom;
      neck2.rotation.x+=.48*f.groom;
      head.rotation.x-=.49*f.groom;
      if (mode === 'ground' && probe > .68) {
        const u = Math.min(1, (probe - .68) / .31);
        reachSurface(s, u * u * (3 - 2 * u));
      }
      if(mode==='perch') legs.rotation.y=s.contact?.heading||0;
    }else head.rotation.y=0;
    display += (call - display) * (1-Math.exp(-9*dt));
    const spread = Math.max(1 - Math.pow(fold, 1.6), 0.8 * display, .61*f.stretch);
    coverts(folded,spread,f.groom*sin(18*time));
    neck2.rotation.x += .47 * f.resting - .34 * f.stretch;
    head.rotation.y += 1.27 * f.resting;
    for (const { s: sd, arm, wrist } of wings) {
      arm.rotation.order = 'YZX';
      // mirrored left wing: negate z and y rotations so both wings beat together (see the cockatoo model)
      arm.rotation.z = sd * (0.06 + stroke * 0.85 + 0.12 * flare + (.9 * display + .65*f.stretch) * (mode === 'fly' ? 0 : 1));
      arm.rotation.y = sd * (-(1-spread) * 1.15 - 0.06 * power);
      wrist.rotation.z = -0.06 + 0.5 * power * sin(beat - 0.9) + 0.1 * flare;
      wrist.rotation.y = -0.05 - 0.15 * power * (1 - cos(beat));
      foldHand(arm,wrist,spread,sd,D>.65 ? .16+.81*power*sin(beat-1.42)+.33*flare : undefined, (s.wind||0)*.18*cos(5*time+sd));
    }
    return stroke;
  }
  return { root, pose, tris, eye: 0.6, wings, head };
}

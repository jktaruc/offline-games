// Grey-headed flying-fox (Pteropus poliocephalus) — original procedural model for Through Wild Eyes.
//
// Anatomy follows a bat wing, not a bird's. Each wing is a hand: upper arm (shoulder→elbow), forearm (elbow→wrist),
// a clawed thumb at the wrist, and four long fingers (digits 2–5) that fan out to hold the membrane. The membrane
// (patagium) is rebuilt every frame from the joint positions, so it folds, beats and wraps with the skeleton.
// Membrane regions:
//   - propatagium: shoulder–wrist leading edge;
//   - chiropatagium: between the fingers;
//   - plagiopatagium: finger 5 → body side → ankle.
// Proportions: wingspan ≈ 1.0 m, head-body ≈ 0.26 m. Colour pattern:
//   - grey head;
//   - russet collar (mantle);
//   - dark grizzled body;
//   - fur down to the ankles;
//   - black membrane.
// Local frame: head along −Z, +Y up (back), origin at the body centre in flight. The `hang` pose rotates the body
// head-down and puts the feet on the origin, so the controller can place the root exactly on a branch's underside.
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const V = THREE.Vector3;
const lerpV = (a, b, t) => new V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
// joint targets relative to the shoulder (right wing; mirrored for the left)
const OPEN = { elbow: new V(0.125, 0.012, 0.018), wrist: new V(0.29, 0.02, -0.028), thumb: new V(0.305, 0.03, -0.06),
  d2: new V(0.43, 0.018, -0.045), d3: new V(0.53, 0.0, 0.03), d4: new V(0.44, -0.004, 0.15), d5: new V(0.33, -0.006, 0.2) };
const FOLD = { elbow: new V(0.05, -0.035, 0.085), wrist: new V(0.035, 0.005, -0.085), thumb: new V(0.03, 0.02, -0.11),
  d2: new V(0.05, -0.012, 0.03), d3: new V(0.06, -0.03, 0.105), d4: new V(0.052, -0.04, 0.115), d5: new V(0.045, -0.045, 0.12) };
// wrapped (hanging at rest): folded wings closed around the front of the body like a cloak
const WRAP = { elbow: new V(0.06, -0.05, 0.07), wrist: new V(0.02, -0.03, -0.1), thumb: new V(0.012, -0.02, -0.12),
  d2: new V(0.03, -0.07, 0.0), d3: new V(0.02, -0.085, 0.06), d4: new V(0.01, -0.08, 0.1), d5: new V(0.01, -0.07, 0.13) };

export function makeFlyingFox() {
  const T = THREE;
  const fur = new T.MeshStandardMaterial({ color: 0x3a312b, roughness: 0.97 });
  const headM = new T.MeshStandardMaterial({ color: 0x8c877f, roughness: 0.95 });
  const collarM = new T.MeshStandardMaterial({ color: 0x9d4f27, roughness: 0.96 });
  const skin = new T.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.6 });
  const memb = new T.MeshStandardMaterial({ color: 0x241e1b, roughness: 0.62, side: T.DoubleSide, transparent: true, opacity: 0.97 });
  const eyeM = new T.MeshStandardMaterial({ color: 0x1a0f08, roughness: 0.15, metalness: 0.1 });
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = body) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; };
  const sph = new T.SphereGeometry(1, 18, 14);
  // torso, rump, collar (mantle) and head
  add(sph, fur, 0, 0, 0.02, 0.066, 0.058, 0.12);
  add(sph, fur, 0, -0.004, 0.11, 0.05, 0.045, 0.06);
  add(sph, collarM, 0, 0.004, -0.085, 0.064, 0.06, 0.055);
  const head = new T.Group(); head.position.set(0, 0.012, -0.135); body.add(head);
  add(sph, headM, 0, 0, 0, 0.046, 0.044, 0.05, head);
  const snout = add(new T.ConeGeometry(0.026, 0.07, 14), headM, 0, -0.008, -0.06, 1, 1, 0.9, head); snout.rotation.x = -Math.PI / 2;
  add(sph, skin, 0, -0.006, -0.096, 0.011, 0.009, 0.008, head);                     // nose pad
  for (const s of [-1, 1]) {
    add(sph, eyeM, s * 0.024, 0.012, -0.04, 0.011, 0.012, 0.011, head);              // large eyes (fruit bats see well in low light)
    const ear = add(new T.ConeGeometry(0.012, 0.034, 8), skin, s * 0.027, 0.045, 0.008, 1, 1, 0.6, head); ear.rotation.z = -s * 0.25;
  }
  // legs with fur to the ankles (a grey-headed flying-fox field mark) and clawed feet that grip when hanging
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new T.Group(); hip.position.set(s * 0.035, -0.012, 0.13); body.add(hip);
    const thigh = add(new T.CapsuleGeometry(0.014, 0.06, 4, 8), fur, 0, 0, 0.035, 1, 1, 1, hip); thigh.rotation.x = Math.PI / 2;
    const foot = new T.Group(); foot.position.set(0, 0, 0.08); hip.add(foot);
    add(new T.BoxGeometry(0.022, 0.008, 0.03), skin, 0, 0, 0.014, 1, 1, 1, foot);
    for (let k = -2; k <= 2; k++) { const c = add(new T.ConeGeometry(0.0025, 0.016, 4), skin, k * 0.0045, 0.006, 0.03, 1, 1, 1, foot); c.rotation.x = -0.9; }
    legs.push({ hip, foot, s });
  }
  // wings: thin bones + rebuilt membrane
  const boneGeo = new T.CylinderGeometry(1, 1, 1, 6); boneGeo.translate(0, 0.5, 0);
  const wings = [-1, 1].map(s => {
    const sh = new V(s * 0.045, 0.018, -0.045);
    const bones = ['ua', 'fa', 'th', 'd2', 'd3', 'd4', 'd5'].map(() => { const m = new T.Mesh(boneGeo, skin); m.castShadow = true; body.add(m); return m; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(24 * 3), 3));
    // vertices: 0 S, 1 E, 2 W, 3 D2, 4 D3, 5 D4, 6 D5, 7 hip side, 8 ankle, 9 m34, 10 m45, 11 m5a, 12 mid-arm (leading edge), 13 tail
    g.setIndex([0, 12, 2, 0, 1, 12, 2, 3, 4, 2, 4, 9, 2, 9, 5, 2, 5, 10, 2, 10, 6, 2, 6, 1, 1, 6, 11, 1, 11, 8, 1, 8, 7, 1, 7, 0, 7, 8, 13]);
    const mesh = new T.Mesh(g, memb); mesh.castShadow = true; mesh.frustumCulled = false; body.add(mesh);
    return { s, sh, bones, g, mesh, j: {} };
  });
  const tmp = new V(), up = new V(0, 1, 0), q = new T.Quaternion();
  function placeBone(m, a, b, r) { tmp.subVectors(b, a); const L = tmp.length(); m.position.copy(a); q.setFromUnitVectors(up, tmp.normalize()); m.quaternion.copy(q); m.scale.set(r, Math.max(1e-4, L), r); }
  let beat = 0, power = 0, spreadS = 0, wrapS = 1;
  /* s: { dt, time, mode: 'fly'|'hang'|'ground'|'climb', flapping, spread (0..1), flip (0..1 flight→hang during a landing),
          roll, pitch, first, crawl (m/s), climb (m/s), chew (0..1), look } */
  function pose(s) {
    const dt = s.dt, t = s.time;
    root.visible = !s.first;
    power += ((s.flapping ? 1 : 0) - power) * (1 - Math.exp(-dt * 7));
    const hz = 2.6 + power * 0.9;                                        // slow, deep, rowing wingbeats
    beat += dt * 2 * Math.PI * (s.mode === 'fly' ? hz : 0);
    const wantSpread = s.mode === 'fly' ? (s.spread ?? 1) : 0, wantWrap = s.mode === 'hang' ? 1 : 0;
    spreadS += (wantSpread - spreadS) * (1 - Math.exp(-dt * 6)); wrapS += (wantWrap - wrapS) * (1 - Math.exp(-dt * 3));
    const flip = s.flip || 0, hang = Math.max(flip, s.mode === 'hang' ? 1 : 0);
    // body orientation: flight (pitch/roll from controller) → hanging head-down from the feet
    const down = Math.sin(beat), stroke = down * power * (s.mode === 'fly' ? 1 : 0);
    if (hang > 0) {
      const a = -Math.PI / 2 * hang;                                    // rotate head towards the ground
      body.rotation.set(a + (1 - hang) * (s.pitch || 0), 0, (1 - hang) * (s.roll || 0) + Math.sin(t * 0.8) * 0.05 * hang);
      body.position.set(0, -0.215 * hang, 0);                              // feet (z ≈ +0.215) end at the origin
      body.position.z = 0;
    } else if (s.mode === 'ground' || s.mode === 'climb') {
      body.rotation.set(s.mode === 'climb' ? Math.PI / 2 * 0.92 : 0.12, 0, Math.sin(t * 6) * 0.05 * Math.min(1, (s.crawl || s.climb || 0) * 6));
      body.position.set(0, s.mode === 'climb' ? 0.02 : 0.05, 0);
    } else { body.rotation.set(s.pitch || 0, 0, s.roll || 0); body.position.set(0, -0.012 * stroke, 0); }
    head.rotation.set(hang > 0.5 ? -0.5 * hang + Math.sin(t * 0.6) * 0.15 : 0.1 * Math.sin(t * 1.3) * (1 - power), (s.look || 0) + (hang > 0.5 ? Math.sin(t * 0.37) * 0.5 : 0), 0, 'YXZ');
    if (s.chew) head.rotation.x += Math.sin(t * 14) * 0.08 * s.chew;
    for (const L of legs) {
      // flight: legs trail backwards, feet pointing back; hanging: legs straight above the body with toes hooked
      L.hip.rotation.set(hang > 0 ? -0.2 * hang : 0.25 + 0.1 * stroke, 0, L.s * 0.12);
      L.foot.rotation.x = hang > 0 ? 1.2 * hang : 0;
      if ((s.mode === 'ground' || s.mode === 'climb') && (s.crawl || s.climb)) L.hip.rotation.x += Math.sin(t * 7 + (L.s > 0 ? Math.PI : 0)) * 0.35;
    }
    for (const w of wings) {
      const s1 = w.s, j = w.j, sp = spreadS;
      // upstroke flexes the wrist and folds the fingers part-way (bats reduce wing area on the upstroke)
      const up = Math.max(0, -down) * power * 0.55, open = Math.max(0, sp - up);
      const beatA = (s.mode === 'fly' ? stroke * 0.85 + (1 - power) * 0.08 : 0) - (s.mode === 'fly' ? 0 : 0);
      const ca = Math.cos(beatA), sa = Math.sin(beatA);
      for (const k of Object.keys(OPEN)) {
        let p = lerpV(FOLD[k], OPEN[k], open); if (wrapS > 0.01) p = lerpV(p, WRAP[k], wrapS * (1 - open));
        if ((s.mode === 'ground' || s.mode === 'climb') && (s.crawl || s.climb) && k !== 'elbow') { const ph = Math.sin(t * 7 + (s1 > 0 ? 0 : Math.PI)); p = p.clone(); p.z += ph * 0.03; p.y -= 0.02; }
        // rotate about the body's long axis (flapping) around the shoulder, then mirror
        const y = p.y * ca + p.x * sa, x = p.x * ca - p.y * sa;
        j[k] = new V(w.sh.x + s1 * x, w.sh.y + y, w.sh.z + p.z);
      }
      const S = w.sh, E = j.elbow, Wr = j.wrist;
      const hip = new V(s1 * 0.04, -0.004, 0.1), ank = new V(s1 * 0.045, -0.012, 0.21), tail = new V(0, -0.01, 0.2);
      const m34 = lerpV(lerpV(j.d3, j.d4, 0.5), Wr, 0.16), m45 = lerpV(lerpV(j.d4, j.d5, 0.5), Wr, 0.16), m5a = lerpV(lerpV(j.d5, ank, 0.5), E, 0.2), mid = lerpV(lerpV(S, Wr, 0.5), E, -0.12);
      const P = w.g.attributes.position.array;
      [S, E, Wr, j.d2, j.d3, j.d4, j.d5, hip, ank, m34, m45, m5a, mid, tail].forEach((v, i) => { P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; });
      w.g.attributes.position.needsUpdate = true; w.g.computeVertexNormals(); w.g.computeBoundingSphere();
      const R = [0.009, 0.0075, 0.004, 0.004, 0.0038, 0.0034, 0.003];
      [[S, E], [E, Wr], [Wr, j.thumb], [Wr, j.d2], [Wr, j.d3], [Wr, j.d4], [Wr, j.d5]].forEach(([a, b], i) => placeBone(w.bones[i], a, b, R[i]));
    }
    return stroke;
  }
  let tris = 0; root.traverse(o => { if (o.isMesh && o.geometry.index) tris += o.geometry.index.count / 3; });
  return { root, pose, tris, eye: 0.05, wings };
}

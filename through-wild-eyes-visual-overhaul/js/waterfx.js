// Water effects for swimmers (Phase 6): spreading rings behind a paddling bird, a wake when it moves fast, and spray
// on take-off and landing. One instanced mesh each, so any number of ducks costs two draw calls.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export class WaterFX {
  constructor(scene, level, max = 48) {
    this.level = level; this.t = 0;
    // rings: a thin white annulus that grows and fades (opacity is carried in the instance colour's brightness)
    // Break the glint around the crest and taper it towards the trough.
    // Additive colour acts as a coverage ramp with no extra map or pass.
    const ring = new THREE.RingGeometry(.928, 1, 32);
    const crest=[];
    for (let i=0;i<ring.attributes.position.count;i++) {
      const a=(i%33)*Math.PI/16;
      const k=(i<33 ? .04 : 1)*(.64+.27*Math.cos(2*a)+.09*Math.sin(7*a));
      crest.push(.84*k,.96*k,k);
    }
    ring.setAttribute('color', new THREE.Float32BufferAttribute(crest,3));
    ring.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({ vertexColors:true, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    this.rings = new THREE.InstancedMesh(ring, rm, max); this.rings.frustumCulled = false; this.rings.count = 0; this.rings.renderOrder = 1; scene.add(this.rings);
    this.rl = Array.from({ length: max }, () => ({ on: false, x: 0, z: 0, age: 0, life: 1, r0: 0.1, r1: 0.6 }));
    // spray: small droplets thrown up and falling back
    const drop = new THREE.SphereGeometry(0.018, 5, 3);
    this.spray = new THREE.InstancedMesh(drop, new THREE.MeshBasicMaterial({ color: 0xe9f1f5, transparent: true, opacity: 0.85, fog: true }), 160); this.spray.frustumCulled = false; this.spray.count = 0; scene.add(this.spray);
    this.dl = Array.from({ length: 160 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 0 }));
    this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.v = new THREE.Vector3();
  }
  ring(x, z, r1 = 0.7, life = 1.6, r0 = 0.12) { const R = this.rl.find(o => !o.on) || this.rl.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)); Object.assign(R, { on: true, x, z, age: 0, life, r0, r1 }); }
  splash(x, z, n = 24, power = 1, skimmer = null) {
    const drift=skimmer ? Math.min(2.5,skimmer.speed*.23) : 0;
    const dx=drift && -Math.sin(skimmer.yaw)*drift, dz=drift && -Math.cos(skimmer.yaw)*drift;
    for (let i = 0; i < n; i++) { const D = this.dl.find(o => !o.on); if (!D) break; const a = Math.random() * 6.283, h = Math.random();
      D.on = true; D.age = 0; D.p.set(x + Math.cos(a) * 0.15, this.level + 0.02, z + Math.sin(a) * 0.15); D.v.set(dx + Math.cos(a) * (0.6 + h) * power, (1.2 + Math.random() * 1.8) * power, dz + Math.sin(a) * (0.6 + h) * power); }
    this.ring(x, z, 1.1 * power, 1.8, 0.2); this.ring(x, z, 0.6 * power, 1.2, 0.1);
  }
  // follow a swimmer: rings every so often while it paddles, a V of rings when it moves fast
  trail(a, dt) {
    if (a.wading && a.walk > 0.1) { a._fxT = (a._fxT || 0) - dt; if (a._fxT <= 0) { this.ring(a.pos.x, a.pos.z, 0.38, 1.2, 0.08); a._fxT = 0.45; } return; }   // Phase 9: a wading bird's steps ring the water
    if (a.state !== 'swim') { a._fxT = 0; return; }
    a._fxT = (a._fxT || 0) - dt; const sp = a.speed;
    if (a._fxT > 0) return;
    if (sp > 0.08) { const f = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) }; this.ring(a.pos.x - f.x * 0.12, a.pos.z - f.z * 0.12, Math.min(0.65, 0.22 + sp * 0.4), 1.1 + sp * 0.3, 0.08); a._fxT = Math.max(0.2, 0.55 - sp * 0.25); }
    else { this.ring(a.pos.x, a.pos.z, 0.32, 2.0, 0.12); a._fxT = 2.4 + Math.random() * 2; }     // idle: an occasional ring as it bobs
    if (a.feedAnim > 0.5 && Math.random() < 0.5) this.ring(a.pos.x, a.pos.z + 0.05, 0.4, 1.3, 0.14);
  }
  update(dt) {
    this.t += dt; const m = this.m, c = this.c, q = this.q, s = this.s; let n = 0;
    for (const R of this.rl) { if (!R.on) continue; R.age += dt; const k = R.age / R.life; if (k >= 1) { R.on = false; continue; }
      const r = R.r0 + (R.r1 - R.r0) * (1 - (1 - k) * (1 - k)); s.set(r, 1, r); this.v.set(R.x, this.level + 0.015, R.z); m.compose(this.v, q.identity(), s);
      this.rings.setMatrixAt(n, m); c.setScalar((1 - k) * (1 - k)); this.rings.setColorAt(n, c); n++; }
    this.rings.count = n;
    if (n) this.rings.instanceMatrix.needsUpdate = this.rings.instanceColor.needsUpdate = true;
    let d = 0;
    for (const D of this.dl) { if (!D.on) continue; D.age += dt; D.v.y -= 9.8 * dt; D.p.addScaledVector(D.v, dt); if (D.p.y < this.level) { D.on = false; continue; }
      // Taper each falling bead into the surface, using the existing
      // instance scale, so a full white dot never vanishes in midair.
      s.setScalar(D.v.y>0 ? 1 : THREE.MathUtils.smoothstep(D.p.y-this.level,0,.09));
      m.compose(D.p, q.identity(), s); this.spray.setMatrixAt(d++, m); }
    this.spray.count = d; if (d) this.spray.instanceMatrix.needsUpdate = true;
  }
}

// Phase 9: a few leaves knocked loose when a bird lands in a crown; they flutter down and fade. One instanced mesh.
export class LeafFX {
  constructor(scene, max = 36) {
    // A curled, tapering blade follows a short petiole. Unequal halves
    // catch a moving highlight as the released leaf tumbles.
    const g = new THREE.BufferGeometry(), xyz=[], colours=[], index=[];
    for (let i=0;i<=5;i++) {
      const t=i/5, span=Math.sin(t*Math.PI);
      const w=.009*span*(1.25-.63*t), x=.093*t-.032;
      for (const side of [-1,1]) {
        xyz.push(x, .011*span+side*w, .006*span+.007*t*t+side*w*(1.2*t-.44));
        const k=side<0 ? .68 : 1.13;
        colours.push(k*(.77+.37*t),k,k*(.7+.32*t));
      }
      const j=2*i;
      if (i>1) index.push(j-2,j-1,j);
      if (i>0 && i<5) index.push(j,j-1,j+1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours,3));
    g.setIndex(index);
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x8a9b68, vertexColors:true, roughness: 0.83, side: THREE.DoubleSide }), max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.castShadow = false; scene.add(this.mesh);
    this.L = Array.from({ length: max }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 0, life: 2, spin: 0, ph: 0 }));
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3();
  }
  burst(p, n = 6, floor = -Infinity) {
    for (let i = 0; i < n; i++) { const L = this.L.find(o => !o.on); if (!L) break; const a = Math.random() * 6.283;
      Object.assign(L, { on: true, age: 0, life: 1.8 + Math.random() * 1.4, spin: (Math.random() - 0.5) * 9, ph: Math.random() * 6.283, floor });
      L.p.set(p.x + Math.cos(a) * 0.3, p.y + 0.2 + Math.random() * 0.4, p.z + Math.sin(a) * 0.3); L.v.set(Math.cos(a) * 0.5, 0.3 + Math.random() * 0.4, Math.sin(a) * 0.5); }
  }
  update(dt) {
    let n = 0; const m = this.m, q = this.q, e = this.e, s = this.s;
    for (const L of this.L) { if (!L.on) continue; L.age += dt; if (L.age >= L.life || L.p.y < L.floor) { L.on = false; continue; }
      L.v.y = Math.max(-0.7, L.v.y - 2.5 * dt); L.v.x *= 1 - dt * 1.5; L.v.z *= 1 - dt * 1.5; L.p.addScaledVector(L.v, dt); L.p.x += Math.sin(L.age * 4 + L.ph) * 0.25 * dt;   // flutter
      const k = L.age / L.life; e.set(Math.sin(L.age * 5 + L.ph) * 0.9, L.age * L.spin, Math.cos(L.age * 4 + L.ph) * 0.6); q.setFromEuler(e); s.setScalar(Math.min(1, (1-k)/.2, Math.max(0,(L.p.y-L.floor)/.12)));
      m.compose(L.p, q, s); this.mesh.setMatrixAt(n++, m); }
    this.mesh.count = n; if (n) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

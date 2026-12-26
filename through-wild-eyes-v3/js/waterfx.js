// Water effects for swimmers (Phase 6): spreading rings behind a paddling bird, a wake when it moves fast, and spray
// on take-off and landing. One instanced mesh each, so any number of ducks costs two draw calls.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export class WaterFX {
  constructor(scene, level, max = 48) {
    this.level = level; this.t = 0;
    // rings: a thin white annulus that grows and fades (opacity is carried in the instance colour's brightness)
    const ring = new THREE.RingGeometry(0.86, 1, 32); ring.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    this.rings = new THREE.InstancedMesh(ring, rm, max); this.rings.frustumCulled = false; this.rings.count = 0; this.rings.renderOrder = 1; scene.add(this.rings);
    this.rl = Array.from({ length: max }, () => ({ on: false, x: 0, z: 0, age: 0, life: 1, r0: 0.1, r1: 0.6 }));
    // spray: small droplets thrown up and falling back
    const drop = new THREE.SphereGeometry(0.018, 5, 3);
    this.spray = new THREE.InstancedMesh(drop, new THREE.MeshBasicMaterial({ color: 0xe9f1f5, transparent: true, opacity: 0.85, fog: true }), 160); this.spray.frustumCulled = false; this.spray.count = 0; scene.add(this.spray);
    this.dl = Array.from({ length: 160 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 0 }));
    this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.v = new THREE.Vector3();
  }
  ring(x, z, r1 = 0.7, life = 1.6, r0 = 0.12) { const R = this.rl.find(o => !o.on) || this.rl.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)); Object.assign(R, { on: true, x, z, age: 0, life, r0, r1 }); }
  splash(x, z, n = 24, power = 1) {
    for (let i = 0; i < n; i++) { const D = this.dl.find(o => !o.on); if (!D) break; const a = Math.random() * 6.283, h = Math.random();
      D.on = true; D.age = 0; D.p.set(x + Math.cos(a) * 0.15, this.level + 0.02, z + Math.sin(a) * 0.15); D.v.set(Math.cos(a) * (0.6 + h) * power, (1.2 + Math.random() * 1.8) * power, Math.sin(a) * (0.6 + h) * power); }
    this.ring(x, z, 1.1 * power, 1.8, 0.2); this.ring(x, z, 0.6 * power, 1.2, 0.1);
  }
  // follow a swimmer: rings every so often while it paddles, a V of rings when it moves fast
  trail(a, dt) {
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
    this.rings.count = n; this.rings.instanceMatrix.needsUpdate = true; if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
    let d = 0;
    for (const D of this.dl) { if (!D.on) continue; D.age += dt; D.v.y -= 9.8 * dt; D.p.addScaledVector(D.v, dt); if (D.p.y < this.level) { D.on = false; continue; }
      s.setScalar(1); m.compose(D.p, q.identity(), s); this.spray.setMatrixAt(d++, m); }
    this.spray.count = d; this.spray.instanceMatrix.needsUpdate = true;
  }
}

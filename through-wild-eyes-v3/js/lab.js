// Flight Lab: a fixed flight and landing test course over the lawns between Old Government House and the river.
// Six rings to fly through, then a landing on a marked tree, which uses the species' own landing (perch on top or hang
// underneath), or for the duck a landing on the water at the beacon. It exists to tune and compare the flight models. The best time per species is saved, with
// bronze/silver/gold medals.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { waterNear } from './ducks.js?v=c3e872c246';

const RINGS = [[318, 232, 9], [276, 206, 12], [238, 168, 10], [246, 124, 8], [292, 104, 11], [338, 140, 14]];
const START = [352, 262], GOAL = [372, 186];
const MEDALS = { cockatoo: [55, 75, 100], flyingfox: [95, 125, 160], duck: [50, 70, 95] };     // gold / silver / bronze seconds (gameplay tuning)

export class FlightLab {
  constructor(env, scene) {
    this.env = env; this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.group.visible = false;
    this.rings = RINGS.map(([x, z, h], i) => {
      const y = env.H(x, z) + h, m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.14, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.9, fog: false }));
      const nx = RINGS[(i + 1) % RINGS.length], dir = Math.atan2(nx[0] - x, nx[1] - z); m.position.set(x, y, z); m.rotation.y = dir; this.group.add(m);
      return { m, c: new THREE.Vector3(x, y, z), n: new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)), done: false };
    });
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    this.group.add(this.beacon); this.active = false;
  }
  start(a) {
    const env = this.env, k = a.contact;
    const startSite = env.branches.nearest(new THREE.Vector3(START[0], env.H(...START) + 10, START[1]), 0, 40, k, 0.02);
    this.goalTree = null; const g = env.branches.nearest(new THREE.Vector3(GOAL[0], env.H(...GOAL) + 10, GOAL[1]), 0, 45, k, 0.02); this.goalTree = g ? g.tree : null;
    this.goalWater = null;
    if (k === 'water') {                                                    // the duck starts on the lawn and finishes on the river
      this.goalTree = null; this.goalWater = waterNear(env, GOAL[0], GOAL[1], 200); a.placeOnGround(START[0], START[1], 0.8);
    } else if (startSite) a.placeOnSite(startSite); else a.placeOnGround(START[0], START[1], 0.8);
    for (const r of this.rings) { r.done = false; r.m.material.color.set(0xffc928); r.m.visible = true; }
    if (this.goalWater) this.beacon.position.set(this.goalWater.x, env.waterLevel + 20, this.goalWater.z);
    else if (g) { const t = env.trees[g.tree]; this.beacon.position.set(t.x, t.y + 20, t.z); }
    this.group.visible = true; this.active = true; this.t = 0; this.running = false; this.next = 0; this.result = null; this.species = a.species.id;
  }
  stop() { this.group.visible = false; this.active = false; }
  update(dt, a, prev) {
    if (!this.active || this.result) return null;
    if (!this.running && (a.state === 'fly')) this.running = true;
    if (this.running) this.t += dt;
    for (const r of this.rings) {                                            // crossed the ring's plane inside its radius?
      if (r.done) continue; const s0 = r.n.dot(new THREE.Vector3().subVectors(prev, r.c)), s1 = r.n.dot(new THREE.Vector3().subVectors(a.pos, r.c));
      if (Math.sign(s0) !== Math.sign(s1) && a.pos.distanceTo(r.c) < 3.4) { r.done = true; r.m.material.color.set(0x7ee08a); this.ringHit = (this.ringHit || 0) + 1; return 'ring'; }
    }
    const landed = this.running && (this.goalWater ? a.state === 'swim' && Math.hypot(a.pos.x - this.goalWater.x, a.pos.z - this.goalWater.z) < 30
      : (a.state === 'perch' || a.state === 'hang') && a.site && a.site.tree === this.goalTree);
    if (landed) {
      const hits = this.rings.filter(r => r.done).length, time = this.t + (this.rings.length - hits) * 10;   // 10 s penalty per missed ring
      const M = MEDALS[this.species] || [60, 80, 100], medal = time <= M[0] ? 'Gold' : time <= M[1] ? 'Silver' : time <= M[2] ? 'Bronze' : '';
      this.result = { time: +time.toFixed(1), raw: +this.t.toFixed(1), hits, of: this.rings.length, medal }; return 'done';
    }
    return null;
  }
  nextRing() { return this.rings.find(r => !r.done) || null; }
  goal() { if (this.goalWater) return { x: this.goalWater.x, y: this.env.waterLevel, z: this.goalWater.z }; return this.goalTree === null ? null : this.env.trees[this.goalTree]; }
}

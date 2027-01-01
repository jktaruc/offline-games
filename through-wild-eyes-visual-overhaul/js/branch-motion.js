import { Vector4 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// One damped spring under the occupied grip. All coordinates used for
// navigation, contact tests, AI and saves stay on the original branch.
export class BranchMotion {
  constructor(trees) {
    this.trees = trees.list;
    // A uniform per tree type, shared by its detail levels and its bark
    // and leaves. No instance uploads or material changes on landing.
    this.slots = trees.meshes.map(() => ({
      grip: { value: new Vector4(0, 0, 0, 0) },
      stem: { value: new Vector4(0, 0, 0, 0) },
    }));
    this.reset();
  }
  reset() {
    if (this.slot) this.slot.stem.value.set(0, 0, 0, 0);
    this.slot = this.actor = this.site = null;
    this.offset = this.velocity = 0;
    this.airborne = false;
  }
  begin(g, dt) {
    const a = g.animal, species = a.species.id;
    if (g.mode !== 'free' || g.rig.reduced || (species !== 'cockatoo' && species !== 'flyingfox')) {
      if (this.actor) this.reset();
      return;
    }
    if (a !== this.actor) {
      this.reset();
      this.actor = a;
    }
    const site = !a.hop && (a.state === 'perch' || a.state === 'hang') && a.site;
    const tree = site && !site.hollow && this.trees[site.tree];
    const root = a.model.root;
    dt = g.paused || g.photo ? 0 : Math.min(dt, .05);
    if (tree) {
      const p = root.position, x = p.x-tree.x, z = p.z-tree.z;
      if (site !== this.site) {
        if (this.slot) this.slot.stem.value.set(0, 0, 0, 0);
        this.site = site;
        this.slot = this.slots[tree.t];
        this.sin = Math.sin(tree.r);
        this.cos = Math.cos(tree.r);
        this.scale = tree.s;
        // Short, stout limbs resist loading. Thin outer perches deflect
        // a few centimetres. A restored perch starts at equilibrium.
        const reach = Math.min(1, Math.hypot(x,z)/3.5);
        const leverage = (.38 + .62*reach) / (1 + (site.r/.061)**2);
        this.sag = -(species === 'cockatoo' ? .026 : .031) * leverage;
        this.offset = this.airborne ? 0 : this.sag;
        this.velocity = this.airborne ? this.sag * 24 : 0;
      }
      const local = this.slot.grip.value;
      local.set((this.cos*x-this.sin*z)/tree.s, (p.y-tree.y)/tree.s,
        (this.sin*x+this.cos*z)/tree.s, 0);
      local.w = 1 / Math.max(.001, local.x*local.x + local.z*local.z);
      this.slot.stem.value.x = tree.x;
      this.slot.stem.value.y = tree.z;
    } else {
      this.site = null;
    }
    this.airborne = !!a.hop || a.state === 'fly' || a.state === 'approach';
    if (!this.slot) return;

    // Exact underdamped step. The same timing holds on a slow frame,
    // during a hop and when the unloaded branch springs back up.
    const target = tree ? this.sag : 0;
    const x = this.offset-target, v = this.velocity, w = 15, damping = 5.4;
    const phase = Math.sin(w*dt)/w, co = Math.cos(w*dt), decay = Math.exp(-damping*dt);
    this.offset = target + decay * (x*co + (v + damping*x)*phase);
    this.velocity = decay * (v*co - (damping*v + (w*w+damping*damping)*x)*phase);
    if (Math.abs(this.offset-target) + Math.abs(this.velocity)/w < .00004) {
      this.velocity = 0;
      this.offset = target;
    }
    const stem = this.slot.stem.value;
    stem.z = this.offset/this.scale;
    stem.w = this.velocity/this.scale;
    if (!tree) {
      if (!this.offset && !this.velocity) this.slot = null;
      return;
    }
    // Move the complete rig, including the fitted toes or hanging claws,
    // only for this draw. end() restores even a sub-millimetre grip bias.
    this.root = root;
    this.originalY = root.position.y;
    root.position.y += this.offset;
    return this;
  }
  end() {
    this.root.position.y = this.originalY;
    this.root.updateMatrixWorld(true);
    this.root = null;
  }
}

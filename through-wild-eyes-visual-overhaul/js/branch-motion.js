import { Vector4, MathUtils } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const { smoothstep } = MathUtils;

// Navigation, collision and saves always see the original grip sites.
// Each rendered load owns one pair of uniforms per tree type, shared by
// its detail levels, bark and leaves.
class Load {
  constructor(trees) {
    this.trees = trees.list;
    this.slots = trees.meshes.map(() => ({
      grip: { value: new Vector4(0, 0, 0, 0) },
      stem: { value: new Vector4(0, 0, 0, 0) },
    }));
    this.reset();
  }
  reset() {
    if (this.slot) this.slot.stem.value.set(0, 0, 0, 0);
    this.slot = this.actor = this.site = this.tree = this.root = null;
    this.offset = this.velocity = 0;
    this.airborne = false;
  }
  animal(a, dt) {
    const root = a.model.root;
    const site = !a.hop && (a.state === 'perch' || a.state === 'hang') && a.site;
    const airborne = !!a.hop || a.state === 'fly' || a.state === 'approach';
    // The centre of mass shifts forward during a bow or a feeding reach.
    const lean = .19*(a.socialCue?.nod || 0) + .14*(a.feedAnim || 0);
    const mass = Math.min(1,root.scale?.x ?? 1) * (1 + lean);
    this.step(a, root, root.position, site, airborne, a.species.id === 'cockatoo' ? .026 : .031, mass, dt);
  }
  step(actor, root, p, site, airborne, weight, mass, dt) {
    if (actor !== this.actor) {
      this.reset();
      this.actor = actor;
    }
    const tree = site && !site.hollow && this.trees[site.tree];
    if (tree) {
      const x = p.x-tree.x, z = p.z-tree.z;
      if (site !== this.site) {
        if (this.slot) this.slot.stem.value.set(0, 0, 0, 0);
        this.site = site;
        this.tree = tree;
        this.slot = this.slots[tree.t];
        this.sin = Math.sin(tree.r);
        this.cos = Math.cos(tree.r);
        this.scale = tree.s;
        // Short, stout limbs resist loading. A restored perch starts
        // at equilibrium. A fresh landing adds a downward impulse.
        const reach = Math.min(1, Math.hypot(x,z)/3.5);
        this.sag = -weight * (.38 + .62*reach) / (1 + (site.r/.061)**2);
        this.offset = this.airborne ? 0 : this.sag*mass;
        this.velocity = this.airborne ? this.sag*mass*24 : 0;
      }
      const local = this.slot.grip.value;
      local.set((this.cos*x-this.sin*z)/tree.s, (p.y-tree.y)/tree.s,
        (this.sin*x+this.cos*z)/tree.s, 0);
      local.w = 1 / Math.max(.001, local.x*local.x + local.z*local.z);
      this.slot.stem.value.x = tree.x;
      this.slot.stem.value.y = tree.z;
      this.root = root;
    } else {
      this.site = this.root = null;
    }
    this.airborne = airborne;
    if (!this.slot) return;
    // Exact underdamped step, including the rebound after release.
    const target = tree ? this.sag*mass : 0;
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
    if (!tree && !this.offset && !this.velocity) this.slot = this.tree = null;
  }
  // Same local-space influence as the wood shader. Two birds on one
  // twig must both move with the combined deflection at their own feet.
  at(other) {
    if (!this.slot || other.tree !== this.tree) return 0;
    const p=other.slot.grip.value, q=this.slot.grip.value;
    const d2=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;
    const lever=(p.x*q.x+p.z*q.z)*q.w;
    return this.offset * Math.max(1-smoothstep(d2,.16,.85),smoothstep(lever,.06,.74)) *
      (1-smoothstep(d2,.24,5.76));
  }
  restore() {
    if (!this.root) return;
    this.root.position.y = this.originalY;
    this.root.updateMatrixWorld(true);
    this.root = null;
  }
}

export class BranchMotion extends Load {
  constructor(trees) {
    super(trees);
    this.residents = [new Load(trees),new Load(trees)];
    this.loads = [this,...this.residents];
  }
  reset() {
    super.reset();
    this.residents?.[0].reset();
    this.residents?.[1].reset();
  }
  // Keep two resident springs independent of the player's tree. Track
  // an airborne actor too, so its real arrival drives the next impulse.
  watch(g, dt) {
    const [one,two] = this.residents;
    const lens=g.lens, shot=lens?.shot;
    const fox=g.foxLife, nectar=fox?.nectar, nest=fox?.nest, river=fox?.river;
    const family=g.neighbours, tree=g.animal.site?.tree;
    const sharing=!shot && tree!=null &&
      (family?.adult?.site?.tree===tree || family?.young?.site?.tree===tree);
    if (((shot && shot===lens.family) || sharing) && family?.adult && family.young) {
      one.animal(family.adult,dt);
      two.animal(family.young,dt);
    } else if (shot && shot===lens.flock && shot.lead) {
      one.animal(shot.lead,dt);
      two.reset();
    } else if (fox?.play?.root.visible && (shot ? shot===fox.play.focus :
      fox.play.root.position.distanceToSquared(g.animal.pos)<36)) {
      const pair=fox.play;
      one.step(pair,pair.root,pair.root.position,pair.site,false,.031,1.15+.15*(pair.effort||0),dt);
      two.reset();
    } else if (nectar?.root.visible && (shot ? shot===nectar.focus :
      nectar.root.position.distanceToSquared(g.animal.pos)<36)) {
      // A pair on a single short spray shifts its joint weight while
      // reaching into the flowers and spreading a wing to defend them.
      const reach=(nectar.arms?.[0].sip || 0)+(nectar.arms?.[1].sip || 0);
      const weight=1.82+.10*reach+.18*(nectar.display || 0);
      one.step(nectar,nectar.root,nectar.root.position,nectar.site,false,.031,weight,dt);
      two.reset();
    } else if ((shot && (shot===nest?.focus || shot===river?.focus)) || g.animal.species.id==='flyingfox') {
      if (nest?.root.parent && nest.root.visible)
        one.step(nest,nest.root,nest.root.position,nest.site,false,.031,1.2,dt);
      else one.reset();
      if (river?.root.parent && river.root.visible) {
        // The bat is a child of a group rotated around the vertical axis.
        // The grip is in world coordinates, but a y translation is shared.
        const perch=river.perch;
        two.step(river,river.film.bat.root,perch.point,river.flying?null:perch.site,river.flying,.031,1,dt);
      } else two.reset();
    } else {
      const birds=g.birdLife?.actors;
      for (let i=0;i<2;i++) {
        const a=birds?.[i], root=a?.model?.root;
        if (root?.parent && root.visible) this.residents[i].animal(a,dt);
        else this.residents[i].reset();
      }
    }
  }
  begin(g, dt) {
    const a=g.animal, species=a.species.id;
    if (g.mode!=='free' || g.rig.reduced || (species!=='cockatoo' && species!=='flyingfox')) {
      if (this.actor) this.reset();
      return;
    }
    dt=g.paused || g.photo ? 0 : Math.min(dt,.05);
    this.animal(a,dt);
    this.watch(g,dt);
    let moved=false;
    for (const grip of this.loads) {
      if (!grip.root) continue;
      grip.originalY=grip.root.position.y;
      for (const load of this.loads) grip.root.position.y+=load.at(grip);
      moved=true;
    }
    if (moved) return this;
  }
  end() {
    for (const load of this.loads) load.restore();
  }
}

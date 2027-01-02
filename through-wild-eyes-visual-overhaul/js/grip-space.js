import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// The longest crossing is 3.2 m. Leave room for a body on the far side
// and for the cockatoo's off-centre beak grip. Compare actual foot positions,
// since a single branch can hold two animals and even have two site IDs.
const radius = 4.5;
const empty = [];

export class GripSpace {
  constructor(g) {
    this.g = g;
    this.rows = [];
    this.pool = [];
    this.since = -Infinity;
  }
  add(pos, kind, actor = null) {
    if (!pos || this.origin.distanceToSquared(pos) > radius * radius) return;
    const row = this.pool[this.rows.length] ??= {pos:new Vector3()};
    row.pos.copy(pos);
    row.kind = kind;
    row.actor = actor;
    this.rows.push(row);
  }
  occupant(a) {
    if (!a || a === this.player || a.parked || a.denned || a.model?.root?.visible === false) return;
    if (a.state === 'approach') {
      const target = a.approachTarget;
      const kind = target?.kind || a.contact;
      if (kind === 'top' || kind === 'bottom') this.add(target?.pos ?? target?.site?.[kind], kind);
    } else if (a.state === 'hang' || a.state === 'perch') {
      const kind = a.state === 'hang' ? 'bottom' : 'top';
      this.add(a.pos, kind, a);
      if (a.hop) this.add(a.hop.returning ? a.hop.from : a.hop.to, kind);
    }
  }
  group(list) {
    if (list) for (const m of list) if (m) this.occupant(m.a || m.actor || m);
  }
  // These resident pairs have local offsets on a common, rotated limb.
  // Read those offsets directly, even before the next scene render.
  residents(root, rigs) {
    if (!root?.visible || !rigs || this.origin.distanceToSquared(root.position) > 36) return;
    for (const item of rigs) {
      const r = (item.rig || item).root;
      if (!r.visible) continue;
      const p = this.point ??= new Vector3();
      this.add(p.copy(r.position).applyQuaternion(root.quaternion).add(root.position), 'bottom');
    }
  }
  // Short-lived shared result. Re-read moving animals for every action,
  // including arrivals while the player remains on a stationary branch.
  near(a) {
    const g = this.g;
    if (!a?.pos) return empty;
    this.player = a;
    this.origin = a.pos;
    // Pool the coordinates without retaining retired actors and their rigs.
    for (const row of this.rows) row.actor = null;
    if (g.t - this.since >= 1) this.watcher = null;
    this.rows.length = 0;
    this.occupant(g.animal);
    this.group(g.flock?.birds);
    this.group(g.kookas?.list);
    this.group(g.dragons?.list);
    this.group(g.possums?.list);
    this.group(g.ibises?.birds);
    if (g.extraOn) for (const flock of g.extraLife || empty) this.group(flock.birds);
    this.group(g.pair?.members);
    this.group(g.neighbours?.members);
    this.occupant(g.growth?.actor);
    this.occupant(g.growth?.descendant?.a);
    this.group(g.park?.visitors?.rows);
    if (g.birdLife?.phase) this.group(g.birdLife.actors);
    if (g.tour?.flock?.active) this.group(g.tour.flock.members);
    for (const m of g.kit?.items || empty) if (m.a?.model?.root?.parent) this.occupant(m.a);
    this.occupant(g.feather?.actor?.actor);
    const family = g.night?.family;
    if (family?.grip && (!family.launched || family.returned) && family.mother?.root?.visible !== false)
      this.add(family.source,'bottom');

    const fox = g.foxLife;
    if (fox?.active) {
      if (fox.nest?.root.visible) this.add(fox.nest.root.position, 'bottom');
      if (fox.river?.root.visible && !fox.river.flying) this.add(fox.river.perch.point, 'bottom');
      this.residents(fox.play?.root, fox.play?.rigs);
      this.residents(fox.nectar?.root, fox.nectar?.arms);
    }
    const rest = g.camp?.detail?.nearbySleepers?.(a.pos, radius);
    if (rest) for (const p of rest) this.add(p, 'bottom');
    return this.rows;
  }

  // One resting neighbour follows the movement with its eyes and head.
  // Never displace a companion, trigger a call or interrupt a story pose.
  react(a, hop) {
    const g = this.g;
    if (a !== g.animal || g.story || g.tour || g.rig?.reduced || g.t - this.since < 2.5) return;
    let nearest = 1.8 ** 2, watcher;
    for (const row of this.near(a)) {
      const b = row.actor;
      if (!b?.ai || b.hop || b.feedAnim || b.gift || b.socialCue || b.lookYaw) continue;
      if (b.species?.id !== 'cockatoo' && b.species?.id !== 'flyingfox') continue;
      const d = row.pos.distanceToSquared(hop.to);
      if (d < nearest) { watcher = b; nearest = d; }
    }
    if (!watcher) return;
    this.watcher = watcher;
    this.since = g.t;
    const yaw = Math.atan2(watcher.pos.x - hop.to.x, watcher.pos.z - hop.to.z) - watcher.yaw;
    this.look = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(yaw), Math.cos(yaw))));
  }
  glance(a) {
    if (a !== this.watcher) return 0;
    const t = this.g.t - this.since;
    if (t < 0 || t >= 1 || a.hop || this.g.rig?.reduced || this.g.tour || this.g.story ||
        (a.state !== 'perch' && a.state !== 'hang')) {
      this.watcher = null;
      return 0;
    }
    return this.look * Math.sin(Math.PI * t);
  }
}

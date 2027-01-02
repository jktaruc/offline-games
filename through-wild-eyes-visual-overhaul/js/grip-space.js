import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// The longest crossing is 3.2 m. Leave room for a body on the far side
// and for the cockatoo's off-centre beak grip. Compare actual foot positions,
// since a single branch can hold two animals and even have two site IDs.
const radius = 4.5;
const empty = [];

// Vertical body envelopes, in metres relative to each model's origin.
// Folded bodies stop movement. A passing wingtip is free to brush past.
const bodies = {
  top:    {r:.12, low:0, high:.32},
  bottom: {r:.095, low:-.34, high:0},
  air:    {r:.115, low:-.115, high:.115},
  walk:   {r:.125, low:0, high:.29},
  ibis:   {r:.19, low:0, high:.78},
  person: {r:.30, low:0, high:1.8},
  bike:   {r:.57, low:0, high:1.85},
  dog:    {r:.32, low:0, high:.69},
  cat:    {r:.21, low:0, high:.4},
  raptor: {r:.21, low:-.19, high:.16},
  bin:    {r:.29, low:0, high:.945},
  cone:   {r:.17, low:-.25, high:.25},
};
function bodyOf(a) {
  if (a.state==='hang') return 'bottom';
  if (a.state==='perch') return 'top';
  if (a.state==='ground' || a.state==='swim') return a.species?.id==='ibis' ? 'ibis' : 'walk';
  const t=a.approachTarget;
  if (a.state==='approach' && t?.pos && a.pos.distanceToSquared(t.pos)<.12) {
    return t.kind==='bottom' ? 'bottom' : t.kind==='top' ? 'top' : 'walk';
  }
  return 'air';
}

// Clip the movement segment to the interval with vertical overlap, then
// find the nearest horizontal separation. Ignore contacts we are leaving.
function hits(from,to,kind,p,other,paired=false) {
  const a=bodies[kind], b=bodies[other];
  const low=p.y+b.low-a.high, high=p.y+b.high-a.low;
  if (Math.min(from.y,to.y)>high || Math.max(from.y,to.y)<low) return false;
  const x=from.x-p.x,z=from.z-p.z;
  // Pip and Mum have measured bark contacts right beside their youngster.
  const r=paired ? .166 : a.r+b.r;
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  const span=dx*dx+dz*dz,dot=x*dx+z*dz;
  if (from.y>=low && from.y<=high && dot>=0 && (span || dy*(from.y-(low+high)*.5)>0)) return false;
  let t=span ? -dot/span : 0;
  if (dy) {
    const l=(low-from.y)/dy,h=(high-from.y)/dy;
    t=Math.max(0,Math.min(l,h),Math.min(t,1,Math.max(l,h)));
  } else t=Math.max(0,Math.min(t,1));
  return (x+t*dx)**2+(z+t*dz)**2 < r*r;
}

export class GripSpace {
  constructor(g) {
    this.g = g;
    this.rows = [];
    this.pool = [];
    this.since = -Infinity;
  }
  add(pos, kind, actor = null) {
    if (!pos || this.origin.distanceToSquared(pos) > this.limit) return;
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
      if (this.query !== 'branch') this.add(a.pos,bodyOf(a),a);
      if (this.query !== 'sweep') {
        if (kind === 'top' || kind === 'bottom') this.add(target?.pos ?? target?.site?.[kind], kind,a);
        else if (this.query === 'land' && kind === 'ground') this.add(target.pos,'walk',a);
      }
    } else if (a.state === 'hang' || a.state === 'perch') {
      const kind = a.state === 'hang' ? 'bottom' : 'top';
      this.add(a.pos, kind, a);
      if (a.hop && this.query !== 'sweep') this.add(a.hop.returning ? a.hop.from : a.hop.to, kind);
    } else if (this.query !== 'branch') this.add(a.pos,bodyOf(a),a);
  }
  group(list) {
    if (list) for (const m of list) if (m) this.occupant(m.a || m.actor || m);
  }
  // These resident pairs have local offsets on a common, rotated limb.
  // Read those offsets directly, even before the next scene render.
  residents(root, rigs) {
    if (!root?.visible || !rigs || this.origin.distanceToSquared(root.position) > this.limit*2) return;
    for (const item of rigs) {
      const r = (item.rig || item).root;
      if (!r.visible) continue;
      const p = this.point ??= new Vector3();
      this.add(p.copy(r.position).applyQuaternion(root.quaternion).add(root.position), 'bottom');
    }
  }
  // Short-lived shared result. Re-read moving animals for every action,
  // including arrivals while the player remains on a stationary branch.
  near(a, origin=a?.pos, query='branch', reach=radius) {
    const g = this.g;
    if (!a?.pos) return empty;
    this.player = a;
    this.origin = origin;
    this.query = query;
    this.limit = reach*reach;
    // Pool the coordinates without retaining retired actors and their rigs.
    for (const row of this.rows) row.actor = null;
    if (g.t - this.since >= 1) this.watcher = null;
    this.rows.length = 0;
    this.occupant(g.animal);
    this.group(g.flock?.birds);
    this.group(g.kookas?.list);
    this.occupant(g.kookas?.rival); // The neighbouring bird lives outside the family list.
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
      this.add(family.source,'bottom',family);

    const fox = g.foxLife;
    if (fox?.active) {
      if (fox.nest?.root.visible) this.add(fox.nest.root.position, 'bottom');
      if (fox.river?.root.visible && !fox.river.flying) this.add(fox.river.perch.point, 'bottom');
      this.residents(fox.play?.root, fox.play?.rigs);
      this.residents(fox.nectar?.root, fox.nectar?.arms);
    }
    const rest = g.camp?.detail?.nearbySleepers?.(origin, reach);
    if (rest) for (const p of rest) this.add(p, 'bottom');
    if (query !== 'branch') this.moving(g,family,fox);
    return this.rows;
  }

  moving(g,family,fox) {
    this.group(g.ducks?.birds);
    for (const chick of g.ducklings?.list || empty) this.add(chick.pos,'walk');
    if (g.camp?.active) for (const b of g.camp.fly || empty) if (b.on) this.add(b.p,'air');
    if (family?.launched && !family.returned) {
      if (family.mother.root.visible) this.add(family.source,'air',family);
      const flight=family.flight;
      if (flight?.mesh?.visible) for (const b of flight.members) if (flight.gone.has(b.i)) this.add(b.pos,'air');
    }
    if (fox?.active && fox.river?.root.visible && fox.river.flying) this.add(fox.river.focus.point,'air');
    const hunt=g.sky?.hunt?.live || g.sky?.danger;
    if (hunt) this.add(hunt.pos,hunt.kind==='cat'?'cat':'raptor');
    const h=g.eco?.humans;
    for (const p of g.life?.people || empty) if (p.m?.visible!==false) this.add(p.pos,p.b?'bike':'person');
    for (const j of h?.joggers || empty) if (j.m?.visible!==false) this.add(j.pos,'person');
    for (const d of h?.dogs || empty) {
      if (d.walker?.visible!==false) this.add(d.pos,'person');
      if (d.d?.visible!==false) this.add(d.dpos,'dog');
    }
    for (const p of h?.picnic?.people || empty) if (p.m.visible) this.add(p.m.position,'person');
    for (const m of h?.crew?.workers || empty) if (m.visible) this.add(m.position,'person');
  }
  paired(actor) {
    return !!actor && (actor===this.g.feather?.actor?.actor || actor===this.g.night?.family);
  }
  // These objects move between sessions and appear or leave with events.
  // Read their current owners so removal never leaves an invisible wall.
  props(from,to,kind) {
    const {res,eco} = this.g, h = eco?.humans, crew = h?.crew;
    for (const bin of res?.bins || empty)
      if (hits(from,to,kind,bin,'bin')) return true;
    if (crew?.grp?.visible && crew.grp.parent) {
      for (const cone of crew.cones)
        if (hits(from,to,kind,cone,'cone')) return true;
      if (crew.boxes.blocks(from,to,bodies[kind])) return true;
    }
    return !!(h?.picnic?.grp?.visible && h.picnic.grp.parent && h.picnic.boxes.blocks(from,to,bodies[kind]));
  }
  occupied(a,site) {
    if (!site || a!==this.g.animal) return false;
    const ground=site.isVector3,kind=ground?'walk':a.contact;
    const p=ground?site:site[kind];
    if (!p || !bodies[kind]) return false;
    if (this.props(p,p,kind)) return true;
    for (const row of this.near(a,p,'land'))
      if (hits(p,p,kind,row.pos,row.kind,this.paired(row.actor))) return true;
    return false;
  }
  crosses(a,from,to) {
    if (a!==this.g.animal || from.equals(to)) return false;
    const kind=bodyOf(a);
    if (this.props(from,to,kind)) return true;
    const reach=Math.max(radius, from.distanceTo(to)+2.5);
    for (const row of this.near(a,from,'sweep',reach))
      if (hits(from,to,kind,row.pos,row.kind,this.paired(row.actor))) return true;
    return false;
  }
  approachesPlayer(other,from,to) {
    const player=this.g.animal;
    if (!player || player===other || other.parked || other.denned || from.equals(to)) return false;
    if (from.distanceToSquared(player.pos)>9 && from.distanceToSquared(to)<4) return false;
    return hits(from,to,bodyOf(other),player.pos,bodyOf(player),this.paired(other));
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

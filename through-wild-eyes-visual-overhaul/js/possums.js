import { attachDens } from './ronin-wildlife/den.js?v=bba269f31e';
// AI common brushtail possums (Phase 7) and the possums' den hollows.
//
// A few neighbours live round the possum's start, each with a den hollow and a small home range: its den tree and the
// trees it can leap to from there. By day they are curled up in their dens. After dusk they come out, run the branches,
// feed and sit about, and before dawn they go home. A neighbour that finds the player possum close by in its range
// growls and rears up; if the player stays, it lunges and chases it off. That is a territorial dispute: non-graphic,
// the player is startled and loses safety. A neighbour's den is never free for the player.
//
// The park's trees are mostly well spaced, so only some pairs of trees have branches within leaping distance
// (measured from the tree models: `leapPairs`). The player's den is put on such a tree, so the story's canopy crossing
// starts next to home.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=bba269f31e';
import { makeHollows } from './sites.js?v=bba269f31e';
import { shadowNear } from './perf.js?v=bba269f31e';

const V = THREE.Vector3;
const sitesOf = (env, ti, minR = 0.02) => { const n = env.branches.local[env.trees[ti].t].length, o = []; for (let i = 0; i < n; i++) { const s = env.branches.site(ti, i); if (s && s.r >= minR) o.push(s); } return o; };
// smallest branch-to-branch gap between two trees that a possum can leap either way (not more than 1.5 m up or down)
export function treeGap(env, i, j) { let m = 1e9; const A = sitesOf(env, i), B = sitesOf(env, j); for (const a of A) for (const b of B) { if (Math.abs(a.top.y - b.top.y) > 1.5) continue; const d = a.top.distanceTo(b.top); if (d < m) m = d; } return m; }
// pairs of trees within R of centre whose branches come within `leap` m of each other
export function leapPairs(env, centre, R, leap = 3.2) {
  const T = env.trees, out = [], near = env.branches.treesNear(centre.x, centre.z, R);
  for (const i of near) for (const j of env.branches.treesNear(T[i].x, T[i].z, 20)) { if (j <= i) continue; const g = treeGap(env, i, j); if (g < leap) out.push({ a: i, b: j, gap: g }); }
  return out;
}

export class PossumNeighbours {
  constructor(env, scene, species, count, home, seed) {
    this.env = env; this.scene = scene; this.species = species; this.home = home; this.seed = seed; this.t = 0;
    const T = env.trees, dh = ti => Math.hypot(T[ti].x - home.x, T[ti].z - home.z);
    this.pairs = leapPairs(env, home, 120).sort((p, q) => Math.min(dh(p.a), dh(p.b)) - Math.min(dh(q.a), dh(q.b)));
    const p0 = this.pairs[0], first = p0 ? [dh(p0.a) <= dh(p0.b) ? p0.a : p0.b] : [];
    this.dens = makeHollows(env.branches, scene, home, 150, seed, count + 7, { types: [0, 1, 4], minS: 0.85, gap: 18, first, h: [4, 7.5] });
    attachDens(this.dens, env.branches);
    this.dens.group.name = 'possum-dens'; env.dens = this.dens.list; for (const d of env.dens) d.den = true;
    this.playerDen = env.dens[0] || null; this.crossing = p0 || null;
    this.list = [];
    for (let i = 0; i < count && i + 1 < env.dens.length; i++) {
      const d = env.dens[i + 1], a = new Animal(species, env, { ai: true, detail: 0.45 }); scene.add(a.model.root);
      a.brain = { den: d, range: this.rangeOf(d.tree), mode: 'den', t: 2 + i * 7 + Math.random() * 20, growl: 0, gT: 0, id: i, fails: 0 };
      d.occupied = true; d.owner = a; this.list.push(a); this.toDen(a);
    }
  }
  get birds() { return this.list; }
  // the den tree and the trees reachable from it by a leap (and one more leap)
  rangeOf(ti) {
    const set = new Set([ti]), env = this.env, T = env.trees; let frontier = [ti];
    for (let depth = 0; depth < 2; depth++) { const next = []; for (const t of frontier) for (const j of env.branches.treesNear(T[t].x, T[t].z, 20)) if (!set.has(j) && treeGap(env, t, j) < 3.0) { set.add(j); next.push(j); } frontier = next; }
    return set;
  }
  territory(a) { const t = this.env.trees[a.brain.den.tree]; return { x: t.x, z: t.z, r: 16 }; }
  toDen(a) { a.hop = null; a.placeOnSite(a.brain.den); a.denned = true; a.brain.mode = 'den'; a.feedT = 0; }
  reset() { for (const a of this.list) { this.toDen(a); a.brain.t = 2 + a.brain.id * 7 + Math.random() * 20; a.brain.growl = 0; } }
  hopTo(a, s) { const d = s.top.distanceTo(a.pos), f = new V().subVectors(s.top, a.pos).normalize(); a.hop = { from: a.pos.clone(), to: s.top.clone(), t: 0, dur: 0.28 + d * 0.11, arc: 0.15 + d * 0.09, site: s, bdir: Math.sign(s.dir.dot(f)) || 1 }; a.leaping = true; }
  // branches within a leap of the possum, in the trees of its range
  reachable(a, toward) {
    const out = []; for (const ti of a.brain.range) { if (this.env.branches.closed?.has(ti)) continue; for (const s of sitesOf(this.env, ti, 0.03)) { const d = s.top.distanceTo(a.pos); if (d > 0.7 && d < 3.0 && Math.abs(s.top.y - a.pos.y) < 2.2) out.push(s); } }
    if (toward) out.sort((u, v) => u.top.distanceTo(toward) - v.top.distanceTo(toward)); return out;
  }
  update(dt, cam, player, opts = {}) {
    this.t += dt; const night = !!opts.night, voices = opts.voices;
    for (const a of this.list) {
      if (a.parked) { a.model.root.visible = false; continue; }   // Sandbox: a quiet park
      const B = a.brain, I = { x: 0, y: 0, sprint: false }, far = a.pos.distanceTo(cam.position) > 120;
      const dcam = a.pos.distanceTo(cam.position); a.model.root.visible = dcam < 160; shadowNear(a, dcam); B.t -= dt;
      if (a.state === 'climb') {                                       // on the trunk: climb to a branch (or, going home, to the den)
        const homeward = !night; I.y = homeward ? Math.sign(B.den.top.y - a.pos.y) * (Math.abs(B.den.top.y - a.pos.y) > 0.3 ? 1 : 0) : (B.climbDir || 1);
        const s = a.climbM.branchAt(a, this.env);
        if (homeward && a.climb.ti === B.den.tree && Math.abs(B.den.top.y - a.pos.y) < 0.8) { this.toDen(a); }
        else if (!homeward && s && !s.hollow && a.climb.h > 2) a.act('onto');
        else if (!homeward && a.climb.h > 20) B.climbDir = -1; else if (!homeward && a.climb.h < 1) B.climbDir = 1;
      }
      else if (!night) {                                                   // day: home to the den
        if (!a.denned && !a.hop) {
          const den = B.den.top; if (a.state === 'perch' && a.site?.tree === B.den.tree && a.pos.distanceTo(den) < 3.2) { this.hopTo(a, B.den); }
          else if (a.state === 'perch' && a.site?.tree === B.den.tree) { if (a.branch.trunkNear(a, this.env)) a.act('trunk'); else if ((B.inT = (B.inT || 0) + dt) > 6) { const t = this.env.trees[B.den.tree]; a.climb = { ti: B.den.tree, ang: Math.atan2(a.pos.x - t.x, a.pos.z - t.z), h: Math.max(0.2, a.pos.y - t.y) }; a.site = null; a.state = 'climb'; B.inT = 0; } }
          else { const r = this.reachable(a, den)[0]; if (r && r.top.distanceTo(den) < a.pos.distanceTo(den) - 0.3 && B.fails < 6) this.hopTo(a, r); else if (++B.fails > 6 && far) { this.toDen(a); B.fails = 0; } else if (B.fails > 30) { this.toDen(a); B.fails = 0; } }
        }
      } else if (a.denned) { if (B.t <= 0) { a.denned = false; B.mode = 'roam'; B.t = 2; a.emit('leaveden'); } }
      else if (!a.hop && a.state === 'perch' && a.site?.hollow) { const opt = this.reachable(a); if (opt.length) this.hopTo(a, opt[Math.floor(Math.random() * opt.length)]); else { a.act('trunk'); B.climbDir = 1; } }   // out of the den: off the lip, or up the trunk
      else if (!a.hop && a.state === 'perch') {
        // territorial: a player possum close by in this possum's range
        const tr = this.territory(a), pd = player && player.species.id === 'possum' && !player.denned ? player.pos.distanceTo(a.pos) : 1e9;
        const inRange = pd < 1e8 && Math.hypot(player.pos.x - tr.x, player.pos.z - tr.z) < tr.r;
        if (inRange && pd < 3.5) {
          B.growl += dt; a.call = 1; B.gT -= dt; I.y = 0; a.feedT = 0;
          const want = Math.atan2(-(player.pos.x - a.pos.x), -(player.pos.z - a.pos.z)); a.yaw += Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)) * Math.min(1, dt * 6);
          if (B.gT <= 0) { voices?.growl?.(0.8); B.gT = 1.3; if (B.growl < 0.2) this.onEvent?.({ type: 'growl', a }); }
          if (B.growl > 2.4) { B.growl = 0; const s = this.reachable(a, player.pos)[0]; if (s && s.top.distanceTo(player.pos) < pd) this.hopTo(a, s); this.onEvent?.({ type: 'dispute', a }); B.t = 3; }
        } else {
          B.growl = Math.max(0, B.growl - dt * 1.5); a.call = 0;
          if (B.t <= 0) {                                                  // choose what to do next
            const r = Math.random();
            if (r < 0.35) { B.mode = 'feed'; a.feedT = 5 + Math.random() * 6; a.feedFrom = 'perch'; B.t = a.feedT + 1; }
            else if (r < 0.65) { B.mode = 'walk'; a.bdir = Math.random() < 0.5 ? -1 : 1; B.t = 1 + Math.random() * 3; }
            else if (r < 0.85) { const opt = this.reachable(a); if (opt.length) this.hopTo(a, opt[Math.floor(Math.random() * opt.length)]); B.mode = 'sit'; B.t = 1.5; }
            else { B.mode = 'sit'; B.t = 2 + Math.random() * 5; }
          }
          if (B.mode === 'walk' && a.feedT <= 0) I.y = 0.7;
        }
      }
      if (a.state === 'ground') { const t = this.env.trees[B.den.tree]; a.yaw = Math.atan2(-(t.x - a.pos.x), -(t.z - a.pos.z)); I.y = 1; if (Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 1.8) { this.toDen(a); } }   // fell off: run home
      if (far && !a.hop) { a.animate?.(dt, false); continue; }               // far away: hold still (cheap)
      a.update(dt, I, {}); if (a.hop === null && a.leaping) a.leaping = false;
      if (a.denned && a.site !== B.den && a.state === 'perch') a.denned = false;
      if (!a.denned && !a.hop && a.site === B.den && !night) a.denned = true;
      a.animate(dt, false);
    }
  }
}

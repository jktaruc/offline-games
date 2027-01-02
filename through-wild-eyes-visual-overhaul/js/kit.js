import { homeKey } from './wild-goals.js?v=753c2b5710';
// Chapter toolkit: sets up places, companions and events for Life Story chapters, and cleans them up afterwards.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { SPECIES } from './species.js?v=753c2b5710';
import { CAMP } from './ambient.js?v=753c2b5710';
import { attachDens } from './ronin-wildlife/den.js?v=753c2b5710';
import { makeHollows } from './sites.js?v=753c2b5710';
import { Leader, Follower, Fledge, Hanger, Walker, RingRun, chickHeads, attachPup } from './companions.js?v=753c2b5710';
import { makeFlyingFox } from './models/flyingfox.js?v=753c2b5710';
import { Ducklings, waterNear } from './ducks.js?v=753c2b5710';
import { huntPerchesNear } from './kookaburras.js?v=753c2b5710';

const V = THREE.Vector3;
export const FLOCK_HOME = { x: 290, z: 236 };

export class Kit {
  constructor(g) { this.g = g; this.items = []; }
  get env() { return this.g.env; }
  track(o) { this.items.push(o); return o; }
  reset() {
    for (const o of this.items) o.dispose?.(); this.items = [];
    for (const k of ['parent', 'mate', 'hollows', 'hollow', 'chicks', 'fledgling2', 'mother', 'pup', 'pupHanger', 'pupF', 'walkerObj', 'ringRun', 'patch', 'patch2', 'crecheSpot', 'nest', 'landSpot', 'broodAt', 'quietBank', 'skink']) this[k] = null;
    this.g.ducklings = null;
    this.env.center = { x: 130, z: 80 }; this.env.radius = 1100; this.walkerWait = 0;
  }
  // sites of one tree that are high enough to be a believable start
  treeSites(ti, kind, minH = 5) { return this.env.branches.siblings({ tree: ti, id: -1 }).filter(s => s.height > minH && s.r > 0.015); }
  bigGumNear(p, R, exclude = []) {
    const B = this.env.branches; let best = null, bd = 1e9;
    for (const ti of B.treesNear(p.x, p.z, R)) { const t = B.trees[ti]; if (!(t.t === 0 || t.t === 4) || t.s < 0.95 || exclude.includes(ti)) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < bd && this.treeSites(ti, 'top').length >= 2) { bd = d; best = ti; } }
    return best;
  }
  marker(pos) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffc928, fog: false })); m.rotation.x = Math.PI / 2; m.position.copy(pos); this.g.scene.add(m); this.track({ dispose: () => this.g.scene.remove(m) }); return m; }

  /* ---------------- cockatoo */
  fledgling() {
    const g = this.g, a = g.animal, nest = this.nest = this.bigGumNear({ x: 330, z: 225 }, 200, [g.flock.roostTree]);
    const sites = this.treeSites(nest, 'top'); a.placeOnSite(sites[0]); g.flock.reset({ ...FLOCK_HOME });
    // the parent waits on the nest tree, then moves to a neighbouring tree, then down to the nearest lawn patch
    const t = this.env.trees[nest], nb = this.env.branches.treesNear(t.x, t.z, 40).filter(ti => ti !== nest && Math.hypot(this.env.trees[ti].x - t.x, this.env.trees[ti].z - t.z) > 12).map(ti => this.treeSites(ti, 'top', 4)).find(l => l.length);
    const lawn = g.res.nearest(new V(t.x, 0, t.z), 'cockatoo', n => n.kind === 'lawn'); lawn.found = true;
    // the parent waits on the neighbouring tree; once you reach it, it leads you down to the lawn
    const stops = [{ kind: 'ground', pos: new V(lawn.x + 1.5, g.env.floor(lawn.x + 1.5, lawn.z), lawn.z), label: 'lawn' }];
    this.parent = this.track(new Leader(this.env, g.scene, SPECIES.cockatoo, stops, nb ? nb[0] : sites[sites.length - 1])); this.parent.at = 'tree';
  }
  firstDay() { const g = this.g; g.flock.reset({ ...FLOCK_HOME }); const s = g.storyDef?.start || { x: 420, z: 292 }; g.placeAtStart(g.animal, { x: s.x, z: s.z, h: 12 }); }
  atHome() { const g = this.g; g.flock.reset({ ...FLOCK_HOME }); g.placeAtStart(g.animal, { x: 300, z: 244, h: 12 }); }
  nextPlace(f) { const a = this.g.animal; let best = null, bd = 1e9; for (const l of this.g.landmarks) { if (f.places.has(l.id)) continue; const d = Math.hypot(l.x - a.pos.x, l.z - a.pos.z); if (d < bd) { bd = d; best = l; } } return best ? { x: best.x, z: best.z } : null; }
  nearestRoof() {
    const a=this.g.animal, env=this.env;
    // A polygon can wrap around an open courtyard. Guide to a point with
    // real roof contact and cache the static candidates for this chapter.
    if (!this.roofPoints) {
      this.roofPoints=[];
      for (const b of this.g.W.airColliders) {
        const x=(b.x0+b.x1)/2, z=(b.z0+b.z1)/2;
        if (env.roofAt(x,z)-env.H(x,z)>=3 && !env.overWater(x,z) &&
            Math.hypot(x-env.center.x,z-env.center.z)<env.radius-2) this.roofPoints.push({x,z});
      }
    }
    let best=null,bd=Infinity;
    for (const point of this.roofPoints) {
      const d=Math.hypot(point.x-a.pos.x,point.z-a.pos.z);
      if (d<bd) { best=point; bd=d; }
    }
    return best;
  }
  rings(n) { const a = this.g.animal; this.ringRun = this.track(new RingRun(this.env, this.g.scene, a.pos, a.yaw, n)); }
  lookout(patch) {
    const g = this.g; g.flock.reset({ ...FLOCK_HOME });
    this.patch = patch || g.res.nearest(new V(FLOCK_HOME.x, 0, FLOCK_HOME.z), 'cockatoo', n => n.kind === 'lawn'); this.patch.found = true; g.flock.forageAt(this.patch);
    const ang = Math.atan2(this.patch.z - 330, this.patch.x - 420); g.placeAtStart(g.animal, { x: this.patch.x + Math.cos(ang) * 90, z: this.patch.z + Math.sin(ang) * 90, h: 12 });
  }
  walker(bearing) {
    const p = this.patch, a = bearing ?? Math.random() * 6.28; this.walkerObj?.dispose();
    let from = { x: p.x + Math.cos(a) * 75, z: p.z + Math.sin(a) * 75 }; for (let k = 0; k < 12 && this.env.overWater(from.x, from.z); k++) { const b = a + k * 0.5; from = { x: p.x + Math.cos(b) * 75, z: p.z + Math.sin(b) * 75 }; }
    this.walkerObj = this.track(new Walker(this.env, this.g.scene, from, { x: p.x, z: p.z }, 1.5)); this.g.hud.toast('A walker is heading towards the feeding flock', 2600);
  }
  newPatch() { const g = this.g; this.patch2 = g.res.nearest(g.animal.pos, 'cockatoo', n => n.kind === 'lawn' && Math.hypot(n.x - this.patch.x, n.z - this.patch.z) > 100); if (this.patch2) this.patch2.found = true; }
  nesting() {
    const g = this.g; g.flock.reset({ ...FLOCK_HOME }); g.placeAtStart(g.animal, { x: 300, z: 244, h: 12 });
    this.hollows = makeHollows(this.env.branches, g.scene, FLOCK_HOME, 320, 4242 + (g.story?.layout ?? g.replay), 10);
    attachDens(this.hollows,this.env.branches); this.track(this.hollows);
  }
  nearestHollow() { const a = this.g.animal; let best = null, bd = 1e9; for (const h of this.hollows?.list || []) { if (!h.found) continue; const d = h.top.distanceTo(a.pos); if (d < bd) { bd = d; best = h; } } return best ? best.entrance : null; }
  revealHollows(range) {
    const g=this.g,a=g.animal,out=[];
    for(const h of this.hollows?.list || []) {
      if (h.top.distanceTo(a.pos)>=range) continue;
      h.found=true;
      let label='Hollow';
      if (this.hollow) label=this.hollow.tree===h.tree?'Your nest':'Other hollow';
      else if (g.story?.step?.id==='hollow' && range>25) {
        const food=g.res.nearest(h.top,'cockatoo',n=>n.kind==='lawn' && n.uses>0);
        if (food) label='Lawn '+Math.round(Math.hypot(food.x-h.top.x,food.z-h.top.z))+' m from hollow ·';
      }
      out.push({x:h.entrance.x,y:h.entrance.y+.3,z:h.entrance.z,kind:'hollow',label});
    }
    return out;
  }
  hollowSiteNear(p, r) { return (this.hollows?.list || []).filter(h => h.top.distanceTo(p) < r).sort((u, v) => u.top.distanceTo(p) - v.top.distanceTo(p))[0] || null; }
  atHollow(h) { if (this.hollow === h) return; this.hollow = h; this.chicks?.dispose(); this.chicks = this.track(chickHeads(this.g.scene, h)); }
  fledge() { if (!this.hollow) return; this.fledgling2 = this.track(new Fledge(this.env, this.g.scene, SPECIES.cockatoo, this.hollow)); }

  /* ---------------- flying-fox */
  creche() {
    const g = this.g; this.env.center = { x: CAMP.x, z: CAMP.z }; this.env.radius = 110;          // a young bat stays near the camp
    const s = g.camp.sites.filter(o => o.height > 5 && o.height < 13 && Math.hypot(o.bottom.x - CAMP.x, o.bottom.z - CAMP.z) < 35)[0] || g.camp.sites[0];
    g.animal.placeOnSite(s); this.crecheSite = s;
  }
  motherBack() {
    const g = this.g; g.timeCard?.('Later that night…'); g.clock.h = g.clock.sunrise - 0.6; g.applyLighting();
    // she hangs where there is room for you beside her
    const a = g.animal, cand = g.camp.sites.filter(o => o.height > 5 && o.height < 16 && o.bottom.distanceTo(a.pos) > 12 && o.bottom.distanceTo(a.pos) < 45);
    const s = cand.find(o => this.env.branches.nearest(o.bottom, 0, 3, 'bottom', 0.01, o.id)) || cand[0] || g.camp.sites[1];
    this.mother = this.track(new Hanger(this.env, g.scene, SPECIES.flyingfox, s)); g.hud.toast('Your mother is back from foraging', 2500);
  }
  firstNight() { this.g.placeAtStart(this.g.animal); }

  /* ---------------- duck (River Morning) */
  duckMorning() { const g = this.g; g.placeAtStart(g.animal); g.ducks.reset(g.duckHome); }
  // river points in the park at a distance from here, open water with room to land
  riverSpot(from, r0, r1, bank = false) {
    const g = this.g, env = this.env, ring = g.W.data.F.river.flat().filter(([x, z]) => g.W.inPark(x, z)); let best = null, bs = 1e9;
    for (const [x, z] of ring) { const d = Math.hypot(x - from.x, z - from.z); if (d < r0 || d > r1) continue;
      const p = bank ? { x, z } : waterNear(env, x, z, 16); if (!p) continue; const sc = Math.abs(d - (r0 + r1) / 2) + (bank ? 0 : 0); if (sc < bs) { bs = sc; best = p; } }
    return best;
  }
  duckLandSpot() {
    const g = this.g, a = g.animal, p = this.riverSpot(a.pos, 110, 230) || waterNear(this.env, a.pos.x + 120, a.pos.z, 120); if (!p) return;
    this.landSpot = { x: p.x, y: this.env.waterLevel, z: p.z };
    const m = this.marker(new V(p.x, this.env.waterLevel + 0.05, p.z)); m.scale.setScalar(6);
  }
  // the brood waits on the water beside a bank a short swim away
  duckBrood() {
    const g = this.g, a = g.animal, b = this.riverSpot(a.pos, 30, 80, true) || { x: a.pos.x + 30, z: a.pos.z }, p = waterNear(this.env, b.x, b.z, 20) || { x: a.pos.x + 6, z: a.pos.z };
    this.broodAt = { x: p.x, z: p.z };
    const D = new Ducklings(this.env, g.scene, 5, g.fx); D.place(p.x, p.z, a.yaw); g.ducklings = D;
    this.track({ dispose: () => { D.dispose(); if (g.ducklings === D) g.ducklings = null; } });
  }
  // a quiet bank: low enough to walk out on, with nobody about now; re-chosen if people or a dog arrive
  quiet(x, z) { const T = this.g.eco?.threats || []; return !T.some(t => Math.hypot(t.x - x, t.z - z) < (t.kind === 'dog' ? 50 : t.kind === 'crowd' ? 45 : t.kind === 'crew' ? 60 : 30)); }
  duckQuietBank(exclude) {
    const g = this.g, a = g.animal, env = this.env, ring = g.W.data.F.river.flat().filter(([x, z]) => g.W.inPark(x, z)); let best = null, bs = 1e9;
    for (const [x, z] of ring) { const d = Math.hypot(x - a.pos.x, z - a.pos.z); if (d < 35 || d > 260 || (exclude && Math.hypot(x - exclude.x, z - exclude.z) < 40)) continue;
      // a bank point you can walk out onto: dry ground within 2 m that is low enough
      let bank = null; for (let k = 0; k < 8 && !bank; k++) { const t = k * 0.785, bx = x + Math.cos(t) * 2, bz = z + Math.sin(t) * 2; if (!env.overWater(bx, bz) && env.roofAt(bx, bz) === -Infinity && env.floor(bx, bz) < env.waterLevel + 0.6) bank = { x: bx, z: bz }; }
      if (!bank || !this.quiet(bank.x, bank.z) || !waterNear(env, bank.x, bank.z, 6)) continue;
      const sc = Math.abs(d - 90); if (sc < bs) { bs = sc; best = bank; } }
    if (!best) return;
    if (this.quietMark) this.g.scene.remove(this.quietMark);
    this.quietBank = best; this.quietMark = this.marker(new V(best.x, env.floor(best.x, best.z) + 0.05, best.z)); this.quietMark.scale.setScalar(4);
  }
  /* ---------------- water dragon (Sun on the River) */
  dragonMorning() { const g = this.g; g.dragons.reset(); g.placeAtStart(g.animal); g.warmth = 26; }
  // a dog walker comes along the bank: bring the walk close (a dog off the lead), once
  dragonDog() { const g = this.g, E = g.eco; E.forced.dogs = true; E.forced.offLead = true; this.dogNear = true; this.track({ dispose: () => { delete E.forced.dogs; delete E.forced.offLead; this.dogNear = false; } }); }
  dragonDusk() { const g = this.g; g.clock.set(g.clock.sunset - 0.6, 40); g.applyLighting(); }
  sunnySpot() { const g = this.g, a = g.animal; return (g.dragons?.spots || []).filter(p => g.dragonSun(p.x, p.z)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0] || null; }
  // a tree by the water with a branch out over it (a basking and night perch)
  waterBranch() { const g = this.g, a = g.animal, env = g.env; let best = null, bd = 1e9;
    for (const ti of env.branches.treesNear(a.pos.x, a.pos.z, 120)) for (const s of env.branches.siblings({ tree: ti, id: -1 })) { if (s.r < 0.03 || s.height > 12 || s.top.y - env.waterLevel > 11) continue; let w = false; for (const r of [0, 1, 2, 3, 4]) { for (let k = 0; k < (r ? 8 : 1) && !w; k++) w = env.swimmable(s.top.x + Math.cos(k * 0.785) * r, s.top.z + Math.sin(k * 0.785) * r); if (w) break; } if (!w) continue; const d = Math.hypot(s.top.x - a.pos.x, s.top.z - a.pos.z); if (d < bd) { bd = d; best = s; } }
    return best; }
  /* ---------------- kookaburra (Home Ground) */
  // dawn in the roost tree with the family; nests unchecked, no chicks yet, the neighbour at home
  kookaDawn() {
    const g = this.g, K = g.kookas; K.reset(true); K.unhatch(); for (const n of K.nests.list) n.inspected = false; K.nest = null; g.homeGround = 55; g.sectorT = []; g.dropCatch();
    const rs = K.roostSites(), s = rs[Math.min(rs.length - 1, K.list.length)]; if (s) g.animal.placeOnSite(s); else g.placeAtStart(g.animal);
    this.track({ dispose: () => { K.unhatch(); K.placeRival(); } });
  }
  kookaDawnClock() { const g = this.g; g.clock.set(g.clock.sunrise - 0.05, g.storyDef?.scale ?? 40); g.applyLighting(); }
  // the nearest good hunting perch (one not found before, if asked): in the territory, or round about when far from it
  huntPerch(fresh = false) {
    const g = this.g, a = g.animal, K = g.kookas, L = g.rec().stats.huntPerches || [], keep = s => s.id !== a.site?.id && (!fresh || !L.includes(s.id));
    let list = Math.hypot(a.pos.x - K.home.x, a.pos.z - K.home.z) < 200 ? K.perches.filter(keep) : []; if (!list.length) list = huntPerchesNear(g.env, a.pos.x, a.pos.z, 80).filter(keep);
    return list.sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0] || null;
  }
  // put prey out in the grass in view of a perch (stories make sure there is something to hunt)
  plantNear(kind, s, life = 25) { const g = this.g; for (let k = 0; k < 14; k++) { const yaw = s.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3, d = 4.5 + (k % 4) * 1.2, x = s.top.x - Math.sin(yaw) * d, z = s.top.z - Math.cos(yaw) * d; if (g.prey.ok(x, z)) return g.prey.plant(kind, x, z, life); } return null; }
  kookaPrey() { const g = this.g, a = g.animal, s = a.state === 'perch' && a.site && !a.site.nest ? a.site : this.huntPerch(); if (!s) return; for (const k of ['beetle', 'grasshopper', 'worm']) this.plantNear(k, s, 25); }
  kookaSkink() { const g = this.g, a = g.animal, s = a.state === 'perch' && a.site && !a.site.nest ? a.site : this.huntPerch(); if (s) this.skink = this.plantNear('skink', s, 40); }
  kookaRival() { this.g.kookas.intrude(this.g.animal); }
  // weeks later: the chicks have hatched in the hollow the family chose, and the parents bring them food
  kookaHatch() { const g = this.g, K = g.kookas; g.timeCard?.('Weeks later…'); g.clock.set(9.2, g.storyDef?.scale ?? 40); g.applyLighting(); K.hatch(K.nest); g.dropCatch(); this.track({ dispose: () => K.unhatch() }); g.hud.toast('Three chicks are begging in the nest. Everyone in the family helps to feed them.', 3600); }
  sectorTarget(f) { const g = this.g, a = g.animal, K = g.kookas, done = f.kSectors || new Set(); return K.sectors.map((p, i) => ({ ...p, i })).filter(p => !done.has(p.i) && p.i !== K.sectorOf(a.pos.x, a.pos.z)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0] || null; }
  nestTarget() { const g = this.g, a = g.animal; const n = g.kookas.nests.list.filter(x => !x.inspected).sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0]; return n ? n.entrance : null; }
  /* ---------------- possum (Night Out) */
  possumNight() { const g = this.g; g.possums.reset(); g.placeAtStart(g.animal); }
  // the neighbour whose patch the chapter asks you to get past: the one whose den is nearest yours
  possumNeighbour() { const g = this.g, d0 = g.possums.playerDen; if (!d0) return g.possums.list[0] || null; return g.possums.list.slice().sort((u, v) => u.brain.den.top.distanceTo(d0.top) - v.brain.den.top.distanceTo(d0.top))[0] || null; }
  // the night has passed: the chapter moves the clock on to just before dawn
  possumDawn() { const g = this.g; g.clock.set(g.clock.sunrise - 0.8, 40); g.applyLighting(); }
  // the nearest of these possum foods in a tree with branches it can climb out on to
  possumFood(kinds) { const g = this.g, a = g.animal, ok = ti => g.env.branches.siblings({ tree: ti, id: -1 }).some(s => s.r >= 0.02 && s.height > 2.5);
    return g.res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0 && n.tree !== undefined && ok(n.tree)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0] || null; }
  freeDen() { const g = this.g, a = g.animal; return (g.env.dens || []).filter(d => !d.occupied && d !== g.possums.playerDen).sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0] || null; }
  /* ---------------- ibis (City Ibis) */
  ibisDay() { const g = this.g; g.placeAtStart(g.animal); g.ibises.reset(g.ibisHome); g.carry = null; g.showStick?.(false); }
  // a picnic on an open lawn a short walk away (stories keep the ecology quiet, so the chapter starts its own)
  ibisPicnic() {
    const g = this.g, a = g.animal, env = this.env, E = g.eco; let best = null, bs = 1e9;
    for (let k = 0; k < 120; k++) { const t = k * 2.4, r = 25 + (k % 6) * 8, x = a.pos.x + Math.cos(t) * r, z = a.pos.z + Math.sin(t) * r;
      if (!g.W.inPark(x, z) || env.overWater(x, z) || env.roofAt(x, z) > -Infinity || env.branches.treesNear(x, z, 7).length || env.floor(x, z) < env.waterLevel + 0.4) continue;
      const sc = Math.abs(r - 35); if (sc < bs) { bs = sc; best = { x, z }; } }
    if (!best) best = { x: a.pos.x + 30, z: a.pos.z };
    E.humans.clear(); E.forced.picnic = true; E.forced.picnicAt = { x: best.x, z: best.z, size: 4, from: { x: best.x + 9, z: best.z + 7 } };
    this.track({ dispose: () => { delete E.forced.picnic; delete E.forced.picnicAt; E.humans.endPicnic(); } });
  }
  atCamp() { this.g.placeAtStart(this.g.animal); }
  heat() { const g = this.g; g.timeCard?.('Midday'); g.clock.h = 13.2; g.applyLighting(); g.hud.toast('The afternoon is hot. Bats high in the sun get thirsty fast.', 3200); }
  pupStart() {
    const g = this.g; g.placeAtStart(g.animal);
    this.pup = this.track(attachPup(g.scene, g.animal, g.env.companionFox ? () => g.env.companionFox(true) : makeFlyingFox));
    const saved=g.story?.creche;
    const candidates=g.camp.sites.filter(o=>o.height>5 && o.r>=.012 &&
      !g.eco.closed.has(o.tree) && Math.hypot(o.bottom.x-CAMP.x,o.bottom.z-CAMP.z)<25);
    const same=saved && candidates.filter(o=>homeKey(g,o.tree)===saved.tree);
    const delta=o=>Math.hypot(o.bottom.x-saved.x,o.bottom.y-saved.y,o.bottom.z-saved.z);
    this.crecheSpot=(same?.length && same.sort((a,b)=>delta(a)-delta(b))[0]) || candidates[1] || candidates[0] || g.camp.sites[2];
    this.marker(this.crecheSpot.bottom.clone().add(new V(0, 0.15, 0)));
  }
  leavePup() {
    const g = this.g; this.pup?.dispose(); this.pup = null; this.pupHanger = this.track(new Hanger(this.env, g.scene, SPECIES.flyingfox, this.crecheSpot, 0.45));
    g.stageMods = {}; g.applyMods(); g.hud.toast('Your pup hangs in the crèche with the other young. You can fly lighter now.', 3000);
  }
  pupFlight() {
    const g=this.g;
    if (!g.story?.resumingLesson) {
      g.timeCard?.('Weeks later…'); g.clock.h=g.clock.sunset+.3; g.applyLighting();
    }
    this.pupHanger?.dispose(); this.pupHanger=null;
    this.pupF = this.track(new Follower(this.env, g.scene, SPECIES.flyingfox, g.animal.pos.clone(), 0.78));
    this.pupF.side=1;
    this.pupF.lesson=Math.min(120,g.story?.flags.ledMetres||0);
  }
  update(dt) {
    const g = this.g, a = g.animal;
    for (const o of [this.parent, this.mother, this.pupHanger, this.fledgling2]) o?.update(dt, a);
    this.mate?.update(dt,a);
    if (this.pupF) {
      const pup=this.pupF;
      pup.update(dt,a,{trail:2.5});
      if (g.story && a.state==='fly' && pup.a.state==='fly' && a.pos.distanceTo(pup.pos)<35) {
        const together=dt*Math.max(0,Math.min(a.speed,pup.a.speed));
        pup.lesson=g.story.flags.ledMetres=Math.min(120,pup.lesson+together);
      }
    }
    this.pup?.update(dt, g.t); this.chicks?.update(dt,g.story?.step?.id==='feed' &&
      a.pos.distanceTo(this.chicks.group.position)<9);
    if (this.walkerObj) { this.walkerObj.update(dt);
      const f = g.story?.flags; if (f && !f.alarmed && this.patch && Math.hypot(this.walkerObj.pos.x - this.patch.x, this.walkerObj.pos.z - this.patch.z) < 9) {
        g.flock.alarm(); g.hud.toast('Too late: the flock scattered. Watch for the next walker.', 3000); this.walkerObj.dispose(); this.walkerObj = null; this.walkerWait = 6; } }
    else if (this.walkerWait > 0 && (this.walkerWait -= dt) <= 0 && g.story?.step?.id === 'alarm') { g.flock.forageAt(this.patch); this.walker(); }
  }
}

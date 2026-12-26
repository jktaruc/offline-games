// AI Australian white ibis (Phase 7). They replace the shared park's placeholder ibis (hidden at runtime; the shared
// module is unchanged) and use the same Animal controller as the player ibis.
//   Each ibis strides about its lawns probing for grubs, wades the shallows, checks the bins, and at dusk flies up
//   to roost in the colony tree. They are bold with people (they step aside at a couple of metres) but run from a
//   dog, and fly up into a tree if it chases them.
//   Picnics: they wait in a ring round a seated picnic, further out the more people sit there, and walk in for the
//   crumbs when it packs up.
//   Competition: food is contested. Each ibis has a dominance score; at a bin or a patch already taken, the stronger
//   bird raises its wings, croaks and the other gives way. A player ibis that displays (Call) holds its ground.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { seeded } from './ecology.js?v=bd88f6d8a1';
import { Animal } from './movement.js?v=bd88f6d8a1';
import { shadowNear } from './perf.js?v=bd88f6d8a1';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class IbisFlock {
  constructor(env, scene, species, count, home, seed = 1) {
    this.env = env; this.home = { ...home }; this.birds = []; this.frame = 0; this.res = null; this.eco = null; this.events = []; this.roostTree = null;
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1, sprint: false };
    const r = seeded(seed * 13 + 5);
    for (let i = 0; i < count; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.45 }); scene.add(a.model.root);
      const x = home.x + (r() - 0.5) * 40, z = home.z + (r() - 0.5) * 40; a.placeOnGround(x, z, r() * 6.28);
      a.brain = { mode: 'rest', rest: 1 + r() * 6, tx: x, tz: z, node: null, dom: 0.2 + r() * 0.8, display: 0, fled: 0, id: i };
      this.birds.push(a);
    }
    // colony tree: a tall tree near the river, close to home
    let best = null, bd = 1e9; for (const ti of env.branches.treesNear(home.x, home.z, 300)) { const t = env.trees[ti]; if (t.s < 0.95 || !(t.t === 0 || t.t === 4 || t.t === 2)) continue; const d = Math.hypot(t.x - home.x, t.z - home.z) - t.s * 30; if (d < bd) { bd = d; best = ti; } }
    this.roostTree = best;
  }
  emit(type, d = {}) { this.events.push({ type, ...d }); if (this.events.length > 40) this.events.shift(); this.onEvent?.({ type, ...d }); }
  reset(home) { this.home = { ...home }; this.birds.forEach((a, i) => { const x = home.x + (i - 2) * 4, z = home.z + (i % 2) * 4; a.placeOnGround(x, z, i); Object.assign(a.brain, { mode: 'rest', rest: 1 + i, tx: x, tz: z, node: null }); a.feedT = 0; }); }
  roostPos() { if (this.roostTree === null) return null; const t = this.env.trees[this.roostTree]; return { x: t.x, z: t.z }; }
  // the AI ibis feeding at a node (it holds it until it leaves)
  holder(n) { return this.birds.find(b => b.brain.node === n && b.feedT > 0 && Math.hypot(b.pos.x - n.x, b.pos.z - n.z) < n.r + 1.5) || null; }
  // a player ibis displaying near a holder makes it give way, unless it is the stronger bird and the player is new to this
  challenge(player, n, confidence = 0) {
    const h = this.holder(n); if (!h) return 'free';
    if (h.brain.dom > 0.85 && confidence < 0.3) { h.call = 1; h.brain.display = 1.2; return 'held'; }
    this.yield(h, player.pos); return 'won';
  }
  yield(b, from) { const B = b.brain; b.feedT = 0; B.node = null; const dx = b.pos.x - from.x, dz = b.pos.z - from.z, d = Math.hypot(dx, dz) || 1; B.tx = b.pos.x + dx / d * 6; B.tz = b.pos.z + dz / d * 6; B.mode = 'walk'; B.rest = 8; B.run = true; }
  // choose something to do: grubs, the shallows, a bin with nobody near, or a wander
  pick(a) {
    const B = a.brain, res = this.res, r = Math.random(); B.node = null; B.run = false;
    if (res) {
      const near = (kinds, R) => res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0 && Math.hypot(n.x - this.home.x, n.z - this.home.z) < R);
      const list = r < 0.45 ? near(['grubs'], 220) : r < 0.65 ? near(['shallows'], 260) : r < 0.85 ? near(['bin'], 300) : [];
      if (list.length) { const n = list[Math.floor(Math.random() * list.length)]; const ang = Math.random() * 6.28, rr = Math.random() * n.r * 0.7; B.tx = n.x + Math.cos(ang) * rr; B.tz = n.z + Math.sin(ang) * rr; B.node = n; this.go(a); return; }
    }
    const ang = Math.random() * 6.28, rr = 5 + Math.random() * 30; B.tx = this.home.x + Math.cos(ang) * rr; B.tz = this.home.z + Math.sin(ang) * rr; this.go(a);
  }
  // set off for (tx, tz): walk if it is close, otherwise a short flight and a landing on dry ground beside it
  go(a) {
    const B = a.brain, env = this.env; B.best = 1e9; B.stuckT = 0;
    if (Math.hypot(B.tx - a.pos.x, B.tz - a.pos.z) < 45 || a.state !== 'ground') { B.mode = 'walk'; return; }
    let g = null; for (const r of [0, 2, 4, 6]) { for (let k = 0; k < (r ? 8 : 1) && !g; k++) { const x = B.tx + Math.cos(k * 0.785) * r, z = B.tz + Math.sin(k * 0.785) * r; if (!env.overWater(x, z) && env.roofAt(x, z) === -Infinity) g = new THREE.Vector3(x, env.floor(x, z), z); } if (g) break; }
    if (!g || !a.act('takeoff')) { B.mode = 'walk'; return; } B.site = null; B.fled = 0; B.landAt = g; B.mode = 'down';
  }
  update(dt, cam, player, opts = {}, voices) {
    this.frame++; const env = this.env, eco = this.eco, I = this.I, P = eco?.humans?.picnic, night = !!opts.night;
    this.birds.forEach((a, i) => {
      if (a.parked) { a.model.root.visible = false; return; }   // Sandbox: a quiet park
      const dc = a.pos.distanceTo(cam.position), far = dc > 100; a.model.root.visible = dc < 230; shadowNear(a, dc);
      const step = far ? 3 : 1; if ((this.frame + i) % step) return; const sdt = dt * step, B = a.brain;
      I.x = I.y = 0; I.flap = false; I.sprint = false; B.rest -= sdt; B.display = Math.max(0, B.display - sdt); if (B.display > 0) a.call = 1;
      if (a.state === 'ground') {
        // threats: a dog sends them running (and up into a tree if it chases); people only make them step aside
        const th = eco ? eco.threatNear(a.pos, 1.0) : null;
        if (th) { const dx = a.pos.x - th.x, dz = a.pos.z - th.z, d = Math.hypot(dx, dz) || 1;
          if (th.kind === 'dog' && (th.chasing || d < 6)) { a.feedT = 0; B.node = null;
            if (th.chasing || d < 3.5) { const s = env.branches.nearest(new THREE.Vector3(a.pos.x + dx / d * 15, a.pos.y + 10, a.pos.z + dz / d * 15), Math.atan2(-dx, -dz), 40, 'top', 0.025); if (s) { a.act('takeoff'); B.mode = 'tree'; B.site = s; B.rest = 20 + Math.random() * 20; this.emit('flush', { kind: 'dog', x: a.pos.x, z: a.pos.z }); } }
            else { B.tx = a.pos.x + dx / d * 12; B.tz = a.pos.z + dz / d * 12; B.mode = 'walk'; B.run = true; B.rest = 6; } }
          else if (th.kind === 'person' && d < 2.5 && a.feedT <= 0) { B.tx = a.pos.x + dx / d * 4; B.tz = a.pos.z + dz / d * 4; B.mode = 'walk'; } }
        // a picnic nearby: wait in a ring round the blanket; when it packs up, walk in for the crumbs
        if (P && (Math.hypot(P.x - this.home.x, P.z - this.home.z) < 150 || Math.hypot(P.x - a.pos.x, P.z - a.pos.z) < 200) && B.mode !== 'tree') {
          const leaving = P.state === 'leaving', crowd = P.people.filter(p => p.state === 'sit').length, ring = leaving ? 0.6 : 4 + crowd * 0.6;
          B.atPicnic = true; const ang = i * 2.4 + 0.7;
          if (B.rest <= 0 || Math.hypot(B.tx - P.x, B.tz - P.z) < ring - 0.01 || Math.hypot(B.tx - P.x, B.tz - P.z) > ring + 5.01) { const rr = leaving ? Math.random() * 2 : ring + Math.random() * 5; B.tx = P.x + Math.cos(ang + Math.random() * 0.6) * rr; B.tz = P.z + Math.sin(ang + Math.random() * 0.6) * rr; B.rest = 4 + Math.random() * 5; B.node = leaving ? P.node : null; this.go(a); }
        } else B.atPicnic = false;
        if (night && this.roostTree !== null && B.mode !== 'tree') {                      // dusk: up to the colony tree
          const sib = env.branches.siblings({ tree: this.roostTree, id: -1 }).filter(s => s.height > 6 && s.r > 0.025); const s = sib[i % Math.max(1, sib.length)];
          if (s) { a.act('takeoff'); B.mode = 'tree'; B.site = s; B.rest = 1e9; }
        } else if (B.rest <= 0 && B.mode !== 'walk' && !B.atPicnic && a.feedT <= 0) this.pick(a);       // never walks off mid-feed
        if (B.mode === 'walk' && a.feedT <= 0) {
          const dx = B.tx - a.pos.x, dz = B.tz - a.pos.z, d = Math.hypot(dx, dz), dy = wrap(Math.atan2(-dx, -dz) - a.yaw);
          I.x = Math.max(-1, Math.min(1, -dy * 2)); I.y = d > 0.4 ? (Math.abs(dy) < 1.2 ? 1 : 0.15) : 0; I.sprint = !!B.run || d > 15;
          // blocked (a trunk, a wall, deep water): close enough counts; far off, fly round; otherwise choose again
          if (d < (B.best ?? 1e9) - 0.05) { B.best = d; B.stuckT = 0; } else B.stuckT = (B.stuckT || 0) + sdt;
          if (B.stuckT > 4 && d >= 3) { B.stuckT = 0; B.best = 1e9; if (d > 12 && !B.atPicnic) this.go(a); else if (!B.atPicnic) { B.node = null; this.pick(a); } }
          else if (d < 0.5 || (a.walk < 0.01 && Math.abs(dy) < 0.3 && d < 4) || (B.stuckT > 4 && d < 3)) {
            // arrived: feed if it came for food (giving way to a stronger bird already there), otherwise stand a while
            const n = B.node, h = n && this.holder(n);
            if (h && h !== a) { if (h.brain.dom >= B.dom) { h.call = 1; h.brain.display = 1; this.yield(a, h.pos); if (voices && dc < 50) voices.croak?.(0.4); } else { this.yield(h, a.pos); a.call = 1; B.display = 1; } }
            else if (n && n.uses > 0) { a.startFeed(5 + Math.random() * 6); B.mode = 'feed'; B.rest = 8 + Math.random() * 6; if (n.kind === 'scraps' && Math.random() < 0.3) this.res.consume(n); }
            else { B.mode = 'rest'; B.rest = 3 + Math.random() * 8; if (Math.random() < 0.4) a.startFeed(3 + Math.random() * 4); }       // probe about anyway
          }
        }
        if (B.mode === 'feed' && a.feedT <= 0 && B.rest <= 3) { B.mode = 'rest'; B.node = null; }
        if (Math.random() < sdt * 0.01 && voices && dc < 50) { a.call = 1; voices.croak?.(0.3 * (1 - dc / 50)); }
      } else if (a.state === 'fly') {
        const s = B.site, tp = s ? s.top : null;
        if (tp) { const dx = tp.x - a.pos.x, dz = tp.z - a.pos.z, d = Math.hypot(dx, dz), dy = wrap(Math.atan2(-dx, -dz) - a.yaw);
          I.x = Math.max(-1, Math.min(1, -dy * 1.6)); I.y = Math.max(-1, Math.min(1, (tp.y + Math.min(12, d * 0.25) - a.pos.y) * 0.2)); I.flap = a.pos.y < tp.y + 2 || a.speed < 9 || (this.frame % 80) < 30;
          if (d < 30) { if (!a.act('perchAt', { site: s })) { B.site = null; } } }
        else if (!B.landAt) { I.flap = true; B.fled += sdt; if (B.fled > 6) { const g = a.groundSite(); if (g) a.act('landAt', { pos: g }); } }   // fleeing with nowhere in mind: land after a while
      } else if (a.state === 'perch') {
        if (!night && B.rest > 1e8) B.rest = Math.random() * 20;          // morning at the roost
        if (night && this.roostTree !== null && a.site?.tree !== this.roostTree && B.rest < 1e8) {       // night away from the colony: join it
          const sib = env.branches.siblings({ tree: this.roostTree, id: -1 }).filter(s => s.height > 6 && s.r > 0.025); const s = sib[i % Math.max(1, sib.length)];
          if (s && a.act('takeoff')) { B.mode = 'tree'; B.site = s; B.rest = 1e9; } }
        // come down from the tree when the coast is clear (and in the morning)
        if (!night && B.rest <= 0) { const g = new THREE.Vector3(this.home.x + (Math.random() - 0.5) * 30, 0, this.home.z + (Math.random() - 0.5) * 30); g.y = env.floor(g.x, g.z); a.act('takeoff'); B.site = null; B.fled = 0; B.landAt = g; B.mode = 'down'; B.node = null; }
      }
      if (a.state === 'fly' && B.mode === 'down' && B.landAt) { const g = B.landAt, d = Math.hypot(g.x - a.pos.x, g.z - a.pos.z); const dy = wrap(Math.atan2(-(g.x - a.pos.x), -(g.z - a.pos.z)) - a.yaw); I.x = Math.max(-1, Math.min(1, -dy * 1.6)); I.flap = a.pos.y < g.y + 6; if (d < 25) { a.act('landAt', { pos: g }); B.landAt = null; if (B.node) { B.mode = 'walk'; B.best = 1e9; B.stuckT = 0; } else { B.mode = 'rest'; B.rest = 3; } } }
      a.update(sdt, I, { assist: true, meters: false });
      a.events.length = 0;
      a.animate(sdt, false);   // (far birds already update every third frame; the old extra check froze all but the first)
    });
  }
}

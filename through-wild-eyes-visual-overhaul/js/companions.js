import {stopSocial} from './wild-temper.js?v=dd21c0949f';
import {clearGesture,sideOf} from './ronin-wildlife/family-motion.js?v=dd21c0949f';
import { familyPortrait } from './portrait.js?v=dd21c0949f';
import { Company } from './wild-company.js?v=dd21c0949f';
import { manual } from './wild-family.js?v=dd21c0949f';
import { nestling } from './ronin-wildlife/small-animals.js?v=dd21c0949f';
// Companions and life events used by Life Story chapters. AI animals here use the same Animal controller and
// movement components as the player; only the decision-making differs.
//   Leader   a parent cockatoo that waits for you, then moves on through a list of stops (branch or ground)
//   Follower a mate (cockatoo) or a young flying-fox that stays near you, perching or hanging where you do
//   Fledge   a chick leaving its hollow for the first time
//   Hanger   a still, hanging flying-fox (a mother at the crèche, a pup left there)
//   Walker   a person walking towards a spot (a disturbance a lookout should warn about)
//   RingRun  a short agility course of rings between trees
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makePerson, animatePerson } from '../../parramatta-park-v3/js/player.js';
import { Animal, TREE_H, CROWN_R } from './movement.js?v=dd21c0949f';

const V = THREE.Vector3;
const I0 = () => ({ x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1 });
// fly an AI animal towards a point (shared steering, as for the flock)
function steer(a, tp, I, t, level = false) {
  const dx = tp.x - a.pos.x, dz = tp.z - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
  I.x = Math.max(-1, Math.min(1, -dy * 1.8)); I.y = Math.max(-1, Math.min(1, (tp.y + (level ? 0 : Math.min(15, d * 0.25)) - a.pos.y) * 0.15));
  I.flap = a.pos.y < tp.y + 3 || a.speed < a.species.flight.cruise * 0.65 || (Math.floor(t * 1.5) % 3) === 0; return d;
}
function relative(scene, species, env, size) {
  const model=familyPortrait(scene,species,size<.9);
  return new Animal(species,env,{ai:true,detail:.6,model});
}
function setSize(a, k) { a.model.root.scale.setScalar(k); a.sizeK = k; }

export class Leader {
  constructor(env, scene, species, stops, startSite, size = 1) {
    this.env = env; this.a = relative(scene,species,env,size); scene.add(this.a.model.root); this.scene = scene; setSize(this.a, size);
    this.a.placeOnSite(startSite); this.stops = stops; this.i = -1; this.at = 'start'; this.t = 0;
  }
  get pos() { return this.a.pos; }
  // stops: [{ kind:'perch', site } | { kind:'ground', pos, label }]; moves on when the player is close
  update(dt, player) {
    const a = this.a, I = I0(); this.t += dt;
    const rest = a.state === 'perch' || a.state === 'ground';
    if (rest && this.i < this.stops.length - 1 && player.pos.distanceTo(a.pos) < 9 && (this.wait = (this.wait || 0) + dt) > 1.5) { this.wait = 0; this.i++; a.act('takeoff'); this.at = 'moving'; }
    if (a.state === 'fly') { const s = this.stops[this.i], tp = s.kind === 'perch' ? s.site.top : s.pos, d = steer(a, tp, I, this.t);
      if (d < 30) { if (s.kind === 'perch') a.act('perchAt', { site: s.site }); else a.act('landAt', { pos: s.pos }); } }
    if (a.state === 'perch' || a.state === 'ground') { const s = this.stops[this.i]; if (s && this.at === 'moving') this.at = s.label || s.kind; }
    a.feedAnim = a.state === 'ground' ? 0.6 + 0.4 * Math.sin(this.t * 2) : 0;
    a.update(dt, I, { assist: true }); a.animate(dt, false);
  }
  dispose() { this.scene.remove(this.a.model.root); }
}

export class Follower {
  constructor(env, scene, species, near, size = 1) {
    this.env = env; this.a = relative(scene,species,env,size); scene.add(this.a.model.root); this.scene = scene; setSize(this.a, size);
    const k = this.a.contact, s = env.branches.nearest(near, 0, 30, k, 0.01); if (s) this.a.placeOnSite(s); else this.a.placeOnGround(near.x + 1, near.z, 0);
    this.t = 0; this.cool = 0; this.flown = 0;
  }
  get pos() { return this.a.pos; }
  update(dt, player, intent) {
    const a = this.a, I = I0(), env = this.env, k = a.contact; this.t += dt; this.cool -= dt;
    if(a.species.id==='flyingfox') {
      // A pup still learning the route checks back more often.
      const learning=this.lesson==null ? 0 : Math.max(0,1-this.lesson/120);
      a.listenSide=sideOf(a,player.pos)*(.67+.33*learning);
      a.lookYaw=-a.listenSide*learning*(.28+.24*Math.sin(this.t*4.3));
    }
    const guide=intent?.guide;
    if (guide?.active) {
      const waiting=(a.state==='ground' && guide.ground && a.pos.distanceTo(guide.ground)<3) ||
        (a.state==='hang' && guide.site && a.site?.tree===guide.site.tree);
      if (!waiting && ['perch','hang','ground'].includes(a.state)) a.act('takeoff');
      const normal=a.F;
      if (a.state==='fly') {
        this.flown+=a.speed*dt;
        const d=steer(a,guide.point,I,this.t,true);
        // A flying fox drops from its branch and turns wide. Use a brisker
        // flap to open a visible lead, easing off near the moving aim point.
        // Apply it only to this animal, never the species or player.
        if (a.species.id==='flyingfox' && !guide.site && !guide.returning && d>6) {
          const pace=this.guidePace??={...normal};
          pace.cruise=Math.min(normal.max,normal.cruise+Math.min(1.5,(d-6)*.2));
          a.F=pace;
        }
        if (d<19 && guide.ground) a.act('landAt',{pos:guide.ground});
        else if (d<19 && guide.site) a.act('perchAt',{site:guide.site});
      }
      a.update(dt,I,{assist:true});a.F=normal;a.animate(dt,false);
      return;
    }
    const chasing=this.chase>0 && player.state==='fly' && !intent?.avoidGround && !intent?.leader;
    const pr = player.state === 'perch' || player.state === 'hang', d = a.pos.distanceTo(player.pos);
    if ((a.state === 'perch' || a.state === 'hang' || a.state === 'ground') && this.cool < 0) {
      const regroup=intent && ((pr && (a.site?.tree!==player.site?.tree || d>8)) ||
        (player.state==='ground' && a.state!=='ground' && !intent.avoidGround));
      if (regroup || (chasing && this.chase>(this.side>0?.12:.29)) || (player.state === 'fly' && d > 6) || (pr && d > 12) || (player.state === 'ground' && d > 12)) { a.act('takeoff'); this.cool = 2; }
    }
    if (a.state === 'fly') {
      this.flown += a.speed * dt;
      let tp = player.pos.clone(); if (player.state === 'fly') { const side = this.side || 1;
        if(chasing) {
          // Always steer to a point ahead. To let the other animal pass,
          // ease off the wing beats instead of turning back into its path.
          const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
          const lead=(player.pos.x-a.pos.x)*sin+(player.pos.z-a.pos.z)*cos;
          const arc=Math.sin(this.chase*1.05)*side;
          const lane=side*(1.14+.3*(1-arc*arc));
          const ahead=Math.max(7,lead+7);
          tp.x+=-sin*ahead+cos*lane;
          tp.z+=-cos*ahead-sin*lane;
          tp.y+=.3+.38*arc;
          steer(a,tp,I,this.t,true);
          const normal=a.F,pace=this.chasePace??={...normal};
          const goal=player.speed+Math.min(4.5,Math.max(-3,(3.7+3.55*arc-lead)*1.2));
          pace.cruise=Math.min(normal.max,Math.max(normal.min,goal));
          pace.glide=pace.cruise;
          const lift=player.vy+1.55*(tp.y-a.pos.y);
          I.y=Math.max(-1,Math.min(1,lift/(lift<0?normal.dive:normal.climb)));
          I.flap=lift>-.5 || (goal>a.speed+.6 && lift>-1.3);
          a.F=pace;
          try {a.update(dt,I,{assist:true});} finally {a.F=normal;}
          a.animate(dt,false);
          return;
        }
        const trail=intent?.trail??4;
        tp.x += Math.sin(player.yaw)*trail + 3*side*Math.cos(player.yaw);
        tp.z += Math.cos(player.yaw)*trail - 3*side*Math.sin(player.yaw);
        if (intent?.aim) {
          const dx=intent.aim.x-player.pos.x,dz=intent.aim.z-player.pos.z;
          const factor=Math.min(1,16/(Math.hypot(dx,dz)||1));
          tp.x=player.pos.x+dx*factor;tp.z=player.pos.z+dz*factor;
        }
      }
      const dd = steer(a, tp, I, this.t);
      if (pr && dd < 25) { let s = env.branches.nearest(player.pos, player.yaw, 8, k, 0.01, player.site?.id);
        if (intent?.site?.tree===player.site?.tree && intent?.site) s=intent.site;
        else if (this.side && player.site?.dir && !player.site.hollow) {
          const offset = this.side * 0.48, site = player.site;
          s = {...site, top:site.top.clone().addScaledVector(site.dir,offset), bottom:site.bottom.clone().addScaledVector(site.dir,offset)};
        } if (s) a.act('perchAt', { site: s }); }
      else if (player.state === 'ground' && dd < 20 && k === 'top' && !intent?.avoidGround) a.act('landAt', { pos: intent?.ground || new V(player.pos.x + 1.2, env.floor(player.pos.x + 1.2, player.pos.z + 0.6), player.pos.z + 0.6) });
    }
    a.update(dt, I, { assist: true }); a.animate(dt, false);
  }
  dispose() { this.scene.remove(this.a.model.root); }
}

export class Fledge {
  constructor(env, scene, species, hollow) {
    this.env = env; this.scene = scene; this.a = relative(scene,species,env,.82); scene.add(this.a.model.root); setSize(this.a, 0.82);
    this.a.state = 'fly'; this.a.pos.copy(hollow.entrance).addScaledVector(new V(Math.sin(hollow.yaw), 0, Math.cos(hollow.yaw)), 0.3); this.a.yaw = hollow.yaw + Math.PI; this.a.speed = 4; this.a.vy = 1.5; this.a.boost = 1;
    this.target = env.branches.nearest(new V(this.a.pos.x - Math.sin(hollow.yaw + Math.PI) * 18, this.a.pos.y, this.a.pos.z - Math.cos(hollow.yaw + Math.PI) * 18), hollow.yaw + Math.PI, 30, 'top', 0.015);
    this.t = 0; this.landed = false;
  }
  get pos() { return this.a.pos; }
  update(dt) {
    const a = this.a, I = I0(); this.t += dt;
    if (a.state === 'fly' && this.target) { const d = steer(a, this.target.top, I, this.t); if (d < 20) a.act('perchAt', { site: this.target }); }
    if (a.state === 'perch') this.landed = true;
    a.update(dt, I, { assist: true }); a.animate(dt, false);
  }
  dispose() { this.scene.remove(this.a.model.root); }
}

// Begging is separate from accepting a portion. Only a successful delivery
// starts the open, swallow and settle sequence on one sibling at a time.
export function chickHeads(scene,hollow) {
  const g=new THREE.Group();
  const grain=new THREE.Mesh(new THREE.SphereGeometry(.005,8,6),
    new THREE.MeshStandardMaterial({color:0xe0a64d,roughness:.8}));
  grain.name='Hollow meal';
  grain.visible=false;
  for (const side of [-1,1]) {
    const h=nestling(true);
    h.rotation.y=Math.PI;
    h.position.set(side*.033,0,.02);
    g.add(h);
  }
  g.position.copy(hollow.entrance); g.rotation.y=hollow.yaw+Math.PI; scene.add(g);
  let time=0, age=Infinity, recipient=0;
  const ease=THREE.MathUtils.smoothstep;
  return {
    group:g,
    receive(count) {
      age=0;
      recipient=(count-1)%2;
      g.children[recipient].children[0].add(grain);
      grain.visible=false;
    },
    update(dt,begging) {
      time+=dt; age+=dt;
      const busy=age<1.25;
      const take=busy ? ease(age,0,.23)*(1-ease(age,.38,.65)) : 0;
      const gulp=busy ? ease(age,.44,.64)*(1-ease(age,.64,1.15)) : 0;
      grain.visible=take>.005;
      if(grain.visible) {
        grain.position.set(0,.005,-.025+.016*ease(age,.29,.61));
        grain.scale.set(take,.74*take,1.3*take);
      }
      g.children.forEach((c,i)=>{
        const phase=time*(8.3+i*.65)+i*2.4;
        const eating=busy && i===recipient;
        const reach=eating ? take : begging ? Math.max(0,Math.sin(phase))*(busy ? .23 : 1) : 0;
        const nod=eating ? gulp : 0;
        const glance=busy && !eating ? (i===0?1:-1)*(take+gulp) : 0;
        c.rotation.set(.11*Math.sin(time*3+i*2.1)-.25*reach+.18*nod,
          Math.PI+.29*glance,.045*Math.sin(phase*.46));
        c.position.y=(i?-.01:0)+reach*.021-.006*nod;
        c.position.z=.02+.008*reach;
        c.children[0].rotation.x=-.61*reach;
      });
    },
    dispose() {
      scene.remove(g);
      grain.geometry.dispose(); grain.material.dispose();
      grain.removeFromParent();
      g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
  };
}

export class Hanger {
  constructor(env, scene, species, site, size = 1) { this.a = relative(scene,species,env,size); scene.add(this.a.model.root); this.scene = scene; setSize(this.a, size); this.a.placeOnSite(site); this.site = site; }
  get pos() { return this.a.pos; }
  set visible(v) { this.a.model.root.visible = v; }
  update(dt) { this.a.update(dt, I0(), {}); this.a.animate(dt, false); }
  dispose() { this.scene.remove(this.a.model.root); }
}

// Keep the pup on the same side of the chest as the mother rotates
// around her ankles. The root stays owned by the original story actor.
export function attachPup(scene,mother,makeModel) {
  const m=makeModel(), root=m.root, chest=mother.model.spine;
  root.scale.setScalar(.42); mother.model.root.add(root);
  const tuck=new THREE.Euler(), local=new THREE.Quaternion();
  let suspended=+(mother.state==='hang'), heard=-10;
  // A carried newborn holds on through the whole flight. Suppress the
  // independent adult scratching, one-foot and wing-stretch routines.
  const cuddle={listen:0,groom:0,stretch:0,resting:0};
  return {m,
    update(dt,t) {
      const sway=.012*Math.sin(3.7*t)+.008*Math.sin(6.1*t);
      if(chest) {
        // Folded wings add thickness to the resting chest. Follow the
        // actual angle through release rather than switching on the state.
        const fold=THREE.MathUtils.smoothstep(-chest.rotation.x,.64,1.48);
        root.position.set(.006,-.045-.024*fold,-.065*chest.scale.z)
          .applyQuaternion(chest.quaternion).add(chest.position);
        local.setFromEuler(tuck.set(1.31+.09*fold+sway,Math.PI-.18,.038*Math.sin(2.6*t)));
        root.quaternion.multiplyQuaternions(chest.quaternion,local);
      } else {
        suspended=THREE.MathUtils.damp(suspended,+(mother.state==='hang'),9,dt);
        root.position.set(0,-.05-.13*suspended,.02+.01*suspended);
        root.rotation.set(Math.PI*suspended,0,sway);
      }
      if(mother.call>.6 && t-heard>1.45)heard=t;
      const quiet=mother.env?.reducedMotion, resting=mother.state==='hang';
      const answer=resting && !quiet ? Math.sin(Math.PI*THREE.MathUtils.clamp((t-heard-.18)/.74,0,1))**2 : 0;
      cuddle.listen=-.81*answer;
      // Open the wrap enough to free the ear briefly at peak attention.
      cuddle.resting=(resting ? mother.dayRoost ? .85 : .32 : .91)*Math.max(0,1-1.8*answer);
      m.pose({dt,time:t,mode:'hang',flapping:false,spread:0,flip:0,roll:0,pitch:0,
        first:false,dayRoost:mother.dayRoost,social:cuddle,reduced:quiet,
        look:resting ? -.48*answer+(quiet ? 0 : .085*Math.sin(t*2)) : 0});
    },
    dispose(){root.removeFromParent();}
  };
}

export class Walker {
  constructor(env, scene, from, to, speed = 1.3) {
    this.env = env; this.scene = scene; this.m = makePerson({ shirt: 0x3d6b4f, pants: 0x2c2f36, hair: 0x3a2a1e, skin: 0xc99a76 }); scene.add(this.m);
    this.pos = new V(from.x, env.H(from.x, from.z), from.z); this.to = new V(to.x, 0, to.z); this.v = speed; this.phase = 0; this.done = false;
  }
  update(dt) {
    const dx = this.to.x - this.pos.x, dz = this.to.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { this.done = true; this.phase += 0; } else { this.pos.x += dx / d * this.v * dt; this.pos.z += dz / d * this.v * dt; this.phase += this.v * dt / 1.4 * Math.PI; }
    this.pos.y = this.env.H(this.pos.x, this.pos.z); this.m.position.copy(this.pos); this.m.rotation.y = Math.atan2(-dx, -dz) + Math.PI; animatePerson(this.m, this.phase, this.done ? 0 : this.v, 'walk');
  }
  dispose() { this.scene.remove(this.m); }
}

export class RingRun {
  // n rings laid along a line ahead of `from`, weaving between nearby trees
  constructor(env, scene, from, yaw, n = 4) {
    this.env = env; this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.rings = [];
    // a ring must not sit in a trunk, a crown or a roof: try nearby positions and heights until it is in open air
    const clear = (x, y, z) => {
      // keep clear of roofs over the ring and around it (buildings have parts of different heights)
      for (let k = 0; k < 9; k++) { const t = k / 8 * Math.PI * 2, r = k === 8 ? 0 : 6, rx = x + Math.cos(t) * r, rz = z + Math.sin(t) * r, rf = env.roofAt(rx, rz); if (rf > -Infinity && y < rf + 3.5) return false; }
      for (const ti of env.branches.treesNear(x, z, 16)) { const t = env.trees[ti], d = Math.hypot(x - t.x, z - t.z), th = TREE_H[t.t] * t.s, R = CROWN_R[t.t] * t.s;
        if (d < 3.4 && y < t.y + th) return false; if (d < R + 2.6 && Math.abs(y - (t.y + th * 0.72)) < R * 0.55 + 2.6) return false; }
      return true;
    };
    let x = from.x, z = from.z, yaw0 = yaw;
    for (let i = 0; i < n; i++) {
      let a = yaw0, y = 0, ok = false; const h0 = 5 + (i % 3) * 3;
      for (const dj of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) { for (const L of [28, 22, 34]) { for (const dh of [0, 3, 6]) {
        const aa = yaw0 + (i % 2 ? 0.35 : -0.35) + dj, xx = x - Math.sin(aa) * L, zz = z - Math.cos(aa) * L, yy = Math.max(env.floor(xx, zz), env.overWater(xx, zz) ? env.waterLevel : -1e9) + h0 + dh;
        if (clear(xx, yy, zz)) { a = aa; y = yy; x = xx; z = zz; ok = true; break; } } if (ok) break; } if (ok) break; }
      if (!ok) { a = yaw0 + (i % 2 ? 0.35 : -0.35); x -= Math.sin(a) * 28; z -= Math.cos(a) * 28; y = Math.max(env.floor(x, z), env.overWater(x, z) ? env.waterLevel : -1e9) + h0 + 6; }
      yaw0 = a - (i % 2 ? 0.35 : -0.35);
      const m = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.12, 8, 36), new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.9, fog: false }));
      const nx = -Math.sin(a), nz = -Math.cos(a); m.position.set(x, y, z); m.rotation.y = Math.atan2(nx, nz); this.g.add(m);
      this.rings.push({ m, c: new V(x, y, z), n: new V(nx, 0, nz), done: false });
    }
  }
  next() { return this.rings.find(r => !r.done) || null; }
  update(a, prev) {
    for (const r of this.rings) { if (r.done) continue; const s0 = r.n.dot(new V().subVectors(prev, r.c)), s1 = r.n.dot(new V().subVectors(a.pos, r.c));
      if (Math.sign(s0) !== Math.sign(s1) && a.pos.distanceTo(r.c) < 2.6) { r.done = true; r.m.material.color.set(0x7ee08a); return true; } }
    return false;
  }
  get complete() { return this.rings.every(r => r.done); }
  dispose() { this.scene.remove(this.g); }
}

// Free Roam call. Keep the two neighbours alive across repeated calls, and
// reserve different grip points on the player's actual branch at touchdown.
export class Pair {
  constructor(g) { this.g = g; this.pool = new Map(); }
  clear() {
    const signals=this.g.communication;
    if(signals?.chase)signals.chase=null;
    if(signals?.forCompany?.(this.company))signals.cancel();
    stopSocial(this.company);
    this.company?.rescue?.pause(false);
    if (this.members) clearGesture(this.g.animal);
    this.members?.forEach(m=>{clearGesture(m.a);m.dispose();});
    this.members = null;
    if (this.g.dyn?.cur?.family || this.g.dyn?.cur?.scout) this.g.dyn.clearCard();
    this.company=null;
  }
  call(player) {
    const g = this.g, id = player.species.id;
    if (this.members) { this.clear(); g.hud.toast('The pair drifts away'); return; }
    g.growth?.clear();
    if (!this.pool.has(id)) this.pool.set(id, [-1,1].map(side => {
      const m = new Follower(g.env,g.scene,player.species,player.pos,0.94);
      m.side = side;
      return m;
    }));
    this.members = this.pool.get(id);
    for (const m of this.members) {
      const a = m.a;
      g.scene.add(a.model.root);
      a.state='fly'; a.approach=null; a.site=null; a.yaw=player.yaw;
      a.pos.copy(player.pos); a.pos.x+=m.side*6; a.pos.y+=3; a.pos.z+=5;
      a.speed=a.F.cruise; a.vy=0; a.boost=0; a.events.length=0;
      a.animate(0.01,false);
    }
    this.flown=false;
    this.company=new Company(g,this.members);
    const [scout,companion]=this.company.profiles;
    g.hud.toast(scout.name+' scouts ahead. '+companion.name+' follows close.',2600);
  }
  update(dt, player) {
    if (!this.members) return;
    const signals=this.g.communication;
    signals?.fly(dt);
    for(const member of this.members)member.chase=signals?.chase?.elapsed||0;
    this.company.update(dt,player);
    if (!manual(this.g)) {this.flown=false;return;}
    if (player.state==='fly' && this.members.every(m=>m.a.state==='fly')) this.flown=true;
    if (this.flown && player.site && this.members.every(m=>m.a.site?.tree===player.site.tree && m.a.state===player.state)) {
      this.flown=false;
      const g=this.g, stats=g.rec().stats;
      stats.sharedRoosts=(stats.sharedRoosts||0)+1;
      this.company.together();
      g.addXP('social');
      if (!this.company.rescue && !this.company.trip && g.t-(this.company.returnedAt??-Infinity)>3.5) g.hud.toast('Together again in the same tree');
    }
  }
}

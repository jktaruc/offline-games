import { feedingSpray } from './film-bats.js?v=962e692c3f';
import { wildlifeMesh } from './models/coat.js?v=962e692c3f';
// A player-led flight. Use the Story counters from real feeds and pollination,
// the branch index for grip, and the existing OSM corridor for navigation.
import { routePoints } from './riverfront-data.js?v=962e692c3f';
import { CAMP } from './ambient.js?v=962e692c3f';
import { Story } from './story.js?v=962e692c3f';

const range = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
const clamp = (x) => Math.min(1, Math.max(-1, x));

// Head across the water before turning upstream. The first ordinary
// upriver target was almost exactly behind the animal, so a few degrees
// of drift could send a player towards the gallery rather than the river.
export function returnCourse(points, level) {
  const turn = {x:986, z:115, y:level+38, radius:21};
  return [turn, ...[14, 12, 10, 7, 5, 3, 1].map(i => points[i])];
}

export class Dusk {
  constructor(g) {
    const a = g.animal;
    this.g = g;
    this.assist = false;
    g.res.place(71230, g.anchors());
    g.placeAtStart(a);
    this.home = a.site;
    this.startDistance = a.dist;
    a.energy = 100;
    a.feedT = 0;
    a.roll = a.pitch = a.flip = a.flare = 0;
    g.lastBlossomTree = null;
    g.senseReady = 0;
    g.feeding = null;
    g.needs.set('off');
    g.clock.set(g.clock.sunset - 0.18, 0);
    g.stageMods = { size: .88, cruise: 2.13, climb: 1.65, turn: 1.15 };
    g.rig.set('third');
    g.rig.pos = null;
    g.rig.pitch = 0.09;
    g.rig.zoom = 1;
    const points = routePoints.map(([x, z, h, text]) => ({ x, z, y: g.env.waterLevel + h, text }));
    const blooms = g.res.nodes
      .filter((n) => n.kind === 'blossom' && !n.dormant && n.uses > 0)
      .map(
        (n) =>
          g.branches
            .siblings({ tree: n.tree, id: -1 })
            .filter((s) => s.height > 5 && s.r > 0.018)
            .sort((a, b) => b.height - a.height)[0],
      )
      .filter(Boolean);
    this.blooms=blooms;
    this.nodes=new Map(g.res.nodes.filter(n=>n.kind==='blossom').map(n=>[n.tree,n]));
    const closest = (p, exclude) =>
      blooms
        .filter((s) => !exclude || range(s.bottom, exclude.bottom) > 64)
        .sort((a, b) => range(a.bottom, p) - range(b.bottom, p))[0];
    this.first = closest(points[1]);
    this.second = closest(points[3], this.first);
    const outbound = points.slice(5, 16),
      city = points[17];
    const steps = [
      {
        id: 'leave',
        text: 'It’s your first flight. Carry pollen between two gums, then fly home to Mum.',
        check: () => a.state === 'fly',
      },
      { id: 'scent', text: 'Use Sniff to find a flowering gum.', check: (f) => f.sensed },
      {
        id: 'nectar',
        text: 'Follow the arrow to the flowers. Guide can help you steer.',
        check: (f) => f.fedBlossom > 0,
      },
      {
        id: 'carry',
        text: 'Feed at another gum to help it grow seeds.',
        check: (f) => f.pollinated > 0,
        start: () => {
          if (g.lastBlossomTree === this.second.tree) this.second = this.first;
        },
      },
      {
        id: 'bend',
        text: 'Fly downriver to Powerhouse with the group or on your own.',
        check: () => this.pass(outbound),
      },
      {
        id: 'city',
        text: 'Climb to see the white lattice of Powerhouse Parramatta.',
        check: () => {
          return a.state === 'fly' && range(a.pos, city) <= 69 && a.pos.y >= g.env.waterLevel + 14;
        },
      },
      {
        id: 'home',
        text: 'Turn upriver. Use Call to hear Mum reply.',
        check: () => {
          if (range(a.pos, CAMP) < CAMP.r && a.state === 'hang') return true;
          this.pass(this.back);
          return false;
        },
        start: () => {
          // Follow the river through the first two bends before descending.
          // A straight line from the gallery cuts the inside of the bank.
          this.back = returnCourse(points, g.env.waterLevel);
        },
      },
    ];
    this.outbound = outbound;
    this.city = city;
    g.storyDef = { id: 'dusk', title: 'A Night to Remember', scale: 0, steps };
    g.story = new Story(g, g.storyDef);
    g.storyT0 = g.t;
    for (const step of steps) step.target = () => this.point();
    this.face(this.first.bottom);
    g.hud.tipClose();
  }
  face(p) {
    const a = this.g.animal;
    a.yaw = a.faceYaw = Math.atan2(a.pos.x - p.x, a.pos.z - p.z);
  }
  pass(route) {
    const a = this.g.animal;
    if (a.state !== 'fly') return false;
    // A wide catchment permits cutting corners or recovering after a missed bend.
    const i = route.findIndex((p) => range(a.pos, p) < (p.radius ?? 68));
    if (i >= 0) route.splice(0, i + 1);
    return !route.length;
  }
  get step() {
    return this.g.story?.step?.id;
  }
  // A stripped or fenced gum is never credited. Retain the first
  // meal while picking the nearest remaining branch for the second.
  recover() {
    const key=this.step==='nectar'?'first':this.step==='carry'?'second':null;
    if(!key || this.g.animal.feedT>0) return;
    const {g}=this;
    const available=s=>{
      const node=this.nodes.get(s.tree);
      return node?.uses>0 && !node.dormant && !g.branches.closed?.has(s.tree) &&
        s.tree!==g.lastBlossomTree;
    };
    if(available(this[key])) return;
    const choices=this.blooms.filter(available);
    if(!choices.length) return;
    this[key]=choices.reduce((a,b)=>range(a.bottom,g.animal.pos)<range(b.bottom,g.animal.pos)?a:b);
  }
  get site() {
    if (this.step === 'nectar') return this.first;
    if (this.step === 'carry') return this.second;
    if (this.step === 'home' && !this.back.length) return this.home;
    return null;
  }
  point() {
    if (this.step === 'bend') return this.outbound[0];
    if (this.step === 'city') return this.city;
    if (this.step === 'home') return this.back[0] || this.home.bottom;
    return this.site?.bottom || null;
  }
  // The 81 m approach gives the line and the view about six seconds
  // together at cruising speed. Flight and manual camera input stay live.
  get revealing() {
    const a = this.g.animal;
    return this.step === 'city' && a.state === 'fly' && range(a.pos, this.city) <= 150;
  }
  glance(dt, I) {
    // Look across the south bank as the white truss comes into view. Do
    // not rotate the animal, override manual looking or move the eye camera.
    const { rig, animal: a } = this.g;
    if (I.looking || I.lookX || I.lookY || (I.zoom && I.zoom !== 1)) this.manualUntil = this.g.t + 3;
    if (rig.reduced || rig.mode !== 'third' || this.g.t < this.manualUntil || a.state !== 'fly') return;
    const dist = range(a.pos, this.city);
    if (this.step !== 'city' || dist > 170) return;
    // Aim between the upstream corner and the gallery centre, leaving
    // a strip of river visible beside the lattice.
    const bearing = Math.atan2(a.pos.x - 1003, a.pos.z - 199) - rig.chase;
    const angle = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    // Ease into the reveal as the bend opens. Take the shortest arc,
    // including when the player passes directly across the bearing.
    const u = Math.min(1, (170 - dist) / 44);
    rig.galleryTarget = u*u*(3-2*u);
    const delta = Math.atan2(Math.sin(angle - rig.yawOff), Math.cos(angle - rig.yawOff));
    const turn = delta * (1 - Math.exp(-dt * 5)) * u * u * (3 - 2 * u);
    rig.yawOff += Math.max(-dt * 1.05, Math.min(dt * 1.05, turn));
  }
  landing() {
    const s = this.site,
      a = this.g.animal;
    if (s && s.bottom.distanceTo(a.pos) < 55) return s;
    if(this.step==='home' && !this.assist && a.state==='fly' && range(a.pos,CAMP)<CAMP.r) {
      if(this.otherGrip && this.otherGrip.bottom.distanceTo(a.pos)<40) return this.otherGrip;
      const grip=this.g.branches.nearest(a.pos,a.yaw,35,'bottom',.019);
      if(grip && range(grip.bottom,CAMP)<CAMP.r) return this.otherGrip=grip;
    }
    return null;
  }
  toggle() {
    this.assist = !this.assist;
    this.g.hud.toast(
      this.assist ? 'Steer to take over. You choose when to hang and feed.' : 'You have the lead',
    );
  }
  drive(I) {
    const a = this.g.animal,
      p = this.point();
    if (Math.abs(I.x) > 0.16 || Math.abs(I.y) > 0.16 || I.ascend || I.descend) this.assist = false;
    if (!this.assist || a.state !== 'fly' || !p) return;
    const turn = Math.atan2(a.pos.x - p.x, a.pos.z - p.z) - a.yaw;
    I.x = clamp(-Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.55);
    const high = this.altitude(p, range(a.pos, p));
    I.y = clamp((high - a.pos.y - a.vy * 0.6) * 0.26);
    I.flap = a.pos.y < high + 0.6;
  }
  altitude(p, d) {
    // Arrive above the canopy, dropping towards the chosen branch.
    if (this.step === 'home' && !this.site) {
      // Keep the first return turn level over the bridges. Ease down only
      // beyond the riverfront. Both Guide and the manual cues use this.
      const x = this.g.animal.pos.x;
      const u = Math.max(0, Math.min(1, (x-420)/260));
      return p.y + u * Math.max(0, this.g.env.waterLevel + 38 - p.y);
    }
    return p.y + (this.site ? Math.min(12, d * .2) : 0);
  }
  objective() {
    const { animal: a, story } = this.g;
    if (a.state === 'hang' && a.feedT && this.g.feeding?.kind === 'blossom')
      return this.step === 'carry' ? 'Drinking nectar. Pollen brushes onto the flower.' :
        'Drinking nectar. Pollen sticks to your fur.';
    if (a.state === 'hang' && a.site?.tree === this.site?.tree) {
      if (this.step === 'nectar') return 'Feed on the flowers to collect pollen.';
      if (this.step === 'carry') return 'Feed again to pollinate this gum.';
    }
    if (this.step === 'bend' && this.outbound.length===7) return 'The others vanish behind the trees. Stay over water.';
    if (this.step === 'bend' && this.wide && this.outbound.length>7) return 'Just you and the sunset. Follow the river.';
    if (this.step === 'bend' && this.outbound.length < 11)
      return this.outbound[0]?.text || story.step.text;
    if (this.revealing && a.pos.y >= this.g.env.waterLevel + 14) return 'Glide past the white lattice on the riverbank.';
    if (this.step === 'home') {
      if (this.site || a.state==='fly' && this.landing()) return 'Hang from a branch at camp.';
      if (this.back.length <= 2) return 'Use Call to find Mum among the gums.';
      if (this.back.length <= 5) return 'Fly upriver. Use Call to hear Mum reply.';
    }
    return story.step.text;
  }
  // The steering arrow belongs to the animal, even when looking sideways.
  // Give players time to level out after a climb. Different thresholds for
  // entering and leaving a climb keep the prompt stable between wingbeats.
  course(p) {
    const a = this.g.animal;
    const d = range(a.pos, p);
    const turn = a.yaw - Math.atan2(a.pos.x - p.x, a.pos.z - p.z);
    const bearing = Math.atan2(Math.sin(turn), Math.cos(turn));
    const angle = Math.round(Math.abs(bearing) * 36 / Math.PI) * 5;
    const steer = angle < 10 ? 'Ahead' : (bearing < 0 ? 'Left ' : 'Right ') + angle + '°';
    const height = this.altitude(p, d) - a.pos.y - a.vy * .6;
    const climb = height > (this.lift === 'Climb' ? 0 : 4);
    // A dive accelerates the animal into the south bank during a U-turn.
    const banking = this.step === 'home' && a.pos.x > 900 && angle > 45;
    const descend = !banking && height < (this.lift === 'Descend' ? -3 : -10);
    this.lift = climb ? 'Climb' : descend ? 'Descend' : 'Glide';
    const cue = this.assist ? 'Guide' : steer + ' · ' + this.lift;
    return { bearing, label: cue + ' · ' + Math.round(d) + ' m' };
  }
  hint(touch = false) {
    const g = this.g,
      a = g.animal;
    const drop = touch ? 'Hold Let go to fly' : 'Hold Let go or Space to fly';
    if (a.state === 'approach') return a.approachTarget?.kind === 'ground' ? 'Landing…' : 'Reaching for the branch…';
    if (a.feedT) return g.feeding?.kind === 'blossom' ? 'Stay hanging until you finish drinking.' : 'Feeding…';
    if (a.state === 'ground') return (touch ? 'Hold Take off to fly again' : 'Hold Take off or Space to fly again');
    if (a.state === 'climb') return a.climb.h < 2.2 ? 'Push up to climb the trunk' : drop;
    if (a.state === 'hang')
      return g.food?.kind === 'blossom' && this.site && g.lastBlossomTree !== a.site.tree
        ? (touch ? 'Tap Feed on blossom' : 'Tap Feed on blossom or press E')
        : drop;
    if (this.step === 'scent') return (touch ? 'Tap Sniff' : 'Tap Sniff or press F');
    if (this.landing()) return (touch ? 'Tap Hang' : 'Tap Hang or press E');
    if (this.assist) return 'Steer to take over';
    const lift = this.lift;
    // Once through the first approach, let the course strip lead. Bring
    // back the control reminder if the player flies too low or too high.
    if (this.step !== 'nectar' && lift !== 'Descend' && a.pos.y > g.env.waterLevel + 14) return '';
    if (lift === 'Climb') return (touch ? 'Hold Flap and steer up' : 'Hold Flap or Space and steer up');
    if (lift === 'Descend') return 'Release Flap and steer down';
    return (touch ? 'Release Flap to glide' : 'Release Flap or Space to glide');
  }
}

// The jaw already carries the brush of stamens. Connect it to the grip
// with a single reusable flowering twig. Its two ends stay registered as
// the skull moves and the weight-bearing branch flexes under the feet.
export function nectarBranch(g) {
  const {animal:a}=g;
  const active=g.dusk && a.state==='hang' && a.feedT>0 &&
    a.model.foodKind==='blossom' && g.rig.mode!=='first';
  const brush=active && a.model.head.getObjectByName('Food · blossom');
  if (!brush?.visible) {
    if (g.nectarTwig) g.nectarTwig.visible=false;
    return;
  }
  const {root}=a.model;
  if (!g.nectarTwig) {
    const kit=wildlifeMesh(g.scene);
    g.nectarTwig=feedingSpray(kit,root,false,[
      [.13,.34,0,.006],[-.032,.32,-.075,.005],[-.096,.24,-.083,.0048],
      [-.126,.132,-.043,.004],[-.09,.018,-.012,.003],[-.041,.024,0,.0026],[-.008,0,0,.0015]
    ]);
    kit.finish();
  }
  const twig=g.nectarTwig;
  if (twig.parent!==root) root.add(twig);
  const p=root.worldToLocal(brush.getWorldPosition(twig.position));
  twig.visible=true;
  twig.rotation.y=Math.atan2(p.z,-p.x);
  twig.scale.set(Math.hypot(p.x,p.z)/.13,-p.y/.34,1);
}

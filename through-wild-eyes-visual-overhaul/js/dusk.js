import { feedingSpray } from './film-bats.js?v=98007de9e2';
import { wildlifeMesh } from './models/coat.js?v=98007de9e2';
// A player-led flight. Use the Story counters from real feeds and pollination,
// the branch index for grip, and the existing OSM corridor for navigation.
import { routePoints } from './riverfront-data.js?v=98007de9e2';
import { CAMP } from './ambient.js?v=98007de9e2';
import { Story } from './story.js?v=98007de9e2';

const range = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
const clamp = (x) => Math.min(1, Math.max(-1, x));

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
    g.stageMods = { cruise: 2.13, climb: 1.65, turn: 1.15 };
    g.rig.set('third');
    g.rig.pos = null;
    g.rig.pitch = 0.09;
    g.rig.zoom = 1;
    const points = routePoints.map(([x, z, h]) => ({ x, z, y: g.env.waterLevel + h }));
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
        text: 'Fly out with the colony at dusk.',
        check: () => a.state === 'fly',
      },
      { id: 'scent', text: 'Sniff for nectar. Look for the glow in the gums.', check: (f) => f.sensed },
      {
        id: 'nectar',
        text: 'Hang under a flowering gum and feed on blossom.',
        check: (f) => f.fedBlossom > 0,
      },
      {
        id: 'carry',
        text: 'Pollen clings to your fur. Feed in a different gum.',
        check: (f) => f.pollinated > 0,
        start: () => {
          if (g.lastBlossomTree === this.second.tree) this.second = this.first;
        },
      },
      {
        id: 'bend',
        text: 'Follow the river around the bend and past the bridges.',
        check: () => this.pass(outbound),
      },
      {
        id: 'city',
        text: 'Climb above the river for a view of Powerhouse Parramatta.',
        check: () => {
          if (a.state !== 'fly' || range(a.pos, city) > 69 || a.pos.y < g.env.waterLevel + 14) return false;
          g.hud.toast('Powerhouse Parramatta · The white lattice by the river', 4200);
          return true;
        },
      },
      {
        id: 'home',
        text: 'Follow the calls back to the colony. Hang from a branch.',
        check: () => {
          if (range(a.pos, CAMP) < CAMP.r && a.state === 'hang') return true;
          this.pass(this.back);
          return false;
        },
        start: () => {
          this.back = [points[13], points[10], points[7], points[5], points[3], points[1]];
        },
      },
    ];
    this.outbound = outbound;
    this.city = city;
    g.storyDef = { id: 'dusk', title: 'River of Blossom', scale: 0, steps };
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
    const i = route.findIndex((p) => range(a.pos, p) < 68);
    if (i >= 0) route.splice(0, i + 1);
    return !route.length;
  }
  get step() {
    return this.g.story?.step?.id;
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
  glance(dt, I) {
    // Look across the south bank as the white truss comes into view. Do
    // not rotate the animal, override manual looking or move the eye camera.
    const { rig, animal: a } = this.g;
    if (I.looking || I.lookX || I.lookY || (I.zoom && I.zoom !== 1)) this.manualUntil = this.g.t + 3;
    if (rig.reduced || rig.mode !== 'third' || this.g.t < this.manualUntil || a.state !== 'fly') return;
    const dist = range(a.pos, this.city);
    if (this.step !== 'city' || dist > 170) return;
    const bearing = Math.atan2(a.pos.x - 1008, a.pos.z - 209) - rig.chase;
    const angle = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    // Ease into the reveal as the bend opens. Take the shortest arc,
    // including when the player passes directly across the bearing.
    const u = Math.min(1, (170 - dist) / 42);
    const delta = Math.atan2(Math.sin(angle - rig.yawOff), Math.cos(angle - rig.yawOff));
    const turn = delta * (1 - Math.exp(-dt * 5)) * u * u * (3 - 2 * u);
    rig.yawOff += Math.max(-dt * 1.05, Math.min(dt * 1.05, turn));
  }
  landing() {
    const s = this.site,
      a = this.g.animal;
    if (s && s.bottom.distanceTo(a.pos) < 55) return s;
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
    const high = p.y + (this.site ? Math.min(12, range(a.pos, p) * 0.2) : 0);
    I.y = clamp((high - a.pos.y - a.vy * 0.6) * 0.26);
    I.flap = a.pos.y < high + 0.6;
  }
  hint() {
    const g = this.g,
      a = g.animal;
    if (a.state === 'approach') return 'Fold your wings and reach for the branch';
    if (a.feedT) return 'Drinking nectar…';
    if (a.state === 'ground') return 'Hold Take off to get back in the air';
    if (a.state === 'hang')
      return g.food?.kind === 'blossom' && this.site && g.lastBlossomTree !== a.site.tree
        ? 'Tap Feed on blossom'
        : this.step === 'leave' && !this.assist ? 'Hold Let go to fly · Tap Guide for help' : 'Hold Let go to fly';
    if (this.step === 'scent') return 'Tap Sniff to catch the scent';
    if (this.landing())
      return this.step === 'home' ? 'Tap Hang to settle at home' : 'Tap Hang to reach the flowers';
    if (this.step === 'city' && a.pos.y < g.env.waterLevel + 14) return 'Hold Flap and push up to climb';
    return this.assist ? 'Steer to take over' : 'Hold Flap to climb · Guide helps you steer';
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

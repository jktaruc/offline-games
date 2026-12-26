// Story chapters (the first 5–10 minutes for each species) and the Survival mode rules.
// Steps run in order, but the flags they check are recorded from the start, so doing things early still counts.
// Each step can name a target for the guidance arrow.
import { CAMP } from './ambient.js?v=91427e7741';

export const STORIES = {
  cockatoo: {
    id: 'firstDay', title: 'First Day', scale: 40, intensity: 'relaxed', start: { x: 420, z: 292, h: 15.4 },
    intro: 'A young cockatoo on its own for the first time. Learn to fly, find food, find your flock and roost with them by sunset.',
    steps: [
      { id: 'fly', text: 'Learn to fly: take off and land in a different tree', check: s => s.trees.size >= 2 },
      { id: 'look', text: 'Look around to spot food on the grass', check: s => s.sensed },
      { id: 'feed', text: 'Land on the grass and forage', check: s => s.fed >= 1, target: g => g.res.nearest(g.animal.pos, 'cockatoo', n => n.found && n.kind !== 'water') },
      { id: 'drink', text: 'Drink at the river bank', check: s => s.drank, target: g => g.res.nearest(g.animal.pos, 'cockatoo', n => n.kind === 'water') },
      { id: 'flock', text: 'Find the flock. Screech near them, then perch with them', check: (s, g) => s.joined && g.flock.nearPlayer(g.animal, 30) >= Math.min(2, g.flock.birds.length), target: g => g.flock.centre() },
      { id: 'roost', text: 'Sunset: roost with the flock in the tall tree', check: (s, g) => g.clock.h > g.clock.sunset - 1.3 && g.animal.state === 'perch' && g.animal.site?.tree === g.flock.roostTree, target: g => g.flock.roostPos(), wait: g => g.clock.h < g.clock.sunset - 1.3 },
    ],
  },
  flyingfox: {
    id: 'firstNight', title: 'First Night', scale: 70, intensity: 'relaxed', start: { camp: true, h: null },
    intro: 'Dusk in the camp. Leave with the colony, find flowering trees by scent, keep your energy up, and get back before sunrise.',
    steps: [
      { id: 'depart', text: 'Let go and leave the camp with the colony', check: (s, g) => s.left },
      { id: 'sniff', text: 'Sniff the air for flowering trees', check: s => s.sensed },
      { id: 'feed', text: 'Hang in a flowering gum and feed', check: s => s.fedBlossom >= 1, target: g => g.res.nearest(g.animal.pos, 'flyingfox', n => n.found && n.kind === 'blossom') },
      { id: 'pollinate', text: 'Feed at a second flowering tree to carry its pollen', check: s => s.pollinated >= 1, target: g => g.res.nearest(g.animal.pos, 'flyingfox', n => n.found && n.kind === 'blossom' && n.tree !== g.story.lastBlossomTree) },
      { id: 'drink', text: 'Skim low over the river for a drink', check: s => s.skimmed, target: g => g.riverPoint() },
      { id: 'home', text: 'Fly back to the camp and hang before sunrise', check: (s, g) => g.animal.state === 'hang' && Math.hypot(g.animal.pos.x - CAMP.x, g.animal.pos.z - CAMP.z) < CAMP.r, target: () => ({ x: CAMP.x, z: CAMP.z }) },
    ],
  },
  duck: {
    id: 'riverMorning', title: 'River Morning', scale: 40, intensity: 'relaxed', start: { duck: true, h: 7.2 },
    intro: 'Early morning on the river. Feed, drink, practise your take-off and landing, then lead your ducklings to a quiet bank.',
    steps: [
      { id: 'paddle', text: 'Paddle along the river for 30 m', check: s => (s.swum || 0) >= 30 },
      { id: 'dabble', text: 'Tip up and dabble at the water plants', check: s => (s.count['feed:weed'] || 0) >= 1, target: g => g.res.nearest(g.animal.pos, 'duck', n => n.kind === 'weed') },
      { id: 'drink', text: 'Have a drink while you swim', check: s => s.drank },
      { id: 'takeoff', text: 'Spring off the water and fly', check: s => (s.count.waterTakeoff || 0) >= 1 },
      { id: 'land', text: 'Land on the water by the marker downstream', check: (s, g) => !!g.kit.landSpot && (s.count.waterLandNear || 0) >= 1, start: g => g.kit.duckLandSpot(), target: g => g.kit.landSpot },
      { id: 'brood', text: 'Your ducklings are waiting by the bank. Swim to them', check: (s, g) => !!g.ducklings && g.ducklings.allNear(g.animal.pos, 5), start: g => g.kit.duckBrood(), target: g => g.kit.broodAt },
      { id: 'quiet', text: 'Lead them to a quiet bank, away from people and dogs, and stay there together', check: s => (s.quietT || 0) >= 6, start: g => g.kit.duckQuietBank(), target: g => g.kit.quietBank },
    ],
  },
  waterdragon: {
    id: 'sunRiver', title: 'Sun on the River', scale: 40, intensity: 'relaxed', start: { waterdragon: true, h: 7.6 },
    intro: 'A cool morning on the riverbank, and a young water dragon needs the sun. Warm up, hunt, escape a dog by diving, bask over the water, and find a safe roost for the night.',
    steps: [
      { id: 'warm', text: 'You’re cold and slow. Find a sunny spot and keep still to bask until you’re warm', check: (s, g) => g.warmth >= 60, target: g => g.kit.sunnySpot() },
      { id: 'insects', text: 'Snap up insects in the plants along the bank', check: s => (s.count['feed:insects'] || 0) >= 1, target: g => g.res.nearest(g.animal.pos, 'waterdragon', n => n.kind === 'insects') },
      { id: 'escape', text: 'A dog off its lead is coming along the bank! Get into the river and dive', check: s => (s.count.escaped || 0) >= 1, start: (g, s) => { s.count.escaped = 0; g.kit.dragonDog(); } },
      { id: 'branch', text: 'Climb a branch out over the water and bask there', check: s => (s.count.baskBranch || 0) >= 1, target: g => g.kit.waterBranch() },
      { id: 'roost', text: 'Evening: settle for the night on a branch over the water, or floating quietly in the river', check: s => (s.count.nightRoost || 0) >= 1, start: (g, s) => { s.count.nightRoost = 0; g.kit.dragonDusk(); }, target: g => g.kit.waterBranch() },
    ],
  },
  kookaburra: {
    id: 'homeGround', title: 'Home Ground', scale: 40, intensity: 'relaxed', start: { kookaburra: true },
    intro: 'A young kookaburra in a family group. Laugh with your family at dawn, learn to hunt from a perch, patrol and defend your territory, help choose a nest, and feed the new chicks.',
    steps: [
      { id: 'chorus', text: 'First light. Laugh with your family (Call) to tell the neighbours this is your territory', check: s => (s.count.chorus || 0) >= 1, start: g => g.kit.kookaDawnClock(), target: g => g.kookas.centre() },
      { id: 'perch', text: 'Find a hunting perch: a low branch with open ground below. Keep still and watch', check: s => (s.count.huntPerch || 0) >= 1, target: g => g.animal.state === 'perch' && g.animal.watch ? null : g.kit.huntPerch()?.top },
      { id: 'hunt', text: 'Movement in the grass? Pounce! Catch 2 prey', check: s => (s.count.catch || 0) >= 2, start: (g, s) => { s.count.catch = 0; g.kit.kookaPrey(); } },
      { id: 'bash', text: 'A skink! Catch it, take it up to a branch and bash it before you swallow it', check: s => (s.count.bashed || 0) >= 1, start: g => g.kit.kookaSkink(), target: g => g.catch || !g.kit.skink || g.kit.skink.caught ? null : g.kit.skink },
      { id: 'patrol', text: 'Patrol your territory: perch in 3 different parts of it', check: s => (s.kSectors?.size || 0) >= 3, start: (g, s) => { s.kSectors = new Set(); }, target: (g, s) => g.kit.sectorTarget(s) },
      { id: 'rival', text: 'A kookaburra from next door has landed in your territory. Fly close and laugh to see it off', check: s => (s.count.rivalOff || 0) >= 1, start: (g, s) => { s.count.rivalOff = 0; g.kit.kookaRival(); }, target: g => g.kookas.intruding ? g.kookas.rival.pos : null },
      { id: 'nest', text: 'Breeding season: help find a nest. Look into the hollows in the big gums for one that is deep and roomy', check: s => (s.count.goodNest || 0) >= 1, target: g => g.kit.nestTarget() },
      { id: 'feed', text: 'The chicks have hatched. Catch food and bring 2 meals to the nest', check: s => (s.count.chickFeed || 0) >= 2, start: (g, s) => { s.count.chickFeed = 0; g.kit.kookaHatch(); }, target: g => g.catch ? g.kookas.nest?.entrance : g.kit.huntPerch()?.top },
    ],
  },
  possum: {
    id: 'nightOut', title: 'Night Out', scale: 40, intensity: 'relaxed', start: { possum: true },
    intro: 'Dusk, and a young possum wakes in its hollow. Feed in the canopy, cross between trees without touching the ground, keep clear of a neighbour, and find a safe hollow before dawn.',
    steps: [
      { id: 'out', text: 'Leave your hollow and step on to a branch', check: (s, g) => !g.animal.denned && g.animal.state === 'perch' && !g.animal.site?.hollow },
      { id: 'leaves', text: 'Eat fresh eucalypt leaves up in the branches', check: s => (s.count['feed:leaves'] || 0) >= 1, target: g => g.kit.possumFood(['leaves']) },
      { id: 'cross', text: 'Cross to another tree through the branches, without touching the ground', check: s => (s.count.crossTree || 0) >= 1, start: (g, s) => { s.count.crossTree = 0; }, target: g => { const c = g.possums.crossing; if (!c) return null; const t = g.env.trees[g.animal.site?.tree === c.a ? c.b : c.a]; return { x: t.x, y: t.y + 6, z: t.z }; } },
      { id: 'neighbour', text: 'A neighbour lives close by. Get past its tree and away again without a dispute', check: s => (s.count.passedNeighbour || 0) >= 1, start: (g, s) => { s.count.passedNeighbour = 0; g._nearNb = false; }, target: g => { const n = g.kit.possumNeighbour(); return n ? g.possums.territory(n) : null; } },
      { id: 'sweet', text: 'Find something sweet: eucalypt blossom or figs', check: s => (s.count['feed:blossom'] || 0) + (s.count['feed:fig'] || 0) >= 1, target: g => g.kit.possumFood(['blossom', 'fig']) },
      { id: 'den', text: 'Dawn is coming. Find a new, free hollow and settle in', check: (s, g) => g.animal.denned && g.animal.site !== g.possums.playerDen, start: g => g.kit.possumDawn(), target: g => g.kit.freeDen()?.entrance },
    ],
  },
  ibis: {
    id: 'cityIbis', title: 'City Ibis', scale: 40, intensity: 'relaxed', start: { ibis: true, h: 8.6 },
    intro: 'A young ibis making its way in a busy park. Find natural food, wade the shallows, get past a picnic without being shooed, and gather sticks for the colony.',
    steps: [
      { id: 'probe', text: 'Probe the soft lawn for worms and grubs', check: s => (s.count['feed:grubs'] || 0) >= 1, target: g => g.res.nearest(g.animal.pos, 'ibis', n => n.kind === 'grubs') },
      { id: 'wade', text: 'Wade into the shallows and probe for crayfish', check: s => (s.count['feed:shallows'] || 0) >= 1, target: g => g.res.nearest(g.animal.pos, 'ibis', n => n.kind === 'shallows') },
      { id: 'perch', text: 'Fly up and land in a tree', check: s => s.trees.size >= 1 },
      { id: 'picnic', text: 'A picnic has started. Walk close past the blanket and away again without being shooed', check: s => (s.count.picnicCrossed || 0) >= 1, start: g => g.kit.ibisPicnic(), target: g => g.eco.humans.picnic },
      { id: 'sticks', text: 'Gather nesting material: carry 2 sticks to the colony tree', check: s => (s.count.stickDelivered || 0) >= 2, target: g => g.carry === 'stick' ? g.ibises.roostPos() : g.res.nearest(g.animal.pos, 'ibis', n => n.kind === 'sticks') },
    ],
  },
};

export class Story {
  // def: a chapter definition (STORIES[...] or a Life Story chapter). Steps may define start(g) (runs when the step
  // begins), target(g) (guidance), wait(g) (time runs faster while it holds) and check(flags, g).
  constructor(g, def) {
    this.g = g; this.def = def; this.i = 0; this.done = false; this.t = 0; this.lastBlossomTree = null; this.started = -1;
    this.flags = { trees: new Set(), sensed: false, fed: 0, fedBlossom: 0, pollinated: 0, drank: false, skimmed: false, joined: false, left: false, closeCalls: 0, feeds: 0,
      count: {}, swum: 0, quietT: 0, feedSpots: new Set(), blossomTrees: new Set(), campTrees: new Set(), places: new Set(), maxDist: 0, watchT: 0, alarmed: false, paired: false, atHollow: false, carrying: false };
  }
  get step() { return this.def.steps[this.i]; }
  get total() { return this.def.steps.length; }
  target() { const s = this.step; return s && s.target ? s.target(this.g, this.flags) : null; }
  begin() { if (this.started !== this.i && this.step) { this.started = this.i; this.step.start?.(this.g, this.flags); } }
  update(dt) {
    if (this.done) return null; this.t += dt; this.begin();
    let advanced = false;
    while (this.step && this.step.check(this.flags, this.g)) { this.i++; advanced = true; if (this.i >= this.total) { this.done = true; return 'done'; } this.begin(); }
    return advanced ? 'step' : null;
  }
}

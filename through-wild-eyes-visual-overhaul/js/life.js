// Life Story: five chapters per species, from young animal to parent, then you continue as your offspring.
// Each chapter is a set of guided steps on the Story framework. `mods` adjust the animal for its life stage
// (a young bird or bat is smaller, a little slower, turns less sharply and tires faster); `setup` places the animal
// and any companions; `night` chapters end gently if dawn comes before the bat is home.
import { STORIES } from './story.js?v=457aea96a7';
import { CAMP } from './ambient.js?v=457aea96a7';

const JUV = { size: 0.8, cruise: 0.85, turn: 0.9, flapCost: 1.3, range: 0.8 };
const near = (g, p, r) => p && Math.hypot(g.animal.pos.x - p.x, g.animal.pos.z - p.z) < r;
const inCamp = (g, r = CAMP.r) => Math.hypot(g.animal.pos.x - CAMP.x, g.animal.pos.z - CAMP.z) < r;

export const LIFE = {
  cockatoo: {
    stages: ['Juvenile', 'Independent bird', 'Experienced adult', 'Flock member', 'Successful parent'], young: 'chick',
    chapters: [
      { id: 'c1', stage: 0, title: 'Fledgling', h: 9, scale: 30, intensity: 'relaxed', mods: JUV,
        intro: 'You have just left the nest hollow, and your parent is close by. Practise, then follow it to food.',
        setup: g => g.kit.fledgling(),
        steps: [
          { id: 'hop', text: 'Hop across to another branch, twice', check: f => (f.count.clamber || 0) >= 2 },
          { id: 'parent', text: 'Fly to your parent in the next tree and land beside it', check: (f, g) => g.animal.state === 'perch' && g.kit.parent && g.kit.parent.pos.distanceTo(g.animal.pos) < 9, target: g => g.kit.parent?.pos },
          { id: 'follow', text: 'Follow your parent down to the grass', check: (f, g) => g.kit.parent?.at === 'lawn' && g.animal.state === 'ground' && g.kit.parent.pos.distanceTo(g.animal.pos) < 12, target: g => g.kit.parent?.pos },
          { id: 'feed', text: 'Forage beside your parent', check: f => (f.count['feed:lawn'] || 0) >= 1, target: g => g.kit.parent?.pos },
        ] },
      { ...STORIES.cockatoo, id: 'c2', stage: 1, title: 'First Day', h: STORIES.cockatoo.start.h, setup: g => g.kit.firstDay() },
      { id: 'c3', stage: 2, title: 'Home Range', h: 8.5, scale: 30, intensity: 'relaxed',
        intro: 'You know this place now. Get to know it better: its landmarks, its feeding spots, its rooftops.',
        setup: g => g.kit.atHome(),
        steps: [
          { id: 'places', text: 'Visit 3 different places in your range', check: f => f.places.size >= 3, target: (g, f) => g.kit.nextPlace(f) },
          { id: 'spots', text: 'Feed at 3 different spots', check: f => f.feedSpots.size >= 3, target: (g, f) => g.res.nearest(g.animal.pos, 'cockatoo', n => n.kind !== 'water' && !f.feedSpots.has(n.id)) },
          { id: 'roof', text: 'Land on a rooftop. Cockatoos love them.', check: f => (f.count.roof || 0) >= 1, target: g => g.kit.nearestRoof() },
          { id: 'rings', text: 'Agility: fly through the 4 rings between the trees', start: g => g.kit.rings(4), check: f => (f.count.ring || 0) >= 4, target: g => g.kit.ringRun?.next()?.c },
        ] },
      { id: 'c4', stage: 3, title: 'Lookout', h: 15.5, scale: 25, intensity: 'relaxed',
        intro: 'While the flock feeds on the ground, someone has to keep watch from a tree. Today that’s you.',
        setup: g => g.kit.lookout(),
        steps: [
          { id: 'join', text: 'Find your flock and screech to join it', check: f => f.joined, target: g => g.flock.centre() },
          { id: 'watch', text: 'Keep lookout: perch high (over 6 m) near the feeding flock for 30 seconds', check: f => f.watchT >= 30, target: g => g.kit.patch },
          { id: 'alarm', text: 'Someone is coming! Screech to warn the flock before they get close', start: g => g.kit.walker(), check: f => f.alarmed, target: g => g.kit.walkerObj?.pos },
          { id: 'lead', text: 'Lead the flock to a new feeding lawn and land there', start: g => g.kit.newPatch(), check: (f, g) => g.animal.state === 'ground' && near(g, g.kit.patch2, g.kit.patch2?.r || 6) && g.flock.nearPlayer(g.animal, 18) >= 1, target: g => g.kit.patch2 },
        ] },
      { id: 'c5', stage: 4, title: 'Raising Chicks', h: 7, scale: 30, intensity: 'relaxed', end: 'lineage',
        intro: 'Breeding season. Find a mate, find a hollow in a big old gum, and raise your chicks.',
        setup: g => g.kit.nesting(),
        steps: [
          { id: 'mate', text: 'Find a mate: screech near the flock', check: f => f.paired, target: g => g.flock.centre() },
          { id: 'hollow', text: 'Use Look to compare lawns near hollows. Perch at one entrance to choose your nest.', check: f => f.atHollow, target: g => g.kit.nearestHollow() },
          { id: 'feed', text: 'Feed your chicks: forage, then bring the food back to the hollow (3 times)', check: f => (f.count.hollowFeed || 0) >= 3, target: (g, f) => f.carrying ? g.kit.hollow?.entrance : g.res.nearest(g.animal.pos, 'cockatoo', n => n.kind !== 'water') },
          { id: 'fledge', text: 'Your chick is ready. Watch its first flight from the hollow', start: g => g.kit.fledge(), check: (f, g) => g.kit.fledgling2?.landed, target: g => g.kit.fledgling2?.pos },
        ] },
    ],
  },
  flyingfox: {
    stages: ['Juvenile', 'First independent flight', 'Experienced forager', 'Established colony member', 'Parent'], young: 'pup',
    chapters: [
      { id: 'f1', stage: 0, title: 'Crèche', h: null, scale: 60, intensity: 'relaxed', mods: { ...JUV, size: 0.75 },
        intro: 'Young flying-foxes stay in the camp while their mothers forage. Practise flying among the camp trees.',
        setup: g => g.kit.creche(),
        steps: [
          { id: 'trees', text: 'Practise: hang in 4 different trees without leaving the camp', check: f => f.campTrees.size >= 4 },
          { id: 'climb', text: 'Climb across to another branch', check: f => (f.count.clamber || 0) >= 1 },
          { id: 'call', text: 'Call out to the colony', check: f => (f.count.call || 0) >= 1 },
          { id: 'mother', text: 'It’s nearly dawn and your mother is back. Hang beside her', start: g => g.kit.motherBack(), check: (f, g) => g.animal.state === 'hang' && g.kit.mother && g.kit.mother.pos.distanceTo(g.animal.pos) < 3.5, target: g => g.kit.mother?.pos },
        ] },
      { ...STORIES.flyingfox, id: 'f2', stage: 1, title: 'First Night', night: true, h: null, setup: g => g.kit.firstNight() },
      { id: 'f3', stage: 2, title: 'Long Night', h: null, scale: 80, intensity: 'relaxed', night: true,
        intro: 'An experienced forager ranges far. Find several flowering gums and some figs, and still be home by sunrise.',
        setup: g => g.kit.atCamp(),
        steps: [
          { id: 'gums', text: 'Feed at 3 different flowering gums', check: f => f.blossomTrees.size >= 3, target: (g, f) => g.res.nearest(g.animal.pos, 'flyingfox', n => n.kind === 'blossom' && n.found && !f.blossomTrees.has(n.tree)) },
          { id: 'fig', text: 'Sniff out fruiting figs and eat', check: f => (f.count['feed:fig'] || 0) >= 1, target: g => g.res.nearest(g.animal.pos, 'flyingfox', n => n.kind === 'fig' && n.found) },
          { id: 'far', text: 'Range far: fly 600 m from the camp', check: f => f.maxDist >= 600 },
          { id: 'home', text: 'Home to the camp before sunrise', check: (f, g) => g.animal.state === 'hang' && inCamp(g), target: () => ({ x: CAMP.x, z: CAMP.z }) },
        ] },
      { id: 'f4', stage: 3, title: 'A Place in the Camp', h: 9.5, scale: 50, intensity: 'relaxed',
        intro: 'Daytime in the camp. Find your place among the colony, and cope with the summer heat.',
        setup: g => g.kit.atCamp(),
        steps: [
          { id: 'claim', text: 'Claim a high branch (over 8 m) in the heart of the camp', check: (f, g) => g.animal.state === 'hang' && inCamp(g, 40) && g.animal.site?.height > 8, target: () => ({ x: CAMP.x, z: CAMP.z }) },
          { id: 'shade', text: 'Midday heat: move down to a shaded, lower branch (under 7 m)', start: g => g.kit.heat(), check: (f, g) => g.animal.state === 'hang' && inCamp(g) && g.animal.site?.height < 7 },
          { id: 'rest', text: 'Rest through the afternoon', wait: g => g.animal.state === 'hang' && g.clock.h < g.clock.sunset - 0.3, check: (f, g) => g.clock.h > g.clock.sunset - 0.3 },
          { id: 'drink', text: 'Dusk: skim low over the river for a drink', check: f => f.skimmed, target: g => g.riverPoint() },
        ] },
      { id: 'f5', stage: 4, title: 'Raising a Pup', h: null, scale: 70, intensity: 'relaxed', night: true, end: 'lineage', mods: { cruise: 0.9, flapCost: 1.3, climb: 0.85 },
        intro: 'You have a young pup. It clings to you as you fly, and you have to feed for two.',
        setup: g => g.kit.pupStart(),
        steps: [
          { id: 'carry', text: 'Carrying your pup, feed at 2 flowering gums', check: f => f.blossomTrees.size >= 2, target: (g, f) => g.res.nearest(g.animal.pos, 'flyingfox', n => n.kind === 'blossom' && n.found && !f.blossomTrees.has(n.tree)) },
          { id: 'creche', text: 'Leave your pup in the crèche: hang at the marked branch in the camp', check: f => f.pupLeft, target: g => g.kit.crecheSpot?.bottom },
          { id: 'forage', text: 'Now feed at 2 more flowering gums', check: f => f.blossomTrees.size >= 4, target: (g, f) => g.res.nearest(g.animal.pos, 'flyingfox', n => n.kind === 'blossom' && n.found && !f.blossomTrees.has(n.tree)) },
          { id: 'reunite', text: 'Back to your pup before sunrise', check: (f, g) => g.animal.state === 'hang' && g.kit.pupHanger && g.kit.pupHanger.pos.distanceTo(g.animal.pos) < 3.5, target: g => g.kit.pupHanger?.pos },
          { id: 'pupflight', text: 'Fly 120 m together, then hang beside your pup in camp', start: g => g.kit.pupFlight(), check: (f, g) => g.kit.pupF && g.kit.pupF.lesson >= 120 && g.animal.state === 'hang' && g.kit.pupF.a.state === 'hang' && inCamp(g) && g.kit.pupF.pos.distanceTo(g.animal.pos)<12, target: () => ({ x: CAMP.x, z: CAMP.z }) },
        ] },
    ],
  },
};

// Data-driven species definitions. Movement components read these numbers; they do not hard-code any animal.
// Values marked (ref) come from published sources (see docs/SPECIES_DESIGN.md). Other values are gameplay tuning
// chosen to make the motion read correctly, and are labelled as such in the docs.
import { makeCockatoo } from './models/cockatoo.js?v=582495fe46';
import { makeFlyingFox } from './models/flyingfox.js?v=582495fe46';
import { makeDuck } from './models/duck.js?v=582495fe46';
import { makeIbis } from './models/ibis.js?v=582495fe46';
import { makePossum } from './models/possum.js?v=582495fe46';
import { makeDragon } from './models/dragon.js?v=582495fe46';
import { makeKookaburra } from './models/kookaburra.js?v=582495fe46';

export const SPECIES = {
  cockatoo: {
    id: 'cockatoo', name: 'Sulphur-crested cockatoo', sci: 'Cacatua galerita', darug: 'garraway', status: 'playable',
    blurb: 'Loud, clever and social. Fast and agile in the air, at home on high branches and roofs, and happy to waddle on the grass.',
    make: detail => makeCockatoo(detail),
    size: { length: 0.48, span: 1.0, mass: 0.85, eye: 0.24 },       // length 45–55 cm, wingspan ≈ 1 m (ref)
    schedule: 'diurnal', startTime: 'morning', social: 'flock', calls: 'screech',
    movement: ['ground', 'flight', 'glide', 'perch', 'clamber'],
    camera: { fov: 66, dist: 1.75, height: 0.4, near: 1.4, first: 0.22, cine: 5 },
    flight: {                                                        // agile flapper: quick take-offs, tight turns, frequent landings
      cruise: 13.5, glide: 10.5, max: 24, min: 4.5, accel: 3.2, climb: 4.2, sink: 1.25, dive: 7.5, zoom: 1.0,
      turn: 2.05, bank: 1.15, flapHz: 3.0, takeoff: { from: ['perch', 'ground'], v: 5.5, vy: 3.8, boost: 0.5 },
      land: 'top', range: 42, cost: { flap: 0.45, glide: 0.05 }, inertia: 1,
    },
    ground: { walk: 0.55, run: 1.4, turn: 2.6, gait: 'waddle' },
    perch: { contact: 'top', sidle: 0.45, hop: 3.0, minR: 0.012 },
    diet: ['seeds', 'nuts', 'berries', 'roots', 'insects'], habitats: ['canopy', 'open grassland', 'roofs and urban edges', 'hollows (nesting)'],
    progression: ['Juvenile', 'Independent bird', 'Experienced adult', 'Flock member', 'Successful parent'],
  },
  flyingfox: {
    id: 'flyingfox', name: 'Grey-headed flying-fox', sci: 'Pteropus poliocephalus', darug: '', status: 'playable',
    blurb: 'Australia’s largest bat. Leaves the riverside camp at dusk on slow, powerful wingbeats, and lands by grabbing a branch and hanging upside down.',
    make: () => makeFlyingFox(),
    size: { length: 0.26, span: 1.0, mass: 0.7, eye: 0.05 },        // wingspan up to ≈ 1 m, 0.6–1 kg (ref)
    schedule: 'nocturnal', startTime: 'dusk', social: 'colony', calls: 'chatter', nightVision: true,
    movement: ['flight', 'glide', 'hang', 'clamber', 'crawl', 'climb'],
    camera: { fov: 60, dist: 2.3, height: 0.5, near: 0.94, first: 0.05, cine: 6 },
    flight: {                                                        // cruise ≈ 21–24 km/h in wind-tunnel tests (ref); long glides, wide turns
      cruise: 6.7, glide: 6.2, max: 16, min: 3.0, accel: 1.8, climb: 2.1, sink: 0.8, dive: 5.0, zoom: 0.8,
      turn: 1.15, bank: 0.8, flapHz: 2.8, takeoff: { from: ['hang', 'climb'], drop: 1.4, v: 2.5, vy: -1.6, boost: 0.8 },
      land: 'bottom', range: 36, cost: { flap: 0.55, glide: 0.08 }, inertia: 1.6, groundTakeoff: { hold: 1.4, cost: 6 },
    },
    ground: { walk: 0.22, run: 0.35, turn: 1.4, gait: 'crawl' },
    hang: { contact: 'bottom', sidle: 0.25, hop: 3.2, minR: 0.012 },
    climb: { speed: 0.35, maxHeight: 9 },
    diet: ['nectar', 'pollen', 'native fruit (e.g. figs)'], habitats: ['riverside camp', 'flowering eucalypts', 'fruiting figs', 'river (drinking on the wing)'],
    progression: ['Juvenile', 'First independent flight', 'Experienced forager', 'Established colony member', 'Parent'],
  },
  duck: {
    id: 'duck', name: 'Pacific black duck', sci: 'Anas superciliosa', darug: 'yurangai', status: 'playable',
    blurb: 'A dabbling duck of the river. Paddles and tips up to feed, springs straight up off the water, flies fast and straight, and lands with a skid.',
    make: detail => makeDuck(detail),
    size: { length: 0.55, span: 0.9, mass: 1.0, eye: 0.13 },         // 47–60 cm long (ref); wingspan ≈ 0.8–0.95 m
    schedule: 'diurnal', startTime: 'morning', social: 'pairs and small groups', calls: 'quack',
    movement: ['swim', 'dabble', 'ground', 'flight', 'water take-off', 'water landing'],
    camera: { fov: 64, dist: 1.9, height: 0.35, near: 1.4, first: 0.14, cine: 5 },
    flight: {                                                        // fast, direct flapping flight; little gliding; wide turns; needs speed to stay up
      cruise: 16, glide: 12, max: 24, min: 7, accel: 2.8, climb: 3.6, sink: 2.6, dive: 7, zoom: 0.6,
      turn: 1.05, bank: 0.95, flapHz: 5.5, takeoff: { from: ['swim', 'ground'], v: 3.2, vy: 5.2, boost: 1.1 },   // dabblers spring straight up (ref)
      land: 'water', range: 60, cost: { flap: 0.5, glide: 0.12 }, inertia: 1.3,
    },
    ground: { walk: 0.6, run: 1.3, turn: 2.4, gait: 'waddle' },
    swim: { paddle: 0.75, rush: 1.6, turn: 1.9, drag: 1.1, accel: 1.4, exit: 0.7 },   // gameplay tuning; a skid of a few metres on landing
    diet: ['seeds of water plants', 'water plants', 'insects and small crustaceans', 'grass seed on banks'], habitats: ['river', 'quiet vegetated banks', 'lawns near water'],
    progression: ['Duckling', 'Juvenile', 'Independent duck', 'Experienced adult', 'Parent'],
  },
  ibis: {
    id: 'ibis', name: 'Australian white ibis', sci: 'Threskiornis molucca', darug: '', status: 'playable',
    blurb: 'A big, bold, opportunistic forager. Strides the lawns probing for grubs, wades the shallows for crayfish, and isn’t above raiding a bin.',
    make: detail => makeIbis(detail),
    size: { length: 0.72, span: 1.2, mass: 1.8, eye: 0.6 },          // bill to tail up to about 76 cm (ref)
    schedule: 'diurnal', startTime: 'morning', social: 'flocks and colonies', calls: 'croak',
    movement: ['ground', 'run', 'probe', 'wade', 'flight', 'glide', 'perch'],
    camera: { fov: 64, dist: 2.4, height: 0.6, near: 1.9, first: 0.6, cine: 6 },
    flight: {                                                        // strong flapping and long glides; a big bird turns wide
      cruise: 13, glide: 11, max: 20, min: 6, accel: 2.2, climb: 3.0, sink: 1.0, dive: 6, zoom: 0.9,
      turn: 1.3, bank: 1.0, flapHz: 3.2, takeoff: { from: ['ground', 'perch'], v: 4, vy: 3.4, boost: 0.7 },
      land: 'top', range: 45, cost: { flap: 0.6, glide: 0.04 }, inertia: 1.25,
    },
    ground: { walk: 0.7, run: 2.0, turn: 2.2, gait: 'stride' },
    perch: { contact: 'top', sidle: 0.3, hop: 2.5, minR: 0.025 },
    wade: { reach: 3.5, depth: 0.16, slow: 0.65 },                    // gameplay tuning: wades up to 3.5 m out from the bank
    diet: ['crayfish', 'mussels', 'insects and grubs', 'worms after rain', 'human food (opportunistically)'], habitats: ['lawns', 'river shallows', 'tall trees (roosting and nesting colonies)', 'picnic grounds and bins'],
    progression: ['Juvenile', 'Skilled forager', 'Adaptable adult', 'Established nesting individual', 'Parent'],
  },
  possum: {
    id: 'possum', name: 'Common brushtail possum', sci: 'Trichosurus vulpecula', darug: 'burumin', status: 'playable',
    blurb: 'A nocturnal climber. Runs the branches of connected canopies, eats leaves, blossom and fruit, and needs a safe hollow before dawn.',
    make: detail => makePossum(detail),
    size: { length: 0.45, span: 0, mass: 2.5, eye: 0.17 },          // head and body 35–55 cm, tail 25–40 cm, 1.2–4.5 kg (ref)
    schedule: 'nocturnal', startTime: 'dusk', social: 'solitary, territorial', calls: 'growl',
    movement: ['ground', 'bound', 'climb', 'branch', 'balance', 'leap'],
    camera: { fov: 66, dist: 1.5, height: 0.4, near: 1.2, first: 0.17, cine: 4 },
    // no flight: the flight block only keeps the shared controller's numbers defined; the possum never enters 'fly'
    flight: { none: true, cruise: 4, glide: 4, max: 6, min: 1, accel: 1, climb: 1, sink: 1, dive: 1, zoom: 0, turn: 1, bank: 0, flapHz: 1, takeoff: { from: [], v: 0, vy: 0, boost: 0 }, land: 'top', range: 4, cost: { flap: 0, glide: 0 }, inertia: 1 },
    ground: { walk: 1.0, run: 3.4, turn: 3.0, gait: 'bound' },     // gameplay tuning
    climb: { speed: 1.2, maxHeight: 22, topFrac: 0.85, reach: 8, reachY: 1.6 },   // climbs into the crown; runs out along a limb to a branch
    perch: { contact: 'top', sidle: 0.4, hop: 3.2, minR: 0.02 },
    canopy: { walk: 0.7, run: 1.5, thin: 0.045, span: 0.45, link: 1.7, leap: 3.2, leapMin: 0.7, drop: 4.5, toTrunk: 12 },   // gameplay tuning
    diet: ['eucalypt leaves', 'blossom', 'fruit', 'buds', 'almost anything in suburbia'], habitats: ['tree canopies', 'tree hollows (daytime dens)', 'house roofs'],
    progression: ['Juvenile', 'Independent possum', 'Skilled climber', 'Established home range', 'Parent'],
  },
  kookaburra: {
    id: 'kookaburra', name: 'Laughing kookaburra', sci: 'Dacelo novaeguineae', darug: '', status: 'playable',
    blurb: 'A big kingfisher that hunts from a perch: sit still, watch the ground, then drop on to its prey. Lives in a family group that laughs together to hold its territory.',
    make: detail => makeKookaburra(detail),
    size: { length: 0.44, span: 0.65, mass: 0.35, eye: 0.2 },        // up to about 45 cm bill to tail (ref)
    schedule: 'diurnal', startTime: 'morning', social: 'family group', calls: 'laugh', hunter: true,
    movement: ['flight', 'perch', 'watch', 'pounce', 'ground (hops)', 'bash'],
    camera: { fov: 64, dist: 1.6, height: 0.36, near: 1.3, first: 0.2, cine: 5 },
    flight: {                                                        // short flights from perch to perch: quick wingbeats and glides (gameplay tuning)
      cruise: 11, glide: 9, max: 19, min: 4, accel: 3, climb: 3.8, sink: 1.4, dive: 7, zoom: 0.9,
      turn: 2.2, bank: 1.15, flapHz: 4.5, takeoff: { from: ['perch', 'ground'], v: 5, vy: 3.2, boost: 0.5 },
      land: 'top', range: 40, cost: { flap: 0.55, glide: 0.06 }, inertia: 1,
    },
    ground: { walk: 0.45, run: 1.0, turn: 2.6, gait: 'hop' },
    perch: { contact: 'top', sidle: 0.3, hop: 2.8, minR: 0.015 },
    pounce: { steer: 3.2, catchR: 0.5, minDrop: 1.2 },                // dive steering (m/s of aim shift), catch radius (m); gameplay tuning
    diet: ['insects (beetles, grasshoppers)', 'worms', 'small lizards and snakes', 'frogs, crustaceans, small mammals and birds'], habitats: ['open woodland and parks with tall trees', 'low perches over open ground (hunting)', 'tree hollows and termite nests (nesting)'],
    progression: ['Fledgling', 'Young helper', 'Skilled hunter', 'Territory holder', 'Breeding bird'],
  },
  waterdragon: {
    id: 'waterdragon', name: 'Eastern water dragon', sci: 'Intellagama lesueurii lesueurii', darug: 'deregal (lizard)', status: 'playable',
    blurb: 'A riverbank lizard that lives by the sun: bask to warm up, cool off in the water, dive and stay under when disturbed, and keep still to go unseen.',
    make: detail => makeDragon(detail),
    size: { length: 0.6, span: 0, mass: 1, eye: 0.07 },             // up to about 60 cm overall, most of it tail (ref)
    schedule: 'diurnal', startTime: 'morning', social: 'territorial males, loose groups', calls: 'display',
    movement: ['ground', 'run', 'sprint (two legs)', 'climb', 'perch', 'swim', 'dive', 'bask', 'freeze'],
    camera: { fov: 64, dist: 1.1, height: 0.28, near: 0.9, first: 0.16, cine: 3 },
    flight: { none: true, cruise: 4, glide: 4, max: 6, min: 1, accel: 1, climb: 1, sink: 1, dive: 1, zoom: 0, turn: 1, bank: 0, flapHz: 1, takeoff: { from: [], v: 0, vy: 0, boost: 0 }, land: 'top', range: 4, cost: { flap: 0, glide: 0 }, inertia: 1 },
    ground: { walk: 0.8, run: 3.6, turn: 3.2, gait: 'sprawl' },     // gameplay tuning; very fast sprints are run up on the hind legs
    climb: { speed: 0.8, maxHeight: 14, topFrac: 0.6, reach: 6, reachY: 1.6 },
    perch: { contact: 'top', sidle: 0.3, hop: 1.5, minR: 0.03 },
    swim: { paddle: 0.9, rush: 1.8, turn: 2.2, drag: 1.3, accel: 1.6, exit: 0.7, dive: { depth: 0.42, breath: 90 } },   // gameplay tuning; real dragons can stay under far longer
    lizard: true,
    diet: ['insects', 'yabbies and molluscs', 'frogs', 'fruit, flowers and berries'], habitats: ['riverbanks with trees and basking spots', 'branches over water', 'rocks and logs', 'burrows (winter)'],
    progression: ['Hatchling', 'Juvenile', 'Subadult', 'Adult', 'Territory holder'],
  },
};
// Preview staging can limit player choices independently of the NPC catalogue.
const roster = ["cockatoo", "flyingfox"];
export const PLAYABLE = Object.values(SPECIES)
  .filter(s => s.status === 'playable' && (!roster || roster.includes(s.id)))
  .map(s => s.id);

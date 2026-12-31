// A compressed active day (or night) in the park. The existing animal AI
// chooses routes and actions. A note about a behaviour can only interrupt
// the time-of-day notes after the animal has actually done it.
import { wind } from '../../parramatta-park-v3/js/vegetation.js';

const $ = (id) => document.getElementById(id);
const duration = 150;
const guide = {
  flyingfox: {
    day: [
      'Look at those feet. Curved claws hold the branch while the whole colony rests upside down.',
      'As dusk falls, the camp empties. A flying-fox may travel many kilometres to reach a tree in flower.',
      'Big eyes pick out the tree line in dim light. A sweet scent helps narrow the search to a crown of blossom.',
      'Flying-foxes can skim their bellies across the river and lick the water from their fur.',
      'Before dawn, calls from the camp carry through the trees. The colony spends the daylight hours together.',
    ],
    fly: 'Each wing is skin stretched over long fingers. Watch the shape change between a power stroke and a glide.',
    feed: 'A dusting of pollen sticks to the fur around the muzzle. Some of it may brush off on the next flower.',
    hang: 'Hanging leaves the wings free. On a hot day a flying-fox can fan itself as it rests.',
  },
  cockatoo: {
    day: [
      'The flock wakes high in the gums. A loud contact call keeps neighbours in earshot across the park.',
      'On the lawns, seeds hide among the grass stems. Short steps keep the bill close to the ground.',
      'In the heat of the day, a shady branch offers a place to rest and put untidy feathers back in order.',
      'Feeding flocks often have a lookout. One alarm call can send dozens of white birds into the air.',
      'At dusk, the flock gathers again. Tall trees provide a communal roost above the reach of dogs.',
    ],
    fly: 'Watch the outer flight feathers separate like fingers. The gaps help the wings lift at low speeds.',
    feed: 'The hooked upper bill holds a seed steady while the lower bill cracks its coat.',
    perch: 'Two toes point forward and two back. That grip works for climbing and for holding food.',
    call: 'A raised yellow crest makes a signal other cockatoos can see even across a noisy flock.',
  },
  duck: {
    day: [
      'Early light reaches the river. The quiet edges offer food within reach of a dabbling duck.',
      'Look for slow water beside the bank. Seeds, soft plant shoots and small invertebrates collect here.',
      'Preening keeps feathers aligned. A layer of trapped air helps keep the skin dry and warm.',
      'The dark stripe through the eye is a useful clue to a Pacific black duck, even at a distance.',
      'A patch of open water puts space between a resting duck and a fox on the bank.',
    ],
    swim: 'Webbed feet spread on the push and fold on the return. One stronger stroke is enough to turn.',
    feed: 'Fine ridges along the bill strain small pieces of food as water runs out of the sides.',
    fly: 'The bright green patch on each wing is called a speculum. It catches the light as the wing turns.',
    approach: 'Watch the feet come forward. They help brake the last part of a water landing.',
  },
  ibis: {
    day: [
      'Long before the first picnic, an ibis can find a meal in the damp turf of the park.',
      'A long curved bill reaches below the surface, where a worm can stay hidden from sight.',
      'The bare skin on the head helps an ibis stay clean when probing deep into wet mud.',
      'Shallow water offers another menu. Small crustaceans hide along the silty edge.',
      'White ibises often fly back to a shared roost. Trees near water can shelter many nests.',
    ],
    ground: 'Look at the long toes. They spread the bird’s weight over soft ground at the edge of the river.',
    feed: 'The tip of the bill is sensitive to touch. It can locate prey even in cloudy water.',
    fly: 'The neck stretches forward in flight, with long legs trailing behind the tail.',
  },
  possum: {
    day: [
      'The park is getting dark. A tree hollow has sheltered this possum through the day.',
      'Whiskers feel out tight gaps. Large eyes gather what little light reaches the lower branches.',
      'Leaves supply much of a brushtail’s food. Tender new shoots are especially worth seeking out.',
      'A familiar route through the canopy reduces the time spent on the ground near dogs and cars.',
      'Dawn brings the search for shelter. Old gums can take many decades to develop a suitable hollow.',
    ],
    climb: 'Claws bite into the bark. An opposing big toe on each hind foot helps grip the trunk.',
    perch:
      'The underside of the tail has a bare gripping patch. It can hold a branch while the front feet reach out.',
    ground:
      'Crossing a gap on foot leaves the possum exposed. The next trunk offers a quick route to safety.',
    feed: 'A long digestive tract gives microbes time to break down tough leaves.',
  },
  waterdragon: {
    day: [
      'The bank is cool after the night. A patch of morning sun gives a water dragon a head start.',
      'Warm muscles let a dragon move quickly enough to catch insects and escape danger.',
      'Shade, sun and cool water are close together here. Moving between them helps regulate body temperature.',
      'A branch above the water is both a lookout and a diving platform when danger comes close.',
      'As the light fades, activity slows. A sheltered sleeping place keeps the dragon out of sight.',
    ],
    swim: 'The tail is flattened from side to side. A sideways sweep drives the dragon through water.',
    bask: 'Notice the still pose. Holding a broad surface towards the sun helps the body gain heat.',
    feed: 'Water dragons hunt small animals on the bank and in the shallows. Adults also eat fruit and flowers.',
  },
  kookaburra: {
    day: [
      'At first light, a family chorus tells the neighbours where this group’s territory begins.',
      'An open lawn beside a low branch makes a fine hunting ground. Watch for movement in the grass.',
      'Staying still saves the energy a bird would spend searching for prey on the wing.',
      'Young kookaburras can stay with their parents and help feed the next brood.',
      'A second chorus often rings out at dusk. Family members gather to roost close together.',
    ],
    perch: 'A clear view matters more than height. A nearby perch shortens the dash from branch to prey.',
    pounce: 'That sudden dive starts with a push from both feet. The broad bill seizes prey near the ground.',
    catch:
      'A sturdy branch serves as a workbench. A kookaburra can strike large prey against it before swallowing.',
    call: 'The laugh is a territorial signal. Several voices can overlap in a single rolling call.',
  },
};

// Store just the focal rig and camera, never a sequence of framebuffer
// images. Replay cannot touch physics, the clock, rewards or save data.
class Track {
  constructor(g) {
    this.model = g.animal.model;
    this.nodes = [g.camera];
    this.model.root.traverse((o) => this.nodes.push(o));
    this.digits = this.nodes.filter(o=>o.perchDigits).map(o=>o.perchDigits);
    this.fans = this.nodes.filter(o => o.morphTargetDictionary?.['Tip load'] !== undefined);
    this.channels=this.fans.reduce((n,o)=>n+o.morphTargetInfluences.length,0);
    this.frames = [];
  }
  capture(t, text, label, ArrayType = Float32Array) {
    const data = new ArrayType(this.nodes.length * 11 + 5 + this.channels + 6*this.digits.length);
    let i = 0;
    for (const o of this.nodes) {
      o.position.toArray(data, i);
      o.quaternion.toArray(data, i + 3);
      o.scale.toArray(data, i + 7);
      data[i + 10] = +o.visible;
      i += 11;
    }
    wind.fade.value.toArray(data, i);
    i+=4;
    data[i++] = this.model.exposure?.read() || 0;
    for (const o of this.fans) {
      data.set(o.morphTargetInfluences,i);
      i+=o.morphTargetInfluences.length;
    }
    for (const grip of this.digits) { data.set(grip.state,i); i+=6; }
    return { t, data, fov: this.nodes[0].fov, bend: this.model.captureBend?.(), claws: this.model.captureClaws?.(), text, label };
  }
  apply(f) {
    let i = 0;
    for (const o of this.nodes) {
      o.position.fromArray(f.data, i);
      o.quaternion.fromArray(f.data, i + 3);
      o.scale.fromArray(f.data, i + 7);
      o.visible = !!f.data[i + 10];
      i += 11;
    }
    this.nodes[0].fov = f.fov;
    this.nodes[0].updateProjectionMatrix();
    wind.fade.value.fromArray(f.data, i);
    i+=4;
    this.model.exposure?.apply(f.data[i] || 0);
    i++;
    for (const o of this.fans) {
      const weights=o.morphTargetInfluences;
      for(let j=0;j<weights.length;j++) weights[j]=f.data[i++];
    }
    for (const grip of this.digits) { grip.apply(f.data.subarray(i,i+6)); i+=6; }
    this.model.showBend?.(f.bend, f.claws);
  }
  record(t, text, label) {
    const fs = this.frames;
    if (fs.length && t - fs[fs.length - 1].t < 1 / 25) return;
    fs.push(this.capture(t, text, label));
    while (fs.length > 1 && fs[1].t <= t - 10) fs.shift();
  }
}

export class DayTour {
  constructor(g) {
    this.g = g;
    const id = g.animal.species.id,
      c = g.clock;
    this.species = id;
    this.facts = guide[id];
    this.night = id === 'flyingfox' || id === 'possum';
    const start = this.night ? c.sunset + (id === 'possum' ? 0.42 : -0.12) : c.sunrise + 0.15;
    const finish = this.night ? c.sunrise + 24.35 : c.sunset + 0.8;
    this.flow = ((finish - start) * 3600) / duration;
    c.set(start, this.flow);
    this.view = g.rig.mode;
    this.previousZoom = g.rig.zoom;
    g.rig.touring = true;
    g.rig.set('cinematic');
    g.rig.zoom = 1;
    g.needs.set('off');
    g.placeAtStart(g.animal);
    g.animal.feedT = 0;
    g.animal.energy = 100;
    if (id === 'waterdragon') g.warmth = 30;
    this.track = new Track(g);
    this.time = 0;
    this.rate = 1;
    this.hold = false;
    this.chapter = -1;
    this.seen = new Set();
    this.note = '';
    this.label = '';
    this.tick(0);
    document.body.classList.remove('noui');
    document.body.classList.add('touring');
    this.reveal = () => this.showControls();
    document.addEventListener('focusin', this.reveal);
    $('tNotes').onclick = () => {
      g.save.settings.tourNotes = g.save.settings.tourNotes === false;
      this.controls();
      g.persist();
    };
    $('tPause').onclick = () => {
      this.hold = !this.hold;
      this.controls();
    };
    $('tReplay').onclick = () => (this.replay ? this.live() : this.beginReplay());
    $('tPilot').onclick = () => g.setAutopilot(!g.autopilot.on);
    $('tExit').onclick = () => g.setMode('free');
    for (const b of document.querySelectorAll('#tSpeed button'))
      b.onclick = () => {
        this.rate = Number(b.value);
        this.controls();
      };
    const A = g.autopilot;
    A.cycle = 0;
    A.fails = 0;
    A.skip.clear();
    A.roostTry = 0;
    // Stay at the starting perch for the opening observation.
    this.opening = 5;
  }
  showControls() {
    this.idle = 0;
    document.body.classList.remove('film');
  }
  toggleControls() {
    if (!document.body.classList.contains('film') && !this.hold) document.body.classList.add('film');
    else this.showControls();
  }
  fadeControls(dt) {
    if (!this.g.autopilot.on || this.g.paused || this.g.photo || this.hold || this.replay) return;
    if (this.idle >= 5) return;
    this.idle += Math.min(dt, 0.25);
    if (this.idle >= 5) document.body.classList.add('film');
  }
  pilot(on) {
    // A thumb still on a hold button must not immediately reclaim control.
    if (on) RoninMobileInput.active.release('tour');
    document.body.classList.toggle('watching', on);
    this.g.clock.scale = on ? this.flow : 0;
    if (!on) {
      this.hold = false;
      this.opening = 0;
      this.track.frames.length = 0;
    }
    this.controls();
  }
  controls() {
    this.showControls();
    const notes = this.g.save.settings.tourNotes !== false;
    $('tCaption').hidden = !notes;
    $('tNotes').textContent = notes ? 'Notes on' : 'Notes off';
    $('tNotes').setAttribute('aria-pressed', String(notes));
    const replay = !!this.replay;
    $('tPause').textContent = this.hold ? 'Play' : 'Pause';
    $('tReplay').textContent = replay ? 'Return' : '↶ 10 s';
    $('tReplay').disabled = !replay && !this.ready;
    $('tPilot').textContent = this.g.autopilot.on ? 'Take control' : 'Resume tour';
    $('tPilot').disabled = replay;
    for (const b of document.querySelectorAll('#tSpeed button'))
      b.setAttribute('aria-pressed', String(+b.value === this.rate));
    document.body.classList.toggle('replaying', replay);
  }
  get ready() {
    const fs = this.track.frames;
    return fs.length && this.time - fs[0].t >= 10;
  }
  tick(dt) {
    if (dt && !this.g.autopilot.on) return;
    this.time += dt;
    const a = this.g.animal,
      part = Math.min(4, Math.floor(this.time / 30));
    if (part !== this.chapter) {
      this.chapter = part;
      this.note = this.facts.day[part];
      this.since = this.time;
      // Re-evaluate the resting place once the day or night comes to an end.
      if (part === 4) this.homeSoon = true;
    }
    const c = this.g.clock;
    if (this.homeSoon && (this.night ? c.h < 12 && c.h > c.sunrise - 0.55 : c.h > c.sunset + 0.4)) {
      this.g.autopilot.it = null;
      this.homeSoon = false;
    }
    const key = a.feedT
      ? 'feed'
      : a.basking
        ? 'bask'
        : this.g.catch
          ? 'catch'
          : a.call > 0
            ? 'call'
            : a.denned
              ? ''
              : a.state;
    if (this.time - this.since >= 8 && this.facts[key] && !this.seen.has(key)) {
      this.seen.add(key);
      this.since = this.time;
      this.note = this.facts[key];
    }
    if (this.time >= duration && !this.ended) this.finish();
  }
  finish() {
    this.ended = true;
    const g = this.g;
    g.setAutopilot(false);
    $('sumBody').innerHTML = '<h2></h2><p></p>';
    $('sumBody').firstChild.textContent = g.animal.species.name;
    $('sumBody').lastChild.textContent = this.facts.day[4];
    $('sumAgain').textContent = 'Watch again';
    $('sumAgain').onclick = () => g.setMode('tour');
    $('summary').classList.add('on');
    g.persist();
  }
  caption(text, label) {
    if ($('tNote').textContent !== text) $('tNote').textContent = text;
    if ($('tTitle').textContent !== label) $('tTitle').textContent = label;
  }
  record() {
    const g = this.g;
    if (!g.autopilot.on || this.hold || this.replay || this.ended) return;
    const phase = (
      this.night
        ? ['Dusk', 'Evening', 'Midnight', 'Late night', 'First light']
        : ['First light', 'Morning', 'Midday', 'Afternoon', 'Dusk']
    )[this.chapter];
    this.label = g.animal.species.name + ' · ' + phase + ' · ' + g.clock.text;
    this.track.record(this.time, this.note, this.label);
    this.caption(this.note, this.label);
    $('tReplay').disabled = !this.ready;
    $('tLine').style.transform = 'scaleX(' + this.time / duration + ')';
  }
  beginReplay() {
    if (!this.ready) return;
    this.replay = {
      at: this.time - 10,
      i: 0,
      restore: this.track.capture(this.time, this.note, this.label, Float64Array),
      hold: this.hold,
    };
    this.hold = false;
    this.controls();
    this.play(0);
  }
  play(dt) {
    const r = this.replay,
      fs = this.track.frames;
    if (!this.hold) r.at += dt * this.rate;
    if (r.at >= this.time) return this.live();
    while (r.i + 1 < fs.length && fs[r.i + 1].t <= r.at) r.i++;
    const f = fs[r.i];
    this.track.apply(f);
    this.caption(f.text, 'Replay · ' + Math.ceil(this.time - r.at) + ' s · ' + f.label);
  }
  live() {
    const r = this.replay;
    if (!r) return;
    this.track.apply(r.restore);
    this.hold = r.hold;
    this.replay = null;
    this.caption(this.note, this.label);
    this.controls();
  }
  dispose() {
    this.live();
    this.g.rig.touring = false;
    this.g.rig.lastSubject = null;
    this.g.rig.zoom = this.previousZoom;
    this.g.rig.set(this.view);
    for (const b of document.querySelectorAll('#tourBar button,#tourPanel button')) b.onclick = null;
    document.removeEventListener('focusin', this.reveal);
    document.body.classList.remove('touring', 'watching', 'replaying', 'film');
  }
}

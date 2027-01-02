// A full day or night told in twelve chapters. The animal's own pilot
// flies the wide shots. Close-ups use the narrator’s clock, even on replay.
import { documentaries, filmCue } from './documentary.js?v=962e692c3f';
import { FilmScenes, sceneAt, chapterSeconds } from './film-scenes.js?v=962e692c3f';
import {TourFlock} from './tour-flock.js?v=962e692c3f';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';

const $ = (id) => document.getElementById(id);

const guide = {
  ...documentaries,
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

// Store the focal rig, nearby flock and camera, never a sequence of framebuffer
// images. Replay cannot touch physics, the clock, rewards or save data.
class Track {
  constructor(g, flock) {
    this.model = g.animal.model;
    this.barkView = g.env.branches?.W?.vegetation?.flow?.barkView?.value;
    this.others = flock ? flock.members.map(m => m.a.model) : [];
    this.nodes = [g.camera];
    for (const rig of [this.model, ...this.others]) rig.root.traverse(o => this.nodes.push(o));
    this.digits = this.nodes.filter(o=>o.perchDigits).map(o=>o.perchDigits);
    this.fans = this.nodes.filter(o => o.morphTargetDictionary?.['Tip load'] !== undefined);
    this.channels=this.fans.reduce((n,o)=>n+o.morphTargetInfluences.length,0);
    this.frames = [];
  }
  capture(t, text, label, group, ArrayType = Float32Array) {
    const data = new ArrayType(this.nodes.length * 11 + 7 + this.channels + 6*this.digits.length);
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
    this.barkView?.toArray(data, i);
    i+=2;
    data[i++] = this.model.exposure?.read() || 0;
    for (const o of this.fans) {
      data.set(o.morphTargetInfluences,i);
      i+=o.morphTargetInfluences.length;
    }
    for (const grip of this.digits) { data.set(grip.state,i); i+=6; }
    return { t, data, fov: this.nodes[0].fov, bend: this.model.captureBend?.(), claws: this.model.captureClaws?.(),
      others:this.others.map(m=>[m.captureBend?.(),m.captureClaws?.()]), text, label, group };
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
    this.barkView?.fromArray(f.data, i);
    i+=2;
    this.model.exposure?.apply(f.data[i] || 0);
    i++;
    for (const o of this.fans) {
      const weights=o.morphTargetInfluences;
      for(let j=0;j<weights.length;j++) weights[j]=f.data[i++];
    }
    for (const grip of this.digits) { grip.apply(f.data.subarray(i,i+6)); i+=6; }
    this.model.showBend?.(f.bend, f.claws);
    this.others.forEach((m,i)=>m.showBend?.(...f.others[i]));
  }
  record(t, text, label, group) {
    const fs = this.frames;
    if (fs.length && t - fs[fs.length - 1].t < 1 / 25) return;
    fs.push(this.capture(t, text, label, group));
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
    this.film = documentaries[id];
    this.tutorials = {};
    this.duration = this.facts.day.length * chapterSeconds;
    this.night = id === 'flyingfox' || id === 'possum';
    // Keep the last glow of sunset behind the colony for the fly-out.
    const start = this.night ? c.sunset + (id === 'possum' ? 0.42 : -0.68) : c.sunrise + 0.15;
    const finish = this.night ? c.sunrise + 24.35 : c.sunset + 0.8;
    this.flow = ((finish - start) * 3600) / this.duration;
    this.startHour = start;
    this.startDay = c.day;
    c.set(start, this.flow);
    this.view = g.rig.mode;
    this.previousZoom = g.rig.zoom;
    this.previousPitch = g.rig.pitch;
    g.rig.touring = true;
    g.rig.set('cinematic');
    g.rig.zoom = 1;
    g.rig.pitch = .18;
    g.needs.set('off');
    g.placeAtStart(g.animal);
    this.home = g.animal.site;
    g.animal.feedT = 0;
    g.animal.energy = 100;
    if (id === 'waterdragon') g.warmth = 30;
    this.flock = this.facts.titles ? new TourFlock(g) : null;
    this.track = new Track(g, this.flock);
    if (this.film) {
      this.scenes = new FilmScenes(this);
      const menu = $('tScenes');
      menu.hidden = false;
      menu.innerHTML = this.film.titles.map((title, i) =>
        '<option value="' + i + '">' + (i+1) + '. ' + title + '</option>').join('');
      menu.onchange = () => this.seek(Number(menu.value));
    }
    this.company = document.createElement('strong');
    this.company.id = 'tCompany';
    this.company.hidden = true;
    $('tCaption').prepend(this.company);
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
    $('tPause').onclick = () => this.togglePause();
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
    this.opening = this.flock ? 12 : 5;
  }
  togglePause() {
    this.hold = !this.hold;
    this.controls();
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
    if (on) {
      RoninMobileInput.active.release('tour');
      $('toast').classList.remove('on');
      this.g.hud.say?.('');
      if (this.film && this.g.rig.mode !== 'cinematic') this.g.rig.set('cinematic');
      this.flock?.attach();
    } else this.flock?.detach();
    document.body.classList.toggle('watching', on);
    this.g.clock.scale = on ? this.flow : 0;
    if (!on) {
      this.hold = false;
      this.opening = 0;
      this.returning = false;
      this.track.frames.length = 0;
    }
    this.controls();
    if (on && this.film && this.time === 0) {
      document.body.classList.add('film');
      this.idle = 5;
    }
  }
  controls() {
    this.showControls();
    const notes = this.g.save.settings.tourNotes !== false;
    $('tCaption').hidden = !notes;
    $('tNotes').textContent = notes ? 'CC on' : 'CC off';
    $('tNotes').setAttribute('aria-pressed', String(notes));
    const replay = !!this.replay;
    $('tPause').textContent = this.hold ? 'Play' : 'Pause';
    for (const id of ['bCam','bPhoto']) $(id).disabled = this.hold || replay;
    $('tReplay').textContent = replay ? 'Return' : '↶ 10 s';
    $('tReplay').disabled = !replay && !this.ready;
    $('tPilot').textContent = this.g.autopilot.on ? 'Take control' : 'Resume film';
    $('tPilot').disabled = replay;
    $('tScenes').disabled = replay;
    for (const b of document.querySelectorAll('#tSpeed button'))
      b.setAttribute('aria-pressed', String(+b.value === this.rate));
    document.body.classList.toggle('replaying', replay);
    this.g.tourVoice?.update();
  }
  // A chapter jump starts a fresh replay window and updates the sun along
  // with the playhead. Do not run skipped feeding, travel or reward events.
  seek(part) {
    const g = this.g;
    if (!this.film || this.ended || this.replay || !g.autopilot.on ||
        !Number.isInteger(part) || part < 0 || part >= this.film.titles.length) return;
    g.tourVoice?.reset();
    g.amb?.silence?.();
    this.track.frames.length = 0;
    this.time = part * chapterSeconds;
    this.chapter = this.shownChapter = -1;
    this.departed = this.returning = this.homeSoon = this.hold = false;
    this.nextLeg = g.autopilot.it = null;
    this.opening = part ? 0 : 12;
    if (!part) {
      this.flock.detach();
      g.placeAtStart(g.animal);
      g.animal.feedT = 0;
      this.flock.time = 0;
      this.flock.attach();
    }
    g.rig.set('cinematic');
    const hour = this.startHour + this.time * this.flow / 3600;
    g.clock.day = this.startDay + Math.floor(hour / 24);
    g.clock.set(hour % 24, this.flow);
    this.tick(0);
    this.record();
    this.controls();
    this.idle = 5;
    document.body.classList.add('film');
  }
  get ready() {
    const fs = this.track.frames;
    return fs.length && this.time - fs[0].t >= 10;
  }
  tick(dt) {
    if (dt && !this.g.autopilot.on) return;
    this.time += dt;
    const a = this.g.animal, last=this.facts.day.length-1;
    const part=Math.min(last,Math.floor(this.time/chapterSeconds));
    if(dt)this.flock?.update(dt);
    if (part !== this.chapter) {
      this.chapter = part;
      if (!this.film) this.note = this.facts.day[part];
      this.cue = -1;
      this.since = this.time;
      // Re-evaluate the resting place once the day or night comes to an end.
      if (part === last) this.homeSoon = !this.flock;
      if(this.flock && !this.returning) this.nextLeg=part;
    }
    // A fox that followed the river a long way needs more than the last
    // minute to return. Allow for the turn, headwind and a final landing.
    if(this.flock && !this.returning && part>=6) {
      const stop=this.home?.[a.contact];
      const reach=a.F.cruise*.85*(this.duration-this.time-12);
      if(part>=10 || (stop && this.g.autopilot.dist(stop.x,stop.z)>reach)) this.nextLeg=10;
    }
    if(this.nextLeg!=null && dt && this.opening<=0 && !a.feedT && !a.hop &&
       a.state!=='approach' && !this.g.autopilot.danger()) {
      this.guideFlight(this.nextLeg);
      this.nextLeg=null;
    }
    const c = this.g.clock;
    if (this.homeSoon && (this.night ? c.h < 12 && c.h > c.sunrise - 0.55 : c.h > c.sunset + 0.4)) {
      this.g.autopilot.it = null;
      this.homeSoon = false;
    }
    if (this.film) {
      const seconds = this.time - part * chapterSeconds;
      if (part === 0 && dt && a.state === 'fly') this.departed = true;
      const cue = filmCue(part, seconds, this.departed);
      if (cue !== this.cue) {
        this.cue = cue;
        const line = this.film.day[part][cue];
        this.note = typeof line === 'function' ? line(this.g) : line;
      }
    } else {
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
    }
    if (this.time >= this.duration && !this.ended) this.finish();
  }
  // Give the normal pilot a few purposeful destinations. Let it choose
  // the meal, react to hazards and land through the ordinary controls.
  guideFlight(part) {
    const A=this.g.autopilot, a=this.g.animal;
    if(part===0) {
      // A clear departure along the starting bough's outward bearing lets
      // the group open its wings before the first turn towards food.
      const distance=this.night?105:168;
      const x=a.pos.x-Math.sin(a.yaw)*distance, z=a.pos.z-Math.cos(a.yaw)*distance;
      A.sp=this.species;
      A.it=A.flyTo(x,z,A.floor(x,z)+16,null,24);
    } else if (part===10) {
      this.returning=true;
      A.it=this.returnHome();
    } else if(part===(this.night?4:3) || part===8 && this.night) {
      A.it=this.night ? A.skim() : A.forage(['water']);
    } else if(part===5) {
      A.it=A.restNear(this.night?'Resting in the canopy':'Resting in a gum',a.contact);
    } else if(part===2 || part===(this.night?3:4) || part===7 || part===8) {
      A.it=A.forage(this.night ? [part===7?'fig':'blossom'] : [part===4?'gumnut':'lawn'],500);
    }
  }
  *returnHome() {
    const A=this.g.autopilot, a=this.g.animal, stop=this.home?.[a.contact];
    const rest=this.night?'Hanging in camp':'Roosting together';
    if (!stop) return yield* A.restNear(rest,a.contact);
    // Nearby foragers make one last pass over the canopy. Aim for the
    // opening grip, even if an ordinary roost search would stop short.
    if (A.dist(stop.x,stop.z)<a.F.cruise*16) {
      const span=a.F.cruise*11;
      const x=stop.x-Math.sin(this.home.yaw)*span, z=stop.z-Math.cos(this.home.yaw)*span;
      A.doing('Circling the roost');
      yield* A.flyTo(x,z,A.floor(x,z)+16,null,16);
    }
    A.doing('Flying home');
    if (yield* A.flyToSite(this.home,a.contact,this.duration-this.time)) yield* A.rest(60,rest);
    else yield* A.restNear(rest,a.contact);
  }
  finish() {
    this.ended = true;
    const g = this.g;
    g.setAutopilot(false);
    $('sumBody').innerHTML = '<h2></h2><p></p>';
    document.body.classList.add('tourEnd');
    $('sumBody').firstChild.textContent = this.film?.title || g.animal.species.name;
    $('sumBody').lastChild.textContent = this.film?.closing || this.facts.day[this.facts.day.length-1];
    const keep=document.createElement('button');
    keep.className='btn followAnimal';
    keep.textContent='Free Roam · Follow this animal';
    keep.onclick=()=>{g.setMode('free');g.setAutopilot(true);};
    if (this.film) {
      const other = this.night ? 'cockatoo' : 'flyingfox';
      const next = document.createElement('button');
      next.className = 'btn pri nextFilm';
      next.textContent = 'Next film · ' + documentaries[other].title;
      next.onclick = () => g.setMode('tour', { def: { species: other } });
      $('sumBody').appendChild(next);
    }
    $('sumBody').appendChild(keep);
    $('sumAgain').textContent = 'Watch again';
    $('sumAgain').onclick = () => g.setMode('tour');
    $('summary').classList.add('on');
    g.persist();
  }
  caption(text, label, group) {
    this.displayed = text;
    if (this.film && this.shownChapter !== this.chapter) {
      this.shownChapter = this.chapter;
      $('tScenes').value = String(this.chapter);
      $('tChapter').textContent = this.chapter ? this.film.titles[this.chapter] : this.film.title;
    }
    if(this.company.textContent!==(group||'')) {
      this.company.textContent=group||'';
      this.company.hidden=!group;
      $('tCaption').toggleAttribute('data-flock',!!group);
    }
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
    this.label = this.facts.titles
      ? this.facts.titles[this.chapter]+' · '+(this.chapter+1)+'/'+this.facts.day.length+' · '+g.clock.text
      : g.animal.species.name + ' · ' + phase + ' · ' + g.clock.text;
    const insert = g.rig.mode === 'cinematic' && sceneAt(this.species,this.time);
    this.group = insert ? insert[4] || '' : this.flock?.highlight();
    this.track.record(this.time, this.note, this.label, this.group);
    this.caption(this.note, this.label, this.group);
    $('tChapter').hidden = !this.film || this.time - this.chapter * chapterSeconds > 5;
    $('tReplay').disabled = !this.ready;
    $('tLine').style.transform = 'scaleX(' + this.time / this.duration + ')';
  }
  beginReplay() {
    if (!this.ready) return;
    this.replay = {
      at: this.time - 10,
      i: 0,
      restore: this.track.capture(this.time, this.note, this.label, this.group, Float64Array),
      hold: this.hold,
    };
    this.hold = false;
    this.play(0);
    this.controls();
  }
  play(dt) {
    const r = this.replay,
      fs = this.track.frames;
    if (!this.hold) r.at += dt * this.rate;
    if (r.at >= this.time) return this.live();
    while (r.i + 1 < fs.length && fs[r.i + 1].t <= r.at) r.i++;
    const f = fs[r.i];
    r.frameTime = f.t;
    this.track.apply(f);
    $('tLine').style.transform = 'scaleX(' + r.at / this.duration + ')';
    $('tChapter').hidden = true;
    this.caption(f.text, 'Replay · ' + Math.ceil(this.time - r.at) + ' s · ' + f.label, f.group);
  }
  live() {
    const r = this.replay;
    if (!r) return;
    this.track.apply(r.restore);
    $('tLine').style.transform = 'scaleX(' + this.time / this.duration + ')';
    this.hold = r.hold;
    this.replay = null;
    this.caption(this.note, this.label, this.group);
    $('tChapter').hidden = !this.film || this.time - this.chapter * chapterSeconds > 5;
    this.controls();
  }
  dispose() {
    this.live();
    this.g.tourVoice?.stop();
    this.scenes?.dispose();
    $('tScenes').hidden = true;
    $('tScenes').onchange = null;
    for (const id of ['bCam','bPhoto']) $(id).disabled = false;
    this.flock?.detach();
    this.company.remove();
    $('tCaption').removeAttribute('data-flock');
    this.g.rig.touring = false;
    this.g.rig.lastSubject = null;
    this.g.rig.zoom = this.previousZoom;
    this.g.rig.pitch = this.previousPitch;
    this.g.rig.set(this.view);
    for (const b of document.querySelectorAll('#tourBar button,#tourPanel button:not(#tVoice)')) b.onclick = null;
    document.removeEventListener('focusin', this.reveal);
    document.body.classList.remove('touring', 'watching', 'replaying', 'film', 'tourEnd');
  }
}

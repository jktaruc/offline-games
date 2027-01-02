import { Communication } from './wild-communication.js?v=7f26312366';
import { Playmates } from './wild-playmates.js?v=7f26312366';
import { BirdLife } from './bird-life.js?v=7f26312366';
import { FoxLife } from './fox-life.js?v=7f26312366';
import { TreeWeather } from './tree-weather.js?v=7f26312366';
import { NatureSound } from './nature-sound.js?v=7f26312366';
import { ParkLight } from './park-light.js?v=7f26312366';
import { RiverLight } from './river-light.js?v=7f26312366';
import { WildLens } from './wild-lens.js?v=7f26312366';
import {WildSkies} from './wild-skies.js?v=7f26312366';
import {OnePark} from './wild-park.js?v=7f26312366';
import {WildInstincts} from './wild-instincts.js?v=7f26312366';
import {parkSeed} from './wild-park-habitat.js?v=7f26312366';
import {prepareLensDepth,renderPortrait} from './ronin-wildlife/portrait-lens.js?v=7f26312366';
import {dangerAt, disturbance} from './wild-scout.js?v=7f26312366';
import {Growing} from './wild-growth.js?v=7f26312366';
import {Encounters} from './wild-encounters.js?v=7f26312366';
import {Neighbours} from './wild-neighbours.js?v=7f26312366';
import { avoidLawn, forage, passHours, refuge, resumeHabitat, scatter, seasonalFood, stormLoss, watchHabitat } from './wild-ecosystem.js?v=7f26312366';
import {manual, restoreForage, warn} from './wild-memory.js?v=7f26312366';
import {sideOf,sharedView} from './ronin-wildlife/family-motion.js?v=7f26312366';
import { flightTarget } from './wild-landing.js?v=7f26312366';
import { chapterMemory, carryFamily } from './wild-family.js?v=7f26312366';
import { capture, chapterIndex, checkpointFor, restore } from './wild-checkpoint.js?v=7f26312366';
import { supported, wildRecord } from './wild-goals.js?v=7f26312366';
import { LostFeather } from './lost-feather.js?v=7f26312366';
import { NightJourney } from './night.js?v=7f26312366';
import { Dusk, nectarBranch } from './dusk.js?v=7f26312366';
import { portrait, companionFox, prepareSkins } from './portrait.js?v=7f26312366';
import { canopy } from './light.js?v=7f26312366';
import { woodland } from './woodland.js?v=7f26312366';
// Through Wild Eyes (v3 build). The world is the shared park build in ../parramatta-park-v3/js/park.js; everything
// here is wildlife gameplay. In-game text never names the park.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { mergeStatic, batchDistrict, softenFlightEdges, FrameMeter, frameSummary } from './perf.js?v=7f26312366';
import { highView } from './high-view.js?v=7f26312366';
import { loadPark, ParkLife, GRAPHICS } from '../../parramatta-park-v3/js/park.js';
import { prevailing } from './habitat-contact.js?v=7f26312366';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';
import { ParkAudio } from './park-audio.js?v=7f26312366';
import { PRESETS } from '../../parramatta-park-v3/js/sun.js';
import { SPECIES, PLAYABLE } from './species.js?v=7f26312366';
import { Animal } from './movement.js?v=7f26312366';
import { BranchIndex } from './sites.js?v=7f26312366';
import { CameraRig, VIEWS } from './camera.js?v=7f26312366';
import { Input } from './input.js?v=7f26312366';
import { loadSave, writeSave, speciesRecord, exportSave, importSave, resetSave } from './save.js?v=7f26312366';
import { Voices } from './sound.js?v=7f26312366';
import { Camp, Flock, CAMP } from './ambient.js?v=7f26312366';
import { FlightLab } from './lab.js?v=7f26312366';
import { HUD } from './hud.js?v=7f26312366';
import { Clock } from './clock.js?v=7f26312366';
import { Needs, INTENSITY } from './needs.js?v=7f26312366';
import { Resources, FOOD } from './resources.js?v=7f26312366';
import { sense, SENSE } from './senses.js?v=7f26312366';
import {GripSpace} from './grip-space.js?v=7f26312366';
import {SolidSpace} from './solid-space.js?v=7f26312366';
import { Vision, VISION } from './vision.js?v=7f26312366';
import { addNorthBank,flyIn } from './north-bank.js?v=7f26312366';
import { constrainNorth,steerNorth } from './north-edge.js?v=7f26312366';
import { addRiverfront } from './riverfront.js?v=7f26312366';
import { TourVoice } from './tour-voice.js?v=7f26312366';
import { DayTour } from './tour.js?v=7f26312366';
import { Autopilot, AUTOPILOT_MODES } from './autopilot.js?v=7f26312366';
import { Story, STORIES } from './story.js?v=7f26312366';
import { placeName, PLACE_NAMES } from './places.js?v=7f26312366';
import { LIFE } from './life.js?v=7f26312366';
import { Kit, FLOCK_HOME as KIT_HOME } from './kit.js?v=7f26312366';
import { Dynamic } from './dynamic.js?v=7f26312366';
import { Follower, Pair } from './companions.js?v=7f26312366';
import { SKILLS, skillLevel, skillMods, NOTES } from './progress.js?v=7f26312366';
import { Ecology } from './ecology.js?v=7f26312366';
import { WaterFX, LeafFX } from './waterfx.js?v=7f26312366';
import { DuckFlock, waterNear } from './ducks.js?v=7f26312366';
import { IbisFlock } from './ibises.js?v=7f26312366';
import { PossumNeighbours } from './possums.js?v=7f26312366';
import { DragonNeighbours, inSun } from './dragons.js?v=7f26312366';
import { KookaFamily, PreyField, PREY, huntPerch, preyMesh } from './kookaburras.js?v=7f26312366';
import { ChallengeRun, CAREER, careerDef, hashStr, dailyDef, dateKey, JourneyRun, JOURNEYS, Discovery, criteria, scoreText, DISC_CATS } from './modes.js?v=7f26312366';

const $ = id => document.getElementById(id), UI = window.TWE;
const START = { cockatoo: { x: 300, z: 244, h: 12, yaw: 1.3 }, flyingfox: { x: CAMP.x, z: CAMP.z, h: 12, yaw: 2.4 }, duck: { x: 300, z: 112, yaw: 1.6 }, ibis: { x: 336, z: 214, yaw: 2.2 }, possum: { x: 110, z: 165, yaw: 0 }, waterdragon: { x: 70, z: 92, yaw: 0 }, kookaburra: { x: 225, z: 340, h: 7, yaw: 0 } };
const DUCK_N = { low: 2, medium: 3, high: 4, ultra: 5 }, IBIS_N = { low: 3, medium: 5, high: 6, ultra: 8 };
const NOTE0 = { cockatoo: 'sc_species', flyingfox: 'ff_species', duck: 'dk_species', ibis: 'ib_species', possum: 'pm_species', waterdragon: 'dr_species', kookaburra: 'kb_species' };
const KOOKA_HOME = { x: 225, z: 340 }, KOOKA_N = { low: 2, medium: 3, high: 3, ultra: 4 };   // open parkland with big old gums between the house and the southern gardens
const DRAGON_HOME = { x: 70, z: 92 }, DRAGON_N = { low: 2, medium: 3, high: 4, ultra: 5 };   // the riverside vegetation below the amphitheatre (park strategy)
const POSSUM_HOME = { x: 110, z: 165 }, POSSUM_N = { low: 2, medium: 3, high: 4, ultra: 5 };   // a stand where a few trees' branches come within a leap
const IBIS_HOME = { x: 340, z: 205 };
const FLOCK_HOME = { x: 290, z: 236 };
const WEATHER = { changing: { s: 0.9, w: 1.4 }, calm: { s: 0.6, w: 0.4 }, breezy: { s: 1.3, w: 2.2 }, windy: { s: 2.3, w: 4.5 } };
const FLOCK_N = { low: 2, medium: 3, high: 5, ultra: 6 };
const daySeed = () => Math.floor(Date.now() / 86400000);
const AP_KEEP = ['camera', 'first', 'vision', 'photo', 'escape', 'menu', 'time', 'hideui', 'primary-up'];   // these leave the autopilot on

export async function boot(opts = {}) {
  const g = new Game(opts); window.__twe = g;
  try { await g.init(); } catch (e) { console.error(e); UI.fail(e.message || String(e)); throw e; }
  return g;
}

export class Game {
  constructor(opts) {
    this.opts = opts; this.save = loadSave(); const S = this.save.settings;
    this.amb = new ParkAudio(this);
    // Safari omits deviceMemory. Start conservatively on touch hardware
    // with an unknown budget. An explicit choice always takes precedence.
    const mobile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>1;
    const initial = (navigator.deviceMemory || (mobile ? 2 : 4))<=2 || navigator.hardwareConcurrency<=2 ? 'low' : mobile ? 'medium' : 'high';
    this.presetName = GRAPHICS[opts.preset] ? opts.preset : GRAPHICS[S.preset] ? S.preset : initial;
    this.t = 0; this.paused = false; this.photo = false; this.mode = 'free'; this.animals = {}; this.target = null; this.meter = new FrameMeter(); this.fps = 0;
    this.clock = new Clock(); this.needs = new Needs(); this.story = null; this.replay = 0; this.lastBlossomTree = null; this.senseReady = 0; this.stageMods = {}; this.lastDrinkT = -1;
  }
  async init() {
    Object.assign(GRAPHICS.low,{pr:0.64, treeLo:39, treeFar:610});
    GRAPHICS[this.presetName].grass = 0; // This edition supplies its own ground cover.
    const skins = this.presetName === 'low' ? null : prepareSkins('./');
    const W = this.W = await loadPark({ base: '../parramatta-park-v3/', build: this.opts.build, preset: this.presetName, canvas: $('c'), ui: UI,
      onContextLost: () => { this.lost = true; $('glLost').classList.add('on'); this.persist(); } });
    if (this.presetName==='low') {
      W.maxPR=Math.min(W.maxPR,Math.sqrt(325000/(innerWidth*innerHeight)));
      W.pr=W.maxPR;
      W.renderer.setPixelRatio(W.pr);
    }
    canopy(W); this.riverfront = addRiverfront(W);                          // Phase 10: the map continues down the river to the city (before the world reads W.H)
    this.north=addNorthBank(W);
    W.vegetation = woodland(W);
    prepareLensDepth(W);
    if (this.presetName === 'high') softenFlightEdges(W);
    this.scene = W.scene; this.camera = W.camera; this.renderer = W.renderer; this.pr = W.pr;
    // Count every scene and post pass together. Three's default auto-reset
    // leaves only the last full-screen triangle in the benchmark.
    this.renderer.info.autoReset=false;
    UI.status('Placing wildlife…');
    const branches = this.branches = new BranchIndex(W);
    this.env = { companionFox: (young) => companionFox(this.scene,young), H: W.H, roofAt: W.roofAt, floor: (x, z, y) => Math.max(W.H(x, z), W.roofAt(x, z, y)), overWater: W.overWater, waterLevel: W.waterLevel,
      branches, trees: W.trees.list, col: W.col, center: { x: 130, z: 80 }, radius: 1100, wind: new THREE.Vector3(),
      // open water a bird can float on: inside the river outline, where the ground model is below the surface
      swimmable: (x, z) => W.overWater(x, z) && W.H(x, z) < W.waterLevel + 0.15 };
    this.env.gripSpace = new GripSpace(this);
    this.env.solidSpace = new SolidSpace(W,branches);
    this.life = new ParkLife(W, this.scene);
    batchDistrict(W.gen.group);
    mergeStatic(W.bridges?.group);                               // Phase 9: the bridges' small boxes drawn as one mesh per material
    this.camp = new Camp(this.env, this.scene, this.presetName === 'low' ? 160 : 700);
    this.flock = new Flock(this.env, this.scene, SPECIES.cockatoo, FLOCK_N[this.presetName] ?? 3, { ...FLOCK_HOME }, daySeed());
    // ducks (Phase 6): water effects, the AI ducks on the river (they replace the shared park's placeholder ducks)
    this.treeWeather = new TreeWeather(this);
    this.parkLight = new ParkLight(W);
    this.riverLight = new RiverLight(this);
    this.fx = new WaterFX(this.scene, W.waterLevel); this.leafFx = new LeafFX(this.scene);
    this.autopilot = new Autopilot(this);                        // Phase 10: Free Roam autopilot (the animal goes about its life)
    this.vision = new Vision(this);                              // Phase 10: animal vision (a filter over the finished frame)
    this.duckHome = waterNear(this.env, START.duck.x, START.duck.z, 160) || { x: START.duck.x, z: START.duck.z };
    this.ducks = new DuckFlock(this.env, this.scene, SPECIES.duck, DUCK_N[this.presetName] ?? 3, this.duckHome, this.fx);
    for (const d of this.life.ducks || []) d.g.visible = false;
    // AI ibis (Phase 7) replace the shared park's placeholder ibis the same way
    this.ibisHome = { ...IBIS_HOME }; this.ibises = new IbisFlock(this.env, this.scene, SPECIES.ibis, IBIS_N[this.presetName] ?? 5, this.ibisHome, daySeed());
    for (const b of this.life.birds || []) b.g.visible = false;
    // possums (Phase 7): their den hollows and a few territorial neighbours; out at night whatever animal you are
    this.possumHome = { ...POSSUM_HOME }; this.possums = new PossumNeighbours(this.env, this.scene, SPECIES.possum, POSSUM_N[this.presetName] ?? 3, this.possumHome, daySeed());
    this.possums.onEvent = e => this.onWorld('possum:' + e.type, e);
    // water dragons (Phase 7): a few on the bank by the amphitheatre
    this.dragonHome = { ...DRAGON_HOME }; this.dragons = new DragonNeighbours(this.env, this.scene, SPECIES.waterdragon, DRAGON_N[this.presetName] ?? 3, this.dragonHome, daySeed());
    this.dragons.onEvent = e => this.onWorld('dragon:' + e.type, e); this.warmth = 40;
    // kookaburras (Phase 7): a family territory with hunting perches, nest hollows and a neighbouring family; the prey
    this.kookaHome = { ...KOOKA_HOME }; this.kookas = new KookaFamily(this.env, this.scene, W, SPECIES.kookaburra, KOOKA_N[this.presetName] ?? 3, this.kookaHome, daySeed());
    this.kookas.onEvent = e => this.onWorld('kooka:' + e.type, e); this.prey = new PreyField(this.env, this.scene, W, daySeed(), this.kookaHome, this.kookas.R); this.homeGround = 60; this.sectorT = [];
    // landing spots that aren't tree-model branches: the kookaburra's nest candidates, the cockatoo's hollows (once found)
    this.env.extraSites = a => a !== this.animal ? null : a.species.id === 'kookaburra' ? this.kookas.nests.list : a.species.id === 'cockatoo' ? this.kit?.hollows?.list.filter(h => h.found) || null : null;
    this.res = new Resources(this.env, this.scene, W, CAMP); this.flock.res = this.res; this.ducks.res = this.res; this.ibises.res = this.res;
    this.flock.avoidPatch=n=>manual(this) && avoidLawn(this,n);
    this.res.place(parkSeed(this.save,daySeed()), this.anchors());
    restoreForage(this.save,this.res,FOOD);
    // the ecosystem: weather, heat, human activity and flowering, planned per game day (ecology.js)
    this.eco = new Ecology(this, parkSeed(this.save,daySeed())); this.flock.eco = this.eco; this.ducks.eco = this.eco; this.ducks.onEvent = e => this.onWorld('duck:' + e.type, e); this.ibises.eco = this.eco; this.ibises.onEvent = e => this.onWorld('ibis:' + e.type, e);
    this.flock.onEvent = e => this.onWorld(e.type, e); this.camp.onEvent = e => this.onWorld(e.type, e);
    this.lab = new FlightLab(this.env, this.scene);
    if (this.presetName === 'high') this.prepareHigh = highView(W, this.camp.detail, this.res.group);
    this.landmarks = W.data.landmarks;
    this.natureSound = new NatureSound(this);
    this.voices = new Voices(this.amb); this.voices.cue = (k, t, gap) => this.hud?.cue(k, t, gap);   // sound captions (Phase 9)
    this.rig = new CameraRig(this.camera, this.env); this.rig.reduced = !!this.save.settings.reduced;
    this.env.reducedMotion = this.rig.reduced;
    this.input = new Input($('c'), (a, d) => this.onAction(a, d)); this.input.sens = this.save.settings.sens;
    document.body.classList.toggle('lefty', !!this.save.settings.lefty); document.body.classList.toggle('updown', !!this.save.settings.updown);
    this.kit = new Kit(this); this.dyn = new Dynamic(this); this.kit.reset();
    this.pair = new Pair(this); this.growth=new Growing(this); this.neighbours=new Neighbours(this); this.encounters=new Encounters(this); this.park=new OnePark(this); this.instincts=new WildInstincts(this); this.sky=new WildSkies(this); this.hud = new HUD(this);
    this.discovery = new Discovery(this); this.M = { careerDef, dailyDef, dateKey, JOURNEYS, CAREER };   // (M: for tests and the menu)                       // Phase 8: the Discovery journal (its pins show in Discovery mode)
    $('obj').addEventListener('click', () => { if (this.sky?.dismiss()) return; else if (this.park?.card()) this.park.stop(); else if (this.dyn.cur) this.dyn.skip(); });
    addEventListener('resize', () => { W.resize(); this.hud.bg = null; });
    this.skins = await skins;
    this.playmates = new Playmates(this);
    this.communication = new Communication(this);
    this.birdLife = new BirdLife(this);
    this.foxLife = new FoxLife(this);
    this.lens = new WildLens(this,{bar:$('lensBar'), identity:$('lensName'), header:$('lensHeader'), notes:$('lensNotes'),
      watch:$('bWild'), title:$('lensTitle'),
      next:$('lensNext'), back:$('lensBack'), iris:$('lensIris')});
    this.setSpecies(PLAYABLE.includes(this.save.current) ? this.save.current : PLAYABLE[0], { quiet: true });
    this.applyWeather();
    W.resize();
    W.trees.update(this.camera, 0, true); this.rig.update(0.016, this.animal, this.input.I); this.animal.animate(0.016, false);
    try { this.renderer.compile(this.scene, this.camera); } catch { }
    addEventListener('visibilitychange', () => { if (document.hidden) {this.persist();} }); addEventListener('pagehide', () => this.persist());
    $('pCapture').onclick = () => this.capture(); $('pExit').onclick = () => this.setPhoto(false);
    $('sumFree').onclick = () => { $('summary').classList.remove('on'); this.setMode('free'); };
    $('jAuto').onclick = () => this.setAuto(!this.journey?.auto); $('jExit').onclick = () => this.setMode('free');
    this.tourVoice = new TourVoice(this);
    UI.ready(pick => this.start(pick), PLAYABLE);
  }
  start(pick) {
    if (pick && PLAYABLE.includes(pick) && pick !== this.animal.species.id) this.setSpecies(pick, { quiet: true });
    this.started = true; UI.started = true; this.applyAudio(); this.applyTextSize();
    this.timer = new THREE.Timer(); this.timer.connect?.(document); this.renderer.setAnimationLoop(() => this.frame());
    const q = UI.exhibit ? new URLSearchParams() : (UI.launchQuery || new URLSearchParams(location.search));
    if (q.get('species') && PLAYABLE.includes(q.get('species'))) this.setSpecies(q.get('species'));
    const m = q.get('mode'); if (UI.tour) this.setMode('tour');
    else if (UI.feather || (m==='story' && q.get('species')==='cockatoo' && q.get('adventure')==='lostFeather')) this.setMode('story',{adventure:'lostFeather'});
    else if (UI.dusk || m === 'river') this.setMode('river'); else if (['lab', 'story', 'survival', 'life'].includes(m)) this.setMode(m);
    if (this.mode==='free' && q.has('view') && flyIn(this,q.get('view'))) {
      this._flyT=this.t;
      this.clock.set(this.presetHours(q.get('view')==='stadium'?'night':'morning'),0);
      this.applyLighting();
    }
    this.amb.primeStory();
    $('fps').hidden=!q.has('bench');
    if (q.has('bench')) this.startBench();
    if (this.mode === 'free') this.hud.toast(`${this.animal.species.name} · Free Roam`);
  }

  /* ------------------------------------------------ species, modes, time, weather */
  makeAnimal(id) {
    const a = new Animal(SPECIES[id], this.env, { model: portrait(this.scene, SPECIES[id], this.skins) });
    const rec = speciesRecord(this.save, id), k = a.contact;
    let placed = false;
    if (rec.pos && rec.state) {
      const p = new THREE.Vector3(...rec.pos);
      constrainNorth(p);
      if (rec.state === 'perch' || rec.state === 'hang') { const s = this.env.branches.nearest(p, rec.yaw || 0, 1.5, k, 0.005); if (s) { a.placeOnSite(s); placed = true; } }
      if (!placed && rec.state === 'ground') { a.placeOnGround(p.x, p.z, rec.yaw || 0, p.y); placed = true; }
      if (!placed && rec.state === 'swim' && a.swimM && this.env.swimmable(p.x, p.z)) { a.placeOnWater(p.x, p.z, rec.yaw || 0); placed = true; }
    }
    if (!placed) this.placeAtStart(a);
    return a;
  }
  // a high branch near a spot (cockatoo) or a hang site in the camp (flying-fox)
  anchors() { return { cockatoo: { x: 340, z: 262 }, flyingfox: CAMP, duck: this.duckHome, ibis: this.ibisHome, possum: this.possumHome || POSSUM_HOME, waterdragon: this.dragonHome || DRAGON_HOME, kookaburra: this.kookaHome || KOOKA_HOME }; }
  placeAtStart(a, at) {
    const id = a.species.id, st = at || START[id], pick = new THREE.Vector3(st.x, this.env.H(st.x, st.z) + (st.h || 12), st.z);
    if (id === 'waterdragon' && !at) { const free = (this.dragons?.spots || []).filter(p => !this.dragons.list.some(o => o.brain.spot === p)).sort((u, v) => Math.hypot(u.x - DRAGON_HOME.x, u.z - DRAGON_HOME.z) - Math.hypot(v.x - DRAGON_HOME.x, v.z - DRAGON_HOME.z)), s = free.find(p => this.dragonSun(p.x, p.z)) || free[0] || this.dragons?.spots[0]; a.submerged = false; if (s) { a.placeOnGround(s.x, s.z, Math.atan2(-(s.water.x - s.x), -(s.water.z - s.z)) + Math.PI); return; } a.placeOnGround(st.x, st.z, 0); return; }   // starts on the bank
    if (a.swimM) { const w = waterNear(this.env, st.x, st.z, 160); if (w) { a.placeOnWater(w.x, w.z, st.yaw ?? START.duck.yaw); return; } a.placeOnGround(st.x, st.z, 0); return; }
    if (id === 'ibis' && !at?.h) { a.placeOnGround(st.x, st.z, st.yaw ?? 0); return; }            // the ibis starts on its lawn
    if (id === 'kookaburra' && !at) { const s = (this.kookas?.perches || []).slice().sort((u, v) => u.top.distanceTo(pick) - v.top.distanceTo(pick))[0]; if (s) { a.placeOnSite(s); return; } }   // a hunting perch near the middle of the territory
    if (id === 'possum' && !at) { const d = this.possums.playerDen; a.hop = null; a.feedT = 0; if (d) { a.placeOnSite(d); a.denned = true; return; } }   // the possum wakes in its den
    const pool = id === 'flyingfox' && !at ? this.camp.sites : this.env.branches.treesNear(st.x, st.z, 45).flatMap(ti => this.env.branches.siblings({ tree: ti, id: -1 }));
    const s = pool.filter(o => o.height > 6 && o.r > 0.025).sort((u, v) => u.top.distanceTo(pick) - v.top.distanceTo(pick))[0];
    if (s) a.placeOnSite(s); else a.placeOnGround(st.x, st.z, st.yaw || 0);
  }
  setSpecies(id, o = {}) {
    if (!PLAYABLE.includes(id)) return;
    if (this.animal) {
      this.park?.capture();
      this.tourVoice?.reset();
      this.amb?.silence?.();
    }
    if (this.photo) this.setPhoto(false);
    this.lens?.close();this.lens?.show(false);this.communication?.reset();
    this.birdLife?.clear();this.foxLife?.clear();this.treeWeather?.reset();
    this.encounters?.reset();this.growth?.clear();this.neighbours?.clear();
    this.pair.clear();
    if (this.feather || this.tour || this.mode === 'life' || this.mode === 'river' || this.mode === 'lab' && SPECIES[id].flight.none) this.setMode('free');
    const previous = this.animal;
    if (previous) { capture(this); this.dyn.reset(); this.storeAnimal(); }
    this.dropCatch?.();
    this.animal = this.animals[id] ||= this.makeAnimal(id);
    this.playmates?.current?.resetVisit();
    // Keep the cached rig and its state, without asking Three to update
    // every joint of every previously selected animal on every frame.
    if (previous && previous !== this.animal) {
      previous.model.root.visible = false;
      this.scene.remove(previous.model.root);
    }
    const root = this.animal.model.root;
    if (root.parent !== this.scene) this.scene.add(root);
    root.visible = true;
    this.lastTreeView = null;
    this.save.current = id; document.body.dataset.species = id;
    this.rig.set(this.rig.mode === 'photo' ? 'third' : this.rig.mode); this.camera.fov = this.animal.species.camera.fov;
    if (this.mode === 'story' || this.mode === 'survival') this.setMode(this.mode); else if (this.mode === 'lab') this.lab.start(this.animal); else if (['career', 'daily', 'journey'].includes(this.mode) && !this._switching) this.setMode('free');
    resumeHabitat(this);
    this.park?.reset(); this.instincts?.reset(); this.sky?.reset();
    this.applyModeRules(); this.applyMods(); this.persist(); this.unlock(NOTE0[id], true);
    // The next flock update reads the camera before the first camera tick.
    if (previous && previous !== this.animal)
      this.rig.update(0, this.animal, { lookX: 0, lookY: 0, zoom: 1 });
    if (!o.quiet) this.hud.toast(`You are a ${this.animal.species.name.toLowerCase()}`);
  }
  presetHours(name) { const p = PRESETS[name] || PRESETS.midday; return p.hours ? p.hours(this.clock.base) : 12; }
  setMode(m, opt = {}) {
    const feather=m==='story' && opt.adventure==='lostFeather';
    if(feather) opt.def={species:'cockatoo'};
    if (m === 'river') opt.def = {species:'flyingfox'};
    // Reject stale mode requests before changing the active run or its controls.
    const requested = m === 'sandbox' ? opt.cfg?.species : opt.def?.species;
    if (requested && !PLAYABLE.includes(requested)) return;
    this.park?.capture();
    const oldMode=this.mode;
    this.hud.clearNotices?.();
    if (this.story && ['story','life'].includes(this.mode)) this.persist();
    this.tour?.dispose(); this.tour = null;
    if (this.autopilot?.on) this.setAutopilot(false);
    this.tourVoice?.reset();
    this.amb?.silence?.();
    this.feather?.dispose(); this.feather = null;
    this.night?.dispose(); this.night=null;
    this.dusk = null;
    this.hud.tipClose();
    // Phase 8 runs (career, daily, journey) pick their own species: switch first, without restarting the mode
    if (opt.def && opt.def.species && opt.def.species !== this.animal.species.id) { this._switching = true; this.mode = 'free'; this.setSpecies(opt.def.species, { quiet: true }); this._switching = false; }
    if (m === 'sandbox' && opt.cfg && opt.cfg.species !== this.animal.species.id && PLAYABLE.includes(opt.cfg.species)) { this._switching = true; this.mode = 'free'; this.setSpecies(opt.cfg.species, { quiet: true }); this._switching = false; }
    const a = this.animal, sp = a.species.id, S = this.save.settings;
    if (this.mode === 'sandbox' && m !== 'sandbox') this.leaveSandbox();
    this.lens?.close();this.lens?.show(false);this.communication?.reset();
    this.birdLife?.clear();this.foxLife?.clear();this.treeWeather?.reset();
    this.encounters?.reset();this.growth?.clear();this.neighbours?.clear();
    this.pair.clear(); this.objTarget = null; this.target = null;
    this.run?.dispose(); this.run = null; this.journey?.dispose(); this.journey = null; document.body.classList.remove('journey', 'auto'); this.discovery?.show(false);
    this.mode = m; this._skimT = 0; this.story = null; this.storyDef = null; this.lab.stop(); $('summary').classList.remove('on');
    this.dyn.reset(); this.kit.reset(); this.stageMods = {}; this.dropCatch();
    if (m === 'tour') { this.tour = new DayTour(this); this.setAutopilot(true); }
    if (m === 'river') { this.dusk = new Dusk(this); this.night=new NightJourney(this,this.dusk); }
    if (m === 'lab' && a.species.flight.none) { this.hud.toast(`The Flight Lab is for flyers. A climbing course for the ${a.species.name.toLowerCase()} comes in a later update.`, 4000); m = this.mode = 'free'; }
    if (m === 'lab') { this.lab.start(a); this.hud.toast('Flight Lab: fly through the six rings, then land on the beacon tree'); }
    if (m === 'life' && !LIFE[sp]) { this.hud.toast(`Life Story for the ${a.species.name.toLowerCase()} comes in a later update. Try its story instead.`, 4000); m = this.mode = 'free'; }
    if(feather) this.feather=new LostFeather(this,opt.restart);
    else if (m === 'story' || m === 'life') {
      const life = this.rec().life;
      const practice=m==='life' && LIFE[sp].chapters.find(c=>c.id===opt.practice && life.done.includes(c.id));
      const def = this.storyDef = m === 'life' ? practice || LIFE[sp].chapters[chapterIndex(life,LIFE[sp])] : { ...STORIES[sp], setup: g => sp === 'cockatoo' ? g.kit.firstDay() : sp === 'duck' ? g.kit.duckMorning() : sp === 'ibis' ? g.kit.ibisDay() : sp === 'possum' ? g.kit.possumNight() : sp === 'waterdragon' ? g.kit.dragonMorning() : sp === 'kookaburra' ? g.kit.kookaDawn() : g.kit.firstNight(), night: sp === 'flyingfox' };
      this.replay++; this.story = new Story(this, def); this.lastBlossomTree = null;
      if (supported(sp)) this.senseReady=this.t;
      const cp=!opt.restart && !practice && checkpointFor(this,m,def);
      Object.assign(this.story,{owner:sp,practice:!!practice,seed:cp?.seed ?? daySeed()+this.replay*7919,layout:cp?.layout ?? this.replay,creche:cp?.creche});
      this.res.place(this.story.seed, this.anchors());
      this.stageMods = def.mods || {}; this.applyMods(); a.feedT = 0;
      def.setup(this); if (a.site) this.story.flags.trees.add(a.site.tree);
      this.storyStartH = def.h ?? def.start?.h ?? this.clock.sunset + 0.15; this.clock.set(this.storyStartH, def.scale);
      this.needs.set(def.intensity || 'relaxed'); this.needs.reset(75); a.energy = 100; this.storyT0 = this.t;
      if (cp) this.hud.toast(restore(this,cp),6000);
      else this.hud.toast(m === 'life' ? `${LIFE[sp].stages[def.stage]} · ${def.title}: ${def.intro}` : `${def.title}: ${def.intro}`, 6500);
    }
    if (m==='life' || m==='story') this.persist();
    if (m === 'survival') {
      const L = INTENSITY[S.intensity] || INTENSITY.normal; this.res.place(daySeed() + 31 * (++this.replay), this.anchors(), L.renew || 1);
      if (sp === 'cockatoo') this.flock.reset({ ...FLOCK_HOME }); if (sp === 'duck') this.ducks.reset(this.duckHome); if (sp === 'ibis') this.ibises.reset(this.ibisHome); if (sp === 'possum') this.possums.reset(); if (sp === 'waterdragon') { this.dragons.reset(); this.warmth = 35; } if (sp === 'kookaburra') { this.kookas.reset(); this.homeGround = 70; }
      this.placeAtStart(a); this.needs.set(S.intensity); this.needs.reset(80); a.energy = 100;
      this.survStart = { day: 1, h: sp === 'flyingfox' || sp === 'possum' ? this.clock.sunset + 0.15 : 7.0 }; this.clock.day = 1; this.clock.set(this.survStart.h, 60 * (L.slowTime || 1));
      this.hud.toast(`Survival (${L.label}): eat, drink, rest and stay safe for as long as you can.`, 5000);
    }
    if (m === 'free') { this.hud.toast('Free Roam'); if (this.flock.mode !== 'wander') { this.flock.mode = 'wander'; this.flock.joinedOnce = false; } }   // a story's flock mode doesn't carry over
    if (m === 'career' || m === 'daily' || m === 'journey') this.startRun(m, opt.def);
    if (m === 'discovery') { this.discovery.show(true); const c = this.discovery.counts(), n = Object.values(c).reduce((s, v) => s + v[0], 0), N = Object.values(c).reduce((s, v) => s + v[1], 0); this.hud.toast(`Discovery: explore the park and fill your journal (${n} of ${N} found). The blue beacons mark places to find.`, 4500); }
    if (m === 'sandbox') this.applySandbox(opt.cfg || this.save.sandbox || this.sandboxDefaults());
    // Story, sandbox and challenges may have replaced all feeding nodes.
    if(this.park && m==='free' && oldMode!=='free'){
      this.res.place(parkSeed(this.save,daySeed()),this.anchors());
      this.food=this.res.at(a);this.feeding=null;this.target=null;
    }
    resumeHabitat(this);
    this.park?.reset(); this.instincts?.reset(); this.sky?.reset();
    this.applyModeRules(); this.applyMods();
  }
  // a Wildlife Career challenge, the Daily Challenge or a Scenic Journey
  startRun(m, def) {
    const a = this.animal; if (!def) return; this.runDef = def; this.replay++; this.kit.reset(); a.feedT = 0; this.dropCatch();
    // a fair start: nothing left over from Free Roam, a story or an earlier run (a forced storm or picnic, dogs and people about, a stick in the bill)
    this.eco.forced = {}; this.eco.humans.clear(); this.eco.threats.length = 0; if (this.carry) { this.carry = null; this.showStick(false); } this.res.place(m === 'career' ? hashStr('twe-career:' + def.id) : def.daily ? def.seed : daySeed() + this.replay * 7919, this.anchors());   // a career challenge has the same food every attempt
    const h = typeof def.h === 'function' ? def.h(this) : def.h ?? 9; this.clock.set(((h % 24) + 24) % 24, def.scale ?? (m === 'journey' ? 15 : 0)); this.applyLighting();
    this.needs.set(def.needs ? 'normal' : 'off'); this.needs.reset(80); a.energy = 100;
    if (m === 'journey') {
      def.setup ? def.setup(this) : this.placeAtStart(a); if (a.species.canopy && a.denned) a.act('leaveden');
      this.journey = new JourneyRun(this, def); this.journey.start(); document.body.classList.add('journey'); document.body.classList.toggle('auto', this.journey.auto); this.rig.set('cinematic'); $('jAuto').hidden = !def.auto; $('jAuto').textContent = this.journey.auto ? 'Autopilot: on' : 'Autopilot: off';
      return;
    }
    this.run = new ChallengeRun(this, def); this.run.start();
    this.hud.toast(`${m === 'daily' ? 'Daily Challenge' : 'Wildlife Career'} · ${def.title}: ${def.blurb}${def.kind !== 'course' || !def.daily ? ' ' + criteria(def).join(' · ') : ''}`, 6500);
  }
  runEnd() {
    const run = this.run, d = run.def, R = run.result; this.run = null; this.objTarget = null;
    const daily = !!d.daily;
    let store = daily ? (this.save.daily ||= {}) : (this.save.career ||= {}), key = daily ? d.daily : d.id;
    // A roster change can generate a different challenge for the same day.
    // Preserve the earlier score without comparing unrelated tasks or units.
    if (daily && store[key]?.species && store[key].species !== d.species) {
      store = store[key].alternates ||= {};
      key = d.species;
    }
    const prev = store[key] || { runs: 0, best: null, medal: '' };
    const better = R.score !== null && (prev.best === null || prev.best === undefined || (d.better === 'low' ? R.score < prev.best : R.score > prev.best));
    store[key] = { ...prev, runs: (prev.runs || 0) + 1, best: better ? R.score : prev.best, medal: better ? R.medal : prev.medal || '', species: d.species, task: d.task || null, title: d.title, tiers: d.tiers.slice(), better: d.better, unit: d.unit || '', kind: d.kind };
    const crit = criteria(d).join(' · '), streak = daily ? this.dailyStreak() : 0;
    $('sumBody').innerHTML = `<h2>${d.title}: ${R.failed ? R.failed : R.medal ? R.medal : 'no medal this time'}</h2><p>${R.failed ? 'Try again: the targets stay the same.' : `Result: <b>${scoreText(d, R.score)}</b>${better && prev.best !== null && prev.best !== undefined ? ' (a new personal best)' : ''}.`} Best: ${scoreText(d, store[key].best)}${store[key].medal ? ` · ${store[key].medal}` : ''}.</p><p class="small">${crit}</p>${daily ? `<p class="small">Daily Challenge for ${d.daily}. ${streak > 1 ? `Medal streak: ${streak} days.` : 'Come back tomorrow for a new one.'} Records stay on this device.</p>` : ''}`;
    if (run.mission) {
      $('sumBody').innerHTML+='<p class="small">'+d.blurb+'</p>';
      this.applyMods();
    }
    $('summary').classList.add('on'); this.persist(); $('sumAgain').textContent = 'Try again';
    $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode(daily ? 'daily' : 'career', { def: daily ? dailyDef(d.daily, PLAYABLE) : careerDef(d.id) }); };
    this.voices.grip?.();
  }
  dailyStreak() { const D = this.save.daily || {}; let n = 0; const day = new Date(); for (;;) { const r = D[dateKey(day)]; if (!r || !(r.medal || Object.values(r.alternates || {}).some(x => x.medal))) break; n++; day.setDate(day.getDate() - 1); } return n; }
  journeyEnd() {
    const J = this.journey, d = J.def; this.journey = null; document.body.classList.remove('journey', 'auto'); this.rig.set('third'); J.dispose();
    const r = this.rec(), rec = (r.records.journeys ||= {}); rec[d.id] = (rec[d.id] || 0) + 1;
    $('sumBody').innerHTML = `<h2>${d.title}: journey complete</h2><p>${Math.round(J.t / 60 * 10) / 10} minutes. You can take photos at any time with Photo mode.</p>`;
    $('summary').classList.add('on'); this.persist(); $('sumAgain').textContent = 'Go again'; const sp = this.animal.species.id; $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode('journey', { def: { ...JOURNEYS[sp], species: sp } }); };
  }
  setAuto(on) { const J = this.journey; if (!J || !J.def.auto) return; J.auto = on; document.body.classList.toggle('auto', on); $('jAuto').textContent = on ? 'Autopilot: on' : 'Autopilot: off'; if (!on) this.hud.toast('You have the controls. Turn the autopilot back on at the top of the screen.', 2600); }
  /* ---- Sandbox: the player sets up the world (species, start, time, weather, needs, wildlife, people, food, assistance) */
  sandboxDefaults() { return { species: this.animal.species.id, start: 'home', time: 'auto', weather: 'calm', needs: 'off', wildlife: 'normal', people: 'normal', food: 'normal', assist: true, flow: false }; }
  applySandbox(cfg) {
    const S = this.save.settings, a = this.animal, E = this.eco; cfg = { ...this.sandboxDefaults(), ...cfg, species: a.species.id }; this.sandbox = cfg; this.save.sandbox = cfg;
    this._sbPrev ||= { assist: S.assist, weather: S.weather }; S.assist = !!cfg.assist; S.weather = cfg.weather === 'storm' ? 'calm' : cfg.weather; this.applyWeather();
    if (cfg.weather === 'storm') E.forced.storm = 0.9; else delete E.forced.storm;
    this.clock.set(this.presetHours(cfg.time === 'auto' ? a.species.startTime : cfg.time), cfg.flow ? 60 : 0); this.applyLighting();
    this.needs.set(cfg.needs); this.needs.reset(80); a.energy = 100;
    const renew = cfg.food === 'plenty' ? 2 : cfg.food === 'scarce' ? 0.5 : 1; this.res.place(daySeed() + 13 * (++this.replay), this.anchors(), renew);
    for (const n of this.res.nodes) { if (n.kind === 'water') continue; const k = cfg.food === 'plenty' ? 1.6 : cfg.food === 'scarce' ? 0.5 : 1; n.max = Math.max(1, Math.round(n.max * k)); n.uses = n.dormant ? 0 : n.max; }
    this.setPopulation(cfg.wildlife); this.setPeople(cfg.people);
    const l = cfg.start !== 'home' && this.landmarks.find(x => x.id === cfg.start);
    if(!flyIn(this,cfg.start)) this.placeAtStart(a,l?{x:l.x+4,z:l.z+4,h:12}:undefined);
    this.hud.toast('Sandbox: your world, your rules. Switch animals at any time from the menu.', 3200);
  }
  leaveSandbox() { const S = this.save.settings; if (this._sbPrev) { S.assist = this._sbPrev.assist; S.weather = this._sbPrev.weather; this._sbPrev = null; this.applyWeather(); } delete this.eco.forced.storm; this.setPopulation('normal'); this.setPeople('normal'); this.sandbox = null; }
  // wildlife population: quiet parks every second AI animal; busy adds a second cockatoo flock and a second group of ibis
  setPopulation(level) {
    for (const L of [this.flock.birds, this.ducks.birds, this.ibises.birds, this.possums.list, this.dragons.list, this.kookas.list]) L.forEach((b, i) => { b.parked = level === 'quiet' && i % 2 === 1; if (b.parked) b.model.root.visible = false; });
    if (level === 'busy' && !this.extraLife) { const F = new Flock(this.env, this.scene, SPECIES.cockatoo, 4, { x: 120, z: 40 }, daySeed() + 5), B = new IbisFlock(this.env, this.scene, SPECIES.ibis, 4, { x: 160, z: 300 }, daySeed() + 9);
      F.res = B.res = this.res; F.eco = B.eco = this.eco; this.extraLife = [F, B]; }
    this.extraOn = level === 'busy'; for (const X of this.extraLife || []) for (const b of X.birds) b.model.root.visible = this.extraOn;
    this.population = level;
  }
  // human activity: none clears people, dogs, picnics and crews; busy brings picnics, dogs and joggers all day
  setPeople(level) {
    const E = this.eco, F = E.forced; for (const k of ['picnic', 'picnicAt', 'dogs', 'joggers', 'crew']) delete F[k];
    if (level === 'none') { F.picnic = false; F.dogs = false; F.joggers = false; F.crew = false; E.humans.clear(); }
    if (level === 'busy') { const pp = E.plan?.picnic; F.picnic = true; F.dogs = true; F.joggers = true; F.picnicAt = pp ? { x: pp.x, z: pp.z } : { x: 340, z: 205 }; }   // a picnic every day, even on days whose plan has none (on the open lawns)
    this.noPeople = level === 'none'; this.people = level;
  }
  rec() { return speciesRecord(this.save, this.animal.species.id); }
  placeLabel(id) { return PLACE_NAMES[id] || 'A new place'; }
  // life stage (or carrying young) combined with practised skills
  applyMods() {
    const m = this.stageMods || {}, k = skillMods(this.run?.mission ? {} : this.rec().skills);
    const pupil=this.growth?.control;
    pupil?.modify(k);
    const size=pupil ? .82 : m.size;
    this.animal.setMods({ ...m, size, flapCost: (m.flapCost ?? 1) * k.flapCost, rangeAdd: k.rangeAdd });
    this.animal.sizeK=size??1;
    this.animal.swimK = k.swim; this.animal.climbK = k.climb; this.skill = k;
  }
  addXP(key, n = 1) {
    if (this.bench || this.story?.practice || this.growth?.piloting || this.autopilot?.on || this.mode==='sandbox' || this.journey?.auto) return;
    // Repeated calls to the same neighbours are still audible.
    if (key === 'social') {
      if (this.t < (this.animal.socialReady || 0)) return;
      this.animal.socialReady = this.t + 12;
    }
    const r = this.rec(); const before = skillLevel(key, r.skills[key]); r.skills[key] = (r.skills[key] || 0) + n; const after = skillLevel(key, r.skills[key]);
    if (after > before) {
      const group = key === 'social' && this.pair?.company;
      const notice = group?.returnNotice && this.t-group.returnedAt <= 3.5 ? group.returnNotice : '';
      const level = SKILLS[key].label+' improved to level '+after;
      if (!UI.exhibit) this.hud.toast(notice ? notice+' '+level+'.' : level+': '+SKILLS[key].effect(after), 4000);
      this.applyMods();
    }
  }
  unlock(id, quiet) { const C = this.save.codex ||= []; if (!NOTES[id] || C.includes(id)) return; C.push(id); if (!quiet && !this.dusk && !this.feather) this.hud.toast(`New field note: ${NOTES[id].title}`, 2600); }
  // record something that happened: chapter counters, skills, notes
  mark(name, n = 1) { const f = this.story?.flags; if (f) f.count[name] = (f.count[name] || 0) + n; if (this.run) this.run.count[name] = (this.run.count[name] || 0) + n; }
  applyModeRules() {
    const S = this.save.settings;
    if (this.mode === 'free' || this.mode === 'discovery') { this.needs.set(S.freeNeeds && this.mode === 'free' ? 'relaxed' : 'off'); this.clock.set(this.presetHours(this.timeName()), S.timeFlow ? 60 : 0); }
    if (this.mode === 'lab') { this.needs.set('off'); this.clock.set(this.presetHours(this.timeName()), 0); }
    this.applyLighting();
  }
  timeName() { const s = this.save.settings.time; return !s || s === 'auto' ? this.animal.species.startTime : s; }
  applyTime() { this.applyModeRules(); }
  applyLighting() {
    const at = this.W.atmo;
    at.nightVision = this.animal.species.nightVision ? 1 : 0.35;
    const s = at.set(this.clock.date);
    this.day = s.day;
    this.north?.update(at.night);
    this.parkLight?.relight(s);
    // A little reflected sky under the canopy. Weather still attenuates it.
    at.hemi.intensity += 0.13 + (this.animal.species.id === 'flyingfox' ? 0.085 * at.night : 0);
    at.sun.shadow.normalBias = 0.018;
    if (this.scene.userData.coat) this.scene.userData.coat.uniforms.skyPhase.value = Math.min(2, at.night * 2);
    this.eco?.captureLight();
    this.W.trees.setDaylight(s.day, at.night); this.res.setNight(at.night, this.animal.species.id); this.clockText = this.clock.text;
  }
  applyWeather() { const w = WEATHER[this.save.settings.weather] || WEATHER.changing; wind.strength.value = w.s; this.windStrength = w.s; this.windBase = w.w; }
  applyTextSize() { document.documentElement.style.setProperty('--ts', { normal: 1, large: 1.15, larger: 1.3 }[this.save.settings.textSize] || 1); }   // Phase 9: text size
  applyAudio() {
    this.amb.apply();
    if (!this.save.settings.audio.master || !this.save.settings.audio.narration) this.tourVoice?.interrupt();
  }
  get meters() { return this.needs.on; }
  riverPoint() {
    // nearest point of open water (the river outline is a polygon, so step in from its nearest edge vertex)
    const a = this.animal; let best = null, bd = 1e9; for (const [x, z] of this.W.data.F.river[0]) { const d = Math.hypot(x - a.pos.x, z - a.pos.z); if (d < bd) { bd = d; best = { x, z }; } }
    if (!best) return null;
    // open water with nothing overhead (bridges and jetties count as roofs) for 8 m around
    const open = (x, z) => { if (!this.W.overWater(x, z)) return false; for (let k = 0; k < 9; k++) { const t = k / 8 * Math.PI * 2, r = k === 8 ? 0 : 8; if (this.W.roofAt(x + Math.cos(t) * r, z + Math.sin(t) * r) > -Infinity) return false; } return true; };
    let fallback = null;
    for (const r of [4, 7, 11, 16]) for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2, x = best.x + Math.cos(t) * r, z = best.z + Math.sin(t) * r; if (open(x, z)) return { x, z }; if (!fallback && this.W.overWater(x, z)) fallback = { x, z }; }
    // under a bridge here: look further along the river
    const ring = this.W.data.F.river[0], i0 = ring.findIndex(p => p[0] === best.x && p[1] === best.z);
    for (let d = 1; d < 80; d++) for (const i of [i0 + d * 3, i0 - d * 3]) { const p = ring[(i % ring.length + ring.length) % ring.length]; for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2, x = p[0] + Math.cos(t) * 7, z = p[1] + Math.sin(t) * 7; if (open(x, z)) return { x, z }; } }
    return fallback || best;
  }
  // nearest open water to a point (used for the camp's hot-evening dips)
  riverNear(x, z) { let best = null, bd = 1e9; for (const [px, pz] of this.W.data.F.river[0]) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { x: px, z: pz }; } }
    if (!best) return null; for (const r of [6, 10, 16, 24]) for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2, px = best.x + Math.cos(t) * r, pz = best.z + Math.sin(t) * r; if (this.W.overWater(px, pz)) return { x: px, z: pz, y: this.env.waterLevel }; } return null; }
  // what the flying-fox camp reacts to this frame
  campOpts() {
    const E = this.eco; if (E.mode === 'off') return {};
    const living=this.animal.species.id==='flyingfox' && manual(this);
    if ((this._foodAcc = (this._foodAcc || 0) - 1) < 0 || living!==this._livingCamp) {
      this._livingCamp=living;
      this._foodAcc=90;
      this._campFood=living?seasonalFood(this):this.res.nodes.filter(n=>
        (n.kind==='blossom'||n.kind==='fig') && n.uses>0 && !n.dormant);
      this._shadeCamp=living?refuge(this)?.bottom:null;
    }
    const threat = E.threats.find(t => ((t.kind === 'dog' && t.chasing) || t.kind === 'crew' || t.kind === 'crowd') && Math.hypot(t.x - CAMP.x, t.z - CAMP.z) < 55) || null;
    const dip = E.mode === 'full' && E.heat > 0.7 ? (this._dip ||= this.riverNear(CAMP.x, CAMP.z)) : null;
    return { storm: E.weather.storm, refuge:this._shadeCamp, food: this._campFood, threat, dip, hot: E.heat };
  }
  // the world reports something (ecology, flock, camp): tell the player when it's near enough to notice
  onWorld(type, d = {}) {
    const a = this.animal, sp = a.species.id, near = (x, z, r) => Math.hypot(x - a.pos.x, z - a.pos.z) < r, T = this._worldT ||= {};
    if (type === 'dragon:display' && this.animal.species.id === 'waterdragon') { this.hud.toast('A big male bobs his head and waves an arm: this is his stretch of bank.', 2600); this.unlock('dr_display'); return; }
    if (type === 'dragon:flee') return;
    if (type.startsWith('kooka:')) {                              // the kookaburra family and the neighbours
      const kb = sp === 'kookaburra', home = this.kookas.home, dh = Math.hypot(home.x - a.pos.x, home.z - a.pos.z), K = T;
      if (type === 'kooka:laugh') { if (d.a.pos.distanceTo(a.pos) < 120) this.discovery.observe('chorus'); this.kookaSound(d.a.pos, d.rival ? 0.9 : 0.8, d.rival ? 0.93 : 0.95 + 0.1 * ((d.a.brain.id * 37) % 10) / 10, 0.9); return; }
      if (type === 'kooka:farLaugh') { this.kookaSound(this.kookas.rivalHome, 0.5, 0.93, 0.8); return; }
      if ((type === 'kooka:dawnChorus' || type === 'kooka:duskChorus') && this.started && !this.bench) { if (kb && dh < 220 && (!K.kc || this.t - K.kc > 60)) { K.kc = this.t; this.hud.toast(type === 'kooka:dawnChorus' ? 'First light, and your family starts to laugh. Join in (Call)!' : 'Evening, and your family laughs together. Join in (Call)!', 3200); } else if (!kb && dh < 160 && (!K.kc2 || this.t - K.kc2 > 120)) { K.kc2 = this.t; this.hud.toast('A family of kookaburras is laughing nearby.', 2400); } return; }
      if (type === 'kooka:intrude' && kb && dh < 300) { this.hud.toast('A kookaburra from next door has landed inside your family’s territory.', 3000); this.dyn.urgent('rival'); }
      return;
    }
    if (type === 'possum:growl' && this.animal.species.id === 'possum') { this.hud.toast('A neighbour growls and rears up. This is its patch: back off.', 2600); this.unlock('pm_territory'); return; }
    if (type === 'possum:dispute' && this.animal.species.id === 'possum') {
      const a = this.animal; this.hud.toast('The neighbour lunges and chases you off! Give its tree a wide berth.', 3000); if (this.needs.on) this.needs.add('safety', -20);
      this.disputes = (this.disputes || 0) + 1; if (this.story) this.story.flags.disputes = (this.story.flags.disputes || 0) + 1; this._nearNb = false; this.mark('dispute');
      if (a.state === 'perch' && !a.hop) { const nb = d.a; a.bdir = -(a.bdir || 1); if (nb) a.yaw = a.faceYaw = Math.atan2(-(a.pos.x - nb.pos.x), -(a.pos.z - nb.pos.z)); } return;
    }
    const say = (k, text, ms = 3200, gap = 60) => { if (!this.started || this.bench || this.mode === 'lab') return; if (T[k] && this.t - T[k] < gap) return; T[k] = this.t; this.hud.toast(text, ms); };
    if (type === 'stormBuilding') say('sb', sp === 'cockatoo' ? 'Dark clouds are building. A storm is coming: find a dense tree.' : 'Dark clouds are building. A storm is coming.', 3800, 30);
    if (type === 'storm') say('st', 'Heavy rain and gusts. Stay sheltered close to a trunk.', 3200, 30);
    if (type === 'stormEnd') { const lost=stormLoss(this,d.done||[]); this._foodAcc=0;this.res.rain(); this.rainedAt = this.t; if (sp === 'ibis') { say('rw', 'After the rain the worms come up. The lawns are good probing now.', 3400, 60); this.dyn.urgent('worms'); } say('se', lost?'The storm stripped a familiar gum. Try another for the next day.':sp === 'flyingfox' && d.born?.length ? 'The storm has passed. Some gums lost their flowers; others have opened.' : 'The storm has passed.', 3600, 30); if (sp === 'flyingfox' && d.born?.length) this.dyn.urgent('bloom', d.born); }
    if (type === 'picnic' && near(d.x, d.z, 220)) say('pi', sp === 'cockatoo' ? 'People are setting up a picnic on a lawn nearby. There could be scraps.' : 'People are having a picnic on a lawn nearby.');
    if (type === 'dog' && d.offLead && near(d.pos.x, d.pos.z, 180)) say('dg', 'A dog is running off the lead nearby. Keep off the ground.');
    if (type === 'crew' && near(d.x, d.z, 260)) say('cr', 'A tree crew has fenced off a big gum nearby. Birds keep clear of it today.', 3600, 120);
    if (type === 'roostMoved' && sp === 'cockatoo') say('rm', 'Tree workers are at the roost tree. The flock will roost in another tall gum tonight.', 3800, 120);
    if (type === 'discover' && sp === 'cockatoo' && near(d.x, d.z, 160)) say('di', d.kind === 'scraps' ? 'The flock has spotted the picnic.' : `One of the flock has found ${FOOD[d.kind].label.toLowerCase()} nearby.`, 2800, 45);
    if (type==='flush' && sp==='cockatoo') scatter(this,d);
    if (type === 'flush' && sp === 'cockatoo' && (d.kind === 'dog' || d.kind === 'crew') && near(d.x, d.z, 90)) say('fl', d.kind === 'dog' ? 'A dog sends the flock screeching up into the trees!' : 'The crew’s noise sends the flock up and away.', 2600, 40);
    if (type === 'campLift' && sp === 'flyingfox' && near(CAMP.x, CAMP.z, 320)) say('cl', 'Something has disturbed the camp. Part of the colony lifts off and circles.', 3200, 60);
    if (type === 'campLift') { const r = this.rec(); r.stats.campLifts = (r.stats.campLifts || 0) + 1; }
    if (type === 'duck:flush' && sp === 'duck' && near(d.x, d.z, 120)) say('dfl', d.kind === 'dog' ? 'A dog at the water’s edge: the ducks spring up and fly off.' : 'The ducks take off from the bank.', 2600, 40);
  }
  survivedText() { const h = (this.clock.day - 1) * 24 + this.clock.h - (this.survStart?.h || 0); const d = Math.floor(h / 24); return `${d ? d + ' d ' : ''}${Math.floor(h % 24)} h`; }

  /* ------------------------------------------------ input actions */
  onAction(a, d) {
    if(UI.station?.intercept(a))return;
    if(this.feather && this.feather.ending!==null) {
      if(a==='escape' && !this.feather.over)this.feather.skip();
      return;
    }
    if(this.night && this.night.ending!==null) {
      if(a==='escape' && !this.night.over) this.night.skip();
      return;
    }
    if (!this.started) return;
    if (this.lens?.active && !this._apAct) {
      if(a==='escape' && this.lens.signals?.expanded){ this.lens.signals.hide(); return; }
      this.lens.close();
      if (a==='tap' || a==='escape') return;
    }
    if (this.tour && !this._apAct) {
      if (this.tour.ended) return;
      if (this.autopilot.on && !this.photo && !this.paused && (a === 'tap' || a === 'hideui')) {
        this.tour.toggleControls();
        return;
      }
      this.tour.showControls();
      // Flight inputs must not abandon a film. Keep deliberate Take control
      // available in the home player. The station stays in the film.
      if (this.autopilot.on && this.tour.film && !AP_KEEP.includes(a) && a !== 'autopilot') {
        if (a === 'primary-down' && !this.paused && !this.photo) this.tour.togglePause();
        return;
      }
      if (this.tour.replay && !['escape','menu'].includes(a)) return;
      // Vision changes the image only. Let viewers compare a paused
      // frame without advancing the clock or moving the camera.
      if (this.autopilot.on && (a === 'tap' || (this.tour.hold && !['escape','menu','autopilot','vision'].includes(a)))) return;
    }
    if (a === 'autopilot' && (this.dusk || this.feather)) return (this.dusk || this.feather).toggle();
    if (a === 'autopilot') return this.setAutopilot(!this.autopilot.on);
    if (this.autopilot.on && !this._apAct && !AP_KEEP.includes(a)) this.setAutopilot(false);      // pressing an action takes the controls back
    const an = this.animal;
    if (a === 'menu' || (a === 'escape' && !this.photo)) { $('menu').classList.contains('on') ? this.hud.closeMenu() : this.hud.openMenu(); return; }
    if (a === 'escape' && this.photo) return this.setPhoto(false);
    if (a === 'photo') return this.setPhoto(!this.photo);
    if (this.photo && (a === 'camera' || a === 'first')) return;
    if (a === 'hideui') { document.body.classList.toggle('noui'); return; }
    if (a === 'camera') { const i = VIEWS.indexOf(this.rig.mode); this.rig.set(VIEWS[(i + 1) % VIEWS.length]); this.hud.toast({ third: 'Third-person camera', first: 'Animal-eye camera', cinematic: 'Cinematic camera', aerial: 'Aerial camera' }[this.rig.mode], 1400); return; }
    if (a === 'vision') return this.toggleVision();
    if (a === 'first') { this.rig.set(this.rig.mode === 'first' ? 'third' : 'first'); return; }
    if (a === 'time') { if (this.mode !== 'free' && this.mode !== 'discovery') { this.hud.toast('Time follows the mode here', 1400); return; } const order = ['auto', 'morning', 'midday', 'golden', 'dusk', 'night'], s = this.save.settings; s.time = order[(order.indexOf(s.time || 'auto') + 1) % order.length]; this.applyModeRules(); $('qTime').value = s.time; this.hud.toast(`Time: ${s.time === 'auto' ? 'species default' : s.time} · ${this.clockText}`); return; }
    if (this.paused || this.photo || this.blackout) return;
    if(this.feather?.action(a))return;
    if (an.species.canopy && ['primary-down', 'land', 'ground', 'alt'].includes(a)) return this.possumAction(a);
    if (an.species.lizard && ['primary-down', 'land', 'ground', 'alt'].includes(a)) return this.dragonAction(a);
    if (an.species.hunter && ['primary-down', 'land', 'ground', 'alt'].includes(a) && this.kookaAction(a)) return;
    if (a === 'primary-down') { if (['perch', 'hang', 'climb', 'swim'].includes(an.state) || (an.state === 'ground' && !an.species.flight.groundTakeoff)) { an.feedT = 0; an.act('takeoff'); } else if (an.state === 'approach') an.act('abort'); }
    if (this.dusk && an.state === 'fly' && (a === 'land' || a === 'tap') && !this.dusk.landing()) {
      if (a === 'land') this.hud.toast('Fly closer to the glowing tree to hang');
      return;
    }
    if (a === 'land') { if (an.state === 'fly') { if (!an.act('perchAt', { site: this.target })) this.hud.toast(an.contact === 'top' ? 'No branch close enough to perch on' : an.contact === 'water' ? 'No open water ahead to land on' : 'No branch close enough to hang from', 1500); } else if (an.state === 'climb') an.act('hangnear'); else this.interact(); }
    if (a === 'ground' || a === 'alt') {
      if (an.state === 'fly') { if (!an.act('ground')) this.hud.toast('Nowhere clear to land here', 1500); }
      else if (an.state === 'perch' || an.state === 'hang') {
        if (!an.hop && !an.act('clamber')) this.hud.toast('No clear branch within reach', 1400);
      }
      else if (an.state === 'ground') { if (!an.act('climb')) this.hud.toast(an.climbM ? 'Face a tree trunk to climb it' : an.swimM ? 'Walk into the water to swim, or take off' : 'Take off to fly to a branch', 1500); }
      else if (an.state === 'swim') { if (!an.act('ashore')) this.hud.toast('The bank is too steep here. Find a low bank.', 1500); }
    }
    if (a === 'call') this.call();
    if (a === 'sense') this.useSense();
    if (a === 'tap' && an.state === 'fly' && this.target) an.act('perchAt', { site: this.target });
  }
  // possum controls: primary climbs / steps on to a branch / leaps; E feeds or dens; Q steps to the trunk or jumps down
  possumAction(btn) {
    const an = this.animal, st = an.state, msg = (t, ms = 1500) => this.hud.toast(t, ms);
    if (btn === 'primary-down') {
      if (st === 'ground') { if (!an.act('climb')) msg('Face a tree trunk and press again to climb'); else this.mark('climb'); }
      else if (st === 'climb') { if (!an.act('onto')) msg('No branch or hollow here. Climb up or down to one.'); }
      else if (st === 'perch') { if (an.denned) an.act('leaveden'); else if (!an.act('leap')) msg('Nothing within a leap that way. Turn to face another branch.', 1800); else this.mark('leap'); }
      return;
    }
    if (btn === 'land') {
      if (st === 'perch' && an.site?.hollow && !this.food) { if (an.denned) an.act('leaveden'); else if (an.site.occupied) msg('This hollow smells of another possum. It isn’t free.', 2200); else an.act('den'); return; }
      return void this.interact();
    }
    if (st === 'perch') { if (an.branch.trunkNear(an, this.env)) an.act('trunk'); else if (!an.act('jumpdown')) msg('Too high to jump down. Find the trunk or a lower branch.', 1800); }
    else if (st === 'ground') { if (!an.act('climb')) msg('Face a tree trunk to climb it'); }
    else if (st === 'climb') { if (!an.act('onto')) msg('No branch here'); }
  }
  // water dragon controls: primary climbs / steps on to a branch / drops into the water / dives and surfaces; E feeds;
  // Q goes to the trunk from a branch or walks ashore
  dragonAction(btn) {
    const an = this.animal, st = an.state, msg = (t, ms = 1600) => this.hud.toast(t, ms);
    if (btn === 'primary-down') {
      if (st === 'ground') { if (!an.act('climb')) msg('Face a tree trunk to climb it. Walk into the river to swim.'); }
      else if (st === 'climb') { if (!an.act('onto')) msg('No branch here. Climb up or down to one.'); }
      else if (st === 'perch') { if (!an.act('dropwater')) an.act('trunk'); }
      else if (st === 'swim') { if (!an.act('dive')) msg('Out of breath. Wait a moment at the surface.'); }
      return;
    }
    if (btn === 'land') return void this.interact();
    if (st === 'perch') an.act('trunk'); else if (st === 'swim') { if (!an.act('ashore')) msg('The bank is too steep here. Find a low bank.'); } else if (st === 'ground') { if (!an.act('climb')) msg('Face a tree trunk to climb it'); }
  }
  // kookaburra controls: primary pounces on the marked prey (pulls up out of a dive); E bashes, swallows or looks into a
  // hollow; Q takes off when Pounce holds the primary button. Anything else falls through to the flyers' controls.
  kookaAction(btn) {
    const an = this.animal, st = an.state;
    if (btn === 'primary-down') { if (st === 'perch' && an.pounceTarget && !this.bashT) { this.pounceAt(); return true; } if (st === 'pounce') { an.act('pullup'); return true; } return false; }
    if (btn === 'land') return st !== 'fly' && st !== 'approach' && this.kookaInteract();
    if ((btn === 'alt' || btn === 'ground') && st === 'perch' && an.pounceTarget) { this.bashT = 0; an.bashing = false; an.act('takeoff'); return true; }
    return false;
  }
  pounceAt() { const a = this.animal, p = a.pounceTarget; if (!p || a.state !== 'perch' || !a.act('pounce')) return false; this.bashT = 0; a.bashing = false; this.prey.react(p, a.pounce?.dur || 1); this.mark('pounce'); this.unlock('kb_pounce'); this.discovery.observe('pounce'); return true; }
  kookaInteract() {
    const a = this.animal, st = a.state;
    if (this.catch) {
      if (PREY[this.catch].big && !this.catchBashed) { if (st !== 'perch') { this.hud.toast('Too big to swallow whole. Take it up to a branch and bash it first.', 2400); return true; } if (!(this.bashT > 0)) { this.bashT = 1.8; a.bashing = true; this._whack = 0.25; } return true; }
      this.swallow(); return true;
    }
    if (st === 'perch' && a.site?.nest) { this.hud.toast(a.site === this.kookas.nest && this.kookas.chicks ? 'Your family’s nest. The chicks are hungry.' : a.site.note, 3000); return true; }
    return false;
  }
  // the E button's label for the kookaburra (null: the usual food and drink labels)
  kookaLand() {
    const a = this.animal, st = a.state; if (st === 'fly' || st === 'approach' || st === 'pounce') return null;
    if (this.bashT > 0) return 'Bashing…';
    if (this.catch) return PREY[this.catch].big && !this.catchBashed ? (st === 'perch' ? 'Bash it' : null) : 'Swallow';
    return st === 'perch' && a.site?.nest ? 'Look inside' : null;
  }
  chicksWaiting() { const K = this.kookas; return !!(K.chicks && K.nest); }
  swallow() {
    const k = this.catch; if (!k) return; const F = PREY[k], N = this.needs, rec = this.rec(), f = this.story?.flags, gain = this.skill?.gain || 1;
    if (N.on) { N.add('food', F.food * gain); N.add('water', F.water * gain); }
    this.dropCatch(); this.animal.feedAnim = 1; rec.stats.feeds++; rec.stats.natural = (rec.stats.natural || 0) + 1; this.addXP('foraging'); if (f) { f.fed++; f.feeds++; }
    this.mark('swallow'); this.voices.burst({ f: 500, q: 1, dur: 0.12, vol: 0.04 }); this.hud.toast(`Gulp! A ${F.label}.`, 1400); this.lastFedT = this.t;
  }
  // the catch in the bill
  showCatch(kind) {
    const a = this.animal; if (this._catchMesh) { this._catchMesh.parent?.remove(this._catchMesh); this._catchMesh = null; }
    if (!kind || !a.model.beak) return;
    const pool = this._billPrey ||= new Map();
    if (!pool.has(kind)) pool.set(kind, preyMesh(kind));
    const m = pool.get(kind); m.scale.setScalar(1.3); m.rotation.set(0, Math.PI / 2, 0); m.position.set(kind === 'skink' ? -0.02 : 0, -0.008, 0.01); a.model.beak.add(m); this._catchMesh = m;
  }
  dropCatch() { this.catch = null; this.catchBashed = false; this.bashT = 0; if (this.animal) this.animal.bashing = false; this.showCatch(null); this.catchText = ''; }
  // a laugh from somewhere in the park: louder and centred when close
  kookaSound(src, vol = 1, pitch = 1, len = 1) {
    const a = this.animal, d = Math.hypot(src.x - a.pos.x, src.z - a.pos.z); if (d > 320) return;
    const v = vol * Math.pow(Math.max(0.04, 1 - d / 320), 1.6), rel = Math.atan2(-(src.x - a.pos.x), -(src.z - a.pos.z)) - (this.rig.chase ?? a.yaw); this.voices.laugh(v, Math.max(-1, Math.min(1, -Math.sin(rel))), pitch, len); if (d > 8) this.hud.cue('laugh', d < 120 ? '[Kookaburras laughing nearby]' : '[Kookaburras laughing in the distance]', 15);
  }
  // perching somewhere: a nest candidate (look inside), the family's nest (feed the chicks), or a part of the territory
  kookaGrip() {
    const a = this.animal, s = a.site, K = this.kookas, f = this.story?.flags, rec = this.rec(); if (!s) return;
    if (s.nest) {
      if (K.chicks && s === K.nest) {
        if (!this.catch) { this.hud.toast('The chicks gape and beg. Bring them something to eat.', 2200); return; }
        if (PREY[this.catch].big && !this.catchBashed) { this.hud.toast('Too big for the chicks as it is. Bash it on a branch first.', 2600); return; }
        this.dropCatch(); this.mark('chickFeed'); rec.stats.chickFeeds = (rec.stats.chickFeeds || 0) + 1; this.addXP('social'); this.unlock('kb_chicks'); this.voices.burst({ f: 3200, q: 3, dur: 0.12, vol: 0.04 });
        this.hud.toast(`A chick gulps it down${f ? ` (${f.count.chickFeed}/2)` : ''}.`, 2400); return;
      }
      if (!s.inspected) { s.inspected = true; this.unlock('kb_nest'); if (s.kind === 'termite') this.unlock('kb_local'); if (s.quality === 'good') { this.mark('goodNest'); if (!K.nest) K.nest = s; rec.stats.nests = (rec.stats.nests || 0) + 1; } }
      this.hud.toast(s.note, 3200); return;
    }
    const sec = K.sectorOf(a.pos.x, a.pos.z);
    if (sec >= 0) { const last = this.sectorT[sec] ?? -1e9; this.sectorT[sec] = this.t; this.homeGround = Math.min(100, this.homeGround + (this.t - last > 60 ? 14 : 3)); if (this.t - last > 60) this.mark('sector');
      if (f) { (f.kSectors ||= new Set()).add(sec); if (f.kSectors.size >= 3) this.unlock('kb_territory'); } }
  }
  // the kookaburra's day: watching from a perch (prey is spotted after a moment of stillness), the pounce target, the
  // prey itself, bashing a big catch, the hold on the territory (home ground), hunting perches found, the neighbour
  kookaHunt(dt) {
    const a = this.animal, P = this.prey, K = this.kookas, I = this._I || {}, c = this.clock, rec = this.rec(), T = this.save.tutorials;
    P.on = true;
    const still = a.state === 'perch' && !a.hop && Math.abs(I.x || 0) < 0.1 && Math.abs(I.y || 0) < 0.1 && !(this.bashT > 0);
    this.stillT = still ? (this.stillT || 0) + dt : 0; a.watch = this.stillT > 0.6 && !this.catch && !a.site?.nest ? 1 : 0;
    const h = a.state === 'perch' ? a.pos.y - this.env.floor(a.pos.x, a.pos.z) : 0, R = Math.min(24, 6 + h * 1.6) * (this.skill?.sense || 1), look = a.yaw + (a.lookYaw || 0);
    if (a.state === 'perch' && !c.isNight && !this.catch) {
      const found = P.spot(a, R, dt * (this.stillT > 0.8 ? 1.1 : 0.2) * (this.skill?.spot || 1), look);
      if (found.length) {
        T.kb_watch = true; if (this.t - (this._spotToast ?? -99) > 6) { this._spotToast = this.t; this.hud.toast(`Movement in the grass: a ${PREY[found[0].kind].label}`, 1600); }
        const s = a.site; if (s && this._perchVisit !== s.id && huntPerch(this.env, s)) { this._perchVisit = s.id; this.mark('huntPerch'); const L = rec.stats.huntPerches ||= [];
          if (!L.includes(s.id)) { L.push(s.id); if (L.length > 80) L.shift(); this.addXP('knowledge', 0.5); this.hud.toast('A good hunting perch: a clear view over open ground.', 2200); } }
      }
    } else if (a.state !== 'perch') this._perchVisit = null;
    a.pounceTarget = a.state === 'perch' && !this.catch && !(this.bashT > 0) && !c.isNight ? P.best(a, R, look) : null;
    P.update(dt, a.pos, { night: c.isNight, threats: this.eco.threats, player: a, target: a.state === 'pounce' ? a.pounce?.prey : a.pounceTarget });
    if (this._catchMesh) {
      if (!this.catchBashed) this._catchMesh.userData.move?.(this.t);
      this._catchMesh.rotation.x = this.bashT > 0 ? .45 * Math.sin(this.bashT * 15) : .06 * Math.sin(this.t * 6);
    }
    // bashing a big catch against the branch, then swallowing it (or keeping it for the chicks)
    if (this.bashT > 0) {
      if (a.state !== 'perch') { this.bashT = 0; a.bashing = false; }
      else { this.bashT -= dt; if ((this._whack -= dt) <= 0) { this._whack = 0.42; this.voices.burst({ f: 650, q: 2, dur: 0.07, vol: 0.07 }); }
        if (this.bashT <= 0) { this.bashT = 0; a.bashing = false; this.catchBashed = true; this.mark('bashed'); this.unlock('kb_bash'); if (this.chicksWaiting()) this.hud.toast('Ready for the chicks: take it to the nest.', 2200); else this.swallow(); } }
    }
    this.catchText = this.catch ? `carrying a ${PREY[this.catch].label}` : '';
    // the hold on the territory fades unless the family patrols it and laughs; low, and a neighbour moves in
    if (!c.isNight && this.mode !== 'lab') this.homeGround = Math.max(0, this.homeGround - dt * 0.12);
    if (this.homeGround < 25 && !this._hgWarn && this.mode !== 'lab') { this._hgWarn = true; this.hud.toast('You haven’t been round the territory for a while. Patrol it and laugh to hold it.', 3200); } if (this.homeGround > 40) this._hgWarn = false;
    const nearHome = Math.hypot(a.pos.x - K.home.x, a.pos.z - K.home.z) < 260;
    if (!this.story && this.mode !== 'lab' && !c.isNight && this.homeGround < 35 && !K.intruding && nearHome && this.t - (this._intrT ?? 0) > 240) { this._intrT = this.t; K.intrude(a); }
    if (!this.story && K.intruding && this.t - (this._intrT ?? 0) > 180) { K.chaseOff(); this.homeGround = Math.max(0, this.homeGround - 10); if (nearHome) this.hud.toast('The intruder has had a good look round your territory and gone home.', 2800); }
    if (this._farAt && this.t >= this._farAt) { this._farAt = 0; this.kookaSound(K.rivalHome, 0.5, 0.93, 0.8); if (this.t - (this._farToast ?? -99) > 90) { this._farToast = this.t; this.hud.toast('From the next territory, another family laughs back.', 2400); } }
    if (this.eco.threatNear(a.pos, 1.5, ['crowd']) && a.state !== 'fly') this.unlock('kb_feeding');
  }
  interact() {
    const a = this.animal, n = this.food; if (!n || a.feedT) return false;
    const solo=this.growth?.control;
    if(solo && n.kind!=='water' && !solo.accepts(n)) {
      this.hud.toast(solo.headingOut?'Try the safe stop on your compass.':'You’ve eaten. Fly home and call '+solo.parent+'.',2000);
      return false;
    }
    if (a.species.id === 'ibis') {
      if (n.kind === 'sticks') {                              // nesting material: carry it in the bill to the colony tree
        if (this.carry === 'stick') { this.hud.toast('You already have a stick. Take it to the colony tree.', 2000); return false; }
        this.res.consume(n); this.carry = 'stick'; this.showStick(true); this.mark('stick'); this.hud.toast('Got a good stick. Take it to the colony tree.', 2600); this.voices.burst({ f: 900, q: 2, dur: 0.08, vol: 0.05 }); return true;
      }
      // food is contested: another ibis feeding here keeps it unless you puff up and display first (Call)
      const h = this.ibises.holder(n);
      if (h) { const shown = this.t - (this._displayT ?? -9) < 3.5, r = shown ? this.ibises.challenge(a, n, (this.skill?.joinRange || 60) / 100 - 0.3) : 'blocked';
        if (r === 'blocked') { this.hud.toast('Another ibis is feeding here. Puff up and croak (Call) to claim it.', 2600); return false; }
        if (r === 'held') { this.hud.toast('It stands its ground and croaks back. Try somewhere else, or try again.', 2400); return false; }
        this.hud.toast('It gives way. Your turn.', 1600); this.addXP('social'); }
      if (n.kind === 'bin' && this.peopleNear(5)) { this.shoo('bin'); return false; }
    }
    if (!a.startFeed((n.kind === 'water' ? 2 : n.kind === 'weed' || n.kind === 'grubs' || n.kind === 'shallows' ? 3.2 : n.kind === 'bin' ? 3.4 : 2.6) * (this.skill?.feedTime || 1))) return false; a.model.foodKind = n.kind; this.feeding = n; if (n.kind === 'bin') this.voices.rummage(); return true;
  }
  // a person within r metres of the animal (the park's walkers, picnickers, joggers and dog walkers)
  peopleNear(r) { const a = this.animal; return this.eco.threats.some(t => (t.kind === 'person' || t.kind === 'crowd') && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < r); }
  // shooed off (ibis): a non-graphic, comic setback; safety drops and the bird steps away
  shoo(what) {
    const a = this.animal, lines = what === 'bin' ? ['A passer-by flaps a newspaper at you. You retreat with dignity.', 'Shoo! Someone shoos you off the bin.'] : ['Shoo! A picnicker waves you away from the blanket.', 'The picnickers flap their arms. You back off, unimpressed.'];
    this.shoos = (this.shoos || 0) + 1; this.hud.toast(lines[Math.floor(Math.random() * lines.length)], 2600); a.feedT = 0; this.feeding = null; if (this.needs.on) this.needs.add('safety', -15);
    if (this.story) this.story.flags.shooed = (this.story.flags.shooed || 0) + 1; this._neared = false;
    const P = this.eco.humans.picnic; if (what === 'picnic' && P) { const p = P.people.find(q => q.state === 'sit'); if (p) { p.shooT = 2; }
      // you hop back a step and turn away from the blanket
      const dx = a.pos.x - P.x, dz = a.pos.z - P.z, d = Math.hypot(dx, dz) || 1, nx = a.pos.x + dx / d * 0.9, nz = a.pos.z + dz / d * 0.9;
      if (a.state === 'ground' && !this.env.overWater(nx, nz)) { a.pos.set(nx, this.env.floor(nx, nz), nz); a.yaw = a.faceYaw = Math.atan2(-dx, -dz); } }
    this.voices.croak?.(0.6); this.unlock('ib_bins');
  }
  showStick(on) {
    const a = this.animal; if (!a.model.head) return;
    if (!this._stick) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.4, 5), new THREE.MeshStandardMaterial({ color: 0x6b5036, roughness: 0.95 })); m.rotation.z = Math.PI / 2; m.position.set(0, -0.02, -0.15); m.castShadow = true; this._stick = m; }
    if (on) a.model.head.add(this._stick); else this._stick.parent?.remove(this._stick);
  }
  // animal vision (Phase 10): the view filtered towards what the animal sees; remembered between visits
  toggleVision() {
    const V = VISION[this.animal.species.id]; if (!V) { this.hud.toast('No vision view for this animal yet', 1600); return; }
    const S = this.save.settings, T = this.save.tutorials, k = V === VISION.cockatoo ? 'cockatoo:uv' : 'flyingfox:twilight';
    const on = S[V.key] = !S[V.key];
    // Tour captions replace the toast. Keep the first-use tip for
    // ordinary play, where it can be read.
    if (this.tour && this.autopilot.on) { this.persist?.(); return; }
    if (on && !T[k]) { T[k] = true; this.hud.toast(V.note, 5500); }
    else this.hud.toast(V === VISION.cockatoo
      ? (on ? 'Cockatoo vision · Simulated UV' : 'Human vision')
      : (on ? 'Flying-fox vision · Simulated night sight' : 'Human vision'), 1500);
    this.persist?.();
  }
  useSense() {
    if (this.t < this.senseReady) return; this.senseReady = this.t + 4;
    if (this.pair?.company?.rescue) {
      this.pair.company.rescue.signal(true);
      return;
    }
    const S = SENSE[this.animal.species.id], pts = sense(this, this.skill?.sense || 1);
    if (this.kit.hollows) { const h = this.kit.revealHollows(80 * (this.skill?.sense || 1)); pts.unshift(...h); }
    this.instincts?.sense();
    const noticed=this.park?.sense();
    this.hud.showMarks(this.dusk||noticed||this.park?.immersive?[]:pts.slice(0, 14), 7);
    this.wildSenseT=this.t;
    if (this.story) this.story.flags.sensed = true;
    if (this.animal.species.id === 'possum') { if (pts.some(p => p.kind === 'hollow')) this.unlock('pm_hollows'); if (pts.some(p => p.label?.startsWith('Scent'))) this.unlock('pm_territory'); }
    const T = this.save.tutorials, k = this.animal.species.id + ':sense';
    if(this.dusk) this.night.scent=7;
    else if (noticed) this.hud.toast(noticed,2200);
    else if (!T[k]) { T[k] = true; this.hud.toast(S.note, 5000); } else if(!this.park?.immersive) this.hud.toast(pts.length ? `${S.name}: ${pts.filter(p => p.kind !== 'threat' && p.kind !== 'flock').length} food or water spots` : `${S.name}: nothing nearby`, 1800);
    this.voices.leaves?.();
  }
  call() {
    if(this.night?.call()) return;
    // Share changes immediately to Part in Free Roam. Ignore a second tap
    // belonging to the same gesture, even if the route just completed.
    const company=this.pair.company;
    if(company?.rescue){company.rescue.signal();return;}
    if (this.mode==='free' && this.t-company?.sharedAt<.35) return;
    if (company?.trip?.offer()) return;
    if (company?.scout?.away && company.scout.recall()) return;
    if (this.mode==='free' && this.t<company?.scout?.blockCallUntil) return;
    if (this.sky?.hunt.warn())return;
    if (this.park?.call())return;
    if (this.encounters?.call())return;
    if (this.neighbours?.canAnswer() && this.neighbours.call())return;
    if (this.growth?.call() || this.neighbours?.call())return;
    const a = this.animal, f = this.story?.flags, step = this.story?.step?.id; a.call = 1; this.mark('call');
    if (this.mode === 'free' && ['cockatoo','flyingfox'].includes(a.species.id)) {
      if (a.species.id === 'cockatoo') { this.voices.screech(0,1); this.unlock('sc_screech', true); }
      else { this.voices.chatter(0,1); this.unlock('ff_calls', true); }
      this.neighbours?.listen?.();
      this.playmates?.current?.call();
      this.pair.call(a); return;
    }
    if (a.species.calls === 'screech') { this.voices.screech(0, 1); if (this.save.settings.subtitles) this.hud.toast('[Cockatoo screech]', 1200); this.unlock('sc_screech');
      if (this.run?.mission?.warn?.()) return;
      const R = this.skill?.joinRange || 60, near = this.flock.birds.filter(b => b.pos.distanceTo(a.pos) < R), need = Math.min(2, this.flock.birds.length);
      setTimeout(() => { for (const b of this.flock.birds) if (b.pos.distanceTo(a.pos) < R + 20 && Math.random() < 0.6) { b.call = 1; this.voices.screech(Math.random() - 0.5, 0.45); } }, 500 + Math.random() * 500);
      if (near.length) this.addXP('social');
      // warn the flock: a screech with a dog close to birds feeding on the ground sends them up before it gets there
      const dogNear = this.eco.threats.find(t => t.kind === 'dog' && this.flock.birds.some(b => b.state === 'ground' && Math.hypot(b.pos.x - t.x, b.pos.z - t.z) < 45));
      if (dogNear && near.some(b => b.state === 'ground')) { for (const b of this.flock.birds) if (b.state === 'ground') { b.brain.flush = true; b.brain.flushFrom = dogNear; } this.eco.warned = this.t; this.addXP('social'); this.unlock('sc_lookout'); this.hud.toast('Warning given! The flock lifts off before the dog arrives.', 2800); }
      if (step === 'alarm' && this.kit.walkerObj && Math.hypot(this.kit.walkerObj.pos.x - this.kit.patch.x, this.kit.walkerObj.pos.z - this.kit.patch.z) < 50) {
        f.alarmed = true; this.flock.join(); this.flock.alarm(); this.hud.toast('Alarm raised! The flock lifts safely into the trees.', 3000); this.unlock('sc_lookout'); return; }
      if (step === 'mate' && near.length >= 1 && !f.paired) { f.paired = true; this.kit.mate = this.kit.track(new Follower(this.env, this.scene, SPECIES.cockatoo, a.pos.clone())); this.hud.toast('A mate answers your call and joins you', 3000); return; }
      if (near.length >= need && need>0) this.wildFlockT=this.t;
      if (near.length >= need && (this.flock.mode === 'wander' || this.flock.mode === 'forage')) { const wasForage = this.flock.mode === 'forage'; this.flock.join(); if (wasForage) this.flock.forageAt(this.kit.patch || this.flock.patch); if (f) f.joined = true; this.hud.toast('The flock answers. They’ll keep you company now.', 3000); }
      else if (near.length >= need && f) f.joined = true;
    } else if (a.species.calls === 'laugh') {
      // the laugh is a territorial call; the family joins in, and a neighbour that has come in close leaves
      a.call = 2.6; this.voices.laugh(1, 0, 1); if (this.save.settings.subtitles) this.hud.toast('[Kookaburra laughs]', 1400); this.unlock('kb_laugh');
      const K = this.kookas, R = this.skill?.joinRange || 60, n = K.list.filter(b => b.pos.distanceTo(a.pos) < R).length, c = this.clock, rec = this.rec();
      if (K.intruding && K.rival.pos.distanceTo(a.pos) < 16) { K.chaseOff(); K.chorus(a.pos, 0.3); this.mark('rivalOff'); rec.stats.rivals = (rec.stats.rivals || 0) + 1; this.homeGround = Math.min(100, this.homeGround + 15); this.unlock('kb_territory'); this.addXP('social'); this.hud.toast('Your family joins in. The intruder laughs back once, then flies off home.', 2800); return; }
      if (n) { K.chorus(a.pos, 0.6); this.mark('chorus'); this.addXP('social'); this.unlock('kb_family'); rec.stats.choruses = (rec.stats.choruses || 0) + 1; this.homeGround = Math.min(100, this.homeGround + 10); this._farAt = this.t + 4.5;
        if ((c.h > c.sunrise - 0.3 && c.h < c.sunrise + 1.2) || (c.h > c.sunset - 1.2 && c.h < c.sunset + 0.3)) this.unlock('kb_dawn');
        this.hud.toast(n > 1 ? 'Your family joins in: the whole group laughs together.' : 'Your family joins in.', 2200); }
      else if (K.intruding && K.inTerritory(a.pos.x, a.pos.z)) this.hud.toast('Get closer to the intruder to see it off.', 1800);
    } else if (a.species.calls === 'display') {
      // dragons are mostly silent: they talk with head-bobs and arm-waves
      a.call = 1.8; if (this.save.settings.subtitles) this.hud.toast('[Head-bob and arm-wave]', 1200); this.unlock('dr_display'); this.voices.burst({ f: 1800, q: 1, dur: 0.06, vol: 0.02 });
      const m = this.dragons.list.find(b => b.brain.male && b.pos.distanceTo(a.pos) < 6);
      if (m) setTimeout(() => { m.call = 1.6; this.hud.toast('A big male bobs back, faster. You back down; it’s his patch.', 2400); }, 600);
    } else if (a.species.calls === 'growl') {
      // a deep, rasping growl and hiss: possums call to keep in touch and to warn others off their patch
      this.voices.growl(1); if (this.save.settings.subtitles) this.hud.toast('[Possum growls and hisses]', 1200); a.call = 1.4; this.unlock('pm_calls');
      const n = this.possums.list.filter(b => !b.denned && b.pos.distanceTo(a.pos) < 25);
      if (n.length) setTimeout(() => { const b = n[0]; b.call = 1; this.voices.growl(0.5); this.hud.toast('A neighbour growls back. This is its patch.', 2000); }, 700);
    } else if (a.species.calls === 'croak') {
      // a drawn-out croak with the wings raised: a threat display that can win a contested feeding spot
      this.voices.croak(1); if (this.save.settings.subtitles) this.hud.toast('[Ibis croaks, wings raised]', 1200); this._displayT = this.t; a.call = 1.6; this.unlock('ib_skin');
      const n = this.res.nodes.find(x => this.ibises.holder(x) && Math.hypot(x.x - a.pos.x, x.z - a.pos.z) < x.r + 3);
      if (n) { const r = this.ibises.challenge(a, n, (this.skill?.joinRange || 60) / 100 - 0.3); this.hud.toast(r === 'won' ? 'The other ibis gives way.' : 'It croaks back and holds its spot.', 1800); if (r === 'won') { this.addXP('social'); this.mark('displayWin'); this.unlock('ib_display'); } }
    } else if (a.species.calls === 'quack') {
      this.voices.quack(1, 3); if (this.save.settings.subtitles) this.hud.toast('[Duck quacks]', 1200); this.unlock('dk_name');
      const R = this.skill?.joinRange || 60, near = this.ducks.birds.filter(b => b.pos.distanceTo(a.pos) < R);
      setTimeout(() => { const b = near[0]; if (b) { b.call = 1; this.voices.quack(0.5, 2, Math.random() - 0.5); } }, 600);
      if (near.length) { this.addXP('social'); if (!this.ducks.joined) { this.ducks.join(a); this.hud.toast('The ducks paddle over to join you.', 2600); } if (f) f.joined = true; }
    } else { this.voices.chatter(0, 1); if (this.save.settings.subtitles) this.hud.toast('[Flying-fox chatter]', 1200);
      if (Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r * 1.2) { this.addXP('social'); this.unlock('ff_calls'); } }
  }
  setPhoto(v) {
    this.photo = v;
    document.body.classList.toggle('photo', v);
    // A mask may affect the root, individual joints, or the bat's wing
    // membrane. Rebuild this exact pose before freezing its animation.
    if (v && this.animal.eyeView) this.animal.animate(0, false);
    this.rig.set(v ? 'photo' : 'third');
    if (v) {
      this.rig.update(0, this.animal, { lookX: 0, lookY: 0, zoom: 1 });
      this.hud.toast('Photo mode: drag to orbit, pinch or wheel to zoom', 2200);
    }
  }
  capture() {
    const name = `twe-visual-overhaul-${this.animal.species.id}-${Date.now()}.png`;
    this.camera.updateMatrixWorld();
    this.prepareHigh?.();
    const bend=this.W.vegetation.branchMotion?.begin(this,0);
    try { renderPortrait(this.W,this.rig,0); }
    finally { bend?.end(); }
    this.renderer.domElement.toBlob(b => {
      if (!b) return;
      const a = document.createElement('a'), url = URL.createObjectURL(b);
      a.href = url; a.download = name;
      try { a.click(); }
      finally { setTimeout(() => URL.revokeObjectURL(url), 30000); }
      this.save.photos++; this.persist(); this.hud.toast('Photo saved to your downloads');
    }, 'image/png');
  }

  /* ------------------------------------------------ prompts (first-time tutorial, then context) */
  promptText() {
    const a = this.animal, sp = a.species, T = this.save.tutorials, k = sp.id, st = a.state, touch = matchMedia('(pointer: coarse)').matches;
    const key = (desk, tch) => touch ? tch : desk;
    if (this.photo || this.paused || this.blackout) return '';
    if (this.sky?.danger) return '';
    if (k === 'waterdragon') {                                  // the dragon's first lessons: warmth, swimming and diving, keeping still
      const W = this.warmth;
      if (W < 28 && st !== 'swim') return 'Too cold to move fast. Find a sunny spot and keep still to bask.';
      if (W > 88) return 'Too hot! Cool off in the water or in the shade.';
      if (st === 'ground' && !T.dr_walk) { if (a.walk > 0.3) T.dr_walk = true; return key('Walk with W, A, S and D. Hold Shift to sprint (up on your hind legs).', 'Walk with the stick; push it all the way to sprint.'); }
      if (st === 'swim' && !T.dr_dive) { if (a.submerged) T.dr_dive = true; return key('Swim with W, A and D. Press Space to dive and stay under; Space again to surface.', 'Swim with the stick. Tap Dive to stay under.'); }
      if (this.food && !a.feedT && !T[k + ':feed']) return key(`Press E: ${FOOD[this.food.kind].verb.toLowerCase()}`, `Tap ${FOOD[this.food.kind].verb.toUpperCase()}`);
      return '';
    }
    if (k === 'kookaburra') {                                   // the kookaburra's first lessons: watch, pounce, bash, back up to a perch
      if (st === 'pounce') return key('Steer on to the ring with W, A, S and D', 'Steer on to the ring with the stick');
      if (this.bashT > 0) return '';
      if (this.catch && PREY[this.catch].big && !this.catchBashed) return st === 'perch' ? key('Press E to bash it against the branch', 'Tap BASH IT') : 'Too big to swallow whole: fly up to a branch to bash it';
      if (this.catch && this.chicksWaiting()) return 'Carrying food: fly to the nest and land at the entrance';
      if (st === 'perch' && a.pounceTarget && !T.kb_pounce) return key('Prey marked! Press Space to pounce', 'Prey marked! Tap POUNCE');
      if (st === 'perch' && !T.kb_watch && !this.clock.isNight) return this.stillT > 10 ? 'Nothing moving here. Try a low branch at the edge of open grass.' : 'Keep still and watch the ground below. Movement shows up as a gold ring.';
      if (st === 'ground' && (this.rec().stats.catches || 0) > 0 && !T.kb_up) { if (this.t - (this._gT ??= this.t) > 6) T.kb_up = true; return key('Back up to a perch to hunt again: press Space to take off', 'Back up to a perch: tap TAKE OFF'); }
    }
    if (k === 'possum') {                                       // the possum's first lessons: out of the den, branches, leaps
      if (a.denned && !T.pm_out) return key('In your hollow. Press E or Space to come out.', 'In your hollow. Tap Leave hollow to come out.');
      if (!a.denned) T.pm_out = true;
      if (st === 'perch' && a.walk > 0.2) T.pm_branch = true;
      if (st === 'perch' && !T.pm_branch && !a.site?.hollow) return key('Walk along the branch with W. A and D pick the way at a fork; S turns round. Hold Shift to hurry.', 'Push the stick to walk the branch; pull back to turn round.');
      if (st === 'perch' && a.site?.hollow && !T.pm_trunk) { T.pm_trunk = this.t; }
      if (st === 'perch' && a.site?.hollow && this.t - (T.pm_trunk || 0) < 8) return key('Press Q to step on to the trunk, then climb with W and S.', 'Tap To trunk, then climb with the stick.');
      if (st === 'climb' && !T.pm_onto) { if (this.animal.climbM.branchAt(a, this.env)) { T.pm_onto = true; } return key('Climb with W and S. Press Space to step on to a branch beside you.', 'Climb with the stick. Tap Onto branch when one is beside you.'); }
      if (st === 'perch' && T.pm_branch && !T.pm_leap && a.branch.leapTarget(a, this.env)) return key('A branch within a leap ahead: press Space to leap.', 'A branch within a leap ahead: tap Leap.');
      if (st === 'ground' && !T.pm_ground) { T.pm_ground = this.t; } if (st === 'ground' && this.t - (T.pm_ground || 0) < 6) return 'On the ground you are exposed. Run to a trunk and climb.';
      if (this.food && !a.feedT && !T[k + ':feed']) return key(`Press E: ${FOOD[this.food.kind].verb.toLowerCase()}`, `Tap ${FOOD[this.food.kind].verb.toUpperCase()}`);
      return '';                                                 // the flyers' take-off and landing lessons don't apply
    }
    if (k === 'ibis') {                                         // the ibis's first lessons: walk, probe, wade, carry a stick
      if (st === 'ground' && a.walk > 0.3) T.ibis_walk = true;
      if (st === 'ground' && !T.ibis_walk) return key('Walk with W, A, S and D. Hold Shift to run.', 'Walk with the left stick. Push it all the way to run.');
      if (a.wading && !T.ibis_wade) { T.ibis_wade = true; this.hud.toast('Wading: long legs keep you dry in the shallows. Deeper water turns you back.', 3200); }
      if (this.carry === 'stick' && !T.ibis_stick && !(st === 'perch' && a.site?.tree === this.ibises.roostTree)) return 'Carrying a stick: fly up and land in the colony tree';
    }
    if (k === 'duck') {                                         // the duck's first lessons: paddle, dabble, spring up, land on water
      if (st === 'swim' && !T.duck_swim) return key('Paddle with W, steer with A and D. Hold Shift to paddle faster.', 'Paddle with the left stick. Push it all the way to paddle faster.');
      if (st === 'swim' && this.food && this.food.kind !== 'water' && !a.feedT && !T[k + ':feed']) return key(`Press E: ${FOOD[this.food.kind].verb.toLowerCase()}`, `Tap ${FOOD[this.food.kind].verb.toUpperCase()}`);
      if (st === 'swim' && !T[k + ':takeoff']) return key('Press Space to spring off the water', 'Tap TAKE OFF to spring off the water');
      if (st === 'fly' && !T[k + ':land']) return this.target ? key('Press E to land on the marked water', 'Tap LAND ON WATER (or the gold marker)') : 'Fly over the river to find water to land on';
      if (st === 'ground' && !T.duck_ashore) { T.duck_ashore = true; return 'On the bank: walk back into the water to swim, or take off'; }
    }
    if (a.turningBack && st==='fly') return 'Turning back towards the park';
    if (st==='approach') return '';
    if (!T[k + ':takeoff'] && st!=='fly') return st === 'hang' ? key('Press Space to let go and drop into flight', 'Tap LET GO to drop into flight') : st === 'climb' ? '' : key('Hold Space to take off and flap', 'Hold Take off to start flying');
    if (!T[k + ':fly'] && st === 'fly') return key('Steer with A/D. W climbs, S dives. Release Space to glide.', 'Steer with the '+(this.save.settings.lefty?'right':'left')+' stick. Up to climb, down to dive.');
    if (!T[k + ':land'] && st === 'fly') return this.target ? key(`Press E to ${sp.flight.land === 'top' ? 'perch on' : 'hang from'} the marked branch`, `Tap ${sp.flight.land === 'top' ? 'PERCH' : 'HANG'} (or the gold marker) to land`) : 'Fly towards a tree to find a branch';
    if (this.food && !a.feedT && !T[k + ':feed']) return key(`Press E: ${FOOD[this.food.kind].verb.toLowerCase()}`, `Tap ${FOOD[this.food.kind].verb.toUpperCase()}`);
    if (this.story && this.story.step?.wait?.(this)) return 'Evening is coming. Time passes faster while you wait.';
    if (st === 'ground' && sp.flight.groundTakeoff) return a.hold > 0 ? 'Keep flapping…' : key('Flying-foxes struggle to take off from the ground: hold Space, or Q to climb a trunk', 'Hard take-off from the ground: hold TAKE OFF, or climb a trunk');
    if (st === 'climb') return this.animal.climb.h < 2.2 ? 'Climb higher (up), then let go to drop into flight' : '';
    if (sp.id === 'flyingfox' && this.dawnWarn) return 'First light is coming. Get back to the camp!';
    return '';
  }

  /* ------------------------------------------------ loop */
  advance(dt) {
    if(this.feather && this.feather.ending!==null) {
      this.feather.finalFrame(dt);
      this.input.consume();
      return;
    }
    if(this.night && this.night.ending!==null) {
      this.night.finalFrame(dt);
      this.input.consume();
      return;
    }
    const tour=this.tour;
    if (tour?.replay) {
      if (!this.paused) tour.play(dt);
      this.input.consume();
      return;
    }
    const watching = tour && this.autopilot.on;
    if (tour && (tour.hold || tour.ended || this.paused)) { this.input.consume(); return; }
    if (this.photo) {
      this.rig.update(dt, this.animal, this.input.read());
      this.input.consume();
      return;
    }
    // At 2x take two ordinary physics steps, including the animal's own
    // steering and collision tests, then render once.
    const rate=watching ? tour.rate : 1;
    const step=dt*Math.min(rate,1);
    for (let i=0;i<Math.ceil(rate);i++) {
      this.t += step;
      const I=this.input.read();
      this.lens?.input(I);
      this.updateWind();
      if (this.bench) this.benchStep(step, I);
      if (!this.paused) { this.journeyDrive(I); this.autoDrive(I, step); }
      if (!this.paused && !this.blackout) this.simulate(step, I);
      this.rig.trackFlight=this.mode==='free';
      this.dusk?.glance(step,I); this.rig.update(step, this.animal, I); this.input.consume();
      if (tour) tour.record();
      if (tour?.ended) break;
    }
  }
  frame() {
    if (this.lost) return;
    this.env.reducedMotion = this.rig.reduced;
    this.timer.update(); this.rawDt = this.timer.getDelta();
    const dt = Math.min(0.05, this.rawDt);
    this.advance(dt);
    const a = this.animal;
    this.tour?.fadeControls(this.rawDt);
    this.parkLight?.update(this);
    wind.time.value = this.parkLight?.time ?? this.t;
    const bend = this.W.vegetation.branchMotion?.begin(this,dt);
    let shot;
    try {
      this.lens?.refresh(this.birdLife?.focus,this.foxLife?.focus);
      shot = this.tour?.scenes?.begin() || this.lens?.begin(dt);
      this.renderFrame(dt, a, shot);
    } finally {
      bend?.end();
      shot?.end();
    }
  }
  renderFrame(dt, a, shot) {
    this.renderer.info.reset();
    if (this.dusk || this.nectarTwig?.visible) nectarBranch(this);
    const focus = shot?.focus ?? (this.tour?.replay ? a.model.root.position : a.pos);
    this.W.atmo.follow(focus, dt, this.parkLight?.time ?? this.t);
    this.camera.updateMatrixWorld();
    this.riverLight?.update();
    if (!this.prepareHigh) this.camp.detail.cull(this.camera,shot?.focus);
    // A relocation can retain both the species and camera mode. Rebuild the
    // visible batch before drawing the first frame with the new support.
    const eye = this.camera.position, rotation = this.camera.quaternion;
    const support = a.site?.tree ?? a.climb?.ti ?? -1;
    this.treeEye ||= eye.clone();
    this.treeRotation ||= rotation.clone();
    const cut = this.treeEye.distanceToSquared(eye) > 4 ||
      Math.abs(this.treeRotation.dot(rotation)) < 0.966;
    const trees=this.W.trees;
    const refresh=cut || this.lastTreeView!==a || this.treeMode!==this.rig.mode ||
      this.lastSupport!==support || this.treeAspect!==this.camera.aspect ||
      Math.abs(this.treeFov-this.camera.fov)>2;
    // A stationary perch otherwise rebuilds and uploads every tree every
    // 300 ms. Measure from the last real rebuild, including slow camera
    // drift. Wind, spring motion and the changing sun remain live.
    this.groveEye ||= eye.clone();
    this.groveTurn ||= rotation.clone();
    const still=this.groveEye.distanceToSquared(eye)<.0001 &&
      Math.abs(this.groveTurn.dot(rotation))>.999999 && this.camera.fov===this.treeFov;
    if(!refresh && still)trees.acc=Math.min(.3,trees.acc+dt);
    else {
      trees.update(this.camera,dt,refresh);
      if(trees.acc===0){
        this.groveEye.copy(eye); this.groveTurn.copy(rotation);
        this.treeAspect=this.camera.aspect; this.treeFov=this.camera.fov;
      }
    }
    this.possums.dens.updateBark?.();
    this.kookas.nests.updateBark?.(this.kookas.nest, this.kookas.chicks?.group);
    this.kit?.hollows?.updateBark?.(this.kit.hollow, this.kit.chicks?.group);
    this.treeEye.copy(eye);
    this.treeRotation.copy(rotation);
    this.lastTreeView = a;
    this.treeMode = this.rig.mode;
    this.lastSupport = support;
    const cover = this.W.vegetation, height = focus.y - this.env.H(focus.x, focus.z);
    const replay = this.tour?.replay, root = a.model.root;
    cover.follow(focus, replay ? root.rotation.y : a.yaw, a.species.size, root.scale.x,
      replay || shot ? 0 : a.speed, !shot && !replay && a.state === 'swim', height, !shot && !replay && a.state === 'fly');
    // Use the weight-bearing wood as the origin for bark occlusion.
    // The lens target is above the perch or below the roost.
    if (shot?.support) cover.flow.contact.value.y = shot.support.y;
    cover.flow.shadeBirds?.(this.birdLife?.actors);
    cover.flow.pressGrass?.(this,dt,shot);
    this.tourVoice?.update();
    this.natureSound?.update(focus,height);
    const low = height < 25 && this.rig.mode !== 'aerial';
    cover.update(this.camera, low, this.W.P.dyn ? this.pr / this.W.maxPR : 1);
    this.hud.update(dt);
    this.riverfront.visible = this.presetName !== "low" || focus.x > 100 || this.rig.mode === "aerial";
    const sample=this.meter.sample(this.rawDt);
    if (sample) {
      this.fps=sample.fps;
      $('fps').textContent = `${this.fps.toFixed(this.fps<10?2:0)} fps · ${sample.peakMs} ms max · ${this.presetName}`;
      this.animal.model.detail?.(this.fps, this.photo || !this.W.P.dyn);
      const P = this.W.P; if (P.dyn) { const target = this.fps < 27 ? this.pr * 0.85 : this.fps > 50 ? this.pr * 1.1 : this.pr, np = Math.min(this.W.maxPR, Math.max(0.5, target)); if (Math.abs(np - this.pr) > 0.04) { this.pr = this.W.pr = np; this.renderer.setPixelRatio(np); this.W.resize(); } }
      if ((this.saveAcc = (this.saveAcc || 0) + 1) % 6 === 0) this.persist(); }
    // Resizing the drawing buffer clears it. Paint after any resolution change.
    this.instincts?.draw();this.sky?.draw();
    // Avoid a second geometry render for screen-space contact shading in
    // flight. Keep the shadow map and restore full depth for Photo and rest.
    if (this.presetName === 'high' && this.W.aoPass)
      this.W.aoPass.enabled = !shot && (!!this.photo || (a.state !== 'fly' && a.state !== 'approach'));
    const resting=!this.photo && !this.tour && (a.state==='perch' || a.state==='hang');
    this.prepareHigh?.(shot?.focus,dt,resting ? (this.lens?.shot || a.site) : null);
    if(this.photo || shot) renderPortrait(this.W,this.rig,dt,shot);
    else this.W.render(dt);
  }
  // wind: the setting's base, plus storm gusts (they drift a flying animal and bend the trees)
  updateWind() {
    const gust = this.eco?.weather.gust || 0, ws = ((this.windBase || 0) + gust * 5.5) * (0.75 + 0.35 * Math.sin(this.t * 0.37) + 0.15 * Math.sin(this.t * 1.9) + gust * 0.3 * Math.sin(this.t * 3.1)); this.env.wind.set(ws * prevailing.x, 0, ws * prevailing.y);
    wind.strength.value = (this.windStrength ?? 0.6) + 1.6 * gust; return ws;
  }
  safetyTarget() {
    const a = this.animal, st = a.state, c = this.clock, inCamp = Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r;
    const h = a.site ? a.site.height : 0, people = this.life.people.some(p => p.m.visible && Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z) < (st === 'ground' ? (a.species.id === 'ibis' ? 3 : 7) : 3) && a.pos.y - p.pos.y < 4);
    let t;
    if (a.species.id === 'flyingfox') {
      t = st === 'hang' ? (inCamp ? 100 : 82) : st === 'fly' || st === 'approach' ? 72 : st === 'climb' ? 45 : 25;
      const daylight = c.h > c.sunrise + 0.2 && c.h < c.sunset - 0.4; if (daylight && !(st === 'hang' && inCamp)) t = Math.min(t, st === 'hang' ? 40 : 12);
    } else if (a.species.id === 'waterdragon') {
      // under water is safest; keeping still on the bank is a disguise; a branch over the water is a good night roost
      t = st === 'swim' ? (a.submerged ? 96 : 72) : st === 'perch' ? (a.waterBelow() ? 82 : 74) : st === 'climb' ? 66 : 58;
      if (this.stillT > 2 && st !== 'swim') t += 14;
      if (c.isNight && !(st === 'perch' || (st === 'swim' && a.speed < 0.2))) t = Math.min(t, 40);
    } else if (a.species.id === 'kookaburra') {
      // safe on a branch (more so up high); exposed on the ground; roosts high at night
      t = st === 'perch' ? (h > 6 ? 92 : 82) : st === 'fly' || st === 'approach' || st === 'pounce' ? 74 : 56;
      if (c.isNight && !(st === 'perch' && h > 5)) t = Math.min(t, 35);
    } else if (a.species.id === 'possum') {
      // a night animal: safe curled up in a hollow; fairly safe up in the branches at night; exposed on the ground and by day
      const hh = st === 'climb' ? a.climb.h : h; t = a.denned ? 96 : st === 'perch' || st === 'climb' ? (hh > 4 ? 80 : 70) : 46;
      if (!c.isNight && !a.denned) t = Math.min(t, 28);
    } else if (a.species.id === 'ibis') {
      // a big, bold city bird: fine on open lawns by day; safest high in a tree; wading is a little exposed
      t = st === 'perch' ? (h > 6 ? 92 : 78) : st === 'fly' || st === 'approach' ? 76 : a.wading ? 62 : 68;
      if (c.isNight && !(st === 'perch' && h > 6)) t = Math.min(t, 35);
    } else if (a.species.id === 'duck') {
      // on open water a duck is out of reach of dogs and foxes; on a bank it is exposed, more so at night
      const bankD = st === 'swim' ? this.distToBank() : 0;
      t = st === 'swim' ? (bankD > 4 ? 90 : 80) : st === 'fly' || st === 'approach' ? 76 : 55;
      if (c.isNight && st !== 'swim') t = Math.min(t, 35);
    } else {
      t = st === 'perch' ? (h > 6 ? 92 : 75) : st === 'fly' || st === 'approach' ? 76 : 58;
      if (c.isNight && !(st === 'perch' && h > 6)) t = Math.min(t, 35);
    }
    if (this.mode==='survival' && this.pair.company?.trustedNearby &&
        ['ground','perch','hang'].includes(st)) t=Math.min(100,t+6);
    if (people) t = Math.min(t, 25);
    // the wider world (Phase 5): a dog close by, a crowd or a crew's saw, and being out in a storm
    const E = this.eco, th = E?.threatNear(a.pos, 1.3, ['dog', 'crowd', 'crew']);
    if (th) t = Math.min(t, th.kind === 'dog' ? (st === 'ground' ? 18 : st === 'perch' || st === 'hang' || st === 'swim' ? 70 : 55) : th.kind === 'crew' ? 45 : st === 'ground' ? 40 : 70);
    if (E && E.weather.storm > 0.4) t = Math.min(t, st === 'fly' || st === 'approach' ? 42 : E.sheltered(a) ? t : 55);
    if(this.sky?.danger && this.mode==='survival')t=Math.min(t,35);
    return t;
  }
  // the ibis and people (Phase 7): picnickers shoo an ibis that hangs about the blanket; a passer-by shoos it off a bin.
  // The story's "cross the picnic ground" step counts getting close to the blanket and away again without a shoo.
  ibisPeople(dt) {
    const a = this.animal, P = this.eco.humans.picnic, f = this.story?.flags;
    if (P && P.state !== 'leaving' && a.state === 'ground') {
      const d = Math.hypot(a.pos.x - P.x, a.pos.z - P.z), seated = P.people.some(p => p.state === 'sit');
      this._blanketT = d < 2.6 && seated ? (this._blanketT || 0) + dt : 0;
      if (this._blanketT > 1.6) { this._blanketT = 0; this.shoo('picnic'); }
      if (d < 5 && seated) this._neared = true;
      if (this._neared && d > 15) { this._neared = false; this.crossedAt = this.t; this.mark('picnicCrossed'); this.unlock('habitat_people'); this.hud.toast('Past the picnic without a shoo.', 1800); }
    }
    if (a.feedT > 0 && this.feeding?.kind === 'bin' && this.peopleNear(4)) this.shoo('bin');
    // a picnicker who has just shooed you keeps waving for a moment
    for (const p of P?.people || []) if (p.shooT > 0) { p.shooT -= dt; const r = p.m.userData.rig, w = Math.sin(this.t * 14) * 0.4; r.R.sh.rotation.x = -2.5 + w; r.L.sh.rotation.x = -2.5 - w; }
  }
  // the water dragon's warmth: basking (still, in the sun) warms it fast, moving in the sun a little; shade, water and
  // night cool it. Cold makes it slow; too hot hurts (when needs are on). Keeping still also hides it (safety).
  dragonSun(x, z) { return inSun(this.env, this.clock, x, z, this.env.floor(x, z) + 0.1, this.eco); }
  dragonWarmth(dt) {
    const a = this.animal, I = this.input.state || {}, c = this.clock, f = this.story?.flags, rec = this.rec();
    const moving = a.walk > 0.05 || a.speed > 0.08 || !!a.dropping || (a.state === 'climb' && Math.abs(a.climbV) > 0.05);
    this.stillT = moving || a.feedT > 0 ? 0 : (this.stillT || 0) + dt;
    const sun = a.state !== 'swim' && a.state !== 'climb' && inSun(this.env, c, a.pos.x, a.pos.z, a.pos.y, this.eco, a.state === 'perch' ? a.site?.tree ?? -1 : -1), heat = this.eco.heat || 0;
    a.basking = sun && this.stillT > 1 && (a.state === 'ground' || a.state === 'perch');
    let dw = a.state === 'swim' ? (a.submerged ? -2.4 : -1.6) : a.basking ? 3.2 + heat : sun ? 0.7 + heat * 0.6 : -0.5;
    if (c.isNight && a.state !== 'swim') dw = -0.9;
    const W0 = this.warmth; this.warmth = Math.max(0, Math.min(100, this.warmth + dw * dt));
    a.groundK = this.warmth < 30 ? 0.45 + this.warmth / 55 : this.warmth > 90 ? 0.8 : 1; a.swimK = (this.skill?.swim || 1) * (this.warmth < 25 ? 0.7 : 1);
    if (a.basking) { this.baskT = (this.baskT || 0) + dt; if (this.baskT > 3 && !this._baskMark) { this._baskMark = true; rec.stats.basks = (rec.stats.basks || 0) + 1; this.mark('bask'); this.discovery.observe('bask'); this.unlock('dr_bask'); this.unlock('dr_park'); if (a.state === 'perch' && a.waterBelow()) { this.mark('baskBranch'); rec.stats.branchBasks = (rec.stats.branchBasks || 0) + 1; } } }
    else { this.baskT = 0; this._baskMark = false; }
    if (W0 >= 30 && this.warmth < 30) this.hud.toast('You’re cooling down and slowing up. Find some sun.', 2400);
    if (W0 < 60 && this.warmth >= 60 && sun) this.hud.toast('Warm and quick again.', 1600);
    if (W0 <= 88 && this.warmth > 88) this.hud.toast('Getting too hot! Get into the water or the shade.', 2600);
    if (this.warmth > 92 && this.needs.on) this.needs.add('health', -1.2 * dt);
    // disturbance: a dog close, or a person very close while you move; escape by diving (or keep still for a person)
    const thr = this.eco.threats.find(t => (t.kind === 'dog' && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 14) || ((t.kind === 'person' || t.kind === 'crowd') && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 4 && this.stillT < 1));
    if (thr && a.state !== 'swim' && this.t - (this._distT ?? -99) > 20) { this._distT = this.t; this.hud.toast(thr.kind === 'dog' ? 'A dog! Get into the water and dive.' : 'Someone’s close. Keep still, or slip into the water.', 2600); this.unlock('dr_urban'); }
    if (a.state === 'swim' && a.submerged) { this.underT = (this.underT || 0) + dt; if (this.underT > 6 && !this._escMark) { this._escMark = true; rec.stats.dives = (rec.stats.dives || 0) + 1; this.mark('escaped'); this.unlock('dr_dive'); } }
    else { this.underT = 0; this._escMark = false; }
    if (a.state === 'swim') this.unlock('dr_swim');
    if (this.kit.dogNear && !this._dogPlaced) { const D = this.eco.humans.dogs[0]; if (D) { this._dogPlaced = true; const ang = a.yaw + 0.6, x = a.pos.x - Math.sin(ang) * 22, z = a.pos.z - Math.cos(ang) * 22; D.pos.set(x, this.env.floor(x, z), z); D.dpos.set(x + 1, this.env.floor(x, z), z); } }
    if (!this.kit.dogNear) this._dogPlaced = false;
    if ((c.h > c.sunset - 0.5 || c.isNight) && this.stillT > 3 && ((a.state === 'perch' && a.waterBelow()) || (a.state === 'swim' && !a.submerged))) { if (!this._nightMark) { this._nightMark = true; this.mark('nightRoost'); this.unlock('dr_night'); } } else this._nightMark = false;
  }
  // the possum's night: a warning before dawn, a finished night once it is denned at dawn; the story's neighbour step
  possumWatch(dt) {
    const a = this.animal, c = this.clock, rec = this.rec();
    const preDawn = c.h > c.sunrise - 1.2 && c.h < c.sunrise + 0.5;
    if (preDawn && !a.denned && this.t - (this._dawnT ?? -999) > 90) { this._dawnT = this.t; this.hud.toast('Dawn is coming. Find a free hollow and settle in before it gets light.', 3800); this.dyn?.urgent?.('den'); }
    if (a.denned && c.h > c.sunrise - 1.2 && c.h < c.sunrise + 3 && this._nightDone !== c.day) { this._nightDone = c.day; rec.stats.nights = (rec.stats.nights || 0) + 1; this.hud.toast('Curled up safe in a hollow for the day. A night survived.', 3000); this.mark('dawnDen'); }
    // the neighbour's patch: close to its tree and away again without a dispute
    const nb = this.kit.possumNeighbour();                     // the neighbour whose den is nearest yours
    if (nb) { const t = this.possums.territory(nb), d = Math.hypot(a.pos.x - t.x, a.pos.z - t.z);
      if (d < 12) this._nearNb = true; if (this._nearNb && d > 25) { this._nearNb = false; this.passedAt = this.t; this.mark('passedNeighbour'); } }
  }
  // metres from a swimming animal to the nearest bank (coarse; for safety)
  distToBank() { const a = this.animal, E = this.env; if ((this._bkT || 0) > this.t) return this._bk; this._bkT = this.t + 0.5;
    for (const r of [1.5, 3, 4.5, 6]) for (let k = 0; k < 8; k++) { const t = k * 0.785; if (!E.swimmable(a.pos.x + Math.cos(t) * r, a.pos.z + Math.sin(t) * r)) return (this._bk = r); } return (this._bk = 8); }
  // one simulation step (also used by the deterministic tests, without rendering)
  simulate(dt, I) {
    const a = this.animal;
    if (!Number.isFinite(a.pos.x + a.pos.y + a.pos.z)) { this.nanFixes = (this.nanFixes || 0) + 1; if (this._prev && Number.isFinite(this._prev.x + this._prev.y + this._prev.z)) a.placeOnGround(this._prev.x, this._prev.z, 0); else this.placeAtStart(a); }   // Phase 9: recover from an invalid position
    const S = this.save.settings, prev = (this._prev ||= new THREE.Vector3()).copy(a.pos), st0 = a.state, c = this.clock;
    // clock, light and regrowth
    const h0 = c.h; let scale = c.scale;
    if (this.story && this.story.step?.wait?.(this)) c.scale = this.story.def.scale * 8; else if (this.story) c.scale = this.story.def.scale;
    if (c.tick(dt)) this.applyLighting();
    const dh = ((c.h - h0) + 24) % 24; this.res.update(dh);
    if (dh && supported(a.species.id)) {
      passHours(this,dh);
    }
    c.scale = this.story ? c.scale : scale;
    if (c.scale && c.h > c.sunset - (this.story ? 1.3 : 1.0) && c.h < c.sunset + 3 && this.flock.mode !== 'roost' && (this.mode !== 'story' || this.story?.step?.id === 'roost')) this.flock.roost();
    if (this.flock.mode === 'roost' && c.scale && c.h > c.sunrise + 0.5 && c.h < c.sunrise + 2) this.flock.mode = 'wander';
    // the animal
    a.lookYaw = this.rig.mode === 'third' ? this.rig.yawOff : 0;
    this.dusk?.recover();
    (this.dusk || this.feather)?.drive(I);
    this.sky?.before(dt);
    this._I = I; a.update(dt, I, { assist: S.assist, meters: this.needs.on, regen: this.needs.regenFactor });
    steerNorth(a,dt);
    this.target = a.state === 'fly' ? (this.feather ? this.feather.landing() : this.dusk ? this.dusk.landing() : flightTarget(this)) : a.species.canopy && a.state === 'perch' && !a.hop && !a.denned ? a.branch.leapTarget(a, this.env) : null; if (this.target) this.target._d = this.target[a.contact === 'top' ? 'top' : 'bottom'].distanceTo(a.pos);
    this.food = ['perch', 'hang', 'ground', 'swim'].includes(a.state) ? this.res.at(a) : null;
    this.env.threats=this.eco.threats;
    // Only the active animal listens for answering calls. Reuse the existing groups.
    switch (a.species.id) {
      case 'cockatoo': a.peers = this.flock.birds; break;
      case 'duck': a.peers = this.ducks.birds; break;
      case 'ibis': a.peers = this.ibises.birds; break;
      case 'kookaburra': a.peers = this.kookas.list; break;
      case 'waterdragon': a.peers = this.dragons.list; break;
      case 'possum': a.peers = this.possums.list; break;
    }
    const rain = this.eco.weather.rain;
    const windSpeed = this.env.wind.length();
    a.windSpeed = windSpeed;
    a.model.exposure?.step(dt, rain && !this.eco.sheltered(a) ? rain : 0,
      a.state === 'swim' || a.submerged, windSpeed);
    if (a.species.id === 'flyingfox') {
      a.heat = this.eco.heat;
      a.campFlyers = this.camp.active ? this.camp.fly : null;
    }
    a.dayRoost = a.state === 'hang' && !this.clock.isNight;
    if (supported(a.species.id) && manual(this) && this.t >= (this.nextRiskScan??0)) {
      this.nextRiskScan=this.t+.5;
      const risk=dangerAt(this,a.pos);
      if (risk && (a.state==='ground' || a.state==='approach' || risk.kind==='crew' && a.state!=='fly') &&
          warn(this,a.pos,risk.kind)) this.persist();
    }
    const visitor=this.encounters?.visitor();
    a.visitFrame=!!visitor;
    const companion=this.growth?.actor || this.pair?.members?.[1]?.a;
    if (a.species.id==='cockatoo') {
      const risk=(a.state==='ground'||a.state==='perch') && dangerAt(this,a.pos);
      a.crestAlarm=risk && (risk.kind==='crew'||a.state==='ground') ? 1 :
        this.pair?.company?.warning==='storm' ? .46 : 0;
      a.crestAlarm=Math.max(a.crestAlarm,this.sky?.danger?(S.reduced?.55:1):this.instincts?.crest()||0);
      a.familyView=visitor || sharedView(this,a,companion);
    } else if (a.species.id==='flyingfox') {
      const kin=companion || this.kit?.pupF?.a || this.kit?.mother?.a || this.kit?.pupHanger?.a;
      a.listenSide=this.sky?.danger?sideOf(a,this.sky.danger.pos):visitor || kin?sideOf(a,visitor || kin.pos):(this.instincts?.ear()||0);
      a.familyView=visitor || sharedView(this,a,companion);
    }
    if(!a.familyView)a.familyView=this.park?.portrait()||null;
    const stroke = a.animate(dt, this.rig.mode === 'first');
    this.night?.update(dt);
    this.feather?.update(dt);
    if (a.flapping && (a.state === 'fly' || a.state === 'approach' || a.state === 'ground') && Math.sign(stroke) !== Math.sign(this._stroke || 0) && stroke < 0) this.voices.wing(a.species.id, 1);
    this._stroke = stroke;
    for (const e of a.events) this.onEvent(e, st0); a.events.length = 0;
    if (a.inLeaves > 0.35 && !this._rustle) { this.voices.leaves?.(); this._rustle = 0.6; } this._rustle = Math.max(0, (this._rustle || 0) - dt);
    if (a.state === 'ground' && a.walk > 0.05 && (this._stepT = (this._stepT || 0) + dt * a.walk * 6) > 1) { this._stepT = 0; this.voices.step(a.species.id); }
    // needs
    if (this.needs.on) {
      this.needs.v.energy = a.energy;
      // heat: the day's heat in Free Roam and Survival (shade halves it); stories keep their own simple midday heat.
      // Flying into a storm's gusts costs extra energy.
      const E = this.eco, full = E.mode === 'full', hot = full ? E.heat * (E.shaded(a) ? 0.45 : 1) : c.heat;
      if (full && E.weather.storm > 0.3 && (a.state === 'fly' || a.state === 'approach')) this.needs.v.energy = Math.max(0, this.needs.v.energy - dt * 0.9 * E.weather.storm * INTENSITY[this.needs.level].k);
      const r = this.needs.update(dt, { state: a.state, hot, safetyTarget: this.safetyTarget() }); a.energy = this.needs.v.energy;
      if (r === 'exhausted') this.exhausted();
    }
    // senses, places, discoveries
    const rec = speciesRecord(this.save, a.species.id); if (a.state === 'fly') rec.distance = (rec.distance || 0) + a.speed * dt;
    if (a.state === 'swim') {                                   // paddling: distance, practice, the swimming tutorial, the story's count
      const d = a.speed * dt; rec.stats.swum = (rec.stats.swum || 0) + d; if (this.story) this.story.flags.swum += d;
      if ((this._swimXP = (this._swimXP || 0) + d) > 100) { this._swimXP -= 100; this.addXP('swimming'); }
      if (rec.stats.swum > 6) this.save.tutorials.duck_swim = true;
    }
    this.fx.trail(a, dt);
    this.res.glowBoost = Math.max(0, this.res.glowBoost - dt / 6); if (this.res.glowBoost > 0) this.res.setNight(this.W.atmo.night, a.species.id);
    if ((this._discAcc = (this._discAcc || 0) + dt) > 0.5) {
      this._discAcc = 0;
      this.placeText = placeName(this.landmarks, a.pos.x, a.pos.z, CAMP) || '';
      for (const l of this.landmarks) if (!rec.discoveries.includes(l.id) && Math.hypot(l.x - a.pos.x, l.z - a.pos.z) < l.r * 1.3) { rec.discoveries.push(l.id); if (!UI.exhibit) this.hud.toast(`Discovered: ${PLACE_NAMES[l.id]}`); this.addXP('knowledge'); }
      const found = this.res.reveal(a.pos, SENSE[a.species.id].passive * (this.skill?.sense || 1), a.species.id, SENSE[a.species.id].kinds); if (found.length) this.addXP('knowledge', found.length * 0.34);
      if (this.kit.hollows) this.kit.revealHollows(25);
      if (!UI.exhibit && found.length && !found.every(n => n.kind === 'water')) this.hud.toast(`You notice ${FOOD[found.find(n => n.kind !== 'water').kind].label.toLowerCase()} nearby`, 1800);
      if (this.story) { const f = this.story.flags; if (a.species.id === 'flyingfox' && !f.left && Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) > 150) f.left = true;
        for (const l of this.landmarks) if (Math.hypot(l.x - a.pos.x, l.z - a.pos.z) < l.r * 1.3) f.places.add(l.id); }
      // practice and field notes from what is around you
      const km = Math.floor((rec.distance || 0) / 1000); if (km > (rec.kmXP || 0)) { this.addXP('flight', km - (rec.kmXP || 0)); rec.kmXP = km; }
      const dc = Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z);
      if (a.species.id === 'flyingfox') { if (dc < CAMP.r) this.unlock('ff_camp'); if (dc > 900) this.unlock('ff_travel'); if (this.camp.active > 20 && dc < 300) this.unlock('ff_flyout');
        if (c.scale && a.state === 'hang' && dc < CAMP.r && c.hoursUntil(c.sunrise) > 0 && c.hoursUntil(c.sunrise) < 2.5 && this.dawnCounted !== c.day) { this.dawnCounted = c.day; rec.stats.dawnHome++; } }
      else { if ((rec.discoveries || []).length >= 4) this.unlock('sc_range'); if (this.flock.mode === 'roost' && a.state === 'perch' && a.site?.tree === this.flock.roostTree) this.unlock('sc_roost');
        if (this.flock.birds.some(b => b.state === 'ground') && this.flock.birds.some(b => b.state === 'perch') && this.flock.birds.some(b => b.pos.distanceTo(a.pos) < 40)) this.unlock('sc_lookout'); }
      const rp = this.riverPoint(); if (rp && Math.hypot(rp.x - a.pos.x, rp.z - a.pos.z) < 25) this.unlock('habitat_river');
      if (a.species.id === 'duck') { if (a.state === 'fly' && this._flyT && this.t - this._flyT > 4) this.unlock('dk_speculum');
        if (this.ducks.birds.some(b => b.pos.distanceTo(a.pos) < 25)) this.unlock('dk_hybrid'); if (this.ducklings) this.unlock('dk_ducklings'); }
      if (a.species.id === 'ibis') { if (a.state === 'fly' && this._flyT && this.t - this._flyT > 4) this.unlock('ib_flight'); if ((rec.discoveries || []).length >= 4) this.unlock('ib_range');
        if (a.state === 'perch' && a.site?.tree === this.ibises.roostTree) this.unlock('ib_numbers'); }
      const E = this.eco; if (E.mode !== 'off') {
        if (E.weather.storm > 0.4 && E.sheltered(a)) this.unlock('habitat_shelter');
        if (E.threatNear(a.pos, 3, ['crowd', 'dog'])) this.unlock('habitat_people');
        if (a.species.id === 'flyingfox' && ((E.heat > 0.6 && E.shaded(a)) || ((this.camp.dips || 0) > (this._dips0 ?? 1e9) && dc < 300))) this.unlock('ff_heat');
        this._dips0 = this.camp.dips || 0; }
      this.dawnWarn = a.species.id === 'flyingfox' && c.scale && c.hoursUntil(c.sunrise) > 0 && c.hoursUntil(c.sunrise) < 1 && !(a.state === 'hang' && Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r);
    }
    // modes
    this.communication?.update(dt);
    this.kit.update(dt); this.pair.update(dt,a);
    if(supported(a.species.id) && manual(this)) {
      this.neighbours?.update(dt);this.growth?.update(dt);this.encounters?.update(dt);
    }
    if (this.kit.ringRun && this.kit.ringRun.update(a, prev)) { this.mark('ring'); this.voices.grip?.(); }
    if (this.story) {
      const f = this.story.flags, step = this.story.step?.id;
      if (a.species.id === 'flyingfox') f.maxDist = Math.max(f.maxDist, Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z));
      if (step === 'quiet' && this.kit.quietBank) {               // River Morning: stay together at a quiet bank
        const Q = this.kit.quietBank, near = Math.hypot(a.pos.x - Q.x, a.pos.z - Q.z) < 7, calm = this.kit.quiet(Q.x, Q.z);
        f.quietT = near && calm && this.ducklings?.allNear(a.pos, 7) ? f.quietT + dt : 0;
        if (!calm && (this._reQ = (this._reQ || 0) - dt) < 0) { this._reQ = 8; this.hud.toast('Someone has come to that bank. Find another quiet spot.', 2800); this.kit.duckQuietBank(Q); }
      }
      if (step === 'watch' && a.state === 'perch' && (a.site?.height || 0) > 6 && this.flock.birds.some(b => b.state === 'ground' && b.pos.distanceTo(a.pos) < 35)) f.watchT += dt;
      if (step === 'creche' && a.state === 'hang' && this.kit.crecheSpot && a.pos.distanceTo(this.kit.crecheSpot.bottom) < 3 && !f.pupLeft) { f.pupLeft = true; this.kit.leavePup(); }
      // heat: hanging high in the midday sun makes a flying-fox thirsty fast (it should move down into shade)
      if (a.species.id === 'flyingfox' && this.needs.on && c.heat > 0.4 && a.state === 'hang' && (a.site?.height || 0) > 8) this.needs.add('water', -dt * 0.6 * c.heat);
      const r = this.story.update(dt); this.objTarget = this.story.target();
      if (r === 'step') { if (!this.dusk) this.persist(); if (!this.dusk && !this.feather) this.hud.toast(this.story.step ? `Next: ${this.story.step.text}` : '', 3200); }
      if (r === 'done') this.storyEnd(true);
      else if (this.story?.def.night && c.h > c.sunrise && c.h < 12) this.storyEnd(false);
    } else if (this.run) { const r = this.run.update(dt, a, prev, st0); this.objTarget = this.run?.target() || null; if (r === 'cp') this.voices.grip?.(); if (r === 'done') this.runEnd(); }
    else if (this.tour) this.tour.tick(dt);
    else if (this.journey) { const r = this.journey.update(dt); this.objTarget = this.journey?.target() || null; if (r === 'done') this.journeyEnd(); }
    else if (this.mode === 'discovery') { const d = this.discovery.nearest(); this.objTarget = d ? d.at : null; }
    else { this.dyn.update(dt); this.objTarget = this.dyn.target(); }
    this.discovery.update(dt);
    if (this.lab.active) { const r = this.lab.update(dt, a, prev); if (r === 'ring') this.voices.grip?.(); if (r === 'done') this.labDone(); }
    // the ecosystem first (weather, people, dogs, picnics, a crew), then the wildlife that reacts to it
    const E = this.eco; E.update(dt); this.weatherText = E.mode === 'off' ? '' : { building: 'Storm building', storm: 'Storm', clearing: 'Clearing' }[E.weather.phase] || (E.heat > 0.6 ? 'Hot' : '');
    watchHabitat(this,dt);
    this.flock.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6, people: this.life.people, feeding: (c.h > 6.3 && c.h < 10.5) || (c.h > 15 && c.h < 18.8) }, this.voices);
    this.park?.update(dt);this.instincts?.update(dt);this.sky?.after(dt);
    this.camp.update(dt, this.W.atmo.night || 0, a.pos, this.voices, this.campOpts());
    this.ducks.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6 }, this.voices);
    this.ibises.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6 }, this.voices);
    if (this.extraOn) { const [F, B] = this.extraLife; F.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6, people: this.life.people, feeding: (c.h > 6.3 && c.h < 10.5) || (c.h > 15 && c.h < 18.8) }, this.voices); B.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6 }, this.voices); }
    this.possums.update(dt, this.camera, a, { night: this.clock.isNight, voices: this.voices });
    if (a.species.id === 'possum') this.possumWatch(dt);
    this.dragons.update(dt, this.camera, a, { night: this.clock.isNight, threats: this.eco.threats });
    if (a.species.id === 'waterdragon') this.dragonWarmth(dt);
    this.kookas.update(dt, this.camera, a, { night: c.isNight, dawn: !!c.scale && c.h > c.sunrise - 0.15 && c.h < c.sunrise + 0.6, dusk: !!c.scale && c.h > c.sunset - 0.9 && c.h < c.sunset, dayIndex: c.day, playerAtNest: a.state === 'perch' && a.site === this.kookas.nest && !!this.catch });
    if (a.species.id === 'kookaburra') this.kookaHunt(dt); else if (this.prey.on) { this.prey.on = false; this.prey.update(0, a.pos); }
    if (a.species.id === 'ibis') this.ibisPeople(dt);
    this.ducklings?.update(dt, a, this.voices);
    if(this.mode==='free' && !this.bench) {
      if(a.species.id==='cockatoo')this.birdLife?.update(dt);
      this.foxLife?.update(dt);
    }
    this.treeWeather?.update(dt);
    this.fx.update(dt); this.leafFx.update(dt);
    this.life.update(dt, this.camera.position, a.state === 'ground' ? a.pos : null); E.updateIbis(dt);
    if (this.noPeople) for (const p of this.life.people) p.m.visible = false;   // Sandbox: no people
  }
  onEvent(e, st0) {
    // Watching the film must not dismiss the viewer's first flight lessons.
    const T = this.tour && this.autopilot.on ? this.tour.tutorials : this.save.tutorials;
    const a = this.animal, k = a.species.id, rec = speciesRecord(this.save, k), N = this.needs, f = this.story?.flags;
    if (e === 'clambered') {
      this.mark('clamber');
      if (k === 'cockatoo') this.unlock('sc_beak');
      return;
    }
    if (k === 'waterdragon') {                                    // water dragon: splashes, dives, breath
      if (e === 'dropIn') { this.voices.burst({ f: 420, q: 0.8, dur: 0.3, vol: 0.09 }); this.fx.splash(a.pos.x, a.pos.z, 22, 0.9); this.mark('dropIn'); this.hud.toast('Plop! Straight off the branch into the river.', 1800); }
      if (e === 'dive') { this.voices.burst({ f: 520, q: 1, dur: 0.18, vol: 0.05 }); this.fx.splash(a.pos.x, a.pos.z, 8, 0.45); }
      if (e === 'surface') this.fx.ring(a.pos.x, a.pos.z, 0.7, 1.4, 0.12);
      if (e === 'outOfBreath') this.hud.toast('Out of breath: up for air.', 1800);
      if (e === 'grip') this.voices.burst({ f: 2400, q: 2, dur: 0.04, vol: 0.025 });
      if (['dropIn', 'dive', 'surface', 'outOfBreath', 'grip'].includes(e)) return;
    }
    if (k === 'kookaburra') {                                     // kookaburra: the pounce and what it caught; perching places
      if (e === 'pounce') { this.voices.burst({ f: 900, q: 0.6, dur: 0.35, vol: 0.05, sweep: 0.5 }); rec.stats.pounces = (rec.stats.pounces || 0) + 1; }
      if (e === 'pounceEnd') {
        const L = a.pounceLast, p = L?.prey, R = a.species.pounce.catchR * (this.skill?.huntR || 1); T.kb_pounce = true;
        if (p && !p.caught && !p.hidden && Math.hypot(p.x - L.aim.x, p.z - L.aim.z) < R) {
          this.prey.take(p); this.discovery.observe('catch'); this.catch = p.kind; this.catchBashed = false; this.showCatch(p.kind); rec.stats.catches = (rec.stats.catches || 0) + 1; this.mark('catch'); this.addXP('hunting'); this.voices.burst({ f: 1600, q: 2, dur: 0.06, vol: 0.06 });
          const ks = rec.stats.preyKinds ||= []; if (!ks.includes(p.kind)) ks.push(p.kind); if (ks.length >= 2) this.unlock('kb_diet');
          if (!PREY[p.kind].big && !this.chicksWaiting()) this.swallow(); else this.hud.toast(PREY[p.kind].big ? `Got a ${PREY[p.kind].label}! Too big to swallow whole: take it up to a branch and bash it.` : `Got a ${PREY[p.kind].label}. Take it to the chicks.`, 2800);
        } else { if (p) this.prey.escape(p); this.mark('miss'); rec.stats.misses = (rec.stats.misses || 0) + 1; this.hud.toast(p ? (p.hidden ? `Missed: the ${PREY[p.kind].label} slipped into cover.` : `Missed! The ${PREY[p.kind].label} got away.`) : 'Missed.', 1800); }
      }
      if (e === 'grip') this.kookaGrip();
      if (e === 'pounce' || e === 'pounceEnd' || e === 'pullup') return;
    }
    if (k === 'possum') {                                         // possum: dens, leaps, canopy crossings, wobbles
      if (e === 'den') { rec.stats.dens = (rec.stats.dens || 0) + 1; this.mark('den'); this.unlock('pm_dens'); this.voices.burst({ f: 500, q: 1, dur: 0.2, vol: 0.04 }); if (f) f.trees.add(a.site.tree);
        const d = a.site; if (d && !d.used) { d.used = true; rec.stats.densFound = (rec.stats.densFound || 0) + 1; } this.hud.toast(this.clock.isNight ? 'Curled up in the hollow. Safe for now.' : 'Curled up in the hollow, out of the daylight.', 2200); }
      if (e === 'leap') { this.voices.burst({ f: 700, q: 1.2, dur: 0.12, vol: 0.04 }); }
      if (e === 'leapLand') { T.pm_leap = true; this.voices.burst({ f: 380, q: 1.2, dur: 0.1, vol: 0.06 }); this.addXP('climbing'); this.unlock('pm_tail'); }
      if (e === 'crossTree') { rec.stats.crossings = (rec.stats.crossings || 0) + 1; this.mark('crossTree'); this.addXP('climbing'); if (f && a.site) f.trees.add(a.site.tree); }
      if (e === 'wobble') { this.hud.toast('Wobbly branch! You stop to steady yourself. Go slower on thin branches.', 2400); if (N.on) N.add('safety', -6); this.mark('wobble'); }
      if (e === 'grip') this.voices.burst({ f: 2600, q: 2, dur: 0.05, vol: 0.03 });                // claws on bark
      if (e === 'touchdown') { this.mark('ground'); if (f) f.groundSince = this.t; }
      if (e === 'den' || e === 'leaveden' || e === 'leap' || e === 'leapLand' || e === 'crossTree' || e === 'wobble' || e === 'grip' || e === 'step') return;
    }
    if (e === 'takeoff' || e === 'drop') this.treeWeather?.loosen();
    if (e === 'takeoff' || e === 'drop') { T[k + ':takeoff'] = true; rec.flights = (rec.flights || 0) + 1; this.voices.wing(k, 1.4); this._flyT = this.t;
    }
    if (e === 'waterTakeoff') { this.mark('waterTakeoff'); this.unlock('dk_takeoff'); }
    if (e === 'splash') {                                       // on and off the water
      this.voices.splash(); this.fx.splash(a.pos.x, a.pos.z, a.state === 'fly' ? 20 : 26, a.state === 'fly' ? 0.8 : 1);
      if (a.state === 'swim') {
        if (st0 === 'approach' || st0 === 'fly') { T[k + ':land'] = true; T[k + ':fly'] = true; rec.stats.waterLandings = (rec.stats.waterLandings || 0) + 1; this.mark('land'); if (st0 === 'approach') this.addXP('landing');
          const L = this.kit.landSpot; if (L && Math.hypot(a.pos.x - L.x, a.pos.z - L.z) < 30) this.mark('waterLandNear'); }
        this.unlock('habitat_river');
      }
    }
    if (e === 'bankBump' && (!this._bumpT || this.t - this._bumpT > 4)) { this._bumpT = this.t; if (!a.bankAhead?.()) this.hud.toast('The bank is too steep to climb out here', 1500); }
    if (e === 'grip' && this.carry === 'stick' && a.site && a.site.tree === this.ibises.roostTree) {   // a stick for the colony's nests
      this.carry = null; this.showStick(false); rec.stats.sticks = (rec.stats.sticks || 0) + 1; this.mark('stickDelivered'); this.addXP('knowledge'); this.unlock('ib_twig'); T.ibis_stick = true; this.hud.toast(`You work the stick into a nest (${rec.stats.sticks} so far).`, 2400); }
    if (e === 'grip' && st0 === 'approach' && a.site && a.site.tree >= 0) { this.leafFx.burst(a.pos, 4 + Math.floor(Math.random() * 4), this.env.H(a.pos.x, a.pos.z)); this.voices.leaves?.(); }   // Phase 9: leaves knocked loose on landing
    if (e === 'grip') { this.voices.grip(st0 === 'approach'); if (st0 === 'approach') { T[k + ':land'] = true; T[k + ':fly'] = true; this.addXP('landing'); if (k === 'cockatoo' || (k === 'ibis' && a.state === 'perch')) rec.stats.perches++; this.mark('land'); }
      this.unlock(k === 'flyingfox' ? 'ff_hang' : 'habitat_canopy'); if (k === 'flyingfox') this.unlock('habitat_canopy');
      if (f && a.site) { f.trees.add(a.site.tree); if (k === 'flyingfox' && Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r) f.campTrees.add(a.site.tree); }
      if (a.site?.hollow && f && this.storyDef?.id==='c5' && f.paired) {
        if (this.kit.hollow && a.site.tree!==this.kit.hollow.tree) {
          this.hud.toast('Your chicks are in the marked hollow. Keep carrying their food.',2400);
        } else {
          f.atHollow=true; this.kit.atHollow(a.site); this.unlock('sc_hollow');
          if (f.carrying && this.story.step?.id==='feed') {
            f.carrying=false; this.mark('hollowFeed');
            this.kit.chicks?.receive?.(f.count.hollowFeed);
            a.gift={age:0,state:a.state,side:0};
            this.hud.toast('The chicks gulp it down ('+f.count.hollowFeed+'/3)',2200);
            if (!this.story.practice) this.persist();
          }
        }
      }
    }
    if (e === 'touchdown') { this.voices.step(k); const roof = this.env.roofAt(a.pos.x, a.pos.z, a.pos.y);
      if (roof > -Infinity && roof > this.env.H(a.pos.x, a.pos.z) + 1) { const bi = this.W.airColliders.findIndex(b => b.top === roof); this.mark('roof'); if (!rec.stats.roofs.includes(bi)) rec.stats.roofs.push(bi); this.unlock('sc_roofs'); } }
    if (e === 'bump') { this.hud.toast('Bump!', 900); if (N.on) N.add('health', -3); }
    if (e === 'skim') { if (!this._skimT || this.t - this._skimT > 3) { this._skimT = this.lastSkimT = this.t; this.lastDrinkT = this.t; this.unlock('ff_drink'); this.voices.splash(); this.fx.splash(a.pos.x, a.pos.z, 12, 0.55, this.mode==='free' ? a : null); this.hud.toast('Skimmed the river for a drink', 1500); if (N.on) N.add('water', 20); if (f) f.skimmed = true; rec.stats.drinks++; } }
    if (e === 'fed') {
      const n = this.feeding; this.feeding = null; if (!n) return;
      if(supported(k) && n.kind!=='water' && (n.uses<=0 || n.dormant || !this.res.nodes.includes(n))) return;
      const pupil=this.growth?.control;
      const soloMeal=pupil?.accepts(n);
      if(pupil && !soloMeal && n.kind!=='water')return;
      T[k + ':feed'] = true;
      if (k === 'cockatoo' || k === 'flyingfox') this.voices.meal?.(n.kind);
      const gives = n.id === 'water:bank' || n.id === 'water:river' ? FOOD.water.gives : this.res.consume(n), gain = this.skill?.gain || 1;
      if (N.on) for (const [key, v] of Object.entries(gives)) { if (key === 'energy') a.energy = Math.min(100, a.energy + v * gain); else N.add(key, v * gain); }
      const junk = FOOD[n.kind]?.junkFor?.includes(k);            // people food fills an ibis up but isn't good for it
      if (junk) { if (N.on) N.add('health', -4); if (k === 'possum') this.unlock('pm_city'); const finds = ['Half a sandwich. Tasty, but people food isn’t good for you.', 'A single chip. Worth it? Not really.', 'A crust. Natural food would do you more good.', 'Leftover noodles. Your stomach will regret this.'];
        this.hud.toast(finds[Math.floor(Math.random() * finds.length)], 2600); this.unlock('ib_bins'); rec.stats.junk = (rec.stats.junk || 0) + 1; }
      else if (k === 'waterdragon' && (n.kind === 'insects' || n.kind === 'yabbies')) { rec.stats.natural = (rec.stats.natural || 0) + 1; this.unlock('dr_diet'); }
      else if (k === 'possum' && (n.kind === 'leaves' || n.kind === 'blossom' || n.kind === 'fig')) { rec.stats.natural = (rec.stats.natural || 0) + 1; this.unlock(n.kind === 'leaves' ? 'pm_leaves' : 'pm_diet'); }
      else if (k === 'ibis' && (n.kind === 'grubs' || n.kind === 'shallows')) { rec.stats.natural = (rec.stats.natural || 0) + 1; this.discovery.observe('probe'); this.unlock(n.kind === 'grubs' ? 'ib_probe' : 'ib_diet'); if (n.kind === 'grubs' && this.rainedAt && this.t - this.rainedAt < 600) this.unlock('ib_rain'); }
      this.mark('feed:' + n.kind); this.lastFedNode = n.id; this.lastFedT = this.t;
      if (n.kind === 'water') { rec.stats.drinks++; this.lastDrinkT = this.t; if (f) f.drank = true; this.hud.toast('A good drink', 1400); }
      else { rec.stats.feeds++; this.addXP('foraging'); if (f) { f.fed++; f.feeds++; f.feedSpots.add(n.id); if (n.kind === 'blossom') f.blossomTrees.add(n.tree); if (this.story.step?.id === 'feed' && this.storyDef?.id === 'c5') { f.carrying = true; this.hud.toast('Food for the chicks: take it back to the hollow', 2600); } }
        if (!junk) this.hud.toast(FOOD[n.kind].label, 1400); if (n.kind === 'lawn') { this.unlock(k === 'duck' ? 'dk_land' : 'sc_diet'); this.unlock('habitat_lawn'); } if (n.kind === 'gumnut') this.unlock('sc_diet'); if (n.kind === 'weed') { this.unlock('dk_dabble'); this.discovery.observe('dabble'); }
        // The young animal's bite cannot complete its parent's pollen route.
        if (n.kind === 'blossom' && !pupil) { if (f) f.fedBlossom++;
          if (this.lastBlossomTree !== null && this.lastBlossomTree !== n.tree) { rec.stats.pollinated++; if (f) f.pollinated++; this.discovery.observe('pollinate'); if(!this.dusk) this.hud.toast('Pollinated! You carried pollen from one gum to another.', 3000); this.unlock('ff_pollinate'); }
          this.lastBlossomTree = n.tree; if (this.story) this.story.lastBlossomTree = n.tree; } }
      if(soloMeal)pupil.fed(n);
      const learned=supported(k) && forage(this,n,pupil?'solo':'meals',null,!disturbance(this,n));
      this.neighbours?.fed(n);
      this.encounters?.fed(n);
      const returned=this.pair.company?.trip?.fed(n);
      if(soloMeal || (learned && !returned)) this.persist();
    }
    if (a.state === 'fly' && this._flyT != null && this.t - this._flyT > 6) T[k + ':fly'] = true;
  }
  // a short title card for time skips inside a chapter
  timeCard(text, ms = 1800) { const el = $('fade'); $('fadeTxt').textContent = text; el.classList.add('on'); clearTimeout(this._tc); this._tc = setTimeout(() => { if (!this.blackout) el.classList.remove('on'); }, ms); }
  // non-graphic failure: the animal is exhausted and wakes later somewhere safe
  exhausted() {
    if (this.blackout) return; const a = this.animal, rec = speciesRecord(this.save, a.species.id);
    if (this.mode === 'survival') return this.survivalEnd();
    if (this.run) { this.run.finish(null, 'Out of energy'); return this.runEnd(); }
    this.encounters?.leave();
    this.blackout = true; rec.stats.closeCalls++; if (this.story) this.story.flags.closeCalls++;
    $('fadeTxt').textContent = 'Exhausted… you rest until you feel better.'; $('fade').classList.add('on');
    setTimeout(() => {
      if (['flyingfox', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra'].includes(a.species.id)) { this.dropCatch(); this.placeAtStart(a); } else { const r = this.flock.roostPos(); this.placeAtStart(a, r ? { x: r.x, z: r.z, h: 14 } : null); }
      this.needs.reset(45); this.needs.v.health = 60; a.energy = 70; this.clock.h = (this.clock.h + 1) % 24; this.applyLighting();
      $('fade').classList.remove('on'); this.blackout = false; this.hud.toast('You wake in a safe place. Eat, drink and rest.', 3500);
    }, 2200);
  }
  storyEnd(ok) {
    if (this.story && !this.feather && !this.story.practice && ['life','story'].includes(this.mode) && supported(this.animal.species.id)) {
      delete wildRecord(this)[this.mode];
    }
    if (ok && this.animal.species.id === 'possum') { this.unlock('pm_joey'); this.unlock('pm_city'); }
    if (ok && this.animal.species.id === 'waterdragon') this.unlock('dr_winter');
    if (ok && this.animal.species.id === 'kookaburra') { this.unlock('kb_season'); this.unlock('kb_chicks'); }
    if (this.mode === 'life') return this.lifeEnd(ok);
    const st = this.story; if (!st) return; this.story = null; const a = this.animal, rec = speciesRecord(this.save, a.species.id), mins = +((this.t - this.storyT0) / 60).toFixed(1), f = st.flags;
    const R = rec.story[st.def.id] ||= { done: false, best: null, runs: 0 }; R.runs++;
    if (ok) { R.done = true; R.wins = (R.wins || 0) + 1; if (!R.best || mins < R.best) R.best = mins; }
    if(this.feather){
      const f=this.feather;
      const ending=f.shared?'Pip offers you the gumnut.':'Pip taps the twig twice. You tilt your head.';
      const detail=(f.high?'Over the canopy':'Along the river')+' · '+(f.far?'Far shelter':'Near shelter')+' · '+(f.looked?'Feather found':'Recognised by sight');
      $('sumBody').innerHTML='<small>The Lost Feather</small><h2>This time, Pip followed you home.</h2><p>'+ending+'</p><p>'+detail+'</p><p>'+mins+' min · Back with the flock</p>';
      $('summary').classList.add('on');
      $('sumAgain').textContent='Play again';
      $('sumAgain').onclick=()=>this.setMode('story',{adventure:'lostFeather',restart:true});
      f.finish(); this.objTarget=null;this.persist();
      return;
    }
    if (this.dusk) {
      this.tourVoice?.arrival();
      const km = ((a.dist - this.dusk.startDistance) / 1000).toFixed(2);
      this.dusk=null; this.objTarget=null;
      const path=this.night.kin.wide?'You flew wide of the colony.':'You followed the colony around the bend.';
      const greeting=this.night.kin.returned?'Among a hundred voices, you knew hers.':'She opens one wing. You know that greeting.';
      $('sumBody').innerHTML='<small>A Night to Remember · River of Blossom</small><h2>Back among the colony</h2><p>'+greeting+'</p><p>'+path+' Pollen from your first gum brushed onto a flower at the next.</p><p>'+km+' km · '+mins+' min · '+f.blossomTrees.size+' flowering trees</p>';
      $('summary').classList.add('on'); this.persist(); $('sumAgain').textContent='Fly again';
      $('sumAgain').onclick=()=>this.setMode('river');
      this.night.finish();
      return;
    }
    $('sumBody').innerHTML = ok
      ? `<h2>${st.def.title}: complete</h2><p>${a.species.id === 'flyingfox' ? 'You made it home before sunrise.' : a.species.id === 'duck' ? 'Your ducklings are tucked in at a quiet bank.' : a.species.id === 'waterdragon' ? 'Settled over the water as the light goes, warm from a day in the sun.' : a.species.id === 'kookaburra' ? `Your family’s chicks are fed and the territory is held${f.count?.miss ? `, after ${f.count.miss} missed pounce${f.count.miss > 1 ? 's' : ''}` : ', without a single missed pounce'}.` : a.species.id === 'possum' ? `Curled up safe in a hollow as the sky lightens${f.disputes ? `, after ${f.disputes} run-in${f.disputes > 1 ? 's' : ''} with the neighbours` : ', without a single dispute'}.` : a.species.id === 'ibis' ? `Two sticks in the colony’s nests, and ${f.shooed ? `only ${f.shooed} shoo${f.shooed > 1 ? 's' : ''}` : 'not a single shoo'}.` : 'You’re roosting with your flock as the light goes.'} ${mins} minutes${R.best === mins ? ' (best yet)' : ''}.</p><p>${f.feeds} feeds${f.pollinated ? ` · ${f.pollinated} tree${f.pollinated > 1 ? 's' : ''} pollinated` : ''}${f.closeCalls ? ` · ${f.closeCalls} close call${f.closeCalls > 1 ? 's' : ''}` : ''}</p><p class="small">${a.species.id === 'flyingfox' ? 'Real grey-headed flying-foxes leave their camps at dusk and return before dawn. They pollinate eucalypts and spread seeds as they feed.' : a.species.id === 'duck' ? 'Pacific black ducks dabble for water plants and seeds, spring straight up off the water, and raise large broods because so many ducklings are lost.' : a.species.id === 'kookaburra' ? 'Laughing kookaburras hunt by waiting on a perch and dropping on to prey, live in family groups with helpers, and laugh together to hold their territory all year.' : 'Sulphur-crested cockatoos forage in groups, often with a lookout in a tree, and roost together in tall trees.'} Food and flowering trees change each time you play.</p>`
      : `<h2>Dawn caught you out</h2><p>Flying-foxes need to be back in their camp before daylight. Try again: food is in different places each time.</p>`;
    $('summary').classList.add('on'); this.persist(); $('sumAgain').textContent = 'Play again';
    $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode('story'); };
  }
  lifeEnd(ok) {
    const st = this.story; if (!st) return; this.story = null; const a = this.animal, sp = a.species.id, rec = this.rec(), life = rec.life, def = st.def, L = LIFE[sp];
    const mins = +((this.t - this.storyT0) / 60).toFixed(1);
    if (st.practice) {
      $('sumBody').innerHTML='<h2>'+def.title+' · Practice</h2><p>'+(ok?'Chapter complete.':'Time to rest.')+' Your current generation and checkpoint are unchanged.</p>';
      $('sumAgain').textContent='Return to your life'; $('sumAgain').onclick=()=>this.setMode('life');
      $('summary').classList.add('on'); this.persist(); return;
    }
    if (!ok) { this.persist(); $('sumBody').innerHTML = `<h2>Dawn caught you out</h2><p>${def.title}: flying-foxes must be back in the camp before daylight. Try the chapter again; food will be in different places.</p>`;
      $('summary').classList.add('on'); $('sumAgain').textContent = 'Try again'; $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode('life'); }; return; }
    if (!life.done.includes(def.id)) life.done.push(def.id);
    if (def.id === 'f1') this.unlock('ff_young'); if (def.id === 'f2') this.unlock('ff_status');
    const memory=chapterMemory(this,st);
    const last = def.end === 'lineage'; let html = `<h2>${def.title}: complete</h2><p>${mins} minutes · generation ${life.gen}</p>`;
    if (last) {
      const generation=life.ready=life.gen;
      html += `<p>Your ${L.young} has made its own way into the world. You can carry on as your ${L.young}, starting a new life as generation ${life.gen + 1}. Skills you have practised stay with your line.</p>`;
      $('sumAgain').textContent = 'Continue as your '+L.young; $('sumAgain').onclick = () => this.nextGeneration(sp,generation);
    } else {
      life.chapter = Math.min(L.chapters.length - 1, life.chapter + 1); const next = L.chapters[life.chapter];
      html += `<p>You are now: <b>${L.stages[next.stage]}</b>. Next chapter: ${next.title}.</p>`;
      $('sumAgain').textContent = 'Next chapter'; $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode('life'); };
    }
    if (memory) html+='<p>'+memory+'</p>';
    $('sumBody').innerHTML = html; $('summary').classList.add('on'); this.persist();
  }
  nextGeneration(sp,generation) {
    if (sp!==this.animal.species.id) return;
    const life=this.rec().life, last=LIFE[sp].chapters[LIFE[sp].chapters.length-1];
    if (life.gen!==generation || life.ready!==generation || !life.done.includes(last.id)) return;
    this.growth?.clear();
    carryFamily(this);
    delete life.ready; delete wildRecord(this).life;
    life.gen++; life.chapter=0; life.lines=(life.lines||0)+1;
    this.setMode('life',{restart:true});
  }
  survivalEnd() {
    const a = this.animal, rec = speciesRecord(this.save, a.species.id), lvl = this.save.settings.intensity, hrs = (this.clock.day - 1) * 24 + this.clock.h - this.survStart.h;
    rec.records.survival ||= {}; const prevBest = rec.records.survival[lvl]; const txt = this.survivedText();
    const prevH = prevBest ? parseFloat(prevBest) : 0; if (!prevBest || hrs > (rec.records.survivalH?.[lvl] || 0)) { rec.records.survival[lvl] = txt; (rec.records.survivalH ||= {})[lvl] = +hrs.toFixed(1); }
    this.clock.scale = 0; this.needs.set('off'); this.blackout = false;
    $('sumBody').innerHTML = `<h2>Exhausted after ${txt}</h2><p>Survival (${INTENSITY[lvl].label}). ${rec.stats.feeds} feeds recorded for this animal in total.</p><p>Best at this level: ${rec.records.survival[lvl]}.</p><p class="small">Nothing bad happens to your animal: it rests and recovers. Start a new run to try again.</p>`;
    $('summary').classList.add('on'); this.persist(); $('sumAgain').textContent = 'New run';
    $('sumAgain').onclick = () => { $('summary').classList.remove('on'); this.setMode('survival'); };
  }
  labDone() {
    const r = this.lab.result, rec = speciesRecord(this.save, this.animal.species.id), best = rec.records.lab;
    if (!best || r.time < best.time) rec.records.lab = r;
    $('labEndBody').innerHTML = `<h2>${r.medal ? r.medal + ' · ' : ''}${r.time} s</h2><p>${r.hits} of ${r.of} rings${r.hits < r.of ? ` (+10 s for each missed ring)` : ''}. Flight time ${r.raw} s.</p><p>${!best || r.time < best.time ? 'New personal best for this animal.' : `Best: ${best.time} s ${best.medal || ''}`}</p>`;
    $('labEnd').classList.add('on'); this.persist();
    $('labAgain').onclick = () => { $('labEnd').classList.remove('on'); this.lab.start(this.animal); };
    $('labFree').onclick = () => { $('labEnd').classList.remove('on'); this.setMode('free'); };
  }
  // Free Roam autopilot (Phase 10): steering or flapping yourself takes the controls back
  autoDrive(I, dt) {
    const A = this.autopilot;
    if (!A?.on || this.blackout) return;
    if (this.tour?.film) {
      // Ignore held flight keys and stick drift, even on the opening perch.
      I.x = I.y = 0;
      I.analog = I.flap = I.sprint = I.ascend = I.descend = false;
    } else if (Math.abs(I.x) > 0.3 || Math.abs(I.y) > 0.3 || I.flap) return this.setAutopilot(false);
    if (this.tour?.opening > 0) { this.tour.opening -= dt; return; }
    A.drive(I, dt);
  }
  setAutopilot(on) {
    const A = this.autopilot, T = this.save.tutorials;
    if(on)this.park?.capture();
    if (on && !A.start()) { this.hud.toast('The autopilot works in Free Roam, Sandbox and Discovery', 2200); return; }
    if (on) {this.encounters?.reset();this.growth?.clear();this.neighbours?.clear();}
    if (on && this.pair?.company) this.pair.clear();
    if (!on && !A.on) return; if (!on) A.stop(); document.body.classList.toggle('freeauto', A.on);
    this.park?.reset();this.instincts?.reset();this.sky?.reset();
    if (this.tour) return this.tour.pilot(A.on);
    if (on && !T.autopilot) { T.autopilot = true; this.hud.toast('Autopilot: your animal goes about its life on its own. Steer or press any action to take over.', 5200); }
    else this.hud.toast(on ? 'Autopilot on' : 'You have the controls', 1400);
  }
  // Scenic Journey: steering or flapping yourself takes the controls back from the autopilot
  journeyDrive(I) { const J = this.journey; if (!J) return; if (J.auto && (Math.abs(I.x) > 0.3 || Math.abs(I.y) > 0.3 || I.flap)) this.setAuto(false); J.pilot(I); }
  step(n = 30, dt = 1 / 30) { for (let i = 0; i < n; i++) { this.t += dt; const I = this.input.read(); this.journeyDrive(I); this.autoDrive(I, dt); this.simulate(dt, I); this.dusk?.glance(dt,I); this.rig.update(dt, this.animal, I); this.input.consume(); } }

  /* ------------------------------------------------ benchmark: autopilot both animals round the Flight Lab course */
  startBench() {
    this.bench = { list: ['cockatoo', 'flyingfox'], i: 0, t: 0, dts: [], per: {} }; this.save.settings.time = 'auto';
    this.setSpecies('cockatoo', { quiet: true }); this.setMode('lab'); this.rig.set('third'); this.hud.toast('Benchmark: about 70 s, please don’t touch the screen', 4000);
  }
  benchStep(dt, I) {
    const B = this.bench, a = this.animal; B.t += dt; if (B.t > 1) B.dts.push(this.rawDt || dt);
    if (a.state === 'perch' || a.state === 'hang') a.act('takeoff');
    const r = this.lab.nextRing(), tg = r ? r.c : (this.lab.goal() ? new THREE.Vector3(this.lab.goal().x, this.lab.goal().y + 14, this.lab.goal().z) : a.pos);
    const want = Math.atan2(-(tg.x - a.pos.x), -(tg.z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
    I.x = Math.max(-1, Math.min(1, -d * 1.6)); I.y = Math.max(-1, Math.min(1, (tg.y - a.pos.y) * 0.2)); I.flap = a.pos.y < tg.y + 1 || a.speed < a.species.flight.cruise * 0.7;
    if (!r && this.lab.goal() && a.state === 'fly' && Math.hypot(tg.x - a.pos.x, tg.z - a.pos.z) < 30) { const s = this.env.branches.nearest(a.pos, a.yaw, 40, a.contact, 0.02); if (s && s.tree === this.lab.goalTree) a.act('perchAt', { site: s }); }
    if (this.lab.result || B.t > 35) {
      B.per[a.species.id] = { ...frameSummary(B.dts), lab: this.lab.result?.time ?? null };
      B.i++; B.t = 0; B.dts = [];
      if (B.i < B.list.length) { this.setSpecies(B.list[B.i], { quiet: true }); this.lab.start(this.animal); }
      else { this.bench = null; this.setMode('free'); this.benchReport(B.per); }
    }
  }
  benchReport(per) {
    const info = this.renderer.info.render, res = { game: 'through-wild-eyes-visual-overhaul', build: UI.build, preset: this.presetName, pixelRatio: +this.pr.toFixed(2), screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
      ua: navigator.userAgent, cores: navigator.hardwareConcurrency || null, memoryGB: navigator.deviceMemory || null, drawCalls: info.calls, triangles: info.triangles, loadSeconds: +((UI.tReady || 0) / 1000).toFixed(1), species: per, when: new Date().toISOString() };
    try { localStorage.setItem('twe-visual-overhaul-bench', JSON.stringify(res)); } catch { }
    window.__benchResult = res;
    $('labEndBody').innerHTML = `<h2>Benchmark</h2><p>Cockatoo median ${per.cockatoo?.medianFps} fps (1% low ${per.cockatoo?.fps1Low}) · Flying-fox median ${per.flyingfox?.medianFps} fps (1% low ${per.flyingfox?.fps1Low}) · ${this.presetName}, pixel ratio ${res.pixelRatio}</p><pre style="white-space:pre-wrap;font-size:11px;max-height:40vh;overflow:auto">${JSON.stringify(res, null, 1)}</pre><button class="btn" id="benchCopy">Copy results</button>`;
    $('benchCopy').onclick = () => navigator.clipboard?.writeText(JSON.stringify(res)).then(() => this.hud.toast('Copied'));
    $('labEnd').classList.add('on'); $('labAgain').onclick = () => location.reload(); $('labFree').onclick = () => $('labEnd').classList.remove('on');
  }

  /* ------------------------------------------------ saving */
  storeAnimal() { const a = this.animal; if (!a || this.growth?.piloting) return; const r = speciesRecord(this.save, a.species.id);
    const st = a.state === 'approach' || a.state === 'fly' || a.state === 'climb' ? null : a.state;
    if (st) { r.pos = [+a.pos.x.toFixed(3), +a.pos.y.toFixed(3), +a.pos.z.toFixed(3)]; r.yaw = +a.yaw.toFixed(3); r.state = st; } }
  persist() {
    if (this.reloading) return;
    this.park?.capture();
    if(this.feather)this.feather.save();else capture(this);
    this.storeAnimal();
    const ok=writeSave(this.save);
    if (!ok && !this.storageWarning) this.hud?.toast('Could not save. Your previous save is safe. Export progress from the menu.',6000);
    this.storageWarning=!ok; return ok;
  }
  exportSave() { this.persist(); exportSave(this.save); }
  importSave(f) { if (!f) return; importSave(f).then(() => { this.reloading = true; location.reload(); }).catch(e => this.hud.toast('Could not import: ' + e.message, 3500)); }
  resetSave() { this.reloading = true; resetSave(); this.save = loadSave(); writeSave(this.save); location.reload(); }
}

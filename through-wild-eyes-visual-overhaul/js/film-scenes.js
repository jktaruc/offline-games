// Film inserts use the same lit park, painted rigs and water as the wider
// shots. The pilot keeps travelling, untouched by edits to the film clock.
import { Vector3, Quaternion } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makeFilmBirds } from './film-birds.js?v=4830a810e6';
import { makeFilmBats } from './film-bats.js?v=4830a810e6';
import { makeFilmRiver, skimContactTime } from './film-river.js?v=4830a810e6';
import { makeFilmPark } from './film-park.js?v=4830a810e6';

export const chapterSeconds = 30;

// In and out points, in seconds from the start of each film. Intervals are
// half-open, so replay, voice, captions and the camera cut on the same frame.
export const scenes = {
  cockatoo: [
    [30, 56, 'display', makeFilmBirds, 'A pair on a bough'],
    [60, 90, 'graze', makeFilmBirds],
    [90, 100, 'drink', makeFilmBirds],
    [100, 120, 'fountain', makeFilmPark],
    [120, 150, 'gumnut', makeFilmBirds],
    [160, 180, 'twig', makeFilmBirds],
    [180, 210, 'preen', makeFilmBirds],
    [210, 240, 'lookout', makeFilmBirds],
    [240, 270, 'bin', makeFilmPark],
    [270, 310, 'nest', makeFilmPark],
  ],
  flyingfox: [
    [90, 114, 'blossom', makeFilmBats],
    [120, 140, 'skim', makeFilmRiver],
    [140, 150, 'lick', makeFilmBats],
    [150, 170, 'guard', makeFilmBats],
    [210, 233, 'fig', makeFilmBats],
    [270, 300, 'pup', makeFilmBats, 'Mother and pup'],
    [300, 330, 'reunion', makeFilmBats, 'Back in the camp'],
  ],
};

export function sceneAt(species, time) {
  return scenes[species]?.find(([start, end]) => time >= start && time < end);
}

// The film's close camera is a temporary render override. Never write to
// the real animal, recorded camera track, feeding patches or family data.
export class FilmScenes {
  constructor(tour) {
    this.tour = tour;
    this.sets = new Map();
    this.focus = new Vector3();
    this.eye = new Vector3();
    this.position = new Vector3();
    this.rotation = new Quaternion();
    this.actors = [tour.track.model, ...tour.track.others];
    this.hidden = [];
  }

  begin() {
    this.kind = '';
    const tour = this.tour, g = tour.g;
    if (!g.autopilot.on || g.photo || tour.ended || g.rig.mode !== 'cinematic') return;
    const time = tour.replay?.frameTime ?? tour.time;
    const scene = sceneAt(tour.species, time);
    if (!scene) return;
    const [start, , kind, make] = scene;
    if (!this.sets.has(make)) this.sets.set(make, make(g));
    const stage = this.sets.get(make);
    const { root } = stage, cam = g.camera;
    const { H, waterLevel } = g.env;
    if (kind === 'drink') root.position.set(355,waterLevel,140);
    else if (kind === 'lick') root.position.set(355,waterLevel+5,140);
    // A gap in the camp with over 14 m of clearance. The Low canopy
    // extends into the centre of camp farther than the High foliage.
    else if (kind === 'pup' || kind === 'reunion') root.position.set(366,H(366,-481)+10,-481);
    else if (kind === 'graze') root.position.set(330,H(330,246)+.004,246);
    else if (kind === 'lookout') root.position.set(334,H(334,242)+.004,242);
    else if (kind === 'bin' || kind === 'fountain') root.position.set(338,H(338,226),226);
    else if (kind !== 'skim') root.position.set(387,H(387,240)+(tour.night?8:9),240);
    const seconds = time - start;
    stage.pose(kind,seconds,cam.aspect,this.eye,this.focus);
    root.localToWorld(this.eye);
    root.localToWorld(this.focus);
    this.stage = stage;
    this.kind = kind;
    g.scene.add(root);
    for (const rig of this.actors) {
      if (rig.root.visible) {
        this.hidden.push(rig.root);
        rig.root.visible = false;
      }
    }
    this.position.copy(cam.position);
    this.rotation.copy(cam.quaternion);
    this.fov = cam.fov;
    cam.fov = 45;
    cam.position.copy(this.eye);
    cam.lookAt(this.focus);
    cam.updateProjectionMatrix();
    this.sound(time,kind,seconds);
    return this;
  }

  sound(time, kind, seconds) {
    // Play each sound once as the playhead crosses the action. A pause,
    // silent jump or change of frame rate must not retrigger an effect.
    const last = this.lastTime ?? -1;
    this.lastTime = time;
    if (time <= last || time - last > .5 || this.tour.hold || this.tour.g.paused) return;
    const crosses = mark => seconds >= mark && seconds - (time - last) < mark;
    this.tour.g.natureSound?.action(kind,seconds,time-last);
    const voice = this.tour.g.voices;
    if (kind === 'skim' && crosses(skimContactTime)) voice.splash();
    if (kind === 'guard' && (crosses(10.4) || crosses(15.1))) voice.chatter(.15,.52);
    if (kind === 'reunion' && crosses(1.6)) voice.chatter(-.1,.4);
    if (kind === 'lookout' && crosses(24)) voice.screech(.2,.46);
  }

  end() {
    const cam = this.tour.g.camera;
    this.stage.root.removeFromParent();
    this.stage = null;
    for (const root of this.hidden) root.visible = true;
    this.hidden.length = 0;
    cam.position.copy(this.position);
    cam.quaternion.copy(this.rotation);
    cam.fov = this.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  dispose() {
    for (const stage of this.sets.values()) stage.dispose();
    this.sets.clear();
  }
}

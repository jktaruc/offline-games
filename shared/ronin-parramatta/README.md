# Parramatta for Three.js games

Use the same terrain, river, park, trees, bridges, streets, buildings and collision shapes as the Powerhouse edition of Through Wild Eyes. The module loads a scene on your canvas. Your game owns the camera, player, controls, animation loop, saves, audio and offline worker. The world runs in a browser with WebGL 2.

## Try the standalone map

From the repository root, run the following commands with Python 3.9 or later. If you already have the exported kit, run only the server command from the extracted folder and omit `--directory parramatta-kit`.

```sh
python3 tools/parramatta/export.py --out parramatta-kit
python3 -m http.server 8000 --directory parramatta-kit
```

Open [localhost on port 8000](http://localhost:8000/). Pick a landmark and a time of day. The example renders on demand. To use it elsewhere, keep the exported `shared/ronin-parramatta/` and `parramatta-park-v3/` folders together under one public directory. Keep the credits with your game. No npm install, wildlife game or remote map service is required.

## Start a game scene

For a game at `my-game/index.html` next to `shared/`, give the canvas an explicit CSS size and load this as a module. Use the exported Three.js instance for your actors. The module resolves park assets relative to its own URL so it works under a Pages subdirectory.

```js
import {loadParramatta, THREE} from '../shared/ronin-parramatta/index.js';

const canvas = document.querySelector('canvas');
const map = await loadParramatta({canvas, preset: 'low', time: 'morning'});
const pitch = map.landmarks.find(p => p.id === 'stadium');
const focus = new THREE.Vector3(pitch.x, map.heightAt(pitch.x, pitch.z), pitch.z);
map.camera.position.set(349, 159, 109);
map.camera.lookAt(focus);
const resize = () => map.resize();
window.addEventListener('resize', resize);
let last = performance.now();
map.renderer.setAnimationLoop(now => {
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  // Move your actors and camera before updating the scene.
  map.update(dt, focus);
  map.render(dt);
});
function closeLevel() {
  map.renderer.setAnimationLoop(null);
  window.removeEventListener('resize', resize);
  // Remove or retain your own actors and release any resources you own.
  map.dispose();
}
```

## Map queries

One unit equals one metre. East is +X, up is +Y and south is +Z. `project(lat, lon)` returns local `{x,z}`. `unproject(x,z)` gives `{lat,lon}`. Both use the same local projection as the park.

| API | Use |
| --- | --- |
| `map.landmarks` | Park landmarks plus `powerhouse`, `stadium`, `cathedral` and `square`. Centres mark features and may be inside buildings. |
| `map.heightAt(x,z)` | Terrain in metres, including the stadium and square. |
| `map.roofAt(x,z,y)`, `map.floorAt(x,z,y)` | Roof or highest of terrain and roof. Pass the actor altitude to stay below open decks. No roof returns negative infinity. |
| `map.overWater(x,z)`, `map.waterLevel` | Water polygon and surface elevation. Compare ground and deck heights before treating a location as swimmable. |
| `map.solids.crosses(from,to,radius,head)` | Sweep between two `{x,y,z}` positions. Pass body radius and height above the anchor. The host decides whether to stop, slide or deflect. Trees, fixtures, bridge decks and buildings use simplified geometry. Test terrain, moving actors and boundaries separately. |
| `map.clearance(x,z)`, `map.constrainNorth(position)` | Negative clearance means past Victoria Road. The second function adjusts X or Z in place and returns whether it moved the point. The park west of the junction stays open. Set your own remaining play limits. |
| `map.setTime(value)` | Accepts a Date or `morning`, `midday`, `golden`, `dusk`, `night`, `live`. Update on time changes since this rebuilds lighting reflections. |
| `map.resize(width,height)` | CSS pixels, defaulting to the canvas display size. |
| `map.world`, `map.branches` | Access the underlying park and branch index for custom simulations. |
| `northData`, `riverfrontData`, `drawDistrict`, `victoriaZ` | Named exports for custom maps and navigation overlays. |

The loader accepts `low` (default), `medium`, `high` and `ultra`. Supply optional `ui.status(message)`, `ui.progress(fraction,path)`, `onContextLost` and `onContextRestored` callbacks. Use a dedicated canvas per scene. The loader leaves context recovery to the host. Advanced hosts can supply their own `wind` and `contact(world)` uniforms, pass `time: null` to defer lighting and drive the world manually. See the Powerhouse game adapter for that path.

## Offline use and source changes

The exported `precache.json` contains exact map request URLs for default options, relative to the export root. Resolve them against the URL of that file. Add the returned URLs and your own entry files to your game's service worker cache. Include the exported version in a game-specific cache name. If overriding `build`, match the manifest query to that value. The viewer does not register a worker.

Edit the district here and the park foundation in `parramatta-park-v3/`. The Powerhouse game keeps its story route, flying controls, branch loading and species vision in its own folder. Run `python3 tools/twe/build_visual_living.py --out NEW_FOLDER` after a map change to produce the versioned game and its offline dependencies. From the repository, run `node --test tests/ronin-parramatta/*.test.mjs` and point `RONIN_URL` at a served export for `node tests/ronin-parramatta/browser.cjs`.

## Credits and limits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Elevation and hydrography © State of NSW (Spatial Services), CC BY 4.0. Canopy density guidance comes from the Greater Sydney Urban Tree Canopy Cover 2022 dataset. Include the bundled Three.js licence and source credits. See `parramatta-park-v3/docs/GEOGRAPHIC_DATA_SOURCES.md` and `ASSET_MANIFEST.md`. Buildings, vegetation, planting, parts of the riverbank and heights beyond the surveyed terrain are approximations. The district covers the modelled park and river corridor, with a northern limit at Victoria Road.

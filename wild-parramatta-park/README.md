# Wild — Parramatta Park

The first playable animal is a sulphur-crested cockatoo. This preview reuses the [Parramatta Park 2.0 vertical slice](../parramatta-park-v2/) and has its own URL, flight controller and offline cache. The explorer and passport storage stay separate.

## Playing

**Park Trail** starts in a tree near George Street. Fly above the drive, glide over the lawn, perch by Old Government House, cross the roof and perch beside the Parramatta River. Follow the gold compass arrow. The distance shows metres to the target centre. On a perch objective the Perch button turns gold when the correct branch is in reach. The step counts on touchdown. Pause to see your checklist, restart or leave the trail.

There is no deadline. The finish screen shows time in the flight simulation from first takeoff, excluding pauses. The personal best stays on this browser under `wild-park-trail-best-v1` if local storage is available. Fly again or continue exploring from the river.

**Free Roam** starts facing Old Government House with no objectives or clock. Pause to jump between the house, river and gatehouse or start a fresh trail. Switching from the trail to Free Roam keeps your current position and clears trail progress.

## Controls

* Tap **Take off** or hold it to climb. Release to glide.
* Steer with the left stick. Pull up to trade speed for height or push down to dive. Drag the scenery to look around. Use the camera button to switch between first and third person.
* Tap **Land** for an assisted approach to dry ground. Tap **Perch** or the gold marker to settle on an available branch within 48 m. Flap to abort an approach. A dim perch button means there is no branch in range.
* The audio toggle controls synthesised wind, wing beats and the checkpoint chime.
* On a keyboard use WASD or arrows, Space to flap, C to switch camera, L to land, P to perch and Escape to pause.

The simulation uses arcade flight and clearance assistance around the buildings and bridge. It turns back near the boundaries of the pilot. Vegetation, collision envelopes and the 24 added perches are approximations. The art on the title screen is an original AI-generated illustration. The bird in the park is a separate animated 3D model.

## Local checks

Serve the repository root on localhost port 3000. Open `/wild-parramatta-park/`. This game requires WebGL 2. For offline use, allow the route-scoped service worker to finish caching the local files first. Change the cache name in sw.js for revisions to game or shared park assets.

With Python Playwright and the two browser engines installed, run from the repository root

```sh
python wild-parramatta-park/tests/play.py chromium
python wild-parramatta-park/tests/play.py webkit
python wild-parramatta-park/tests/mechanics.py
```

The first two checks render in emulated touch viewports at reduced pixel density. The deterministic Chromium test drives the game with a second simultaneous finger and keyboard events, skips GPU draws, and checks the 24 branch contacts, terrain, roof approaches and flight limits. It also steers through all five objectives twice, checks that flapping fails the glide objective, verifies best time storage and tests restarting and switching modes. Physical iPhone performance is unmeasured.

## Credits

See the [geographic register](../docs/GEOGRAPHIC_DATA_SOURCES.md) and [asset manifest](../docs/ASSET_MANIFEST.md) for source licences, transformations and uncertainties. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Adapted [5 m LiDAR-derived DEM](https://doi.org/10.26186/89644) © Commonwealth of Australia (Geoscience Australia) 2015, 2025, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Additional terrain via Mapzen Terrain Tiles, Geoscience Australia 2017 and USGS. Poly Haven CC0 materials. Three.js r128 with MIT notice in the shared library. Barlow Condensed ExtraBold by The Barlow Project Authors, [SIL Open Font License](OFL.txt).

# Wild — Parramatta Park

The first playable animal is a sulphur-crested cockatoo. This preview reuses the [Parramatta Park 2.0 vertical slice](../parramatta-park-v2/) and has its own URL, flight controller and offline cache. The explorer and passport storage stay separate.

## Playing

* Tap **Fly as a cockatoo** to begin on a branch facing Old Government House. Tap **Take off** or hold it to climb. Release to glide.
* Steer with the left stick. Pull up to trade speed for height or push down to dive. Drag the scenery to look around. Use the camera button to switch between first and third person.
* Tap **Land** for an assisted approach to dry ground. Tap **Perch** or the gold marker to settle on an available branch within 48 m. Flap to abort an approach. A dim perch button means there is no branch in range.
* Pause to change starting trees between the House, river and gatehouse. The audio toggle controls synthesised wind and wing beats.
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

The first two checks render in emulated touch viewports at reduced pixel density. The deterministic Chromium test drives the game with a second simultaneous finger and keyboard events, skips GPU draws, and checks the 24 branch contacts, terrain, roof approaches and flight limits. Physical iPhone performance is unmeasured.

## Credits

See the [geographic register](../docs/GEOGRAPHIC_DATA_SOURCES.md) and [asset manifest](../docs/ASSET_MANIFEST.md) for source licences, transformations and uncertainties. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Adapted [5 m LiDAR-derived DEM](https://doi.org/10.26186/89644) © Commonwealth of Australia (Geoscience Australia) 2015, 2025, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Additional terrain via Mapzen Terrain Tiles, Geoscience Australia 2017 and USGS. Poly Haven CC0 materials. Three.js r128 with MIT notice in the shared library. Barlow Condensed ExtraBold by The Barlow Project Authors, [SIL Open Font License](OFL.txt).

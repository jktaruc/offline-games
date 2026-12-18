# Through Wild Eyes

Ronin Lab's two-animal Free Roam movement preview runs inside the [Parramatta Park V2](../parramatta-park-v2/) corridor. Select a cockatoo to start by Old Government House in daylight, or choose the grey-headed flying fox for a dusk departure over the river. Both are available immediately. The real flying-fox camp is outside the flight area.

## First flight

* Drag the view to look around before departing. Hold **Take off** or **Drop** to climb. Let go to glide. The flying fox briefly drops as it spreads its wings.
* Steer with the stick. Drag up to climb and down to dive. The camera button switches between first and third person.
* A gold branch marker shows a reachable contact. Tap it or use **Perch** or **Hang** to approach a nearby branch. Flap to break away. **Land** chooses dry ground for the cockatoo. **Return** guides the flying fox to the nearest branch, including those beyond normal grip range.
* Pause for the branch map, light presets, starting trees and animal selection. Both species can take off from the same tree. Use the settings sliders icon on the title screen for Low startup, left-handed actions, steering sensitivity and reduced camera motion. Changing quality after loading requires a restart.
* On desktop use WASD or arrows, Space to flap, C for camera, L for land or return, P for branch and Escape for pause. Drag to look around.

The game uses local assets and WebGL 2. For offline play, finish a connected launch and let the game worker cache the park and its materials. The fallback links to the existing Explorer, which needs its own cache for offline use. Local key `through-wild-eyes.v1` stores preferences and the last animal. No migration or copying of Explorer, Wild or V3 data is needed. This phase has no persistent life state or survival cost.

## Benchmark

See the [game design and prototype audit](docs/GAME_DESIGN_DOCUMENT.md), [species](docs/SPECIES_DESIGN.md), [movement](docs/MOVEMENT_ARCHITECTURE.md), [future simulation](docs/WILDLIFE_SIMULATION.md), [assets and permissions](docs/ASSET_MANIFEST.md), [measurements](docs/MOBILE_PERFORMANCE_BUDGET.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md).

Serve the repository root on port 3000. Run with Python Playwright, Pillow and installed Chromium and WebKit browsers. CHROMIUM and WEBKIT can specify browser executables.

```sh
python through-wild-eyes/tests/mechanics.py
python through-wild-eyes/tests/play.py chromium
python through-wild-eyes/tests/play.py webkit
python through-wild-eyes/tests/visual.py
python through-wild-eyes/tests/cold.py
```

The mechanics harness intercepts the flight script in its own page and drives real inputs against deterministic simulation time with GPU submission disabled. The Playwright sessions use unmodified WebGL. The visual test renders controlled poses from the real rigs and compares both the full image and animal region to fixed Chromium references. To deliberately refresh references and the silent review clip, run visual.py with `--update --movie` and FFmpeg with libx264. This clip uses a fixed simulation step and omits the DOM controls. It cannot demonstrate live device FPS. Review outputs before updating baselines.

[Visual review](docs/benchmark/) · [Motion clip](docs/benchmark/flight.mp4)

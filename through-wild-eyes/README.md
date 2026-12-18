# Through Wild Eyes

Ronin Lab’s two-animal preview offers **Living World** and **Free Roam**. Choose a mode, then tap either animal. The setting is a real landscape. Let the scenery give it away.

## Living World

* Start with the gold **Crack seeds** or **Sip nectar** prompt. Finish eating before taking off. The cockatoo can also eat berries. The flying fox can find figs and carry pollen between different flowering trees.
* Tap the apple, droplet or lightning icon to find food, water or a resting branch. Tap the prompt while resting to face it. Take off and follow the arrow. Tap the gold prompt in range to approach. The bird drinks on the bank. The flying fox skims the river.
* Rest on a branch to recover. Sleep through inactive hours to wake at dawn or dusk. Pause to review your discoveries or check the branch map. Both animals share a clock. Each keeps its own needs and last safe branch. Time stops while away.
* Choose **Free Roam** for unlimited flight, manual lighting and starting trees. Change modes from **Pause → Animal & mode**.

## First flight

* Drag the view to look around before departing. Hold **Take off** or **Drop** to climb. Let go to glide. The flying fox briefly drops as it spreads its wings.
* Steer with the stick. Drag up to climb and down to dive. The camera button switches between first and third person.
* A gold branch marker shows a reachable contact. Tap it or use **Perch** or **Hang** to approach a nearby branch. Flap to break away. **Land** chooses dry ground for the cockatoo. **Return** guides the flying fox to the nearest branch, including those beyond normal grip range.
* Both species can take off from the same tree. Use the settings sliders icon on the title screen for Low startup, left-handed actions, steering sensitivity and reduced camera motion. Changing quality after loading requires a restart.
* On desktop use WASD or arrows, Space to flap, C for camera, L for land or return, P for branch and Escape for pause. Drag to look around. Use 1–3 to select food, water or rest, E to interact and R to rest.

The game uses local assets and WebGL 2. For offline play, finish a connected launch and let the game worker cache the park and its materials. The fallback links to the existing Explorer, which needs its own cache for offline use. Local key `through-wild-eyes.v2` stores preferences and Living World progress. The game reads existing v1 preferences and preserves the original data. Explorer and both prototype saves remain separate.

## Benchmark

See the [game design and prototype audit](docs/GAME_DESIGN_DOCUMENT.md), [species](docs/SPECIES_DESIGN.md), [movement](docs/MOVEMENT_ARCHITECTURE.md), [shared simulation](docs/WILDLIFE_SIMULATION.md), [assets and permissions](docs/ASSET_MANIFEST.md), [measurements](docs/MOBILE_PERFORMANCE_BUDGET.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md).

Serve the repository root on port 3000. Run with Python Playwright, Pillow and installed Chromium and WebKit browsers. CHROMIUM and WEBKIT can specify browser executables.

```sh
node through-wild-eyes/tests/simulation.test.js
python through-wild-eyes/tests/living.py chromium
python through-wild-eyes/tests/living.py webkit
python through-wild-eyes/tests/mechanics.py
python through-wild-eyes/tests/play.py chromium
python through-wild-eyes/tests/play.py webkit
python through-wild-eyes/tests/visual.py
python through-wild-eyes/tests/cold.py
```

The mechanics and Living World harnesses intercept the flight script in their own pages and drive real inputs against deterministic simulation time with GPU submission disabled. The play and cold sessions use unmodified WebGL. The visual test renders controlled poses from the real rigs and compares both the full image and animal region to fixed Chromium references. To deliberately refresh references and the silent review clip, run visual.py with `--update --movie` and FFmpeg with libx264. This clip uses a fixed simulation step and omits the DOM controls. It cannot demonstrate live device FPS. Review outputs before updating baselines.

[Visual review](docs/benchmark/) · [Motion clip](docs/benchmark/flight.mp4)

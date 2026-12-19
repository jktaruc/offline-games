# Through Wild Eyes

Choose one of five modes, then tap **Pip** (the sulphur-crested cockatoo) or **Flying Fox**. The setting is a real landscape. Let the scenery give it away.

[Watch Pip take flight](docs/benchmark/pip.mp4) · [See Pip perched](docs/benchmark/cockatoo-portrait.jpg) · [Compare adults, young and flock birds](docs/benchmark/models.jpg)

For a quiet introduction, tap **Free Roam** and **Pip**. Drag around him while perched. Hold **Take off** to climb, release to glide and tap **Perch** to come back to a branch. The camera button switches between third person and first person. The same bird is available in all five modes, with the existing cockatoo saves.

## Life Story

Choose **Life Story**, pick an animal and tap **Begin flight**. You start as a juvenile and grow at the first time skip. Tap the arrow to face your first branch. Hold **Take off** or **Drop**, release to glide, then tap the gold prompt to land. Eat on the branch. Tap the numbered objective if you wander off course.

* The cockatoo joins the flock, claims a tree, brings food to a chick and teaches it to fly.
* The flying fox follows blossom at dusk, joins a colony, nurses a pup and leads it back to the roost.
* Pause to review the ten goals. Each species resumes at its last branch. Finish a story to play as a descendant with different feeding and shelter sites.

## Survival

Pick an animal and a difficulty. Each combination has its own save and best streak. Eat, drink and settle at the marked shelter with at least 24 food and water. You can choose other feeding sites. Follow your current goal again by tapping the day counter.

Use shelter to recover in dry heat. Glide in headwinds. Check health, security and your record in Pause. At zero health you recover on your starting branch and begin a fresh streak. **Relaxed** disables health loss.

## Field journal

Tap the book on the title screen or choose **Field journal** in Pause. The journal tracks six habitats, four skills and seven achievements per animal across modes. Glide 800 m to reach the full 6% saving on gliding energy in Life Story and Survival. Free Roam stays open.

From the title screen journal, use **Export save** to back up both animals, all modes and preferences to a JSON file. **Import save** checks the file before asking to replace local progress. Export first to keep a copy.

## Adventures

Choose **Adventures** and an animal, then tap **Begin flight**. [Morning chorus](docs/benchmark/cockatoo-brief.jpg) follows a cockatoo from breakfast to a flock call and a shared glide. [Before dawn](docs/benchmark/fox-brief.jpg) follows a flying fox between flowering gums, fruit trees, the river and its roost.

* Tap the arrow to face your destination before take-off or to steer towards it in flight. Steer manually to take over. Tap the gold prompt in range to approach, then tap again on the branch to eat, call or settle in.
* Tap the numbered goal or press G after a detour. Pause for the adventure guide and branch map. A dashed gold line points to the objective.
* Each animal resumes at its last safe branch. Finish to unlock a different arrangement of stops on replay. Living World progress is independent.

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

The game uses local assets and prefers WebGL 2. Older iPads should use **Settings → Low**. A WebGL 1 fallback is available with compatible extensions. See the [device test limits](docs/MOBILE_PERFORMANCE_BUDGET.md#phase-3-tablet-compatibility). For offline play, finish a connected launch and let the game worker cache the park and its materials. If you still see the previous animal models, leave the game open while online to let the update finish, then reload. Keep site data to preserve your save. The fallback links to the existing Explorer, which needs its own cache for offline use. Local key `through-wild-eyes.v2` stores preferences, checkpoints, the journal and all mode progress. The game reads existing v1 preferences and preserves the original data. Explorer and both prototype saves remain separate.

## Benchmark

See the [game design and prototype audit](docs/GAME_DESIGN_DOCUMENT.md), [species](docs/SPECIES_DESIGN.md), [movement](docs/MOVEMENT_ARCHITECTURE.md), [shared simulation](docs/WILDLIFE_SIMULATION.md), [assets and permissions](docs/ASSET_MANIFEST.md), [measurements](docs/MOBILE_PERFORMANCE_BUDGET.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md).

Serve the repository root on port 3000. Run with Python Playwright, Pillow and installed Chromium and WebKit browsers. CHROMIUM and WEBKIT can specify browser executables.

```sh
node through-wild-eyes/tests/simulation.test.js
node through-wild-eyes/tests/adventures.test.js
node through-wild-eyes/tests/wings.test.js
node through-wild-eyes/tests/progression.test.js
python through-wild-eyes/tests/progression.py chromium
python through-wild-eyes/tests/progression.py webkit
python through-wild-eyes/tests/adventure.py chromium
python through-wild-eyes/tests/adventure.py chromium --alternate
python through-wild-eyes/tests/adventure.py webkit
python through-wild-eyes/tests/tablet.py webkit
python through-wild-eyes/tests/tablet.py chromium
python through-wild-eyes/tests/living.py chromium
python through-wild-eyes/tests/living.py webkit
python through-wild-eyes/tests/mechanics.py
python through-wild-eyes/tests/play.py chromium
python through-wild-eyes/tests/play.py webkit
python through-wild-eyes/tests/visual.py
python through-wild-eyes/tests/models.py
python through-wild-eyes/tests/cold.py
```

The mechanics, progression, Adventures and Living World harnesses intercept the flight script in their own pages and drive real inputs against deterministic simulation time with GPU submission disabled. Use adventure.py or progression.py with `--capture` to render selected frames. The tablet, play and cold sessions use unmodified WebGL. The visual test renders controlled poses from the real rigs and compares both the full image and animal region to fixed Chromium references. To deliberately refresh references and the silent review clip, run visual.py with `--update --movie` and FFmpeg with libx264. This clip uses a fixed simulation step and omits the DOM controls. It cannot demonstrate live device FPS. Use models.py to check the isolated rigs at fixed angles and their draw and triangle limits. Use visual.py with `--wingbeat` for the separate one-fifth-speed flight check. Review outputs before updating baselines.

[Visual review](docs/benchmark/) · [Motion clip](docs/benchmark/flight.mp4) · [Slow-motion wingbeats](docs/benchmark/wingbeat.mp4)

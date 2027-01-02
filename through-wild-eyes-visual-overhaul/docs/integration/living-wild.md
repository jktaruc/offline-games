# Living Wild for Visual Overhaul

Only the cockatoo and flying-fox are in scope. The source of this local preview is through-wild-eyes-visual-overhaul at jktaruc/offline-games main d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490, build ffbb1ae271, park a67140162f. The branch feature/twe-visual-living-wild starts from local snapshot 06b8a028b836c9e24dd70507984305bfc513112a. Direct Git checkout was unavailable. The snapshot consists of the verified Visual Overhaul manifest files, the exact shared park runtime from that revision and repo instructions. Transfer only the feature patches. Do not merge the synthetic snapshot root.

## Baseline checks

- js/species.js 143 limits player selection to the requested pair. js/life.js has five chapters each. js/game.js 194 already exits Life Story on animal change. js/save.js 3 and sw.js use the preview's own save and cache keys. The preview worker already awaits complete asset batches, checks the entry build and waits for old tabs. The V3 audit's worker concerns do not apply unchanged here.
- js/dynamic.js 18–21, 65, 86. With suggestions on, a feed at t=30 earned credit for a goal at t=100. A target reduced to zero uses kept its marker. Reproduced for both animals in Node with real resource placement and Low branch geometry. Free Roam suggestions are off by default. The Free Roam Call action uses Pair, while Survival uses flock logic.
- js/game.js 242–252 and 1305–1308. Entering a chapter reconstructs its scenario from scratch. The old save has no in-chapter state. The chapter cap is 4. Both Story and Life Story use runtime callbacks and sets.
- Scope excludes rendering, art, other animals, V3, worker policy, external publishing and model integration. Modern devices are the intended target. Older iPadOS 15 hardware remains best effort under the project-specific graphics directive.

## Outings

The existing scrollable menu offers a Field guide. The cockatoo finds food, calls companions and settles in the roost. The flying-fox carries pollen across distinct flowering gums and returns to camp. Goals can be paused, hidden or resumed per animal. Optional Free Roam suggestions stay off on a new profile. Automatic flight, Sandbox and benchmark activity grant no skill XP. Original counters and old medals are retained. The new route memory grants its knowledge bonus once per animal.

Nine focused Node tests passed, including storm interruption, stale and depleted targets, silent Free Roam, missing targets and assisted flight. The first Low test rejected all three branches at the roost. Using the actual cockatoo perch minimum of 0.012 m fixed that without editing the model or movement. These tests use the real terrain and bark meshes. They place the animals directly and simulate selected events.

## Story checkpoints

Each animal keeps separate Story and Life Story snapshots under its schema 5 record. Snapshot format 1 retains the chapter, step, scenario seed, simple flags, sets, needs, time and resource changes. Restore rebuilds the scenario, including parent or pup and selected nest, then starts the current step. In-flight motion and individual random movement are not replayed. Ring runs restart within their step. Resume falls back to the starting pose when a saved site no longer exists. Restart and replay are separate. Only the current campaign can advance a generation.

Eight more Node tests passed. The harness enters each chapter with the real Game methods, injects step progress, serialises, migrates and restores each checkpoint. It also checks separate campaigns, replay, corrupt inputs, old medals and a failed storage write. This is not a full playthrough.

## Career and target validation

Flock Steward adds scouting two different trees, warning of a walker before the flock scatters, guiding the flock to a second lawn and reaching the roost. Colony Pathfinder rewards distinct gums, a fresh river skim and reaching camp before dawn. The two missions are available immediately, use normal needs, standard skill modifiers and the existing Career records. Steering assistance remains available. Returning with 40 or more water and energy is the bat's reserve bonus. The 60, 80 and 100 point medals are provisional pending control-first testing.

Four Career tests passed with placed landings, simulated feeding and skim events, the actual warning action, all medal levels, duplicate interactions, expiry and personal best persistence. The seeded route test used 100 maps per species across Low, Medium, High and Ultra. Initially 12 preset comparisons disagreed. Measuring both bark meshes and preferring trees which can take a grip on both removed all 12 differences. All 800 deliberately removed stops were replaced and all 400 initial feeding lawns had two lookout trees. The checks cover candidate locations rather than the full approach flight. No new models or park changes.

## Habitat memory

After completing a route the Field guide offers familiar, new or nearby feeding areas. The last one or two stops are stored by location. A single pending habitat check advances over 24 simulated hours of Free Roam or Survival. An eligible dormant gum can flower near the pollen route, or a visited area can have a replenished lawn. Conditions and available sites decide whether anything changes. No wall-clock progress, attendance pressure or Career changes. The journal records the outcome. Individual Free Roam patches are still local to the map seed.

Four habitat tests passed, including restore midway, forced depletion and mode isolation. Each animal ran 54,000 objective-only updates, equivalent to 30 simulated minutes at 30 Hz with 20 storm interruptions. Saved route state remained under 1 KiB. This is not a rendering, heap or performance benchmark.

## Local verification • 31 December 2026

The source and local builder are at d0c86a44f9d7df5f2e427a464affb995a5b1866a. The final handoff commit adds documentation only. The new local build is dca7985989. A fresh directory contains 177 files totalling 15,847,146 bytes, including the shared park. These are uncompressed file sizes.

Run from repository root with Node 24 and Python 3.12. Use a fresh output directory.

```sh
node --test --test-concurrency=3 tests/through-wild-eyes-visual-overhaul/*.test.mjs
python3 tools/twe/build_visual_living.py --out ../twe-local-build
python3 -m http.server --bind 127.0.0.1 --directory ../twe-local-build 8765
```

The visual preview uses a different save key, cache namespace and asset list from the V3 game. The dedicated local builder creates a new tree for this preview, preserving the shared park revision. Never serve the unstamped source directly for offline testing. Rebuild after changes. The original generated stamps, worker, models, shared code and park stay untouched in the source worktree.

The initial focused run passed 33 of 33 tests with zero skipped or failed.

| Suite | Passed | Evidence |
| --- | ---: | --- |
| Goals | 9 | Current meal, depletions, interruptions, silent mode, assisted flight and rewards |
| Checkpoints | 8 | Import, invalid or partial data, storage limit, each step of ten chapters, flowering, replay and generation |
| Career | 6 | Both new missions and all four existing results, same-date daily generation, timed and assisted failures |
| Habitat | 4 | Delayed changes, menu preferences, repeated interruptions and bounded saved state |
| Menu | 2 | Simulated DOM buttons with actual sensing and feeding event handlers for each animal |
| Route sweep | 1 | Four branch presets, 100 seeded resource layouts, two species, 800 forced retargets |
| Packaging and worker | 3 | Reproducible build, import graph, simulated offline navigation and failed installs |

## Follow-up · Family flights

After the initial 33-test checkpoint, the two playable animals now have an optional pair in both Free Roam and Survival. Choose Menu → Field guide → Family flight. The pair reuses the established follower models, controller and call input. A scout changes formation when it trusts the player. The closer companion is a flockmate or roostmate, the young animal after a final chapter, or the previous parent after handover. The pair plans at two checks per game second, responds to live hazards, seeks shelter and regroups. No model, camera, park, control layout or wildlife rendering changes were made.

The menu compares usable feeding stops by range, portions and wind. A familiar or inherited area can reappear when there is a safe patch within 120 m. On a marked lawn or flowering gum, Share spends one real portion for a settled companion. Feeding yourself uses the usual feeding interaction. A storm, dog warning or urgent need can interrupt the card. Pausing or changing modes retains the current trip decision. Return to the roost or camp together to log the trip. A successful shared trip with a raised youngster can update the feeding area that the child inherits.

Cockatoos use Look to compare feeding distances before settling on one hollow. Food taken to a different hollow is retained. Flying foxes need 120 m of flight together, within 35 m of each other. Progress uses the slower animal's speed. The pair must then hang less than 12 m apart in camp. The crèche tree, lesson distance and time of night survive a save. An unavailable crèche uses a replacement camp branch. These distances, named animals, food sharing, trust milestones and the six-point resting safety adjustment are game design choices. They are provisional for playtesting and make no claims about measured wild behaviour.

### State and integration

- The existing per-species schema 5 record gains an optional wild.family block. It retains up to five generation links and eight journal entries, four possible trust milestones per role, one remembered area and one unfinished family flight. Names derive from species and generation. The data holds locations and flags, with no saved scene objects.
- On generation change the young animal becomes the player and its previous trust becomes the parent bond. Generation history is preserved. Practice, automatic flight and challenges grant no family credit.
- The ordinary companion action in Free Roam is still a toggle. Share takes priority only at the chosen food source. An immediate second tap after sharing cannot dismiss the pair. In Survival the alarm call near a threatened flock keeps priority.
- Integration now also involves companions.js and life.js. Match the existing model contact points, especially hanging, ground feeding and a chick leaving the hollow. Recheck the action labels and Field guide with large text, both handedness settings and real touch input. The two new AI roles use the current birds and bats.

### Verification on local build c6d0aa8def

All 53 focused tests passed. None were skipped. The original 33 checks and 20 additional checks ran with Node 24 using three concurrent test processes. The new tests cover four family records and generation cases, three companion behaviour cases, two menu cases, nine feeding and return scenarios, and two parenting chapters. These tests use the game’s movement logic for follower flight, the pup lesson and fledging. The harness places the player directly at selected stops and injects some prerequisites. An uninterrupted manual flight, touch interactions, the physical-device frame budget and a real browser offline session remain unverified.

## Browser follow-up · Visual Overhaul

The browser pass used the local Family Flights build c6d0aa8def, the first set of input and landing fixes on 889238624a and then 181365769d. Build 181365769d includes the rooftop, story sensing and pollen corrections. Build fadc0a5b34 combines the route notice with a simultaneous social level-up. Generate the local directory from the source before opening it. This preview still uses the original animal art, park and save namespace.

- With optional altitude buttons on, the right-handed Descend button covered Climb. The buttons now have independent touch areas, including in short landscape viewports. The smaller layouts reserve space for the objective, top buttons and larger text. Left-handed flight tips name the correct stick.
- With assisted landing on, a marked tree in front of the animal takes priority over unrelated branches. The player still steers and initiates the landing. Range, branch thickness, tree work, contact height and the active objective matter. Returning with a companion keeps the learned-route message visible instead of immediately showing a second reunion message.
- Home Range now points to a real roof surface. An on-roof cockatoo can walk to the edge without being pushed sideways by the footprint collider at street level. Walking off still opens its wings.
- Starting a Story or Life Story chapter clears the previous animal's sensing cooldown. Night Foraging skips the last gum used for pollen and ignores dormant or closed trees.

### Reproduce

Use an isolated profile and an empty build directory. The runner serves the build on loopback and uses a disposable browser context. It requires Python Playwright and Chromium with WebGL 2. Set TWE_CHROMIUM when using a separately installed Chromium binary. Run the following at the repository root.

```sh
node --test --test-concurrency=3 tests/through-wild-eyes-visual-overhaul/*.test.mjs
python3 tools/twe/build_visual_living.py --out ../twe-browser-build
python3 tests/through-wild-eyes-visual-overhaul/browser/run.py ../twe-browser-build ../twe-browser-results --suite touch
```

Choose a new evidence directory for each run. Browser checks use actual game objects in the local Three.js scene. The touch suite uses Chromium's touch injection. Flight pilots steer by writing to stick inputs. Other suites directly set up chapter prerequisites, place the animal at selected objectives, advance simulation ticks, or shorten timers to check the game's own transitions. Their medal scores and completion times are unsuitable for game balancing.

### Evidence and limits

All 58 Node tests passed on fadc0a5b34, including five new landing, rooftop, notification and pollen tests. Chromium with SwiftShader on the low preset reached the result screens for both short Stories, five Life Story chapters per species and all six career challenges. Separate runs exercised both family flights, sharing and returning with the same companion. The UI checks covered six viewport sizes across two species and both handedness settings with larger text and altitude controls. Both stick and Flap held at once, cancellation, focus loss and rotation were checked with emulated touch.

Twelve browser session checks covered two Survival intensities with forced exhaustion, a storm in Sandbox, opening the journal, manual takeover from autopilot, every Scenic Journey waypoint, the Flight Lab rings and restart, a seeded daily retry, and both generation handovers. Both animals reached their first chapter in generation two. With the local server stopped and Chromium offline, the worker supplied all 181 cache entries and the 3D game started both short Stories. On the final build, both Wildlife Documentariess completed offline after skipping long waits. River of Blossom advanced through seven steps, two real feeds, the river bend and city to a hanging return to camp. Both Tours and the river route replayed and exited. Both family flights returned with the taught milestone, including a simultaneous social level gain for the flying fox. The final build includes the same worker and save structure. The offline suite persisted different Story seeds for each animal, closed the original tab, stopped the server, turned networking off and verified both resumed steps and seeds in a fresh tab.

The Node fixture omits detailed building and riverfront colliders. Browser testing includes those colliders. The hosted previews, model-development branch, other five species and physical-device performance are outside this local test. Verify Safari on an iPhone and Chrome on an Android phone, real safe-area insets, sustained frame pacing, memory use and context loss on the integrated build. A human first-run test should measure navigation time and identify unclear objectives. The focused snapshot excludes the repository-wide mobile and V3 suites. Coordinate game.js, hud.js, movement.js, kit.js, modes.js and companions.js with the model branch during integration.

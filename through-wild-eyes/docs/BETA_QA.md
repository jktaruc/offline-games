# Through Wild Eyes · Beta QA

## How to interpret this review

The software checks below exercise a preview of the existing game. A passing objective test shows that the objective can be completed with the tested inputs. It cannot establish whether the route is fun, the controls feel good on a phone, or the frame rate holds up on iOS. No human playtest results or physical-device measurements are included.

## Reproduce the checks

Run a local HTTP server on port 3000 from the repository root. Use a clean browser profile. From the development game's directory run the following with Node, Python Playwright, Pillow and FFmpeg. Set CHROMIUM and WEBKIT only to override Playwright's browser paths.

```sh
node --test --test-isolation=none tests/*.test.js
python3 tests/release.py --check
node tests/visitor-cost.cjs
python3 tests/cpu.py
python3 tests/mechanics.py
python3 tests/embedded.py
python3 tests/models.py
python3 tests/visual.py
for engine in chromium webkit
do
  for test in matrix play tablet introductions startup river ecosystem living progression waterways offline_recovery update profile_browser
  do
    python3 "tests/$test.py" "$engine" || exit 1
  done
  python3 tests/adventure.py "$engine"
  python3 tests/adventure.py "$engine" --alternate
  python3 tests/adventure.py "$engine" --third
done
python3 tests/river.py chromium --tablet
python3 tests/profile_browser.py chromium --soak
python3 tests/cold.py --pip
python3 tests/cold.py
python3 tests/cold.py --duck
python3 tests/views.py /tmp/wild-review --video
python3 tests/compare_views.py /tmp/wild-review
```

The update test needs the reviewed commit in local git history. Run tests/preview.py with the full isolated beta URL. To test a staged site set TWE_URL for matrix, play, tablet and profile_browser. TWE_SHOTS for the matrix writes screenshots to a chosen directory. Some failure and migration tests use a fixed disposable origin and intentionally intercept requests. Keep that work separate from live user storage.

## Human playtest card

Record device, OS, browser, build, handedness, quality and previous experience. Give a new player the device without coaching. Ask for one concrete frustration and one moment worth repeating. Record time and observed behaviour before asking for a score.

- [ ] First impression. Which animal and mode do they pick, and why?
- [ ] Learning. Can they look around, depart and complete a meaningful action within two minutes?
- [ ] Flight. Can they bank, glide and settle accurately? Can they see the fox against the river on a dim display?
- [ ] Swimming. Can they paddle to food, dabble, take off and splash down? Which part feels awkward?
- [ ] Objectives. Can they recover the next step after exploring in another direction?
- [ ] Family. Do they notice a lagging duckling and wait? Do they understand how to feed both?
- [ ] Replay. After a finish, which new route or generation would they choose without prompting?
- [ ] Comfort. Try portrait, landscape, both hand layouts, two-thumb steering, camera reduction and a long menu. Check the home indicator and text size.
- [ ] Performance. Note input lag, long pauses, battery, heat, reloads and time to first responsive input.
- [ ] Enjoyment. Ask which moment felt most like being an animal. Record willingness to play again and why.

## Device release checks

Targets iPad mini 4; physical-device testing pending. Use Safari on iPadOS 15.8.7 with Low. Repeat on iPhone 13-class hardware at Medium. On each device use a clean launch at 10 Mbps down, 2 Mbps up and 80 ms latency, then play for ten minutes, alternate all three animals repeatedly and reopen in airplane mode after **Ready offline**. Include long simultaneous steering and wing presses, rotating during a hold, locking and unlocking, backgrounding, an interrupted update, a save export and an import in a disposable profile. Keep the original backup. Log dropped inputs, frame times, JS and graphics memory where tools permit, heat and any pressure reloads. Check the five-second start goal and sustained 30 FPS target on the phone. Verify a responsive whole game loop on the older tablet. Repeat the sight and sound checks outdoors. A real installation or hardware result must be added separately.

## Evidence from the candidate

[Phone menu](beta-scenes/phone-menu.jpg) · [Desktop menu](beta-scenes/desktop-menu.jpg) · [Landscape Survival](beta-scenes/phone-landscape.jpg) · [River objective](beta-scenes/phone-river-route.jpg) · [Eight camera states](beta-scenes/views.json)

| Animal | WebKit phone layout | WebKit desktop layout | Interaction evidence |
| --- | --- | --- | --- |
| Cockatoo | [Perch](beta-scenes/phone-cockatoo.jpg) | [Perch](beta-scenes/desktop-cockatoo.jpg) | Grip and takeoff, glide over the house, return to a branch |
| Flying Fox | [Hang](beta-scenes/phone-fox.jpg) | [Hang](beta-scenes/desktop-fox.jpg) | Hang by feet, drop, extend wings, glide above water |
| Duck | [Swim](beta-scenes/phone-duck.jpg) | [Swim](beta-scenes/desktop-duck.jpg) | Dabble, lead a pair, launch and splash down |

The [37-second reel](beta-scenes/through-wild-eyes.mp4) includes 408 frames captured from Chromium at fixed time steps and a 36-frame title card. It does not measure real-time FPS. The initial WebKit screenshots could pair the previous canvas frame with the next HUD, including an empty frame just after rotation. The matrix now records after four submitted frames. The recaptured phone and desktop views showed the right animals, a complete landscape and legible controls. This does not exclude brief transitions on other machines.

At all eight approved viewpoints the camera coordinates, graphics quality and movement state matched the original benchmark exactly. In order of perch, house, hang, glide, swim, feed, family and Low, the candidate used 33, 32, 28, 26, 28, 28, 31 and 26 draws. Low had 81,735 triangles. The two fox wing/background luminance ratios remained 1.87 and 1.73 against the original 1.75 and 1.13. They are measurements of small patches in one pose. The far wing is still dark against the bank. Foliage remains visibly card-based close up and the title illustration still shows two animals. Duck has a named third selection and its own description. No persistent wrong animal, separated wing or major contact fault was visible in the sampled captures. Check motion on a physical screen before sign-off.

### What the tests cover

* The unmodified game runs with real Playwright taps, click and key input. The matrix opens every phone combination and exercises Free Roam on desktop. It checks controls, HUD bounds, species, needs, goals, launch, camera changes and JS/console errors. The tablet, play, startup and offline tests separately check landscape and portrait, steering, release, grip, maps, Low restart, missing files, blocked graphics and checkpoint recovery. Chromium exercises a real loss extension where exposed. Some error paths are injected deliberately.
* The fixed-time harness intercepts the movement script only in the test context. It uses the game controllers with scheduled steps and user inputs. It can complete introductions, routes, family stories and Survival days without waiting for weather or flight time in real time. GPU submission is normally disabled there. The separate render tests and captures cover selected poses.
* In the story tests the flying animals raised families over routes of 958 m and 1,160 m. Duck completed the ten-goal river story, started a descendant, completed four different Adventures and finished two normal Survival days. Deterministic tests also cover all difficulty settings, hunger, disturbances, shelter, wind, siblings, route reuse, an interrupted family crossing and reloads.
* The worker and backup tests cover a historical production build, corrupted release, incomplete downloads, waiting worker, a single controlled reload, conflicting tabs, export/import, an unknown future format and a separate offline launch with the origin shut down. A cross-origin Chromium frame can play when storage is denied. Persistence in a restricted embed is not guaranteed.

No physical iOS or Android session, native app, actual itch.io embed, battery measurement or human rating is represented here.

## Final local checks

* All 46 Node cases passed, including the original 37. No failures, cancellations or skips.
* Across phases 5–10, the final attempts of 41 Python browser configurations passed. These comprise the 13 two-engine tests in the command block, six adventure variations, three cold starts, the tablet river check and the five single-engine tests before the loop. Instrumented and rendered tests are both included. The ten-minute profile, eight-view comparison and release smoke test were run separately.
* Both unmodified matrices opened 15/15 phone combinations and 3/3 additional desktop Free Roam runs. WebKit 26.5 and Chromium 156 passed tablet portrait/landscape, controls, real-time flight, camera, fallback, pause, resume and checkpoint tests. Busy-host Chromium hit a six-minute external batch limit after eleven entries on the first matrix attempt. Running with the per-action deadlines intact and without the batch cutoff finished in 390 seconds. These are automation durations.
* Early update trials exposed a fixture mismatch and a WebKit activation race. The corrected historical fixture and activation sequence passed both engines. The exact staged release matched the local HTML and worker bytes, reported the complete offline snapshot, launched both fliers, saved a Duck meal and resumed it offline with no console or page errors.

### Repository gate

The isolated preview adds one exact game entry and a worker rule to the shared touch tools. The coverage check classified 68 HTML pages. All 56 protected outputs were in sync. The full CI-pinned Playwright Chromium suite passed 56 portrait/landscape loads, including the beta, and nine warm offline reloads of selected games. The beta's own offline evidence comes from the separate release and recovery tests above. The source snapshot and the staged preview have 24 identical web files, including the service worker. All 47 manifest digests matched the publish tree after incorporating the latest independent V3 changes.

### Live verification

GitHub Pages [built and deployed](https://github.com/jktaruc/offline-games/actions/runs/52633262251) [the beta revision](https://jktaruc.github.io/offline-games/through-wild-eyes-beta/?v=e87311fa45b91a0f2f16096512b12f58fe9e2f70). The live candidate entry matched the tested HTML, the service worker matched the staged worker and the manifest reported all required and optional resources cached. The unchanged original URL returned HTTP 200 and its body compared byte-for-byte equal to a copy taken before publication. The deployment diff leaves the original game and V2 world untouched.

System Chromium 156 in a new 390 × 844 touch context on the public URL reached Cockatoo Gliding, Flying Fox Flying and Duck Swimming. Dabble stored a meal. With the browser set offline the worker served the reload, Duck resumed swimming with one meal and no production save key was written. The successful run reported no JavaScript or console errors. The first live probe hit an IPv6 routing error in the test client's independent HTTP transport. The browser probe initially resolved the worker from the park asset base. tests/preview.py now uses Chromium's connection and resolves the worker against the game URL exactly as game.js does. No deployed files changed during these corrections.

The [remote Mobile touch gate](https://github.com/jktaruc/offline-games/actions/runs/52633264297) passed for the deployed commit. The repository still serves Pages from the main branch. The separate Actions publishing job detected that source and skipped its artifact upload and deploy steps. The actual deployment is the Pages run linked above. The workflow logged a non-blocking Node 20 deprecation warning for upstream checkout and setup actions. No repository settings changed.

### Free Roam follow-up

Snapshot `70dbbd428b957f07` reuses the existing visitors, tree branches, flier models and brood. The 47-file snapshot grew by 1,817 bytes to 3,120,005 bytes. Screenshots from [the footpath](beta-scenes/roam-path.jpg), [a daytime flock](beta-scenes/roam-flock.jpg) and [the swimming trail](beta-scenes/roam-ducklings.jpg) are rendered from the actual game. The first two use test cameras, and the last uses the chase camera.

All 47 Node cases passed. In Chromium and WebKit the deterministic ecosystem checks observed moving visitors and tree changes, switched lighting, fed Duck, launched while two ducklings were following, then returned to an unchanged Living World snapshot. The unmodified Low runtime in tests/roam.py launched all three animals in a 768 × 1024 tablet layout, rotated to landscape, switched to night and reopened offline after the test server was stopped. The initial WebKit network emulation blocked a reload, so the local check now shuts down the actual origin. The visitor colour buffer is sized up front for the case where the first frame has no visible walkers. WebKit river rendering and fixed-view flight regressions passed after this correction and separation of the Free Roam clock.

For a staged build set TWE_GAME to the absolute path to the game directory and run `python3 tests/roam.py webkit` and `python3 tests/roam.py chromium`. For an already hosted release, pass its URL as TWE_URL with Chromium. These are browser checks. Physical-device testing is still pending.

### Watching duck families in Free Roam

Snapshot `ce58bf7b049af8ef` adds 5,760 bytes across the same 47 cached assets. The three batches for adults, young and wakes are created on first approach. The Low setting draws groups within 55 metres of the player. Switching to Duck hides the ambient groups and keeps the player's own dabble interaction.

The 49 Node cases include sampling the five loops and their lateral margins against the park's elevation mesh and bridge line. The animation test covers the initial frame, 160 seconds of sampled movement, culling, a clock reset and batch reuse. It catches a negative time-zero route offset that interrupted the first flight during development.

Run `python3 tests/river_families.py chromium` or `python3 tests/river_families.py webkit` with the repo served on port 3000. Set `TWE_SHOTS` to an existing directory for images. The test uses the game renderer with fixed simulation steps and compares identical frames with and without swimmers. On Low, both browser engines recorded the following counts with two nearby families in a 1024 × 768 landscape viewport.

| Chase camera | Calls before → after | Triangles before → after |
| --- | --- | --- |
| [Cockatoo, day](beta-scenes/river-cockatoo-chase.jpg) | 29 → 32 | 94,717 → 101,557 |
| [Flying Fox, dusk](beta-scenes/river-fox-chase.jpg) | 25 → 28 | 95,378 → 102,218 |

The [close view](beta-scenes/river-cockatoo-close.jpg) uses a test camera. Water depth precision obscured wakes during review. Increasing their separation from the water plane improved visibility. Wakes can still be faint at dusk. The counts measure rendering work. Physical iPad frame rate and thermal behaviour remain unverified.

The unmodified tablet flow in `tests/roam.py` also checks both glides, switching to Duck, the unchanged simulation snapshot and the family's return after reopening offline.

### Meeting other families as Duck

Snapshot `ec8270f90c39ceb6` extends the same five Free Roam routes to Duck. It adds 1,576 bytes and no new runtime assets. [Landscape in Chromium](beta-scenes/river-duck-chase.jpg) and [portrait in WebKit](beta-scenes/river-duck-portrait.jpg) show the ordinary chase camera after Dabble and a short paddle toward the footbridge. Your two followers stay behind you while another family swims ahead.

With three groups in range, the Low landscape view changed from 40 to 43 draw calls and from 130,646 to 140,906 triangles. The close pass uses one direction per group and eases back to the authored track as the player leaves. It is a steering aid. A player can still turn into a bird.

The 50 Node cases include straight passes at Bend and Inlet. The browser tests check the player's own pair separately from the passing adults and ducklings, including takeoff, offline reopening and returning to Living World. Tablet and phone layouts use browser emulation. Testing on a physical iPad mini 4 is pending.

### Shared branches and calls

Snapshot `740a99f2b5350ebc` keeps 47 cached assets and adds 6,662 bytes. In Low at 1024 × 768 after rotating from portrait, Chromium drew 51 calls and 131,711 triangles for the settled [cockatoos](beta-scenes/together-cockatoo.jpg) and 42 calls and 129,314 triangles for the [flying foxes](beta-scenes/together-fox.jpg). These are whole-scene counts. The linked screenshots show portrait framing. Frame rate and thermal behaviour on an iPad mini 4 still need physical testing.

Serve on port 3000. Run `python3 tests/perching.py chromium` and repeat with `webkit`. A controlled clock checks repeated taps, keyboard calls, two responses, launch, airborne recall, branch return and mode changes. The 54 Node cases include measuring each companion's grip against the branch through repeat visits. Run `python3 tests/roam.py webkit` for real-time taps, a rotation and a second call with the local server disconnected.

### Flying together in Free Roam

Snapshot `e610cfcce028a57a` adds 5,172 bytes to the same 47 cached assets. Two companions join on takeoff. Cockatoos reuse the existing flock geometry. Flying foxes use the existing membrane animation with a coarser mesh. Both pairs share the player coat material and are reused on subsequent flights.

Low, 1024 × 768 tablet layout, controlled glide after rotating from portrait. Each comparison renders the same frame with the companions hidden, then shown. Chromium and WebKit gave the same counts.

| Player | Calls before → after | Triangles before → after |
| --- | --- | --- |
| [Cockatoo](beta-scenes/pair-cockatoo.jpg) | 28 → 38 | 104,474 → 109,138 |
| [Flying Fox](beta-scenes/pair-fox.jpg) | 28 → 38 | 102,543 → 108,703 |

Run `python3 tests/companions.py webkit` or `python3 tests/companions.py chromium` with the repository on port 3000. Chromium also passed with `--webgl1`. The test checks both sides of the actual camera during powered flight, gliding, banking, [first person](beta-scenes/pair-fox-first.jpg), rotation, return to a branch and mode changes. It uses input events and a controlled clock. The 52 Node cases include mirrored wing strokes, departure, reuse and roof clearance. Steering uses local clearance checks. Branches and foliage can briefly obscure the pair. Physical iPad frame rate and thermal behaviour remain unverified.

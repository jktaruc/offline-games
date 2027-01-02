# Cinematic review

Use a disposable browser profile. Keep personal saves and offline caches in their original profile. Run these from the repository root with Python Playwright and Chromium installed. Set TWE_CHROMIUM to an executable when using a custom Chromium. Each output folder must be new.

```sh
E=through-wild-eyes-visual-overhaul
node --import ./tests/$E/game-modules.mjs --test --test-concurrency=3 tests/$E/*.test.mjs $(find "$E/tests" -name '*.mjs' ! -name 'rig-endurance.mjs')
node --expose-gc "$E/tests/rig-endurance.mjs"
python3 tests/$E/browser/run.py . /tmp/twe-low --suite showcase --showcase-preset low --reuse-reflection
python3 tests/$E/browser/run.py . /tmp/twe-high --suite showcase --showcase-preset high --reuse-reflection
python3 tests/$E/browser/run.py . /tmp/twe-social --suite social --reuse-reflection
python3 tests/$E/browser/run.py . /tmp/twe-mobile --suite mobile --reuse-reflection
```

## Play through River of Blossom

From the opening menu choose River of Blossom. Tap Guide, then hold Let go. Tap Sniff. The guide steers and climbs. Tap Hang near the first blossom, wait for the grip, tap Feed and take off again. Repeat at the next gum. Check the bend, the view across the river to Powerhouse Parramatta, and the return past the bridges. Hang at camp. Look for the trip length, two flowering trees and saved win. Restart to check that Guide resets. Manual steering should release the guide. Dragging to look should interrupt the automatic city view.

The showcase check steps normal gameplay at 30 Hz without drawing each frame. It checks both documentaries, cutaway camera restoration, pause, replay, ordinary unassisted flight, eye view and landing as well as the seven river objectives and reload. The optional reflection flag holds the first environment map during simulation. Leave it off for lighting review. Check sustained performance separately on a physical device.

## Camera and rendering

Inspect the same seed, date, stage and 844 by 390 CSS pixel viewport on both presets. Inspect preening, the gumnut, the twig, the roost at 22:00, the pup and the river opening. Each pair needs room around heads and feet. The supporting branch must remain visible when foliage fades. Check both expanded cards and the communication tray after rotation. Verify that a soft call produces a reply and the selected animal recognises the player. Check that scenery, camera and controls return when leaving the close-up.

The reference before this pass is 4113bcc. The High sample uses Chromium with SwiftShader at pixel ratio 1. One warm-up render precedes six consecutive frames at each position. Each measured frame includes simulation, rendering and a synchronous one-pixel WebGL readback. Frame work includes shadows and post-processing. The scene clock advances 50 ms per drawn frame. Compare medians within the same renderer and resolution.

| High | Before | After |
| --- | ---: | ---: |
| Perch draw calls | 573 | 351 |
| Perch triangles | 1,422,027 | 772,655 |
| Perch frame time | 2,015.5 ms | 2,168.5 ms |
| Flight draw calls | 253 | 250 |
| Flight triangles | 1,331,754 | 1,181,137 |
| Flight frame time | 2,402.5 ms | 1,745.5 ms |

Texture counts stayed at 59 on the perch and 65 in flight. The software renderer spent longer on the perch despite the reduced work. Six samples cannot establish a stable hardware frame rate. Keep the 16-sampler guard, the fallback ground path and full High resolution. Verify the phone GPU separately before showing on hardware.

# Through Wild Eyes · Flight and footing

[Combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=25dabe119dffb9d8243bdaebc68ca3fa3d0d0ea7) · [Previous playtest](PLAYTEST.md) · [Photographs, videos, credits and timings](FIELD-REVIEW.md)

The grey-headed flying fox and sulphur-crested cockatoo remain the two player choices. The five other animals remain in the park. Both player rigs retain the painted atlas, existing proportions, gameplay abilities and contact data. Camera, vegetation, lighting, weather, controls and movement physics are unchanged.

| Version | Source or Pages revision | Build |
| --- | --- | --- |
| Source before | `898730a31422664b9a7fd801f71202210f6094a3` | `d8c7930a5f` |
| Source after | `feature/wildlife-duo` | `43b9870572` |
| Preview before | `18624fe433978a78b5c2392ae2a802ec43292191` | `cef81f33b3` |
| Preview after | `25dabe119dffb9d8243bdaebc68ca3fa3d0d0ea7` | `1077db931b` |

## Grey-headed flying fox · Pteropus poliocephalus

The [Australian Museum](https://australian.museum/learn/animals/bats/grey-headed-flying-fox/) and [Animal Diversity Web](https://animaldiversity.org/accounts/Pteropus_poliocephalus/) describe the grey head, rusty collar encircling the neck, dark wings, large eyes, communal camps and feeding by sight and smell. The head-and-pup photograph in the [field review](FIELD-REVIEW.md#1-grey-headed-flying-fox) shows the dark eye set into grizzled fur. The flight and launch photographs show the span of the web and its attachment toward the ankle. In the roost clip the animal turns before opening one wrist. The colony video shows variation in timing between animals. It is too distant to determine joint angles.

* The warmer face previously blended into the collar in shade. A luminance-dependent tint now lifts silver guard hairs while preserving the dark muzzle, eye surround and amber collar. The patagium looks cooler over the fingers and warmer between them in transmitted light.
* The bat pauses briefly before extending from a hanging start. Its wrist trails the shoulder, reducing the span during recovery. A changing arch and twist run across the membrane. Skin and finger rods use the same surface coordinates, with zero added twist at the roots and tip.
* While hanging, short nose movements follow a change of gaze. One ear leads, and a call interrupts resting and opens the jaw. The head counters some body roll when flying. The existing asymmetric grooming, food cradle, day wrap and branch grip remain intact.

The 55 ms delay, degree of wing twist, sniff timing and ear response are artistic choices. The delay affects the visible pose only. The existing controller determines the animal's trajectory. The wing model has no fluid or tissue simulation. The fruit and grooming motions still use procedural reach and can miss very small contact points.

## Sulphur-crested cockatoo · Cacatua galerita

The [Australian Museum](https://australian.museum/learn/animals/birds/sulphur-crested-cockatoo/) and [BirdLife Australia](https://birdlife.org.au/bird-profiles/sulphur-crested-cockatoo/) describe the forward-curving yellow crest, dark hooked bill, pale yellow underwing and undertail, ground feeding and flock lookouts. Compare the [Mount Pleasant flight photograph and Sydney garden footage](FIELD-REVIEW.md#2-sulphur-crested-cockatoo). The flight feathers overlap, with a pale fringe beyond the yellow. In the garden the bird leans forward as it transfers its weight. The crest display and slow-motion takeoff clips informed the sequence of events. Their playback speed cannot establish natural cadence.

* The open wings now have a rounded, closed leading edge, overlapping upper and lower coverts, ten individually shaped primaries per wing, a secondary fan, tapered webs and ridges along the shafts. Colour follows the underside of the vanes through a bank. The revised crest has a curved profile, a partial lift on alert and a larger display for calls.
* The downstroke and recovery have different timing. Airspeed and braking influence cadence. Each of twelve tail feathers fans from its own base. The head and grip track points on the chest during steep banks. The feet fold closer to the rump and reach out on approach.
* The body leans and shifts over the supporting foot while walking. The toes unroll onto the ground with their pads and knuckles intact. The tail stays above level ground and closer to the line of the closed wing when the bird lowers its bill. A fixed-step stand, walk and stop test measured 7.9 mm minimum tail clearance. The model's tail spans about 150 mm in glide and 278 mm during a full flare.

Those measurements are rig coordinates. The wing opens by blending groups of folded and extended feathers. Some overlap is visible near the wrist at extreme flexion. The yellow wash is an approximation under the game's lighting. The ground contact uses a sampled foot height, so individual claws may intersect irregular terrain. The low-detail companion keeps simpler toes.

## Measurements

These are reproducible comparisons, subject to variation across runs. In particular, they do not certify 30 or 60 FPS.

| Wildlife Lab pose | Triangles before → after | Draws before → after | Mesh bytes before → after |
| --- | ---: | ---: | ---: |
| Flying fox in flight | 19,276 → 19,276 | 5 → 5 | 927,656 → 927,656 |
| Cockatoo in flight | 20,488 → 19,256 | 14 → 14 | 1,024,740 → 986,828 |
| Cockatoo on test perch, including cylinder | 15,212 → 15,580 | 12 → 12 | 1,024,740 → 986,828 |

The first extended-wing draft rendered 30,232 triangles. Sampling the edges and shaft of small hidden coverts more sparsely retained the layered outline and brought the extended model below the original count. The additional tail vanes are visible in the perched mesh. The flying fox keeps the original mesh and eighteen-value replay vector.

### Combined park

Chromium with SwiftShader, low preset, 1024 × 768 touch viewport, 655 × 491 drawing buffer. Each pair shares its camera, heading, FOV, seed and simulated time. Each sample warms three frames and measures twelve, synchronising each with readPixels. The second run loads the candidate first. Each cell lists previous → revised, even when run in reverse order. GL time is the average WebGL timer result. Heap is peak JavaScript heap in MiB. The software renderer runs on the CPU. These timings include readback and instrumentation overhead.

| Species and run order | Median ms | GL ms | Heap MiB | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flying fox, previous first | 627.1 → 593.6 | 635.3 → 611.7 | 68.4 → 68.1 | 36 → 36 | 207,786 → 207,786 |
| Flying fox, revised first | 610.1 → 616.4 | 627.9 → 634.0 | 68.0 → 68.1 | 36 → 36 | 207,786 → 207,786 |
| Cockatoo, previous first | 932.8 → 935.4 | 956.2 → 964.3 | 69.4 → 69.1 | 122 → 122 | 319,238 → 319,606 |
| Cockatoo, revised first | 1,018.7 → 952.7 | 1,066.2 → 960.3 | 69.3 → 69.1 | 122 → 122 | 319,238 → 319,606 |
| Flying fox, repeat previous first | 628.1 → 625.6 | 624.9 → 627.5 | 68.4 → 68.0 | 36 → 36 | 207,786 → 207,786 |
| Cockatoo, repeat previous first | 930.6 → 938.1 | 928.6 → 942.8 | 69.4 → 69.3 | 122 → 122 | 319,238 → 319,606 |

Startup to the running game took 10.86 → 11.23 s, 4.97 → 10.77 s and 11.88 → 4.57 s. The wide spread warrants a cold and warm device test. Neither scene shows a consistent frame-time win. The software GPU process consumed roughly 3.7–3.9 CPU cores. The sample covers the start locations, with the animals hanging or perched. It cannot estimate sustained flight performance, device GPU utilisation, thermal behaviour or total device memory.

## Reproducing the review

Run from the source checkout. The previous commit must be available locally. For the performance test serve the previous and current Pages roots on separate loopback ports. Swap the two origins and use a new output folder for the reverse run.

```sh
node tests/through-wild-eyes-definitive/wildlife-duo.mjs
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline 898730a
node tests/through-wild-eyes-definitive/wildlife-paired-perf.cjs http://127.0.0.1:8920 http://127.0.0.1:8923 /tmp/duo-pair --featured
```

The exported Lab embeds the rigs, atlas and Three.js licence. Choose the paired view for the old and revised models. Use the local reference control to compare an image or step through a video. The review materials include 20 fixed-view Lab pairs and two park pairs. The 20-second silent recording uses identical controls and cameras for both sides, with half speed indicated on the flight shots. Wing phases can differ at the same simulation time.

## Integration

Six runtime files contain hand edits under `through-wild-eyes-definitive/js/`. They are `models/painted-cockatoo.js`, `models/painted-flying-fox.js`, `models/coat.js`, `ronin-wildlife/fox-motion.js`, `ronin-wildlife/grip.js` and `movement.js`. Reconcile the two added pose inputs in `movement.js` and the material tags in `coat.js` if those files change concurrently. Zero radii with a full blend encode the cockatoo's planar toes. The bat uses a signed ear cue. No save migration, additional draw pass, dependency or texture is required.

Rebuild the source with `python3 -B tools/twe/definitive.py` after resolving any source conflicts. Regenerate import stamps and the manifest together. Use `tools/twe/visual-overhaul.py` on a clean separate staging checkout without a preview directory. Copy only the resulting `through-wild-eyes-visual-overhaul/` folder to the Pages checkout. Keep the existing preview worker scope and storage keys. The public change is confined to that folder. The private Lab, research materials, regression code and source changes stay outside the published patch.

No external photos, videos or new third-party assets ship with the game or the Lab. Reference links and attribution remain in the field review. The existing local wildlife atlas and Three.js licence are unchanged.

## Regression coverage

These checks passed against the source build and isolated Pages candidate.

* The new `wildlife-duo.mjs` check covers unrolled toes and grip replay, standing and walking clearance, crest response, attachment under pitch and bank, tail spread and the extended mesh budget. It also exercises the bat's interruptible sleep, call, release, power, glide and membrane replay at 30 and 60 simulation steps per second.
* Existing save, contact, joints, field, polish, realism and grip tests passed. The gameplay matrix exercised the full development roster. The combined preview passed the two-choice menu, unavailable links and saves, five stored background records, Sandbox, daily score handling and NPC visibility checks.
* On the preview, both animals completed branch steps in both directions, a call, takeoff, return to a branch, a camera change and another powered departure, bank and glide. The input test checked the call response on the actual rig. Pose transforms were finite and WebGL reported no errors. The landing harness can target the starting site explicitly if the automatic approach selects no branch.
* Lab checks covered player and companion geometry, surfaces, multiple lights, skeletons, offline reference input and 24 paired motion sequences. The comparison gallery decoded 22 camera pairs offline. The photo, Guided Tour and film controls passed their checks.
* The two-tab update test held the incoming worker until activation, kept the separate production cache and recovered the offline journal. The source also passed offline WebGL and 2D fallback. Desktop WebKit 26.5 ran the staged preview at 1024 × 768 and 768 × 1024, checked multi-touch release and scrolling, and restored the saved settings on a fresh navigation with its server stopped. Site-wide touch coverage, synchronisation, protected pages and mobile input checks passed.

Targets iPad mini 4. Physical-device testing remains pending. Check Safari on iPadOS 15.8.x and a representative Android handset. Time cold and warm launches, repeat takeoff and landings, inspect wing flex and branch contact from both sides, rotate with controls held, save photographs and relaunch offline. Record sustained frame pacing, GPU load, memory pressure and thermal throttling before considering production acceptance.

# Through Wild Eyes · Wildlife portraits

[Combined preview](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/?v=211918651f6e3dae69c220fce1b1f86db92ba1cd) · [Flight controls](FLIGHT.md) · [Wildlife photos, observations and credits](FIELD-REVIEW.md)

Open **Photo mode** with the camera control or **P**. Drag to orbit. Pinch out or scroll up beyond the former full-body limit to frame the head. Exit Photo mode to return to the previous gameplay zoom. The photo gesture also works in flight. Time stays frozen while framing a shot.

The preview keeps the grey-headed flying fox and sulphur-crested cockatoo as its two selectable animals. Five other species remain in the park. The source checkout still supports seven development animals. This pass prioritises close-up appearance and keeps the existing low, medium, high and ultra presets. No device model is a special target for this pass.

| Build | Branch or revision | Game identifier |
| --- | --- | --- |
| Previous source | `c2b32693992741bb42305d3d858f6bd9d6e3d788` | `70acc540dd` |
| Source | `feature/wildlife-portraits` | `21c1c1e23d` |
| Previous preview | `6f80be4576ad9232507ba5ba91985b1f80ca929d` | `64452bd48a` |
| Preview only | `211918651f6e3dae69c220fce1b1f86db92ba1cd` | `b736d0b324` |

## What changed

### Grey-headed flying fox

The [head and mantle photograph](https://commons.wikimedia.org/wiki/File:Grey_headed_flying_fox_with_pup_-_AndrewMercer_-_DSC10055.jpg) and the [takeoff view](https://commons.wikimedia.org/wiki/File:Grey_headed_flying_fox_-_taking_off_-_AndrewMercer_IMG41558.jpg) show the contrast between grey guard hairs, dark eye surrounds, warm neck fur and thin ears. The profile of the existing painted skull and the folding membrane are the starting point.

* One continuous nasal pad carries two flared, shadowed openings. The orbital surface slopes into the bridge and cheek. Ear ridges share the existing ear motion.
* Short pale hair follows the brow. Longer hairs overlap at the jaw and neck. A separate texture projection behind the ear reduces the streaks visible on the previous model. A darker undercoat breaks up the collar.
* The upper shoulder sits behind the forehead. An early revision let neck fur cross the brow in a level glide. The new regression checks the leading edge of the upper mantle in skull coordinates. The measured forward reach at the centre changed from 27.0 mm to 4.3 mm. These are rig dimensions.
* The membrane transmits warmer light between fingers. The wingbeat, digit trajectories, landing grip, replay format and aerodynamics are unchanged.

### Sulphur-crested cockatoo

The [Sydney perch photograph](https://commons.wikimedia.org/wiki/File:Sulphur-crested_cockatoo_(Cacatua_galerita_galerita)_Sydney.jpg) and [Mount Pleasant flight photograph](https://commons.wikimedia.org/wiki/File:Sulphur-crested_cockatoo_(Cacatua_galerita_galerita)_in_flight_Mount_Pleasant.jpg) informed the orbital skin, cheek feathers, swept yellow crest and overlapping white vanes.

* Small openings sit at the base of the bill. Fine lengthwise markings and a softer central highlight make the hook legible from the front. A raised blue-grey rim surrounds the dark eye.
* Swept cheek feathers overlap the neck. Shorter breast feathers follow the chest through a peck and a bank. Four staggered rows of coverts on each folded wing add depth. The longer outer crest plumes vary in length. The light response of white plumage rolls off before bright areas wash out.
* The primary and secondary vanes use their existing atlas coordinates to align barbs with the shafts. Small changes to the shape of the lower legs soften the straight shanks. Toe scales follow each digit through grip and release. This replaces raised hoops that could appear detached in a close shot.

### Shared details

The shader skips individual feather barbs, bill grooves and toe scales when their screen-space contribution fades to zero. Once the wings unfold, the flying fox omits calculations for the folded hand. A 360-frame replay covering open, partially folded and closed wings produced identical positions and normals on both membranes. All 14 paired Wildlife Lab images also matched the pre-optimisation draft byte for byte.

The existing coat shader now separates the radial iris, pupil and corneal reflection. The iris is visible through the closing aperture. Eye colour, night pupil response, feather highlights and transmission are artistic approximations. The project uses its existing locally bundled WebP atlas and Three.js licence. The same atlas supplies all the new details. No remote images, video, fonts, models, textures or new dependencies are included in the preview. The reference photographs remain external to the game.

Photo mode follows the actual head transform, including the inverted roost. It narrows the field of view while keeping the normal minimum orbit distance and existing terrain and trunk checks. The lens accounts for narrow screens. The extra zoom stays local to these two species in Photo mode. First person, the chase camera, Guided Tour controls, save format and the flight motor are unchanged.

## Mesh measurements

These numbers are for visible player geometry in the Wildlife Lab with the test branch excluded. Mesh bytes count geometry attributes and indices, including poses outside the visible configuration. The program and texture memory are separate.

| Pose | Triangles before → revised | Draws | Mesh bytes before → revised |
| --- | ---: | ---: | ---: |
| Flying fox, extended wings | 19,276 → 20,544 | 5 | 927,656 → 1,132,832 |
| Cockatoo, extended wings | 19,256 → 20,452 | 14 | 986,828 → 1,116,780 |
| Cockatoo, folded wings | 15,484 → 18,000 | 11 | 986,828 → 1,116,780 |

## Park measurements

Chromium and SwiftShader used a low preset with the wildlife and vegetation systems active. The mobile viewport measured 1024 × 768 CSS pixels. Each pair used the same camera, field of view, time of day and seed. The benchmark took off and held the animal in place 28 m above its starting location to keep the same park geometry on screen. Powered wing strokes and controller updates continued. Each sample used 20 simulation steps to settle the pose, three warmup frames, then twelve measured frames with synchronised pixel readback.

All entries run from previous to revised. The second run reversed the startup order. GL time is the mean WebGL timer result across the measured interval. Heap is the peak sampled JavaScript heap, excluding native and graphics allocations.

| Animal and startup order | Median ms | GL ms | Heap MiB | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flying fox, previous first | 283.2 → 289.8 | 277.9 → 292.9 | 68.7 → 69.0 | 29 → 29 | 182,220 → 183,488 |
| Cockatoo, previous first | 377.9 → 387.9 | 381.5 → 388.7 | 70.1 → 70.6 | 105 → 105 | 305,566 → 306,762 |
| Flying fox, revised first | 257.2 → 273.4 | 264.4 → 285.8 | 68.5 → 69.2 | 29 → 29 | 182,220 → 183,488 |
| Cockatoo, revised first | 375.4 → 388.1 | 363.0 → 382.5 | 70.1 → 70.5 | 105 → 105 | 305,566 → 306,762 |

Time from navigation to game start was 13.32 → 4.93 s and 4.81 → 13.98 s in the two trials. The software GPU process used 3.8–3.9 CPU cores. The synchronised readbacks, software rasterisation and small sample make this a relative regression check. Physical GPU load, sustained 30 or 60 FPS and thermal headroom remain unverified.

An isolated CPU test in Node v24.22.3 exercised the actual flight controller, painted player pose and world matrices, excluding the park and renderer. Median time per update was 927.3 → 834.7 µs for the bat and 9.8 → 10.5 µs for the bird. Each test alternated the order of the builds across 15 measured runs of 180 updates after five warmups.

The revised park used the same number of draw calls in both orders. Median frame time rose by 2–6% for the flying fox and 3% for the cockatoo in these trials. The peak sampled heap increase ranged from 0.3 to 0.7 MiB. The first launch of either version took much longer than the second one, so these data do not establish a loading speed improvement. The frame cost remains a trade-off for the additional surface detail. These results apply to the 655 × 491 drawing buffer on the software renderer.

## Reproduction

Run from the source branch. The previous source revision must be available locally. Supply the esbuild executable through PATH or ESBUILD. For the benchmark, serve the two Pages commits on separate loopback ports. Use a fresh folder for each order.

```sh
node tests/through-wild-eyes-definitive/wildlife-detail.mjs
python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline c2b32693992741bb42305d3d858f6bd9d6e3d788
RONIN_URL=http://127.0.0.1:8943 SHOTS=/tmp/portraits node tests/through-wild-eyes-definitive/wildlife-portraits.cjs
node tests/through-wild-eyes-definitive/wildlife-paired-perf.cjs http://127.0.0.1:8940 http://127.0.0.1:8943 /tmp/park --flight
```

The private Lab can show both builds at once. The companion gallery contains 14 matched pairs and four in-game captures. The pairs share a camera and lighting, with identical action inputs. The game's secondary animation can vary with the actor. The silent comparison uses 24 frames per second and two 1/48 s animation steps per frame. The lower gallery shots show Photo mode on the combined preview at the low graphics preset.

## Validation

* Tested the actual player with keyboard input in the combined park. Both animals moved along a branch, turned, called, took off, approached a branch, landed and returned to powered flight, a bank and a glide. The flying fox returned upside down. The cockatoo returned upright.
* Checked all paired Lab sequences, joint and contact constraints, the extended and folded meshes, the camera and controller, save compatibility, the gameplay matrix, Guided Tour and film controls. The film test timed out with several simultaneous software renderers. It passed in isolation with its original time limit.
* Ran the combined rendering regression on a separate local build with `--all-species`. The test uses a duck and ibis for water, contact shadow and grass checks. It also verifies matching wind and sunlight, the bat under the branch, the bird on top, and offline restoration. Only the two-animal build is staged for publication.
* Opened the Lab offline with a local reference video. Checked matched views, frame stepping, lighting, surface selection, grips, skeleton overlay, image export and narrow layouts. Reviewed the matched stills and gameplay captures. The gallery loaded with its network disabled.
* Exercised camera zoom at rest and in flight in Chromium. Both animals stayed centred as the field of view narrowed. The chase zoom survived leaving Photo mode. A separate numerical check covered portrait framing and reduced motion. The new geometry test checks clearance, mesh budgets, shared atlas use and independent per-animal wetness.
* Ran Chromium input and touch regressions and verified offline launches in 3D and 2D. WebKit 26.5 automation on Linux tested both players in landscape, portrait rendering, menu scrolling, pointer release and a warm offline restart. The worker upgrade test retained the preview save and a separate production cache. Coverage and sync checks passed for all 58 protected outputs.

## Integration

Four scripts under `through-wild-eyes-definitive/js/` contain runtime edits. The other runtime changes refresh build identifiers, module import stamps and the offline manifest. The net JavaScript increase is 15,322 bytes before compression.

* Keep the surface identifiers emitted by `models/painted-flying-fox.js` and `models/painted-cockatoo.js` together with their shading in `models/coat.js`. Resolve any overlapping edits to the shared material, eye geometry, or folded wing by checking both light and dark backgrounds. Per-animal wetness remains separate while illumination and the atlas stay shared.
* Review any parallel changes to the zoom limits, field of view or camera modes in `camera.js`. Preserve the Photo mode transition, actual head position and exit behaviour. The camera uses the existing pinch and wheel handlers.
* Regenerate stamps with `python3 -B tools/twe/definitive.py`. Stage with `python3 -B tools/twe/visual-overhaul.py CLEAN_SITE` in a separate clean checkout without the preview folder. Copy only `through-wild-eyes-visual-overhaul/` into the Pages checkout. Keep the private Lab, tests and review documentation on the feature branch.
* No edits to vegetation, shared lighting, quality settings, worker logic, save namespaces, input code or production assets are required.

## Remaining checks

Fine guard hairs can shimmer at subpixel size. Extreme views can expose intersections between folded coverts. A branch or the near wing can still enter a tightly framed photograph. The close-up lens deliberately keeps the existing collision checks and does not remove scenery. Physical iOS and Android GPU performance, heat, battery use, installed offline behaviour and portrait controls still require device testing. No itch.io upload changed.

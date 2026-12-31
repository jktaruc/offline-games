# Flight, landing and feeding

The combined preview features the grey-headed flying fox and sulphur-crested cockatoo. The other five animals still live in the park. The private Lab retains all seven player rigs, companions and distant wildlife.

| Revision | Source | Combined preview |
| --- | --- | --- |
| Previous | `f4473ec5f98a82b0e64ab9c90e298a37ae0f6ff2` · build `21c1c1e23d` | `211918651f6e3dae69c220fce1b1f86db92ba1cd` · build `b736d0b324` |
| Current | `feature/wildlife-kinematics` · build `fe4af7c59b` | `9342f41ba09be0de918244f5ed45ed1a4fe98ba6` · build `6fc43b77b1` |

## Grey-headed flying fox

Start with **Catch** in the Lab. View from the side with the branch gauge on. The wrists open as the animal inverts. On contact the body swings beneath the feet. The ankle calculation accounts for the shortened spine, so the toes can hold their position during the swing. In the park the arrival uses the remaining time on the actual branch approach. The simulation still owns the flight path.

* **Fly** and **Glide** show finger flexion and a change in membrane curvature with load and wind. The web and its supports use the same weights. Joint contours, fine vessels and creases follow the wing into its folds. The near detail fades with distance.
* **Balance** lifts one foot. In the park, weight shifts follow quiet intervals. **Fan** shows cooling in daytime heat. Nearby flying colony members can briefly attract the resting animal's gaze. A call or movement interrupts rest.
* **Feed** brings a fig to the mouth with a folded thumb. In the park the spent fruit drops as feeding ends. **Hang** and **Rest** expose the difference between an alert, open neck and the wrapped shoulders. Look for the grey cheek, dark orbital rim, nasal highlight and short guard hairs against the rust collar.

The [field review](FIELD-REVIEW.md) identifies the roost, face, takeoff and flight references. In the roost footage around 6.2 seconds, the head moves and one wrist lifts while the feet stay in place. The photographs show a darker membrane edge and an uneven wrap. The precise catches, temperature threshold, marked vessels, swing amplitude and fruit handling are artistic interpretations. The distant colony footage cannot resolve individual finger angles.

## Sulphur-crested cockatoo

Watch **Landing** from slightly above and behind. The opposed toes extend on approach, the body yields under load, and the wings close a fraction apart. The wrist travels back as ten long primaries converge on each side. Each vane pivots around its own root. The inner wing foreshortens while the outer feathers retain their length. The existing resting coverts take over at the end. The separate folded surface still limits continuity at extreme magnification.

* **Feed** shows a perched bird raising a gumnut with one foot. The other foot holds the branch. The nut turns while the lower mandible and tongue move. **Forage** retains the low ground reach and flat toes.
* **Clamber** isolates the short transfer between perches. The legs retract in sequence and the wings help balance the bird. The lab shortens travel to keep the animal in frame. The park uses its original route and collision checks. This animation does not solve a climbing load on the bill.
* **Call** reveals the delay from the front to the back of the crest. **Shake** shows a single drying motion through the breast, head and tail. In the park it requires a wet bird at rest. **Bank** exposes changes in primary overlap, the outer feather slots and the subdued yellow underside.

The [field review](FIELD-REVIEW.md) records the garden walk, the rise and settling of the yellow crest and the slow-motion departure. The feet leave before the first full stroke. That clip establishes the order of events. Slow motion prevents an estimate of beat frequency. Bill contact with the gumnut is a pose constraint. Actual foot preference, bite force and individual feather collisions are outside the model.

## Inspection and reproduction

1. From a source checkout with the baseline in local history, run `python3 -B tools/twe/wildlife/serve.py` for the long-term historical comparison. For this specific comparison, set `ESBUILD` to the local esbuild CLI and run `python3 -B tools/twe/wildlife/pack.py /tmp/Wildlife-Lab.html --baseline f4473ec`. Open the resulting standalone HTML offline.
2. Select the paired view. The left animal is the prior revision and the right animal is the current rig. Turn on the gauge to inspect support. Catch and Landing loop through arrival, contact and departure. Pause or advance a frame to compare at fixed time. Set the frame rate to match a local video. Stepping advances both clocks by the chosen interval. Encoded video frame boundaries may differ, especially with variable frame rates.
3. Run `node tests/through-wild-eyes-definitive/wildlife-kinematics.mjs` from the source tree. The tests use 30, 60 and 120 simulation steps per second. On the fixed test branch the flying fox head swung about 82 mm with less than 0.01 mm measured toe drift. The cockatoo lifted a toe about 189 mm while the monitored supporting toe stayed fixed. The tests also check the nut against the gripping mesh and the bill, interruption, shoulder compression, primary stacking and a wet shake after feeding.
4. For browser tests, serve the staged Pages tree on loopback. Set `RONIN_URL` to the origin and run `node tests/through-wild-eyes-definitive/wildlife-handling.cjs`. It uses real resource trees in a disposable browser context. Run the [other checks](README.md) on their matching private fixtures.

## Integration and assets

* Resolve any overlapping edits to `game.js` and `movement.js` around player pose inputs. The rig reads the existing wind, heat, rain exposure, active camp flyers, hop progress and approach clock. The painted bird blends internally to avoid a second interpolation of its joints. Other animals retain their previous transition paths.
* Keep both relative feather channels and the digit snapshots in tour playback. The crest's lag travels in the same optional auxiliary pose field used for flying fox claw profiles. The bat retains the 18-value bend format. No extra persistent state is required.
* Keep the two-species selection in the preview generator. Rebuild from source using `tools/twe/definitive.py` and `tools/twe/visual-overhaul.py` in a fresh staging tree. Copy only the generated preview directory to Pages. Import stamps and manifests are generated files. Re-run the touch, save, worker, offline and paired park checks after integration.
* Nine runtime modules have substantive edits. The preview has 50 updated files including build stamps. It adds 16,295 bytes of uncompressed JavaScript. Vegetation, shared lighting, camera controls, input, worker code, cache names, saves and production assets are unchanged.
* All added shapes, deformations and shader details are authored in code. The existing local wildlife WebP and bundled Three.js library remain in use. See the [Three.js licence](../../../parramatta-park-v3/js/vendor/THREE_LICENSE) and [reference credits](FIELD-REVIEW.md). The Lab bundles the licence. External photos and footage are for observation only and are excluded from the game, Lab and comparison film.

## Geometry and limits

| Painted player pose | Visible draws | Triangles |
| --- | ---: | ---: |
| Flying fox at rest or in flight | 5 | 20,992 |
| Cockatoo perched | 11 | 17,960 |
| Cockatoo gliding | 14 | 20,412 |

These are player-only counts with no food or gauge. The park adds wildlife, vegetation, terrain, shadows and effects. Small mesh intersections can remain during tight folds and on rough or steep supports. Individual hairs, barbs and membrane veins use optical shading. The tests cover sampled poses and synthetic contacts. They cannot certify biological accuracy or every contact in the park.

## Park performance

Chromium and SwiftShader used a low preset with the wildlife and vegetation systems active. The mobile viewport measured 1024 × 768 CSS pixels. Each pair used the same camera, field of view, time of day and seed. The benchmark took off and held the animal in place 28 m above its starting location to keep the same park geometry on screen. Powered wing strokes and controller updates continued. Each sample used 20 simulation steps to settle the pose, three warmup frames, then twelve measured frames with synchronised pixel readback.

All entries run from previous to revised. The second run reversed the startup order. GL time is the mean WebGL timer result across the measured interval. Heap is the peak sampled JavaScript heap, excluding native and graphics allocations.

| Animal and startup order | Median ms | GL ms | Heap MiB | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flying fox, previous first | 293.9 → 307.9 | 292.0 → 310.4 | 69.0 → 69.4 | 29 → 29 | 183,488 → 183,936 |
| Cockatoo, previous first | 445.1 → 393.1 | 459.2 → 389.5 | 70.5 → 70.6 | 105 → 105 | 306,762 → 306,722 |
| Flying fox, revised first | 265.7 → 283.6 | 280.6 → 286.3 | 69.0 → 69.4 | 29 → 29 | 183,488 → 183,936 |
| Cockatoo, revised first | 403.8 → 410.2 | 413.8 → 416.8 | 70.4 → 70.6 | 105 → 105 | 306,762 → 306,722 |

The time when Playwright observed the running game was 5.81 → 13.85 s and 4.94 → 13.69 s in the two trials. The software GPU process used 3.8–3.9 CPU cores. The synchronised readbacks, software rasterisation and small sample make this a relative regression check. Physical GPU load, sustained 30 or 60 FPS and thermal headroom remain unverified.

An isolated CPU test in Node v24.22.3 exercised the actual flight controller, painted player pose and world matrices, excluding the park and renderer. Median time per update was 790.1 → 855.5 µs for the bat and 10.6 → 11.0 µs for the bird. Each test alternated the order of the builds across 15 measured runs of 180 updates after five warmups.

The observation time includes browser scheduling. In particular, the recorded time for the older build could precede completion of the first rendered frame. A separate six-launch check timed the game's own start flag and forced a pixel readback at the end of the first frame. Three fresh contexts per build gave the following medians.

| Navigation to | Previous | Current |
| --- | ---: | ---: |
| Game start flag | 3.91 s | 4.09 s |
| First completed WebGL frame | 11.26 s | 11.63 s |

The first-frame measurement includes shader compilation in SwiftShader and synchronisation. The coldest new launch took 13.43 seconds. An independent 31-frame default-pose world sample went from 483.3 to 516.7 ms median with 36 calls in both builds. The isolated bat Lab went from 100.0 to 100.1 ms at five calls. The extra detail has a small measurable cost in the bat controller. Its two wings share the existing draw batches, pose parameters and atlas. The cockatoo reuses the two existing morph channels. The paired runs show no extra draws and less than half a MiB change in sampled heap. These software runs fall short of the target frame rates. Sustained device performance remains an open gate.

## What passed

* **In the park** — Called, stepped along the branch in both directions, turned, took off, approached a branch, landed, banked and glided with both players. Feeding was checked separately in a real fig tree and a gum tree. The first meal consumed one use. Taking off during the second meal cleared the prop and left the resource count intact. An additional bark support check detected 115 intersections and a correction of about 4.1 mm at one test point.
* **Animation** — Ran paired Lab sequences across player and NPC detail levels. Tested contact, joint motion, grip, wingbeats, crawl, ground reach, transitions, pressed and released controls and reduced motion. Seeking the membrane and crest out of order reproduced 40 sampled deformation frames per animal with zero position or normal component difference.
* **Camera and rendering** — Checked 14 same-camera Lab comparisons, four in-park close-ups, photo mode, narrow and wide layouts, image download, visibility, foliage response and tree disposal. The offline studio loaded a local photo and the comparison MP4, advanced frames at six time intervals, switched lighting, materials and detail levels, displayed the skeleton and exported a PNG.
* **Progress and offline play** — Tested player selection, hidden-species records, daily retry, saved settings, the gameplay matrix, film, replay, tours, worker migration from the previous preview, 3D and 2D offline play and an isolated seven-species integration build.
* **Browser coverage** — Chromium touch checks loaded 58 pages in both orientations and reopened nine cached pages offline. An initial full-site run timed out on unrelated pages during concurrent software rendering. The full suite passed alone at the original deadlines. Linux desktop WebKit 26.5 passed the featured-species, pointer release, portrait, menu scroll and server-stopped restart checks.

## Physical checks still needed

Check sustained frame pacing, memory pressure and battery temperature in dense foliage, rain and long flights on representative physical phones and tablets. Verify touch release, photo zoom, orientation changes, worker updates and an airplane-mode restart on installed browsers. Review the body and joints at normal speed and in slow motion on both steep and narrow branches. Leave production unchanged pending visual acceptance and hardware results.

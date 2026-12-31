# Through Wild Eyes · Animal models and animation

**Status — local review candidate. Integration and release remain on hold.** The model code is frozen. The user has not designated an integration owner or supplied an approved Living Wild revision here. Hardware budgets, the combined build and the final sign-off remain open. No remote ref, production branch or hosted file was changed.

## Source and verification

| Item | Verified value |
| --- | --- |
| Repository / edition | jktaruc/offline-games · `through-wild-eyes-visual-overhaul/` |
| Published baseline | [Visual Overhaul](https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/) · `main` at `d2bc76bf51c52d8bc12e3fdf92f000a8bdbcd490` |
| Base build / park build | `ffbb1ae271` / `a67140162f` |
| Local branch | `feature/twe-visual-overhaul-wildlife-models` in an isolated worktree |
| Cockatoo and grip | `6f7c569f089a77ef1854373ba1eadf86465f850d` and `ae167de5036574cf6bcd1b2df7567a5465d2928d` |
| Frozen runtime including flying-fox | `f65de6fe0267f0cf857d3bf709b49cd87494318f` |
| Code and tests | `d6b8b161fa234e9a71637e442b97ed0857244d94` |
| Locally regenerated build | `cc7df2a2fd` using the same park build |
| Transfer head | The documentation-only child of the code and tests revision. The package README records its full Git object ID. Resolve the bundle with `git bundle list-heads animal-models.bundle`. |
| Approved integration SHA | Pending owner approval. No combined SHA exists. |

The served HTML, manifest and service worker matched the baseline checkout byte for byte. Their digests are in `evidence/tests/served-files.sha256`. The HTML loads the edition’s own JavaScript with a build query. The game imports the portrait factory, the painted rigs and the local GLB loader. The park, Three.js and world assets are read-only dependencies in a sibling directory. The root instructions and Pages workflow were reviewed. The repo publishes from main through its mobile gate. No alternate edition was substituted. This workspace contained no earlier uncommitted animal patch to port.

There is no dedicated Visual Overhaul finalizer or edition-specific test suite on this baseline. The pinned local test helper in the package redirects the existing Definitive edition stamping algorithm in memory, including both GLBs in manifest order. It reproduced the published baseline before generating the candidate in another disposable tree. It writes 81 own entries, 8 shared code entries and 80 shared asset entries. The tracked runtime source keeps the original stamp to avoid competing changes to imports. **Do not publish that unstamped source.** The owner must regenerate the final versions after reconciliation. Do not run the V3 finalizer for this edition.

## Review the two animals

Paths in the following tables are relative to the separate evidence package. The repo changes contain no screenshot binaries. Open the comparison PDF for selected pairs and the portrait video for synchronised baseline and revised pose sequences. The video uses an orbiting inspection camera and a moving cylinder. The game scene PNGs use Free Roam and its own camera and renderer.

| Species | Work to inspect | Images with the same filename under `evidence/rigs/before/` and `evidence/rigs/after/` |
| --- | --- | --- |
| Sulphur-crested cockatoo | Throat and nape contours bridge the head joint. Overlapping rows of white coverts follow the curved forearm and hand above the primaries and secondaries. The underside carries warmer shading. Changes to the crest tips, cheek lift, wing recovery and tail affect call, flight and landing. Opposing toes now close around a 12 mm radius twig and unroll on the ground. The existing curved bill, eye rig and painted atlas are retained. | `cockatoo-display.png`, `cockatoo-perch.png`, `cockatoo-glide.png`, `cockatoo-ventral.png`, `cockatoo-walk.png`, `cockatoo-feed.png` |
| Grey-headed flying-fox | Darker short fur follows the muzzle. The cheek fringe and russet collar meet under the grey head. The jaw, ear area, eyelids, whiskers and shanks read more clearly at close range. A small head correction counters the power stroke. Membrane pleats relax on recovery and flatten under load between anchored fingers. Directional transmission and sky light reveal the folds without emissive glow. Ankles follow the shank through flexion and claws relax into a hook after release. | `flyingfox-face.png`, `flyingfox-hang.png`, `flyingfox-glide.png`, `flyingfox-bank.png`, `flyingfox-feed.png`, `flyingfox-sleep.png`, `flyingfox-night.png` |

There are 19 pairs of 960 × 760 inspection frames. Use `sleep` for an explicit wrapped rest. The `wrap` fixture samples the natural day-roost timer and may show an awake animal. The bank framing can crop a wingtip. The isolated night fixture changes sky phase against a dark backdrop under test lights. Check the in-game colony for the actual night sky. The motion comparison runs a 60 Hz pose clock sampled at 20 fps. The bird’s feather edges separate most visibly in the glide and rain views. At normal chase distance both animals retain nearly the same footprint, and finer fur and feather work is subtle. The camera crops the top of the colony grip on both builds. Check the full grip in the hanging study.

The baseline supplied the skeletons, painted atlas, rig timing, existing authored idle keys, skinning, replay and species-specific behaviours. New contours, deformation and shader code were written for these assets. Visual references for identification were the [Australian Museum cockatoo account](https://australian.museum/learn/animals/birds/sulphur-crested-cockatoo/) and [NSW National Parks flying-fox account](https://www.nationalparks.nsw.gov.au/plants-and-animals/grey-headed-flying-fox). No reference photo, audio, animation or third-party geometry was imported. The motion is an artistic approximation, without motion capture.

## Exact ownership and contracts

All paths below are inside `through-wild-eyes-visual-overhaul/`.

| File | Scope |
| --- | --- |
| `js/models/painted-cockatoo.js` | Contours, feather rows, crest, cheek morph, wing and tail response, toe detail |
| `js/ronin-wildlife/grip.js` | Shared within this edition. Only the parrot minimum bend radius changes from 21 to 12 mm. |
| `js/models/painted-flying-fox.js` | Facial and coat contours, finger web, folds and wing response |
| `js/ronin-wildlife/fox-limb.js` | Limb ring orientation, knee and unloaded toe deformation |
| `js/ronin-wildlife/fox-motion.js` | Head motion while hanging, flying and returning to rest |
| `js/models/coat.js` | Shared material within this edition. Fox coat, shank and membrane branches only. |
| `js/portrait.js` | Edition-local dispatch to the two selected factories using skin availability. Other species retain their original paths. |
| `tests/animal-rigs.mjs` | Rig, branch, replay and family checks |
| `tests/portraits.cjs` | Matched views, explicit sleep, held-species smoke and motion capture |
| `tests/rig-endurance.mjs` | Deterministic long pose sequence and mesh checks |
| `docs/integration/animal-models.md` | This report |

- `cockatoo` and `flyingfox` remain the only playable IDs. No changes to objectives, resource placement, movement, stage definitions, camera, hit proxies, environment, shared park, NPC population, mobile input or menu. No renderer adapter is required.
- Preserve `portrait(scene, species, skins)`, `companionFox(scene, young)`, the returned `root`, `pose(state)`, exposure and optional skin/detail controls. The two internal model factories accept an optional fourth detail flag. Existing calls still work. Coordinates, metre units, offsets, ground origin, hang inversion, attachment points and animation channel counts are unchanged. The cheek morph uses the existing keyed feather channel. Tours reconstruct deformation from the existing pose data.
- Youth and parenting use the existing young rigs, chick heads and attached pup. No new life stages. The remaining five catalogue models were instantiated and posed only for regression coverage. There are no changes to those factories.
- Save key `twe-visual-overhaul-save`, schema **5**, and cache `twe-visual-overhaul-<build>-input2` are unchanged. No migration. Both records, settings, skills and life progress stay in the existing save. Test origins and profiles were isolated. No entry HTML, manifest, service worker, shared policy or generator edits in the branch.

## Asset and rendering budget

| Existing asset | Bytes before and after | Delta |
| --- | ---: | ---: |
| `eyes.webp` | 400,736 | 0 |
| `wildlife.webp` | 340,364 | 0 |
| `wildlife/cockatoo.glb` | 522,208 | 0 |
| `wildlife/flyingfox.glb` | 765,296 | 0 |

Zero new asset files, runtime packages, external requests, paid services or licence changes. Existing licence obligations are unchanged. Existing asset rights were not independently re-audited. The offline cache grew from 15,897,984 to 15,905,181 response-body bytes across 172 entries, a **7,197 byte** increase. The increase is code. Reapplying the patch at the pinned base and regenerating the build matched all 173 compared runtime and manifest files by byte. The offline worker counts URL entries separately, including two URLs for the park JSON. The inspection tools and evidence are separate from the offline manifest.

WebGL 2 remains the 3D requirement. The existing capability checks, user presets, dynamic resolution, shadow, culling and post-processing settings are retained. The default uses Low for constrained memory or core counts, otherwise Medium on mobile and High on desktop. Ultra remains opt-in. WebGPU has no measured benefit here and adds no requirement. Without WebGL 2 the existing explanatory message and 2D map route remain available.

| Preset | Visual behaviour | Verification |
| --- | --- | --- |
| Low | Painted unskinned bodies and lower sampling on the decorative layers. Same motor and contact channels. | Chromium phone and WebKit tablet layouts, real 3D frames, movement, recovery and offline switch |
| Medium | GLB bodies with the full hero detail. Existing dynamic detail can shed the outer skin range under pressure. | Six paired game scenes and preset tests |
| High | Detailed hero and the existing higher world preset. Missing GLBs select painted bodies. | Preset tests plus a forced two-asset failure on Chromium |
| Ultra | Full hero detail with the game's maximum world settings and ambient occlusion | Two paired game renders, full matrix and six flock models. Foliage issue below. |

### Isolated rig cost

Both revisions use one camera and the same test lighting. The cylinder is included only for resting views. These figures do not include the park.

| View | Baseline triangles | Candidate triangles | Draws before / after |
| --- | ---: | ---: | ---: |
| Cockatoo perched | 24,652 | 31,544 | 12 / 12 |
| Cockatoo glide | 26,880 | 45,484 | 14 / 14 |
| Flying-fox hanging | 25,072 | 32,396 | 6 / 6 |
| Flying-fox glide | 24,848 | 32,172 | 5 / 5 |

### Full game captures

Linux VM, Playwright 1.62.1, Chromium 158.0.8127.0, ANGLE over Vulkan SwiftShader, WebGL 2, pixel ratio 1. The Medium fixtures use 640 × 360, seed 99175, fixed poses, date, time, camera and weather. The pairs under `evidence/scenes/before/` and `after/` share the scene names below with a PNG extension. Camera, state, position, orientation, weather, time, preset and renderer assertions matched for **6/6** pairs. No WebGL errors. The screenshot run disabled service workers. Separate mobile tests used a real worker.

| Scene | Time | Ms before | Ms after | Calls before | Calls after | Triangles before | Triangles after | Change | JS heap B after |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| woodland | 09:30 | 63,822.3 | 75,370.6 | 195 | 195 | 603,652 | 617,436 | 13,784 | 96,624,399 |
| chase | 10:30 | 32,639 | 16,745.8 | 167 | 167 | 575,654 | 612,862 | 37,208 | 92,755,973 |
| storm | 16:30 | 24,658.5 | 20,586.8 | 199 | 199 | 747,080 | 784,288 | 37,208 | 88,931,938 |
| night-colony | 22:00 | 30,406.6 | 41,496.2 | 154 | 154 | 792,659 | 807,307 | 14,648 | 87,675,056 |
| riverbank | 16:00 | 13,377.4 | 33,223.6 | 217 | 217 | 673,613 | 688,261 | 14,648 | 91,333,631 |
| sky | 18:00 | 17,754.3 | 29,199.7 | 163 | 163 | 611,264 | 625,912 | 14,648 | 96,614,792 |

The three bird fixtures include three active flock members. The colony reports 10 near roost models, 682 distant entries and 3 flying NPCs. The renderer reported the same geometry counts and one additional texture on the candidate. In the six captures the median draw count stayed at 181. Median triangles increased from 642,438.5 to 657,086.5. Peak sampled JavaScript heap was 113,096,255 vs 96,624,399 bytes. These are snapshots, with garbage collection and other jobs active. They do not establish a memory improvement.

**Timing limitations.** Each scene contributes a single blocking GPU readback, including a cold first frame. Across those six captures the median elapsed time was 27,532.55 vs 31,211.65 ms and nearest-rank p95 was 63,822.3 vs 75,370.6 ms. Startup to ready was 53,412.7 vs 38,633.9 ms. These measurements include software rasterisation, shader compilation and VM contention. They cannot establish relative speed or sustained frame pacing on hardware.

### Ultra validation

The two matched 480 × 270 captures in `evidence/scenes/ultra-before/` and `evidence/scenes/ultra/` ran with ambient occlusion on, six active flock models and both skins available. Both cameras and world states matched, with zero reported WebGL or page errors. Visible green and white flecks affect trees on both baseline and candidate in this software path. A simple red < 40 and green > 240 threshold gives 1,158 vs 1,159 pixels in the two storm frames. Neither Medium storm frame has those saturated pixels. This is a pre-existing rendering risk for the owner to investigate on a real GPU. Vegetation and the environment renderer stayed unchanged.

| Scene | Draw calls, both | Baseline triangles | Candidate triangles | Increase | Blocking ms before / after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Storm, cockatoo | 577 | 4,443,557 | 4,517,973 | 74,416 | 121,370.7 / 168,928.5 |
| Sky, flying-fox | 559 | 4,163,133 | 4,192,173 | 29,040 | 60,944.1 / 101,713.2 |

With just two blocking samples per revision, the median was 91,157.4 vs 135,320.85 ms and nearest-rank p95 simply repeats the cold storm sample. Startup was 65,916.7 vs 60,254.9 ms. Maximum sampled **post-frame** JS heap was 129,975,917 vs 121,936,600 bytes. The candidate also sampled 139,442,623 bytes before the first frame. Decoded load totals were 12,907,858 vs 12,915,055 bytes. These small captures establish correctness under this software path only. Frame pacing, shimmering, pop-in and thermal headroom on the intended Ultra device remain open.

## Tests and evidence

Test scripts are in the edition or in the separate package. For the commands below set `G=through-wild-eyes-visual-overhaul`, run from the test checkout, and use Node 24.24.0 with the shared local Three.js distribution available. The package README has the server, browser and fixture commands. The extracted file named `evidence/compare.html` provides an interactive divider for all 27 pairs. All code tests used a clean, local environment. No player’s real data was read or modified.

| Check | Measured outcome |
| --- | --- |
| `node --test "$G/tests/animal-rigs.mjs"` | **8/8**. Skeleton isolation, full and fallback bodies, detail recovery, exposure, movement and rest states, food visibility, first-person hiding, replay geometry, twig release and young models. |
| `node --expose-gc "$G/tests/rig-endurance.mjs"` | **54,000/54,000** pose calls over 1,800 simulated seconds at 30 Hz. Two rigs present, one active at a time. Stable 65 nodes and 61,856 position vertices. Transforms and vertices sampled every second. Median and p95 for a CPU pose plus transform update were 0.161 and 23.392 ms under contention. Post-GC heap samples ranged from 13,829,752 to 14,412,032 bytes including a growing timing array. This is a short virtual-time run and cannot rule out longer-term leaks. |
| `tests/portraits.cjs` | **19/19** pairs plus two 76-frame tracks per revision. The separate `held` browser check posed **5/5** catalogue rigs for 60 steps each. Duck, ibis, possum, water dragon and kookaburra had finite transforms and positions. No playthrough or roster change. |
| `evidence/gates/matrix.cjs` | **160/160** starts and actions across four presets, covering **152** mode or chapter entries and **8** branch transfers. **16/16** assisted landings. Cockatoo home and hollow, flying-fox home and crèche. All seven sampled daily definitions, seeds and horizontal marker sets matched across presets. |
| `evidence/mobile/run.sh` | **92/92**. Chromium Low phone **36/36**, WebKit Low tablet **25/25**, Chromium High with both GLBs forced missing **13/13**, Chromium Low cross-origin iframe **18/18**. |
| `tools/controllers.cjs` in the package | Keyboard steering and flap, blur release, input focus, menu escape, land and call passed. Synthetic gamepad axes, dead zone, trigger edges, flap, ascend and release passed. No physical controller tested. |
| `tools/save-compat.mjs` in the package | A synthetic schema-5 two-animal save written by the published source was read and rewritten by the local revision and read again by the original. Records, positions, settings and chapter data matched. Only the edition key was written. |
| `python3 tools/check-mobile-touch-coverage.py` | Passed. 70 HTML pages classified, 58 protected, 2 build inputs and 10 non-game. |
| `python3 tools/sync-mobile-touch.py --check` | Passed. 58 playable entries, zero out of sync. |
| `node tests/mobile-touch.cjs` | **3/3** event fixtures and **58/58** two-orientation page checks with WebGL across retries (38 in the second batch and 20 in isolated browsers). A separate reduced-graphics pass covered **58/58** in one run. **9/9** default offline routes passed across retries with the host-dependent exception described below. No single uninterrupted all-games pass. |

### Repository gate and offline caveat

The first combined Chromium run used a constrained VM and 120-second navigation and readiness waits. The three event fixtures passed. Nine of the 58 pages loaded before a timeout entering the Bloomwater comparison page, followed by 48 interrupted navigations in the same tab. Offline checks had to run separately. The fallback gesture pass with WebGL disabled loaded all 58 pages, including Visual Overhaul. An unrelated font was missing in that sparse run and its tracked file was restored in the test checkout. The WebGL-enabled rerun used the original corpus and a fresh browser with more CPU available. It passed 38 pages, then timed out navigating to the Run Baboy Run v02 preview. This interrupted 19 subsequent navigations. The 20 affected pages were then checked with a fresh browser per page and the same source assertions. Results from these runs are listed separately above. Timeouts were extended without weakening assertions. These are local checks across reruns. A single clean workflow run remains an integration requirement.

The default offline list is separate from this edition’s full tests. The first seven games passed before the older park explorer timed out. The older Through Wild Eyes V3 then passed its isolated offline check with 136 entries. The park explorer passed on the workflow’s Python server with 104 entries, WebGL started and offline status confirmed. That covers **9/9** on at least one run each.

**Host-sensitive failure outside the changed edition.** On the stricter local server sending `Cache-Control: no-cache`, the unchanged explorer had 93 cached entries. Its worker precaches versioned modules but its entry module imports unversioned dependencies. Eight module requests received fallback HTML when the network was removed, and the 3D explorer failed to start. The Python server run succeeded with the extra entries. Recheck the explorer separately with HTTP cache disabled before a release. Visual Overhaul caches the shared module paths unversioned under its own namespace and passed with the origin shut down. The model branch changes neither worker nor the shared modules. Browser diagnostics are in `evidence/gates/`.

**Contact.** At a 36 mm radius test support, nearest mesh samples relative to the surface were −1.526 and −1.307 mm for the cockatoo and −1.058 mm on both flying-fox feet. The slight overlap falls within the fixture’s 3 mm tolerance. The same results held with the GLBs unavailable and after lowering detail. The 12 mm twig check verifies both curvature channels and release. This fixture covers a cylindrical support. Bark contours can vary. Assisted landings reached the selected motor anchor at zero distance. Low uses a different tree representation in the existing site sampler, so exact branch IDs vary with preset. No motor, reach, target or collision code changed.

**Motion boundaries.** The separate `tools/transitions.mjs` fixture compares 300 stationary-root steps per rig at 60 Hz. Across the exact release and landing frames the cockatoo head moved 2.19 and 13.16 mm, matching the baseline. At the same two boundaries the flying-fox head moved 0.09 and 0.15 mm. Its change of angle fell from 4.84° and 4.87° to 2.23° and 2.28°. The inversion still turns fast. The largest angular step in the wider release window rose from 17.28° to 18.42° and the catch window from 16.65° to 17.29°. Check those moments at phone frame rates. The sampled head transform cannot establish continuity for every feather, membrane or irregular branch.

**Coverage boundaries.** The matrix uses the game’s step function, holds the reflection map and suspends rasterisation after startup. It exercises Free Roam, Survival, Story, Discovery, Sandbox, five Life Story chapters per animal, Lab, Journey, Career, Daily, Tour and the fox river mode. It checks family attachment, chicks, crèche transfer and pup flight. These checks establish setup and selected routes. They do not complete every objective or assess difficulty. The mobile movement fixtures also cover climbing, feeding, calls, assisted glide and landing, fox skimming and legal Perch Run sites.

**Device emulation.** Chromium used a 390 × 844 phone viewport and 844 × 390 landscape. WebKit 26.5 used Playwright WPE build 2336 on Linux at 768 × 1024 and 1024 × 768. Its reported Apple GPU label is emulated. Both were software-rendered. The phone tests covered simultaneous steering and flap, in-game pinch with browser zoom at 1, release on blur, cancellation and resize, and a left-handed layout. Browser tests covered focus, scroll, larger text, subtitles and reduced motion. Full sessions loaded a real 3D frame before controlled stepping. Forced context loss invoked the existing recovery UI. With the HTTP server stopped, worker navigation reopened the hanging fox, retained both records and accessibility settings, switched to the perched bird and showed the 2D fallback on simulated WebGL failure. The missing-asset case tested fallback construction and movement with rasterisation suspended. It yielded 17 cockatoo meshes and 6 flying-fox meshes.

## Remaining decisions and checks

1. **Edition-only instruction for the integration owner.** Record the user’s graphics-first exception in scoped documentation. Ultra is the visual benchmark. iPad mini 4, iPadOS 15 and Safari 15 are best effort for Visual Overhaul. They are no longer mandatory gates for this edition. Existing policy elsewhere stays intact. No newly excluded device or browser was identified. The supported hardware/version list remains unverified.
2. **Review rendering on hardware.** Agree named modern iOS/iPadOS Safari, Android Chrome and desktop Chrome, Edge and Safari hardware. Repeat the matched scenes at native resolutions over at least 30 minutes of actual play. Track median and p95 frame time in equal windows, long frames, temperature or throttling where observable, peak and settled memory, input during interruptions, context recovery, skin changes, foliage fade, shadow acne, shimmer, occlusion, grip and branch transitions. Target sustained 30 fps on a suitable mobile preset and 60 fps on capable desktop High/Ultra. These remain goals. Revisit the extra cockatoo geometry if pacing fails. Validate the combined CPU and GPU budget.
3. **Existing geography issue.** No new location strings were added. Some pre-existing dusk objective text in `js/dusk.js` and fallback copy in `index.html` name the place. Have the gameplay or integration owner review those strings for the unnamed-location requirement. The model work left those conflict-sensitive paths alone.
4. **Integration dependency.** Obtain the approved Living Wild SHA and verify the same baseline and roster. Use an isolated integration branch at the pinned base. Record rollback points, apply approved models first, rerun the gates, then apply approved gameplay and rerun. Stop on a failed gate. Resolve conflicts selectively. Do not merge an environment branch. Test every new and existing applicable campaign, saves from both sides, seeds, daily targets, routes, branch and hollow contacts, touch, family, cache isolation, offline updates and the exact regenerated combined build. No production merge or deployment without explicit later permission.

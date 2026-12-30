# Wildlife review • Results and remaining checks

For newer evidence, see the [field review and WebKit results](FIELD-REVIEW.md). The network restrictions and pending reference comparisons below refer to the earlier run.

The original game was pinned at `73e82d7`. The follow-up starts from integration `9e4eb07`. The runtime source is `7f58a26` (Definitive test build `99b99ee52a`). The scoped preview candidate is `adb1e73`, build `2b2dc7beaf`. The review and tests are separate from the game payload. See [the species assessment](SPECIES-PASS.md) for individual changes, asset provenance and integration.

## What the renders show

The original painted player fox, cockatoo and duck already had distinctive faces. The clearest differences in the first two are visible in motion, at the perch and in the nearby bat population. The fox retains the rust collar and upside-down orientation. The cockatoo's separated toes reach under the inclined cylinder. The weighted ibis neck follows the bend through successive poses. The raised eye stripe and scale relief make the dragon more legible in profile. On the kookaburra, the cap and shoulder rows break up the previous smooth outline.

Visual review remains open. The possum shoulder and haunch joins are still apparent up close. The ibis has a distinct border at the base of the neck. The dog's legs, young birds, small prey and distant flocks remain stylised. A branch gauge does not establish a stable grip on every natural fork. A frozen roost instance cannot individually solve toe contact. A field comparison is needed before accepting proportions, motion or naturalism. The first benchmark was extended before that external review could take place.

### Model cost in the neutral lab pose

Values are triangles / draws. The NPC and player can use different geometry. The comparison includes the same action, neutral lighting and no contact gauge or skeleton. Each still frames its own subject. Footage shares a common camera. Hidden poses and texture allocations are outside these counts.

| Subject | Original | Revised | Revised mesh KiB |
| --- | ---: | ---: | ---: |
| Grey-headed flying fox | 16,236 / 5 | 18,536 / 5 | 840.1 |
| Grey-headed flying fox · NPC | 4,116 / 42 | 4,872 / 5 | 196.8 |
| Sulphur-crested cockatoo | 15,116 / 8 | 15,116 / 11 | 980.3 |
| Sulphur-crested cockatoo · NPC | 5,540 / 7 | 5,540 / 7 | 280.4 |
| Pacific black duck | 12,056 / 7 | 13,368 / 7 | 763.5 |
| Pacific black duck · NPC | 2,976 / 9 | 2,976 / 9 | 218.1 |
| Australian white ibis | 16,416 / 12 | 14,748 / 11 | 634.1 |
| Australian white ibis · NPC | 3,700 / 12 | 3,562 / 12 | 176.2 |
| Common brushtail possum | 15,656 / 21 | 17,424 / 15 | 652.4 |
| Common brushtail possum · NPC | 3,190 / 21 | 3,290 / 22 | 109.0 |
| Eastern water dragon | 6,638 / 22 | 11,260 / 21 | 366.5 |
| Eastern water dragon · NPC | 2,264 / 22 | 2,788 / 23 | 100.7 |
| Laughing kookaburra | 8,990 / 11 | 12,030 / 12 | 476.5 |
| Laughing kookaburra · NPC | 2,900 / 11 | 3,216 / 12 | 148.5 |
| Duckling | 792 / 1 | 2,016 / 1 | 61.2 |
| Cockatoo chicks | 304 / 4 | 1,460 / 2 | 43.6 |
| Kookaburra chicks | 672 / 12 | 1,782 / 3 | 53.7 |
| Walker’s dog | 520 / 11 | 2,896 / 11 | 90.4 |
| Roosting colony | 96 / 1 | 4,872 / 1 | 196.8 |
| Fly-out group | 5 / 1 | 26 / 1 | 1.8 |
| Worm | 80 / 1 | 448 / 1 | 11.9 |
| Beetle | 116 / 2 | 720 / 1 | 23.7 |
| Grasshopper | 112 / 3 | 704 / 1 | 22.1 |
| Skink | 256 / 7 | 1,078 / 2 | 33.1 |

The nearby flying-fox companion fell from 42 draws to 5. A shared, instanced near colony keeps the close animals at one draw in addition to the distant batch. The rendered geometry for the near group is much heavier than the original distant silhouette. Low caps this group at four and other settings at ten. The possum, ibis and dragon player each require fewer draws. The cockatoo spends three more on articulation. The dog, duckling and prey now carry more triangles, with fixed pool sizes. These tradeoffs require hardware review.

## Rendering measurements

Chromium 156 with ANGLE SwiftShader, four CPU cores and WebGL 2. All timing trials used separate sessions before parallel visual capture. The 960 × 600 CSS park captures used a fixed clock, pose, field of view, random seed, terrain samples and camera. Device pixel ratio was 0.64 on Low and 1 elsewhere. Third person uses the ibis and close view uses the hanging fox. The comparison script verified six matching camera pairs. Low and Medium used five readbacks each, High and Ultra three. Values in each pair run from original to revised.

| Scene | Mean ms | Draws | Triangles | JS heap MiB | Startup s | Transfer MiB | Revised GL ms | GPU process CPU cores |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low third person | 535 → 550 | 74 → 96 | 313,688 → 320,198 | 66.05 → 65.5 | 14.12 → 7.56 | 5.89 → 5.99 | 547.0 | 3.62 |
| Low close | 1116 → 1285 | 38 → 38 | 177,208 → 179,508 | 87.09 → 72.02 | 14.12 → 7.56 | 5.89 → 5.99 | 1284.4 | 3.64 |
| Medium third person | 1657 → 1890 | 108 → 114 | 666,954 → 658,550 | 101.06 → 92.14 | 18.71 → 14.20 | 6.61 → 6.71 | 1888.1 | 3.83 |
| Medium close | 2611 → 2714 | 191 → 192 | 661,643 → 667,893 | 68.39 → 79.46 | 18.71 → 14.20 | 6.61 → 6.71 | 2709.1 | 3.75 |
| High third person | 3918 → 4165 | 334 → 348 | 2,750,185 → 2,703,581 | 87.18 → 107.09 | 9.07 → 10.45 | 10.87 → 10.96 | 4140.6 | 3.8 |
| Ultra third person | 6744 → 6256 | 422 → 316 | 4,726,325 → 4,614,397 | 81.85 → 95.64 | 8.98 → 14.51 | 10.87 → 10.96 | 6252.3 | 3.82 |

GL timer queries include readback synchronization on the software renderer. The GPU subprocess figure measures host CPU time. No hardware GPU utilization, power or VRAM was measurable. Boot includes initialization and one localhost load per preset. The close view shares that same load. Heap is a JS snapshot and includes uncollected objects. The original and revised builds loaded 5.89 and 5.99 MiB respectively on Low. Count and time can change between launches with scene population, culling and software renderer contention. The Low and Medium third-person averages increased while Ultra decreased. There is insufficient evidence to sign off the speed targets.

### Live animation sample

Each session sampled 31 frame intervals after warm-up. The isolated fox used a 744 × 768 canvas. The Low colony used a 1024 × 768 tablet viewport and a 512 × 384 drawing buffer. The development server used private builds `5e06253dd7` and `a40e9c3971` with separate journal names. Peak heap is the largest sampled JS heap. Geometry and draw statistics are final-frame snapshots.

| Scene | Median ms | p95 ms | Peak JS heap MiB | Draws | Triangles | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline lab | 50.1 | 100.0 | 8.75 | 5 | 16,236 | 5 | 1 |
| Wildlife lab | 66.6 | 116.6 | 9.18 | 5 | 18,536 | 5 | 1 |
| Baseline world | 549.9 | 1499.9 | 59.42 | 32 | 183,943 | 56 | 22 |
| Wildlife world | 533.2 | 1066.6 | 67.28 | 37 | 205,529 | 54 | 21 |

The two camp medians are close over this short sample. The revised camp used five more draws and about 7.9 MiB more peak JavaScript heap. Neither scene demonstrates sustained 30 FPS. The film was sampled at a fixed simulation interval and cannot serve as a real-time performance test.

## Automated review

* Lab comparison passed for 24 rig and detail combinations with 143 action selections per build. Across 120 primary angle pairs all 24 had visible changes, nonempty frames and bounded silhouettes. Both 120-frame flying-fox sequences stayed in frame. The archive adds portraits, dusk, branch views and flight poses for 147 pairs in total.
* The 93-second silent comparison contains 24 clips. The capture checked for finite transforms and WebGL errors. Both halves of all 1,488 frames passed the viewport check. The encoded file decoded without errors. Gallery playback metadata, image decoding, the narrow layout and link to the Lab passed in Chromium. The portable Lab was loaded as HTML in a network-disabled context. A local screenshot and the generated test video exercised reference loading and stepping. Direct file navigation was blocked by cloud browser policy.
* Save import, migration, invalid input and isolation passed. Contact, stride, replay, first-person visibility, glide span, skin weights, segment reach, uneven ground, support slope, head tracking and disjoint near/far instance lists passed.
* Species and mode checks, both social flight states, launch from water, steering takeover, touch zoom, menu, the assisted river route, all seven guided tours, restoration, film entry and six display sizes passed. Accelerated paths skip some lighting updates. Mode entry is not full campaign completion.
* The staged preview and separately extracted ZIP passed combined lighting, wind, shadow, contact, grass, branch, wake, touch and warm offline checks. Source 3D and map fallback reopening passed. A cross-origin frame with denied storage retained temporary settings, launched the fox and released controls on cancellation.
* The two-tab trial held an update from `25ae4ae9d3` to `2b2dc7beaf`, then confirmed activation, unrelated cache preservation and offline restoration of generation 4, distance 9,876 and breezy weather.
* Static checks covered 57 source and 58 staged game entries with zero synchronization differences. The iOS 15 / Safari 15 syntax probe covered 80 scripts without a lowering difference. The flagged game calls to `.at()` refer to route and resource methods. The shared renderer guards video frame callbacks. A syntax scan cannot establish browser compatibility.
* Chromium 143 headless passed the full staged mobile suite in isolation. All 58 game entries loaded in both orientations, including the scoped preview. The harness passed rapid tap, multitouch, pinch, rotation reset, menu input and cross-origin checks. All nine configured offline targets reopened. The separate preview trial covers this project's new build. An initial concurrent run timed out on unrelated entries during software recording. The successful rerun used the same checks and timeouts.
* Both manifests resolve all 159 resources. Vegetation sources are unchanged after accounting for import query strings. The preview input, worker implementation and save source match the preceding preview byte for byte.

The standalone vegetation fixture checked 9,163 contacts across eight locations. Geometry and texture counts were stable across the test and fell on disposal. Cache, journal and worker tests passed. The public, beta, V3 and development editions all launched in the comparison harness. Only V3 and Definitive expose the current rendering counters. The separate mobile gameplay suite exercised both orientations, release and persistence.

### Preview and live scope

The reference site checkout at `842e64b` and the staged candidate at `adb1e73` differ in 51 files under `through-wild-eyes-visual-overhaul/` only. Five are new wildlife modules and 46 include code and generated version updates. No production catalogue, service worker implementation, shared park, schema, gesture adapter or workflow update is part of this follow-up. Rebuilding the preview from the original runtime produced the identical Git tree `d6c0eae105d86525d8b03174ba860b2dd3225c48`.

The live verification applies to the **earlier** public build `25ae4ae9d3` at `842e64b`. All 69 preview files matched the deployment. The catalogue and 286 production and shared files matched the original `73e82d7` revision by SHA-256. A separate live test reopened the earlier game from its service worker with network requests blocked. This verification does not cover the new candidate.

## Remaining acceptance work

| Phase | Evidence | Open work |
| --- | --- | --- |
| 0. Audit | Baseline species and NPC register, multi-view PNG pairs, paired motion clips | Source age-appropriate field photos and video for each subject. The current network policy did not permit the wildlife reference collections. |
| 1–2. Shape and materials | Retained painted assets, new body contours, plumage rows, membrane, fur and scale response | Check scale and colour against field references. Review fur direction, wing folding, feather overlap, jaw pivots and limb seams in motion. |
| 3–5. Rigs and movement | Fox leg and membrane controls, bird grips, weighted neck and tails, quadruped stance and species poses | Full-body skinning is selective. Check forefoot slip, contacts in turns and climbs, wing transitions and small NPC silhouettes. |
| 6–7. Behaviour and habitat | Attention, individual timing, breathing, calls, existing social and feeding actions, shared wind, grass, sun, water and terrain | Observe longer groups. Close contact displacement follows the player. Flock and sleeping instance contacts remain approximate. |
| 8. First person | Species-dependent offsets and field of view, reduced motion and retained interpretation modes | Assess comfort on a device. No claim of scientific reproduction of animal vision. |
| 9. Inspection | Standalone Lab, inspection gauges, paired renderer, step controls, reference loading and exports | Obtain licensed reference material for final art review. |
| 10–11. Performance and quality | Software GL timings, heap and draw measurements, comparison tests | Physical GPU, memory and thermal profiling, Safari and Android device tests, motion and reference approval. |
| 12. Architecture | Shared rig, surface, contact, LOD and observation helpers and the existing independent species controllers | Keep the vegetation boundary and species-specific biomechanics during integration. |
| 13. Release | Candidate payload confined to the existing preview, two-tab update and offline restore | Public verification of this follow-up requires a separately approved preview deployment. No production release. |

### Hardware procedure

Targets iPad mini 4; physical-device testing pending. The WebKit package was unavailable and the browser download returned HTTP 403. This run did not exercise a physical device, Safari, an installed PWA or an itch upload.

1. Record the device, OS, browser, power mode, build, viewport and preset. Use iPadOS 15.8.x Safari at 768 × 1024 and 1024 × 768, Android Chrome and a current desktop. Run the two revisions on the same device in fresh preview profiles.
2. Start with Low. Inspect one cold start, one warm start, a 15-minute camp and flight session, a duck water exit, a dragon bank run and a cockatoo landing. Repeat the same route after warm-up. The existing preview accepts `?q=low&autostart=1&bench=1` for a short cockatoo and flying-fox course. Collect independent frame traces for sustained performance.
3. Measure median and p95 frame time, 1% lows, stalls, GPU utilization and frame time, working set, texture residency and thermal behaviour using the device profiler. The 30 and 60 FPS targets correspond to 33.3 and 16.7 ms budgets. Record dynamic resolution changes.
4. Try simultaneous stick and flap, interruption, orientation changes, editable controls, scrolling, saved state and reopening in airplane mode. Repeat in the installed app. Leave two tabs open through an update and verify that the old one remains playable.
5. For each animal record a source URL, creator, licence, age, view, gait, observed proportions, support type, first contact and release frames, differences found, changes and review outcome. Use the private Lab to compare media locally. Keep a hold on visual acceptance wherever references, movement checks or device results are missing.

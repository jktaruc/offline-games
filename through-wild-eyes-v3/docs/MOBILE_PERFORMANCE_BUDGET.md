# Mobile performance budget

**Target:** 30 fps or better on a representative modern phone (for example an iPhone 13–15) on the Medium preset. This
has **not yet been measured on a physical phone**. Every number below comes from headless Chromium using SwiftShader,
which renders on the CPU with 2 cores. Those numbers show draw-call and triangle cost and relative changes, not device
frame rates.

## Older iPads and iPhones (iPadOS / iOS 15)

The 3D engine (three.js r187) is down-levelled with esbuild to Safari 15 syntax, because class static blocks need Safari 16.4. Without that, Safari 15 shows the 2D map fallback instead of starting.

Safari 15 and older start on **Low**: player cockatoo at `detail 0.6`, 2 AI cockatoos, 350 camp bats, no shadows or grass, and dynamic resolution. Safari does not report device memory, so this rule goes by browser version.

The iPad mini 4 (A8, 2 GB, 2015) is far below the target device. Expect Low quality and modest frame rates, and Safari may reload the tab under memory pressure. **It has not been tested on a real iPad mini 4.** Please run `?bench=1&autostart=1` on it.

## How to measure on a phone

1. Open https://jktaruc.github.io/offline-games/through-wild-eyes-v3/?bench=1&autostart=1 on the phone.
2. Don't touch the screen for about 70 s. The game flies the cockatoo, then the flying-fox, round the Flight Lab
   course.
3. A results sheet shows the median fps and the 1 % and 5 % lows for each species, plus the preset, pixel ratio,
   screen, draw calls and triangles.
4. **Copy results** puts the JSON on the clipboard. The result is also kept in `localStorage['twe-v3-bench']`.
5. Add `&q=low` or `&q=high` to the address to test other presets.

## Budgets per preset

The world budgets are inherited from v3 (see `parramatta-park-v3/docs/PERFORMANCE_BUDGET.md`). Wildlife adds:

| Item | Low | Medium | High | Ultra | Notes |
|---|---|---|---|---|---|
| Player animal | 1 | 1 | 1 | 1 | Cockatoo 33k triangles (Low: about 13k at detail 0.6); flying-fox 4k (its membrane is rebuilt every frame, 2 × 14 vertices) |
| Food visuals | about 3.4k instances, about 11 draw calls | same | same | same | Blossom, figs, seed heads, gum nuts, water plants, bins, sticks, worm casts; plus one scent-glow point cloud. Blossom and figs use 20-triangle flowers since Phase 9 (they had been 80, and 3,072 blossom flowers alone were 245k triangles, drawn everywhere in the park) |
| AI cockatoos | 2 | 3 | 5 | 6 | 8.3k triangles each; 4× fewer updates beyond 120 m; hidden beyond 250 m |
| AI ducks (Phase 6) | 2 | 3 | 4 | 5 | 5.4k triangles each; 3× fewer updates beyond 100 m; hidden beyond 220 m. The player duck is 25.5k |
| AI water dragons (Phase 7) | 2 | 3 | 4 | 5 | 2.3k triangles each; hold still beyond 120 m when basking; hidden beyond 140 m. The player dragon is 6.6k |
| AI kookaburras (Phase 7) | 2 + 1 | 3 + 1 | 3 + 1 | 4 + 1 | family plus one neighbour; 4.2k triangles each; 3× fewer updates beyond 110 m; hidden beyond 240 m. The player kookaburra is 13.3k |
| Prey (Phase 7, kookaburra only) | up to about 50 simulated, ≤ 40 m drawn | same | same | same | Tiny pooled meshes and up to 11 rings; about 0.2 ms per frame in Chromium on the test machine (desktop, not a phone) |
| AI possums (Phase 7) | 2 | 3 | 4 | 5 | 3.2k triangles each; hold still beyond 120 m; hidden beyond 160 m; curled up (body hidden) by day. The player possum is 15.7k |
| AI ibis (Phase 7) | 3 | 5 | 6 | 8 | 5.5k triangles each; 3× fewer updates beyond 100 m; hidden beyond 230 m. The player ibis is 23.9k |
| Bins, sticks, worm casts (Phase 7) | up to 7 bins, 8 stick piles, 14 cast mounds; a few small meshes each | same | same | same | Placed once per day |
| Water rings and spray | ≤ 48 rings and ≤ 160 drops, 2 draw calls | same | same | same | |
| Camp roost | 350 instances, 1 draw call | 700 | 700 | 700 | 112 triangles each; hidden when the animal is more than 420 m from the camp (Phase 9), where they are below a pixel |
| Bridges (shared park) | 3 meshes | 3 | 3 | 3 | Phase 9: the shared park's ~600 bridge boxes are merged at runtime into one mesh per material (they had cost up to 96 draw calls for about 1,150 triangles). The shared files are unchanged |
| AI animal shadows | — | within 35 m | within 35 m | within 35 m | Phase 9: an AI animal is 11–16 meshes, each drawn again into the shadow map; beyond 35 m its shadow is a few pixels, so it no longer casts one |
| Fly-out bats | ≤ 120 instances, 1 draw call | same | same | same | Only at dusk and at night |
| Branch-site queries | grid lookup ≤ ~40 trees × 28 sites | | | | Only while flying (one nearest-site query per frame) |
| Shadows, grass, AO | as v3 | | | | |
| Dynamic resolution | on | on | off | off | Holds about 33 ms per frame by scaling the pixel ratio (0.55 minimum) |
| Rain (storms only) | 500 line segments, 1 draw call | 1,100 | 1,800 | 1,800 | Hidden when it is not raining |
| People and dogs (Phase 5) | up to 6 picnickers, 2 walkers and dogs, 2 joggers, 2 crew | same | same | same | Shared v3 person model; hidden and not animated beyond 230 m |
| Ecology and AI flock (CPU) | measured by the test suite on each run | | | | One threat list per frame; utility decisions only when a bird's rest timer runs out |

## Measured (software renderer, headless Chromium)

| Scenario | Preset | Viewport | Draw calls | Triangles | Textures | JS heap |
|---|---|---|---|---|---|---|
| Flying-fox hanging in the camp at dusk | Medium | 1200×720 | 106 | 317,499 | 30 | 65 MB |
| `?bench=1` (both species, Flight Lab) | Low | 390×844 @2x (pixel ratio settled at 0.55) | 60 | 230,444 | — | — |

On the software renderer, the benchmark ran at a median of 10.7 fps for the cockatoo and 12.0 fps for the flying-fox.
That CPU-rendering figure is a baseline for comparisons, not a phone result.

## Phase 9 measurements (emulated)

Every figure here is **emulated**: headless Chromium with SwiftShader, which renders on 2 CPU cores. **Nothing has been
measured on a physical phone or iPad yet**, including the target iPad mini 4. Use the draw calls and triangles to compare
presets and changes. The frame rates show the CPU renderer's pixel fill, not a device's; they barely move with draw calls.

Method (`python3 tools/twe/perf_baseline.py`): for each viewport and preset, load over a throttled network (10 Mbit/s,
100 ms), then measure 20 s of real frames in two scenes:

- **Flight:** the built-in benchmark (`?bench=1`), the cockatoo round the Flight Lab course with wildlife off.
- **Busy:** Sandbox with busy wildlife and busy people, the cockatoo on the open lawns.

Draw calls and triangles count every pass of one frame (shadows and post-processing). Before Phase 9 the tool read only the
last pass, so High's earlier counts are missing.

| Viewport | Preset | Load (s) | Flight: draw calls | Flight: triangles | Busy: draw calls | Busy: triangles |
|---|---|---|---|---|---|---|
| Desktop 1280×720 | Low | 6.7 → 6.8 | 182 → 141 | 517k → 329k | 145 → 197 | 528k → 350k |
| Desktop 1280×720 | Medium | 7.3 → 7.5 | 398 → 245 | 895k → 677k | 282 → 299 | 896k → 698k |
| Desktop 1280×720 | High | 11.0 | 576 | 2.73M | 738 | 3.05M |
| Phone 390×844 @3x | Low | 7.1 → 8.8 | 111 → 45 | 519k → 312k | 134 → 53 | 518k → 303k |
| Phone 390×844 @3x | Medium | 8.2 → 7.7 | 254 → 139 | 838k → 606k | 155 → 151 | 796k → 598k |
| Phone 390×844 @3x | High | 11.1 | 352 | 2.04M | 604 | 2.02M |
| iPad 1024×768 @2x | Low | 7.1 → 8.6 | 121 → 110 | 506k → 308k | 219 → 176 | 554k → 354k |
| iPad 1024×768 @2x | Medium | 7.3 → 7.4 | 378 → 213 | 865k → 646k | 243 → 291 | 865k → 686k |
| iPad 1024×768 @2x | High | 11.7 | 580 | 2.28M | 474 | 2.99M |

The busy scene's draw calls rose in some runs: since the fix below, animals far from the camera move into view instead of
standing frozen where they were, and what is in view varies from run to run. Frame rates on the CPU renderer were 0.3–15 fps
before and after.

What was found, by hiding each part of the scene in turn and measuring what went away:

- **Blossom flowers** were 245,760 triangles in one always-drawn batch: 43% of the Low frame at the lawns. Now 20-triangle
  flowers; they look the same at feeding distance (before/after screenshots compared).
- **The flying-fox camp roost** (39k triangles on Low) was drawn from anywhere in the park. Now hidden beyond 420 m.
- **The shared park's bridges** took up to 96 draw calls for about 1,150 triangles. Now merged into 3 meshes at runtime.
- **AI shadows:** each AI animal drew its 11–16 meshes again into the shadow map, even 75 m away. Now only within 35 m
  (Medium: 235 → 195 draw calls at the lawns).
- **A bug:** AI ducks, ibis, kookaburras and cockatoos more than 100–120 m from the camera froze in place, all but the first
  of each group, and were still drawn where they had frozen (kookaburras 380 m away cost 30 draw calls). Fixed.

Still heavy, for the next round: High (2–3 million triangles; desktop only); the shared park's street furniture, one
85k-triangle mesh that the game does not own; and the AI animal models themselves, still 7–16 draw calls each. An iPad mini 4
(A8, 2 GB) should start on Low, which is now about 300k triangles and 45–180 draw calls.

## Phase 10: animal vision cost (emulated)

Render time of one frame in the flying-fox night flight scene, median of 12 frames each followed by a 1-pixel read to wait
for the GPU (headless Chromium, software rendering). Off is the mean of a run before and after.

| Viewport | Preset | Drawing buffer | Off (ms) | Vision on (ms) | Extra |
|---|---|---|---|---|---|
| Phone 390×844 @3x | Low | 331×717 | 35.3 | 37.2 | +1.9 ms (5%) |
| Phone 390×844 @3x | Medium | 585×1266 | 96.0 | 103.7 | +7.7 ms (8%) |
| iPad 768×1024 @2x | Low | 652×870 | 76.6 | 82.4 | +5.9 ms (8%) |
| iPad 768×1024 @2x | Medium | 1152×1536 | 221.9 | 244.5 | +22.6 ms (10%) |

The pass costs one framebuffer copy and one full-screen shader with two texture reads. On a real GPU it should cost a
smaller share, but that has not been measured; dynamic resolution lowers the pixel ratio if the frame rate drops.

## Phase 10: riverfront cost (emulated)

Same timing method. Looking east from the lawns, the riverfront adds nothing (it is beyond the view): Low 136 draw calls either
way, Medium 152. At the riverfront itself (a flying-fox 40 m up beside the museum):

| Preset | Without (calls / triangles / ms) | With (calls / triangles / ms) |
|---|---|---|
| Low | 67 / 160k / 29.6 | 87 / 214k / 72.8 |
| Medium | 101 / 305k / 47.6 | 121 / 359k / 100.7 |

The time roughly doubles because the buildings fill the screen where the view without them is mostly sky; the software
renderer pays for every pixel. A real GPU should pay less for large flat walls, but that has not been measured.

## Loading

Through Wild Eyes downloads its own code (about 120 KB) plus the shared v3 world. The world is about 12.6 MB for all
presets together; a session downloads only its preset's texture set. Loading has:

- real progress, by bytes;
- a 30 s timeout per asset with 3 retries;
- a 20 s no-progress watchdog that offers Retry and Low quality;
- a failure screen with Retry, Low quality and a 2D map, and (since Phase 9) a plain-language line saying what to do, including when the device is offline, above the technical details;
- a WebGL 2 check that falls back to the 2D map;
- context-loss handling (the animal's position is saved).

The test suite checks a transient failure (retried), a permanent one (failure screen), a stalled download (Retry and Low
quality appear after the 20 s watchdog) and a game file that fails to download (failure screen with the hint).

The service worker precaches this game's files and the shared world for offline play. Its cache name changes when
either this game or v3 changes. The page itself is fetched network-first, so a new build is picked up at once.
Every import between this game's own modules carries `?v=<build>` (stamped by `tools/twe/finalize.py`), so a
browser or offline cache can never mix files from two builds. Shared v3 modules stay unversioned, because each must
keep a single URL (two URLs for three.js would load it twice); a change to shared v3 code therefore also needs a new
build id, which `finalize.py` already includes.

## Known costs and next optimisations

- **The player cockatoo is heavy** at 33k triangles. A medium-detail version (about 15k) could be used on Low and
  Medium; tests show `detail = 0.6` still looks close-up-acceptable.
- **The flying-fox wing rebuild** recomputes normals each frame. It is cheap at 28 vertices, but should be skipped when
  the bat is off-screen.
- **Leaf fade** adds a distance test in the leaf fragment shader. That is negligible on desktop; check it on phones.
- **AI flock in flight** runs nearest-site queries; when this grows, throttle them to once every 0.25 s.
- **Life Story companions (Phase 4)** add at most 3 extra animals at a time, drawn at `detail = 0.5`, plus a few
  hollows, rings or one walking person. They are removed when the chapter ends. Their cost has not yet been measured on
  a phone.
- **Branch sites:** trees now keep up to 48 sites (was 28). Sites are placed per tree on demand, so this costs a little
  more memory near the animal, not more draw calls.

# Mobile performance budget

**Target:** 30 fps or better on a representative modern phone (for example an iPhone 13–15) on the Medium preset. This
has **not yet been measured on a physical phone**. These measurements come from software rendering. Device frame rates require hardware tests.

## Phase 9 baseline · 26 December 2026

All figures in these tables are **emulated**. Playwright Chromium 131.0.6778.0 ran ANGLE Vulkan SwiftShader on a CPU. Desktop was 1280 × 720 at DPR 1, phone 390 × 844 at DPR 2 and iPad 768 × 1024 at DPR 2. No physical phone, iPad mini 4 or hardware GPU was available. Physical performance and the 30 FPS goal remain unverified.

Each row uses a new browser context, service workers blocked, local HTTP and an auto-started cockatoo in Free Roam. Playable time starts at navigation and ends after a synchronous pixel read from the first rendered gameplay frame. This includes GPU work up to that read, excluding any time a person would spend picking an animal. Frame time is the median interval between actual animation callbacks for frames 5 to 16. FPS is 1000 divided by that median. Calls and triangles include all render passes. Memory is the precise Chromium used JS heap sampled at frame 16, excluding GPU allocations and other browser processes. Busy is a second sample, frames 3 to 8 after starting Sandbox with busy wildlife. One cold run per row is directional evidence, especially for load time and garbage collection. It is a short rendering probe, not a sustained device benchmark.

Reproduce from the repository root with Python Playwright installed. Pass a Chromium executable and a fresh output file to `python3 tools/twe/profile.py /path/to/chromium /tmp/twe.jsonl`. Keep raw runs outside version control.

### Before · build 33b5952bcc

| Emulated viewport | Preset | Frame ms | FPS | Playable s | JS heap MiB | Calls | Triangles | Busy ms | Busy calls |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop (emulated) | low | 535.8 | 1.87 | 3.50 | 63.3 | 125 | 511,058 | 565.5 | 149 |
| desktop (emulated) | medium | 1306.3 | 0.77 | 4.14 | 65.6 | 332 | 1,014,514 | 1329.1 | 371 |
| desktop (emulated) | high | 2403.5 | 0.42 | 5.04 | 78.8 | 806 | 3,724,025 | 2426.5 | 892 |
| phone (emulated) | low | 250.0 | 4.00 | 2.96 | 62.1 | 90 | 494,304 | 229.5 | 114 |
| phone (emulated) | medium | 1199.8 | 0.83 | 3.80 | 66.0 | 200 | 912,446 | 1190.6 | 200 |
| phone (emulated) | high | 2694.9 | 0.37 | 5.33 | 79.1 | 548 | 2,767,673 | 2754.2 | 548 |
| ipad (emulated) | low | 433.4 | 2.31 | 2.88 | 56.4 | 103 | 500,120 | 406.0 | 127 |
| ipad (emulated) | medium | 2843.6 | 0.35 | 3.70 | 64.9 | 246 | 953,702 | 2787.6 | 246 |
| ipad (emulated) | high | 6026.7 | 0.17 | 6.72 | 78.0 | 626 | 3,071,865 | 6272.5 | 626 |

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
| Food visuals | about 3.4k instances, 4 draw calls | same | same | same | Blossom, figs, seed heads, gum nuts; plus one scent-glow point cloud |
| AI cockatoos | 2 | 3 | 5 | 6 | 8.3k triangles each; 4× fewer updates beyond 120 m; hidden beyond 250 m |
| AI ducks (Phase 6) | 2 | 3 | 4 | 5 | 5.4k triangles each; 3× fewer updates beyond 100 m; hidden beyond 220 m. The player duck is 25.5k |
| AI water dragons (Phase 7) | 2 | 3 | 4 | 5 | 2.3k triangles each; hold still beyond 120 m when basking; hidden beyond 140 m. The player dragon is 6.6k |
| AI kookaburras (Phase 7) | 2 + 1 | 3 + 1 | 3 + 1 | 4 + 1 | family plus one neighbour; 4.2k triangles each; 3× fewer updates beyond 110 m; hidden beyond 240 m. The player kookaburra is 13.3k |
| Prey (Phase 7, kookaburra only) | up to about 50 simulated, ≤ 40 m drawn | same | same | same | Tiny pooled meshes and up to 11 rings; about 0.2 ms per frame in Chromium on the test machine (desktop, not a phone) |
| AI possums (Phase 7) | 2 | 3 | 4 | 5 | 3.2k triangles each; hold still beyond 120 m; hidden beyond 160 m; curled up (body hidden) by day. The player possum is 15.7k |
| AI ibis (Phase 7) | 3 | 5 | 6 | 8 | 5.5k triangles each; 3× fewer updates beyond 100 m; hidden beyond 230 m. The player ibis is 23.9k |
| Bins, sticks, worm casts (Phase 7) | up to 7 bins, 8 stick piles, 14 cast mounds; a few small meshes each | same | same | same | Placed once per day |
| Water rings and spray | ≤ 48 rings and ≤ 160 drops, 2 draw calls | same | same | same | |
| Camp roost | 350 instances, 1 draw call | 700 | 700 | 700 | |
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

## Loading

Through Wild Eyes downloads its own code (about 120 KB) plus the shared v3 world. The world is about 12.6 MB for all
presets together; a session downloads only its preset's texture set. Loading has:

- real progress, by bytes;
- a 30 s timeout per asset with 3 retries;
- a 20 s no-progress watchdog that offers Retry and Low quality;
- a failure screen with Retry, Low quality and a 2D map;
- a WebGL 2 check that falls back to the 2D map;
- context-loss handling (the animal's position is saved).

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

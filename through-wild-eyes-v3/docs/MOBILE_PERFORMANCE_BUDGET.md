# Mobile performance budget

**Target:** 30 fps or better on a representative modern phone (for example an iPhone 13–15) on the Medium preset. This
has **not yet been measured on a physical phone**. Every number below comes from headless Chromium using SwiftShader,
which renders on the CPU with 2 cores. Those numbers show draw-call and triangle cost and relative changes, not device
frame rates.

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
| Player animal | 1 | 1 | 1 | 1 | Cockatoo 33k triangles; flying-fox 4k (its membrane is rebuilt every frame, 2 × 14 vertices) |
| AI cockatoos | 2 | 3 | 5 | 6 | 8.3k triangles each; 4× fewer updates beyond 120 m; hidden beyond 250 m |
| Camp roost | 700 instances, 1 draw call | same | same | same | |
| Fly-out bats | ≤ 120 instances, 1 draw call | same | same | same | Only at dusk and at night |
| Branch-site queries | grid lookup ≤ ~40 trees × 28 sites | | | | Only while flying (one nearest-site query per frame) |
| Shadows, grass, AO | as v3 | | | | |
| Dynamic resolution | on | on | off | off | Holds about 33 ms per frame by scaling the pixel ratio (0.55 minimum) |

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
either this game or v3 changes.

## Known costs and next optimisations

- **The player cockatoo is heavy** at 33k triangles. A medium-detail version (about 15k) could be used on Low and
  Medium; tests show `detail = 0.6` still looks close-up-acceptable.
- **The flying-fox wing rebuild** recomputes normals each frame. It is cheap at 28 vertices, but should be skipped when
  the bat is off-screen.
- **Leaf fade** adds a distance test in the leaf fragment shader. That is negligible on desktop; check it on phones.
- **AI flock in flight** runs nearest-site queries; when this grows, throttle them to once every 0.25 s.

# Public beta 19.0 · Release verification

Baseline: [Phase 18 at 00cd8da](https://github.com/jktaruc/offline-games/tree/00cd8dab41ef6319d899b66d80c1372d09b5b8cc/greed-and-graves-18). Linux x86-64, Node 24.22.3, Playwright 1.62.1, headless Chromium 156.0.8078.79. All phone and tablet results use emulation.

## Performance

One sequential sample per row, audio enabled, Classic → Elite Encounters at 1×. Both builds ran the same fight to 20,450 simulated milliseconds and delivered 102 Dragon fire damage. The harness counts calls to the battle renderer between first and last live draw. The p95 gap is the 95th percentile of intervals between those calls. Ready time includes serving a locally intercepted document, browser parsing and art preparation.

| Viewport | Phase / quality | Draws/s | p95 gap | Mean render time/draw | Art ready |
|---|---|---:|---:|---:|---:|
| 390 × 844 | 18 Medium | 29.0 | 45 ms | 9.60 ms | 6.89 s |
| 390 × 844 | 19 Medium | 55.5 | 26 ms | 2.80 ms | 5.85 s |
| 390 × 844 | 19 Low | 29.8 | 39 ms | 2.53 ms | 4.54 s |
| 1366 × 768 | 18 Medium | 26.0 | 62 ms | 3.40 ms | 6.30 s |
| 1366 × 768 | 19 Medium | 45.7 | 36 ms | 2.35 ms | 4.20 s |

The faster draw rate increases total work on some devices. For example, desktop time in the renderer rose from 2.83 to 3.42 seconds across the fight, while cost per draw fell. Low trades some detail and animation density for steadier pacing.

| Total JavaScript time across fight, ms | Simulation | Audio scheduling | Torches | Dust |
|---|---:|---:|---:|---:|
| Phone 18 Medium | 111 | 130 | 190 | 26 |
| Phone 19 Medium | 128 | 164 | 255 | 62 |
| Phone 19 Low | 111 | 146 | 3 | 6 |
| Desktop 18 Medium | 101 | 133 | 124 | 26 |
| Desktop 19 Medium | 98 | 151 | 201 | 35 |

[Raw profile](evidence/profile.jsonl) measures the simulation play call, main audio scheduler and hit selection, and the torch and dust passes inside rendering. GPU presentation, audio thread mixing and network download times are outside those measurements. Samples preceded final build-placement and Skeleton cue refinements. Separate [visual traces](evidence/visual.txt) include screenshots, lab work and concurrent tests, so their rates differ.

## Results

| Checks | Observed outcome |
|---|---|
| [Campaign matrix](evidence/balance.txt) · [17C control](evidence/before.txt) | Recorded CSVs reproduced exactly. Phase 19 held 5,978/7,800 (76.6%), identical to 18. 13 plans × four maps × ten seeds × 15 waves. |
| [Campaign progression](evidence/simulate.txt) | 12,600 corridor invasions matched. 19 full 15-wave clears with reloads after every wave, including a 45-renown run. Retry, repeated settlement, new campaign, credit ceiling and six Phase 16 saves passed. |
| [Regression](evidence/regression.txt) · [Elite](evidence/elite.txt) · [Dragon](evidence/dragon.txt) | 13 monster specials, traps, terrain, orders, all rewards, refund cycles, patrols, unlock gates, legal placements, occupied dodge exclusions and 400 paired Dragon cases passed. Classic, Daily, Roguelite, Endless and Sandbox checks passed. |
| [Migration and tactics](evidence/tactics.txt) | All 15 checkpoints each from Phase 17C and 18 migrated and reloaded, keeping source keys intact. 23 embedded image hashes matched. |
| [Browser](evidence/browser.txt) · [Report](evidence/report-test.txt) | Real localhost worker installed, served offline reload and Showcase. Waves 1, 3 and 15, reports, chapter transition, victory reload and other mode briefings passed. Balance filters and sizing passed. |
| [Showcase](evidence/showcase.txt) · [Extra poses](evidence/extra.txt) | All 17 fights cycled with live rendering. Isolation, pause, restart, exit, patrol, retreat and Dragon defeat passed. |
| [Audio](evidence/audio.txt) | Nonzero Web Audio samples, ability cue selection for all species, device and outcome scheduling, and suspend/resume on simulated visibility events passed. |
| [Beta browser checks](evidence/beta.txt) | Touch tutorial reached Invade in under four seconds of automated input. Report, second trap, campaign handoff, touch pan, pinch, cancellation, reduced motion, volume persistence, quality options, GG2 import/export, malformed code, manual save/load and a mid-battle refresh passed. |
| [Release archive](evidence/packaged.txt) | ZIP integrity and exact game bytes checked. A cross-origin iframe loaded the extracted HTML, then completed Classic offline and opened the report without external assets. |

The editor and arsenal checks covered 320×568, 375×667, 390×844, 430×932, 768×1024, each reversed, and 1366×768. See the [desktop menu](evidence/menu1366.png), [mobile menu](evidence/menu390.png), [desktop editor](evidence/editor1366.png), [320 px editor](evidence/editor320.png), [landscape editor](evidence/editor844.png), [arsenal](evidence/arsenal390.png), [settings](evidence/settings.png), [chapter result](evidence/receipt3.png) and [victory](evidence/victory.png).

## Known limitations

* Neither physical devices nor Safari were tested. The iframe check uses a local test host. No upload to itch.io was performed. Real mobile autoplay, speaker balance, notches, browser chrome, thermal throttling and long-session battery use still need device testing.
* Automated input verifies reachability. The three-minute target needs first-time human playtesting. No listening panel or human balance study was performed.
* Crowded bends can still compress silhouettes. Large grids at 320 px need zoom for accurate placement. A narrow corridor may leave space above and below it. Dragon pursuit can stop at a tight turn. The existing wave 7 and 14 difficulty spikes remain.
* The initial HTML is about 15.5 MB before transfer compression. Offline caching requires a successful first top-level visit and available storage. Browser privacy settings, origin changes, eviction and private browsing can affect saves. Refresh restarts preparation at the last saved checkpoint.
* No nonterminating battle or duplicated progression was observed in these finite cases. They cannot rule out every layout or concurrent-tab edit. Avoid playing the same save in two tabs.

## Reproduce

Keep the Phase 16, 17C and 18 sibling directories. Use Node, Playwright, Chromium, zip and unzip. Set CAPTURES to an existing directory for screenshots. Run profiling on an idle host. The profile intentionally serves both builds sequentially. The default matrix commands compare the checked-in data. Do not pass --record when verifying.

```sh
export CHROMIUM=/usr/bin/chromium
node balance.cjs --before
node balance.cjs
node simulate.cjs
node dragon.cjs
node regression.cjs
node tactics.cjs
node elite.cjs
node summarize.cjs
node report-test.cjs
node browser.cjs
node visual.cjs
node visual.cjs --extra
node showcase.cjs
node audio.cjs
node beta.cjs
node profile.cjs
sh package.sh
node packaged.cjs
```

# Milestone A · Dungeon Intelligence

## Baseline and architecture

v19 is the design reference. The source foundation is the maintained 0.9.1 sibling, whose existing battle report, practice onboarding, offline art, and combat renderer remain in use. The starting repository commit was `0e7f4506cad5078a0ce0e5b7f3ffb94d29712d2c`; the v19 live HTML matched the starting checkout byte for byte. Both existing builds remain untouched.

The existing 50 ms fixed-step combat engine runs headlessly via the repository's extracted-engine harness. The v19 harness selected the wrong script after the shared mobile guard was added; the preview harness filters that block out without changing the engine. No combat rules, artwork, RNG, progression, or opponent decisions were changed. The baseline documentation flags waves 7 and 14; this small matched run is not a new balance study.

- `build.py` applies exact-match integration patches to the sibling source. `index.html` is its checked-in output. `art/` contains the existing 18 artwork files unchanged.
- `intelligence.js` records effective (not overkill) damage and healing at the existing HP update sites. It attributes defence damage using original placement identity, carries attribution through poison ticks, and attributes summons' damage to their summoner once. Per-tile counts and placement aggregates are separate from the bounded 384-slot event ring. Existing game events and replay are retained. Headless simulations and the existing replay can run without the observer.
- The report separates direct observations from the suggested one-placement experiment. Focus time and snare time are measured separately; neither is presented as counterfactual credit or as proof that a placement decided the fight.
- The three overlays use the battle's actual grid and original floor layout. Traffic counts raiders entering a tile (not unique visitors); damage shows HP lost by raiders on the displayed tiles; defeats include combat defeats, not retreats or a summon simply expiring. The picker gives exact numbers without relying on colour. No overlay renders during combat.
- Last battle is an in-memory snapshot rather than a save-schema change. The original report, detailed events, replay, and Continue/Retry actions remain available.
- `sw.js` has a preview-only namespace; other caches are left alone. Save copying is explicit; it uses the maintained save schema and does not modify original keys.

## Reproduce and evidence

```sh
python greed-and-graves-intelligence/build.py
python tools/sync-mobile-touch.py --check --only greed-and-graves-intelligence
cd greed-and-graves-intelligence
node equivalence.cjs
node regression.cjs
node elite.cjs
CHROMIUM=/path/to/chromium CAPTURES=/existing/directory node browser-a.cjs
CHROMIUM=/path/to/chromium node profile-a.cjs
```

- Across 157 matched seeded invasions, baseline, unobserved preview and observed preview held the core 147 times each. Outcome, elapsed ticks, unit HP, traps, route and settlement were identical; 39,353 HP of damage to raiders reconciled to the placements/tiles. The observer recorded 1,386 HP restored across the sample. The headless loop took about 0.8–0.9 s per configuration on the cloud computer; differences at this size are noisy.
- Regression and elite checks exercised all existing monster types and trap levels, Classic, Sandbox, Daily, Endless, Roguelite, legal placements and progression. Browser automation exercised a real resolved Classic invasion and report, three overlays, tile inspection, return to preparation, emulated portrait/landscape layouts, save import and warm offline boot. The test verified original save bytes were unchanged.
- No physical phone, Safari, or human comprehension test was run. No player data is sent externally. The balance laboratory, player testing workflow, adaptive adversaries, and any external integration are not part of this milestone.

### Matched browser profile

One sequential, instrumented Chromium run per build, 390 × 844 emulation, Medium quality, Elite Encounters at 1×. Both fights matched at 20.45 s of simulation and 102 Dragon breath damage.

| Metric | 0.9.1 | Intelligence |
| --- | ---: | ---: |
| Graphics ready, local test host | 2.50 s | 2.22 s |
| Battle render calls/second | 59.2 | 58.3 |
| 95th-percentile gap between draws | 19 ms | 20 ms |
| Total main-thread simulation time | 73.8 ms | 76.7 ms |

These are single-sample cloud browser measurements, not displayed FPS, network startup, memory profiling, or physical phone results. The matched draws show no obvious pacing regression; more samples and hardware testing are needed to make a performance guarantee.

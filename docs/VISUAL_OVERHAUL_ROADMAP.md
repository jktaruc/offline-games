# Bush Guardians 3.0 · The Living Bush

Ronin Lab · Unpublished preview · Target Safari 15, iPadOS 15.8.x, Canvas 2D

## Reference and isolation

The visual baseline is Natural Rivals at `d5e76f84c1c9032ae32d424673658be2c34d38f4`. The preview lives in `bush-guardians-v3/` on `feature/bush-guardians-living-bush`. Keep the original game and its save key unchanged. Changes to the release branch should add only the preview, corresponding tests, documentation and the preview's mobile input registration.

## Phase 0 · source audit

- `critters.js` builds 80 × 64 pixel cells in lazy 8 × 8 strips. `beasts.js` paints a second family of model-specific strips. `forms.js` composites costume and evolution layers by reading a scratch sprite and recycling cached panels. Thylacine uses `tiger.js`. Side-facing mirrors and swing thresholds dominate. Wombat's additional rotating sword in `draw.js` can become detached from the swinging paw.
- `shadows.js` combines four local enemies' behaviour and tiny cached 16 px images. `rivalart.js` has 52 × 42 frames for ten rivals, four gait steps and two attack poses, plus their journal art. `land.js` contains multi-stage colossi and the biome undergrowth, gusts and pollen. Preserve the icons, recognition cues and the recruitment duel.
- `arenas.js` paints seeded procedural grounds once per region and route. The world measures 820 × 630 with 148 px bleed. Its ambient detail and `flora.js`'s pixel plants do not affect simulation. Strong borders are often outside the camera. Ground, static terrain and trees lack a shared actor depth pass.
- `draw.js` places the hero after every mob. The original glow path creates radial gradients per call. Broad translucent melee fans can cover rivals. `fx.js` draws hazards, terrain, casts and hit details. Only a subset of warnings receives a final pass. Landscape boss HUD placement can cover the first boss approach.
- `game.css`, `rise.css`, `season.css` and `controls.js` share responsive HUD and movable controls. Retain Ronin touch protection and menu scrolling. Low uses a smaller viewport buffer and a roughly 30 Hz frame limiter. Medium (default) and High share full-rate simulation. Preserve numeric settings.
- `run.js`, `wild.js`, `living.js`, `recruit.js` and `rivals.js` own simulation, timing, hit radii, AI and progression. Keep simulation unchanged except for the separately requested v2.10 Natural Rivals tuning. Never call the simulation RNG for art. Render from state, never advance gameplay in an animation callback.

## Capture protocol

Serve the selected directory via the test server. Use Playwright Chromium with GPU disabled. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/bush-guardians-v3/visual.cjs bush-guardians before`, then repeat with `bush-guardians-v3 after`. Seed 399, fixed 60 Hz simulation steps, captured at the listed script times. Use the original region and wave for each boss. The Hollow Gum King lives in Moonfall Vale. The grove retains its Hollow Diprotodon. A fresh Sanctuary is a live animation, so exact poses vary.

The first capture produced the baseline set and JSON timing log. At 844 × 390 the original default draw and HUD submission measured 1.2 ms median, 4.3 ms p95. The 300-frame sampled interval was 16.7 ms median and 16.8 ms p95. The last JS heap sample was 6.12 MB after requested GC. The 55 files totalled 4,267,431 bytes. The first measured navigation load was 418 ms. Browser timing includes host contention. JS heap excludes graphics buffers. A forced render loop measures submission and frame spacing, not sustainable mobile throughput.

## Review sequence

0. Audit the reference and freeze baseline captures.
1. Review Wombat, Shadow Dingo, Hollow Gum King, the grove, Quake, sword and phone HUD together before expanding the art.
2. Extend the guardian rig and costumes while retaining stable hero and evolution IDs.
3. Synchronise locomotion, attacks, reactions and end poses to simulation state.
4. Art direct the remaining regions and separate terrain, depth, canopy and weather.
5. Extend the enemy and boss families, preserving special states and cues.
6. Bound lights, reflections and atmospheric effects by graphics tier.
7. Check impacts, destruction, special identities and warning priority.
8. Review settlement activities and menu legibility.
9. Validate atlases, memory, offline files and provenance.
10. Exercise deterministic comparisons, save transfer, mobile input, layouts and offline reopening.
11. Publish only the separate preview on GitHub Pages and record the tested revision.

## Benchmark review

The first pass resolved Wombat's hand and blade pivot, gave the dingo four articulated legs and replaced the tree king's face, branch hands and crown. At 844 × 390 almost all the new grove was still off screen. The next pass brought the gum and fern clusters towards the camera, redrew the flat stumps and burrows, and moved the boss camera to keep more of the approach under the HUD. At 390 × 844, the far and near foliage now frame the guardian with a readable path to the dingo. The matched sword, Quake, grove, king and portrait captures justify extending this direction. The subsequent pass moved lane fills below actors, kept arrowheads above effects and cut a small opening in the top stroke around the face. The canopy checks cover enemies, route marks, the player, hazards and loot.

## Integrated preview review

The executable preview is at revision `4b454a6` on `feature/bush-guardians-living-bush`. The production directory has no diff from `d5e76f8`. The later instruction to apply v3.0 includes the requested v2.10 changes in this isolated build. There has been no push, deployment or change to the earlier itch.io kit.

| Phase | Evidence and remaining work |
| --- | --- |
| 0 · Baseline | Captured 63 reference views and recorded timing, heap and folder size. |
| 1 · Benchmark | Reviewed grove, Wombat, dingo, sword, Quake, the king in its actual region and phone HUD before extending the models. |
| 2 · Guardians | Ten models and 30 evolution variants are in the runtime and PNG export. Distinctive silhouettes include the roo tail, cassowary casque and echidna spines. |
| 3 · Animation | Four principal directions through three views plus mirroring, species cadence and secondary movement. Shared gait and action controllers. Full bespoke eight-direction animation remains outside this build. |
| 4 · Environments | Four paintings, procedural fallback, seeded route details, fading scenery and Y sorting. Reviewed representative runs and checked all 20 region and route combinations in the renderer. |
| 5 · Enemies | All 23 enemy IDs, including all ten rivals and four bosses, have renderers. The recruitment duel still uses the opposing guardian. Elites reuse the species rig and their existing marks. |
| 6 · Light | Bounded light pools, directional and contact shadows, reflected marsh foliage, haze and selected ambient wildlife. |
| 7 · Effects | Cast signatures, sword wake, Quake, brief recoil, shadow dispersal and foreground warnings. No simulation pause added. |
| 8 · Sanctuary and UI | Lanterns, bird activity, nearby signs, new guardian models, compact HUD and shared menu treatments. Destination logic and controls preserved. |
| 9 · Art pipeline | Bounded caches, transparent PNG export and manifest, lossless landscape plates and worker coverage. See [the style guide](LIVING_BUSH_STYLE.md). |
| 10 · Validation | Automated passes below. Physical mobile, sustained GPU performance and human visual acceptance remain open. |
| 11 · Publication | Held for explicit approval. The requested path is `/offline-games/bush-guardians-v3/`. No live preview or remote workflow run has been verified. |

### Simulation and balance

`rivals.js` in the preview uses the v2.10 tuning unchanged. All ten rivals have 8 base HP, 54 base speed and four extra seconds between groups. The existing pack, alpha and Assist multipliers remain. One crowned spawn uses the region's allowance. Quick Hunt gets one and Endless starts a new allowance every five waves. A v2.9 save with prior sightings conservatively spends the current region's allowance. Living enemies keep their existing stats. No changes to the other combat modules, geometry or hitboxes were required.

The separate 750-run v2.9 and v2.10 comparison still applies to the tuning decision. The decent controller's completed Expedition average changed from 113.96 to 63.35 rivals, 19.42 to 3.85 alphas and a 2.15 to 2.98 second median lifetime. The share of defeated rivals that rushed rose from 29.5% to 49.6%, slightly short of half. Wombat's Expedition and Wildfire changes were −20 and +20 percentage points. Kangaroo and Cockatoo both fell 16 points on Legendary. The release hold remains in effect. No proposed five-second gap was applied. The complete 750-run comparison was not repeated for the art renderer.

### Automated evidence

- Chromium 156 on Linux, with GPU disabled for the visual comparison. 63 matched before/after views, including all guardians and evolutions, regions, bosses, routes, Sanctuary, 320 × 568, 390 × 844, 844 × 390 and both tablet orientations. A screenshot represents the actual game at a controlled state. Changing rival parameters can change the enemies present at the same time.
- 2,952 sampled atlas checks passed. Earlier passes caught the low wing on the falling Cockatoo and several enemy flight poses. The repaired PNG export contains 63 sheets with 10,344 frames. All exported frames passed the empty-cell and border-pixel checks. The contact sheet and in-game views were visually reviewed. Those checks cannot establish artistic quality for every frame.
- All 16 inherited simulation, progression and offline test scripts passed in the preview fixture, including the extended rival checks. Transfer covered 77 guardian and mode saves. The renderer was sampled across the seven regular modes and all seven recruitment trials. Identical input produced identical serialised state on Low, High and Ultra in the tested windows. The checks include warning pixels, canopy clearance and procedural fallback.
- The Chromium suite passed six standalone viewports including 1366 × 768 and a 390 × 844 iframe. A separate cross-site test served the host and game from localhost and 127.0.0.1. With storage and service workers blocked, the game warned about temporary progress, launched through the menus, accepted Space and arrows, kept the outer page still and hid the update button.
- The repository's shared touch test initially threw in its cross-site fixture when it tried to remove a storage key. It passed in an isolated Chromium profile allowing third-party storage. The separate game test above kept storage blocked. The coverage and synchronisation checks passed. No global browser settings were changed.
- WebKitGTK 2.52.6 on Linux ran Low at 768 × 1024 and 1024 × 768. Checked scrolling and editable-field focus, synthetic joystick with ability and dodge, release and rotation, save, reload, a full Quick Hunt wave, gift choice and offline wave-two reopening after shutting down the server. WebKitGTK used synthetic pointer input and a programmatic text value. A physical keyboard, software keyboard and actual touch hardware remain unverified. Audio output was unavailable on this host.

### Performance samples

The visual harness sampled 300 warmed animation frames per preset on a controlled grove state at 844 × 390. Times are browser CPU submission samples for drawing and the HUD. The default render buffer increased from 708 × 327 to 885 × 409. The Low buffer remained 632 × 292.

| Setting | v2.9 median / p95 draw | v3.0 median / p95 draw | v3.0 median / p95 frame interval |
| --- | --- | --- | --- |
| Low | 0.9 / 3.3 ms | 1.0 / 2.3 ms | 16.7 / 16.7 ms |
| Default | 1.2 / 4.3 ms | 1.2 / 2.6 ms | 16.7 / 16.8 ms |
| Highest | 1.0 / 2.4 ms | 1.3 / 4.0 ms | 16.7 / 16.8 ms |

The harness drives its own frame loop, so it bypasses the game's Low setting limiter. A measured 16.7 ms interval does not prove sustainable mobile throughput. The default final JS heap sample went from 6.12 to 5.68 MB. The game directory grew from 4,267,431 to 13,972,599 bytes, mostly four terrain paintings. Initial localhost navigation measured 418 ms in the reference and 260 ms in the final run. Another preview pass took 610 ms under contention. Network download and complete offline installation can take longer, especially on slower connections.

The longer check ran 40 simulated minutes in 240 seeded ten-second encounters with 4,800 renders at two per simulated second. Sprite cache count stayed at 156. After explicit garbage collection, JS heap grew from 8.13 MB to about 9.49 MB and ranged from 9.43 to 9.50 MB over the last five samples. This test excludes decoded graphics, GPU buffers and audio. A continuous real-time device soak is still required.

### Save, offline and publishing status

The production key is `ronin.bg.wild.1`. The preview uses `ronin.bg.living-preview.1` and a separate undo key. Use Settings → Transfer save to copy a save manually. Both editions ran under one origin. A v2.9 export with a live pack imported into the preview without changing the run. The original key stayed byte-identical and production reopened offline afterwards.

The scoped worker uses the prefix `ronin-bush-guardians-v3-` and version `3.0.0-preview5-input4`. All 64 runtime files passed the offline cache check and range playback test. The earlier preview at `94028a7` upgraded with one explicit update click and resumed a mid-wave pack offline with unchanged HP, kills, seeds and upgrades. A first install showed no update prompt. The extracted preview ZIP also launched and started a run offline under a different path.

The existing Mobile touch workflow stages a Git archive of the checked revision. Its publication job requires the current main revision and the configured GitHub Actions Pages source. The feature branch was kept local. Before any publication, review the balance hold, verify that changes to production and other game directories remain empty, run the shared mobile checks, then confirm both URLs and worker scopes on the live origin after approval.

### Reproduction

Run from the repo root with Node, Playwright and Chromium. For the two server checks, serve the repository on loopback port 8770 in a second terminal. The optional `PREVIOUS_DIST` input to the update test should point to an earlier preview with the same save key. Use a separate output directory for screenshots and exported art.

```sh
node tests/bush-guardians-v3/suite.cjs
node tests/bush-guardians-v3/suite.cjs browser.cjs
node tests/bush-guardians-v3/update.cjs
node tests/bush-guardians-v3/gates.cjs
node tests/bush-guardians-v3/blocked.cjs
python3 tools/check-mobile-touch-coverage.py
python3 tools/sync-mobile-touch.py --check
node tests/mobile-touch.cjs
```

### Physical device sign-off

Targets iPad mini 4; physical-device testing pending.

- [ ] Record hardware and OS. Begin with iPad mini 4 running Safari on iPadOS 15.8.x, then a small iPhone and a mid-range Android phone.
- [ ] Cold-load, install offline, reopen in flight mode and resume a saved fight. Check storage denial and a waiting update on a subsequent build.
- [ ] Use both orientations and rotate mid-drag. Hold the joystick and tap special and dodge. Check cancellation on interruption, app switching and screen lock.
- [ ] Scroll menus, use large text and left-handed controls, edit transfer text with the software keyboard and check safe areas.
- [ ] Play a complete Expedition and a long Endless fight. Record sustained frame pacing, thermal throttling and memory pressure at Low, High and Ultra. Check the 60 and 30 FPS targets separately.
- [ ] Compare attack cues, loot and objectives under trees and effects. Check the four boss intros and phases, audio after interruptions, and installed PWA behaviour.

### Next review

Prioritise the individual guardian balance shifts before publishing. Check whether compressed terrain variants are needed for slow connections and low-memory devices. Give the rarer enemy silhouettes and alternate costumes a human animation review at phone size before expanding directional poses.

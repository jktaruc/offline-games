# Bush Guardians 3.0 · The Living Bush

Ronin Lab · GitHub Pages preview · Target Safari 15, iPadOS 15.8.x, Canvas 2D

## Reference and isolation

The original visual baseline was Natural Rivals at `d5e76f84c1c9032ae32d424673658be2c34d38f4`. The preview lives in `bush-guardians-v3/` on `feature/bush-guardians-living-bush`. Keep the original game and its save key unchanged. Changes to the release branch should add only the preview, corresponding tests, documentation and the preview's mobile input registration.

## Phase 0 · source audit

- `critters.js` builds 80 × 64 pixel cells in lazy 8 × 8 strips. `beasts.js` paints a second family of model-specific strips. `forms.js` composites costume and evolution layers by reading a scratch sprite and recycling cached panels. Thylacine uses `tiger.js`. Side-facing mirrors and swing thresholds dominate. Wombat's additional rotating sword in `draw.js` can become detached from the swinging paw.
- `shadows.js` combines four local enemies' behaviour and tiny cached 16 px images. `rivalart.js` has 52 × 42 frames for ten rivals, four gait steps and two attack poses, plus their journal art. `land.js` contains multi-stage colossi and the biome undergrowth, gusts and pollen. Preserve the icons, recognition cues and the recruitment duel.
- `arenas.js` paints seeded procedural grounds once per region and route. The world measures 820 × 630 with 148 px bleed. Its ambient detail and `flora.js`'s pixel plants do not affect simulation. Strong borders are often outside the camera. Ground, static terrain and trees lack a shared actor depth pass.
- `draw.js` places the hero after every mob. The original glow path creates radial gradients per call. Broad translucent melee fans can cover rivals. `fx.js` draws hazards, terrain, casts and hit details. Only a subset of warnings receives a final pass. Landscape boss HUD placement can cover the first boss approach.
- `game.css`, `rise.css`, `season.css` and `controls.js` share responsive HUD and movable controls. Retain Ronin touch protection and menu scrolling. Low uses a smaller viewport buffer and a roughly 30 Hz frame limiter. Medium (default) and High share full-rate simulation. Preserve numeric settings.
- `run.js`, `wild.js`, `living.js`, `recruit.js` and `rivals.js` own simulation, timing, hit radii, AI and progression. Keep the released v2.11 simulation unchanged. Never call the simulation RNG for art. Render from state, never advance gameplay in an animation callback.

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

The reviewed game tree is from `458c617`. The comparison is against the released v2.11 at `4499735`. The production folder is identical to that revision. The preview combines the Living Bush art with the released combat cues, regional treasure chests, loot, cages and gesture protection.

| Phase | Evidence and remaining work |
| --- | --- |
| 0 · Baseline | Captured 63 reference views and recorded timing, heap and folder size. Added four crowded phone comparisons against v2.11. |
| 1 · Benchmark | Reviewed grove, Wombat, dingo, sword, Quake, the king in its actual region and phone HUD before extending the models. |
| 2 · Guardians | Ten models and 30 evolution variants are in the runtime and PNG export. Distinctive silhouettes include the roo tail, cassowary casque and echidna spines. |
| 3 · Animation | Four principal directions through three views plus mirroring, species cadence and secondary movement. Shared gait and action controllers. Full bespoke eight-direction animation remains outside this build. |
| 4 · Environments | Four paintings, procedural fallback, seeded route details, fading scenery and Y sorting. Reviewed representative runs and checked all 20 region and route combinations in the renderer. |
| 5 · Enemies | All 23 enemy IDs, including all ten rivals and four bosses, have renderers. The recruitment duel still uses the opposing guardian. Elites reuse the species rig and their existing marks. |
| 6 · Light | Bounded light pools, directional and contact shadows, reflected marsh foliage, haze and selected ambient wildlife. |
| 7 · Effects | Cast signatures, sword wake, Quake, brief recoil, brief leaves and foreground warnings. No simulation pause added. |
| 8 · Sanctuary and UI | Lanterns, bird activity, nearby signs, new guardian models, compact HUD and shared menu treatments. Destination logic and controls preserved. |
| 9 · Art pipeline | Bounded caches, transparent PNG export and manifest, lossless landscape plates and worker coverage. See [the style guide](LIVING_BUSH_STYLE.md). |
| 10 · Validation | Automated passes below. Physical mobile, sustained GPU performance and human visual acceptance remain open. |
| 11 · Publication | [Separate preview](https://jktaruc.github.io/offline-games/bush-guardians-v3/) on the repository Pages site. Confirm the [deployment and Mobile touch runs](https://github.com/jktaruc/offline-games/actions) for the published commit. |

### Simulation and balance

The rival rules match v2.11 byte for byte. The experimental v2.10 tuning is excluded. The parity test compares run state and transfers in both directions for 40 paired encounters, covering ten guardians and all four regions. It passed 57,600 combined simulation steps with movement, specials and dodges. This is a deterministic regression check, not a fresh win-rate study.

### Automated evidence

- Chromium 156 on Linux, with GPU disabled for the visual comparison. 67 matched before/after views, including all guardians and evolutions, regions, bosses, routes, Sanctuary, 320 × 568, 390 × 844, 844 × 390 and both tablet orientations. A screenshot represents the actual game at a controlled state. The four crowded captures use seed 90001. The test matches the simulation state before accepting the new pictures. Sixteen additional pairs cover chest damage and drops.
- 2,952 sampled atlas checks passed. Earlier passes caught the low wing on the falling Cockatoo and several enemy flight poses. The repaired PNG export contains 63 sheets with 10,344 frames. All exported frames passed the empty-cell and border-pixel checks. The contact sheet and in-game views were visually reviewed. Those checks cannot establish artistic quality for every frame.
- All 16 inherited simulation, progression and offline test scripts passed in the preview fixture, including the extended rival checks. Transfer covered 77 guardian and mode saves. The renderer was sampled across the seven regular modes and all seven recruitment trials. Identical input produced identical serialised state on Low, High and Ultra in the tested windows. The checks include warning pixels, canopy clearance and procedural fallback.
- The Chromium suite passed six standalone viewports including 1366 × 768 and a 390 × 844 iframe. A separate cross-site test served the host and game from localhost and 127.0.0.1. With storage and service workers blocked, the game warned about temporary progress, launched through the menus, accepted Space and arrows, kept the outer page still and hid the update button.
- The shared cross-site fixture requires storage. The mobile test uses a disposable Chromium profile allowing third-party storage. The separate game test above kept storage blocked. The coverage and synchronisation checks passed. No global browser settings were changed.
- WebKitGTK 2.52.6 on Linux ran Low at 768 × 1024 and 1024 × 768. Checked scrolling and editable-field focus, synthetic joystick with ability and dodge, release and rotation, save, reload, a full Quick Hunt wave, gift choice and offline wave-two reopening after shutting down the server. WebKitGTK used synthetic pointer input and a programmatic text value. A physical keyboard, software keyboard and actual touch hardware remain unverified. Audio output was unavailable on this host.

### Performance samples

Linux Chromium 156, software rendering, local server. The 844 × 390 test captures 300 frames per preset after warm-up. Times below measure draw and HUD submission. The last row is a separate 390 × 844 test using the same 36-enemy state and 4× CPU throttling.

| Measure | v2.11 | v3.0 preview |
| --- | ---: | ---: |
| Folder bytes | 4,278,603 | 13,984,936 |
| One local navigation | 427 ms | 515 ms |
| Low draw median / p95 | 1.5 / 4.3 ms | 1.1 / 2.6 ms |
| Default draw median / p95 | 1.9 / 5.5 ms | 1.3 / 3.0 ms |
| Top setting draw median / p95 | 1.7 / 5.2 ms | 1.1 / 2.4 ms |
| Default last JS heap sample | 6.20 MB | 5.79 MB |
| Crowded draw median across 12 batches | 7.17 ms | 6.58 ms |

Crowded batches ranged from 4.14 to 14.40 ms on v2.11 and 4.00 to 10.20 ms on the preview. Host contention and cache state affect these samples. The four paintings increase the first download. Local navigation does not measure mobile network load. The default sampled frame interval was 16.7 ms in both editions. Neither the 60 FPS target nor the 30 FPS fallback has been verified on physical hardware.

Over 40 simulated minutes in 240 seeded encounters with 4,800 renders, the sprite cache stayed at 156 cells. After requested garbage collection the JS heap grew from 8.29 MB to 9.65 MB. The last five samples ranged from 9.57 to 9.66 MB. The test excludes decoded graphics, GPU buffers and audio. A continuous real-time device soak is still required.

### Save, offline and publishing status

Production uses `ronin.bg.wild.1`. The preview uses `ronin.bg.living-preview.1` and a separate undo key. Use Settings → Transfer save to copy progress manually. With both editions on one origin a v2.11 export containing a live rival pack imported unchanged. The production key stayed byte-identical and the original game reopened offline.

The scope-specific worker prefix is `ronin-bush-guardians-v3-` with revision `3.0.0-preview6-input4`. All 65 runtime files passed the offline cache check. Audio byte ranges passed. The previous preview updated on explicit request, then resumed a mid-wave pack offline with unchanged HP, kills, seeds and upgrades. First install showed no update prompt. The extracted ZIP launched under a different path, reopened offline and produced a seed and heart from a chest hit by Quake.

### Reproduction

Run from the repo root with Node, Playwright and Chromium. For the two server checks, serve the repository on loopback port 8770 in a second terminal. The optional `PREVIOUS_DIST` input to the update test should point to an earlier preview with the same save key. Use a separate output directory for screenshots and exported art.

```sh
node tests/bush-guardians-v3/parity.cjs
node tests/bush-guardians-v3/suite.cjs
export PREVIOUS_DIST=bush-guardians CURRENT_DIST=bush-guardians-v3 REVIEW_DIR=../living-review/fights
for check in before after matrix bench
do
  node tests/bush-guardians/readability.cjs "$check"
done
unset PREVIOUS_DIST CURRENT_DIST REVIEW_DIR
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

Check overlapping rush lanes and spikes in Rainveil Marsh on a small phone. Check whether compressed terrain variants are needed for slow connections and low-memory devices. Give the rarer enemy silhouettes and alternate costumes a human animation review at phone size before expanding directional poses.

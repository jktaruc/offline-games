# Bush Guardians 3.0 · The Living Bush

Ronin Lab · Public preview only · Target Safari 15, iPadOS 15.8.x, Canvas 2D

## Reference and isolation

The visual baseline is Natural Rivals at `d5e76f84c1c9032ae32d424673658be2c34d38f4`. The preview lives in `bush-guardians-v3/` on `feature/bush-guardians-living-bush`. Keep the original game and its save key unchanged. Changes to the release branch should add only the preview, corresponding tests, documentation and the preview's mobile input registration.

## Phase 0 · source audit

- `critters.js` builds 80 × 64 pixel cells in lazy 8 × 8 strips. `beasts.js` paints a second family of model-specific strips. `forms.js` composites costume and evolution layers by reading a scratch sprite and recycling cached panels. Thylacine uses `tiger.js`. Side-facing mirrors and swing thresholds dominate. Wombat's additional rotating sword in `draw.js` can become detached from the swinging paw.
- `shadows.js` combines four local enemies' behaviour and tiny cached 16 px images. `rivalart.js` has 52 × 42 frames for ten rivals, four gait steps and two attack poses, plus their journal art. `land.js` contains multi-stage colossi and the biome undergrowth, gusts and pollen. Preserve the icons, recognition cues and the recruitment duel.
- `arenas.js` paints seeded procedural grounds once per region and route. The world measures 820 × 630 with 148 px bleed. Its ambient detail and `flora.js`'s pixel plants do not affect simulation. Strong borders are often outside the camera. Ground, static terrain and trees lack a shared actor depth pass.
- `draw.js` places the hero after every mob. The original glow path creates radial gradients per call. Broad translucent melee fans can cover rivals. `fx.js` draws hazards, terrain, casts and hit details. Only a subset of warnings receives a final pass. Landscape boss HUD placement can cover the first boss approach.
- `game.css`, `rise.css`, `season.css` and `controls.js` share responsive HUD and movable controls. Retain Ronin touch protection and menu scrolling. Low uses a smaller viewport buffer and a roughly 30 Hz frame limiter. Medium (default) and High share full-rate simulation. Preserve numeric settings.
- `run.js`, `wild.js`, `living.js`, `recruit.js` and `rivals.js` own simulation, timing, hit radii, AI and progression. Keep their source byte-identical. Never call the simulation RNG for art. Render from state, never advance gameplay in an animation callback.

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

The first pass resolved Wombat's hand and blade pivot, gave the dingo four articulated legs and replaced the tree king's face, branch hands and crown. At 844 × 390 almost all the new grove was still off screen. The next pass brought the gum and fern clusters towards the camera, redrew the flat stumps and burrows, and moved the boss camera to keep more of the approach under the HUD. At 390 × 844, the far and near foliage now frame the guardian with a readable path to the dingo. The matched sword, Quake, grove, king and portrait captures justify extending this direction. Follow-up checks should watch for a warning line across the face and for trees covering objectives.
